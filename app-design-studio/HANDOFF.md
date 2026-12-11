# HANDOFF — for the next developer or AI agent

Read [README.md](README.md) first (what exists), then this file (how to continue). Nothing here requires re-asking the original brief.

## Ground rules from the brief (still in force)

* Everything for the studio lives in `app-design-studio/`. **Do not modify `idea-to-prd.html`** or any other system in the repo without explicit approval.
* No merge to `main`, no production deploy, do not replace the existing editor without explicit approval.
* GitHub-Pages compatible: static files, no server, no accounts, no paid services, no API keys, no AI-service dependency. A third-party library only with its license documented in `docs/LICENSES.md`.
* Never present unimplemented functionality as existing (README "Known limitations" must stay truthful).
* Never overwrite the existing product data (`taasiyeda.idea-to-product.v1`) – the studio uses its own `taasiyeda.app-design-studio.*` keys and a test guards this.
* The first deliverable was developed on branch `claude/loving-hawking-j8lx04` (the environment mandated that name instead of the `feature/app-design-studio` suggested in the brief).

## Mental model (10 minutes)

1. `ADS.store` (`js/state.js`) owns the **project** (JSON, see docs/DATA-MODEL.md). Mutations go through `store.change(label, fn, {scope, key})` (records undo + marks dirty + emits `change`) or `store.live(fn)` during drags (no history; call `commit` at the end).
   `scope`: `elements` (diff-render), `screens`/`all` (full rebuild), `brand` (CSS variables), anything else (no canvas work).
2. One renderer: `ADS.registry.elementHTML(el, {project, mode, lang})` → HTML string. `mode: 'edit'` adds nothing interactive and the CSS disables pointer events inside elements; `static`/`preview` add `data-link`/`data-items`/`data-i` hooks.
   The CSS for all components is one string, `ADS.elementCSS` (`components/styles.js`) – injected in the page, in the preview, in exported HTML and inside the SVG used for PNG export. **Keep it self-contained** (no external fonts/images/URLs).
3. Colours are hex or brand tokens (`@primary` …). `R.paletteVars()` turns the palette into CSS variables on each `.ads-screen`; components only use `var(--primary)` etc.
   `acc: true` components (charts, inputs, sliders…) use `fill` as an *accent*, not a background (`components/finalize.js`).
4. Interactivity in preview/export is generated from **data attributes**, not from per-component JS: `data-i="toggle|radio|tab|rate|step|open|pick|slider|peek"`. The runtime is `adsRuntime()` at the top of `js/prototype.js`; it is serialised with `toString()` into the exported HTML, so **it must stay a self-contained function** (no references to `ADS`, no closures over module variables).
5. Chrome UI classes use the `ui-` prefix; component CSS uses short generic names (`row col surf num menu tab …`). Never reuse a component class name in the chrome, and never use an unprefixed name for chrome (that caused real collisions once: `.board`, `.mi`).

## How to…

### Add a component
In the right `components/*.js` file:
```js
ADS.reg('cards', 'card-recipe', ['כרטיס מתכון', 'بطاقة وصفة'], 340, 200, {
  p:   { text: ['שם המתכון','اسم الوصفة'], text2: [...], fill: '@surface', radius: 16, shadow: 1 },   // defaults; [he, ar] pairs are resolved on creation
  ctl: 'text,text2,fill,color,stroke,radius,shadow,opacity,font,size,link',                       // which controls the panel shows
  f:   { text: 'title', text2: 'subtitle' },                                                      // field labels → locales key f.<name>
}, (p, c) => `<div class="surf col" style="padding:14px">…${H.t(p.text)}…</div>`);                 // c = {w,h,el,project,mode,lang}
```
Rules: escape every user string with `H.t()` / `H.esc()`; size from `c.w/c.h` if it draws SVG; use only brand variables for colour; add any new CSS class to `components/styles.js`; add new field names to **both** locales (`f.<name>`, and `hint.<name>` for multi-line `items`); `nav: true` + per-item `data-li` makes items linkable. `tests/e2e.js` (component test) checks: ≥150, distinct markup, bilingual name, every class has CSS.

### Add a screen template / example
`templates/templates.js` (`defs[]`, builder `b.add(type, x, y, w, h, props, {link, itemTargets})`, text values as `[he, ar]` pairs) and `examples/examples.js`. Examples build full projects; the e2e test asserts 5 screens, no broken links, nothing unreachable, product info present.

