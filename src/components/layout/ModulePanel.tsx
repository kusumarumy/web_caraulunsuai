import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { NAV_ITEM } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { useInterfaceStore, type ModuleId } from "@/stores/interfaceStore";
import { useMapStore } from "@/stores/mapStore";
import { Section } from "@/components/ui/section";
import LayerManager from "@/components/map/LayerManager";
import BasemapSelector from "@/components/map/BasemapSelector";
import TerrainPanel from "@/components/terrain/TerrainPanel";
import SpatialAnalysisPanel from "@/components/analysis/SpatialAnalysisPanel";
import Measurement from "@/components/analysis/Measurement";
import DataCatalog from "@/components/intelligence/DataCatalog";
import MetadataExplorer from "@/components/intelligence/MetadataExplorer";
import SpatialAssistant from "@/components/intelligence/SpatialAssistant";
import {
  AppInfoModule,
  BuildingsModule,
  IdentifyModule,
  Landscape3DModule,
  NavigationModule,
  PreferencesModule,
  PlannedModule,
} from "@/components/modules/Modules";

const CONTENT: Partial<Record<ModuleId, () => ReactNode>> = {
  "layer-catalog": () => (
    <Section>
      <LayerManager />
    </Section>
  ),
  "basemap-gallery": () => (
    <Section>
      <BasemapSelector />
    </Section>
  ),
  terrain: () => <TerrainPanel />,
  "buffer-overlay": () => <SpatialAnalysisPanel mode="buffer-overlay" />,
  "proximity-analysis": () => <SpatialAnalysisPanel mode="proximity" />,
  landscape3d: () => <Landscape3DModule />,
  buildings3d: () => <BuildingsModule />,
  identify: () => <IdentifyModule />,
  measurement: () => (
    <Measurement only={["distance", "area", "elevation"]} />
  ),
  digitization: () => <PlannedModule stage="stage5" />,
  analysis: () => <PlannedModule stage="stage5" />,
  navigation: () => <NavigationModule />,
  catalog: () => <DataCatalog />,
  metadata: () => <MetadataExplorer />,
  assistant: () => <SpatialAssistant />,
  preferences: () => <PreferencesModule />,
  "app-info": () => <AppInfoModule />,
};

export default function ModulePanel() {
  const { t } = useI18n();
  const active = useInterfaceStore((s) => s.activeModule);
  const expanded = useInterfaceStore((s) => s.drawerExpanded);
  const openModule = useInterfaceStore((s) => s.openModule);

  const item = active ? NAV_ITEM[active] : null;
  const render = active ? CONTENT[active] : null;

  const close = () => {
    const tool = useMapStore.getState().tool;

    if (active === "identify") {
      useMapStore.getState().setTool(null);
    } else if (active === "measurement" && tool && tool !== "identify") {
      useMapStore.getState().setTool(null);
    }

    openModule(null);
  };

  return (
    <aside
      aria-hidden={!active}
      className={cn(
        "glass-panel thin-scroll absolute bottom-0 top-[var(--header-h)] z-[19] flex w-[var(--module-w)] flex-col rounded-none border-y-0 border-l-0 transition-[transform,opacity,left] duration-300 ease-out-soft max-sm:w-[calc(100vw-var(--rail-w))]",
        expanded ? "left-[var(--drawer-w)]" : "left-[var(--rail-w)]",
        active
          ? "translate-x-0 opacity-100"
          : "pointer-events-none -translate-x-6 opacity-0"
      )}
    >
      {item && (
        <>
          <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-stroke-soft px-4">
            <item.icon size={17} className="text-mint" />
            <h2 className="flex-1 truncate font-display text-[14px] font-semibold text-ink">
              {t(item.labelKey)}
            </h2>
            <button
              onClick={close}
              className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-white/5 hover:text-ink"
              aria-label={t("close")}
            >
              <X size={16} />
            </button>
          </div>
          <div className="thin-scroll flex-1 overflow-y-auto">
            {render?.()}
          </div>
        </>
      )}
    </aside>
  );
}