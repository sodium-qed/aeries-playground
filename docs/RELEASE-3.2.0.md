# Aeries Playground v3.2.0 prerelease

The offline gradebook adds **Save all scores locally** to the student dashboard and Gradebook Details. The exporter reads the course options available to the signed-in student, records posted assignment scores and category totals, and encrypts them in a downloadable file. It reports unavailable courses before offering a partial export.

The prepared v3.2.1 viewer extends this baseline with dashboard layout and optional personal-header capture; these additions await the [separate v3.2.1 code publication](RELEASE-3.2.1.md#publication). For the closest match in that candidate, export from **Dashboard** once your classes appear. The viewer restores the visible class order, teacher and room labels, widget placement, portal artwork and measured styles when available. Your name, school, grade and visible photo are optional. Existing backups still open with defaults for missing fields.

The companion `aeries-offline-viewer.html` opens directly from disk. Its Aeries-style Student Dashboard, Gradebook and Gradebook Details include the same Playground GPA panel, grade bars, Grade Lab, category filters, weight map and settings controls. The prepared v3.2.1 viewer additionally lets you search saved assignments, expand table rows, and compare Score with # Correct. The saved grades stay intact while you try hypothetical changes in Card View or Table View. Locking closes the session. Keep the viewer and your encrypted `.aeries` file before the portal closes. [Backup and viewing guide](OFFLINE-SCORES.md)

## Distribution

The documentation update is scheduled for Wednesday, December 16, 2026 at 11:59 p.m. PST. The public GitHub prerelease is scheduled for Sunday, December 20, 2026 at 11:59 p.m. PST. The two installable assets are `aeries-playground.user.js` and `aeries-offline-viewer.html`. [Release schedule](RELEASE-SCHEDULE.md#december-20-offline-gradebook-prerelease)

## Publication record

The earlier v3.2.0 documentation was published in [commit 9640e74](https://github.com/sodium-qed/aeries-playground/commit/9640e74b051e7adf3e3246e6462c28ede444f920). GitHub published the [v3.2.0 prerelease](https://github.com/sodium-qed/aeries-playground/releases/tag/v3.2.0) on December 21, 2026 at 12:08:38 a.m. PST (08:08:38 UTC), following the scheduled December 20 execution. It is a prerelease; v3.0.0 remains stable Latest. The original planned times above remain as schedule history.
