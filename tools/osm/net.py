"""Turns data/raw/, data/facts/lines.json and what bake.py made into public/data/net.json: what moves, and along what.

    .venv/bin/python tools/osm/net.py [--preview]     # preview: tools/out/net.png

nodes      [x, z, junction] in whole decimetres
edges      street pieces between junctions: a, b (nodes), p (points, a to b, dm), w width m, k class, one, s street name, l lanes,
           f [right, left]: dm from the middle to where people walk on each side, going from a to b; 0: nowhere, as in a median
           g [phase at b, phase at a]: which half of the signal cycle lets you through, -1 for no signal
           h metres at the left edge of a one-way street that cars leave to trams or buses coming the other way (absent: none),
           g [phase at b, phase at a]: which half of the signal cycle lets you through, -1 for no signal,
           lamps {number: [along m, outward dm] or 0} for street lamps the usual rule would put on asphalt (verge.py)
junctions  [x, z, radius m, signalled]
lines      closed loops on the right side of the road: mode, no, status, p (dm), stops [name id or text, s metres], gates [s, phase],
           poles [s metres, off dm] for the wires (verge.py), and if given since / until (game years), look (livery),
           heads [key of the end's name, s metres where a vehicle bound for it turns back], headway_min (from a source)
metro      tracks, stations, entrances;  gondola: its line
Data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import collections, heapq, json, math, re, sys
import numpy as np
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from geo import RAW, ROOT, xz
from names import english, key_of
import clear, shelters, verge

city = json.loads((ROOT / 'public/data/city.json').read_text())
CH = city['chunk']
X0, Z0, X1, Z1 = city['i0'] * CH + 6, city['j0'] * CH + 6, city['i1'] * CH - 6, city['j1'] * CH - 6
inside = lambda p: X0 < p[0] < X1 and Z0 < p[1] < Z1
load = lambda n: json.loads((RAW / f'{n}.json').read_text())['elements']
WIDTH = dict(motorway=14, trunk=14, primary=14, secondary=13, tertiary=9, residential=7, unclassified=7, living_street=5.5, primary_link=5, secondary_link=5, tertiary_link=5, trunk_link=5, motorway_link=5)
RANK = ['trunk', 'motorway', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street']
number = lambda v, d=None: float(v) if str(v or '').replace('.', '', 1).isdigit() else d
NAMES = json.loads((ROOT / 'data/names-on-map.json').read_text())       # as the map spells them, in the order of city.json
name_of = {n[0]: i for i, n in enumerate(NAMES)}
for i, n in enumerate(NAMES): name_of.setdefault(n[1], i)
dm = lambda pts: [round(v * 10) for p in pts for v in p]
dist = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])

# ---------------------------------------------------------------- the drivable graph
ways, use, pos = [], collections.Counter(), {}
for e in load('streets'):
    t = e.get('tags', {}); k = t.get('highway')
    if e['type'] != 'way' or k not in WIDTH or t.get('area') == 'yes' or t.get('access') in ('private', 'no'): continue
    lanes = number(t.get('lanes'))
    one = t.get('oneway') in ('yes', '1', 'true', '-1') or t.get('junction') in ('roundabout', 'circular')
    w = number(t.get('width')) or (lanes * 3.4 + .6 if lanes else WIDTH[k] * (.62 if t.get('oneway') == 'yes' and WIDTH[k] > 7 else 1))
    n, g = e['nodes'], [xz(q['lat'], q['lon']) for q in e['geometry']]
    if t.get('oneway') == '-1': n, g = n[::-1], g[::-1]
    run = []
    for i, p in list(zip(n, g)) + [(None, (1e9, 1e9))]:         # cut at the edge of the map
        if inside(p): run.append(i); pos[i] = p; continue
        if len(run) > 1:
            ways.append(dict(n=run, w=min(max(w, 4), 28), k=k, one=one, id=e['id'], l=int(lanes or max(1, w // 3.4)),
                             s=name_of.get(t.get('name:kk'), name_of.get(t.get('name:ru'), name_of.get(t.get('name'), -1)))))
        run = []
for w in ways:
    for i, n in enumerate(w['n']): use[n] += 1 if 0 < i < len(w['n']) - 1 else 2
edges = []
for w in ways:
    run = [w['n'][0]]
    for n in w['n'][1:]:
        run.append(n)
        if use[n] > 1: edges.append({**w, 'n': run}); run = [n]
# join pieces that merely continue one another
again = True
while again:
    again = False
    at = collections.defaultdict(list)
    for i, e in enumerate(edges): at[e['n'][0]].append(i); at[e['n'][-1]].append(i)
    dead = set()
    for n, q in at.items():
        if len(q) != 2 or q[0] == q[1] or q[0] in dead or q[1] in dead: continue
        a, b = edges[q[0]], edges[q[1]]
        if any(a[k] != b[k] for k in ('k', 'one', 's')) or abs(a['w'] - b['w']) > 1.5: continue
        if a['n'][-1] != n and b['n'][-1] == n: a, b = b, a; q = q[::-1]
        if a['n'][-1] != n:
            if a['one']: continue
            a = {**a, 'n': a['n'][::-1]}
        if b['n'][0] != n:
            if b['one']: continue
            b = {**b, 'n': b['n'][::-1]}
        if b['n'][-1] == a['n'][0]: continue
        edges[q[0]] = {**a, 'n': a['n'] + b['n'][1:]}; dead.add(q[1]); again = True
        at[b['n'][-1]] = []                                      # its index changed: next round
    edges = [e for i, e in enumerate(edges) if i not in dead]

# keep what can be reached from everywhere and left again (largest strongly connected part)
def reach(start, back=False):
    adj = collections.defaultdict(list)
    for e in edges:
        a, b = e['n'][0], e['n'][-1]
        if not e['one'] or not back: adj[a].append(b)
        if not e['one'] or back: adj[b].append(a)
    seen, todo = {start}, [start]
    while todo:
        for m in adj[todo.pop()]:
            if m not in seen: seen.add(m); todo.append(m)
    return seen
hub = min(pos, key=lambda n: dist(pos[n], (0, -90)) + (0 if use[n] > 1 else 1e6))
core = reach(hub) & reach(hub, True)
everything = len(edges)
edges = [e for e in edges if e['n'][0] in core and e['n'][-1] in core]
for e in edges:
    e['p'] = [pos[n] for n in e['n']]
    e['len'] = sum(dist(*q) for q in zip(e['p'], e['p'][1:]))
print(f'{len(edges)} street pieces, {everything - len(edges)} dropped as unreachable, {sum(e["len"] for e in edges) / 1000:.0f} km')

# ---------------------------------------------------------------- junctions and signals
parent = {}
def find(n):
    while parent.setdefault(n, n) != n: n = parent[n]
    return n
ends = collections.Counter(n for e in edges for n in (e['n'][0], e['n'][-1]))
for e in edges:
    a, b = e['n'][0], e['n'][-1]
    if e['len'] < 27 and ends[a] > 2 and ends[b] > 2: parent[find(a)] = find(b)     # both halves of a dual carriageway
group = collections.defaultdict(list)
for n in ends: group[find(n)].append(n)
signal = [xz(q['lat'], q['lon']) for q in load('places') if q['type'] == 'node' and (q.get('tags', {}).get('highway') == 'traffic_signals' or q.get('tags', {}).get('crossing') == 'traffic_signals')]
tree = STRtree([Point(p) for p in signal])
junctions, jof, axis = [], {}, []
touch = collections.defaultdict(list)
for e in edges: touch[find(e['n'][0])].append(e); touch[find(e['n'][-1])].append(e)
for k, ns in group.items():
    P = [pos[n] for n in ns]; c = tuple(np.mean(P, 0)); r = max(dist(c, p) for p in P)
    big = max(touch[k], key=lambda e: (-RANK.index(e['k'].replace('_link', '')) if e['k'].replace('_link', '') in RANK else -9, e['w']))
    ap = big['p'][:2] if dist(big['p'][0], c) < dist(big['p'][-1], c) else big['p'][-2:]
    lit = len(ns) and sum(ends[n] for n in ns) > 2 and any(dist(signal[i], c) < r + 24 for i in tree.query(Point(c).buffer(r + 24)))
    j = len(junctions); junctions.append([*c, r, lit]); axis.append(math.atan2(ap[1][0] - ap[0][0], ap[1][1] - ap[0][1]))
    for n in ns: jof[n] = j
def phase(e, end):          # the half of the cycle in which you may drive out of this edge at its end
    n = e['n'][-1] if end else e['n'][0]; j = jof[n]
    if not junctions[j][3] or jof[e['n'][0]] == jof[e['n'][-1]]: return -1
    a, b = (e['p'][-2], e['p'][-1]) if end else (e['p'][1], e['p'][0])
    return int(abs(math.cos(math.atan2(b[0] - a[0], b[1] - a[1]) - axis[j])) < .7)
print(len(junctions), 'junctions,', sum(j[3] for j in junctions), 'with signals')

# ---------------------------------------------------------------- lines
arcs, out_of = [], collections.defaultdict(list)
for i, e in enumerate(edges):
    for d in (1, 0):
        if d == 0 and e['one']: continue
        arcs.append((i, d)); out_of[e['n'][0] if d else e['n'][-1]].append(len(arcs) - 1)
against = set()                                                  # the wrong way down a one-way street: only for lines that say so
for i, e in enumerate(edges):
    if e['one']: against.add(len(arcs)); arcs.append((i, 0)); out_of[e['n'][-1]].append(len(arcs) - 1)
def arc_pts(k):
    i, d = arcs[k]; return edges[i]['p'] if d else edges[i]['p'][::-1]
def heading(a, b): return math.atan2(b[0] - a[0], b[1] - a[1])
def bend(k, m):
    a, b = arc_pts(k), arc_pts(m); d = heading(b[0], b[1]) - heading(a[-2], a[-1])
    return abs(math.atan2(math.sin(d), math.cos(d)))

def arc_end(k):
    i, d = arcs[k]; return edges[i]['n'][-1] if d else edges[i]['n'][0]

def route(start, goal, good, contra=()):
    """Cheapest way from arc `start` to arc `goal` that never turns back on itself."""
    best, prev, todo = {start: 0}, {}, [(0, start)]
    while todo:
        c, k = heapq.heappop(todo)
        if c > best[k]: continue
        if k == goal and prev:
            r = [k]
            while r[-1] in prev and (len(r) == 1 or r[-1] != start): r.append(prev[r[-1]])
            return r[::-1]
        i, d = arcs[k]
        for m in out_of[arc_end(k)]:
            if m in against and arcs[m][0] not in contra: continue
            if arcs[m][0] == i or bend(k, m) > 2.6: continue
            e = edges[arcs[m][0]]
            q = c + e['len'] * (1 if arcs[m][0] in good else 6 if e['k'] in RANK[:5] else 14) + 40 * bend(k, m)
            if q < best.get(m, 1e18): best[m] = q; prev[m] = k; heapq.heappush(todo, (q, m))
    return None

def even(P):                     # a closed line resampled every metre
    Q = np.vstack([P, P[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    t = np.linspace(0, s[-1], int(round(s[-1])) + 1)[:-1]
    return np.stack([np.interp(t, s, Q[:, 0]), np.interp(t, s, Q[:, 1])], 1)

def lay(ring):
    """A smooth closed line on the right-hand side of the arcs in `ring`; also the arc each point belongs to."""
    parts = []
    for k in ring:
        e = edges[arcs[k][0]]
        off = e['w'] / 2 - 1.9 if e['w'] > 6.5 else e['w'] / 4
        L = LineString(arc_pts(k)); n = max(2, int(L.length / 2) + 1)
        P = np.array([L.interpolate(s).coords[0] for s in np.linspace(0, L.length, n)])
        T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        parts.append((P + np.stack([-T[:, 1], T[:, 0]], 1) * off, T, L.length))      # right of travel: x east, z south
    out = []
    for i, (P, T, l) in enumerate(parts):
        j = (i + 1) % len(parts)
        turn, back = bend(ring[i], ring[j]), bend(ring[i - 1], ring[i])
        cut = lambda t, w: min(l * .45, w / 2 + 7) if t > .45 else min(l * .3, 5)
        w1, w0 = edges[arcs[ring[j]][0]]['w'], edges[arcs[ring[i - 1]][0]]['w']
        s = np.linspace(0, l, len(P)); keep = (s >= cut(back, w0)) & (s <= l - cut(turn, w1))
        if not keep.any(): keep[len(P) // 2] = True
        out.append((P[keep], T[keep]))
    pts = []
    for i, (P, T) in enumerate(out):
        pts += list(P)
        Q, U = out[(i + 1) % len(out)]
        a, b, u, v = P[-1], Q[0], T[-1], U[0]
        gap = np.linalg.norm(b - a); h = gap * .45
        for s in np.linspace(0, 1, max(2, int(gap / 1.5)) + 1)[1:-1]:                 # a Hermite-like curve through the junction
            c1, c2 = a + u * h, b - v * h
            pts.append((1 - s) ** 3 * a + 3 * (1 - s) ** 2 * s * c1 + 3 * (1 - s) * s * s * c2 + s ** 3 * b)
    P = np.array(pts); d = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); P = P[d > .15]
    P = even(P); k = np.exp(-.5 * (np.arange(-9, 10) / 3.5) ** 2); k /= k.sum()
    return even(sum(w * np.roll(P, o, 0) for w, o in zip(k, range(-9, 10))))

# trams: pieces of the researched centre lines, corners rounded, each track 1.6 m right of the middle
TRAM = json.loads((ROOT / 'data/facts/tram-history.json').read_text())['routes']
CENTRE = {r['ref']: r['path'] for r in TRAM}
def tram_ring(ring):
    pts = []                                                     # x, z, corner radius, metres right of the centre line
    for q in ring:
        if q == 'loop':
            c = CENTRE['4']; pts += [(*p, 9, 0) for p in c[c.index([1468.0, -1560.0]):]]; continue
        if not isinstance(q[0], str): pts.append((*q, 13, 1.6)); continue
        c = CENTRE[q[0]]; i, j = (min(range(len(c)), key=lambda k: dist(c[k], p)) for p in q[1:])
        pts += [(*p, 22, 1.6) for p in (c[i:j + 1] if i <= j else c[j:i + 1][::-1])]
    pts = [p for i, p in enumerate(pts) if dist(p, pts[i - 1]) > 1]
    out = []
    for i, (x, z, r, o) in enumerate(pts):
        a, b, c = np.array(pts[i - 1][:2]), np.array([x, z]), np.array(pts[(i + 1) % len(pts)][:2])
        la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b); u, v = (a - b) / la, (c - b) / lc
        half = (math.pi - math.acos(np.clip(u @ v, -1, 1))) / 2
        t = min(r * math.tan(half), la * .48, lc * .48)
        for s in np.linspace(0, 1, 9) if half > .02 else [.5]:   # a parabola is close enough to an arc once smoothed
            q = (1 - s) ** 2 * (b + u * t) + 2 * s * (1 - s) * b + s * s * (b + v * t); out.append((*q, o))
    A = np.array(out); A = A[np.linalg.norm(A[:, :2] - np.roll(A[:, :2], 1, 0), axis=1) > .05]
    Q = np.vstack([A, A[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q[:, :2], axis=0), axis=1))]
    n = int(round(s[-1])); t = np.linspace(0, s[-1], n + 1)[:-1]
    x, z, o = (np.interp(t, s, Q[:, k]) for k in range(3))
    soft = lambda v, w: sum(math.exp(-.5 * (k / w) ** 2) * np.roll(v, k) for k in range(-4 * w, 4 * w + 1)) / sum(math.exp(-.5 * (k / w) ** 2) for k in range(-4 * w, 4 * w + 1))
    x, z, o = soft(x, 3), soft(z, 3), soft(o, 6)
    P = np.stack([x, z], 1); T = np.roll(P, -1, 0) - np.roll(P, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]
    P = P + np.stack([-T[:, 1], T[:, 0]], 1) * o[:, None]
    return even(P)

BLOCKS = clear.footprints()
def roomy(P, mode):              # no vehicle may brush a building
    P, moved = clear.ease(P, mode, BLOCKS)
    if moved: print(f'         eased round buildings, by up to {moved:.1f} m')
    return even(P)

def tram_stops(P, old):
    """The researched stops, once per direction, moved back out of the crossing they are named after."""
    N, found, seen = len(P), [], set()
    zones = []
    for j, (x, z, r, _) in enumerate(junctions):
        near = np.hypot(P[:, 0] - x, P[:, 1] - z) < r + 8
        zones += [(int(s), int(next(k for k in range(1, 200) if not near[(s + k) % N]))) for s in np.flatnonzero(near & ~np.roll(near, 1))]
    for q in [q for r in TRAM for q in r['stops']]:
        if not inside((q['x'], q['z'])) or any(n == q['name']['ru'] and dist((q['x'], q['z']), o) < 90 for n, o in seen): continue
        seen.add((q['name']['ru'], (q['x'], q['z'])))
        d = np.hypot(P[:, 0] - q['x'], P[:, 1] - q['z']); near = d < 14
        for a in np.flatnonzero(near & ~np.roll(near, 1)):
            run = [int((a + k) % N) for k in range(60) if near[(a + k) % N]]; s = min(run, key=lambda k: d[k])
            if d[s] > 6: continue
            for _ in range(3):
                for g, l in zones:
                    if (s - g + 12) % N < l + 18: s = (g - 13) % N
            nm = [re.sub(r' \(.*', '', q['name'][k]) for k in ('kk', 'ru', 'en')]
            if nm[1] == 'Фурманова' and not old: nm = ['Назарбаев', 'Назарбаева', 'Nazarbayev']
            if all(min((s - o) % N, (o - s) % N) > 110 for o, _ in found): found.append((s, nm))
    return found

# stops the map names in Kazakh and Russian only
STOP_EN = {'Казыбек би': 'Kazybek Bi', 'Парк имени 28 гвардейцев-панфиловцев': 'Panfilov Park', 'Театр имени Мухтара Ауэзова': 'Auezov Theatre',
           'Центральный стадион': 'Central Stadium', 'Абылай Хана': 'Abylai Khan', 'Диагностический Центр': 'Diagnostic Centre',
           'бульвар Бухар Жырау': 'Bukhar Zhyrau Boulevard'}
def in_english(n): return [n[0], n[1], n[2].replace('в', 'v') or STOP_EN.get(n[1]) or english(n[0], n[0], n[1])]
# no shop or company names in the game: such stops take the name of the cross street
BRAND = re.compile(r'["«]|\bТЦ|\bТРЦ|\bТД\b|Торговый|Магазин|Рынок "|банк|Mall|Plaza', re.I)
platforms = []
for q in load('places'):
    t = q.get('tags', {})
    if q['type'] == 'node' and (t.get('highway') == 'bus_stop' or t.get('public_transport') == 'platform'):
        p = xz(q['lat'], q['lon'])
        if not any(dist(p, o[0]) < 25 and (o[1] or not t.get('name')) for o in platforms): platforms.append((p, [t.get('name:kk') or t.get('name', ''), t.get('name:ru') or t.get('name', ''), t.get('name:en', '')] if t.get('name') and not BRAND.search(t['name']) else None))
named = [e for e in edges if e['s'] >= 0]
ntree = STRtree([LineString(e['p']) for e in named])
def cross_street(p, along):
    c = [(LineString(named[i]['p']).distance(Point(p)), named[i]['s']) for i in ntree.query(Point(p).buffer(160)) if named[i]['s'] not in along and named[i]['k'] in RANK[:7]]
    return NAMES[min(c)[1]] if c else None

rel = {e['id']: {m['ref'] for m in e['members'] if m['type'] == 'way'} for e in load('transit') if e['type'] == 'relation'}
lines, bad = [], 0
for L in json.loads((ROOT / 'data/facts/lines.json').read_text())['lines']:
    if L['mode'] == 'tram':
        P = roomy(tram_ring(L['ring']), 'tram'); ring = []; T = np.roll(P, -3, 0) - np.roll(P, 3, 0); T /= np.linalg.norm(T, axis=1)[:, None]
        keep = tram_stops(P, L.get('until', 9999) < 2020 or L['no'] == '1')
    else:
        ids = {i for i, n in enumerate(NAMES) if any(s.lower() in ' '.join(n[:3]).lower() for s in L['streets'])}
        members = set().union(*[rel.get(r, set()) for r in L['osm']]) if L['osm'] else set()
        good = {i for i, e in enumerate(edges) if e['s'] in ids or e['id'] in members}
        wrong = {i for i, n in enumerate(NAMES) if any(s.lower() in ' '.join(n[:3]).lower() for s in L.get('against', []))}
        contra = {i for i, e in enumerate(edges) if e['s'] in wrong}
        if not good: print('NO STREETS', L['mode'], L['no']); bad += 1; continue
        def stand(p, q):         # the arc of the route nearest to p that heads for q
            def cost(k):
                a = arc_pts(k); g = LineString(a).interpolate(.5, normalized=True).coords[0]
                return dist(g, p) + (300 if (a[-1][0] - a[0][0]) * (q[0] - p[0]) + (a[-1][1] - a[0][1]) * (q[1] - p[1]) < 0 else 0)
            return min((k for k in range(len(arcs)) if arcs[k][0] in good and (k not in against or arcs[k][0] in contra)), key=cost)
        a, b = stand(L['from'], L['to']), stand(L['to'], L['from'])
        r1, r2 = route(a, b, good, contra), route(b, a, good, contra)
        if not r1 or not r2: print('NO WAY', L['mode'], L['no'], arc_pts(a)[::9999], arc_pts(b)[::9999], bool(r1), bool(r2)); bad += 1; continue
        ring = r1[:-1] + r2[:-1]
        P = roomy(lay(ring), L['mode']); N = len(P)
        T = np.roll(P, -3, 0) - np.roll(P, 3, 0); T /= np.linalg.norm(T, axis=1)[:, None]
        # stops: mapped ones on our side of the road, then one before a big crossing wherever 700 m have none
        stops = []
        for p, nm in platforms:
            v = np.array(p) - P; side = v[:, 0] * -T[:, 1] + v[:, 1] * T[:, 0]; d = np.linalg.norm(v, axis=1)
            d[(side < .5) | (side > 13)] = 1e9
            s = int(d.argmin())
            if d[s] < 14: stops.append((s, nm))
        keep = []
        for s, nm in sorted(stops, key=lambda q: (q[1] is None, q[0])):
            if all(min((s - o) % N, (o - s) % N) > 230 for o, _ in keep): keep.append((s, nm))
    N = len(P)
    gates = []
    for j, (x, z, r, lit) in enumerate(junctions):
        if not lit: continue
        near = np.hypot(P[:, 0] - x, P[:, 1] - z) < r + 11
        for s in np.flatnonzero(near & ~np.roll(near, 1)):
            h = math.atan2(T[s][0], T[s][1]); gates.append((int(s), int(abs(math.cos(h - axis[j])) < .7)))
    gates.sort()
    for g, _ in gates if L['mode'] != 'tram' or L.get('fill') else []:
        if all(min((g - 14 - o) % N, (o - g + 14) % N) > 420 for o, _ in keep): keep.append(((g - 14) % N, None))
    if not ring:                 # a tram: every street piece it runs along, either way
        T3 = STRtree([Point(p) for p in P])
        for k in range(len(arcs)):
            m = arc_pts(k); g = LineString(m); c = g.interpolate(.5, normalized=True)
            i = int(T3.nearest(c)); h = np.subtract(g.interpolate(min(g.length, g.length / 2 + 2)).coords[0], c.coords[0]); h = h / (np.linalg.norm(h) + 1e-9)
            hits = [j for j in T3.query(c.buffer(6)) if h @ T[j] > .9]
            if hits: ring.append(k)
    for k in ring:               # the wrong way down a one-way street: cars leave room
        if k in against: e = edges[arcs[k][0]]; e['h'] = max(e.get('h', 0), round(e['w'] / 2 if L['mode'] == 'tram' else 3.6, 1))
    along = lambda s: {edges[arcs[k][0]]['s'] for k in ring if LineString(arc_pts(k)).distance(Point(P[s])) < 12 and abs(np.dot(T[s], np.subtract(arc_pts(k)[-1], arc_pts(k)[0])) / (edges[arcs[k][0]]['len'] + .1)) > .7}
    keep = [(s, nm or cross_street(P[s], along(s)) or ['', '', '']) for s, nm in sorted(keep, key=lambda q: q[0])]
    turn = np.arctan2(*(np.roll(T, -4, 0).T)) - np.arctan2(*(np.roll(T, 4, 0).T)); turn = np.abs(np.arctan2(np.sin(turn), np.cos(turn)))
    off = sum(edges[arcs[k][0]]['len'] for k in ring if arcs[k][0] not in good) if L['mode'] != 'tram' else 0
    print(f"{L['mode']:8} {L['no']:3} {N / 1000:5.1f} km, {len(keep):3} stops ({sum(1 for s, n in keep if n[0]):3} named), {len(gates):3} signals, {off:5.0f} m off its streets, tightest radius {8 / max(turn.max(), .01):4.1f} m")
    for q in clear.tight(P, L['mode'], BLOCKS): print('TOO TIGHT', q); bad += 1
    simple = LineString(np.vstack([P, P[:1]])).simplify(.12).coords
    lines.append(dict(mode=L['mode'], no=L['no'], status=L['status'], p=dm(simple[:-1]), len=N, stops=[[key_of('stops', in_english(n)), s] for s, n in keep], gates=gates, heads=[[n, int(np.hypot(*(P - p).T).argmin())] for n, p in L['heads']], **{k: L[k] for k in ('since', 'until', 'look', 'headway_min') if k in L}))

# ---------------------------------------------------------------- metro and gondola
T = load('transit')
line = lambda e: [xz(p['lat'], p['lon']) for p in e['geometry']]
metro = dict(tracks=[dict(p=dm(line(e)), layer=int(number((e['tags'].get('layer') or '-1').lstrip('-'), 1)), service=e['tags'].get('service', '')) for e in T if e['type'] == 'way' and e['tags'].get('railway') == 'subway'],
             stations=[dict(n=key_of('metro', [e['tags'].get(k, e['tags'].get('name', '')) for k in ('name:kk', 'name:ru', 'name:en')]), p=dm([xz(e['lat'], e['lon'])])) for e in T if e['type'] == 'node' and e['tags'].get('railway') == 'station' and inside(xz(e['lat'], e['lon']))],
             entrances=[dm([xz(e['lat'], e['lon'])]) for e in T if e['type'] == 'node' and e['tags'].get('railway') == 'subway_entrance' and inside(xz(e['lat'], e['lon']))])
gondola = [dm(line(e)) for e in T if e['type'] == 'way' and e['tags'].get('aerialway') == 'gondola']
# ---------------------------------------------------------------- where people walk beside each street
walks, blocked = [], []
for f in sorted((ROOT / 'public/data/c').glob('*.json')):
    c = json.loads(f.read_text()); ox, oz = (int(v) * CH for v in f.stem.split('_'))
    for kind, to in [(k, walks) for k in ('path', 'plaza', 'walk', 'worn')] + [('aryk', blocked), ('water', blocked), ('river', blocked)]:
        q = np.array(c['ground'].get(kind, [])).reshape(-1, 3, 2) / 10 + (ox, oz)
        if len(q): to += list(shapely.polygons(q))
    blocked += [Polygon((np.array(b['p']).reshape(-1, 2) / 10 + (ox, oz))) for b in c['buildings'] if not b.get('b') and b['s'] != 15]     # 15: an open canopy
walks, blocked = STRtree(walks), STRtree(blocked)
def stroll(e):
    L = LineString(e['p']); n = max(2, min(24, int(L.length / 6))); s = L.length * (np.arange(n) + .5) / n
    P = np.array([L.interpolate(v).coords[0] for v in s]); T = np.array([L.interpolate(min(v + 1, L.length)).coords[0] for v in s]) - P; T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    N = np.stack([-T[:, 1], T[:, 0]], 1); o = e['w'] / 2 + np.arange(.9, 10, .4); out = []
    for side in (1, -1):
        q = shapely.points((P[:, None] + N[:, None] * side * o[None, :, None]).reshape(-1, 2)); a, b = np.zeros(len(q)), np.zeros(len(q))
        a[walks.query(q, predicate='intersects')[0]] = 1; b[blocked.query(q, predicate='intersects')[0]] = 1
        v = (a - 1.5 * b).reshape(n, -1).mean(0); v = np.convolve(np.r_[v[:1], v, v[-1:]], (.25, .5, .25), 'valid') - .01 * np.arange(len(o))
        out.append(round(float(o[v.argmax()]) * 10) if v.max() > .2 else 0)
    return out
nid = {}
nodes = []
for e in edges:
    for n in (e['n'][0], e['n'][-1]):
        if n not in nid: nid[n] = len(nodes); nodes.append([*dm([pos[n]]), jof[n]])
net = dict(nodes=nodes, junctions=[[*dm([j[:2]]), round(j[2], 1), int(j[3])] for j in junctions],
           edges=[dict(a=nid[e['n'][0]], b=nid[e['n'][-1]], p=dm(LineString(e['p']).simplify(.1).coords), w=round(e['w'], 1), k=RANK.index(e['k'].replace('_link', '')), one=int(e['one']), f=stroll(e), s=e['s'], l=e['l'], g=[phase(e, 1), phase(e, 0)], **({'h': e['h']} if e.get('h') else {})) for e in edges],
           lines=lines, metro=metro, gondola=gondola)
verge.place(net)               # wire poles and lamps stand off the asphalt
shelters.place(net)             # so do shelters and stop signs
s = json.dumps(net, separators=(',', ':'), ensure_ascii=False)
(ROOT / 'public/data/net.json').write_text(s); print(f'net.json {len(s) / 1e6:.2f} MB; metro {len(metro["tracks"])} tracks, {len(metro["stations"])} stations, {len(metro["entrances"])} entrances')

if '--preview' in sys.argv:
    from PIL import Image, ImageDraw
    k = .3; im = Image.new('RGB', (int((X1 - X0) * k), int((Z1 - Z0) * k)), '#f6f2e8'); d = ImageDraw.Draw(im)
    at = lambda p: [((p[i] / 10 - X0) * k, (p[i + 1] / 10 - Z0) * k) for i in range(0, len(p), 2)]
    for e in net['edges']: d.line(at(e['p']), fill='#b9b4a8' if e['k'] > 4 else '#8a857a', width=1 if e['k'] > 4 else 2)
    for j in net['junctions']:
        if j[3]: x, y = at(j[:2])[0]; d.ellipse([x - 2, y - 2, x + 2, y + 2], fill='#2e8b57')
    for t in metro['tracks']: d.line(at(t['p']), fill='#7a3fb0', width=2)
    for l, c in zip(lines, ['#1f6fd0', '#17a2b8', '#5b4be0', '#e08a10', '#d02020', '#e08a10', '#c89a00', '#7a5c00', '#ff50a0', '#a00050', '#ff9060']):
        q = at(l['p']); d.line(q + q[:1], fill=c, width=3)
    im.save(ROOT / 'tools/out/net.png')
sys.exit(bad)
