# gentle summer · Calendar

Screen 4 of 25. Six photographs cover calendar.md through line 297.

## Use the week view

Open [Calendar](https://gentlesummer.com/#/calendar) under Life or press C with shortcuts enabled. The arrows move one Monday–Sunday week at a time. This week returns to the current date. Leaving and returning preserves the selected week until reload.

Calendar reads the same tasks as Today and the ledger. A task with a start and end appears as a meeting. A dated task without an end appears as a pin, even with reminders switched off. Use a range such as `Review 6-6:30pm #work` in a task line. An empty grid click rounds to the nearest half hour and opens a native prompt for a 30-minute task. The slot wins over typed dates and times. Tags, priority and a person still parse. Cancel or submit blank text to leave the schedule unchanged.

The strip shows at most five open items with a future start or an ongoing meeting, across all weeks. Its first card has a countdown. Select a card, pin or meeting to open the task in All tasks. Completed events appear faded in the grid and open the ledger without a drawer because All tasks excludes completed entries.

## Reference decisions

- The grid covers 07:00–23:00 with 48 pixels per hour. Overlaps share lanes based on the maximum concurrent meeting count for that day. Booked time sums durations, including completed meetings and overlaps. Card dates, times and the year of the displayed Monday use the browser's local calendar.
- The reference uses a Monday-based non-ISO week number, a minimum 24-pixel meeting height and a double period after the empty-week message. The current-time line, live state and countdown update on render. Snoozing an existing meeting still moves only its start. Early meetings start drawing at the top while retaining their original duration.
- Week movement and bookings use local calendar dates to keep wall times stable across daylight saving changes. Narrow blocks prioritize the title and collapse the live badge to a dot. Hover for full details or open the task. Keyboard links and reduced-motion styling supplement the photographed layout.
- The first 79 lines of calendar.css are a photo transcription with the documented 7,369 bytes and CRLF line endings. Their SHA-256 prefix is 5a7d1671498da9c9, different from the photographed marker. Exact byte parity is unverified. The remaining rules integrate Calendar with the shell and preserve existing shared responsive styles used by other screens.

## Verification

From the built Marginalia project, run `node ../verify-calendar.mjs` with the README prerequisites. The test uses an isolated browser and a simulated state endpoint. It exercises six widths from 320 to 1320 pixels, week changes, upcoming items, completed events, lanes, current time, clipping, booking, cancellation, reload, task navigation and quick-entry ranges. From the repository root, run `node build-public.mjs` and `node verify-public.mjs` to check storage isolation and the browser-only release.
