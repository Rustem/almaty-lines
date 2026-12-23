"""Turns data/raw/ into the files the game loads, public/data/.

    .venv/bin/python tools/osm/bake.py              # everything
    .venv/bin/python tools/osm/bake.py --preview    # also draws tools/out/map.png to compare with a real map

Same input, same output. Never edit public/data/ by hand: correct the rule here, or add a fact in data/facts/.

city.json       terrain grid, street names, routes, stops, stations, sizes; loaded once
c/<i>_<j>.json  one 256 m chunk. Coordinates are whole decimetres from the chunk's north-west corner.
                ground: {road, service, path, plaza, grass, water, yard}: flat [x,z, x,z, x,z ...] triangles.
                Every triangle lies inside one terrain triangle, so real heights leave no cracks.
                kerb, bank: polylines around carriageway and water, where the ground steps up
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
def street_name(t):
    if not t.get('name'): return -1
    key = t['name']
    if key not in name_id:
        name_id[key] = len(names)
        names.append([t.get('name:kk', t['name']), t.get('name:ru', t['name']), t.get('name:en', t.get('name:ru', t['name'])), t.get('old_name:en') or t.get('old_name:ru') or t.get('old_name') or ''])
    return name_id[key]

roads, shapes = [], collections.defaultdict(list)
measured = 0
for e in streets:
    t, kind = e['tags'], e['tags']['highway']
    p = pts(e['geometry'])
    if len(p) < 2: continue
    line = LineString(p)
    if not EXTENT.intersects(line): continue
    under = t.get('tunnel') not in (None, 'no') or number(t.get('layer'), 0) < 0 and str(t.get('layer')).startswith('-')
    if under or t.get('indoor') == 'yes' or t.get('level', '0').startswith('-'): continue
    if t.get('area') == 'yes' and p[0] == p[-1]:
        shapes['plaza' if kind in FOOT else 'service'].append(area(e)); continue
    if kind in WIDTH:
        lanes = number(t.get('lanes'))
        w = number(t.get('width')) or (lanes * 3.4 + .6 if lanes else WIDTH[kind] * (.62 if t.get('oneway') == 'yes' and WIDTH[kind] > 7 else 1))
        measured += bool(t.get('width') or lanes)
        w = min(max(w, 4), 28)
        shapes['road'].append(line.buffer(w / 2, quad_segs=3))
        roads.append(dict(p=p, n=e['nodes'], w=w, k=kind, s=street_name(t), one=t.get('oneway') == 'yes', lanes=int(lanes or max(1, w // 3.4))))
    elif kind == 'service':
        shapes['service'].append(line.buffer(number(t.get('width'), 3.6 if t.get('service') in ('driveway', 'alley') else 4.6) / 2, quad_segs=2))
    elif FOOT.get(kind) and t.get('footway') != 'crossing':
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
    elif t.get('natural') == 'water' or t.get('leisure') == 'swimming_pool' or t.get('amenity') == 'fountain': shapes['water'].append(g)
    elif t.get('leisure') in ('pitch', 'track', 'playground'): shapes['pitch'].append(g)
    elif t.get('amenity') == 'parking': shapes['service'].append(g)
for e in load('streets'):
    t = e.get('tags', {})
    if t.get('waterway') in ('river', 'canal') and t.get('tunnel') in (None, 'no'):
        shapes['water'].append(LineString(pts(e['geometry'])).buffer(number(t.get('width'), 8) / 2, cap_style='flat'))
layers = {n: shapely.make_valid(unary_union([g for g in shapes[n] if g is not None and not g.is_empty])) for n in ('road', 'water', 'service', 'plaza', 'path', 'pitch', 'grass')}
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
solid = STRtree([r['g'] for r in rows]); shapes_ = [r['g'] for r in rows]
say(styles.businesses(places, rows, solid, xz), 'businesses placed in buildings')
streets_ = styles.Streets(roads)
def dress(r):
    """Type, fronts, roof and the height of the walls; done per building, in the chunk workers."""
    r['fronts'] = streets_.fronts(r, solid, shapes_)
    r['s'] = styles.style(r, any(m for _, m in r['fronts']))
    kind, pitch = styles.roof_kind(r)
    known = r['h']
    r['h'] = known or r['l'] * styles.FLOOR[r['s']] + .7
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

# ---------------------------------------------------------------- trees
hard = unary_union([layers['road'], layers['service'], layers['water']]); shapely.prepare(hard)
trees = []
def plant(x, z, kind):
    p = Point(x, z)
    if not EXTENT.contains(p) or hard.contains(p) or len(solid.query(p, predicate='dwithin', distance=1.6)): return
    trees.append((x, z, kind))
KINDS = dict(needleleaved=2, broadleaved=0)
for e in places:
    t = e.get('tags', {})
    if t.get('natural') == 'tree': plant(*xz(e['lat'], e['lon']), KINDS.get(t.get('leaf_type'), 0))
    elif t.get('natural') == 'tree_row' and e['type'] == 'way':
        line = LineString(pts(e['geometry']))
        kind = KINDS.get(t.get('leaf_type'), 1 if seeded(e['id']) > .72 else 0)
        for i in range(int(line.length // 6.5) + 1): q = line.interpolate(i * 6.5); plant(q.x, q.y, kind)
for n, g in enumerate(woods):
    x0, z0, x1, z1 = g.bounds; shapely.prepare(g); s = 9.5
    for i in range(math.floor(x0 / s), math.ceil(x1 / s)):
        for j in range(math.floor(z0 / s), math.ceil(z1 / s)):
            x, z = (i + .15 + .7 * seeded(i, j, 0)) * s, (j + .15 + .7 * seeded(i, j, 1)) * s
            if g.contains(Point(x, z)): plant(x, z, 2 if seeded(i, j, 2) < .2 else 1 if seeded(i, j, 2) > .85 else 0)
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
        if q.geom_type != 'Polygon' or q.area < .05: continue
        for t in shapely.constrained_delaunay_triangles(q).geoms:
            out.append(t.exterior.coords[:3])
    return out
if OUT.exists():
    for f in OUT.glob('c/*.json'): f.unlink()
(OUT / 'c').mkdir(parents=True, exist_ok=True)
by = lambda items, at: (lambda d: [d[(math.floor(at(i)[0] / CHUNK), math.floor(at(i)[1] / CHUNK))].append(i) for i in items] and d)(collections.defaultdict(list))
for r in rows: c = r['g'].representative_point(); r['at'] = (c.x, c.y)
B_, T_ = by(rows, lambda r: r['at']), by(trees, lambda t: t)
ORDER = ['road', 'water', 'service', 'plaza', 'path', 'pitch', 'grass']
def chunk(ij):
    i, j = ij
    ox, oz = i * CHUNK, j * CHUNK
    frame = box(ox, oz, ox + CHUNK, oz + CHUNK)
    dm = lambda x, z: (round((x - ox) * 10), round((z - oz) * 10))
    local, rest = {}, frame
    for n in ORDER:
        g = layers[n].intersection(frame).intersection(rest) if not rest.is_empty else rest
        g = shapely.set_precision(g.simplify(.12), .1)
        local[n] = g; rest = rest.difference(g)
    local['yard'] = shapely.set_precision(rest, .1)
    tri = {}
    for n, g in local.items():
        if g.is_empty: continue
        flat = []
        for a in range(CHUNK // CELL):
            for c in range(CHUNK // CELL):
                x, z = ox + a * CELL, oz + c * CELL
                for half in (Polygon([(x, z), (x + CELL, z), (x, z + CELL)]), Polygon([(x + CELL, z), (x + CELL, z + CELL), (x, z + CELL)])):
                    for t in triangles(g.intersection(half)):
                        for p in t: flat += dm(*p)
        if flat: tri[n] = flat
    def edges(g):     # where one surface stands higher than its neighbour; not along the chunk border
        out, line = [], g.boundary.difference(frame.boundary.buffer(.05)) if not g.is_empty else g
        if line.geom_type == 'MultiLineString' or line.geom_type == 'GeometryCollection': line = linemerge([q for q in line.geoms if q.geom_type == 'LineString']) if len(line.geoms) > 1 else line
        for q in getattr(line, 'geoms', [line]):
            if q.geom_type != 'LineString' or q.length < .3: continue
            for c in range(0, max(1, len(q.coords) - 1), 60): out.append([v for p in q.coords[c:c + 61] for v in dm(*p)])
        return out
    out = dict(ground=tri, kerb=edges(local['road']), bank=edges(local['water']), trees=[[*dm(x, z), k_] for x, z, k_ in T_[i, j]], buildings=[])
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
def outline(n, least):        # simplified shapes for the paper map in the game
    g = layers[n].intersection(EXTENT).simplify(4)
    return [[round(v * 10) for c in q.exterior.coords[:-1] for v in c] for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and q.area > least]
city.update(green=outline('grass', 900), water=outline('water', 250))
s = json.dumps(city, separators=(',', ':'), ensure_ascii=False); (OUT / 'city.json').write_text(s)
say('city.json', f'{len(s) / 1e6:.2f} MB')

if '--preview' in sys.argv:
    from PIL import Image, ImageDraw
    S = .5; im = Image.new('RGB', (int((I1 - I0) * CHUNK * S), int((J1 - J0) * CHUNK * S)), '#e9e4d8'); d = ImageDraw.Draw(im)
    C = dict(road='#8b8f94', water='#7fb2d6', service='#c4c4c0', plaza='#e6cfa8', path='#f6efe0', pitch='#cdb48c', grass='#b9d39a', yard='#e9e4d8')
    P = lambda x, z: ((x - I0 * CHUNK) * S, (z - J0 * CHUNK) * S)
    for i in range(I0, I1):
        for j in range(J0, J1):
            c = json.loads((OUT / 'c' / f'{i}_{j}.json').read_text())
            at = lambda f: [P(i * CHUNK + f[q] / 10, j * CHUNK + f[q + 1] / 10) for q in range(0, len(f), 2)]
            for n, f in c['ground'].items():
                p = at(f)
                for q in range(0, len(p), 3): d.polygon(p[q:q + 3], fill=C[n])
            for q in c['buildings']: d.polygon(at(q['p']), fill='#b3563f' if q['l'] > 8 else '#cf8f62' if not q.get('e') else '#d9b79a')
            for x, z, _ in c['trees']: p = P(i * CHUNK + x / 10, j * CHUNK + z / 10); d.point(p, fill='#3f7a3a')
    (ROOT / 'tools' / 'out').mkdir(exist_ok=True); im.save(ROOT / 'tools' / 'out' / 'map.png'); say('preview', im.size)
