"""Screenshots of fixed views, for looking at. Writes tools/out/<name>.jpg and a contact sheet.

    python3 tools/shots.py                 # all views, desktop shape
    python3 tools/shots.py --mobile        # phone shape (390 x 780)
    python3 tools/shots.py kbtu hotel      # only these views

Each line printed is: view, draw calls, triangles. Add a view here whenever you add a place.
A view is JavaScript run in the page: move the player with G.go({sx, sz, yaw}), set G.p.pitch,
change light with G.setTod(0 morning, 1 afternoon, 2 golden hour, 3 night).
"""
import json, sys
from harness import game, OUT

DAY = "G.setTod(1, true); G.winter = false; G.wint = 0; G.applyLight();"
PLACE = lambda i, more='': f"G.go(LANDMARKS.find(l => l.id == '{i}')); {more}"
VIEWS = {
    'start':        DAY + PLACE('kbtu'),
    'old_square':   "G.go({sx:-10, sz:-330, yaw:0}); G.p.pitch = .1",
    'tole_bi':      "G.go({sx:-230, sz:-66, yaw:1.62})",
    'panfilov_st':  "G.go({sx:180, sz:300, yaw:.1})",
    'opera':        PLACE('opera', 'G.p.pitch = .08'),
    'abylai_khan':  "G.go({sx:-176, sz:380, yaw:.1})",
    'cathedral':    PLACE('cathedral', 'G.p.pitch = .1'),
    'mosque':       PLACE('mosque'),
    'arasan':       PLACE('arasan'),
    'academy':      PLACE('academy'),
    'dostyk':       "G.go({sx:1066, sz:700, yaw:.1})",
    'hotel':        PLACE('hotel', 'G.p.pitch = .35'),
    'abay_ave':     "G.go({sx:600, sz:1470, yaw:-1.5})",
    'akimat':       PLACE('akimat'),
    'museum':       PLACE('museum'),
    'auezov':       PLACE('auezov'),
    'gondola_lower':PLACE('gondola', 'adv(40)'),
    'gondola_ride': "const c = cabins.reduce((a, c) => Math.abs(c.o.w - 700) < Math.abs(a.o.w - 700) ? c : a); G.go({sx: c.o.x, sz: c.o.z, yaw: -2.2}); G.p.y = c.o.y - H(c.o.x, c.o.z) - 3; G.high = 1",
    'koktobe_park': PLACE('koktobe'),
    'koktobe_view': PLACE('koktobe', 'G.p.yaw = -2.0; G.p.pitch = -.1'),
    'tram_stop':    "const s = stops.filter(s => s.path.line == 'tram')[2]; G.go({sx: s.sx, sz: s.sz, yaw: s.yaw + 2.6})",
    'night_street': "G.setTod(3, true); G.go({sx:-230, sz:-66, yaw:1.62})",
    'winter':       "G.setTod(0, true); G.winter = true; G.wint = 1; G.applyLight(); G.go({sx:180, sz:300, yaw:.1})",
    'winter_track': "G.setTod(1, true); G.winter = true; G.wint = 1; G.applyLight(); G.go({sx:577, sz:100, yaw:.2}); G.p.pitch = -.25",
}

args = [a for a in sys.argv[1:] if not a.startswith('--')]
mobile = '--mobile' in sys.argv
OUT.mkdir(exist_ok=True)
names = args or list(VIEWS)
size = dict(width=390, height=780, mobile=True) if mobile else {}
with game(**size) as page:
    for n in names:
        info = page.evaluate("async () => {" + VIEWS[n] + "; await G.settle(); adv(n0); await G.settle(); draw(); return G.renderer.info.render}".replace('n0', '1' if n == 'gondola_ride' else '5'))
        page.wait_for_timeout(250)
        page.evaluate('G.render()')
        page.screenshot(path=str(OUT / f'{n}.jpg'), type='jpeg', quality=85)
        print(f"{n:16} {info['calls']:5} calls {info['triangles']:8} triangles", flush=True)
    page.evaluate(DAY)
try:
    from PIL import Image
    ims = [Image.open(OUT / f'{n}.jpg') for n in names]
    w, h = (195, 390) if mobile else (500, 300); cols = 6 if mobile else 3
    sheet = Image.new('RGB', (w * min(cols, len(ims)), h * -(-len(ims) // cols)))
    for i, im in enumerate(ims): sheet.paste(im.resize((w, h)), (i % cols * w, i // cols * h))
    sheet.save(OUT / 'sheet.jpg', quality=85)
    print('contact sheet:', OUT / 'sheet.jpg')
except ImportError:
    pass
