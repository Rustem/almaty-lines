# How the game works

Read this before changing `src/`. It explains the parts that are not obvious from the code.

## Files

| File | What it holds |
|---|---|
| `src/main.js` | Loads the map and the network, then the game. Everything else may assume they are there. |
| `src/map.js` | `H(x, z)` ground height, streets and their names, the network (`net`). |
| `src/chunks.js` | `City`: streams 256 m squares; near ones get facades, kerbs and collision, far ones one coloured mesh. |
| `src/world.js` | What you stand on and walk into: `groundAt`, `on('road' / 'water' / 'grass')`, `pushOut`, `solid`. |
| `src/streets.js` | Cars and walkers on the network; lamps, parked cars and signals per chunk (`furnish`). |
| `src/places.js` | The sights: position, where you arrive, text. |
| `src/landmarks/` | Places modelled by hand, one file each (`kbtu.js` is the example); `index.js` explains the format. |
| `src/transport.js` | Lines, stops, rails and wires, vehicle bodies and interiors, `Vehicle`, arrival prediction. |
| `src/metro/` | The metro. `index.js`: the `METRO` controller, the only part `game.js` calls. `line.js`: line, trains as a function of the clock. `station.js`: the shared platform, stair, escalator and ticket hall; `looks.js`: what makes each station itself. `train.js`, `people.js`, `kit.js` (materials, vaults, arcades), `street.js` (entrances). |
| `src/koktobe.js` | Gondola on its real line, hilltop park, TV tower. |
| `src/city.js` | `Batch` mesh builder, painted textures and materials. `buildCity()` is **no longer used**: it is the source of the prototype's landmark models until each is moved to its real place. |
| `src/game.js` | Renderer, sky, light, plants, input, player, riding, HUD, map, sound, frame loop, boot. `plant()` fills a chunk. |
| `src/viewer.js`, `map.html` | The baked map without the game, photographed by `tools/mapshots.py`. |
| `tools/osm/` | `fetch.mjs` (downloads, once), `bake.py` (city.json and chunks), `net.py` (net.json). |
| `poc/` | The original prototype, untouched. |

Three.js is pinned to 0.160.0. Upgrading changes lighting and colour, so do it as its own change, comparing screenshots.

## Coordinates and height

- Metres from the KBTU portico. **x grows east, z grows south** (towards the mountains), y is up.
- **Game logic measures height from the ground**: 0 is the carriageway, `KERB` (0.14) pavements and lawns. Add
  `H(x, z)` only where something is drawn or a camera is placed. The gondola is the exception: `cableY` and a cabin's
  `o.y` are absolute.
- The ground is flat inside each 64 m terrain triangle, and `bake.py` cuts every surface along those triangles. That is
  why there are no cracks, and why `H` must stay exactly this simple.
- `Batch.lift = H` raises a finished mesh onto the ground; `Batch.at(x, z, yaw)` draws in a turned local frame.
- `level()` flattens the grid under Kok-Tobe's park before anything is built.

## What is real, estimated or placeholder

- **From OpenStreetMap:** streets, names, footprints, trees, signals, metro and gondola line, trolleybus 19, 5 and 1.
- **From open elevation data:** ground heights, smoothed.
- **Estimated:** 67% of building heights, 41% of street widths, gondola pylons, trolleybus 1's way back along Tole Bi.
- **Placeholder:** the tram's route and stops (waits for `docs/research/tram-history.md`), bus 2, building facades,
  every landmark's appearance, the hilltop park's layout, the mountain skyline.
- Lines are edited in `data/facts/lines.json`; run `tools/osm/net.py`, then `tools/calibrate.py`.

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

## Known weak spots

- A near chunk is built on the main thread in one go; a slower phone may hitch. Moving it to a worker is the next step.
- Start-up spends most of its time painting facade textures, not loading the map.
- Cars at junctions without signals give way only roughly. Walkers cross without waiting for the light.
- There are no lane markings, crossings or bridges yet, and pavements beside streets appear only where mapped.
- People are box figures.

## Performance, as measured

Headless Chromium, software rendering, 1000 by 600. These are counts, not frame rates.

| View | Draw calls | Triangles |
|---|---|---|
| Streets and squares | 140 to 760 | 160k to 330k |
| Riding the gondola | about 330 | about 230k |
| Kok-Tobe park | 180 to 540 | 200k to 230k |

Triangles are near the target; draw calls are still too many on busy streets. Starting targets, to be validated on a real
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
