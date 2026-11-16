"use client";

import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { DATASET_BY_ID } from "@/lib/catalog";
import { LAYER_BY_ID } from "@/lib/layers";
import { useI18n } from "@/lib/i18n";
import { fmtArea, fmtLen } from "@/lib/utils";
import { fmtLngLat, fmtUTM } from "@/lib/spatial/geo";
import { useInterfaceStore } from "@/stores/interfaceStore";
import { useMapStore } from "@/stores/mapStore";
import { KV, Section } from "@/components/ui/section";

/* Aturan judul & field tersembunyi diadaptasi dari identifyTool Ainaro */
const TITLE_FIELDS = ["nama", "name", "nama_objek", "label", "judul", "title", "subkelas", "kelas"];
const HIDDEN = [/^fid$/i, /^ogc_fid$/i, /^objectid$/i, /^shape_(len|leng|area)$/i, /^__/, /^(geometry|bbox|layer|source)$/i];

function titleCase(k: string) {
  return k.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());
}
function fmtValue(v: unknown, lang: string) {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return v.toLocaleString(lang === "id" ? "id-ID" : lang === "pt" ? "pt-PT" : "en-GB", { maximumFractionDigits: 4 });
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export default function ContextPanel() {
  const { t, L, lang } = useI18n();
  const sel = useInterfaceStore((s) => s.selection);
  const setSelection = useInterfaceStore((s) => s.setSelection);
  const setIndex = useInterfaceStore((s) => s.setSelectionIndex);
  const showMetadata = useInterfaceStore((s) => s.showMetadata);
  const terrain = useMapStore((s) => s.terrain);
  const is3d = useMapStore((s) => s.viewMode === "3d");
  if (!sel) return null;

  const f = sel.features[sel.index];
  const layer = f ? LAYER_BY_ID[f.layerId.replace(/__label$/, "")] : undefined;
  const ds = layer ? DATASET_BY_ID[layer.datasetId] : undefined;
  const props = f ? Object.entries(f.properties).filter(([k]) => !HIDDEN.some((r) => r.test(k))) : [];
  const titleKey = layer?.titleField ?? TITLE_FIELDS.find((k) => f && f.properties[k] != null);
  const title = f ? (titleKey ? fmtValue(f.properties[titleKey], lang) : layer ? L(layer.name) : f.layerId) : t("ctx_point");

  return (
    <aside className="glass-panel thin-scroll absolute right-[60px] top-[calc(var(--header-h)+12px)] z-[18] flex max-h-[calc(100vh-var(--header-h)-80px)] w-[320px] flex-col overflow-hidden rounded-xl max-sm:inset-x-2 max-sm:right-2 max-sm:w-auto">
      <div className="flex items-start gap-2 border-b border-stroke-soft px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="text-[9.5px] font-semibold uppercase tracking-[0.15em] text-cyan/80">{t("ctx_title")}</div>
          <h2 className="mt-0.5 break-words font-display text-[15px] font-semibold leading-snug text-ink">{title}</h2>
          {layer && <div className="mt-0.5 text-[11px] text-muted">{L(layer.name)} · {f?.geometryType}</div>}
        </div>
        <button onClick={() => setSelection(null)} className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-muted hover:bg-white/5 hover:text-ink" aria-label={t("close")}>
          <X size={16} />
        </button>
      </div>

      {sel.features.length > 1 && (
        <div className="flex items-center justify-between border-b border-stroke-soft px-3 py-1.5 text-[11px] text-muted">
          <button disabled={sel.index === 0} onClick={() => setIndex(sel.index - 1)} className="grid h-6 w-6 place-items-center rounded hover:bg-white/5 disabled:opacity-30" aria-label="prev"><ChevronLeft size={15} /></button>
          {t("object_of", { i: sel.index + 1, n: sel.features.length })}
          <button disabled={sel.index >= sel.features.length - 1} onClick={() => setIndex(sel.index + 1)} className="grid h-6 w-6 place-items-center rounded hover:bg-white/5 disabled:opacity-30" aria-label="next"><ChevronRight size={15} /></button>
        </div>
      )}

      <div className="thin-scroll overflow-y-auto">
        <Section title={t("coordinates")}>
          <dl>
            <KV k="WGS 84" v={<span className="font-mono text-[10.5px]">{fmtLngLat(sel.lngLat[0], sel.lngLat[1])}</span>} />
            <KV k="UTM 51S" v={<span className="font-mono text-[10.5px]">{fmtUTM(sel.lngLat[0], sel.lngLat[1])}</span>} />
            <KV
              k={t("elevation")}
              v={sel.elevation != null
                ? <span>{sel.elevation.toFixed(1)} m <span className="text-[10px] text-muted2">({t(terrain === "project" ? "elevation_src_project" : "elevation_src_global")})</span></span>
                : <span className="text-muted2">{t(is3d ? "elevation_nodata" : "elevation_na")}</span>}
            />
            {f?.measure && <KV k={t(f.measure.kind)} v={f.measure.kind === "area" ? fmtArea(f.measure.value) : fmtLen(f.measure.value)} />}
          </dl>
        </Section>

        {f ? (
          <Section title={t("attributes")}>
            {props.length ? (
              <dl>
                {props.map(([k, v]) => (
                  <KV key={k} k={titleCase(k)} v={typeof v === "string" && /^https?:\/\//i.test(v)
                    ? <a href={v} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan hover:underline">link <ExternalLink size={11} /></a>
                    : fmtValue(v, lang)} />
                ))}
              </dl>
            ) : <p className="text-[11.5px] text-muted">{t("no_attributes")}</p>}
          </Section>
        ) : (
          <Section><p className="text-[11.5px] text-muted">{t("identify_none")}</p></Section>
        )}

        {ds && (
          <Section title={t("source")}>
            <dl>
              <KV k={t("dataset")} v={<button onClick={() => showMetadata(ds.id)} className="text-left text-cyan hover:underline">{L(ds.title)}</button>} />
              <KV k={t("source")} v={ds.source} />
            </dl>
          </Section>
        )}
      </div>
    </aside>
  );
}
