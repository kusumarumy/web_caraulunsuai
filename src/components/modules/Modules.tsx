"use client";

import { Compass, Crosshair, MountainSnow } from "lucide-react";
import { APP, R2, REGION } from "@/lib/config";
import { DATASET_BY_ID } from "@/lib/catalog";
import { LANGS, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getMap } from "@/hooks/useMap";
import { useInterfaceStore } from "@/stores/interfaceStore";
import { useMapStore } from "@/stores/mapStore";
import { KV, Note, Section } from "@/components/ui/section";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/ui/status-badge";
import LayerManager from "@/components/map/LayerManager";
import BasemapSelector from "@/components/map/BasemapSelector";
import { ViewModeToggle } from "@/components/terrain/TerrainPanel";
import type { LayerGroupId } from "@/types/layer";
import { useState } from "react";
/** Status dataset yang menjadi dasar sebuah modul. */
function DatasetStatus({ ids }: { ids: string[] }) {
  const { L } = useI18n();
  return (
    <div className="space-y-1.5">
      {ids.map((id) => {
        const d = DATASET_BY_ID[id];
        return (
          <div key={id} className="flex items-center justify-between gap-2 text-[12px]">
            <span className="truncate text-ink">{L(d.title)}</span>
            <StatusBadge status={d.status} />
          </div>
        );
      })}
    </div>
  );
}

