# Facts

Corrections and local knowledge that map data does not have: a building's real height, a historical street name,
a tram stop that no longer exists. One JSON file per subject. Every entry has:

- `osm`: the OpenStreetMap id it applies to, where there is one
- `value`: what is true
- `status`: `verified` (a source says so), `owner` (the owner remembers it) or `estimated`
- `source`: a link, or who said it and when

These override map data when `public/data/` is built. Fix a wrong building here, not in the generated files.

`names.json` is the one table of names, by period, for every street, stop, square and landmark the player can read. Its
`about` explains the shape and which name each view shows. After editing run `tools/osm/names.py`,
which writes the slim copy for the game, then `tools/osm/check_names.py`. A new street or stop on the map needs its spelling in
`match`, or the build stops and says so. `also` is for the search only.

## `buildings.json`: ordinary buildings

One entry per building, found by `address` ("Abylai Khan 91"; Kazakh, Russian, English and Soviet street names work), by
`osm`, or both. With both, the build also checks that they still belong together. Each value has its own `value`,
`status` and `source`:

| Field            | Value                                                                                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `type`           | `flats`, `house`, `office`, `shop`, `hotel`, `public` (school, clinic, theatre, ministry hall) or `shed`                             |
| `floors`         | a whole number; the height follows from it                                                                                           |
| `year`           | the year it was built                                                                                                                |
| `era`            | when only the period is known: `merchant` (to 1927), `stalin` (1928-58), `khrushchev` (1959-69), `late soviet` (1970-91) or `modern` |
| `colour`, `roof` | wall and roof colour, `#c5d8c8`; used exactly as written                                                                             |

```json
{
  "address": "Abylai Khan 91",
  "type": { "value": "office", "status": "owner", "source": "the owner, 23 December 2026" }
}
```

Flats with a bank or shop below are `flats`: the business changes only the shopfront. A correction beats the map and every
guess, reaches all parts a building is drawn from, and holds in all three years; one built later is left out of the earlier
years. The build stops and says why if a correction no longer finds its building, fits several, or contradicts `eras.json`.

```sh
.venv/bin/python tools/osm/buildings.py "Abylai Khan 91"   # which building is it, what is known, how is it drawn
.venv/bin/python tools/osm/bake.py && .venv/bin/python tools/osm/eras.py
.venv/bin/python tools/osm/check_buildings.py              # seconds; add --streets for the list of guessed buildings
```

The owner's marks from `docs/streets/index.html` come in through `tools/osm/marks.py`, see `docs/DATA.md`.

## `eras.json`

It has another shape: `buildings` (by `osm` ids or `within` [x, z, radius], `from` the year built, `was` what
stood there before), `places` (sights that were not there yet or had another text), `look`, and the `rules` for buildings
nobody has dated. Run `tools/osm/eras.py` after editing it.

The ends of the lines (on card, strip and map) are `heads` in `lines.json`, by their keys in `names.json`; run `tools/osm/net.py`.
