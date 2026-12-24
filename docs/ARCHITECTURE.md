# How the game works

Read this before changing `src/`. It explains the parts that are not obvious from the code.

## Files

| File | What it holds |
|---|---|
| `src/main.js` | Loads the map and the network, then the game. Everything else may assume they are there. |
| `src/map.js` | `H(x, z)` ground height, the key of the street one is on (`streetAt`), the network (`net`). |
| `src/names.js` | What every street, stop and sight is called: `label(key)` gives the large and the small name in the year and language shown. See "Names and languages". |
| `src/lang.js`, `src/lang/` | `tr('key', { n })`: every word on the screen, one file per language. |
| `src/chunks.js` | `City`: streams 256 m squares; near ones get facades, kerbs and collision, far ones one coloured mesh. |
| `src/streetscape.js` | What makes a street: aryks and their slabs, river channels, road paint, railings, fences (into the chunk meshes); shapes of lamps, signals, benches, bins. |
| `src/pool.js` | `Pools`: trees, lamps, parked cars, signals, benches. One draw call per kind for all chunks together. |
| `src/facades.js` | Ordinary buildings: the one wall material, roofs, balconies, air conditioners, shop signs. |
| `src/sheets.js` | What those walls look like, painted: 15 types and a shop floor, 16 cells each. |
| `src/era.js` | `YEAR`, `stands()`, `THEN` (how many cars, lamps, kiosks), and what `public/data/eras.json` changes. See "The year". |
| `src/cars-then.js`, `src/kiosks.js`, `src/nameplates.js`, `src/cable1967.js` | Only for earlier years: boxy cars, kiosks, corner name plates, the first Kok-Tobe cable car. |
| `src/world.js` | What you stand on and walk into: `groundAt`, `on('road' / 'water' / 'grass')`, `pushOut`, `solid`. |
| `src/streets.js` | Cars on the network, pavements beside streets (`pavement`); lamps, parked cars and signals per chunk (`furnish`). |
| `src/people/` | The people. `index.js` who is out and what they do, `walk.js` routes and crossings, `paths.js` real footpaths, `look.js` age, face and clothes, `body.js` and `shape.js` the figures, `pose.js` walking and sitting, `crowd.js` drawing. |
| `src/places.js` | The sights: position, where you arrive, and how far their walls are (`nearSight`), for the name card. |
| `src/points.js` | `points()`: every place on the city map in one list (sights, metro, stops, bicycles, scooters, gondola), and what its card says. |
| `src/arrive.js` | `arriveAt(point)`: the only way to jump across the city. Finds where one can stand. See "The city map and arriving". |
| `src/travelmap.js` | The city map on the full screen: drawing, fingers, filters, search, card. `G.travel.open(point?)`. |
| `src/landmarks/` | Places modelled by hand, one file each (`kbtu.js` is the example); `index.js` explains the format. |
| `src/transport.js` | Lines, stops, rails and wires, `Vehicle` (how they move, bend and are boarded), arrival prediction. |
| `src/vehicles.js` | What trams, trolleybuses and buses look like, outside and inside, by type and year. |
| `src/metro/` | The metro. `index.js`: the `METRO` controller, the only part `game.js` calls. `line.js`: line, trains as a function of the clock. `station.js`: the shared platform, stair, escalator and ticket hall; `looks.js`: what makes each station itself. `train.js`, `people.js`, `kit.js` (materials, vaults, arcades), `street.js` (entrances). |
| `src/bikes.js` | Bicycles and scooters: where they stand, the player's ride (`G.bike`), other riders. |
| `src/guide/` | Finding one's way: signs over the stops, "Nearest stop", the trail on the pavement, "Take me there", the strip on board. `G.guide`; see The guide. |
| `src/tap.js`, `tap.css` | "What is this building?", only with `?tap` in the address; see Ordinary buildings. |
| `src/photo/` | Photo mode: `index.js` the mode and its screen, `move.js` how far the camera goes, `picture.js` the large picture, `looks.js`, `frame.js` the strip, `view.js` finished picture and album, `store.js`, `share.js`, `place.js`, `words.js`. `G.photo`; see Photo mode. |
| `src/bikeforms.js` | Their shapes: bicycles, scooter, dock, riders, the player's hands, and the one material for all. |
| `src/koktobe.js` | Gondola on its real line, its two stations. |
| `src/koktobe-park.js`, `src/koktobe-tower.js` | The hilltop park of today; the TV tower and its light at night. |
| `src/sound.js` | All sound, synthesised: see "Sound" below. |
| `src/city.js` | `Batch` mesh builder, painted textures and materials. `buildCity()` is **no longer used**: it is the source of the prototype's landmark models until each is moved to its real place. |
| `src/kinds.js` | Kinds of places and transport, each with its one colour and words. |
| `src/ui.js` | Small helpers for whatever is written on the screen: `el`, `say`, `seen`, `badge`, `metres`. |
| `src/game.js` | Renderer, sky, light, plants, input, player, riding, HUD, map, frame loop, boot. `plant()` fills a chunk. |
| `src/sound-more.js` | The sounds of the metro, bicycles and rain, added through `sound.layer()` and its neighbours. |
| `src/range.js` | The land around the city out to the real crest, its colours and snow, and the air (`AIR`, `hazy()`). |
| `src/outskirts.js` | The city past the edge of the map: invented houses and trees on the real slope, made when somebody comes near. |
| `src/light.js` | Sun position by month and hour, snow line, street lamps, lit windows far off, TV tower lights, rain and snow. |
| `src/viewer.js`, `map.html` | The baked map without the game, photographed by `tools/mapshots.py`. |
| `tools/osm/` | `fetch.mjs` (downloads, once); `bake.py` (city.json and chunks) with `streetscape.py` (pavements, aryks, crossings, paint), `styles.py` (type, colour, shops of a building) and `roofs.py`; then `net.py` (net.json; reads the chunks, so run it after every bake) with `clear.py` (room beside the lines), `verge.py` (where wire poles and lamps stand), `shelters.py` (where stops stand when the usual spot is taken: `net.stand`) and `names.py` (`key_of()`: which place of the table a spelling on the map means; Latin letters where the map has none); `fetch-range.mjs` and `skyline.py` (range.*, the mountains). |
| `tools/osm/eras.py` | eras.json; run it after `bake.py` or after editing `data/facts/eras.json`. |
| `tools/osm/names.py`, `tools/osm/sights.py` | names.json from `data/facts/names.json` (run it after editing the table); sights.json, the walls of the sights (after `bake.py` or a change of `places.js`). |
| `tools/check_words.mjs` | The language files hold the same texts, in their own letters, and nothing is typed into the code. No browser, a second. |
| `tools/osm/walk.py` | walk.json, the footpaths people use; run it after `net.py`. |
| `tools/osm/bikes.py` | bikes.json; run it after `bake.py`. |
| `tools/osm/guide.py` | guide.json, the network for walking directions. Run it last, after `net.py` and `walk.py`. |

