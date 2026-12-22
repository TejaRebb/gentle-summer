# Working on gentle summer

A personal notebook that runs in the browser: vanilla JavaScript and CSS, no bundler, no framework. An optional ASP.NET Core server stores the same JSON document in SQLite for local use. Read [HANDOFF.md](HANDOFF.md) for the current checkpoint and [README.md](README.md) for the route table before changing a screen.

## Rules

- This is a public repository. Never commit real names, trips, bookings, exports, screenshots, databases or keys. Use made-up data in tests.
- Work on a feature branch. Do not push to `main` or `gh-pages`, and do not open a pull request, unless asked.
- Add no libraries. Reuse the helpers in `app.js`, the tokens in `styles.css` and the pickers.
- Keep the storage key `marginalia.v1` and the Marginalia names. Old exports must load: add optional fields, set defaults in `normalize`, keep unknown fields.
- Escape user text with `esc`. Treat `save() === false` as a failed write and put the old value back.
- Offer Undo for changes and removals.
- Screens must work from 320px wide, by touch and keyboard, in light and dark, and offline for saved data.
- Send place lookups through `requestPlace`. The map service allows one request a second and forbids search-as-you-type.
- Trip money stays in the trip. Only `addTxn` posts to Money.

## Where things are

| Path | What |
| --- | --- |
| `Marginalia/wwwroot/app.js` | Storage, routing, Today, Tasks, Notes, Calendar, Watch, Finance |
| `Marginalia/wwwroot/trips.js` | Trip planner. See [03-travel-status.md](03-travel-status.md) |
| `Marginalia/wwwroot/money.js`, `money.css` | Money dashboard, transaction editor and budgets |
| `Marginalia/wwwroot/apps.js`, `savings.js` | App savings, Money books |
| `build-public.mjs`, `pwa/` | Public build in `dist`, offline worker |
| `verify-*.mjs` | Browser checks |

A new CSS or JS file needs a tag in `index.html` and a new asset count in `build-public.mjs` and `verify04-app.mjs`. Bump the `?v=` number of every file you change.

## Check your work

```sh
npm install
npx playwright install chromium
npm run build
npm run check
```

`npm run check` runs the five suites that use `dist`. The other suites need .NET 10 and run from `Marginalia/`, as listed in the README. `verify04-app` and `verify04-extra` use short fixed waits and can fail on a slow machine. Compare with an unchanged checkout before blaming your change.

## Skills

`.claude/skills` holds a small pinned set. Use `frontend-ui-engineering` for screens, `test-driven-development` and `debugging-and-error-recovery` for fixes, `incremental-implementation` for larger work and `code-review-and-quality` before a push.
