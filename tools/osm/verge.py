"""Where wire poles and street lamps stand: off the asphalt. Used by net.py, or alone on the net.json there is:

    .venv/bin/python tools/osm/verge.py

The rule of thumb in the game (just beyond half the street's width) puts them in the middle of the asphalt wherever a car
park or a side road lies between the carriageway and the pavement, as along Abylai Khan. Here each is moved outward to the
first free ground, or a few metres along the street where that is nearer (a driveway, a side street). Written to net.json:

lines[].poles   [s, off, s, off ...]  metres along the line, decimetres to its right
edges[].lamps   {number of the lamp: [metres along, decimetres outward] or 0 for none}, only those the rule puts wrong
"""
import collections, json, math
import numpy as np
from shapely import STRtree, points, polygons
from shapely.geometry import LineString, Polygon
from geo import ROOT
from clear import footprints, resample

HARD, TRUNK, WALL = .5, .6, .6      # metres from a pole's middle to asphalt or water, to a tree, to a building

class Ground:
    def __init__(self, lines):
        size = json.loads((ROOT / 'public/data/city.json').read_text())['chunk']; tri, trees = [], []
        for f in sorted((ROOT / 'public/data/c').glob('*.json')):
            o = np.array(f.stem.split('_'), int) * size; d = json.loads(f.read_text())
            for n in ('road', 'service', 'water'): tri.append(np.array(d['ground'].get(n, [])).reshape(-1, 3, 2) / 10 + o)
            trees += [(t[0] / 10 + o[0], t[1] / 10 + o[1]) for t in d['trees']]
        self.hard = STRtree(polygons(np.concatenate(tri))); self.trees = STRtree(points(trees)); self.walls = STRtree([g for _, g in footprints()])
        keep = []                                                # the tracks, and the shelters and people at every stop
        for l in lines:
            P = resample(l['p'])
            if l['mode'] == 'tram': keep += [LineString(P[i:i + 9]).buffer(1.7) for i in range(0, len(P) - 1, 8)]
            for _, s in l['stops']:
                a, r = side(P, s); t = np.array([r[1], -r[0]]); keep.append(Polygon([a + r * u + t * v for u, v in ((2, -3), (2, 3), (9, 3), (9, -3))]))
        self.keep = STRtree(keep)
    def asphalt(self, q): return np.isin(np.arange(len(q)), self.hard.query(points(q), predicate='dwithin', distance=HARD)[0])
    def free(self, q):
        g = points(q); bad = self.asphalt(q)
        for tree, d in ((self.trees, TRUNK), (self.walls, WALL), (self.keep, .1)): bad[tree.query(g, predicate='dwithin', distance=d)[0]] = True
        return ~bad

def side(P, s):                     # a point of a closed line and the unit vector to its right, as Path.dir() has it
    a, b = P[int(s) % len(P)], P[(int(s) + 1) % len(P)]; t = (b - a) / (np.linalg.norm(b - a) + 1e-9)
    return a, np.array([-t[1], t[0]])

def best(ground, cand, cost):
    ok = np.flatnonzero(ground.free(np.array(cand)))
    return int(min(ok, key=lambda i: cost[i])) if len(ok) else None

def place(net):
    ground = Ground(net['lines']); none = 0
    for l in net['lines']:
        if l['mode'] == 'bus': continue
        P = resample(l['p']); out = []
        for i in range(0, len(P), 30):
            q, at, cost = [], [], []
            for ds in (0, 3, -3, 6, -6, 9, -9, 12, -12):
                a, r = side(P, i + ds)
                for off in np.arange(2.7, 24, .3): q.append(a + r * off); at.append(((i + ds) % len(P), round(off * 10))); cost.append(off + .5 * abs(ds))
            k = best(ground, q, cost)
            if k is None: none += 1
            else: out += at[k]
        l['poles'] = [int(v) for v in out]
    print(sum(len(l.get('poles', [])) for l in net['lines']) // 2, 'wire poles,', none, 'left out for want of a place')
    count = collections.Counter()
    for e in net['edges']:
        e.pop('lamps', None)
        if e['k'] >= 7: continue
        p = np.array(e['p']).reshape(-1, 2) / 10; line = LineString(p); L = line.length; base, info = [], []
        def at(s, sd, more=0):
            a, b = (np.array(line.interpolate(np.clip(v, 0, L)).coords[0]) for v in (s - .05, s + .05)); t = (b - a) / (np.linalg.norm(b - a) + 1e-9)
            return (a + b) / 2 + np.array([-t[1], t[0]]) * sd * (e['w'] / 2 + .8 + more)
        s, i = 16, 0
        while s < L - 8:            # the rule of furnish() in src/streets.js
            sd = 1 if e['one'] and e['w'] > 9 else 1 if i % 2 else -1
            if not (sd > 0 and e['one'] and i % 2): base.append(at(s, sd)); info.append((i, s, sd))
            s += 17; i += 1
        if not base: continue
        count['all'] += len(base); moved = {}
        for (i, s, sd), wrong in zip(info, ground.asphalt(np.array(base))):
            if not wrong: continue
            cand = [(ds, m) for ds in (0, 2, -2, 4, -4, 6, -6) for m in np.arange(0, 14, .4) if 1 < s + ds < L - 1]
            k = best(ground, [at(s + ds, sd, m) for ds, m in cand], [m + .5 * abs(ds) for ds, m in cand])
            moved[str(i)] = 0 if k is None else [cand[k][0], round(cand[k][1] * 10)]; count['none' if k is None else 'moved'] += 1
        if moved: e['lamps'] = moved
    print(f"{count['all']} street lamps, {count['moved']} moved off the asphalt, {count['none']} left out")

if __name__ == '__main__':
    f = ROOT / 'public/data/net.json'; net = json.loads(f.read_text()); place(net)
    s = json.dumps(net, separators=(',', ':'), ensure_ascii=False); f.write_text(s); print(f'net.json {len(s) / 1e6:.2f} MB')
