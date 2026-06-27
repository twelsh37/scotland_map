"use client";

import dynamic from "next/dynamic";
import { RouteMapLoading } from "@/components/map/route-map-loading";

const RouteMap = dynamic(
  () => import("@/components/map/route-map").then((module) => module.RouteMap),
  {
    ssr: false,
    loading: () => <RouteMapLoading />,
  },
);

export function RouteMapShell() {
  return <RouteMap />;
}