Three.js is pinned to 0.160.0. Upgrading changes lighting and colour, so do it as its own change, comparing screenshots.

## Coordinates and height

- Metres from the KBTU portico. **x grows east, z grows south** (towards the mountains), y is up.
- **Game logic measures height from the ground**: 0 is the carriageway, `KERB` (0.14) pavements and lawns. Add
  `H(x, z)` only where something is drawn or a camera is placed. The gondola is the exception: `cableY` and a cabin's
  `o.y` are absolute.
- The ground is flat inside each 64 m terrain triangle, and `bake.py` cuts every surface along those triangles. That is
  why there are no cracks (it also checks that every chunk is covered exactly once), and why `H` must stay exactly this simple.
- `Batch.lift = H` raises a finished mesh onto the ground; `Batch.at(x, z, yaw)` draws in a turned local frame.
- An aryk or a river is a hole in the baked ground; `streetscape.js` builds the channel in it from a centre line or
  cross-sections, and its rim overlaps the edge of the hole. `groundAt` is negative inside. Long flat things (paint,
  slabs) bend at the terrain folds with `folds()`.
- Lamplight on the ground (`lightPools`) is cut along the terrain folds too; a flat square would be swallowed by a slope.
- Nothing may stand in the carriageway: `bake.py` keeps trees, benches and bins behind the kerb, `offRoad()` in
  `streets.js` moves or drops lamps and signals when a chunk is planted, and the `streets` playtest checks the whole map.
- Long things laid on the ground must bend with it: kerbs get a corner wherever the ground leaves the straight line by
  more than 2 cm (`overGround()` in `chunks.js`).
- `level()` flattens the grid under Kok-Tobe's park before anything is built.

## Mountains, air and light

- `tools/osm/skyline.py` turns open elevation data into one mesh (22k triangles, one draw call) from under the city to 48 km,
  detailed only where some viewpoint in the city can see it. Run it after `bake.py`: it joins that ground at the map edge.
  It prints the known peaks against the result; they agree within about 0.2 degrees.
- The vertex shader keeps each point's true direction from the camera and only pulls the distance in, so the skyline is
  right from every street and from Kok-Tobe. Under the streamed city (`LAND.reach`) the mesh steps down out of sight, but only
  as far as the squares are really built (`LAND.built`), or sky shows through the hole;
  past it, `range-city.webp` shows the mapped city from above.
- `airFog()` replaces three.js's fog for every ordinary material by the air of `range.js`, before tone mapping, by distance alone.
  City, mapped city and plain so end in one haze colour. Two different hazes make an edge that looks like a lake.
- In the streets the fog closes the view at `FAR`, and the land fades with it near the horizon only. From 5 m above the
  ground (`G.high`, full at 65 m) the fog opens and the air alone hides things. Air thins with height, so the crest floats above winter smog. Use `hazy()` for
  anything that must stay visible across the city.
- The four times of day get their sun from `sunAt()` for the month: September, or `?month=1` to `12`. Snow uses January.
  The night light (moon) is invented.
- Past the edge of the map the ground, houses and trees are invented (`outskirts.js`); the haze there is thinner than in the
  streets and thins upward (`veil()`), so there is no wall of fog. Anything standing out there needs `hazy(m, true)`.
  Streets that leave the map follow their mapped line, then run straight on; houses, fences and trees keep clear of them.
  Within `reach` the trees are whole (`thicket()`, two draws for all), farther out they are four cards each.
- In a cabin height counts from the lower station (`G.high`), not from the hillside below, or the haze stays shut on the way up.
- `hill()` says where Kok-Tobe and the foothills begin. The same rule runs in the shaders of the near city, the far city and
  the mountains, with one pair of colours per month (`season()`), so a hill keeps its colour across the map edge.
