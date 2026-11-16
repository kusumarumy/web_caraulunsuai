"use client";

import { DATASETS, DATASET_BY_ID } from "@/lib/catalog";
import { useI18n } from "@/lib/i18n";
import { useInterfaceStore } from "@/stores/interfaceStore";
import { StatusBadge } from "@/components/ui/status-badge";
import { KV, Section } from "@/components/ui/section";

export default function MetadataExplorer() {
  const { t, L } = useI18n();
  const id = useInterfaceStore((s) => s.metadataDatasetId) ?? DATASETS[0].id;
  const showMetadata = useInterfaceStore((s) => s.showMetadata);
  const d = DATASET_BY_ID[id];
  const m = d.metadata;
  const empty = <span className="italic text-muted2">{t("meta_empty")}</span>;
  const v = (x?: string) => (x ? x : empty);

  return (
    <>
      <Section title={t("meta_select")}>
        <select
          value={id}
          onChange={(e) => showMetadata(e.target.value)}
          className="h-9 w-full rounded-lg border border-stroke bg-bg/70 px-2.5 text-[12.5px] text-ink outline-none focus:border-cyan/60"
        >
          {DATASETS.map((x) => (
            <option key={x.id} value={x.id} className="bg-panel">{L(x.title)}</option>
          ))}
        </select>
      </Section>
      <Section>
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="font-display text-[15px] font-semibold leading-snug text-ink">{L(d.title)}</h3>
          <StatusBadge status={d.status} />
        </div>
        <p className="mb-3 text-[12px] leading-relaxed text-muted">{L(d.abstract)}</p>
        <dl>
          <KV k={t("format")} v={d.format} />
          <KV k={t("coverage")} v={L(d.coverage)} />
          <KV k={t("meta_owner")} v={v(m.owner)} />
          <KV k={t("meta_year")} v={v(m.year)} />
          <KV k={t("meta_created")} v={v(m.created)} />
          <KV k={t("meta_updated")} v={v(m.updated)} />
          <KV k={t("meta_crs")} v={v(m.crs)} />
          <KV k={t("meta_resolution")} v={v(m.resolution)} />
          <KV k={t("meta_extent")} v={m.extent ? <span className="font-mono text-[10.5px]">{m.extent.map((n) => n.toFixed(4)).join(", ")}</span> : empty} />
          <KV k={t("meta_method")} v={v(m.method)} />
          <KV k={t("source")} v={d.source} />
          <KV k={t("meta_quality")} v={v(m.quality)} />
          {d.target && <KV k={t("target_path")} v={<span className="font-mono text-[10.5px] text-cyan/80">{d.target}</span>} />}
        </dl>
      </Section>
    </>
  );
}
