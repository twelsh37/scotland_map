import { z } from "zod";
import { logger } from "@/lib/logger";

export const routeMarkerSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(1),
  description: z.string().min(1),
  lat: z.number().gte(-90).lte(90),
  lng: z.number().gte(-180).lte(180),
  image: z.object({
    src: z.string().startsWith("/route-images/"),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.string().min(12),
  }),
  takenAt: z.string().optional(),
  credit: z.string().optional(),
});

export const routeMarkerListSchema = z.array(routeMarkerSchema).superRefine((markers, ctx) => {
  const seenIds = new Set<string>();

  markers.forEach((marker, index) => {
    if (seenIds.has(marker.id)) {
      ctx.addIssue({
        code: "custom",
        message: `Duplicate marker id: ${marker.id}`,
        path: [index, "id"],
      });
    }

    seenIds.add(marker.id);
  });
});

export type RouteMarker = z.infer<typeof routeMarkerSchema>;

export function validateRouteMarkers(markers: RouteMarker[]) {
  const result = routeMarkerListSchema.safeParse(markers);

  if (!result.success) {
    logger.error("route.markers_invalid", { issues: result.error.issues });
    throw new Error("Route marker data is invalid. Check data/route-markers.ts.");
  }

  logger.info("route.markers_valid", { markerCount: result.data.length });
  return result.data;
}
