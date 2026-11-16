import {
  Map,
  Layers,
  LayoutGrid,
  Mountain,
  Target,
  Database,
  FileSearch,
  SlidersHorizontal,
  Info,
  type LucideIcon,
} from "lucide-react";

import type { ModuleId } from "@/stores/interfaceStore";

export interface NavItem {
  id: ModuleId;
  icon: LucideIcon;
  labelKey: string;
}

export interface NavGroup {
  id: string;
  labelKey: string;
  items: NavItem[];
}

export const NAVIGATION: NavGroup[] = [
  {
    id: "workspace",
    labelKey: "grp_workspace",
    items: [
      { id: "map-workspace", icon: Map, labelKey: "m_map_workspace" },
      { id: "layer-catalog", icon: Layers, labelKey: "m_layer_catalog" },
      { id: "basemap-gallery", icon: LayoutGrid, labelKey: "m_basemap_gallery" },
    ],
  },
  {
    id: "terrain",
    labelKey: "grp_terrain",
    items: [
      { id: "terrain", icon: Mountain, labelKey: "m_terrain" },
    ],
  },
  {
    id: "spatial-analysis",
    labelKey: "grp_spatial_analysis",
    items: [
      { id: "buffer-overlay", icon: Layers, labelKey: "m_buffer_overlay" },
      { id: "proximity-analysis", icon: Target, labelKey: "m_proximity_analysis" },
    ],
  },
  {
    id: "data",
    labelKey: "grp_data",
    items: [
      { id: "catalog", icon: Database, labelKey: "m_catalog" },
    ],
  },
  {
    id: "system",
    labelKey: "grp_system",
    items: [
      { id: "preferences", icon: SlidersHorizontal, labelKey: "m_preferences" },
      { id: "app-info", icon: Info, labelKey: "m_app_info" },
    ],
  },
];

const INTERNAL_MODULE_ITEMS: NavItem[] = [
  { id: "metadata", icon: FileSearch, labelKey: "m_metadata" },
];

export const NAV_ITEM: Record<string, NavItem> = Object.fromEntries(
  [
    ...NAVIGATION.flatMap((group) =>
      group.items.map((item) => [item.id, item])
    ),
    ...INTERNAL_MODULE_ITEMS.map((item) => [item.id, item]),
  ]
);
