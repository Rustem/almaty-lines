"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: rides, gondola, timetable, traffic, eras

It drives the real game through its own controls (walk key, HUD buttons) wherever it can, so a
passing run means a player can do these things, not only that the functions exist.
"""
import subprocess, sys
from harness import HELPERS, game, open_game

FAILED = []
def check(ok, what, detail=''):
    print(('  ok   ' if ok else '  FAIL ') + what + (f'  [{detail}]' if detail != '' else ''), flush=True)
    if not ok: FAILED.append(what)


def rides(page):
    """Board each kind of vehicle on foot, roam the cabin, sit, ask for a stop, step off."""
    for kind in ('tram', 'trolley', 'bus'):
        print(kind)
        r = page.evaluate("""k => { const s = stops.filter(s => s.path.line == k)[2]; let v;
          for (let i = 0; i < 9000; i++) { Object.assign(G.p, {x: s.sx, z: s.sz, mx: 0, mz: 0}); G.step(.04);
            v = fleet.find(v => v.path === s.path && v.next === s && v.door > .9); if (v) break; }
          if (!v) return null; const q = v.local(-3.4, v.g.userData.doorZ[1]);
          Object.assign(G.p, {x: q.x, z: q.z, yaw: v.yaw + Math.PI / 2, pitch: 0}); adv(1, .04); window.V = v; return v.door; }""", kind)
        check(r is not None, 'a vehicle arrives at the stop and opens its doors')
        if r is None: continue
        r = page.evaluate("""() => { key('KeyW', 1); let i = 0; while (!G.ride && i < 120) { G.step(.04); i++; } adv(12, .04); key('KeyW', 0);
          return !!G.ride && G.ride.v === V; }""")
        check(r, 'walking at the open door puts the player on board')
        r = page.evaluate("""() => { const r = G.ride; let lo = 9, hi = -9; while (V.door > .05) G.step(.04);
          for (let i = 0; i < 3000 && G.ride; i++) { if (i % 40 == 0) r.yaw = (i / 40 * 2.4) % 6.28 - 3.14; if (i % 400 < 200) r.yaw = i % 800 < 400 ? 0 : Math.PI;
            key('KeyW', 1); V.dwell = 0; if (V.door > .3) V.doorT = 0; G.step(.04); if (!G.ride) break; lo = Math.min(lo, r.lx); hi = Math.max(hi, r.lx); }
          key('KeyW', 0); return [!!G.ride, lo, hi]; }""")
        check(r[0] and r[1] >= -.99 and r[2] <= .99, 'the player cannot walk through the walls while the doors are shut', f'{r[1]:.2f}..{r[2]:.2f}')
        r = page.evaluate("""() => { const r = G.ride; Object.assign(r, {lx: -.15, lz: 0, mx: 0, mz: 0}); adv(3, .04); G.hud();
          if (document.getElementById('a3').hidden) { r.lz = -1.5; adv(1, .04); G.hud(); }
          tap('a3'); adv(30, .04); const m = r.mode; tap('a3'); adv(5, .04); return [m, r.mode]; }""")
        check(r == ['seat', 'walk'], 'sit down and stand up', r)
        r = page.evaluate("""() => { V.req = null; let i = 0; while ((V.dwell > 0 || V.path.ahead(V.s, V.next.s) < 60 || V.v < 4) && i < 4000) { G.step(.04); i++; }
          G.hud(); const label = document.getElementById('a0').textContent; tap('a0');
          i = 0; while (G.ride && V.door < .9 && i < 1500) { G.step(.04); i++; } const between = V.extra, r = G.ride;
          Object.assign(r, {lz: V.g.userData.doorZ[1], lx: -.2, yaw: -Math.PI / 2}); key('KeyW', 1); let j = 0; while (G.ride && j < 200) { G.step(.04); j++; }
          adv(20, .04); key('KeyW', 0); return {label, between, off: !G.ride, y: G.p.y}; }""")
        check(r['label'] == 'Stop here' and r['between'], '"Stop here" makes the driver stop between stops', r['label'])
        check(r['off'] and r['y'] < .3, 'the player walks out through the door onto the ground')
    r = page.evaluate("""() => { const t = paths.find(p => p.line == 'trolley'), n = t.stops.length,
        i = t.stops.findIndex((a, i) => t.ahead(a.s, t.stops[(i + 1) % n].s) > 260 && !t.gates.some(g => t.ahead(a.s + 110, g.s) < 130)),
        q = t.stops[i].s + 170, a = t.at(q), d = t.dir(q), k = t.kerb(q) + .8;
      Object.assign(G.p, {x: a.x - Math.cos(d) * k, z: a.z + Math.sin(d) * k, mx: 0, mz: 0, yaw: d - Math.PI / 2});
      for (let i = 0; i < 6000; i++) { G.step(.04); G.hud(); const b = document.getElementById('a0');
        if (!b.hidden && b.textContent.startsWith('Wave')) { tap('a0'); let j = 0; while (j < 900 && !fleet.some(v => v.extra && v.door > .9)) { G.step(.04); j++; } return j * .04; } }
      return -1; }""")
    check(0 <= r < 36, 'waving down a passing vehicle stops it for the player', f'{r:.0f} s')
    r = page.evaluate("() => { tap('a1'); adv(30, .04); const a = G.ride && G.ride.drive; tap('a1'); adv(30, .04); return [a, G.ride && G.ride.drive]; }")
    check(r == [True, False], 'take the cab, then hand it back', r)


def gondola(page):
    """Ride up Kok-Tobe, walk the hilltop, ride back down."""
    r = page.evaluate("""() => { let lo = 99; for (let w = 0; w <= KT.L; w++) for (const e of [-3.8, 0, 3.8]) {
        const x = KT.A[0] + KT.d[0] * w + KT.r[0] * e, z = KT.A[1] + KT.d[1] * w + KT.r[1] * e; lo = Math.min(lo, cableY(w) - KT.HANG - (H(x, z) + .14)); } return lo; }""")
    check(r >= 0, 'cabins clear the ground along the whole line', f'{r:.2f} m')
    r = page.evaluate("""() => { G.go(LANDMARKS.find(l => l.id == 'gondola')); adv(4); const p = G.p; let n = 0; key('KeyW', 1);
      while (!G.gon && n < 1200) { const c = cabins.filter(c => c.o.end == 'A' && c.open > .8).sort((a, b) => Math.hypot(a.o.x - p.x, a.o.z - p.z) - Math.hypot(b.o.x - p.x, b.o.z - p.z))[0];
        if (c) p.yaw = Math.atan2(c.o.x - p.x, c.o.z - p.z); G.step(.05); n++; } key('KeyW', 0); return !!G.gon; }""")
    check(r, 'walking into an open cabin at the lower station boards it')
    r = page.evaluate("""() => { let n = 0; while (G.gon.c.o.end != 'B' && n < 6000) { G.step(.05); n++; } adv(60); G.hud();
      const label = document.getElementById('a0').textContent; tap('a0'); adv(10); return {secs: n * .05, label, top: G.p.top, y: G.p.y}; }""")
    check(r['label'] == 'Step out' and r['top'], 'the cabin reaches the top and the player steps out', f"{r['secs']:.0f} s ride")
    r = page.evaluate("""() => { let bad = 0; Object.assign(G.p, {x: KT.cx - 8, z: KT.cz - 6}); key('KeyW', 1);
      for (let i = 0; i < 4000; i++) { if (i % 60 == 0) G.p.yaw = i * .7; G.step(.05); if (G.gon) { G.gon = null; Object.assign(G.p, {x: KT.cx - 8, z: KT.cz - 6, y: KT.TOP}); }
        if (Math.abs(G.p.y - KT.TOP) > .6) bad++; } key('KeyW', 0); return bad; }""")
    check(r == 0, 'the player cannot walk off the hilltop')
    r = page.evaluate("""() => { const p = G.p; let n = 0; while (!G.gon && n < 2000) { const c = cabins.find(c => c.o.end == 'B' && c.open > .8); if (c) { p.x = c.o.x + .4; p.z = c.o.z; } G.step(.05); n++; }
      n = 0; while (G.gon && G.gon.c.o.end != 'A' && n < 6000) { G.step(.05); n++; } adv(40); tap('a0'); adv(5); return {top: G.p.top, y: G.p.y}; }""")
    check(r['top'] is False and r['y'] < .3, 'ride back down and step out in the city')


def timetable(page):
    """The times on the stop boards must match when vehicles really arrive."""
    for kind, n in (('tram', 2), ('trolley', 6), ('bus', 4)):
        r = page.evaluate("""([k, n]) => { const s = stops.filter(s => s.path.line == k)[n];
          Object.assign(G.p, {x: s.sx, z: s.sz, mx: 0, mz: 0, top: false}); adv(12);
          const shown = !document.getElementById('tt').hidden, a = arrivals(s), t0 = G.time; let w = 0;
          while (!fleet.some(v => v.next === s && v.dwell > 8) && w < 12000) { G.time += .05; for (const v of fleet) v.update(.05, G); updateCars(.05, G); w++; }
          return {shown, n: a.length, predicted: a[0], actual: G.time - t0}; }""", [kind, n])
        check(r['shown'] and r['n'] >= 2, f'{kind}: the timetable card shows at the stop')
        check(abs(r['predicted'] - r['actual']) < max(25, .2 * r['actual']), f'{kind}: predicted arrival is close to the real one', f"{r['predicted']:.0f} s vs {r['actual']:.0f} s")


def traffic(page):
    """Nothing may get stuck: ten minutes of traffic with no vehicle standing still for long."""
    r = page.evaluate("""() => { Object.assign(G.p, {x: -40, z: -99, top: false}); const still = fleet.map(() => 0), worst = fleet.map(() => 0), moved = fleet.map(() => 0);
      for (let i = 0; i < 12000; i++) { G.time += .05; fleet.forEach((v, j) => { const a = v.s; v.update(.05, G); const d = v.path.ahead(a, v.s);
        moved[j] += d < 50 ? d : 0; still[j] = d < .001 ? still[j] + .05 : 0; worst[j] = Math.max(worst[j], still[j]); }); updateCars(.05, G); }
      return {worst: Math.max(...worst), least: Math.min(...moved), cars: cars.filter(c => c.v < .1).length / cars.length}; }""")
    check(r['worst'] < 25, 'no tram, trolleybus or bus stands still for long', f"longest {r['worst']:.0f} s")
    check(r['least'] > 1500, 'every vehicle keeps making progress', f"slowest covered {r['least']:.0f} m")
    check(r['cars'] < .4, 'cars are not gridlocked', f"{r['cars'] * 100:.0f}% stopped")


def eras(page):
    """The city in 2000 and in 1990-95: names, buildings, cars, kiosks, choosing a period, the first cable car."""
    look = """() => ({
        name: map.names.filter(n => /Комсомольская|Толе би/i.test(n[1])).map(n => n[2])[0], furm: map.names.filter(n => /Фурманова|Назарбаева/.test(n[1])).map(n => n[2])[0],
        cars: cars.length, kiosks: kiosks().length, plates: plates().length, places: LANDMARKS.map(l => l.id), cabins: cabins.length, year: document.getElementById('era').textContent })"""
    # is there a wall within 15 m, going east or south
    hit = """async ([x, z]) => { G.go({sx: x, sz: z, yaw: 0}); await G.settle();
      for (let d = -15; d < 15; d += .5) for (const p of [{x: x + d, z}, {x, z: z + d}]) if (W.city.pushOut(p, .5)) return true; return false; }"""
    tower, mosque = [-2215, 2086], [801, -1396]
    # a point at a wall, or the middle of a narrow building
    old = {'TsUM': [-189, -722], 'GUM': [367, -1258], 'Universam': [314, -759], 'the oil institute': [-868, 2499], 'Panfilov 98': [169, -142]}
    missing = lambda p: [n for n, at in old.items() if not p.evaluate(hit, at)]
    now = page.evaluate(look)
    check(now['name'] == 'Tole Bi Street' and now['kiosks'] == 0 and now['plates'] == 0 and now['cabins'] == 34, 'the city of today is left alone', now['name'])
    check(page.evaluate(hit, tower) and page.evaluate(hit, mosque), 'today the towers on Al-Farabi and the mosque stand')
    m = missing(page); check(not m, 'today TsUM and the other old shops and offices stand', m)
    b, url = page.context.browser, page.url
    p = open_game(b, url + '&year=2000')
    y = p.evaluate(look)
    check(y['name'] == 'Tole Bi Street' and y['furm'] == 'Furmanov Street', '2000: Tole Bi has its new name, Furmanov Street still the old one', y['furm'])
    check(y['cars'] < now['cars'] and y['cabins'] == 2 and 'mosque' in y['places'], '2000: fewer cars, the old cable car, the new mosque', y['cars'])
    check(not p.evaluate(hit, tower), '2000: the towers of 2008 are gone, and nothing invisible is left to bump into')
    m = missing(p); check(not m, '2000: TsUM and the other old shops and offices stand', m)
    p.close()
    p = open_game(b, url + '&year=1992')
    z = p.evaluate(look)
    check(z['name'] == 'Komsomolskaya Street' and z['year'] == '1990–95', '1990-95: Komsomolskaya Street, and the period shows on the button', z['name'])
    check(z['cars'] < y['cars'] and z['kiosks'] > y['kiosks'] > 0 and z['plates'] > 50, '1990-95: fewer cars still, more kiosks, name plates at corners', f"{z['cars']} cars, {z['kiosks']} kiosks")
    m = missing(p); check(not m, '1990-95: TsUM and the other old shops and offices stand', m)
    r = p.evaluate("""() => { const s = stops.find(s => s.name == 'Komsomolskaya'); G.go({sx: s.sx, sz: s.sz, yaw: 1}); adv(2); return [!!s, G.p.x, G.p.z]; }""")
    check(r[0], 'stops carry the names of the time')
    p.evaluate("tap('era')")
    check(p.evaluate("!document.getElementById('eras').hidden && document.querySelector('#erab button').offsetHeight >= 44"), 'the button in the game opens the choice, with thumb-sized buttons')
    with p.expect_navigation(timeout=90000): p.evaluate("""() => document.querySelector('#erab [data-year="2026"]').click()""")
    check('year=' not in p.url and 'test' in p.url, 'choosing Now reloads the page without a year, keeping the rest of the address', p.url.split('/')[-1])
    p.wait_for_function('window.G && G.ready', timeout=60000)
    q = p.evaluate('() => [G.p.x, G.p.z, map.names.some(n => n[2] == "Komsomolskaya Street")]')
    check(abs(q[0] - r[1]) < 1.5 and abs(q[1] - r[2]) < 1.5 and not q[2], 'the player stands on the same spot in the other year')
    with p.expect_navigation(timeout=90000): p.evaluate("""() => document.querySelector('#when [data-year="1992"]').click()""")
    check('year=1992' in p.url, 'the title screen offers the same choice')
    p.wait_for_function('window.G && G.ready && location.search.includes("1992")', timeout=60000)
    size, top = p.viewport_size, {}
    for w, h in [(640, 360), (667, 375), (740, 360), (844, 390), (390, 844)]:
        p.set_viewport_size({'width': w, 'height': h})
        top[f'{w}x{h}'] = p.evaluate("Math.round(document.querySelector('h1').getBoundingClientRect().top)")
    check(min(top.values()) >= 0, 'the whole title fits on phones, upright and sideways', top)
    p.evaluate(HELPERS + "G.start(); document.getElementById('title').hidden = true; adv(4)")
    p.set_viewport_size({'width': 667, 'height': 375})
    p.evaluate("document.getElementById('toast').classList.add('on')"); p.wait_for_timeout(700)
    r = p.evaluate('''() => { const t = document.getElementById('toast').getBoundingClientRect();
      return ['plate', 'tod', 'snow', 'snd', 'era', 'mini'].filter(i => { const b = document.getElementById(i).getBoundingClientRect(); return b.left < t.right && b.right > t.left && b.top < t.bottom && b.bottom > t.top; }); }''')
    check(not r, 'on a phone held sideways a message covers neither the street sign nor the buttons', r)
    p.evaluate("tap('era')"); p.wait_for_timeout(700)
    check(p.evaluate("getComputedStyle(document.getElementById('toast')).opacity") == '0', 'messages stay away while the period is being chosen')
    p.evaluate("tap('era')"); p.set_viewport_size(size)
    check('mosque' not in z['places'] and not p.evaluate(hit, mosque), '1990-95: the mosque of 1999 does not stand yet')
    r = p.evaluate("""async () => { const q = [...kiosks()].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0]; G.go({sx: q[0] + Math.sin(q[2]) * 4, sz: q[1] + Math.cos(q[2]) * 4, yaw: q[2] + Math.PI}); await G.settle();
      key('KeyW', 1); adv(60, .05); key('KeyW', 0); return Math.hypot(G.p.x - q[0], G.p.z - q[1]); }""")
    check(1 < r < 3, 'a kiosk stops the player at its counter', f'{r:.1f} m from the middle')
    r = p.evaluate("""() => { let lo = 99; for (let w = 0; w <= KT.L; w++) for (const e of [-3.3, 3.3]) lo = Math.min(lo, cableY(w) - KT.HANG - .1 - H(KT.A[0] + KT.d[0] * w + KT.r[0] * e, KT.A[1] + KT.d[1] * w + KT.r[1] * e)); return lo; }""")
    check(r > 0, 'the two big cabins clear the ground along the whole line', f'{r:.2f} m')
    r = p.evaluate("""async () => { G.go(LANDMARKS.find(l => l.id == 'gondola')); await G.settle(); adv(4); const p = G.p; let n = 0; key('KeyW', 1);
      while (!G.gon && n < 14000) { const c = cabins.find(c => c.o.end == 'A' && c.open > .8);
        if (!c) { key('KeyW', 0); } else { key('KeyW', 1); p.yaw = Math.atan2(c.o.x - p.x, c.o.z - p.z); } G.step(.05); n++; } key('KeyW', 0);
      if (!G.gon) return [0, p.x, p.z, p.y]; const t0 = n; n = 0; while (G.gon.c.o.end != 'B' && n < 12000) { G.step(.05); n++; } adv(60); G.hud();
      const label = document.getElementById('a0').textContent; tap('a0'); adv(20); return [1, n * .05, label, p.top, p.y - KT.TOP]; }""")
    check(r[0] and r[2] == 'Step out' and r[3] and abs(r[4]) < .1, 'walk up the steps into the old cable car, ride to the top, step out', r)


SECTIONS = {'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic, 'eras': eras}
if len(sys.argv) != 2:      # several sections: one process each, side by side
    names = sys.argv[1:] or list(SECTIONS)
    runs = [subprocess.Popen([sys.executable, __file__, n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for n in names]
    for r in runs: print(r.communicate()[0], flush=True)
    bad = [n for n, r in zip(names, runs) if r.returncode]
    print('SECTIONS FAILED: ' + ', '.join(bad) if bad else 'ALL SECTIONS PASSED')
    sys.exit(1 if bad else 0)
for name in sys.argv[1:]:
    print('\n== ' + name)
    with game() as page:      # a fresh game for each section
        SECTIONS[name](page)
print('\n' + (f'{len(FAILED)} FAILED: ' + '; '.join(FAILED) if FAILED else 'all passed'))
sys.exit(1 if FAILED else 0)
