import { writeFile } from "node:fs/promises";
import path from "node:path";

const routes = [
  {
    key: "shieldaigLoop",
    name: "Inverness Train Station to Shieldaig loop",
    waypointsExportName: "routeWaypoints",
    lineExportName: "routeLine",
    waypoints: [
      { name: "Inverness Train Station", lat: 57.4791, lng: -4.2247 },
      { name: "Tore Roundabout", lat: 57.5615, lng: -4.4214 },
      { name: "Maryburgh", lat: 57.5746, lng: -4.4405 },
      { name: "Achnasheen", lat: 57.5807, lng: -5.0722 },
      { name: "Kinlochewe", lat: 57.6054, lng: -5.3025 },
      { name: "Shieldaig War Memorial north entrance", lat: 57.525938, lng: -5.648042 },
      {
        name: "Shieldaig Mary Street parking, Strathcarron IV54 8XN",
        lat: 57.522985,
        lng: -5.650623,
      },
      { name: "Lochcarron A896 return", lat: 57.408, lng: -5.489 },
      { name: "A832 junction west of Achnasheen", lat: 57.5807, lng: -5.0722 },
    ],
  },
  {
    key: "raigmoreToWeem",
    name: "Raigmore Hospital to Weem via Trinafour and Tummel Bridge",
    waypointsExportName: "raigmoreToWeemWaypoints",
    lineExportName: "raigmoreToWeemRouteLine",
    waypoints: [
      { name: "Raigmore Hospital", lat: 57.4736, lng: -4.193 },
      { name: "Dalnacardoch A9 minor road turnoff", lat: 56.80649, lng: -4.09524 },
      { name: "Trinafour", lat: 56.75576, lng: -4.08873 },
      { name: "Bohespic Road", lat: 56.726825127171, lng: -4.0689154734706 },
      { name: "Tummel Bridge", lat: 56.70795, lng: -4.02319 },
      { name: "Weem", lat: 56.62571, lng: -3.88755 },
    ],
  },
  {
    key: "weemToRaigmoreReturn",
    name: "Weem to Raigmore Hospital via A827, A85, and A82",
    waypointsExportName: "weemToRaigmoreReturnWaypoints",
    lineExportName: "weemToRaigmoreReturnRouteLine",
    waypoints: [
      { name: "Weem", lat: 56.62571, lng: -3.88755 },
      { name: "Aberfeldy", lat: 56.619075, lng: -3.868471 },
      { name: "Lix Toll A827 and A85 junction", lat: 56.44083, lng: -4.35744 },
      { name: "Crianlarich A85 and A82 junction", lat: 56.39311, lng: -4.61899 },
      { name: "Fort William A82", lat: 56.81962, lng: -5.10599 },
      { name: "Spean Bridge A82", lat: 56.89258, lng: -4.92059 },
      { name: "Fort Augustus A82", lat: 57.14564, lng: -4.681 },
      { name: "Drumnadrochit A82", lat: 57.33734, lng: -4.48 },
      { name: "Longman A9 and A82 roundabout", lat: 57.49173, lng: -4.21505 },
      { name: "Raigmore Hospital", lat: 57.4736, lng: -4.193 },
    ],
  },
];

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

function createOsrmUrl(waypoints) {
  const coordinates = waypoints.map((point) => `${point.lng},${point.lat}`).join(";");
  const osrmUrl = new URL(`https://router.project-osrm.org/route/v1/driving/${coordinates}`);

  osrmUrl.searchParams.set("overview", "full");
  osrmUrl.searchParams.set("geometries", "geojson");
  osrmUrl.searchParams.set("steps", "false");
  osrmUrl.searchParams.set("annotations", "false");
  osrmUrl.searchParams.set("continue_straight", "false");

  return osrmUrl;
}

async function fetchRoadRoute(routeDefinition) {
  const osrmUrl = createOsrmUrl(routeDefinition.waypoints);

  console.info("[info] route.fetch_started", {
    route: routeDefinition.key,
    url: osrmUrl.toString(),
  });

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

const generatedRoutes = await Promise.all(
  routes.map(async (routeDefinition) => {
    const route = await fetchRoadRoute(routeDefinition);
    const osrmCoordinates = route.geometry.coordinates.map(([lng, lat]) => [
      roundCoordinate(lng),
      roundCoordinate(lat),
    ]);
    const routeLine = toLatLngLine(osrmCoordinates);

    return {
      ...routeDefinition,
      distance: route.distance,
      duration: route.duration,
      osrmCoordinates,
      routeLine,
    };
  }),
);

const routeBounds = calculateBounds(generatedRoutes.flatMap((route) => route.routeLine));

const geojson = {
  type: "FeatureCollection",
  features: generatedRoutes.map((route) => ({
      type: "Feature",
      properties: {
        key: route.key,
        name: route.name,
        source: "OSRM public demo server",
        distanceMeters: Math.round(route.distance),
        durationSeconds: Math.round(route.duration),
        waypointNames: route.waypoints.map((point) => point.name),
      },
      geometry: {
        type: "LineString",
        coordinates: route.osrmCoordinates,
      },
    })),
};

const routeData = `export type LatLngTuple = [number, number];

${generatedRoutes
  .map(
    (route) => `export const ${route.waypointsExportName} = ${JSON.stringify(
      route.waypoints,
      null,
      2,
    )} as const;

export const ${route.lineExportName}: LatLngTuple[] = [
${route.routeLine.map(formatLatLngTuple).join(",\n")},
];`,
  )
  .join("\n\n")}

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
  routes: generatedRoutes.map((route) => ({
    key: route.key,
    coordinateCount: route.routeLine.length,
    distanceMiles: Number((route.distance / 1609.344).toFixed(1)),
  })),
});
