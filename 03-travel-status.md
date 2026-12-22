# Travel

`#/travel` lists trips as upcoming, current and past. `#/travel/<id>` opens one trip. Code: `trips.js`, `travel-home.css`, `travel-trip.css`. The world map, place cache and request queue stay in `app.js`.

## What works

| Tab | Behavior |
| --- | --- |
| Plan `days` | One section per day, plus Ideas for places without a day. Add by typing or by pressing Search. Drag the handle to reorder or change day, tap it to choose from a list, or focus it and use the arrow keys. |
| Map `map` | Pins carry the day number. Ideas show a dot. Places added by typing can be found later with Find. If the map cannot load, the list below still works. |
| Bookings `book` | Flight, train, bus and stay. Each appears in Plan on its departure, arrival, check-in, check-out and nights between. |
| Spend `spend` | Budget, planned and spent in INR, from places, bookings and other costs. Nothing is posted to Money. |
| Pack `pack`, Story `story` | A checklist, and notes for a day or the whole trip. |
| Read view | The day after the end date, the trip opens as one page to read. Edit trip returns to the tabs. |

Every change offers Undo. A failed write puts the old value back.

## Data

- `db.trips[]`: `id`, `name`, `place`, `country`, `due` (first day), `end` (last day), `budget`. The older `status` is used only when dates are missing.
- `db.plans[]`: `id`, `parent` (trip), `tab`, `name`, and optional `day`, `est` (planned), `amount` (spent), `note`, `lat`, `lng`, `addr`, `done`. Bookings add `kind`, `from`, `to`, `time`, `endDay`, `endTime`, `ref`. Array order is the order within a day.
- Days are `YYYY-MM-DD` text. A place whose day is outside the trip shows under Ideas and keeps its date.
- Moving a trip without changing its length moves its places and notes too. Bookings keep their own dates.

## Limits

- Place search and the map background need a connection. Search terms go to Nominatim with the destination.
- Bookings have no pins. There are no routes, sharing, attachments or booking import.
- One currency. No time zones: times are shown as entered.
- An arrival date before the departure date is refused, which rules out a few flights across the date line.

## Checks

`node verify-travel.mjs` after `node build-public.mjs`. It uses made-up trips and simulated services, so it does not show that the live map or search service is up.