### Add a UI string / language
Strings in `locales/he.json` + `ar.json` (same keys – `node tests/static-checks.js` enforces parity and that every `t('…')` key exists). To add a language: add it to `ADS.i18n.langs`, a `locales/<code>.json`, component pairs become triples (`pick()` in `js/i18n.js` and the `[he, ar]` convention in `components/` need extending) – this is the biggest piece of work for a third language.

### Change the data model
Bump `SCHEMA` in `js/state.js`, add the upgrade to `migrate()`, extend `sanitizeProject()`, update docs/DATA-MODEL.md, add a test with an old-version fixture.

### Wire it into "מרעיון למוצר" (not done, needs approval)
Follow "Mapping from the existing environment" in docs/INTEGRATION.md. Nothing in the studio needs to change except adding the real production origin to `ADS.integration.allowedOrigins` if it differs from `https://taasiyeda.work`.

## Tests
`node tests/static-checks.js` (instant) · `node tests/e2e.js [--shots]` (≈40 s, Chromium via Playwright; `BROWSER=firefox|webkit` runs the same suite; every test also fails on any `pageerror`/`console.error`). Results of the last run: `tests/last-run.json`. A manual QA pass on real phones/tablets and Safari/Firefox is still to be done.

## Open work (priority order)
1. **Integration approval + wiring** in `idea-to-prd.html` (separate PR, needs explicit approval) and a decision about where the overview image goes in the research poster.
2. Real-device QA (iOS Safari, Android Chrome, iPad), Firefox + Safari checks; Safari PNG export fallback (e.g. a canvas-drawing renderer for the most common components, or `html-to-image` – license permitting).
3. ~~Rotation, nested groups, drag between screens, text auto-fit, spacing snapping~~ — done in stage B (see log). Still open: rulers/guides the student can place.
4. ~~Keyboard model for the canvas~~ — done in stage B. Still open: a real screen-reader pass.
5. Persisted undo history (optional), multiple-project switcher on the main toolbar, duplicate project, project thumbnails in the list.
6. Component quality pass with a designer: review all 270 default layouts at different sizes, add dark-background variants, more icons.
7. Teacher features: lock a template, read-only share link (needs a backend decision → out of scope so far), classroom export bundle.
8. Optional: lazy-load `components/*` per category if load time ever matters (currently ~450 KB of unminified JS in 34 files).

## Gotchas
* The studio must be served over http(s) (`fetch` of locales). `file://` shows the boot-error card on purpose.
* `ADS.store.sanitizeProject()` returns `{project, warnings}` – not the project.
* `history` snapshots exclude `assets` on purpose (append-only; GC only on load).
* Chromium PNG export needs well-formed XHTML: component HTML is serialised via `XMLSerializer`; quote font names with single quotes inside `style="…"`.
* Touch: `.canvas-area` scrolls/pans, the phone surface (`.screen-wrap`) has `touch-action:none` so a finger drag on an element moves it; panning the canvas by finger therefore starts outside the phone, and two fingers pinch-zoom (`canvas.js`). Keep that split if you change the layout.


## Stage B progress log (PR #126 continues on the same branch)

Each stage ends with a commit, a green `node tests/e2e.js` + `node tests/static-checks.js`, and an update of this section and of the PR description.

### B-1 Editing engine — done
* **Schema 2** (`js/state.js`): `screen.groups` (nested groups), `props.fit`. Schema-1 data still loads (migration is derived, see docs/DATA-MODEL.md).
* **Rotation**: handle above the selection (drag; Shift = 15° steps; snaps to 45° unless Alt), numeric field, ±90° buttons, `,` / `.` keys. A single element turns around its own centre, several around their common centre. Resizing a rotated element works in its own axes and keeps the opposite edge fixed. Align/distribute/spacing/marquee/snapping use the rotated bounds (`ADS.actions.bounds`).
* **Nested groups**: `ADS.store.chain/unitOf/members/expand/units`, `store.focus` (the entered group). Selecting always selects whole *units* of the current level; double-click enters, Esc leaves; group/ungroup act on one level; distribute/spacing treat a group as one object; copy/paste/duplicate/move-between-screens remap group ids.
* **Move between screens**: `ADS.actions.moveToScreen` — properties-panel menu, drop on a thumbnail in the strip, drag onto another frame in the all-screens view. One undo step.
* **Text auto-fit**: `R.fitSize` in `components/registry.js` renders the real component in a hidden host and binary-searches the largest font size without overflow/truncation (cached). The size is baked into the markup, so exports match.
* **Smart guides**: equal-spacing snapping between neighbours and reproduction of existing gaps, with distance labels (orange; green when equal) in addition to edge/centre guides.
* **Keyboard**: canvas is a focusable region (`role=application`, labelled); Tab/Shift+Tab walk the elements in reading order (focus can leave after the last one), arrows move, Alt+arrows resize, `,` `.` rotate, Enter edits text / enters a group, `?` opens the shortcut list, `Ctrl+Alt+←/→` switches screens, layers list has roving arrow-key focus and Alt+↑/↓ reordering, a polite live region announces selection and keyboard changes.
* **Bug fixed on the way**: pointer capture redirected `dblclick` to the canvas container, so double-click text editing only worked programmatically; the handler now looks up the element under the pointer. The inline text editor no longer throws when closed with Esc.
* **Tests**: `tests/e2e-editing.js` (B1–B6). Total 29/29 at this point.

