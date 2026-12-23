"""What stands between the carriageway and the houses: pavements, tree strips, aryks, crossings, lane paint, rivers.
Used by bake.py. Sizes come from docs/research/streetscape.md; most are estimates, and nothing here is surveyed.

Mapped things always win: a mapped footway, drain, crossing, bench or tree is used where it is, and rules fill the gaps.
Cross-section, metres from the kerb (E = estimated):
  wide     0.9-1.6 aryk | 2.6 trees in grass | 3.5-6.3 pavement          streets with room before the houses
  small    0.8-1.2 aryk | 2.0 trees in grass | 2.9-4.7 worn asphalt walk  residential streets
  narrow   0.8-1.2 aryk | 1.7 to the wall, pavement                       a house 3.6-6.5 m from the kerb
  mapped   the same strip, up to the footway that is on the map
  median   grass only                                                    another carriageway next to this one
"""
import collections, hashlib, math
import numpy as np
import shapely
from shapely import STRtree
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.ops import linemerge, substring, unary_union

seeded = lambda *a: int.from_bytes(hashlib.md5(repr(a).encode()).digest()[:4], 'big') / 2 ** 32
SIDED = ('primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'trunk')     # streets that get both sides furnished
MAIN = ('primary', 'secondary', 'tertiary', 'trunk')
STEP = 7
lines_of = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > 0]


def frame(line, step=STEP):
    """Points along a line at its corners and at least every `step`, with the unit vector to the right of travel."""
    c = [p[:2] for p in line.coords]; P = [c[0]]
    for a, b in zip(c, c[1:]):
        l = math.dist(a, b)
        if l < .05: continue
        for k in range(1, max(1, round(l / step)) + 1): t = k / max(1, round(l / step)); P.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    P = np.array(P)
    d = np.diff(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]
    t = np.vstack([d[:1], d[:-1] + d[1:], d[-1:]]); n = np.linalg.norm(t, axis=1)[:, None]; t = t / np.maximum(n, .3)
    long = np.r_[1, np.clip(1 / np.maximum((t[1:-1] * d[1:]).sum(1), .5), 1, 1.6), 1] if len(P) > 2 else np.ones(len(P))
    return P, np.stack([-t[:, 1], t[:, 0]], 1) * long[:, None]          # x east, z south: right of (0,-1) is (1,0)


def band(P, N, a, b):
    """The strip between two distances from a line; a and b may differ from point to point."""
    A, B = P + N * np.broadcast_to(a, len(P))[:, None], P + N * np.broadcast_to(b, len(P))[:, None]
    q = [Polygon([A[i], B[i], B[i + 1], A[i + 1]]) for i in range(len(P) - 1)]
    return unary_union([g if g.is_valid else g.buffer(0) for g in q if g.area > .01])


def runs(v, least):
    """Consecutive equal values as [value, first, last]; runs shorter than `least` points join what came before."""
    out = []
    for i, k in enumerate(v):
        if out and out[-1][0] == k: out[-1][2] = i
        else: out.append([k, i, i])
    i = 0
    while i < len(out) and len(out) > 1:
        if out[i][2] - out[i][1] + 1 < least:
            j = i - 1 if i else 1
            out[j][1], out[j][2] = min(out[i][1], out[j][1]), max(out[i][2], out[j][2]); del out[i]
            if i and i < len(out) and out[i][0] == out[i - 1][0]: out[i - 1][2] = out[i][2]; del out[i]
            i = max(0, i - 1)
        else: i += 1
    return out


def merged(ways, key):
    """Ways that carry on in one another, joined into long lines: [(line, a member way)]."""
    by = collections.defaultdict(list)
    for w in ways: by[key(w)].append(w)
    out = []
    for g in by.values():
        L = [LineString(w['p']) for w in g]
        m = linemerge(L) if len(L) > 1 else L[0]
        out += [(q, g[0]) for q in lines_of(m)]
    return out


