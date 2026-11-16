/**
 * Reproyeksi GeoJSON dari CRS proyek (UTM) ke WGS84.
 * Port dari Ainaro `lib/reproject.ts`; CRS kini dari REGION.crs.
 */
import proj4 from "proj4";
import type { Geometry } from "geojson";
import { REGION } from "@/lib/config";

proj4.defs(REGION.crs.epsg, REGION.crs.proj4);
const conv = proj4(REGION.crs.epsg, "EPSG:4326");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

function tc(coords: Any): Any {
  if (!Array.isArray(coords)) return coords;
  if (coords.length >= 2 && typeof coords[0] === "number" && typeof coords[1] === "number") {
    const [lon, lat] = conv.forward([coords[0], coords[1]]);
    return coords.length > 2 ? [lon, lat, ...coords.slice(2)] : [lon, lat];
  }
  return coords.map(tc);
}

function tg(g: Any): Geometry {
  if (!g) return g;
  if (g.type === "GeometryCollection") return { ...g, geometries: (g.geometries || []).map(tg) };
  return { ...g, coordinates: tc(g.coordinates) };
}

/** True bila koordinat pertama berada dalam rentang derajat (sudah WGS84). */
export function isWGS84GeoJSON(gj: Any): boolean {
  const name: string | undefined = gj?.crs?.properties?.name;
  if (name && name.includes(REGION.crs.epsg.split(":")[1])) return false;
  const first = (c: Any): number[] | null =>
    Array.isArray(c) && typeof c[0] === "number" ? c : Array.isArray(c) ? first(c[0]) : null;
  const f = gj?.features?.find((x: Any) => x?.geometry);
  const c = f ? first(f.geometry.type === "GeometryCollection" ? f.geometry.geometries?.[0]?.coordinates : f.geometry.coordinates) : null;
  return !c || (Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90);
}

export function reprojectGeoJSON(gj: Any): Any {
  if (!gj) return gj;
  if (gj.type === "FeatureCollection") {
    const { crs: _crs, ...rest } = gj;
    return { ...rest, features: (gj.features || []).map((f: Any) => ({ ...f, geometry: tg(f.geometry) })) };
  }
  if (gj.type === "Feature") return { ...gj, geometry: tg(gj.geometry) };
  return tg(gj);
}
