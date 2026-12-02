
import type { Dataset } from "@/types/layer";
import { R2 } from "./config";

const r2 = (path: string) =>
  R2
    ? `${R2}/vektor/${path.replace(/^\/+/, "")}`
    : "";

const vectorDataset = (
  id: string,
  title: string,
  titleEn: string,
  abstract: string,
  abstractEn: string,
  filename: string
): Dataset => ({
  id,
  title: {
    id: title,
    en: titleEn,
    pt: titleEn,
  },
  abstract: {
    id: abstract,
    en: abstractEn,
    pt: abstractEn,
  },
  kind: "vector",
  format: "GeoJSON",
  coverage: {
    id: "Caraulun–Suai",
    en: "Caraulun–Suai",
    pt: "Caraulun–Suai",
  },
  source: "Cloudflare R2",
  status: "available",
  metadata: {
    crs: "EPSG:4326",
  },
  target: `vektor/${filename}`,
});

export const DATASETS: Dataset[] = [
  {
    id: "aoi_fotoudara",
    title: {
      id: "AOI Foto Udara",
      en: "Aerial Photography AOI",
      pt: "AOI de Fotografia Aérea",
    },
    abstract: {
      id: "Batas area cakupan survei foto udara wilayah Caraulun–Suai.",
      en: "Coverage boundary of the aerial photography survey in Caraulun–Suai.",
      pt: "Limite da área de cobertura do levantamento fotográfico aéreo em Caraulun–Suai.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
      quality: "Aerial photography survey area",
    },
    target: "vektor/aoi_fotoudara.geojson",
  },
  {
    id: "aoi_lidar",
    title: {
      id: "AOI LiDAR",
      en: "LiDAR AOI",
      pt: "AOI LiDAR",
    },
    abstract: {
      id: "Batas area cakupan survei LiDAR wilayah Caraulun–Suai.",
      en: "Coverage boundary of the LiDAR survey in Caraulun–Suai.",
      pt: "Limite da área de cobertura do levantamento LiDAR em Caraulun–Suai.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
      quality: "LiDAR survey area",
    },
    target: "vektor/aoi_lidar.geojson",
  },
  {
    id: "dam_caraulun",
    title: {
      id: "Lokasi Bendungan Caraulun",
      en: "Caraulun Dam Location",
      pt: "Localização da Barragem de Caraulun",
    },
    abstract: {
      id: "Data spasial lokasi bendungan pada wilayah Caraulun.",
      en: "Spatial data of the dam location in Caraulun.",
      pt: "Dados espaciais da localização da barragem em Caraulun.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun",
      en: "Caraulun",
      pt: "Caraulun",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
    },
    target: "vektor/dam_caraulun.geojson",
  },
  {
    id: "dam_suai",
    title: {
      id: "Lokasi Bendungan Suai",
      en: "Suai Dam Location",
      pt: "Localização da Barragem de Suai",
    },
    abstract: {
      id: "Data spasial lokasi bendungan pada wilayah Suai.",
      en: "Spatial data of the dam location in Suai.",
      pt: "Dados espaciais da localização da barragem em Suai.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Suai",
      en: "Suai",
      pt: "Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
    },
    target: "vektor/dam_suai.geojson",
  },
  {
    id: "bm",
    title: {
      id: "Benchmark (BM)",
      en: "Benchmark (BM)",
      pt: "Marco de Referência (BM)",
    },
    abstract: {
      id: "Data titik kontrol geodetik benchmark.",
      en: "Geodetic benchmark control point data.",
      pt: "Dados de pontos de controlo geodésico benchmark.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
    },
    target: "vektor/bm.geojson",
  },
  {
    id: "cp",
    title: {
      id: "Control Point (CP)",
      en: "Control Point (CP)",
      pt: "Ponto de Controlo (CP)",
    },
    abstract: {
      id: "Data titik kontrol survei untuk referensi posisi.",
      en: "Survey control point data for positional reference.",
      pt: "Dados de pontos de controlo topográfico para referência posicional.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
    },
    target: "vektor/cp.geojson",
  },
  {
    id: "contour_caraulun",
    title: {
      id: "Kontur Elevasi Caraulun",
      en: "Caraulun Elevation Contours",
      pt: "Curvas de Nível de Caraulun",
    },
    abstract: {
      id: "Data garis kontur elevasi wilayah Caraulun.",
      en: "Elevation contour lines for Caraulun.",
      pt: "Linhas de curvas de nível da região de Caraulun.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun",
      en: "Caraulun",
      pt: "Caraulun",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
    },
    target: "vektor/contour_caraulun.geojson",
  },
  {
    id: "contour_suai",
    title: {
      id: "Kontur Elevasi Suai",
      en: "Suai Elevation Contours",
      pt: "Curvas de Nível de Suai",
    },
    abstract: {
      id: "Data garis kontur elevasi wilayah Suai.",
      en: "Elevation contour lines for Suai.",
      pt: "Linhas de curvas de nível da região de Suai.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Suai",
      en: "Suai",
      pt: "Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
    },
    target: "vektor/contour_suai.geojson",
  },
  {
    id: "kontur_area",
    title: {
      id: "Kontur Area",
      en: "Area Contours",
      pt: "Curvas de Nível da Área",
    },
    abstract: {
      id: "Data garis kontur elevasi yang mencakup keseluruhan area survei Caraulun–Suai.",
      en: "Elevation contour line data covering the entire Caraulun–Suai survey area.",
      pt: "Dados de curvas de nível que abrangem toda a área de levantamento Caraulun–Suai.",
    },
    kind: "vector",
    format: "GeoJSON",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Cloudflare R2",
    status: "available",
    metadata: {
      crs: "EPSG:4326",
      quality: "Elevation contour lines for the full survey area",
    },
    target: "vektor/kontur_area.geojson",
  },

  // ----------------------------------------
  // BUILDINGS & LANDCOVER
  // ----------------------------------------

  vectorDataset(
    "bangunan",
    "Bangunan",
    "Buildings",
    "Data spasial bangunan wilayah Caraulun–Suai.",
    "Building footprint data for Caraulun–Suai.",
    "bangunan.geojson"
  ),
  vectorDataset(
    "ground",
    "Tanah terbuka",
    "Ground",
    "Kelas tutupan lahan berupa permukaan tanah terbuka.",
    "Landcover class representing bare or open ground.",
    "ground.geojson"
  ),
  vectorDataset(
    "highveg",
    "Vegetasi tinggi",
    "High Vegetation",
    "Kelas tutupan lahan berupa vegetasi tinggi.",
    "Landcover class representing high vegetation.",
    "highveg.geojson"
  ),
  vectorDataset(
    "lowveg",
    "Vegetasi rendah",
    "Low Vegetation",
    "Kelas tutupan lahan berupa vegetasi rendah.",
    "Landcover class representing low vegetation.",
    "lowveg.geojson"
  ),
  vectorDataset(
    "palmtree",
    "Pohon palem",
    "Palm Trees",
    "Kelas tutupan lahan berupa pohon palem.",
    "Landcover class representing palm trees.",
    "palmtree.geojson"
  ),
  vectorDataset(
    "ricefield",
    "Sawah",
    "Rice Fields",
    "Kelas tutupan lahan berupa area persawahan.",
    "Landcover class representing rice fields.",
    "ricefield.geojson"
  ),
  vectorDataset(
    "river",
    "Sungai",
    "Rivers",
    "Data kelas tutupan lahan sungai.",
    "Landcover class representing rivers.",
    "river.geojson"
  ),
  vectorDataset(
    "road",
    "Jalan",
    "Roads",
    "Data kelas tutupan lahan jalan.",
    "Landcover class representing roads.",
    "road.geojson"
  ),
  vectorDataset(
    "sugarcane",
    "Tebu",
    "Sugarcane",
    "Kelas tutupan lahan berupa perkebunan tebu.",
    "Landcover class representing sugarcane fields.",
    "sugarcane.geojson"
  ),
  vectorDataset(
    "urban",
    "Area perkotaan",
    "Urban Area",
    "Kelas tutupan lahan berupa area terbangun atau perkotaan.",
    "Landcover class representing urban areas.",
    "urban.geojson"
  ),
  vectorDataset(
    "waterbody",
    "Badan air",
    "Water Bodies",
    "Kelas tutupan lahan berupa badan air.",
    "Landcover class representing water bodies.",
    "waterbody.geojson"
  ),

  // ----------------------------------------
  // RASTER DATASETS - UNCHANGED
  // ----------------------------------------

  {
    id: "orthophoto",
    title: {
      id: "Orthophoto Caraulun–Suai",
      en: "Caraulun–Suai Orthophoto",
      pt: "Ortofotografia Caraulun–Suai",
    },
    abstract: {
      id: "Citra orthophoto wilayah survei Caraulun–Suai.",
      en: "Orthophoto imagery of the Caraulun–Suai survey area.",
      pt: "Imagem ortofotográfica da área de levantamento Caraulun–Suai.",
    },
    kind: "raster",
    format: "XYZ Tiles (WebP)",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Remote XYZ tiles (R2/CDN)",
    status: "available",
    metadata: {
      crs: "EPSG:3857",
      quality: "Orthophoto imagery",
    },
    target: "orthophoto/tiles/{z}/{x}/{y}.webp",
  },
  {
    id: "orthophoto_all",
    title: {
      id: "Orthophoto All Caraulun–Suai",
      en: "Caraulun–Suai Full Orthophoto",
      pt: "Ortofotografia Completa Caraulun–Suai",
    },
    abstract: {
      id: "Citra orthophoto gabungan cakupan penuh wilayah Caraulun–Suai.",
      en: "Full-coverage orthophoto imagery for the Caraulun–Suai region.",
      pt: "Imagem ortofotográfica de cobertura completa da região Caraulun–Suai.",
    },
    kind: "raster",
    format: "XYZ Tiles (WebP)",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Remote XYZ tiles (R2/CDN)",
    status: "available",
    metadata: {
      crs: "EPSG:3857",
      quality: "Full coverage orthophoto imagery",
    },
    target: "orthophoto-all/{z}/{x}/{y}.webp",
  },
  {
    id: "dtm",
    title: {
      id: "Digital Terrain Model (DTM)",
      en: "Digital Terrain Model (DTM)",
      pt: "Modelo Digital do Terreno (MDT)",
    },
    abstract: {
      id: "Data elevasi Digital Terrain Model hasil pengolahan survei LiDAR wilayah Caraulun–Suai.",
      en: "Digital Terrain Model elevation data derived from LiDAR survey processing in Caraulun–Suai.",
      pt: "Dados de elevação do Modelo Digital do Terreno derivados do processamento do levantamento LiDAR em Caraulun–Suai.",
    },
    kind: "raster",
    format: "XYZ Tiles (Terrarium PNG)",
    coverage: {
      id: "Caraulun–Suai",
      en: "Caraulun–Suai",
      pt: "Caraulun–Suai",
    },
    source: "Remote XYZ tiles (R2/CDN)",
    status: "available",
    metadata: {
      crs: "EPSG:3857",
      quality: "LiDAR-derived Digital Terrain Model",
    },
    target: "dtm-all/{z}/{x}/{y}.png (R2/CDN)",
  },
];

export const DATASET_BY_ID = Object.fromEntries(
  DATASETS.map((dataset) => [dataset.id, dataset])
) as Record<string, Dataset>;

export const isAvailable = (datasetId: string) =>
  DATASET_BY_ID[datasetId]?.status === "available";
