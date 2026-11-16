import * as maplibregl from "maplibre-gl";

import type {
  Map as MLMap,
  MapMouseEvent,
  GeoJSONSource,
} from "maplibre-gl";
import type { Feature, FeatureCollection, LineString, Point, Polygon,} from "geojson";
import { measureLine, measurePolygon,} from "./geo";
import type { ToolMode } from "./toolMode";
const SRC = "__measure_src";
const L_FILL = "__measure_fill";
const L_LINE = "__measure_line";
const L_VERT = "__measure_vert";
const L_LABEL = "__measure_label";
type MeasureMode = Exclude<ToolMode, null>;
type Coordinate = [number, number];
interface MeasureLineResult {
  total: number;
  bearing: number | null;
  [key: string]: unknown;
}
interface MeasurePolygonResult {
  area: number;
  length: number;
  width: number;
  [key: string]: unknown;
}
type MeasureResult =
  | {
      mode: "distance";
      total: number;
      finished: boolean;
      unit: "m";
      k: number;
      [key: string]: unknown;
    }
  | {
      mode: "elevation";
      horizontal: number;
      elevation1: number;
      elevation2: number;
      deltaElevation: number;
      slopePercent: number;
      slopeDegree: number;
      finished: boolean;
      unit: "m";
      k: number;
      [key: string]: unknown;
    }
    | {
      mode: "profile";
      samples: ProfileSample[];
      segments: ProfileSegment[];
      total: number;
      elevStart: number;
      elevEnd: number;
      deltaElevation: number;
      slopePercent: number;
      slopeRatio: number | null;
      minElev: number;
      maxElev: number;
            hasCounterSlope: boolean;
      finished: boolean;
      unit: "m";
      k: number;
      [key: string]: unknown;
    }
  | {
      mode: "area";
      area?: number;
      length?: number;
      width?: number;
      pendingPerimeter?: number;
      finished: boolean;
      unit: "m";
      k: number;
      [key: string]: unknown;
    }
  | null;

interface MeasureControlOptions {
  onResult?: (result: MeasureResult) => void;
  onStop?: () => void;
  onComplete?: (mode: MeasureMode) => void;
  scaleFactor?: number;
  t?: (key: string) => string;
}
export interface ProfileSample {
  dist: number;
  elev: number;
  lng: number;
  lat: number;
}

