"""Photographs buildings straight on, like an architect's elevation, and joins them into long pictures of a street.

    .venv/bin/python tools/strip.py --street "Abylai Khan"        # both sides: docs/streets/abylai-khan-west-1.jpg ... and its part of data.js
    .venv/bin/python tools/strip.py --street "Tole Bi" --part 2/4 # a quarter of the buildings per run; the last run joins them
    .venv/bin/python tools/strip.py --street Abay --join          # only labels and joins the pictures taken before
    .venv/bin/python tools/strip.py --sheet NAME w50876813 ...    # only these buildings, on one sheet: tools/out/strip/NAME.jpg

GAME=folder takes another build, YEAR=1992 another year. Build first (npm run build). Everything on a street comes from
tools/osm/cards.py: who stands there, in which order, and what is known. docs/streets/index.html shows the pictures.
"""
import json, os, pathlib, re, subprocess, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent / 'osm'))
from PIL import Image, ImageDraw, ImageFont
import harness
from harness import game, ROOT

PX, TALL, FOOT, LABEL, WIDE = 10, 430, 40, 74, 4200      # pixels per metre; picture above and below the pavement; label; widest picture
SHOTS = harness.OUT / 'strip'; DOCS = ROOT / 'docs' / 'streets'
MORE = {w: w for w in ('жибек жолы', 'уалиханова', 'валиханова', 'желтоксан', 'сейфуллина', 'казыбек би', 'айтеке би', 'тулебаева', 'амангельды', 'кабанбай', 'богенбай')}       # for --sheet only
USES = ('flats', 'house', 'office', 'shop', 'hotel', 'public', 'other')

# The game's own camera with a flat projection, square to the front: the near plane just before the building, the far plane at its
# back, so that no tree, car or neighbour stands in the way. The sun comes from beside the camera, or half the fronts were in shade.
CAMERA = """
window.portrait = async (b, px, tall, foot) => {
  const [nx, nz] = b.dir, [u0, u1] = b.u, [v0, v1] = b.v, m = (u0 + u1) / 2, at = v => [-nz * m + nx * v, nx * m + nz * v];
  const [ex, ez] = at(v1 + 14), [fx, fz] = at(v1), cam = G.cam, C = city(), scene = C.parent.parent, R = G.renderer;
  Object.assign(G.p, { top: false, x: ex, z: ez, y: .14, mx: 0, mz: 0 });
  const look = () => { cam.position.set(ex, H(ex, ez) + 1.8, ez); cam.rotation.set(0, Math.atan2(nx, nz), 0); };
  look(); await G.settle(260); look(); cam.updateMatrixWorld(); G.visible();
  const near = [...C.c.values()].filter(c => c.nearG), hidden = [], hide = o => { if (o.visible) { o.visible = false; hidden.push(o); } };
  for (const o of scene.children) if (o !== C.parent && !o.isLight) hide(o);
  for (const o of C.parent.children) if (!near.some(c => c.nearG === o)) hide(o);
  const fine = near.flatMap(c => c.nearG.userData.cull.map(q => [q.m, q.m.visible])); for (const [q] of fine) q.visible = true;
  const wide = u1 - u0 + 3, k = Math.min(px, tall / (b.tall + 9)), W = Math.round(wide * k), h = tall + foot;
  const base = Math.max(...[-.5, -.25, 0, .25, .5].map(s => H(fx - nz * (u1 - u0) * s + nx, fz + nx * (u1 - u0) * s + nz)));
  const t = tall / k, d = -foot / k, n = .1, f = v1 - v0 + 2.5, P = cam.projectionMatrix.clone();
  cam.position.set(fx + nx * 2, base, fz + nz * 2);
  cam.projectionMatrix.set(2 / wide, 0, 0, 0, 0, 2 / (t - d), 0, -(t + d) / (t - d), 0, 0, -2 / (f - n), -(f + n) / (f - n), 0, 0, 0, 1);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.isOrthographicCamera = true;
  const sun = scene.children.find(o => o.isDirectionalLight), was = [sun.position.clone(), sun.target.position.clone()];
  sun.target.position.set(fx, base + 8, fz); sun.position.set(fx + (nx - nz * .3) * 36, base + 36, fz + (nz + nx * .3) * 36);       // so near that what stands across the street throws no shadow
  const ratio = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(W * 2, h * 2, false); R.setClearColor(0xdfe7ea, 1); R.render(scene, cam);
  const c = document.createElement('canvas'); c.width = W; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(R.domElement, 0, 0, W, h);
  R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); cam.isOrthographicCamera = false;
  cam.projectionMatrix.copy(P); cam.projectionMatrixInverse.copy(P).invert(); sun.position.copy(was[0]); sun.target.position.copy(was[1]);
  for (const o of hidden) o.visible = true; for (const [q, v] of fine) q.visible = v;
  return { w: W, k, jpg: c.toDataURL('image/jpeg', .93) };
};
"""


