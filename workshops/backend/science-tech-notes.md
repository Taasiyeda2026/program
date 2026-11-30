# Science & Technology catalog – seed notes

Companion to `science-tech-schema.sql`. Source of truth for exclusions and syllabus gaps versus the execution brief. Do not invent missing pedagogic content.

## Exclusions (not shown in the new catalog)

| Item | Reason |
| --- | --- |
| Program `57646` – השמיים אינם הגבול | Explicitly excluded from the Science & Technology catalog. Remains in `catalog_program_details`. |
| Program `9545` – סודות ויסודות הבינה המלאכותית | Excluded as a standalone elementary AI course. Remains in source tables. |
| Original title «אופק יזמות פרימיום לתעשייה» (`52279`) | Source program is linked as `course-premium`, but **display_title** is «יזמות פרימיום» only. Meta records the original catalog title as excluded from display. |
| «משימת הצלה – האסטרואיד הקפוא» | Named in the brief as excluded; **not present** in `catalog_program_details` / syllabus DB. Nothing to seed or hide beyond documenting the gap. |

## Syllabus counts vs brief meeting targets

Brief targets: 12 meetings (24h) or 14 meetings (28h), two hours per meeting. Active rows in `catalog_program_syllabus` (as of migration authoring):

| activity_no | Catalog / display title | Brief meetings | Active syllabus rows | Gap |
| --- | --- | ---: | ---: | --- |
| 6089 | ביומימיקרי – המצאות בהשראת הטבע | 12 | 11 | 1 vs brief total; matches `core_meetings=11` (+1 supplement workshop meeting) |
| 57651 | טכנולוגיות החלל | 12 | 10 | 2 vs brief; matches `core_meetings=10` (+2 supplement meetings) |
| 27342 | משחקי קופסה | 12 | 10 | −2 active syllabus rows vs brief |
| 67867 | מנהיגות ירוקה | 12 | 10 | −2 |
| 53828 | ביומימיקרי – חדשנות סביבתית וטכנולוגית | 12 | 10 | −2 |
| 53819 | יסודות ויישומי הבינה המלאכותית (display) / יישומי הבינה המלאכותית (source) | 12 | 9 | −3 |
| 46091 | רוקחים עולם | 14 | 5 | −9 |
| 3604 | פורצות דרך | 14 | 14 | OK |
| 52279 | יזמות פרימיום (display) / אופק… (source) | 14 | 14 | OK (title override only) |

Do not alter source syllabus rows to “fill” gaps. Admins should approve supplements/syllabus before publishing drafts (clubs, peak days, escape room, industry lecture).

## Drafts awaiting approval

- Clubs (primary): מייקרים; צעירים להייטק; חגיגה מדעית של חדשנות וקיימות — meta notes 30×60 and syllabus approval.
- Peak days: 4 (א׳–ג׳) + 6 (ד׳–ו׳) + AI Day + Innovation Day — compositions not invented.
- Escape room «עולם הביומימיקרי הקסום» — requires prep activity note.
- Industry lecture — older ages only; no invented topics/speakers.

## Related edge constraint

`workshops/backend/functions/catalog-inquiry/index.ts` must accept `catalog === "science"` (and a catalog string length ≥ 7). SQL alone cannot update the Edge Function bundle.
