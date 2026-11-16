import type { QueryClient } from "@tanstack/react-query";
import type {
  Feature,
  FeatureCollection,
  Geometry,
  LineString,
  MultiPolygon,
  Polygon,
  Position,
} from "geojson";
import { fetchGeoJSON } from "@/lib/map";
import { R2 } from "@/lib/config";

export const TERRAIN_ANALYSIS_ZOOM = 15;
export const TERRAIN_AOI_BOUNDS: [number, number, number, number] = [
  125.6780402461,
  -8.9876424853,
  125.7327931065,
  -8.9331795161,
];

export const SLOPE_COLORS = [
  "#22c55e",
  "#84cc16",
  "#eab308",
  "#f97316",
  "#ef4444",
  "#a855f7",
];
export const ASPECT_DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
export const ASPECT_COLORS = [
  "#38bdf8",
  "#34d399",
  "#a3e635",
  "#facc15",
  "#fb923c",
  "#f87171",
  "#c084fc",
  "#818cf8",
  "#94a3b8",
];
export const TRI_COLORS = [
  "#ecfccb",
  "#bef264",
  "#84cc16",
  "#eab308",
  "#f97316",
  "#dc2626",
];
export const LANDFORM_CLASSES = [
  { id: "ridge", color: "#b91c1c" },
  { id: "upper_slope", color: "#f97316" },
  { id: "flat", color: "#eab308" },
  { id: "midslope", color: "#84cc16" },
  { id: "lower_slope", color: "#22c55e" },
  { id: "valley", color: "#2563eb" },
] as const;

export class TerrainSourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TerrainSourceError";
  }
}

export type TerrainSourceStatusCallback = (
  status: "reachable" | "usable"
) => void;

type TerrainCoordinates = [
  [number, number],
  [number, number],
  [number, number],
  [number, number],
];

interface TerrainGrid {
  width: number;
  height: number;
  elevations: Float32Array;
  aoiMask: Uint8Array;
  minTileX: number;
  minTileY: number;
  zoom: number;
  projectedPixelSize: number;
  coordinates: TerrainCoordinates;
  processedCells: number;
}

export interface SlopeClassStatistic {
  label: string;
  color: string;
  areaM2: number;
  percentage: number;
}

export interface SlopeAnalysisResult {
  kind: "slope";
  dataUrl: string;
  coordinates: TerrainCoordinates;
  zoom: number;
  units: "degrees" | "percent";
  classes: SlopeClassStatistic[];
  validCells: number;
  totalAreaM2: number;
  minSlope: number;
  maxSlope: number;
  averageSlope: number;
  minElevation: number;
  maxElevation: number;
  processedCells: number;
}

export interface AspectDirectionStatistic {
  direction: string;
  color: string;
  areaM2: number;
  percentage: number;
}

export interface AspectAnalysisResult {
  kind: "aspect";
  dataUrl: string;
  coordinates: TerrainCoordinates;
  zoom: number;
  flatThresholdDegrees: number;
  directions: AspectDirectionStatistic[];
  validCells: number;
  totalAreaM2: number;
  flatAreaM2: number;
  processedCells: number;
}

export interface TerrainClassStatistic {
  id: (typeof LANDFORM_CLASSES)[number]["id"];
  areaM2: number;
  percentage: number;
}

export interface TerrainRuggednessResult {
  kind: "tri";
  dataUrl: string;
  coordinates: TerrainCoordinates;
  zoom: number;
  classes: SlopeClassStatistic[];
  validCells: number;
  totalAreaM2: number;
  minTri: number;
  maxTri: number;
  averageTri: number;
  processedCells: number;
}

export interface LandformAnalysisResult {
  kind: "landform";
  dataUrl: string;
  coordinates: TerrainCoordinates;
  zoom: number;
  classes: TerrainClassStatistic[];
  flatSlopeThresholdDegrees: number;
  tpiStandardDeviation: number;
  validCells: number;
  totalAreaM2: number;
  processedCells: number;
}

export interface ContourProperties {
  elevation: number;
  major: boolean;
  label: string;
}

export interface ContourAnalysisResult {
  kind: "contours";
  geojson: FeatureCollection<LineString, ContourProperties>;
  zoom: number;
  interval: number;
  indexEvery: number;
  labels: boolean;
  color: string;
  width: number;
  contourCount: number;
  minElevation: number;
  maxElevation: number;
  processedCells: number;
}

export type TerrainAnalysisResult =
  | SlopeAnalysisResult
  | AspectAnalysisResult
  | TerrainRuggednessResult
  | LandformAnalysisResult
  | ContourAnalysisResult;

export interface TileProgress {
  stage: "tiles" | "analysis";
  completed: number;
  total: number;
}

type AoiFeature = Feature<Polygon | MultiPolygon>;

const TILE_SIZE = 256;
const MAX_ANALYSIS_TILES = 64;
const WORLD_METERS = 40075016.68557849;
const NO_DATA = Number.NaN;

function isPosition(value: unknown): value is Position {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1])
  );
}

function isAoiFeature(value: unknown): value is AoiFeature {
  if (!value || typeof value !== "object") return false;
  const feature = value as Feature;
  return (
    feature.type === "Feature" &&
    !!feature.geometry &&
    (feature.geometry.type === "Polygon" ||
      feature.geometry.type === "MultiPolygon")
  );
}

