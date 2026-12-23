"""Turns data/raw/ into the files the game loads, public/data/.

    .venv/bin/python tools/osm/bake.py              # everything
    .venv/bin/python tools/osm/bake.py --preview    # also draws tools/out/map.png to compare with a real map

Same input, same output. Never edit public/data/ by hand: correct the rule here, or add a fact in data/facts/.

city.json       terrain grid, street names, routes, stops, stations, sizes; loaded once
c/<i>_<j>.json  one 256 m chunk. Coordinates are whole decimetres from the chunk's north-west corner.
                ground: {road, service, path, plaza, walk, worn, grass, water, aryk, river, yard}: flat [x,z, x,z, x,z ...]
                triangles. Every triangle lies inside one terrain triangle, so real heights leave no cracks. walk and worn are
                pavements put beside streets by rule (streetscape.py); aryk and river are holes for the channels below.
                kerb, bank: polylines around carriageway and water, where the ground steps up
                aryks: [width dm, 1 water + 2 closed at the start + 4 closed at the end, x,z ...]
                river: [left x,z, right x,z, bed height dm] x 2 per piece, 1 or 2 if a culvert begins or ends there; rail: [1 on a bridge, x,z ...], water on the left
                zebra: [x,z, x,z, traffic direction x,z x100]; marks: [0 solid, 1 broken, 2 double, 3 stop line, x,z ...]
                fence: [0 fence, 1 wall, 2 hedge, x,z ...]; bench: [x, z, yaw x100]; bin: [x, z]
                buildings: id, p outline, o courtyards, h height of the walls, b height of the bottom, l floors, e floors are
                estimated, n name; and, from styles.py: s type, c wall colour, d roof colour, f walls (by first corner)
                that face a street, m that street is a major one, w businesses [wall, distance along it, kind],
                r pitched roof {p: [x, z, height ...], the outline's corners first, t: triangles, g: a gable wall,
                k: made of this many rectangles, whose corners come first; the rest of the roof is flat}
                trees: [x, z, kind]
Data (c) OpenStreetMap contributors, ODbL 1.0.
"""
import collections, hashlib, json, math, multiprocessing, re, sys, time
import numpy as np
import shapely
from shapely import STRtree
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import linemerge, polygonize, unary_union
from geo import AREA, RAW, ROOT, Ground, xz
from names import english, former
import streetscape as st
import styles
from roofs import roof, wings

T0 = time.time()
def say(*a): print(f'{time.time() - T0:5.1f}s', *a, flush=True)

CHUNK, CELL = 256, 64
OUT = ROOT / 'public' / 'data'
b = AREA['box']
X0, Z0 = xz(b['north'], b['west']); X1, Z1 = xz(b['south'], b['east'])
I0, J0, I1, J1 = math.ceil(X0 / CHUNK), math.ceil(Z0 / CHUNK), math.floor(X1 / CHUNK), math.floor(Z1 / CHUNK)
EXTENT = box(I0 * CHUNK, J0 * CHUNK, I1 * CHUNK, J1 * CHUNK)
shapely.prepare(EXTENT)
load = lambda n: json.loads((RAW / f'{n}.json').read_text())['elements']
pts = lambda g: [xz(p['lat'], p['lon']) for p in g if p]
def seeded(*a): return int.from_bytes(hashlib.md5(repr(a).encode()).digest()[:4], 'big') / 2 ** 32
def number(v, d=None):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)', str(v or ''));  return float(m[1].replace(',', '.')) if m else d


def area(e):
    """The polygon of a closed way or a multipolygon relation, holes included."""
    if e['type'] == 'way':
        p = pts(e.get('geometry', []))
        g = Polygon(p) if len(p) > 3 and p[0] == p[-1] else None
    elif e['type'] == 'relation':
        def ring(role):
            lines = [LineString(pts(m['geometry'])) for m in e['members'] if m['type'] == 'way' and (m['role'] or 'outer') == role and len(pts(m.get('geometry') or [])) > 1]
            return unary_union(list(polygonize(linemerge(lines) if len(lines) > 1 else lines))) if lines else Polygon()
        g = ring('outer').difference(ring('inner'))
    else: return None
    if g is None or g.is_empty: return None
    return g if g.is_valid else g.buffer(0)


# ---------------------------------------------------------------- terrain
ground = Ground()
SEA0 = ground.at(0, 0)
NX, NZ = (I1 - I0) * CHUNK // CELL + 1, (J1 - J0) * CHUNK // CELL + 1
raw = np.array([[ground.at(I0 * CHUNK + i * CELL, J0 * CHUNK + j * CELL) - SEA0 for i in range(-2, NX + 2)] for j in range(-2, NZ + 2)])
assert np.isfinite(raw).all(), 'elevation tiles missing'
k = np.array([1, 4, 6, 4, 1]) / 16      # the source sees roofs and trees; streets do not have those bumps
H = sum(k[a] * k[c] * raw[a:a + NZ, c:c + NX] for a in range(5) for c in range(5))
say('terrain', H.shape, f'{H.min():.0f}..{H.max():.0f} m')

