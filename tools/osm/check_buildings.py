"""Fast check of what the ordinary buildings look like, without building the game or opening a browser (a few seconds).

    .venv/bin/python tools/osm/check_buildings.py                        # after bake.py and eras.py; fails if a rule is broken
    .venv/bin/python tools/osm/check_buildings.py --streets              # also: known and guessed uses along seven streets, and
                                                                         # the guessed buildings of 4 or more floors, most visible first
    .venv/bin/python tools/osm/check_buildings.py --streets --data DIR   # the counts for another copy of public/data

The years are checked with the game's own code (gameview.mjs), so node_modules must be there."""
import collections, concurrent.futures, hashlib, json, math, os, pathlib, re, subprocess, sys
import shapely
from shapely import STRtree
from shapely.geometry import Polygon
import buildings, styles
from geo import ROOT
from names import english

YEARS = (2026, 2000, 1992)
STREETS = {'Abylai Khan': 'абылай хана', 'Dostyk': 'достык', 'Abay': 'проспект абая', 'Tole Bi': 'толе би', 'Nazarbayev': 'назарбаев', 'Gogol': 'гоголя', 'Panfilov': 'панфилова'}
DATA = pathlib.Path(sys.argv[sys.argv.index('--data') + 1]) if '--data' in sys.argv else ROOT / 'public/data'


def built():
    """The shapes the game loads: {(id, first corner): building with its polygon g in metres}."""
    out = {}
    for f in sorted((DATA / 'c').glob('*.json')):
        i, j = map(int, f.stem.split('_'))
        for q in json.loads(f.read_text())['buildings']:
            at = lambda a: [(i * 256 + a[k] / 10, j * 256 + a[k + 1] / 10) for k in range(0, len(a), 2)]
            g = Polygon(at(q['p'])); q['g'] = g if g.is_valid else max(getattr(g.buffer(0), 'geoms', [g.buffer(0)]), key=lambda x: x.area)
            c = min(at(q['p'])); out[q['id'], round(c[0], 1), round(c[1], 1)] = q
    return out
def pairs(rows, B):
    """Each shape of the map with what was built from it. Pieces of one outline share an id, so size tells them apart."""
    by = collections.defaultdict(list)
    for q in B.values(): by[q['id']].append(q)
    for r in rows:
        if by[r['id']]: yield r, min(by[r['id']], key=lambda q: r['g'].centroid.distance(q['g'].centroid))
def decide(rows, B):
    """Design, use and colours again from the map and the rules, as bake.py does, given the floors and the street of each."""
    out = {}
    for n, (r, q) in enumerate(pairs(rows, B)):
        r = {**r, 'l': q['l']}; r['s'] = styles.style(r, bool(q.get('m')))
        out[f'{r["id"]}/{n}'] = [r['s'], r['use'], r['sure'], styles.wall_colour(r), styles.roof_colour(r)]
    return out
def digest(d): return hashlib.md5(json.dumps(d, sort_keys=True).encode()).hexdigest()


