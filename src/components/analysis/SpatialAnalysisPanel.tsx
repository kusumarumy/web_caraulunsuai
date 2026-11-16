"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Layers, LoaderCircle, Target } from "lucide-react";
import { LAYER_BY_ID } from "@/lib/layers";
import { useI18n } from "@/lib/i18n";
import {
  useSpatialAnalysisStore,
  type SpatialAnalysisMode,
  type VectorOverlayOperation,
} from "@/stores/spatialAnalysisStore";
import { Note, Section } from "@/components/ui/section";
import { Switch } from "@/components/ui/switch";
import {
  BUFFER_LAYER_IDS,
  POINT_LAYER_IDS,
  POLYGON_LAYER_IDS,
  runBuffer,
  runPolygonOverlay,
  runProximity,
} from "@/lib/spatial/vectorAnalysis";

interface SpatialAnalysisPanelProps {
  mode: SpatialAnalysisMode;
}

function formatDistance(distance: number): string {
  return distance >= 1000
    ? `${(distance / 1000).toFixed(2)} km`
    : `${distance.toFixed(1)} m`;
}

export default function SpatialAnalysisPanel({
  mode,
}: SpatialAnalysisPanelProps) {
  const { t, L } = useI18n();
  const queryClient = useQueryClient();
  const analysis = useSpatialAnalysisStore();
  const [operation, setOperation] =
    useState<VectorOverlayOperation>("buffer");
  const [firstLayerId, setFirstLayerId] = useState<string>("aoi_fotoudara");
  const [secondLayerId, setSecondLayerId] = useState<string>("aoi_lidar");
  const [radiusMeters, setRadiusMeters] = useState("500");
  const [pointLayerId, setPointLayerId] = useState<string>("cp");
  const [polygonLayerId, setPolygonLayerId] = useState<string>("aoi_lidar");
  const [maximumDistanceMeters, setMaximumDistanceMeters] = useState("0");
  const result = analysis.result?.mode === mode ? analysis.result : null;

  const run = async () => {
    analysis.setError(null);
    analysis.setResult(null);
    analysis.setLoading(true);
    try {
      const nextResult =
        mode === "proximity"
          ? await runProximity(
              queryClient,
              pointLayerId,
              polygonLayerId,
              Number(maximumDistanceMeters)
            )
          : operation === "buffer"
            ? await runBuffer(queryClient, firstLayerId, Number(radiusMeters))
            : await runPolygonOverlay(
                queryClient,
                operation,
                firstLayerId,
                secondLayerId
              );
      analysis.setResult(nextResult);
    } catch (error) {
      analysis.setError(
        error instanceof Error ? error.message : t("spatial_analysis_failed")
      );
    } finally {
      analysis.setLoading(false);
    }
  };

  const exportResult = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result.geojson, null, 2)], {
      type: "application/geo+json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `analisis_${result.operation}_${Date.now()}.geojson`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const layerOptions = (ids: readonly string[]) =>
    ids.map((id) => LAYER_BY_ID[id]).filter(Boolean);

  return (
    <>
      {mode === "buffer-overlay" ? (
        <Section title={t("m_buffer_overlay")}>
          <Note tone="info">{t("spatial_buffer_overlay_note")}</Note>
          <label className="mt-3 block">
            <span className="mb-1 block text-[10.5px] text-muted">
              {t("spatial_operation")}
            </span>
            <select
              value={operation}
              onChange={(event) => {
                const nextOperation = event.target.value as VectorOverlayOperation;
                setOperation(nextOperation);
                let nextFirstLayerId = firstLayerId;
                if (
                  nextOperation !== "buffer" &&
                  !POLYGON_LAYER_IDS.includes(
                    firstLayerId as (typeof POLYGON_LAYER_IDS)[number]
                  )
                ) {
                  nextFirstLayerId = "aoi_fotoudara";
                }
                if (
                  nextOperation !== "buffer" &&
                  nextFirstLayerId === secondLayerId
                ) {
                  setSecondLayerId(
                    POLYGON_LAYER_IDS.find(
                      (id) => id !== nextFirstLayerId
                    ) ?? "aoi_lidar"
                  );
                }
                if (nextFirstLayerId !== firstLayerId) {
                  setFirstLayerId(nextFirstLayerId);
                }
              }}
              className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
            >
              <option value="buffer">{t("spatial_op_buffer")}</option>
              <option value="intersection">{t("spatial_op_intersection")}</option>
              <option value="union">{t("spatial_op_union")}</option>
              <option value="difference">{t("spatial_op_difference")}</option>
            </select>
          </label>

          <label className="mt-2 block">
            <span className="mb-1 block text-[10.5px] text-muted">
              {t(operation === "buffer" ? "spatial_input_layer" : "spatial_layer_a")}
            </span>
            <select
              value={firstLayerId}
              onChange={(event) => {
                const nextLayer = event.target.value;
                setFirstLayerId(nextLayer);
                if (nextLayer === secondLayerId) {
                  setSecondLayerId(
                    POLYGON_LAYER_IDS.find((id) => id !== nextLayer) ??
                      "aoi_lidar"
                  );
                }
              }}
              className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
            >
              {layerOptions(
                operation === "buffer" ? BUFFER_LAYER_IDS : POLYGON_LAYER_IDS
              ).map((layer) => (
                <option key={layer.id} value={layer.id}>
                  {L(layer.name)}
                </option>
              ))}
            </select>
          </label>

          {operation === "buffer" ? (
            <label className="mt-2 block">
              <span className="mb-1 block text-[10.5px] text-muted">
                {t("spatial_buffer_radius")}
              </span>
              <input
                type="number"
                min={1}
                max={50000}
                step={10}
                value={radiusMeters}
                onChange={(event) => setRadiusMeters(event.target.value)}
                className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
              />
            </label>
          ) : (
            <label className="mt-2 block">
              <span className="mb-1 block text-[10.5px] text-muted">
                {t("spatial_layer_b")}
              </span>
              <select
                value={secondLayerId}
                onChange={(event) => setSecondLayerId(event.target.value)}
                className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
              >
                {layerOptions(POLYGON_LAYER_IDS)
                  .filter((layer) => layer.id !== firstLayerId)
                  .map((layer) => (
                    <option key={layer.id} value={layer.id}>
                      {L(layer.name)}
                    </option>
                  ))}
              </select>
            </label>
          )}

          <button
            onClick={run}
            disabled={analysis.loading}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <Layers size={14} />
            )}
            {analysis.loading ? t("spatial_processing") : t("spatial_run")}
          </button>
        </Section>
      ) : (
        <Section title={t("m_proximity_analysis")}>
          <Note tone="info">{t("spatial_proximity_note")}</Note>
          <label className="mt-3 block">
            <span className="mb-1 block text-[10.5px] text-muted">
              {t("spatial_point_layer")}
            </span>
            <select
              value={pointLayerId}
              onChange={(event) => setPointLayerId(event.target.value)}
              className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
            >
              {layerOptions(POINT_LAYER_IDS).map((layer) => (
                <option key={layer.id} value={layer.id}>
                  {L(layer.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-2 block">
            <span className="mb-1 block text-[10.5px] text-muted">
              {t("spatial_polygon_layer")}
            </span>
            <select
              value={polygonLayerId}
              onChange={(event) => setPolygonLayerId(event.target.value)}
              className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
            >
              {layerOptions(POLYGON_LAYER_IDS).map((layer) => (
                <option key={layer.id} value={layer.id}>
                  {L(layer.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-2 block">
            <span className="mb-1 block text-[10.5px] text-muted">
              {t("spatial_max_distance")}
            </span>
            <input
              type="number"
              min={0}
              max={500000}
              step={100}
              value={maximumDistanceMeters}
              onChange={(event) => setMaximumDistanceMeters(event.target.value)}
              className="h-8 w-full rounded-md border border-stroke bg-bg/70 px-2 text-[11px] text-ink outline-none focus:border-cyan/50"
            />
          </label>
          <button
            onClick={run}
            disabled={analysis.loading}
            className="mt-3 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-cyan/15 text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analysis.loading ? (
              <LoaderCircle size={14} className="animate-spin" />
            ) : (
              <Target size={14} />
            )}
            {analysis.loading ? t("spatial_processing") : t("spatial_run")}
          </button>
        </Section>
      )}

      {analysis.error && (
        <Section>
          <Note tone="warn">{analysis.error}</Note>
        </Section>
      )}

      {result && (
        <Section title={t("spatial_result")}>
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-md border border-stroke-soft bg-bg/35 px-2 py-1.5">
              <div className="text-[9.5px] text-muted">
                {t("spatial_output_features")}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-ink">
                {result.featureCount.toLocaleString()}
              </div>
            </div>
            {result.distanceSummary && (
              <>
                <div className="rounded-md border border-stroke-soft bg-bg/35 px-2 py-1.5">
                  <div className="text-[9.5px] text-muted">
                    {t("spatial_distance_average")}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-ink">
                    {formatDistance(result.distanceSummary.averageMeters)}
                  </div>
                </div>
                <div className="rounded-md border border-stroke-soft bg-bg/35 px-2 py-1.5">
                  <div className="text-[9.5px] text-muted">
                    {t("spatial_distance_minimum")}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-ink">
                    {formatDistance(result.distanceSummary.minimumMeters)}
                  </div>
                </div>
                <div className="rounded-md border border-stroke-soft bg-bg/35 px-2 py-1.5">
                  <div className="text-[9.5px] text-muted">
                    {t("spatial_distance_maximum")}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-ink">
                    {formatDistance(result.distanceSummary.maximumMeters)}
                  </div>
                </div>
              </>
            )}
          </div>
          <p className="mt-2 break-words text-[10px] leading-relaxed text-muted">
            {t("spatial_sources")}:{" "}
            {result.sourceLayerIds
              .map((id) => {
                const layer = LAYER_BY_ID[id];
                return layer ? L(layer.name) : id;
              })
              .join(", ")}
          </p>
          <p className="mt-1 text-[10px] text-muted">
            {t("spatial_operation")}:{" "}
            {t(
              result.operation === "proximity"
                ? "m_proximity_analysis"
                : `spatial_op_${result.operation}`
            )}
          </p>
          {result.operation === "buffer" && (
            <p className="mt-1 text-[10px] text-muted">
              {t("spatial_buffer_radius")}: {result.parameters.radiusMeters} m
            </p>
          )}
          {result.operation === "proximity" && (
            <p className="mt-1 text-[10px] text-muted">
              {t("spatial_max_distance")}:{" "}
              {result.parameters.maximumDistanceMeters === 0
                ? t("spatial_unlimited")
                : `${formatDistance(Number(result.parameters.maximumDistanceMeters))}`}
            </p>
          )}
          <div className="mt-3 space-y-2.5 rounded-lg border border-stroke-soft bg-bg/35 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-ink">
                {t("terrain_layer_visibility")}
              </span>
              <Switch
                checked={analysis.visible}
                onChange={analysis.setVisible}
                label={t("terrain_layer_visibility")}
              />
            </div>
            <label className="block">
              <span className="mb-1 flex justify-between text-[10px] text-muted">
                <span>{t("terrain_layer_opacity")}</span>
                <span>{Math.round(analysis.opacity * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={analysis.opacity}
                onChange={(event) =>
                  analysis.setOpacity(Number(event.target.value))
                }
                className="w-full accent-cyan"
              />
            </label>
          </div>
          <button
            onClick={exportResult}
            className="mt-3 flex h-8 w-full items-center justify-center gap-2 rounded-lg border border-stroke text-[10.5px] font-medium text-muted hover:border-cyan/40 hover:text-ink"
          >
            <Download size={13} /> {t("spatial_export_geojson")}
          </button>
          <p className="mt-2 text-[9.5px] leading-relaxed text-muted2">
            {t("spatial_provenance_note")}
          </p>
        </Section>
      )}
    </>
  );
}
