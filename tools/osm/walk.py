"""Turns data/raw/ into public/data/walk.json: the footpaths, park alleys, pedestrian streets and crossings people use.

    .venv/bin/python tools/osm/walk.py       # after net.py, whose streets it needs to know where a path meets a road

nodes   [x, z] in whole decimetres
edges   [a, b, width dm, share, road, points...]: node numbers; how much a metre of it draws people (estimated, see DRAW);
        the net.json edge it crosses or -1; the points between a and b in dm, each as a step from the one before
Pavements that OpenStreetMap does not draw are not here: src/streets.js keeps people beside those streets.
Data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import collections, json, sys
from shapely import STRtree
from shapely.geometry import LineString, Point
from shapely.ops import substring
from geo import RAW, ROOT, xz

DRAW = dict(pedestrian=5, sidewalk=3, footway=1, path=.4)
WIDTH = dict(pedestrian=6, footway=2.4, path=1.6)
city = json.loads((ROOT / 'public/data/city.json').read_text())
net = json.loads((ROOT / 'public/data/net.json').read_text())
S = city['chunk']
X0, Z0, X1, Z1 = city['i0'] * S + 6, city['j0'] * S + 6, city['i1'] * S - 6, city['j1'] * S - 6
inside = lambda p: X0 < p[0] < X1 and Z0 < p[1] < Z1
load = lambda n: json.loads((RAW / f'{n}.json').read_text())['elements']

roads = [LineString([(e['p'][i] / 10, e['p'][i + 1] / 10) for i in range(0, len(e['p']), 2)]) for e in net['edges']]
tree = STRtree(roads)

pieces, use, pos = [], collections.Counter(), {}        # [nodes, kind, width, crossing]
for e in load('streets'):
    t = e.get('tags', {}); k = t.get('highway')
    if e['type'] != 'way' or k not in WIDTH or t.get('area') == 'yes' or t.get('access') in ('private', 'no') or t.get('indoor') == 'yes': continue
    if t.get('tunnel') not in (None, 'no') or str(t.get('layer', '0')).startswith('-') or str(t.get('level', '0')).startswith('-'): continue
    if t.get('bridge') not in (None, 'no'): continue        # there are no footbridges in the game yet
    try: w = min(16, float(t['width']))
    except (KeyError, ValueError): w = WIDTH[k]
    kind = 'sidewalk' if t.get('footway') == 'sidewalk' else k
    run = []
    for n, g in list(zip(e['nodes'], e['geometry'])) + [(None, None)]:
        p = xz(g['lat'], g['lon']) if g else None
        if p and inside(p): run.append(n); pos[n] = p; continue
        if len(run) > 1: pieces.append([run, kind, w, t.get('footway') in ('crossing', 'traffic_island')])
        run = []
for run, *_ in pieces:
    for i, n in enumerate(run): use[n] += 1 if 0 < i < len(run) - 1 else 2
parts = []
for run, *r in pieces:
    cut = [run[0]]
    for n in run[1:]:
        cut.append(n)
        if use[n] > 1: parts.append([cut, *r]); cut = [n]

fresh = -1
out = []                # [a, b, line, kind, width, road]
for run, kind, w, crossing in parts:
    line = LineString([pos[n] for n in run])
    if line.length < .5: continue
    hits = []
    for i in tree.query(line):
        x = line.intersection(roads[i])
        for q in getattr(x, 'geoms', [x]):
            if q.geom_type == 'Point': hits.append((line.project(q), int(i), net['edges'][i]['w']))
    hits.sort()
    if crossing and line.length < 45:
        out.append([run[0], run[-1], line, kind, w, max(hits, key=lambda h: h[2])[1] if hits else -1]); continue
    # a path drawn straight over a road: the part on the carriageway becomes a crossing
    at, a = 0, run[0]
    spans = []
    for s, i, rw in hits:
        lo, hi = max(0, s - rw / 2 - 1.2), min(line.length, s + rw / 2 + 1.2)
        if spans and lo < spans[-1][1] + 1: spans[-1][1] = max(hi, spans[-1][1]); continue
        spans.append([lo, hi, i])
    def node(s):
        global fresh
        if s <= .05: return run[0]
        if s >= line.length - .05: return run[-1]
        fresh -= 1; q = line.interpolate(s); pos[fresh] = (q.x, q.y); return fresh
    for lo, hi, i in spans:
        b, c = node(lo), node(hi)
        if lo - at > .3: out.append([a, b, substring(line, at, lo), kind, w, -1])
        out.append([b, c, substring(line, lo, hi), kind, w, i]); at, a = hi, c
    if line.length - at > .3: out.append([a, run[-1], substring(line, at, line.length), kind, w, -1])

# leave out short stubs to doors, then islands too small to walk about in
again = True
while again:
    deg = collections.Counter(n for e in out for n in e[:2])
    keep = [e for e in out if e[0] != e[1] and not (min(deg[e[0]], deg[e[1]]) == 1 and (e[2].length < 14 or e[5] >= 0))]
    again = len(keep) < len(out); out = keep
root = {n: n for e in out for n in e[:2]}
def find(n):
    while root[n] != n: root[n] = root[root[n]]; n = root[n]
    return n
for e in out: root[find(e[0])] = find(e[1])
size = collections.Counter()
for e in out: size[find(e[0])] += e[2].length
out = [e for e in out if size[find(e[0])] > 150]

ids, nodes, edges = {}, [], []
def num(n):
    if n not in ids: ids[n] = len(nodes); nodes.append([round(v * 10) for v in pos[n]])
    return ids[n]
for a, b, line, kind, w, road in out:
    p = [(round(x * 10), round(z * 10)) for x, z in line.simplify(.25).coords]
    a, b = num(a), num(b)
    p[0], p[-1] = tuple(nodes[a]), tuple(nodes[b])
    steps = [v for q, r in zip(p, p[1:]) for v in (r[0] - q[0], r[1] - q[1])]
    edges.append([a, b, round(w * 10), 0 if road >= 0 else DRAW[kind], road, *steps[:-2]])
f = ROOT / 'public/data/walk.json'
f.write_text(json.dumps(dict(credit='(c) OpenStreetMap contributors, ODbL 1.0', nodes=nodes, edges=edges), separators=(',', ':')))
km = lambda c: sum(e[2].length for e in out if c(e)) / 1000
print(f'{len(nodes)} nodes, {len(edges)} edges, {km(lambda e: e[5] < 0):.0f} km of paths, {sum(e[5] >= 0 for e in out)} crossings, {f.stat().st_size // 1024} kB')
