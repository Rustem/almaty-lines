"""The buildings of the map with our corrections, and what each is used for. Used by bake.py, eras.py and check_buildings.py.

    .venv/bin/python tools/osm/buildings.py "Abylai Khan 91"      # which building is that, and what do we know about it?
    .venv/bin/python tools/osm/buildings.py w50876813             # the same by map id

Corrections come from data/facts/buildings.json (see data/facts/README.md) and beat everything. One that no longer finds
its building stops the build. The use of a building is settled in this order:
1. the correction; 2. the outline's own labels: building=office and so on, then office, shop, amenity, tourism also where
the outline only says building=yes; 3. what is inside it (`inside` below, ESTIMATED); 4. nothing: styles.py guesses.
"""
import collections, difflib, json, math, re, sys
import shapely
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, polygonize, unary_union
from geo import EXTENT, RAW, ROOT, xz
from names import TABLE, english

FACTS = ROOT / 'data' / 'facts' / 'buildings.json'
load = lambda n: json.loads((RAW / f'{n}.json').read_text())['elements']
pts = lambda g: [xz(p['lat'], p['lon']) for p in g if p]
key = lambda e: e['type'][0] + str(e['id'])
def number(v, d=None):
    m = re.match(r'\s*(\d+(?:[.,]\d+)?)', str(v or '')); return float(m[1].replace(',', '.')) if m else d
def year(v):
    m = re.match(r'\D*(\d{4})', str(v or '')); return int(m[1]) if m else None
def stop(*lines): raise SystemExit('\n'.join(('data/facts/buildings.json:', *lines)))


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


# ---------------------------------------------------------------- street addresses
KIND_OF_STREET = r'(?i)(?<!\w)(даңғылы|проспект|пр|көшесі|улица|ул|бульвар\w*|переулок|тұйық көше|тұйығы|проезд|avenue|ave|street|st|boulevard|lane)(?!\w)\.?'
def plain(s): return ' '.join(re.sub(KIND_OF_STREET, ' ', re.sub(r'[\u200b-\u200f]', '', s).lower().replace('ё', 'е')).split())
def loose(s):
    """The same for Abylai and Abylay, Kunaev and Qonayev, Tulebaev and Tolebaev."""
    return re.sub('[yi]+', 'i', re.sub('(?<=[aeou])[yi]+(?=e)', '', plain(s).replace('q', 'k').replace('o', 'u')))
def house_number(s): return re.sub(r'\s', '', s.lower()).translate(str.maketrans('абвгдекс', 'abvgdeks'))
class Addresses:
    """Finds buildings by street and number, in Kazakh, Russian or English, with today's street name or the Soviet one."""
    def __init__(self, tags):
        self.street, self.at = {}, collections.defaultdict(list)
        for e in load('streets'):
            t = e.get('tags', {})
            if 'highway' not in t or not t.get('name'): continue
            ru, kk = t.get('name:ru', t['name']), t.get('name:kk', t['name'])
            for n in (ru, kk, t['name'], t.get('name:en'), english(t['name'], kk, ru)):
                if n: self.street.setdefault(plain(n), plain(ru))
        for p in TABLE['places'].values():       # every name a street ever had
            forms = [q[k]['name'] for q in p['periods'] for k in ('ru', 'kk', 'en') if k in q] if p['type'] == 'street' else []
            now = next((self.street[plain(n)] for n in [*p['match'].get('map', ()), *reversed(forms)] if plain(n) in self.street), None)
            for n in forms:
                if now: self.street.setdefault(plain(n), now)
        # other spellings, and the first or last word alone, where only one street can be meant
        self.loose = collections.defaultdict(set)
        for n, now in self.street.items(): self.loose[loose(n)].add(now)
        for n, now in self.street.items():
            for w in {loose(n.split()[0]), loose(n.split()[-1])} if ' ' in n else (): self.loose[None, w].add(now)
        for i, t in tags.items():
            for s, n in (('addr:street', 'addr:housenumber'), ('addr:street:ru', 'addr:housenumber'), ('addr:street2', 'addr:housenumber2'), ('addr2:street', 'addr2:housenumber')):
                if t.get(s) and t.get(n) and i not in self.at[k := (self.known(t[s]), house_number(t[n]))]: self.at[k].append(i)
    def known(self, s):
        if plain(s) in self.street: return self.street[plain(s)]
        for k in (loose(s), (None, loose(s))):
            if len(self.loose.get(k, ())) == 1: return min(self.loose[k])
        return plain(s)
    def split(self, address):
        m = re.fullmatch(r'\s*(.+?)[\s,]+(\d\S*)\s*', address)
        return (self.known(m[1]), house_number(m[2])) if m else None
    def find(self, address):
        k = self.split(address); return self.at.get(k, []) if k else []
    def like(self, address):
        k = self.split(address)
        if not k: return 'write it as street and number, "Abylai Khan 91"'
        near = difflib.get_close_matches(plain(address.rsplit(None, 1)[0]), self.street, 3)
        if k[0] not in {s for s, _ in self.at}: return 'no such street; similar names: ' + (', '.join(near) or 'none')
        return 'numbers there: ' + ', '.join(sorted({n for s, n in self.at if s == k[0]}, key=lambda n: (number(n), n)))


