
import type { Lang } from "@/lib/i18n";

export type LocalizedText = Record<Lang, string>;
export type DatasetStatus = "available" | "processing" | "pending";
export type DatasetKind = "vector" | "raster" | "terrain" | "model3d";

export interface DatasetMetadata {
  owner?: string;
  created?: string;
  updated?: string;
  crs?: string;
  resolution?: string;
  extent?: [number, number, number, number];
  method?: string;
  quality?: string;
  year?: string;
}

export interface Dataset {
  id: string;
  title: LocalizedText;
  abstract: LocalizedText;
  kind: DatasetKind;
  format: string;
  coverage: LocalizedText;
  source: string;
  status: DatasetStatus;
  metadata: DatasetMetadata;
  target?: string;
}

export type LayerGroupId =
  | "aoi"
  | "admin"
  | "terrain"
  | "landcover"
  | "landuse"
  | "infrastructure"
  | "buildings"
  | "survey";

export type LayerKind =
  | "fill"
  | "line"
  | "circle"
  | "raster"
  | "fill-extrusion";

export type LayerSource =
  | { type: "geojson"; url: string }
  | { type: "pmtiles"; url: string; sourceLayer: string }
  | {
      type: "raster";
      tiles: string[];
      minzoom?: number;
      maxzoom?: number;
      bounds?: [number, number, number, number];
    };

export interface LayerDef {
  id: string;
  datasetId: string;
  group: LayerGroupId;
  name: LocalizedText;
  kind: LayerKind;
  source: LayerSource;
  paint: Record<string, unknown>;
  opacityProp?: string;
  opacity?: number;
  defaultOn: boolean;
  clickable?: boolean;
  titleField?: string;
  label?: { field: string; size?: number; minzoom?: number };
  legend: {
    color: string;
    shape: "line" | "fill" | "circle" | "raster";
  };
}
