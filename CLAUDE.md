# Almaty Lines

A first-person game set in the centre of Almaty, Kazakhstan, that runs in a web browser and has to work on phones.

**The goal:** a close replica of the real city centre and its major sights, full of people, where you can get around
the way people really do: on foot, by bicycle, scooter, tram, trolleybus, bus, metro, and the gondola up Kok-Tobe.

The owner grew up with this city. The point is recognition: someone from Almaty should open it and say "that's my
street". Everything below serves that.

**Today** the game runs on the real street map at real scale (6.4 by 5.6 km) with real ground heights, 14,396 building
footprints, traffic, walkers, trolleybuses, a tram, a bus and the gondola on its real line. Buildings still wear generic
facades, landmarks are plain blocks in the right places, people are box figures, and there is no metro, bicycle or
scooter yet.

## Read before you work on

| Work | Read |
|---|---|
| Anything in `src/` | `docs/ARCHITECTURE.md` |
| Choosing what to do next | `docs/ROADMAP.md` |
| Streets, buildings, routes, terrain | `docs/DATA.md`, `data/facts/README.md` |
| A real place | its folder in `reference/`, and `docs/REFERENCES.md` |
| Adding a model, texture, sound or photo | `assets/README.md` |
| Starting a new system | `docs/OPEN_SOURCE.md`: someone may have solved it already |

Agents in `.claude/agents/`: `city-data` (map pipeline), `landmark-modeler` (one place at a time), `visual-qa`
(independent check after a visible change).

## What good means here

1. **Recognition over decoration.** Correct layout, widths, footprints and heights come first. A plain building in the
   right place beats a beautiful one in the wrong place.
2. **Phones first.** A mid-range phone must hold 30 fps. Budgets are in `docs/ARCHITECTURE.md`.
3. **Nothing that works gets worse.** Walking onto a tram through its doors, moving around inside, sitting, asking for a
   stop, driving, timetables, the gondola, day and night, snow. `tools/playtest.py` protects them; extend it when you
   add behaviour.
4. **Real and invented never blur.** Mark every value as verified, remembered by the owner, or estimated. If you do not
   know what a place looks like, say so; do not make it up.
5. **Fix the rule, not the spot.** Files in `public/data/` are generated. Correct the script or `data/facts/`.
6. **Small playable steps.** Each piece of work ends in something the owner can open on a phone.

## Working with the owner

They are the product lead and the expert on what Almaty looks like, not a programmer. Write in plain language.

**They check major milestones only** (their decision, 23 December 2026). Between milestones, work in a closed loop
without asking:

1. Take the next unticked item in `docs/ROADMAP.md`.
2. Build it. Where the owner's knowledge is missing, take the best-sourced option, mark it `estimated`, and add it to
   the list for the next milestone.
3. Run `npm test`. Take screenshots and compare them with the real place or a real map. Fix what is wrong.
4. After a visible change, get an independent check from `visual-qa`.
5. Commit locally, tick the roadmap, record what was learned in `docs/`. Go to 1.

**Spend wisely** (their request, 23 December 2026). Give agents `model: 'sonnet'` when the task is clear and can be
checked: research to a template, placing listed props, tests, docs. Keep the stronger model for design, hard geometry,
conflicting sources and the final independent check. If a Sonnet result fails its check twice, move that task up.

A milestone is the end of a roadmap phase. Bring screenshots beside references (landmarks are confirmed here, together),
something to open, what is approximate, and the collected questions. Stop earlier only for something that costs money,
publishes anything, needs their accounts, or cannot be undone.

Open questions for them are at the end of `docs/ROADMAP.md`. Until the first is answered, assume today's Almaty with
the old tram brought back.

## Sources and rights

The game will be shared publicly and maybe sold.

- **Map data:** OpenStreetMap, with the credit "© OpenStreetMap contributors" visible in the game. **Elevation:** open
  data only.
- **Google Maps, Street View, Yandex, 2GIS:** a person may look to check a fact. Never download, scrape or trace them.
- **Photos** are for modelling from, never textures, unless the licence allows it.
- **Models, textures, sounds, code:** make them, or use CC0, MIT or similar. Record each in `docs/REFERENCES.md`. No code
  under AGPL or GPL, or without a licence.
- **No real brands**, logos, shop names or adverts. **No likenesses** of real people: statues are plain figures.
- **Music** must be original or licensed in writing.

## Commands

```sh
npm install
npm run dev       # play it, reloads on change
npm run build     # static site in dist/
npm run format    # Prettier
python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt    # once, for the two below
npm test          # builds, then plays the game: rides, gondola, timetable, traffic
npm run shots     # builds, then photographs 23 fixed views into tools/out/, with draw-call counts
```

After a build, `.venv/bin/python tools/shots.py kbtu hotel` takes only those views, `--mobile` uses a phone shape, and
`GAME=poc` in front runs either tool on the original prototype.

Run `npm test` before calling a change done, and look at the screenshots: most mistakes here are visual and no test
catches them. These run on a software graphics chip, so they say nothing about frame rate. Only a real phone does.

## Conventions

- Metres. **x grows east, z grows south** (towards the mountains, "up" in Almaty), y is up.
- Plain JavaScript modules and three.js, no framework. Match the surrounding code.
- No `Math.random()` for anything placed in the world: seed it, per object.
- Create nothing per frame (geometry, materials, textures); share materials and batch meshes.

## Deploying

The live copy is a Netlify site the owner made by drag-and-drop: https://jade-marshmallow-1332bc.netlify.app/.
`netlify.toml` builds and publishes `dist/` once the site is connected to a repository. Never publish without being asked.
