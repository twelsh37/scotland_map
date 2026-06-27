import { RouteMapLoading } from "@/components/map/route-map-loading";

export default function Loading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-4">
        <div className="h-6 w-40 rounded-full bg-muted" />
        <div className="h-12 w-full max-w-3xl rounded-lg bg-muted" />
        <div className="h-6 w-full max-w-2xl rounded-lg bg-muted" />
      </div>
      <RouteMapLoading />
    </main>
  );
}
