"""How much room vehicles have to the buildings beside their line. Used by net.py; tools/playtest.py checks the same in the game.

    .venv/bin/python tools/osm/clear.py         # the lines in public/data/net.json
"""
import json, math
import numpy as np
from shapely import STRtree
from shapely.affinity import translate
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from geo import ROOT
from styles import CANOPY

# length, half width with door leaves, jointed: the longest and widest type that runs on such a line (MODELS in src/vehicles.js)
CARS = dict(tram=[(18.1, 1.14, True), (14.1, 1.32, False)], trolley=[(12, 1.32, False), (11.8, 1.3, False)], bus=[(12, 1.32, False), (10.5, 1.3, False)])

def footprints():
    size = json.loads((ROOT / 'public/data/city.json').read_text())['chunk']; out = []
    for f in (ROOT / 'public/data/c').glob('*.json'):
        i, j = map(int, f.stem.split('_'))
        for b in json.loads(f.read_text())['buildings']:
            p = np.array(b['p']).reshape(-1, 2) / 10 + (i * size, j * size); g = Polygon(p).buffer(0)
            if b.get('b', 0) < 4.6 and g.area > 0 and b['s'] != CANOPY: out.append((b['id'], g))     # raised parts leave room below
    return out

def bodies(P, s, L, w, joint):
    """Outlines of a vehicle at metre s of the closed line P, placed as Vehicle.place() does."""
    N = len(P); at = lambda t: P[int(round(t)) % N]
    if joint: ends = [(at(s), at(s + L * .36)), (at(s), at(s - L * .36))]; span = (0, L / 2)
    else: a, b = at(s - L * .27), at(s + L * .27); ends = [((a + b) / 2, b)]; span = (-L / 2, L / 2)
    for o, q in ends:
        t = (q - o) / np.linalg.norm(q - o); n = np.array([-t[1], t[0]])
        yield [o + t * u + n * v for u, v in ((span[0], -w), (span[1], -w), (span[1], w), (span[0], w))]

def tight(P, mode, blds, room=None):
    """[(metres left, building, x, z, length)] for every building nearer than `room` to a passing vehicle."""
    room = room or (.5 if mode == 'tram' else .3)                   # a driver steers closer than rails may lie
    tree = STRtree([g for _, g in blds]); worst = {}
    for L, w, joint in CARS[mode]:
        for s in range(len(P)):
            for q in bodies(P, s, L, w, joint):
                g = Polygon(q)
                for i in tree.query(g.buffer(room)):
                    d = g.distance(blds[i][1]); d = d if d > 0 else -math.sqrt(g.intersection(blds[i][1]).area)
                    k = (blds[i][0], L)
                    if d < room and d < worst.get(k, (9,))[0]: worst[k] = (round(d, 2), blds[i][0], *[round(float(v)) for v in P[s]], L)
    return sorted(worst.values())

def ease(P, mode, blds, room=.6):
    """The same line, moved sideways just enough that every vehicle on it clears every building by `room`; to the left (the
    middle of the street) where that is as easy. The shift fades in and out along the street."""
    tree = STRtree([g for _, g in blds]); N = len(P); moved = 0
    fade = lambda u, l, r: np.where(u < l, 1, np.where(u < l + r, .5 + .5 * np.cos(np.pi * (u - l) / r), 0))
    near = np.zeros(N, bool)
    for i, p in enumerate(P): near[i] = len(tree.query(Point(p).buffer(4))) > 0
    for turn in range(40):              # between two houses: gentler, more local steps after the first few
        T = np.roll(P, -2, 0) - np.roll(P, 2, 0); T /= np.linalg.norm(T, axis=1)[:, None]; left = np.stack([T[:, 1], -T[:, 0]], 1)
        up, down = np.zeros(N), np.zeros(N)
        for L, w, joint in CARS[mode]:
            for s in range(N):
                if not near[np.arange(s - 10, s + 11) % N].any(): continue
                A = unary_union([Polygon(q) for q in bodies(P, s, L, w, joint)])
                b = [blds[i][1] for i in tree.query(A.buffer(room + 7)) if blds[i][1].distance(A) < room + 7]
                if not b or min(g.distance(A) for g in b) >= room: continue
                for d in sorted(np.r_[np.arange(.05, 6, .05), -np.arange(.05, 6, .05)], key=lambda d: d if d > 0 else -1.5 * d):
                    if all(g.distance(translate(A, *(left[s] * d))) >= room for g in b): break
                else: continue
                u = np.abs((np.arange(N) - s + N // 2) % N - N // 2); f = d * (fade(u, L * .5, 25) if turn < 4 else .5 * fade(u, L * .2, 12))
                up, down = np.maximum(up, f), np.minimum(down, f)
        d = up + down
        if not d.any(): break
        P = P + left * d[:, None]; moved = max(moved, np.abs(d).max())
    return P, moved

def resample(p):
    A = np.array(p).reshape(-1, 2) / 10; Q = np.vstack([A, A[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]
    t = np.arange(0, s[-1], 1.); return np.stack([np.interp(t, s, Q[:, 0]), np.interp(t, s, Q[:, 1])], 1)

if __name__ == '__main__':
    blds = footprints()
    for l in json.loads((ROOT / 'public/data/net.json').read_text())['lines']:
        print(l['mode'], l['no'], l.get('since', ''), l.get('until', ''), tight(resample(l['p']), l['mode'], blds, .6))
