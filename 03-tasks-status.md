# gentle summer · Tasks & reminders

All 21 photos cover tasks.md through line 986. Open [the ledger](http://localhost:5182/#/tasks/all) from Life or use 4 when shortcuts are enabled.

## What changed

The ledger shows open tasks grouped by due date. Today includes past due lines, and Upcoming includes future times today. Someday, Blocked, Done, tag and person filters use ungrouped lists. The search term carries between filters and matches task text, tags, people and notes. Counts cover the whole list before search. Clear completed applies to all completed tasks even while searching and offers Undo.

Today and the ledger share the same quick entry, parse preview, row, inline rewrite, edit drawer, dependency handling, steps, reminders, clipboard nudges and recurrence logic. Calendar task links open the corresponding drawer. Note promotion carries note tags and a source link. Calendar and Notes still use provisional layouts.

## Source choices

- The photographed parser matches the existing parser. Two exclamation marks mean Medium despite the urgent hint. Date and time controls override parsed values and clear a meeting end time.
- Completing a row advances repeats and resets the new occurrence’s steps. Undo removes that occurrence. The sticky reminder’s Done action bypasses recurrence. Snoozing leaves the original end time in place. Repeat catch-up uses a loop with the same 24-hour cutoff as the documented recursion.
- The Tasks document uses nudged. The earlier Today text used nudgedAt. Both screens now write nudged. A nudge copies a message and never sends it.
- The existing picker startup exception remains for Q1. Newly rendered fields use the observer. The owner’s gentle summer display name remains in place.
- The source includes only excerpts of daybook.css. The single shared file remains 11,135 bytes against 11,134 expected. The new life.css transcription has 142 CRLF lines and 11,646 bytes, UTF-8 without a BOM. Its SHA-256 prefix is 1cb1608e1583ce85 against 6eb00c0dbea12b10 expected. Both await original files for byte verification. Temporary form and narrow-screen adjustments are isolated in notes.css. The drawer spans the row on small phones.

## Checks

The Chromium suite uses isolated data and a fixed clock. It covers all nine filters, group order, search persistence, desktop and mobile drawers, tagging, steps, blockers, clipboard text, weekly repeat and Undo, delete and Undo, snooze, first due date and reminder changes, duplication, tomorrow, meeting times after reload, chip overrides and clear with Undo. Widths checked were 320, 375, 720, 760, 761, 860, 861, 980 and 1320 pixels.

The six-width Today suite, 160 route/theme/width checks and the import, offline, sync and reminder checks also passed. See README.md for commands.
