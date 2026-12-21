# gentle summer · Watchlist

Screen 5 of 25. The 25 photographs cover watch.md through line 1154. The implementation follows the active styles, with the final ticket and dot treatment in cin-book2.css. Unused legacy style layers and retired card generators are omitted.

## Using the shelf

Open [Watchlist](https://gentlesummer.com/#/watch/movie) under Life. With shortcuts enabled, 5 opens Movies and W focuses Find. The five routes end in movie, tv, anime, animovie and rewatch. Unknown categories fall back to Movies.

- Type two characters and pause for catalogue results. Use the arrows and Enter to queue, or choose Seen it to log directly. Escape dismisses results. Enter without a result accepts a manual title. Try `The Office (2005) #tv` or `Your Name 2016 #animovie`. An optional rating like `4/5` is removed from a queued title.
- Choose Hype for the verdict ticket, seven priority dots and waiting days. Compact uses multiple columns where space allows. A vote changes priority immediately. Pick one for me chooses among unbooked titles. Upcoming cinema tickets link to the theatre.
- Open Episodes for series or anime. Select a frame to mark it seen, Shift-click to mark through it, or use Next. A second click on a seen frame selects it for rating or Unwatch. With no episode guide, use + Episode or + Season. Finishing a fetched guide offers a shortcut to log it.
- Choose Watched or Finished and give a 1–5 rating or Skip. Undo restores the queue item. Rewatch in the log queues a fresh copy with independent progress and preserves the original viewing.
- Use the corner of a poster to add or replace a cover. Uploaded images become JPEGs up to 360 pixels on the long side. These share the browser storage quota with your data. Keep JSON exports. Title searches and missing artwork can contact external catalogues as described in [Integrations](04-integrations-status.md).

## Handoff

The shared document uses watchlist, watched and settings.watchView. The public site saves to this browser. The local .NET client also saves to SQLite. Legacy season and episode numbers become seen entries. The loading flag is cleared on reload so interrupted requests can retry. A cover selected during a lookup takes precedence.

Watched and Cinemas still have preview interfaces. New cinema bookings supply the ticket fields available in the current form. The full cinema visit lifecycle awaits the cinema screens. The precise Kept and Watched asset schema is pending. For now, a film can credit the first screen whose saved uses have not covered its cost, falling back to the first screen. Accepting the savings prompt adds a use linked by watchId. Cancel skips the credit. Undo removes the linked use.

Run the browser checks from Marginalia after building the project and installing the test dependencies described in the [README](README.md). Use `node ../verify-watch.mjs` for the shelf and `node ../verify04.mjs` for simulated catalogue and episode API responses. The tests use temporary data.