# ---------------------------------------------------------------- corrections
TYPE = dict(flats='apartments', house='house', office='office', shop='retail', hotel='hotel', public='public', shed='service')
ERA = {'merchant': (1910, 0, 1927), 'stalin': (1950, 1928, 1958), 'khrushchev': (1964, 1959, 1969), 'late soviet': (1980, 1970, 1991), 'modern': (2005, 1992, 9999)}
STATUS = ('verified', 'owner', 'estimated')
FIELDS = ('type', 'floors', 'year', 'era', 'colour', 'roof')
def corrections(tags):
    """{map id: {field: {value, status, source}}}. Stops, saying why, at anything that cannot be applied."""
    book, out = Addresses(tags), {}
    for q in json.loads(FACTS.read_text()):
        name = q.get('address') or q.get('osm'); i = q.get('osm'); found = book.find(q['address']) if q.get('address') else []
        if not name: stop('an entry has neither "address" nor "osm"')
        if odd := set(q) - {'osm', 'address', 'note', *FIELDS}: stop(f'{name}: unknown field {", ".join(sorted(odd))}; known are {", ".join(FIELDS)}')
        if i and i not in tags: stop(f'{name}: the map no longer has {i}.', f'That address is now {", ".join(found)}: check it and put the new id there.' if found else 'No building has that address either: ' + (book.like(q['address']) if q.get('address') else 'add an "address"'))
        if i and q.get('address') and i not in found and any(k in tags[i] for k in ('addr:housenumber', 'addr2:housenumber')):
            stop(f'{name}: {i} has another address on the map ({tags[i].get("addr:street")} {tags[i].get("addr:housenumber")}).', f'The address belongs to {", ".join(found) or "no building"}. Correct "osm" or "address".')
        if not i:
            if not found: stop(f'{name}: no building has this address ({book.like(name)}).')
            if len(found) > 1: stop(f'{name}: several buildings have this address, {", ".join(found)}. Add "osm" with the right one.')
            i = found[0]
        f = {k: q[k] for k in FIELDS if k in q}
        if not f: stop(f'{name}: nothing is corrected')
        for k, v in f.items():
            x = v.get('value') if isinstance(v, dict) else None
            good = dict(type=x in TYPE, era=x in ERA, floors=type(x) is int and 0 < x < 60, year=type(x) is int and 1850 < x < 2100)
            if not good.get(k, bool(re.fullmatch('#[0-9a-f]{6}', str(x)))): stop(f'{name}: {k} cannot be {x!r}' + (f'; choose from {", ".join(TYPE if k == "type" else ERA)}' if k in ('type', 'era') else ''))
            if v.get('status') not in STATUS or not v.get('source'): stop(f'{name}: {k} needs a status ({", ".join(STATUS)}) and a source')
            if k in out.get(i, {}): stop(f'{name}: {k} of {i} is corrected twice')
        out.setdefault(i, {}).update(f)
        f = out[i]
        if 'year' in f and 'era' in f and not ERA[f['era']['value']][1] <= f['year']['value'] <= ERA[f['era']['value']][2]: stop(f'{name}: the year {f["year"]["value"]} is not in the era "{f["era"]["value"]}"')
    return out
