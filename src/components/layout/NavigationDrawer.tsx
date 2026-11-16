"use client";

import { useEffect } from "react";
import { NAVIGATION, type NavItem } from "@/lib/navigation";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useInterfaceStore, type ModuleId } from "@/stores/interfaceStore";
import { useMapStore } from "@/stores/mapStore";
import { Tip } from "@/components/ui/tooltip";

export function useNavAction() {
  const openModule = useInterfaceStore((s) => s.openModule);
  return (id: ModuleId) => {
    const ui = useInterfaceStore.getState();
    const ms = useMapStore.getState();
    if (id === "map-workspace") {
      ui.openModule(null);
      ms.setTool(null);
      return;
    }
    openModule(id);
  };
}

export default function NavigationDrawer() {
  const { t } = useI18n();
  const expanded = useInterfaceStore((s) => s.drawerExpanded);
  const active = useInterfaceStore((s) => s.activeModule);
  const act = useNavAction();

  useEffect(() => {
    const w = expanded ? "var(--drawer-w)" : "var(--rail-w)";
    document.documentElement.style.setProperty("--left-inset", active ? `calc(${w} + var(--module-w))` : w);
  }, [expanded, active]);

  const isActive = (item: NavItem) =>
    active === item.id || (item.id === "map-workspace" && !active);

  return (
    <nav
      aria-label="Navigation"
      className={cn(
        "glass-panel thin-scroll absolute bottom-0 left-0 top-[var(--header-h)] z-20 overflow-y-auto overflow-x-hidden rounded-none border-y-0 border-l-0 py-2 transition-[width] duration-300 ease-out-soft",
        expanded ? "w-[var(--drawer-w)]" : "w-[var(--rail-w)]"
      )}
    >
      {NAVIGATION.map((g, gi) => (
        <div key={g.id} className={cn(gi > 0 && "mt-1 border-t border-stroke-soft pt-1")}>
          <div
            className={cn(
              "overflow-hidden whitespace-nowrap px-4 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted2 transition-all duration-300",
              expanded ? "h-7 pt-2.5 opacity-100" : "h-1 opacity-0"
            )}
          >
            {t(g.labelKey)}
          </div>
          <ul className="space-y-0.5 px-2">
            {g.items.map((item) => {
              const on = isActive(item);
              const Icon = item.icon;
              const btn = (
                <button
                  onClick={() => act(item.id)}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "group relative flex h-9 w-full items-center gap-3 rounded-lg px-[11px] text-left text-[12.5px] transition-colors",
                    on ? "bg-cyan/10 text-ink" : "text-muted hover:bg-white/[.04] hover:text-ink"
                  )}
                >
                  <span className={cn("absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-mint transition-opacity", on ? "opacity-100 shadow-[0_0_8px_#6ee7b7]" : "opacity-0")} />
                  <Icon size={17} className={cn("shrink-0 transition-colors", on ? "text-mint" : "text-cyan/70 group-hover:text-cyan")} />
                  <span className={cn("truncate transition-opacity duration-200", expanded ? "opacity-100" : "pointer-events-none opacity-0")}>
                    {t(item.labelKey)}
                  </span>
                </button>
              );
              return <li key={item.id}>{expanded ? btn : <Tip label={t(item.labelKey)} side="right">{btn}</Tip>}</li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}