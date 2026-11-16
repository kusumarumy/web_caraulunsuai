"use client";

import { useState } from "react";
import { ChevronDown, LoaderCircle, TriangleAlert } from "lucide-react";
import { LAYER_GROUPS } from "@/lib/layers";
import { DATASET_BY_ID } from "@/lib/catalog";
import { R2 } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useLayers } from "@/hooks/useLayers";
import { useLayerStore } from "@/stores/layerStore";
import { useInterfaceStore } from "@/stores/interfaceStore";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { StatusBadge } from "@/components/ui/status-badge";
import { Note } from "@/components/ui/section";
import type { LayerDef, LayerGroupId } from "@/types/layer";

function Swatch({ l }: { l: LayerDef }) {
  const c = l.legend.color;
  if (l.legend.shape === "line") return <span className="h-[3px] w-4 rounded-full" style={{ background: c }} />;
  if (l.legend.shape === "circle") return <span className="h-2.5 w-2.5 rounded-full border border-white/40" style={{ background: c }} />;
  return <span className="h-3 w-4 rounded-[3px] border border-white/25" style={{ background: c, opacity: 0.85 }} />;
}

function LayerRow({ item }: { item: ReturnType<typeof useLayers>[number] }) {
  const { t, L } = useI18n();
  const toggle = useLayerStore((s) => s.toggle);
  const setOpacity = useLayerStore((s) => s.setOpacity);
  const showMetadata = useInterfaceStore((s) => s.showMetadata);
  const { def, available, visible, opacity, loading, error } = item;
  const ds = DATASET_BY_ID[def.datasetId];

  return (
    <li className={cn("rounded-lg border px-2.5 py-2 transition-colors", visible && available ? "border-cyan/20 bg-cyan/[.04]" : "border-transparent")}>
      <div className="flex items-center gap-2.5">
        <Swatch l={def} />
        <div className="min-w-0 flex-1">
          <div className={cn("truncate text-[12.5px]", available ? "text-ink" : "text-muted")}>{L(def.name)}</div>
          <button onClick={() => showMetadata(def.datasetId)} className="truncate text-[10.5px] text-muted2 hover:text-cyan">
            {ds ? L(ds.title) : def.datasetId}
          </button>
        </div>
        {loading && <LoaderCircle size={14} className="animate-spin text-cyan" />}
        {error && <span title={error}><TriangleAlert size={14} className="text-warn" /></span>}
        {available ? (
          <Switch checked={visible} onChange={() => toggle(def.id)} label={L(def.name)} />
        ) : (
          <StatusBadge status={ds?.status ?? "pending"} />
        )}
      </div>
      {available && visible && def.opacityProp && opacity != null && (
        <div className="mt-2 flex items-center gap-2 pl-6">
          <span className="w-14 text-[10px] text-muted2">{t("opacity")}</span>
          <Slider value={opacity} onChange={(v) => setOpacity(def.id, v)} label={t("opacity")} />
          <span className="w-8 text-right font-mono text-[10px] text-muted">{Math.round(opacity * 100)}%</span>
        </div>
      )}
    </li>
  );
}

export default function LayerManager({ groups }: { groups?: LayerGroupId[] }) {
  const { t, L } = useI18n();
  const items = useLayers(groups);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const shownGroups = LAYER_GROUPS.filter((g) => items.some((i) => i.def.group === g.id));
  const anyAvailable = items.some((i) => i.available);

  return (
    <div className="space-y-3">
      {!R2 && <Note tone="warn">{t("r2_missing")}</Note>}
      {!anyAvailable && <Note>{t("layer_pending_note")}</Note>}
      {shownGroups.map((g) => {
        const rows = items.filter((i) => i.def.group === g.id);
        const isClosed = closed[g.id];
        return (
          <div key={g.id}>
            <button
              onClick={() => setClosed((c) => ({ ...c, [g.id]: !c[g.id] }))}
              className="mb-1 flex w-full items-center gap-2 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted"
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: g.color, boxShadow: `0 0 6px ${g.color}` }} />
              {L(g.name)}
              <span className="text-muted2">· {rows.length}</span>
              <ChevronDown size={13} className={cn("ml-auto transition-transform", isClosed && "-rotate-90")} />
            </button>
            {!isClosed && <ul className="space-y-1">{rows.map((r) => <LayerRow key={r.def.id} item={r} />)}</ul>}
          </div>
        );
      })}
    </div>
  );
}
