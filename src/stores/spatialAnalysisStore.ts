"use client";

import { create } from "zustand";
import type { FeatureCollection } from "geojson";

export type SpatialAnalysisMode = "buffer-overlay" | "proximity";
export type VectorOverlayOperation =
  | "buffer"
  | "intersection"
  | "union"
  | "difference";

export interface SpatialAnalysisResult {
  mode: SpatialAnalysisMode;
  operation: VectorOverlayOperation | "proximity";
  geojson: FeatureCollection;
  sourceLayerIds: string[];
  parameters: Record<string, string | number>;
  featureCount: number;
  distanceSummary?: {
    minimumMeters: number;
    averageMeters: number;
    maximumMeters: number;
  };
  generatedAt: string;
}

interface SpatialAnalysisState {
  result: SpatialAnalysisResult | null;
  visible: boolean;
  opacity: number;
  loading: boolean;
  error: string | null;
  setResult: (result: SpatialAnalysisResult | null) => void;
  setVisible: (visible: boolean) => void;
  setOpacity: (opacity: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useSpatialAnalysisStore = create<SpatialAnalysisState>((set) => ({
  result: null,
  visible: true,
  opacity: 0.85,
  loading: false,
  error: null,
  setResult: (result) =>
    set({
      result,
      ...(result ? { visible: true } : {}),
      error: null,
    }),
  setVisible: (visible) => set({ visible }),
  setOpacity: (opacity) => set({ opacity: Math.max(0, Math.min(1, opacity)) }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
}));