def as_tags(f):
    """A correction in the words of the map, so that every later step reads it like any other label."""
    v = {k: q['value'] for k, q in f.items()}; t = {}
    if 'type' in v: t['building'] = TYPE[v['type']]
    if 'era' in v: t['start_date'] = str(ERA[v['era']][0])
    if 'year' in v: t['start_date'] = str(v['year'])
    if 'floors' in v: t['building:levels'] = str(v['floors'])
    if 'colour' in v: t['building:colour'] = v['colour']
    if 'roof' in v: t['roof:colour'] = v['roof']
    return t


# ---------------------------------------------------------------- outlines and their parts
def read():
    """Every shape that is drawn: g, id, whole (the outline it is a part of, or itself), t tags with the corrections in, fact
    the corrections, l floors and h height if known, base, part, use and sure (see `uses`)."""
    B = load('buildings'); tags = {key(e): e.get('tags', {}) for e in B}; FIX = corrections(tags); rows = []
    for e in B:
        i, t = key(e), tags[key(e)]; fix = FIX.get(i, {})
        part = 'building:part' in t and 'building' not in t
        if not part and {**t, **as_tags(fix)}.get('building') in (None, 'no', 'construction', 'ruins'): continue
        g = area(e)
        if g is None or g.area < 6 or not EXTENT.contains(g.representative_point()): continue
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type != 'Polygon' or q.area < 6: continue
            s = q.simplify(.25)
            if s.geom_type != 'Polygon' or not s.is_valid: s = q
            rows.append(dict(g=s, t=t, fact=fix, id=i, whole=i, part=part))
    whole = [r for r in rows if not r['part']]; parts = [r for r in rows if r['part']]
    if parts:   # a building drawn as parts is only its parts, where they cover most of it
        tree = STRtree([r['g'] for r in parts])
        for r in whole:
            hit = [parts[i] for i in tree.query(r['g'], predicate='intersects') if r['g'].contains(parts[i]['g'].representative_point())]
            if hit and unary_union([q['g'] for q in hit]).intersection(r['g']).area > .6 * r['g'].area: r['drop'] = True
            for q in hit:
                q['t'] = {**r['t'], **q['t']}; q['whole'] = r['id']
            if r.get('drop') and 'floors' in r['fact'] and len({q['t'].get('building:levels') for q in hit}) > 1:
                stop(f'{r["id"]}: this building is drawn from parts with different floors, so correct the floors of a part:', *(f'  {q["id"]}: {q["t"].get("building:levels")} floors, {q["g"].area:.0f} m2' for q in hit))
            for q in hit: q['fact'] = {**r['fact'], **q['fact']}
    rows = [r for r in rows if not r.get('drop')]
    if gone := set(FIX) - {r['id'] for r in rows} - {r['whole'] for r in rows}: stop(f'{", ".join(sorted(gone))}: on the map, but not drawn (outside the area, or no outline)')
    for r in rows:
        mapped = r['t'].get('building:levels'); r['t'] = {**r['t'], **as_tags(r['fact'])}; t = r['t']
        r['l'], r['h'] = number(t.get('building:levels')), number(t.get('height'))
        if 'floors' in r['fact'] and number(mapped) != r['l']: r['h'] = None        # the map's height belongs to its own floors
        r['base'] = number(t.get('min_height'), number(t.get('building:min_level'), 0) * 3.1)
    uses(rows)
    return rows


