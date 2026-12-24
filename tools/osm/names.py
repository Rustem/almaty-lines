"""Names: data/facts/names.json, the one table -> public/data/names.json, the slim copy the game reads.

    .venv/bin/python tools/osm/names.py        # after editing the table; takes a moment

Out: places { key: { t: 1 for a street, p: [{ en, ru, kk: [name, short if other, title if other] } by period], v: { year of a view:
[large, small] as places in p, or null }, also: other spellings for the search } }, sights { id in src/places.js: key }, metro { Kazakh
name in data/facts/metro-line.json: key }. The rules for large and small are written in the table and done by check_names.names().

The other scripts take from here: key_of() (which place a spelling on the map means; city.json and net.json hold only keys) and
english() (Latin letters where the map has none, estimated; for looking places up, never shown)."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TABLE = json.loads((ROOT / 'data/facts/names.json').read_text())
VIEWS = {2026: '2026', 2000: '2000', 1992: '1990-95'}      # the year a view is opened with (src/era.js)
MATCH = {}
for _k, _p in TABLE['places'].items():
    for _where, _all in _p['match'].items():
        for _s in _all: MATCH[_where, _s] = _k


def key_of(where, spellings):
    """The place that the map, a stop or a station means; the Kazakh spelling counts first, as a few English ones on the map are
    of another street. Stops the build if the table does not know it."""
    for s in spellings:
        if (where, s) in MATCH: return MATCH[where, s]
    sys.exit(f'{where} {spellings}: not in data/facts/names.json; add it there (match.{where})')


LAT = dict(zip('абвгдезийклмнопрстуфыэіңғүұқөһә', 'a b v g d e z i y k l m n o p r s t u f y e i n g u u k o h a'.split()))
LAT.update({'ё': 'yo', 'ж': 'zh', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ю': 'yu', 'я': 'ya', 'ъ': '', 'ь': ''})
KINDS = [(r'даңғылы|проспект', 'Avenue'), (r'жағалауы|набережная', 'Embankment'), (r'тұйық көше|тұйығы|переулок|орамы', 'Lane'),
         (r'проезд', 'Passage'), (r'бульвар\w*', 'Boulevard'), (r'көшесі|улица|ул\.|kóshesі', 'Street')]
SPECIAL = {'Галилея': 'Galileo', 'Коперник': 'Copernicus', 'Би': 'Bi'}


def latin(s):
    out = ''
    for c in s:
        l = LAT.get(c.lower(), c)
        out += l.capitalize() if c.isupper() else l
    return re.sub(r'(?<=[a-z])[iy]y\b', 'y', out)


def english(name, kk='', ru=''):
    """`kk` first: it has the name itself, where Russian has it in the genitive (Есенберлин, улица Есенберлина)."""
    kazakh = re.search('көше|даңғ|жағал|орам|тұйық', kk)
    s = re.sub(r'[\u200b-\u200f]', '', kk if kazakh else ru or name)
    kind = 'Street'
    for r, k in KINDS:
        if re.search(rf'(?i)(?<!\w)({r})(?!\w)', s):
            kind, s = k, re.sub(rf'(?i)(?<!\w)({r})(?!\w)', '', s); break
    words = [SPECIAL.get(w) or latin(w if kazakh else re.sub(r'(?<=[а-я])(ов|ев|ёв|ин|тыр)а$', r'\1', w)) for w in s.split()]
    words = [w[:1].upper() + w[1:] for w in words]
    return ' '.join(words + [kind])


def former(old):
    """Former names, split by semicolons as in OpenStreetMap, in the same Latin letters; those with a number keep it."""
    out = []
    for n in (old or '').split(';'):
        n = re.sub(r'[\u200b-\u200f]', '', n).strip()
        if n: out.append(KNOWN.get(n.lower()) or (english(n, '', n) if re.search('[а-яА-Я]', n) else n))
    return ';'.join(out)


# former names that the table has are spelled as there
KNOWN = {}
for _p in TABLE['places'].values():
    for _q in _p['periods'] if _p['type'] == 'street' else ():
        _ru = _q['ru']['name'].lower()
        KNOWN[_ru] = KNOWN[' '.join(reversed(_ru.split(' ', 1)))] = _q['en']['name']


def slim():
    from check_names import LANGS, names
    def form(c):
        title = c.get('title', {}).get('name')
        out = [c['name'], c['short'] if c['short'] != c['name'] else 0, title or 0]
        while not out[-1]: out.pop()
        return out
    out = dict(places={}, sights={}, metro={})
    for key, p in TABLE['places'].items():
        q = dict(p=[{l: form(a[l]) for l in LANGS if l in a} for a in p['periods']], v={})
        for year, view in VIEWS.items():
            q['v'][year] = [next((i for i, a in enumerate(p['periods']) if a is b), None) for b in names(TABLE, view, p)]
        if p['type'] == 'street': q['t'] = 1
        if p.get('also'): q['also'] = p['also']
        out['places'][key] = q
        for i in p['match'].get('places', ()): out['sights'][i] = key
        for i in p['match'].get('metro', ()): out['metro'][i] = key
    return out


if __name__ == '__main__':
    out = slim(); f = ROOT / 'public/data/names.json'
    f.write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
    print(f"names.json {f.stat().st_size / 1000:.0f} kB, {len(out['places'])} places")
