"""Which buildings and street names belong to which year: data/facts/eras.json + map data -> public/data/eras.json.

    .venv/bin/python tools/osm/eras.py        # after bake.py, or after editing the facts

Out: b {osm id: [first year, what stood there before or 0]}, s {today's Russian street name: [last year + 1, ru, en]}, p places.
The game loads it only when an earlier year is shown (src/era.js). The rules are written down in data/facts/eras.json.
"""
import collections, json, math, re
from shapely import STRtree
from shapely.geometry import Point, Polygon
from geo import RAW, ROOT, xz

facts = json.loads((ROOT / 'data/facts/eras.json').read_text())
RULE = facts['rule_year']
tags, estates = {}, []
for e in json.loads((RAW / 'buildings.json').read_text())['elements']: tags[e['type'][0] + str(e['id'])] = e.get('tags', {})
for e in json.loads((RAW / 'places.json').read_text())['elements']:
    t = e.get('tags', {})
    name = ' '.join(t.get(k, '') for k in ('name', 'name:ru', 'name:kk'))
    if e['type'] == 'way' and t.get('landuse') == 'residential' and re.search(r'ЖК|ТҮК', name) and len(e.get('geometry') or []) > 3:
        estates.append(Polygon([xz(p['lat'], p['lon']) for p in e['geometry']]).buffer(3))
tree = STRtree(estates)

houses = {}
for f in sorted((ROOT / 'public/data/c').glob('*.json')):
    i, j = map(int, f.stem.split('_'))
    for q in json.loads(f.read_text())['buildings']:
        p = q['p']; n = len(p) // 2
        houses[q['id']] = (i * 256 + sum(p[::2]) / n / 10, j * 256 + sum(p[1::2]) / n / 10, q)

out, why = {}, collections.Counter()
def year(v):
    m = re.match(r'\D*(\d{4})', str(v or '')); return int(m[1]) if m else None
settled = set()
for b in facts['buildings']:
    ids = [i for i in b.get('osm', []) if i in houses]
    if 'within' in b:
        x, z, r = b['within']
        ids += [i for i, h in houses.items() if math.hypot(h[0] - x, h[1] - z) < r and h[2]['l'] >= b.get('minFloors', 1)]
    if not ids: print('no footprint for', b['name'])
    for i in ids:
        if i in settled: continue
        settled.add(i)
        if b.get('from', 0) <= 1990: continue
        was = b.get('was')
        out[i] = [b['from'], {k: v for k, v in was.items() if k != 'note'} if was else 0]; why['fact'] += 1
# a new building's name; "business centre" alone is a tenant's sign on a lower house, so it counts from 5 floors only
NAMED = re.compile(r'(?i)\bбц\b|бизнес|\bбо\b|business|трц|\bтц\b|plaza|плаза|tower|тауэр|\bmall|молл')
def rule(i, x, z, q):
    t, l = tags.get(i, {}), q['l']
    name = ' '.join(t.get(k, '') for k in ('name', 'name:ru', 'name:en'))
    if l >= 13: return 'thirteen floors or more'
    if t.get('building:material') == 'glass': return 'glass'
    if l >= 5 and NAMED.search(name): return 'business centre or mall by name'
    if l >= 5 and re.search(r'(?i)блок|корпус|\bк\d', t.get('addr:housenumber', '')): return 'numbered block'
    if l >= 5 and len(tree.query(Point(x, z), predicate='intersects')): return 'housing estate'
    if t.get('amenity') in ('fuel', 'car_wash') and l <= 4 or t.get('amenity') == 'fast_food' and l == 1: return 'filling station, fast food'
for i, (x, z, q) in houses.items():
    if i in settled: continue
    y = year(tags.get(i, {}).get('start_date'))
    if y:
        if y > 1990: out[i] = [y, 0]; why['start_date'] += 1
        continue
    r = rule(i, x, z, q)
    if r: out[i] = [RULE, 0]; why[r] += 1

known = {n[1].lower() for n in json.loads((ROOT / 'public/data/city.json').read_text())['names']}
for s in facts['streets']:
    if not any(s['now'].lower() in n or n in s['now'].lower() for n in known): print('no street', s['now'])
res = dict(b=out, s={s['now'].lower(): [s['until'], s['ru'], s['en']] for s in facts['streets']},
           p=[{k: v for k, v in p.items() if k not in ('status', 'source')} for p in facts['places']])
f = ROOT / 'public/data/eras.json'
f.write_text(json.dumps(res, ensure_ascii=False, separators=(',', ':')))
print(len(out), 'of', len(houses), 'buildings are newer than 1990:', dict(why), f'{f.stat().st_size / 1000:.0f} kB')
