import { ChartArea, CircleStop, Mountain, Ruler, Hexagon } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useMapStore } from "@/stores/mapStore";
import type { ToolMode } from "@/lib/spatial/toolMode";
import { Note, Section } from "@/components/ui/section";

const TOOLS: { id: Exclude<ToolMode, null | "identify">; icon: typeof Ruler; key: string; needsTerrain?: boolean }[] = [
  { id: "distance", icon: Ruler, key: "tool_distance" },
  { id: "area", icon: Hexagon, key: "tool_area" },
  { id: "elevation", icon: Mountain, key: "tool_elevation", needsTerrain: true },
  { id: "profile", icon: ChartArea, key: "tool_profile", needsTerrain: true },
];

export default function Measurement({ only }: { only?: string[] }) {
  const { t } = useI18n();
  const tool = useMapStore((s) => s.tool);
  const setTool = useMapStore((s) => s.setTool);
  const is3d = useMapStore((s) => s.viewMode === "3d");
  const list = TOOLS.filter((x) => !only || only.includes(x.id));
  const needsTerrain = list.some((x) => x.needsTerrain && tool === x.id) && !is3d;

  return (
    <Section>
      <div className="grid grid-cols-2 gap-2">
        {list.map(({ id, icon: Icon, key }) => (
          <button
            key={id}
            onClick={() => setTool(tool === id ? null : id)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-lg border px-3 py-2.5 text-left text-[12px] transition-colors",
              tool === id ? "border-mint/60 bg-mint/10 text-ink" : "border-stroke text-muted hover:border-cyan/40 hover:text-ink"
            )}
          >
            <Icon size={17} className={tool === id ? "text-mint" : "text-cyan"} />
            {t(key)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">{t("measure_hint")}</p>
      {needsTerrain && <div className="mt-2"><Note tone="warn">{t("elev_needs_terrain")}</Note></div>}
      {tool && tool !== "identify" && (
        <button onClick={() => setTool(null)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-stroke py-2 text-[12px] text-muted hover:border-red-400/40 hover:text-red-300">
          <CircleStop size={14} /> {t("tool_stop")}
        </button>
      )}
    </Section>
  );
}