- Broad-leaved crowns have two shapes, with leaves and bare (`crowns()`, `undress()`): bare from November to March and
  whenever snow lies. Bare twigs are blended, not cut out, so that they do not flicker far away; with distance they close
  into dark tufts (`BARE`), or a leafless city looks treeless from above. `uDead` turns lawns and yards brown in those months.
- Snow at night is lit by grey light, not by the blue moon, and lawns and pavements get the same lamp glow (estimated).
- Seen from high up at night the ground goes nearly black (`aloft()`); wide streets have brighter lamps than narrow ones.
- Every street lamp in the city is one `Points` draw, only at night. Lamps and windows stay dark at golden hour. `U.uGlow` in `dress()` warms walls and roads.
- Rain and snow move in their shader; nothing is uploaded per frame.
- **Estimated:** snow line by month, colours of the slopes, haze strength, lamps, houses, fences, trees and the far ends of streets beyond the map, brown of lawns and yards, share of orange lamps,
  most trees on Kok-Tobe (the map has few, photographs show it wooded), colours of the hills by month,
  colours and rhythm of the tower's show.
## The year

`?year=1992` or `2000` shows the city of that year; the title screen and the last button in the game set it and reload,
and `travel()` / `arrive()` bring the player back to the same spot. `main.js` waits for `loadEra()`, which reads
`eras.json` (only for earlier years). It holds buildings and sights; names of the year are in `names.json`.

- **Buildings:** `chunks.js` hands each chunk to `buildingsThen()` as it arrives. A footprint left out there has no
  walls, no collision and no far shape. Some get what stood there before instead. A landmark model goes when all
  footprints in its `skins` are gone; one without footprints uses `from` / `to`.
- **Baked chunks know nothing about years**, so re-baking them is safe.
- **Cars:** a second instanced mesh, `carGeo2`, is there only in earlier years. White parts of a car take its paint.
- **Kok-Tobe:** `KT.old` (before 2015) swaps the supports, stations, cabins and hilltop. Cabins then carry `o.up`.

## What is real, estimated or placeholder

- **From OpenStreetMap:** streets, names, footprints, trees, signals, metro and gondola line, trolleybus 19, 5 and 1, bus 12.
- **From research** (`docs/research/tram-history.md`): tram routes 4 and 6, their street order and stop names; stop places are estimated.
- **From open elevation data:** ground heights, smoothed.
- **Mapped street details:** 1,502 crossings, benches, bins, fences and their position, 21 km of ditches, river lines and
  the widths of the Esentai and Kishi Almaty (from the weirs across them), lane counts where tagged.
- **Rules, not survey** (`tools/osm/streetscape.py`): pavements where none is mapped, 487 km of aryk, which aryks carry
  water, slab bridges, tree rows, lane lines on untagged main streets, channel depth and steps, weir height, looks of all
  fences, lamps, signals and benches. No bus bays are mapped, so there are none.
- **Footpaths** (`walk.json`): real, including 1,449 crossings. How strongly each kind of path draws people is estimated.
- **Bicycles:** station, rack and cycle path positions are OpenStreetMap's. Estimated: scooter bays and their paint, how
  full anything is, all sizes, the scooter's colour, and that the stations of 2016 still work (sources say they stopped
  in 2023).
- Lines are edited in `data/facts/lines.json`; run `tools/osm/net.py`, then `tools/calibrate.py`. `heads` names the two
  ends of a line by their keys in the table of names: that is the direction on cards, boards and buttons.
- **How often vehicles come is ESTIMATED**: one per 1,050 m of line, about every two and a half minutes, for the sake of
  play. A line with `headway_min` in `lines.json` (bus 12: two sources say 16 to 17 minutes) gets half as many. The
  sources for the other lines contradict each other or are from other years (`data/facts/tram-history.json`, `trolleybus-bus.json`).

## Ordinary buildings

- `styles.py` picks a type for each footprint from its tags, floors, width, year, colour and street, and finds the walls that
  face a street. `roofs.py` makes the pitched roof. Both are rules, so change the rule, then run `bake.py`.
- **All walls are one material and one mesh per chunk, near and far.** A wall is a quad whose `uv` counts bays and floors;
  attribute `sty` says type, floors, seed and switches. The shader looks up the cell of the painted sheet for each bay and
  floor, rolls curtains, balcony glazing and night lights, and applies the wall colour only where the sheet says "paint".
- Below the ground floor the bare wall goes on, and `plinth()` puts a stone foot in front, stepping down with the street every
  8 m or so, with vents, low windows or door steps where the street falls away. Shops step every two bays and archways reach
  down to the pavement. All of it is ESTIMATED.
- `roofs.py` first computes the exact hipped roof. Where the outline is too odd it lays a hipped roof on each of the few
  rectangles that make up the building (`k` in the data); gaps stay flat. `bake.py` stops if a mapped hipped or gabled roof is
  missing, and lists the domes, vaults and single slopes that are still drawn flat.
- `chimney()` in `facades.js` finds the ridge from the roof's triangles and uses a spot only if the whole foot is under the
  roof. The playtest checks every house. Do not read meaning into the order of the roof's points. Position ESTIMATED.
