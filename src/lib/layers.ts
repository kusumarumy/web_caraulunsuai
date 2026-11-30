
import type {
  LayerDef,
  LayerGroupId,
  LocalizedText,
} from "@/types/layer";
import { isAvailable } from "./catalog";
import { R2 } from "./config";

const vec = (name: string) => `/data/geojson/${name}`;

const r2 = (path: string) =>
  R2 ? `${R2}/${path.replace(/^\/+/, "")}` : "";

export const LAYER_GROUPS: {
  id: LayerGroupId;
  name: LocalizedText;
  color: string;
}[] = [
  {
    id: "aoi",
    name: {
      id: "Area Studi",
      en: "Study Area",
      pt: "Área de Estudo",
    },
    color: "#C084FC",
  },
  {
    id: "terrain",
    name: {
      id: "Topografi",
      en: "Topography",
      pt: "Topografia",
    },
    color: "#F2C14E",
  },
  {
    id: "survey",
    name: {
      id: "Titik Kontrol Survei",
      en: "Survey Control Points",
      pt: "Pontos de Controlo Topográfico",
    },
    color: "#F97316",
  },
  {
    id: "infrastructure",
    name: {
      id: "Infrastruktur",
      en: "Infrastructure",
      pt: "Infraestrutura",
    },
    color: "#FB923C",
  },
];
export const LAYERS: LayerDef[] = [
  {
  id: "aoi_fotoudara",
  datasetId: "aoi_fotoudara",
  group: "aoi",
  name: {
    id: "AOI Foto Udara",
    en: "Aerial Photography AOI",
    pt: "AOI de Fotografia Aérea",
  },
  kind: "line",
  source: {
    type: "geojson",
    url: vec("aoi_fotoudara.geojson"),
  },
  paint: {
    "line-color": "#C084FC",
    "line-width": 2.5,
    "line-dasharray": [3, 2],
  },
  defaultOn: true,
  clickable: true,
  legend: {
    color: "#C084FC",
    shape: "line",
  },
},

{
  id: "aoi_lidar",
  datasetId: "aoi_lidar",
  group: "aoi",
  name: {
    id: "AOI LiDAR",
    en: "LiDAR AOI",
    pt: "AOI LiDAR",
  },
  kind: "line",
  source: {
    type: "geojson",
    url: vec("aoi_lidar.geojson"),
  },
  paint: {
    "line-color": "#F59E0B",
    "line-width": 2.5,
    "line-dasharray": [3, 2],
  },
  defaultOn: true,
  clickable: true,
  legend: {
    color: "#F59E0B",
    shape: "line",
  },
},

  // ----------------------------------------
  // TOPOGRAPHY
  // ----------------------------------------

  {
    id: "contour_caraulun",
    datasetId: "contour_caraulun",
    group: "terrain",
    name: {
      id: "Kontur Elevasi Caraulun",
      en: "Caraulun Elevation Contours",
      pt: "Curvas de Nível de Caraulun",
    },
    kind: "line",
    source: {
      type: "geojson",
      url: vec("contour_caraulun.geojson"),
    },
    paint: {
      "line-color": "#E8B94F",
      "line-width": 0.9,
      "line-opacity": 0.65,
    },
    opacityProp: "line-opacity",
    opacity: 0.65,
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#E8B94F",
      shape: "line",
    },
  },

  {
    id: "contour_suai",
    datasetId: "contour_suai",
    group: "terrain",
    name: {
      id: "Kontur Elevasi Suai",
      en: "Suai Elevation Contours",
      pt: "Curvas de Nível de Suai",
    },
    kind: "line",
    source: {
      type: "geojson",
      url: vec("contour_suai.geojson"),
    },
    paint: {
      "line-color": "#F2C14E",
      "line-width": 0.9,
      "line-opacity": 0.65,
    },
    opacityProp: "line-opacity",
    opacity: 0.65,
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#F2C14E",
      shape: "line",
    },
  },
  {
    id: "kontur_area",
    datasetId: "kontur_area",
    group: "terrain",
    name: {
      id: "Kontur Elevasi Area",
      en: "Area Elevation Contours",
      pt: "Curvas de Nível da Área",
    },
    kind: "line",
    source: {
      type: "geojson",
      url: r2("vektor/kontur_area.geojson"),
    },
    paint: {
      "line-color": "#A78BFA",
      "line-width": 1,
      "line-opacity": 0.7,
    },
    opacityProp: "line-opacity",
    opacity: 0.7,
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#A78BFA",
      shape: "line",
    },
  },
  // ----------------------------------------
  // SURVEY CONTROL POINTS
  // ----------------------------------------

  {
    id: "bm",
    datasetId: "bm",
    group: "survey",
    name: {
      id: "Benchmark (BM)",
      en: "Benchmark (BM)",
      pt: "Marco de Referência (BM)",
    },
    kind: "circle",
    source: {
      type: "geojson",
      url: vec("bm.geojson"),
    },
    paint: {
      "circle-radius": 5,
      "circle-color": "#F97316",
      "circle-stroke-color": "#FFFFFF",
      "circle-stroke-width": 1.5,
    },
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#F97316",
      shape: "circle",
    },
  },

  {
    id: "cp",
    datasetId: "cp",
    group: "survey",
    name: {
      id: "Control Point (CP)",
      en: "Control Point (CP)",
      pt: "Ponto de Controlo (CP)",
    },
    kind: "circle",
    source: {
      type: "geojson",
      url: vec("cp.geojson"),
    },
    paint: {
      "circle-radius": 5,
      "circle-color": "#22D3EE",
      "circle-stroke-color": "#FFFFFF",
      "circle-stroke-width": 1.5,
    },
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#22D3EE",
      shape: "circle",
    },
  },

  // ----------------------------------------
  // INFRASTRUCTURE
  // ----------------------------------------

  {
    id: "dam_caraulun",
    datasetId: "dam_caraulun",
    group: "infrastructure",
    name: {
      id: "Bendungan Caraulun",
      en: "Caraulun Dam",
      pt: "Barragem de Caraulun",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("dam_caraulun.geojson"),
    },
    paint: {
      "fill-color": "#F97316",
      "fill-opacity": 0.35,
      "fill-outline-color": "#FB923C",
    },
    opacityProp: "fill-opacity",
    opacity: 0.35,
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#F97316",
      shape: "fill",
    },
  },

  {
    id: "dam_suai",
    datasetId: "dam_suai",
    group: "infrastructure",
    name: {
      id: "Bendungan Suai",
      en: "Suai Dam",
      pt: "Barragem de Suai",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("dam_suai.geojson"),
    },
    paint: {
      "fill-color": "#FB923C",
      "fill-opacity": 0.35,
      "fill-outline-color": "#FDBA74",
    },
    opacityProp: "fill-opacity",
    opacity: 0.35,
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#FB923C",
      shape: "fill",
    },
  },
];

// ==========================================
// LAYER INDEX & AVAILABILITY
// ==========================================

export const LAYER_BY_ID: Record<string, LayerDef> =
  Object.fromEntries(
    LAYERS.map((layer) => [layer.id, layer])
  );

export const isLayerAvailable = (layer: LayerDef) =>
  isAvailable(layer.datasetId);

export const AVAILABLE_LAYERS = LAYERS.filter(isLayerAvailable);

export const layersOfGroup = (group: LayerGroupId) =>
  LAYERS.filter((layer) => layer.group === group);
