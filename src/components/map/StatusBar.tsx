"use client";

import { LoaderCircle } from "lucide-react";
import { REGION } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { fmtLngLat, fmtUTM } from "@/lib/spatial/geo";
import { useMapStore } from "@/stores/mapStore";
import { useLayerStore } from "@/stores/layerStore";
import { useInterfaceStore } from "@/stores/interfaceStore";

export default function StatusBar() {
  const { t } = useI18n();
  const view = useMapStore((s) => s.view);
  const cursor = useMapStore((s) => s.cursor);
  const mode = useMapStore((s) => s.viewMode);
  const fmt = useInterfaceStore((s) => s.coordFormat);
  const loadingCount = useLayerStore((s) => Object.values(s.loading).filter(Boolean).length);
  const pos = cursor ?? [view.lng, view.lat];

  return (
    <div
      style={{ left: "var(--left-inset)" }}
      className="glass-panel pointer-events-none absolute bottom-0 right-0 z-15 flex h-24px items-center gap-4 rounded-none border-x-0 border-b-0 px-3 font-mono text-[10.5px] text-muted transition-[left] duration-300 max-md:hidden"
    >
      <span><span className="text-muted2">{t("cursor")} </span><span className="text-ink">{fmt === "utm" ? fmtUTM(pos[0], pos[1]) : fmtLngLat(pos[0], pos[1], 5)}</span></span>
      <span>Z <span className="text-ink">{view.zoom.toFixed(2)}</span></span>
      <span>{t("pitch")} <span className="text-ink">{view.pitch.toFixed(0)}°</span></span>
      <span>{t("bearing")} <span className="text-ink">{view.bearing.toFixed(0)}°</span></span>
      <span className="rounded border border-cyan/30 px-1 text-cyan">{mode.toUpperCase()}</span>
      {loadingCount > 0 && <span className="flex items-center gap-1 text-cyan"><LoaderCircle size={11} className="animate-spin" />{loadingCount}</span>}
      <span className="ml-auto">{REGION.crs.epsg} · {REGION.crs.label}</span>
    </div>
  );
}
