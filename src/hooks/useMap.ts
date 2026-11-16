"use client";

import type { Map as MLMap } from "maplibre-gl";
import { create } from "zustand";

/** Referensi instance MapLibre untuk komponen di luar MapCanvas (kontrol, panel). */
export const useMapInstance = create<{ map: MLMap | null; setMap: (m: MLMap | null) => void }>((set) => ({
  map: null,
  setMap: (map) => set({ map }),
}));

export const useMap = () => useMapInstance((s) => s.map);
export const getMap = () => useMapInstance.getState().map;
