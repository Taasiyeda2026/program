# Third-party code, fonts and assets

| Item | Status |
|---|---|
| JavaScript libraries | **None.** The studio is plain JavaScript (no framework, no bundler, no npm runtime dependency). |
| Icons (`icons/icons.js`, `icons/ui-icons.js`) | Original line icons drawn for this project (24-px grid, stroke style). Not copied from any icon set. |
| Fonts | **None embedded.** System font stacks only (`Arial`, `Noto Sans Hebrew`, `Noto Sans Arabic`, `Tahoma`, `Georgia`, …) – whatever the student's device provides. Nothing is downloaded. |
| Images | No bundled photos. Image placeholders are generated SVG. Students upload their own images; they stay in the browser. |
| Component designs, templates, examples | Original work for this project. Example brands (BeautyMe, StudyFlow, SmartShop, SafeWay, PetCare) are fictitious; any resemblance to real products is unintentional. |
| Test tooling (`tests/`, **development only**, not shipped to students) | [Playwright](https://playwright.dev) – Apache-2.0. Used to drive Chromium in the acceptance tests; not required to run the studio. |

No paid service, API key, account, analytics or network request is used by the studio at run time (verified by `tests/static-checks.js`).
If an open-source library is added later, list it here with name, version, license and what it is used for **before** merging.
