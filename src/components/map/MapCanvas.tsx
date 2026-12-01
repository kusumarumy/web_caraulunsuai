import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type {
  Map as MLMap,
  MapMouseEvent,
  GeoJSONSource,
} from "maplibre-gl";
import { useQueryClient } from "@tanstack/react-query";
import { area as turfArea, length as turfLength } from "@turf/turf";
import type { Feature } from "geojson";

import { REGION } from "@/lib/config";
import {
  BASEMAPS,
  isBasemapUsable,
  isTerrainUsable,
  TERRAINS,
  type Basemap,
} from "@/lib/basemaps";
import { AVAILABLE_LAYERS, LAYER_BY_ID } from "@/lib/layers";
import {
  CLICKABLE_LAYER_IDS, SEL_SOURCE, USABLE_TERRAINS,
  applySky, applyTerrain, buildStyle, fetchGeoJSON, hillshadePaint, registerProtocols,
} from "@/lib/map";
import { MeasureControl, type ProfileSample } from "@/lib/spatial/measure";
import {
  TerrainSourceError,
  verifyProjectTerrainSource,
} from "@/lib/spatial/terrainAnalysis";
import { translate } from "@/lib/i18n";
import { useMapStore } from "@/stores/mapStore";
import { useTerrainAnalysisStore } from "@/stores/terrainAnalysisStore";
import { useLayerStore } from "@/stores/layerStore";
import { useInterfaceStore, type SelectedFeature } from "@/stores/interfaceStore";
import { useMapInstance } from "@/hooks/useMap";
import ElevationProfile, { type ProfileData } from "@/components/terrain/ElevationProfile";

export function elevationAt(map: MLMap, lngLat: [number, number]): number | null {
  const t = map.getTerrain();
  if (!t) return null;
  const raw = map.queryTerrainElevation(lngLat);
  return raw == null || !Number.isFinite(raw) || raw === 0 ? null : raw / (t.exaggeration || 1);
}

function featureMeasure(f: Feature): SelectedFeature["measure"] {
  const g = f.geometry?.type;
  try {
    if (g === "Polygon" || g === "MultiPolygon") return { kind: "area", value: turfArea(f) };
    if (g === "LineString" || g === "MultiLineString") return { kind: "length", value: turfLength(f, { units: "meters" }) };
  } catch {
  }
  return undefined;
}
type ExternalStyleState = {
  sources: Set<string>;
  layers: Set<string>;
};
/**
 * Style sudah di-parse (source & layer sudah ada) — berbeda dengan map.isStyleLoaded()
 * yang juga menunggu semua tile selesai dimuat.
 */
function isStyleParsed(map: MLMap): boolean {
  try {
    return Boolean(map.getSource(SEL_SOURCE));
  } catch {
    return false;
  }
}

/** Tunggu sampai source `id` ada pada style aktif (mis. setelah setStyle). */
async function waitForSource(
  map: MLMap,
  id: string,
  alive: () => boolean,
  timeoutMs = 20000
): Promise<GeoJSONSource | undefined> {
  const started = Date.now();
  while (alive()) {
    const src = map.getSource(id) as GeoJSONSource | undefined;
    if (src) return src;
    if (Date.now() - started > timeoutMs) return undefined;
    await new Promise<void>((resolve) => {
      const done = () => {
        map.off("styledata", done);
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, 250);
      map.on("styledata", done);
    });
  }
  return undefined;
}

const geoJSONRequests = new WeakMap<MLMap, Set<string>>();

/**
 * Source GeoJSON yang sudah diisi data. Kuncinya objek source, jadi saat style diganti
 * (setStyle membuat source baru) layer otomatis dimuat ulang, tetapi pada style yang
 * sama setData tidak diulang (setData memicu parsing ulang di worker — berat untuk kontur).
 */
const filledSources = new WeakSet<object>();

function getGeoJSONRequests(map: MLMap): Set<string> {
  let requests = geoJSONRequests.get(map);

  if (!requests) {
    requests = new Set<string>();
    geoJSONRequests.set(map, requests);
  }

  return requests;
}

