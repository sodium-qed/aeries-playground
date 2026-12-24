# Save scores for offline viewing

Aeries Playground v3.2.0 adds a local backup for times when the student portal is closed. Save two files while you have access. The offline viewer contains the interface. The encrypted `.aeries` file contains the scores you choose to save.

The [published v3.2.0 prerelease](https://github.com/sodium-qed/aeries-playground/releases/tag/v3.2.0) supplies the basic backup and viewer. The optional personal header, dashboard artwork, detailed layout capture, search and expanded assignment rows described here are prepared v3.2.1 viewer additions. They require the matching v3.2.1 assets after the [separate code publication](RELEASE-3.2.1.md#publication); this documentation update does not publish those assets.

## Before the portal closes

1. Download `aeries-offline-viewer.html` from the v3.2.0 prerelease assets and keep it on your device. Install the matching `aeries-playground.user.js` in your userscript manager. [Project releases](https://github.com/sodium-qed/aeries-playground/releases)
2. Sign in and open **Dashboard** on a desktop. Let the Classes widget finish loading and arrange the widgets as you want to see them offline. Choose **Save all scores locally**. You can also start from Gradebook Details, which captures fewer dashboard details. Enter a separate backup password twice. Use a long passphrase you can remember or keep in a password manager.
3. If you want the personal header, check **Include my student name, school, grade and visible profile photo in the encrypted backup**. This choice starts unchecked for every backup. Choose **Prepare encrypted backup**. Keep the page open while Playground reads each offered gradebook and term. Review the completion count and choose **Download encrypted backup**.
4. If a course was unavailable, Playground names it and offers **Download partial encrypted backup**. Check the course in Aeries, turn off **Show only missing assignments** if enabled, and retry while the portal is available. A session or student change stops the export. When assignment details are unavailable, the partial backup can still preserve the posted grade from a matching dashboard card. If Aeries supplies neither a readable gradebook nor a dashboard grade, Playground offers no file.

Save a fresh backup to capture later grades. Each file is a snapshot from the date shown in the viewer. The process reads posted information in the signed-in portal. Grade Lab edits and private assignment comments stay out of the file.

## When Aeries is closed

1. Open the saved `aeries-offline-viewer.html` in an up-to-date desktop browser.
2. Select your `.aeries` file, enter its backup password, and choose **Open gradebook**. Both files work together without an Aeries session or an internet connection.
3. Select a class in **Dashboard → Classes** or **Class Summary**. Use **Grades → Gradebook** in the sidebar to switch between **Card View** and **Table View**. In **Gradebook Details**, use the course picker or arrows to switch classes. Use the search field for saved classes and assignments. **Totals** jumps to the reported category totals. **Score** and **# Correct** can differ. Expanding a table row shows its assignment date and due time when available. Blank scores, zeroes, excluded scores, and four-point grades keep their posted display.
4. Choose **Lock gradebook** when finished. The viewer also locks after ten minutes of inactivity or when you leave the page. Reopening requires the file and password again.

The dashboard includes Playground's GPA panel, grade colors and progress bars. The assignment page runs the same Grade Lab, category filter and weight map as the userscript. Choose **Start grade testing** to try a score or **Add hypothetical assignment** to test new work. Switching between card and table views keeps the current scenario. **S** or **Playground settings** opens the regular settings panel. Scenarios and viewer settings last only for the unlocked session. Opening the file again restores the saved scores.

A new dashboard backup includes visible card order, teacher and room labels, missing counts, update times, widget positions and collapsed states when available. At smaller widths the widgets reflow and assignments switch to cards. The viewer uses the exported colors and measurements, bundled Nunito Sans, and any saved Playground nicknames, grade bands and GPA weighting. It uses built-in icons if the portal images were unavailable. Older backups still open. Make a new export to capture missing details.

The calendar lists due dates from saved assignments. Other online widgets show only their headings and an availability note. Links to websites, meetings and account pages stay inactive offline. A class without a linked gradebook can appear on the dashboard without an assignment list.

## What the file protects

The userscript encrypts the backup in the browser before download. Course titles, scores, classroom labels, unavailable-course names, portal images, any optional personal header and the snapshot timestamp are inside the encrypted payload. The default filename shows the export date. Aeries sign-in details, student ID fields, cookies, contact lists, teacher comments, login history and page HTML are excluded. The viewer reads the chosen file in memory and makes no network requests. Anyone who can see the unlocked window can read the displayed scores.

The backup password has no recovery service. If it is lost, creating another backup requires access to the portal. A damaged or modified file also fails to unlock.
