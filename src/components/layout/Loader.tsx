"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useMapStore } from "@/stores/mapStore";
import { APP } from "@/lib/config";
import { Logo } from "./Logo";

export default function Loader() {
  const { t } = useI18n();
  const ready = useMapStore((s) => s.ready);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setGone(true), 600);
    return () => clearTimeout(id);
  }, [ready]);
  // Jangan menahan pengguna bila tile lambat: tutup paksa setelah 8 detik.
  useEffect(() => {
    const id = setTimeout(() => setGone(true), 8000);
    return () => clearTimeout(id);
  }, []);
  if (gone) return null;
  return (
    <div className={`contour-ornament absolute inset-0 z-50 grid place-items-center bg-bg transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}>
      <div className="flex flex-col items-center gap-4">
        <div className="animate-pulse"><Logo size={64} /></div>
        <div className="font-display text-[17px] font-semibold text-ink">{APP.name}</div>
        <div className="text-[11px] uppercase tracking-[0.18em] text-cyan/70">{t("loading")}</div>
      </div>
    </div>
  );
}
