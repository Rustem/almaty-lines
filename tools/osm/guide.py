"""Builds public/data/guide.json: the walking network that src/guide/ leads the player along, and the ends of the lines.

    .venv/bin/python tools/osm/guide.py       # after net.py and walk.py; takes about two minutes

It joins what the game already has: the walking line on both sides of every street (net.json, the same line passers-by
use), the corners between them, and the mapped footpaths and crossings (walk.json). Every piece is checked against
houses, fences, railings, rivers, pools and metro stairs. Where one is in the way, the piece is led round it; where there
is no way round within a few metres, it is left out.

nodes   [x, z, x, z, ...] in decimetres, each as a step from the one before
edges   [a, b, streets crossed, points...]: node numbers; the points between a and b as steps in decimetres
ends    one entry per line of net.json: [[name, metre of the line], [name, metre]], where the line turns round at either end
Invented: which way round a corner is shorter to walk, and that every street can be crossed at its corners. ESTIMATED.
Data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import collections, heapq, json, math, sys
import numpy as np, shapely, shapely.ops
from shapely.geometry import LineString, Polygon
from geo import ROOT
from styles import CANOPY

GAP = .45           # room a walker needs beside a wall, metres
FAST = 4            # as in src/streets.js: from the kerb to the walking line where net.json does not say
JOIN = 12           # a footpath this near to a pavement is joined to it
data = ROOT / 'public/data'
net, walk, city = (json.loads((data / f'{n}.json').read_text()) for n in ('net', 'walk', 'city'))
facts = json.loads((ROOT / 'data/facts/line-ends.json').read_text())
doors = json.loads((ROOT / 'data/facts/metro-entrances.json').read_text())['entrances']
S = city['chunk']

# ---------- what is in the way ----------
solid, wet, roof = [], [], {d['roof'] for d in doors if d.get('roof')}
for f in (data / 'c').glob('*.json'):
    o = np.array(f.stem.split('_'), int) * S; d = json.loads(f.read_text())
    pts = lambda p: np.array(p, float).reshape(-1, 2) / 10 + o
    for b in d['buildings']:
        if not b.get('b', 0) > 2.2 and b['s'] != CANOPY and b['id'] not in roof: solid.append(Polygon(pts(b['p'])).buffer(0))
    for k in ('rail', 'fence'):
        for p in d.get(k) or []: solid.append(LineString(pts(p[1:])))
    for k in ('river', 'water'):
        t = np.array(d['ground'].get(k) or [], float).reshape(-1, 3, 2) / 10 + o
        wet += [g for g in shapely.polygons(t) if g.area > .01] if len(t) else []
for d in doors:     # the stairs go down there: nobody passes over them, except to go in
    m, b = np.array(d['mouth'], float), np.array(d['back'], float); u = (b - m) / np.linalg.norm(b - m); v = np.array([u[1], -u[0]]) * d['roof_w'] / 2
    m = m + u * .3; b = b + u
    solid.append(Polygon([m - v, m + v, b + v, b - v]))
things = solid + wet
tree = shapely.STRtree(things)
road = shapely.STRtree([LineString(np.array(e['p'], float).reshape(-1, 2) / 10).buffer(e['w'] / 2, cap_style='flat') for e in net['edges']])

def hits(xy, gap=GAP):
    """for each point: is something within `gap` metres?"""
    out = np.zeros(len(xy), bool)
    if len(xy): out[np.unique(tree.query(shapely.points(xy), predicate='dwithin', distance=gap)[0])] = True
    return out
def blocked(a, b, gap=.3): return len(tree.query(LineString([a, b]), predicate='dwithin', distance=gap)) > 0

CELL = .7
def around(a, b, room=14):
    """the shortest way from a to b round whatever stands between them, on a grid; None if there is none"""
    lo, hi = np.minimum(a, b) - room, np.maximum(a, b) + room; n = np.ceil((hi - lo) / CELL).astype(int) + 1
    if n[0] * n[1] > 20000: return None
    gx, gz = np.meshgrid(lo[0] + np.arange(n[0]) * CELL, lo[1] + np.arange(n[1]) * CELL, indexing='ij'); P = np.stack([gx.ravel(), gz.ravel()], 1)
    no = hits(P); cost = np.ones(len(P)); cost[np.unique(road.query(shapely.points(P), predicate='intersects')[0])] = 4      # along the road only if nothing else is left
    at = lambda p: int(round((p[0] - lo[0]) / CELL)) * n[1] + int(round((p[1] - lo[1]) / CELL))
    s, t = at(a), at(b); no[s] = no[t] = False
    best, prev, heap = {s: 0}, {}, [(0, s)]; T = P[t]
    while heap:
        f, u = heapq.heappop(heap)
        if u == t: break
        i, j = divmod(u, n[1])
        for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            x, y = i + di, j + dj
            if not (0 <= x < n[0] and 0 <= y < n[1]): continue
            v = x * n[1] + y
            if no[v] or (di and dj and (no[x * n[1] + j] or no[i * n[1] + y])): continue
            g = best[u] + math.hypot(di, dj) * CELL * cost[v]
            if g < best.get(v, 1e9): best[v] = g; prev[v] = u; heapq.heappush(heap, (g + math.hypot(*(P[v] - T)), v))
    else: return None
    way = [t]
    while way[-1] != s: way.append(prev[way[-1]])
    way = [np.array(a)] + [P[k] for k in way[::-1][1:-1]] + [np.array(b)]
    out, i = [way[0]], 0        # pull the string tight
    while i < len(way) - 1:
        j = min(len(way) - 1, i + 40)
        while j > i + 1 and blocked(way[i], way[j], GAP - .1): j -= 1
        out.append(way[j]); i = j
    return out if len(out) > 1 else None

stat = collections.Counter()
def clear(line, far=3):
    """a line led round everything that is in its way; None where that cannot be done"""
    L = LineString(line); n = max(1, round(L.length)); q = np.array([L.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)])
    if not len(tree.query(L, predicate='dwithin', distance=.3)): return [np.array(p) for p in line]
    bad = hits(q); good = np.flatnonzero(~bad)
    if not len(good): stat['lost'] += 1; return None
    out = [q[good[0]]]
    for i, j in zip(good, good[1:]):
        if j == i + 1 and not blocked(q[i], q[j]): out.append(q[j]); continue
        way = around(q[i], q[j])
        if way is None or LineString(way).length > far * math.dist(q[i], q[j]) + 14: stat['lost'] += 1; return None
        stat['led round'] += 1; out += way[1:]
    return out if len(out) > 1 else None

# ---------- pavements ----------
X = []
def node(p): X.append((float(p[0]), float(p[1]))); return len(X) - 1
edges = []          # [a, b, crossed, points, kind]
wide = collections.Counter()
for e in net['edges']:
    for q in (e['a'], e['b']): wide[q] = max(wide[q], e['w'])
ends = [[] for _ in net['nodes']]; pave = []
for i, e in enumerate(net['edges']):
    p = np.array(e['p'], float).reshape(-1, 2) / 10; line = LineString(p); a, b = p[1] - p[0], p[-2] - p[-1]; got = []
    for side in (0, 1):         # 0: right of a -> b, 1: left
        w = e['f'][side] / 10 if e.get('f') else e['w'] / 2 + FAST
        if not w: got.append(None); continue
        cut = [min(line.length * .4, wide[q] / 2 + FAST) for q in (e['a'], e['b'])]
        t = np.gradient(p, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1), 1e-6)[:, None]
        off = LineString(p + np.stack([-t[:, 1], t[:, 0]], 1) * w * (-1 if side else 1))
        lo, hi = cut[0], max(cut[0] + .5, off.length - cut[1]); k = shapely.ops.substring(off, lo, hi)
        k = clear(list(k.coords)) if k.length > 0 and k.geom_type == 'LineString' else None
        if k is None: got.append(None); continue
        u, v = node(k[0]), node(k[-1]); got.append((u, v)); pave.append([u, v, k])
    ang = lambda d: math.atan2(d[1], d[0]); lo, hi = got[1], got[0]
    ends[e['a']].append((ang(a), lo and lo[0], hi and hi[0]))
    ends[e['b']].append((ang(b), hi and hi[1], lo and lo[1]))
# corners: neighbours round a junction; between the two sides of one street the street is crossed
for l in ends:
    ring = [(q, k) for _, *r in sorted(l, key=lambda q: q[0]) for k, q in enumerate(r)]; have = [i for i, (q, _) in enumerate(ring) if q is not None]
    if len(have) < 2: continue
    for i, j in zip(have, have[1:] + have[:1]):
        if len(have) == 2 and i > j: continue
        k = i; crossed = 0
        while k != j:
            if ring[k][1] == 0: crossed += 1
            k = (k + 1) % len(ring)
        u, v = ring[i][0], ring[j][0]
        if u == v or math.dist(X[u], X[v]) > 70: continue
        w = clear([X[u], X[v]])
        if w: edges.append([u, v, crossed, w, 'corner'])

# ---------- footpaths ----------
foot = [node((x / 10, z / 10)) for x, z in walk['nodes']]; ask = []
for a, b, w, share, r, *q in walk['edges']:
    x, z = walk['nodes'][a]; p = [(x / 10, z / 10)]
    for i in range(0, len(q), 2): x += q[i]; z += q[i + 1]; p.append((x / 10, z / 10))
    p.append(X[foot[b]])
    k = clear(p)
    if k is None: continue
    u, v = foot[a], foot[b]
    if math.dist(k[0], X[u]) > .1: u = node(k[0])
    if math.dist(k[-1], X[v]) > .1: v = node(k[-1])
    # long paths are also joined to the pavement half way
    if r < 0 and LineString(k).length > 60:
        L = LineString(k); n = int(L.length // 40); marks = [u] + [node(L.interpolate(L.length * i / n).coords[0]) for i in range(1, n)] + [v]
        for i in range(n): edges.append([marks[i], marks[i + 1], 0, [np.array(c) for c in shapely.ops.substring(L, L.length * i / n, L.length * (i + 1) / n).coords], 'foot'])
        ask += marks
    else: edges.append([u, v, 1 if r >= 0 else 0, k, 'cross' if r >= 0 else 'foot']); ask += [u, v]
# join them to the pavement where no street lies between
lines = [LineString(k) for *_, k in pave]; near = shapely.STRtree(lines); middle = shapely.STRtree([LineString(np.array(e['p'], float).reshape(-1, 2) / 10) for e in net['edges']]); cuts = collections.defaultdict(list)
for v in sorted(set(ask)):
    P = shapely.Point(X[v]); c = near.query(P, predicate='dwithin', distance=JOIN)
    for k in sorted(c, key=lambda k: lines[k].distance(P))[:3]:
        s = lines[k].project(P); q = lines[k].interpolate(s).coords[0]
        if math.dist(q, X[v]) > .05 and (len(middle.query(LineString([X[v], q]), predicate='intersects')) or blocked(X[v], q)): continue
        cuts[k].append((s, v)); break
for k, (u, v, _) in enumerate(pave):
    L = lines[k]; at, a = 0, u
    for s, f in sorted(cuts[k]):
        if s - at < .6: m = a
        elif L.length - s < .6: m = v
        else:
            m = node(L.interpolate(s).coords[0]); edges.append([a, m, 0, [np.array(c) for c in shapely.ops.substring(L, at, s).coords], 'pave']); at, a = s, m
        if m != f: edges.append([f, m, 0, [np.array(X[f]), np.array(X[m])], 'join'])
    if a != v: edges.append([a, v, 0, [np.array(c) for c in shapely.ops.substring(L, at, L.length).coords], 'pave'])

# ---------- tidy: only what hangs together, and no node in the middle of a plain line ----------
root = list(range(len(X)))
def find(n):
    while root[n] != n: root[n] = root[root[n]]; n = root[n]
    return n
for e in edges: root[find(e[0])] = find(e[1])
size = collections.Counter()
for e in edges: size[find(e[0])] += LineString(e[3]).length
main, whole = size.most_common(1)[0][0], sum(size.values())
edges = [e for e in edges if find(e[0]) == main]
at = collections.defaultdict(list)
for i, e in enumerate(edges): at[e[0]].append(i); at[e[1]].append(i)
for n in list(at):
    if len(at[n]) != 2 or at[n][0] == at[n][1]: continue
    i, j = at[n]; a, b = edges[i], edges[j]
    if a[2] or b[2]: continue
    p = a[3] if a[1] == n else a[3][::-1]; q = b[3] if b[0] == n else b[3][::-1]; u = a[0] if a[1] == n else a[1]; v = b[1] if b[0] == n else b[0]
    if u == v or LineString(list(p) + list(q[1:])).length > 90: continue
    edges[i] = [u, v, 0, list(p) + list(q[1:]), a[4]]; edges[j] = None; at[v][at[v].index(j)] = i; del at[n]
edges = [e for e in edges if e]

num, nodes, out = {}, [], []
order = sorted({n for e in edges for n in e[:2]}, key=lambda n: (X[n][0] // 100, X[n][1]))         # near ones together: smaller steps
for n in order: num[n] = len(nodes); nodes.append((round(X[n][0] * 10), round(X[n][1] * 10)))
for a, b, c, p, kind in edges:
    q = [(round(x * 10), round(z * 10)) for x, z in LineString(p).simplify(.35).coords]; q[0], q[-1] = nodes[num[a]], nodes[num[b]]
    out.append([num[a], num[b], c] + [v for s, t in zip(q, q[1:-1]) for v in (t[0] - s[0], t[1] - s[1])])
flat, last = [], (0, 0)
for n in nodes: flat += [n[0] - last[0], n[1] - last[1]]; last = n

# ---------- where each line turns round, and what its ends are called ----------
turn = []
for l in net['lines']:
    p = np.array(l['p'], float).reshape(-1, 2) / 10; p = np.vstack([p, p[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    row = []
    for e in l['ends']:
        f = facts['ends'][e]; i = int(np.argmin(np.linalg.norm(p - f['toward'], axis=1))); row.append([f['en'], round(float(s[i]))])
    turn.append(row)
    g = abs(row[0][1] - row[1][1]); assert min(g, s[-1] - g) > .2 * s[-1], f"{l['mode']} {l['no']}: both ends at the same place"

f = data / 'guide.json'
f.write_text(json.dumps(dict(credit='(c) OpenStreetMap contributors, ODbL 1.0', nodes=flat, edges=out, ends=turn), separators=(',', ':')))
km = lambda k: sum(LineString(e[3]).length for e in edges if e[4] == k) / 1000
print(f'{len(nodes)} nodes, {len(out)} edges, {sum(LineString(e[3]).length for e in edges) / 1000:.0f} km: ' + ', '.join(f'{k} {km(k):.0f}' for k in ('pave', 'foot', 'cross', 'corner', 'join')), f'; {size[main] / whole:.0%} hangs together; {dict(stat)}; {f.stat().st_size // 1024} kB')
for l, r in zip(net['lines'], turn): print(' ', l['mode'], l['no'], r)
