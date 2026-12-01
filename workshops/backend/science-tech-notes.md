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
