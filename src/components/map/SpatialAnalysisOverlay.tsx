"use client";

import { useEffect, useRef } from "react";
import type { GeoJSONSource } from "maplibre-gl";
import { useMap } from "@/hooks/useMap";
import { useSpatialAnalysisStore } from "@/stores/spatialAnalysisStore";

const SOURCE_ID = "__spatial_analysis_result";
const FILL_LAYER_ID = "__spatial_analysis_fill";
const LINE_LAYER_ID = "__spatial_analysis_line";
const POINT_LAYER_ID = "__spatial_analysis_point";

function synchronizeMap(
  map: NonNullable<ReturnType<typeof useMap>>,
  result: ReturnType<typeof useSpatialAnalysisStore.getState>["result"],
  visible: boolean,
  opacity: number
): void {
  if (!map.isStyleLoaded()) return;
  if (!result) {
    for (const layerId of [POINT_LAYER_ID, LINE_LAYER_ID, FILL_LAYER_ID]) {
      if (map.getLayer(layerId)) map.removeLayer(layerId);
    }
    if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
    return;
  }

  const source = map.getSource(SOURCE_ID);
  if (source?.type === "geojson") {
    (source as GeoJSONSource).setData(result.geojson);
  } else {
    if (source) map.removeSource(SOURCE_ID);
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data: result.geojson,
    });
  }

  if (!map.getLayer(FILL_LAYER_ID)) {
    map.addLayer({
      id: FILL_LAYER_ID,
      type: "fill",
      source: SOURCE_ID,
      filter: ["==", ["geometry-type"], "Polygon"],
      paint: {
        "fill-color": "#f97316",
        "fill-opacity": opacity * 0.3,
        "fill-outline-color": "#fb923c",
      },
      layout: { visibility: visible ? "visible" : "none" },
    });
  } else {
    map.setPaintProperty(FILL_LAYER_ID, "fill-opacity", opacity * 0.3);
    map.setLayoutProperty(
      FILL_LAYER_ID,
      "visibility",
      visible ? "visible" : "none"
    );
  }

  if (!map.getLayer(LINE_LAYER_ID)) {
    map.addLayer({
      id: LINE_LAYER_ID,
      type: "line",
      source: SOURCE_ID,
      filter: ["!=", ["geometry-type"], "Point"],
      paint: {
        "line-color": "#f97316",
        "line-width": 2.5,
        "line-opacity": opacity,
      },
      layout: {
        visibility: visible ? "visible" : "none",
        "line-cap": "round",
        "line-join": "round",
      },
    });
  } else {
    map.setPaintProperty(LINE_LAYER_ID, "line-opacity", opacity);
    map.setLayoutProperty(
      LINE_LAYER_ID,
      "visibility",
      visible ? "visible" : "none"
    );
  }

  if (!map.getLayer(POINT_LAYER_ID)) {
    map.addLayer({
      id: POINT_LAYER_ID,
      type: "circle",
      source: SOURCE_ID,
      filter: ["==", ["geometry-type"], "Point"],
      paint: {
        "circle-radius": 6,
        "circle-color": "#f97316",
        "circle-stroke-color": "#fff7ed",
        "circle-stroke-width": 1.5,
        "circle-opacity": opacity,
      },
      layout: { visibility: visible ? "visible" : "none" },
    });
  } else {
    map.setPaintProperty(POINT_LAYER_ID, "circle-opacity", opacity);
    map.setLayoutProperty(
      POINT_LAYER_ID,
      "visibility",
      visible ? "visible" : "none"
    );
  }
}

export default function SpatialAnalysisOverlay() {
  const map = useMap();
  const result = useSpatialAnalysisStore((state) => state.result);
  const visible = useSpatialAnalysisStore((state) => state.visible);
  const opacity = useSpatialAnalysisStore((state) => state.opacity);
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
        for (const layerId of [POINT_LAYER_ID, LINE_LAYER_ID, FILL_LAYER_ID]) {
          if (map.getLayer(layerId)) map.removeLayer(layerId);
        }
        if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);
      }
    };
  }, [map]);

  useEffect(() => {
    if (map?.isStyleLoaded()) synchronizeMap(map, result, visible, opacity);
  }, [map, result, visible, opacity]);

  return null;
}
