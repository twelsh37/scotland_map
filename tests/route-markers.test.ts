import { describe, expect, it } from "vitest";
import { routeLine } from "@/data/route-data";
import { routeMarkers } from "@/data/route-markers";
import { routeMarkerListSchema } from "@/lib/route-schema";

describe("route marker data", () => {
  it("contains a usable route line", () => {
    expect(routeLine.length).toBeGreaterThan(2);
  });

  it("validates every marker against the route marker schema", () => {
    expect(routeMarkerListSchema.safeParse(routeMarkers).success).toBe(true);
  });

  it("uses unique marker ids", () => {
    const ids = routeMarkers.map((marker) => marker.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses public route image paths and descriptive alt text", () => {
    for (const marker of routeMarkers) {
      expect(marker.image.src).toMatch(/^\/route-images\//);
      expect(marker.image.alt.length).toBeGreaterThan(12);
    }
  });
});