function getAoiFeatures(value: unknown): AoiFeature[] {
  if (
    !value ||
    typeof value !== "object" ||
    (value as FeatureCollection).type !== "FeatureCollection" ||
    !Array.isArray((value as FeatureCollection).features)
  ) {
    throw new Error("AOI LiDAR tidak berisi GeoJSON FeatureCollection yang valid.");
  }

  const features = (value as FeatureCollection).features.filter(isAoiFeature);
  if (features.length === 0) {
    throw new Error("AOI LiDAR tidak memiliki geometri Polygon yang dapat dianalisis.");
  }
  return features;
}

function polygonRings(geometry: Geometry): Position[][][] {
  if (geometry.type === "Polygon") return [geometry.coordinates];
  if (geometry.type === "MultiPolygon") return geometry.coordinates;
  return [];
}

function lngLatToTile(longitude: number, latitude: number, zoom: number) {
  const scale = 2 ** zoom;
  const radians = (latitude * Math.PI) / 180;
  return {
    x: Math.floor(((longitude + 180) / 360) * scale),
    y: Math.floor(
      ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * scale
    ),
  };
}

function pixelToLngLat(
  pixelX: number,
  pixelY: number,
  minTileX: number,
  minTileY: number,
  zoom: number
): [number, number] {
  const scale = 2 ** zoom * TILE_SIZE;
  const worldX = minTileX * TILE_SIZE + pixelX;
  const worldY = minTileY * TILE_SIZE + pixelY;
  const longitude = (worldX / scale) * 360 - 180;
  const mercatorY = Math.PI * (1 - (2 * worldY) / scale);
  const latitude = (Math.atan(Math.sinh(mercatorY)) * 180) / Math.PI;
  return [longitude, latitude];
}

function tileBounds(
  minTileX: number,
  minTileY: number,
  maxTileX: number,
  maxTileY: number,
  zoom: number
): TerrainCoordinates {
  const topLeft = pixelToLngLat(0, 0, minTileX, minTileY, zoom);
  const topRight = pixelToLngLat(
    (maxTileX - minTileX + 1) * TILE_SIZE,
    0,
    minTileX,
    minTileY,
    zoom
  );
  const bottomRight = pixelToLngLat(
    (maxTileX - minTileX + 1) * TILE_SIZE,
    (maxTileY - minTileY + 1) * TILE_SIZE,
    minTileX,
    minTileY,
    zoom
  );
  const bottomLeft = pixelToLngLat(
    0,
    (maxTileY - minTileY + 1) * TILE_SIZE,
    minTileX,
    minTileY,
    zoom
  );
  return [topLeft, topRight, bottomRight, bottomLeft];
}