def check(rows, B):
    bad = []
    def expect(ok, what, seen=()):
        print('ok   ' if ok else 'FAILED', what, '' if ok else f'{len(seen)}: {list(seen)[:8]}')
        if not ok: bad.append(what)
    P = list(pairs(rows, B))
    lost = {q['id'] for q in B.values()} - {r['id'] for r, _ in P}
    expect(P and not lost, f'all {len(B)} shapes in the game are on the map', lost)

    lived = lambda r, q: q['s'] in styles.HOMES and not (q['s'] == styles.MERCHANT and styles.old_house({**r, 'l': q['l']}))     # an old merchant's house stays one, whoever works there
    # read from the raw labels, not through buildings.uses, so that a mistake there shows
    work = [(r, q) for r, q in P if r['fact'].get('type', {}).get('value') not in ('flats', 'house') and q['s'] != styles.CANOPY and (
        r['t'].get('building') in ('office', 'commercial', 'retail', 'hotel') or r['t'].get('tourism') == 'hotel' or r['t'].get('office') not in (None, 'no')
        or r['t'].get('building') == 'yes' and r['t'].get('shop') not in (None, 'no', 'vacant'))]
    expect(len(work) > 500, f'{len(work)} shapes are labelled office, commercial, shop or hotel')
    wrong = [(r['id'], styles.NAMES[q['s']]) for r, q in work if lived(r, q)]
    expect(not wrong, 'none of them has the design of a block of flats or a house', wrong)
    wrong = [r['id'] for r, q in P if r['use'] in ('office', 'shop', 'hotel', 'public', 'other') and lived(r, q)]
    expect(not wrong, 'nor has any other building with a known use without flats', wrong)
    wrong = [r['id'] for r, q in P if r['use'] == 'flats' and q['s'] in (styles.RIBBON, styles.PUBLIC, styles.RETAIL, styles.SHED)]
    expect(not wrong, 'no block of flats looks like an office, school or shop', wrong)

    again = decide(rows, B)
    stale = [k for (k, v), (r, q) in zip(again.items(), P) if [v[0], v[3], v[4]] != [q['s'], q.get('c'), q.get('d')] or (buildings.USES.index(v[1]) + 1 + 10 * (not v[2]) if v[1] else None) != q.get('u')]
    expect(not stale, 'the files match the rules and corrections (otherwise run bake.py and eras.py)', stale)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        runs = [pool.submit(subprocess.run, [sys.executable, __file__, '--digest'], capture_output=True, text=True, env={**os.environ, 'PYTHONHASHSEED': str(s)}) for s in (1, 2)]
        views = {y: pool.submit(subprocess.run, ['node', str(ROOT / 'tools/osm/gameview.mjs'), str(y)], capture_output=True, text=True) for y in YEARS}
    got = {r.result().stdout.strip() for r in runs}
    expect(got == {digest(again)}, 'the same decisions on every run', got)

    fixed = [(r, q) for r, q in P if r['fact']]; print(f'      {len({r["whole"] for r, _ in fixed})} buildings are corrected, {len(fixed)} shapes')
    for y in YEARS:
        v = views[y].result()
        if v.returncode: expect(False, f'{y}: the game could not be asked', [v.stderr[-600:]]); continue
        stands, wrong = json.loads(v.stdout)['stands'], []
        for r, q in fixed:
            f = {k: x['value'] for k, x in r['fact'].items()}; since = f.get('year') or buildings.ERA[f['era']][1] if 'year' in f or 'era' in f else None
            s = stands.get(r['id'])
            if since and since > y and s: wrong.append(f'{r["id"]} stands before {since}')
            if since and since <= y and not s and not ('year' not in f and y < YEARS[0]): wrong.append(f'{r["id"]} of {since} is missing')
            if y == YEARS[0] and not s: wrong.append(f'{r["id"]} is missing')
            if s and (s[0] != q['s'] or 'floors' in f and s[1] != f['floors'] or 'colour' in f and s[2] != f['colour'] or 'roof' in f and s[3] != f['roof']): wrong.append(f'{r["id"]} shows {s}, not {f}')
            if s and f.get('type') in ('office', 'shop', 'hotel', 'public', 'shed') and s[0] in styles.HOMES: wrong.append(f'{r["id"]} looks lived in')
        expect(not wrong, f'{y}: every correction is applied', wrong)
    return bad


