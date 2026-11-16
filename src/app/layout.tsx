
import type { Metadata, Viewport } from "next";
import "./globals.css";
import Providers from "./providers";
import { APP } from "@/lib/config";

export const metadata: Metadata = {
  title: APP.name,
  description:
    "Geospatial Intelligence and 3D Landscape Information System — Caraulun–Suai, Timor-Leste",
};

export const viewport: Viewport = {
  themeColor: "#101820",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="h-screen overflow-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
