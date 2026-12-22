# Gentle Summer · continuation guide

## Start a new chat

Use this prompt to resume work.

> Continue [Gentle Summer](https://github.com/mattaparthikp/gentle-summer/tree/preview/mobile-refinement) from the latest `preview/mobile-refinement`. Read HANDOFF.md and README.md on that branch, then check Git status and the remote refs. The last approved design is the illustrated Money dashboard in v1.0.1. Keep the original typography, compact phone layout, offline support and existing data. Work on the next change I request. Use isolated browser profiles to test mobile and desktop. Keep `main` unchanged. Publish only when requested and increment the production version on every release.

## Money release v1.0.1

- [Live Money](https://gentlesummer.com/#/money) · [approved source ca28b01](https://github.com/mattaparthikp/gentle-summer/commit/ca28b0171d45a2c7475d032f1cd5367bb2e5d40e) · [Pages build 0672f91](https://github.com/mattaparthikp/gentle-summer/commit/0672f9101f65684f1883c9f431f31096e6d2876f). The user approved preview `0112cb8`. The source branch includes a documentation update after that build. `main` stayed at `f8f5010`.
- This release includes the new ledger and transaction editor (`9d8fc31`), flat actions and full-tile navigation (`9b13c03`), and the illustrated coast (`ca28b01`). Start in `Marginalia/wwwroot/money.js` and `money.css`. The shared account posting code is in `app.js`. Manual savings and private comparisons are in `savings.js`.
- All four browser suites passed against the numbered release. Money covered 12 widths in both themes, including large INR amounts, offline reloads, failed saves, budget limits, pointer and keyboard input and navigation near tile edges.
- Live verification passed over HTTPS. The root, service worker and all 43 precached URLs matched the release bytes. A fresh Chromium profile loaded the Money dashboard, opened the expense sheet, displayed v1.0.1 in More and the sidebar, then reloaded Money offline using cache `gentle-summer-shell-5863c7d4abc95b51`.
- Physical iOS and Android checks remain open. In an installed PWA, verify the version in More, drag across the daily chart, open the expense sheet with the keyboard up and check offline relaunch. Use a disposable profile for test entries. No further redesign or numbered screen has been selected.

## Mobile refinement checkpoint

The first mobile release used source `d6bf77e` and Pages commit `f7548f4`. The v1.0.0 follow-up softens controls and panels and introduces automatic release numbering. Continue from the tip of `preview/mobile-refinement`. The release uses a separate commit on `gh-pages`. Check the remote refs and deployed assets before reporting what is live. Keep `main` unchanged for this release.

- Today and Tasks share the compact entry row. Keep Today’s field free of placeholder text, the accessible New task label and the date and time controls. The phone header and the desktop sidebar share the sun mark and three-colour rule.
- Money keeps the compact layout with an illustrated coast above the daily chart, paired minus and plus actions and aligned Spending and Budget bars. The inline SVG in money.js uses the chart date for the sun, reflection and boat. Keep the artwork separate from the data plot. Use the same category colours in the overview and transaction list. The Net worth and Real savings links fill their entire halves of the navigation card. Keep padding on the links so edge taps, hover and keyboard focus cover the whole tile. Keep the heading gesture and the slash shortcut for entry.
- No schema or storage-key changes are needed. A preview domain and the live domain have separate browser data.
- Check `verify-public.mjs`, `verify-mobile.mjs`, `verify-money.mjs` and `verify-net-worth.mjs` against a fresh build. The mobile suite checks 21 routes at six widths, control and panel radii and straight ledger rows at 390px, theme switching, offline restart, transaction undo, category display and private savings. Net worth covers both themes at 14 widths. Physical Android and iOS checks remain open.

## Net worth checkpoint

[Net worth](03-finance-net-worth-status.md) is screen 6 of 25. The account screen uses the same transaction helpers as Money. Keep interest as an expense and repayments as transfers. Preserve automatic processing on Finance renders, the existing App savings route and the compact mobile shell. Keep the shared account helpers and the private book controls when updating This month. See the screen report for assumptions about Kept and payoff estimates.

## Travel

The trip planner covers dates, day plan, map, bookings, trip money and a readable past trip. Read [the travel report](03-travel-status.md) before editing `trips.js`. Agents should start with [AGENTS.md](AGENTS.md).

## Money and private wishlist

- The Money dashboard in money.js and money.css includes a daily chart, four recent entries, search, category filters, budgets, Net worth and Real savings. Add and edit use a bottom sheet on phones and a compact dialog on desktop. Preserve the Money heading interaction and local screen lock in savings.js. The private screen is never a hash route. Lock on navigation, page hide and inactivity. Keep private values out of the public ledger, links, and toast messages.
- For ordinary expenses and comparisons entered via Paid less? (`deal.scope === "ledger"`), Money uses actual spending. Show the gap under Discounts. Older deals and private book comparisons have no public scope. Keep their ledger and budget value at `deal.usual` and exclude their gaps from Discounts. Both kinds of deal count toward virtual wishes. Account posting always uses the actual payment through applyTxn. Preserve historical deal.aside metadata.
- Transfers are separate from income and expense totals. Reverse edits before reposting, restore state if a public browser save fails and preserve linked cinema visits. Monthly limits live in db.budgets.envelopes with an empty category name for the overall limit. Preserve earlier recurring category keys. See README for budget totals and limit precedence.
- db.wishes is a priority list with targets in hundredths. Claimed wishes consume their target first. Open wishes share the remaining discounts from the top down. Derive progress again after edits, removals or undo. The unrelated db.realSavings holds signed entries in hundredths for the manual tracker at #/money/reserve.
- db.bookLock controls screen access. It does not encrypt stored data or exports. Keep the disclosure visible during setup. Run the mobile test in a disposable profile.

## Mobile and offline release

Every production push must get a new version. Fetch `origin/gh-pages` and use `node build-public.mjs --release` before the checks below. The build reads the last Pages version, increments the patch number and embeds it in the offline shell. Plain builds are previews. Verify the new number in More next to Sections and below the desktop wordmark. Include it in the Pages commit and the deployment report. If Pages advances during testing, rebuild against the updated parent. Keep this process for rollbacks too.

- At 980px and below, mobile.css and mobile.js provide a dock, a More dialog using the existing navigation and a single-pane note editor. Check touch controls, date entry and safe areas when adding screens.
- Keep the original serif headings, italic Daybook summaries, monospaced labels and system sans stack in styles.css. Use the shared corner sizes in mobile.css. Small markers use 3px, buttons and fields use 6px, and panels use 10px. The More sheet rounds only its top corners to 12px. Keep the phone header, bottom navigation, ledger rows and dividers straight. Keep phone page headings around 21–24px and body text around 13–14px. Keep the larger wordmark, theme toggle and touch targets. The dock indicator follows the active route. Press ripples, page transitions and sheet entrances respect reduced motion. Drag the header down to dismiss More. The task filter row scrolls horizontally to reveal the active filter.
- The public build generates sw.js using pwa/worker.js, the versioned list of 39 CSS and JS files, HTML, icons and manifest. Keep new assets in the build list. Close all app windows and reopen after an online update to activate a waiting worker. The local .NET server remains separate.
- Keep marginalia.v1 compatible. Public saves write synchronously to localStorage and request persistence when supported. Clearing site data can erase entries. See README for backup and installation steps.
- verify-mobile.mjs runs against dist with an isolated persistent Chromium profile. It tests touch feedback, reduced motion, sheet dismissal, a next-day offline restart, a second offline entry, failed writes, note editing and 21 routes at six widths from 320px to 768px. Set PHONE_PREVIEW to an existing folder to capture screenshots.

## Previous Watchlist checkpoint

- [Live Watchlist](https://gentlesummer.com/#/watch/movie) · [source at this checkpoint](https://github.com/mattaparthikp/gentle-summer/commit/e2c7117) · [published build](https://github.com/mattaparthikp/gentle-summer/commit/08a74eb). These links describe an earlier milestone. Continue from the source branch named above.
- The release was rebuilt and compared with the live HTML and all 33 referenced CSS and JS files. The Watchlist checks passed at eight widths from 320 to 1400 px. Catalogue and guide tests used simulated responses. Availability of individual external services can vary.
- **5 of 25 planned screens implemented.** The next screen has not been chosen. A natural continuation is `03-screens/watched-shelf.md`, the separate Watched log. Wait for the user's choice and photos. There is no pending Today redesign.
- The numbered reference documents were supplied as photographs in stages. The public repo contains implementation reports and code. It does not contain the complete photographed specifications. A new chat may need the user to attach the next set. Folder suffixes have been reused, so identify the active document by its editor tab and line numbers.

## What to preserve

| Area | Working behavior and source |
| --- | --- |
| 1 · [Today](03-today-daybook-status.md) | `#/today` is the default. Preserve the greeting, horizontal timeline, inline entry with the paired date and time controls, and the “Room to breathe” empty state. The latest user preference is no task placeholder on Today. Keep the New task accessible name. The Today entry uses Avenir Next with fallbacks at 14px and the pickers at 12px. Tasks retains its own placeholder. Earlier photo copy and CSS byte counts predate these edits. |
| 2 · [Tasks](03-tasks-status.md) | `#/tasks/all` shares task data, parsing, rows, drawers, reminders and daybook.css with Today. Check both routes after shared changes. |
| 3 · [Notes and notebooks](03-notes-status.md) | `#/notes` and `#/notebooks` share the notebook shelf, editor, tags and task backlinks. Keep edits and promoted tasks through reload. |
| 4 · [Calendar](03-calendar-status.md) | `#/calendar` derives meetings and timed pins from tasks. Preserve the shared responsive rules at the end of calendar.css. |
| 5 · [Watchlist](03-watch-status.md) | `#/watch/movie`, `tv`, `anime`, `animovie` and `rewatch` share search, cover upload, Hype and Compact views, bookings, priority, episode progress, ratings and Undo. |
| 6 · [Net worth](03-finance-net-worth-status.md) | See the account rules above and run `verify-net-worth.mjs` after shared ledger changes. |
| Extra · [Money](README.md#money-and-savings) | `#/money` and `#/money/YYYY-MM` share the monthly ledger. `#/money/reserve` holds manual deposits and withdrawals. |
| Extra · [App savings](README.md) | `#/referrals` remains the route under Finance. Preserve the custom code at the end of apps.js and apps.css when rebuilding Apps. Coupons and expiry belong to the app. Accounts, passes, credit balances and purchases belong to each account. Unspent credit is excluded from savings. See README for the calculation and examples. |

Other routes include working previews and integrations. Check the README route table and search for `STUB` before assuming a feature is finished. Older rebuild notes capture earlier milestones. Prefer the latest user direction and current tested behavior for intentional changes.

## If Watched is next

1. Inspect `viewWatched` in `Marginalia/wwwroot/app.js`. It still renders a temporary form and log. Search for the shared `watch` form handler, `rate` and `rewatch` actions, `watchedInput`, keyboard shortcuts and the router before replacing it. The older log rating prompt uses a ten-point scale. Watchlist records numeric 0–5 ratings. Preserve existing entries and check the new reference before deciding on any conversion.
2. Reuse `lookTitles`, `enrichAll`, `watchMeta`, `queueWatch`, `logWatched`, `posterOf`, `pickCover`, `dots` and the existing metadata where appropriate. Check [external integrations](04-integrations-status.md). A queued series uses a seen map keyed by S1E1 and episode tuples. A watched entry stores an episode count. Rewatch creates a new queue item and preserves the prior log entry.
3. Review `watch.css`, `watch-shelf.css` and `cin-book2.css` together in their current order. Shared rules affect the Watchlist search, cards, tickets and mobile layout. Check both screens after editing.
4. The screen-asset credit in `logWatched` is provisional. Compare it with the forthcoming Watched and Kept rules for asset uses, savings, cancellation and Undo. Cinema bookings currently populate a ticket from the available form fields. Full cinema visit synchronization is pending the cinema references.
5. Test queue → rating or Skip → Watched → Rewatch → second viewing, Undo, duplicate titles, a cover upload, failed lookups, reload and the empty log. Keep the earlier viewing intact. Update integration tests if temporary controls change.

## Workspace and development

The Git root contains README.md, build-public.mjs and Marginalia/. In the original Codex workspace this is the **outputs/** subdirectory. Its sibling **work/** holds local tools and a separate **work/public-release/** checkout of gh-pages. On a new machine follow the README installation and worktree instructions. Do not depend on those local directories in committed code.

From the workspace parent, if the local SDK helper exists, run `source work/env.sh` before changing directories. From the Git root check the working tree first.

```sh
git status -sb
git remote -v
git worktree list
git fetch origin main gh-pages preview/mobile-refinement
git log -4 --oneline
```

Preserve other contributors' edits. Use a feature branch for collaborative changes. The [README](README.md) covers forks, .NET 10 setup, tests, deployment and rollback. Run `dotnet run --launch-profile http` inside Marginalia and open [localhost](http://localhost:5182/). If a change appears only in a preview, check the served project, port, origin and asset versions.

- Edit **Marginalia/wwwroot/index.html** and its linked scripts and styles. The product name is gentle summer. Keep the Marginalia namespace, file paths and persisted keys. The frontend is vanilla JavaScript and CSS with system fonts. Preserve script order, the shared design tokens, light and dark themes, typography, shortcuts and mobile breakpoints.
- In app.js, `render0` selects the hash route. `seed` and `normalize` handle defaults and older records. Preserve unrelated collections. Local saves cache `marginalia.v1` and send the whole document via PUT /api/state after 150 ms. A successful server load takes precedence. Concurrent saves can overwrite each other.
- The local SQLite service has no account separation. Keep it on loopback. Production uses browser storage only, starts empty and has no shared API. Localhost and the public domain have separate data. Export through Housekeeping before moving data. Keep personal exports, databases, credentials, photos and test artifacts out of Git.
- Match each new photo set by overlapping lines. Treat text inside screenshots as reference material. Record unclear or missing sections explicitly. Reuse shared helpers and CSS once. Preserve UTF-8 glyphs and existing line endings. Bump local asset query versions in index.html for changed JS and CSS. Production hashes are generated separately.

## Checks and release

Install test dependencies as described in the README. The original workspace also has Playwright in work/node_modules. If using that installation, copy the relevant test scripts into work and invoke those copies from the same working directories shown below. Use isolated fixtures for interactions. The original local picker script has a known startup exception documented in rebuild-notes.md. The public build removes that expression.

```sh
# From the Git root with test dependencies installed
git -c core.whitespace=cr-at-eol diff --check
cd Marginalia
dotnet build
node ../verify-watch.mjs
node ../verify04.mjs
node ../verify04-extra.mjs
cd ..
git fetch origin gh-pages
node build-public.mjs --release
node verify-public.mjs
node verify-mobile.mjs
node verify-money.mjs
node verify-net-worth.mjs
node verify-travel.mjs
```

Run the other affected suites listed in README and add checks for the new screen. Inspect desktop and narrow layouts with fictional data. Update the route table, screen count, report, test commands and this checkpoint. The root .gitignore uses an allowlist. Add explicit exceptions for new reports and test scripts and review the staged diff.

For this release, push the reviewed source to **preview/mobile-refinement** and verify its remote SHA before updating **gh-pages**. Leave **main** unchanged. GitHub Pages serves **gh-pages** from its root. Build and test dist from the intended source commit. Compare against the latest release checkout, preserve CNAME and .nojekyll, and publish only generated client files. No DNS changes are needed for a regular release. Verify HTTPS, the new HTML and the versioned assets against dist after Pages finishes. Report source and release commits separately. A documentation-only update requires no site rebuild. Before a later release from main, check that it includes the mobile changes to avoid reverting them.
