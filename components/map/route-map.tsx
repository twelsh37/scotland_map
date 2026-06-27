"use client";

import L, { type LatLngBoundsExpression } from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { RouteMarkerPopup } from "@/components/map/route-marker-popup";
import { RouteMapError } from "@/components/map/route-map-error";
import { Card, CardContent } from "@/components/ui/card";
import {
  raigmoreToWeemRouteLine,
  routeBounds,
  routeLine,
  weemToRaigmoreReturnRouteLine,
} from "@/data/route-data";
import { routeMarkers } from "@/data/route-markers";
import { logger } from "@/lib/logger";
import type { RouteMarker } from "@/lib/route-schema";

const CLUSTER_DISTANCE_METERS = 100;
const CLUSTER_EXPAND_ZOOM = 16;
const LOCH_TORRIDON_MARKER_IDS = [
  "loch-torridon-land-1",
  "loch-torridon-land-2",
  "loch-torridon-land-3",
] as const;
const LOCH_TULLA_MARKER_IDS = ["truck-and-loch-tulla-view", "loch-tulla-view"] as const;
const TUMMEL_BRIDGE_MARKER_IDS = [
  "tummel-bridge",
  "tummel-bridge-east",
  "tummel-bridge-stone",
] as const;

const LOCH_TORRIDON_PARKING_POSITION = {
  lat: 57.52755,
  lng: -5.5665,
};

const LOCH_TORRIDON_DEMERGED_OFFSETS: Record<
  (typeof LOCH_TORRIDON_MARKER_IDS)[number],
  { lat: number; lng: number }
> = {
  "loch-torridon-land-1": { lat: 0, lng: -0.00084 },
  "loch-torridon-land-2": { lat: 0, lng: 0.00084 },
  "loch-torridon-land-3": { lat: -0.00045, lng: 0 },
};

const LOCH_TULLA_DEMERGED_OFFSETS: Record<
  (typeof LOCH_TULLA_MARKER_IDS)[number],
  { lat: number; lng: number }
> = {
  "truck-and-loch-tulla-view": { lat: 0, lng: -0.000815 },
  "loch-tulla-view": { lat: 0, lng: 0.000815 },
};

const TUMMEL_BRIDGE_DEMERGED_OFFSETS: Record<
  (typeof TUMMEL_BRIDGE_MARKER_IDS)[number],
  { lat: number; lng: number }
> = {
  "tummel-bridge": { lat: 0, lng: -0.00082 },
  "tummel-bridge-east": { lat: 0, lng: 0.00082 },
  "tummel-bridge-stone": { lat: -0.00045, lng: 0 },
};

type MarkerCluster = {
  id: string;
  lat: number;
  lng: number;
  markers: RouteMarker[];
};

function isLochTorridonClusterMarker(marker: RouteMarker) {
  return LOCH_TORRIDON_MARKER_IDS.includes(
    marker.id as (typeof LOCH_TORRIDON_MARKER_IDS)[number],
  );
}

function isLochTullaClusterMarker(marker: RouteMarker) {
  return LOCH_TULLA_MARKER_IDS.includes(marker.id as (typeof LOCH_TULLA_MARKER_IDS)[number]);
}

function isTummelBridgeClusterMarker(marker: RouteMarker) {
  return TUMMEL_BRIDGE_MARKER_IDS.includes(
    marker.id as (typeof TUMMEL_BRIDGE_MARKER_IDS)[number],
  );
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function getDistanceMeters(
  first: Pick<RouteMarker, "lat" | "lng">,
  second: Pick<RouteMarker, "lat" | "lng">,
) {
  const earthRadiusMeters = 6_371_000;
  const latDelta = toRadians(second.lat - first.lat);
  const lngDelta = toRadians(second.lng - first.lng);
  const firstLat = toRadians(first.lat);
  const secondLat = toRadians(second.lat);
  const haversine =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(firstLat) * Math.cos(secondLat) * Math.sin(lngDelta / 2) ** 2;

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function getMarkerClusterCenter(markers: RouteMarker[]) {
  if (markers.every(isLochTorridonClusterMarker)) {
    return LOCH_TORRIDON_PARKING_POSITION;
  }

  return {
    lat: markers.reduce((total, marker) => total + marker.lat, 0) / markers.length,
    lng: markers.reduce((total, marker) => total + marker.lng, 0) / markers.length,
  };
}

function createMarkerClusters(markers: RouteMarker[]) {
  const clusters: MarkerCluster[] = [];

  for (const marker of markers) {
    const cluster = clusters.find(
      (candidate) =>
        getDistanceMeters(marker, { lat: candidate.lat, lng: candidate.lng }) <=
        CLUSTER_DISTANCE_METERS,
    );

    if (cluster) {
      cluster.markers.push(marker);
      const center = getMarkerClusterCenter(cluster.markers);
      cluster.lat = center.lat;
      cluster.lng = center.lng;
    } else {
      clusters.push({
        id: marker.id,
        lat: marker.lat,
        lng: marker.lng,
        markers: [marker],
      });
    }
  }

  return clusters.map((cluster) => {
    const center = getMarkerClusterCenter(cluster.markers);

    return {
      ...cluster,
      id: cluster.markers.map((marker) => marker.id).join("--"),
      lat: center.lat,
      lng: center.lng,
    };
  });
}

function getDemergedMarkerPosition(marker: RouteMarker) {
  if (isLochTorridonClusterMarker(marker)) {
    const offset =
      LOCH_TORRIDON_DEMERGED_OFFSETS[marker.id as (typeof LOCH_TORRIDON_MARKER_IDS)[number]];

    return [marker.lat + offset.lat, marker.lng + offset.lng] satisfies [number, number];
  }

  if (isLochTullaClusterMarker(marker)) {
    const offset =
      LOCH_TULLA_DEMERGED_OFFSETS[marker.id as (typeof LOCH_TULLA_MARKER_IDS)[number]];

    return [marker.lat + offset.lat, marker.lng + offset.lng] satisfies [number, number];
  }

  if (isTummelBridgeClusterMarker(marker)) {
    const offset =
      TUMMEL_BRIDGE_DEMERGED_OFFSETS[marker.id as (typeof TUMMEL_BRIDGE_MARKER_IDS)[number]];

    return [marker.lat + offset.lat, marker.lng + offset.lng] satisfies [number, number];
  }

  return [marker.lat, marker.lng] satisfies [number, number];
}

function FitRouteBounds() {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(routeBounds as LatLngBoundsExpression, { padding: [24, 24] });
    logger.info("map.bounds_fit", { bounds: routeBounds });
  }, [map]);

  return null;
}

