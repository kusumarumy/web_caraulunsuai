
"use client";

import { useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import {
  Crosshair,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
  MapPin,
} from "lucide-react";

import { useQueryClient } from "@tanstack/react-query";
import type { FeatureCollection } from "geojson";
import { bbox as turfBbox, centroid } from "@turf/turf";

import { APP } from "@/lib/config";
import { useI18n } from "@/lib/i18n";
import { AVAILABLE_LAYERS } from "@/lib/layers";
import { parseCoordinate, fmtLngLat } from "@/lib/spatial/geo";
import { getMap } from "@/hooks/useMap";
import { useInterfaceStore } from "@/stores/interfaceStore";
import { Tip } from "@/components/ui/tooltip";
import { Logo } from "./Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
type Hit = {
  label: string;
  layer: string;
  center: [number, number];
  bounds?: [number, number, number, number];
};

let searchMarker: maplibregl.Marker | null = null;

export default function TopBar() {
  const { t, L } = useI18n();

  const drawerExpanded = useInterfaceStore(
    (s) => s.drawerExpanded
  );

  const toggleDrawer = useInterfaceStore(
    (s) => s.toggleDrawer
  );

  const qc = useQueryClient();

  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const coord = useMemo(
    () => parseCoordinate(q),
    [q]
  );

  // SEARCH GEOJSON FEATURES
  const hits = useMemo<Hit[]>(() => {
    const term = q.trim().toLowerCase();

    if (term.length < 2 || coord) return [];

    const out: Hit[] = [];

    for (const l of AVAILABLE_LAYERS) {
      if (l.source.type !== "geojson") continue;

      const fc = qc.getQueryData<FeatureCollection>([
        "geojson",
        l.source.url,
      ]);

      if (!fc) continue;

      for (const f of fc.features) {
        const props = f.properties ?? {};

        const val = (
          l.titleField
            ? [props[l.titleField]]
            : Object.values(props)
        ).find(
          (v) =>
            typeof v === "string" &&
            v.toLowerCase().includes(term)
        ) as string | undefined;

        if (!val || !f.geometry) continue;

        const c = centroid(f).geometry.coordinates as [
          number,
          number
        ];

        out.push({
          label: val,
          layer: L(l.name),
          center: c,
          bounds: turfBbox(f) as Hit["bounds"],
        });

        if (out.length >= 8) return out;
      }
    }

    return out;
  }, [q, coord, qc, L]);

  // NAVIGATE TO MAP LOCATION
  const goTo = (
    center: [number, number],
    bounds?: Hit["bounds"]
  ) => {
    const map = getMap();

    if (!map) return;

    if (
      bounds &&
      (
        bounds[2] - bounds[0] > 1e-5 ||
        bounds[3] - bounds[1] > 1e-5
      )
    ) {
      map.fitBounds(bounds, {
        padding: 80,
        maxZoom: 17,
        duration: 1200,
      });
    } else {
      map.flyTo({
        center,
        zoom: Math.max(map.getZoom(), 15),
        duration: 1200,
      });
    }

    searchMarker?.remove();

    const el = document.createElement("div");
    el.className = "profile-hover-dot";

    searchMarker = new maplibregl.Marker({
      element: el,
    })
      .setLngLat(center)
      .addTo(map);

    setFocused(false);
    inputRef.current?.blur();
  };

  // SUBMIT SEARCH
  const submit = () => {
    if (coord) {
      goTo(coord);
    } else if (hits[0]) {
      goTo(hits[0].center, hits[0].bounds);
    }
  };

  const clearSearch = () => {
    setQ("");
    searchMarker?.remove();
    searchMarker = null;
  };

  const showDropdown =
    focused && q.trim().length > 0;

  
  return (
    <header className="glass-panel contour-ornament absolute inset-x-0 top-0 z-30 flex h-[var(--header-h)] items-center gap-3 rounded-none border-x-0 border-t-0 px-3">

      {/* LEFT: BRANDING */}
      <div className="flex min-w-0 shrink-0 items-center gap-2.5">
        <Tip
          label={t(
            drawerExpanded ? "collapse_menu" : "expand_menu"
          )}
          side="bottom"
        >
          <button
            onClick={toggleDrawer}
            className="
              grid h-9 w-9 shrink-0 place-items-center
              rounded-lg text-muted
              transition-colors
              hover:bg-cyan/10 hover:text-cyan
            "
            aria-label={t(
              drawerExpanded ? "collapse_menu" : "expand_menu"
            )}
          >
            {drawerExpanded ? (
              <PanelLeftClose size={19} />
            ) : (
              <PanelLeftOpen size={19} />
            )}
          </button>
        </Tip>

        <div className="flex min-w-0 items-center gap-2.5">
          <Logo size={34} />

          <div className="min-w-0 leading-tight max-sm:hidden">
            <h1 className="
              truncate font-display text-[15px]
              font-semibold tracking-[-0.02em] text-ink
            ">
              {APP.name}
            </h1>

            <p className="
              truncate text-[9px] font-medium uppercase
              tracking-[0.12em] text-cyan/75 max-lg:hidden
            ">
              {t("app_sub")}
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT: THEME + SEARCH */}
      <div className="ml-auto flex shrink-0 items-center gap-2">

        {/* THEME TOGGLE */}
        <ThemeToggle />

        {/* SPATIAL SEARCH */}
        <div className="
          relative w-[min(420px,34vw)]
          max-sm:w-[min(220px,42vw)]
        ">

          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() =>
              setTimeout(() => setFocused(false), 150)
            }
            onKeyDown={(e) =>
              e.key === "Enter" && submit()
            }
            placeholder={t("search_ph")}
            className="
              h-9 w-full rounded-lg
              border border-stroke
              bg-bg/70
              pl-3 pr-9
              text-[12.5px] text-ink
              placeholder:text-muted2
              outline-none transition-colors
              focus:border-cyan/60
              focus:shadow-[0_0_0_3px_rgba(244,197,66,.12)]
            "
            aria-label={t("search_ph")}
          />

          {/* SEARCH ICON - RIGHT */}
          <Search
            size={16}
            className="
              pointer-events-none absolute right-3 top-1/2
              -translate-y-1/2 text-muted
            "
          />

          {/* CLEAR SEARCH */}
          {q && (
            <button
              onClick={clearSearch}
              className="
                absolute right-8 top-1/2
                -translate-y-1/2
                text-muted hover:text-ink
              "
              aria-label={t("close")}
            >
              <X size={13} />
            </button>
          )}

          {/* SEARCH DROPDOWN */}
          {showDropdown && (
            <div className="
              glass-panel absolute inset-x-0 top-11 z-50
              overflow-hidden rounded-lg py-1 text-[12px]
            ">

              {coord && (
                <button
                  onMouseDown={() => goTo(coord)}
                  className="
                    flex w-full items-center gap-2.5
                    px-3 py-2 text-left hover:bg-cyan/10
                  "
                >
                  <Crosshair size={14} className="text-cyan" />

                  <span className="text-muted">
                    {t("search_coord")}
                  </span>

                  <span className="
                    ml-auto font-mono text-[11px] text-ink
                  ">
                    {fmtLngLat(coord[0], coord[1], 5)}
                  </span>
                </button>
              )}

              {!coord && hits.length > 0 && (
                <>
                  <div className="
                    px-3 pb-1 pt-1.5
                    text-[9.5px] font-semibold uppercase
                    tracking-[0.14em] text-muted2
                  ">
                    {t("search_features")}
                  </div>

                  {hits.map((h, i) => (
                    <button
                      key={i}
                      onMouseDown={() =>
                        goTo(h.center, h.bounds)
                      }
                      className="
                        flex w-full items-center gap-2.5
                        px-3 py-1.5 text-left hover:bg-cyan/10
                      "
                    >
                      <MapPin
                        size={13}
                        className="shrink-0 text-mint"
                      />

                      <span className="truncate text-ink">
                        {h.label}
                      </span>

                      <span className="
                        ml-auto shrink-0 text-[10.5px] text-muted2
                      ">
                        {h.layer}
                      </span>
                    </button>
                  ))}
                </>
              )}

              {!coord && hits.length === 0 && (
                <div className="px-3 py-2 text-muted">
                  {t("search_none")}
                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </header>
  );

}
