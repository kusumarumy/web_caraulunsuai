"use client";

import { create } from "zustand";
import type { TerrainAnalysisResult, TileProgress } from "@/lib/spatial/terrainAnalysis";

export type TerrainSourceStatus =
  | "unverified"
  | "checking"
  | "reachable"
  | "usable"
  | "unavailable";

interface TerrainAnalysisState {
  result: TerrainAnalysisResult | null;
  visible: boolean;
  opacity: number;
  loading: boolean;
  progress: TileProgress | null;
  error: string | null;
  sourceStatus: TerrainSourceStatus;
  setResult: (result: TerrainAnalysisResult | null) => void;
  setVisible: (visible: boolean) => void;
  setOpacity: (opacity: number) => void;
  setLoading: (loading: boolean) => void;
  setProgress: (progress: TileProgress | null) => void;
  setError: (error: string | null) => void;
  setSourceStatus: (sourceStatus: TerrainSourceStatus) => void;
}

export const useTerrainAnalysisStore = create<TerrainAnalysisState>((set) => ({
  result: null,
  visible: true,
  opacity: 0.85,
  loading: false,
  progress: null,
  error: null,
  sourceStatus: "unverified",
  setResult: (result) => set({ result, visible: true, error: null }),
  setVisible: (visible) => set({ visible }),
  setOpacity: (opacity) => set({ opacity: Math.max(0, Math.min(1, opacity)) }),
  setLoading: (loading) => set({ loading }),
  setProgress: (progress) => set({ progress }),
  setError: (error) => set({ error }),
  setSourceStatus: (sourceStatus) => set({ sourceStatus }),
}));
