"use client";

import { useEffect, useRef } from "react";
import type { GeoJSONSource, ImageSource } from "maplibre-gl";
import type { TerrainAnalysisResult } from "@/lib/spatial/terrainAnalysis";
import { useMap } from "@/hooks/useMap";
import { useTerrainAnalysisStore } from "@/stores/terrainAnalysisStore";

const RASTER_SOURCE = "__terrain_analysis_raster";
const RASTER_LAYER = "__terrain_analysis_raster_layer";
const CONTOUR_SOURCE = "__terrain_analysis_contours";
const CONTOUR_LAYER = "__terrain_analysis_contour_layer";
const CONTOUR_LABEL_LAYER = "__terrain_analysis_contour_labels";

function removeLayersAndSource(
  map: NonNullable<ReturnType<typeof useMap>>,
  sourceId: string,
  layerIds: string[]
): void {
  for (const id of layerIds) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(sourceId)) map.removeSource(sourceId);
}

function synchronizeMap(
  map: NonNullable<ReturnType<typeof useMap>>,
  result: TerrainAnalysisResult | null,
  visible: boolean,
  opacity: number
): void {
  if (!map.isStyleLoaded()) return;

  if (!result) {
    removeLayersAndSource(map, RASTER_SOURCE, [RASTER_LAYER]);
    removeLayersAndSource(map, CONTOUR_SOURCE, [
      CONTOUR_LABEL_LAYER,
      CONTOUR_LAYER,
    ]);
    return;
  }

  if (result.kind === "contours") {
    removeLayersAndSource(map, RASTER_SOURCE, [RASTER_LAYER]);
    const source = map.getSource(CONTOUR_SOURCE);
    if (source?.type === "geojson") {
      (source as GeoJSONSource).setData(result.geojson);
    } else {
      if (source) removeLayersAndSource(map, CONTOUR_SOURCE, [
        CONTOUR_LABEL_LAYER,
        CONTOUR_LAYER,
      ]);
      map.addSource(CONTOUR_SOURCE, {
        type: "geojson",
        data: result.geojson,
      });
    }

    if (!map.getLayer(CONTOUR_LAYER)) {
      map.addLayer({
        id: CONTOUR_LAYER,
        type: "line",
        source: CONTOUR_SOURCE,
        paint: {
          "line-color": result.color,
          "line-width": [
            "case",
            ["get", "major"],
            result.width * 1.6,
            result.width,
          ],
          "line-opacity": opacity,
        },
        layout: {
          visibility: visible ? "visible" : "none",
          "line-cap": "round",
          "line-join": "round",
        },
      });
    } else {
      map.setPaintProperty(CONTOUR_LAYER, "line-color", result.color);
      map.setPaintProperty(CONTOUR_LAYER, "line-width", [
        "case",
        ["get", "major"],
        result.width * 1.6,
        result.width,
      ]);
      map.setPaintProperty(CONTOUR_LAYER, "line-opacity", opacity);
      map.setLayoutProperty(
        CONTOUR_LAYER,
        "visibility",
        visible ? "visible" : "none"
      );
    }

    if (!map.getLayer(CONTOUR_LABEL_LAYER)) {
      map.addLayer({
        id: CONTOUR_LABEL_LAYER,
        type: "symbol",
        source: CONTOUR_SOURCE,
        layout: {
          visibility: visible && result.labels ? "visible" : "none",
          "symbol-placement": "line",
          "symbol-spacing": 240,
          "text-field": ["get", "label"],
          "text-size": 10,
          "text-keep-upright": true,
        },
        paint: {
          "text-color": result.color,
          "text-halo-color": "#071B1E",
          "text-halo-width": 1.2,
          "text-opacity": opacity,
        },
      });
    } else {
      map.setLayoutProperty(
        CONTOUR_LABEL_LAYER,
        "visibility",
        visible && result.labels ? "visible" : "none"
      );
      map.setPaintProperty(CONTOUR_LABEL_LAYER, "text-color", result.color);
      map.setPaintProperty(CONTOUR_LABEL_LAYER, "text-opacity", opacity);
    }
    return;
  }

  removeLayersAndSource(map, CONTOUR_SOURCE, [
    CONTOUR_LABEL_LAYER,
    CONTOUR_LAYER,
  ]);
  const source = map.getSource(RASTER_SOURCE);
  if (source?.type === "image") {
    (source as ImageSource).updateImage({
      url: result.dataUrl,
      coordinates: result.coordinates,
    });
  } else {
    if (source) removeLayersAndSource(map, RASTER_SOURCE, [RASTER_LAYER]);
    map.addSource(RASTER_SOURCE, {
      type: "image",
      url: result.dataUrl,
      coordinates: result.coordinates,
    });
  }

  if (!map.getLayer(RASTER_LAYER)) {
    map.addLayer({
      id: RASTER_LAYER,
      type: "raster",
      source: RASTER_SOURCE,
      paint: { "raster-opacity": opacity },
      layout: { visibility: visible ? "visible" : "none" },
    });
  } else {
    map.setPaintProperty(RASTER_LAYER, "raster-opacity", opacity);
    map.setLayoutProperty(
      RASTER_LAYER,
      "visibility",
      visible ? "visible" : "none"
    );
  }
}

export default function TerrainAnalysisOverlay() {
  const map = useMap();
  const result = useTerrainAnalysisStore((state) => state.result);
  const visible = useTerrainAnalysisStore((state) => state.visible);
  const opacity = useTerrainAnalysisStore((state) => state.opacity);
  const syncRef = useRef<() => void>(() => {});

  syncRef.current = () => {
    if (map) synchronizeMap(map, result, visible, opacity);
  };

  useEffect(() => {
    if (!map) return;
    const synchronize = () => syncRef.current();
    map.on("style.load", synchronize);
    synchronize();
    return () => {
      map.off("style.load", synchronize);
      if (map.getStyle()) {
        removeLayersAndSource(map, RASTER_SOURCE, [RASTER_LAYER]);
        removeLayersAndSource(map, CONTOUR_SOURCE, [
          CONTOUR_LABEL_LAYER,
          CONTOUR_LAYER,
        ]);
      }
    };
  }, [map]);

  useEffect(() => {
    if (map?.isStyleLoaded()) synchronizeMap(map, result, visible, opacity);
  }, [map, result, visible, opacity]);

  return null;
}
