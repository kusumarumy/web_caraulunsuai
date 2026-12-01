import * as maplibregl from "maplibre-gl";

import type {
  Map as MLMap,
  StyleSpecification,
  LayerSpecification,
} from "maplibre-gl";
import { Protocol } from "pmtiles";
import type { QueryClient } from "@tanstack/react-query";
import type { FeatureCollection } from "geojson";
import { GLYPHS_URL } from "./config";
import { BASEMAPS, TERRAINS, isBasemapUsable, isTerrainUsable, type TerrainOption } from "./basemaps";
import { AVAILABLE_LAYERS } from "./layers";
import { isWGS84GeoJSON, reprojectGeoJSON } from "./spatial/reproject";
import type { LayerDef } from "@/types/layer";

// MapLibre v6 memuat web worker (tempat GeoJSON di-parse) sebagai ES module terpisah.
// Setelah dibundel Next.js, URL default worker tidak valid sehingga server membalas
// HTML 404 dan GeoJSON tidak pernah dirender. Arahkan ke salinan statis di public/maplibre/
// (disalin oleh scripts/copy-maplibre-worker.mjs saat install/dev/build).
export const MAPLIBRE_WORKER_URL = "/maplibre/maplibre-gl-worker.mjs";

let pmtilesRegistered = false;
export function registerProtocols() {
  if (pmtilesRegistered) return;
  // Wajib dipanggil sebelum instance Map pertama dibuat.
  maplibregl.setWorkerUrl(new URL(MAPLIBRE_WORKER_URL, window.location.href).href);
  const protocol = new Protocol();
  maplibregl.addProtocol("pmtiles", protocol.tile);
  pmtilesRegistered = true;
}
const EMPTY_FC: FeatureCollection = { type: "FeatureCollection", features: [] };
export const SEL_SOURCE = "__selection";
export const USABLE_TERRAINS = Object.values(TERRAINS).filter(isTerrainUsable);
export const mapLayerIds = (l: LayerDef) => [l.id, ...(l.label ? [`${l.id}__label`] : [])];
export const CLICKABLE_LAYER_IDS = AVAILABLE_LAYERS.filter((l) => l.clickable).map((l) => l.id);

export function hillshadePaint(opts: {
  hillshadeAzimuth: number;
  hillshadeAltitude: number;
  hillshadeOpacity: number;
  hillshadeMultidirectional: boolean;
}) {
  const opacity = Math.max(0, Math.min(1, opts.hillshadeOpacity));
  return {
    "hillshade-shadow-color": `rgba(4,22,26,${opacity})`,
    "hillshade-highlight-color": `rgba(217,255,245,${opacity})`,
    "hillshade-accent-color": `rgba(11,59,58,${opacity})`,
    "hillshade-illumination-direction": opts.hillshadeAzimuth,
    "hillshade-illumination-altitude": opts.hillshadeAltitude,
    "hillshade-method": opts.hillshadeMultidirectional
      ? "multidirectional"
      : "standard",
    "hillshade-exaggeration": 0.45,
  } as const;
}