- Mapped colours are softened to weathered plaster, greens and blues much more than ochres. A colour in
  `data/facts/buildings.json` is used exactly as written.
- The dice are a small table of bytes that `roll()` reads in JavaScript too: that is how a real balcony stands exactly where
  the shader paints one. **Change the rule in both places.**
- A building the map calls a roof or canopy is type 15: a slab on posts, open underneath.
- Balconies, signs, awnings, canopies and air conditioners are separate meshes, shown within `fine` metres.
- Mapped cafes, banks and pharmacies get a sign with the plain word for what they are. Between them, flats and shop buildings on
  main streets get seeded ones. **Offices, hotels and public buildings (`u`) never do**: only the bays beside a mapped business
  turn into a shop, the rest stays theirs, and they get one lobby (`entrance()`, `porch()`): glass, doors, a roof over the steps,
  on the wall `j` (the street of the address, however far back the house stands). Hotels also have curtains and, today only, a board
  with the plain word for hotel. Position and looks of lobbies are ESTIMATED.
- **`?tap`** shows what is known about a building one clicks or taps, and copies it as one line. `src/tap.js` is loaded only then;
  it asks the outlines and heights of the loaded squares, not the meshes. Its facts are `public/data/cards.json`, written by
  `tools/osm/cards.py` at the end of `eras.py`. With `?tap` the mouse is not captured: drag to look round.
- **`tools/strip.py`** photographs buildings straight on: the seven streets for `docs/streets/`, or `--sheet` for a few, also from
  an older build (`GAME=folder`), which is the quickest before and after.
- To add a type: a painter and a line in `SHEETS`, a palette in `PAINT`, a number in `styles.py`.
- Verified: outlines, tagged floors, colours, years, roof shapes, places of business. Estimated: the type, colours without a
  tag, floor heights, balcony rhythm, sun-screen patterns, seeded shops, every courtyard side.
- `facade()` in `city.js` still makes textures for landmarks. It paints on first use, so unused ones cost nothing.
- **Estimated:** 67% of building heights, 41% of street widths, gondola pylons, the course of bus 140 and bus 2, where trams
  turn at the west edge of the map, colours of the older vehicles, all interiors, which trolleybuses ran in 1992 and 2000.
- **Placeholder:** building facades,
  every landmark's appearance, the hilltop park's layout, the mountain skyline.

## The city map and arriving

- `arriveAt(point)` loads the squares at the other end while the player stays put behind a cover (`settle(far, at)`), then
  looks for a place and only then calls `go()`. If the streets do not load within 25 s the player stays where they were.
  `G.go({sx, sz, yaw})` still puts the player at an exact place, faults and all: it is for tools and tests.
- The rule (`wrong()`, `choose()`): never on a road, in water or an aryk, on metro stairs, rails or against a wall, post,
  trunk or person, nor in a yard without a way out. Then the cheapest place wins, counted in metres: distance from the
  best spot, the floor (`FLOOR`: pavement 0, driveway 3, yard 4, lawn 6), the wrong side of the thing, a post or a back in
  the middle of the view. No road may lie between the player and the point. A sight has its place in `places.js`, chosen by
  eye; the rule moves the player from it only for a fault.
- At a stop one arrives just past the sign, looking back at sign, shelter and the vehicle that comes. At bicycles one stands
  behind the row, within reach of one. Every station and scooter bay has at least one (`row()` in `bikes.js`); a rack that
  never has any is not on the map; an emptied row gets one back when the player arrives.
- `tools/playtest.py arrive-2026-1` to `-6`, `arrive-2000-1`, `-2`, `arrive-1992-1`, `-2` jump to every point and judge the
  spot without using the rule. After changing streets, kerbs, trees or stops, run them.
- The map has two layers. The city is painted into a canvas 110 px larger than the screen and only again when the view has
  come to rest or leaves it; points, vehicles and the player go on top at each move. Nothing runs while the map is closed or
  untouched; while it is open or the player is on the way (`G.arriving`), the game stands still.
- Points closer than 44 px join the most important one among them (`group()`); entrances of one station and stops of one
  name stay one sign. Stops that share a shelter are one point.
- Street names come from `label()` in `names.js`, as on the street sign. The search compares sounds, not letters (`fold()`),
  over every name a place has or had in all three languages (`everyName()`).
- Measured in phone shape (390 x 844, picture 2x) with the processor slowed six times: painting the city takes 19 to 24 ms of script, a
  move 3 to 4 ms, and no frame of a long drag took more than 17 ms. Opening takes 190 ms. The painting itself is done by
  the graphics chip, which a real phone has and the test computer does not: there it takes 120 to 520 ms.

## Names and languages

- **A place is a key** (`dostyk`, `opera`) in `city.json`, `net.json`, `lines.json` and the code. Its names are only in
  `data/facts/names.json`; `tools/osm/names.py` writes the slim `public/data/names.json` and works out which name is large
  and which small in each view, by the rules written in the table. The map's own spellings stay in `data/names-on-map.json`,
  for the tools; a spelling that the table does not know stops the build.
- **`label(key, form)`** gives `{ name, other }`: the name of the year, and "once Lenin Avenue" or "today Dostyk Avenue".
  `form`: `full` as on a sign, `short` for stops and lists, `title` the official one. A street whose name of that time nobody
  knows shows "today ..." and, on the map, today's name in grey. Where there is no Kazakh name the whole label is Russian.
