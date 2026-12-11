# Agent testing policy

Use the smallest relevant validation for the actual diff. Batch related changes before committing; do not repeat successful tests unless their inputs changed. Do not use full-site scans or browser suites for copy-only changes when a focused visual or syntax check covers the change.

- Text, styling and image changes: inspect the affected route/card and responsive layout; verify links and relevant metadata if changed.
- Functional changes: test the affected module and its direct consumers. Changes to shared navigation, catalog routing, lead delivery, metadata generation, localization or research data require the affected integration contracts.
- Preserve Hebrew/Arabic behavior where applicable. Preserve required CI checks, scheduled regressions and production safeguards; do not bypass failing or pending checks.
- Do not repeat locally a complete CI suite merely to duplicate the same coverage. Run the focused checks needed to debug, then rely on final CI for its remaining coverage.
- Report actual commands/results and any unverified scope. Do not claim time savings without measurements.
