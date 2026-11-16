import {
  buffer as turfBuffer,
  difference as turfDifference,
  distance,
  featureCollection,
  flattenEach,
  intersect as turfIntersect,
  lineString,
  nearestPointOnLine,
  polygonToLine,
  union as turfUnion,
} from "@turf/turf";
import type {
  Feature,
  FeatureCollection,
  Geometry,
  LineString,
  MultiPolygon,
  Point,
  Polygon,
  Position,
} from "geojson";
import type { QueryClient } from "@tanstack/react-query";
import { AVAILABLE_LAYERS, LAYER_BY_ID } from "@/lib/layers";
import { fetchGeoJSON } from "@/lib/map";
import type {
  SpatialAnalysisMode,
  SpatialAnalysisResult,
  VectorOverlayOperation,
} from "@/stores/spatialAnalysisStore";

export const BUFFER_LAYER_IDS = [
  "aoi_fotoudara",
  "aoi_lidar",
  "dam_caraulun",
  "dam_suai",
  "bm",
  "cp",
] as const;

export const POLYGON_LAYER_IDS = [
  "aoi_fotoudara",
  "aoi_lidar",
  "dam_caraulun",
  "dam_suai",
] as const;

export const POINT_LAYER_IDS = ["bm", "cp"] as const;

function isFeatureCollection(value: unknown): value is FeatureCollection {
  if (!value || typeof value !== "object") return false;
  const collection = value as FeatureCollection;
  return (
    collection.type === "FeatureCollection" &&
    Array.isArray(collection.features) &&
    collection.features.every(
      (feature) =>
        feature?.type === "Feature" &&
        !!feature.geometry &&
        typeof feature.geometry.type === "string"
    )
  );
}

function isPolygonFeature(
  feature: Feature
): feature is Feature<Polygon | MultiPolygon> {
  return (
    feature.geometry?.type === "Polygon" ||
    feature.geometry?.type === "MultiPolygon"
  );
}

function isPointFeature(feature: Feature): feature is Feature<Point> {
  return feature.geometry?.type === "Point";
}

function isLineFeature(feature: Feature): feature is Feature<LineString> {
  return feature.geometry?.type === "LineString";
}

async function loadLayer(
  queryClient: QueryClient,
  layerId: string
): Promise<FeatureCollection> {
  const layer = AVAILABLE_LAYERS.find((candidate) => candidate.id === layerId);
  if (!layer) throw new Error(`Layer "${layerId}" tidak tersedia untuk analisis.`);
  if (layer.source.type !== "geojson") {
    throw new Error(`Layer "${layerId}" bukan sumber GeoJSON.`);
  }
  const collection = await fetchGeoJSON(queryClient, layer.source.url);
  if (!isFeatureCollection(collection) || collection.features.length === 0) {
    throw new Error(`Layer "${layerId}" tidak memiliki GeoJSON valid untuk diproses.`);
  }
  return collection;
}

function layerName(layerId: string): string {
  return LAYER_BY_ID[layerId]?.name.id ?? layerId;
}

function createResult(
  mode: SpatialAnalysisMode,
  operation: SpatialAnalysisResult["operation"],
  geojson: FeatureCollection,
  sourceLayerIds: string[],
  parameters: Record<string, string | number>,
  distanceSummary?: SpatialAnalysisResult["distanceSummary"]
): SpatialAnalysisResult {
  const generatedAt = new Date().toISOString();
  const analysisId = `spatial-${Date.now()}`;
  const annotatedGeoJson: FeatureCollection = {
    ...geojson,
    features: geojson.features.map((feature, index) => ({
      ...feature,
      properties: {
        ...(feature.properties ?? {}),
        analysis_id: analysisId,
        analysis_operation: operation,
        analysis_sources: sourceLayerIds.join(","),
        analysis_parameters: JSON.stringify(parameters),
        analysis_generated_at: generatedAt,
        analysis_feature_index: index,
      },
    })),
  };
  return {
    mode,
    operation,
    geojson: annotatedGeoJson,
    sourceLayerIds,
    parameters,
    featureCount: annotatedGeoJson.features.length,
    ...(distanceSummary ? { distanceSummary } : {}),
    generatedAt,
  };
}