- **Words** are `tr('key', { n })` out of `src/lang/en.js`, `ru.js` and `kk.js`; `{@key}` in a text is the name of a place.
  Elements of `index.html` name their text in `data-t`. Names and numbers stand after a colon, an arrow or in quotes, so that
  nothing has to be declined or counted ("Остановок до выхода: 3"). Never join pieces of words in the code.
- **The language** comes from the player's choice, or else from the browser (`?lang=ru` for tools). It changes without a
  reload: names of stops, lines and sights are getters, and `onLang()` is for what is written only once.
- **Signs in the street do not follow the player** (`signOf()`): stop signs in Kazakh and Russian; boards over the
  windscreens and in the shelters in Kazakh today, in Russian before; corner plates in Russian for 1990-95, in both for
  2000; the metro in three, as it is. Which language stood where in the earlier years is ESTIMATED.
- **The name card** of a sight comes up within 25 m of its walls or of the spot in front of it (`nameCard()` in `game.js`), again after one has been 150 m
  away, and on arrival from the map.
- Tests: `node tools/check_words.mjs`, `tools/osm/check_names.py`, and in the playtest `names-2026`, `names-2000`,
  `names-1992`, `languages`, `cards`, `signs` and `words-phone`, which photographs every situation in Russian and Kazakh.

## Transit by year

- `net.json` holds every line of every year with `since` / `until`; `buildPaths` keeps those that ran in `YEAR`.
- `typeFor` in `vehicles.js` picks the vehicle: yellow articulated tram now, that and the red-and-cream one in 2000, only
  the red-and-cream one in 1992; low-floor green trolleybus and bus now, the boxy high-floor ones before 2010.
- To change a type, edit its row in `MODELS`. All vehicles of a type share their geometry; a vehicle adds only its numbers
  and a range of the shared riders. Each is a few skinned meshes on one skeleton (`vehicleMesh`): sections, door leaves and
  trolley booms are bones, and one material draws body, inside, lamps and signs, told apart by the attribute `kind`. So a
  vehicle close by costs 6 draw calls, shadow included. Interiors are drawn within 45 m, or 90 m for the one you ride.
- `net.py` moves lines sideways where a passing vehicle would come nearer than 0.6 m to a building (`tools/osm/clear.py`),
  mostly round kiosks and shelters that stand in streets of estimated width. It reports `TOO TIGHT` and fails if a tram has
  less than 0.5 m, a bus less than 0.3 m. `tools/playtest.py clearance` checks the same with the real vehicles, every year.
- The long tram is modelled unbent, with z < 0 in its second half. `local`, `toLocal`, `yawAt` and `gradeAt` convert; use
  them instead of `yaw` for anything at a place inside a vehicle. `S.hw`, `S.floor` and `S.eye` differ by type.
- Wire poles and street lamps stand off the asphalt: `tools/osm/verge.py` (called by `net.py`) moves each outward past car
  parks and side roads, or along the street past driveways, and writes the places to `net.json`. Run it again after `bake.py`.
- Track is the material `track`: its paving whitens in snow like asphalt, whatever lies higher than 16 mm (grooves, rails)
  stays clear. `dress(..., swept)` does this for any material.
- Trams run on both tracks in the middle of the street. `h` on a one-way street in `net.json` is the width that cars leave
  to transit coming the other way. Cars wait behind a tram that stands at a stop.

## Parts worth keeping

- **`Batch`** (`city.js`): collects quads per material per 170 m map chunk and emits one mesh each,
  so a chunk of city is a handful of draw calls. The right idea for any generated city.
- **Facade painting** (`facade()`, `stalin()`, `panel5()` ...): each facade style is painted once
  onto four canvases (colour, night windows, height for a normal map, glass mask for reflections)
  and tiled. Cheap and convincing at phone resolution. It could be replaced by PBR texture sets,
  but the four-layer idea (lit windows at night, only glass reflects) should survive.
- **`dress()`**: one shared noise texture adds stains, dirt near the ground, asphalt cracks and snow
  to every material in the shader. This is most of why the city does not look procedurally clean.
- **`Vehicle`** (`transport.js`): follows a closed `Path` sampled every metre, with speed limits
  from curvature, stops, signals, a following distance, and doors that wait for a player in the
  doorway. The player inside a vehicle has a real local position (`G.ride.lx`, `lz`) and collides
  with seat and wall boxes (`userData.walls`), so interiors are walkable while moving.
- **Bicycles** (`bikes.js`): everything standing lives in one grid (`standing`); the nearest are copied into a few
  instanced meshes every 7 m, so taking or leaving one is moving an entry and `dirty = true`. Speed comes from watts per
  kilogram against rolling, air and the real slope. Cyclists' legs turn in the vertex shader. Other riders follow cycle
  paths, else the street edge; cars see them through `G.riders`. Years: docks from 2016, scooters from 2019.
  Shapes are single-sided: a new part in `bikeforms.js` must wind its triangles outwards, or it shows its inside. Bodies
  are one closed `loft`; the city bicycle's rear panel is an outline measured from the 2019 station photo.
