# What open data exists for Almaty

Counts from OpenStreetMap on 23 December 2026, for the box 43.225–43.270 N, 76.905–76.985 E (roughly the centre).

| | Count | Meaning for the game |
|---|---|---|
| Buildings | 11,130 | Footprints are there |
| ...with number of floors | 3,159 (28%) | The rest need a rule, neighbours or a correction |
| ...with exact height | 413 (4%) | |
| ...with colour | 878 (8%) | |
| Roads / footpaths | 7,232 / 10,135 pieces | Enough to walk and route on |
| Cycleways | 191 pieces | |
| Bicycle rental points | 45 | Places to pick up a bike |
| Trees | 1,312 | Far fewer than reality; `tools/osm/streetscape.py` adds rows along named streets |
| Traffic signals / bus stops | 337 / 385 | |

For the whole city:

- **Metro:** Line 1 in both directions, all 12 stations and about 40 entrances. The newest station, Kalkaman
  (Qalqaman), opened on 1 December 2026.
- **Trolleybus:** route relations for 1, 5, 6, 7, 9, 11, 19 and 25. Check which still run.
- **Kok-Tobe:** the gondola line and both stations.
- **Tram:** no route. It closed in 2015. Rails on Tole Bi were being removed in 2026 for a planned light-rail line
  whose opening date sources disagree on (2027 or 2029). The old alignment needs research.
- **Timetables:** no official open feed (GTFS) was found, so frequencies are ours to estimate and label.
- **Scooters:** no parking data was looked for yet.

## Sources

- Map: [Geofabrik's Kazakhstan extract](https://download.geofabrik.de/asia/kazakhstan.html). Download once, record the
  date, and work from that copy. The public Overpass server is fine for a quick question, but it refused a request
  after a handful in one session, so no script may depend on it.
- Elevation: Copernicus GLO-30, or the Terrarium tiles on AWS Open Data. Both describe about 30 m steps: right for the
  city's slope and Kok-Tobe, too coarse for kerbs.
- Every shipped version must show "© OpenStreetMap contributors". Data derived from OSM and published stays under
  the ODbL; keep it in separate files from our own code and art.

## Water you can hear

`tools/osm/sound.py` writes `public/data/sound.json` from `data/raw/`: open stretches of river and stream (culverts are
silent) and the fountains, jets close together counted as one. Run it after a new `fetch.mjs`. Aryks are mostly not
mapped, so the game assumes one along every street (estimated).

## Finding the way

`tools/osm/guide.py` writes `public/data/guide.json`: 25,389 points and 39,460 pieces of pavement, crossing and footpath, 1,058 km,
from `net.json`, `walk.json` and the baked houses, fences and water. It is ODbL data like the map (credit in the file). Run
it last, after `net.py` and `walk.py`, and after every bake.

- **From the map:** footpaths, crossings, streets, metro entrances, stops of the lines with an OpenStreetMap relation.
- **Estimated:** pavements where none is mapped, that a street can be crossed at every corner (6 s each), 48 s from the
  street to a metro platform, the wait for a gondola cabin.
- **Ends of the lines** ("to Almaty-2 station") are `heads` in `data/facts/lines.json`, today's names in every year.
- **How often vehicles come** (about every two and a half minutes, bus 12 every four and a half) is made up for the sake of
  play: the sources contradict each other. The arrival times on the boards were fitted to the game, not to the city.
- **The city map** needs no file of its own: `city.json`, `net.json`, `bikes.json` and, for former names in the search, `eras.json`.
  Holes in parks are kept as rings (`green`, filled even-odd).
