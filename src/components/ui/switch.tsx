"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <SwitchPrimitive.Root
      checked={checked} onCheckedChange={onChange} disabled={disabled} aria-label={label}
      className="relative h-[18px] w-8 shrink-0 rounded-full border border-stroke bg-bg transition-colors data-[state=checked]:border-mint/60 data-[state=checked]:bg-mint/25 disabled:opacity-35"
    >
      <SwitchPrimitive.Thumb className="block h-3 w-3 translate-x-[2px] rounded-full bg-muted transition-transform duration-200 data-[state=checked]:translate-x-[15px] data-[state=checked]:bg-mint data-[state=checked]:shadow-[0_0_8px_#6ee7b7]" />
    </SwitchPrimitive.Root>
  );
}
