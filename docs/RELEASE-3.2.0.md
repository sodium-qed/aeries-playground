# Aeries Playground v3.2.0 prerelease

The offline gradebook adds **Save all scores locally** to the student dashboard and Gradebook Details. The exporter reads the course options available to the signed-in student, records posted assignment scores and category totals, and encrypts them in a downloadable file. It reports unavailable courses before offering a partial export.

The companion `aeries-offline-viewer.html` opens directly from disk. Its Aeries-style Student Dashboard, Gradebook and Gradebook Details include the same Playground GPA panel, grade bars, Grade Lab, category filters, weight map and settings controls. The saved grades stay intact while you try hypothetical changes in Card View or Table View. Locking closes the session. Keep the viewer and your encrypted `.aeries` file before the portal closes. [Backup and viewing guide](OFFLINE-SCORES.md)

## Distribution

The documentation update is scheduled for Wednesday, December 16, 2026 at 11:59 p.m. PST. The public GitHub prerelease is scheduled for Sunday, December 20, 2026 at 11:59 p.m. PST. The two installable assets are `aeries-playground.user.js` and `aeries-offline-viewer.html`. [Release schedule](RELEASE-SCHEDULE.md#december-20-offline-gradebook-prerelease)
