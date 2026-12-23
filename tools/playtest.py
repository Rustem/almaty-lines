"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: rides, gondola, timetable, traffic, bikes, phone, eras

It drives the real game through its own controls (walk key, HUD buttons) wherever it can, so a
passing run means a player can do these things, not only that the functions exist.
"""
import subprocess, sys
from harness import game, open_game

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


BIKES = """window.all = () => [...standing.values()].flat(); window.up = () => { G.hud(); return document.getElementById('a0').hidden ? '' : document.getElementById('a0').textContent; };
  // stand beside the k-th bicycle of a kind, wait for the ground to load, take it with the key
  window.fetchBike = async (k, i = 0) => { const o = all().filter(o => o.k == k && o.ride).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[i];
    G.go({sx: o.x - Math.sin(o.yaw) * 1.4, sz: o.z - Math.cos(o.yaw) * 1.4, yaw: o.yaw}); await G.settle(); adv(6); const label = up(); key('KeyE', 1); key('KeyE', 0); adv(6); return [label, G.bike && G.bike.kind]; };
  // a straight, empty piece of street for measuring: put the rider at its start
  window.track = async (len) => { const e = net.edges.filter(e => e.len > len + 60 && e.k > 2 && e.p.length <= 6).sort((a, b) => Math.hypot(a.p[0], a.p[1]) - Math.hypot(b.p[0], b.p[1]))[0], l = Math.hypot(e.p[2] - e.p[0], e.p[3] - e.p[1]);
    const dx = (e.p[2] - e.p[0]) / l, dz = (e.p[3] - e.p[1]) / l; Object.assign(G.p, {x: e.p[0] + dx * 20, z: e.p[1] + dz * 20}); await G.settle(); Object.assign(G.bike, {head: Math.atan2(dx, dz), v: 0, steer: 0, yaw: 0, swung: 1}); return e; }; 0"""


def bikes(page):
    """Take a bicycle and a scooter, ride, turn, ring, brake, hit a wall, leave it; people and cars react."""
    page.evaluate(BIKES)
    for kind, label in (('city', 'Take the city bicycle'), ('scooter', 'Take the scooter'), ('own', 'Borrow the bicycle')):
        r = page.evaluate("async k => { const n = all().length, r = await fetchBike(k); return [...r, n - all().length]; }", kind)
        check(r == [label, kind, 1], f'{kind}: walk up, press E, ride it', r)
        r = page.evaluate("() => { const b = G.bike, from = b.swing; adv(18); return [b.yaw, b.v, from]; }")   # 1.2 s after taking it, no gas
        check(abs(r[0]) < .05 and r[1] == 0, f'{kind}: the view has come round to the handlebar before setting off', f"{r[0]:.2f} rad off")
        r = page.evaluate("""async () => { await track(120); const b = G.bike, p = G.p; cars.forEach(c => { c.x = c.z = 1e6; c.on = null; c.still = 0; });
          const go = (key_, n) => { let far = 0, x = p.x, z = p.z, top = 0; for (let i = 0; i < n; i++) { cars.forEach(c => c.on = null); G.step(.04); top = Math.max(top, b.v); } return [Math.hypot(p.x - x, p.z - z), top]; };
          key('KeyW', 1); const [far, top] = go(0, 250), eye = G.cam.position.y - H(p.x, p.z), h0 = b.head; key('KeyD', 1); go(0, 25); const lean = b.lean, turned = h0 - b.head; key('KeyD', 0); key('KeyW', 0);
          const v = b.v, x = p.x, z = p.z; key('Space', 1); go(0, 60); key('Space', 0); return {far, top, eye, lean, turned, v, stop: b.v, brake: Math.hypot(p.x - x, p.z - z)}; }""")
        check(r['far'] > 20 and 3 < r['top'] < 9.7, f'{kind}: rides at a believable speed', f"{r['top'] * 3.6:.0f} km/h")
        check(r['lean'] > .03 and r['turned'] > .3, f'{kind}: steers right and leans into it', f"{r['turned']:.2f} rad, lean {r['lean']:.2f}")
        check(r['stop'] < .05 and r['brake'] < 8, f'{kind}: brakes to a stop', f"{r['brake']:.1f} m from {r['v'] * 3.6:.0f} km/h")
        r = page.evaluate("""() => { const n = all().length; key('KeyW', 1); adv(20); key('KeyW', 0); tap('a0'); adv(80); const p = G.p, x = p.x, z = p.z, o = all().filter(o => o.ride && !o.slot && !o.turn).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
          return {off: !G.bike, added: all().length - n, gap: o ? Math.hypot(o.x - x, o.z - z) : 99, y: p.y, again: up()}; }""")
        check(r['off'] and r['added'] == 1 and .3 < r['gap'] < 1.6 and r['y'] < .3 and r['again'] == label, f'{kind}: get off anywhere and it waits there', f"{r['gap']:.2f} m away")
    r = page.evaluate("""async () => { await fetchBike('city'); const s = [...slots()].filter(s => !s.bike).sort((a, b) => Math.hypot(a.x - G.p.x, a.z - G.p.z) - Math.hypot(b.x - G.p.x, b.z - G.p.z))[0];
      G.p.x = s.x - Math.sin(s.yaw) * 1.2; G.p.z = s.z - Math.cos(s.yaw) * 1.2; tap('a0'); adv(40); return !G.bike && !!s.bike; }""")
    check(r, 'a city bicycle left at a free dock goes back into it')
    r = page.evaluate("""async () => { await fetchBike('own'); const b = G.bike, p = G.p; let worst = 0, stuck = 0, seed = 5; const c = city(); key('KeyW', 1);
      for (let i = 0; i < 6000; i++) { if (i % 90 == 0) { seed = (seed * 16807) % 2147483647; b.head = seed % 628 / 100; } const x = p.x, z = p.z; G.step(.04);
        worst = Math.max(worst, Math.hypot(p.x - x, p.z - z)); const q = {x: p.x, z: p.z}; if (W.city.pushOut(q, .2) && Math.hypot(q.x - p.x, q.z - p.z) > .25) stuck++; }
      key('KeyW', 0); return {worst, stuck, there: !!G.bike}; }""")
    check(r['there'] and r['stuck'] == 0, 'four minutes of riding into things never ends inside a wall', f"{r['stuck']} steps inside")
    r = page.evaluate("""async () => { await track(60); const b = G.bike, p = G.p, fx = Math.sin(b.head), fz = Math.cos(b.head), w = peds[0]; b.v = 5; key('KeyW', 1); key('KeyB', 1); key('KeyB', 0); const rang = G.time - b.ring < .2; let near = 9;
      w.x = p.x + fx * 9 + fz * .2; w.z = p.z + fz * 9 - fx * .2; w.v = 0; for (let i = 0; i < 60; i++) { G.step(.04); near = Math.min(near, Math.hypot(w.x - p.x, w.z - p.z)); } key('KeyW', 0); return {rang, near}; }""")
    check(r['rang'] and r['near'] > .75, 'the bell rings and a walker steps aside', f"{r['near']:.2f} m")
    r = page.evaluate("""async () => { const b = G.bike, p = G.p; let gap = 99, seen = 0;
      for (let t = 0; t < 4000 && seen < 4; t++) { G.step(.04); const c = cars.find(c => c.on && c.on === c.lane && c.lane.len - c.s > 45 && c.v > 6 && c.age > 2 && !(c.used)); if (!c) continue; c.used = seen++;
        p.x = c.x + Math.sin(c.yaw) * 22; p.z = c.z + Math.cos(c.yaw) * 22; b.head = c.yaw; b.v = 0; const go = [p.x, p.z];
        for (let i = 0; i < 100; i++) { b.v = 0; G.step(.04); gap = Math.min(gap, Math.hypot(c.x - go[0], c.z - go[1])); } }
      return [seen, gap]; }""")
    check(r[0] >= 3 and r[1] > 2.4, 'cars stop behind the rider', f'closest {r[1]:.1f} m, {r[0]} cars')
    r = page.evaluate("""async () => { leaveBike(G); G.go(LANDMARKS[0]); await G.settle(); let seen = new Set(), idle = 0, far = 0, n = 0; const at = riders.map(r => [r.x, r.z]);
      for (let i = 0; i < 4000; i++) { G.step(.05); if (i % 200 == 199) riders.forEach((r, j) => { if (r.line) { n++; if (Math.hypot(r.x - at[j][0], r.z - at[j][1]) < 1) idle++; const q = {x: r.x, z: r.z}; if (W.city.pushOut(q, .1)) far++; } at[j] = [r.x, r.z]; }); }
      return {n, idle, far, on: riders.filter(r => r.line).length}; }""")
    check(r['on'] >= 6 and r['idle'] < .2 * r['n'] and r['far'] == 0, 'the other riders keep moving and stay out of walls', r)


def phone(page):
    """The same ride with thumbs on an upright phone."""
    phone = open_game(page.context.browser, page.url, width=390, height=844, mobile=True)
    phone.evaluate(BIKES)
    r = phone.evaluate("""async () => { const o = all().filter(o => o.k == 'scooter').sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; G.go({sx: o.x - Math.sin(o.yaw), sz: o.z - Math.cos(o.yaw), yaw: o.yaw}); await G.settle(); adv(6);
      const label = up(); tap('a0'); adv(4); await track(100); const c = document.getElementById('c'), ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, {pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true}));
      ev('pointerdown', 90, 650); ev('pointermove', 90, 600); adv(60); const v = G.bike.v, h = G.bike.head; ev('pointermove', 125, 612); adv(12); const t = h - G.bike.head; ev('pointermove', 90, 700); adv(40); const s = G.bike.v; ev('pointerup', 90, 700); adv(4);
      const stick = !document.getElementById('stick').hidden; tap('a0'); adv(10); return {label, v, t, s, stick, off: !G.bike}; }""")
    check(r['label'] == 'Take the scooter' and r['v'] > 2.5 and r['t'] > .1 and r['s'] <= .05 and r['stick'] and r['off'], 'phone: the stick rides, steers and brakes a scooter, the button takes and leaves it', {k: round(v, 2) if isinstance(v, float) else v for k, v in r.items()})


def eras(page):
    """Rental bicycles from 2016, scooters from 2019; before that a few private bicycles."""
    for year, want in ((1992, ['own']), (2000, ['own']), (2017, ['city', 'own']), (2026, ['city', 'own', 'scooter'])):
        old = open_game(page.context.browser, page.url + f'&year={year}', start=False)
        r = old.evaluate("() => { const a = [...standing.values()].flat().filter(o => o.ride); return [[...new Set(a.map(o => o.k))].sort(), a.length, [...new Set(riders.map(r => r.kind))].sort()]; }")
        check(r[0] == want and r[2] == want, f'{year}: the right bicycles and scooters stand about', f'{r[1]} in all')
        old.context.close()


SECTIONS = {'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic, 'bikes': bikes, 'phone': phone, 'eras': eras}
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
