"use client";

import type { DatasetStatus } from "@/types/layer";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STYLE: Record<DatasetStatus, string> = {
  available: "border-mint/40 bg-mint/10 text-mint",
  processing: "border-warn/40 bg-warn/10 text-warn",
  pending: "border-stroke bg-bg/60 text-muted",
};

export function StatusBadge({ status, className }: { status: DatasetStatus; className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[9.5px] font-semibold uppercase tracking-wide", STYLE[status], className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", status === "available" ? "bg-mint" : status === "processing" ? "bg-warn" : "bg-muted2")} />
      {t(`st_${status}`)}
    </span>
  );
}