export interface ProfileSegment {
  index: number;
  from: number;
  to: number;
  length: number;
  elevFrom: number;
  elevTo: number;
  deltaElevation: number;
  slopePercent: number;
  slopeRatio: number | null;
  counterSlope: boolean;
}
export class MeasureControl {
  map: MLMap;
  onResult: (result: MeasureResult) => void;
  onStop: () => void;
  onComplete: (mode: MeasureMode) => void;
  scaleFactor: number;
  t: (key: string) => string;
  mode: MeasureMode | null;
  coords: Coordinate[];
  hover: Coordinate | null;
  private _displayMode: MeasureMode | null = null;
  private _resultPopup: maplibregl.Popup | null = null;
  private _resultPopupState:
    | {
        position: Coordinate;
        mode: MeasureMode;
        coords: Coordinate[];
      }
    | null = null;
private _popups = new Set<maplibregl.Popup>();
  constructor(
  map: MLMap,
  options: MeasureControlOptions = {}
) {
  this.map = map;
  this.onResult =
    options.onResult ??
    (() => {});
  this.onStop =
    options.onStop ??
    (() => {});
  this.onComplete =
    options.onComplete ??
    (() => {});
  this.scaleFactor =
  options.scaleFactor ?? 1;
  this.t =
    options.t ??
    ((key: string) => key);
  this.mode = null;
  this.coords = [];
  this.hover = null;
  this._onClick = this._onClick.bind(this);
  this._onMove = this._onMove.bind(this);
  this._onDbl = this._onDbl.bind(this);
  this._onKey = this._onKey.bind(this);
}
setTranslator(t: (key: string) => string): void {
  this.t = t;
  if (this.coords.length > 0) {
    this._setData(this.coords);
  }
  if (
    this._resultPopup &&
    this._resultPopupState
  ) {
    const { position, mode, coords } =
      this._resultPopupState;

    this._resultPopup.setHTML(
      this._buildResultPopupHtml(
        mode,
        coords
      )
    );

    this._resultPopup.setLngLat({
      lng: position[0],
      lat: position[1],
    });
  }
}
  private _sampleProfile(
  coords: Coordinate[],
  maxSamples = 400
): ProfileSample[] {
  if (coords.length < 2) {
    return [];
  }

  const segLengths: number[] = [];
  let totalLength = 0;

  for (let i = 0; i < coords.length - 1; i++) {
    const r = measureLine(
      [coords[i], coords[i + 1]],
      this.scaleFactor
    ) as MeasureLineResult | null;

    const len = r?.total ?? 0;
    segLengths.push(len);
    totalLength += len;
  }

  if (totalLength <= 0) {
    return [];
  }

  const step = Math.max(2, totalLength / maxSamples);

  const samples: ProfileSample[] = [];
  let cumulative = 0;

  for (let i = 0; i < coords.length - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const segLen = segLengths[i];

    if (segLen <= 0) {
      continue;
    }

    const n = Math.max(1, Math.ceil(segLen / step));

    for (let j = 0; j < n; j++) {
      const f = j / n;
      const lng = a[0] + (b[0] - a[0]) * f;
      const lat = a[1] + (b[1] - a[1]) * f;

      const elev = this._getElevation([lng, lat]);

      if (elev == null) {
        continue;
      }

      samples.push({
        dist: cumulative + segLen * f,
        elev,
        lng,
        lat,
      });
    }

    cumulative += segLen;
  }

  const last = coords[coords.length - 1];
  const lastElev = this._getElevation(last);

  if (lastElev != null) {
    samples.push({
      dist: cumulative,
      elev: lastElev,
      lng: last[0],
      lat: last[1],
    });
  }

  return samples;
}
  private _buildProfileSegments(
  coords: Coordinate[],
  samples: ProfileSample[]
): ProfileSegment[] {
  const segments: ProfileSegment[] = [];
  let cumulative = 0;

  const elevAt = (target: number): number | null => {
    let best: ProfileSample | null = null;
    let bestDiff = Infinity;

    for (const s of samples) {
      const diff = Math.abs(s.dist - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = s;
      }
    }

    return best ? best.elev : null;
  };

  for (let i = 0; i < coords.length - 1; i++) {
    const r = measureLine(
      [coords[i], coords[i + 1]],
      this.scaleFactor
    ) as MeasureLineResult | null;

    const len = r?.total ?? 0;
    if (len <= 0) {
      continue;
    }

    const from = cumulative;
    const to = cumulative + len;

    const elevFrom = elevAt(from);
    const elevTo = elevAt(to);

    cumulative = to;

    if (elevFrom == null || elevTo == null) {
      continue;
    }

    const delta = elevTo - elevFrom;
    const slopePercent = (delta / len) * 100;

    segments.push({
      index: i + 1,
      from,
      to,
      length: len,
      elevFrom,
      elevTo,
      deltaElevation: delta,
      slopePercent,
      slopeRatio:
        Math.abs(delta) > 0.001
          ? len / Math.abs(delta)
          : null,
      counterSlope: delta > 0.01,
    });
  }

  return segments;
}
private _ensureLayers(): void {
  if (!this.map.getSource(SRC)) {
    this.map.addSource(SRC, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
  }
  if (!this.map.getLayer(L_FILL)) {
    this.map.addLayer({
      id: L_FILL,
      type: "fill",
      source: SRC,
      filter: [
        "==",
        ["geometry-type"],
        "Polygon",
      ],
      paint: {
        "fill-color": "#2dd4bf",
        "fill-opacity": 0.12,
      },
    });
  }
  if (!this.map.getLayer(L_LINE)) {
    this.map.addLayer({
      id: L_LINE,
      type: "line",
      source: SRC,
      filter: [
        "==",
        ["geometry-type"],
        "LineString",
      ],
      layout: {
        "line-cap": "round",
        "line-join": "round",
      },
      paint: {
        "line-color": "#ffff00",
        "line-width": 4,
        "line-opacity": 1,
      },
    });
  }
  if (!this.map.getLayer(L_VERT)) {
    this.map.addLayer({
      id: L_VERT,
      type: "circle",
      source: SRC,
      filter: [
        "==",
        ["geometry-type"],
        "Point",
      ],
      paint: {
        "circle-radius": 6,
        "circle-color": "#ffff00",
        "circle-stroke-color": "#000000",
        "circle-stroke-width": 2,
      },
    });
  }
if (!this.map.getLayer(L_LABEL)) {
  this.map.addLayer({
    id: L_LABEL,
    type: "symbol",
    source: SRC,
    filter: [
      "==",
      ["geometry-type"],
      "Point",
    ],
    layout: {
      "text-field": ["get", "label"],
      "text-size": 12,
      "text-anchor": "bottom",
      "text-offset": [0, -1.2],
      "text-allow-overlap": true,
      "text-ignore-placement": true,
    },
    paint: {
      "text-color": "#111827",
      "text-halo-color": "#ffffff",
      "text-halo-width": 4,
      "text-halo-blur": 0.2,
    },
  });
}
  this.map.setLayoutProperty(
    L_FILL,
    "visibility",
    "visible"
  );

  this.map.setLayoutProperty(
    L_LINE,
    "visibility",
    "visible"
  );

  this.map.setLayoutProperty(
    L_VERT,
    "visibility",
    "visible"
  );
  this.map.setLayoutProperty(
  L_LABEL,
  "visibility",
  "visible"
);
}

private _addPopup(
  popup: maplibregl.Popup
): void {
  this._popups.add(popup);
  popup.on("close", () => {
    this._popups.delete(popup);
  });
  popup.addTo(this.map);
}

private _closePopups(): void {
  this._popups.forEach((popup) => {
    popup.remove();
  });
  this._popups.clear();
}
  start(mode: MeasureMode): void {
    this._closePopups();
    console.log(
      "MEASURE START:",
      mode
    );
    this._removeListeners();
    this.mode = mode;
    this._displayMode = mode;
    this.coords = [];
    this.hover = null;
    this._resultPopup = null;
    this._resultPopupState = null;
    this._ensureLayers();
    this._setData([]);
    this.map.on(
      "click",
      this._onClick
    );
    this.map.on(
      "mousemove",
      this._onMove
    );
    this.map.on(
      "dblclick",
      this._onDbl
    );
    document.addEventListener(
      "keydown",
      this._onKey
    );
    this.map.doubleClickZoom.disable();
    this.map
      .getCanvas()
      .style.cursor = "crosshair";
    console.log(
      "MEASURE CLICK LISTENER TERPASANG"
    );
  }

 private _removeListeners(
 removeKeyboard = true,
 restoreDoubleClickZoom = true
): void {
  this.map.off(
    "click",
    this._onClick
  );
  this.map.off(
    "mousemove",
    this._onMove
  );
  this.map.off(
    "dblclick",
    this._onDbl
  );
  if (removeKeyboard) {
    document.removeEventListener(
      "keydown",
      this._onKey
    );
  }
  if (restoreDoubleClickZoom && this.map.doubleClickZoom) {
    this.map.doubleClickZoom.enable();
  }
  this.map
    .getCanvas()
    .style.cursor = "";
}
private _finish(mode: MeasureMode): void {
  this.mode = null;
  this.hover = null;
  this._removeListeners(true, false);
  setTimeout(() => this.map.doubleClickZoom.enable(), 0);
  this.onComplete(mode);
}
  stop(): void {
  this._removeListeners(true);
  this.hover = null;
  this.mode = null;
}
  clear(): void {
  this._closePopups();

  this._resultPopup = null;
  this._resultPopupState = null;

  this.coords = [];
  this.hover = null;
  this.mode = null;
  this._displayMode = null;

  if (this.map.getSource(SRC)) this._setData([]);
  this.onResult(null);
}
  cancel(): void {
  console.log("MEASURE CANCEL");

  this._closePopups();
  this._removeListeners(true);

  this.coords = [];
  this.hover = null;
  this.mode = null;
  this._displayMode = null;

  this._resultPopup = null;
  this._resultPopupState = null;

  this._setData([]);
  this.onResult(null);
  this.onStop();
}
  private _setData(
    coords: Coordinate[]
  ): void {
    const source =
      this.map.getSource(SRC) as GeoJSONSource | undefined;
    if (!source) {
      console.warn(
        "MEASURE: source tidak ditemukan"
      );
      return;
    }
    const geojson =
      this._fc(coords);
    console.log(
      "MEASURE DRAW:",
      {
        mode: this.mode,
        coords,
        geojson,
        lineLayer:
          !!this.map.getLayer(L_LINE),
        vertexLayer:
          !!this.map.getLayer(L_VERT),
      }
    );
    source.setData(geojson);
  }
  private _getElevation(
  coord: Coordinate
): number | null {
  // queryTerrainElevation() mengembalikan elevasi yang SUDAH dikalikan
  // terrain exaggeration (lihat Terrain.getElevationForLngLat MapLibre),
  // sehingga dibagi kembali agar nilai yang ditampilkan adalah elevasi aktual.
  const raw =
    this.map.queryTerrainElevation(coord);
  const ex = this.map.getTerrain()?.exaggeration ?? 1;
  // MapLibre mengembalikan tepat 0 bila tile DEM belum/tidak termuat
  // (Terrain.getDEMElevation). Nilai 0 persis diperlakukan sebagai "tidak ada
  // data" agar tidak tampil sebagai elevasi faktual 0 m.
  const elevation =
    raw == null || raw === 0 ? null : raw / (ex || 1);

  if (
    elevation == null ||
    !Number.isFinite(elevation)
  ) {
    return null;
  }

  return elevation;
}
  private _onClick(
  e: MapMouseEvent
): void {
  if (!this.mode) {
    return;
  }

  if (e.originalEvent.detail >= 2) {
    console.log(
      "MEASURE CLICK DIABAIKAN - BAGIAN DARI DOUBLE CLICK"
    );

    return;
  }

  const point: Coordinate = [
    e.lngLat.lng,
    e.lngLat.lat,
  ];

  console.log(
    "MEASURE CLICK:",
    point
  );

  this.coords.push(point);

  this.hover = null;

  console.log(
    "MEASURE COORDS:",
    this.coords
  );

  this._update();
}

  private _onMove(
    e: MapMouseEvent
  ): void {
    if (!this.mode) {
      return;
    }

    if (this.coords.length === 0) {
      return;
    }

    this.hover = [
      e.lngLat.lng,
      e.lngLat.lat,
    ];

    this._update();
  }

  private _onDbl(_e: MapMouseEvent): void {
  if (!this.mode) {
    return;
  }

  console.log("MEASURE DOUBLE CLICK - FINISH");

  if (this.coords.length === 0) {
    return;
  }

  const finishedMode = this.mode;
  const finalCoords = this.coords.slice();

  this._displayMode = finishedMode;
  this.hover = null;

  this._setData(finalCoords);

  this._updateResult(
    finalCoords,
    true
  );

  this._closePopups();

  if (finishedMode !== "profile") {
    this._showResultPopup(
      finalCoords[finalCoords.length - 1],
      finishedMode,
      finalCoords
    );
  }
  this._finish(finishedMode);
}

  private _onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") {
    console.log("MEASURE ESCAPE - CANCEL");

    e.preventDefault();
    e.stopPropagation();

    this.cancel();
    return;
  }

