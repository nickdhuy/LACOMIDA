# Agent instructions: Apply Radix-style palette to LACOMIDA UX

**Goal:** Update all UX elements (global styles, Map page, Rating page, Visited list) to use the Radix palette extracted from the provided SVG. The palette has a dark gray background, a warm amber/orange accent scale, a neutral gray scale, and optional blue/alpha tints.

**Run order:** Agent 1 first (palette source of truth), then Agents 2–4 in any order or parallel.

---

## Palette reference (from SVG)

Use these values. Semantic names are suggested; agents can reference this list.

**Background**
- App background: `#464444`

**Gray scale (neutral – text, surfaces, borders)**  
Row 3 in SVG, left to right:
- `#434448` (darkest)
- `#47484c`
- `#4c4e51`
- `#4f5154`
- `#525357`
- `#57585c`
- `#606165`
- `#747679`
- `#7c7d81`
- `#848589`
- `#b7b9bd`
- `#ecedf0` (lightest)

**Amber/orange scale (accent – buttons, links, highlights)**  
Row 1 in SVG, left to right:
- `#484440`, `#4c4540`, `#5b4b3e`, `#684c35`, `#715036`, `#7b583c`, `#8b6443`, `#a6744a`, `#e68f3d`, `#da842f`, `#fab173`, `#fbdfc9`

**Orange with alpha (overlays / subtle emphasis)**  
Row 2 – use where you need translucent orange (e.g. hover):  
`#f0440003`, `#f0610009`, `#ff82101d`, `#ff70002f`, `#fc77093c`, `#fd89294a`, `#fd994260`, `#ffa04f85`, `#ff9b3cdd`, `#ff942acc`, `#feb374f9`, `#ffe2ccfa`

**Blue with alpha (optional – links or secondary)**  
Row 4 – e.g. `#f4f9ffa5`, `#fbfcffeb` for very subtle blue surfaces if needed.

---

## Agent 1: Define the palette (CSS variables)

**Scope:** Create one source of truth for the palette. Only add/update CSS variables; do not change component layout or behavior.

**Tasks:**

1. **Create a palette file**
   - Create `webapp/src/styles/radix-palette.css` (or add a clearly marked block to `webapp/src/index.css`).
   - Define `:root` variables for:
     - **Background:** e.g. `--app-bg: #464444;`
     - **Gray scale:** e.g. `--gray-1` through `--gray-12` using the 12 gray hex values above (in order from darkest to lightest). Optionally add semantic aliases: `--surface: var(--gray-3);` or similar, `--text: var(--gray-12);`, `--text-muted: var(--gray-8);`, `--border: var(--gray-5);`.
     - **Accent (amber/orange):** e.g. `--amber-1` through `--amber-12` using the 12 amber hex values. Add semantic: `--accent: #e68f3d;` (or `var(--amber-9)`), `--accent-soft: #fab173;`, `--accent-pale: #fbdfc9;` for buttons and highlights.
     - **Optional:** 1–2 orange-alpha and blue-alpha values for overlays, e.g. `--overlay-orange: #ff9b3cdd;`, `--overlay-blue: #f4f9ffa5;` if you use them later.

2. **Import the palette**
   - In `webapp/src/index.css`, at the top, add `@import './styles/radix-palette.css';` (or ensure the block is in `index.css`). Ensure this loads before any rules that use the variables.

3. **Do not**
   - Change existing component class names or DOM structure. Only add variables; other agents will swap current color values for these variables.

**Deliverable:** Any UI that uses `var(--app-bg)`, `var(--surface)`, `var(--text)`, `var(--text-muted)`, `var(--accent)`, etc. will pick up the Radix palette once the rest of the app is wired to these names.

---

## Agent 2: Global styles and nav

**Scope:** `webapp/src/index.css` only (and the palette file only if Agent 1 inlined the palette there). Do not change `App.tsx` layout or component files.

**Tasks:**

1. **Switch global tokens to the new palette**
   - Replace current `--bg`, `--surface`, `--accent`, `--text`, `--text-muted`, `--radius`, `--nav-height` (or equivalent) so they use the Radix palette variables from Agent 1.
   - Map roughly: app background → `--app-bg`, cards/panels → `--surface` (a mid gray), primary buttons/links → `--accent` (e.g. amber-9), text → `--text` (light gray), secondary text → `--text-muted` (e.g. gray-8). Keep `--radius` and `--nav-height` as-is unless you want to tweak for the new look.

2. **Nav bar**
   - Ensure the main nav (`.main-nav`, `.nav-link`, `.nav-link.active`) uses the new `--surface`, `--text`, `--text-muted`, and `--accent` so it matches the palette.

3. **Body and #root**
   - Set `background` to `var(--app-bg)` and text color to `var(--text)` so the whole app sits on the Radix background.

4. **Shared components**
   - Any global `.btn`, `.btn-primary`, `.btn-secondary`, `.form-group`, input/select styles in `index.css` should use the new variables (e.g. `--accent` for primary, `--surface` for secondary, borders from gray scale).