# ---------------------------------------------------------------- what a building is used for
USES = ('flats', 'house', 'office', 'shop', 'hotel', 'public', 'other')      # `u` in the chunks counts from 1
OF_BUILDING = dict(apartments='flats', residential='flats', dormitory='flats', house='house', detached='house',
                   office='office', commercial='office', hotel='hotel', retail='shop', shop='shop', supermarket='shop')
for k in 'university college school kindergarten hospital public civic government theatre theater museum church temple mosque cathedral sports_centre stadium train_station fire_station'.split(): OF_BUILDING[k] = 'public'
for k in 'garage garages shed service kiosk warehouse industrial hangar greenhouse hut carport guardhouse depot parking toilets'.split(): OF_BUILDING[k] = 'other'
OF_AMENITY = {}
for u, names in dict(
        office='bank post_office', shop='restaurant cafe fast_food bar pub food_court ice_cream pharmacy nightclub marketplace fuel bureau_de_change',
        public='school kindergarten university college hospital clinic doctors dentist theatre cinema library townhall courthouse police fire_station place_of_worship exhibition_centre public_bath '
               'community_centre events_venue public_building music_school arts_centre social_facility veterinary conference_centre',
        other='shelter toilets parking car_wash vehicle_inspection recycling').items():
    for k in names.split(): OF_AMENITY[k] = u
BIG_SHOP = ('mall', 'department_store')
set_ = lambda t, k: t.get(k) not in (None, 'no', 'vacant')
CENTRE = re.compile(r'(?i)(?<!\w)(бц|бо)(?!\w)|бизнес.?центр|бизнес.?орталы|business cent')
name_of = lambda t: ' '.join(t.get(k, '') for k in ('name', 'name:ru', 'name:en'))
def whole_use(t):
    """A label that speaks for a whole outline, even one also called flats or a house."""
    if t.get('tourism') in ('hotel', 'hostel', 'motel'): return 'hotel'
    if set_(t, 'office'): return 'office'
    if t.get('tourism') in ('museum', 'gallery'): return 'public'
def labelled(t):
    k = OF_BUILDING.get(t.get('building'))
    if k in (None, 'flats', 'house') and (u := whole_use(t)): return u
    if k: return k
    if set_(t, 'shop'): return 'shop'
    if t.get('amenity') in OF_AMENITY: return OF_AMENITY[t['amenity']]
    if set_(t, 'healthcare') or t.get('leisure') in ('sports_centre', 'sports_hall', 'sauna', 'fitness_centre'): return 'public'
    if set_(t, 'craft'): return 'shop'
    if t.get('building') == 'yes' and CENTRE.search(name_of(t)): return 'office'
def inside(points, floors, m2):
    """What the points in a building the map calls nothing in particular say about all of it. ESTIMATED, but measured on
    the buildings whose use the map does state (23 December 2026, blocks of flats against business buildings). In 4 floors
    or more a single office (42 to 20), a shop (328 to 14), a bank (33 to 16) or a hostel (7 to 0) is mostly a tenant in
    flats. Government offices (1 to 4), universities (0 to 3) and malls are not; hotels (4 to 5) and two offices (4 to 5) are
    an even bet, taken because flats are usually labelled. In 1 or 2 floors shops are shops (13 to 47)."""
    has = lambda k, *v: any(set_(t, k) and (not v or t[k] in v) for t in points)
    offices = sum(set_(t, 'office') for t in points)
    if has('tourism', 'hotel'): return 'hotel'
    if has('office', 'government', 'diplomatic') or offices > 1 or any(CENTRE.search(name_of(t)) for t in points): return 'office'
    if has('shop', *BIG_SHOP): return 'shop'
    if has('amenity', 'university', 'college'): return 'public'
    if offices and (floors is None or floors <= 2): return 'office'
    if floors <= 2 if floors else m2 < 260:
        if any(set_(t, 'shop') or OF_AMENITY.get(t.get('amenity')) in ('shop', 'office') for t in points): return 'shop'
        if has('amenity', 'clinic', 'doctors', 'dentist', 'library', 'theatre', 'cinema', 'police'): return 'public'
