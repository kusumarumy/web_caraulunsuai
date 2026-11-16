"use client";

import { Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Note, Section } from "@/components/ui/section";

/**
 * Kerangka AI Spatial Assistant (spesifikasi §8.3).
 * Sengaja belum aktif: memerlukan backend/API (kunci API tidak boleh di frontend)
 * dan mekanisme keamanan. Saat diaktifkan, konteks jawaban dibatasi pada
 * DATASETS (katalog) dan atribut objek terpilih.
 */
export default function SpatialAssistant() {
  const { t } = useI18n();
  return (
    <Section>
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-lg border border-cyan/30 bg-cyan/10">
          <Sparkles size={17} className="text-cyan" />
        </span>
        <span className="rounded-full border border-stroke px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">{t("in_development")}</span>
      </div>
      <div className="space-y-2">
        <Note tone="info">{t("ai_disabled")}</Note>
        <Note>{t("ai_rule")}</Note>
      </div>
      <textarea disabled rows={3} placeholder="…" className="mt-3 w-full resize-none rounded-lg border border-stroke bg-bg/50 p-2.5 text-[12px] opacity-50" />
    </Section>
  );
}
