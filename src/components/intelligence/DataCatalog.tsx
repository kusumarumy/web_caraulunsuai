"use client";

import { Box, FileSearch, Grid3x3, Mountain, Shapes } from "lucide-react";
import { DATASETS } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { useInterfaceStore } from "@/stores/interfaceStore";
import { StatusBadge } from "@/components/ui/status-badge";
import { Section } from "@/components/ui/section";
import type { DatasetKind } from "@/types/layer";

const KIND_ICON: Record<DatasetKind, typeof Box> = { vector: Shapes, raster: Grid3x3, terrain: Mountain, model3d: Box };

export default function DataCatalog() {
  const { t, L } = useI18n();
  const showMetadata = useInterfaceStore((s) => s.showMetadata);
  const available = DATASETS.filter((d) => d.status === "available").length;

  return (
    <Section title={t("catalog_count", { a: available, n: DATASETS.length })}>
      <ul className="space-y-1.5">
        {DATASETS.map((d) => {
          const Icon = KIND_ICON[d.kind];
          return (
            <li key={d.id} className="rounded-lg border border-stroke-soft bg-bg/30 px-3 py-2.5">
              <div className="flex items-start gap-2.5">
                <Icon size={15} className="mt-0.5 shrink-0 text-cyan/80" />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-medium text-ink">{L(d.title)}</div>
                  <div className="mt-0.5 text-[10.5px] text-muted2">{d.format} · {L(d.coverage)}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 pl-[25px]">
                <span className="truncate text-[10.5px] text-muted">{t("source")}: {d.source}</span>
                <button onClick={() => showMetadata(d.id)} className="flex shrink-0 items-center gap-1 text-[10.5px] font-medium text-cyan hover:text-mint">
                  <FileSearch size={12} /> {t("view_metadata")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