function RouteMarkerLayer({
  markerIcon,
  createClusterIcon,
}: {
  markerIcon: L.DivIcon;
  createClusterIcon: (count: number) => L.DivIcon;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());

  useEffect(() => {
    const updateZoom = () => setZoom(map.getZoom());

    map.on("zoomend", updateZoom);

    return () => {
      map.off("zoomend", updateZoom);
    };
  }, [map]);

  if (zoom >= CLUSTER_EXPAND_ZOOM) {
    return (
      <>
        {routeMarkers.map((marker) => {
          const [lat, lng] = getDemergedMarkerPosition(marker);
          const displayMarker = { ...marker, lat, lng };

          return (
            <Marker
              eventHandlers={{
                click: () => logger.info("map.marker_opened", { markerId: marker.id }),
              }}
              icon={markerIcon}
              key={marker.id}
              position={[lat, lng]}
              title={marker.title}
            >
              <Popup closeButton maxWidth={320} minWidth={288}>
                <RouteMarkerPopup marker={displayMarker} />
              </Popup>
            </Marker>
          );
        })}
      </>
    );
  }

  return (
    <>
      {createMarkerClusters(routeMarkers).map((cluster) => {
        if (cluster.markers.length === 1) {
          const marker = cluster.markers[0];

          return (
            <Marker
              eventHandlers={{
                click: () => logger.info("map.marker_opened", { markerId: marker.id }),
              }}
              icon={markerIcon}
              key={marker.id}
              position={[marker.lat, marker.lng]}
              title={marker.title}
            >
              <Popup closeButton maxWidth={320} minWidth={288}>
                <RouteMarkerPopup marker={marker} />
              </Popup>
            </Marker>
          );
        }

        return (
          <Marker
            eventHandlers={{
              click: () => {
                logger.info("map.marker_cluster_opened", {
                  markerIds: cluster.markers.map((marker) => marker.id),
                });
                map.flyTo([cluster.lat, cluster.lng], CLUSTER_EXPAND_ZOOM, { duration: 0.8 });
              },
            }}
            icon={createClusterIcon(cluster.markers.length)}
            key={cluster.id}
            position={[cluster.lat, cluster.lng]}
            title={`${cluster.markers.length} photo markers`}
          />
        );
      })}
    </>
  );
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

  const createClusterIcon = useMemo(
    () => (count: number) =>
      L.divIcon({
        className: "",
        html: `<span class="route-photo-marker route-photo-marker-stack" aria-label="${count} stacked photo markers">${count}</span>`,
        iconSize: [40, 40],
        iconAnchor: [20, 20],
        popupAnchor: [0, -20],
      }),
    [],
  );

  useEffect(() => {
    logger.info("route.loaded", {
      coordinateCount: routeLine.length,
      raigmoreToWeemCoordinateCount: raigmoreToWeemRouteLine.length,
      weemToRaigmoreReturnCoordinateCount: weemToRaigmoreReturnRouteLine.length,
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
          aria-label="Scrollable map showing the road route from Raigmore Hospital to Shieldaig"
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
          <Polyline
            pathOptions={{ color: "#0f2a5f", opacity: 0.9, weight: 6 }}
            positions={raigmoreToWeemRouteLine}
          />
          <Polyline
            pathOptions={{ color: "#0f2a5f", opacity: 0.9, weight: 6 }}
            positions={weemToRaigmoreReturnRouteLine}
          />
          <RouteMarkerLayer markerIcon={markerIcon} createClusterIcon={createClusterIcon} />
          <FitRouteBounds />
        </MapContainer>
      </CardContent>
    </Card>
  );
}
