# How the prototype works

Read this before changing `src/`. It explains the parts that are not obvious from the code, and
says plainly which parts are worth keeping.

## Files

| File | What it holds |
|---|---|
| `index.html`, `src/style.css` | Page, HUD, title screen, map overlay, styles. |
| `src/math.js` | `clamp`, `lerp`. Imports nothing. |
| `src/city.js` | Street tables, landmarks list, the `Batch` mesh builder, all canvas-painted textures and materials, collision grid, and `buildCity()` which generates every block. |
| `src/transport.js` | Route paths, stops, rails and wires, vehicle bodies and interiors, the `Vehicle` class, arrival prediction, cars and pedestrians. |
| `src/koktobe.js` | The hill, gondola line and cabins, hilltop park, TV tower, and the low-detail houses that surround the centre. |
| `src/game.js` | Entry point: renderer, sky and mountains, lighting and time of day, trees and grass, input, the player, riding and driving, HUD, map, sound, the frame loop and boot sequence. |
| `poc/` | The original prototype, untouched. Tests can run against it for comparison. |

The code was converted from global scripts to ES modules on 23 December 2026 with no change in behaviour: 19 fixed
views came out pixel-identical and every playtest passed. File boundaries are still the prototype's; do not expect to
preserve them.

**Import cycle.** `city.js`, `transport.js` and `koktobe.js` import each other. Use those imports only inside functions
that run after loading. Anything needed while a module loads belongs in `math.js`. The build does not catch a
mistake here; the page simply fails to start, so run it.

Three.js is pinned to 0.160.0. Upgrading changes lighting and colour, so do it as its own change, comparing screenshots.

## Coordinates and the sloping city

- Units are metres. **x grows east, z grows south** (towards the mountains, which Almaty people call
  "up"). y is up.
- All game logic runs in a **flat** world. The real city climbs towards the mountains, so the whole
  `world` group is drawn through a shear matrix that adds `SLOPE * z` (0.032) to every height.
  Anything that positions the camera by hand must add `SLOPE * z` itself, as `walk()` and
  `rideCam()` do. Kok-Tobe lives in the same sheared space.
- When real elevation data arrives, this shear should be replaced by real ground heights.

## What is real and what is invented

Real, and checked against sources during the prototype session:

- Street names, in Kazakh, Russian and English, with the Soviet-era names shown as "once ...".
- North-south and east-west order of the streets; the Esentai (Vesnovka) river between Baizakov and
  Baitursynov; Bukhar Zhyrau as a boulevard with a planted middle.
- Tram: the network ran 1937 to 31 October 2015; routes 4 and 6 were the last. Route 4 used Tole Bi
  and Baitursynov; Shevchenko carried trams too.
- Kok-Tobe gondola: lower station by the Palace of the Republic on Dostyk, 1,620 m long, 250 m rise,
  about 6 minutes, 17 cabins since the 2016 rebuild (two large cabins from 1967 before that).
  TV tower about 371 m tall on the south-east slope. 30 m Ferris wheel, apple fountain on top.
- Golden Square is roughly Zheltoksan to Kunaev, Abay to Bogenbai/Kabanbai.

Invented or squeezed, and expected to be replaced:

- **The grid.** `NS` and `EW` in `city.js` place 13 streets each way exactly 100 m apart. Real
  blocks are larger and irregular. The playable area is 1,540 m by 1,450 m; the real area is
  several kilometres across.
- Route shapes, the numbers "trolleybus 9" and "bus 2", every stop name and position.
- Kok-Tobe stands about 500 m from Abay/Dostyk instead of about 1.6 km, is 205 m high, and the TV
  tower is about 160 m tall.
- Every building that is not in the `LANDMARKS` list is generated: a style (`st` Stalin-era, `kh`
  1960s panel, `ss` 1970s sun-screen, `md` modern tower) picked by district and a seeded random
  number.
- The yellow spire house was placed on the south-east corner of Panfilov and Tole Bi. The owner was
  asked whether that is the right corner and has not answered yet.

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

## Parts that will not scale

- The whole city is generated at load. Fine for 200 blocks, not for a real centre at full scale.
  That needs data files, chunk streaming and distance-based detail.
- `buildCity()` depends on the exact order of calls to one seeded random generator (`SEED0` exists
  because of this). Adding one call anywhere changes every building after it. Real data removes the
  need for most randomness; what remains should be seeded per object.
- Roads, cars, pedestrians, the mini-map and collision all assume axis-aligned streets from the
  `NS`/`EW` tables. Real streets are polylines at angles.
- Cars drive straight along one street and wrap around. Pedestrians walk around one block and are
  moved when out of sight. People are box figures.
- Collision is a grid of axis-aligned boxes (`solid()`, `pushOut()`).

## Performance, as measured

Headless Chromium, software rendering, 1000 by 600. These are counts, not frame rates.

| View | Draw calls | Triangles |
|---|---|---|
| Typical street | 300 to 700 | 250k to 490k |
| Busy night street | about 870 | about 570k |
| Looking down from Kok-Tobe | about 2,300 | about 1.2 million |

The hilltop view is certainly too heavy for phones. Starting targets, to be validated on a real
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
