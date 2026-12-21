# Save scores for offline viewing

Aeries Playground v3.2.0 adds a local backup for times when the student portal is closed. Save two files while you have access. The offline viewer contains the interface. The encrypted `.aeries` file contains the scores you choose to save.

## Before the portal closes

1. Download `aeries-offline-viewer.html` from the v3.2.0 prerelease assets and keep it on your device. Install the matching `aeries-playground.user.js` in your userscript manager. [Project releases](https://github.com/sodium-qed/aeries-playground/releases)
2. Sign in to your student dashboard or open Gradebook Details. Choose **Save all scores locally**. Enter a separate backup password twice. Use a long passphrase you can remember or keep in a password manager.
3. Choose **Prepare encrypted backup**. Keep the page open while Playground reads each offered gradebook and term. Review the completion count and choose **Download encrypted backup**.
4. If a course was unavailable, Playground names it and offers **Download partial encrypted backup**. Check the course in Aeries, turn off **Show only missing assignments** if enabled, and retry while the portal is available. A session or student change stops the export. When assignment details are unavailable, the partial backup can still preserve the posted grade from a matching dashboard card. If Aeries supplies neither a readable gradebook nor a dashboard grade, Playground offers no file.

Save a fresh backup to capture later grades. Each file is a snapshot from the date shown in the viewer. The process reads posted information in the signed-in portal. Grade Lab edits and private assignment comments stay out of the file.

## When Aeries is closed

1. Open the saved `aeries-offline-viewer.html` in an up-to-date desktop browser.
2. Select your `.aeries` file, enter its backup password, and choose **Open gradebook**. Both files work together without an Aeries session or an internet connection.
3. Select a course to see its posted assignments and category totals. The dashboard shows the reported overall grade when available. Blank scores, zeroes, excluded scores, and four-point grades retain their posted display. A category total can include points from an assignment the portal did not list.
4. Choose **Lock gradebook** when finished. The viewer also locks after ten minutes of inactivity or when you leave the page. Reopening requires the file and password again.

The viewer is an independent, read-only gradebook. It can display the courses and terms Aeries made available during the export. It cannot fill in a missed course or show later changes while offline.

## What the file protects

The userscript encrypts the backup in the browser before download. Course titles, scores, unavailable-course names, and the snapshot timestamp are inside the encrypted payload. The default filename shows the export date. Aeries sign-in details, student identifiers, cookies, teacher comments, and page HTML are excluded. The viewer reads the chosen file in memory and makes no network requests. Anyone who can see the unlocked window can read the displayed scores.

The backup password has no recovery service. If it is lost, creating another backup requires access to the portal. A damaged or modified file also fails to unlock.