def sides(roads, feet, hard, houses):
    """Walks, worn walks, verges, aryk lines and tree rows for every street side."""
    R = [r for r in roads if r['k'] in SIDED]
    allr = [r for r in roads if r['k'] != 'pedestrian']
    rl = [LineString(r['p']) for r in allr]; rt = STRtree(rl)
    fl = [LineString(q) for f in feet for q in zip(f, f[1:]) if math.dist(*q) > .4]; ft = STRtree(fl); ht = STRtree(houses)
    fv = np.array([np.subtract(q.coords[1], q.coords[0]) / q.length for q in fl])
    out = dict(walk=[], worn=[], verge=[], aryk=[], trees=[], pave=[])
    kinds = collections.Counter()
    for line, r in merged(R, lambda r: (r['s'], r['k'], round(r['w'] * 2), r['one'], r['s'] < 0 and id(r))):
        if line.length < 14: continue
        P, N = frame(line); h = r['w'] / 2; main = r['k'] in MAIN
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        T = np.stack([N[:, 1], -N[:, 0]], 1); T /= np.linalg.norm(T, axis=1)[:, None]
        for side in (1, -1):
            M = N * side
            ray = [LineString([p + n * (h + .3), p + n * (h + 9.5)]) for p, n in zip(P, M)]
            kind, foot, wall = [], np.full(len(P), 99.), np.full(len(P), 99.)
            for i, q in enumerate(ray):
                for j in ft.query(q, predicate='intersects'):
                    if abs(fv[j] @ T[i]) > .8: foot[i] = min(foot[i], q.project(q.intersection(fl[j]).centroid) + .3)
                for j in ht.query(q, predicate='intersects'): wall[i] = min(wall[i], houses[j].distance(Point(q.coords[0])) + .3)
                near = False
                for j in rt.query(q, predicate='intersects'):
                    a = rl[j]; d = a.project(Point(P[i])); u = np.subtract(a.interpolate(d + 1).coords[0], a.interpolate(d - 1 if d > 1 else 0).coords[0])
                    near |= abs(u @ T[i]) > .85 * np.linalg.norm(u)
                kind.append('median' if near else 'mapped' if foot[i] < wall[i] and foot[i] < 9 else 'none' if wall[i] < 1.8 else 'tight' if wall[i] < 3.6
                            else 'narrow' if wall[i] < (6.5 if main else 5) else 'wide' if main else 'small')
            for k, a, b in runs(kind, 4):
                b = min(b + 1, len(P) - 1)
                if b - a < 1 or k == 'none': continue
                p, n = P[a:b + 1], M[a:b + 1]; kinds[k] += s[b] - s[a]
                f = foot[a:b + 1]; f = np.median(f[f < 99]) if (f < 99).any() else 99
                w = wall[a:b + 1]; w = max(2, np.percentile(w, 20) - .05)
                walk = dict(wide=(3.5, 6.3), small=(2.9, 4.7), narrow=(1.7, min(4.5, w)), tight=(-.3, w)).get(k)
                if walk: out['walk' if main else 'worn'].append(band(p, n, h + walk[0], h + walk[1]))
                edge = walk[0] if walk else f if k == 'mapped' else 9.5
                if edge > 0: out['verge'].append(band(p, n, h - .3, h + edge))
                if k in ('median', 'tight') or k == 'mapped' and f < 2.4: continue
                big = main and k != 'narrow'
                wet = seeded('water', r['s'], side) < .7
                out['aryk'].append((LineString(p + n * (h + (1.25 if big else 1))), .7 if big else .45, wet))
                if k != 'narrow' and edge >= 2.6 and (r['s'] >= 0 or main):
                    l = LineString(p + n * (h + (2.6 if big and edge > 3.4 else 2.05)))
                    row = 1 if seeded('species', r['s'], side) > .86 else 0
                    gap = 7.5 if main else 9
                    for i in range(int(l.length // gap) + 1):
                        u = (i + .5 + .3 * (seeded(r['s'], side, i, round(p[0][0])) - .5)) * gap
                        if u < l.length and seeded('gap', r['s'], side, i, round(p[0][1])) > .14: q = l.interpolate(u); out['trees'].append((q.x, q.y, row))
    return out, kinds


def crossings(ways, nodes, roads, road, junction):
    """Zebras: [a, b, along, lit, stop lines]. a-b runs from kerb to kerb; `along` is the direction of the traffic."""
    rl = [LineString(r['p']) for r in roads]; rt = STRtree(rl); shapely.prepare(road); jt = STRtree(junction)
    out = []
    def add(line, lit, node=None):
        for q in lines_of(shapely.force_2d(line.intersection(road))):
            if node is not None and q.distance(node) > .5: continue
            a, b = np.array(q.coords[0]), np.array(q.coords[-1]); l = np.linalg.norm(b - a)
            if not 2.6 < l < 34 or q.length > l * 1.08: continue
            mid = (a + b) / 2; hit = [i for i in rt.query(q, predicate='intersects')]
            if not hit or any(np.linalg.norm(mid - o['mid']) < 3.5 or LineString([o['a'], o['b']]).intersects(q) for o in out): continue
            i = min(hit, key=lambda i: rl[i].distance(Point(mid))); L = rl[i]; x = L.intersection(q).centroid; d = L.project(x)
            t = np.subtract(L.interpolate(min(d + 2, L.length)).coords[0], L.interpolate(max(0, d - 2)).coords[0]); t /= np.linalg.norm(t) + 1e-9
            u = (b - a) / l
            if abs(u @ t) > .7: continue                                        # runs along the street: a mapping slip
            t = t - u * (t @ u) * .6; t /= np.linalg.norm(t)                    # bars nearly square to the crossing
            stop = []
            if lit:
                for way in (1, -1):
                    if way < 0 and roads[i]['one']: continue
                    back = Point(mid - t * way * 14)
                    if len(jt.query(back, predicate='dwithin', distance=11)): continue      # this side leaves the junction
                    right = np.array([-t[1], t[0]]) * way; far = a if (a - mid) @ right > 0 else b
                    near = (b if far is a else a) if roads[i]['one'] else np.array([x.x, x.y])
                    if np.linalg.norm(far - near) > 2: stop.append((near - t * way * 3.4, far - t * way * 3.4 - right * .25))
            out.append(dict(a=a, b=b, mid=mid, t=t, lit=lit, stop=stop))
    for line, lit in ways: add(line, lit)
    for p, lit in nodes:
        pt = Point(p); i = rt.nearest(pt)
        if rl[i].distance(pt) > 1 or any(np.linalg.norm(o['mid'] - p) < 11 for o in out): continue
        d = rl[i].project(pt); t = np.subtract(rl[i].interpolate(d + 1).coords[0], rl[i].interpolate(max(0, d - 1)).coords[0])
        if np.linalg.norm(t) < .1: continue
        n = np.array([-t[1], t[0]]) / np.linalg.norm(t); add(LineString([p - n * 20, p + n * 20]), lit, pt)
    return out


def paint(roads, cross, junction):
    """Lane lines: [kind, line]. 0 solid, 1 broken, 2 double solid in the middle of a wide street."""
    R = [r for r in roads if r['k'] in SIDED and r['mark'] != 'no' and (r['k'] in MAIN or r['mark'] == 'yes' or r['measured'])]
    every = [(LineString(r['p']), r) for r in roads if r['k'] != 'pedestrian']; et = STRtree([a for a, _ in every])
    keep_off = [LineString([c['a'], c['b']]).buffer(4) for c in cross]
    out = []
    for line, r in merged(R, lambda r: (r['s'], r['k'], round(r['w'], 1), r['one'], r['lanes'], r['ahead'], r['s'] < 0 and id(r))):
        if line.length < 10: continue
        P, N = frame(line, 40); n = r['lanes']; w = (r['w'] - .6) / max(1, n)
        ahead = n if r['one'] else min(n - 1, r['ahead'] or math.ceil(n / 2)) if n > 1 else 1
        L = []
        for k in range(1, n):
            off = r['w'] / 2 - .3 - k * w                    # from the right-hand kerb; ways ahead drive on that side
            middle = not r['one'] and k == ahead
            L.append((2 if middle and n >= 4 else 1, LineString(P + N * off)))
        if n == 1 and not r['one'] and r['w'] > 6: L.append((1, line))
        # stop short of the junctions and crossings
        off = [every[i][0].buffer(every[i][1]['w'] / 2 + 1.5, quad_segs=2) for i in et.query(line, predicate='intersects') if turns(line, every[i][0])]
        off += [keep_off[i] for i in STRtree(keep_off).query(line, predicate='intersects')] if keep_off else []
        cut = unary_union(off)
        for kind, l in L: out += [(kind, q) for q in lines_of(l.difference(cut)) if q.length > 4]
    return out


def turns(a, b):
    """Do two lines meet at an angle?"""
    x = a.intersection(b)
    if x.is_empty or x.length > 3: return False
    x = x.centroid
    def way(l): d = l.project(x); q = np.subtract(l.interpolate(min(l.length, d + 6)).coords[0], l.interpolate(max(0, d - 6)).coords[0]); return q / (np.linalg.norm(q) + 1e-9)
    return abs(way(a) @ way(b)) < .87


def river(line, W, weirs, height, step=8):
    """Cross-sections of a river in its concrete channel: [left x, z, right x, z, water level]. The level never rises downstream;
    above each mapped weir the water stands up to 0.6 m higher and then falls (E)."""
    if height(*line.coords[0]) < height(*line.coords[-1]): line = line.reverse()
    d = sorted(line.project(w) for w in weirs)
    at = sorted({0, line.length, *np.arange(step, line.length - 2, step), *d, *[q + .3 for q in d], *[max(0, q - 9) for q in d]})
    s = [at[0]]
    for q in at[1:]:
        if q - s[-1] > (.2 if q in d or q - .3 in d else 1.5) and q <= line.length: s.append(q)
    c = np.array([line.interpolate(q).coords[0] for q in s])
    t = np.array([np.subtract(line.interpolate(min(q + 4, line.length)).coords[0], line.interpolate(max(q - 4, 0)).coords[0]) for q in s]); t /= np.linalg.norm(t, axis=1)[:, None]
    n = np.stack([-t[:, 1], t[:, 0]], 1) * W / 2
    bank = np.array([min(height(*a), height(*b), height(*m)) for a, b, m in zip(c - n, c + n, c)])
    depth = 1.5 + W * .085
    y = np.minimum.accumulate(bank - depth)
    y = np.maximum(y, bank - depth - 1.6)
    for q in d:
        for i, v in enumerate(s):
            if q - 9.1 <= v <= q + .05: y[i] = max(y[i], min(y[i] + .6, bank[i] - 1.1))
    return [(*(a - m), *(a + m), v) for a, m, v in zip(c, n, y)]