### B-2 Component library — done
* **47 new components** in `components/extra.js` (registry now **270**, 20 categories): new category `menus` (dropdown, context, bottom sheet, language, accordion, settings, profile, quick actions, kebab, side tabs) + 11 buttons, 12 cards, 14 inputs/forms (login, signup, contact, feedback…). CSS for them lives in the "stage B" block of `components/styles.js` (class prefix `x`).
* **Tone**: `props.tone` (`light`|`dark`) re-maps the colour tokens of one element (`R.toneVars`); a segmented control in the properties panel (Style section) and a tone toggle in the library (previews and newly added components follow it).
* **Library panel** (`js/library.js`): large previews (one column, box sized by the component's aspect) or compact grid; native category `<select>` (general/domain optgroups) + quick chips (all / favourites / recently used); expand/collapse-all; roving arrow-key navigation; star button per component. Favourites, recents, size and tone persist in localStorage `taasiyeda.app-design-studio.lib.v1` (`{fav, recent, size, tone}`). `A.add` records recents via `ADS.library.touch`.
* **Tests**: B7 in `tests/e2e-editing.js`. Total **30/30**, static checks pass.
* Limitation: the "recent" list is per browser profile (not part of the project/backup).

### B-3 Example projects — done
* **`examples/art.js`** (new, loaded before `examples.js`): original hand-written SVG — 5 logos (BeautyMe lipstick, StudyFlow book + wave, SmartShop bag + check, SafeWay shield + pin, PetCare paw in heart) and 14 illustrations (cosmetics jar/serum/hero, study hero/notebook, headphones/charger/banner, safety hero/badge, dog/cat/hero). Only elements the studio's own sanitiser allows; `ADS.exampleArt.logo(id) / image(key)`.
* **`examples/examples.js`**: draw code references an illustration as `imageId: 'art:<key>'`; `applyArt()` turns each one into a normal project asset (sanitised, `image/svg+xml`, de-duplicated) and sets `brand.logo`. So students can swap the pictures, and exports/backups carry them like uploaded images. First screens now show the logo (`brand-logo` / `brand-lockup`). Screens still use only library components, five linked screens each, distinct palettes.
* Content fixes: SmartShop prices/product names are consistent across home → product → cart → payment (₪89 + ₪49 + 15 − 20 = ₪133); SafeWay's checklist progress bar says "ready to leave" instead of the generic course progress.
* **Test**: B8 (`tests/e2e-examples.js`): 5 distinct logos/primary/secondary colours, only registered components, ≥3 illustrations each, no dangling refs, de-duplicated assets, no scripts/external references in the art, prototype export keeps the images and has no network references, all examples open through the UI without broken images. Total **31/31**.
* Limitation: illustrations are vector drawings (not photos); they follow a fixed colour per product, not the palette tokens, so changing the brand colour does not recolour them.

### B-4 Entry screen — done
* **`js/welcome.js`** (+ `.wl-*` CSS in `components.css`, 24 `welcome.*` strings in both locales): modal dialog (labelled, focus trap, Esc: sub-view → home → close) with five tiles. *New project* → name prompt; *template* → picker with live previews (14 templates + a 3-screen starter kit `__starter`) → new project; *example* → five cards with their logos; *continue* → opens the most recent saved project (or "all projects" list with open/delete); *backup* → file chooser, or drop a `.ads.json` on the screen. Footer: "show on every start" checkbox (`taasiyeda.app-design-studio.welcome.v1` = `{show}`) and "enter the studio" (keeps the current project).
* Shown by `App.boot` when `ADS.welcome.shouldShow()`: not in a frame (host integration is unaffected), not if switched off; `?welcome=1|0` overrides. Any `project` event closes it, so every route (new/example/import/open) behaves the same. File menu → "מסך פתיחה" reopens it.
* New in `app.js`: `newFromTemplate`, `openSaved`, `deleteSaved`, `importBlob` (the former file-input handler, now reusable), `switchUiLang`, `fillStarter`, `App.pristine` (the untouched blank project created when nothing is stored: switching the language on the entry screen swaps it for a blank project in that language without saving anything).
* Tests: `tests/e2e-entry.js` (B9). The shared `newPage` helper turns the entry screen off by default (stored preference); pass `{welcome:true}` to keep it. Total **32/32**.

### B-5 Stability and saving — done
* **Save queue** (`storage.js`): `saveNow()` calls run one after another; every write clones the project at its start. Edits made while a write is in flight set `dirty` again, the status goes back to *dirty* (not *saved*) and the next autosave writes them. Callers that `await saveNow()` really have everything on disk. `App.openProject` now flushes first itself, so no caller can replace an unsaved project.
* **Emergency copy**: when the page is hidden/closed while unsaved (or mid-write), a synchronous LocalStorage copy is written (≤ 2.5 MB). `Z.get` prefers it when it is newer than the database record; `App` re-saves a recovered project and shows a toast. (Larger projects rely on IndexedDB completing.)
* **Undo history persists**: `History.export/import`, `Z.saveHistory/loadHistory/restoreHistory`; saved 2.5 s after edits and on pagehide, restored only if its "current" state — run through the sanitiser, because loaded data is canonicalised — equals the loaded project. Newest entries within a 3 MB budget.
* **Restore points**: `snap:` records, last 5 per project; one at the start of a project's first save in a session (the stored state before this session touched it), then every 15 min, or by hand. UI: Projects dialog → clock icon → *restore here* (one undoable step, `ADS.projects.restoreInto`) or *open as copy*.
* **Project management** (`js/projects.js`, replaces the old list): open, rename, duplicate, export a single project, previous versions, move to **recently deleted** (record keeps `deletedAt`, purged after 30 days, restorable) and delete for good. Welcome-screen delete also goes to the trash. Hard `storage.remove` still exists (purge).
* **No duplicates on host reload**: `init`/`load-project` carry a hand-over key (`externalId` or content hash) stored in `meta.sourceKey`; a repeat opens the stored project (`ack.reused`). `mode:"new"` forces a copy. See docs/INTEGRATION.md.
* Behaviour change: `App.openProject` is now `async` before the project is replaced (it awaits the flush); integration awaits it before `applyStarter`.
* Tests: `tests/e2e-stability.js` (B10–B13). Total **36/36**.
* Not done / limitations: two tabs editing the same project still overwrite each other (last writer wins, no cross-tab sync); the emergency copy is skipped for projects over 2.5 MB; history/restore points are per browser profile and are not part of the `.ads.json` backup.

### B-6 Browsers and devices — done
* **Three engines**: `tests/e2e.js` takes `BROWSER=chromium|firefox|webkit`. All 39 tests pass on all three (Firefox 155, Playwright WebKit 26.6 — on this container the extra browsers needed `playwright install firefox webkit` + `playwright install-deps webkit`, i.e. the hosts cdn.playwright.dev / playwright.download.prss.microsoft.com). Engine differences handled in the tests: Firefox logs the deliberately corrupt test image as a console error (filtered); real CDP touch exists only in Chromium (the old touch test skips elsewhere, B14 covers every engine).
* **Layout**: panels are drawers up to **900 px** (portrait tablets get the full canvas width; `U.isMobile()` already used 900), the canvas re-fits when the layout band/orientation changes, and the toolbar no longer runs off-screen at 900–1250 px (the *file* button was out of the viewport on a landscape tablet). Buttons hidden at narrow widths (all-screens view, grid, snap, duplicate) are in the File menu.
* **Safari PNG export** (`js/export.js`): pre-decode embedded pictures, `decode()` the SVG image, retry a blank first draw (WebKit only, up to 4 attempts), iOS canvas pixel cap for the overview, `tainted` error → the screen is downloaded as SVG with an explanation (`export.fail.svg`). Verified on Playwright WebKit (draws fine); **not verified on real Safari/iOS** — that is the main open item.
* **Tests**: B14 (finger drag/resize/rotate/pinch/library drag/tap on every engine, via PointerEvents with pointerType touch + real `touchscreen.tap`), B15 (phone / portrait / landscape tablet layouts, drawers, no sideways scroll, rotate → re-fit, entry screen on a phone), B16 (PNG of 10 example screens is not blank, overview, ZIP, SVG fallback). Chromium/Firefox/WebKit: **39/39 each**.
* Not done: real devices; multi-touch is simulated (two pointers), not a real pinch pipeline.

### B-7 Final QA — done
* **Results**: `node tests/static-checks.js` passes; `tests/e2e.js` (+ `e2e-editing/-examples/-entry/-stability/-devices`) **39/39 on Chromium, Firefox and WebKit** (`BROWSER=...`). `tests/last-run.json` and `tests/screenshots/` are from the last Chromium `--shots` run (new: 15 rotation, 16 library, 17 example PetCare, 18 entry screen, 19 projects, 20 phone / tablet portrait / tablet landscape).
* **Coverage map** — components: the existing integrity test renders every registered component (270, all with distinct markup, 20 categories) and B7 checks the library UI; export/restore: JSON export → import into a clean profile (new id, nothing overwritten, bad/newer files rejected), B13 restore points + persisted undo, B16 PNG/ZIP/SVG fallback; host integration: the mock-host test plus B11 (idempotent `init`/`load-project`, `mode:"new"`); safe image/SVG handling: the hostile-SVG/upload tests and B8 (example art has no scripts or external references; prototype export has no network references); scope guard: a test asserts nothing outside `app-design-studio/` changed (`idea-to-prd.html` untouched).
* **Small fix found during QA**: identical toasts no longer pile up (a repeat replaces the earlier one, max 3 visible; the screenshot of an example showed five stacked copies). The JSON-import test now clears the toast area instead of counting toasts.
* **Known flakiness**: B14 (touch) failed once under heavy machine load in earlier runs and once on WebKit during a back-to-back run; waits were lengthened, and it passed in every later run. If it fails alone, rerun with `ONLY=B14`.
* **Remaining limitations (all stages)**: not verified on real Safari/iOS/Android hardware (Playwright WebKit/Chromium/Firefox only); multi-touch is simulated; no real screen-reader test; two tabs on one project = last writer wins; the emergency copy is skipped over 2.5 MB; history/restore points/"recent components" are per browser profile and not in the backup; multi-selection rotate/resize caveats (see B-1); example illustrations are vectors with fixed colours.

## Stage C (continuation after the ChatGPT review of PR #126)

### C-2 Logo studio and brand style — done
* **`logo/symbols.js`**: 133 original vector symbols (48×48 grid, one colour placeholder `@`) in 15 fields: makeup, care, animals, safety, transport, school, work, shop, sport, health, nature, tech, food, people, general. Hebrew/Arabic names double as search keywords and accessible labels. Independent of `idea-to-prd.html` (its symbols were not copied).
* **`js/logo.js`**: `ADS.logo` — `render(spec)`, `cleanSpec`, `apply`, `svgOf/pngOf`, `exportSVG/exportPNG`, `open()` (editor dialog). A logo is a **spec** (`brand.logoSpec`: shape, bg, optional gradient, up to 5 symbol layers with position/size/rotation/colour/fill style, optional name lock-up mode) plus the SVG it renders to (`brand.logo`, kind `svg`) so every component/export/host hand-over is unchanged. Uploading or clearing a logo drops the spec. Editor: symbol search + category chips, drag/arrow-key/slider placement, 11 background shapes incl. *none* (transparent), palette swatches + custom colour, gradient, "surprise me", export tab (mark only / name below / name beside → SVG or transparent PNG, 1024 px).
* **Brand dialog**: logo editor button, SVG/PNG export, **product font** (`brand.font`) and **corner style** (`brand.corners`: sharp/soft/round). They apply to every component that has no own font / whose radius equals the component default; explicit choices win. File menu: logo SVG / PNG.
* **Examples**: the five logos are now built with the logo editor (specs in `examples/examples.js`), so students can reopen and edit them; the hand-drawn logos were removed from `examples/art.js` (illustrations stay).
* **Schema**: `brand.logoSpec` (nullable), `brand.font`, `brand.corners`; old files load with defaults (sanitiser).
* **Tests**: `tests/e2e-logo.js` (C1–C5). Total **44/44** on Chromium. Not yet done from the stage C brief: entry page as a full page with a "my projects" thumbnail gallery, project thumbnails, and surfacing need/solution/journey on the example cards.
