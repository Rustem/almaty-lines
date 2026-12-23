# How the game works

Read this before changing `src/`. It explains the parts that are not obvious from the code.

## Files

| File | What it holds |
|---|---|
| `src/main.js` | Loads the map and the network, then the game. Everything else may assume they are there. |
| `src/map.js` | `H(x, z)` ground height, streets and their names, the network (`net`). |
| `src/chunks.js` | `City`: streams 256 m squares; near ones get facades, kerbs and collision, far ones one coloured mesh. |
| `src/streetscape.js` | What makes a street: aryks and their slabs, river channels, road paint, railings, fences (into the chunk meshes); shapes of lamps, signals, benches, bins. |
| `src/pool.js` | `Pools`: trees, lamps, parked cars, signals, benches. One draw call per kind for all chunks together. |
| `src/facades.js` | Ordinary buildings: the one wall material, roofs, balconies, air conditioners, shop signs. |
| `src/sheets.js` | What those walls look like, painted: 15 types and a shop floor, 16 cells each. |
| `src/world.js` | What you stand on and walk into: `groundAt`, `on('road' / 'water' / 'grass')`, `pushOut`, `solid`. |
| `src/streets.js` | Cars and walkers on the network; lamps, parked cars and signals per chunk (`furnish`). |
| `src/places.js` | The sights: position, where you arrive, text. |
| `src/landmarks/` | Places modelled by hand, one file each (`kbtu.js` is the example); `index.js` explains the format. |
| `src/transport.js` | Lines, stops, rails and wires, `Vehicle` (how they move, bend and are boarded), arrival prediction. |
| `src/vehicles.js` | What trams, trolleybuses and buses look like, outside and inside, by type and year. |
| `src/koktobe.js` | Gondola on its real line, hilltop park, TV tower. |
| `src/city.js` | `Batch` mesh builder, painted textures and materials. `buildCity()` is **no longer used**: it is the source of the prototype's landmark models until each is moved to its real place. |
| `src/game.js` | Renderer, sky, light, plants, input, player, riding, HUD, map, sound, frame loop, boot. `plant()` fills a chunk. |
| `src/viewer.js`, `map.html` | The baked map without the game, photographed by `tools/mapshots.py`. |
| `tools/osm/` | `fetch.mjs` (downloads, once); `bake.py` (city.json and chunks) with `streetscape.py` (pavements, aryks, crossings, paint), `styles.py` (type, colour, shops of a building) and `roofs.py`; then `net.py` (net.json; reads the chunks, so run it after every bake) with `clear.py` (room beside the lines) and `verge.py` (where wire poles and lamps stand). |
| `poc/` | The original prototype, untouched. |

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
- `level()` flattens the grid under Kok-Tobe's park before anything is built.

## What is real, estimated or placeholder

- **From OpenStreetMap:** streets, names, footprints, trees, signals, metro and gondola line, trolleybus 19, 5 and 1, bus 12.
- **From research** (`docs/research/tram-history.md`): tram routes 4 and 6, their street order and stop names; stop places are estimated.
- **From open elevation data:** ground heights, smoothed.
- **Mapped street details:** 1,502 crossings, benches, bins, fences and their position, 21 km of ditches, river lines and
  the widths of the Esentai and Kishi Almaty (from the weirs across them), lane counts where tagged.
- **Rules, not survey** (`tools/osm/streetscape.py`): pavements where none is mapped, 487 km of aryk, which aryks carry
  water, slab bridges, tree rows, lane lines on untagged main streets, channel depth and steps, weir height, looks of all
  fences, lamps, signals and benches. No bus bays are mapped, so there are none.
- Lines are edited in `data/facts/lines.json`; run `tools/osm/net.py`, then `tools/calibrate.py`.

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
- Balconies, signs, awnings, canopies and air conditioners are separate meshes, shown within `fine` metres.
- Mapped cafes, banks and pharmacies get a sign with the plain word for what they are. Shops between them are seeded.
- To add a type: a painter and a line in `SHEETS`, a palette in `PAINT`, a number in `styles.py`.
- Verified: outlines, tagged floors, colours, years, roof shapes, places of business. Estimated: the type, colours without a
  tag, floor heights, balcony rhythm, sun-screen patterns, seeded shops, every courtyard side.
