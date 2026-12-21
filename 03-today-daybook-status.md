# gentle summer · Today / Daybook

The seven photographs cover the document through line 363. Open [Today](http://localhost:5182/#/today) in Life mode.

## Implemented

- The date, greeting, task summary, struck tally and rotating quote use the local clock. The timeline includes every task due today, including completed, assigned and blocked tasks. Dots link to the Today filter in Tasks.
- Open tasks with a person appear under that person first. Other tasks with unfinished dependencies appear under Blocked. Earlier times today count as Carried over. Later this week spans tomorrow through day six. Unassigned, unblocked tasks with no date or a date at least seven days away stay off the page.
- Today's completed lines appear in completion order. The tally counts these plus remaining Today and Carried over lines. The blank message can coexist with Carried over.
- Quick entry, date and time controls, completion and undo, edits, snooze, delete and clipboard nudges use the shared task store. Nudges record a timestamp. No new storage key was introduced.

## Source checks and open items

The single shared daybook.css contains 134 CRLF lines in UTF-8 without a BOM. Its 11,135 bytes differ from the photographed 11,134 bytes and the SHA-256 prefix does not match 0d1df96cbe7ae6ca. Tasks supplied excerpts only. Both screens use the same stylesheet. The global wrapping override now excludes the Daybook.

Shared task controls, parser details, repeats and drawer styling are covered in 03-tasks-status.md. The existing Q8 mapping treats !! as medium priority despite the hint. The known Q1 picker startup exception remains. The observer enhances fields inserted by rendering.

## Verification

Run the browser checks in README.md. The Daybook test uses an isolated host, simulated state and clipboard, and a fixed local noon. It checks grouping, all three summaries, the tally after unblocking, timeline navigation, quote, nudges, editing, completion and undo, undated capture and date/time entry. Layout checks cover 320, 375, 720, 760, 761 and 1320 pixels. The broader suite passed 160 route, theme and width combinations.
