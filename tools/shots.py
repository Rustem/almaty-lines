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
VIEWS = {
    'start':        DAY + "G.go({sx:-43, sz:-267, yaw:3.24}); G.p.pitch = .14",
    'kbtu':         "G.go({sx:-50, sz:-254, yaw:Math.PI}); G.p.pitch = .13",
    'kbtu_corner':  "G.go({sx:-8, sz:-289, yaw:-2.35}); G.p.pitch = .2",
    'spire_house':  "G.go({sx:-12, sz:-291, yaw:1.25}); G.p.pitch = .32",
    'golden_square':"G.go({sx:187, sz:40, yaw:.12})",
    'dostyk':       "G.go({sx:488, sz:230, yaw:.3})",
    'vesnovka':     "G.go({sx:-706, sz:260, yaw:-.25})",
    'bukhar_zhyrau':"G.go({sx:-690, sz:650, yaw:1.57})",
    'cathedral':    "G.go({sx:420, sz:-440, yaw:3.5})",
    'opera':        "G.go({sx:-50, sz:-4, yaw:0}); G.p.pitch = .1",
    'hotel':        "G.go({sx:512, sz:408, yaw:2.5}); G.p.pitch = .62",
    'abay_dostyk':  "G.go({sx:513, sz:436, yaw:.42}); G.p.pitch = .14",
    'gondola_lower':"G.go({sx:536, sz:542, yaw:.75}); G.p.pitch = .1; adv(40)",
    'koktobe_park': "G.go(LANDMARKS.find(l => l.id == 'koktobe')); G.p.x = 1016; G.p.z = 1062; G.p.yaw = -2.55; G.p.pitch = .1",
    'koktobe_view': "G.go(LANDMARKS.find(l => l.id == 'koktobe')); G.p.x = 909; G.p.z = 1022; G.p.yaw = -2.3; G.p.pitch = -.1",
    'tram_stop':    "const s = stops.find(s => s.path.line == 'tram' && s.name.startsWith('KBTU')); Object.assign(G.p, {x: s.x + s.rx * 3, z: s.z + s.rz * 3, yaw: Math.atan2(s.rx, s.rz), pitch: .02, top: false, y: .14, vy: 0}); adv(12)",
    'night_hotel':  "G.setTod(3, true); G.go({sx:512, sz:408, yaw:2.5}); G.p.pitch = .62",
    'night_street': "G.go({sx:-88, sz:-140, yaw:.2})",
    'winter':       "G.setTod(0, true); G.winter = true; G.wint = 1; G.applyLight(); G.go({sx:187, sz:40, yaw:.12})",
}

args = [a for a in sys.argv[1:] if not a.startswith('--')]
mobile = '--mobile' in sys.argv
OUT.mkdir(exist_ok=True)
names = args or list(VIEWS)
size = dict(width=390, height=780, mobile=True) if mobile else {}
with game(**size) as page:
    for n in names:
        info = page.evaluate("()=>{" + VIEWS[n] + "; adv(2); draw(); return G.renderer.info.render}")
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
