import { R2 } from "./config";
import { isAvailable } from "./catalog";
import type { LocalizedText } from "@/types/layer";

export interface Basemap {
  id: string;
  name: LocalizedText;
  tiles: string[];
  styleUrl?: string;
  attribution: string;
  minzoom?: number;
  maxzoom?: number;
  swatch: string;
  datasetId?: string;
}

export const BASEMAPS: Basemap[] = [
  {
    id: "sat",
    name: {
      id: "Satelit",
      en: "Satellite",
      pt: "Satélite",
    },
    tiles: [
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    ],
    attribution: "Esri, Maxar, Earthstar Geographics",
    swatch: "linear-gradient(135deg,#2c3b2a,#5b6b47 45%,#8a8f6a)",
  },
  {
    id: "osm",
    name: {
      id: "OpenStreetMap",
      en: "OpenStreetMap",
      pt: "OpenStreetMap",
    },
    tiles: [
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    ],
    attribution: "© OpenStreetMap contributors",
    maxzoom: 19,
    swatch: "linear-gradient(135deg,#f2efe9,#cfe3c4 55%,#aad3df)",
  },
  {
    id: "topo",
    name: {
      id: "Topografi",
      en: "Topographic",
      pt: "Topográfico",
    },
    tiles: [
      "https://tile.opentopomap.org/{z}/{x}/{y}.png",
    ],
    attribution: "© OpenTopoMap (CC-BY-SA)",
    maxzoom: 17,
    swatch: "linear-gradient(135deg,#d9d2b6,#b6c79a 50%,#e8e2c8)",
  },
{
  id: "ortho",
  name: {
    id: "Foto Udara Bendungan",
    en: "Dam Orthophoto",
    pt: "Ortofotografia da Barragem",
  },
  tiles: [`${R2}/orthophoto/tiles/{z}/{x}/{y}.webp`],
  attribution: "Orthophoto © GeoLandscape Caraulun–Suai",
  minzoom: 13,
  maxzoom: 21,
  swatch: "linear-gradient(135deg,#3e4a34,#6d7650 50%,#a39a78)",
  datasetId: "orthophoto",
},
{
  id: "ortho_all",
  name: {
    id: "Foto Udara Seluruh Area",
    en: "Full Area Orthophoto",
    pt: "Ortofotografia de Toda a Área",
  },
  tiles: [
    `${R2}/orthophoto-all/{z}/{x}/{y}.webp`,
  ],
  attribution: "Orthophoto © GeoLandscape Caraulun–Suai",
  minzoom: 11,
  maxzoom: 20,
  swatch: "linear-gradient(135deg,#354b38,#78905c 50%,#c2ad80)",
  datasetId: "orthophoto_all",
},
];

export const isBasemapUsable = (b: Basemap) =>
  (b.tiles.length > 0 || !!b.styleUrl) &&
  (!b.datasetId || (!!R2 && isAvailable(b.datasetId)));

export const DEFAULT_BASEMAP = "ortho_all";

export interface TerrainOption {
  id: "global" | "project";
  datasetId: string;
  tiles: string[];
  encoding: "terrarium";
  minzoom: number;
  maxzoom: number;
  bounds: [number, number, number, number];
}

export const TERRAINS: Record<TerrainOption["id"], TerrainOption> = {
  global: {
    id: "global",
    datasetId: "aws_terrain",
    tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
    encoding: "terrarium",
    minzoom: 0,
    maxzoom: 14,
    bounds: [-180, -85.0511, 180, 85.0511],
  },
  project: {
    id: "project",
    datasetId: "dtm",
    tiles: [`${R2}/dtm/tiles/{z}/{x}/{y}.png`,],
    encoding: "terrarium",
    minzoom: 11,
    maxzoom: 18,
    bounds: [125.6780402461, -8.9876424853, 125.7327931065, -8.9331795161],
  },
};

export const isTerrainUsable = (t: TerrainOption) =>
  t.tiles.length > 0 &&
  (t.id === "global" || (!!R2 && isAvailable(t.datasetId)));
export const preferredTerrain = (): TerrainOption["id"] =>
  isTerrainUsable(TERRAINS.project) ? "project" : "global";