def font(size, bold=False):
    for f in ('/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf', 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'):
        try: return ImageFont.truetype(f, size)
        except OSError: pass
    return ImageFont.load_default()
def shoot(todo, year=None):
    """[(file, building)] -> pictures without labels."""
    import base64
    with game(year=year) as page:
        page.evaluate("G.setTod(1, true); G.winter = false; G.wint = 0; G.applyLight(); 0"); page.evaluate(CAMERA + ';0')
        for n, (file, b) in enumerate(todo):
            r = page.evaluate('([b, ...a]) => portrait(b, ...a)', [b, PX, TALL, FOOT])
            file.parent.mkdir(parents=True, exist_ok=True); file.write_bytes(base64.b64decode(r['jpg'].split(',')[1]))
            if n % 20 == 19: print(n + 1, 'of', len(todo), flush=True)


def described(ids):
    """The buildings with these map ids, each seen from its street."""
    import buildings, cards, check_buildings
    rows, B = buildings.read(), check_buildings.built(); out = []
    side = {b['whole']: b for s in cards.along(rows, B, {**MORE, **check_buildings.STREETS}).values() for l in s.values() for b in l}
    whole = {r['id']: r['whole'] for r in rows}
    for i in ids:
        if whole.get(i, i) not in side: raise SystemExit(f'{i} does not face one of these streets')
        out.append(side[whole.get(i, i)])
    return out


ORANGE, PALE, INK = '#f6b26b', '#fbf8f0', '#1d262b'
def facts():
    """Per building what cards.json says, in words, and which are modelled by hand."""
    d = json.loads((ROOT / 'public/data/cards.json').read_text()); built = {}
    for f in (ROOT / 'public/data/c').glob('*.json'):
        for q in json.loads(f.read_text())['buildings']: built[q['id']] = q['l']
    made = set(json.loads(subprocess.run(['node', str(ROOT / 'tools/osm/gameview.mjs')], capture_output=True, text=True, check=True).stdout)['modelled'])
    def of(b):
        s, n, use, how, sure, year, dated = d['c'][b['ids'][0]][:7]; floors = sorted({built[i] for i in b['ids']})
        return dict(id=b['whole'], a=f'{d["s"][s]} {n}'.strip() if s >= 0 else '', use=USES[use - 1], how=how, floors=str(floors[0]) if len(floors) == 1 else f'{floors[0]} to {floors[-1]}',
                    sure=sure, year=str(year), dated=dated, made=int(any(i in made for i in b['ids'])))
    return of
def tile(im, f):
    """The picture with its label: address, map id, use and floors; orange with question marks where the game guesses."""
    w = max(im.width, 168); t = Image.new('RGB', (w, im.height + LABEL), PALE); t.paste('#dfe7ea', (0, 0, w, im.height)); t.paste(im, ((w - im.width) // 2, 0))
    d = ImageDraw.Draw(t); guess = not f['made'] and not (f['how'] and f['sure'])
    d.rectangle((0, im.height, w - 3, im.height + LABEL), fill=ORANGE if guess else PALE)
    size = 19
    while size > 11 and d.textlength(f['a'] or 'no address', font=font(size, True)) > w - 14: size -= 1
    d.text((7, im.height + 5), f['a'] or 'no address', fill=INK, font=font(size, True)); d.text((7, im.height + 29), f['id'], fill=INK, font=font(14))
    what = 'made by hand' if f['made'] else f'{f["use"]}{"" if f["how"] else "?"}, {f["floors"]}{"" if f["sure"] else "?"} floor{"s" * (f["floors"] != "1")}'
    d.text((7, im.height + 49), what, fill=INK, font=font(15)); return t
def crossing(name, high):
    t = Image.new('RGB', (44, high), '#5b6468'); n = Image.new('RGB', (high - 20, 30), '#5b6468')
    ImageDraw.Draw(n).text((0, 2), name, fill='#fff', font=font(21, True)); t.paste(n.rotate(90, expand=True), (7, 10)); return t
def join(street, sides, folder):
    """Long pictures of at most WIDE pixels, and what is where in them: docs/streets/<street>.js."""
    of, slug, out = facts(), re.sub(r'\W+', '-', street.lower()), dict(name=street, sides={})
    DOCS.mkdir(parents=True, exist_ok=True)
    for f in DOCS.glob(f'{slug}-*.jpg'): f.unlink()
    for side, some in sides.items():
        strips, row, x, seen, places = [], [], 0, set(), []
        def close():
            nonlocal row, x
            s = Image.new('RGB', (x, TALL + FOOT + LABEL), PALE)
            for at, im in row: s.paste(im, (at, 0))
            name = f'{slug}-{side}-{len(strips) + 1}.jpg'; s.save(DOCS / name, quality=80, optimize=True, progressive=True); strips.append([name, x]); row, x = [], 0
        def put(im):
            nonlocal x
            if x and x + im.width > WIDE: close()
            row.append((x, im)); x += im.width; return len(strips), x - im.width, im.width
        for n, b in enumerate(some):
            new = [c for c in b['cross'] if c not in seen]; seen |= set(new)
            for c in new if n else new[-1:]: put(crossing(c, TALL + FOOT + LABEL))
            f = of(b); places.append([*put(tile(Image.open(folder / side / f'{b["whole"]}.jpg'), f)), f])
        close(); out['sides'][side] = dict(strips=strips, places=places)
    (DOCS / f'{slug}.js').write_text('STREETS.push(' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ');\n')
    print(street, {s: len(o['places']) for s, o in out['sides'].items()}, f'{sum(f.stat().st_size for f in DOCS.glob(slug + "-*.jpg")) / 1e6:.1f} MB')


if __name__ == '__main__':
    arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    if '--sheet' in sys.argv:
        name = arg('--sheet'); ids = sys.argv[sys.argv.index('--sheet') + 2:]; todo = described(ids); year = os.environ.get('YEAR')
        files = [SHOTS / name / f'{b["whole"]}.jpg' for b in todo]; shoot(list(zip(files, todo)), year)
        ims = [Image.open(f) for f in files]; rows_, x = [[]], 0
        for im, b in zip(ims, todo):
            if x + im.width > 1900 and rows_[-1]: rows_.append([]); x = 0
            rows_[-1].append((x, im, b)); x += im.width + 10
        sheet = Image.new('RGB', (max(r[-1][0] + r[-1][1].width for r in rows_), len(rows_) * (TALL + FOOT + 24)), '#fff'); d = ImageDraw.Draw(sheet)
        for j, r in enumerate(rows_):
            for x, im, b in r: sheet.paste(im, (x, j * (TALL + FOOT + 24))); d.text((x + 4, (j + 1) * (TALL + FOOT + 24) - 20), b['whole'], fill='#222', font=font(15))
        sheet.save(SHOTS / f'{name}.jpg', quality=88); print(SHOTS / f'{name}.jpg')
    if '--street' in sys.argv:
        import buildings, cards, check_buildings
        street = arg('--street'); k, n = map(int, arg('--part', '1/1').split('/'))
        sides = cards.along(buildings.read(), check_buildings.built(), {street: check_buildings.STREETS[street]})[street]
        folder = SHOTS / street; todo = [(folder / s / f'{b["whole"]}.jpg', b) for s, l in sides.items() for b in l]
        if '--join' not in sys.argv: shoot(todo[len(todo) * (k - 1) // n:len(todo) * k // n])
        if k == n: join(street, sides, folder)
