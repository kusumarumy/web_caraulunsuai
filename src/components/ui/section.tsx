import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Judul seksi kecil di dalam panel modul. */
export function Section({ title, children, className, aside }: { title?: string; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={cn("border-b border-stroke-soft px-4 py-3.5 last:border-b-0", className)}>
      {title && (
        <div className="mb-2.5 flex items-center justify-between">
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{title}</h3>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Note({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "warn" | "info" }) {
  return (
    <p
      className={cn(
        "rounded-lg border px-3 py-2 text-[11.5px] leading-relaxed",
        tone === "warn" && "border-warn/25 bg-warn/5 text-warn/90",
        tone === "info" && "border-cyan/20 bg-cyan/5 text-ink/85",
        tone === "muted" && "border-stroke-soft bg-bg/40 text-muted"
      )}
    >
      {children}
    </p>
  );
}

export function KV({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(92px,38%)_1fr] gap-2 border-b border-stroke-soft/70 py-1.5 text-[11.5px] last:border-b-0">
      <dt className="text-muted">{k}</dt>
      <dd className="break-words text-ink">{v}</dd>
    </div>
  );
}
