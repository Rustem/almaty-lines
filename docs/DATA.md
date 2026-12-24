# What open data exists for Almaty

Counts from OpenStreetMap on 23 December 2026, for the box 43.225–43.270 N, 76.905–76.985 E (roughly the centre).

|                             | Count                 | Meaning for the game                                                             |
| --------------------------- | --------------------- | -------------------------------------------------------------------------------- |
| Buildings                   | 11,130                | Footprints are there                                                             |
| ...with number of floors    | 3,159 (28%)           | The rest need a rule, neighbours or a correction                                 |
| ...with exact height        | 413 (4%)              |                                                                                  |
| ...with colour              | 878 (8%)              |                                                                                  |
| Roads / footpaths           | 7,232 / 10,135 pieces | Enough to walk and route on                                                      |
| Cycleways                   | 191 pieces            |                                                                                  |
| Bicycle rental points       | 45                    | Places to pick up a bike                                                         |
| Trees                       | 1,312                 | Far fewer than reality; `tools/osm/streetscape.py` adds rows along named streets |
| Traffic signals / bus stops | 337 / 385             |                                                                                  |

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
- **Ends of the lines** ("to Almaty-2 station") are `heads` in `data/facts/lines.json`, by their keys in the table of names.
- **Names** are all in `data/facts/names.json`. `names.py` makes the copy for the game; `city.json` and `net.json` hold only keys, and
  `data/names-on-map.json` what the map itself calls the streets. `sights.json` holds the walls of the sights (`sights.py`).
- **How often vehicles come** (about every two and a half minutes, bus 12 every four and a half) is made up for the sake of
  play: the sources contradict each other. The arrival times on the boards were fitted to the game, not to the city.
- **The city map** needs no file of its own: `city.json`, `net.json`, `bikes.json` and `names.json`.
  Holes in parks are kept as rings (`green`, filled even-odd).

## What a building is used for

`tools/osm/buildings.py` settles the use first, `tools/osm/styles.py` then picks the design. In this order:

1. A correction in `data/facts/buildings.json`.
2. The outline's own labels: `building=office` and the like, then `office`, `shop`, `amenity`, `tourism`, `healthcare` and a
   name with "business centre", also where the outline only says `building=yes`.
3. What is inside it, for outlines that say nothing more than `building=yes`. **Estimated.** The rule was measured on
   buildings whose use the map does state: in four or more floors a single office (42 flats to 20 business buildings), shop
   (328 to 14), bank (33 to 16) or hostel (7 to 0) is mostly a tenant in flats, so it settles nothing. Government offices,
   universities, malls and business centres do; hotels and two offices are close to an even bet. In one or two floors a
   shop is a shop.
4. A guess from size, floors and place, nearly always housing.

Offices, shops, hotels and public buildings never get a design with balconies, laundry or air conditioners; flats never get
office windows. One design is stronger than the use: a protected house of old Verny (`historic=manor`, `house` or `building`, at most
two floors, not dated 1928 or later) keeps the merchant's design whoever works in it, like Kyzyl-Tan and Zhibek Zholy 99
(`old_house()` in `styles.py`). Where such a house has no floors on the map it is given at most two. ESTIMATED as a rule. A known year picks the design of its time within the use. Points inside flats change only the shopfront,
with general signs: no name of a business reaches the game. `u` in the chunk files holds the use (+10: from step 3).

Shop and office points are in `data/raw/uses.json` (2,050 on 23 December 2026), fetched by `tools/osm/fetch.mjs`. Without
that file the build still works, says so, and step 3 finds less.

`tools/osm/check_buildings.py` tests all this in seconds, in all three years, with the game's own year code.

After a change to the rules or corrections, rebuild with `bake.py`, `eras.py` and `skyline.py` (its view from above colours
roofs by design). The routes, walks and bicycles depend only on outlines and stay as they are.

## The owner's word on buildings

1. `docs/streets/index.html` shows both sides of the seven streets, building by building, as the game draws them. It opens from
   disk. Marks stay in that browser; "Copy all marks" gives the text to send. A single building can be asked in the game with `?tap`.
2. `pbpaste | .venv/bin/python tools/osm/marks.py` shows what the text would change, `--write` puts it into
   `data/facts/buildings.json` with status `owner`. It refuses what is unclear, with the reason: a wrong address or id, a note that
   sounds unsure, a building marked twice, a contradiction to a verified value or an earlier word of the owner.
3. Then `bake.py`, `eras.py`, `skyline.py`, `check_buildings.py`, a build, and `tools/strip.py --street NAME` for the new pictures.