def streets(rows, B):
    v = subprocess.run(['node', str(ROOT / 'tools/osm/gameview.mjs')], capture_output=True, text=True, check=True); modelled = set(json.loads(v.stdout)['modelled'])
    city = json.loads((ROOT / 'public/data/city.json').read_text()); names = json.loads((ROOT / 'data/names-on-map.json').read_text())
    S = styles.Streets([dict(p=[(q['p'][k] / 10, q['p'][k + 1] / 10) for k in range(0, len(q['p']), 2)], k=q['k'], s=q['s']) for q in city['roads']])
    on = {i: n for n, w in STREETS.items() for i, x in enumerate(names) if w in x[1].lower()}
    P = list(pairs(rows, B)); shapes = [Polygon() if q['s'] == styles.CANOPY else r['g'] for r, q in P]; solid = STRtree(shapes)
    old = not any('u' in q for q in B.values())        # a copy from before uses were written down: only building=... counted then
    table, total, seen = collections.defaultdict(collections.Counter), collections.Counter(), {}
    for r, q in P:
        if q['s'] == styles.CANOPY or r['g'].area < 40 or r['t'].get('building') in ('garage', 'garages', 'shed', 'service', 'toilets'): continue
        ring = list(r['g'].exterior.coords); here = collections.Counter()
        for i, s, d in S.facing(r, solid, shapes, 50):
            if s['s'] in on:
                p = list(shapely.geometry.polygon.orient(r['g'], 1).exterior.coords); here[on[s['s']]] += math.dist(p[i], p[i + 1]) * q['h'] * 25 / (25 + d)
        named = r['t'].get('building') not in (None, 'yes', 'no', 'roof')
        kind = 'modelled' if r['id'] in modelled else (('known' if named else 'guessed') if old else 'guessed' if not q.get('u') else 'inside' if q['u'] > 10 else 'known')
        for n in here: table[n][kind] += 1; table[n]['all'] += 1; table[n]['homes'] += kind == 'guessed' and q['s'] in styles.HOMES
        if here: total['all'] += 1; total[kind] += 1
        if here and kind in ('guessed', 'inside') and q['l'] >= 4:
            e = seen.setdefault(r['whole'], dict(t=r['t'], kind=kind, use=r['use'], see=0, l=0, e=q.get('e'), s=set(), n=set(), c=r['g'].centroid)); e['see'] += sum(here.values()); e['l'] = max(e['l'], q['l']); e['s'].add(styles.NAMES[q['s']]); e['n'] |= set(here)
    print(f'\n{"shapes facing the street":26}{"all":>6}{"modelled":>10}{"known":>7}{"by what is inside":>19}{"guessed":>9}{"  of those drawn as homes":>26}')
    for n in STREETS: c = table[n]; print(f'{n:26}{c["all"]:6}{c["modelled"]:10}{c["known"]:7}{c["inside"]:19}{c["guessed"]:9}{c["homes"]:26}')
    c = total; print(f'{"together, corners once":26}{c["all"]:6}{c["modelled"]:10}{c["known"]:7}{c["inside"]:19}{c["guessed"]:9}')
    for kind, what in (('inside', 'whose use is estimated from what is inside'), ('guessed', 'whose use is still guessed')):
        some = sorted(((i, e) for i, e in seen.items() if e['kind'] == kind), key=lambda x: (-x[1]['see'], x[0]))
        print(f'\n{len(some)} buildings of 4 or more floors {what}, most visible first (~ floors guessed too):')
        for n, (i, e) in enumerate(some, 1):
            t = e['t']; street = re.sub(' (Street|Avenue)$', '', english(t['addr:street'], t['addr:street'], t['addr:street'])) if 'addr:street' in t else 'no address,'
            print(f'{n:3}. {street} {t.get("addr:housenumber", "")} | {"/".join(sorted(e["n"]))} | {i} | {"~" if e["e"] else ""}{e["l"]} floors | {e["use"] + ", " if e["use"] else ""}drawn as {", ".join(sorted(e["s"]))} | x {e["c"].x:.0f}, z {e["c"].y:.0f}')


if __name__ == '__main__':
    B = built(); rows = buildings.read()
    if '--digest' in sys.argv: print(digest(decide(rows, B))); sys.exit()
    if '--data' not in sys.argv: bad = check(rows, B)
    else: bad = []
    if '--streets' in sys.argv: streets(rows, B)
    if bad: raise SystemExit(f'{len(bad)} checks failed')
