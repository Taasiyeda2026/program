# Science & Technology catalog – seed notes

Companion to `science-tech-schema.sql`. Source of truth for exclusions and syllabus gaps versus the execution brief. Do not invent missing pedagogic content.

## Exclusions (not shown in the new catalog)

| Item | Reason |
| --- | --- |
| Program `57646` – השמיים אינם הגבול | Explicitly excluded. Remains in `catalog_program_details`. |
| Program `9545` – סודות ויסודות הבינה המלאכותית | Excluded as a standalone course. |
| Program `53819` (old AI applications) | Replaced by facade `course-53819` «יישומי AI בשיתוף Google» (`source_kind=manual`). Source row not deleted. |
| Display title «אופק יזמות פרימיום לתעשייה» | Source `52279` is mapped as **יזמות פרימיום** only. Pedagogical wording that includes the word «אופק» inside descriptions is allowed; only the alternate program title is excluded. |
| «משימת הצלה – האסטרואיד הקפוא» | Not present in source tables. |
| רוקחים עולם – 12-meeting variant | Catalog uses 14/28 only. |

## Meeting targets (Facade)

| Item | Display title | Meetings / hours | Notes |
| --- | ---: | ---: | --- |
| course-6089 | ביומימיקרי – המצאות בהשראת הטבע | **12 / 24** | Summer topics/desc + embedded פרפרטוס/נשכן after מערכות טכנולוגיות |
| course-57651 | טכנולוגיות החלל | **12 / 24** | Summer topics/desc + embedded חקר החלל / תקשורת בחלל in-sequence |
| course-27342 | משחקי קופסה | **12 / 24** | Summer syllabus as-is (range labels 8–9, 10–11) |
| course-67867 | מנהיגות ירוקה | **12 / 24** | Summer has 10 titled meetings; no invented fill – complete via admin |
| course-53828 | ביומימיקרי חטיבה | **14 / 28** | Summer topics/desc + 4 green-AI meetings embedded in research/development sequence |
| course-53819 | יישומי AI בשיתוף Google | **14 / 28** | Manual expanded syllabus (not summer 53819/9545) |
| course-46091 / 3604 / premium | רוקחים / פורצות / יזמות פרימיום | **14 / 28** | Summer catalog-data.json (46091 14-variant; premium=`52279`) |
| clubs | makers / young-hitech / science-fest | **30 × 60 דק׳** | young-hitech unit ranges `1–5`…`24–30` (counts 30); makers/fest continuous `1–30` from existing club framing — no invented per-meeting titles |

## Public syllabus rules

- Authoritative meeting titles/descriptions: `Taasiyeda2026/summer` `catalog-data.json` (Facade `meta.expanded_syllabus`).
- UI heading: **סילבוס התוכנית** — one continuous list, no «ליבה / השלמה».
- `science_tech_public()` omits `links`, `core_meetings`, `supplement_meetings`; admin keeps them.
- Do not rewrite summer rows; only embed explicitly defined new meetings. Source `catalog_program_*` unchanged.

## Images

- Workshop cards use the same product/cover paths as `/workshops/` (`science_tech_public.workshops_snapshot.cover` with finished/primary fallback + client enrich from `stem_catalog_public`).
- Course/club images live under `/pictures/courses/` (static site assets). Green leadership no longer uses `ai.webp`.

## Related edge constraint

`workshops/backend/functions/catalog-inquiry/index.ts` must accept `catalog === "science"`.

## Peak days and camps v2

- Peak days (track `peak_days`) show the day cards directly, one compact age tab per group (`peak-grp-*`, `meta.peak_group`). Each day (`pk-*`, `meta.peak_day`) has exactly 4 `item_links` with `link_role='station'`: `linked_kind='workshop'` (an existing `STM-*` id) or `linked_kind='item'` (the biomimicry escape room, which is never a standalone card). Station content (title, cover, summary, variants) always comes from the central workshops repository (`workshops_snapshot` + the original catalog UI), nothing is duplicated.
- `science_tech_public()` now returns the `station` links of published peak days only. `item_links_linked_kind_check` allows `'item'`.
- Rows are staged as `draft` by `peak-days-camps-v2.sql`. `peak-days-camps-v2-activate.sql` publishes them (and is the only step that changes what visitors see); legacy `age-peak-*`, AI Day and Innovation Day rows are left untouched and simply not rendered.
- Camps (track `camps`) render their two published items directly as cards; no invented prices, durations or syllabi.
- Tests: `node --test stem/tests/*.test.mjs` (`peak-days-camps.test.mjs` overlays `fixtures/peak-days-v2.json` on the live RPC so it passes before and after activation).

## Four public tracks

Public order: 1 courses, 2 workshops, 3 peak_days, 4 camps (`PUBLIC_TRACK_IDS` in `science.js`). The `industry` track and its items stay in the database (track archived by `four-tracks.sql`) but are neither fetched into the UI nor printed; `#/track/industry…` links fall back to the home page. Track ids and hashes (including `camps`) are unchanged, so existing share links keep working.

## Camps (track 4) – complete content
`camps-complete.sql` (applied to production as migration `science_tech_camps_complete`) fills the two camp items: dedicated images (`/stem/assets/images/camp-techno-kef.png`, `camp-space.png`), subtitle, description paragraphs, and in `items.meta` the audience, format, topics and the five-day sample program (`program[{day,title,text}]`). Repository workshops are linked through the existing `item_links` (role `station`, `sequence_note` = day) – no new workshop records; enrichment activities and games remain program text only. `science_tech_public()` now returns links of `camp` items as well as `peak_day` items, plus `sequence_note`. The camp detail page (`#/track/camps/item/<id>`) is rendered by `renderCampItem` in `science.js`. Camps are for all school-year vacations and summer. Satellite / dish workshops are intentionally not linked.

## Annual enrichment clubs (track 1)
`annual-clubs.sql` (applied to production as migration `science_tech_annual_clubs`) updates only the three existing `club-*` rows in `science_tech.items` (grades ד׳–ו׳, 30 meetings × 60 minutes = 30 hours): `display_subtitle` and `meta.marketing_short / description_full / goal / learning_process / skills / outcomes / image / expanded_syllabus`. `expanded_syllabus` holds exactly 30 entries (`meeting_order`, `meeting_label`, `title`, `description`) as one continuous syllabus; other `meta` keys (`format`, `grades`, `subtitle`, `structure`, `escape_room_note`, ...) are untouched. Syllabus topics are program content only – no catalog workshops are created from them. Tests: `stem/tests/annual-clubs.test.mjs` (fixture `fixtures/annual-clubs.json`).
