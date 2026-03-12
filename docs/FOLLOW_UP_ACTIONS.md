# LACOMIDA – Follow-up actions (from planner)

Derived from [the MVP PWA plan](../../.cursor/plans/lacomida_mvp_pwa_2b825808.plan.md) and current repo state. Implementation order 1–5 is **done**; below are next steps and later scope.

---

## Immediate / fix

| # | Action | Source | Notes |
|---|--------|--------|------|
| 1 | **Fix PWA production build** | Build currently fails | `npm run build` fails with `vite-plugin-pwa` / `fs-extra` (`Cannot find module './copy-sync'`). Options: update `vite-plugin-pwa` and `workbox-build` (or their deps), or temporarily disable `VitePWA` in `webapp/vite.config.ts` to unblock builds. See README. |
| 2 | **Restrict Google API key in production** | Plan: “restrict it in production” | In Google Cloud Console, restrict the key by HTTP referrer (and/or bundle ID for native) so it can’t be abused from other domains. |

---

## Polish / MVP completeness

| # | Action | Source | Notes |
|---|--------|--------|------|
| 3 | **Offline behavior** | Plan: “app works offline for the list (map may require network)” | Confirm Workbox caches `index.html` and assets; list page works from cache when offline; map can show a friendly “offline” message when no network. |
| 4 | **“Already rated” UX (optional)** | Plan: `getVisitByPlaceId` “optional, for ‘already rated’ UX” | On Map or before Rating: call `getRepository().getVisitByPlaceId(placeId)` and show “You already rated this place” with link to edit or view in list. |
| 5 | **PWA icons** | Plan: installable on iPhone | Ensure `icon-192.png` and `icon-512.png` exist under `webapp/public/` (or paths in `vite.config.ts` manifest) so “Add to Home Screen” works and icons show correctly. |

---

## Later (out of MVP scope per plan)

| # | Action | Source | Notes |
|---|--------|--------|------|
| 6 | **Auth** | Plan: “Out for later” | Add auth when moving to a cloud backend so visits are per-user. |
| 7 | **Sync across devices** | Plan: “Out for later” | After adding an API adapter, sync IndexedDB (or replace it) with a backend so visits are available on all devices. |
| 8 | **Cloud backend / API adapter** | Plan: “Making it easy to add a cloud backend later” | Add `data-layer/api-adapter.ts` (or similar) implementing `VisitRepository` against Supabase/Firebase/custom API. In `data-layer/index.ts`, switch `getRepository()` to return the API adapter instead of the local one. No change to webapp types or method names. |
| 9 | **Polish** | Plan: “animations, better map UX” | Improve transitions, loading states, and map interactions (e.g. markers for visited places, better search UX). |
| 10 | **More rating dimensions** | Plan: “add more keys to `ratings` and slider config when ready” | In `data-layer/src/types.ts` only: extend `RatingDimension`, `RATING_LABELS`, `RATING_DIMENSIONS`, `DEFAULT_RATINGS`. Existing rating form and list already use these. |

---

## Optional / docs

| # | Action | Source | Notes |
|---|--------|--------|------|
| 11 | **Contract file** | Plan: “Define the repository interface in a tiny `contract` file” | Optional: add `data-layer/src/contract.ts` (or similar) with only the repository interface so local and future API implementations can be type-checked against one contract. |
| 12 | **Env setup doc** | Plan: “docs/ … env setup (e.g. Google API key)” | Optional: short `docs/ENV_SETUP.md` with steps to create and restrict the Google API key (already summarized in README and `.env.example`). |

---

## Summary checklist

- [ ] Fix PWA build (vite-plugin-pwa / fs-extra).
- [ ] Restrict Google API key in production.
- [ ] Verify offline: list works from cache; map handles no-network.
- [ ] (Optional) “Already rated” using `getVisitByPlaceId`.
- [ ] Ensure PWA icons exist and manifest paths are correct.
- [ ] Later: auth, sync, API adapter, polish, more rating dimensions.
- [ ] Optional: contract file, env setup doc.
