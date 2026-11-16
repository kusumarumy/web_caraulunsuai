"use client";

import { LAYERS, isLayerAvailable } from "@/lib/layers";
import { useLayerStore } from "@/stores/layerStore";
import type { LayerGroupId } from "@/types/layer";

/** Layer beserta status tampil/ketersediaan, opsional difilter per grup. */
export function useLayers(groups?: LayerGroupId[]) {
  const visible = useLayerStore((s) => s.visible);
  const opacity = useLayerStore((s) => s.opacity);
  const loading = useLayerStore((s) => s.loading);
  const errors = useLayerStore((s) => s.errors);
  return LAYERS.filter((l) => !groups || groups.includes(l.group)).map((l) => ({
    def: l,
    available: isLayerAvailable(l),
    visible: !!visible[l.id],
    opacity: opacity[l.id],
    loading: !!loading[l.id],
    error: errors[l.id],
  }));
}
