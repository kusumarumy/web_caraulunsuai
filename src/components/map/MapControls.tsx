"use client";

import { useEffect, useState } from "react";
import {
  Camera,
  CircleStop,
  Expand,
  Hexagon,
  LocateFixed,
  Maximize2,
  Minimize,
  Minus,
  Mountain,
  MousePointerClick,
  Navigation,
  Plus,
  Rotate3d,
  Ruler,
} from "lucide-react";
import { REGION } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { getMap } from "@/hooks/useMap";
import { useMapStore } from "@/stores/mapStore";
import { Tip } from "@/components/ui/tooltip";
import { Slider } from "@/components/ui/slider";
import type { ToolMode } from "@/lib/spatial/toolMode";

function Ctl({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <Tip label={label}>
      <button
        onClick={onClick}
        aria-label={label}
        aria-pressed={active}
        className={cn(
          "grid h-9 w-9 place-items-center transition-colors first:rounded-t-[9px] last:rounded-b-[9px]",
          active ? "bg-mint/15 text-mint" : "text-ink/80 hover:bg-cyan/10 hover:text-cyan"
        )}
      >
        {children}
      </button>
    </Tip>
  );
}

const Group = ({ children }: { children: React.ReactNode }) => (
  <div className="glass-panel flex flex-col divide-y divide-stroke-soft rounded-[10px]">{children}</div>
);

const MEASUREMENT_TOOLS = [
  { id: "distance", labelKey: "tool_distance", icon: Ruler },
  { id: "area", labelKey: "tool_area", icon: Hexagon },
  { id: "elevation", labelKey: "tool_elevation", icon: Mountain },
] as const;