export function buildStyle(opts: {
  basemap: string;
  visible: Record<string, boolean>;
  opacity: Record<string, number>;
  hillshade: boolean;
  terrain: TerrainOption["id"];
  hillshadeAzimuth: number;
  hillshadeAltitude: number;
  hillshadeOpacity: number;
  hillshadeMultidirectional: boolean;
}): StyleSpecification {
  const sources: StyleSpecification["sources"] = {};
  const layers: LayerSpecification[] = [
    { id: "bg", type: "background", paint: { "background-color": "#071B1E" } },
  ];
  for (const b of BASEMAPS.filter(
  (b) => isBasemapUsable(b) && !b.styleUrl
)) {
  sources[`bm_${b.id}`] = {
    type: "raster",
    tiles: b.tiles,
    tileSize: 256,
    attribution: b.attribution,
    ...(b.minzoom != null ? { minzoom: b.minzoom } : {}),
    ...(b.maxzoom != null ? { maxzoom: b.maxzoom } : {}),
  };

  const visible =
  opts.basemap === "ortho_all"
    ? b.id === "sat" || b.id === "ortho_all"
    : opts.basemap === "ortho"
      ? b.id === "sat" || b.id === "ortho"
      : b.id === opts.basemap;


layers.push({
  id: `bm_${b.id}`,
  type: "raster",
  source: `bm_${b.id}`,
  layout: {
    visibility: visible ? "visible" : "none",
  },
  paint: {
    // Hilangkan efek transisi antar-tile
    "raster-fade-duration": 0,

    // Rendering raster lebih konsisten
    "raster-resampling": "linear",

    // Pastikan raster tidak mengalami perubahan opacity
    "raster-opacity": 1,
  },
});

}
  for (const t of USABLE_TERRAINS) {
    const dem = {
      type: "raster-dem" as const,
      tiles: t.tiles,
      encoding: t.encoding,
      tileSize: 256,
      minzoom: t.minzoom,
      maxzoom: t.maxzoom,
      bounds: t.bounds,
    };
    sources[`terrain_${t.id}`] = { ...dem };
    sources[`hs_${t.id}`] = { ...dem };
    layers.push({
      id: `hillshade_${t.id}`,
      type: "hillshade",
      source: `hs_${t.id}`,
      layout: { visibility: opts.hillshade && opts.terrain === t.id ? "visible" : "none" },
      paint: hillshadePaint(opts),
    });
  }
  for (const l of AVAILABLE_LAYERS) {
    const vis = opts.visible[l.id] ? "visible" : "none";
    const paint = { ...l.paint, ...(l.opacityProp && opts.opacity[l.id] != null ? { [l.opacityProp]: opts.opacity[l.id] } : {}) };
    if (l.source.type === "raster") {
      sources[l.id] = {
        type: "raster",
        tiles: l.source.tiles,
        tileSize: 256,
        minzoom: l.source.minzoom ?? 0,
        maxzoom: l.source.maxzoom ?? 22,
        ...(l.source.bounds ? { bounds: l.source.bounds } : {}),
      };
    } else if (l.source.type === "pmtiles") {
      sources[l.id] = { type: "vector", url: `pmtiles://${l.source.url}` };
    } else {
      sources[l.id] = { type: "geojson", data: EMPTY_FC };
    }
    const base = {
      id: l.id,
      source: l.id,
      ...(l.source.type === "pmtiles" ? { "source-layer": l.source.sourceLayer } : {}),
      layout: { visibility: vis },
      paint,
    };
    layers.push({ ...base, type: l.kind } as LayerSpecification);
    if (l.label) {
      layers.push({
        id: `${l.id}__label`,
        type: "symbol",
        source: l.id,
        ...(l.source.type === "pmtiles" ? { "source-layer": l.source.sourceLayer } : {}),
        minzoom: l.label.minzoom ?? 0,
        layout: {
          visibility: vis,
          "text-field": ["get", l.label.field],
          "text-size": l.label.size ?? 11,
          "symbol-placement": l.kind === "line" ? "line" : "point",
        },
        paint: { "text-color": "#E8F1EF", "text-halo-color": "#071B1E", "text-halo-width": 1.4 },
      } as LayerSpecification);
    }
  }
  sources[SEL_SOURCE] = { type: "geojson", data: EMPTY_FC };
  layers.push(
    { id: "__sel_fill", type: "fill", source: SEL_SOURCE, filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#22D3EE", "fill-opacity": 0.18 } },
    { id: "__sel_line", type: "line", source: SEL_SOURCE, filter: ["!=", ["geometry-type"], "Point"], paint: { "line-color": "#22D3EE", "line-width": 3, "line-blur": 0.5 } },
    { id: "__sel_point", type: "circle", source: SEL_SOURCE, filter: ["==", ["geometry-type"], "Point"], paint: { "circle-radius": 7, "circle-color": "rgba(34,211,238,.25)", "circle-stroke-color": "#22D3EE", "circle-stroke-width": 2.5 } }
  );
  return { version: 8, glyphs: GLYPHS_URL, sources, layers };
}
export async function fetchGeoJSON(qc: QueryClient, url: string) {
  return qc.fetchQuery({
    queryKey: ["geojson", url],
    staleTime: Infinity,
    queryFn: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const gj = await res.json();
      return isWGS84GeoJSON(gj) ? gj : reprojectGeoJSON(gj);
    },
  });
}

export function applyTerrain(
  map: MLMap,
  on: boolean,
  terrain: TerrainOption["id"],
  exaggeration: number
) {
  const id = `terrain_${terrain}`;

  if (!on || !map.getSource(id)) {
    map.setTerrain(null);
    return;
  }

  try {
    map.setTerrain({
      source: id,
      exaggeration,
    });

    console.log("Terrain berhasil diaktifkan:", id);
  } catch (error) {
    console.error("Gagal mengaktifkan terrain:", error);
  }
}
export function applySky(map: MLMap) {
  map.setSky({
    "sky-color": "#0B2E33",
    "horizon-color": "#0F4A4A",
    "fog-color": "#071B1E",
    "sky-horizon-blend": 0.6,
    "horizon-fog-blend": 0.5,
    "fog-ground-blend": 0.35,
  });
}
