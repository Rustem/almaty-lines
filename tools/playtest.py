"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: rides, gondola, timetable, traffic, metro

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


METRO_WALK = """
/* walks with the W key to a point of the station (its own coordinates, z from the middle of the platform) */
window.toward = (x, z, near = .3, max = 2500) => { const s = METRO.LINE.stations[METRO.k].s; key('KeyW', 1);
  for (let i = 0; i < max; i++) { const dx = x - METRO.q.x, dz = z - (METRO.q.z - s);
    if (!METRO.inside || METRO.ride || Math.hypot(dx, dz) < near) { key('KeyW', 0); return true; }
    G.p.yaw = Math.atan2(dx, dz); G.step(.04); }
  key('KeyW', 0); return false; };
/* the way between ticket hall and platform, on the belt that runs there */
window.belt = (e, down) => METRO.station().walk.filter(r => r[6] && Math.sign(r[1] + r[3]) == e && (r[6] * e < 0) == down)[0];
window.downstairs = () => { const x = METRO.station().exits.reduce((a, b) => Math.hypot(b.x - METRO.q.x, b.z + METRO.station().st.s - METRO.q.z) < Math.hypot(a.x - METRO.q.x, a.z + METRO.station().st.s - METRO.q.z) ? b : a), e = x.e, b = belt(e, true);
  const far = b ? Math.max(Math.abs(b[1]), Math.abs(b[3])) : 0, X = b ? (b[0] + b[2]) / 2 : 0;
  const top = b ? far + 3.4 : 60; let ok = toward(x.x, x.z - 3 * e); ok = ok && toward(.55, (top + 9.5) * e) && toward(.55, (top + 5) * e);
  if (b) ok = ok && toward(X, (far + 1) * e) && toward(X, (Math.min(Math.abs(b[1]), Math.abs(b[3])) - .6) * e);
  return ok && toward(0, 55 * e) && toward(e > 0 ? 1.6 : -1.6, 48 * e) && Math.abs(METRO.q.y) < .01; };
window.upstairs = async (x) => { const e = x.e, b = belt(e, false), lo = b && Math.min(Math.abs(b[1]), Math.abs(b[3])), far = b && Math.max(Math.abs(b[1]), Math.abs(b[3])), X = b ? (b[0] + b[2]) / 2 : 0;
  const top = b ? far + 3.4 : 60; let ok = toward(1.6 * (Math.sign(METRO.q.x) || 1), 48 * e) && toward(0, 51 * e) && toward(0, (b ? 59.6 : 61) * e);
  if (b) ok = ok && toward(X, (lo - .5) * e) && toward(X, (far + .8) * e);
  ok = ok && toward(.55, (top + 5) * e) && toward(.55, (top + 9.5) * e) && toward(x.x, x.z - 3 * e) && toward(x.x, x.out + 1 * e);
  for (let i = 0; i < 400 && METRO.busy(); i++) await new Promise(r => setTimeout(r, 25));
  return ok && !METRO.inside; };
window.walkIn = (w) => { const [x, z] = w.out(0, -4.5); Object.assign(G.p, {x, z, yaw: w.yaw, pitch: 0, mx: 0, mz: 0, vy: 0, top: false}); G.p.y = .2; key('KeyW', 1);
  let i = 0, low = 0; while (!METRO.inside && i < 400) { G.p.yaw = w.yaw; G.step(.04); low = Math.min(low, G.p.y); i++; } key('KeyW', 0); return [METRO.inside, low]; };
"""