export function ThematicModule({ groups, datasets, descKey }: { groups: LayerGroupId[]; datasets: string[]; descKey?: string }) {
  const { t } = useI18n();
  return (
    <>
      <Section title={t("dataset")}>
        <DatasetStatus ids={datasets} />
        {descKey && <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted">{t(descKey)}</p>}
      </Section>
      <Section title={t("related_layers")}>
        <LayerManager groups={groups} />
      </Section>
    </>
  );
}

export function OrthophotoModule() {
  const { t } = useI18n();
  return (
    <>
      <Section title={t("dataset")}>
        <DatasetStatus ids={["orthophoto"]} />
        <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted">{t("ortho_note")}</p>
      </Section>
      <Section title={t("use_as_basemap")}>
        <BasemapSelector only={["ortho", "sat"]} />
      </Section>
    </>
  );
}

export function Landscape3DModule() {
  const { t } = useI18n();
  const setMode = useMapStore((s) => s.setViewMode);
  const setHillshade = useMapStore((s) => s.setHillshade);
  const fly = () => {
    setMode("3d");
    setHillshade(true);
    getMap()?.flyTo({ center: REGION.center, zoom: REGION.zoom + 0.8, pitch: 68, bearing: -25, duration: 2200 });
  };
  return (
    <>
      <Section>
        <p className="mb-3 text-[12px] leading-relaxed text-muted">{t("landscape3d_desc")}</p>
        <ViewModeToggle />
        <button onClick={fly} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-cyan/40 bg-cyan/10 py-2.5 text-[12.5px] font-semibold text-cyan transition-colors hover:bg-cyan/20">
          <MountainSnow size={16} /> {t("fly_overview")}
        </button>
      </Section>
      <Section title={t("dataset")}>
        <DatasetStatus ids={["dtm", "orthophoto", "hydro", "buildings"]} />
      </Section>
    </>
  );
}

export function BuildingsModule() {
  const { t } = useI18n();
  const ds = DATASET_BY_ID.buildings;
  return (
    <>
      <Section title={t("lod_status")}>
        <div className="mb-2.5 grid grid-cols-2 gap-2">
          {(["LoD1", "LoD2"] as const).map((lod) => (
            <div key={lod} className="rounded-lg border border-stroke bg-bg/40 px-3 py-2">
              <div className="font-display text-[15px] font-semibold text-ink">{lod}</div>
              <StatusBadge status={ds.status === "available" && lod === "LoD1" ? "available" : "pending"} className="mt-1" />
            </div>
          ))}
        </div>
        {ds.status !== "available" && <Note tone="warn">{t("lod_none")}</Note>}
        <div className="mt-2"><Note>{t("lod_rule")}</Note></div>
      </Section>
      <Section title={t("related_layers")}>
        <LayerManager groups={["buildings"]} />
      </Section>
    </>
  );
}

export function IdentifyModule() {
  const { t } = useI18n();
  return (
    <Section>
      <div className="flex items-start gap-2.5">
        <Crosshair size={17} className="mt-0.5 shrink-0 text-cyan" />
        <p className="text-[12px] leading-relaxed text-muted">{t("identify_hint")}</p>
      </div>
    </Section>
  );
}

export function NavigationModule() {
  const { t } = useI18n();
  return (
    <>
      <Section>
        <ViewModeToggle />
        <button
          onClick={() => getMap()?.fitBounds(REGION.bounds, { padding: 40, pitch: getMap()?.getPitch(), duration: 1000 })}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-stroke py-2 text-[12px] text-muted hover:border-cyan/40 hover:text-ink"
        >
          <Compass size={14} /> {t("reset_extent")}
        </button>
      </Section>
      <Section title={t("nav_shortcuts")}>
        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-muted">
          <li>• {t("nav_drag")}</li>
          <li>• {t("nav_keys")}</li>
        </ul>
      </Section>
    </>
  );
}

export function PlannedModule({ stage }: { stage: "stage4" | "stage5" | "stage6" }) {
  const { t } = useI18n();
  return (
    <Section>
      <span className="mb-2.5 inline-block rounded-full border border-stroke px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">{t("in_development")}</span>
      <Note>{t("planned_stage", { stage: t(stage) })}</Note>
    </Section>
  );
}

export function LanguageModule() {
  const { lang, setLang } = useI18n();
  return (
    <Section>
      <div className="space-y-1.5">
        {LANGS.map((l) => (
          <button
            key={l.id}
            onClick={() => setLang(l.id)}
            className={cn("flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-[12.5px] transition-colors", lang === l.id ? "border-mint/50 bg-mint/5 text-ink" : "border-stroke text-muted hover:border-cyan/30 hover:text-ink")}
          >
            <span className="w-7 font-mono text-[11px] font-bold text-cyan">{l.label}</span>
            {l.native}
          </button>
        ))}
      </div>
    </Section>
  );
}


export function AppearanceModule() {
  const { t } = useI18n();

  const glass = useInterfaceStore((s) => s.glass);
  const theme = useInterfaceStore((s) => s.theme);
  const density = useInterfaceStore((s) => s.density);
  const fontSize = useInterfaceStore((s) => s.fontSize);
  const animations = useInterfaceStore((s) => s.animations);

  const setPref = useInterfaceStore((s) => s.setPref);

  const options = (
    values: { id: string; label: string }[],
    selected: string,
    onChange: (value: string) => void
  ) => (
    <div className="grid grid-cols-3 gap-1 rounded-lg border border-stroke bg-bg/50 p-1">
      {values.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          aria-pressed={selected === item.id}
          className={cn(
            "rounded-md px-2 py-2 text-[11px] font-medium transition-colors",
            selected === item.id
              ? "bg-cyan/15 text-cyan"
              : "text-muted hover:bg-white/5 hover:text-ink"
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <Section title={t("appearance_visual")}>
        <div className="flex items-center justify-between gap-3 py-2">
          <div>
            <p className="text-[12.5px] font-medium text-ink">
              {t("appearance_glass")}
            </p>
            <p className="text-[10.5px] text-muted">
              {t("appearance_glass_desc")}
            </p>
          </div>

          <Switch
            checked={glass}
            onChange={(v) => setPref({ glass: v })}
            label={t("appearance_glass")}
          />
        </div>
      </Section>

      <Section title={t("appearance_theme")}>
        {options(
          [
            { id: "dark", label: t("theme_dark") },
            { id: "light", label: t("theme_light") },
            { id: "system", label: t("theme_system") },
          ],
          theme,
          (v) => setPref({
            theme: v as "dark" | "light" | "system",
          })
        )}
      </Section>

      <Section title={t("appearance_density")}>
        {options(
          [
            { id: "compact", label: t("density_compact") },
            { id: "comfortable", label: t("density_comfortable") },
            { id: "spacious", label: t("density_spacious") },
          ],
          density,
          (v) => setPref({
            density: v as "compact" | "comfortable" | "spacious",
          })
        )}
      </Section>

      <Section title={t("appearance_font")}>
        {options(
          [
            { id: "small", label: t("font_small") },
            { id: "normal", label: t("font_normal") },
            { id: "large", label: t("font_large") },
          ],
          fontSize,
          (v) => setPref({
            fontSize: v as "small" | "normal" | "large",
          })
        )}
      </Section>

      <Section title={t("appearance_motion")}>
        <div className="flex items-center justify-between gap-3 py-2">
          <div>
            <p className="text-[12.5px] font-medium text-ink">
              {t("appearance_animation")}
            </p>
            <p className="text-[10.5px] text-muted">
              {t("appearance_animation_desc")}
            </p>
          </div>

          <Switch
            checked={animations}
            onChange={(v) => setPref({ animations: v })}
            label={t("appearance_animation")}
          />
        </div>
      </Section>
    </div>
  );
}


type PreferenceTab = "language" | "appearance" | "map";

export function PreferencesModule() {
  const { t } = useI18n();
  const [tab, setTab] = useState<PreferenceTab>("language");

  const tabs = [
    { id: "language" as const, label: t("m_language"), icon: "文" },
    { id: "appearance" as const, label: t("m_appearance"), icon: "◐" },
    { id: "map" as const, label: t("m_map_settings"), icon: "⌖" },
  ];

  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-stroke bg-panel/95 px-3 py-2 backdrop-blur-xl">
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-stroke bg-bg/50 p-1">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={tab === item.id}
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-2 text-[10.5px] font-medium transition-colors",
                tab === item.id
                  ? "bg-cyan/15 text-cyan"
                  : "text-muted hover:bg-white/5 hover:text-ink"
              )}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === "language" && (
        <div className="px-3 py-3">
          <LanguageModule />
        </div>
      )}

      {tab === "appearance" && (
        <div className="px-3 py-3">
          <AppearanceModule />
        </div>
      )}

      {tab === "map" && (
        <div className="px-3 py-3">
          <MapSettingsModule />
        </div>
      )}
    </div>
  );
}


