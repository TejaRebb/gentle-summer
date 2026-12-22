# gentle summer · 04 integrations

The ten photographs cover the document through line 490. The supplied excerpts and behavior tables informed the implementation. Full JavaScript and screen CSS comparisons await the appendix.

## What the browser sends

- Watchlist and Watched send searches and missing-cover titles to iTunes, TVMaze and Jikan. Kitsu handles failed Jikan searches. Wikipedia, Wikidata and Commons supply fallback artwork. The page caches successful searches. Failed poster lookups wait 24 hours before another attempt. Series use up to four Wikipedia queries as shown in the code. TVMaze and Jikan episode lists persist with the title.
- Travel sends home and place queries to Nominatim. Inside a trip, a search is sent only when Search or Find is pressed. The default home is Hyderabad, India. Coordinates persist with the notebook. Local storage holds silhouettes in marginalia.shapes2 and the Natural Earth outline in marginalia.land. A shared queue spaces Nominatim requests by at least 1.1 seconds within this tab, including country retries. Each request gives up after 12 seconds.
- Restaurants and the trip map load Leaflet 1.9.4 from unpkg and use OpenStreetMap tiles. Saved coordinates produce pins. The empty view centres on Bengaluru. Q2 keeps detail geocoding and location controls hidden.
- Apps includes 26 bus and 27 hotel destinations. These are editable static links. Coupon examples come from the photos and have not been checked for current validity.

## Decisions and limits

Q16 retains the unpinned Natural Earth source, the original omission of TVMaze attribution and static booking links. Review attribution before public distribution. Q1 retains the known picker startup exception. The app queues state writes within each tab after two simultaneous first saves caused a SQLite duplicate-key error in testing. This leaves the backend unchanged and does not resolve conflicts between tabs.

Watched log cards, travel layouts, restaurant grading and launcher copy remain provisional. Vault login links await the Vault screen. The Vault is still locked. A failed initial state request leaves edits local for that session. The app has no offline page loader.

## Verification

Chromium passed catalogue, fallback artwork, cache, keyboard, episode, Leaflet retry, marker, coordinate, reverse polygon, pacing, launcher count, edit persistence and offline entry checks. The app suite passed 160 route, viewport and theme combinations, plus import, sync, reminder and failed-startup checks. Tests used isolated databases and simulated external responses. They did not verify live service availability or open the booking sites.

After building the project with .NET 10, run the following from Marginalia with Node, Playwright and Chromium available. The app suite also uses the sqlite3 CLI.

```sh
node ../verify04.mjs
node ../verify04-app.mjs
node ../verify04-extra.mjs
node ../verify-pickers.mjs
```
