# Route Photo Map Setup

This document bootstraps a Next.js web application that displays a scrollable map route from Inverness Train Station to Shieldaig, Scotland. The route should include clickable photo markers that open optimized images from points along the journey.

The map provider choice for this setup is OpenStreetMap, using a client-side Leaflet map and a static route file so the deployed app does not depend on a live routing API for normal page loads.

Route reference: [Google Maps route](https://maps.app.goo.gl/v9h2DkdcXt3KspJc6)

## 1. Project Goals

- Build a Vercel-hosted Next.js application using the App Router.
- Use TypeScript, React components, Tailwind CSS, ESLint, and shadcn/ui.
- Do not use a `src` directory.
- Display a scrollable, zoomable OpenStreetMap-based map.
- Draw the road route from Inverness Train Station to Shieldaig.
- Add clickable markers at selected latitude/longitude points.
- Show an optimized route photograph when each marker is clicked.
- Keep original JPG images in `originals/` and serve optimized derivatives from `public/route-images/`.
- Include friendly error states, useful logging, and appropriate tests.
- Initialize the project as its own git repository.

## 2. Prerequisites

Install these tools before bootstrapping:

- Node.js LTS
- npm, pnpm, or another preferred package manager
- Git
- A code editor
- Vercel account and Vercel CLI, optional for local deployment checks

Recommended package manager for the examples below: `npm`. Run terminal commands in Windows Command Prompt (`cmd.exe`). If you prefer `pnpm`, replace `npm` and `npx` commands with the equivalent `pnpm` commands.

## 3. Create The Next.js App

From the intended project root, create the application:

```cmd
npx create-next-app@latest .
```

Use these prompt answers:

- TypeScript: `Yes`
- ESLint: `Yes`
- Tailwind CSS: `Yes`
- `src/` directory: `No`
- App Router: `Yes`
- Turbopack: `Yes`
- Import alias: `@/*`

If using non-interactive flags, still verify that no `src` directory was created:

```cmd
npx create-next-app@latest . --typescript --tailwind --eslint --app --import-alias "@/*"
```

Expected top-level structure after creation:

```text
app/
public/
package.json
next.config.ts
tsconfig.json
eslint.config.mjs
postcss.config.mjs
app/globals.css
app/layout.tsx
app/page.tsx
```

Initialize git after the app has been created:

```cmd
git init
git add .
git commit -m "Initial Next.js app"
```

## 4. Install UI And Map Dependencies

Initialize shadcn/ui:

```cmd
npx shadcn@latest init
```

Recommended prompt choices:

- Style: `New York`
- Base color: `Neutral`
- CSS variables: `Yes`
- Components path: `components`
- Utilities path: `lib/utils`
- Global CSS path: `app/globals.css`

Add starter components:

```cmd
npx shadcn@latest add button card dialog alert badge skeleton sonner
```

Install map, validation, image, and test dependencies:

```cmd
npm install leaflet react-leaflet zod lucide-react
npm install -D @types/leaflet sharp vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event playwright
```

Install Playwright browsers:

```cmd
npx playwright install
```

## 5. Recommended Project Structure

Keep the app directory-based and avoid `src/`:

```text
app/
  error.tsx
  global-error.tsx
  globals.css
  layout.tsx
  loading.tsx
  page.tsx
components/
  map/
    route-map.tsx
    route-marker-popup.tsx
    route-map-error.tsx
    route-map-loading.tsx
  ui/
data/
  route-markers.ts
  route.geojson
lib/
  logger.ts
  route-schema.ts
  image-manifest.ts
scripts/
  optimise-images.mjs
  generate-route-geojson.mjs
originals/
  .gitkeep
public/
  route-images/
tests/
  route-markers.test.ts
  route-map.test.tsx
e2e/
  route-map.spec.ts
```

Important conventions:

- `originals/` contains full-size source JPG files.
- `public/route-images/` contains optimized WebP or AVIF files used by the app.
- `data/route-markers.ts` contains marker metadata and image references.
- `data/route.geojson` contains the route line drawn on the map.
- Map components that depend on `window` must be client components.

## 6. Route Definition

The target journey is:

- Inverness Train Station, Academy St, Inverness IV1 1DA
- Drive along A835, A832, and A896
- Head towards Strothers Ln; continue to follow B865
- At the roundabout, take the 4th exit onto A82
- At the roundabout, take the 2nd exit onto Longman Rd/A82
- At Longman Roundabout, take the 1st exit onto A9
- At Tore Roundabout, take the 2nd exit onto A835
- At Maryburgh Roundabout, take the 2nd exit and stay on A835
- Turn left onto A832
- At Achnasheen Roundabout, take the 2nd exit and stay on A832
- Turn left onto A896
- Finish at Shieldaig, Strathcarron

Use these approximate route anchor points when generating or checking route data:

```ts
export const routeWaypoints = [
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

export const raigmoreToWeemWaypoints = [
  { name: "Raigmore Hospital", lat: 57.4736, lng: -4.193 },
  { name: "Dalnacardoch A9 minor road turnoff", lat: 56.80649, lng: -4.09524 },
  { name: "Trinafour", lat: 56.75576, lng: -4.08873 },
  { name: "Bohespic Road", lat: 56.726825127171, lng: -4.0689154734706 },
  { name: "Tummel Bridge", lat: 56.70795, lng: -4.02319 },
  { name: "Weem", lat: 56.62571, lng: -3.88755 },
];

export const weemToRaigmoreReturnWaypoints = [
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
];
```

Generate `data/route.geojson` once during setup, review it visually, then commit it. Do not call a public route API from the browser on every page load. A static route file makes the app faster, more reliable, and easier to deploy on Vercel.

Acceptable route generation options:

- Use OSRM once in `scripts/generate-route-geojson.mjs`, then save the resulting GeoJSON.
- Use GraphHopper, OpenRouteService, or another routing provider if you have an API key.
- Manually trace and export a GeoJSON route in a mapping tool if the generated route does not match the desired roads.

For production, prefer committed static GeoJSON unless the route needs to be editable by users.

## 7. Photo Marker Data

Each marker should have a known latitude and longitude. Store marker definitions in `data/route-markers.ts`:

```ts
export type RouteMarker = {
  id: string;
  title: string;
  description: string;
  lat: number;
  lng: number;
  image: {
    src: string;
    width: number;
    height: number;
    alt: string;
  };
  takenAt?: string;
  credit?: string;
};
```

Example marker:

```ts
export const routeMarkers: RouteMarker[] = [
  {
    id: "achnasheen-view",
    title: "Achnasheen View",
    description: "A stop along the A832 before heading west.",
    lat: 57.5807,
    lng: -5.0722,
    image: {
      src: "/route-images/achnasheen-view-960.webp",
      width: 960,
      height: 640,
      alt: "Landscape view near Achnasheen on the route to Shieldaig",
    },
  },
];
```

Validation rules:

- `id` must be unique and URL-safe.
- `lat` must be between `-90` and `90`.
- `lng` must be between `-180` and `180`.
- `image.src` must point to a file under `/route-images/`.
- `image.alt` must describe the photograph for screen readers.
- Missing or invalid marker data should fail tests and produce a clear development log.

## 8. Image Optimization Workflow

Keep original JPG files in:

```text
originals/
```

Write optimized web images to:

```text
public/route-images/
```

Use `sharp` in `scripts/optimise-images.mjs` to create web-sized images. Recommended outputs:

- Popup image: 960px wide WebP, quality 78-82
- Optional thumbnail: 320px wide WebP, quality 72-78
- Optional AVIF version if visual quality and browser support are acceptable

Recommended script behavior:

- Read `.jpg`, `.jpeg`, `.JPG`, and `.JPEG` files from `originals/`.
- Normalize output file names to lowercase kebab-case.
- Auto-rotate based on EXIF metadata.
- Resize without enlarging smaller images.
- Strip unnecessary metadata.
- Emit a JSON manifest if helpful, for example `data/image-manifest.ts`.
- Log each processed image with source file, output file, dimensions, and size reduction.
- Exit with a non-zero code if `originals/` is missing or an image cannot be processed.

Add scripts to `package.json`:

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "test": "vitest",
    "test:watch": "vitest --watch",
    "test:e2e": "playwright test",
    "images:optimise": "node scripts/optimise-images.mjs"
  }
}
```

Run image optimization before building:

```cmd
npm run images:optimise
npm run build
```

## 9. Map Implementation Notes

Leaflet and React Leaflet must run on the client. Use a small server-rendered page that dynamically loads the map component.

Recommended pattern:

- `app/page.tsx` renders the page shell, title, description, and a dynamic map wrapper.
- `components/map/route-map.tsx` starts with `"use client"`.
- Import Leaflet CSS from `app/layout.tsx` or `app/globals.css`.
- Use `MapContainer`, `TileLayer`, `Polyline` or `GeoJSON`, `Marker`, and `Popup`.
- Use the route bounds to fit the map to the full Inverness-to-Shieldaig route.
- Use shadcn/ui cards, alerts, skeletons, and dialogs for surrounding UI and error states.

OpenStreetMap tile attribution is required. Include visible attribution similar to:

```tsx
attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
```

Use a tile URL such as:

```tsx
url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
```

For heavier traffic, switch to a dedicated tile provider that permits the expected usage. Do not exceed OpenStreetMap public tile usage expectations.

## 10. Friendly Error Handling

Add app-level error boundaries:

- `app/error.tsx` for recoverable route errors.
- `app/global-error.tsx` for unexpected root-level failures.
- `app/loading.tsx` for the initial page loading state.

User-facing messages should be specific and helpful:

- Map failed to load: suggest checking the network connection and refreshing.
- Route file missing: explain that route data could not be loaded and ask the maintainer to regenerate `data/route.geojson`.
- Image missing: show the marker text and a placeholder instead of a broken image.
- Invalid marker data: show a friendly fallback in production and detailed logs in development.
- Tile provider unavailable: keep the page usable and explain that the map background is temporarily unavailable.

Avoid exposing stack traces, API keys, local paths, or raw provider responses to users.

## 11. Logging Strategy

Create `lib/logger.ts` with small wrappers around `console.info`, `console.warn`, and `console.error`. Include structured context objects so logs are searchable:

```ts
logger.info("route.loaded", { markerCount, coordinateCount });
logger.warn("image.missing", { markerId, src });
logger.error("map.render_failed", { error });
```

Logging requirements:

- Log route load success with route coordinate count.
- Log marker validation success and failures.
- Log each image optimization result in the build script.
- Log map initialization and bounds fitting in development.
- Log popup open events in development to help verify marker behavior.
- Log production errors without leaking secrets or personally identifying data.

Use detailed logs while developing, but keep production logging intentional. Excessive client logs can make real problems harder to see.

## 12. Testing Strategy

Use Vitest and Testing Library for unit and component tests:

- Validate every route marker against a Zod schema.
- Assert marker IDs are unique.
- Assert image paths start with `/route-images/`.
- Assert alt text is present.
- Test the popup component renders title, description, and image.
- Test error components render friendly guidance.

Use Playwright for browser behavior:

- The page loads without console errors.
- The map container is visible.
- The route line layer is rendered.
- At least one marker is visible.
- Clicking a marker opens the expected popup.
- Missing image fallback can be displayed in a controlled test fixture.

Recommended scripts:

```json
{
  "scripts": {
    "test": "vitest",
    "test:e2e": "playwright test",
    "check": "npm run lint && npm run test && npm run build"
  }
}
```

Run before each commit:

```cmd
npm run check
npm run test:e2e
```

## 13. Accessibility Requirements

- Provide meaningful `alt` text for every route photo.
- Ensure popups can be reached and dismissed by keyboard where possible.
- Do not rely on the map alone to communicate the route; include a short text summary on the page.
- Use sufficient contrast for controls and route information.
- Keep marker popup content concise on small screens.
- Add visible loading and error states for assistive technology users.

## 14. Vercel Deployment

The app should deploy cleanly to Vercel with the standard Next.js preset.

Deployment checklist:

- Commit `data/route.geojson`.
- Commit optimized images under `public/route-images/`.
- Do not commit large unnecessary source images if they exceed repository size expectations. If originals are needed in git, consider Git LFS.
- Run `npm run check`.
- Run `npm run test:e2e` locally.
- Push the git repository to GitHub, GitLab, or Bitbucket.
- Import the repository into Vercel.
- Confirm the production page loads the map, route, and marker popups.

Environment variables are not required for the static OpenStreetMap approach. If a paid route, tile, analytics, or error reporting provider is added later, store keys in Vercel environment variables and never expose server-only secrets to client components.

## 15. Acceptance Criteria

The bootstrap is complete when:

- The project uses Next.js App Router without a `src` directory.
- Tailwind CSS, ESLint, TypeScript, and shadcn/ui are configured.
- The page displays a scrollable OpenStreetMap route from Inverness to Shieldaig.
- The route follows the intended A835, A832, and A896 journey as closely as the chosen route data allows.
- Clickable markers appear at configured latitude/longitude points.
- Marker popups display optimized web images with descriptive alt text.
- Original JPG files remain in `originals/`.
- Optimized images are served from `public/route-images/`.
- Friendly error messages appear for map, route, image, and unexpected app failures.
- Development and production logging are useful and do not leak sensitive data.
- Unit, component, and end-to-end tests cover the critical route/photo behavior.
- The app builds successfully and can be deployed to Vercel.

## 16. Initial Build Checklist

Run this sequence after implementation:

```cmd
npm install
npm run images:optimise
npm run lint
npm run test
npm run build
npm run test:e2e
git status
```

Make the first implementation commit only after the checks pass:

```cmd
git add .
git commit -m "Build Inverness to Shieldaig route photo map"
```
