# Agent instructions: Replace Google Maps with Leaflet + Nominatim (open source)

**Goal:** Remove the Google API key requirement. Use **Leaflet** + **OpenStreetMap** for the map and **Nominatim** for place search. The rest of the app (rating page, visited list, data-layer) is unchanged.

**Run agents in this order:** Agent 1 first, then Agents 2 and 3 (can be parallel), then Agent 4, then Agent 5.

---

## Agent 1: Dependencies and cleanup

**Scope:** Only `webapp/`. Do not change `data-layer/` or any page components yet.

**Tasks:**

1. **Add Leaflet**
   - In `webapp/package.json`, add to `dependencies`: `"leaflet": "^1.9.4"`.
   - In `devDependencies`, add: `"@types/leaflet": "^1.9.8"`.
   - Run `npm install` in `webapp/`.

2. **Remove Google Maps types**
   - In `webapp/package.json`, remove `"@types/google.maps"` from `devDependencies`.

3. **Update env example**
   - Edit `webapp/.env.example`. Remove or replace the Google Maps line with a comment, e.g.:
     ```
     # No API key required. Map uses OpenStreetMap; search uses Nominatim.
     ```

4. **Optional: remove Google-specific PWA cache**
   - In `webapp/vite.config.ts`, inside `workbox.runtimeCaching`, remove the two entries that reference `maps.googleapis.com` and `maps.gstatic.com` (if present). Keep the `fonts.googleapis.com` entry if you use it.

5. **Verify**
   - Run `npm run dev` in `webapp/` and confirm the app still starts (the map will still be Google until Agent 4).

**Do not:** Change MapPage, useGoogleMapsScript, or any hooks/components yet. Only dependencies and config.

---

## Agent 2: Leaflet map component

**Scope:** Create new files in `webapp/src/`. Do not modify MapPage or search yet. You may need to import Leaflet CSS (see below).

**Goal:** A reusable map component that shows an OpenStreetMap map and exposes `panTo(lat, lng)` and `setZoom(zoom)` so the parent can move the map when a place is selected.

**Tasks:**

