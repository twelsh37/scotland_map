import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RouteMapError } from "@/components/map/route-map-error";
import { RouteMarkerPopup } from "@/components/map/route-marker-popup";
import { routeMarkers } from "@/data/route-markers";

describe("route marker popup", () => {
  it("renders marker title, description, image, and coordinates", () => {
    const marker = routeMarkers[0];

    render(<RouteMarkerPopup marker={marker} />);

    expect(screen.getByRole("heading", { name: marker.title })).toBeInTheDocument();
    expect(screen.getByText(marker.description)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: marker.image.alt })).toHaveAttribute(
      "src",
      expect.stringContaining(marker.image.src),
    );
    expect(screen.getByText(new RegExp(marker.lat.toFixed(4)))).toBeInTheDocument();
  });
});

describe("route map error", () => {
  it("renders friendly guidance", () => {
    render(<RouteMapError title="Route data unavailable" message="Regenerate the route file." />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Route data unavailable")).toBeInTheDocument();
    expect(screen.getByText("Regenerate the route file.")).toBeInTheDocument();
  });
});