function switchBasemapStyle(
  map: MLMap,
  target: Basemap,
  styleOptions: {
    basemap: string;
    visible: Record<string, boolean>;
    opacity: Record<string, number>;
    hillshade: boolean;
    terrain: "global" | "project";
    hillshadeAzimuth: number;
    hillshadeAltitude: number;
    hillshadeOpacity: number;
    hillshadeMultidirectional: boolean;
  },
  external: ExternalStyleState
) {
  const previousExternalSources = new Set(external.sources);
  const previousExternalLayers = new Set(external.layers);

  const nextStyle = target.styleUrl
    ? target.styleUrl
    : buildStyle(styleOptions);

  map.setStyle(nextStyle, {
    diff: false,
    transformStyle: (previousStyle, nextStyle) => {
      if (!previousStyle) return nextStyle;

      const preservedSources = Object.fromEntries(
        Object.entries(previousStyle.sources ?? {}).filter(
          ([id]) =>
            !id.startsWith("bm_") &&
            !previousExternalSources.has(id)
        )
      );

      const nextLayerIds = new Set(
        nextStyle.layers.map((layer) => layer.id)
      );

      const preservedLayers = (previousStyle.layers ?? []).filter(
        (layer) =>
          !layer.id.startsWith("bm_") &&
          layer.id !== "bg" &&
          !previousExternalLayers.has(layer.id) &&
          !nextLayerIds.has(layer.id)
      );

      if (target.styleUrl) {
        external.sources = new Set(
          Object.keys(nextStyle.sources ?? {})
        );
        external.layers = new Set(
          (nextStyle.layers ?? []).map((layer) => layer.id)
        );
      } else {
        external.sources.clear();
        external.layers.clear();
      }

      return {
        ...nextStyle,
        sources: {
          ...nextStyle.sources,
          ...preservedSources,
        },
        layers: [
          ...nextStyle.layers,
          ...preservedLayers,
        ],
      };
    },
  });
}

export default function MapCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const externalStyleRef = useRef<ExternalStyleState>({
    sources: new Set(),
    layers: new Set(),
  });
  const measureRef = useRef<MeasureControl | null>(null);
  const hoverMarker = useRef<maplibregl.Marker | null>(null);
  const preserveMeasureResult = useRef(false);
  const qc = useQueryClient();
  const [profile, setProfile] = useState<ProfileData | null>(null);

  const verifySelectedProjectTerrain = () => {
    const mapState = useMapStore.getState();
    if (
      mapState.terrain !== "project" ||
      !isTerrainUsable(TERRAINS.project)
    ) {
      return;
    }

    const analysis = useTerrainAnalysisStore.getState();
    if (
      analysis.sourceStatus !== "unverified" &&
      analysis.sourceStatus !== "unavailable"
    ) {
      return;
    }

    analysis.setSourceStatus("checking");
    void verifyProjectTerrainSource(
      qc,
      (status) => useTerrainAnalysisStore.getState().setSourceStatus(status)
    ).catch((error: unknown) => {
      useTerrainAnalysisStore.getState().setSourceStatus("unavailable");
      if (!(error instanceof TerrainSourceError)) {
        console.error("Gagal memverifikasi tile DTM proyek:", error);
      }
    });
  };

const ensureLoaded = useRef<
  (map: MLMap, id: string) => Promise<void>
>(async () => {});

