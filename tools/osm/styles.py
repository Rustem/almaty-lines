"""What each ordinary building looks like: its type, colours, roof, street fronts and businesses. Used by bake.py.

The numbers are the sheets painted in src/facades.js. Types follow docs/research/facades.md. Only colours, floors, years
and roof shapes that are tagged on the map are real; everything else here is a rule, so it is ESTIMATED."""
import hashlib, math, re
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point

HOUSE, STALIN, PLAIN, MERCHANT, PANEL, BRICK, LOGGIA, LATTICE, RIBBON, INFILL, GLASS, CLAD, PUBLIC, SHED, RETAIL, CANOPY = range(16)      # CANOPY: a roof on posts, open underneath
FLOOR = [3.0, 3.6, 3.4, 3.7, 2.85, 2.85, 3.0, 3.1, 3.5, 3.1, 3.8, 3.3, 3.6, 3.2, 4.0, 3.2]      # metres per floor
PITCH = {HOUSE: .55, STALIN: .42, PLAIN: .42, MERCHANT: .4, PANEL: .3, BRICK: .3, PUBLIC: .3, SHED: .22, RETAIL: .22}
LIKELY = {HOUSE: 1, STALIN: 1, PLAIN: 1, MERCHANT: 1, PANEL: .6, BRICK: .85, PUBLIC: .55, SHED: .35}     # share with a pitched roof
SMALL = ('garage', 'garages', 'shed', 'service', 'kiosk', 'warehouse', 'industrial')
CIVIC = ('university', 'college', 'school', 'hospital', 'public', 'theatre', 'civic', 'museum', 'kindergarten', 'government')
MAJOR = ('trunk', 'primary', 'secondary', 'tertiary', 'pedestrian')
NAMED = dict(white='#f2efe8', yellow='#e3c67a', red='#a4523f', brown='#8a6248', grey='#a9a9a4', gray='#a9a9a4', beige='#dccfae',
             green='#7f9a7c', blue='#7d9bb5', black='#3b3b3c', orange='#d08a4c', pink='#dcaaa0')


def seeded(*a): return int.from_bytes(hashlib.md5(repr(a).encode()).digest()[:4], 'big') / 2 ** 32
def number(v, d=None):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)', str(v or '')); return float(m[1].replace(',', '.')) if m else d


