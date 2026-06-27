"use client";

import L, { type LatLngBoundsExpression } from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { RouteMarkerPopup } from "@/components/map/route-marker-popup";
import { RouteMapError } from "@/components/map/route-map-error";
import { Card, CardContent } from "@/components/ui/card";
import { routeBounds, routeLine } from "@/data/route-data";
import { routeMarkers } from "@/data/route-markers";
import { logger } from "@/lib/logger";

function FitRouteBounds() {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(routeBounds as LatLngBoundsExpression, { padding: [24, 24] });
    logger.info("map.bounds_fit", { bounds: routeBounds });
  }, [map]);

  return null;
}

export function RouteMap() {
  const markerIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: '<span class="route-photo-marker" aria-hidden="true">+</span>',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        popupAnchor: [0, -18],
      }),
    [],
  );

  useEffect(() => {
    logger.info("route.loaded", {
      coordinateCount: routeLine.length,
      markerCount: routeMarkers.length,
    });
  }, []);

  if (routeLine.length < 2) {
    return (
      <RouteMapError
        title="Route data unavailable"
        message="The route line is missing or incomplete. Regenerate data/route.geojson and try again."
      />
    );
  }

  if (routeMarkers.length === 0) {
    return (
      <RouteMapError
        title="No photo markers configured"
        message="Add at least one marker to data/route-markers.ts so photographs can be displayed along the route."
      />
    );
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <MapContainer
          aria-label="Scrollable map showing the road route from Inverness to Shieldaig"
          center={[57.56, -4.95]}
          className="route-map"
          maxZoom={18}
          minZoom={7}
          scrollWheelZoom
          zoom={9}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Polyline
            pathOptions={{ color: "#0f766e", opacity: 0.88, weight: 6 }}
            positions={routeLine}
          />
          {routeMarkers.map((marker) => (
            <Marker
              eventHandlers={{
                click: () => logger.info("map.marker_opened", { markerId: marker.id }),
              }}
              icon={markerIcon}
              key={marker.id}
              position={[marker.lat, marker.lng]}
            >
              <Popup closeButton maxWidth={320} minWidth={288}>
                <RouteMarkerPopup marker={marker} />
              </Popup>
            </Marker>
          ))}
          <FitRouteBounds />
        </MapContainer>
      </CardContent>
    </Card>
  );
}