ensureLoaded.current = async (map: MLMap, id: string) => {
  const layer = LAYER_BY_ID[id];

  if (!layer || layer.source.type !== "geojson") return;
  if (mapRef.current !== map) return;

  const requests = getGeoJSONRequests(map);

  // Hindari request ganda untuk layer pada instance map yang sama.
  if (requests.has(id)) return;

  // Lewati jika source pada style aktif sudah berisi data.
  const existing = map.getSource(id);
  if (existing && filledSources.has(existing)) return;

  requests.add(id);

  useLayerStore.getState().setLoading(id, true);
  useLayerStore.getState().setError(id, null);

  try {
    // 1. Ambil GeoJSON melalui React Query.
    const data = await fetchGeoJSON(qc, layer.source.url);

    if (mapRef.current !== map) return;

    if (!data || !Array.isArray(data.features)) {
      throw new Error(`GeoJSON "${id}" tidak memiliki FeatureCollection yang valid.`);
    }

    // 2–3. Tunggu sampai source tersedia pada style aktif.
    // Catatan: JANGAN memakai map.isStyleLoaded() di sini. Di MapLibre nilainya false
    // selama masih ada tile (basemap/hillshade) yang dimuat, sedangkan event
    // "style.load" hanya terpicu sekali, sehingga loop menunggu selamanya.
    const source = await waitForSource(map, id, () => mapRef.current === map);

    if (mapRef.current !== map) return;

    if (!source) {
      throw new Error(
        `Source "${id}" tidak ditemukan setelah style selesai dimuat.`
      );
    }

    // 4. Pasang data ke source.
    if (filledSources.has(source)) return;
    source.setData(data);
    filledSources.add(source);

    console.info(`[GeoJSON] Berhasil dipasang: ${id}`, {
      featureCount: data.features.length,
      sourceExists: Boolean(map.getSource(id)),
      layerExists: Boolean(map.getLayer(id)),
      visibility: map.getLayoutProperty(id, "visibility"),
      geometryType: data.features[0]?.geometry?.type,
      url: layer.source.url,
    });

  } catch (error) {
    if (mapRef.current === map) {
      const message =
        error instanceof Error ? error.message : String(error);

      useLayerStore.getState().setError(id, message);

      console.error(`[GeoJSON] Gagal memasang ${id}:`, error);
    }
  } finally {
    requests.delete(id);

    if (mapRef.current === map) {
      useLayerStore.getState().setLoading(id, false);
    }
  }
};


  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    registerProtocols();

    const ms = useMapStore.getState();
    const ls = useLayerStore.getState();

    const initialBasemap = BASEMAPS.find(
      (b) => b.id === ms.basemap && isBasemapUsable(b)
    );

    const initialStyleBasemap = initialBasemap?.styleUrl
      ? "sat"
      : ms.basemap;
    let waitingForInitialStyleSwitch = Boolean(
      initialBasemap?.styleUrl
    );
    const map = new maplibregl.Map({
      container: ref.current,
      style: buildStyle({
        basemap: initialStyleBasemap,
        visible: ls.visible,
        opacity: ls.opacity,
        hillshade: ms.hillshade,
        terrain: ms.terrain,
        hillshadeAzimuth: ms.hillshadeAzimuth,
        hillshadeAltitude: ms.hillshadeAltitude,
        hillshadeOpacity: ms.hillshadeOpacity,
        hillshadeMultidirectional: ms.hillshadeMultidirectional,
      }),
      center: REGION.center,
      zoom: REGION.zoom,
      maxPitch: REGION.maxPitch,
      attributionControl: { compact: true },
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    mapRef.current = map;
    useMapInstance.getState().setMap(map);
    map.addControl(new maplibregl.ScaleControl({ unit: "metric", maxWidth: 110 }), "bottom-right");

    map.on("error", (e) => console.error("MapLibre:", e.error?.message ?? e));


map.on("style.load", () => {
  if (mapRef.current !== map) return;

  const state = useMapStore.getState();

  applySky(map);

  applyTerrain(
    map,
    state.viewMode === "3d",
    state.terrain,
    state.exaggeration
  );
  verifySelectedProjectTerrain();

  if (waitingForInitialStyleSwitch) return;

  const layerState = useLayerStore.getState();

  AVAILABLE_LAYERS
    .filter((layer) => layerState.visible[layer.id])
    .forEach((layer) => {
      void ensureLoaded.current(map, layer.id);
    });
});

    map.on("load", () => {
      applySky(map);
      const s = useMapStore.getState();
      applyTerrain(map, s.viewMode === "3d", s.terrain, s.exaggeration);
      verifySelectedProjectTerrain();

      // Pemuatan GeoJSON sudah ditangani handler "style.load" (selalu terpicu sebelum "load").

      measureRef.current = new MeasureControl(map, {
        t: (k) => translate(useInterfaceStore.getState().lang, k),
        onResult: (r) => {
          if (r && (r as { mode?: string }).mode === "profile" && (r as { finished?: boolean }).finished) {
            setProfile(r as unknown as ProfileData);
          } else if (!r) setProfile(null);
        },
        onStop: () => useMapStore.getState().setTool(null),
        onComplete: (completedMode) => {
          if (useMapStore.getState().tool !== completedMode) return;
          preserveMeasureResult.current = true;
          useMapStore.getState().setTool(null);
        },
      });
      const activeTool = useMapStore.getState().tool;
      if (activeTool && activeTool !== "identify") {
        measureRef.current.start(activeTool);
      }

      map.once("idle", () => useMapStore.getState().setReady(true));
      if (initialBasemap?.styleUrl) {
        switchBasemapStyle(
          map,
          initialBasemap,
          {
            basemap: ms.basemap,
            visible: useLayerStore.getState().visible,
            opacity: useLayerStore.getState().opacity,
            hillshade: ms.hillshade,
            terrain: ms.terrain,
            hillshadeAzimuth: ms.hillshadeAzimuth,
            hillshadeAltitude: ms.hillshadeAltitude,
            hillshadeOpacity: ms.hillshadeOpacity,
            hillshadeMultidirectional: ms.hillshadeMultidirectional,
          },
          externalStyleRef.current
        );
        waitingForInitialStyleSwitch = false;
      }
    });

    let raf = 0;
    map.on("move", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const c = map.getCenter();
        useMapStore.getState().setView({ lng: c.lng, lat: c.lat, zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() });
      });
    });
    map.on("mousemove", (e) => useMapStore.getState().setCursor([e.lngLat.lng, e.lngLat.lat]));
    map.on("mouseout", () => useMapStore.getState().setCursor(null));

    const onClick = (e: MapMouseEvent) => {
      const tool = useMapStore.getState().tool;
      if (tool && tool !== "identify") return;
      const pad = 5;
      const layers = CLICKABLE_LAYER_IDS.filter((id) => map.getLayer(id) && map.getLayoutProperty(id, "visibility") !== "none");
      const hits = layers.length
        ? map.queryRenderedFeatures([[e.point.x - pad, e.point.y - pad], [e.point.x + pad, e.point.y + pad]], { layers })
        : [];
      const seen = new Set<string>();
      const features: SelectedFeature[] = [];
      for (const f of hits) {
        const key = `${f.layer.id}:${f.id ?? JSON.stringify(f.properties)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const gf: Feature = { type: "Feature", properties: f.properties, geometry: f.geometry };
        features.push({ layerId: f.layer.id, properties: { ...f.properties }, geometryType: f.geometry.type, geometry: f.geometry, measure: featureMeasure(gf) });
      }
      const ui = useInterfaceStore.getState();
      if (!features.length && tool !== "identify") {
        ui.setSelection(null);
        return;
      }
      ui.setSelection({ lngLat: [e.lngLat.lng, e.lngLat.lat], elevation: elevationAt(map, [e.lngLat.lng, e.lngLat.lat]), features, index: 0 });
    };
    map.on("click", onClick);

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(ref.current);


return () => {
  ro.disconnect();

  if (mapRef.current === map) {
    // Lepaskan referensi instance lama terlebih dahulu.
    mapRef.current = null;

    // Hancurkan map.
    map.remove();

    // Bersihkan indikator loading instance sebelumnya.
    AVAILABLE_LAYERS.forEach((layer) => {
      useLayerStore.getState().setLoading(layer.id, false);
    });

    useMapInstance.getState().setMap(null);
  } else {
    map.remove();
  }
};

  }, []);
  useEffect(() => {
    const unsubs = [

      useLayerStore.subscribe((s, p) => {
        const map = mapRef.current;
        if (!map || !isStyleParsed(map)) return;

        AVAILABLE_LAYERS.forEach((layer) => {
          const id = layer.id;
          const labelId = `${id}__label`;

          if (s.visible[id] !== p.visible[id]) {
            const visibility = s.visible[id] ? "visible" : "none";

            if (map.getLayer(id)) {
              map.setLayoutProperty(id, "visibility", visibility);
            }

            if (map.getLayer(labelId)) {
              map.setLayoutProperty(labelId, "visibility", visibility);
            }

            if (s.visible[id]) {
              void ensureLoaded.current(map, id);
            }
          }

          if (s.opacity[id] !== p.opacity[id]) {
            const opacity = s.opacity[id];

            if (
              opacity != null &&
              layer.opacityProp &&
              map.getLayer(id)
            ) {
              map.setPaintProperty(
                id,
                layer.opacityProp as
                | "fill-opacity"
                | "line-opacity"
                | "circle-opacity"
                | "raster-opacity"
                | "fill-extrusion-opacity"
                | "heatmap-opacity",
                opacity
              );
            }
          }
        });
      }),

      useMapStore.subscribe((s, p) => {
        const map = mapRef.current;
        if (!map || !isStyleParsed(map)) return;
        if (s.viewMode !== p.viewMode || s.terrain !== p.terrain || s.exaggeration !== p.exaggeration) {
          applyTerrain(map, s.viewMode === "3d", s.terrain, s.exaggeration);
        }
        if (s.viewMode !== p.viewMode || s.terrain !== p.terrain) {
          verifySelectedProjectTerrain();
        }
        if (s.viewMode !== p.viewMode) {
          map.easeTo({ pitch: s.viewMode === "3d" ? Math.max(map.getPitch(), REGION.pitch3d) : 0, duration: 900 });
        }
        if (
          s.hillshade !== p.hillshade ||
          s.terrain !== p.terrain
        ) {
          USABLE_TERRAINS.forEach((t) => {
            const id = `hillshade_${t.id}`;
            if (map.getLayer(id)) map.setLayoutProperty(id, "visibility", s.hillshade && s.terrain === t.id ? "visible" : "none");
          });
        }
        if (
          s.hillshadeAzimuth !== p.hillshadeAzimuth ||
          s.hillshadeAltitude !== p.hillshadeAltitude ||
          s.hillshadeOpacity !== p.hillshadeOpacity ||
          s.hillshadeMultidirectional !== p.hillshadeMultidirectional
        ) {
          const paint = hillshadePaint(s);
          USABLE_TERRAINS.forEach((terrain) => {
            const id = `hillshade_${terrain.id}`;
            if (!map.getLayer(id)) return;
            map.setPaintProperty(id, "hillshade-shadow-color", paint["hillshade-shadow-color"]);
            map.setPaintProperty(id, "hillshade-highlight-color", paint["hillshade-highlight-color"]);
            map.setPaintProperty(id, "hillshade-accent-color", paint["hillshade-accent-color"]);
            map.setPaintProperty(id, "hillshade-illumination-direction", paint["hillshade-illumination-direction"]);
            map.setPaintProperty(id, "hillshade-illumination-altitude", paint["hillshade-illumination-altitude"]);
            map.setPaintProperty(id, "hillshade-method", paint["hillshade-method"]);
          });
        }
      }),

      useMapStore.subscribe((s, p) => {
        if (s.tool === p.tool) return;
        const m = measureRef.current;
        if (!m) return;
        if (!s.tool || s.tool === "identify") {
          if (!s.tool && preserveMeasureResult.current) {
            preserveMeasureResult.current = false;
            return;
          }
          m.clear();
          m.stop();
          setProfile(null);
          return;
        }
        useInterfaceStore.getState().setSelection(null);
        setProfile(null);
        m.start(s.tool);
      }),

      useMapStore.subscribe((s, p) => {
        const map = mapRef.current;

        if (!map || s.basemap === p.basemap) return;

        const target = BASEMAPS.find(
          (b) => b.id === s.basemap && isBasemapUsable(b)
        );

        const previous = BASEMAPS.find(
          (b) => b.id === p.basemap
        );

        if (!target) return;

        const styleOptions = {
          basemap: s.basemap,
          visible: useLayerStore.getState().visible,
          opacity: useLayerStore.getState().opacity,
          hillshade: s.hillshade,
          terrain: s.terrain,
          hillshadeAzimuth: s.hillshadeAzimuth,
          hillshadeAltitude: s.hillshadeAltitude,
          hillshadeOpacity: s.hillshadeOpacity,
          hillshadeMultidirectional: s.hillshadeMultidirectional,
        };

        if (!target.styleUrl && !previous?.styleUrl) {
          const isOrthoMode = s.basemap === "ortho";
const isOrthoAllMode = s.basemap === "ortho_all";

BASEMAPS
  .filter((b) => isBasemapUsable(b) && !b.styleUrl)
  .forEach((b) => {
    const visible = isOrthoAllMode
      ? b.id === "sat" || b.id === "ortho_all"
      : isOrthoMode
        ? b.id === "sat" || b.id === "ortho"
        : b.id === s.basemap;

              const layerId = `bm_${b.id}`;

              if (map.getLayer(layerId)) {
                map.setLayoutProperty(
                  layerId,
                  "visibility",
                  visible ? "visible" : "none"
                );
              }
            });

          return;
        }

        switchBasemapStyle(
          map,
          target,
          styleOptions,
          externalStyleRef.current
        );
      }),

      useInterfaceStore.subscribe((s, p) => {
        if (s.lang !== p.lang) measureRef.current?.setTranslator((k) => translate(s.lang, k));
      }),

      useInterfaceStore.subscribe((s, p) => {
        if (s.selection === p.selection) return;
        const src = mapRef.current?.getSource(SEL_SOURCE) as GeoJSONSource | undefined;
        const f = s.selection?.features[s.selection.index];
        src?.setData({ type: "FeatureCollection", features: f ? [{ type: "Feature", properties: {}, geometry: f.geometry }] : [] });
      }),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  /* ----------------------- marker hover profil ----------------------- */
  const onHoverSample = (s: ProfileSample | null) => {
    const map = mapRef.current;
    if (!map) return;
    if (!s) {
      hoverMarker.current?.remove();
      hoverMarker.current = null;
      return;
    }
    if (!hoverMarker.current) {
      const el = document.createElement("div");
      el.className = "profile-hover-dot";
      hoverMarker.current = new maplibregl.Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(map);
    } else hoverMarker.current.setLngLat([s.lng, s.lat]);
  };

  return (
    <>
      <div className="absolute inset-0">
        {/* .maplibregl-map memaksa position:relative, jadi container diberi wrapper absolut */}
        <div ref={ref} className="h-full w-full" aria-label="Map" />
      </div>
      <ElevationProfile
        data={profile}
        onHoverSample={onHoverSample}
        onClose={() => {
          setProfile(null);
          onHoverSample(null);
          useMapStore.getState().setTool(null);
        }}
      />
    </>
  );
}
