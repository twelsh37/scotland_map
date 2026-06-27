import { writeFile } from "node:fs/promises";
import path from "node:path";

const routeWaypoints = [
  { name: "Inverness Train Station", lat: 57.4791, lng: -4.2247 },
  { name: "Tore Roundabout", lat: 57.5615, lng: -4.4214 },
  { name: "Maryburgh", lat: 57.5746, lng: -4.4405 },
  { name: "Achnasheen", lat: 57.5807, lng: -5.0722 },
  { name: "Kinlochewe", lat: 57.6054, lng: -5.3025 },
  { name: "Shieldaig War Memorial north entrance", lat: 57.525938, lng: -5.648042 },
  { name: "Shieldaig Mary Street parking, Strathcarron IV54 8XN", lat: 57.522985, lng: -5.650623 },
  { name: "Lochcarron A896 return", lat: 57.408, lng: -5.489 },
  { name: "A832 junction west of Achnasheen", lat: 57.5807, lng: -5.0722 },
];

const coordinates = routeWaypoints.map((point) => `${point.lng},${point.lat}`).join(";");
const osrmUrl = new URL(`https://router.project-osrm.org/route/v1/driving/${coordinates}`);
osrmUrl.searchParams.set("overview", "full");
osrmUrl.searchParams.set("geometries", "geojson");
osrmUrl.searchParams.set("steps", "false");
osrmUrl.searchParams.set("annotations", "false");
osrmUrl.searchParams.set("continue_straight", "false");

function roundCoordinate(value) {
  return Number(value.toFixed(6));
}

function toLatLngLine(osrmCoordinates) {
  return osrmCoordinates.map(([lng, lat]) => [roundCoordinate(lat), roundCoordinate(lng)]);
}

function calculateBounds(routeLine) {
  const lats = routeLine.map(([lat]) => lat);
  const lngs = routeLine.map(([, lng]) => lng);
  const padding = 0.03;

  return [
    [roundCoordinate(Math.min(...lats) - padding), roundCoordinate(Math.min(...lngs) - padding)],
    [roundCoordinate(Math.max(...lats) + padding), roundCoordinate(Math.max(...lngs) + padding)],
  ];
}

function formatLatLngTuple([lat, lng]) {
  return `  [${lat}, ${lng}]`;
}

async function fetchRoadRoute() {
  console.info("[info] route.fetch_started", { url: osrmUrl.toString() });

  const response = await fetch(osrmUrl);

  if (!response.ok) {
    throw new Error(`OSRM returned ${response.status} ${response.statusText}`);
  }

  const data = await response.json();

  if (data.code !== "Ok" || !data.routes?.[0]?.geometry?.coordinates?.length) {
    throw new Error(`OSRM did not return usable route geometry: ${data.code ?? "unknown"}`);
  }

  return data.routes[0];
}

const route = await fetchRoadRoute();
const osrmCoordinates = route.geometry.coordinates.map(([lng, lat]) => [
  roundCoordinate(lng),
  roundCoordinate(lat),
]);
const routeLine = toLatLngLine(osrmCoordinates);
const routeBounds = calculateBounds(routeLine);

const geojson = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        name: "Inverness Train Station to Shieldaig",
        source: "OSRM public demo server",
        distanceMeters: Math.round(route.distance),
        durationSeconds: Math.round(route.duration),
        waypointNames: routeWaypoints.map((point) => point.name),
      },
      geometry: {
        type: "LineString",
        coordinates: osrmCoordinates,
      },
    },
  ],
};

const routeData = `export type LatLngTuple = [number, number];

export const routeWaypoints = ${JSON.stringify(routeWaypoints, null, 2)} as const;

export const routeLine: LatLngTuple[] = [
${routeLine.map(formatLatLngTuple).join(",\n")},
];

export const routeBounds: [LatLngTuple, LatLngTuple] = [
${routeBounds.map(formatLatLngTuple).join(",\n")},
];
`;

const geojsonPath = path.join(process.cwd(), "data", "route.geojson");
const routeDataPath = path.join(process.cwd(), "data", "route-data.ts");

await writeFile(geojsonPath, `${JSON.stringify(geojson, null, 2)}\n`);
await writeFile(routeDataPath, routeData);

console.info("[info] route.generated", {
  geojsonPath,
  routeDataPath,
  coordinateCount: routeLine.length,
  distanceMiles: Number((route.distance / 1609.344).toFixed(1)),
});
