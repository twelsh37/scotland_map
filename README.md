# Highland Roads and Hospital Visits

An interactive Next.js map documenting a couple of Highland road journeys made while visiting family in hospital in Inverness.

The app plots scenic routes from Raigmore Hospital to Shieldaig and from Raigmore to Weem, including the return through Fort William and the Great Glen. Photo markers along the routes open optimized images from each stop.

## Features

- Scrollable OpenStreetMap route map built with Leaflet and React Leaflet
- Multiple plotted road routes with distinct route lines
- Clickable photo markers with popup cards
- Zoom-aware marker stacking for photos taken close together
- Optimized WebP route images generated from originals
- Friendly error states, structured logging, and test coverage

## Tech Stack

- Next.js App Router
- React and TypeScript
- Tailwind CSS
- Leaflet / React Leaflet
- shadcn/ui components
- Sharp for image optimization
- Vitest and Playwright for tests

## Getting Started

```cmd
npm install
npm run dev
```

Open `http://localhost:3000` to view the map.

## Useful Commands

```cmd
npm run check
npm run test:e2e
npm run images:optimise
npm run route:generate
```

## Project Notes

- Original photos are kept in `originals/`.
- Optimized web images are served from `public/route-images/`.
- Route geometry is generated into `data/route-data.ts` and `data/route.geojson`.
- Photo marker metadata lives in `data/route-markers.ts`.
