# סטודיו לעיצוב אפליקציות · App Design Studio

An interactive, Figma/Uizard/Marvel-style editor that lets students with no design or coding background design a clickable mobile-app prototype:
drag components onto a phone-shaped canvas, brand them, connect screens, press **Preview** and click through the result, then export images / an interactive HTML / a project file.

It is a **standalone** web app, built to be dropped into the "מרעיון למוצר" environment later (see [docs/INTEGRATION.md](docs/INTEGRATION.md)).
Pure static files: no server, no accounts, no API keys, no build step, no external requests. Works on GitHub Pages.

## Run it

```bash
cd app-design-studio
python3 -m http.server 8080        # or any static server
# open http://localhost:8080/
```
Serve it over http(s) – opening `index.html` straight from the disk (`file://`) is **not** supported because the translation files are loaded with `fetch`
(the studio then shows a clear message). The *exported* HTML prototype does work from `file://`.

## What is in it (all implemented and covered by tests)

| Area | Details |
|---|---|
| **Entry screen** | on a normal start the studio opens on an entry screen with five ways in: **new project · start from a template (or the 3-screen starter kit) · open an example · continue existing work · load a backup** (pick a file or drop it on the screen). "Show on every start" can be switched off; it is skipped automatically when the studio is embedded in a host frame (`?welcome=1` / `?welcome=0` override). Reopen it from the File menu |
| **Workspace** | top toolbar · right component library · centre canvas with a realistic phone frame · left properties/layers panel · bottom screens strip with real thumbnails |
| **Components** | **270** distinct editable components in 20 categories: navigation, menus, buttons, text & content, inputs, media, cards, data & progress + 12 domains (beauty, shopping, school, pets, safety, transport, work, sport, health, nature, food, tech/AI). Searchable, category select, favourites & recently used, large/compact previews in the current brand colours and in light/dark versions |
| **Editing engine** | drag from the library (mouse/touch) or click to add · free move · 8-handle resize · precise x/y/w/h · single & multi-select (marquee, Shift) · duplicate/copy/cut/paste · delete · z-order · lock/hide · **rotation** (handle, Shift = 15° steps, numeric field, 90° buttons; rotated resize) · group/ungroup with **nested groups** (double-click enters a group, Esc leaves) · **move elements to another screen** (properties menu, drop on a screen thumbnail, drag across frames in the all-screens view) · **text auto-fit** · align & distribute (rotation- and group-aware) · smart guides (edges, centres, **equal spacing with distance labels**) + grid snapping · keyboard nudge/resize/rotate · inline text editing (double-click) · zoom (buttons, Ctrl+wheel, pinch) · fit · all-screens view · undo/redo (100 steps) |
| **Screens** | add, duplicate, delete, rename, reorder (drag or menu), set start screen, thumbnails that are real renders, per-screen background and status bar |
| **Templates & examples** | **14** editable screen templates (splash, home, login, profile, search, categories, product, cart, tasks, results, recommendations, favourites, settings, progress) · **5** full example projects (BeautyMe, StudyFlow, SmartShop, SafeWay, PetCare) each with its own logo, colour scheme and illustrations (original SVG), 5 linked screens built only from library components, and their product thinking (need, audience, goal, actions, journey) |
| **Prototype** | links per element (specific screen / next / previous / back / start) and per item in tab bars & menus · invisible hotspot component · connection map · broken-link and unreachable-screen detection · Preview mode without editing tools with working toggles, tabs, radios, ratings, steppers, sliders, dropdowns · hotspot highlight · restart. It is a **simulation**: no server, accounts or real data (stated in the UI) |
| **Branding** | product name, slogan, audience, purpose, logo (upload), 5-colour palette + extra swatches. One change recolours all screens; per-element overrides survive; "reset manual colours" |
| **Images** | PNG / JPEG / WebP / SVG, type detected from the bytes, raster re-encoded (metadata stripped), SVG sanitised, 10 MB limit, clear errors |
| **Storage** | autosave to IndexedDB (+ LocalStorage index/fallback), restore after refresh/close, project list, JSON export/import (import never overwrites), quota/error handling. Documented schema v1 with migration hook: [docs/DATA-MODEL.md](docs/DATA-MODEL.md) |
| **Saving & project management** | writes are queued and clones are taken at the start of each write, so edits made during a save are never lost and the indicator says *dirty* until they are on disk · whatever is open is saved before another project replaces it · a synchronous emergency copy covers a tab that closes mid-save · **undo history survives a reload** · automatic **restore points** (previous versions, restorable as one undoable step or as a copy) · project dialog: open, rename, duplicate, export one project, **recently deleted** (30 days, restorable), delete for good · host hand-overs are idempotent (no duplicate projects when the host reloads) |
| **Export** | PNG of the current screen · ZIP of all screens · one overview image · standalone interactive HTML · project JSON · "poster pack" (images + prototype map) through the integration API. PNG export renders the same markup + CSS as the editor |
| **Integration** | `postMessage` protocol v1 (init with product & branding, load project, set brand, get outputs, return to host) with origin allow-list and error codes. Tested with a mock host only |
| **Languages** | Hebrew (default) and Arabic, both RTL; all UI strings in `locales/*.json`, component names/sample texts bilingual |
| **Responsive & a11y** | desktop, tablet, phone (panels become drawers), touch, no horizontal page scroll, aria labels, focus-trapped dialogs, Esc, keyboard shortcuts, reduced-motion respected |

