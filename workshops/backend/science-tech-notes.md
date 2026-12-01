# Science & Technology catalog – seed notes

Companion to `science-tech-schema.sql`. Source of truth for exclusions and syllabus gaps versus the execution brief. Do not invent missing pedagogic content.

## Exclusions (not shown in the new catalog)

| Item | Reason |
| --- | --- |
| Program `57646` – השמיים אינם הגבול | Explicitly excluded from the Science & Technology catalog. Remains in `catalog_program_details`. |
| Program `9545` – סודות ויסודות הבינה המלאכותית | Excluded as a standalone course. Remains in source tables. |
| Program `53819` – יישומי הבינה המלאכותית (ישן) | Replaced in the new catalog by facade item `course-53819` «יישומי AI בשיתוף Google» (`source_kind=manual`, expanded 14-meeting syllabus in `meta`). Source row not deleted. |
| Original title «אופק יזמות פרימיום לתעשייה» (`52279`) | Source program is linked as `course-premium`; **display_title** is «יזמות פרימיום» only. |
| «משימת הצלה – האסטרואיד הקפוא» | Named in the brief as excluded; **not present** in `catalog_program_details` / syllabus DB. |
| רוקחים עולם – גרסת 12 מפגשים | Catalog uses the 14-meeting mapping only (`meetings=14`, `hours=28`). |

## Meeting targets (Facade overrides)

| Item | Display title | Meetings / hours | Notes |
| --- | ---: | ---: | --- |
| course-6089 | ביומימיקרי – המצאות בהשראת הטבע | 12 / 24 | 11 core syllabus + 1 supplement workshop meeting |
| course-57651 | טכנולוגיות החלל | 12 / 24 | 10 core + 2 supplement meetings |
| course-27342 | משחקי קופסה | 12 / 24 | Source syllabus shorter; do not invent sessions – complete via admin |
| course-67867 | מנהיגות ירוקה | 12 / 24 | Source syllabus shorter; complete via admin |
| course-53828 | ביומימיקרי – חדשנות סביבתית וטכנולוגית | 14 / 28 | `meta.expanded_syllabus` (14) including 4 green-AI meetings |
| course-53819 | יישומי AI בשיתוף Google | 14 / 28 | Manual facade content; replaces old AI course presentations |
| course-46091 | רוקחים עולם | 14 / 28 | Prefer 14-meeting version; source syllabus incomplete |
| course-3604 | פורצות דרך | 14 / 28 | 13 + modular industry meeting in source |
| course-premium | יזמות פרימיום | 14 / 28 | Maps to `ofek-yazamut-industry` / `52279` |

## Clubs / peak / industry

- Clubs published with brief meta: makers, young-hitech (structure 5+5+4+6+3+7), science-fest (`awaiting_syllabus=true` – detail pending pedagogic approval).
- Peak day **titles** published for navigation; compositions/links not invented.
- Escape room «עולם הביומימיקרי הקסום» – published + prep note.
- Industry lecture – brief published entry; no invented topics/speakers.

## Related edge constraint

`workshops/backend/functions/catalog-inquiry/index.ts` must accept `catalog === "science"` (and a catalog string length ≥ 7). SQL alone cannot update the Edge Function bundle.
