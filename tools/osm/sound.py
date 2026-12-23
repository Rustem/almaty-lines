"""Where running water is heard: rivers and fountains from data/raw/ into public/data/sound.json.

    .venv/bin/python tools/osm/sound.py

rivers:    open stretches of river and stream (culverts and tunnels are silent), [x,z, x,z ...] in whole metres
fountains: [x, z, radius]; jets within 20 m of a larger one count as part of it (radius at most 25 m)
Data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import json, math
from shapely.geometry import LineString
from geo import RAW, ROOT, xz

load = lambda n: json.loads((RAW / f'{n}.json').read_text())['elements']
pts = lambda g: [xz(p['lat'], p['lon']) for p in g if p]

rivers = []
for e in load('streets'):
    t = e.get('tags', {})
    if t.get('waterway') in ('river', 'stream') and t.get('tunnel') in (None, 'no'):
        line = LineString(pts(e['geometry'])).simplify(3)
        rivers.append([round(v) for p in line.coords for v in p])

found = []
for e in load('places'):
    if e.get('tags', {}).get('amenity') != 'fountain': continue
    if e['type'] == 'node': p = [xz(e['lat'], e['lon'])]
    elif 'geometry' in e: p = pts(e['geometry'])
    else: p = [q for m in e.get('members', []) for q in pts(m.get('geometry') or [])]
    if not p: continue
    xs, zs = [q[0] for q in p], [q[1] for q in p]
    found.append(((min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2, max(1.0, (max(xs) - min(xs) + max(zs) - min(zs)) / 4)))

groups = []
for f in sorted(found, key=lambda f: (-f[2], f[0], f[1])):
    g = next((g for g in groups if math.hypot(f[0] - g[0], f[1] - g[1]) < 20 + g[2]), None)
    if g: g[2] = max(g[2], math.hypot(f[0] - g[0], f[1] - g[1]) + f[2])
    else: groups.append(list(f))
    for g in groups: g[2] = min(g[2], 25)
fountains = sorted([round(v) for v in g] for g in groups)

out = ROOT / 'public' / 'data' / 'sound.json'
out.write_text(json.dumps(dict(rivers=rivers, fountains=fountains), separators=(',', ':')))
print(len(rivers), 'river stretches,', len(fountains), 'fountains,', f'{out.stat().st_size / 1e3:.0f} kB')
