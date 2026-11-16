export const R2 = (process.env.NEXT_PUBLIC_R2_BASE_URL ?? "").replace(/\/+$/, "");

export const APP = {
  id: "caraulun-suai-landscape-explorer",
  name: "Caraulun–Suai Landscape",
  version: "0.1.0",
} as const;

export const REGION = {
  name: "Caraulun–Suai, Timor-Leste",
  bounds: [125.12, -9.42, 125.82, -8.04] as [number, number, number, number],
  center: [125.705, -9.03] as [number, number],
  zoom: 10.5,
  pitch3d: 60,
  maxPitch: 85,

  crs: {
    epsg: "EPSG:32751",
    label: "WGS 84 / UTM 51S",
    proj4: "+proj=utm +zone=51 +south +datum=WGS84 +units=m +no_defs +type=crs",
  },
} as const;

export const GLYPHS_URL = "https://basemaps.cartocdn.com/fonts/{fontstack}/{range}.pbf";