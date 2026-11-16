
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { hydratePrefs, useInterfaceStore } from "@/stores/interfaceStore";

export default function Providers({ children }: { children: ReactNode }) {
  const [qc] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: {
          retry: 1,
          refetchOnWindowFocus: false,
        },
      },
    })
  );

  const lang = useInterfaceStore((s) => s.lang);
  const glass = useInterfaceStore((s) => s.glass);
  const theme = useInterfaceStore((s) => s.theme);
  const density = useInterfaceStore((s) => s.density);
  const fontSize = useInterfaceStore((s) => s.fontSize);
  const animations = useInterfaceStore((s) => s.animations);

  useEffect(() => {
    hydratePrefs();
  }, []);

  useEffect(() => {
    const el = document.documentElement;

    el.lang = lang;
    el.dataset.glass = glass ? "on" : "off";
    el.dataset.uiDensity = density;
    el.dataset.fontSize = fontSize;
    el.dataset.animations = animations ? "on" : "off";

    const media = window.matchMedia("(prefers-color-scheme: light)");

    const applyTheme = () => {
      const isLight =
        theme === "light" ||
        (theme === "system" && media.matches);

      el.dataset.theme = isLight ? "light" : "dark";
    };

    applyTheme();

    if (theme === "system") {
      media.addEventListener("change", applyTheme);

      return () => {
        media.removeEventListener("change", applyTheme);
      };
    }
  }, [lang, glass, theme, density, fontSize, animations]);

  return (
    <QueryClientProvider client={qc}>
      <TooltipProvider>{children}</TooltipProvider>
    </QueryClientProvider>
  );
}
