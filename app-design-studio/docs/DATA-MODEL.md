# Data model (schema version 2)

Everything the studio saves, exports and exchanges is one JSON document: the **project**.
The code that validates it is `sanitizeProject()` / `migrate()` in `js/state.js`; every entry point (storage restore, JSON import,
integration `init`/`load-project`, example builders) goes through it, so the schema is enforced in one place.

## Where the data lives

| What | Where | Notes |
|---|---|---|
| Full projects (images included) | IndexedDB database `taasiyeda.app-design-studio`, store `projects` (keyPath `id`) | primary store |
| Project index, id of the last open project | LocalStorage `taasiyeda.app-design-studio.index.v1`, `…current.v1` | small, convenience only |
| Fallback copy when IndexedDB is unavailable | LocalStorage `taasiyeda.app-design-studio.project.v1.<id>` | used only if IndexedDB fails |
| UI language | LocalStorage `taasiyeda.app-design-studio.lang.v1` | `he` / `ar` |
| Restore points | IndexedDB store `projects`, records `snap:<projectId>:<time>` (last 5 per project, taken at the start of a session's first save and every 15 min; ≤ 3 MB each) | never listed as projects |
| Undo history | IndexedDB record `hist:<projectId>` (newest entries within a 3 MB budget) | used on the next open only if its "current" state equals the loaded project |
| Recently deleted | the normal project record with a top-level `deletedAt`; purged after 30 days | not listed as a project |
| Emergency copy | LocalStorage `taasiyeda.app-design-studio.emergency.v1.<id>` (≤ 2.5 MB, written synchronously when the page is hidden/closed while unsaved) | used on the next start if newer than the database copy, then written back |
| Entry-screen preference | LocalStorage `taasiyeda.app-design-studio.welcome.v1` = `{show}` | |
| Library preferences | LocalStorage `taasiyeda.app-design-studio.lib.v1` = `{fav, recent, size, tone}` | |

The studio **never reads or writes** `taasiyeda.idea-to-product.v1` (the existing "מרעיון למוצר" state). This is covered by a test.

Errors: `QuotaExceededError` → status `error` with code `quota` and a message telling the student to export to JSON; any other failure →
`storage`. The project stays marked as unsaved and is retried on the next change. A corrupt record is skipped and the studio starts with a new project.

## Project

```jsonc
{
  "schema": 2,                         // integer, bumped on incompatible changes (see "Versioning")
  "app": "taasiyeda-app-design-studio",
  "id": "prj_k3j2h1…",                 // unique, generated
  "name": "BeautyMe",
  "lang": "he",                        // "he" | "ar" – language of generated texts + UI
  "createdAt": "2026-12-11T08:00:00.000Z",
  "updatedAt": "2026-12-11T08:12:41.120Z",
  "brand": {
    "name": "BeautyMe", "slogan": "…", "audience": "…", "purpose": "…",
    "logo": null,                      // null | {kind:"svg", svg:"<svg…>"} (sanitised) | {kind:"asset", assetId:"img_…"}
    "palette": { "primary": "#c2185b", "secondary": "#fde4ef", "text": "#3a1b2b", "bg": "#fffafc", "button": "#c2185b" },
    "extra": ["#7c4dff"]               // up to 8 extra swatches
  },
  "device":   { "w": 390, "h": 844, "statusBar": true },
  "settings": { "grid": false, "gridSize": 8, "snap": true, "guides": true },
  "startScreenId": "scr_…",
  "screens": [ Screen, … ],            // 1–30
  "assets":  { "img_…": Asset },       // uploaded images (data URLs)
  "meta": {
    "template": "beautyme",            // id of the example/template it came from, or ""
    "product": {                       // optional – the product thinking (filled by examples / the host)
      "need": "…", "audience": "…", "goal": "…",
      "actions": ["…"], "journey": ["…"]
    }
  }
}
```

### Screen

```jsonc
{ "id": "scr_…", "name": "Home", "bg": "@bg", "finish": "pearl", "elements": [ Element, … ],     // array order = z-order (last = front)
  "groups": { "grp_inner": "grp_outer", "grp_outer": null } }                   // nested groups: group id → parent group id (null = top level). Added in schema 2
```

### Element

```jsonc
{
  "id": "el_…", "type": "btn-filled",   // a component id from the registry (270 of them, see components/)
  "name": "",                           // optional layer name
  "x": 95, "y": 300, "w": 200, "h": 50, // px in the 390×844 screen space
  "rot": 0, "locked": false, "hidden": false,   // rot = degrees, −180…180, turns around the element centre
  "group": null,                        // id of the innermost group (its ancestors come from screen.groups)
  "props": { "text": "Continue", "fill": "@button", "radius": 12 },   // whitelisted, validated (see below)
  "link": null,                         // null | {type:"screen", target:"scr_…"} | {type:"back|next|prev|start"}
  "itemTargets": []                     // per-item screen ids for navigation components (tab bars, category rows…)
}
```

Screen and element surfaces accept an optional `finish` of `plain`, `pearl`, `glass`, or `metal`. Older projects load with their original surfaces when the field is absent.

**Props whitelist** (anything else is dropped on load):
`text text2 text3 items` (strings, size-limited) · `fill color stroke` (hex `#rrggbb` or a brand token) · `strokeW radius opacity shadow(0–3) fontSize value sel` (numbers, clamped) · `fit` (boolean: font size computed so the text fits the component) · `tone` (`light`|`dark`) · `finish` (surface style) ·
`font` (`sans|serif|rounded|mono`) · `bold` · `align` (`start|center|end`) · `icon` (`[a-z0-9-]{1,30}`) · `imageId` (asset id).
`items` is a multi-line string whose line format depends on the component (documented in the property panel hint, e.g. `icon|label`).

**Colour values** are either a hex colour (a deliberate per-element override) or a **brand token**:
`@primary @secondary @text @bg @button` (the palette) and the derived `@surface @tint @muted @line @accent`.
Changing the palette therefore recolours every element that still uses tokens, on all screens; elements with a hex override keep it.
The `fill` property also accepts `transparent`. Brand dialog → "reset manual colours" removes hex overrides.

**Links** – `screen` needs a `target` that exists; otherwise the link is *broken* (shown in the screen strip, the link map and the preview).
`back` goes to the previously visited screen, `next`/`prev` follow screen order, `start` goes to `startScreenId`.

### Asset

```jsonc
{ "id": "img_…", "name": "photo.png", "mime": "image/png", "w": 800, "h": 600, "data": "data:image/png;base64,…" }
```
Raster images are decoded and **re-encoded** through a canvas (max 1600 px side, metadata dropped). SVG goes through an allow-list sanitiser
(no `<script>`, `<foreignObject>`, event handlers, external references) and is stored as a data URL. File type is detected from the bytes, not the extension. Limit 10 MB per file.
Unreferenced assets are removed only when a project is loaded, never while editing, so undo stays safe.

## Export wrapper (`*.ads.json`)

```json
{ "format": "taasiyeda-app-design-studio", "schema": 2, "exportedAt": "2026-12-11T08:12:41.120Z", "project": { … } }
```
Import always creates a **new project id** – an import can never overwrite an existing project. Invalid / foreign / newer-schema files are rejected with a message and change nothing.

## Limits
30 screens · 800 elements per screen · text 4000 chars · see `LIMITS` in `js/state.js`.

## Versioning
`schema` is an integer. To change the model: bump `SCHEMA` in `js/state.js`, add the upgrade step to `migrate()` (older documents are upgraded on load),
extend `sanitizeProject()` and this document. A file with a *higher* schema than the running studio is refused (`newer`) rather than half-read.

## Undo/redo
History keeps JSON snapshots of `{name, lang, brand, device, settings, startScreenId, screens, meta}` (max 100, drag/typing coalesced). `assets` are append-only and excluded.

### Changes in schema 2
* `screen.groups` – parent map for **nested groups** (a group can contain groups). `element.group` is still the innermost group. `sanitizeProject()` repairs the map (unknown ids, cycles, empty groups) via `normGroups()`.
* `props.fit` – text auto-fit flag.
* `meta.sourceKey` – key of the host hand-over that created the project (see docs/INTEGRATION.md → Reloads and duplicates); empty for projects made in the studio.
* `props.tone` – `'light'|'dark'`: re-maps the colour tokens (background/surface/text/muted/line) of that one element.
* Schema-1 documents (no `groups`) load unchanged: the map is derived from `element.group`.
