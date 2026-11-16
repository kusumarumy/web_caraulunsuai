"use client";

import { Check } from "lucide-react";
import { BASEMAPS, isBasemapUsable } from "@/lib/basemaps";
import { DATASET_BY_ID } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useMapStore } from "@/stores/mapStore";
import { StatusBadge } from "@/components/ui/status-badge";

export default function BasemapSelector({ only }: { only?: string[] }) {
  const { L } = useI18n();
  const basemap = useMapStore((s) => s.basemap);
  const setBasemap = useMapStore((s) => s.setBasemap);
  const list = BASEMAPS.filter((b) => !only || only.includes(b.id));

  return (
    <div className="grid grid-cols-2 gap-2">
      {list.map((b) => {
        const usable = isBasemapUsable(b);
        const on = basemap === b.id;
        return (
          <button
            key={b.id}
            disabled={!usable}
            onClick={() => setBasemap(b.id)}
            className={cn(
              "group overflow-hidden rounded-lg border text-left transition-all",
              on ? "border-mint/70 shadow-[0_0_0_1px_rgba(110,231,183,.4),0_0_16px_rgba(110,231,183,.15)]" : "border-stroke hover:border-cyan/40",
              !usable && "cursor-not-allowed opacity-55 hover:border-stroke"
            )}
          >
            <div className="relative h-[62px]" style={{ background: b.swatch }}>
              {on && (
                <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-mint text-bg">
                  <Check size={13} strokeWidth={3} />
                </span>
              )}
            </div>
            <div className="space-y-1 px-2 py-1.5">
              <div className="truncate text-[11.5px] font-medium text-ink">{L(b.name)}</div>
              {b.datasetId && !usable ? (
                <StatusBadge status={DATASET_BY_ID[b.datasetId]?.status ?? "pending"} />
              ) : (
                <div className="truncate text-[9.5px] text-muted2">{b.attribution}</div>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
