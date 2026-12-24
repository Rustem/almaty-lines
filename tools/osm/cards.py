"""What the owner sees about a building when tapping it (?tap, src/tap.js) and on docs/streets/: address, use, floors, year,
and for each whether it is known, the owner's word or guessed. Called by eras.py at its end; the game loads the file only with ?tap.

public/data/cards.json   s: street names; c: {map id: [street or -1, number, use, how, how the floors are known, year, how, outline it is part of]}
                         use counts as `u` in the chunks. how: 0 guessed, 1 known (the map or a source), 2 the owner's word
Data (c) OpenStreetMap contributors, ODbL 1.0. No name of a business gets in: the address, never `name`."""
import collections, json, math, re
import shapely
from shapely import STRtree
from shapely.geometry import Polygon
import buildings, styles
from geo import ROOT
from names import english

HOW = dict(estimated=0, verified=1, owner=2)
ERA_WORDS = {'merchant': 'before 1928', 'stalin': '1928 to 1958', 'khrushchev': '1959 to 1969', 'late soviet': '1970 to 1991', 'modern': 'after 1991'}
DRAWN_AS = {styles.HOUSE: 'house', styles.SHED: 'other', styles.CANOPY: 'other', styles.RETAIL: 'shop', styles.GLASS: 'office', styles.RIBBON: 'office', styles.PUBLIC: 'public'}


class Streets:
    """Today's English street names, spelled as in data/facts/names.json."""
    def __init__(self, book):
        self.book, self.table = book, {}
        for p in json.loads((ROOT / 'data/facts/names.json').read_text())['places'].values():
            if p.get('type') == 'street':
                for m in p['match'].get('map', []): self.table.setdefault(book.known(m), p['periods'][-1]['en']['short'])
    def name(self, tag):
        return self.table.get(self.book.known(tag)) or re.sub(' (Street|Avenue)$', '', english(tag, tag, tag))
def address(t, streets):
    """('Abylai Khan', '91'); a number that is not one is left out."""
    s, n = t.get('addr:street') or t.get('addr:street:ru'), re.sub(r'(?i)\s*блок\s*', ' block ', t.get('addr:housenumber', '').strip()).replace('\\', '/')
    return streets.name(s) if s else '', n if re.fullmatch(r'\d[\w/ ,;\-]{0,16}', n) else ''


def write(rows, houses, dated):
    """rows: buildings.read(); houses: {id: (x, z, building in the chunks)}; dated: {id: (year, status)} from eras.json."""
    streets = Streets(buildings.Addresses({r['id']: r['t'] for r in rows})); names, out, seen = {}, {}, collections.Counter()
    for r in rows:
        i, t, f = r['id'], r['t'], r['fact']
        if i not in houses: continue
        q = houses[i][2]; s, n = address(t, streets)
        use = r['use'] or DRAWN_AS.get(q['s'], 'flats')
        how = HOW[f['type']['status']] if 'type' in f else int(r['sure'])
        floors = HOW[f['floors']['status']] if 'floors' in f else int(not q.get('e'))
        y = buildings.year(t.get('start_date'))
        year, sure = ((f['year']['value'], HOW[f['year']['status']]) if 'year' in f else (ERA_WORDS[f['era']['value']], HOW[f['era']['status']]) if 'era' in f
                      else (y, 1) if y else (dated[i][0], HOW[dated[i][1]]) if i in dated else ('', 0))
        out[i] = [names.setdefault(s, len(names)) if s else -1, n, buildings.USES.index(use) + 1, how, floors, year, sure] + ([r['whole']] if r['whole'] != i else [])
        seen[('guessed', 'known', 'owner')[how]] += 1
    file = ROOT / 'public/data/cards.json'
    file.write_text(json.dumps(dict(s=list(names), c=out), ensure_ascii=False, separators=(',', ':')))
    print(len(out), 'buildings described for ?tap, uses:', dict(seen), f'{file.stat().st_size / 1000:.0f} kB')


