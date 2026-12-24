"""Checks data/facts/names.json, the one table of names, against everything the player can read. Takes a second.

  .venv/bin/python tools/osm/check_names.py            errors, then a count of what is known and what is not
  .venv/bin/python tools/osm/check_names.py --gaps     also lists every honest gap: a name nobody could tell us
  .venv/bin/python tools/osm/check_names.py dostyk     what one place is called in each year

It ends with an error code if anything is wrong. Gaps are not errors: a missing name is better than a wrong one.
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ('en', 'ru', 'kk')
STATUS = ('verified', 'owner', 'estimated')
COLUMNS = (*STATUS, 'missing', 'not built yet')
ALPHABET = {
    'en': r"[A-Za-z0-9 .,'’«»\"()\-–/№]+",
    'ru': r"[А-Яа-яЁё0-9 .,«»\"()\-–/№]+",
    'kk': r"[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі0-9 .,«»\"()\-–/№]+",
}
# People and words that got a street only after independence. As the large name of 1990-95 they are always a mistake.
MODERN = (r'Batyr|\bBi\b|Abylai|Nazarbayev|Kunaev|Dostyk|Zheltoksan|Zhibek|Nurly|Kaldayakov|Karataev|Bokeikhan|Baitursynov'
          r'|Raiymbek|Khans|Makataev|Aktanger|Akbozat|Basbatyr|Dombyra')
MODERN_PLACES = r'KBTU|Independence|Almaty\b|Astana|City Hall'


def load(path):
    return json.loads((ROOT / path).read_text())


def anchor(table, view, place):
    a = table['about']['views']['anchors'][view]
    return a['street' if place['type'] == 'street' else 'other']


def at(place, year):
    return next((p for p in place['periods'] if (p['from'] or 0) <= year and (p['to'] is None or year < p['to'])
                 and not p.get('to_unknown')), None)


def names(table, view, place):
    """(large, small) periods of a view, by the rule written in the table itself."""
    chosen = next((p for p in place['periods'] if view in p.get('views', ())), None)
    large, today = chosen or at(place, anchor(table, view, place)), place['periods'][-1]
    small = today
    if large is today:
        small = next((p for p in reversed(place['periods'][:-1]) if p.get('remembered')), None)
    return large, None if large and small and large['en']['name'] == small['en']['name'] else small


def standing(place, large, view, lang):
    """How sure the large name is. For the past, the years have to be sure as well as the name."""
    if not large:
        return 'missing' if place['type'] == 'street' else 'not built yet'
    if lang not in large:
        return 'missing'
    today = place['periods'][-1]
    if view != '2026' and today.get('since', {}).get('status') == 'estimated':
        return 'estimated'
    return large[lang]['status']


def seen_by_player():
    """(where, how the game knows it, every spelling) for each name on a sign, a label or in a list."""
    for n in load('data/names-on-map.json'):
        yield from (('map', s) for s in n[:3] if s)
    yield from (('metro', s['name']['kk']) for s in load('data/facts/metro-line.json')['stations'])
    for i in re.findall(r"^\s*(?:\{\s*)?id: '([^']+)'|^\s*P\(\s*'([^']+)'", (ROOT / 'src/places.js').read_text(), re.M):
        yield 'places', ''.join(i)


def keys_in_game():
    """Every place that the files of the game name by its key."""
    city, net = load('public/data/city.json'), load('public/data/net.json')
    yield from city['names']
    for line in net['lines']:
        yield from (stop[0] for stop in line['stops'])
        yield from (h[0] for h in line['heads'])
    yield from (s['n'] for s in net['metro']['stations'])
    for l in re.findall(r"is: \[([^\]]+)\]", (ROOT / 'src/places.js').read_text()):
        yield from re.findall(r"'([^']+)'", l)
    for f in (ROOT / 'src').rglob('*.js'):      # names of single places in the code
        yield from re.findall(r"nameOf\('([^']+)'\)", f.read_text())


def check(table):
    bad, places = [], table['places']
    known = defaultdict(lambda: defaultdict(list))
    for key, p in places.items():
        for where, all_ in p['match'].items():
            for s in all_:
                known[where][s].append(key)

    # 1. everything visible is in the table, once
    wanted = dict.fromkeys(seen_by_player())
    for where, s in wanted:
        if s not in known[where]:
            bad.append(f'missing: {where} "{s}"')
    for where, all_ in known.items():
        for s, keys in all_.items():
            if len(keys) > 1:
                bad.append(f'one spelling, several places: {where} "{s}" -> {", ".join(keys)}')

    for key in sorted({k for k in keys_in_game() if k not in places}):
        bad.append(f'the game names a place that is not in the table: {key}')
    import names as slim
    if load('public/data/names.json') != json.loads(json.dumps(slim.slim())):
        bad.append('public/data/names.json is older than the table: run tools/osm/names.py')

    # 2. the map knows an older name, the table has none
    for n in load('data/names-on-map.json'):
        key = next(iter(known['map'].get(n[1]) or known['map'].get(n[0]) or []), None)
        if (n[3] and key and len(places[key]['periods']) == 1 and 'note' not in places[key]
                and n[3] != places[key]['periods'][0]['en']['name']):
            bad.append(f'older name in the map but not in the table: {key} ({n[3]})')

    spelling = defaultdict(set)
    for key, p in places.items():
        # 3. periods in order, without overlaps
        for a, b in zip(p['periods'], p['periods'][1:]):
            if a['to'] is None and not a.get('to_unknown'):
                bad.append(f'{key}: an earlier period never ends')
            elif a['to'] and b['from'] and a['to'] != b['from']:
                bad.append(f'{key}: periods {"overlap" if a["to"] > b["from"] else "leave a hole"} at {a["to"]}/{b["from"]}')
            elif a['to'] and b['from'] is None and not b['to']:
                bad.append(f'{key}: two periods overlap')
        if p['periods'][-1]['to'] is not None:
            bad.append(f'{key}: no name for today')
        if sum(bool(q.get('remembered')) for q in p['periods']) > 1:
            bad.append(f'{key}: two remembered names')

        for q in p['periods']:
            if q['from'] and q['to'] and q['from'] >= q['to']:
                bad.append(f'{key}: a period that ends before it starts')
            if 'since' in q and (q['since']['source'] not in table['sources'] or q['since']['status'] not in STATUS):
                bad.append(f'{key}: year without a source')
            for lang in LANGS:
                c = q.get(lang)
                if not c:
                    continue
                for text in (c['name'], c['short'], c.get('title', {}).get('name', c['name'])):
                    # 4. the right letters for the language
                    if not re.fullmatch(ALPHABET[lang], re.sub(' II$', '', text)):  # a Roman number: Алматы II
                        bad.append(f'{key}: wrong letters for {lang}: "{text}"')
                for d in (c, c.get('title', c)):
                    # 5. everything says how it is known
                    if d['status'] not in STATUS or d['source'] not in table['sources']:
                        bad.append(f'{key}: "{d["name"]}" does not say how it is known')
            if p['type'] == 'street' and q.get('ru') and 'en' in q:
                spelling[q['ru']['short'].lower().replace('ё', 'е')].add(q['en']['short'])

        # 6. nothing modern as the large name of 1990-95
        large = at(p, anchor(table, '1990-95', p))
        if large and re.search(MODERN if p['type'] == 'street' else MODERN_PLACES, large['en']['name']):
            bad.append(f'{key}: modern name in 1990-95: {large["en"]["name"]}')

    # 7. one Russian name, one English spelling
    for ru, en in spelling.items():
        if len(en) > 1:
            bad.append(f'two English spellings of "{ru}": {", ".join(sorted(en))}')
    return bad, len(wanted)


def counts(table):
    out, gaps = defaultdict(Counter), defaultdict(list)
    for view in table['about']['views']['anchors']:
        for key, p in table['places'].items():
            large, _ = names(table, view, p)
            for lang in LANGS:
                status = standing(p, large, view, lang)
                out[view, lang][status] += 1
                if status == 'missing':
                    gaps[view, lang].append(key)
    return out, gaps


def main(args):
    table = load('data/facts/names.json')
    one = [a for a in args if not a.startswith('-')]
    if one:
        for key in one:
            for view in table['about']['views']['anchors']:
                large, small = names(table, view, table['places'][key])
                print(f'{key} {view}:', *(f'{(large or {}).get(l, {}).get("name", "?")} ({(small or {}).get(l, {}).get("name", "-")})' for l in LANGS), sep='  ')
        return 0
    bad, n = check(table)
    print(f'{len(table["places"])} places cover {n} visible spellings and ids')
    print(*bad, f'{len(bad)} errors', sep='\n')
    found, gaps = counts(table)
    print('\nlarge names      ' + ''.join(f'{s:>15}' for s in COLUMNS))
    for (view, lang), c in found.items():
        print(f'{view:>10} {lang:<6}' + ''.join(f'{c[s]:>15}' for s in COLUMNS))
    if '--gaps' in args:
        for (view, lang), keys in gaps.items():
            print(f'\nmissing {view} {lang}:', ', '.join(keys))
    return bool(bad)


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
