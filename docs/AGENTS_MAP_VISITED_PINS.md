# Agent instructions: Visited-location pins on the map

**Goal:** When a location has been visited (tagged/rated), show a pin on the map page. The pin is clickable and opens a small window (Leaflet popup) that shows the establishment name and a summary of the previous rating.

**Run order:** Agent 1 first (LeafletMap supports markers + popups), then Agent 2 (MapPage loads visits and passes pins to the map).

---

## Current context

- **Data:** `getRepository().getVisits()` returns `Visit[]`. Each `Visit` has `placeSnapshot: { name, address, lat, lng }`, `category`, `dateVisited`, and `ratings` (service, flavor, speed, cost 0–5). See `data-layer/src/types.ts`.
- **Map:** `LeafletMap` in `webapp/src/components/LeafletMap.tsx` currently has no markers; it only shows the tile layer and exposes `panTo` / `setZoom`.
- **Map page:** `MapPage` does not load visits or pass any marker data to the map.

---

## Agent 1: LeafletMap – markers and popups

**Scope:** `webapp/src/components/LeafletMap.tsx` only.

**Tasks:**

1. **Support a list of markers**
   - Add an optional prop, e.g. `markers?: Array<{ lat: number; lng: number; name: string; summary: string }>`.
   - `summary` is a preformatted string (e.g. "Coffee shop · 4.2/5" or "Service 4, Flavor 5, Speed 3, Cost 2") that the map will show in the popup; the Map page (Agent 2) will build this string.

2. **Render markers with popups**
   - When `markers` is defined and non-empty, add a Leaflet marker for each item at `[lat, lng]`.
   - Use `L.marker([lat, lng]).bindPopup(...)` so that clicking the pin opens a popup.
   - Popup content: show **name** and **summary** (e.g. two lines: name as heading or bold, then summary). Use safe HTML or Leaflet’s `setContent` with a small HTML snippet (escape name/summary to avoid XSS) or plain text. Prefer a small, readable layout (e.g. name on first line, summary on second).
   - If `markers` is empty or undefined, show no pins (no need to clear a layer if you never added one).

3. **Marker layer lifecycle**
   - Keep markers in a Leaflet `LayerGroup` (or similar) so you can clear and re-add when `markers` changes. In a `useEffect` that depends on `markers`, clear existing marker layer and add new markers from the current `markers` prop. Add the layer to the map instance (the map is created in the existing `useEffect`; you may need to store the layer in a ref and update it when `markers` changes, or add a second `useEffect` that runs after the map exists).
   - Ensure the map ref is stable (map is created once on mount). When `markers` changes, remove the previous marker layer from the map and add a new one with the new markers.

4. **Leaflet default icon (React)**
   - In React, Leaflet’s default marker icon often breaks (wrong path). Fix it by setting the default icon, e.g.:
     ```ts
     import iconUrl from 'leaflet/dist/images/marker-icon.png'
     import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
     import shadowUrl from 'leaflet/dist/images/marker-shadow.png'
     import L from 'leaflet'
     delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
     L.Icon.Default.mergeOptions({ iconUrl, iconRetinaUrl, shadowUrl })
     ```
     Or use a single icon URL from a CDN. Do this once when the component or map initializes so marker icons render correctly.

5. **Do not**
   - Change the existing `panTo` / `setZoom` ref API or the tile layer.
   - Fetch visits or compute rating summary in the map component; that belongs in MapPage.

**Deliverable:** `LeafletMap` accepts `markers={[{ lat, lng, name, summary }, ...]}` and displays a pin at each point; clicking a pin opens a popup with the name and summary.

---

## Agent 2: MapPage – load visits and pass pins to the map

**Scope:** `webapp/src/pages/MapPage/index.tsx` (and optionally a small helper or constant for formatting). Use types from `data-layer` (`Visit`, `RATING_LABELS`, `RATING_DIMENSIONS`, etc.).

**Tasks:**

1. **Load visits on the map page**
   - When MapPage mounts, call `getRepository().getVisits()` and store the result in state (e.g. `visits`, `setVisits`).
   - Optionally refetch when the user returns to the page (e.g. `visibilitychange` or when the route is `/`), so that after rating a new place, the new pin appears without a full reload.

2. **One pin per visited place**
   - From the visits list, build a list of “pin” items for the map. If the same place was visited more than once (same `placeId`), show **one pin per place** and use the **most recent** visit (by `dateVisited`) for that place’s name and rating summary. So: group by `placeId`, take the latest visit per place, then build one marker per group.

3. **Rating summary string**
   - For each pin, build a short `summary` string that summarizes the rating. Examples (pick one consistent approach):
     - **Option A:** Category + average, e.g. `"Coffee shop · 4.2/5"` (average of the four 0–5 ratings, one decimal).
     - **Option B:** Category + date, e.g. `"Coffee shop · Jan 15, 2025"`.
     - **Option C:** One line with all dimensions, e.g. `"Service 4, Flavor 5, Speed 3, Cost 2"`.
   - Use the app’s existing `RATING_LABELS` and category labels from `data-layer` so wording is consistent with the Visited list. Prefer a compact summary that fits in a small popup.

4. **Pass markers to LeafletMap**
   - Map each “pin” (unique place, latest visit) to `{ lat, lng, name, summary }`:
     - `lat` / `lng` from `placeSnapshot.lat` / `placeSnapshot.lng`
     - `name` from `placeSnapshot.name`
     - `summary` from the step above
   - Pass this array to `LeafletMap` as the `markers` prop, e.g. `<LeafletMap ref={mapRef} markers={markers} />`.

5. **Do not**
   - Add marker logic inside `LeafletMap` (that’s Agent 1).
   - Change search or navigation behavior.

**Deliverable:** Map page loads visits, deduplicates by place (latest visit per place), builds a rating summary per pin, and passes `markers` to `LeafletMap` so visited locations appear as clickable pins with name + rating summary in the popup.

---

## Summary: what to tell each agent

**Agent 1 (Leaflet map component)**  
“Add support for visited-location pins and popups. In `LeafletMap`, add an optional prop `markers` (array of `{ lat, lng, name, summary }`). For each item, add a Leaflet marker at that position; clicking the pin should open a popup showing the name and summary. Use a layer group so markers update when the prop changes. Fix Leaflet’s default marker icon so it works in React. See `docs/AGENTS_MAP_VISITED_PINS.md` Agent 1.”

**Agent 2 (Map page)**  
“On the map page, load visits with `getRepository().getVisits()`. Build one pin per visited place (if the same place was visited multiple times, use the latest visit). For each pin, compute a short rating summary (e.g. category + average score, or category + date, or the four rating dimensions in one line). Pass an array of `{ lat, lng, name, summary }` to `LeafletMap` as the `markers` prop so visited locations show as clickable pins with a popup that shows the establishment name and rating summary. Optionally refetch visits when the user returns to the map so new ratings show new pins. See `docs/AGENTS_MAP_VISITED_PINS.md` Agent 2.”
