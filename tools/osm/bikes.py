"""Turns data/raw/ into public/data/bikes.json: where bicycles and scooters stand and where they are ridden.

    .venv/bin/python tools/osm/bikes.py        # after bake.py: it keeps everything off carriageways and out of walls

All numbers are whole decimetres; yaw is in hundredths of a radian and points the way the front wheels face.
stands  [x, z, yaw, places]   the city's docking stations. Position: OpenStreetMap, moved up to 16 m to clear walls and
                              kerbs. Places: OpenStreetMap where it says, otherwise 8 (estimated)
racks   [x, z, yaw, places]   bicycle parking. Position: OpenStreetMap. 5 places unless it says (estimated)
bays    [x, z, yaw, places]   scooter parking, ESTIMATED: beside metro entrances and a third of the bus stops
lanes   [two-way, points]     cycle paths and painted lanes. Lanes are drawn at the edge of the carriageway
Data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import hashlib, json, math, re
import shapely
from shapely import STRtree
from shapely.affinity import rotate, translate
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import nearest_points, unary_union
from geo import RAW, ROOT, xz

DATA = ROOT / 'public' / 'data'
city = json.loads((DATA / 'city.json').read_text())
CH = city['chunk']
EXTENT = box(city['i0'] * CH + 40, city['j0'] * CH + 40, city['i1'] * CH - 40, city['j1'] * CH - 40)
load = lambda n: json.loads((RAW / f'{n}.json').read_text())['elements']
seeded = lambda *a: int.from_bytes(hashlib.md5(repr(a).encode()).digest()[:4], 'big') / 2 ** 32
def number(v, d=None):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)', str(v or '')); return float(m[1].replace(',', '.')) if m else d
def place(e):
    if 'lat' in e: return Point(xz(e['lat'], e['lon']))
    g = [xz(p['lat'], p['lon']) for p in e.get('geometry') or [] if p]
    return LineString(g).centroid if len(g) > 1 else None

# what is in the way, straight from the baked chunks
kind = {k: [] for k in ('road', 'water', 'grass', 'service')}
walls, trees = [], []
for f in (DATA / 'c').glob('*.json'):
    i, j = map(int, f.stem.split('_')); d = json.loads(f.read_text())
    P = lambda a: [(i * CH + a[k] / 10, j * CH + a[k + 1] / 10) for k in range(0, len(a), 2)]
    for k in kind:
        a = d['ground'].get(k) or []
        kind[k] += [Polygon(P(a[n:n + 6])) for n in range(0, len(a), 6)]
    walls += [Polygon(P(b['p'])).buffer(0) for b in d['buildings'] if b['s'] != 15]     # 15: an open canopy
    trees += [Point(i * CH + t[0] / 10, j * CH + t[1] / 10) for t in d['trees']]
T = {k: STRtree(v) for k, v in kind.items()}; WALL, TREE = STRtree(walls), STRtree(trees)
near = lambda t, g, r: len(t.query(g, 'dwithin', r)) > 0
roads = [LineString(list(zip(*[iter([v / 10 for v in r['p']])] * 2))) for r in city['roads']]
ROAD = STRtree(roads)
taken = []

def fit(p, w, d, reach, tag):
    """The free spot nearest to p for a row w metres wide and d deep, beside its street and backing on to it."""
    line = roads[ROAD.nearest(p)]; s = line.project(p)
    a, b = line.interpolate(max(0, s - 2)), line.interpolate(min(line.length, s + 2))
    along = math.atan2(b.x - a.x, b.y - a.y)
    best = None
    for r in [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16]:
        if r > reach or best and best[0] < r: break
        for k in range(1 if r == 0 else 12):
            q = translate(p, r * math.sin(k * math.pi / 6), r * math.cos(k * math.pi / 6))
            n = nearest_points(line, q)[0]
            for turn in (0, 1):
                face = along + math.pi / 2 * (1 + turn)
                if (q.x - n.x) * math.sin(face) + (q.y - n.y) * math.cos(face) < 0: face += math.pi    # wheels away from the street
                # a heading of yaw points along (sin, cos): turn the box, whose depth is along z, the same way
                g = translate(rotate(box(-w / 2, -d / 2, w / 2, d / 2), -math.degrees(face), origin=(0, 0)), q.x, q.y)
                if not EXTENT.contains(g) or near(WALL, g, .5) or near(T['road'], g, 1.5) or near(T['water'], g, .6) or near(TREE, g, .7): continue
                if any(g.distance(o) < 1 for o in taken): continue
                cost = r + 3 * near(T['road'], g, 3.4) + 4 * near(T['grass'], g, 0) + 4 * near(T['service'], g, 0) + turn
                if best is None or cost < best[0]: best = (cost, q, face, g)
    if best is None: return None
    taken.append(best[3])
    return [round(best[1].x * 10), round(best[1].y * 10), round(math.remainder(best[2], 2 * math.pi) * 100)]

out = dict(stands=[], racks=[], bays=[], lanes=[]); lost = []
places = [(e, e.get('tags', {}), place(e)) for e in load('places')]
places = [q for q in places if q[2] is not None and EXTENT.contains(q[2])]
for e, t, p in places:
    if t.get('amenity') != 'bicycle_rental' or t.get('shop') or t.get('bicycle_rental') == 'dropoff_point' or 'abandoned' in t: continue
    want = int(number(t.get('capacity'), 8))
    for n in dict.fromkeys((want, 8, 6)):
        got = n <= want and fit(p, n * .7 + 1.5, 2.9, 16, e['id'])
        if got: out['stands'].append(got + [n]); break
    else: lost.append(('stand', e['id'], round(p.x), round(p.y)))
for e, t, p in places:
    if t.get('amenity') != 'bicycle_parking' or t.get('access') == 'private' or t.get('indoor') == 'yes': continue
    n = max(2, min(10, int(number(t.get('capacity'), 10) // 2)))
    got = fit(p, n * .75, 1.9, 8, e['id'])
    if got: out['racks'].append(got + [n])
    else: lost.append(('rack', e['id'], round(p.x), round(p.y)))
for e, t, p in places:
    metro = t.get('railway') == 'subway_entrance'
    if not metro and not (t.get('highway') == 'bus_stop' and seeded('bay', e['id']) < .34): continue
    n = 6 if metro else 4
    a = seeded('at', e['id']) * 2 * math.pi
    got = fit(translate(p, 7 * math.sin(a), 7 * math.cos(a)), n * .65 + .6, 2, 14, e['id'])
    if got: out['bays'].append(got + [n])
WIDTH = dict(trunk=14, primary=14, secondary=13, tertiary=9, residential=7, unclassified=7, living_street=5.5)
def lane(line, two):
    for g in getattr(line.simplify(.2).intersection(EXTENT), 'geoms', [line.simplify(.2).intersection(EXTENT)]):
        if g.geom_type == 'LineString' and g.length > 12: out['lanes'].append([int(two), [round(v * 10) for p in g.coords for v in p]])
for e in load('streets'):
    t = e.get('tags', {}); k = t.get('highway')
    if e['type'] != 'way' or len(e.get('geometry') or []) < 2: continue
    line = LineString([xz(p['lat'], p['lon']) for p in e['geometry']])
    if k == 'cycleway' and t.get('cycleway') != 'crossing': lane(line, t.get('oneway') != 'yes')
    elif k in WIDTH:
        lanes = number(t.get('lanes'))
        w = min(max(number(t.get('width')) or (lanes * 3.4 + .6 if lanes else WIDTH[k] * (.62 if t.get('oneway') == 'yes' and WIDTH[k] > 7 else 1)), 4), 28)
        for side in ('left', 'right'):
            if 'lane' not in (t.get(f'cycleway:{side}'), t.get('cycleway:both')): continue
            g = line.offset_curve((1 if side == 'right' else -1) * (w / 2 - .9))     # z grows south, so sides swap
            two = t.get(f'cycleway:{side}:oneway') == 'no'
            if g.geom_type != 'LineString' or g.length < 12: continue
            lane(g if side == 'right' or two else g.reverse(), two)
(DATA / 'bikes.json').write_text(json.dumps(out, separators=(',', ':')))
print({k: len(v) for k, v in out.items()}, 'lanes', round(sum(LineString(list(zip(*[iter(l[1])] * 2))).length for l in out['lanes']) / 1e4, 1), 'km;', 'no room for', len(lost), lost[:12])
near0 = lambda k: sorted((round(math.hypot(q[0] / 10 + 7, q[1] / 10 - 101)), q) for q in out[k])[:3]
for k in ('stands', 'racks', 'bays'): print(k, near0(k))