function requirePolygonFeatures(
  collection: FeatureCollection,
  layerId: string
): Feature<Polygon | MultiPolygon>[] {
  if (!collection.features.every(isPolygonFeature)) {
    throw new Error(
      `Overlay hanya menerima geometri Polygon/MultiPolygon; layer "${layerId}" memiliki geometri lain.`
    );
  }
  return collection.features;
}

function withProperties<T extends Geometry>(
  feature: Feature<T>,
  properties: Record<string, string | number>
): Feature<T> {
  return {
    ...feature,
    properties: { ...(feature.properties ?? {}), ...properties },
  };
}

export async function runBuffer(
  queryClient: QueryClient,
  layerId: string,
  radiusMeters: number
): Promise<SpatialAnalysisResult> {
  if (!BUFFER_LAYER_IDS.includes(layerId as (typeof BUFFER_LAYER_IDS)[number])) {
    throw new Error("Layer ini tidak didukung untuk operasi buffer.");
  }
  if (!Number.isFinite(radiusMeters) || radiusMeters <= 0 || radiusMeters > 50_000) {
    throw new Error("Jarak buffer harus lebih dari 0 hingga 50.000 meter.");
  }

  const input = await loadLayer(queryClient, layerId);
  let output: FeatureCollection | undefined;
  try {
    output = turfBuffer(input, radiusMeters, {
      units: "meters",
      steps: 16,
    }) ?? undefined;
  } catch (error) {
    throw new Error(
      `Buffer pada layer "${layerName(layerId)}" gagal: ${
        error instanceof Error ? error.message : "geometri tidak valid"
      }`
    );
  }
  if (!output || output.features.length === 0) {
    throw new Error("Buffer tidak menghasilkan geometri.");
  }

  return createResult(
    "buffer-overlay",
    "buffer",
    output,
    [layerId],
    { radiusMeters, units: "meters", steps: 16 }
  );
}

export async function runPolygonOverlay(
  queryClient: QueryClient,
  operation: Exclude<VectorOverlayOperation, "buffer">,
  firstLayerId: string,
  secondLayerId: string
): Promise<SpatialAnalysisResult> {
  if (
    !POLYGON_LAYER_IDS.includes(firstLayerId as (typeof POLYGON_LAYER_IDS)[number]) ||
    !POLYGON_LAYER_IDS.includes(secondLayerId as (typeof POLYGON_LAYER_IDS)[number])
  ) {
    throw new Error("Overlay hanya tersedia untuk layer polygon proyek.");
  }
  if (firstLayerId === secondLayerId) {
    throw new Error("Pilih dua layer polygon yang berbeda untuk overlay.");
  }

  const [firstCollection, secondCollection] = await Promise.all([
    loadLayer(queryClient, firstLayerId),
    loadLayer(queryClient, secondLayerId),
  ]);
  const firstFeatures = requirePolygonFeatures(firstCollection, firstLayerId);
  const secondFeatures = requirePolygonFeatures(secondCollection, secondLayerId);
  const output: Feature<Polygon | MultiPolygon>[] = [];

  try {
    if (operation === "intersection") {
      for (const first of firstFeatures) {
        for (const second of secondFeatures) {
          const result = turfIntersect(featureCollection([first, second]));
          if (result) {
            output.push(
              withProperties(result, {
                source_a: firstLayerId,
                source_b: secondLayerId,
              })
            );
          }
        }
      }
    } else if (operation === "difference") {
      for (let index = 0; index < firstFeatures.length; index++) {
        let remaining: Feature<Polygon | MultiPolygon> | null =
          firstFeatures[index];
        for (const second of secondFeatures) {
          if (!remaining) break;
          remaining = turfDifference(featureCollection([remaining, second]));
        }
        if (remaining) {
          output.push(
            withProperties(remaining, {
              source_a: firstLayerId,
              source_a_feature: index,
              source_b: secondLayerId,
            })
          );
        }
      }
    } else {
      const allFeatures = [...firstFeatures, ...secondFeatures];
      let merged: Feature<Polygon | MultiPolygon> = allFeatures[0];
      for (const next of allFeatures.slice(1)) {
        const result = turfUnion(featureCollection([merged, next]));
        if (!result) throw new Error("Union tidak menghasilkan geometri.");
        merged = result;
      }
      output.push(
        withProperties(merged, {
          source_a: firstLayerId,
          source_b: secondLayerId,
          input_features: allFeatures.length,
        })
      );
    }
  } catch (error) {
    throw new Error(
      `Operasi ${operation} gagal: ${
        error instanceof Error ? error.message : "geometri polygon tidak valid"
      }`
    );
  }

  if (output.length === 0) {
    throw new Error(
      operation === "intersection"
        ? "Kedua layer tidak memiliki area yang beririsan."
        : "Operasi overlay tidak menghasilkan geometri."
    );
  }

  return createResult(
    "buffer-overlay",
    operation,
    featureCollection(output),
    [firstLayerId, secondLayerId],
    { operation }
  );
}