# ---------------------------------------------------------------- colours
def soften(v, lo, hi, most, cool=None):
    """A mapper's colour as weathered paint: lightness kept between lo and hi, strength at most `most` (OKLab), or `cool`
    for greens, blues and violets, which plaster never holds as strongly as yellow and ochre."""
    v = NAMED.get((v or '').lower(), v)
    if not re.fullmatch(r'#[0-9a-fA-F]{6}', v or ''): return None
    c = [int(v[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
    l, m, s = (q ** (1 / 3) for q in (.4122 * r + .5363 * g + .0514 * b, .2119 * r + .6807 * g + .1074 * b, .0883 * r + .2817 * g + .63 * b))
    L, A, B = .2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s
    if L < lo: L = lo + (L - lo) * .15
    if L > hi: L = hi
    if cool:
        warm = math.cos(math.atan2(B, A) - math.radians(70))      # 1 at ochre, .5 at pink and at yellow-green
        most = cool + (most - cool) * min(1, max(0, (warm - .1) / .5))
    k = math.hypot(A, B); f = 1 if k < most else (most + (k - most) * .15) / k
    A, B = A * f, B * f
    l, m, s = (q ** 3 for q in (L + .3963 * A + .2158 * B, L - .1056 * A - .0639 * B, L - .0895 * A - 1.2915 * B))
    rgb = (4.0767 * l - 3.3077 * m + .231 * s, -1.2684 * l + 2.6098 * m - .3414 * s, -.0042 * l - .7034 * m + 1.7076 * s)
    out = [max(0, min(1, x * 12.92 if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)) for x in rgb]
    return '#' + ''.join(f'{round(x * 255):02x}' for x in out)
def wall_colour(r):
    c = r['t'].get('building:colour')
    if 'building:colour' in r.get('facts', ()): return c
    return soften(c, .6, .84, .08) if r['s'] == GLASS else soften(c, .8, .95, .08, .018)
def roof_colour(r):
    c = r['t'].get('roof:colour')
    return c if 'roof:colour' in r.get('facts', ()) else soften(c, .5, .8, .055, .05)


# ---------------------------------------------------------------- type
def style(r, main):
    """`main`: stands on a major street. A tower painted a warm colour is not a glass one."""
    s = kind(r, main); c = soften(r['t'].get('building:colour'), 0, 1, 1)
    if s == GLASS and c and r['t'].get('building:material') != 'glass' and int(c[1:3], 16) > int(c[5:7], 16) + 12: return CLAD
    return s
def kind(r, main):
    t, l, g = r['t'], r['l'], r['g']
    k, a, c = t.get('building', 'yes'), g.area, g.centroid
    year = number(t.get('start_date'))
    p = list(g.exterior.coords); i = max(range(len(p) - 1), key=lambda i: math.dist(p[i], p[i + 1]))
    u = ((p[i + 1][0] - p[i][0]) / math.dist(p[i], p[i + 1]), (p[i + 1][1] - p[i][1]) / math.dist(p[i], p[i + 1]))
    span = lambda x, z: max(q[0] * x + q[1] * z for q in p) - min(q[0] * x + q[1] * z for q in p)
    wide, long = sorted((span(*u), span(-u[1], u[0])))         # along and across the longest wall
    odd = a / max(1, wide * long) < .72                        # L, U and T shapes
    golden = -900 < c.x < 1250 and -750 < c.y < 1650           # the Soviet-era centre, Gogol to Abai or so
    q = seeded(r['id'], 'type')
    block = seeded(round(c.x / 260), round(c.y / 260), 'block')    # neighbours were built together
    flats = k in ('apartments', 'dormitory', 'residential')
    if k == 'roof': return CANOPY                                # open: a roof on posts, never walls
    if k in SMALL: return SHED
    if t.get('historic') in ('manor', 'building', 'house') and l <= 2 and not year: return MERCHANT
    if t.get('building:material') == 'glass' and l >= 2: return GLASS
    if year:
        if year < 1928: return MERCHANT if l <= 2 else STALIN
        if year < 1959: return STALIN if l >= 3 and main else PLAIN
        if year < 1970: return RIBBON if k in ('office', 'commercial') else LATTICE if l >= 7 else BRICK
        if year < 1992: return LATTICE if l >= 6 else RIBBON
        return GLASS if k in ('office', 'commercial', 'hotel') and l >= 5 else CLAD if l >= 4 else RETAIL
    if k in ('house', 'detached') or l <= 2 and a < 260 and not flats: return HOUSE
    if k in CIVIC: return PUBLIC
    if k in ('retail', 'supermarket', 'kiosk') and l <= 3 or k == 'commercial' and l <= 2: return RETAIL
    if k in ('office', 'commercial', 'hotel', 'retail'):
        return GLASS if l >= 7 or l >= 5 and q < .35 else RIBBON if q < .75 else CLAD
    if l <= 2:
        if golden: return MERCHANT if a < 620 and l == 2 and q < .22 else PLAIN if flats or q < .6 else RETAIL
        return PLAIN if flats else RETAIL if q < .55 else SHED if a > 900 and not main else HOUSE if a < 420 else RETAIL
    if l <= 4:
        if golden and (wide >= 13.6 or odd): return STALIN if main or q < .3 else PLAIN
        return (PLAIN if golden and q < .3 else BRICK) if block < .75 else PANEL
    if l == 5:
        if golden and main and (wide >= 14.6 or odd) and q < .55: return STALIN
        return BRICK if block < .5 else PANEL
    if l <= 9:
        if l == 6 and golden and main and q < .3: return STALIN
        if golden: return LATTICE if q < .4 else LOGGIA if q < .8 else INFILL
        return LOGGIA if q < .7 else INFILL if q < .9 else LATTICE
    if len(g.exterior.coords) > 14: return INFILL if q < .75 else CLAD
    if l <= 12: return INFILL if q < .4 else CLAD if q < .7 else LATTICE if golden else LOGGIA
    return CLAD if q < .72 else GLASS if q < .85 else INFILL


# ---------------------------------------------------------------- roof
def roof_kind(r):
    """'hipped', 'gabled' or None, and the pitch."""
    shape, s = r['t'].get('roof:shape'), r['s']
    if s == CANOPY or not shape and (r['base'] or r['g'].area > 3500): return None, 0
    q = seeded(r['id'], 'roof')
    if shape in ('hipped', 'pyramidal', 'half-hipped', 'mansard', 'quadruple_saltbox'): kind = 'hipped'
    elif shape in ('gabled', 'gambrel', 'saltbox', 'double_saltbox'): kind = 'gabled'
    elif shape or r['l'] > 6 or r['part'] or q >= LIKELY.get(s, 0) or s == SHED and r['g'].area > 700: return None, 0
    else: kind = 'gabled' if s in (HOUSE, SHED) and seeded(r['id'], 'gable') < .55 else 'hipped'
    return kind, PITCH.get(s, .3) * (.9 + .25 * seeded(r['id'], 'pitch'))


# ---------------------------------------------------------------- canopies
def posts(g, avoid):
    """Where a canopy's posts stand: just inside the outline, at its corners and at most 6 m apart, none where `avoid`
    says something else is (carriageway, channel, a house). ESTIMATED: the map has only the outline of the roof."""
    g = shapely.geometry.polygon.orient(g, 1)
    inner = g.buffer(-.3, join_style='mitre')
    inner = max(getattr(inner, 'geoms', [inner]), key=lambda q: q.area)
    p = list(g.simplify(.3).exterior.coords)[:-1]; corners, along = [], []
    for i, b in enumerate(p):
        a, c = p[i - 1], p[(i + 1) % len(p)]
        turn = math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0])
        if abs(math.remainder(turn, math.tau)) > .5: corners.append(b)
        n = math.ceil(math.dist(b, c) / 6)
        along += [(b[0] + (c[0] - b[0]) * k / n, b[1] + (c[1] - b[1]) * k / n) for k in range(n)]
    out = []
    for q in corners + along:
        q = Point(q)
        if not inner.is_empty: q = inner.exterior.interpolate(inner.exterior.project(q))
        if all(math.dist((q.x, q.y), o) > 2.6 for o in out) and not avoid(q): out.append((q.x, q.y))
    return out


# ---------------------------------------------------------------- streets and businesses
SHOP = dict(cafe=0, fast_food=0, ice_cream=0, restaurant=1, bar=1, pub=1, pharmacy=2, bank=3, bureau_de_change=3, clinic=4, dentist=4, doctors=4, post_office=5)
# 6 groceries, 7 flowers, 8 books, 9 hairdresser, 10 tailor, 11 bakery: for shops the map does not have
class Streets:
    def __init__(self, roads):
        self.r = [r for r in roads if r['k'] in MAJOR or r['k'] in ('residential', 'unclassified', 'living_street')]
        self.g = [LineString(r['p']) for r in self.r]; self.t = STRtree(self.g)
    def fronts(self, r, solid, all_):
        """Outer walls that look at a street with nothing between: [(corner, major)]. all_: every building's shape."""
        p = list(shapely.geometry.polygon.orient(r['g'], 1).exterior.coords); out = []
        near = self.t.query(r['g'], predicate='dwithin', distance=34)
        if not len(near): return out
        for i in range(len(p) - 1):
            a, b = p[i], p[i + 1]; l = math.dist(a, b)
            if l < 4: continue
            n = ((b[1] - a[1]) / l, (a[0] - b[0]) / l); m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            best = None
            for j in near:
                q = self.g[j].interpolate(self.g[j].project(m)); d = m.distance(q)
                if d < .5 or d > 34 or ((q.x - m.x) * n[0] + (q.y - m.y) * n[1]) / d < .8: continue
                if best is None or d < best[0]: best = (d, j, q)
            if not best: continue
            ray = LineString([(m.x + n[0] * .6, m.y + n[1] * .6), (best[2].x, best[2].y)])
            if any(all_[j] is not r['g'] and all_[j].area > 25 for j in solid.query(ray, predicate='intersects')): continue
            out.append((i, self.r[best[1]]['k'] in MAJOR))
        return out


def businesses(places, rows, solid, xz):
    """Cafes, banks, pharmacies and so on, given to the building they are in: r['biz'] = [(x, z, kind)]."""
    n = 0
    for e in places:
        k = SHOP.get(e.get('tags', {}).get('amenity'))
        if k is None: continue
        if e['type'] == 'node': p = xz(e['lat'], e['lon'])
        else: continue
        hit = solid.query_nearest(Point(p), max_distance=5, all_matches=False)
        if len(hit): rows[hit[0]].setdefault('biz', []).append((*p, k)); n += 1
    return n
def on_walls(r, fronts):
    """Each business on the nearest street wall: [corner, decimetres along it, kind], not overlapping."""
    p = list(shapely.geometry.polygon.orient(r['g'], 1).exterior.coords); out = []
    use = [i for i, _ in fronts] or [i for i in range(len(p) - 1) if math.dist(p[i], p[i + 1]) > 8]
    for x, z, k in r.get('biz', []):
        best = None
        for i in use:
            L = LineString([p[i], p[i + 1]]); d = L.distance(Point(x, z)); s = L.project(Point(x, z))
            if best is None or d < best[0]: best = (d, i, s, L.length)
        if not best or best[3] < 5: continue
        s = min(max(best[2], 2.6), best[3] - 2.6)
        if all(o[0] != best[1] or abs(o[1] / 10 - s) > 5.6 for o in out): out.append([best[1], round(s * 10), k])
    return out