- `facade()` in `city.js` still makes textures for landmarks. It paints on first use, so unused ones cost nothing.
- **Estimated:** 67% of building heights, 41% of street widths, gondola pylons, the course of bus 140 and bus 2, where trams
  turn at the west edge of the map, colours of the older vehicles, all interiors, which trolleybuses ran in 1992 and 2000.
- **Placeholder:** building facades,
  every landmark's appearance, the hilltop park's layout, the mountain skyline.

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
- **`arrivals()`**: predicts seconds to each stop from distance, stops and junctions on the way.
  The three constants per line were fitted by `tools/calibrate.py` against the simulation. Refit
  them whenever routes, speeds or signals change.
- **Time of day and snow** are a small table of light settings that every material follows.
- **The gondola** (`koktobe.js`): cabins on one closed loop, slow through stations, the player walks
  in and out.

## Known weak spots

- A near chunk is built on the main thread in one go; a slower phone may hitch. Moving it to a worker is the next step.
- Start-up is now spread over ground textures, shader compiling and the first chunks. Measured on a desktop chip slowed
  five times, phone shape: ready in 2.6 s (was 3.9), first picture in 3.6 s (was 4.3). A real phone has not been measured.
- Cars at junctions without signals give way only roughly. Walkers cross without waiting for the light.
- Walkers cross at corners, not on the painted crossings. Kerbs are not lowered at crossings and driveways.
- Lane paint follows the map's lane tags; cars use their own lanes, so on odd lane counts they may straddle a line.
- People are box figures.

## Performance, as measured

Headless Chromium, software rendering, 1000 by 600. These are counts, not frame rates.

| View | Draw calls | Triangles |
|---|---|---|
| Ordinary streets, day (Panfilov, Abay, Kurmangazy, Karasay Batyr, Konaev) | 155 to 250 | 230k to 280k |
| Tole Bi with trams and trolleybuses passing | 170 to 280 | 215k to 270k |
| The same kind of streets at night, from the ground | 160 to 285 | 225k to 255k |
| At the lower gondola station | 250 | 215k |

The city itself takes most of this. On Tole Bi the passing trams and buses added 0 to about 110 calls; each is still
some 30 separate meshes. Earlier views of 380 to 520 calls were not caused by vehicles but by the gondola: its 34 cabins
(8 calls each) and 17 pylons (2 each) were drawn from anywhere in the city. Now cabins farther than 120 m from the camera
are one instanced mesh with a simple shape (`farCabin`), and pylons and ropes are two meshes in all. Kok-Tobe's hilltop
was not measured again. Starting targets, to be validated on a real
mid-range phone: at most about 250 draw calls and 300k triangles in view, 30 fps sustained, first
playable screen within 5 seconds on 4G. The game already lowers its render resolution when the
frame rate drops (`ratio`, `G.low` in `game.js`); keep that safety net.

## Test hooks

`game.js` exposes a `G` object. Tests set `G.stop = true` to halt the animation loop and then drive
the game deterministically:

`G.start()`, `G.step(dt)`, `G.render()`, `G.visible()`, `G.hud()`, `G.reflect()`,
`G.undergrowth()`, `G.go({sx, sz, yaw, top})`, `G.setTod(0..3, true)`, `G.boardV(vehicle, drive)`,
`G.p` (player), `G.ride`, `G.gon`, `G.renderer.info.render`. Opening the page with `?test` also puts `fleet`,
`stops`, `paths`, `cabins`, `LANDMARKS`, `KT` and a few more on `window` (see the end of `src/game.js`). Keep an equivalent of
these hooks through any restructuring; the tests and the promo-video tool depend on them.

Saved progress lives in `localStorage` under `almaty-lines-v1`. The `window.claude?.hot` lines in
`game.js` are a leftover from where the prototype was hosted and can go.