# ---------------------------------------------------------------- streets
WIDTH = dict(motorway=14, trunk=14, primary=14, secondary=13, tertiary=9, residential=7, unclassified=7, living_street=5.5,
             primary_link=5, secondary_link=5, tertiary_link=5, trunk_link=5, motorway_link=5)
FOOT = dict(footway=2.4, path=1.6, steps=2.4, cycleway=2.6, pedestrian=6, corridor=0)
streets = [e for e in load('streets') if e['type'] == 'way' and 'highway' in e['tags']]
names, name_id = [], {}
def english_name(t):
    e = t.get('name:en') or t.get('name:ru', t['name'])
    return english(t['name'], t.get('name:kk', t['name']), t.get('name:ru', t['name'])) if re.search('[а-яА-Я]', e) else e
def street_name(t):
    if not t.get('name'): return -1
    key = t['name']
    if key not in name_id:
        name_id[key] = len(names)
        names.append([t.get('name:kk', t['name']), t.get('name:ru', t['name']), english_name(t), t.get('old_name:en') or former(t.get('old_name:ru') or t.get('old_name'))])
    return name_id[key]

roads, shapes = [], collections.defaultdict(list)
feet, decks, zebra_ways = [], [], []      # mapped footways, what crosses the rivers, mapped crossings
LIT = lambda t: 'traffic_signals' in (t.get('crossing'), t.get('crossing:signals'), t.get('highway')) or t.get('crossing:signals') == 'yes'
measured = 0
for e in streets:
    t, kind = e['tags'], e['tags']['highway']
    p = pts(e['geometry'])
    if len(p) < 2: continue
    line = LineString(p)
    if not EXTENT.intersects(line): continue
    under = t.get('tunnel') not in (None, 'no') or number(t.get('layer'), 0) < 0 and str(t.get('layer')).startswith('-')
    if under or t.get('indoor') == 'yes' or t.get('level', '0').startswith('-'): continue
    if t.get('footway') == 'crossing' and t.get('crossing') != 'unmarked': zebra_ways.append((line, LIT(t)))
    if t.get('bridge') not in (None, 'no') and kind not in WIDTH and kind != 'corridor': decks.append(line.buffer(max(2.4, number(t.get('width'), 3)) / 2, cap_style='flat'))
    if t.get('area') == 'yes' and p[0] == p[-1]:
        shapes['plaza' if kind in FOOT else 'service'].append(area(e)); continue
    if kind in WIDTH:
        lanes = number(t.get('lanes'))
        w = number(t.get('width')) or (lanes * 3.4 + .6 if lanes else WIDTH[kind] * (.62 if t.get('oneway') == 'yes' and WIDTH[kind] > 7 else 1))
        measured += bool(t.get('width') or lanes)
        w = min(max(w, 4), 28)
        shapes['road'].append(line.buffer(w / 2, quad_segs=3))
        roads.append(dict(p=p, n=e['nodes'], w=w, k=kind, s=street_name(t), one=t.get('oneway') == 'yes', lanes=int(lanes or max(1, w // 3.4)),
                          mark=t.get('lane_markings'), measured=bool(lanes), ahead=int(number(t.get('lanes:forward'), 0))))
    elif kind == 'service':
        shapes['service'].append(line.buffer(number(t.get('width'), 3.6 if t.get('service') in ('driveway', 'alley') else 4.6) / 2, quad_segs=2))
    elif FOOT.get(kind) and t.get('footway') != 'crossing':
        if kind in ('footway', 'path', 'pedestrian'): feet.append(p)
        w = number(t.get('width'), FOOT[kind])
        shapes['plaza' if kind == 'pedestrian' else 'path'].append(line.buffer(min(w, 16) / 2, quad_segs=2))
        if kind == 'pedestrian' and t.get('name'): roads.append(dict(p=p, n=e['nodes'], w=min(w, 16), k=kind, s=street_name(t), one=False, lanes=0))
say(len(roads), 'streets,', f'{100 * measured / max(1, sum(r["k"] != "pedestrian" for r in roads)):.0f}% with a mapped width or lane count,', len(names), 'names')

# ---------------------------------------------------------------- land and water
places = load('places')
GREEN = {('landuse', 'grass'), ('landuse', 'forest'), ('landuse', 'flowerbed'), ('landuse', 'meadow'), ('landuse', 'village_green'), ('natural', 'wood'),
         ('natural', 'grassland'), ('natural', 'scrub'), ('leisure', 'park'), ('leisure', 'garden')}
woods = []
for e in places:
    t = e.get('tags', {})
    if e['type'] == 'node': continue
    g = area(e)
    if g is None or not g.intersects(EXTENT): continue
    if any((k, t.get(k)) in GREEN for k in ('landuse', 'natural', 'leisure')):
        shapes['grass'].append(g)
        if t.get('natural') == 'wood' or t.get('landuse') == 'forest': woods.append(g)
    elif t.get('water') == 'river': pass                # the channel is built from its centre line
    elif t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool' or t.get('amenity') == 'fountain': shapes['water'].append(g)
    elif t.get('leisure') in ('pitch', 'track', 'playground'): shapes['pitch'].append(g)
    elif t.get('amenity') == 'parking': shapes['service'].append(g)
drains, covered, currents, weirs = [], [], collections.defaultdict(list), []
for e in load('streets'):
    t = e.get('tags', {}); w = t.get('waterway')
    if not w or e['type'] != 'way' or len(e.get('geometry', [])) < 2: continue
    line = LineString(pts(e['geometry']))
    if not EXTENT.intersects(line): continue
    if w == 'weir': weirs.append(line)
    elif t.get('tunnel') not in (None, 'no'): covered.append(line)
    elif w == 'river' and number(t.get('width'), 5) >= 3: currents[t.get('int_name')].append(line)
    else: drains.append((line, number(t.get('width'))))
fuse = lambda gs: shapely.make_valid(unary_union([g for g in gs if g is not None and not g.is_empty]))
layers = {n: fuse(shapes[n]) for n in ('road', 'water', 'service', 'plaza', 'path', 'pitch', 'grass')}
say('surfaces merged')

# ---------------------------------------------------------------- buildings
B = [e for e in load('buildings')]
FACTS = collections.defaultdict(dict)       # what we know better than the map
for q in json.loads((ROOT / 'data' / 'facts' / 'buildings.json').read_text()): FACTS[q['osm']].update(q['value'])
KIND = dict(house=1, detached=1, garages=1, garage=1, shed=1, service=1, kiosk=1, roof=1, warehouse=1, retail=1, kindergarten=2, school=3, university=4, college=4, hospital=4, office=5, commercial=3, apartments=5, dormitory=5, hotel=7, church=2, mosque=2)
rows = []
for e in B:
    fact = FACTS.get(e['type'][0] + str(e['id']), {}); t = {**e.get('tags', {}), **fact}
    part = 'building:part' in t and 'building' not in t
    if not part and t.get('building') in (None, 'no', 'construction', 'ruins'): continue
    g = area(e)
    if g is None or g.area < 6 or not EXTENT.contains(g.representative_point()): continue
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.area < 6: continue
        s = q.simplify(.25)
        if s.geom_type != 'Polygon' or not s.is_valid: s = q
        rows.append(dict(g=s, t=t, facts=fact, id=e['type'][0] + str(e['id']), part=part, l=number(t.get('building:levels')), h=number(t.get('height')), base=number(t.get('min_height'), (number(t.get('building:min_level'), 0)) * 3.1)))
whole = [r for r in rows if not r['part']]; parts = [r for r in rows if r['part']]
if parts:   # a building drawn as parts is only its parts, where they cover most of it
    tree = STRtree([r['g'] for r in parts])
    for r in whole:
        hit = [parts[i] for i in tree.query(r['g'], predicate='intersects') if r['g'].contains(parts[i]['g'].representative_point())]
        if hit and unary_union([q['g'] for q in hit]).intersection(r['g']).area > .6 * r['g'].area: r['drop'] = True
        for q in hit: q['t'] = {**r['t'], **q['t']}
rows = [r for r in rows if not r.get('drop')]
known = [r for r in rows if r['l'] and not r['part']]
near = STRtree([r['g'].centroid for r in known])
def guess(r):
    """Floors where the map has none: like the nearest mapped buildings of similar size, otherwise by type."""
    a, k = r['g'].area, r['t'].get('building', 'yes')
    if a < 45 or k in ('garage', 'garages', 'shed', 'service', 'kiosk', 'roof'): return 1
    if k in ('house', 'detached'): return 1 + (seeded(r['id']) > .7)
    c = r['g'].centroid
    like = [known[i]['l'] for i in near.query(c, predicate='dwithin', distance=220) if .5 < known[i]['g'].area / a < 2]
    if len(like) >= 3: return float(np.median(like))
    return KIND.get(k) or (1 if a < 140 else 2 if a < 300 else 4)
made = 0
for r in rows:
    r['est'] = not (r['h'] or r['l'])
    r['l'] = max(1, round(r['l'] or (r['h'] / 3.1 if r['h'] else guess(r))))
    made += r['est']
say(len(rows), 'buildings,', f'{100 * made / len(rows):.0f}% with estimated floors')
for r in rows: r['open'] = r['t'].get('building') == 'roof'       # a roof on posts: no wall to anyone
shapes_ = [Polygon() if r['open'] else r['g'] for r in rows]; solid = STRtree(shapes_)
say(styles.businesses(places, rows, solid, xz), 'businesses placed in buildings')
streets_ = styles.Streets(roads)
def dress(r):
    """Type, fronts, roof and the height of the walls; done per building, in the chunk workers."""
    r['fronts'] = streets_.fronts(r, solid, shapes_)
    r['s'] = styles.style(r, any(m for _, m in r['fronts']))
    kind, pitch = styles.roof_kind(r)
    known = r['h']
    r['h'] = known or r['l'] * styles.FLOOR[r['s']] + .7
    if r['s'] == styles.CANOPY:          # how high it stands, where the map does not say (estimated): larger roofs stand higher
        a = r['g'].area; r['h'] = known or max(r['base'] + .25, 3.4 if a < 60 else 4 if a < 300 else 4.6)
        r['fronts'] = []
    r['roof'] = None
    if kind:
        ring = lambda q: list(shapely.geometry.polygon.orient(Polygon(q), 1).exterior.coords)[:-1]
        a = ring(r['g'].exterior), [ring(q) for q in r['g'].interiors if Polygon(q).area > 4], pitch, 2.6 if r['s'] == 0 else 3.6, .45
        try: r['roof'] = roof(*a, kind == 'gabled')
        except shapely.errors.GEOSException: pass
        r['roof'] = r['roof'] or wings(*a, 0 if r['t'].get('roof:shape') else .7)       # a mapped roof is never left out
    shape = r['t'].get('roof:shape')
    r['lost'] = shape if shape and shape != 'flat' and not r['roof'] else None
    if r['roof'] and known: r['h'] = max(known - r['roof']['rise'] * .7, r['l'] * 2.6)     # a mapped height includes the roof

# ---------------------------------------------------------------- pavements, aryks, crossings, rivers (rules in streetscape.py)
# exactly the surface that src/map.js draws
def height(x, z):
    u, v = min(max((x - I0 * CHUNK) / CELL, 0), NX - 1.001), min(max((z - J0 * CHUNK) / CELL, 0), NZ - 1.001)
    i, j = int(u), int(v); a, c = u - i, v - j
    return H[j, i] + (H[j, i + 1] - H[j, i]) * a + (H[j + 1, i] - H[j, i]) * c if a + c <= 1 else H[j + 1, i + 1] + (H[j + 1, i] - H[j + 1, i + 1]) * (1 - a) + (H[j, i + 1] - H[j + 1, i + 1]) * (1 - c)

houses = [r['g'] for r in rows if not r['base'] and not r['open']]
degree = collections.Counter(n for r in roads if r['k'] != 'pedestrian' for i, n in enumerate(r['n']) for _ in range(1 if i in (0, len(r['n']) - 1) else 2))
junction = [Point(q) for r in roads if r['k'] != 'pedestrian' for q, n in zip(r['p'], r['n']) if degree[n] > 2]
side, lengths = st.sides(roads, feet, None, houses)
say('street sides, km:', {k: round(v / 1000) for k, v in lengths.items()})
zebra_nodes = [(xz(e['lat'], e['lon']), LIT(e['tags'])) for e in places if e['type'] == 'node' and e.get('tags', {}).get('highway') == 'crossing' and e['tags'].get('crossing') != 'unmarked']
zebras = st.crossings(zebra_ways, zebra_nodes, [r for r in roads if r['k'] != 'pedestrian'], layers['road'], junction)
say(len(zebras), 'crossings')

channel, rivers = [], []        # rivers run in concrete, as wide as the weirs mapped across them
for name, lines in currents.items():
    merged = linemerge(lines) if len(lines) > 1 else lines[0]
    for l in st.lines_of(merged):
        across = [w for w in weirs if l.distance(w) < 1]
        W = float(np.clip(np.median([w.length for w in across]), 6, 16)) if across else 6
        for q in st.lines_of(l.intersection(EXTENT.buffer(20))):
            if q.length < 12: continue
            c = [[round(v, 1) for v in a] for a in st.river(q, W, [l.intersection(w).centroid for w in across if l.intersects(w)], height)]
            rivers.append(c)
            for a, b in zip(c, c[1:]):
                g = Polygon([a[:2], a[2:4], b[2:4], b[:2]]); channel.append(g if g.is_valid else g.buffer(0))
channel = fuse(channel)
layers['river'] = channel.difference(unary_union([layers['road'], *decks])).buffer(-.2, join_style='mitre').buffer(.2, join_style='mitre')

broad = lambda n: fuse(side[n]).difference(layers['path'].buffer(.1, quad_segs=1)).buffer(-.45, join_style='mitre').buffer(.45, join_style='mitre')    # no slivers
side['walk'], side['worn'] = [broad('walk')], [broad('worn')]
walkable = unary_union([layers['path'], layers['plaza'], *side['walk'], *side['worn']]); shapely.prepare(walkable)
for c in zebras:                # from the crossing to the pavement, over grass and aryk
    u = (c['b'] - c['a']) / np.linalg.norm(c['b'] - c['a'])
    for p, d in ((c['a'], -u), (c['b'], u)):
        x = LineString([p + d * .1, p + d * 8]).intersection(walkable)
        l = Point(p).distance(x) + .6 if not x.is_empty else 3
        side['walk'].append(LineString([p - d * .5, p + d * l]).buffer(2, cap_style='flat'))
layers['walk'], layers['worn'] = fuse(side['walk']), fuse(side['worn'])
layers['grass'] = fuse([layers['grass'], *side['verge']])

# a paved apron round every metro entrance, so that the footpaths meeting there leave no pointed scraps of bare ground
aprons = []
for d in json.loads((ROOT / 'data/facts/metro-entrances.json').read_text())['entrances']:
    if d['kind'] == 'pavilion': continue
    a, b = np.array(d['mouth']), np.array(d['back']); u = (b - a) / np.linalg.norm(b - a); n = np.array([-u[1], u[0]]); h = d['roof_w'] / 2 + 1.5
    aprons.append(Polygon([a - u * 11 + n * h, a - u * 11 - n * h, b + u * 1.5 - n * h, b + u * 1.5 + n * h]))
layers['plaza'] = fuse([layers['plaza'], *aprons])
wall = fuse([g.buffer(.5, quad_segs=1) for g in houses])
stop_aryk = unary_union([layers['road'].buffer(.5, quad_segs=2), wall, channel.buffer(1.2), layers['water'].buffer(.5),
                         *[layers[n].buffer(.12, quad_segs=1) for n in ('service', 'plaza', 'path', 'walk', 'worn')]])
mapped = fuse([l.buffer(7, cap_style='flat') for l, _ in drains] + [l.buffer(4, cap_style='flat') for l in covered])
dig = collections.defaultdict(list)
big_roads = STRtree([LineString(r['p']) for r in roads])
for line, w in drains:          # mapped ditches; the big one along Abay is the Main Aryk, its size is estimated
    r = roads[big_roads.nearest(line.interpolate(.5, normalized=True))]
    abay = w is None and r['s'] >= 0 and names[r['s']][2].startswith('Abay ')
    dig[1.5 if abay else min(max(w or .7, .45), 2), True, True].append(line)
for line, w, wet in side['aryk']: dig[w, wet, False].append(line)
trough = []
for (w, wet, real), lines in dig.items():
    g = unary_union(lines).difference(stop_aryk)
    g = linemerge(g if real else g.difference(mapped))
    trough += [(q.simplify(.08), w, wet) for q in st.lines_of(g) if q.length > (3 if real else 6)]
layers['aryk'] = fuse([q.buffer(w / 2 + .14, cap_style='flat', join_style='mitre') for q, w, _ in trough])
say(f"{sum(q.length for q, *_ in trough) / 1000:.0f} km of aryk, {sum(l.length for l, _ in drains) / 1000:.1f} km of it mapped; {len(rivers)} river pieces")

lane_paint = [(3, LineString(q)) for c in zebras for q in c['stop']] + st.paint(roads, zebras, junction)
open_way = unary_union([layers[n].buffer(.3, quad_segs=1) for n in ('road', 'service', 'path', 'plaza')])
fences, seats, bins = [], [], []
for e in load('streets') + places:
    t = e.get('tags', {}); k_ = dict(fence=0, wall=1, city_wall=1, hedge=2).get(t.get('barrier'))
    if k_ is not None and e['type'] == 'way' and len(e.get('geometry', [])) > 1:
        fences += [(k_, q.simplify(.1)) for q in st.lines_of(LineString(pts(e['geometry'])).difference(open_way)) if q.length > 1]
walks_ = [LineString(q) for q in feet]; walk_tree = STRtree(walks_)
solid = STRtree(shapes_)
free = lambda p, d: EXTENT.contains(p) and not len(solid.query(p, predicate='dwithin', distance=d))
wet_ = unary_union([layers['road'].buffer(.3, quad_segs=1), layers['river'], layers['aryk'], layers['water']]); shapely.prepare(wet_)
for e in places:
    t = e.get('tags', {})
    if t.get('amenity') not in ('bench', 'waste_basket') or e['type'] != 'node': continue
    x, z = xz(e['lat'], e['lon']); p = Point(x, z)
    if not free(p, .5) or wet_.contains(p): continue
    if t['amenity'] == 'waste_basket': bins.append((x, z)); continue
    a = number(t.get('direction')); l = walks_[walk_tree.nearest(p)]; q = l.interpolate(l.project(p))
    seats.append((x, z, math.pi - math.radians(a) if a is not None else math.atan2(q.x - x, q.y - z) if .3 < q.distance(p) < 12 else 6.28 * seeded(e['id'])))
say(len(lane_paint), 'painted lines,', len(fences), 'fences,', len(seats), 'benches,', len(bins), 'bins')

# ---------------------------------------------------------------- trees
hard = unary_union([layers[n] for n in ('road', 'service', 'water', 'river', 'aryk')]); shapely.prepare(hard)
trees = []
built = STRtree([r['g'] for r in rows])     # canopies too: no tree grows through a roof
kerbside = layers['road'].buffer(.5, quad_segs=2); shapely.prepare(kerbside)      # room for the trunk
def plant(x, z, kind, mapped=False):
    p = Point(x, z)
    if kerbside.contains(p):
        if not mapped: return
        # a mapped tree on our carriageway: the width is a guess more often than the tree, so it moves to the first free spot behind the kerb
        r = layers['road']; q = r.boundary.interpolate(r.boundary.project(p)); d = p.distance(q); s = 1 if r.contains(p) else -1
        if d > 2 or d < .01: return
        u, v = s * (q.x - x) / d, s * (q.y - z) / d
        p = next((o for o in (Point(q.x + u * k, q.y + v * k) for k in (.6, 1.2, 1.8, 2.4)) if not kerbside.contains(o) and not hard.contains(o)), None)
        if p is None: return
        x, z = p.x, p.y
    if not EXTENT.contains(p) or hard.contains(p) or len(built.query(p, predicate='dwithin', distance=1.6)): return
    trees.append((x, z, kind))
KINDS = dict(needleleaved=2, broadleaved=0)
for e in places:
    t = e.get('tags', {})
    if t.get('natural') == 'tree': plant(*xz(e['lat'], e['lon']), KINDS.get(t.get('leaf_type'), 0), True)
    elif t.get('natural') == 'tree_row' and e['type'] == 'way':
        line = LineString(pts(e['geometry']))
        kind = KINDS.get(t.get('leaf_type'), 1 if seeded(e['id']) > .72 else 0)
        for i in range(int(line.length // 6.5) + 1): q = line.interpolate(i * 6.5); plant(q.x, q.y, kind, True)
for n, g in enumerate(woods):
    x0, z0, x1, z1 = g.bounds; shapely.prepare(g); s = 9.5
    for i in range(math.floor(x0 / s), math.ceil(x1 / s)):
        for j in range(math.floor(z0 / s), math.ceil(z1 / s)):
            x, z = (i + .15 + .7 * seeded(i, j, 0)) * s, (j + .15 + .7 * seeded(i, j, 1)) * s
            if g.contains(Point(x, z)): plant(x, z, 2 if seeded(i, j, 2) < .2 else 1 if seeded(i, j, 2) > .85 else 0)
mapped_tree = STRtree([Point(t[:2]) for t in trees])
clear = unary_union([layers['path'], layers['plaza'], layers['walk'], layers['worn']]).buffer(.35, quad_segs=1); shapely.prepare(clear)
for x, z, k_ in side['trees']:          # the rows along the streets, where the map has no trees (estimated)
    p = Point(x, z)
    if not clear.contains(p) and not len(mapped_tree.query(p, predicate='dwithin', distance=5)): plant(x, z, k_)
seen, thin = set(), []
for x, z, k_ in trees:
    c = (round(x / 3.2), round(z / 3.2))
    if c not in seen: seen.add(c); thin.append((x, z, k_))
trees = thin
say(len(trees), 'trees')

# ---------------------------------------------------------------- chunks
def triangles(g):
    out = []
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.is_empty: continue
        for t in shapely.constrained_delaunay_triangles(q).geoms:
            out.append(t.exterior.coords[:3])
    return out
if OUT.exists():
    for f in OUT.glob('c/*.json'): f.unlink()
(OUT / 'c').mkdir(parents=True, exist_ok=True)
by = lambda items, at: (lambda d: [d[(math.floor(at(i)[0] / CHUNK), math.floor(at(i)[1] / CHUNK))].append(i) for i in items] and d)(collections.defaultdict(list))
for r in rows: c = r['g'].representative_point(); r['at'] = (c.x, c.y)
B_, T_ = by(rows, lambda r: r['at']), by(trees, lambda t: t)
ORDER = ['road', 'river', 'aryk', 'water', 'service', 'plaza', 'path', 'walk', 'worn', 'pitch', 'grass']
def street(ij, frame, river, dm):
    """The lines and small things of one chunk; see the top of this file."""
    o = collections.defaultdict(list); on_edge = lambda p: frame.boundary.distance(Point(p)) < .06
    inside = lambda tree, items: [items[i] for i in tree.query(frame, predicate='intersects')]
    flat = lambda g: [v for p in g.coords for v in dm(*p[:2])]
    for l, w, wet in inside(*TREES['aryk']):
        for q in st.lines_of(l.intersection(frame)):
            if q.length > .4: o['aryks'].append([round(w * 10), wet + 2 * (not on_edge(q.coords[0])) + 4 * (not on_edge(q.coords[-1])), *flat(q)])
    for k, l in inside(*TREES['paint']):
        for q in st.lines_of(l.intersection(frame)): o['marks'].append([k, *flat(q.simplify(.08))])
    for k, l in inside(*TREES['fence']):
        for q in st.lines_of(l.intersection(frame)): o['fence'].append([k, *flat(q)])
    here = lambda x, z: (math.floor(x / CHUNK), math.floor(z / CHUNK)) == ij
    for c in zebras:
        if here(*c['mid']): o['zebra'].append([*dm(*c['a']), *dm(*c['b']), round(c['t'][0] * 100), round(c['t'][1] * 100)])
    for c in rivers:
        for a, b in zip(c, c[1:]):
            if here((a[0] + b[2]) / 2, (a[1] + b[3]) / 2): o['river'].append([v for q in (a, b) for v in (*dm(*q[:2]), *dm(*q[2:4]), round(q[4] * 10))] + [(a is c[0]) + 2 * (b is c[-1])])
    for g in getattr(river, 'geoms', [river]):
        if g.geom_type != 'Polygon': continue
        g = shapely.geometry.polygon.orient(g, 1)
        for ring in (g.exterior, *g.interiors):
            run, was = [], None
            for a, b in zip(ring.coords, ring.coords[1:]):
                m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
                k = None if frame.boundary.distance(m) < .06 and frame.boundary.buffer(.06).contains(LineString([a, b])) else int(channel.boundary.distance(m) > .45)
                if k != was and len(run) > 1 and was is not None: o['rail'].append([was, *[v for p in run for v in dm(*p)]])
                if k != was: run, was = [a], k
                run.append(b)
            if len(run) > 1 and was is not None: o['rail'].append([was, *[v for p in run for v in dm(*p)]])
    for x, z, a in seats:
        if here(x, z): o['bench'].append([*dm(x, z), round(a * 100)])
    for x, z in bins:
        if here(x, z): o['bin'].append(dm(x, z))
    return o
index = lambda items, at: (STRtree([i[at] for i in items]), items)
TREES = dict(aryk=index(trough, 0), paint=index(lane_paint, 1), fence=index(fences, 1))

def chunk(ij):
    i, j = ij
    ox, oz = i * CHUNK, j * CHUNK
    frame = box(ox, oz, ox + CHUNK, oz + CHUNK)
    dm = lambda x, z: (round((x - ox) * 10), round((z - oz) * 10))
    local, rest = {}, frame
    for n in ORDER:
        if rest.is_empty: g = rest
        else:
            try: g = layers[n].intersection(frame).intersection(rest)
            except shapely.errors.GEOSException:        # two edges all but on top of one another: overlay on a millimetre grid
                g = shapely.intersection(layers[n].intersection(frame), rest, grid_size=.001)
        g = shapely.set_precision(g.simplify(.12), .1)
        local[n] = g; rest = rest.difference(g)
    local['yard'] = shapely.set_precision(rest, .1)
    # Cut everything by everything, folds of the ground included, on one grid of decimetres, so that neighbours share every
    # corner. Rounding each surface by itself leaves long thin gaps between them.
    S = CELL; folds = [LineString([(ox + a * S, oz), (ox + a * S, oz + CHUNK)]) for a in range(1, CHUNK // S)] + [LineString([(ox, oz + a * S), (ox + CHUNK, oz + a * S)]) for a in range(1, CHUNK // S)]
    for a in range(CHUNK // S):
        for c in range(CHUNK // S): folds.append(LineString([(ox + a * S + S, oz + c * S), (ox + a * S, oz + c * S + S)]))
    net = shapely.union_all([g.boundary for g in local.values() if not g.is_empty] + [frame.boundary, *folds], grid_size=.1)
    faces, tri = collections.defaultdict(list), {}
    for g in local.values(): shapely.prepare(g)
    for g in polygonize(net):
        p = g.representative_point(); faces[next((n for n in ORDER if local[n].contains(p)), 'yard')].append(g)
    for n in [*ORDER, 'yard']:
        flat = [v for g in faces[n] for t in triangles(g) for p in t for v in dm(*p)]
        local[n] = unary_union(faces[n])
        if flat: tri[n] = flat
    left = CHUNK ** 2 - sum(abs((t[2] - t[0]) * (t[5] - t[1]) - (t[3] - t[1]) * (t[4] - t[0])) for f in tri.values() for t in zip(*[iter(f)] * 6)) / 200
    assert abs(left) < .01, f'chunk {ij}: {left:.2f} square metres of ground missing or double'
    def edges(g):     # where one surface stands higher than its neighbour; not along the chunk border
        out, line = [], g.boundary.difference(frame.boundary.buffer(.05)) if not g.is_empty else g
        if line.geom_type == 'MultiLineString' or line.geom_type == 'GeometryCollection': line = linemerge([q for q in line.geoms if q.geom_type == 'LineString']) if len(line.geoms) > 1 else line
        for q in getattr(line, 'geoms', [line]):
            if q.geom_type != 'LineString' or q.length < .3: continue
            for c in range(0, max(1, len(q.coords) - 1), 60): out.append([v for p in q.coords[c:c + 61] for v in dm(*p)])
        return out
    out = dict(ground=tri, kerb=edges(local['road']), bank=edges(local['water']), trees=[[*dm(x, z), k_] for x, z, k_ in T_[i, j]], buildings=[])
    out.update(street(ij, frame, local['river'], dm))
    for r in sorted(B_[i, j], key=lambda r: r['id']):
        ring = lambda q: [v for p in list(shapely.geometry.polygon.orient(Polygon(q), 1).exterior.coords)[:-1] for v in dm(*p)]
        dress(r)
        o = dict(id=r['id'], p=ring(r['g'].exterior), h=round(r['h'], 1), l=r['l'], s=r['s'])
        if r['g'].interiors: o['o'] = [ring(q) for q in r['g'].interiors if Polygon(q).area > 4]
        if r['base']: o['b'] = round(r['base'], 1)
        c, rc, w, f = styles.wall_colour(r), styles.roof_colour(r), styles.on_walls(r, r['fronts']), r['fronts']
        if c: o['c'] = c
        if rc: o['d'] = rc
        if f: o['f'] = [i for i, _ in f]
        if any(m for _, m in f): o['m'] = 1
        if w: o['w'] = w
        if r['roof']:
            q = r['roof']; o['r'] = dict(p=[v for x, z, h in q['p'] for v in (*dm(x, z), round(h * 10))], t=q['t'])
            for k in 'gk':
                if k in q: o['r'][k] = q[k]
        if r['s'] == styles.CANOPY and r['base'] < r['h']:
            taken = lambda p: any(layers[n].intersects(p) for n in ('road', 'aryk', 'water', 'river')) or len(solid.query(p, predicate='dwithin', distance=.2))
            o['k'] = [v for q in styles.posts(r['g'], taken) for v in dm(*q)]
        if r['est']: o['e'] = 1
        if r['t'].get('name'): o['n'] = r['t'].get('name:en') or r['t'].get('name:ru') or r['t']['name']
        out['buildings'].append(o)
    s = json.dumps(out, separators=(',', ':'), ensure_ascii=False)
    (OUT / 'c' / f'{i}_{j}.json').write_text(s)
    return len(s), {n: len(f) // 6 for n, f in tri.items()}, [(r['lost'], r['id']) for r in B_[i, j] if r['lost']]


total, tri_n, lost = 0, collections.Counter(), collections.defaultdict(list)
with multiprocessing.get_context('fork').Pool(5) as pool:      # five, to leave the machine usable
    for size, count, gone in pool.imap_unordered(chunk, [(i, j) for i in range(I0, I1) for j in range(J0, J1)], 4): 
        total += size; tri_n.update(count)
        for shape, id_ in gone: lost[shape].append(id_)
say((I1 - I0) * (J1 - J0), 'chunks,', f'{total / 1e6:.1f} MB,', dict(tri_n))
assert not {'hipped', 'gabled', 'mansard'} & set(lost), lost      # a mapped pitched roof is never left out
built_ = {q['id']: q for f in OUT.glob('c/*.json') for q in json.loads(f.read_text())['buildings']}
assert all(built_[r['id']]['s'] == styles.CANOPY for r in rows if r['open'] and r['id'] in built_), 'an open roof was given walls'
if lost: say('mapped roof shapes drawn flat:', {k: (len(v), sorted(v)[:4]) for k, v in lost.items()})

sights = []
for f in sorted((ROOT / 'data' / 'facts' / 'sights').glob('*.json')):
    try: q = json.loads(f.read_text())
    except ValueError: say('unreadable', f.name); continue
    if q.get('x') is None: continue
    sights.append(dict(id=q['slug'], n=q['name'], x=round(q['x'], 1), z=round(q['z'], 1), f=q.get('facing'), t=q.get('blurb', ''), osm=q.get('osm', [])))
city = dict(sights=sights, credit='© OpenStreetMap contributors', chunk=CHUNK, cell=CELL, i0=I0, j0=J0, i1=I1, j1=J1, sea=round(SEA0),
            nx=NX, nz=NZ, heights=[round(float(v) * 10) for v in H.ravel()], names=names,
            roads=[dict(p=[round(v * 10) for q in r['p'] for v in q], w=round(r['w'], 1), k=r['k'], s=r['s'], one=int(r['one']), l=r['lanes']) for r in roads])
def outline(n, least, strip=0):        # simplified shapes for the maps in the game, drawn even-odd: holes are rings of their own
    g = layers[n].intersection(EXTENT).buffer(-strip).buffer(strip).simplify(4)        # strip: verges narrower than twice this are left out
    rings = lambda q: [q.exterior, *(r for r in q.interiors if box(*r.bounds).area > least / 2)]
    return [[round(v * 10) for c in r.coords[:-1] for v in c] for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > least for r in rings(q)]
city.update(green=outline('grass', 1500, 6), water=outline('water', 250) + outline('river', 250))
s = json.dumps(city, separators=(',', ':'), ensure_ascii=False); (OUT / 'city.json').write_text(s)
say('city.json', f'{len(s) / 1e6:.2f} MB')

if '--preview' in sys.argv:
    from PIL import Image, ImageDraw
    S = .5; im = Image.new('RGB', (int((I1 - I0) * CHUNK * S), int((J1 - J0) * CHUNK * S)), '#e9e4d8'); d = ImageDraw.Draw(im)
    C = dict(road='#8b8f94', water='#7fb2d6', service='#c4c4c0', plaza='#e6cfa8', path='#f6efe0', walk='#fff2c0', worn='#d8d4c0', aryk='#2030c0', river='#3070ff', pitch='#cdb48c', grass='#b9d39a', yard='#e9e4d8')
    P = lambda x, z: ((x - I0 * CHUNK) * S, (z - J0 * CHUNK) * S)
    for i in range(I0, I1):
        for j in range(J0, J1):
            c = json.loads((OUT / 'c' / f'{i}_{j}.json').read_text())
            at = lambda f: [P(i * CHUNK + f[q] / 10, j * CHUNK + f[q + 1] / 10) for q in range(0, len(f), 2)]
            for n, f in c['ground'].items():
                p = at(f)
                for q in range(0, len(p), 3): d.polygon(p[q:q + 3], fill=C[n])
            for q in c.get('marks', []): d.line(at(q[1:]), fill='#ffffff')
            for q in c.get('zebra', []): d.line(at(q[:4]), fill='#e02020', width=2)
            for q in c['buildings']: d.polygon(at(q['p']), fill='#b3563f' if q['l'] > 8 else '#cf8f62' if not q.get('e') else '#d9b79a')
            for x, z, _ in c['trees']: p = P(i * CHUNK + x / 10, j * CHUNK + z / 10); d.point(p, fill='#3f7a3a')
    (ROOT / 'tools' / 'out').mkdir(exist_ok=True); im.save(ROOT / 'tools' / 'out' / 'map.png'); say('preview', im.size)
