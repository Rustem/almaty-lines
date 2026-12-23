"""English street names where OpenStreetMap has none: the Kazakh or Russian name in Latin letters. Spelling is ours (estimated)."""
import re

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


# the owner's city knew these names: spelled as in data/facts/eras.json
import json, pathlib
KNOWN = {}
for s in json.loads((pathlib.Path(__file__).resolve().parents[2] / 'data/facts/eras.json').read_text())['streets']:
    ru, en = s['ru'], s['en']
    KNOWN[ru.lower()] = en
    KNOWN[' '.join(reversed(ru.lower().split(' ', 1)))] = en
