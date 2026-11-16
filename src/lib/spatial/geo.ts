import proj4 from "proj4";
import { REGION } from "@/lib/config";

type XY = [number, number];

proj4.defs(REGION.crs.epsg, REGION.crs.proj4);
const FWD = proj4("EPSG:4326", REGION.crs.epsg);

export function toUTM([lng, lat]: number[]): XY {
  const r = FWD.forward([lng, lat]);
  return [r[0], r[1]];
}
export function toLngLat([e, n]: number[]): XY {
  const r = FWD.inverse([e, n]);
  return [r[0], r[1]];
}

const dist = (a: XY, b: XY) => Math.hypot(b[0] - a[0], b[1] - a[1]);

function shoelace(ring: XY[]) {
  let s = 0;
  for (let i = 0; i < ring.length - 1; i++) s += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(s) / 2;
}

function convexHull(pts0: XY[]): XY[] {
  const pts = pts0.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cross = (o: XY, a: XY, b: XY) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: XY[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: XY[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

export function minAreaRect(utmPts: XY[]) {
  const h = convexHull(utmPts);
  if (h.length < 3)
    return h.length === 2 ? { length: dist(h[0], h[1]), width: 0, angle: 0 } : { length: 0, width: 0, angle: 0 };
  let best = { area: Infinity, length: 0, width: 0, angle: 0 };
  for (let i = 0; i < h.length; i++) {
    const p1 = h[i], p2 = h[(i + 1) % h.length];
    const ex = p2[0] - p1[0], ey = p2[1] - p1[1];
    const L = Math.hypot(ex, ey);
    if (!L) continue;
    const ux = ex / L, uy = ey / L, vx = -uy, vy = ux;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const p of h) {
      const du = p[0] * ux + p[1] * uy, dv = p[0] * vx + p[1] * vy;
      if (du < minU) minU = du;
      if (du > maxU) maxU = du;
      if (dv < minV) minV = dv;
      if (dv > maxV) maxV = dv;
    }
    const w = maxU - minU, ht = maxV - minV, area = w * ht;
    if (area < best.area) best = { area, length: Math.max(w, ht), width: Math.min(w, ht), angle: Math.atan2(uy, ux) };
  }
  return best;
}

export function measureLine(lngLats: number[][], k = 1) {
  if (lngLats.length < 2) return null;
  const utm = lngLats.map(toUTM);
  const segments: number[] = [];
  let total = 0;
  for (let i = 1; i < utm.length; i++) {
    const d = dist(utm[i - 1], utm[i]) * k;
    segments.push(d);
    total += d;
  }
  const first = utm[0];
  const last = utm[utm.length - 1];
  const deltaEast = last[0] - first[0];
  const deltaNorth = last[1] - first[1];
  const bearing =
    Math.hypot(deltaEast, deltaNorth) > 0
      ? (Math.atan2(deltaEast, deltaNorth) * 180 / Math.PI + 360) % 360
      : null;
  return { total, segments, bearing };
}

export function measurePolygon(lngLats: number[][], k = 1) {
  if (lngLats.length < 3) return null;
  const utm = lngLats.map(toUTM);
  const ring = [...utm, utm[0]];
  const area = shoelace(ring) * k * k;
  let perimeter = 0;
  for (let i = 1; i < ring.length; i++) perimeter += dist(ring[i - 1], ring[i]) * k;
  const rect = minAreaRect(utm);
  return { area, hectare: area / 10000, perimeter, length: rect.length * k, width: rect.width * k, bearing: rect.angle };
}

export const fmtLngLat = (lng: number, lat: number, d = 6) =>
  `${Math.abs(lat).toFixed(d)}° ${lat < 0 ? "S" : "N"}, ${Math.abs(lng).toFixed(d)}° ${lng < 0 ? "W" : "E"}`;

export const fmtUTM = (lng: number, lat: number) => {
  const [e, n] = toUTM([lng, lat]);
  return `E ${e.toFixed(2)}  N ${n.toFixed(2)}`;
};

export function parseCoordinate(input: string): XY | null {
  const nums = input.replace(/[^\d.\-\s,;]/g, " ").split(/[\s,;]+/).filter(Boolean).map(Number);
  if (nums.length !== 2 || nums.some((n) => !Number.isFinite(n))) return null;
  const [a, b] = nums;
  if (Math.abs(a) <= 90 && Math.abs(b) <= 180 && Math.abs(b) > 90) return [b, a]; // lat, lng
  if (Math.abs(a) <= 180 && Math.abs(b) <= 90 && Math.abs(a) > 90) return [a, b]; // lng, lat
  if (a > 100000 && a < 1000000 && b > 1000000 && b < 10000000) return toLngLat([a, b]); // UTM
  return null;
}
