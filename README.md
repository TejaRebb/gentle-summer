# gentle summer

A personal notebook for tasks, notes, travel, watchlists and finances. The browser runs vanilla JavaScript. ASP.NET Core 10 serves the app and saves one shared document in SQLite.

## Start here for the handoff

**[Continue in a new chat](HANDOFF.md)** for the latest checkpoint, a ready-to-paste prompt, screen dependencies, open decisions and verification steps.

**v1.0.1** ships the [illustrated Money dashboard](https://gentlesummer.com/#/money), compact transaction editor, monthly budgets and discount tracking. See [Money and savings](#money-and-savings) for usage and the [release checkpoint](HANDOFF.md#money-release-v101) for the source and Pages commits. Continue development on `preview/mobile-refinement`.

The application is called **gentle summer**. The solution, .NET namespace and local storage keys still use Marginalia. Keep those names stable so existing installations find their data.

| If you want to… | Start here |
| --- | --- |
| Continue development | For the mobile UI, branch from `preview/mobile-refinement` and run the .NET project below. Commit source files only. |
| Try the public client | [Open gentle summer](https://gentlesummer.com/). Its data stays in the current browser profile on that origin. |
| Record money actually set aside | [Money → Real savings](https://gentlesummer.com/#/money/reserve) |
| Track app benefits | Open Finance → App savings. The original `#/referrals` URL remains valid. |
| Back up an installation | Housekeeping → Export JSON. Keep this file outside the repository. |
| Check the installed version | Open More on mobile or look under the wordmark in the desktop sidebar. |
| Build the next release | Fetch `origin/gh-pages`, run `node build-public.mjs --release` and test `dist` before publishing. |

Use `https://gentlesummer.com` consistently. The old GitHub Pages address, localhost and the custom domain each have separate browser storage. Switching addresses does not transfer any entries. Keep a JSON backup before moving data or clearing browser storage.

### What works and where to edit

The first six screens in the planned 25-screen reconstruction are Today, Tasks, Notes with Notebooks, Calendar, Watchlist and Net worth. App savings is an additional feature. Several other routes are previews. A route rendering successfully does not mean its business rules are complete.

| Route | Current scope | Main files under `Marginalia/wwwroot` |
| --- | --- | --- |
| `#/today` | Day timeline, overdue, waiting, blocked and upcoming chapters, quick capture, completion and Undo | `app.js` → `viewToday`, `daybook.css` |
| `#/tasks/all` | Task filters, dates, priorities, mentions, estimates, repeats, dependencies, steps, reminders, clipboard nudges | `app.js` → `viewTasks`, `parseQuick`, `bindTaskList`, `life.css` and `daybook.css` |
| `#/notebooks`, `#/notes` | Notebook shelf, tags, search, pinning, Markdown, interactive checklists and task links | `app.js` → `viewNotebooks`, `viewNotes` and `bindEditor`, `notes.css` |
| `#/referrals` | Account-specific credits, subscriptions, passes, purchases and app-wide coupons | `apps.js` → `viewReferrals`, `apps.css`, routing in `app.js` |
| `#/apps/bus` and `#/apps/hotel` | Travel catalogue, offer links, copied codes and local edits | First part of `apps.js`. Keep this separate from the personal savings records. |
| [`#/calendar`](https://gentlesummer.com/#/calendar) | Monday–Sunday schedule, next five tasks, overlapping meetings, reminder pins and half-hour bookings | `app.js` → `viewCalendar`, `calendar.css` |
| [Watchlist](https://gentlesummer.com/#/watch/movie) | Five queues, catalogue lookup, posters, cinema bookings, priority, episode progress, ratings and Undo | `app.js` → `viewWatch`, `watch.css`, `watch-shelf.css`, `cin-book2.css` |
| `#/travel` | Trips by date, day plan with Ideas, numbered map, bookings, trip money, packing and past trips. See the [travel report](03-travel-status.md). | `trips.js`, `travel-home.css`, `travel-trip.css` |
| Watched | Partial catalogue experience | `app.js` and related styles |
| Cinemas, restaurants, grocery and vouchers | Partial entry and integration flows | Corresponding JS and CSS in the web root |
| [Net worth](https://gentlesummer.com/#/accounts) | Seven account types, net balances, scheduled interest and EMI entries, repayments, due tickets and Payback fund. See the [screen guide](03-finance-net-worth-status.md). | `app.js` → `viewAccounts`, `processDues` and `finance.css` |
| [Money](https://gentlesummer.com/#/money), `#/money/YYYY-MM` | Illustrated daily balance, expenses, income, transfers, discounts, filters and monthly budgets | `money.js`, `money.css` and the account helpers in `app.js` |
| `#/money/reserve` | Real savings, recorded manually | `savings.js`, `finance.css` |
| Subscriptions, assets, coupons and Plate | Finance previews. Full subscription rules remain incomplete. | `app.js` → `financeView`, `finance.css` and screen styles |
| `#/vault` | Locked placeholder. Never store credentials or card data here. | `vault.js` |

### Architecture and data flow

- `Marginalia/Program.cs` starts the ASP.NET Core minimal API, creates the schema on first run, serves `wwwroot` and falls back to the SPA shell. `Marginalia/wwwroot/index.html` is the entry point. The hash selects the screen. Preserve the CSS and script order when integrating another screen.
- `app.js` owns boot, settings, shortcuts, import/export, storage and routing. `render0` reads the hash, sets Life or Finance mode, calls the view and updates the sidebar. A view typically replaces the contents of `#main` and binds handlers. The app uses browser JavaScript with no bundler. Use the existing escaping helper for user text.
- `styles.css` supplies paper, ink, surface, line, accent and typography variables for both themes. Prefer the existing page, button, card, label and picker patterns. Scope new rules to the screen. Shared selectors and keyframe names can affect other screens. Native form controls remain the source of truth for `pickers.js`.
- `Data/Models.cs` and `Data/AppDbContext.cs` define storage. `Endpoints/ApiEndpoints.cs` serves the API. The UI reads and writes one JSON document in `AppState` under key `main`. Separate note, task and import endpoints use different tables. Do not use those endpoints to restore the SPA.
- On local boot, the client reads `marginalia.v1` then requests `GET /api/state`. A successful server document takes precedence. A 204 initializes the server from the local state or samples. A failed initial request leaves the tab in local-only mode. Export changes before refreshing if the server was unavailable.
- Local saves debounce for 150 ms. The client writes the browser cache before sending the entire JSON document to `PUT /api/state`. Writes queue within one tab. Other tabs observe browser storage events. There is no version check, conflict resolution or account isolation on the server. Avoid concurrent edits on separate devices.
- `normalize` supplies defaults for older exports. Add optional fields with safe defaults, preserve unknown fields and read old data before assuming a collection exists. `EnsureCreatedAsync` does not upgrade an existing SQL schema. A relational change needs a migration and recovery plan.
- The local database defaults to `Marginalia/marginalia.db`. Use the `ConnectionStrings__Marginalia` environment variable to point tests or a separate development instance at another SQLite file. Keep the database, WAL files, exports, environment variables, certificates, screenshots and downloaded photos out of Git.

### App savings data contract

`db.referrals[]` contains apps. Each app owns `accounts[]` and optional `coupons[]`. Each account owns `purchases[]`, opening `credit` and optional `credits[]` and `passes[]`. A purchase links to a coupon by `couponId` and a pass by `passId`. Balance and ride counts are derived from the linked purchases. Editing the offer must preserve the actual historical discount.

| Quantity | Rule |
| --- | --- |
| Money | Integer paise internally. Display in INR. A percentage rate of 10% is stored as 1000 hundredths of a percent. |
| Wallet left | Opening credit + later credits − wallet amounts used |
| Purchase savings | Wallet used + coupon or other discount + actual pass discount |
| Paid | Original purchase prices − purchase savings + pass fees |
| Net savings | Purchase savings − pass fees |
| Rides left | Ride limit − linked purchases. A blank limit allows unlimited rides. |
| Eligibility | Start and expiry dates are inclusive. A coupon belongs to the app. A pass belongs to one account. |

For a ₹750 fare with ₹200 wallet credit and ₹75 pass savings, the fare paid is ₹475. If the pass cost ₹99, all-in spending is ₹574 and net savings are ₹176. Credit received but still unused does not increase savings.

### Suggested next work

1. Agree on one screen per branch and use the status reports below to identify gaps. Replace the corresponding `STUB` sections incrementally. Preserve App savings when updating the Apps catalogue and retain the shared mobile rules at the end of `calendar.css`.
2. For changes shared by Today and Tasks, test both screens. For note promotion, verify only unchecked lines become tasks and the backlink survives reload. For savings, test a second SIM and a second app.
3. Before adding hosted sync, design sign-in, per-user data ownership, authorization on every API, durable storage, backups and conflict handling. Keep the current .NET service on loopback. Review the dependency warnings and CSS parity notes in [rebuild notes](rebuild-notes.md).
4. Include routes tested, screenshots with fictional data, data shape changes and known limitations in each pull request. Never upload a real backup as a fixture.

## Public deployment

The public build runs entirely in the browser. It starts with empty collections, shows a browser-only notice, removes the local picker startup exception and omits the SQLite boot and save path. The build script copies only the shell and its referenced CSS and JS with content-based cache keys. A changed asset count or boot boundary needs review.

Run from the repository root with a modern Node.js installation, Python 3 and the test prerequisites listed below.

```sh
node build-public.mjs
node verify-public.mjs
node verify-mobile.mjs
node verify-money.mjs
node verify-net-worth.mjs
node verify-travel.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the static preview](http://127.0.0.1:8080/). Check that two separate browser profiles have independent entries and that reloading retains edits. Only the generated `dist` contents belong on the hosting branch. Never use the repository root, the project directory or a local database as the public web root.

GitHub Pages serves the root of `gh-pages` at [gentlesummer.com](https://gentlesummer.com/). The mobile refinement release builds from `preview/mobile-refinement` and leaves `main` unchanged. Only the generated client belongs on `gh-pages`. Publishing the source branch alone leaves the live site unchanged. Use a clean source checkout and a separate release worktree. The following commands assume the canonical repository is `origin` and the release branch already exists.

Every production push needs a new version, including a rollback. The release build reads the previous version from the fetched `origin/gh-pages` and increments the patch number, starting at `v1.0.0` after `f7548f4`. Rebuilding against the same Pages parent produces the same number. The version travels with the cached HTML, so More and the sidebar show the running version even offline. Plain `node build-public.mjs` produces a preview label and the .NET client shows Dev.

The production branch has a `CNAME` file containing `gentlesummer.com`. GoDaddy manages DNS. The four A records at `@` point to `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`. The `www` CNAME points to `mattaparthikp.github.io`. A normal code release needs no DNS changes. For a fork, use a separate Pages address and leave the production domain on the canonical repository.

```sh
git fetch origin
git switch preview/mobile-refinement
git pull --ff-only origin preview/mobile-refinement
git status --short
git rev-parse HEAD
node build-public.mjs --release
node verify-public.mjs
node verify-mobile.mjs
node verify-money.mjs
node verify-net-worth.mjs
node verify-travel.mjs
git worktree add --detach ../gentle-summer-release origin/gh-pages
rsync -av --delete --exclude=.git --exclude=CNAME dist/ ../gentle-summer-release/
git -C ../gentle-summer-release add -A
git -C ../gentle-summer-release diff --cached --stat
```

Review the staged files, keep any configured `CNAME`, and check that no API, database or local state is included. Confirm the new version in dist/index.html. If Pages advanced, fetch again and rebuild from the new Pages parent before publishing.

```sh
version=$(node -p 'require("fs").readFileSync("dist/index.html","utf8").match(/<meta name="app-version" content="(v[0-9.]+)">/)[1]') || exit 1
git -C ../gentle-summer-release commit -m "Publish gentle summer $version from $(git rev-parse --short HEAD)"
git -C ../gentle-summer-release push origin HEAD:gh-pages
git worktree remove ../gentle-summer-release
```

To roll back a release, restore the previous app changes on the source branch while keeping the versioning code. Run the release procedure again so the rollback receives a new number. Check HTTPS, the storage notice and a fresh browser profile after deployment. Domain DNS, mail routing and certificate provisioning are separate from the source branch.

### Money and savings

Use **Expense** or **Income** below the balance. Enter the amount and a name or category, check the date and account, then save. Category suggestions are editable. Choose **Paid less?** on an expense to add the usual price and an optional note. For a ₹100 item bought for ₹80, enter ₹80 under Paid and ₹100 under Usual price. Spending and the account change by ₹80. Discounts shows ₹20. These comparisons are visible in Money and count once toward virtual wishlist progress.

Tap a transaction to edit or delete it. Undo is available immediately after deletion. Changing the account, amount or direction reverses the original posting first. The two-arrow button records a transfer between accounts, or to or from Outside. Transfers change balances and appear in history but stay out of income, spending and budgets. The app records movements and never initiates payments.

The arrows beside **Money** change the month. Monthly balance equals income minus ledger spending. Drag across the chart, hover with a mouse or use the arrow keys to read the balance on a particular day. The boat and sun move with the selected date. In dark mode the sun becomes a moon. The line shows the balance, with the exact amount in the readout. The **Spending** bar shows the three largest categories and leaves the remaining share uncoloured. Select the tile to see all categories, then tap a category to filter the list. Search matches the name, category, account or amount within the selected month. Use **View all** for older rows.

Tap **Budget** to set a monthly limit. Leave Category blank for the whole month. The **Budget** tile shows the limit, percentage used and amount left or over. A whole-month limit takes priority. With only category limits, the bar measures spending in those categories against their combined limits. Tap a saved limit to change or remove it. Older recurring limits still apply unless overridden for that month.

**Real savings** tracks money already set aside through manual deposits and withdrawals. Recording a discount never creates a deposit.

Comparisons saved in the private book, including older comparisons, keep their paid amount and discount out of the dashboard. Their usual price appears in spending, budgets and the ledger. Accounts always use the amount paid. Saving a visible comparison from the private editor moves it to that book.

The private wishlist uses virtual progress. Discounts fill open wishes in order. Reordering redistributes that progress. Marking an item bought consumes its share of virtual progress. Enter any actual expense separately. Removing a wish releases progress. Removing a comparison restores the actual price in Money. Previous set-aside marks are retained as history and never create deposits.

The private view uses a local PIN screen lock. Data in browser storage, exported JSON and the local development database remains readable. Protect your device and backups. There is no PIN recovery service.

### Install on your phone

1. Open [Gentle Summer](https://gentlesummer.com/) online. If you already have entries, save a backup through **More → Housekeeping → Export JSON** first.
2. On iPhone, use Safari’s Share menu and choose **Add to Home Screen**. On Android, tap the install icon in the header or use Chrome’s **Install app** or **Add to Home screen**.
3. Open the new icon online once so the app can cache its files. Check your entries. If the installed app starts empty, use **Import JSON** under Housekeeping to restore your backup. Import replaces the current data.
4. Open **Money** and tap **Expense**. Enter a name and positive amount, check the date and account, then tap **Add expense**. Confirm the row appears. If saving fails, keep the form open, free storage and retry. Use the month arrows to see older transactions.

Use the same installed app each day. Public entries stay on that device in its browser storage. Private browsing, clearing site data, storage eviction or uninstalling may lose them. Keep regular JSON backups. There is no account sync. The app shell and ledger work offline after setup. External catalogues, map tiles and remote images still need connectivity.

### Data boundaries

A different browser, cleared site data, a switch from localhost to the hosted domain or a domain change can make existing entries unavailable. Export on the old origin first. Import only a trusted backup into a profile you intend to replace. Browser storage is readable by scripts on the same origin. It is unsuitable for secrets or sensitive financial records. The app still contacts external catalogue, image and mapping providers for selected features. See [integration details](04-integrations-status.md).


## Run locally with SQLite

Install the .NET 10 SDK, then run these commands from the repository root.

```sh
cd Marginalia
dotnet run --launch-profile http
```

Open [localhost:5182](http://localhost:5182/). The first launch creates a local database with sample data. The app requires no frontend build or API keys.

Keep the server local. It has no sign-in or user separation. Everyone with access to the server shares its data. The Vault is unfinished. Do not enter secrets. Catalogue and map views can send titles and locations to external services.

## Work on a branch

Fork this repository on GitHub, then replace YOUR-USERNAME with your GitHub username.

```sh
git clone https://github.com/YOUR-USERNAME/gentle-summer.git
cd gentle-summer
git remote add upstream https://github.com/mattaparthikp/gentle-summer.git
git switch -c feature/my-change
```

After editing, review the changes and push your branch to your fork.

```sh
git add -p
git status
git commit -m "Describe the change"
git push -u origin feature/my-change
```

Add new files by name before committing. Open a pull request against `mattaparthikp/gentle-summer` on `main`. Collaborators with write access can clone the original repository and skip the fork and upstream steps.

## App savings

Open [Finance → App savings](http://localhost:5182/#/referrals) or use the App savings link on Apps. Add an app and a separate account for each SIM. Use nicknames or the last four digits since your entries are part of the shared document, local cache and exported backups. Keep passwords and one-time codes out of this tracker.

Each account has its own Credits and Subscriptions sections. Existing wallet totals carry over as opening credit, including any already spent. Use Add credit for each new referral, bonus or cashback. Credit history shows the source, amount and date. The available balance is opening credit plus new credits less wallet use across purchases.

Use Add pass for a subscription. Record the fee, validity dates, discount per ride in rupees or percent, optional ride limit and terms. Each linked purchase uses one ride. Only passes valid on the purchase date with rides left are offered. Adjust the suggested discount for caps or exceptions. Deleting a purchase returns the ride and wallet credit. Paid includes pass fees. Net savings subtracts those fees from redeemed savings. No automatic renewal is assumed.

 Log each purchase at the original price, with wallet credit used and any separate discount excluding the pass discount. An unused bonus stays in the wallet. Only redeemed credit and discounts count as savings. Edits and deletions recalculate totals. Purchases here do not create transactions in This month.

Coupons belong to the app and can be saved before adding an account. Enter the code, optional terms and expiry date. The earliest expiry appears on the app card. Codes remain valid through the date shown. Mark used and Restore handle purchases recorded elsewhere. To log savings, select a coupon when recording a purchase and enter the actual discount including the coupon once. A linked coupon becomes available again if the purchase is deleted or the code is removed, provided it is still valid. Each code is treated as single-use per app.

The custom App savings module is at the end of apps.js and apps.css. Preserve it and the Apps link when replacing the travel catalogue preview. The router adds the Finance link at startup.

## Current checkpoint

The mobile refinement updates the existing six reconstructed screens and the Money preview. The header includes a theme toggle. Buttons and fields use 6px corners and larger panels use 10px corners. Straight ledger rows, thin dividers and a three-colour rule carry through the phone and desktop layouts. The original serif headings, italic Daybook summaries and monospaced labels use compact sizes on phones. Shared styles and dock behaviour live in `Marginalia/wwwroot/mobile.css` and `mobile.js`.

The update retains the existing storage keys and data format. After a release, open the app online, close all tabs and installed windows for the site, then reopen it to activate the new offline shell. Avoid clearing site data. Entries made on a separate preview domain remain there.

See the [Net worth report](03-finance-net-worth-status.md), [Watchlist report](03-watch-status.md), [Calendar report](03-calendar-status.md), [Notes and notebooks report](03-notes-status.md), [Tasks report](03-tasks-status.md), [Today / Daybook report](03-today-daybook-status.md), [integration report](04-integrations-status.md) and [rebuild notes](rebuild-notes.md) for implemented behavior, upcoming screens and known issues. The picker startup exception is intentional for source parity. The older README under wwwroot describes a previous version.

## Browser checks

The tests require Node.js, npm, the sqlite3 CLI and the .NET 10 SDK. From the repository root run

```sh
npm install
npx playwright install chromium
cd Marginalia
dotnet build
node ../verify-pickers.mjs
node ../verify-daybook.mjs
node ../verify-tasks.mjs
node ../verify-notes.mjs
node ../verify-calendar.mjs
node ../verify-watch.mjs
node ../verify-referrals.mjs
node ../verify04.mjs
node ../verify04-app.mjs
node ../verify04-extra.mjs
cd ..
node build-public.mjs
node verify-public.mjs
node verify-mobile.mjs
node verify-money.mjs
node verify-net-worth.mjs
node verify-travel.mjs
```

The integration checks simulate external responses and use isolated test data.