export default function MapControls() {
  const { t } = useI18n();
  const view = useMapStore((s) => s.view);
  const mode = useMapStore((s) => s.viewMode);
  const setMode = useMapStore((s) => s.setViewMode);
  const tool = useMapStore((s) => s.tool);
  const setTool = useMapStore((s) => s.setTool);
  const isMeasurementTool =
    tool === "distance" || tool === "area" || tool === "elevation";
  const [camOpen, setCamOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [geoErr, setGeoErr] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenErr, setFullscreenErr] = useState(false);

  const map = () => getMap();

  useEffect(() => {
    const updateFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  const geolocate = () => {
    if (!navigator.geolocation) return setGeoErr(true);
    navigator.geolocation.getCurrentPosition(
      (p) => map()?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 15 }),
      () => { setGeoErr(true); setTimeout(() => setGeoErr(false), 3000); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const screenshot = () => {
    const m = map();
    if (!m) return;
    m.once("render", () => {
      const a = document.createElement("a");
      a.href = m.getCanvas().toDataURL("image/png");
      a.download = `caraulun-suai_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "")}.png`;
      a.click();
    });
    m.triggerRepaint();
  };

  const toggleFullscreen = async () => {
    const target = map()?.getContainer().closest("main");
    if (!(target instanceof HTMLElement)) {
      setFullscreenErr(true);
      console.error("Cannot enter fullscreen: map workspace container was not found.");
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await target.requestFullscreen();
      }
      setFullscreenErr(false);
    } catch (error) {
      setFullscreenErr(true);
      console.error("Could not toggle map workspace fullscreen:", error);
    }
  };

  const selectTool = (nextTool: Exclude<ToolMode, null | "profile">) => {
    setTool(tool === nextTool ? null : nextTool);
    setToolsOpen(false);
  };

  return (
    <div className="absolute right-3 top-[calc(var(--header-h)+12px)] z-20 flex flex-col items-end gap-2">
      <Group>
        <Ctl label={t("zoom_in")} onClick={() => map()?.zoomIn()}><Plus size={17} /></Ctl>
        <Ctl label={t("zoom_out")} onClick={() => map()?.zoomOut()}><Minus size={17} /></Ctl>
      </Group>
      <Group>
        <Ctl label={t("compass")} onClick={() => map()?.easeTo({ bearing: 0, pitch: mode === "2d" ? 0 : map()?.getPitch() })}>
          <Navigation size={16} style={{ transform: `rotate(${-view.bearing}deg)` }} className="transition-transform" />
        </Ctl>
        <Ctl label={t("geolocate")} onClick={geolocate}><LocateFixed size={16} className={geoErr ? "text-warn" : ""} /></Ctl>
        <Ctl
        label={t("reset_extent")}
        onClick={() =>
          map()?.easeTo({
            center: REGION.center,
            zoom: REGION.zoom,
            duration: 1000,
            pitch: map()?.getPitch(),
            bearing: 0,
          })
        }
      >
        <Maximize2 size={15} />
      </Ctl>
      </Group>
      <Group>
        <Ctl label={mode === "2d" ? t("mode_3d") : t("mode_2d")} onClick={() => setMode(mode === "2d" ? "3d" : "2d")} active={mode === "3d"}>
          <span className="font-display text-[11.5px] font-bold">3D</span>
        </Ctl>
        <Ctl label={t("camera")} onClick={() => setCamOpen((v) => !v)} active={camOpen}><Rotate3d size={16} /></Ctl>
      </Group>
      <Group>
        <Ctl label={t("m_identify")} onClick={() => setTool(tool === "identify" ? null : "identify")} active={tool === "identify"}>
          <MousePointerClick size={16} />
        </Ctl>
      </Group>
      <div className="relative">
        <Group>
          <Ctl
            label={t("m_measurement")}
            onClick={() => setToolsOpen((open) => !open)}
            active={toolsOpen || isMeasurementTool}
          >
            <Ruler size={16} />
          </Ctl>
        </Group>
        {toolsOpen && (
          <div className="glass-panel absolute right-12 top-0 z-30 w-52 rounded-[10px] p-2">
            <div className="space-y-1">
              {MEASUREMENT_TOOLS.map(({ id, labelKey, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={tool === id}
                  onClick={() => selectTool(id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[11.5px] transition-colors",
                    tool === id
                      ? "bg-mint/10 text-mint"
                      : "text-muted hover:bg-white/5 hover:text-ink"
                  )}
                >
                  <Icon size={14} />
                  {t(labelKey)}
                </button>
              ))}
            </div>
            <p className="mt-2 border-t border-stroke-soft pt-2 text-[10px] leading-relaxed text-muted">
              {t("measure_hint")}
            </p>
            {tool === "elevation" && mode !== "3d" && (
              <p className="mt-2 text-[10px] leading-relaxed text-amber-300">
                {t("elev_needs_terrain")}
              </p>
            )}
            {isMeasurementTool && (
              <button
                type="button"
                onClick={() => setTool(null)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-stroke py-1.5 text-[10.5px] text-muted hover:text-ink"
              >
                <CircleStop size={13} />
                {t("tool_stop")}
              </button>
            )}
          </div>
        )}
      </div>
      <Group>
        <Ctl
          label={t(fullscreenErr ? "fullscreen_fail" : fullscreen ? "fullscreen_exit" : "fullscreen_enter")}
          onClick={() => void toggleFullscreen()}
          active={fullscreen}
        >
          {fullscreen ? <Minimize size={16} /> : <Expand size={16} />}
        </Ctl>
        <Ctl label={t("screenshot")} onClick={screenshot}><Camera size={16} /></Ctl>
      </Group>

      {camOpen && (
        <div className="glass-panel absolute right-12 top-44 w-55 rounded-[10px] p-3">
          <div className="mb-3">
            <div className="mb-1.5 flex justify-between text-[10.5px]"><span className="text-muted">{t("pitch")}</span><span className="font-mono text-cyan">{view.pitch.toFixed(0)}°</span></div>
            <Slider value={view.pitch} min={0} max={REGION.maxPitch} step={1} label={t("pitch")} onChange={(v) => map()?.setPitch(v)} />
          </div>
          <div>
            <div className="mb-1.5 flex justify-between text-[10.5px]"><span className="text-muted">{t("bearing")}</span><span className="font-mono text-cyan">{view.bearing.toFixed(0)}°</span></div>
            <Slider value={view.bearing} min={-180} max={180} step={1} label={t("bearing")} onChange={(v) => map()?.setBearing(v)} />
          </div>
        </div>
      )}
    </div>
  );
}