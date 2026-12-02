
import type {
  LayerDef,
  LayerGroupId,
  LocalizedText,
} from "@/types/layer";
import { isAvailable } from "./catalog";
import { R2 } from "./config";

const vec = (name: string) =>
  R2
    ? `${R2}/vektor/${name}`
    : "";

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
  id: "buildings",
  name: {
    id: "Bangunan",
    en: "Buildings",
    pt: "Edifícios",
  },
  color: "#D6A77A",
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
{
  id: "landcover",
  name: {
    id: "Tutupan Lahan",
    en: "Landcover",
    pt: "Cobertura do Solo",
  },
  color: "#65A30D",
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
    id: "terrain",
    name: {
      id: "Topografi",
      en: "Topography",
      pt: "Topografia",
    },
    color: "#F2C14E",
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
  // BUILDINGS
  // ----------------------------------------

  {
    id: "bangunan",
    datasetId: "bangunan",
    group: "buildings",
    name: {
      id: "Bangunan",
      en: "Buildings",
      pt: "Edifícios",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("bangunan.geojson"),
    },
    paint: {
      "fill-color": "#FF00A8",
      "fill-opacity": 0.85,
      "fill-outline-color": "#C00078",
    },
    opacityProp: "fill-opacity",
    opacity: 0.85,
    defaultOn: false,
    clickable: true,
    legend: {
      color: "#FF00A8",
      shape: "fill",
    },
  },

  // ----------------------------------------
  // LANDCOVER
  // ----------------------------------------

  {
    id: "ground",
    datasetId: "ground",
    group: "landcover",
    name: {
      id: "Tanah Terbuka",
      en: "Ground",
      pt: "Solo Exposto",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("ground.geojson"),
    },
    paint: {
      "fill-color": "#B8A58A",
      "fill-opacity": 0.75,
      "fill-outline-color": "#8C7860",
    },
    opacityProp: "fill-opacity",
    opacity: 0.75,
    defaultOn: false,
    clickable: true,
    legend: { color: "#B8A58A", shape: "fill" },
  },
  {
    id: "highveg",
    datasetId: "highveg",
    group: "landcover",
    name: {
      id: "Vegetasi Tinggi",
      en: "High Vegetation",
      pt: "Vegetação Alta",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("highveg.geojson"),
    },
    paint: {
      "fill-color": "#166534",
      "fill-opacity": 0.8,
      "fill-outline-color": "#14532D",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#166534", shape: "fill" },
  },
  {
    id: "lowveg",
    datasetId: "lowveg",
    group: "landcover",
    name: {
      id: "Vegetasi Rendah",
      en: "Low Vegetation",
      pt: "Vegetação Baixa",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("lowveg.geojson"),
    },
    paint: {
      "fill-color": "#84CC16",
      "fill-opacity": 0.8,
      "fill-outline-color": "#4D7C0F",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#84CC16", shape: "fill" },
  },
  {
    id: "palmtree",
    datasetId: "palmtree",
    group: "landcover",
    name: {
      id: "Pohon Palem",
      en: "Palm Trees",
      pt: "Palmeiras",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("palmtree.geojson"),
    },
    paint: {
      "fill-color": "#0F766E",
      "fill-opacity": 0.8,
      "fill-outline-color": "#115E59",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#0F766E", shape: "fill" },
  },
  {
    id: "ricefield",
    datasetId: "ricefield",
    group: "landcover",
    name: {
      id: "Persawahan",
      en: "Rice Fields",
      pt: "Campos de Arroz",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("ricefield.geojson"),
    },
    paint: {
      "fill-color": "#A3E635",
      "fill-opacity": 0.8,
      "fill-outline-color": "#65A30D",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#A3E635", shape: "fill" },
  },
  {
    id: "river",
    datasetId: "river",
    group: "landcover",
    name: {
      id: "Sungai",
      en: "Rivers",
      pt: "Rios",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("river.geojson"),
    },
    paint: {
      "fill-color": "#38BDF8",
      "fill-opacity": 0.8,
      "fill-outline-color": "#0284C7",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#38BDF8", shape: "fill" },
  },
  {
    id: "road",
    datasetId: "road",
    group: "landcover",
    name: {
      id: "Jalan",
      en: "Roads",
      pt: "Estradas",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("road.geojson"),
    },
    paint: {
      "fill-color": "#F97316",
      "fill-opacity": 0.8,
      "fill-outline-color": "#C2410C",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#F97316", shape: "fill" },
  },
  {
    id: "sugarcane",
    datasetId: "sugarcane",
    group: "landcover",
    name: {
      id: "Tebu",
      en: "Sugarcane",
      pt: "Cana-de-Açúcar",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("sugarcane.geojson"),
    },
    paint: {
      "fill-color": "#D9F99D",
      "fill-opacity": 0.8,
      "fill-outline-color": "#84CC16",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#D9F99D", shape: "fill" },
  },
  {
    id: "urban",
    datasetId: "urban",
    group: "landcover",
    name: {
      id: "Area Terbangun",
      en: "Urban Area",
      pt: "Área Urbana",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("urban.geojson"),
    },
    paint: {
      "fill-color": "#A1A1AA",
      "fill-opacity": 0.8,
      "fill-outline-color": "#52525B",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#A1A1AA", shape: "fill" },
  },
  {
    id: "waterbody",
    datasetId: "waterbody",
    group: "landcover",
    name: {
      id: "Badan Air",
      en: "Water Bodies",
      pt: "Massas de Água",
    },
    kind: "fill",
    source: {
      type: "geojson",
      url: vec("waterbody.geojson"),
    },
    paint: {
      "fill-color": "#2563EB",
      "fill-opacity": 0.8,
      "fill-outline-color": "#1D4ED8",
    },
    opacityProp: "fill-opacity",
    opacity: 0.8,
    defaultOn: false,
    clickable: true,
    legend: { color: "#2563EB", shape: "fill" },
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
      url: vec("kontur_area.geojson"),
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

export const LAYER_BY_ID: Record<string, LayerDef> =
  Object.fromEntries(
    LAYERS.map((layer) => [layer.id, layer])
  );

export const isLayerAvailable = (layer: LayerDef) =>
  isAvailable(layer.datasetId);

export const AVAILABLE_LAYERS = LAYERS.filter(isLayerAvailable);

export const layersOfGroup = (group: LayerGroupId) =>
  LAYERS.filter((layer) => layer.group === group);
