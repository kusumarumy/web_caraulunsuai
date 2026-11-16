"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  Compass,
  Download,
  Layers3,
  LoaderCircle,
  MapPinned,
  Mountain,
  Sun,
} from "lucide-react";
import { TERRAINS, isTerrainUsable } from "@/lib/basemaps";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useMap } from "@/hooks/useMap";
import { useMapStore } from "@/stores/mapStore";
import { useTerrainAnalysisStore } from "@/stores/terrainAnalysisStore";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { StatusBadge } from "@/components/ui/status-badge";
import { Note, Section } from "@/components/ui/section";
import Measurement from "@/components/analysis/Measurement";
import {
  analyzeLandforms,
  analyzeAspect,
  analyzeContours,
  analyzeSlope,
  analyzeTerrainRuggedness,
  LANDFORM_CLASSES,
  TERRAIN_AOI_BOUNDS,
  TerrainSourceError,
  type ContourAnalysisResult,
  type TileProgress,
} from "@/lib/spatial/terrainAnalysis";

type TerrainTool =
  | "slope"
  | "aspect"
  | "contours"
  | "tri"
  | "landform"
  | "profile"
  | "hillshade";

const TABS: { id: TerrainTool; key: string; icon: typeof Mountain }[] = [
  { id: "slope", key: "terrain_tab_slope", icon: Activity },
  { id: "aspect", key: "terrain_tab_aspect", icon: Compass },
  { id: "contours", key: "terrain_tab_contours", icon: Layers3 },
  { id: "tri", key: "terrain_tab_tri", icon: Activity },
  { id: "landform", key: "terrain_tab_landform", icon: Mountain },
  { id: "profile", key: "terrain_tab_profile", icon: Mountain },
  { id: "hillshade", key: "terrain_tab_hillshade", icon: Sun },
];

function NumericInput({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: string;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10.5px] text-muted">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
      />
    </label>
  );
}

function formatArea(area: number): string {
  if (area >= 1_000_000) return `${(area / 1_000_000).toFixed(2)} km²`;
  return `${Math.round(area).toLocaleString()} m²`;
}

function formatNumber(value: number, digits = 1): string {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}

function ProgressStatus({ progress }: { progress: TileProgress | null }) {
  const { t } = useI18n();
  if (!progress) return null;
  const ratio = progress.total ? progress.completed / progress.total : 0;
  return (
    <div className="mt-3 rounded-lg border border-cyan/20 bg-cyan/5 p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-muted">
        <span>
          {progress.stage === "tiles"
            ? t("terrain_tiles_progress")
            : t("terrain_calculation_progress")}
        </span>
        <span className="font-mono text-cyan">
          {Math.round(ratio * 100)}%
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-stroke">
        <div
          className="h-full rounded-full bg-cyan transition-[width]"
          style={{ width: `${Math.min(100, Math.max(0, ratio * 100))}%` }}
        />
      </div>
    </div>
  );
}

