"""Turns the owner's marks from docs/streets/index.html into corrections in data/facts/buildings.json, with status "owner".

    pbpaste | .venv/bin/python tools/osm/marks.py            # shows what would change, changes nothing
    pbpaste | .venv/bin/python tools/osm/marks.py --write    # writes it; then run bake.py, eras.py, skyline.py, check_buildings.py
    .venv/bin/python tools/osm/marks.py marks.txt --date "24 December 2026"

One line per building:   w50652679 | Abylai Khan 55 | right: hotel | floors: 5 | note: anything
"right" and "wrong" name what the building is used for: flats, house, office, shop, hotel, public or shed. Whatever is not clear is
refused with the reason, and nothing of that line is used: a guess here would be written down as the owner's word.
"""
import datetime, json, pathlib, re, sys, tempfile
import buildings
from geo import ROOT

SHOWN = dict(shed='other')        # what the page calls it, in the words of cards.json
UNSURE = re.compile(r"(?i)\?|\b(maybe|perhaps|probably|not sure|unsure|i think|don'?t know|don'?t remember|or so)\b|может|наверн|кажется|вроде|возможно|не увер|не помню|не знаю|примерно")
class Unclear(Exception): pass


def parse(text):
    """[(line number, id, address, {right, wrong, floors, note})] and [(line, reason)]."""
    good, bad = [], []
    for n, l in enumerate(text.splitlines(), 1):
        l = re.sub(r'[\u200b-\u200f\ufeff]', '', l).strip()
        if not l or l.startswith('#'): continue
        try:
            head, *rest = [p.strip() for p in l.split('|')]
            if not re.fullmatch(r'[wr]\d+', head): raise Unclear('does not begin with a map id such as w50652679')
            if not rest: raise Unclear('nothing is said about the building')
            address, *rest = rest; f = {}
            for p in rest:
                m = re.fullmatch(r'(right|wrong|floors|note)\s*:\s*(.+)', p)
                if not m: raise Unclear(f'"{p}" is not one of right, wrong, floors, note')
                if m[1] in f: raise Unclear(f'"{m[1]}" is there twice')
                f[m[1]] = m[2].strip()
            if 'right' in f and 'wrong' in f: raise Unclear('both right and wrong')
            for k in ('right', 'wrong'):
                if k in f and f[k] not in buildings.TYPE: raise Unclear(f'"{f[k]}" is not a known use; choose from {", ".join(buildings.TYPE)}')
            if 'floors' in f and not (re.fullmatch(r'\d{1,2}', f['floors']) and 0 < int(f['floors']) < 60): raise Unclear(f'floors cannot be "{f["floors"]}"')
            if UNSURE.search(f.get('note', '')): raise Unclear(f'the note sounds unsure: "{f["note"]}"')
            if not set(f) - {'note'}: raise Unclear(f'only a note, for a person to read: "{f.get("note", "")}"')
            good.append((n, l, head, address, f))
        except Unclear as e: bad.append((n, l, str(e)))
    twice = {i for _, _, i, _, _ in good if sum(g[2] == i for g in good) > 1}
    for g in [g for g in good if g[2] in twice]: good.remove(g); bad.append((g[0], g[1], 'this building is marked in more than one line'))
    return good, bad


