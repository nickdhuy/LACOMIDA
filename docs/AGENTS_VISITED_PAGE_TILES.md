# Agent instructions: Visited page – tile layout with name, street, and rating bars

**Goal:** Redesign each Visited page tile (card) so that: (1) the header row shows only the establishment name, (2) the second row shows only the street name, and (3) each tile has bars on the right representing each rating attribute (Service, Flavor, Speed, Cost), with each bar filled according to the rating value (0–5).

**Scope:** Visited list **cards only** (the card/tile view). Table view and page-level controls (filters, sort, back link, etc.) stay as-is unless they need a small tweak for the new card layout.

**Run order:** One agent can do both structure and styles; if split, do structure first then styles.

---

## Current context

- **VisitCard** in `webapp/src/pages/VisitedListPage/index.tsx`: currently shows name + category in header, full address, date, optional distance, and rating pills (e.g. "Service: 4", "Flavor: 5").
- **Data:** `visit.placeSnapshot.name`, `visit.placeSnapshot.address`, `visit.ratings` (service, flavor, speed, cost, each 0–5). `RATING_DIMENSIONS` and `RATING_LABELS` from `data-layer` define the four attributes.
- **Street name:** We only have `placeSnapshot.address` (full address). There is no separate street field. Derive a short “street” line for the second row, e.g. take the first line of the address or the first comma-separated segment (e.g. "123 Main St" or "Main St"). If the address has no comma, show the whole address. Goal: a single line that reads like a street, not the full address.

---

## Agent 1: Visit card structure and content

**Scope:** `webapp/src/pages/VisitedListPage/index.tsx` – the `VisitCard` component (and any small helper you add).

**Tasks:**

1. **Header row – establishment name only**
   - The first row of each tile should be **only** the establishment name (e.g. `<h2>` or a heading-level element). Remove the category from the header row for this redesign (you can drop it or move it elsewhere if the product owner wants it later; for now, header = name only).

2. **Second row – street name only**
   - Below the name, show a single line that represents the **street name** (or short address line). Derive it from `visit.placeSnapshot.address`:
     - For example: split on the first comma and use the first part (e.g. "123 Main St, Los Angeles" → "123 Main St"), or take the first line if addresses are multi-line. If there’s no comma, show the full address. Keep it to one short line so the tile stays compact.

3. **Rating bars on the right**
   - To the right of the name/street block, add a set of **bars** (one per rating dimension: Service, Flavor, Speed, Cost). Each bar:
     - Represents one attribute (use `RATING_DIMENSIONS` and `RATING_LABELS` from `data-layer` so labels stay consistent).
     - Is **filled** according to the rating value for that attribute: ratings are 0–5, so e.g. 4 means the bar is 4/5 full (80%). Use a visual fill (e.g. a background or inner div) that scales with `visit.ratings[dim] / 5` (or 6 steps 0–5).
   - Layout: the bars sit on the **right** side of the tile. You can do horizontal bars (label left, bar right) or vertical bars; either way, each attribute is clearly one bar whose fill reflects the 0–5 value. Optional: show a small label per bar (e.g. "Service", "Flavor", "Speed", "Cost") so users know which is which; if space is tight, tooltips or a compact legend are fine.

4. **Tile layout**
   - Structure the tile so that:
     - Left: name (row 1), street (row 2).
     - Right: the rating bars (aligned to the right of the tile, vertically centered or aligned to the name/street block).
   - Remove or simplify the old rating pills and the current address/date/distance block as needed so the tile matches the new design (name, street, bars). You can keep date/distance in a subtle line if desired, but the spec is: header = name, second row = street, right = rating bars.

**Do not:** Change the table view, filters, sort, or navigation. Focus on the card/tile markup and content.

**Deliverable:** Each VisitCard has (1) establishment name as the header row, (2) street name on the second row, and (3) rating bars on the right, filled by the 0–5 value for each attribute.

---

## Agent 2: Visit card styles (tile and bars)

**Scope:** `webapp/src/pages/VisitedListPage/VisitedListPage.css` – styles for the visit card and the new bar UI.

**Tasks:**

1. **Tile layout**
   - Style the card so the left block (name + street) and the right block (bars) sit side by side. Use flexbox or grid: e.g. left part flexes and takes available space, right part has fixed or min width for the bars. On very small screens, stack or keep readable (e.g. bars below name/street if needed).

2. **Header and street**
   - First row (name): prominent, single line if possible (truncate with ellipsis if needed). Second row (street): smaller or muted so it reads as secondary. Use existing palette vars (`--text`, `--text-muted`, `--surface`, etc.) so the tile matches the rest of the app.

3. **Rating bars**
   - Each bar has a **track** (full length, e.g. 0–5 scale) and a **fill** that represents the rating value (e.g. width or height as a percentage: `value / 5 * 100%`). Use the app’s accent color for the fill (e.g. `--accent`) and a neutral or subtle color for the unfilled part (e.g. `--border` or `--gray-5`). Bars can be horizontal (fill from left) or vertical (fill from bottom); either is fine as long as the fill clearly matches the 0–5 value.
   - Space the bars (e.g. one row per attribute with a small label, or a row of vertical bars with labels below). Ensure they’re clearly “to the right” of the name/street and aligned with the tile.

4. **Responsiveness**
   - Keep the tile usable on narrow viewports: if horizontal layout doesn’t fit, allow the bars to sit below the name/street or wrap so nothing is cut off.

**Do not:** Change global page layout or table view styles beyond what’s needed for the new card.

**Deliverable:** Visit cards have a clear two-row left (name, street) and rating bars on the right, with each bar filled according to its 0–5 rating value and using the app palette.

---

## Summary: what to tell each agent

**Agent 1 (Visit card structure)**  
“Redesign the Visited page card so each tile has: (1) header row = establishment name only, (2) second row = street name only (derive from the first part of `placeSnapshot.address` before the first comma, or full address if no comma), (3) on the right, one bar per rating attribute (Service, Flavor, Speed, Cost) with each bar filled according to the 0–5 rating value. Use `RATING_DIMENSIONS` and `RATING_LABELS` from data-layer. Remove or simplify the old category-in-header, full address, and rating pills to match this layout. See `docs/AGENTS_VISITED_PAGE_TILES.md` Agent 1.”

**Agent 2 (Visit card styles)**  
“Style the Visited page tiles so the name and street are on the left and the rating bars are on the right. Each bar has a track and a fill that represents the 0–5 value (e.g. fill width or height as value/5). Use the app’s accent color for the fill and keep the layout responsive. See `docs/AGENTS_VISITED_PAGE_TILES.md` Agent 2.”

---

**Note:** One agent can implement both Agent 1 and Agent 2 in a single pass (update `VisitCard` in `index.tsx` and all related styles in `VisitedListPage.css`).
