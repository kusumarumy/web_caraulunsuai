"use client";

import { create } from "zustand";
import type { Geometry } from "geojson";
import type { Lang } from "@/lib/i18n";

export type ModuleId =
  | "map-workspace" | "layer-catalog" | "basemap-gallery"
  | "terrain" | "buffer-overlay" | "proximity-analysis"
  | "landscape3d" | "buildings3d"
  | "identify" | "measurement" | "digitization" | "analysis" | "navigation"
  | "catalog" | "metadata" | "assistant"
  | "preferences" | "app-info";

export interface SelectedFeature {
  layerId: string;
  properties: Record<string, unknown>;
  geometryType: string;
  geometry: Geometry;
  measure?: { kind: "area" | "length"; value: number };
}

export interface Selection {
  lngLat: [number, number];
  elevation: number | null;
  features: SelectedFeature[];
  index: number;
}

type ThemePreference = "dark" | "light" | "system";
type DensityPreference = "compact" | "comfortable" | "spacious";
type FontSizePreference = "small" | "normal" | "large";

interface InterfaceState {
  lang: Lang;
  setLang: (l: Lang) => void;

  drawerExpanded: boolean;
  toggleDrawer: () => void;

  activeModule: ModuleId | null;
  openModule: (m: ModuleId | null) => void;

  selection: Selection | null;
  setSelection: (s: Selection | null) => void;
  setSelectionIndex: (i: number) => void;

  metadataDatasetId: string | null;
  showMetadata: (id: string) => void;

  glass: boolean;
  theme: ThemePreference;
  density: DensityPreference;
  fontSize: FontSizePreference;
  animations: boolean;

  coordFormat: "dd" | "utm";

  setPref: (p: Partial<Pick<
    InterfaceState,
    "glass" | "theme" | "density" | "fontSize" | "animations" | "coordFormat"
  >>) => void;
}

const PREF_KEY = "csle.prefs";

type Prefs = Pick<
  InterfaceState,
  "lang" | "glass" | "theme" | "density" | "fontSize" | "animations" | "coordFormat"
>;

function loadPrefs(): Partial<Prefs> {
  try {
    if (typeof window === "undefined") return {};

    const raw = JSON.parse(
      window.localStorage.getItem(PREF_KEY) ?? "{}"
    );

    return {
      ...(raw.lang === "id" || raw.lang === "en" || raw.lang === "pt"
        ? { lang: raw.lang }
        : {}),
      ...(typeof raw.glass === "boolean" ? { glass: raw.glass } : {}),
      ...(raw.theme === "dark" || raw.theme === "light" || raw.theme === "system"
        ? { theme: raw.theme }
        : {}),
      ...(raw.density === "compact" || raw.density === "comfortable" || raw.density === "spacious"
        ? { density: raw.density }
        : {}),
      ...(raw.fontSize === "small" || raw.fontSize === "normal" || raw.fontSize === "large"
        ? { fontSize: raw.fontSize }
        : {}),
      ...(typeof raw.animations === "boolean"
        ? { animations: raw.animations }
        : {}),
      ...(raw.coordFormat === "dd" || raw.coordFormat === "utm"
        ? { coordFormat: raw.coordFormat }
        : {}),
    };
  } catch {
    return {};
  }
}

function savePrefs(p: Prefs) {
  try {
    window.localStorage.setItem(PREF_KEY, JSON.stringify(p));
  } catch {
    // Storage may be unavailable.
  }
}

export const useInterfaceStore = create<InterfaceState>((set) => ({
  lang: "id",
  setLang: (lang) => {
    set({ lang });
    persist();
  },

  drawerExpanded: true,
  toggleDrawer: () => set((s) => ({
    drawerExpanded: !s.drawerExpanded,
  })),

  activeModule: null,
  openModule: (m) => set((s) => ({
    activeModule: s.activeModule === m ? null : m,
  })),

  selection: null,
  setSelection: (selection) => set({ selection }),
  setSelectionIndex: (index) => set((s) =>
    s.selection
      ? { selection: { ...s.selection, index } }
      : {}
  ),

  metadataDatasetId: null,
  showMetadata: (id) => set({
    metadataDatasetId: id,
    activeModule: "metadata",
  }),

  glass: true,
  theme: "dark",
  density: "comfortable",
  fontSize: "normal",
  animations: true,

  coordFormat: "dd",

  setPref: (p) => {
    set(p);
    persist();
  },
}));

function persist() {
  const s = useInterfaceStore.getState();

  savePrefs({
    lang: s.lang,
    glass: s.glass,
    theme: s.theme,
    density: s.density,
    fontSize: s.fontSize,
    animations: s.animations,
    coordFormat: s.coordFormat,
  });
}

export function hydratePrefs() {
  const p = loadPrefs();
  useInterfaceStore.setState(p);
}