# ---------------------------------------------------------------- who stands along a street
def along(rows, B, wanted, reach=50):
    """{street: {side: [building]}} in the order one passes them, north to south or west to east: whole, ids, dir (the way its front
    looks), and the box of its shapes seen from there. `wanted` {name: part of its Russian name}; B as in check_buildings.built()."""
    import check_buildings
    city = json.loads((ROOT / 'public/data/city.json').read_text())
    S = styles.Streets([dict(p=[(q['p'][k] / 10, q['p'][k + 1] / 10) for k in range(0, len(q['p']), 2)], k=q['k'], s=q['s']) for q in city['roads']])
    on = {i: n for n, w in wanted.items() for i, x in enumerate(city['names']) if w in x[1].lower()}
    P = list(check_buildings.pairs(rows, B)); shapes = [Polygon() if q['s'] == styles.CANOPY else r['g'] for r, q in P]; solid = STRtree(shapes)
    fronts, parts = collections.defaultdict(list), collections.defaultdict(list)
    for r, q in P:
        parts[r['whole']].append((r, q))
        if q['s'] == styles.CANOPY or r['g'].area < 40 or r['t'].get('building') in ('garage', 'garages', 'shed', 'service', 'toilets'): continue
        p = list(shapely.geometry.polygon.orient(r['g'], 1).exterior.coords)
        for i, s, d in S.facing(r, solid, shapes, reach):
            if s['s'] not in on: continue
            a, b = p[i], p[i + 1]; l = math.dist(a, b)
            fronts[on[s['s']], r['whole']].append((l * 25 / (25 + d), ((b[1] - a[1]) / l, (a[0] - b[0]) / l), l))
    out = {n: collections.defaultdict(list) for n in wanted}
    for (n, w), walls in fronts.items():
        lead = max(walls)[1]; same = [k for k in walls if k[1][0] * lead[0] + k[1][1] * lead[1] > .9]        # small steps in a front do not turn it
        nx, nz = (sum(k[1][c] * k[2] for k in same) for c in (0, 1)); l = math.hypot(nx, nz); nx, nz = nx / l, nz / l
        pts = [c for r, _ in parts[w] for c in r['g'].exterior.coords]; c = shapely.unary_union([r['g'] for r, _ in parts[w]]).centroid
        u = [x * -nz + z * nx for x, z in pts]; v = [x * nx + z * nz for x, z in pts]
        out[n][nx, nz].append(dict(whole=w, ids=[q['id'] for _, q in parts[w]], dir=(nx, nz), u=(min(u), max(u)), v=(min(v), max(v)), at=(c.x, c.y), tall=max(q['h'] for _, q in parts[w])))
    streets, done = Streets(buildings.Addresses({r['id']: r['t'] for r in rows})), {}
    for n, some in out.items():
        some = [b for l in some.values() for b in l]
        ns = sum(abs(b['dir'][0]) for b in some) > sum(abs(b['dir'][1]) for b in some)       # the street runs north to south
        side = lambda b: ('west' if b['dir'][0] > 0 else 'east') if ns else ('north' if b['dir'][1] > 0 else 'south')
        # the streets it crosses, where they do: [(place along it, name)]
        mine = shapely.unary_union([g for r, g in zip(S.r, S.g) if on.get(r['s']) == n]); cross = collections.defaultdict(list)
        for r, g in zip(S.r, S.g):
            if r['s'] >= 0 and on.get(r['s']) != n and g.intersects(mine): c = g.intersection(mine).centroid; cross[city['names'][r['s']][1]].append(c.y if ns else c.x)
        names = {}
        for ru, at in cross.items(): names.setdefault(streets.name(ru), []).extend(at)
        cross = sorted((sum(at) / len(at), name) for name, at in names.items())
        done[n] = {s: sorted((b for b in some if side(b) == s), key=lambda b: (b['at'][1] if ns else b['at'][0], b['whole'])) for s in (('west', 'east') if ns else ('north', 'south'))}
        for l in done[n].values():
            for b in l: b['cross'] = [name for at, name in cross if at < (b['at'][1] if ns else b['at'][0])]        # crossed before one comes to it
    return done
