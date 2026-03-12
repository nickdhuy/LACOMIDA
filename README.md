# LACOMIDA

PWA for tracking and rating food establishment visits: map search (OpenStreetMap + Nominatim), rating page (category, date, 0–5 sliders), and sortable visited list.

## Offline & data

- **After first launch** the app runs from the device. You do **not** need an ongoing connection to your server; the PWA caches the app shell so it loads from cache when offline.
- **Database** is local only (IndexedDB on the device). Nothing is sent to your server. Upload/sync can be added later; see [data-layer/README.md](data-layer/README.md).
- **Map and search** use **OpenStreetMap (Leaflet)** and **Nominatim** over the phone’s network. No API key required; no requests go to your server.

## Structure

- **data-layer**: Types, repository interface, and local IndexedDB implementation. No UI. Consumed by the webapp via the `data-layer` alias.
- **webapp**: React PWA (Vite). Map page, place rating page, visited list. Imports only from `data-layer` for all persistence.

See [docs/AGENT_INTEGRATION.md](docs/AGENT_INTEGRATION.md) for how sub-task agents should plug in (which files to edit, routing contract, and data contract).

## Run locally

1. **Install**
   - From repo root (optional): install both packages.
   - For the webapp only: `cd webapp && npm install`
   - The webapp alias resolves `data-layer` to `../data-layer/src`; Dexie is a dependency of the webapp so the bundle can use the data-layer’s IndexedDB code.

2. **Map and search**
   - No API key needed. The map uses **OpenStreetMap** (Leaflet) and search uses **Nominatim**; both work over the network without any configuration.

3. **Dev**
   - `cd webapp && npm run dev`
   - Open the URL shown (e.g. http://localhost:5173).

4. **Build**
   - `cd webapp && npm run build`
   - Preview: `npm run preview`
   - If the build fails with a `vite-plugin-pwa` / `fs-extra` error (e.g. `Cannot find module './copy-sync'`), try updating `vite-plugin-pwa` and `workbox-build`, or temporarily disable the `VitePWA` plugin in `webapp/vite.config.ts` to confirm the rest of the app builds.

## Routes

- `/` – Map with search; select a place → go to rate.
- `/rate` – Rate the selected place (category, date, sliders); save → redirect to visited list.
- `/visited` – List of visits; sort by date, proximity, or rating; filter by category.
