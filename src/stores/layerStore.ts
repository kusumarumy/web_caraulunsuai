"use client";

import { create } from "zustand";
import { LAYERS } from "@/lib/layers";

interface LayerState {
  visible: Record<string, boolean>;
  opacity: Record<string, number>;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  toggle: (id: string) => void;
  setVisible: (id: string, v: boolean) => void;
  setOpacity: (id: string, v: number) => void;
  setLoading: (id: string, v: boolean) => void;
  setError: (id: string, msg: string | null) => void;
}

export const useLayerStore = create<LayerState>((set) => ({
  visible: Object.fromEntries(LAYERS.map((l) => [l.id, l.defaultOn])),
  opacity: Object.fromEntries(LAYERS.filter((l) => l.opacity != null).map((l) => [l.id, l.opacity!])),
  loading: {},
  errors: {},
  toggle: (id) => set((s) => ({ visible: { ...s.visible, [id]: !s.visible[id] } })),
  setVisible: (id, v) => set((s) => ({ visible: { ...s.visible, [id]: v } })),
  setOpacity: (id, v) => set((s) => ({ opacity: { ...s.opacity, [id]: v } })),
  setLoading: (id, v) => set((s) => ({ loading: { ...s.loading, [id]: v } })),
  setError: (id, msg) =>
    set((s) => {
      const errors = { ...s.errors };
      if (msg) errors[id] = msg; else delete errors[id];
      return { errors };
    }),
}));