1. **Create the map component**
   - Create folder `webapp/src/components/` if it does not exist.
   - Create `webapp/src/components/LeafletMap.tsx`.
   - In the component:
     - Use a `useRef<HTMLDivElement>` for the map container.
     - Use `useEffect` to create the map on mount: `L.map(containerRef.current).setView([lat, lng], zoom)`, then add an OSM tile layer:
       - URL: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`
       - Use `L.tileLayer(url, { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map)`.
     - Store the Leaflet map instance in a ref. Use `useImperativeHandle` to expose to the parent: `panTo(lat: number, lng: number)` (call `map.setView([lat, lng], map.getZoom())` or `map.panTo([lat, lng])`) and `setZoom(zoom: number)` (call `map.setZoom(zoom)`).
     - On cleanup (useEffect return), call `map.remove()` to destroy the map.
   - Component props: accept `ref` (forwardRef) and optional `center?: { lat: number; lng: number }`, `zoom?: number`. Default center e.g. `{ lat: 34.0522, lng: -118.2437 }`, default zoom `12`.
   - Import Leaflet CSS at the top of the file: `import 'leaflet/dist/leaflet.css'`.

2. **Export**
   - From `webapp/src/components/LeafletMap.tsx`, export the component with `forwardRef` so the parent can do: `<LeafletMap ref={mapRef} />` and then `mapRef.current?.panTo(lat, lng)` and `mapRef.current?.setZoom(16)`.

3. **Type for the ref**
   - Export a type for the ref, e.g. `export interface LeafletMapHandle { panTo(lat: number, lng: number): void; setZoom(zoom: number): void }`.

**Contract:** The parent will pass a ref and get an object with `panTo(lat, lng)` and `setZoom(zoom)`. The map must render in the div the component renders (full width/height by default; parent can style the wrapper).

**Do not:** Add search, Nominatim, or change MapPage. Only the Leaflet map component.

---

## Agent 3: Nominatim place search (hook + UI)

**Scope:** Create new hook and optionally a small UI component in `webapp/src/`. Do not modify MapPage yet. Use the existing `Place` type from `data-layer`.

**Goal:** Search for places via Nominatim (OpenStreetMap) and return results as `Place[]` so the rest of the app stays unchanged. Enforce Nominatim’s 1 request per second policy.

**Tasks:**

1. **Nominatim API**
   - Endpoint: `GET https://nominatim.openstreetmap.org/search`
   - Query params: `q=<user query>`, `format=json`, `addressdetails=1`, `limit=5`.
   - **Required header:** `User-Agent: LACOMIDA/1.0 (https://github.com/your-repo; food tracker)` or similar. Nominatim blocks requests without a valid User-Agent.
   - Rate limit: **1 request per second.** After each request, wait at least 1000 ms before sending the next (e.g. store lastRequestTime and delay if needed). Also debounce the search input (e.g. 400–500 ms) so we don’t fire on every keystroke.

2. **Map response to Place**
   - Each result: `{ place_id, lat, lon, display_name, name?, address? }`.
   - Build: `Place = { id: \`osm_\${place_id}\`, name: (name || display_name.split(',')[0] || display_name).trim(), address: display_name, lat: parseFloat(lat), lng: parseFloat(lon) }`.
   - The app’s `Place` type is from `data-layer`: `{ id: string; name: string; address: string; lat: number; lng: number }`.

3. **Create hook `useNominatimSearch`**
   - File: `webapp/src/hooks/useNominatimSearch.ts`.
   - State: query string, results (Place[]), loading boolean, error string | null.
   - Debounce: when `query` changes (and has length >= 2), wait e.g. 500 ms then call Nominatim. Respect 1 req/sec (e.g. if last request was < 1s ago, wait the remainder before fetching).
   - Return: `{ query, setQuery, results, loading, error }` and a function `clearResults()` to clear results and optionally reset query.
   - Import `Place` from `data-layer` for the return type.

4. **Optional: dropdown component**
   - Either the hook is enough and MapPage will render the input + dropdown, or you can add a small `PlaceSearchDropdown` component in `webapp/src/components/` that takes `results`, `loading`, `onSelect(place: Place)`, and an input element (or controlled value/onChange). When user clicks a result, call `onSelect(place)` and the parent can clear the search. This is optional; MapPage can render the list itself.

**Contract:** MapPage will call something like: when user selects a place from the list, parent gets a `Place` (id, name, address, lat, lng). Parent will then call `getRepository().getVisitByPlaceId(place.id)` and `navigate('/rate', { state: { place, existingVisit } })`.

**Do not:** Change MapPage, LeafletMap, or data-layer. Only the Nominatim hook (and optional dropdown).

---

## Agent 4: MapPage integration (Leaflet + Nominatim, remove Google)

**Scope:** Only `webapp/src/pages/MapPage/index.tsx`. Optionally remove or deprecate `webapp/src/hooks/useGoogleMapsScript.ts` after integration works.

**Goal:** Use the Leaflet map and Nominatim search instead of Google. Keep the same user flow: user searches → selects a place → map pans to place → navigate to rating page with `place` and `existingVisit`. No Google API key required.

**Tasks:**

1. **Replace map**
   - Remove `useGoogleMapsScript` and all `google.maps` usage.
   - Import the Leaflet map component (and its ref type) from `@/components/LeafletMap`.
   - Use a ref for the map handle: `const mapRef = useRef<LeafletMapHandle | null>(null)`.
   - Render `<LeafletMap ref={mapRef} />` (or with default center/zoom) in the same layout as before (map fills the area below the search bar).
   - Import Leaflet CSS in LeafletMap (already done in Agent 2); no need to import in MapPage unless you use Leaflet elsewhere.

2. **Replace search**
   - Use `useNominatimSearch` (from `@/hooks/useNominatimSearch`) to get `query`, `setQuery`, `results`, `loading`, `error`, and `clearResults`.
   - Render a search input: controlled by `query`, `onChange` calls `setQuery(e.target.value)`. Show a loading indicator when `loading`, and an error message when `error`.
   - Below the input, show a dropdown/list of `results`. Each item shows at least `place.name` and optionally `place.address`. On click, call:
     - `clearResults()` (or setQuery('') and clear results).
     - `getRepository().getVisitByPlaceId(place.id)` to get `existingVisit`.
     - If `mapRef.current` exists, call `mapRef.current.panTo(place.lat, place.lng)` and `mapRef.current.setZoom(16)`.
     - `navigate('/rate', { state: { place, existingVisit: existingVisit ?? undefined } })`.

3. **Remove Google-specific code**
   - Delete or stop importing `useGoogleMapsScript`.
   - Remove all references to `window.google`, `google.maps`, and the Google script loading/error states.
   - Remove the “Set VITE_GOOGLE_MAPS_API_KEY” message; replace with a generic error for search if needed (e.g. “Search failed” from Nominatim error).

4. **Keep**
   - Same layout and styling for the map container and search bar (you can keep the existing inline styles or move to CSS).
   - Same navigation contract: `navigate('/rate', { state: { place, existingVisit } })` so the rating page keeps working.

5. **Verify**
   - Run `npm run dev`. Open Map page: you should see an OSM map and a search bar. Type a place name (e.g. “Starbucks Los Angeles”), wait for results, click a result: map should pan to the place and you should be taken to the rating page with the place and optional existingVisit. Save a visit and confirm it appears on the Visited list.

**Do not:** Change the `Place` type, the rating page, or the visited list. Only MapPage and the removal of the Google script hook.

---

## Agent 5: Final cleanup and documentation

**Scope:** `webapp/` (delete file, ensure no dead refs), `README.md` at repo root, optionally `docs/AGENT_INTEGRATION.md` and `data-layer/src/types.ts` (one comment). Do not change MapPage logic, LeafletMap, or useNominatimSearch.

**Goal:** Remove any remaining Google code, update docs so the next person (or future agents) know the app uses Leaflet + Nominatim and needs no API key.

**Tasks:**

1. **Remove the Google Maps hook**
   - Delete `webapp/src/hooks/useGoogleMapsScript.ts` if it still exists.
   - Search the repo for any remaining imports or references to `useGoogleMapsScript` or `google.maps` and remove them (there should be none after Agent 4; this is a safety pass).

2. **Update root README**
   - In `README.md` at the repo root:
     - In “Offline & data” or “Run locally”, remove or replace the line that says Google Maps API key is required.
     - Add a short note that the map uses **OpenStreetMap (Leaflet)** and search uses **Nominatim**; no API key is required.
     - Keep the rest of the run instructions (npm install, npm run dev, etc.).

3. **Optional: update agent integration doc**
   - In `docs/AGENT_INTEGRATION.md`, if there is a “Map + search” or “Environment” section that mentions Google or `VITE_GOOGLE_MAPS_API_KEY`, update it to say the map uses Leaflet + OSM and search uses Nominatim; no API key needed.

4. **Optional: data-layer comment**
   - In `data-layer/src/types.ts`, the comment above the `Place` interface says “Place from Google Places”. Change it to something like: “Place from map search (e.g. Nominatim/OSM). id is a string (e.g. osm_123).”

5. **Verify**
   - Run `npm run dev` and a quick smoke test: map loads, search returns results, select place → rate page. Confirm there are no console errors or broken imports.

**Do not:** Change behavior of MapPage, LeafletMap, or useNominatimSearch. Only delete dead code and update documentation/comments.

---

## Summary for you (user)

- **Agent 1:** Dependencies + env + optional PWA cache cleanup.
- **Agent 2:** New `LeafletMap` component (Leaflet + OSM tiles, expose `panTo` / `setZoom`).
- **Agent 3:** New `useNominatimSearch` hook (debounce, 1 req/s, map to `Place[]`).
- **Agent 4:** MapPage uses LeafletMap + Nominatim search and removes all Google code.
- **Agent 5:** Delete `useGoogleMapsScript`, update README and docs, optional types comment; verify no dead refs.

After all five are done, the app runs with no Google API key; map and search use open-source (OSM + Nominatim) and the phone’s network only. Docs and codebase are consistent.
