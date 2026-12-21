# gentle summer · Notes & notebooks

Screen 3 of 25. The 20 photographs cover notes.md through line 986.

## Using Notes

Open [The shelf](http://localhost:5182/#/notebooks) and press Enter in the blank cover to bind a notebook. Edit its name and description directly. Choose one of eight cover colours. Deleting a notebook moves its pages to Loose pages and offers Undo for six seconds. Loose pages cannot be deleted.

Open [All notes](http://localhost:5182/#/notes) or a single notebook. New creates an empty page. Search matches title, body and tags and keeps the selected page open even when filtered out. Pin sorts a page to the top. Tags normalize on change. Body and title edits use the existing shared save with a 150 ms delay. The saved label reflects editing locally and does not acknowledge server delivery.

Read or Ctrl/Command+E switches Markdown mode. Tick boxes in the preview to update the source. Double-click prose to resume writing. To tasks promotes each unchecked line with parsed metadata, combined tags and a backlink. Repeat promotion creates another task. Deleting the note leaves tasks intact and Undo restores the links.

## Source decisions and limitations

- The final two-column grid and editor padding remain in force below 900px. On narrow phones scroll sideways within Notes to reach the editor. Supplemental overflow rules and temporary shared form and Daybook adjustments live in calendar.css until the Calendar screen arrives.
- The source hides progress bars and keeps paper colour as a selected dot. Seed notes missing timestamps can display Invalid Date or NaNd ago. Search has a slash hint without a slash shortcut. Keyboard shortcuts default off. The previously documented picker startup exception remains.
- The notes.css transcription has 157 CRLF lines in UTF-8 without BOM. The photographed marker gives 12,364 bytes and SHA-256 prefix 7f7f8409d9500495. The transcription has 12,369 bytes and prefix a77915a96049d84d. Exact parity remains unverified. The earlier life.css and daybook.css discrepancies are tracked in the Tasks report.

## Checks

Run node ../verify-notes.mjs from the built Marginalia project with the README prerequisites. The isolated Chromium check exercises shelf creation, naming, cover selection, tags, search, list continuation, Markdown escaping, preview checkboxes, task promotion and links, refile, deletion, Undo, reload and layout at 320, 390, 820, 1100 and 1440 pixels. The app integration test checks persistence against a temporary SQLite database.
