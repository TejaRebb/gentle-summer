# gentle summer.

Notes, tasks & gentle nagging

## Notes & notebooks checkpoint

Run dotnet run --launch-profile http from the Marginalia project directory with the .NET 10 SDK. Open http://localhost:5182/. The https profile also binds https://localhost:7224/ and needs a local development certificate. No npm or client build is needed.

Use one browser tab on a private machine. There is no sign-in or user separation. Do not expose this host publicly. The host creates marginalia.db on first run. Each browser loads the shared document when opening the app. The browser caches the document in marginalia.v1 before saving it to the server after a 150 ms debounce. A first GET returning 204 triggers an immediate upload. On a failed initial GET, edits stay in browser storage for the session. A subsequent successful GET takes precedence over local data. Export offline edits before reloading. There is no merge or offline page loader. The last save wins.

## Backend

All nine verbatim project and C# files match the photographed lengths and SHA-256 prefixes. Keep CRLF and UTF-8 without BOM. The source uses EnsureCreatedAsync without migrations or server-side seed data. The app stores one JSON document under AppState key main. The auxiliary notes, tasks and import routes use separate tables and do not feed the UI. Never use the legacy import route to restore an app backup.

NuGet reported NU1903 for SQLitePCLRaw.lib.e_sqlite3 2.1.11 and NU1902 and NU1903 for System.Security.Cryptography.Pkcs 9.0.0. The dependency declarations are preserved as supplied. Keep this unauthenticated build local.

The old overview database used a different schema. The current workspace already has its document transferred. For another installation, keep a separate backup and start with a fresh database before importing the app export.

## Implementation notes and open stubs

The displayed name follows the owner's correction. Internal identifiers retain the source names. The architecture and seed now follow 05. See 04-integrations-status.md for verification and limitations.

The shared styles.css matches all 479 lines, 31,520 bytes, CRLF, no BOM and the SHA-256 prefix da71ae73c49d7473. The 25 stylesheet links follow section 6 with their version parameters. Keep this order for the pop, stamp, flap and other overlapping rules. The remaining screen overrides will arrive with 03. Finance mode and currency selectors come from section 2.

Housekeeping holds the appearance switch, JSON import and export, notification permission and shortcut controls. The stored theme wins over the OS preference, including an explicit empty string for light mode. Open Housekeeping and select Shortcuts to enable the ? key. Keyboard shortcuts default off and use marginalia.keys. The 980px breakpoint stacks the sidebar above the content. Q14 keeps the currency switch hidden and normalizes INR. The shortcut 7 opens This month even though help says Subscriptions.

- The shell matches the supplied 05 hash prefix. Temporary layout rules for forms, Daybook and narrow screens now live in calendar.css. Preserve them when replacing the Calendar stub.
- Today now includes the timeline, task chapters, quick entry, tally and daily quote. See 03-today-daybook-status.md for the CSS discrepancy and tests.
- Tasks and Today share editing, completion and repeats. See 03-tasks-status.md for tests and outstanding stylesheet checks.
- Notes includes the shelf, editor, Markdown reading mode and checklist promotion. See 03-notes-status.md.
- STUB 03. Weekly calendar, watch history and ratings are previews. The remaining screen templates, filters and episode tracking await their screen files.
- STUB 03. Cinema records support a basic booking log. Screen maps, film pages and tickets await details. Restaurant visits link to Plate by name. Grocery orders, travel tabs and app card layouts are provisional. The Vault does not store or accept secrets.
- STUB 03. Ledger entries can post to an account and undo reverses their balance effect. Balances, monthly entries, envelopes, renewal totals, assets, coupons, voucher usage and Plate are provisional. Automatic dues, full subscription calculations and final dial, document attachments and detailed editing remain open.
- 04. Watchlist and Watched send search terms and missing-cover titles directly to external catalogues. Wanderlog sends home and trip queries to Nominatim. Restaurants loads Leaflet and OpenStreetMap tiles. See 04-integrations-status.md for caches and offline behavior.
- Saves from one tab now wait for the previous state PUT to finish. Different tabs can still overwrite one another.
- STUB 08, 09 and appendix. Final checks, byte comparisons and original source files pending.
## Open-question decisions

Retain the behavior described in plan.md for all 18 questions. These are decisions for the corresponding modules, not claims that the unfinished screens already implement them.

| ID | Choice |
|---|---|
| Q1 | Retained the picker startup ReferenceError. The observer enhances newly inserted fields, but the initial scan and form-reset listener are skipped. |
| Q2 | Leave restaurant detail geo, here, map and dish controls inaccessible. |
| Q3 | Keep the unclosed stay icon span and omitted name and area. |
| Q4 | Keep the trip Spend donut sizing, legend selector and missing --cell mismatch. |
| Q5 | Use UTC today(), including the early-morning IST offset. |
| Q6 | Retain geocoding rerenders, input loss and planned trips stuck locating. |
| Q7 | Keep non-ISO weeks and the original empty calendar summary punctuation. |
| Q8 | Preserve !! as Medium, the conflicting hint and unreachable priority alternative. |
| Q9 | Reminder Done bypasses completeTask. Repeats do not advance. Snooze changes due only. |
| Q10 | Keep ineffective paper color, two phone columns, invalid seed dates and inactive slash shortcut. |
| Q11 | Preserve missing-coupons migration failure and stale Apps hero count. |
| Q12 | Preserve multi-tab overwrite and inconsistent master-password trimming. No working Vault yet. |
| Q13 | Keep hidden jars, unused note and all-time order count. |
| Q14 | 7 opens This month despite the help text. Retain the days 0–29 dial versus day-30 total, unused parseSub, hidden currency switch and forced INR. |
| Q15 | Retain unreachable photo alert, missing film title guard and orphan watched records and transactions. |
| Q16 | Retain Natural Earth master reference, absent TVMaze attribution and unparameterized booking links. |
| Q17 | Use the supplied CSS order and retain selector leaks as screen files arrive. |
| Q18 | Preserve comment encoding artifacts and BOM from original bytes when supplied. |

Additional questions in Kept, Plate, Coupons and Watch await their individual files or 09 §5.
