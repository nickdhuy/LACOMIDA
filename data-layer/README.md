# LACOMIDA data-layer

Types, repository contract, and **local-only** storage (IndexedDB via Dexie). No server required for the app to run.

## Data is local

- All visits and ratings are stored in the device’s **IndexedDB** (browser).
- The app does **not** send data to your server. It works fully on the device after the app is loaded.
- Map and search use the **device’s network** (Google Maps/Places API only).

## Upload / sync later

To add cloud backup or sync later:

1. Implement the same `VisitRepository` interface (see `repository.ts`) that talks to your backend (e.g. REST or Supabase).
2. In `index.ts`, switch `getRepository()` to return that implementation instead of `createLocalRepository()`, or add a “sync” layer that reads/writes local first and uploads in the background.

The current design keeps the app working without any server; upload is an optional addition.
