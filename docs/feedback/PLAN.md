# Player feedback: what is being built

Sketches: `docs/plan-feedback/index.html`. Causes: the reports in this folder; `check.md` corrects them.
Order: getting around with the travel map, then names, then buildings. The taxi waits for the owner's word.

Decided (the owner can overrule): M opens the map, G keeps the doors. Every point is open from the start. Vehicles run about
twice as often as before. In the 1990-95 view every street has its Soviet name, without a modern name beside it.

## How the parts of "getting around" meet

| Part       | Files it owns                                                                                      | What others may call                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Rides      | `src/transport.js`, the waving, boarding and stop-card code in `src/game.js`, `tools/calibrate.py` | `departures(x, z)`: every line at a stop group with waits; `G.wave`                         |
| Guide      | `src/guide/`, `tools/osm/guide.py`, `public/data/guide.json`                                       | `G.guide.to(point)`, `G.guide.nearest()`, `G.guide.end()`, `G.guide.path` for the small map |
| Travel map | `src/travelmap.js`, `src/arrive.js`, `src/places.js`, the big-map code in `src/game.js`            | `points()`, `arriveAt(point)`, `G.travel.open(point?)`                                      |

A point is `{ kind, id, name, x, z, yaw?, lines? }`; kind is one of sight, metro, tram, trolley, bus, bike, scooter, gondola.

Phone screen, 390 x 844: street sign top left, under it one "more" button that holds time, snow, rain, sound and year; small
map top right, "Nearest stop" under it; the guide banner takes the top edge while guiding; the line strip takes it on board;
one large action button at the right above Jump; the stop card hides while a sheet or the banner is open.