export async function runProximity(
  queryClient: QueryClient,
  pointLayerId: string,
  polygonLayerId: string,
  maximumDistanceMeters: number
): Promise<SpatialAnalysisResult> {
  if (!POINT_LAYER_IDS.includes(pointLayerId as (typeof POINT_LAYER_IDS)[number])) {
    throw new Error("Pilih layer titik kontrol BM atau CP sebagai sumber.");
  }
  if (
    !POLYGON_LAYER_IDS.includes(
      polygonLayerId as (typeof POLYGON_LAYER_IDS)[number]
    )
  ) {
    throw new Error("Pilih layer polygon sebagai target analisis proximity.");
  }
  if (
    !Number.isFinite(maximumDistanceMeters) ||
    maximumDistanceMeters < 0 ||
    maximumDistanceMeters > 500_000
  ) {
    throw new Error("Batas jarak harus berada antara 0 dan 500.000 meter.");
  }

  const [pointCollection, polygonCollection] = await Promise.all([
    loadLayer(queryClient, pointLayerId),
    loadLayer(queryClient, polygonLayerId),
  ]);
  if (!pointCollection.features.every(isPointFeature)) {
    throw new Error(`Layer "${pointLayerId}" harus berisi geometri Point.`);
  }
  const points = pointCollection.features;
  const polygons = requirePolygonFeatures(polygonCollection, polygonLayerId);
  const output: Feature[] = [];
  const distances: number[] = [];

  for (let pointIndex = 0; pointIndex < points.length; pointIndex++) {
    const source = points[pointIndex];
    let nearestPosition: Position | null = null;
    let nearestDistance = Infinity;
    let nearestPolygonIndex = -1;

    for (let polygonIndex = 0; polygonIndex < polygons.length; polygonIndex++) {
      const boundary = polygonToLine(polygons[polygonIndex]);
      flattenEach(boundary, (lineFeature) => {
        if (!isLineFeature(lineFeature)) return;
        const nearest = nearestPointOnLine(lineFeature, source);
        const distanceMeters = distance(source, nearest, { units: "meters" });
        if (distanceMeters < nearestDistance) {
          nearestDistance = distanceMeters;
          nearestPosition = nearest.geometry.coordinates;
          nearestPolygonIndex = polygonIndex;
        }
      });
    }

    if (
      nearestPosition &&
      (maximumDistanceMeters === 0 || nearestDistance <= maximumDistanceMeters)
    ) {
      output.push(
        lineString(
          [source.geometry.coordinates, nearestPosition],
          {
            source_layer: pointLayerId,
            source_feature: String(source.id ?? pointIndex),
            target_layer: polygonLayerId,
            target_feature: nearestPolygonIndex,
            distance_m: nearestDistance,
          }
        )
      );
      distances.push(nearestDistance);
    }
  }

  if (output.length === 0) {
    throw new Error(
      "Tidak ada titik yang memenuhi batas jarak ke batas polygon target."
    );
  }

  const distanceSummary = {
    minimumMeters: Math.min(...distances),
    averageMeters:
      distances.reduce((total, value) => total + value, 0) / distances.length,
    maximumMeters: Math.max(...distances),
  };
  return createResult(
    "proximity",
    "proximity",
    featureCollection(output),
    [pointLayerId, polygonLayerId],
    { maximumDistanceMeters, units: "meters" },
    distanceSummary
  );
}
