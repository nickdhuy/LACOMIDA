# LACOMIDA – Agent integration guide

This doc tells sub-task agents exactly which folders and files to touch so their work plugs in without breaking others.

---

## Repository layout

```
LACOMIDA/
  data-layer/          # Types, repository contract, local storage (IndexedDB)
  webapp/              # PWA: React app, map, rating form, visited list
  docs/                # This file, README, env setup
```

- **data-layer**: No UI. Exports types and `getRepository()`. The webapp imports only from the alias `data-layer` (resolved to `../data-layer/src` in Vite and tsconfig).
- **webapp**: All UI and routing. Depends on `data-layer` via the alias; do not add direct IndexedDB or API calls in the webapp.

---

## Contract: data-layer

- **Entry**: Import from `data-layer` in the webapp (e.g. `import { getRepository, type Visit } from 'data-layer'`).
- **Types**: `Place`, `Visit`, `PlaceSnapshot`, `Category`, `Ratings`, `RatingDimension`, `RatingValue`.
- **Constants**: `RATING_LABELS`, `RATING_DIMENSIONS`, `DEFAULT_RATINGS`, `CATEGORY_LABELS`, `CATEGORIES`, `placeToSnapshot`.
- **API**: `getRepository()` returns `VisitRepository` with:
  - `saveVisit(visit: Visit): Promise<void>`
  - `getVisits(): Promise<Visit[]>`
  - `getVisitByPlaceId(placeId: string): Promise<Visit | null>`
  - `getPlaceById(placeId: string): Promise<Place | null>`

To add a new rating dimension (e.g. "ambiance"): only change [data-layer/src/types.ts](../data-layer/src/types.ts): add to `RatingDimension`, `RATING_LABELS`, `RATING_DIMENSIONS`, and `DEFAULT_RATINGS`. The UI uses `RATING_DIMENSIONS` and `RATING_LABELS`, so no webapp changes needed for the list/rating form beyond existing usage.

---

## Which agent edits what

| Area | Folder | Files | Responsibility |
|------|--------|--------|----------------|
| **Data layer** | `data-layer/` | `src/types.ts`, `src/repository.ts`, `src/local-storage.ts`, `src/index.ts` | Types, repository interface, IndexedDB implementation. Do not add UI or HTTP here. |
| **Map + search** | `webapp/src/pages/MapPage/` | `index.tsx` | Leaflet map (OSM tiles) and Nominatim search. On place select: call `getRepository().getVisitByPlaceId(placeId)`, then `navigate('/rate', { state: { place, existingVisit } })` with `Place` and optional `existingVisit` (Visit \| null) from data-layer. Clear search input after select. |
| **Rating form** | `webapp/src/pages/PlaceRatingPage/` | `index.tsx` | Category, date visited, 0–5 sliders. Read `place` from `location.state`. Call `getRepository().saveVisit(visit)` then redirect (e.g. to `/visited`). |
| **Visited list** | `webapp/src/pages/VisitedListPage/` | `index.tsx`, `VisitedListPage.css` | Load `getRepository().getVisits()`. Sort by date, proximity, or rating dimensions. Filter by category. Use `RATING_DIMENSIONS` / `CATEGORY_LABELS` from data-layer. |
| **Shared UI / hooks** | `webapp/src/` | `hooks/`, `components/`, `utils/` | e.g. `useGeolocation`, `useNominatimSearch`, `haversine`, `LeafletMap`. New shared hooks/utils go here so any page can use them. |
| **App shell** | `webapp/src/` | `App.tsx`, `main.tsx`, `index.css` | Routes and nav. New top-level routes: add in `App.tsx` and keep nav in sync. |

---

## Routing contract

- **Map**: `/` → `MapPage`
- **Rate a visit**: `/rate` → `PlaceRatingPage` (expects `location.state.place` from Map)
- **Visited list**: `/visited` → `VisitedListPage`

Nav is hidden on `/rate` so the rating page can use full screen; Map and Visited are in the main nav.

---

## Environment

- **Map and search**: No API key required. The map uses **Leaflet + OpenStreetMap**; search uses **Nominatim**. Both work over the network. See `webapp/.env.example` if present for optional notes.

---

## Adding a new page or feature

1. **New page**: Add a folder under `webapp/src/pages/YourPage/` with `index.tsx` (and optional CSS). In [webapp/src/App.tsx](../webapp/src/App.tsx): add `<Route path="/your-path" element={<YourPage />} />` and, if it should appear in the nav, a `NavLink` in the same file.
2. **New rating dimension**: Edit only [data-layer/src/types.ts](../data-layer/src/types.ts) as above; existing rating form and list already iterate over `RATING_DIMENSIONS`.
3. **New category**: Same file: extend `Category` union and `CATEGORY_LABELS` / `CATEGORIES`.

---

## Plug-and-play checklist for sub-agents

- [ ] Use only `getRepository()` and types/constants from `data-layer`; no direct DB or API in the webapp.
- [ ] Map agent: pass full `Place` and optional `existingVisit` in `navigate('/rate', { state: { place, existingVisit } })`; clear search input after select.
- [ ] Rating agent: read `place` from `location.state`, build `Visit` with `placeToSnapshot(place)`, then `getRepository().saveVisit(visit)`.
- [ ] List agent: use `getRepository().getVisits()` and sort/filter in the UI; use `RATING_DIMENSIONS` and `CATEGORY_LABELS` for labels.
- [ ] Do not change the repository interface or the shape of `Visit`/`Place` without updating both data-layer and all webapp code that uses them.
