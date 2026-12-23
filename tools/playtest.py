"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: transit, clearance, rides, gondola, timetable, traffic

It drives the real game through its own controls (walk key, HUD buttons) wherever it can, so a
passing run means a player can do these things, not only that the functions exist.
"""
import subprocess, sys
import harness
from harness import game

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
          if (!v) return null; let q;   // a car may still be passing beside a tram: wait for a gap, as one would
          for (let i = 0; i < 100; i++) { q = v.local(-3.4, v.g.userData.doorZ[1]); if (!cars.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 4.5)) break; G.step(.04); }
          Object.assign(G.p, {x: q.x, z: q.z, yaw: v.yaw + Math.PI / 2, pitch: 0}); adv(1, .04); window.V = v; return v.door; }""", kind)
        check(r is not None, 'a vehicle arrives at the stop and opens its doors')
        if r is None: continue
        r = page.evaluate("""() => { key('KeyW', 1); let i = 0; while (!G.ride && i < 120) { G.step(.04); i++; } adv(12, .04); key('KeyW', 0);
          return !!G.ride && G.ride.v === V; }""")
        check(r, 'walking at the open door puts the player on board')
        r = page.evaluate("""() => { const r = G.ride; let lo = 9, hi = -9; while (V.door > .05) G.step(.04);
          for (let i = 0; i < 3000 && G.ride; i++) { if (i % 40 == 0) r.yaw = (i / 40 * 2.4) % 6.28 - 3.14; if (i % 400 < 200) r.yaw = i % 800 < 400 ? 0 : Math.PI;
            key('KeyW', 1); V.dwell = 0; if (V.door > .3) V.doorT = 0; G.step(.04); if (!G.ride) break; lo = Math.min(lo, r.lx); hi = Math.max(hi, r.lx); }
          key('KeyW', 0); return [!!G.ride, lo, hi, V.S.hw - .26]; }""")
        check(r[0] and r[1] >= -r[3] and r[2] <= r[3], 'the player cannot walk through the walls while the doors are shut', f'{r[1]:.2f}..{r[2]:.2f}')
        r = page.evaluate("""() => { const r = G.ride; for (const z of [0, -1.5, -3, 1.5, 3]) { Object.assign(r, {lx: -.15, lz: z, mx: 0, mz: 0}); adv(3, .04); G.hud();
            if (!document.getElementById('a3').hidden) break; }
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


def transit(page):
    """The right lines and vehicles for each year; the joint of the long tram; cars waiting behind an open tram."""
    near = "(p, x, z) => Math.min(...p.p.map(q => Math.hypot(q[0] - x, q[1] - z)))"
    r = page.evaluate("""() => { const near = %s, t = paths.filter(p => p.line == 'tram');
      const [a, b] = ['4', '6'].map(n => t.find(p => p.S.no == n));
      return {nos: t.map(p => p.S.no), kbtu: Math.min(...t.map(p => near(p, 0, -90))), east: near(a, 0, 1067), kun: near(a, 577, 100), mak: near(b, -600, -843), bai: near(b, -1398, 400),
        types: [...new Set(fleet.map(v => v.kind + ':' + v.g.userData.type))].sort(), lines: paths.map(p => p.line + p.S.no).join(' ')}; }""" % near)
    check(r['nos'] == ['4', '6'], 'today trams 4 and 6 run', r['lines'])
    check(r['kbtu'] > 400, 'no tram on Tole Bi past KBTU', f"nearest track {r['kbtu']:.0f} m")
    check(max(r['east'], r['kun'], r['mak'], r['bai']) < 4, 'they follow Shevchenko, Kunaev, Makatayev and Baitursynov')
    check(r['types'] == ['bus:low', 'tram:kt4', 'trolley:low'], 'today: articulated tram, low-floor trolleybus and bus', r['types'])
    r = page.evaluate("""() => { const p = paths.find(p => p.line == 'tram'); let top = 0;     // a tram in the sharpest place of its line
      const v = fleet.find(v => v.path === p), turn = s => { v.s = s; v.place(); return Math.abs(Math.atan2(Math.sin(v.yaws[0] - v.yaws[1]), Math.cos(v.yaws[0] - v.yaws[1]))); };
      let at = 0; for (let s = 0; s < p.len; s += 5) { const b = turn(s); if (b > top) { top = b; at = s; } } turn(at);
      v.v = 0; v.dwell = 1e4; v.hold = 0; G.boardV(v); const r = G.ride; Object.assign(r, {lx: -.15, lz: 1.9, yaw: Math.PI, mx: 0, mz: 0, ease: 0}); adv(5, .04);
      let jump = 0, c = G.cam.position.clone(), n = 0; key('KeyW', 1);
      while (r.lz > -1.9 && n < 200 && G.ride) { G.step(.04); jump = Math.max(jump, c.distanceTo(G.cam.position)); c.copy(G.cam.position); n++; }
      key('KeyW', 0); let err = 0; for (const [x, z] of [[-.8, 3], [.8, -3], [.5, 6], [-.5, -6]]) { const q = v.local(x, z), [a, b] = v.toLocal(q.x, q.z); err = Math.max(err, Math.hypot(a - x, b - z)); }
      const done = !!G.ride && r.lz <= -1.9; tap('a0'); v.dwell = 1; return {bend: top * 57.3, done, jump, err}; }""")
    check(r['bend'] > 12, 'the tram bends in curves', f"{r['bend']:.0f} degrees")
    check(r['done'] and r['jump'] < .2, 'the player walks through the joint while it is bent', f"largest step {r['jump']:.2f} m")
    check(r['err'] < .01, 'places inside a bent tram convert there and back')
    r = page.evaluate("""() => { let seen = 0, wrong = 0; for (let i = 0; i < 9000; i++) { if (i % 1500 == 0) { const s = stops.filter(s => s.path.line == 'tram')[3 + i / 300]; Object.assign(G.p, {x: s.sx, z: s.sz, top: false}); }
        G.time += .05; for (const v of fleet) v.update(.05, G); updateCars(.05, G);
        for (const v of fleet) if (v.kind == 'tram' && v.door > .95 && Math.hypot(v.x - G.p.x, v.z - G.p.z) < 200) for (const c of cars) { if (!c.on || Math.cos(c.yaw - v.yaw) < .7) continue;
          const [a, b] = v.toLocal(c.x, c.z), d = -v.S.L / 2 - b; if (a > -1 || a < -10 || d < 2 || d > 12) continue; seen++; if (c.v > Math.sqrt(5 * Math.max(0, d - 3)) + 1.5) wrong++; } }
      return [seen, wrong]; }""")
    check(r[0] > 0 and r[1] < .1 * r[0], 'cars wait behind a tram with open doors', f'{r[1]} of {r[0]} moments too fast')
    snowy_track(page)
    for year, want in ((2000, ['bus:liaz', 'tram:kt4', 'tram:rvz', 'trolley:ziu']), (1992, ['bus:liaz', 'tram:rvz', 'trolley:ziu'])):
        page.goto(page.url.split('?')[0] + f'?test&year={year}')
        page.wait_for_function('window.G && G.ready', timeout=180000)
        r = page.evaluate("""() => ({types: [...new Set(fleet.map(v => v.kind + ':' + v.g.userData.type))].sort(), trams: paths.filter(p => p.line == 'tram').map(p => p.S.no).join(' '),
          seats: Math.min(...fleet.map(v => v.g.userData.seats.length)), tole: Math.min(...paths.filter(p => p.line == 'tram').map(p => Math.min(...p.p.map(q => Math.hypot(q[0] - 990, q[1] - 21)))))})""")
        check(r['types'] == want, f'{year}: the vehicles of that time', r['types'])
        check(r['trams'] == ('4 6' if year == 2000 else '1 4 6') and (r['tole'] < 6) == (year < 1997), f'{year}: the tram lines of that time', r['trams'])
        check(r['seats'] > 11, f'{year}: every vehicle has free seats', r['seats'])


def snowy_track(page):
    """In snow the rails stay visible, and the paving between them is no whiter than the asphalt beside it."""
    import io
    from PIL import Image
    for tod, name in ((1, 'day'), (3, 'night')):
        pts = page.evaluate("""async tod => { G.setTod(tod, true); G.winter = true; G.wint = 1; G.applyLight();
          const p = paths.find(p => p.line == 'tram' && p.S.no == '4'), i = p.nearest(577, 100), d = p.dir(i), q = p.p[i];
          G.go({sx: q[0] - Math.sin(d) * 5, sz: q[1] - Math.cos(d) * 5, yaw: d}); G.p.pitch = -.4; await G.settle(); adv(5);
          for (const v of fleet) v.g.visible = false; for (const c of cars) c.on = false; draw(); for (const v of fleet) v.g.visible = false; G.render(); document.querySelectorAll('body > :not(canvas)').forEach(e => e.style.visibility = 'hidden');
          const at = o => { const x = q[0] - Math.cos(d) * o, z = q[1] + Math.sin(d) * o, v = G.cam.position.clone().set(x, H(x, z) + .02, z).project(G.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
          return [.76, .65, .3, 2.2].map(at); }""", tod)
        im = Image.open(io.BytesIO(page.screenshot())).convert('L')
        rail, groove, paving, road = (sum(im.getpixel((round(x) + a, round(y) + b)) for a in (-1, 0, 1) for b in (-1, 0, 1)) / 9 for x, y in pts)
        check(groove < .75 * paving and rail > 1.25 * groove, f'the rails show in snow by {name}', f'rail {rail:.0f}, groove {groove:.0f}, paving {paving:.0f}')
        check(paving < 1.25 * road, f'the track is no white carpet by {name}', f'paving {paving:.0f}, road {road:.0f}')


def clearance(page):
    """No vehicle may brush a building: every type is moved along the whole of every line, in every year."""
    import numpy as np, shapely
    sys.path.insert(0, str(harness.ROOT / 'tools' / 'osm')); import clear
    blds = clear.footprints(); shapes = np.array([g for _, g in blds]); tree = shapely.STRtree(shapes)
    import json, verge
    net = json.loads((harness.ROOT / 'public/data/net.json').read_text()); ground = verge.Ground(net['lines']); q = []
    for l in net['lines']:
        P = clear.resample(l['p'])
        for s, off in np.array(l.get('poles', []), float).reshape(-1, 2): a, r = verge.side(P, s); q.append(a + r * off / 10)
    wet = int(ground.asphalt(np.array(q)).sum()); check(len(q) > 1000 and wet < len(q) * .01, 'wire poles stand off the asphalt', f'{wet} of {len(q)} on it')
    for year in ('', 2000, 1992):
        if year:
            page.goto(page.url.split('?')[0] + f'?test&year={year}')
            page.wait_for_function('window.G && G.ready', timeout=180000)
        r = page.evaluate("""() => { G.stop = true; const seen = new Set(), out = [];
          for (const v of fleet) { const key = v.path.name + ' ' + v.g.userData.type; if (seen.has(key)) continue; seen.add(key);
            const at = v.s, q = [], w = v.S.hw + .05, l = v.S.L / 2, o = {};
            for (let s = 0; s < v.path.len; s++) { v.s = s; v.place();
              for (const [a, b] of v.S.joint ? [[.01, l], [-l, -.01]] : [[-l, l]]) for (const [x, z] of [[-w, a], [w, a], [w, b], [-w, b]]) {
                v.local(x, z, o); q.push(Math.round(o.x * 100) / 100, Math.round(o.z * 100) / 100); } }
            v.s = at; v.place(); out.push([key, v.kind, q]); }
          return out; }""")
        near = []
        for key, kind, q in r:
            P = np.array(q).reshape(-1, 4, 2); body = shapely.polygons(P); i, j = tree.query(body, predicate='dwithin', distance=.45 if kind == 'tram' else .25)
            if len(i): d = shapely.distance(body[i], shapes[j]); k = int(d.argmin()); near.append(f'{key}: {blds[j[k]][0]} {d[k]:.2f} m at {P[i[k]].mean(0).round()}')
        check(len(r) >= 7 and not near, f'{year or "today"}: every vehicle clears every building along its line', '; '.join(near) or f'{len(r)} lines and types')
    page.goto(page.url.split('?')[0] + '?test'); page.wait_for_function('window.G && G.ready', timeout=180000)
    page.evaluate(harness.HELPERS + ";G.start(); document.getElementById('title').hidden = true; adv(4)")
    for kind in ('tram', 'trolley', 'bus'):
        n = page.evaluate("""async k => { const v = fleet.find(v => v.kind === k), q = v.local(-7, 9); G.go({sx: q.x, sz: q.z, yaw: Math.atan2(v.x - q.x, v.z - q.z)}); await G.settle(); adv(2); draw();
          const a = G.renderer.info.render.calls; v.g.visible = false; G.render(); return a - G.renderer.info.render.calls; }""", kind)
        check(4 <= n <= 12, f'{kind}: a vehicle close by costs few draw calls', n)


SECTIONS = {'transit': transit, 'clearance': clearance, 'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic}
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