export function MapSettingsModule() {
  const { t } = useI18n();
  const fmt = useInterfaceStore((s) => s.coordFormat);
  const setPref = useInterfaceStore((s) => s.setPref);
  return (
    <>
      <Section title={t("coord_format")}>
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-stroke bg-bg/50 p-1">
          {(["dd", "utm"] as const).map((f) => (
            <button key={f} onClick={() => setPref({ coordFormat: f })} className={cn("rounded-md py-1.5 text-[11.5px] font-semibold", fmt === f ? "bg-cyan/15 text-cyan" : "text-muted hover:text-ink")}>
              {t(f === "dd" ? "coord_dd" : "coord_utm")}
            </button>
          ))}
        </div>
      </Section>
      <Section title={t("mode_3d")}>
        <ViewModeToggle />
      </Section>
    </>
  );
}

export function AppInfoModule() {
  const { t } = useI18n();
  return (
    <>
      <Section>
        <dl>
          <KV k={t("info_version")} v={APP.version} />
          <KV k={t("info_region")} v={REGION.name} />
          <KV k={t("info_crs")} v={`${REGION.crs.epsg} · ${REGION.crs.label}`} />
          <KV k="R2" v={R2 ? <span className="font-mono text-[10.5px]">{R2}</span> : <span className="text-warn">—</span>} />
          <KV k={t("stack")} v="Next.js 16 · React 19 · MapLibre GL · Zustand · TanStack Query · Turf · Tailwind 4 · Radix" />
        </dl>
      </Section>
      <Section>
        <div className="space-y-2">
          <Note tone="warn">{t("info_extent_note")}</Note>
          <Note>{t("info_policy")}</Note>
        </div>
      </Section>
    </>
  );
}