function ringToPixels(
  ring: Position[],
  grid: Pick<TerrainGrid, "minTileX" | "minTileY" | "zoom">
): [number, number][] {
  const scale = 2 ** grid.zoom;
  return ring.map((position) => {
    if (!isPosition(position)) throw new Error("Koordinat AOI LiDAR tidak valid.");
    const [longitude, latitude] = position;
    const radians = (latitude * Math.PI) / 180;
    const worldX = ((longitude + 180) / 360) * scale;
    const worldY =
      (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2 * scale;
    return [
      (worldX - grid.minTileX) * TILE_SIZE,
      (worldY - grid.minTileY) * TILE_SIZE,
    ];
  });
}

function rasterizeRing(
  mask: Uint8Array,
  width: number,
  height: number,
  ring: [number, number][],
  value: 0 | 1
): void {
  if (ring.length < 4) return;
  const minY = Math.max(0, Math.floor(Math.min(...ring.map((point) => point[1]))));
  const maxY = Math.min(height - 1, Math.ceil(Math.max(...ring.map((point) => point[1]))));

  for (let y = minY; y <= maxY; y++) {
    const scanY = y + 0.5;
    const intersections: number[] = [];
    for (let i = 0; i < ring.length; i++) {
      const current = ring[i];
      const next = ring[(i + 1) % ring.length];
      if ((current[1] <= scanY && next[1] > scanY) || (next[1] <= scanY && current[1] > scanY)) {
        intersections.push(
          current[0] +
            ((scanY - current[1]) * (next[0] - current[0])) /
              (next[1] - current[1])
        );
      }
    }

    intersections.sort((a, b) => a - b);
    for (let i = 0; i + 1 < intersections.length; i += 2) {
      const start = Math.max(0, Math.ceil(intersections[i] - 0.5));
      const end = Math.min(width - 1, Math.ceil(intersections[i + 1] - 0.5) - 1);
      for (let x = start; x <= end; x++) mask[y * width + x] = value;
    }
  }
}

function createAoiMask(
  features: AoiFeature[],
  grid: Pick<TerrainGrid, "width" | "height" | "minTileX" | "minTileY" | "zoom">
): Uint8Array {
  const mask = new Uint8Array(grid.width * grid.height);
  for (const feature of features) {
    if (!feature.geometry) continue;
    for (const rings of polygonRings(feature.geometry)) {
      const outer = rings[0];
      if (outer) {
        rasterizeRing(
          mask,
          grid.width,
          grid.height,
          ringToPixels(outer, grid),
          1
        );
      }
      for (const hole of rings.slice(1)) {
        rasterizeRing(
          mask,
          grid.width,
          grid.height,
          ringToPixels(hole, grid),
          0
        );
      }
    }
  }
  return mask;
}

async function fetchProjectTile(
  queryClient: QueryClient,
  x: number,
  y: number,
  zoom: number,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<Blob> {
  if (!R2) {
    throw new TerrainSourceError(
      "NEXT_PUBLIC_R2_BASE_URL belum dikonfigurasi untuk DTM proyek."
    );
  }

  const url = `${R2}/dtm/tiles/${zoom}/${x}/${y}.png`;
  const blob = await queryClient.fetchQuery({
    queryKey: ["terrain-dem-tile", url],
    staleTime: Infinity,
    queryFn: async () => {
      let response: Response;
      try {
        response = await fetch(url);
      } catch {
        throw new TerrainSourceError(
          `Tile DTM ${zoom}/${x}/${y} tidak dapat diakses. Periksa koneksi dan izin CORS.`
        );
      }
      if (response.status === 204) {
        throw new TerrainSourceError(
          `Tile DTM ${zoom}/${x}/${y} tidak memiliki data elevasi.`
        );
      }
      if (!response.ok) {
        throw new TerrainSourceError(
          `Tile DTM ${zoom}/${x}/${y} gagal dimuat (HTTP ${response.status}).`
        );
      }
      let blob: Blob;
      try {
        blob = await response.blob();
      } catch {
        throw new TerrainSourceError(
          `Respons tile DTM ${zoom}/${x}/${y} tidak dapat dibaca.`
        );
      }
      let signature: Uint8Array;
      try {
        signature = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
      } catch {
        throw new TerrainSourceError(
          `Respons tile DTM ${zoom}/${x}/${y} tidak dapat diperiksa.`
        );
      }
      const isPng =
        signature.length === 8 &&
        [137, 80, 78, 71, 13, 10, 26, 10].every(
          (byte, index) => signature[index] === byte
        );
      if (blob.size === 0 || blob.type !== "image/png" || !isPng) {
        throw new TerrainSourceError(
          `Tile DTM ${zoom}/${x}/${y} bukan PNG Terrarium yang valid.`
        );
      }
      return blob;
    },
  });
  onSourceStatus?.("reachable");
  return blob;
}

export async function verifyProjectTerrainSource(
  queryClient: QueryClient,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<void> {
  const [west, south, east, north] = TERRAIN_AOI_BOUNDS;
  const tile = lngLatToTile(
    (west + east) / 2,
    (south + north) / 2,
    TERRAIN_ANALYSIS_ZOOM
  );
  await fetchProjectTile(
    queryClient,
    tile.x,
    tile.y,
    TERRAIN_ANALYSIS_ZOOM,
    onSourceStatus
  );
}

async function loadProjectGrid(
  queryClient: QueryClient,
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<TerrainGrid> {
  const rawAoi = await fetchGeoJSON(queryClient, "/data/geojson/aoi_lidar.geojson");
  const features = getAoiFeatures(rawAoi);
  let minLongitude = Infinity;
  let minLatitude = Infinity;
  let maxLongitude = -Infinity;
  let maxLatitude = -Infinity;

  for (const feature of features) {
    if (!feature.geometry) continue;
    for (const rings of polygonRings(feature.geometry)) {
      for (const ring of rings) {
        for (const position of ring) {
          if (!isPosition(position)) continue;
          minLongitude = Math.min(minLongitude, position[0]);
          minLatitude = Math.min(minLatitude, position[1]);
          maxLongitude = Math.max(maxLongitude, position[0]);
          maxLatitude = Math.max(maxLatitude, position[1]);
        }
      }
    }
  }
  if (![minLongitude, minLatitude, maxLongitude, maxLatitude].every(Number.isFinite)) {
    throw new Error("Extent AOI LiDAR tidak valid.");
  }

  const upperLeft = lngLatToTile(minLongitude, maxLatitude, TERRAIN_ANALYSIS_ZOOM);
  const lowerRight = lngLatToTile(maxLongitude, minLatitude, TERRAIN_ANALYSIS_ZOOM);
  const minTileX = upperLeft.x;
  const minTileY = upperLeft.y;
  const maxTileX = lowerRight.x;
  const maxTileY = lowerRight.y;
  const tileColumns = maxTileX - minTileX + 1;
  const tileRows = maxTileY - minTileY + 1;
  const tileCount = tileColumns * tileRows;

  if (tileCount > MAX_ANALYSIS_TILES) {
    throw new Error(
      `Analisis AOI membutuhkan ${tileCount} tile; batas aman saat ini ${MAX_ANALYSIS_TILES}.`
    );
  }

  const tiles = Array.from({ length: tileCount }, (_, index) => ({
    x: minTileX + (index % tileColumns),
    y: minTileY + Math.floor(index / tileColumns),
  }));
  const blobs: Blob[] = new Array(tileCount);
  let nextIndex = 0;
  let completed = 0;
  onProgress?.({ stage: "tiles", completed, total: tileCount });

  const worker = async () => {
    while (true) {
      const index = nextIndex++;
      if (index >= tiles.length) return;
      const tile = tiles[index];
      blobs[index] = await fetchProjectTile(
        queryClient,
        tile.x,
        tile.y,
        TERRAIN_ANALYSIS_ZOOM,
        onSourceStatus
      );
      completed++;
      onProgress?.({ stage: "tiles", completed, total: tileCount });
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(4, tileCount) }, () => worker())
  );

  const width = tileColumns * TILE_SIZE;
  const height = tileRows * TILE_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas tidak tersedia untuk membaca tile DTM.");

  for (let index = 0; index < tiles.length; index++) {
    const tile = tiles[index];
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(blobs[index]);
    } catch {
      throw new TerrainSourceError(
        `Tile DTM ${tile.x}/${tile.y} tidak dapat didekode sebagai raster.`
      );
    }
    if (bitmap.width !== TILE_SIZE || bitmap.height !== TILE_SIZE) {
      bitmap.close();
      throw new TerrainSourceError(
        `Tile DTM ${tile.x}/${tile.y} bukan raster 256×256.`
      );
    }
    context.drawImage(
      bitmap,
      (tile.x - minTileX) * TILE_SIZE,
      (tile.y - minTileY) * TILE_SIZE
    );
    bitmap.close();
  }

  const pixels = context.getImageData(0, 0, width, height).data;
  const elevations = new Float32Array(width * height);
  elevations.fill(NO_DATA);
  let validPixels = 0;
  for (let index = 0, pixel = 0; index < elevations.length; index++, pixel += 4) {
    const red = pixels[pixel];
    const green = pixels[pixel + 1];
    const blue = pixels[pixel + 2];
    if (pixels[pixel + 3] === 0 || (red === 0 && green === 0 && blue === 0)) {
      continue;
    }
    elevations[index] = red * 256 + green + blue / 256 - 32768;
    validPixels++;
  }
  if (validPixels === 0) {
    throw new TerrainSourceError("Tile DTM tidak memiliki nilai elevasi valid.");
  }

  const grid: TerrainGrid = {
    width,
    height,
    elevations,
    aoiMask: new Uint8Array(width * height),
    minTileX,
    minTileY,
    zoom: TERRAIN_ANALYSIS_ZOOM,
    projectedPixelSize: WORLD_METERS / (2 ** TERRAIN_ANALYSIS_ZOOM * TILE_SIZE),
    coordinates: tileBounds(
      minTileX,
      minTileY,
      maxTileX,
      maxTileY,
      TERRAIN_ANALYSIS_ZOOM
    ),
    processedCells: 0,
  };
  grid.aoiMask = createAoiMask(features, grid);
  grid.processedCells = grid.aoiMask.reduce(
    (total, isInside, index) =>
      total + (isInside && Number.isFinite(elevations[index]) ? 1 : 0),
    0
  );
  if (grid.processedCells === 0) {
    throw new TerrainSourceError(
      "AOI LiDAR tidak tumpang tindih dengan data DEM yang valid."
    );
  }
  return grid;
}

function getProjectGrid(
  queryClient: QueryClient,
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<TerrainGrid> {
  return queryClient.fetchQuery({
    queryKey: ["terrain-analysis-grid", R2, TERRAIN_ANALYSIS_ZOOM],
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    queryFn: () => loadProjectGrid(queryClient, onProgress, onSourceStatus),
  }).then((grid) => {
    onProgress?.({ stage: "analysis", completed: 0, total: grid.height });
    onSourceStatus?.("usable");
    return grid;
  });
}

async function yieldToBrowser(): Promise<void> {
  await new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function getGradient(grid: TerrainGrid, x: number, y: number) {
  const { width, height, elevations, minTileY, zoom, projectedPixelSize } = grid;
  if (x <= 0 || y <= 0 || x >= width - 1 || y >= height - 1) return null;
  const index = y * width + x;
  const z1 = elevations[index - width - 1];
  const z2 = elevations[index - width];
  const z3 = elevations[index - width + 1];
  const z4 = elevations[index - 1];
  const z6 = elevations[index + 1];
  const z7 = elevations[index + width - 1];
  const z8 = elevations[index + width];
  const z9 = elevations[index + width + 1];
  if (![z1, z2, z3, z4, z6, z7, z8, z9].every(Number.isFinite)) return null;

  const [, latitude] = pixelToLngLat(
    x + 0.5,
    y + 0.5,
    grid.minTileX,
    minTileY,
    zoom
  );
  const cellSize = projectedPixelSize * Math.cos((latitude * Math.PI) / 180);
  if (!Number.isFinite(cellSize) || cellSize <= 0) return null;

  const eastGradient = (z3 + 2 * z6 + z9 - z1 - 2 * z4 - z7) / (8 * cellSize);
  const southGradient = (z7 + 2 * z8 + z9 - z1 - 2 * z2 - z3) / (8 * cellSize);
  const slopeDegrees =
    (Math.atan(Math.hypot(eastGradient, southGradient)) * 180) / Math.PI;
  const aspectDegrees =
    (Math.atan2(-eastGradient, southGradient) * 180) / Math.PI + 360;
  const cellArea = cellSize * cellSize;
  const elevation = elevations[index];
  const neighbors = [z1, z2, z3, z4, z6, z7, z8, z9];
  const tri = Math.sqrt(
    neighbors.reduce((sum, neighbor) => sum + (neighbor - elevation) ** 2, 0)
  );
  const tpi =
    elevation - neighbors.reduce((sum, neighbor) => sum + neighbor, 0) / 8;
  return {
    slopeDegrees,
    aspectDegrees: aspectDegrees % 360,
    cellArea,
    elevation,
    tri,
    tpi,
  };
}

function createRasterDataUrl(
  grid: TerrainGrid,
  rgba: Uint8ClampedArray
): string {
  const canvas = document.createElement("canvas");
  canvas.width = grid.width;
  canvas.height = grid.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas tidak tersedia untuk membuat layer terrain.");
  const image = context.createImageData(grid.width, grid.height);
  image.data.set(rgba);
  context.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

function colorToRgba(color: string): [number, number, number, number] {
  const hex = color.replace("#", "");
  return [
    Number.parseInt(hex.slice(0, 2), 16),
    Number.parseInt(hex.slice(2, 4), 16),
    Number.parseInt(hex.slice(4, 6), 16),
    230,
  ];
}

function validateBreaks(breaks: number[]): void {
  if (
    breaks.length === 0 ||
    breaks.length >= SLOPE_COLORS.length ||
    breaks.some((value, index) =>
      !Number.isFinite(value) ||
      value <= 0 ||
      (index > 0 && value <= breaks[index - 1])
    )
  ) {
    throw new Error("Batas kelas slope harus meningkat, lebih besar dari 0, dan berisi 1–5 nilai.");
  }
}

export async function analyzeSlope(
  queryClient: QueryClient,
  breaks: number[],
  units: "degrees" | "percent",
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<SlopeAnalysisResult> {
  validateBreaks(breaks);
  const grid = await getProjectGrid(queryClient, onProgress, onSourceStatus);
  const colors = SLOPE_COLORS.map(colorToRgba);
  const rgba = new Uint8ClampedArray(grid.width * grid.height * 4);
  const classAreas = new Array(breaks.length + 1).fill(0) as number[];
  let totalAreaM2 = 0;
  let weightedSlope = 0;
  let validCells = 0;
  let minSlope = Infinity;
  let maxSlope = -Infinity;
  let minElevation = Infinity;
  let maxElevation = -Infinity;

  for (let y = 1; y < grid.height - 1; y++) {
    for (let x = 1; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      if (!grid.aoiMask[index]) continue;
      const gradient = getGradient(grid, x, y);
      if (!gradient) continue;

      const value =
        units === "degrees"
          ? gradient.slopeDegrees
          : Math.tan((gradient.slopeDegrees * Math.PI) / 180) * 100;
      let classIndex = breaks.findIndex((limit) => value <= limit);
      if (classIndex < 0) classIndex = breaks.length;

      const areaM2 = gradient.cellArea;
      classAreas[classIndex] += areaM2;
      totalAreaM2 += areaM2;
      weightedSlope += value * areaM2;
      validCells++;
      minSlope = Math.min(minSlope, value);
      maxSlope = Math.max(maxSlope, value);
      minElevation = Math.min(minElevation, gradient.elevation);
      maxElevation = Math.max(maxElevation, gradient.elevation);

      const color = colors[classIndex];
      const outputIndex = index * 4;
      rgba[outputIndex] = color[0];
      rgba[outputIndex + 1] = color[1];
      rgba[outputIndex + 2] = color[2];
      rgba[outputIndex + 3] = color[3];
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }
  if (validCells === 0) {
    throw new Error("DEM AOI tidak memiliki cukup piksel bertetangga untuk menghitung slope.");
  }

  const classes = classAreas.map((areaM2, index) => {
    const lower = index === 0 ? null : breaks[index - 1];
    const upper = index < breaks.length ? breaks[index] : null;
    const unitLabel = units === "degrees" ? "°" : "%";
    const label =
      lower == null
        ? `≤ ${upper}${unitLabel}`
        : upper == null
          ? `> ${lower}${unitLabel}`
          : `${lower}–${upper}${unitLabel}`;
    return {
      label,
      color: SLOPE_COLORS[index],
      areaM2,
      percentage: totalAreaM2 ? (areaM2 / totalAreaM2) * 100 : 0,
    };
  });

  return {
    kind: "slope",
    dataUrl: createRasterDataUrl(grid, rgba),
    coordinates: grid.coordinates,
    zoom: grid.zoom,
    units,
    classes,
    validCells,
    totalAreaM2,
    minSlope,
    maxSlope,
    averageSlope: weightedSlope / totalAreaM2,
    minElevation,
    maxElevation,
    processedCells: grid.processedCells,
  };
}

export async function analyzeAspect(
  queryClient: QueryClient,
  flatThresholdDegrees: number,
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<AspectAnalysisResult> {
  if (
    !Number.isFinite(flatThresholdDegrees) ||
    flatThresholdDegrees < 0 ||
    flatThresholdDegrees > 15
  ) {
    throw new Error("Ambang terrain datar harus berada di antara 0° dan 15°.");
  }
  const grid = await getProjectGrid(queryClient, onProgress, onSourceStatus);
  const colors = ASPECT_COLORS.map(colorToRgba);
  const rgba = new Uint8ClampedArray(grid.width * grid.height * 4);
  const areas = new Array(ASPECT_DIRECTIONS.length + 1).fill(0) as number[];
  let totalAreaM2 = 0;
  let validCells = 0;

  for (let y = 1; y < grid.height - 1; y++) {
    for (let x = 1; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      if (!grid.aoiMask[index]) continue;
      const gradient = getGradient(grid, x, y);
      if (!gradient) continue;

      const directionIndex =
        gradient.slopeDegrees < flatThresholdDegrees
          ? ASPECT_DIRECTIONS.length
          : Math.floor(((gradient.aspectDegrees + 22.5) % 360) / 45);
      const areaM2 = gradient.cellArea;
      areas[directionIndex] += areaM2;
      totalAreaM2 += areaM2;
      validCells++;

      const color = colors[directionIndex];
      const outputIndex = index * 4;
      rgba[outputIndex] = color[0];
      rgba[outputIndex + 1] = color[1];
      rgba[outputIndex + 2] = color[2];
      rgba[outputIndex + 3] = color[3];
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }
  if (validCells === 0) {
    throw new Error("DEM AOI tidak memiliki cukup piksel bertetangga untuk menghitung aspect.");
  }

  const directions = [
    ...ASPECT_DIRECTIONS.map((direction, index) => ({
      direction,
      color: ASPECT_COLORS[index],
      areaM2: areas[index],
      percentage: (areas[index] / totalAreaM2) * 100,
    })),
    {
      direction: "Flat",
      color: ASPECT_COLORS[ASPECT_DIRECTIONS.length],
      areaM2: areas[ASPECT_DIRECTIONS.length],
      percentage: (areas[ASPECT_DIRECTIONS.length] / totalAreaM2) * 100,
    },
  ];

  return {
    kind: "aspect",
    dataUrl: createRasterDataUrl(grid, rgba),
    coordinates: grid.coordinates,
    zoom: grid.zoom,
    flatThresholdDegrees,
    directions,
    validCells,
    totalAreaM2,
    flatAreaM2: areas[ASPECT_DIRECTIONS.length],
    processedCells: grid.processedCells,
  };
}

export async function analyzeTerrainRuggedness(
  queryClient: QueryClient,
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<TerrainRuggednessResult> {
  const grid = await getProjectGrid(queryClient, onProgress, onSourceStatus);
  const values = new Float32Array(grid.width * grid.height);
  values.fill(NO_DATA);
  let validCells = 0;
  let minTri = Infinity;
  let maxTri = -Infinity;
  let weightedTri = 0;
  let totalAreaM2 = 0;

  for (let y = 1; y < grid.height - 1; y++) {
    for (let x = 1; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      if (!grid.aoiMask[index]) continue;
      const gradient = getGradient(grid, x, y);
      if (!gradient) continue;

      values[index] = gradient.tri;
      minTri = Math.min(minTri, gradient.tri);
      maxTri = Math.max(maxTri, gradient.tri);
      weightedTri += gradient.tri * gradient.cellArea;
      totalAreaM2 += gradient.cellArea;
      validCells++;
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }
  if (validCells === 0) {
    throw new Error("DEM AOI tidak memiliki cukup piksel bertetangga untuk menghitung TRI.");
  }

  const colors = TRI_COLORS.map(colorToRgba);
  const rgba = new Uint8ClampedArray(grid.width * grid.height * 4);
  const classAreas = new Array(TRI_COLORS.length).fill(0) as number[];
  const classInterval = maxTri / TRI_COLORS.length;
  for (let y = 1; y < grid.height - 1; y++) {
    for (let x = 1; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      const value = values[index];
      if (!Number.isFinite(value)) continue;
      const gradient = getGradient(grid, x, y);
      if (!gradient) continue;
      const classIndex =
        classInterval === 0
          ? 0
          : Math.min(TRI_COLORS.length - 1, Math.floor(value / classInterval));
      classAreas[classIndex] += gradient.cellArea;
      const color = colors[classIndex];
      const outputIndex = index * 4;
      rgba[outputIndex] = color[0];
      rgba[outputIndex + 1] = color[1];
      rgba[outputIndex + 2] = color[2];
      rgba[outputIndex + 3] = color[3];
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }

  const classes = classAreas.map((areaM2, index) => {
    const lower = classInterval * index;
    const upper = classInterval * (index + 1);
    return {
      label: `${lower.toFixed(2)}–${upper.toFixed(2)} m`,
      color: TRI_COLORS[index],
      areaM2,
      percentage: (areaM2 / totalAreaM2) * 100,
    };
  });

  return {
    kind: "tri",
    dataUrl: createRasterDataUrl(grid, rgba),
    coordinates: grid.coordinates,
    zoom: grid.zoom,
    classes,
    validCells,
    totalAreaM2,
    minTri,
    maxTri,
    averageTri: weightedTri / totalAreaM2,
    processedCells: grid.processedCells,
  };
}

export async function analyzeLandforms(
  queryClient: QueryClient,
  flatSlopeThresholdDegrees: number,
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<LandformAnalysisResult> {
  if (
    !Number.isFinite(flatSlopeThresholdDegrees) ||
    flatSlopeThresholdDegrees < 0 ||
    flatSlopeThresholdDegrees > 15
  ) {
    throw new Error("Ambang terrain datar harus berada di antara 0° dan 15°.");
  }
  const grid = await getProjectGrid(queryClient, onProgress, onSourceStatus);
  const tpiValues = new Float32Array(grid.width * grid.height);
  tpiValues.fill(NO_DATA);
  let validCells = 0;
  let tpiSum = 0;
  let tpiSquaredSum = 0;

  for (let y = 1; y < grid.height - 1; y++) {
    for (let x = 1; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      if (!grid.aoiMask[index]) continue;
      const gradient = getGradient(grid, x, y);
      if (!gradient) continue;
      tpiValues[index] = gradient.tpi;
      tpiSum += gradient.tpi;
      tpiSquaredSum += gradient.tpi ** 2;
      validCells++;
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }
  if (validCells === 0) {
    throw new Error(
      "DEM AOI tidak memiliki cukup piksel bertetangga untuk klasifikasi landform."
    );
  }

  const meanTpi = tpiSum / validCells;
  const tpiStandardDeviation = Math.sqrt(
    Math.max(0, tpiSquaredSum / validCells - meanTpi ** 2)
  );
  const rgba = new Uint8ClampedArray(grid.width * grid.height * 4);
  const colors = LANDFORM_CLASSES.map(({ color }) => colorToRgba(color));
  const classAreas = new Array(LANDFORM_CLASSES.length).fill(0) as number[];
  let totalAreaM2 = 0;

  for (let y = 1; y < grid.height - 1; y++) {
    for (let x = 1; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      const tpi = tpiValues[index];
      if (!Number.isFinite(tpi)) continue;
      const gradient = getGradient(grid, x, y);
      if (!gradient) continue;
      const standardizedTpi =
        tpiStandardDeviation === 0 ? 0 : (tpi - meanTpi) / tpiStandardDeviation;
      let classIndex: number;
      if (standardizedTpi > 1) classIndex = 0;
      else if (standardizedTpi > 0.5) classIndex = 1;
      else if (standardizedTpi < -1) classIndex = 5;
      else if (standardizedTpi < -0.5) classIndex = 4;
      else if (gradient.slopeDegrees < flatSlopeThresholdDegrees) classIndex = 2;
      else classIndex = 3;

      classAreas[classIndex] += gradient.cellArea;
      totalAreaM2 += gradient.cellArea;
      const color = colors[classIndex];
      const outputIndex = index * 4;
      rgba[outputIndex] = color[0];
      rgba[outputIndex + 1] = color[1];
      rgba[outputIndex + 2] = color[2];
      rgba[outputIndex + 3] = color[3];
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }

  return {
    kind: "landform",
    dataUrl: createRasterDataUrl(grid, rgba),
    coordinates: grid.coordinates,
    zoom: grid.zoom,
    classes: LANDFORM_CLASSES.map(({ id }, index) => ({
      id,
      areaM2: classAreas[index],
      percentage: (classAreas[index] / totalAreaM2) * 100,
    })),
    flatSlopeThresholdDegrees,
    tpiStandardDeviation,
    validCells,
    totalAreaM2,
    processedCells: grid.processedCells,
  };
}

interface GridPoint {
  x: number;
  y: number;
}

interface ContourSegment {
  first: GridPoint;
  second: GridPoint;
}

interface ContourGraph {
  points: GridPoint[];
  adjacency: number[][];
  segments: ContourSegment[];
  pointIds: Map<string, number>;
}

function createContourGraph(): ContourGraph {
  return {
    points: [],
    adjacency: [],
    segments: [],
    pointIds: new Map(),
  };
}

function addContourSegment(
  graph: ContourGraph,
  first: GridPoint,
  second: GridPoint
): void {
  const pointId = (point: GridPoint) => {
    const key = `${Math.round(point.x * 10000)}:${Math.round(point.y * 10000)}`;
    const known = graph.pointIds.get(key);
    if (known != null) return known;
    const id = graph.points.length;
    graph.pointIds.set(key, id);
    graph.points.push(point);
    graph.adjacency.push([]);
    return id;
  };
  const firstId = pointId(first);
  const secondId = pointId(second);
  if (firstId === secondId) return;
  const segmentIndex = graph.segments.length;
  graph.segments.push({ first, second });
  graph.adjacency[firstId].push(segmentIndex);
  graph.adjacency[secondId].push(segmentIndex);
}

function traceContours(graph: ContourGraph): GridPoint[][] {
  const used = new Uint8Array(graph.segments.length);
  const paths: GridPoint[][] = [];
  const segmentEnd = (segmentIndex: number, pointId: number) => {
    const segment = graph.segments[segmentIndex];
    const firstId = graph.pointIds.get(
      `${Math.round(segment.first.x * 10000)}:${Math.round(segment.first.y * 10000)}`
    );
    return firstId === pointId ? segment.second : segment.first;
  };
  const trace = (startPoint: number, firstSegment: number) => {
    const path = [graph.points[startPoint]];
    let pointId = startPoint;
    let segmentIndex = firstSegment;
    while (!used[segmentIndex]) {
      used[segmentIndex] = 1;
      const nextPoint = segmentEnd(segmentIndex, pointId);
      path.push(nextPoint);
      const nextPointId = graph.pointIds.get(
        `${Math.round(nextPoint.x * 10000)}:${Math.round(nextPoint.y * 10000)}`
      );
      if (nextPointId == null || nextPointId === startPoint) break;
      const nextSegment = graph.adjacency[nextPointId].find((item) => !used[item]);
      if (nextSegment == null) break;
      pointId = nextPointId;
      segmentIndex = nextSegment;
    }
    if (path.length > 1) paths.push(path);
  };

  for (let pointId = 0; pointId < graph.points.length; pointId++) {
    if (graph.adjacency[pointId].length === 2) continue;
    for (const segmentIndex of graph.adjacency[pointId]) {
      if (!used[segmentIndex]) trace(pointId, segmentIndex);
    }
  }
  for (let segmentIndex = 0; segmentIndex < graph.segments.length; segmentIndex++) {
    if (!used[segmentIndex]) {
      const segment = graph.segments[segmentIndex];
      const pointId = graph.pointIds.get(
        `${Math.round(segment.first.x * 10000)}:${Math.round(segment.first.y * 10000)}`
      );
      if (pointId != null) trace(pointId, segmentIndex);
    }
  }
  return paths;
}

function contourIntersections(
  values: [number, number, number, number],
  points: [GridPoint, GridPoint, GridPoint, GridPoint],
  level: number
): GridPoint[] {
  const edges: [number, number][] = [
    [0, 1],
    [1, 2],
    [3, 2],
    [0, 3],
  ];
  const intersections: GridPoint[] = [];
  for (const [first, second] of edges) {
    const a = values[first];
    const b = values[second];
    if (!((a < level && b >= level) || (b < level && a >= level))) continue;
    const ratio = (level - a) / (b - a);
    intersections.push({
      x: points[first].x + (points[second].x - points[first].x) * ratio,
      y: points[first].y + (points[second].y - points[first].y) * ratio,
    });
  }
  return intersections;
}

function geoJsonFeature(
  points: GridPoint[],
  grid: TerrainGrid,
  level: number,
  major: boolean
): Feature<LineString, ContourProperties> {
  return {
    type: "Feature",
    properties: {
      elevation: level,
      major,
      label: `${level} m`,
    },
    geometry: {
      type: "LineString",
      coordinates: points.map((point) =>
        pixelToLngLat(
          point.x,
          point.y,
          grid.minTileX,
          grid.minTileY,
          grid.zoom
        )
      ),
    },
  };
}

export async function analyzeContours(
  queryClient: QueryClient,
  interval: number,
  indexEvery: number,
  labels: boolean,
  color: string,
  width: number,
  onProgress?: (progress: TileProgress) => void,
  onSourceStatus?: TerrainSourceStatusCallback
): Promise<ContourAnalysisResult> {
  if (!Number.isInteger(interval) || interval < 1 || interval > 500) {
    throw new Error("Interval kontur harus berupa bilangan bulat antara 1 dan 500 meter.");
  }
  if (!Number.isInteger(indexEvery) || indexEvery < 1 || indexEvery > 20) {
    throw new Error("Interval kontur indeks harus antara 1 dan 20.");
  }
  if (!Number.isFinite(width) || width < 0.5 || width > 5) {
    throw new Error("Lebar garis kontur harus antara 0,5 dan 5 piksel.");
  }
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new Error("Warna kontur tidak valid.");
  }

  const grid = await getProjectGrid(queryClient, onProgress, onSourceStatus);
  const elevations = grid.elevations;
  const graphs = new Map<number, ContourGraph>();
  let minElevation = Infinity;
  let maxElevation = -Infinity;

  for (let index = 0; index < elevations.length; index++) {
    if (!grid.aoiMask[index] || !Number.isFinite(elevations[index])) continue;
    minElevation = Math.min(minElevation, elevations[index]);
    maxElevation = Math.max(maxElevation, elevations[index]);
  }
  if (!Number.isFinite(minElevation) || !Number.isFinite(maxElevation)) {
    throw new Error("DEM AOI tidak memiliki nilai untuk membuat kontur.");
  }

  for (let y = 0; y < grid.height - 1; y++) {
    for (let x = 0; x < grid.width - 1; x++) {
      const index = y * grid.width + x;
      if (
        !grid.aoiMask[index] ||
        !grid.aoiMask[index + 1] ||
        !grid.aoiMask[index + grid.width] ||
        !grid.aoiMask[index + grid.width + 1]
      ) {
        continue;
      }
      const values: [number, number, number, number] = [
        elevations[index],
        elevations[index + 1],
        elevations[index + grid.width + 1],
        elevations[index + grid.width],
      ];
      if (!values.every(Number.isFinite)) continue;
      const cellMin = Math.min(...values);
      const cellMax = Math.max(...values);
      const firstLevel = Math.ceil(cellMin / interval) * interval;
      const lastLevel = Math.floor(cellMax / interval) * interval;
      if (firstLevel > lastLevel) continue;

      const points: [GridPoint, GridPoint, GridPoint, GridPoint] = [
        { x, y },
        { x: x + 1, y },
        { x: x + 1, y: y + 1 },
        { x, y: y + 1 },
      ];
      for (let level = firstLevel; level <= lastLevel; level += interval) {
        const intersections = contourIntersections(values, points, level);
        let pairs: [GridPoint, GridPoint][] = [];
        if (intersections.length === 2) {
          pairs = [[intersections[0], intersections[1]]];
        } else if (intersections.length === 4) {
          const centerBelow = values.reduce((sum, value) => sum + value, 0) / 4 < level;
          const firstBelow = values[0] < level;
          pairs =
            centerBelow === firstBelow
              ? [
                  [intersections[0], intersections[1]],
                  [intersections[2], intersections[3]],
                ]
              : [
                  [intersections[0], intersections[3]],
                  [intersections[1], intersections[2]],
                ];
        }
        if (pairs.length === 0) continue;
        let graph = graphs.get(level);
        if (!graph) {
          graph = createContourGraph();
          graphs.set(level, graph);
        }
        for (const [first, second] of pairs) {
          addContourSegment(graph, first, second);
        }
      }
    }
    if (y % 16 === 0) {
      onProgress?.({ stage: "analysis", completed: y, total: grid.height });
      await yieldToBrowser();
    }
  }

  const features: Feature<LineString, ContourProperties>[] = [];
  for (const [level, graph] of graphs) {
    const major = Math.round(level / interval) % indexEvery === 0;
    for (const path of traceContours(graph)) {
      if (path.length > 1) features.push(geoJsonFeature(path, grid, level, major));
    }
  }
  if (features.length === 0) {
    throw new Error("Tidak ada garis kontur yang dapat dibuat pada interval tersebut.");
  }

  return {
    kind: "contours",
    geojson: { type: "FeatureCollection", features },
    zoom: grid.zoom,
    interval,
    indexEvery,
    labels,
    color,
    width,
    contourCount: features.length,
    minElevation,
    maxElevation,
    processedCells: grid.processedCells,
  };
}
