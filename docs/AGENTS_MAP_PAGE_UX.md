# Agent instructions: Map page UX (search, map style, navigation)

**Goal:** Improve the map page UX: center and restyle the search bar (light palette), make the map simpler and dark-themed, and change navigation so the map fills the screen with a small “Visited” button, and the Visited page has a top-left “Back to map” link.

**Run order:** Agent 1 (palette) first if you need light vars for the search bar; then Agents 2–4 can run in any order or in parallel.

---

## Answers to your questions

### Can we change the amount of detail displayed at a given zoom level (simpler map)?

**Not by controlling OSM’s rendering.** Standard tile servers (OpenStreetMap, CartoDB, Stadia, etc.) serve pre-rendered tiles; we don’t control how much detail they draw per zoom level.

**What we can do:** Switch to a **different tile provider** whose style is simpler and/or darker:

- **Simpler / easier to read:** Use a “lightweight” or “smooth” style, e.g. **CartoDB Voyager** or **Stadia Alidade Smooth** (lighter, less cluttered than default OSM).
- **Dark and simpler:** Use a **dark** tile layer so the map matches the app and often looks cleaner: **CartoDB Dark Matter**, **Stadia Alidade Smooth Dark**, or **CartoDB Positron** (very minimal, but light). For “simpler + dark,” use **CartoDB Dark Matter** or **Stadia Alidade Smooth Dark**.

So: **yes, we can make the map look simpler** by changing the tile layer URL to one of these; we cannot tweak “detail level” of the current OSM layer per zoom.

### Can we control map colors to follow the dark palette?

**Not with CSS.** Map tiles are images from a server; we can’t recolor them with our app’s CSS variables.

**What we can do:** Use a **dark-themed tile provider** so the map *visually* matches the app’s dark palette (dark grays, less bright). Good options:

