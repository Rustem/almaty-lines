"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: rides, gondola, timetable, traffic, people

It drives the real game through its own controls (walk key, HUD buttons) wherever it can, so a
passing run means a player can do these things, not only that the functions exist.
"""
import subprocess, sys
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


def people(page):
    """Walkers fill the streets, obey the lights, use the stops, and never pop up in front of the player."""
    page.evaluate("""async () => { window.at = async (x, z, yaw, n) => { G.go({sx: x, sz: z, yaw}); await G.settle(); adv(n); };
      window.near = r => peds.filter(w => w.on && Math.hypot(w.x - G.p.x, w.z - G.p.z) < r); }""")
    r = page.evaluate("""async () => { await at(150, 100, 0, 40); const m = near(130); let kin = 0;
      for (const w of m) if (w.lead && Math.hypot(w.x - w.lead.x, w.z - w.lead.z) < 2.5) kin++;
      return {n: m.length, kin, looks: new Set(m.map(w => w.look.h.toFixed(3) + w.look.summer.top + w.look.style)).size, bad: peds.some(w => !Number.isFinite(w.x + w.z + w.yaw + w.ph)) }; }""")
    check(r['n'] >= 60 and not r['bad'], 'a busy place is full of people', r['n'])
    check(r['looks'] > .95 * r['n'] and r['kin'] > 5, 'they differ from one another, and some walk together', r)
    r = page.evaluate("""async () => { let pop = 0, wall = 0, n = 0, steps = 0, slide = 0; const was = peds.map(w => w.on), c = G.cam;
      for (let i = 0; i < 2400; i++) { G.p.yaw = i * .002; const p0 = peds.map(w => [w.x, w.z, w.ph]); G.step(.05);
        peds.forEach((w, k) => { if (w.on && !was[k] && w.mode != 'ride' && !fleet.some(v => Math.hypot(v.x - w.x, v.z - w.z) < 9)) {
            const dx = w.x - c.position.x, dz = w.z - c.position.z, d = Math.hypot(dx, dz);
            if (d < 95 && (-dx * Math.sin(c.rotation.y) - dz * Math.cos(c.rotation.y)) / d > .6) pop++; }
          was[k] = w.on;
          if (i % 40 == 0 && w.on && w.mode == 'walk') { n++; const q = {x: w.x, z: w.z}; city().pushOut(q, .05); if (Math.hypot(q.x - w.x, q.z - w.z) > .15) wall++; } }); }
      return {pop, wall: wall / n, n}; }""")
    check(r['pop'] == 0, 'nobody appears out of thin air in front of the player', r['pop'])
    check(r['wall'] < .02, 'people walk round buildings, not through them', f"{r['wall'] * 100:.1f}% of {r['n']}")
    r = page.evaluate("""async () => { const go = async (x, z, yaw) => { await at(x, z, yaw, 1200); const m = near(60).filter(w => w.mode != 'ride');
        return [m.length, m.filter(w => Math.sin(yaw) * (w.x - x) + Math.cos(yaw) * (w.z - z) > .66 * Math.hypot(w.x - x, w.z - z)).length, near(.6).length]; };
      const day = await go(60, -705, -1.57); G.setTod(3, true); const night = await go(130, -200, 3.14); G.setTod(1, true); return {day, night}; }""")
    check(r['day'][0] >= 45 and r['day'][1] >= 6, 'Zhibek Zholy stays full around the player', r['day'])
    check(r['night'][0] >= 30 and r['night'][1] >= 8, 'and so does the promenade on a summer night', r['night'])
    check(r['day'][2] + r['night'][2] == 0, 'walkers go round the player', r)
    r = page.evaluate("""async () => { await at(-176, 113, 0, 20); let lit = 0, wrong = 0, free = 0, hit = 0, waited = 0; const was = peds.map(w => w.mode), green = (g, t) => { const p = t % 26; return g ? p >= 13 && p < 23.5 : p < 10.5; };
      for (let i = 0; i < 3600; i++) { G.step(.05); peds.forEach((w, k) => { if (!w.on || !w.group) return;
          if (w.mode == 'wait' && w.waited > 2) waited++;
          if (w.mode == 'cross' && was[k] == 'wait') { if (w.road.gate < 0) free++; else { lit++; if (green(w.road.gate, G.time)) wrong++; } }
          if (w.mode == 'cross') for (const c of cars) { const dx = w.x - c.x, dz = w.z - c.z, a = Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)), b = Math.abs(dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw)); if (a < .8 && b < 2 && c.v > 1) hit++; }
          was[k] = w.mode; }); }
      return {lit, wrong, free, waited, hit}; }""")
    check(r['lit'] > 5 and r['wrong'] == 0 and r['waited'] > 0, 'people wait for the cars to get red before they cross', r)
    check(r['hit'] < 20, 'cars let people finish crossing', f"{r['hit']} frames of overlap in 3 minutes")
    r = page.evaluate("""async () => { const s = stops.find(s => s.path.line == 'trolley' && !s.quiet && s.wait > 2);
      await at(s.sx - s.rx * -3 + Math.sin(s.yaw) * 12, s.sz + s.rz * 3 + Math.cos(s.yaw) * 12, s.yaw + Math.PI, 20); s.wait = Math.max(s.wait, 4);
      const q = () => peds.filter(w => w.stop === s), n = q().length, sat = q().filter(w => w.sit).length; let on = 0, off = 0, i = 0; const seen = new Set();
      for (; i < 9000 && !(on && i % 200 == 199); i++) { G.step(.05); for (const w of peds) if (w.mode == 'board' && !seen.has(w)) { seen.add(w); on++; } }
      adv(200); return {n, sat, on, left: peds.filter(w => w.mode == 'board').length}; }""")
    check(r['n'] >= 2, 'people wait at a stop', r)
    check(r['on'] > 0 and r['left'] == 0, 'and get in when the doors open', r['on'])
    r = page.evaluate("""async () => { const v = fleet[0]; G.boardV(v, false); adv(40); const n = peds.filter(w => w.on && w.mode == 'ride' && w.place.v === v).length, m = v.g.userData.riders.filter(r => r.visible).length;
      const y = Math.max(...peds.filter(w => w.on && w.mode == 'ride' && w.place.v === v).map(w => { const [a, b] = v.toLocal(w.x, w.z); return Math.abs(a); })); return [n, m, y]; }""")
    check(r[0] == r[1] and r[0] > 0 and r[2] < 1.2, 'every passenger on board has a figure in a seat', r)
    r = page.evaluate("""async () => { const t = performance.now(); for (let i = 0; i < 200; i++) updatePeds(.05, G); const ms = (performance.now() - t) / 200;
      G.winter = true; adv(120); draw(); G.winter = false; adv(120); return ms; }""")
    check(r < 4, 'moving everybody costs little', f'{r:.2f} ms a frame here')


SECTIONS = {'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic, 'people': people}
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
