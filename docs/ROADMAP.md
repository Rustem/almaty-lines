# From proof of concept to a real game

**Owner's go-ahead, 23 December 2026:** KBTU confirmed ("looks great"); work through the night approved, results in the
morning, then the time periods. The night's log is `docs/LOG.md`. Publishing was not part of it.

The order matters. Each phase ends with something the owner can open on their phone and judge.
Do not start a phase until the one before it is playable; a half-converted city helps nobody.

## Phase 0: Foundations (short)

The prototype was written without a build step. That constraint is gone, and the next phases need
data files, modules and tests.

- [x] ES modules on Vite, three.js from npm, tests running against the build. Behaviour unchanged.
- [ ] Connect the Netlify site to the repository so every push deploys, with preview links for branches so the owner can
      try changes before they go live. The owner does the account steps; walk them through it in plain words.
- [ ] Get a real frame-rate baseline. Add an on-screen FPS and draw-call readout behind a URL flag
      (`?debug`) and ask the owner to open it on their phone and report the numbers at three spots:
      the start, a busy street, the top of Kok-Tobe. Record phone model and results in this file.
- [x] Show the "© OpenStreetMap contributors" credit somewhere unobtrusive before any OSM data ships.

## Phase 1: The real street layout, at real scale

This is the big one, and it is what "close replica" means. Replace the invented grid with the real
centre from OpenStreetMap.

**Start with one small piece.** Build the blocks around KBTU and the Opera all the way through the pipeline and put
them on the owner's phone before widening the area. Problems with scale, speed and data show up there cheaply.
`docs/DATA.md` says what the data holds and `docs/OPEN_SOURCE.md` names a pipeline worth starting from.

**Area.** At minimum what the owner named: the Esentai/Vesnovka river, Bukhar Zhyrau boulevard,
and the Golden Square blocks from Abay/Dostyk (Lenina) north to Gogol/Dostyk and across to KBTU;
plus what the prototype already has (Panfilov Park, Republic Square, the Opera, the Academy of
Sciences, Hotel Kazakhstan, the Circus and Central Stadium, the Kok-Tobe gondola). Roughly Gogol in
the north to Bukhar Zhyrau/Timiryazev in the south, Baizakov in the west to Dostyk in the east, and
Kok-Tobe beyond. Expect about 4 km by 3.5 km; measure it from the data.

**Pipeline** (`tools/osm/`, output to `public/data/`):

- Fetch with the Overpass API or a Geofabrik extract. Keep raw downloads out of git; commit the
  script and the processed result.
- Project latitude/longitude to local metres around a fixed origin (the KBTU portico is a good
  one). Keep the axis convention (x east, z south) so existing code ports with less pain.
- Roads as polylines with class, name (kk/ru/en and `old_name`), lanes and width where tagged,
  sensible defaults where not. Pavements, crossings, signals, bridges over the river.
- City blocks by polygonising the road network. The prototype's per-block dressing (kerb, grass
  strip, aryk, paving, trees, lamps) should run around real block outlines.
- The Esentai as a real polyline with its concrete channel.
- Elevation from an open DEM, replacing the constant shear.

**Engine changes this forces:** streets at any angle (road meshes, markings, junctions), collision
against polygons, the mini-map and big map drawn from the data, street-name lookup by nearest
segment, and loading the city in chunks around the player with lower detail far away, because the
whole centre cannot be built at start-up.

**Done when** the owner can walk from KBTU down to Abay and across to the Vesnovka on real streets,
every street has its right name, the map screen matches a real map, and the phone frame rate is no
worse than the Phase 0 baseline. Buildings may still be simple boxes on real footprints at this
point.

**Status, 23 December 2026:** the pipeline and engine work and every playtest passes.

