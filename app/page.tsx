import { Camera, MapPinned, Route } from "lucide-react";
import { RouteMapShell } from "@/components/map/route-map-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { routeMarkers } from "@/data/route-markers";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-end">
        <div className="space-y-5">
          <Badge variant="secondary" className="w-fit">
            Scotland road route
          </Badge>
          <div className="space-y-4">
            <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Inverness to Shieldaig route photo map
            </h1>
            <p className="max-w-3xl text-lg leading-8 text-slate-700">
              Follow the road west from Inverness Train Station through the A835, A832,
              and A896 to Shieldaig. Click each marker to open a photograph from that
              point on the journey.
            </p>
          </div>
        </div>

        <Card>
          <CardContent className="grid gap-4 p-5">
            <div className="flex items-center gap-3">
              <Route className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <span className="text-sm font-medium">Static OpenStreetMap route</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPinned className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <span className="text-sm font-medium">A835, A832, and A896 corridor</span>
            </div>
            <div className="flex items-center gap-3">
              <Camera className="h-5 w-5 text-teal-700" aria-hidden="true" />
              <span className="text-sm font-medium">{routeMarkers.length} photo stops</span>
            </div>
          </CardContent>
        </Card>
      </section>

      <RouteMapShell />
    </main>
  );
}
