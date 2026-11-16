"use client";

import dynamic from "next/dynamic";
import TopBar from "@/components/layout/TopBar";
import NavigationDrawer from "@/components/layout/NavigationDrawer";
import ModulePanel from "@/components/layout/ModulePanel";
import ContextPanel from "@/components/layout/ContextPanel";
import MapControls from "@/components/map/MapControls";
import StatusBar from "@/components/map/StatusBar";
import Loader from "@/components/layout/Loader";
import TerrainAnalysisOverlay from "@/components/map/TerrainAnalysisOverlay";
import SpatialAnalysisOverlay from "@/components/map/SpatialAnalysisOverlay";

const MapCanvas = dynamic(() => import("@/components/map/MapCanvas"), { ssr: false });

export default function Page() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-bg">
      <MapCanvas />
      <TerrainAnalysisOverlay />
      <SpatialAnalysisOverlay />
      <TopBar />
      <NavigationDrawer />
      <ModulePanel />
      <MapControls />
      <ContextPanel />
      <StatusBar />
      <Loader />
    </main>
  );
}
