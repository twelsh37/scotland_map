import { Skeleton } from "@/components/ui/skeleton";

export function RouteMapLoading() {
  return (
    <div className="route-map grid place-items-center bg-white" aria-label="Loading route map">
      <div className="w-full max-w-md space-y-4 p-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  );
}
