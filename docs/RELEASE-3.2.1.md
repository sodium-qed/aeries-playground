# Aeries Playground v3.2.1 prerelease

A zero-point assignment could stop the entire hypothetical calculation with “needs positive possible points.” This update treats **0/0 as neutral** and **positive earned points over zero possible points as earned-only extra credit**. For example, 80/100 plus 5/0 gives 85/100 = 85%.

The same rules apply to the userscript and standalone offline viewer. In weighted courses, bonus points add to their own category numerator. The category still needs a positive denominator when its weight is positive. Blank bonus scores remain ungraded; excluded rows stay excluded. Percentage assignment limits leave earned-only points intact, and assignment multipliers still apply.

Use **Score** to enter bonus points. Percentage and raw-count conversion controls are disabled for a zero total. **Points** ranges and the target solver accept zero-point assignments when the course supplies a denominator. The weight map lists them as **Adds earned points only**. Percentage replacements require positive possible points for both assignments and explain that limitation directly.

This candidate builds on the latest v3.2.0 viewer fixes, including dashboard/course matching and saved layout support. Grade changes remain local. No live student account was used to validate this change.

## Validation

During preparation, 441 Node tests passed, including new calculation and editor regressions for zero-point rows, weighted categories, score limits, targets, ranges, impacts and replacements. The preparation checks also passed for userscript syntax/metadata, documentation links and the reproducible offline-viewer build. The prepared code package includes the focused Chromium regression at `tests/zero-point-extra-credit-browser.py`; it was not executed successfully in the preparation workspace because the browser executable is missing and its download is blocked. This does not claim live Aeries or browser validation.

## Publication

This documentation is published on **Wednesday, December 23, 2026**, during the planned **7–8 p.m. PST** window. This phase changes Markdown only; it does not publish userscript/viewer code, tests, tags or release assets. Code is scheduled for **Sunday, December 27, 2026, 7–8 p.m. PST**, as a public **prerelease** that preserves the stable Latest release. These are execution windows; publication finishes after verification. [Release schedule](RELEASE-SCHEDULE.md#december-27-zero-point-extra-credit-prerelease)

Installable assets: `aeries-playground.user.js` and `aeries-offline-viewer.html`. Keep one userscript installation enabled and reload Aeries after replacing it. [Backup and viewer guide](OFFLINE-SCORES.md)
