# Open-source projects to learn from

Checked on 23 December 2026: documentation, file layout and licences were read, but none of these was run. Check the
licence again before copying code, and record anything copied in `docs/REFERENCES.md` with its copyright notice.

## Use these

| Project | Licence | What to take from it |
|---|---|---|
| [chennai-metro-3d](https://github.com/madesh-ops/chennai-metro-3d) | MIT | **The closest template.** `scripts/osm/` goes from an OpenStreetMap extract to 1 km binary tiles, built in a web worker. Also stations you walk through (street, ticket gate, platform, train), tunnels, and a train whose journey is computed once and then played back. Walking uses floor plans, with no physics engine. |
| [transport-simulator](https://github.com/ownerofglory/transport-simulator) | MIT | Several transport modes behind one vehicle registry. `docs/adding-a-city.md` shows routes as data, with elevation and tunnel detection. Good engine/interface boundaries. |
| [JakSim](https://github.com/alexandephilia/JakSim) | MIT | A dense real city built largely by agents. Take the building tiers, the "research the street type once, then sample" method and the rule that evidence is never mixed with invention. Its simulation goes far beyond our needs. |
| [streets-gl](https://github.com/StrandedKitty/streets-gl) | MIT | The reference for turning OSM tags into roofs, roads and junctions (`src/lib/tile-processing`, `src/lib/road-graph`). Its own renderer, not three.js, and last updated in 2025: port ideas, not files. |
| [wasteland-builder](https://github.com/fltman/wasteland-builder) | MIT | OSM to Blender to compressed web tiles, with per-building overrides and Copernicus elevation. Useful if landmarks move to Blender. |
| [toronto-sim](https://github.com/ndroo/toronto-sim) | MIT | Cycling through a real downtown, with bike lanes and traffic that gives you room. For bicycles and scooters. |

## Libraries to consider when the need arrives

| Library | Licence | For |
|---|---|---|
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | MIT | Fast collision against real building shapes, replacing the box grid |
| [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | MIT | Pedestrians finding their way on real pavements, if following the footpath network is not enough |
| [three-player-controller](https://github.com/hh-hang/three-player-controller) | MIT | Third-person view, moving platforms, vehicles. Compare with the existing controller first; ours already walks inside moving trams |
| [glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | MIT | Shrinking models for phones |
| [Horde](https://github.com/sweriko/Horde) | MIT | Very large crowds drawn as impostors. A WebGPU demo, so a technique to study rather than a dependency |

## Look, but do not copy code

- [prague-transport-sim](https://github.com/jnd-cz/prague-transport-sim) is the most serious city tram simulator of
  the set, but it is **AGPL-3.0**: using its code would force the same licence on this game. Its lessons are in our
  rules: pin the raw map data, never edit generated files, fix the rule and not the one wrong spot.
- [gtasf.lol](https://github.com/SimonSaysGiveMeSmile/gtasf.lol) (San Francisco streets as a game) had **no licence
  file** when checked, so its code is not free to use.