### Keyboard shortcuts
`Ctrl+Z / Ctrl+Y` undo/redo · `Ctrl+C / X / V / D` copy/cut/paste/duplicate · `Ctrl+A` select all · `Ctrl+G` / `Ctrl+Shift+G` group/ungroup · `Delete` · arrows (Shift = ×10) nudge ·
`Alt`+arrows resize (Shift = ×10) · `,` `.` rotate 1° (Shift = 15°) · `Tab`/`Shift+Tab` on the canvas select the next/previous element · `Enter` edit text / enter a group · `?` keyboard help · `Ctrl+Alt+←/→` previous/next screen ·
`[` `]` back/forward in z-order (with Ctrl: to back/front) · `+` `-` `0` zoom/fit · `P` preview · `Esc` leave preview / close / deselect · `Alt` while dragging disables snapping · `Shift` while resizing keeps the aspect ratio.

## Folder structure

```
app-design-studio/
├─ index.html                 shell (loads CSS + scripts in order)
├─ css/    base.css  studio.css  components.css  responsive.css
├─ js/
│  ├─ utils.js i18n.js ui.js           helpers · translations · dialogs/menus/toasts
│  ├─ state.js history.js              store, schema, validation, undo/redo
│  ├─ actions.js                       add/delete/copy/group/align/image… (all undoable)
│  ├─ canvas.js drag-resize.js         rendering + overlay · pointer/touch/keyboard interaction
│  ├─ library.js properties.js layers.js screens.js    the four panels
│  ├─ prototype.js                     links, analysis, link map, preview + shared runtime
│  ├─ storage.js export.js integration.js              persistence · exports · host protocol
│  ├─ welcome.js projects.js           entry screen · project management dialog (versions, trash)
│  └─ app.js                           boot, toolbar, shortcuts, brand dialog, projects
├─ components/                 registry + one file per category group (navigation, buttons, content, inputs, media, cards, charts, specialty, specialty2, extra), styles.js (CSS shared by editor/preview/export)
├─ icons/                      original icon set
├─ templates/templates.js      14 screen templates     examples/examples.js     5 projects (+ art.js: logos & illustrations)
├─ locales/he.json ar.json     UI strings
├─ docs/                       DATA-MODEL.md  INTEGRATION.md  LICENSES.md
├─ tests/                      e2e.js (Playwright)  static-checks.js  mock-host.html  last-run.json  screenshots/
├─ assets/                     (empty – nothing bundled; uploads stay in the browser)
├─ README.md  HANDOFF.md
```

Architecture in one paragraph: a single `ADS.store` holds the project and emits events (`project`, `change`, `live`, `selection`, `active`, `history`, `ui`, `save`).
One renderer (`ADS.registry.elementHTML` + `ADS.elementCSS`) draws every element for the editor, thumbnails, library previews, preview mode and exports, which is why exports match the editor.
Components are data + a render function registered with `ADS.reg(category, id, [he, ar], w, h, {props, controls, fields}, render)`; the properties panel builds its controls from the component's declaration.

## Tests

```bash
npm i -g playwright   # or any install that makes `require('playwright')` work; Chromium is needed; Firefox / WebKit are optional (`npx playwright install firefox webkit`)
node tests/static-checks.js          # no browser: locales, syntax, structure, no external requests
node tests/e2e.js [--shots]          # real Chromium; drag/resize/undo/export/import/preview/mobile/integration…
BROWSER=firefox node tests/e2e.js    # the same 39 tests in Firefox (or BROWSER=webkit)
```
Last recorded run: see `tests/last-run.json` and the PR description.

## Known limitations (honest list)

* Needs http(s) (no `file://` for the studio itself).
* Rotating several elements at once rotates them around their common centre; resizing a multi-selection that contains rotated elements is disabled (resize them one by one). Rotated elements do not snap to guides while being resized.
* Text auto-fit measures the real rendered component, so a very small box can still overflow at the minimum size (8 px).
* PNG export uses SVG `foreignObject`: verified in Chromium, Firefox and Playwright's WebKit build. Real Safari is not available to the tests; the export is hardened for its known quirks (embedded pictures are pre-decoded, a blank first draw is retried, huge canvases are scaled down for iOS) and, if the browser still refuses to read the canvas, a screen is downloaded as SVG instead with an explanation. Text is drawn with the fonts installed on the device (no web fonts are bundled).
* Keyboard editing covers select (Tab), move, resize, rotate, edit text, group, reorder and screen switching with live-region announcements; it has been tested with automated key presses, **not** with a real screen reader (NVDA/VoiceOver/TalkBack). Dragging from the library and drawing on the canvas remain pointer-first.
* Tested automatically in **Chromium, Firefox and WebKit** (desktop, tablet and phone viewports; touch is simulated with real touchscreen taps and pointer-event gestures, plus CDP touch in Chromium). Not tested on real iOS/Android devices or real Safari.
* Undo history lives in memory for the current session (the project itself is persisted).
* Large images make the project big; IndexedDB quota is browser-dependent (the studio reports quota errors and recommends JSON export).
* The integration is implemented and tested against a mock host only; `idea-to-prd.html` is intentionally untouched and does not call the studio yet.
* Component texts are samples; the studio does not translate text the student typed when switching language.

More: [HANDOFF.md](HANDOFF.md) (for the next developer / agent).