- **`arrivals()`**: predicts seconds to each stop from distance, stops and junctions on the way.
  The three constants per line were fitted by `tools/calibrate.py` against the simulation. Refit
  them whenever routes, speeds or signals change. `comingIn(v, s, time)` is the closer look at the last 260 m, with the real
  signal times. **`departures(x, z)`** gives the stop near a place, or null: `{ name, x, z, yaw, stops, lines: [{ mode, no, name, to, waits, stop }] }`, waits in
  seconds, 0 for open doors. Two signs at one shelter are one stop (`stop.group`).
- **Waving** (`nextBy`, `G.wave` in `game.js`, `Vehicle.wave` in `transport.js`): what comes within 15 s is offered and stays
  offered until it has gone by. A wave is a place on the line, not a moment: the vehicle brakes for that metre, or opens
  its doors where it stands when something, often the player, holds it up closer than that. Within 16 m of a sign it
  halts at the sign. `v.waved` makes the driver wait longer, and people at stops ignore such a halt (`v.extra`).
- **Nobody blocks the road for ever:** a vehicle or car that stands 12 s behind the player calls `G.aside`, which walks
  them to the side. After 4 s the card asks them to step off.
- **Time of day and snow** are a small table of light settings that every material follows.
- **People** (`src/people/`): about 90 walkers (62 on phones) plus people at stops, on benches and on board, each a
  unique figure, all in one mesh: one draw call, one for shadows, one for the soft spots underfoot. The CPU writes 8
  numbers x 4 per person into a small texture; the vertex shader bends the joints. Only the index list changes when
  someone comes nearer than 12.5 m (about 2,200 triangles in summer, 2,800 in winter) or leaves (about 550, 700). Steps follow the distance walked, so
  feet do not slide. They wait for red before crossing, and cars and trams stop for people on the road
  (`crossing` in `streets.js`). `BUSY` in `index.js` says how full a place is, how closely people gather there and
  whether it stays full on summer nights (all estimated). A skirt or long coat has its own joint: loose while walking,
  flat on the lap when seated; the leg under it is left out, so nothing can show through. Seated thighs slope as far as
  the soles need to reach the floor (`thigh` in `pose.js`), for seats up to about 0.5 m. Sleeves run over the shoulder
  into the body and share its light there (`yoke` in `body.js`); loose shirts hang from the chest. To add a place to sit, push `[x, z, yaw, seat height]` to `W.seats` (`world.js`), or
  give a landmark `seats`. A vehicle's `userData.riders` are empty marks where a passenger may be seated.
  Children walk in groups with parents or as school friends (9, or 6 on a phone); a pram pusher's arms reach for the bar.
  Look at them with `parade([ids], { far, gap, yaw, walk, sit })` in `tools/look.py`.
- **The gondola** (`koktobe.js`): cabins on one closed loop, slow through stations, the player walks
  in and out.

### The metro

- Underground is **its own `THREE.Scene`**, straightened: z runs along the line from Raiymbek batyr, x across, platform
  floor at 0. While `METRO.inside`, `G.step` moves only the metro and `G.render` draws only that scene, so the city is
  neither simulated nor drawn. `G.p.x`, `G.p.z` keep the matching point on the real map.
- Where a train is depends only on the clock (`trainAt`), so arrival boards are always right. Trains run every 204 s.
- A street entrance is a hole cut in the ground of near chunks (`carve` in `chunks.js`). `groundAt(x, z, y)` goes down
  into it only when the third argument is given, which only the player does. `METRO.clear` keeps props, parked cars and
  passers-by off it.
- Stations are built when a train or the player comes near; two are kept. The shiny floor is a mirrored copy of the
  hall under a slightly clear floor, hidden on slow phones (`G.low`).
- There are no lamps underground. Light is painted: `washed()` in `looks.js` draws a vault's glow and shade as one picture
  (`lightEvery` metres long), and `lit()` materials skip tone mapping, so white stays white. End walls run on behind the
  vault (`over` in `gable`) so that no gap opens where the two outlines differ.
- Pieces of a leaning wall must be cut at the same heights (`Y` in `arcade`), or cracks open between them. Two surfaces
  never share a plane: set one a few centimetres in front (the granite over the slabs in `stair`).
- **Verified** (photos, OpenStreetMap): places and numbers of the 18 entrances, station order, lengths and names, the
  look of the six halls, the glass roof at Auezov Theatre, the front of Zhibek Zholy. **Estimated:** ticket halls, street
  roofs at Raiymbek batyr, Abay and Baikonur, the open stair at Almaly, side platforms of Zhibek Zholy, Almaly and Abay,
  which end the art walls are on, section sizes, wording of announcements. **Invented:** trains turn back just beyond
  Raiymbek batyr and Auezov Theatre, because the map ends there.
- For tools: `METRO.visit(k, x, z, yaw, pitch, y)` stands in station `k` (0 to 5), `METRO.WAYS[i].out(a, b)` is a point
  `a` to the side and `b` metres into entrance `i`.

### The guide

- **For everybody else:** `G.guide.to({ x, z, name })` shows the steps and then leads there, `.nearest()` opens the list,
  `.end()` stops, `.path` holds the points of the way on foot. `game.js` calls `guide.hud()`, `.frame()` and `.draw()`.