function OutputControls({
  visible,
  opacity,
  onVisibleChange,
  onOpacityChange,
}: {
  visible: boolean;
  opacity: number;
  onVisibleChange: (visible: boolean) => void;
  onOpacityChange: (opacity: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="mt-3 space-y-2.5 rounded-lg border border-stroke-soft bg-bg/35 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-ink">{t("terrain_layer_visibility")}</span>
        <Switch
          checked={visible}
          onChange={onVisibleChange}
          label={t("terrain_layer_visibility")}
        />
      </div>
      <label className="block">
        <span className="mb-1 flex justify-between text-[10px] text-muted">
          <span>{t("terrain_layer_opacity")}</span>
          <span>{Math.round(opacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={opacity}
          onChange={(event) => onOpacityChange(Number(event.target.value))}
          className="w-full accent-cyan"
        />
      </label>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-stroke-soft bg-bg/35 px-2 py-1.5">
      <div className="text-[9.5px] text-muted">{label}</div>
      <div className="mt-0.5 truncate text-[11px] font-semibold text-ink">{value}</div>
    </div>
  );
}

export function ViewModeToggle() {
  const { t } = useI18n();
  const mode = useMapStore((state) => state.viewMode);
  const setMode = useMapStore((state) => state.setViewMode);
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg border border-stroke bg-bg/50 p-1">
      {(["2d", "3d"] as const).map((currentMode) => (
        <button
          key={currentMode}
          onClick={() => setMode(currentMode)}
          className={cn(
            "flex items-center justify-center gap-2 rounded-md py-1.5 text-[12px] font-semibold transition-colors",
            mode === currentMode
              ? "bg-cyan/15 text-cyan shadow-[inset_0_0_0_1px_rgba(34,211,238,.35)]"
              : "text-muted hover:text-ink"
          )}
        >
          {t(currentMode === "2d" ? "mode_2d" : "mode_3d")}
        </button>
      ))}
    </div>
  );
}

export default function TerrainPanel() {
  const { t } = useI18n();
  const map = useMap();
  const queryClient = useQueryClient();
  const mapState = useMapStore();
  const analysis = useTerrainAnalysisStore();
  const is3d = mapState.viewMode === "3d";
  const [activeTool, setActiveTool] = useState<TerrainTool>("slope");
  const [slopeBreaks, setSlopeBreaks] = useState("5, 15, 30, 45");
  const [slopeUnits, setSlopeUnits] = useState<"degrees" | "percent">("degrees");
  const [flatThreshold, setFlatThreshold] = useState("2");
  const [landformFlatThreshold, setLandformFlatThreshold] = useState("5");
  const [contourInterval, setContourInterval] = useState("10");
  const [indexEvery, setIndexEvery] = useState("5");
  const [contourLabels, setContourLabels] = useState(true);

  const runAnalysis = async (
    task: () => Promise<
      | Awaited<ReturnType<typeof analyzeSlope>>
      | Awaited<ReturnType<typeof analyzeAspect>>
      | Awaited<ReturnType<typeof analyzeContours>>
      | Awaited<ReturnType<typeof analyzeTerrainRuggedness>>
      | Awaited<ReturnType<typeof analyzeLandforms>>
    >
  ) => {
    if (mapState.terrain !== "project") {
      analysis.setError(t("terrain_project_only"));
      return;
    }
    if (!isTerrainUsable(TERRAINS.project)) {
      analysis.setError(t("terrain_source_status_not_configured"));
      return;
    }
    const previousSourceStatus = analysis.sourceStatus;
    analysis.setError(null);
    analysis.setSourceStatus("checking");
    analysis.setLoading(true);
    analysis.setProgress({ stage: "tiles", completed: 0, total: 0 });
    try {
      analysis.setResult(await task());
    } catch (error) {
      analysis.setSourceStatus(
        error instanceof TerrainSourceError
          ? "unavailable"
          : previousSourceStatus
      );
      analysis.setError(
        error instanceof Error ? error.message : t("terrain_processing_error")
      );
    } finally {
      analysis.setLoading(false);
      analysis.setProgress(null);
    }
  };

  const startSlope = () => {
    const breaks = slopeBreaks.split(",").map((value) => Number(value.trim()));
    return runAnalysis(() =>
      analyzeSlope(
        queryClient,
        breaks,
        slopeUnits,
        analysis.setProgress,
        analysis.setSourceStatus
      )
    );
  };
  const startAspect = () =>
    runAnalysis(() =>
      analyzeAspect(
        queryClient,
        Number(flatThreshold),
        analysis.setProgress,
        analysis.setSourceStatus
      )
    );
  const startTri = () =>
    runAnalysis(() =>
      analyzeTerrainRuggedness(
        queryClient,
        analysis.setProgress,
        analysis.setSourceStatus
      )
    );
  const startLandforms = () =>
    runAnalysis(() =>
      analyzeLandforms(
        queryClient,
        Number(landformFlatThreshold),
        analysis.setProgress,
        analysis.setSourceStatus
      )
    );
  const startContours = () =>
    runAnalysis(() =>
      analyzeContours(
        queryClient,
        Number(contourInterval),
        Number(indexEvery),
        contourLabels,
        "#e9c46a",
        1.2,
        analysis.setProgress,
        analysis.setSourceStatus
      )
    );

  const exportContours = (result: ContourAnalysisResult) => {
    const blob = new Blob([JSON.stringify(result.geojson, null, 2)], {
      type: "application/geo+json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `kontur_dtm_${result.interval}m.geojson`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const result = analysis.result;
  const isProjectSource = mapState.terrain === "project";
  const projectSourceConfigured = isTerrainUsable(TERRAINS.project);
  const sourceStatus = projectSourceConfigured
    ? analysis.sourceStatus
    : "not_configured";
  const sourceStatusTone =
    sourceStatus === "unavailable" || sourceStatus === "not_configured"
      ? "warn"
      : "info";

  return (
    <>
      <Section>
        <ViewModeToggle />
        {!is3d && (
          <div className="mt-3">
            <Note tone="info">{t("needs_3d_elevation")}</Note>
          </div>
        )}
        <button
          onClick={() =>
            map?.fitBounds(TERRAIN_AOI_BOUNDS, {
              padding: 48,
              duration: 900,
              pitch: 0,
            })
          }
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-stroke py-2 text-[11px] font-medium text-muted transition-colors hover:border-cyan/40 hover:text-ink"
        >
          <MapPinned size={14} /> {t("terrain_zoom_aoi")}
        </button>
      </Section>

      <Section title={t("terrain_source")}>
        <div className="space-y-1.5">
          {Object.values(TERRAINS).map((terrain) => {
            const usable = isTerrainUsable(terrain);
            const selected = mapState.terrain === terrain.id;
            return (
              <label
                key={terrain.id}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[12px] transition-colors",
                  selected ? "border-mint/50 bg-mint/5" : "border-stroke hover:border-cyan/30",
                  !usable && "cursor-not-allowed opacity-60"
                )}
              >
                <input
                  type="radio"
                  name="terrain"
                  className="accent-[#6ee7b7]"
                  checked={selected}
                  disabled={!usable}
                  onChange={() => mapState.setTerrain(terrain.id)}
                />
                <span className="flex-1 text-ink">
                  {t(terrain.id === "global" ? "terrain_global" : "terrain_project")}
                </span>
                {terrain.id === "project" &&
                  (sourceStatus === "unavailable" ||
                    sourceStatus === "not_configured") && (
                  <StatusBadge status="pending" />
                )}
              </label>
            );
          })}
        </div>
        <div className="mt-2.5">
          <Note tone={sourceStatusTone}>
            {t(`terrain_source_status_${sourceStatus}`)}
          </Note>
        </div>
        {mapState.terrain === "global" && (
          <div className="mt-2.5">
            <Note tone="info">{t("terrain_global_note")}</Note>
          </div>
        )}
      </Section>

      <Section
        title={t("exaggeration")}
        aside={
          <span className="font-mono text-[11px] text-cyan">
            {mapState.exaggeration.toFixed(1)}×
          </span>
        }
      >
        <Slider
          value={mapState.exaggeration}
          min={1}
          max={4}
          step={0.1}
          onChange={mapState.setExaggeration}
          label={t("exaggeration")}
          disabled={!is3d}
        />
      </Section>

      <Section>
        <nav className="grid grid-cols-2 gap-1.5" aria-label={t("terrain_tools")}>
          {TABS.map(({ id, key, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTool(id)}
              className={cn(
                "flex min-h-8 items-center gap-1.5 rounded-md border px-2 py-1.5 text-left text-[10.5px] transition-colors",
                activeTool === id
                  ? "border-cyan/40 bg-cyan/10 text-cyan"
                  : "border-stroke text-muted hover:border-cyan/25 hover:text-ink"
              )}
            >
              <Icon size={13} className="shrink-0" />
              <span className="truncate">{t(key)}</span>
            </button>
          ))}
        </nav>
      </Section>

      {activeTool === "profile" && (
        <>
          <Section title={t("terrain_tab_profile")}>
            <Note tone="info">{t("terrain_profile_hint")}</Note>
          </Section>
          <Measurement only={["profile"]} />
        </>
      )}

      {activeTool === "slope" && (
        <Section title={t("terrain_tab_slope")}>
          <p className="mb-3 text-[10.5px] leading-relaxed text-muted">
            {t("terrain_analysis_note")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[10.5px] text-muted">
                {t("terrain_slope_units")}
              </span>
              <select
                value={slopeUnits}
                onChange={(event) =>
                  setSlopeUnits(event.target.value as "degrees" | "percent")
                }
                className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
              >
                <option value="degrees">{t("terrain_degrees")}</option>
                <option value="percent">{t("terrain_percent")}</option>
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-[10.5px] text-muted">
                {t("terrain_class_breaks")}
              </span>
              <input
                type="text"
                value={slopeBreaks}
                onChange={(event) => setSlopeBreaks(event.target.value)}
                className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
              />
            </label>
          </div>
          <p className="mt-1 text-[9.5px] text-muted2">{t("terrain_breaks_hint")}</p>
          <button
            onClick={startSlope}
            disabled={analysis.loading || !isProjectSource}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <Activity size={14} />
            )}
            {analysis.loading ? t("terrain_processing") : t("terrain_run")}
          </button>
          {analysis.loading && <ProgressStatus progress={analysis.progress} />}
          {!isProjectSource && (
            <div className="mt-2"><Note tone="warn">{t("terrain_project_only")}</Note></div>
          )}
          {analysis.error && <div className="mt-2"><Note tone="warn">{analysis.error}</Note></div>}
          {result?.kind === "slope" && (
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <Metric label={t("terrain_valid_cells")} value={result.validCells.toLocaleString()} />
                <Metric label={t("terrain_total_area")} value={formatArea(result.totalAreaM2)} />
                <Metric label={t("terrain_slope_min")} value={`${formatNumber(result.minSlope)}${result.units === "degrees" ? "°" : "%"}`} />
                <Metric label={t("terrain_slope_max")} value={`${formatNumber(result.maxSlope)}${result.units === "degrees" ? "°" : "%"}`} />
                <Metric label={t("terrain_slope_average")} value={`${formatNumber(result.averageSlope)}${result.units === "degrees" ? "°" : "%"}`} />
                <Metric label={t("terrain_elevation_range")} value={`${formatNumber(result.minElevation)}–${formatNumber(result.maxElevation)} m`} />
              </div>
              <div className="space-y-1">
                {result.classes.map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-[10px]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span className="flex-1 text-muted">{item.label}</span>
                    <span className="text-ink">{formatArea(item.areaM2)}</span>
                    <span className="w-10 text-right text-muted2">{item.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
              <OutputControls
                visible={analysis.visible}
                opacity={analysis.opacity}
                onVisibleChange={analysis.setVisible}
                onOpacityChange={analysis.setOpacity}
              />
            </div>
          )}
        </Section>
      )}

      {activeTool === "aspect" && (
        <Section title={t("terrain_tab_aspect")}>
          <p className="mb-3 text-[10.5px] leading-relaxed text-muted">
            {t("terrain_analysis_note")}
          </p>
          <NumericInput
            label={t("terrain_flat_threshold")}
            value={flatThreshold}
            min={0}
            max={15}
            step={0.5}
            onChange={setFlatThreshold}
          />
          <button
            onClick={startAspect}
            disabled={analysis.loading || !isProjectSource}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? <LoaderCircle size={14} className="animate-spin" /> : <Compass size={14} />}
            {analysis.loading ? t("terrain_processing") : t("terrain_run")}
          </button>
          {analysis.loading && <ProgressStatus progress={analysis.progress} />}
          {!isProjectSource && (
            <div className="mt-2"><Note tone="warn">{t("terrain_project_only")}</Note></div>
          )}
          {analysis.error && <div className="mt-2"><Note tone="warn">{analysis.error}</Note></div>}
          {result?.kind === "aspect" && (
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <Metric label={t("terrain_valid_cells")} value={result.validCells.toLocaleString()} />
                <Metric label={t("terrain_flat_threshold")} value={`${result.flatThresholdDegrees}°`} />
                <Metric label={t("terrain_flat_area")} value={formatArea(result.flatAreaM2)} />
                <Metric label={t("terrain_total_area")} value={formatArea(result.totalAreaM2)} />
              </div>
              <div className="space-y-1">
                {result.directions.map((item) => (
                  <div key={item.direction} className="flex items-center gap-2 text-[10px]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span className="flex-1 text-muted">{item.direction}</span>
                    <span className="text-ink">{formatArea(item.areaM2)}</span>
                    <span className="w-10 text-right text-muted2">{item.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
              <OutputControls
                visible={analysis.visible}
                opacity={analysis.opacity}
                onVisibleChange={analysis.setVisible}
                onOpacityChange={analysis.setOpacity}
              />
            </div>
          )}
        </Section>
      )}

      {activeTool === "tri" && (
        <Section title={t("terrain_tab_tri")}>
          <p className="mb-3 text-[10.5px] leading-relaxed text-muted">
            {t("terrain_tri_method")}
          </p>
          <button
            onClick={startTri}
            disabled={analysis.loading || !isProjectSource || !projectSourceConfigured}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? <LoaderCircle size={14} className="animate-spin" /> : <Activity size={14} />}
            {analysis.loading ? t("terrain_processing") : t("terrain_run")}
          </button>
          {analysis.loading && <ProgressStatus progress={analysis.progress} />}
          {!isProjectSource && (
            <div className="mt-2"><Note tone="warn">{t("terrain_project_only")}</Note></div>
          )}
          {analysis.error && <div className="mt-2"><Note tone="warn">{analysis.error}</Note></div>}
          {result?.kind === "tri" && (
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <Metric label={t("terrain_valid_cells")} value={result.validCells.toLocaleString()} />
                <Metric label={t("terrain_total_area")} value={formatArea(result.totalAreaM2)} />
                <Metric label={t("terrain_tri_min")} value={`${formatNumber(result.minTri, 2)} m`} />
                <Metric label={t("terrain_tri_max")} value={`${formatNumber(result.maxTri, 2)} m`} />
                <Metric label={t("terrain_tri_average")} value={`${formatNumber(result.averageTri, 2)} m`} />
              </div>
              <div className="space-y-1">
                {result.classes.map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-[10px]">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color }} />
                    <span className="flex-1 text-muted">{item.label}</span>
                    <span className="text-ink">{formatArea(item.areaM2)}</span>
                    <span className="w-10 text-right text-muted2">{item.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
              <OutputControls
                visible={analysis.visible}
                opacity={analysis.opacity}
                onVisibleChange={analysis.setVisible}
                onOpacityChange={analysis.setOpacity}
              />
            </div>
          )}
        </Section>
      )}

      {activeTool === "landform" && (
        <Section title={t("terrain_tab_landform")}>
          <p className="mb-3 text-[10.5px] leading-relaxed text-muted">
            {t("terrain_landform_method")}
          </p>
          <NumericInput
            label={t("terrain_flat_threshold")}
            value={landformFlatThreshold}
            min={0}
            max={15}
            step={0.5}
            onChange={setLandformFlatThreshold}
          />
          <button
            onClick={startLandforms}
            disabled={analysis.loading || !isProjectSource || !projectSourceConfigured}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? <LoaderCircle size={14} className="animate-spin" /> : <Mountain size={14} />}
            {analysis.loading ? t("terrain_processing") : t("terrain_run")}
          </button>
          {analysis.loading && <ProgressStatus progress={analysis.progress} />}
          {!isProjectSource && (
            <div className="mt-2"><Note tone="warn">{t("terrain_project_only")}</Note></div>
          )}
          {analysis.error && <div className="mt-2"><Note tone="warn">{analysis.error}</Note></div>}
          {result?.kind === "landform" && (
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <Metric label={t("terrain_valid_cells")} value={result.validCells.toLocaleString()} />
                <Metric label={t("terrain_total_area")} value={formatArea(result.totalAreaM2)} />
                <Metric label={t("terrain_flat_threshold")} value={`${result.flatSlopeThresholdDegrees}°`} />
                <Metric label={t("terrain_tpi_deviation")} value={`${formatNumber(result.tpiStandardDeviation, 2)} m`} />
              </div>
              <div className="space-y-1">
                {result.classes.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-[10px]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{
                        backgroundColor:
                          LANDFORM_CLASSES.find((landform) => landform.id === item.id)?.color,
                      }}
                    />
                    <span className="flex-1 text-muted">
                      {t(`terrain_landform_${item.id}`)}
                    </span>
                    <span className="text-ink">{formatArea(item.areaM2)}</span>
                    <span className="w-10 text-right text-muted2">{item.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
              <OutputControls
                visible={analysis.visible}
                opacity={analysis.opacity}
                onVisibleChange={analysis.setVisible}
                onOpacityChange={analysis.setOpacity}
              />
            </div>
          )}
        </Section>
      )}

      {activeTool === "contours" && (
        <Section title={t("terrain_tab_contours")}>
          <p className="mb-3 text-[10.5px] leading-relaxed text-muted">
            {t("terrain_analysis_note")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <NumericInput
              label={t("terrain_contour_interval")}
              value={contourInterval}
              min={1}
              max={500}
              step={1}
              onChange={setContourInterval}
            />
            <NumericInput
              label={t("terrain_contour_index_every")}
              value={indexEvery}
              min={1}
              max={20}
              step={1}
              onChange={setIndexEvery}
            />
          </div>
          <label className="mt-2 flex items-center justify-between gap-2 text-[10.5px] text-muted">
            {t("terrain_contour_labels")}
            <Switch checked={contourLabels} onChange={setContourLabels} label={t("terrain_contour_labels")} />
          </label>
          <button
            onClick={startContours}
            disabled={analysis.loading || !isProjectSource}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? <LoaderCircle size={14} className="animate-spin" /> : <Layers3 size={14} />}
            {analysis.loading ? t("terrain_processing") : t("terrain_generate_contours")}
          </button>
          {analysis.loading && <ProgressStatus progress={analysis.progress} />}
          {!isProjectSource && (
            <div className="mt-2"><Note tone="warn">{t("terrain_project_only")}</Note></div>
          )}
          {analysis.error && <div className="mt-2"><Note tone="warn">{analysis.error}</Note></div>}
          {result?.kind === "contours" && (
            <div className="mt-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <Metric label={t("terrain_contour_count")} value={result.contourCount.toLocaleString()} />
                <Metric label={t("terrain_contour_interval")} value={`${result.interval} m`} />
                <Metric label={t("terrain_elevation_range")} value={`${formatNumber(result.minElevation)}–${formatNumber(result.maxElevation)} m`} />
                <Metric label={t("terrain_valid_cells")} value={result.processedCells.toLocaleString()} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-[10.5px] text-muted">
                  <span>{t("terrain_contour_color")}</span>
                  <input
                    type="color"
                    value={result.color}
                    onChange={(event) =>
                      analysis.setResult({ ...result, color: event.target.value })
                    }
                    className="h-7 w-9 cursor-pointer rounded border border-stroke bg-transparent p-0.5"
                  />
                </label>
                <label className="flex items-center gap-2 text-[10.5px] text-muted">
                  <span>{t("terrain_contour_width")}</span>
                  <input
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.1}
                    value={result.width}
                    onChange={(event) =>
                      analysis.setResult({
                        ...result,
                        width: Number(event.target.value),
                      })
                    }
                    className="w-20 accent-cyan"
                  />
                </label>
              </div>
              <label className="flex items-center justify-between gap-2 text-[10.5px] text-muted">
                {t("terrain_contour_labels")}
                <Switch
                  checked={result.labels}
                  onChange={(labels) => analysis.setResult({ ...result, labels })}
                  label={t("terrain_contour_labels")}
                />
              </label>
              <button
                onClick={() => exportContours(result)}
                className="flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-stroke text-[10.5px] font-medium text-muted hover:border-cyan/40 hover:text-ink"
              >
                <Download size={13} /> {t("terrain_export_geojson")}
              </button>
              <OutputControls
                visible={analysis.visible}
                opacity={analysis.opacity}
                onVisibleChange={analysis.setVisible}
                onOpacityChange={analysis.setOpacity}
              />
            </div>
          )}
        </Section>
      )}

      {activeTool === "hillshade" && (
        <Section title={t("terrain_tab_hillshade")}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] text-ink">{t("hillshade")}</div>
              <div className="text-[10px] text-muted2">{t("hillshade_note")}</div>
            </div>
            <Switch
              checked={mapState.hillshade}
              onChange={mapState.setHillshade}
              label={t("hillshade")}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <NumericInput
              label={t("terrain_hillshade_azimuth")}
              value={String(mapState.hillshadeAzimuth)}
              min={0}
              max={359}
              step={1}
              onChange={(value) => {
                const number = Number(value);
                if (Number.isFinite(number)) mapState.setHillshadeAzimuth(Math.max(0, Math.min(359, number)));
              }}
            />
            <NumericInput
              label={t("terrain_hillshade_altitude")}
              value={String(mapState.hillshadeAltitude)}
              min={0}
              max={90}
              step={1}
              onChange={(value) => {
                const number = Number(value);
                if (Number.isFinite(number)) mapState.setHillshadeAltitude(Math.max(0, Math.min(90, number)));
              }}
            />
          </div>
          <label className="mt-3 block">
            <span className="mb-1 flex justify-between text-[10px] text-muted">
              <span>{t("terrain_layer_opacity")}</span>
              <span>{Math.round(mapState.hillshadeOpacity * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={mapState.hillshadeOpacity}
              onChange={(event) => mapState.setHillshadeOpacity(Number(event.target.value))}
              className="w-full accent-cyan"
            />
          </label>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-muted">{t("terrain_multidirectional")}</span>
            <Switch
              checked={mapState.hillshadeMultidirectional}
              onChange={mapState.setHillshadeMultidirectional}
              label={t("terrain_multidirectional")}
            />
          </div>
        </Section>
      )}

      <Section>
        <Note tone="info">{t("terrain_data_limits")}</Note>
      </Section>

    </>
  );
}
