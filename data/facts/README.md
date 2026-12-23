# Facts

Corrections and local knowledge that map data does not have: a building's real height, a historical street name,
a tram stop that no longer exists. One JSON file per subject. Every entry has:

- `osm`: the OpenStreetMap id it applies to, where there is one
- `value`: what is true
- `status`: `verified` (a source says so), `owner` (the owner remembers it) or `estimated`
- `source`: a link, or who said it and when

These override map data when `public/data/` is built. Fix a wrong building here, not in the generated files.

`eras.json` has another shape: `buildings` (by `osm` ids or `within` [x, z, radius], `from` the year built, `was` what
stood there before), `streets` (`until` the year the old name went), `places`, `look`, and the `rules` for buildings
nobody has dated. Run `tools/osm/eras.py` after editing it.

`line-ends.json` names both ends of every line, for "to Almaty-2" on the strip on board, with a point `toward` which each
lies. Run `tools/osm/guide.py` after editing it.