- **guide.json** is a network of pavements on both sides, corners, crossings and footpaths. `guide.py` leads each piece
  round houses, fences and water. `graph.js` searches it, `trail.js` tries the next 100 m against what really stands
  there (walls, blocks, pools, the year's landmarks), leads the line round it and closes a piece that cannot be walked.
- **Getting onto the network** (`starts()` in `trail.js`): straight to it if nothing stands between; else out of the yard by
  walking in all directions at once over the real walls, 110 m at the most; up the stairs first for somebody on those of the
  metro. Everything that asks "how far on foot from here" goes through it. A yard that is closed all round has no way out, and
  there the arrow still points at the nearest pavement.
- **Times** are asked in `times.js` and nowhere else; it reads the list behind `departures()`, so guide, stop card and lit
  board always say the same. A stop is a shelter with all its signs (`stop.group`), for the guide, the card and the map alike.
- **plan.js** goes in up to three rides. A further ride must save 45 s, a change is at most 420 m on foot.
- **Nearest stop** sorts by when the player will sit in something. A robot that runs and follows only the arrows was on board
  within two minutes in 62 of 70 starts from ten places in the centre; the slowest took 191 s (it just missed one). It learns whether they run or walk.
- **Underground** (`under.js`) the arrow follows the station's own floors, past the gates to the right side of the platform.
- **Both ways of a line are one loop**, and the stop across the street is the same line: `goes()` in `index.js` asks whether a
  vehicle at some metre of it carries the player to their stop, before it is announced, can be waved down or is stayed on.
- **A way that is looked at** is a `draft`; only Start makes it the trip.
- **It thinks again** when a vehicle or stop is missed, the player strays or boards something else.
- **With the rest of the game:** `G.guide.leads` is true while the banner speaks; the stop card then hides, and the dark card
  above the buttons says only what the guide cannot know (somebody waits for the player to step aside, a waved vehicle
  comes). `G.guide.wants(v)`: on a trip only a vehicle that goes the right way can be waved down. `G.guide.knows(p)`: the map
  card offers "Take me there" only then. A jump across the city ends the guiding.
- ESTIMATED: 48 s from the street to a metro platform, 6 s for each crossing, the wait for a cabin.
- It costs one draw call (the arrows, one instanced mesh) and up to six page elements that are moved, not made again.

### Photo mode

- **Frozen** means that `G.step` hands over to `PHOTO.step` and does nothing itself. So nothing has to be put back but what the
  mode changes: camera, light and weather (`lightNow()`, `relight()` in `game.js`), the yellow arrows on the ground, and the
  hands on a bicycle (`hands()`), which are hidden once the camera stands beside it. `around()` holds what depends on the
  camera's place; the game calls it every step, photo mode only when the camera moves.
- A picture is drawn only when something changes. The game's own quality control rests meanwhile.
- **Where the camera may go** (`move.js`): 3 m from the player, by the rules of the place: street, vehicle, cabin, hall, train. A
  seat allows 0.35 m. A new kind of place needs its own function there.
- **The picture** (`takePicture`): the game's canvas is made larger for one task, drawn four times a fraction of a pixel apart, and
  the average copied; then it goes back to its size before the browser shows anything. A second render target would need a
  second set of shaders, because three.js tone-maps only on the canvas. If the device refuses the size, three quarters and
  half are tried.
- **Looks** are CSS filters on the live canvas; `develop()` does the same sums on the finished pixels. Change `LOOKS` only.
- **Sharing** must begin in the tap itself, so the file is made before the buttons work. Only the file is passed, no words.
- **The album** is IndexedDB `almaty-lines-photos`, as bytes, not Blobs, which some browsers refuse to keep.
- `ADDRESS` in `frame.js` is the web address on every picture. `placeAndYear()` in `place.js` is the only source of names:
  the sight in the middle of the picture (180 m at most, no building before it), else the sight one stands at, else the street.
- **For "Then and now":** `G.photo.take(look, short)` gives `{ canvas, small, place, year }` without a strip, in or out of the
  mode (the canvas is used again by the next call: copy it); `drawStrip(g, w, h, { place, year: '1992 / 2026', only })`, `framed()`,
  `jpeg()`, `preview()`, `fontsFor()` in `frame.js`; `develop(g, w, h, look)`, to which a postcard look can be added;
  `canShare()`, `share()`, `save()`; `store.js` (`G.photo.album`).
- Tests: `tools/playtest.py photo photo-rides photo-picture photo-names photo-names-1992 photo-album photo-layout
  photo-layout-sideways`.

### What lies where on the screen

- **Top edge:** the strip of the line on board, under it the banner of the guide. `--bar` in `guide.css` is their height, `--down`
  how far street sign, options and small map move down for them (not at all from 1,260 px, or on a phone held sideways).
- **Left:** street sign, options (behind one button on phones), the walking stick. **Right:** small map, "Map", "Nearest
  stop", places; at the bottom the stop card, the dark card, the action buttons and Jump. On a phone that column is `--room`
  wide: what `--stick` leaves free.
- **The camera button** stands at the lower right, left of Jump (`#foot`), or above the actions where there is no Jump; under the street sign while a sheet is open (`#cam2`).
- **A sheet** (nearest stops, steps) covers the bottom and hides stick, buttons and stop card. Signs over the stops move
  below whatever stands in the corners (`choose()` in `markers.js`), and fade out rather than cover a button.
- **Two kinds of panel:** dark (`--dark`) for what changes while one looks, paper (`--paper`) for what one reads or presses.
  Yellow is what to press next, red what acts on a vehicle.
- **Colours of transport** are `KINDS` in `kinds.js` for shelters, stop signs, card, strip and both maps: tram red, trolleybus
  blue, bus yellow, metro purple (the M at the real entrances stays red). ESTIMATED; the owner has not confirmed them.
- `tools/playtest.py layout-phone layout-desktop layout-sideways` goes through 24 situations at 390 x 844, 360 x 640,
  1280 x 800, 1000 x 600 and 844 x 390, fails if two things touch, and leaves a picture of each in `tools/out/layout/`.
  `SCENE=wave` takes one. A new thing on the screen belongs in the list in `clashes()`, a new situation in `SCENE`.

## Known weak spots

- A near chunk is built on the main thread in one go; a slower phone may hitch. Moving it to a worker is the next step.
- Start-up is now spread over ground textures, shader compiling and the first chunks. Measured on a desktop chip slowed
  five times, phone shape: ready in 2.6 s (was 3.9), first picture in 3.6 s (was 4.3). A real phone has not been measured.
- Cars at junctions without signals give way only roughly.
- Walkers cross at corners, not on the painted crossings. Kerbs are not lowered at crossings and driveways.
- Lane paint follows the map's lane tags; cars use their own lanes, so on odd lane counts they may straddle a line.
- How busy each place is, and what people wear, are estimates from `docs/research/people.md`. No dogs, umbrellas,
  street sellers or musicians yet.

## Performance, as measured

Headless Chromium, software rendering, 1000 by 600. These are counts, not frame rates.

| View | Draw calls | Triangles |
|---|---|---|
| Ordinary streets, day (Panfilov, Abay, Kurmangazy, Karasay Batyr, Konaev) | 155 to 250 | 230k to 280k |
| Tole Bi with trams and trolleybuses passing | 170 to 280 | 215k to 270k |
| The same kind of streets at night, from the ground | 160 to 285 | 225k to 255k |
| At the lower gondola station | 250 | 215k |
| Kok-Tobe, whole city loaded, worst direction, desktop settings | 306 | 615k |
| The same with phone settings and shape | 93 | 208k |

The city itself takes most of this. On Tole Bi the passing trams and buses added 0 to about 110 calls; each is still
some 30 separate meshes. Earlier views of 380 to 520 calls were not caused by vehicles but by the gondola: its 34 cabins
(8 calls each) and 17 pylons (2 each) were drawn from anywhere in the city. Now cabins farther than 120 m from the camera
are one instanced mesh with a simple shape (`farCabin`), and pylons and ropes are two meshes in all. Kok-Tobe's hilltop
was not measured again. Starting targets, to be validated on a real
mid-range phone: at most about 250 draw calls and 300k triangles in view, 30 fps sustained, first
playable screen within 5 seconds on 4G. The game already lowers its render resolution when the
frame rate drops (`ratio`, `G.low` in `game.js`); keep that safety net.

## Sound

`sound.js` synthesises everything with Web Audio; there are no recordings. Nothing exists until the player taps
(`sound.start()` in `start()`); the Sound button mutes and suspends the audio context, as does hiding the page.
While the context is not running (a call, Siri) nothing is scheduled, or it would all go off together afterwards;
any touch or click wakes it. `sound.update()` runs with the HUD, about six times a second, and reads the world itself (vehicles, cars, walkers, the
ground underfoot, season, time of day); `game.js` only says where the camera is (`sound.connect`). Looping voices are
few and fixed (two nearest trams/buses, four nearest cars, beds, water, people); bells, birds and steps are one-shots.
Inside a vehicle or cabin the street goes through a low-pass filter. Rivers and fountains are real places
(`public/data/sound.json`, from `tools/osm/sound.py`); an aryk along every street is an assumption.

A new system (metro, bikes) adds its sounds without editing the file: `sound.one(name, fn)` with `G.sound(name, at)`,
`sound.layer({build, update})` for a continuous sound, `sound.surface(fn)` for footsteps, `sound.space(fn)` to muffle
the street (a tunnel). The header of `sound.js` gives the signatures.

`tools/soundcheck.py` renders scenes offline, prints peak and loudness and writes WAV files to `tools/out/sound/`.
Every pitch and level is estimated, and as of December 2026 **nobody has listened to it**.

## Test hooks

`game.js` exposes a `G` object. Tests set `G.stop = true` to halt the animation loop and then drive
the game deterministically:

`points()`, `G.arriveAt(point)`, `G.travel`, `G.start()`, `G.step(dt)`, `G.render()`, `G.visible()`, `G.hud()`, `G.reflect()`,
`G.undergrowth()`, `G.go({sx, sz, yaw, top})`, `G.setTod(0..3, true)`, `G.boardV(vehicle, drive)`,
`G.p` (player), `G.ride`, `G.gon`, `G.bike`, `G.renderer.info.render`. Opening the page with `?test` also puts `fleet`,
`stops`, `paths`, `cabins`, `LANDMARKS`, `KT` and a few more on `window` (see the end of `src/game.js`). Keep an equivalent of
these hooks through any restructuring; the tests and the promo-video tool depend on them.

Saved progress lives in `localStorage` under `almaty-lines-v2` (`taught.wave`: the lesson of the first minute was given). The `window.claude?.hot` lines in
`game.js` are a leftover from where the prototype was hosted and can go.