- [x] Streets, footprints, trees, water, real heights, chunk streaming, collision, maps, street names
- [x] Cars, walkers, signals, trolleybuses, bus and gondola on the real network
- [x] Lane markings, crossings, pavements beside every street, bridges, the Esentai's channel (looks partly estimated)
- [x] Tram on its researched route
- [ ] Chunk building off the main thread; draw calls under 250 on a busy street
- [ ] Phone frame rate (needs the owner's phone)

## Phase 2: Buildings

- Extrude every OSM footprint. Height from `height` or `building:levels` where present; otherwise
  estimate from type and neighbours and note it as an estimate.
- Assign each building a facade style. Start from the four styles the prototype paints, add the
  ones the centre needs (pre-revolutionary wooden and brick houses, 1930s constructivist, 1980s
  Soviet modernist, glass business centres). OSM `start_date` and `building` tags help; the rest
  needs the owner's eye, street by street.
- Courtyards matter in Almaty: arches into yards, playgrounds, garages, poplars.
- **Landmarks by hand, one at a time, with the owner confirming each against photos.** Priority:
  KBTU and Old Square; the spire house on Panfilov/Tole Bi; Hotel Kazakhstan; Palace of the
  Republic and the Abay monument; the Opera; Ascension Cathedral and Panfilov Park; Academy of
  Sciences; TsUM; Republic Square and the city hall; the Circus; Central Stadium; Arasan baths;
  the Lermontov theatre; the Central State Museum; Green Bazaar if the area reaches it. The
  prototype's versions in `city.js` and the notes in `reference/README.md` are the starting point.
- Raise the material quality where the phone budget allows: physically based materials, an HDRI or
  better sky for lighting, CC0 texture sets for plaster, stone, asphalt and paving. Keep lit
  windows at night and glass-only reflections.

**Done when** the owner recognises each street of the Golden Square from a screenshot without
being told which one it is.

**Status, 23 December 2026:** facades by type, age and colour on every footprint, with shops on real shop streets;
28 landmarks modelled from photos, nearly all checked by an independent reviewer, Kok-Tobe's tower and park among them.
Still plain: the Panfilov promenade, Bukhar Zhyrau boulevard. The owner confirms all landmarks together.

## Phase 3: Transport

**Status, 23 December 2026:**

- [x] Trolleybuses 19, 5, 1, bus 12 and trams on real streets with real stop names; remodelled vehicles
- [x] Unbroken wires; shelters and signs on pavement
- [x] Metro: the 6 stations inside the map, 18 entrances, trains you can ride
- [x] Bicycles and scooters from stands and parking bays; cars stop for riders
- [x] Cars turn at junctions and obey signals; parked cars
- [ ] Vehicle types confirmed by the owner

- Trolleybus and bus routes from OSM route relations, with real stop names and positions.
- The tram no longer exists, so OSM will not have it. Research the historical alignment of routes
  4 and 6 (old maps, transport-history sites, OSM history) and ask the owner what they remember.
  Record what is sourced and what is a guess in `docs/REFERENCES.md`.
- Remodel the vehicles from the owner's photos once the era is settled (see the questions below):
  the tram, the trolleybus and the bus should be recognisable types, without manufacturer badges.
  Keep every interior walkable; improve the interiors, which are the plainest part of the game.
- Keep: walking in through open doors, the driver waiting, sitting, "stop here", waving one down,
  driving with stops and fares, the live timetable at every stop. Refit the arrival prediction with
  `tools/calibrate.py` after routes change.
- Cars that turn at junctions and obey the same signals; parked cars on real kerbs.

### Getting around (player feedback of 23 December 2026, `docs/feedback/`)

- [x] Waving that always ends with open doors; every line on the stop card; about twice as many vehicles
- [x] Signs over the stops, "Nearest stop", arrows on the pavement, "Take me there" by foot, tram, trolleybus, bus, metro
      and gondola, the line strip on board
- [x] A city map to drag and pinch, with filters, search by old and new names, "Go here" and "Take me there"
- [ ] Try all of it on a real phone: speed, pinch, reading the signs in sunlight
- [ ] Names: one table by place, year and language, also for stops and line ends
- [ ] Taxi: a plain yellow car (wanted by the owner, after the names)

### The metro

The owner wants it working, and it is real: Line 1 with 12 stations. Begin with the stations inside the map area.

- Track, stations and entrances from OSM. Tunnel depth is not in the data: research it, and mark guesses.
- First version: walk down a real entrance, reach the platform, board, ride one stop, come up on another street.
  Then the remaining central stations. The stations are richly decorated and people know them, so each one is a
  landmark and follows the same photo confirmation.
- Underground is a separate space: do not draw the city while below ground, or the station while above.
- Reuse the walkable-interior and door logic in `Vehicle`.

### Bicycles and scooters

- Pick up at real rental points (45 in the centre), ride with the walking controls plus speed and lean, leave anywhere.
- They use cycleways, roads and footpaths; pedestrians and cars must react.
- No operator names or logos.
- These need no new map, so a first version can come early, once Phase 1 streets are playable.

### One way to travel

Walking, bicycle, scooter, tram, trolleybus, bus, metro and gondola should share one idea of "get on, ride or steer,
get off", so a new one is data and a model rather than a new system. Later candidates to put to the owner: the
Medeu and Shymbulak cable cars, Kok-Tobe's own rides, taxis.

## Phase 4: People, cafés and street life

**Status, 23 December 2026:**

- [x] Real figures with a walk, clothes by season and year, families, prams, passengers
- [x] Street sound for transport, people, water, birds, rain, metro. **Nobody has listened to it yet.**
- [ ] The new figures on metro platforms (still the simple ones)
- [ ] Cafes to walk into, street sellers, dogs, umbrellas
- [ ] The missing restaurants and cafés, asked for by the owner on 23 December 2026, after the player feedback work. The map
      data in `data/raw/places.json` places about 1,000 (388 cafés, 329 restaurants, the rest bars and quick food). Plain
      signs by kind only, no real names.

- Replace the box figures. Low-polygon people with a walk cycle, a few body types and clothes for
  each season, seated passengers and café customers. This is the single most visible weakness now.
- Cafés where café streets really are (Panfilov promenade, Tulebaev, Kabanbai Batyr), with
  terraces, umbrellas, evening lights and a few interiors to walk into. Invented names.
- Kiosks, kvass barrels, flower sellers, benches, fountains that run, pigeons.
- Street sound: tram bell and wheel clatter, trolleybus whine, fountains, the river, birds, café
  murmur. Somebody has to listen to it on a real device; say so if you could not.

## Phase 5: Kok-Tobe at its real place and size

Move the hill, stations and tower to their true positions and proportions using the DEM, with the
gondola at its real 1,620 m. Decide with the owner whether the ride takes the real six minutes or
is shortened. The view from the top has to be affordable on a phone, which means a dedicated
low-detail city for distance.

## Time periods (asked for by the owner, 23 December 2026)

Play and look at the city as it was: **Now, 2000, 1990-95**. `src/era.js` holds the year; `?year=1992` works already.

- [x] Choose the period on the title screen, and in the game, on the same spot
- [x] Landmarks and other buildings appear and disappear by year (`docs/research/eras.md`; most undated towers go by a rule)
- [x] Transport of the time: tram network and old rolling stock, no metro before 2011
- [x] The old two-cabin Kok-Tobe cable car (before 2015; towers and hilltop estimated)
- [x] Street names and name plates, cars, kiosks, lamps of the time
- [x] Clothes of the time
- [ ] Trees, banners and flags of the time; roads that were not built yet
- Every dated fact goes in `data/facts/eras.json` with its source and `verified` or `estimated`

## Phase 6: Making it a game people keep

- [ ] Photo mode, then "Then and now" postcards (asked for by the owner, 23 December 2026): `docs/plan-photo/`

Until now it is a place to wander. Ideas to put to the owner, not to build unasked: a driver's
shift with a timetable to keep; a passport of places to stamp (already started: 16 landmarks);
photo spots; seasonal events; an "Alma-Ata then / Almaty now" switch. Then onboarding, settings,
languages (Russian and Kazakh matter for this audience), saving, loading screens, a share image,
and a launch page. The promo-video tool in `tools/reel/` films real gameplay for adverts.

## Found by the independent check, 23 December 2026

- [ ] Panfilov before 2017: an ordinary street with ditches and parked cars. In 1992 and 2000 the game still shows today's promenade.
- [ ] Private houses under the gondola stand on bare ground; they need gardens and fences.
- [ ] Hand straps in the tram and trolleybus are too large. At a tram with open doors the button should invite you in.
- [ ] Tulebaev is too dark at night. Metro passengers are still the old simple figures.

## Questions for the owner

About single places: `docs/QUESTIONS.md`. What was shown at the first milestone: `docs/milestone-1/index.html`.

Ask these in plain words, with pictures where you can. The first changes almost everything else.

1. **Which Almaty?** The prototype mixes eras: Soviet street names, an old tram that stopped in
   2015, the 2016 gondola and modern towers. The metro (opened 2011) and
   scooters rule out a purely Soviet city. Suggested default: today's Almaty with the old tram brought back. Soviet Alma-Ata of the 1980s, the city of about
   2005 to 2015 when the last trams ran, today's city with the tram brought back, or a deliberate
   "city of memory" that mixes them?
2. **Real size or shortened walks?** At true scale KBTU to Abay is a 20-minute walk. Real scale is
   the faithful choice and makes transport meaningful; a run button and the trams make it bearable.
3. **Which corner is the spire house on** at Panfilov and Tole Bi?
4. **Which tram, trolleybus and bus** do they picture? Ask for photos.
5. **Where should the tram run?** What do they remember of routes 4 and 6?
6. **Getting around:** are the colours right (tram red, trolleybus blue, bus yellow, metro purple)? Are the ends of the lines
   what people say ("to Almaty-2", "to Orbita"), and what did the signs say in 2000 and 1992? Bus 12 comes half as often
   as the rest, because two sources say 16 to 17 minutes: keep it so? May "Nearest stop" name a metro station first when
   that is quicker? Should the city map show buildings when zoomed in?
7. **Phones only, or desktop as an equal?** And which phones do the people they want to reach use?
8. **Is this free, and will it stay free?** It affects music licensing, asset choices and hosting.
