"use client";

import { create } from "zustand";
import { DEFAULT_BASEMAP, preferredTerrain, type TerrainOption } from "@/lib/basemaps";
import { REGION } from "@/lib/config";
import type { ToolMode } from "@/lib/spatial/toolMode";

export type ViewMode = "2d" | "3d";

interface MapState {
  ready: boolean;
  setReady: (v: boolean) => void;

  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;

  basemap: string;
  setBasemap: (id: string) => void;

  terrain: TerrainOption["id"];
  setTerrain: (t: TerrainOption["id"]) => void;
  exaggeration: number;
  setExaggeration: (v: number) => void;
  hillshade: boolean;
  setHillshade: (v: boolean) => void;
  hillshadeAzimuth: number;
  setHillshadeAzimuth: (v: number) => void;
  hillshadeAltitude: number;
  setHillshadeAltitude: (v: number) => void;
  hillshadeOpacity: number;
  setHillshadeOpacity: (v: number) => void;
  hillshadeMultidirectional: boolean;
  setHillshadeMultidirectional: (v: boolean) => void;

  tool: ToolMode;
  setTool: (t: ToolMode) => void;

  view: { lng: number; lat: number; zoom: number; pitch: number; bearing: number };
  setView: (v: MapState["view"]) => void;
  cursor: [number, number] | null;
  setCursor: (c: [number, number] | null) => void;
}

export const useMapStore = create<MapState>((set) => ({
  ready: false,
  setReady: (ready) => set({ ready }),

  viewMode: "2d",
  setViewMode: (viewMode) => set({ viewMode }),

  basemap: DEFAULT_BASEMAP,
  setBasemap: (basemap) => set({ basemap }),

  terrain: preferredTerrain(),
  setTerrain: (terrain) => set({ terrain }),
  exaggeration: 1.5,
  setExaggeration: (exaggeration) => set({ exaggeration }),
  hillshade: false,
  setHillshade: (hillshade) => set({ hillshade }),
  hillshadeAzimuth: 315,
  setHillshadeAzimuth: (hillshadeAzimuth) => set({ hillshadeAzimuth }),
  hillshadeAltitude: 45,
  setHillshadeAltitude: (hillshadeAltitude) => set({ hillshadeAltitude }),
  hillshadeOpacity: 0.65,
  setHillshadeOpacity: (hillshadeOpacity) => set({ hillshadeOpacity }),
  hillshadeMultidirectional: false,
  setHillshadeMultidirectional: (hillshadeMultidirectional) =>
    set({ hillshadeMultidirectional }),

  tool: null,
  setTool: (tool) => set({ tool }),

  view: { lng: REGION.center[0], lat: REGION.center[1], zoom: REGION.zoom, pitch: 0, bearing: 0 },
  setView: (view) => set({ view }),
  cursor: null,
  setCursor: (cursor) => set({ cursor }),
}));