def metro(page):
    """Down a street entrance, through the gates, onto a train by its doors, along the line, up on another street."""
    page.evaluate(METRO_WALK + ';0')
    r = page.evaluate("() => [METRO.LINE.stations.length, METRO.WAYS.length]")
    check(r[0] == 6 and r[1] == 18, 'six stations and all their mapped entrances', r)
    r = page.evaluate("() => { const w = METRO.WAYS.find(w => w.st.n.en == 'Abay'); return walkIn(w); }")
    check(r[0] and r[1] < -4.5, 'the player walks down the stairs in the street into the station', f'{r[1]:.1f} m')
    r = page.evaluate("() => { G.hud(); G.render(); return [G.renderer.info.render.calls, G.renderer.info.render.triangles, document.getElementById('board').textContent]; }")
    check(r[0] < 160 and r[1] < 200000 and 'Raiymbek' in r[2], 'underground only the metro is drawn', r)
    check(page.evaluate('downstairs()'), 'through the gates and down the escalator to the platform')
    r = page.evaluate("""() => { const b = METRO.station(), L = b.L, g = L.arcade ? L.arcade.zs.reduce((a, z) => Math.abs(z + 20) < Math.abs(a + 20) ? z : a, 99) : -20, side = -1;
      toward(side * 1.5, g); toward(side * (L.hw - 1.6), g); let t, i = 0;
      while (!(t = METRO.states.find(t => t.stop && t.k == METRO.k && t.dir == 1 && t.door > .95 && t.left > 12)) && i < 9000) { G.step(.04); i++; }
      if (!t) return null; const s = b.st.s, d = METRO.DOORS.map(d => t.z - s + d).reduce((a, z) => Math.abs(z - g) < Math.abs(a - g) ? z : a, 99);
      const shut = METRO.ride; toward(side * (L.hw - 1), d); toward(side * (L.hw + 1), d); return [i * .04, !!METRO.ride, METRO.k]; }""")
    check(r and r[1], 'a train comes and the player walks in through its doors', r)
    r = page.evaluate("""() => { const k = METRO.k, r = METRO.ride, t = METRO.states[r.i]; while (t.stop) G.step(.04);
      let lo = 9, hi = -9, z0 = r.lz, z1 = r.lz, v = 0; key('KeyW', 1); for (let i = 0; !t.stop && i < 6000; i++) { G.p.yaw = i % 500 < 380 ? (i % 1000 < 500 ? 0 : Math.PI) : i / 9; G.step(.04);
        if (!METRO.ride) break; v = Math.max(v, t.v); lo = Math.min(lo, r.lx); hi = Math.max(hi, r.lx); z0 = Math.min(z0, r.lz); z1 = Math.max(z1, r.lz); }
      key('KeyW', 0); return [!!METRO.ride, lo, hi, z1 - z0, v, METRO.k - k]; }""")
    check(r[0] and r[1] > -1 and r[2] < 1, 'walking about in the moving train, never through its walls', [round(x, 2) for x in r[1:5]])
    check(r[3] > 15 and r[4] > 12, 'the gangways join the cars and the train gets up to speed')
    check(r[5] == 1, 'it brings the player to the next station')
    r = page.evaluate("""() => { const r = METRO.ride, t = METRO.states[r.i]; Object.assign(r, {lx: 0, lz: METRO.DOORS[5] + 1.9, mx: 0, mz: 0}); adv(2, .04); G.hud();
      for (let i = 0; i < 40 && document.getElementById('a3').hidden; i++) { r.lz += .2; G.step(.02); G.hud(); }
      tap('a3'); const a = !!r.seat; tap('a3'); const b = !r.seat; let i = 0;
      while (!(t.stop && t.door > .9 && t.left > 5) && i < 9000) { G.step(.04); i++; } G.hud(); const l = document.getElementById('a0').textContent; tap('a0'); return [a, b, l, !METRO.ride, METRO.k]; }""")
    check(r[0] and r[1] and r[3], 'sit, stand up, and step off at a station', r)
    r = page.evaluate("""async () => { const b = METRO.station(), L = b.L, s = b.st.s, z = METRO.q.z - s, g = L.arcade ? L.arcade.zs.reduce((a, q) => Math.abs(q - z) < Math.abs(a - z) ? q : a, 1e9) : z, side = Math.sign(METRO.q.x);
      const a = toward(side * (L.hw - 1), g) && toward(side * 1.6, g), x = b.exits[0], up = await upstairs(x), w = METRO.WAYS.find(w => w.d == x.d);
      const y = G.p.y; key('KeyW', 1); for (let i = 0; i < 200; i++) { G.p.yaw = w.yaw + Math.PI; G.step(.04); } key('KeyW', 0);
      return [a, up, y, G.p.y, Math.hypot(G.p.x - w.x, G.p.z - w.z), w.st.n.en]; }""")
    check(r[0] and r[1] and r[3] > -.3 and r[4] < 45, 'the player comes up the stairs on another street', r)
    bad = page.evaluate("""async () => { const bad = []; for (const w of METRO.WAYS) { const a = walkIn(w)[0], b = a && downstairs(), c = b && await upstairs(METRO.station().exits.find(x => x.d == w.d));
        if (!c) { bad.push([w.st.n.en, w.d.ref, a, b, METRO.q.x, METRO.q.y, METRO.q.z - METRO.LINE.stations[METRO.k].s]); METRO.quit(); } } return bad; }""")
    check(not bad, 'every entrance leads down to its platform and back up', bad)
    r = page.evaluate("""() => { walkIn(METRO.WAYS[0]); downstairs(); const T = G.time; G.go({sx: -40, sz: -99, yaw: 0}); adv(5); return [METRO.inside, G.p.x, G.p.y]; }""")
    check(not r[0] and abs(r[1] + 40) < 3, 'the map takes the player out of the metro', r)


def before_metro(page):
    r = page.evaluate("() => [METRO.WAYS.length, METRO.inside]")
    check(r[0] == 0, 'no metro before it opened in December 2011')


SECTIONS = {'metro': metro, 'metro-before': before_metro, 'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic}
if len(sys.argv) != 2:      # several sections: one process each, side by side
    names = sys.argv[1:] or list(SECTIONS)
    from concurrent.futures import ThreadPoolExecutor
    def one(n):
        r = subprocess.run([sys.executable, __file__, n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        print(r.stdout, flush=True)
        return r.returncode
    with ThreadPoolExecutor(3) as pool:      # three games at a time: more than that and a busy computer is too slow to load them
        bad = [n for n, c in zip(names, pool.map(one, names)) if c]
    print('SECTIONS FAILED: ' + ', '.join(bad) if bad else 'ALL SECTIONS PASSED')
    sys.exit(1 if bad else 0)
for name in sys.argv[1:]:
    print('\n== ' + name)
    with game(**({'year': 2000} if name == 'metro-before' else {})) as page:      # a fresh game for each section
        SECTIONS[name](page)
print('\n' + (f'{len(FAILED)} FAILED: ' + '; '.join(FAILED) if FAILED else 'all passed'))
sys.exit(1 if FAILED else 0)