def points():
    """Cafes, offices, shops and so on that are mapped as a point: [(x, z, tags)]."""
    if not (RAW / 'uses.json').exists():
        print('!! data/raw/uses.json is missing: shops and offices inside buildings are not counted. Run: node tools/osm/fetch.mjs', file=sys.stderr)
    seen = {}
    for n in ('places', 'uses'):
        for e in load(n) if (RAW / f'{n}.json').exists() else []:
            if e['type'] == 'node' and any(k in e.get('tags', {}) for k in ('amenity', 'shop', 'office', 'tourism')): seen[e['id']] = (*xz(e['lat'], e['lon']), e['tags'])
    return [seen[i] for i in sorted(seen)]
def uses(rows):
    """r['use'], one of USES or None, and r['sure']: from a correction or a label, not from what is inside."""
    solid, mine = STRtree([r['g'] for r in rows]), collections.defaultdict(list)
    for x, z, t in points():
        for w in sorted({rows[i]['whole'] for i in solid.query(Point(x, z), predicate='within')}): mine[w].append(t)
    m2, tall = collections.Counter(), {}
    for r in rows:
        m2[r['whole']] += r['g'].area
        if r['l'] or r['h']: tall[r['whole']] = max(tall.get(r['whole'], 0), r['l'] or r['h'] / 3.1)
    back = {v: k for k, v in TYPE.items()}
    for r in rows:
        t, f = r['t'], r['fact'].get('type')
        r['use'] = f['value'] if f else labelled(t)
        if r['use'] == 'shed': r['use'] = 'other'
        r['sure'] = bool(r['use']) and (not f or f['status'] != 'estimated')
        if not r['use'] and t.get('building') == 'yes': r['use'] = inside(mine[r['whole']], tall.get(r['whole']), m2[r['whole']])
        # a cafe or a corner shop stands alone, whatever its neighbours are; a mall does not
        r['stall'] = r['use'] == 'shop' and t.get('building') == 'yes' and t.get('shop') not in BIG_SHOP and not any(q.get('shop') in BIG_SHOP for q in mine[r['whole']])


if __name__ == '__main__':
    import styles
    tags = {key(e): e.get('tags', {}) for e in load('buildings')}
    ask = ' '.join(sys.argv[1:]); book = Addresses(tags); ids = [ask] if ask in tags else book.find(ask)
    if not ids: raise SystemExit(f'no building found for "{ask}": {book.like(ask)}')
    built = {}
    for f in (ROOT / 'public/data/c').glob('*.json'):
        for q in json.loads(f.read_text())['buildings']: built[q['id']] = q
    for r in read():
        if r['id'] not in ids and r['whole'] not in ids: continue
        q = built.get(r['id'], {}); t = r['t']
        print(f'{r["id"]}' + (f' (part of {r["whole"]})' if r['whole'] != r['id'] else ''), '|', t.get('addr:street', ''), t.get('addr:housenumber', ''))
        print('  use:   ', r['use'] or 'unknown, guessed', '' if r['sure'] or not r['use'] else '(estimated)')
        print('  floors:', q.get('l'), '(guessed)' if q.get('e') else '', '  year:', 'unknown' if 'era' in r['fact'] and 'year' not in r['fact'] else t.get('start_date', 'unknown'), '  drawn as:', styles.NAMES[q['s']] if q else 'not in the game')
        for k, v in r['fact'].items(): print(f'  corrected {k}: {v["value"]} ({v["status"]}; {v["source"]})')
