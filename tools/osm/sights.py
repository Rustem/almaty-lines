"""Where the walls of each sight are -> public/data/sights.json { id in src/places.js: [outline in decimetres, ...] }.

    .venv/bin/python tools/osm/sights.py        # after bake.py, or after a change of src/places.js or data/facts/sights/

The name card comes up in front of these walls (src/places.js, nearSight). They are the map shapes listed in
data/facts/sights/*.json; a sight without a file there takes the building that stands on its point. One without any
building (a memorial, the hill) is left out: there the point itself counts."""
import json
import re
from pathlib import Path

from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[2]
NAMES = json.loads((ROOT / 'data/facts/names.json').read_text())['places']
FACTS = {q['slug']: q for f in sorted((ROOT / 'data/facts/sights').glob('*.json')) for q in [json.loads(f.read_text())]}
OPEN = ('glory', 'koktobe')      # no house of their own

built = {}
for f in sorted((ROOT / 'public/data/c').glob('*.json')):
    i, j = map(int, f.stem.split('_'))
    for q in json.loads(f.read_text())['buildings']:
        p = q['p']; g = Polygon([(i * 256 + p[k] / 10, j * 256 + p[k + 1] / 10) for k in range(0, len(p), 2)])
        built.setdefault(re.match(r'[nwr]\d+', q['id'])[0], []).append(g.buffer(0))
every = [g for l in built.values() for g in l]
out = {}
for id_, x, z in re.findall(r"^\s*P\('(\w+)', (-?[\d.]+), (-?[\d.]+)", (ROOT / 'src/places.js').read_text(), re.M):
    if id_ in OPEN: continue
    here = Point(float(x), float(z))
    match = next(p['match'] for p in NAMES.values() if id_ in p['match'].get('places', ()))
    # shapes far from the point belong to the surroundings of the sight, not to it
    own = [g for s in match.get('sights', ()) for o in FACTS.get(s, {}).get('osm', ()) for g in built.get(o, ()) if g.distance(here) < 90]
    walls = own or [g for g in [min(every, key=here.distance)] if g.distance(here) < 60]
    if not walls:
        print(f'{id_}: no building near its point'); continue
    g = unary_union(walls).simplify(1)
    out[id_] = [[round(v * 10) for c in q.exterior.coords[:-1] for v in c] for q in getattr(g, 'geoms', [g])]
    print(f'{id_:15} {"facts" if own else "the building at its point"}, {g.area:.0f} m2, {len(out[id_])} parts, {g.distance(here):.0f} m from the point')
(ROOT / 'public/data/sights.json').write_text(json.dumps(out, separators=(',', ':')))