**Do not:** Change HTML structure or class names in `App.tsx` or pages. Only update CSS so that existing classes resolve to the Radix palette.

---

## Agent 3: Map page and search

**Scope:** `webapp/src/pages/MapPage/index.tsx` (inline styles and any classNames), and `webapp/src/components/LeafletMap.tsx` if it has hardcoded colors. Do not change `useNominatimSearch` behavior.

**Tasks:**

1. **Replace hardcoded colors with palette variables**
   - In MapPage, replace inline style objects that use hex/rgba (e.g. `background: 'rgba(26, 26, 46, 0.95)'`, `color: '#e0e0e0'`, `border: '1px solid rgba(255,255,255,0.2)'`) with CSS variables from the Radix palette (e.g. `var(--surface)`, `var(--text)`, `var(--gray-5)` or `var(--border)`). You can keep a few inline styles but point them to variables, or move repeated styles to `index.css` / a small MapPage.css and use variables there.

2. **Search bar and dropdown**
   - Search container: use `--surface` or a slightly lighter gray so it sits clearly on the map. Ensure contrast for the “Search for a place” label and input text (e.g. `--text` and `--text-muted`).
   - Dropdown and result items: use `--surface`, `--text`, `--text-muted`, and a subtle border from the gray scale. Hover/selected state can use `--accent` or an amber-alpha from the palette.

3. **Loading and error text**
   - Use `--text-muted` for “Searching…” and a consistent error color (e.g. one of the amber or a red you define in the palette doc if needed; otherwise keep a single error hex that fits the palette).

4. **Leaflet**
   - If LeafletMap or Leaflet CSS overrides use hardcoded colors, switch them to the same palette variables where it makes sense (e.g. control background). Do not change map behavior.

**Do not:** Change search logic, Nominatim hook, or navigation. Only colors and visual tokens.

---

## Agent 4: Place rating page

**Scope:** `webapp/src/pages/PlaceRatingPage/index.tsx` and `webapp/src/index.css` (only the sections that style place-rating and form elements used on this page). Do not change form logic or data-layer usage.

**Tasks:**

1. **Page and header**
   - Use `--app-bg` / `--text` / `--text-muted` for the page background and the place name/address header so they match the global Radix look.

2. **Form controls**
   - Category dropdown, date input, and all sliders: backgrounds, borders, and text should use the gray scale and `--text` / `--text-muted`. Use `--accent` for focus/active state and for the slider accent (e.g. `accent-color: var(--accent)`).

3. **Ratings fieldset and sliders**
   - Fieldset border and legend: use palette grays. Slider track/thumb: use `--accent` (or `--amber-9` / `--accent-soft`) so they match the Radix amber scale.

4. **Buttons**
   - Primary (Save): use `--accent` background; hover can use a darker amber from the scale. Secondary (Cancel, Save & go to Map): use `--surface` and gray borders so they align with the palette.

5. **Errors**
   - Keep error text readable; use a single error color that fits the palette (or a defined `--error` if Agent 1 added one).

**Do not:** Change state, submit flow, or navigation. Only styles and palette variables.

---

## Agent 5: Visited list page

**Scope:** `webapp/src/pages/VisitedListPage/index.tsx`, `webapp/src/pages/VisitedListPage/VisitedListPage.css`, and any inline styles in that page. Do not change sort/filter logic or data-layer usage.

**Tasks:**

1. **Page container and title**
   - Background and title text from palette (`--app-bg`, `--text`).

2. **Controls**
   - Category filter, sort dropdown, view toggle (Cards/Table), and Refresh button: use `--surface`, `--text`, `--text-muted`, and borders from the gray scale. Active toggle state: use `--accent`.

3. **Cards view**
   - `.visit-card`, `.visit-card-header`, `.visit-card-name`, `.visit-card-category`, address/date/distance, and rating pills: replace any hardcoded colors with palette variables. Cards: `--surface`; text: `--text` / `--text-muted`; pills: `--accent` or `--accent-pale` so they match the Radix amber scale.

4. **Table view**
   - Table background, borders, header text, and cell text: use gray scale and `--text` / `--text-muted`. Optional: use a subtle `--accent` or amber for header or row hover if it fits the palette.

5. **Empty and loading states**
   - “No visits yet”, “Loading…”, proximity hint: use `--text-muted` and any existing structure.

**Do not:** Change data flow, sorting, or filtering. Only colors and palette variables.

---

## Summary for you (user)

- **Agent 1:** Create `webapp/src/styles/radix-palette.css` (or equivalent) with all Radix palette variables and semantic names; import in `index.css`.
- **Agent 2:** Update global styles and nav in `index.css` to use the new variables.
- **Agent 3:** Map page + search bar + dropdown + Leaflet: replace hardcoded colors with palette variables.
- **Agent 4:** Place rating page + form + sliders + buttons: use palette variables.
- **Agent 5:** Visited list (cards + table + controls): use palette variables.

After all five, the app’s UX elements will use the Radix palette consistently. If something looks off (contrast or missing token), add or adjust a variable in the palette file and have the relevant agent use it.
