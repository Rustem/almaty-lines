"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: light, rides, gondola, timetable, traffic

It drives the real game through its own controls (walk key, HUD buttons) wherever it can, so a
passing run means a player can do these things, not only that the functions exist.
"""
import json, subprocess, sys
from harness import ROOT, game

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


def light(page):
    """The real mountains in the real directions, the sun where it stands over Almaty, night, rain and snow."""
    facts = json.loads((ROOT / 'data' / 'facts' / 'light-weather.json').read_text())
    seen = [p for p in facts['peaks'] if p['name'].split()[0] in ('Talgar', 'Almaty', 'Kumbel', 'Big')]
    r = page.evaluate("""peaks => { const a = range.geometry.attributes.position, eye = H(0, 0) + 2;
      return peaks.map(p => { let best = -9; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.hypot(x, z);
        if (d < 5000 || Math.abs(Math.atan2(x, -z) * 180 / Math.PI + (x < 0 ? 360 : 0) - p.bearing_deg) > .6) continue;
        best = Math.max(best, Math.atan((a.getY(i) - eye - d * d * 6.83e-8) / d) * 180 / Math.PI); } return best; }); }""", seen)
    for p, e in zip(seen, r): check(abs(e - p['elevation_deg']) < .4, p['name'].split(' (')[0].split(',')[0] + ' stands where it should', f"{e:.1f} deg up, by its height {p['elevation_deg']:.1f}")
    r = page.evaluate("[[6, 9], [12, 9], [3, 18], [8, 18]].map(q => { const s = sunAt(...q); return [s.el * 57.296, 180 - s.az * 57.296]; })")
    want = [(49, 105), (13, 141), (0, 270), (9, 281)]
    check(all(abs(a[0] - b[0]) < 3 and abs(a[1] - b[1]) < 3 for a, b in zip(r, want)), 'the sun is where the almanac has it', [[round(v) for v in a] for a in r])
    r = page.evaluate("""() => { const at = (k) => { G.setTod(k, true); G.render(); return [lamps().visible, LAND.sunD.value.y, KCX.M.facades[0].emissiveIntensity]; }; return [at(1), at(3), at(2)]; }""")
    check(not r[0][0] and r[1][0], 'street lamps are lit at night only')
    check(r[2][1] > .1 and not r[2][0] and r[2][2] == 0, 'lamps and windows are dark at golden hour, with the sun still up', r[2])
    r = page.evaluate("""() => { G.setTod(1, true); const s = () => [G.rain, G.winter, drops().rain.visible, drops().snow.visible], o = [];
      tap('rain'); adv(80); o.push(s()); tap('snow'); adv(80); o.push(s()); tap('snow'); adv(120); o.push(s()); return o; }""")
    check(r == [[True, False, True, False], [False, True, False, True], [False, False, False, False]], 'rain, then snow, then dry again', r)
    r = page.evaluate("""() => { G.go({sx: KT.cx, sz: KT.cz, yaw: 0, top: true}); adv(20); const up = [LAND.reach.value, LAND.aStreet.value.x]; G.go(LANDMARKS[0]); adv(20);
      return [up, [LAND.reach.value, LAND.aStreet.value.x]]; }""")
    check(r[0][0] > r[1][0] and r[0][1] < .1 and r[1][1] > .9, 'the view opens on Kok-Tobe and closes again in the streets', r)

    r = page.evaluate("""async () => { G.go({sx: -3310, sz: 1000, yaw: -1.57}); await G.settle(); adv(8); const c = copse(); return c && c.map(m => m.visible ? m.count : 0); }""")
    check(r and r[0] > 5 and r[0] == r[1], 'trees past the edge of the map have a whole crown and a trunk', r)


SECTIONS = {'light': light, 'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic}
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
