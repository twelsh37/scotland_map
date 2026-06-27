import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type RouteMapErrorProps = {
  title?: string;
  message?: string;
};

export function RouteMapError({
  title = "Map unavailable",
  message = "The route map could not be loaded. Check your connection and refresh the page.",
}: RouteMapErrorProps) {
  return (
    <Alert variant="destructive" className="route-map flex items-start gap-3 p-6">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div>
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </div>
    </Alert>
  );
}