  if (!this.mode) {
    return;
  }

  if (e.key === "Enter") {
    if (this.coords.length === 0) {
      return;
    }

    const finishedMode = this.mode;
    const finalCoords = this.coords.slice();

    this._displayMode = finishedMode;
    this.hover = null;

    this._setData(finalCoords);

    this._updateResult(
      finalCoords,
      true
    );

        this._closePopups();

    if (finishedMode !== "profile") {
      this._showResultPopup(
        finalCoords[finalCoords.length - 1],
        finishedMode,
        finalCoords
      );
    }

    this._finish(finishedMode);

    return;
  }
}

  private _working(): Coordinate[] {
    const c =
      this.coords.slice();

    if (
      this.hover &&
      this.coords.length > 0
    ) {
      c.push(this.hover);
    }

    return c;
  }

  private _update(
    finished = false
  ): void {
    if (!this.mode) {
      return;
    }

    const c =
      this._working();

    console.log(
      "MEASURE UPDATE:",
      c
    );
    this._setData(c);
    this._updateResult(
      c,
      finished
    );
  }

  private _updateResult(
    c: Coordinate[],
    finished = false
  ): void {
    const k = this.scaleFactor;

    if (this.mode === "distance") {
      const r =
        measureLine(
          c,
          k
        ) as MeasureLineResult | null;

      this.onResult(
        r
          ? {
              mode: "distance",
              ...r,
              finished,
              unit: "m",
              k,
            }
          : null
      );

      return;
    }

    if (this.mode === "elevation") {
      if (c.length < 2) {
        this.onResult(null);
        return;
      }

      const p1 = c[0];
      const p2 = c[1];

      const r =
        measureLine(
          [p1, p2],
          k
        ) as MeasureLineResult | null;

      if (!r || r.total <= 0) {
        this.onResult(null);
        return;
      }

      const elevation1 =
        this._getElevation(p1);

      const elevation2 =
        this._getElevation(p2);

      if (
        elevation1 == null ||
        elevation2 == null
      ) {
        this.onResult(null);
        return;
      }

      const deltaElevation =
        elevation2 - elevation1;

      const slopePercent =
        (deltaElevation / r.total) * 100;

      const slopeDegree =
        Math.atan(
          deltaElevation / r.total
        ) *
        (180 / Math.PI);

      this.onResult({
        mode: "elevation",

        horizontal: r.total,

        elevation1,
        elevation2,

        deltaElevation,

        slopePercent,
        slopeDegree,

        finished,

        unit: "m",

        k,
      });

      return;
    }
    if (this.mode === "profile") {
      if (c.length < 2) {
        this.onResult(null);
        return;
      }

      // sampling hanya saat selesai — mahal untuk dijalankan tiap mousemove
      if (!finished) {
        const r = measureLine(
          c,
          k
        ) as MeasureLineResult | null;

        this.onResult(
          r
            ? {
                mode: "distance",
                ...r,
                finished: false,
                unit: "m",
                k,
              }
            : null
        );

        return;
      }

      const samples = this._sampleProfile(c);

      if (samples.length < 2) {
        console.warn(
          "PROFILE: elevasi tidak tersedia. Pastikan terrain aktif."
        );
        this.onResult(null);
        return;
      }

      const segments = this._buildProfileSegments(c, samples);

      const total = samples[samples.length - 1].dist;
      const elevStart = samples[0].elev;
      const elevEnd = samples[samples.length - 1].elev;
      const delta = elevEnd - elevStart;

      const elevs = samples.map((s) => s.elev);

      this.onResult({
        mode: "profile",
        samples,
        segments,
        total,
        elevStart,
        elevEnd,
        deltaElevation: delta,
        slopePercent: (delta / total) * 100,
        slopeRatio:
          Math.abs(delta) > 0.001
            ? total / Math.abs(delta)
            : null,
        minElev: Math.min(...elevs),
        maxElev: Math.max(...elevs),
        hasCounterSlope: segments.some((s) => s.counterSlope),
        finished: true,
        unit: "m",
        k,
      });

      return;
    }
    if (this.mode === "area") {
      if (c.length >= 3) {
        const r =
          measurePolygon(
            c,
            k
          ) as MeasurePolygonResult;

        this.onResult({
          mode: "area",
          ...r,
          finished,
          unit: "m",
          k,
        });

        return;
      }

      if (c.length === 2) {
        const r =
          measureLine(
            c,
            k
          ) as MeasureLineResult | null;

        this.onResult(
          r
            ? {
                mode: "area",
                pendingPerimeter:
                  r.total,
                finished,
                unit: "m",
                k,
              }
            : null
        );

        return;
      }

      this.onResult(null);
      return;
    }

    this.onResult(null);
  }

  private _showResultPopup(
  position: Coordinate | undefined,
  mode: MeasureMode,
  coords: Coordinate[]
): void {
  if (!position) {
    return;
  }

  const html =
    this._buildResultPopupHtml(
      mode,
      coords
    );

  const popup =
    new maplibregl.Popup({
      closeButton: true,
      closeOnClick: false,
      offset: 15,
    })
      .setLngLat({
        lng: position[0],
        lat: position[1],
      })
      .setHTML(html);

  this._resultPopup = popup;

  this._resultPopupState = {
    position: [...position] as Coordinate,
    mode,
    coords: coords.slice(),
  };

  popup.on("close", () => {
    if (this._resultPopup === popup) {
      this._resultPopup = null;
      this._resultPopupState = null;
    }
  });

  this._addPopup(popup);
}
private _buildResultPopupHtml(
  mode: MeasureMode,
  coords: Coordinate[]
): string {
  const t = this.t;

  let html = `
    <div style="
      min-width: 190px;
      font-family: var(--font-sans), system-ui, sans-serif;
      color: #E8F1EF;
      background: transparent;
    ">

      <div style="
        color: #22D3EE;
        font-size: 11px;
        letter-spacing: .08em;
        font-weight: 700;
        margin-bottom: 8px;
      ">
        ${t("measurement_result")}
      </div>
  `;

  if (mode === "distance") {
    const r =
      measureLine(
        coords,
        this.scaleFactor
      ) as MeasureLineResult | null;

    if (r) {
      html += `
        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
          margin-bottom:5px;
        ">
          <span style="color:#8FA3A6;">${t("measurement_cumulative_distance")}</span>

          <b style="color:#E8F1EF;">
            ${fmtLen(r.total)}
          </b>
        </div>
        <div style="display:flex;justify-content:space-between;gap:15px;">
          <span style="color:#8FA3A6;">${t("measurement_bearing")}</span>
          <b style="color:#E8F1EF;">${r.bearing == null ? "—" : `${r.bearing.toFixed(1)}°`}</b>
        </div>
      `;
    }
  }

  if (
    mode === "elevation" &&
    coords.length >= 2
  ) {
    const r =
      measureLine(
        coords.slice(0, 2),
        this.scaleFactor
      ) as MeasureLineResult | null;

    const elevation1 =
      this._getElevation(coords[0]);

    const elevation2 =
      this._getElevation(coords[1]);

    if (r && r.total > 0) {
      html += `
        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
          margin-bottom:5px;
        ">
          <span style="color:#8FA3A6;">${t("measurement_horizontal_distance")}</span>
          <b style="color:#E8F1EF;">${fmtLen(r.total)}</b>
        </div>
      `;

      if (elevation1 != null && elevation2 != null) {
        const deltaElevation = elevation2 - elevation1;
        const slopePercent = (deltaElevation / r.total) * 100;
        const slopeDegree =
          Math.atan(deltaElevation / r.total) * (180 / Math.PI);
        html += `
        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
          margin-bottom:5px;
        ">
          <span style="color:#8FA3A6;">
            ${t("measurement_elevation_point_1")}
          </span>

          <b style="color:#E8F1EF;">
            ${elevation1.toFixed(2)} m
          </b>
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
          margin-bottom:5px;
        ">
          <span style="color:#8FA3A6;">
            ${t("measurement_elevation_point_2")}
          </span>

          <b style="color:#E8F1EF;">
            ${elevation2.toFixed(2)} m
          </b>
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
          margin-bottom:5px;
        ">
          <span style="color:#8FA3A6;">
            ${t("measurement_elevation_difference")}
          </span>

          <b style="color:#E8F1EF;">
            ${deltaElevation.toFixed(2)} m
          </b>
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
          margin-bottom:5px;
        ">
          <span style="color:#8FA3A6;">
            ${t("measurement_slope")}
          </span>

          <b style="color:#E8F1EF;">
            ${slopePercent.toFixed(2)}%
          </b>
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          gap:15px;
        ">
          <span style="color:#8FA3A6;">
            ${t("measurement_angle")}
          </span>

          <b style="color:#E8F1EF;">
            ${slopeDegree.toFixed(2)}°
          </b>
        </div>
      `;
      } else {
        html += `<div style="color:#FCA5A5;font-size:11px;">${t("elevation_nodata")}</div>`;
      }
    }
  }

  if (
    mode === "area" &&
    coords.length >= 3
  ) {
    const r =
      measurePolygon(
        coords,
        this.scaleFactor
      ) as MeasurePolygonResult;

    html += `
      <div style="
        display:flex;
        justify-content:space-between;
        gap:15px;
        margin-bottom:5px;
      ">
        <span style="color:#8FA3A6;">
          ${t("measurement_area")}
        </span>

        <b style="color:#E8F1EF;">
          ${fmtArea(r.area)}
        </b>
      </div>

      <div style="
        display:flex;
        justify-content:space-between;
        gap:15px;
        margin-bottom:5px;
      ">
        <span style="color:#8FA3A6;">
          ${t("measurement_length")}
        </span>

        <b style="color:#E8F1EF;">
          ${fmtLen(r.length)}
        </b>
      </div>

      <div style="
        display:flex;
        justify-content:space-between;
        gap:15px;
      ">
        <span style="color:#8FA3A6;">
          ${t("measurement_width")}
        </span>

        <b style="color:#E8F1EF;">
          ${fmtLen(r.width)}
        </b>
      </div>
    `;
  }

  html += `</div>`;

  return html;
}
  private _fc(
  c: Coordinate[]
): FeatureCollection {
  const feats: Feature[] = [];

  const currentMode =
    this.mode ?? this._displayMode;

  if (
    currentMode === "area" &&
    c.length >= 3
  ) {
    const polygon: Polygon = {
      type: "Polygon",
      coordinates: [
        [
          ...c,
          c[0],
        ],
      ],
    };

    feats.push({
      type: "Feature",
      geometry: polygon,
      properties: {},
    });
  }

  if (c.length >= 2) {
    const line: LineString = {
      type: "LineString",
      coordinates: c,
    };

    feats.push({
      type: "Feature",
      geometry: line,
      properties: {},
    });
  }

  this.coords.forEach((p, index) => {
    const point: Point = {
      type: "Point",
      coordinates: p,
    };

    feats.push({
      type: "Feature",
      geometry: point,
      properties: {
        label: `${this.t("measurement_point")} ${index + 1}`,
      },
    });
  });

  return {
    type: "FeatureCollection",
    features: feats,
  };
}
}
export function fmtLen(
  m: number
): string {
  return m >= 1000
    ? `${(m / 1000).toFixed(3)} km`
    : `${m.toFixed(2)} m`;
}

export function fmtArea(
  m2: number
): string {
  return m2 >= 10000
    ? `${(m2 / 10000).toFixed(4)} ha (${m2.toFixed(2)} m²)`
    : `${m2.toFixed(2)} m²`;
}