- **CartoDB Dark Matter:** `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` (attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>`)
- **Stadia Alidade Smooth Dark** (requires a free API key): if you prefer not to use an API key, stick with CartoDB Dark Matter.

So: **yes, we can make the map follow a dark look** by switching the tile layer to a dark style (e.g. CartoDB Dark Matter). That gives a uniform dark feel with the rest of the app.

---

## Agent 1: Palette – light variables for search bar (optional)

**Scope:** `webapp/src/styles/radix-palette.css` (or the file that defines `:root` palette variables). Only add variables; do not change layout or components.

**Tasks:**

1. **Add a small set of “light” variables** for the map search bar so only that element uses a light palette; the rest of the app stays dark.
   - Examples (tweak to match your exact light palette, e.g. `#fff3e5` background):
     - `--search-bar-bg: #fff3e5;` (or your light background)
     - `--search-bar-text: #1b1815;` (or your dark-on-light text)
     - `--search-bar-border: #e0d5c9;` (or similar)
     - `--search-bar-muted: #6d5d4e;` (for label/placeholder)
   - If the project already has a light palette block (e.g. `[data-theme="light"]` or `.light`), you can add these there and the Map page will scope the search bar to use them (e.g. via a class or data attribute).

2. **Document** in a short comment that these are for the map search bar (light-on-dark contrast) so other agents don’t override them.

**Do not:** Change any component JSX or other CSS files. Only palette variables.

**Deliverable:** Map page can use `var(--search-bar-bg)`, `var(--search-bar-text)`, etc. for the search bar so it follows the light palette while the rest of the map page stays dark.

---

## Agent 2: App shell and navigation (map full screen, no main nav on Map/Visited)

**Scope:** `webapp/src/App.tsx` and global layout in `webapp/src/index.css` (e.g. `.main-nav`, `.main-content`).

**Tasks:**

1. **Hide the main nav on Map and Visited**
   - In `App.tsx`, change logic so the top nav (Map | Visited links) is **not** shown when the route is `/` or `/visited`. Keep hiding it on `/rate` as today.
   - So: `showNav` should be `false` for `/`, `/visited`, and `/rate` (or only show nav on routes that still need it; for this task, Map and Visited get their own in-page navigation).

2. **Map page fills the screen**
   - Ensure when the route is `/`, the main content has no top padding (or no nav bar taking space). In `index.css`, either:
     - Don’t add `padding-top` for the main content when we’re on the map (e.g. use a class on `main` for map route), or
     - Remove the fixed nav for `/` and `/visited` so that `main` can be full height with no reserved space for the nav.
   - The map container (in MapPage) should be able to fill the full viewport; the search bar and “Visited” button are overlaid on top.

3. **Do not**
   - Add the “Visited” button or “Back to map” in App; those are added in MapPage and VisitedListPage (Agents 3 and 4).

**Deliverable:** On `/`, the map is full screen with no top nav bar. On `/visited`, no top nav bar. On `/rate`, nav can stay hidden as it is now.

---

## Agent 3: Map page – search bar (center, light palette) and “Visited” button

**Scope:** `webapp/src/pages/MapPage/index.tsx` and `webapp/src/pages/MapPage/MapPage.css`.

**Tasks:**

1. **Center the search bar on the screen**
   - Move the search bar so it is horizontally centered (e.g. `left: 50%`, `transform: translateX(-50%)`, or flex/grid on the container). Keep it in the upper area (e.g. top 1–2 rem) so it doesn’t cover the map center. Keep max-width and behavior the same; only position changes.

2. **Style only the search bar (and its dropdown) with the light palette**
   - Use the light variables from Agent 1 (e.g. `--search-bar-bg`, `--search-bar-text`, `--search-bar-border`, `--search-bar-muted`) for:
     - The search input background, text, border, placeholder/label.
     - The results dropdown (same light surface and text so it matches the bar).
   - Do **not** change the rest of the map page to light; only the search bar area. If Agent 1 didn’t run, use explicit light hex values that match your design (e.g. background `#fff3e5`, dark text).

3. **Add a small “Visited” button next to the search bar**
   - Place it next to (e.g. to the right of) the search bar so it’s one compact row (or a clear “next to” layout). Button label: e.g. “Visited” or “List”.
   - On click, navigate to `/visited` (e.g. `<Link to="/visited">` or `navigate('/visited')`).
   - Style it so it fits the map page (e.g. same light bar area or a small pill; keep it subtle).

**Do not:** Change the map component or tile URL (that’s Agent 5). Don’t add the main nav back.

**Deliverable:** Search bar is centered and uses the light palette; a small “Visited” button beside it goes to `/visited`.

---

## Agent 4: Visited page – “Back to map” link

**Scope:** `webapp/src/pages/VisitedListPage/index.tsx` and `webapp/src/pages/VisitedListPage/VisitedListPage.css` (or existing styles).

**Tasks:**

1. **Top-left “Back to map”**
   - At the top left of the Visited page content, add a clickable area: an arrow pointing left (e.g. `←` or an icon) plus the text “Back to map”.
   - On click, navigate to `/` (map page). Use `<Link to="/">` or `useNavigate()`.

2. **Layout**
   - Ensure it doesn’t break the existing layout (title, filters, list). It can sit above the “Visited” title or in the same top bar; top-left of the screen as requested.

3. **Styling**
   - Use the app’s existing palette (e.g. `--text`, `--accent`) so it matches the rest of the app. Make it clearly clickable (e.g. link or button style).

**Do not:** Add the main nav bar. The only way back to the map from Visited is this “Back to map” control.

**Deliverable:** Visited page has a top-left “← Back to map” that navigates to `/`.

---

## Agent 5: Leaflet map – simpler, dark tile layer

**Scope:** `webapp/src/components/LeafletMap.tsx` (and only if needed, minimal CSS for the map container).

**Tasks:**

1. **Switch to a dark, simpler tile layer**
   - Replace the current OpenStreetMap tile URL with a **dark** tile provider so the map matches the app’s dark palette and looks cleaner.
   - **Recommended:** **CartoDB Dark Matter**
     - URL: `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`
     - Attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>`
   - Use `{s}` = `a`, `b`, `c`, `d` (subdomains) if the provider supports it; CartoDB uses `a`, `b`, `c`, `d`.
   - Keep the same Leaflet options (e.g. attribution, maxZoom if any). No API key required for CartoDB base maps.

2. **Optional: simplify further**
   - If you want an even more minimal look, you can try **CartoDB Dark Matter (no labels)** or a “lite” variant if available; otherwise CartoDB Dark Matter is already simpler than default OSM.

3. **Do not**
   - Change `panTo` / `setZoom` or the ref API. Don’t change MapPage search or navigation.

**Deliverable:** The map uses a dark tile layer (e.g. CartoDB Dark Matter) so the map looks uniform with the dark app and easier to read.

---

## Summary: what to tell each agent

- **Agent 1 (Palette):** “Add light palette variables for the map search bar only (e.g. `--search-bar-bg`, `--search-bar-text`, `--search-bar-border`, `--search-bar-muted`) so we can style the search bar with a light look. See `docs/AGENTS_MAP_PAGE_UX.md` Agent 1.”

- **Agent 2 (App shell):** “Hide the main nav on `/` and `/visited` so the map can fill the screen and the Visited page has no top nav. Make sure main content doesn’t reserve space for the nav on those routes. See `docs/AGENTS_MAP_PAGE_UX.md` Agent 2.”

- **Agent 3 (Map page):** “Center the search bar on the screen and style only the search bar (and its dropdown) with the light palette. Add a small ‘Visited’ button next to the search bar that links to `/visited`. See `docs/AGENTS_MAP_PAGE_UX.md` Agent 3.”

- **Agent 4 (Visited page):** “Add a top-left clickable ‘← Back to map’ that navigates to `/`. Style it with the app palette. See `docs/AGENTS_MAP_PAGE_UX.md` Agent 4.”

- **Agent 5 (Leaflet map):** “Replace the OSM tile layer with CartoDB Dark Matter (or another dark tile URL) so the map is darker and simpler and matches the app. See `docs/AGENTS_MAP_PAGE_UX.md` Agent 5.”
