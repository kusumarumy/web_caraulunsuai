"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

export function Slider({
  value, onChange, min = 0, max = 1, step = 0.05, label, className, disabled,
}: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number;
  label: string; className?: string; disabled?: boolean;
}) {
  return (
    <SliderPrimitive.Root
      className={cn("relative flex h-4 w-full touch-none select-none items-center", disabled && "opacity-40", className)}
      value={[value]} min={min} max={max} step={step} disabled={disabled}
      onValueChange={(v) => onChange(v[0])} aria-label={label}
    >
      <SliderPrimitive.Track className="relative h-[3px] grow overflow-hidden rounded-full bg-stroke">
        <SliderPrimitive.Range className="absolute h-full bg-gradient-to-r from-cyan to-mint" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block h-3.5 w-3.5 rounded-full border-2 border-cyan bg-bg shadow-[0_0_8px_rgba(34,211,238,.6)] outline-none focus-visible:ring-2 focus-visible:ring-cyan/50" />
    </SliderPrimitive.Root>
  );
}