def entry(book, old, cards, i, address, f, source):
    """The entry for one mark: `old` with the owner's values in it, or a new one."""
    of = [k for k, c in cards['c'].items() if k == i or c[7:] == [i]]
    if not of: raise Unclear('the game has no building with this map id')
    s, n, use = cards['c'][of[0]][:3]; here = f'{cards["s"][s]} {n}'.strip() if s >= 0 else 'no address'
    if address != here: raise Unclear(f'{i} is {here}, not {address}')
    now = buildings.USES[use - 1]; said = f.get('right') or f.get('wrong')
    if 'right' in f and SHOWN.get(said, said) != now: raise Unclear(f'"right: {said}", but the game now has {now} there: the page is older than the map')
    if 'wrong' in f and SHOWN.get(said, said) == now: raise Unclear(f'"wrong: {said}", but that is what the game already has')
    q = json.loads(json.dumps(old)) if old else {**({'address': here} if i in book.find(here) else {}), 'osm': i}
    for k, v in (('type', said), ('floors', int(f['floors']) if 'floors' in f else None)):
        if v is None: continue
        was = q.get(k)
        if was and was['value'] != v and was['status'] != 'estimated': raise Unclear(f'{k} is already {was["value"]} ({was["status"]}: {was["source"]}), now {v}: which is right?')
        if not was or was['status'] == 'estimated': q[k] = dict(value=v, status='owner', source=source)
    if f.get('note') and f['note'] not in q.get('note', ''): q['note'] = (q['note'] + ' ' if q.get('note') else '') + f'The owner: "{f["note"]}"'
    return q


def add(text, date, facts=buildings.FACTS):
    """(new list of corrections, [(line, entry)], [(line number, line, reason)]). Writes nothing."""
    good, bad = parse(text); done = []
    tags = {buildings.key(e): e.get('tags', {}) for e in buildings.load('buildings')}; book = buildings.Addresses(tags)
    cards = json.loads((ROOT / 'public/data/cards.json').read_text()); some = json.loads(facts.read_text())
    ids = [q.get('osm') or (book.find(q['address']) + [None])[0] for q in some]
    def accepted(trial):
        """What the build itself says about the list: the message it would stop with, or None."""
        real = buildings.FACTS
        with tempfile.TemporaryDirectory() as d:
            buildings.FACTS = pathlib.Path(d) / 'buildings.json'; buildings.FACTS.write_text(json.dumps(trial))
            try: buildings.read()
            except SystemExit as e: return ' '.join(str(e).split('\n')[1:])
            finally: buildings.FACTS = real
    def with_(lines):
        out, new = list(some), []
        for g in lines:
            k = ids.index(g[2]) if g[2] in ids else None; q = entry(book, some[k] if k is not None else None, cards, *g[2:], f'The owner, {date}, marked on docs/streets')
            if k is None: out.append(q)
            else: out[k] = q
            new.append((g[1], q))
        return out, new
    fine = []
    for g in good:
        try: with_([g]); fine.append(g)
        except Unclear as e: bad.append((g[0], g[1], str(e)))
    out, done = with_(fine)
    if fine and accepted(out):        # find whose fault it is, line by line
        keep = []
        for g in fine:
            why = accepted(with_([g])[0])
            if why: bad.append((g[0], g[1], why))
            else: keep.append(g)
        out, done = with_(keep)
        if keep and (why := accepted(out)): raise SystemExit('These marks do not go together: ' + why)
    return out, done, sorted(bad)


if __name__ == '__main__':
    args = sys.argv[1:]; t = datetime.date.today(); date = f'{t.day} {t:%B %Y}'
    if '--date' in args: k = args.index('--date'); date = args[k + 1]; del args[k:k + 2]
    write = '--write' in args; args = [a for a in args if a != '--write']
    out, done, bad = add(pathlib.Path(args[0]).read_text() if args else sys.stdin.read(), date)
    for _, q in done: print('ok     ', q.get('address', q['osm']), '|', ', '.join(f'{k} {q[k]["value"]} ({q[k]["status"]})' for k in ('type', 'floors') if k in q), '| ' + q['note'] if q.get('note') else '')
    for n, l, why in bad: print(f'REFUSED line {n}: {why}\n         {l}')
    if write and done: buildings.FACTS.write_text(json.dumps(out, ensure_ascii=False, indent=2) + '\n')
    print(f'{len(done)} taken, {len(bad)} refused.', 'Written to data/facts/buildings.json. Now bake.py, eras.py, skyline.py, check_buildings.py.' if write and done else 'Nothing written.' + (' Add --write to keep them.' if done else ''))
    sys.exit(1 if bad else 0)
