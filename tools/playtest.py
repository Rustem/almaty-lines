"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: see SECTIONS at the end

It drives the real game through its own controls (walk key, HUD buttons) wherever it can, so a
passing run means a player can do these things, not only that the functions exist.
"""
import json, os, re, subprocess, sys
import harness
from harness import HELPERS, ROOT, game, open_game
import subprocess, sys
from harness import game, open_game
from soundcheck import measure

FAILED = []
def check(ok, what, detail=''):
    print(('  ok   ' if ok else '  FAIL ') + what + (f'  [{detail}]' if detail != '' else ''), flush=True)
    if not ok: FAILED.append(what)


def rides(page):
    """Board each kind of vehicle on foot, roam the cabin, sit, ask for a stop, step off."""
    for kind in ('tram', 'trolley', 'bus'):
        print(kind)
        r = page.evaluate("""k => { const s = stops.filter(s => s.path.line == k)[2]; let v;
          let q;   // cars may stand beside a tram at a red light: take a free door, or else the next one that comes, as one would
          for (let i = 0; i < 40000 && !q; i++) { Object.assign(G.p, {x: s.sx, z: s.sz, mx: 0, mz: 0}); G.step(.04);
            v = fleet.find(v => v.path === s.path && v.next === s && v.door > .9 && v.dwell > 2);
            if (v) q = v.g.userData.doorZ.map(z => v.local(-3.4, z)).find(q => !cars.some(c => Math.hypot(c.x - q.x, c.z - q.z) < 4.5)); }
          if (!q) return null;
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


WAVES = """
document.getElementById('mini').width = 4;     // drawing the small map is most of the work here
document.getElementById('c').style.display = 'none';
G.sound = () => {};
/* only what moves on the road and the buttons: enough to wave, and twenty times faster than the whole game */
window.roll = (n = 1) => { for (let i = 0; i < n; i++) { G.time += .05; for (const v of fleet) v.update(.05, G); updateCars(.05, G); if (Math.round(G.time * 20) % 4 == 0) G.hud(); } };
window.a0 = () => { const b = document.getElementById('a0'); return b.hidden ? '' : b.textContent; };
window.standAt = (L, s, side) => { const a = L.at(s), d = L.dir(s); Object.assign(G.p, {x: a.x - Math.cos(d) * side, z: a.z + Math.sin(d) * side, y: .14, vy: 0, mx: 0, mz: 0, top: false, yaw: d + Math.PI}); };
/* a place on an open stretch about 230 m in front of a vehicle */
window.ahead = (kind, seed) => { const all = fleet.filter(v => v.kind == kind && !v.free);
  for (let i = 0; i < 400; i++) { const v = all[(seed * 7 + i) % all.length], L = v.path, s = Math.floor(v.s + 225 + (seed * 53 + i * 31) % 90) % L.len;
    if (L.stops.some(q => Math.min(L.ahead(q.s, s), L.ahead(s, q.s)) < 45) || Math.abs(Math.sin(L.dir(s + 12) - L.dir(s - 12))) > .1) continue;
    return [v, L, s]; } };
/* walk to the nearest door: metres to go, or 999 if the doors shut before one is there */
window.toDoor = v => { const at = () => v.g.userData.doorZ.map(z => v.local(-v.S.hw - .6, z)).map(q => [Math.hypot(q.x - G.p.x, q.z - G.p.z), q]).sort((a, b) => a[0] - b[0])[0], far = at()[0];
  for (let i = 0; i < 400; i++) { const [d, q] = at(); if (d < .4) return v.door > .6 ? far : 999; const k = Math.min(1, 3.6 * .05 / d); G.p.x += (q.x - G.p.x) * k; G.p.z += (q.z - G.p.z) * k; roll(); } return 999; };
/* stand there, tap `delay` seconds after the button comes up (-1: at the last moment), wait for open doors */
window.wave = (kind, delay, where, seed) => { const [v0, L, s] = ahead(kind, seed), o = {kind, delay, where, line: L.name, s}; for (const v of fleet) if (v.req === 'wave') v.req = null;
  standAt(L, s, where == 'pavement' ? L.kerb(s) + 1 : seed % 2 ? 0 : Math.max(.5, L.kerb(s) - 1.2));
  let on = null, v = null; G.hud();
  for (let i = 0; i < 9000 && !v; i++) { roll(); if (!a0().startsWith('Wave')) { if (on !== null && !fleet.some(f => { const [a, b] = f.toLocal(G.p.x, G.p.z); return !(f.dwell > 0) && Math.abs(a) < 16 && b < 2 && b > -30; })) return {...o, out: 'the button went away'}; on = null; continue; } // or it has gone by: wait for the next
    on ??= G.time; const near = Math.min(...fleet.map(f => { const [a, b] = f.toLocal(G.p.x, G.p.z); return !(f.dwell > 0) && Math.abs(a) < 16 && b > 0 ? b : 99; }));
    if (delay < 0 ? near > 13 : G.time - on < delay) continue; tap('a0'); v = fleet.find(v => v.req === 'wave'); if (!v) return {...o, out: 'the tap did nothing'}; }
  if (!v) return {...o, out: 'no button'};
  const t = G.time; while (G.time - t < 60) { roll(); if (v.door > .9 && !v.req) return {...o, out: 'open', kind: v.kind, wait: G.time - t, door: toDoor(v)}; if (!v.req && !v.extra && !(v.dwell > 0) && v.toLocal(G.p.x, G.p.z)[1] < -25) return {...o, out: 'drove past'}; }
  return {...o, out: 'doors shut'}; };
window.tip = () => document.getElementById('tip')?.hidden === false ? document.getElementById('tipa').textContent + ' / ' + document.getElementById('tipb').textContent : ''; 0
"""


def waving(page, kinds=('tram', 'trolley', 'bus')):
    """A wave is never lost: whenever the player taps, from the pavement or from the lane, doors open within reach."""
    page.evaluate(WAVES)
    for kind in kinds:
        for where in ('pavement', 'lane'):
            r = [x for d in (.5, 2, 3, 5, -1) for x in page.evaluate("([k, w, d]) => [1, 2, 3].map(i => wave(k, d, w, i + d * 2 + 40))", [kind, where, d])]
            bad = [f"{x['line']} after {x['delay']} s: {x['out']}" for x in r if x['out'] != 'open']
            far = [round(x['door'], 1) for x in r if x['out'] == 'open' and x['door'] > (30 if where == 'lane' or x['delay'] < 0 else 16)]
            check(not bad and not far, f'{kind}: a wave from the {where} opens doors nearby, tapped after 0.5, 2, 3, 5 s or at the last moment', '; '.join(bad + [f'door {d} m away' for d in far]) or f"{len(r)} waves, doors open after {max(x['wait'] for x in r):.0f} s at most")


def prompts(page):
    """What the player is told: a vehicle is coming, it stops anyway, it runs across the street, its doors are open, step aside."""
    page.evaluate(WAVES)
    r = page.evaluate("""() => { const out = []; for (const [kind, seed] of [['tram', 3], ['tram', 8], ['trolley', 4], ['trolley', 9], ['bus', 5], ['bus', 10]]) { const [, L, s] = ahead(kind, seed); standAt(L, s, L.kerb(s) + 1); G.hud();
        let on = null, gap = 0, v = null, label = ''; for (let i = 0; i < 6000; i++) { roll(); const a = a0().startsWith('Wave');
          if (a && on === null) { on = G.time; label = a0(); const no = label.match(/ (\\d+) ·/)?.[1]; v = fleet.filter(v => v.S.no == no).map(v => [v, ...L.passes ? [Math.min(...v.path.passes(G.p.x, G.p.z, 14).map(q => v.path.ahead(v.s, q)))] : [0]]).sort((a, b) => a[1] - b[1])[0]?.[0]; }
          if (on !== null && v && L.passes) { const near = Math.min(...v.path.passes(G.p.x, G.p.z, 14).map(q => v.path.ahead(v.s, q))); if (near < 4 || near > v.path.len - 9) break; if (!a) gap++; } }
        out.push([label, Math.round(G.time - on), gap]); } return out; }""")
    check(all('·' in x[0] and 'it stops anywhere' in x[0] and 6 <= x[1] <= 40 for x in r) and sorted(x[1] for x in r)[3] <= 22, 'the wave button comes up about 15 s ahead and counts down', r)
    check(all(x[2] == 0 for x in r), 'and stays until the vehicle is there')
    r = page.evaluate("""() => { let seen = '', tried = 0; for (const L of paths) for (let s = 40; s < L.len && !seen && tried < 8; s += 170) { const q = nearestRoad(...L.p[s], 16), side = L.kerb(s) - (q ? q.road.w : 0) - 1.5; if (!q || side > -14.5 || side < -26) continue; tried++;
          standAt(L, s, side); for (let i = 0; i < 2400 && !seen; i++) { roll(); if (tip().includes('other side of the street')) seen = tip(); } } return seen; }""")
    check('·' in r, 'from the far side of a wide street the player is told that it runs on the other side', r)
    r = page.evaluate("""() => { const s = stops.filter(s => s.path.line == 'trolley' && !(s.group?.length > 1))[4]; Object.assign(G.p, {x: s.sx, z: s.sz, mx: 0, mz: 0}); G.hud(); let said = '', wave = '', v; const no = 'trolleybus ' + s.path.S.no + ' ';
        for (let i = 0; i < 9000 && !(v && v.door > .9); i++) { roll(); if (tip().includes('no need to wave')) said = tip(); if (a0().startsWith('Wave') && a0().includes(no) && a0().includes(s.to)) wave = a0(); v = fleet.find(v => v.next === s && v.dwell > 2); }
        const card = document.getElementById('tt').textContent, near = window.departures?.(s.sx, s.sz).lines[0].waits[0]; G.hud();
        const now = document.getElementById('tt').textContent; const p = G.p, seen = []; for (const d of [6, 10, 18]) { v.dwell = 9; const q = v.local(-v.S.hw - d, v.g.userData.doorZ[0]); Object.assign(p, {x: q.x, z: q.z, yaw: v.yaw + Math.PI / 2}); roll(4); seen.push(tip()); }
        let m; s.sign?.parent.traverse(o => { if (o.name == 'mats') m = o; }); return {said, wave, near, now, seen, mats: m && m.visible && m.count}; }""")
    check(r['said'] and not r['wave'], 'at a stop the player is told that it stops there anyway', r['said'] or r['wave'])
    check(r['near'] == 0 and 'here now' in r['now'], 'the card says "here now" for a vehicle with open doors', r['now'])
    check(all('Doors open' in t and ' m ' in t and 'ahead' in t for t in r['seen']) and r['mats'] >= 3, 'from a few metres away the player learns that the doors are open and where to step', r['seen'])
    r = page.evaluate("""() => { const s = stops.find(s => s.path.line == 'bus' && !(s.group?.length > 1)), L = s.path, at = (s.s - 17 + L.len) % L.len, v = fleet.filter(v => v.path === L).sort((a, b) => L.ahead(a.s, at) - L.ahead(b.s, at))[0]; standAt(L, at, L.kerb(at) + 1);
        for (let i = 0; i < 9000 && L.ahead(v.s, at) > 60; i++) roll(); v.wave(at); for (let i = 0; i < 900 && !v.extra; i++) roll(); roll(30); return [v.extra, arrivals(s)[0]]; }""")
    check(r == [True, 0], 'also when it was waved down a few steps before the stop', r)
    r = page.evaluate("""() => { const out = []; for (const [kind, seed] of [['tram', 2], ['trolley', 5], ['bus', 7]]) { const [v, L, s] = ahead(kind, seed); standAt(L, s, 0); let from = 0, told = '', i = 0;
        for (; i < 6000; i++) { roll(); if (tip().includes('in the way')) told = tip(); const d = L.ahead(v.s, s); if (!from && d < 60) from = G.time; if (d > 1000) break; } out.push([v.path.name, Math.round(G.time - from), told, i < 6000]); } return out; }""")
    check(all(x[1] < 110 and x[2] and x[3] for x in r), 'whoever stands in the lane is asked to step aside, and nothing waits for ever: not the vehicle, not the cars before it', r)
    r = page.evaluate("""() => { const o = [...standing.values()].flat().filter(o => o.ride && paths.some(L => (L.passes ? L.passes(o.x, o.z, 11) : [L.nearest(o.x, o.z)].filter(q => Math.hypot(L.p[q | 0][0] - o.x, L.p[q | 0][1] - o.z) < 11)).some(s => !L.stops.some(q => Math.min(L.ahead(q.s, s), L.ahead(s, q.s)) < 30))))[0]; if (!o) return null;
        Object.assign(G.p, {x: o.x - Math.sin(o.yaw), z: o.z - Math.cos(o.yaw), yaw: o.yaw}); G.hud(); for (let i = 0; i < 9000 && !a0().startsWith('Wave'); i++) roll(); const b = document.getElementById('a1'); return [a0(), b.hidden ? '' : b.textContent]; }""")
    check(r and r[0].startswith('Wave') and r[1].split()[0] in ('Take', 'Borrow'), 'a bicycle within reach does not hide the wave button', r)


def stop_card(page):
    """Every line at a stop on the card and the board; how often vehicles come and whether they bunch; every year."""
    for year in (2026, 2000, 1992):
        if year != 2026: page.goto(page.url.split('?')[0] + f'?test&year={year}'); page.wait_for_function('window.G && G.ready', timeout=180000); page.evaluate(HELPERS + ";G.start(); document.getElementById('title').hidden = true; adv(4)")
        page.evaluate(WAVES)
        r = page.evaluate("""() => { let bad = [], two = 0, ends = new Set(); for (const s of stops) { Object.assign(G.p, {x: s.sx, z: s.sz}); G.hud(); const want = stops.filter(q => Math.cos(q.yaw - s.yaw) > .5 && Math.hypot(q.sx - s.sx, q.sz - s.sz) < 18).map(q => q.path.S.no).sort().join(),
              rows = [...document.querySelectorAll('#ttl p')].filter(p => !p.hidden), got = rows.map(p => p.querySelector('b').textContent).sort().join(); if (got !== want || rows.some(p => !/^to [A-Z]/.test(p.querySelector('.to').textContent))) bad.push(s.path.name + ' ' + s.name + ': ' + got + ' not ' + want); two += rows.length > 1; s.group?.forEach(q => ends.add(q.path.S.no + ' ' + q.to)); }
            return {bad, two, ends: ends.size, lines: paths.length}; }""")
        check(not r['bad'] and r['two'] > 40 and r['ends'] == 2 * r['lines'], f'{year}: the card lists every line that calls at a stop, and where it goes', r['bad'][:4] or f"{r['two']} stops with two lines")
        r = page.evaluate("""() => { Object.assign(G.p, {x: 2646, z: 2440, top: true}); const at = new Map(stops.map(s => [s, []])), was = fleet.map(v => 0); let still = fleet.map(() => 0), worst = 0;
            for (let i = 0; i < 24000; i++) { G.time += .05; fleet.forEach((v, j) => { const a = v.s; v.update(.05, G); still[j] = v.s === a ? still[j] + .05 : 0; worst = Math.max(worst, still[j]); if (v.dwell > 9 && was[j] <= 0) at.get(v.next).push(G.time); was[j] = v.dwell; }); if (i % 4 == 0) updateCars(.2, G); }
            const o = {}; for (const L of paths) { const g = L.stops.flatMap(s => at.get(s).slice(1).map((t, i) => t - at.get(s)[i])).sort((a, b) => a - b); o[L.name] = [L.S.n, Math.round(g.reduce((a, b) => a + b, 0) / g.length), Math.round(g[g.length * .95 | 0]), Math.round(100 * g.filter(t => t < 45).length / g.length)]; } return [o, worst]; }""")
        slow = {k: v for k, v in r[0].items() if v[1] > (400 if k == 'Bus 12' else 185) or v[3] > 6}
        check(not slow, f'{year}: vehicles come about every two and a half minutes and seldom right behind one another', {k: f'{v[0]} vehicles, every {v[1]} s, 95% under {v[2]} s, {v[3]}% bunched' for k, v in (slow or r[0]).items()})
        check(r[1] < 40, f'{year}: none stands still for long', f'{r[1]:.0f} s')


def first_minute(page):
    """The first message sends the player to the stop and names its lines; waving is taught once and remembered."""
    see = """n => { const o = []; let was = ''; for (let i = 0; i < n; i++) { G.step(.05); const t = document.getElementById('tA').textContent + ' / ' + document.getElementById('tB').textContent; if (t !== was) { was = t; o.push([Math.round(G.time - G.began), t]); } } return o; }"""
    url = page.url
    for year in ('', 2000, 1992):
        p = open_game(page.context.browser, url + (f'&year={year}' if year else ''), width=390, height=844, mobile=True)
        r = p.evaluate(see, 1200)
        stop, wave = [x for x in r if x[1].startswith('Stop ')], [x for x in r if 'Wave' in x[1]]
        want = 'Trolleybus 5 and bus 12 stop there' if not year else 'Trolleybus 5 stops there'
        check(len(stop) == 1 and stop[0][0] < 8 and 'Stop 125 m' in stop[0][1] and want in stop[0][1], f"{year or 'today'}: the first message names the stop and its lines", stop)
        check(len(wave) == 1 and wave[0][0] <= 60, f"{year or 'today'}: waving is taught in the first minute", wave)
        if year: p.context.close(); continue
        check(p.evaluate("JSON.parse(localStorage.getItem('almaty-lines-v2'))?.taught?.wave") == 1, 'the save remembers the lesson')
        p.reload(); p.wait_for_function('window.G && G.ready', timeout=90000); p.evaluate(HELPERS + ";G.start(); document.getElementById('title').hidden = true; 0")
        r = p.evaluate(see, 1200); check(any(x[1].startswith('Stop ') for x in r) and not any('Wave' in x[1] for x in r), 'and it is not given again', [x[1][:30] for x in r]); p.context.close()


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


def streets(page):
    """Aryks, river banks, pavements and the shared pools of trees and lamps."""
    page.evaluate("() => { window.goto = async (x, z) => { G.go({sx: x, sz: z, yaw: 0}); await G.settle(); adv(3); }; }")
    r = page.evaluate("""async () => { await goto(-122, 285); const c = city().at(-122, 285), q = c.d.aryks.reduce((a, b) => b.length > a.length ? b : a);
      // the middle of its longest straight piece without a slab
      let best = null; for (let i = 2; i + 3 < q.length; i += 2) for (let t = .1; t < .95; t += .05) {
        const x = c.x + (q[i] + (q[i + 2] - q[i]) * t) / 10, z = c.z + (q[i + 1] + (q[i + 3] - q[i + 1]) * t) / 10; if (W.city.groundAt(x, z) < 0) best = [x, z, q[i + 2] - q[i], q[i + 3] - q[i + 1]]; }
      const [x, z, u, v] = best, l = Math.hypot(u, v), p = G.p; Object.assign(p, {x: x - v / l * 2, z: z + u / l * 2, y: .14, mx: 0, mz: 0, yaw: Math.atan2(v, -u)}); adv(3);
      let lo = 9; key('KeyW', 1); for (let i = 0; i < 60; i++) { G.step(.05); lo = Math.min(lo, p.y); } key('KeyW', 0); adv(10);
      return {lo, y: p.y, far: Math.hypot(p.x - x, p.z - z)}; }""")
    check(r['lo'] < 0 and r['y'] >= 0 and r['far'] > 1.5, 'an aryk is a real channel: you step down into it and out again', f"{r['lo']:.2f} m")
    r = page.evaluate("""async () => { await goto(-1945, 1250); const p = G.p, bad = []; let n = 0;
      for (const c of W.city.c.values()) if (c.nearG) for (const q of c.d.rail || []) for (let i = 1; i + 3 < q.length; i += 2) {
        const ax = c.x + q[i] / 10, az = c.z + q[i + 1] / 10, bx = c.x + q[i + 2] / 10, bz = c.z + q[i + 3] / 10, l = Math.hypot(bx - ax, bz - az); if (l < 3) continue;
        const nx = (bz - az) / l, nz = (ax - bx) / l; Object.assign(p, {x: (ax + bx) / 2 + nx, z: (az + bz) / 2 + nz, y: .14, mx: 0, mz: 0, yaw: Math.atan2(-nx, -nz)});
        key('KeyW', 1); for (let k = 0; k < 25; k++) G.step(.05); key('KeyW', 0); n++; if (W.city.on('river', p.x, p.z)) bad.push([p.x, p.z]); if (n > 60) return [n, bad]; }
      return [n, bad]; }""")
    check(r[0] > 20 and not r[1], 'railings keep the walker out of the Esentai, on banks and bridges', f'{r[0]} places tried')
    r = page.evaluate("""() => { let n = 0, on = 0; for (const e of net.edges) { if (e.k > 4 || e.len < 30) continue; for (const s of e.one ? [0] : [0, 1]) { n++; on += e.f[s] > 0; } } return on / n; }""")
    check(r > .9, 'people have a place to walk beside the main streets', f'{r * 100:.0f}%')
    r = page.evaluate("""async () => { await goto(-105, 506); let n = 0, road = 0, median = 0; for (let i = 0; i < 1200; i++) { G.step(.05); if (i % 40) continue;
      for (const p of peds) if (p.line?.o?.e) { n++; road += W.city.on('road', p.x, p.z); const l = p.line; median += !l.o.e.f[(l.side > 0) === !!l.d ? 0 : 1]; } } return [n, road / n, median]; }""")
    check(r[0] > 150 and r[1] < .25 and not r[2], 'walkers keep to the pavements except to cross', f'{r[1] * 100:.0f}% on the road')
    r = page.evaluate("""async () => { await goto(-105, 506); draw(); const a = {}; for (const n in pools.all) a[n] = pools.all[n].mesh.count; const near = [...W.city.c.values()].filter(c => c.nearG).length;
      const keys = new Set(Object.values(pools.all).flatMap(p => [...p.lists.keys()])); await goto(600, 1486); draw(); await goto(-105, 506); draw();
      const same = Object.keys(a).filter(n => pools.all[n].mesh.count !== a[n]); let stray = 0; for (const p of Object.values(pools.all)) for (const k of p.lists.keys()) { const c = W.city.c.get(k.replace('n', '')); if (!c || !(c.nearG || c.farG)) stray++; }
      return {trees: a.high0 + a.low0 + a.far0, lamps: a.lamp, near, same, stray}; }""")
    check(r['trees'] > 50 and r['lamps'] > 3, 'street trees and lamps are there', f"{r['trees']} trees, {r['lamps']} lamps in view")
    check(not r['same'] and not r['stray'], 'going away and coming back leaves the same trees and lamps, and none left over', r['same'])

    r = page.evaluate("""async () => { const S = map.chunk, bad = [], n = { trees: 0, posts: 0, moved: 0 }, jobs = [];
      for (let i = map.i0; i < map.i1; i++) for (let j = map.j0; j < map.j1; j++) jobs.push([i, j]);
      const one = async ([i, j]) => { const k = i + '_' + j, d = await (await fetch(`data/c/${k}.json`)).json(), c = { x: i * S, z: j * S, d, low: lookup(d) }, P = furniture().get(k);
        const look = (what, x, z) => { if (onSurface(c, 'road', x, z)) bad.push([what, Math.round(x), Math.round(z)]); };
        for (const [x, z] of d.trees) { n.trees++; look('tree', c.x + x / 10, c.z + z / 10); }
        for (const w of ['bench', 'bin']) for (const [x, z] of d[w] || []) look(w, c.x + x / 10, c.z + z / 10);
        if (P) for (const w of ['lamps', 'lanterns', 'poles']) { n.moved += P[w].filter(q => onSurface(c, 'road', q[0], q[1])).length; for (const [x, z] of offRoad(c, P[w])) { n.posts++; look(w, x, z); } } };
      await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (jobs.length) await one(jobs.pop()); }));
      return { n, bad: bad.length, some: bad.slice(0, 8) }; }""")
    check(r['n']['trees'] > 50000 and r['n']['posts'] > 5000 and not r['bad'], 'on the whole map no tree, lamp, signal, bench or bin stands in the carriageway',
          f"{r['n']['trees']} trees, {r['n']['posts']} posts, {r['n']['moved']} of them moved or left out; {r['bad']} wrong {r['some']}")
    r = page.evaluate("""async () => { await goto(-161, 1500); let n = 0, bad = 0; for (const k of ['lamp', 'lantern', 'signal']) for (const l of pools.all[k].lists.values())
        for (let i = 0; i < l.n; i++) { n++; bad += W.city.on('road', l.m[i * 16 + 12], l.m[i * 16 + 14]); } return [n, bad]; }""")
    check(r[0] > 50 and not r[1], 'the posts that are drawn are those', f'{r[0]} looked at')
    r = page.evaluate("""async () => { await goto(189, 566); let n = 0, bad = 0; for (const c of W.city.c.values()) if (c.nearG) for (const m of c.nearG.children) {
        const g = m.geometry; if (m.material !== KCX.M.conc || !g.attributes.normal) continue; const p = g.attributes.position.array, q = g.attributes.normal.array, I = g.index.array;
        for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]);
          const d = (u[1] * v[2] - u[2] * v[1]) * q[a] + (u[2] * v[0] - u[0] * v[2]) * q[a + 1] + (u[0] * v[1] - u[1] * v[0]) * q[a + 2]; n++; bad += d < -1e-5; } } return [n, bad]; }""")
    check(r[0] > 5000 and not r[1], 'kerbs and channels are solid stone: every face looks outwards', f'{r[0]} faces')
    r = page.evaluate("""async () => { const out = []; for (const [sx, sz, yaw] of [[106, 1262, 1.5], [1405, 380, .2], [626, 545, 0]]) { G.go({sx, sz, yaw}); await G.settle(); adv(6); draw(); out.push(G.renderer.info.render.calls); } return out; }""")
    check(max(r) < 300, 'ordinary street views stay under 300 draw calls', r)


def facades(page):
    """Ordinary buildings: right floors, believable colours and mix, solid, the same every time, painted only when seen."""
    r = page.evaluate("""async () => { G.go({sx: 180, sz: 300, yaw: .1}); await G.settle(); draw(); const M = KCX.M;
      return {walls: M.walls && city() && [...city().c.values()].some(c => c.nearG), old: M.facades.filter(m => m.map && m.map.version > 0).length, all: M.facades.length}; }""")
    check(r['walls'] and r['old'] < r['all'] / 5, 'wall textures are painted only when a building that wears them is seen', f"{r['old']} of {r['all'] - 1} older ones")
    r = page.evaluate("""() => { let walls = 0, cut = 0, dark = 0, floors = new Set();
      for (const c of city().c.values()) for (const g of [c.nearG, c.farG]) g && g.traverse(m => { const s = m.geometry?.attributes.sty; if (!s || m.parent.userData.cull?.some(q => q.m === m)) return;
        const u = m.geometry.attributes.uv, k = m.geometry.attributes.color;
        for (let i = 0; i < s.count; i += 4) { walls++; const top = u.getY(i + 2), b = u.getX(i + 1); if (Math.abs(top - Math.round(top)) > .01 || top > s.getY(i) + .01 || Math.abs(b - Math.round(b)) > .01) cut++;
          if (k.getX(i) * .3 + k.getY(i) * .6 + k.getZ(i) * .1 < .12) dark++; floors.add(s.getY(i)); } });
      return {walls, cut, dark, floors: floors.size}; }""")
    check(r['walls'] > 2000 and r['cut'] == 0, 'every wall shows whole floors and whole windows', f"{r['walls']} walls, {r['cut']} cut")
    check(r['dark'] == 0, 'no wall is painted nearly black', r['dark'])
    r = page.evaluate("""() => { const n = {}; let all = 0, pitched = 0, trade = 0; for (const c of city().c.values()) for (const q of c.d?.buildings || []) { n[q.s] = (n[q.s] || 0) + 1; all++; pitched += !!q.r; trade += (q.w || []).length; }
      return {kinds: Object.keys(n).length, most: Math.max(...Object.values(n)) / all, pitched: pitched / all, trade}; }""")
    check(r['kinds'] >= 12 and r['most'] < .4, 'the centre mixes many types of building', f"{r['kinds']} types, commonest {r['most'] * 100:.0f}%")
    check(.25 < r['pitched'] < .85, 'many roofs are pitched, not all', f"{r['pitched'] * 100:.0f}%")
    check(r['trade'] > 50, 'cafes, banks and pharmacies from the map are on their buildings', r['trade'])
    r = page.evaluate("""async () => { const of = async (f, id) => (await (await fetch(`data/c/${f}.json`)).json()).buildings.find(q => q.id == id);
      return {odd: [!!(await of('2_1', 'w50898920')).r, !!(await of('1_-1', 'w50568033')).r, !!(await of('1_2', 'w50898905')).r], radchenko: (await of('1_-5', 'w27482800')).c}; }""")
    check(all(r['odd']), 'houses with odd corners that are hipped on the map have a pitched roof', r['odd'])
    check(r['radchenko'] == '#c5d8c8', 'a fact in data/facts/buildings.json beats the map', r['radchenko'])
    r = page.evaluate("""async () => { let n = 0, float = 0, off = 0, worst = 0; const bad = [];
      const keys = []; for (let i = map.i0; i < map.i1; i++) for (let j = map.j0; j < map.j1; j++) keys.push(i + '_' + j);
      for (const d of await Promise.all(keys.map(async k => (await fetch(`data/c/${k}.json`)).json())))
        for (const q of d.buildings) { const a = chimney(q); if (!a) continue; n++; const { p, t } = q.r; let miss = false, gap = -9;
          // the four corners of the foot against the roof triangles above or below them, in metres
          for (const [u, w] of [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]]) { const x = a.x + u, z = a.z + w; let y = null;
            for (let i = 0; i < t.length; i += 3) { const [A, B, D] = [0, 1, 2].map(j => [0, 1, 2].map(m => p[t[i + j] * 3 + m] / 10)),
                area = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); if (Math.abs(area) < 1e-6) continue;
              const v = ((x - A[0]) * (D[1] - A[1]) - (z - A[1]) * (D[0] - A[0])) / area, s = ((B[0] - A[0]) * (z - A[1]) - (B[1] - A[1]) * (x - A[0])) / area;
              if (v > -1e-6 && s > -1e-6 && v + s < 1 + 1e-6) y = Math.max(y ?? -9, A[2] + v * (B[2] - A[2]) + s * (D[2] - A[2])); }
            if (y === null) miss = true; else gap = Math.max(gap, a.y - y); }
          off += miss; if (gap > 0) float++; worst = Math.max(worst, gap); if ((miss || gap > 0) && bad.length < 4) bad.push(q.id); }
      return {n, float, off, worst, bad}; }""")
    check(r['n'] > 5000 and not r['float'] and not r['off'], 'every chimney stands in the roof of its house',
          f"{r['n']} chimneys, {r['float']} float by up to {max(0, r['worst']):.1f} m, {r['off']} beyond the roof {r['bad']}")
    r = page.evaluate("""() => { const C = city(), c = C.at(180, 300), sum = () => { let h = 0; c.nearG.traverse(m => { const p = m.geometry?.attributes.position; if (p && !m.isInstancedMesh) for (let i = 0; i < p.array.length; i++) h = (h * 31 + p.array[i] * 100) % 1e9; }); return h; };
      const a = sum(); C.drop(c, 'nearG'); const t = performance.now(); C.make(c, true); return [a === sum(), performance.now() - t]; }""")
    check(r[0], 'a block looks the same every time it is built', f'{r[1]:.0f} ms to build')
    r = page.evaluate("""() => { let tried = 0, through = 0; const C = city();
      for (const c of C.c.values()) { if (!c.nearG) continue;
        for (const q of c.d.buildings) { if (!q.f || q.b || q.h < 5 || tried > 24) continue; const i = q.f[0] * 2, n = q.p.length,
            a = [c.x + q.p[i] / 10, c.z + q.p[i + 1] / 10], b = [c.x + q.p[(i + 2) % n] / 10, c.z + q.p[(i + 3) % n] / 10], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l;
          const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; tried++; Object.assign(G.p, {x: x + nx * 3, z: z + nz * 3, mx: 0, mz: 0, yaw: Math.atan2(-nx, -nz), top: false}); key('KeyW', 1); adv(80, .05); key('KeyW', 0);
          if (((G.p.x - x) * nx + (G.p.z - z) * nz) < 0 && Math.hypot(G.p.x - x, G.p.z - z) < l / 2) { through++;  } } }
      return [tried, through]; }""")
    check(r[0] > 10 and r[1] == 0, 'the player cannot walk through the front of a house', f'{r[0]} tried, {r[1]} walked through')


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


def eras(page):
    """The city in 2000 and in 1990-95: names, buildings, cars, kiosks, choosing a period, the first cable car."""
    look = """() => ({
        name: map.names.filter(n => n == 'tole-bi').map(n => label(n).name)[0], furm: map.names.filter(n => n == 'nazarbayev').map(n => label(n).name)[0],
        cars: cars.length, kiosks: kiosks().length, plates: plates().length, places: LANDMARKS.map(l => l.id), cabins: cabins.length, year: document.getElementById('era').textContent })"""
    # is there a wall within 15 m, going east or south
    hit = """async ([x, z]) => { G.go({sx: x, sz: z, yaw: 0}); await G.settle();
      for (let d = -15; d < 15; d += .5) for (const p of [{x: x + d, z}, {x, z: z + d}]) if (pushOut(p, .5)) return true; return false; }"""
    tower, mosque = [-2215, 2086], [788, -1381]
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
    q = p.evaluate('() => [G.p.x, G.p.z, map.names.some(n => label(n).name == "Komsomolskaya Street")]')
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
    p.evaluate("tap('era')")
    for _ in range(20):      # it fades out; a busy computer takes longer over it. The message itself would stay 4 s and more
        if p.evaluate("getComputedStyle(document.getElementById('toast')).opacity") == '0': break
        p.wait_for_timeout(150)
    check(p.evaluate("document.getElementById('toast').classList.contains('on') && getComputedStyle(document.getElementById('toast')).opacity") == '0', 'messages stay away while the period is being chosen')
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


def people(page):
    """Walkers fill the streets, obey the lights, use the stops, and never pop up in front of the player."""
    page.evaluate("""async () => { window.at = async (x, z, yaw, n) => { G.go({sx: x, sz: z, yaw}); await G.settle(); adv(n); };
      window.near = r => peds.filter(w => w.on && Math.hypot(w.x - G.p.x, w.z - G.p.z) < r); }""")
    r = page.evaluate("""async () => { await at(150, 100, 0, 40); const m = near(130); let kin = 0;
      for (const w of m) if (w.lead && Math.hypot(w.x - w.lead.x, w.z - w.lead.z) < 2.5) kin++;
      return {n: m.length, kin, looks: new Set(m.map(w => w.look.h.toFixed(3) + w.look.summer.top + w.look.style)).size, bad: peds.some(w => !Number.isFinite(w.x + w.z + w.yaw + w.ph)) }; }""")
    check(r['n'] >= 60 and not r['bad'], 'a busy place is full of people', r['n'])
    check(r['looks'] > .95 * r['n'] and r['kin'] > 5, 'they differ from one another, and some walk together', r)
    r = page.evaluate("""async () => { await at(-84, -672, -1.8, 20); let wet = 0, n = 0; for (let i = 0; i < 60; i++) { adv(1);
      for (const w of near(110)) { n++; if (W.city.on('water', w.x, w.z)) wet++; } } return {wet, n}; }""")
    check(r['n'] > 600 and r['wet'] < .004 * r['n'], 'nobody wades through the fountain on the Arbat', r)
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
    r = page.evaluate("""async () => { const v = fleet[0]; G.boardV(v, false); adv(40); const n = peds.filter(w => w.on && w.mode == 'ride' && w.place.v === v).length, m = v.g.userData.marks.filter(r => r.visible).length;
      const y = Math.max(...peds.filter(w => w.on && w.mode == 'ride' && w.place.v === v).map(w => { const [a, b] = v.toLocal(w.x, w.z); return Math.abs(a); })); return [n, m, y]; }""")
    check(r[0] == r[1] and r[0] > 0 and r[2] < 1.2, 'every passenger on board has a figure in a seat', r)
    r = page.evaluate("""async () => { const t = performance.now(); for (let i = 0; i < 200; i++) updatePeds(.05, G); const ms = (performance.now() - t) / 200;
      G.winter = true; adv(120); draw(); G.winter = false; adv(120); return ms; }""")
    check(r < 4, 'moving everybody costs little', f'{r:.2f} ms a frame here')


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
    r = page.evaluate("""async () => { await track(60); adv(2); const b = G.bike, p = G.p, fx = Math.sin(b.head), fz = Math.cos(b.head), w = peds.find(w => w.on && w.mode == 'walk' && w.group && w.group.length == 1); b.v = 5; key('KeyW', 1); key('KeyB', 1); key('KeyB', 0); const rang = G.time - b.ring < .2; let near = 9;
      w.x = p.x + fx * 9 + fz * .2; w.z = p.z + fz * 9 - fx * .2; Object.assign(w, {on: true, mode: 'stop', pause: 60, group: [w]}); for (let i = 0; i < 60; i++) { G.step(.04); near = Math.min(near, Math.hypot(w.x - p.x, w.z - p.z)); } key('KeyW', 0); return {rang, near}; }""")
    check(r['rang'] and .75 < r['near'] < 3, 'the bell rings and a walker steps aside', f"{r['near']:.2f} m")
    r = page.evaluate("""async () => { const b = G.bike, p = G.p; let gap = 99, seen = 0;
      for (let t = 0; t < 4000 && seen < 4; t++) { G.step(.04); const c = cars.find(c => c.on && c.on === c.lane && c.lane.len - c.s > 45 && c.v > 6 && c.age > 2 && !(c.used)); if (!c) continue; c.used = seen++;
        p.x = c.x + Math.sin(c.yaw) * 22; p.z = c.z + Math.cos(c.yaw) * 22; b.head = c.yaw; b.v = 0; 
        for (let i = 0; i < 100; i++) { b.v = 0; G.step(.04); gap = Math.min(gap, Math.hypot(c.x - p.x, c.z - p.z)); } }
      return [seen, gap]; }""")
    check(r[0] >= 3 and r[1] > 2.4, 'cars stop behind the rider', f'closest {r[1]:.1f} m, {r[0]} cars')
    r = page.evaluate("""async () => { leaveBike(G); G.go(LANDMARKS[0]); await G.settle(); let seen = new Set(), idle = 0, far = 0, n = 0; const at = riders.map(r => [r.x, r.z]);
      for (let i = 0; i < 4000; i++) { G.step(.05); if (i % 200 == 199) riders.forEach((r, j) => { if (r.line) { n++; if (Math.hypot(r.x - at[j][0], r.z - at[j][1]) < 1) idle++; const q = {x: r.x, z: r.z}; if (W.city.pushOut(q, .1)) far++; } at[j] = [r.x, r.z]; }); }
      return {n, idle, far, on: riders.filter(r => r.line).length}; }""")
    n = page.evaluate("() => all().filter(o => METRO.clear(o.x, o.z)).length")
    check(n == 0, 'nothing stands on the stairs of the metro', n)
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


def bike_years(page):
    """Rental bicycles from 2016, scooters from 2019; before that a few private bicycles."""
    for year, want in ((1992, ['own']), (2000, ['own']), (2017, ['city', 'own']), (2026, ['city', 'own', 'scooter'])):
        old = open_game(page.context.browser, page.url + f'&year={year}', start=False)
        r = old.evaluate("() => { const a = [...standing.values()].flat().filter(o => o.ride); return [[...new Set(a.map(o => o.k))].sort(), a.length, [...new Set(riders.map(r => r.kind))].sort()]; }")
        check(r[0] == want and r[2] == want, f'{year}: the right bicycles and scooters stand about', f'{r[1]} in all')
        old.context.close()


def sound(page):
    """The sound starts only after a tap, goes off with its button, never clips and can be added to. Nobody listens:
    the scenes are rendered into buffers and measured (tools/soundcheck.py does all of them and writes WAV files)."""
    fresh = open_game(page.context.browser, page.url, start=False)
    check(fresh.evaluate('G.audio.ctx === null'), 'no audio before the player taps')
    fresh.click('#go')
    check(fresh.evaluate('!!G.audio.ctx'), 'the tap on the title screen starts the audio')
    fresh.click('#snd'); fresh.wait_for_timeout(500)
    r = fresh.evaluate('[G.audio.muted, G.audio.ctx.state]')
    check(r == [True, 'suspended'], 'the Sound button turns it off and lets the audio sleep', r)
    fresh.click('#snd'); fresh.wait_for_timeout(500)
    r = fresh.evaluate('[G.audio.muted, G.audio.ctx.state]')
    check(r == [False, 'running'], 'and on again', r)
    r = fresh.evaluate("""async () => { const c = G.audio.ctx; await c.suspend(); G.stop = true; let n = 0;
      for (const k of ['createOscillator', 'createBufferSource']) { const f = c[k].bind(c); c[k] = () => (n++, f()); }
      for (let i = 0; i < 200; i++) G.step(.05); G.sound('ding'); return [c.state, n]; }""")
    check(r == ['suspended', 0], 'nothing piles up while the phone holds the audio', r)
    fresh.context.close()
    page.set_default_timeout(120000)
    for name in ('street', 'tram', 'in_tram', 'bells'):
        r = measure(page, name, 4)
        check(r['peak'] < .98 and r['hot'] < .98, f'{name}: nothing clips', f"peak {r['peak']:.2f}, before the limiter {r['hot']:.2f}")
        check(-45 < r['rms'] < -12, f'{name}: neither silent nor too loud', f"{r['rms']:.0f} dB")
        if name == 'in_tram': check(r['cut'] < 2000, 'inside a tram with the doors shut the street is muffled', f"{r['cut']:.0f} Hz")
        if name == 'street': check(r['cut'] > 10000, 'and outside it is not', f"{r['cut']:.0f} Hz")
    r = page.evaluate("""async () => { let steps = 0, built = 0, ran = 0, shot = 0;
      G.audio.surface(() => { steps++; return null; });
      G.audio.layer({ build: () => ++built, update: () => ran++ });
      G.audio.one('test-chime', (kit, at, a, to) => { shot++; kit.tone(880, 0, .3, .1 * a, 'sine', to); });
      G.ride = null; G.go({sx: -7, sz: 101, yaw: 0}); adv(20); key('KeyW', 1);
      await G.audio.render(2, () => { for (let i = 0; i < 4; i++) G.step(.04); G.sound('test-chime'); });
      key('KeyW', 0); return {steps, built, ran, shot}; }""")
    check(2 <= r['steps'] <= 8, 'walking makes footsteps, a few a second', f"{r['steps']} in 2 s")
    check(r['built'] >= 1 and r['ran'] > 5 and r['shot'] > 5, 'other systems can add their own sounds', r)


def lineside(page):
    """Every metre of tram and trolleybus line has a wire above it; shelters and signs stand off asphalt and aryks. Every year."""
    import json, numpy as np, shapely
    root = harness.ROOT / 'public/data'; size = json.loads((root / 'city.json').read_text())['chunk']; tri = []
    for f in (root / 'c').glob('*.json'):
        g = json.loads(f.read_text())['ground']; o = np.array(f.stem.split('_'), int) * size
        tri += [np.array(g.get(n, [])).reshape(-1, 3, 2) / 10 + o for n in ('road', 'service', 'water', 'aryk')]
    wet = shapely.STRtree(shapely.polygons(np.concatenate(tri)))
    for year in (2026, 2000, 1992):
        page.goto(page.url.split('?')[0] + f'?test&year={year}'); page.wait_for_function('window.G && G.ready', timeout=180000)
        r = page.evaluate("""() => { const w = []; stops[0].sign.parent.traverse(m => { if (!m.isLineSegments || m.parent.name != 'wires') return;
            const a = m.geometry.attributes.position, o = m.matrixWorld.elements; for (let i = 0; i < a.count; i++) { const x = a.getX(i) + o[12], z = a.getZ(i) + o[14]; w.push([x, a.getY(i) + o[13] - H(x, z), z]); } });
          return {w, lines: paths.filter(p => p.line != 'bus').map(p => [p.name, p.p]), stops: stops.map(s => [s.path.name + ' ' + s.name, s.x, s.z, s.rx, s.rz, s.hw, s.quiet, s.signX, s.signZ])}; }""")
        w = np.array(r['w']).reshape(-1, 2, 3); w = w[np.all(abs(w[:, :, 1] - 5.75) < .02, axis=1)][:, :, [0, 2]]; tree = shapely.STRtree(shapely.linestrings(w))
        bare = {n: len(p) - len(set(tree.query(shapely.points(p), predicate='dwithin', distance=.8)[0])) for n, p in r['lines']}
        check(len(w) > 1000 and max(bare.values()) < 5, f'{year}: a wire hangs above every metre of track', bare)
        shape, name = [], []
        for n, x, z, rx, rz, hw, quiet, sx, sz in r['stops']:
            shape.append(shapely.Point(sx, sz)); name.append(n + ' sign')
            if not quiet: shape.append(shapely.Polygon([(x + rx * (hw + u) + rz * v, z + rz * (hw + u) - rx * v) for u, v in ((1.95, -2.3), (1.95, 2.3), (3.55, 2.3), (3.55, -2.3))])); name.append(n + ' shelter')
        bad = sorted({name[i] for i in wet.query(shape, predicate='intersects')[0]})
        check(not bad, f'{year}: shelters and stop signs stand on pavement', '; '.join(bad) or f'{len(shape)} looked at')


def places(page):
    """Nobody arrives inside a wall, or in a building seen from within"""
    r = page.evaluate("() => LANDMARKS.filter(l => !['gondola', 'koktobe'].includes(l.id)).map(l => [l.id, l.sx, l.sz])")
    import sys; sys.path.insert(0, str(harness.ROOT / 'tools/osm'))
    from clear import footprints
    from shapely.geometry import Point
    walls = [g for _, g in footprints()]
    bad = [i for i, x, z in r if any(g.distance(Point(x, z)) < .6 for g in walls)]
    check(len(r) > 15 and not bad, 'every place is reached in the open', bad or f'{len(r)} places')
    grass = """async ([x, z]) => { G.go({sx: x, sz: z, yaw: .1}); await G.settle(); adv(1); draw(); G.undergrowth(); let r = [...W.city.c.values()].find(q => q.nearG).nearG; while (r.parent) r = r.parent;
      let n = 0; r.traverse(o => { if (o.isInstancedMesh && o.name == 'blades') n = o.count; }); return n; }"""
    lawn, arbat = page.evaluate(grass, [1066, 700]), page.evaluate(grass, [-100, -676])
    check(lawn > 100 and arbat < lawn, 'grass grows on lawns', [lawn, arbat])


GUIDED = """
window.words = (id) => { const e = document.getElementById(id); return e.hidden || e.offsetParent === null && !e.offsetWidth ? '' : e.innerText.replace(/\\s*\\n+\\s*/g, ' | '); };
window.at = async (id) => { const l = typeof id == 'string' ? LANDMARKS.find(l => l.id == id) : id; G.guide.end(); G.go(l); await G.settle(); adv(6); return l; };
/* somebody who looks only at the banner and the arrows: turns to where they point, walks, and presses what is offered */
window.plain = (id) => { const e = document.getElementById(id); return e.hidden || e.closest('[hidden]') ? '' : e.textContent; };      // no layout: quick enough to ask at every step
window.byRide = () => { for (const l of LANDMARKS) { G.guide.to({x: l.sx, z: l.sz, name: l.n}); const g = G.guide.state().draft?.legs; if (g && g.length == 3 && g[1].k == 'ride' && g[1].secs < 420) { tap('shgo'); return l; } } };      // a trip with one ride on the street
window.follow = async (until, max = 1500, run = true) => { const t0 = G.time, S = G.guide.state, seen = [], o = {seen, stuck: 0, queue: 0,      /* a car stood on the crossing: that is traffic, not a fault of the way */
      wet: 0, wall: 0, far: 0, wait: 0, rode: []}; let still = 0, n = 0, last = '';
  if (run) key('ShiftLeft', 1);
  while (!until() && G.time - t0 < max) { const s = S(), title = plain('gt'), a0 = plain('a0'), under = METRO.inside, u = under ? METRO.q : G.p, on = G.ride || METRO.ride || G.gon;
    const k = title.replace(/\\d+ (s|min)/, ''); if (k != last) { seen.push(last = k); }
    const offered = /^Board/.test(a0) && (/ is here/.test(title) && title.toLowerCase().includes(a0.slice(6).toLowerCase()) || /^Take the next/.test(title) || under && /rain/.test(title));
    if (!on && offered) { tap('a0'); G.step(.05); const r = G.ride ? G.ride.v.path.name : METRO.ride ? 'metro' : G.gon ? 'gondola' : ''; if (r && o.rode[o.rode.length - 1] != r) o.rode.push(r); continue; }
    if (on) { key('KeyW', 0); if (!until.stay && (/^Get off here/.test(title) && a0 == 'Step off' || a0 == 'Step out' && G.gon.c.o.end != G.gon.from)) tap('a0'); G.step(.05); if (!until.stay) for (let i = 0; i < 3; i++) G.step(.05); }
    else { const a = s.aim, d = a ? Math.hypot(a[0] - u.x, a[1] - u.z) : 0; if (d > .4) { G.p.yaw = Math.atan2(a[0] - u.x, a[1] - u.z); key('KeyW', 1); } else { key('KeyW', 0); o.wait += .05; }
      const x = u.x, z = u.z; G.step(.05); const m = Math.hypot(u.x - x, u.z - z); if (m < 5) o.far += m; still = d > .4 && m < .05 ? still + .05 : Math.max(0, still - .05);
      if (!under && !G.ride && !G.p.top && W.city.on('water', G.p.x, G.p.z)) o.wet += .05;
      if (still > 2) { if (!under && cars.some(c => c.on && Math.hypot(c.x - x, c.z - z) < 4)) o.queue++; else o.stuck++; still = 0; const n = o.stuck + o.queue, k = n % 2 ? 'KeyD' : 'KeyA'; key(k, 1); adv(10 + n * 3); key(k, 0); } }
    const r = G.ride ? G.ride.v.path.name : ''; if (r && o.rode[o.rode.length - 1] != r) o.rode.push(r);
    if (++n % 80 == 0) await new Promise(r => setTimeout(r, 0)); }
  key('KeyW', 0); key('ShiftLeft', 0); o.secs = Math.round(G.time - t0); o.far = Math.round(o.far); o.done = !!until(); return o; }; 0"""


def guided(page, **kw):
    page.wait_for_function('window.G && G.guide && G.guide.ready', timeout=60000)
    page.evaluate(GUIDED)
    return page


def guide(page):
    """Signs over the stops, "Nearest stop", the trail on the pavement; on a phone nothing covers the buttons."""
    page = guided(open_game(page.context.browser, page.url, width=390, height=844, mobile=True))
    r = page.evaluate("""() => { const p = G.guide.plan({x: -7, z: 101}, {x: 0, z: 100}); const far = stops.filter(s => !G.guide.plan({x: -7, z: 101}, {x: s.sx, z: s.sz, name: 's'})).map(s => s.path.name + ' ' + s.name);
      return [stops.length, far, METRO.WAYS.filter(w => { const [x, z] = w.out(0, -1.5); return !G.guide.plan({x: -7, z: 101}, {x, z, name: 'm'}); }).map(w => w.st.n.en + w.d.ref)]; }""")
    check(r[0] > 150 and not r[1] and not r[2], 'every stop and every metro entrance can be reached on foot or by a ride', r[1] + r[2] or r[0])
    more = page.evaluate("""() => { const shown = (id) => document.getElementById(id).getClientRects().length > 0; const b = ['tod', 'snow', 'rain', 'snd', 'era'], shut = b.filter(shown); tap('more'); const open = b.filter(shown);
      tap('more'); return [shut, open, b.filter(shown)]; }""")
    check(more[0] == [] and len(more[1]) == 5 and more[2] == [], 'phone: the five options hide behind one button and come out of it', more[1])
    r = page.evaluate("""async () => { await at('kbtu'); tap('near'); const rows = [...document.querySelectorAll('#shr button')].map(b => b.innerText.replace(/\\n+/g, ' ')), s = G.guide.state();
      const time = s.list.map(o => o.score); document.querySelector('#shr button').click(); adv(8); return {rows, time, sheet: words('sheet'), left: s.pick ? 1 : G.guide.state().trail.left, arrows: G.guide.state().trail.arrows.length, path: G.guide.path.length, title: words('gt')}; }""")
    check(len(r['rows']) == 3 and r['time'] == sorted(r['time']), 'the button lists three stops, the quickest first', ' / '.join(r['rows']))
    check(not r['sheet'] and r['arrows'] > 5 and r['path'] > 1 and r['title'], 'picking one closes the list and draws the way', f"{r['title']}, {r['arrows']} arrows")
    r = page.evaluate("""async () => { const out = [], where = []; for (const id of LANDMARKS.filter(l => !['gondola', 'koktobe'].includes(l.id)).map(l => l.id)) { const l = await at(id); tap('near'); const n = document.querySelectorAll('#shr button').length;
        for (let i = 0; i < n; i++) { if (i) { G.guide.end(); G.go(l); adv(4); tap('near'); } const b = document.querySelectorAll('#shr button')[i]; if (!b) continue; b.click(); adv(6);
          const L = G.guide.path; let bad = 0, len = -1.5; for (let k = 0; k + 1 < L.length && len < 80; k++) { const [ax, az] = L[k], [bx, bz] = L[k + 1], m = Math.hypot(bx - ax, bz - az);
              for (let s = 0; s < m && len + s < 80; s += .4) { if (len + s < 0) continue; const q = {x: ax + (bx - ax) * s / m, z: az + (bz - az) * s / m}, x = q.x, z = q.z; if (W.city.on('water', x, z) || pushOut(q, .3) && Math.hypot(q.x - x, q.z - z) > .1) { bad++; where.push([id, i, Math.round(x), Math.round(z)]); } } len += m; }
          out.push([id, i, bad, Math.round(len)]); } } return [out, where]; }""")
    r, where = r; bad = [q for q in r if q[2] > 1]
    check(len(r) > 50 and not bad, 'the trail goes round walls, blocks and pools', f'{len(r)} trails looked at, {len(bad)} blocked: {where[:6]}')
    r = page.evaluate("""async () => { await at('kbtu'); tap('near'); document.querySelector('#shr button').click(); adv(8); const T = () => G.guide.state().trail, a = T().line.map(p => [p[0], p[1]]);
      const p = G.p, o = T().point; const [x, z] = a[Math.min(3, a.length - 1)], d = Math.atan2(x - p.x, z - p.z) + Math.PI / 2; const q = {x: p.x + Math.sin(d) * 34, z: p.z + Math.cos(d) * 34}; p.x = q.x; p.z = q.z; adv(60);
      const l = T().line; return [Math.hypot(l[0][0] - p.x, l[0][1] - p.z), T().on, T().arrows.length ? Math.min(...T().arrows.map(a => Math.hypot(a[0] - p.x, a[1] - p.z))) : 99]; }""")
    check(r[1] and r[0] < 1 and r[2] < 12, 'who strays 34 m gets a new trail from where they are', [round(v, 1) if v is not True else v for v in r])
    r = page.evaluate("""async () => { G.guide.end(); const bad = []; let seen = 0, most = 0, dom = 0; const made = new MutationObserver(l => dom += l.length);
      for (const [x, z] of [[-138, 107], [231, 679], [-2050, 1690], [780, -960], [150, -560]]) { G.go({sx: x, sz: z, yaw: 0}); await G.settle(); adv(4);
        for (let k = 0; k < 16; k++) { G.p.yaw = k * Math.PI / 4; G.p.pitch = k > 7 ? .75 : 0; adv(8); draw(); const m = [...document.querySelectorAll('#marks .mk')].filter(e => !e.hidden && +e.style.opacity > .05); most = Math.max(most, m.length); seen += m.length;
          const row = [...document.querySelectorAll('#row button, #jump, #near, #more')].filter(e => e.getClientRects().length).map(e => [e.id, e.getBoundingClientRect()]);
          for (const e of m) { const a = e.getBoundingClientRect(); for (const [id, b] of row.filter(q => !['near', 'more'].includes(q[0]))) if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) bad.push([id, e.innerText]); } } }
      made.observe(document.getElementById('marks'), {childList: true, subtree: true}); for (let i = 0; i < 60; i++) { G.p.yaw += .0004; G.step(.016); } await 0; dom += made.takeRecords().length; return {seen, most, bad, dom}; }""")
    check(r['seen'] > 15 and r['most'] <= 6 and not r['bad'], 'signs float over the stops and never cover a button', {k: r[k] for k in ('seen', 'most', 'bad')})
    check(r['dom'] < 25, 'signs are moved, not made again', f"{r['dom']} page changes in a second")
    r = page.evaluate("""async () => { const g = G.guide.groups().find(g => g.name && Math.hypot(g.x + 138, g.z - 107) < 150), one = (d) => { G.p.x = g.x + d; G.p.z = g.z; G.p.yaw = -Math.PI / 2; adv(8); draw(); const s = [...document.querySelectorAll('#marks .mk')].filter(e => !e.hidden && parseInt(e.querySelector('em').textContent) <= d + 8 && parseInt(e.querySelector('em').textContent) >= d - 8); return s.length ? +s[0].style.opacity : 0; };
      G.go({sx: g.x + 60, sz: g.z, yaw: 0}); await G.settle(); return [one(60), one(20), one(5)]; }""")
    check(r[0] > .9 and 0 < r[1] < .8 and r[2] < .05, 'a sign fades out as one comes to the stop', r)
    page.context.close()


def guide_trip(page):
    """ "Take me there": the steps, the call one stop before, thinking again after a missed stop, metro and gondola."""
    guided(page)
    r = page.evaluate("""async () => { await at('spire'); G.guide.to(LANDMARKS.find(l => l.id == 'koktobe')); const steps = words('shr'); tap('shgo'); let dings = 0, said = ''; const f = G.sound; G.sound = (n, ...a) => { if (n == 'ding') dings++; return f(n, ...a); };
      const o = await follow(() => { if (!said && G.ride && /Your stop is next/.test(document.getElementById('toast').textContent)) said = words('strip'); return G.guide.state().mode != 'trip'; }, 2400); G.sound = f; return {...o, steps, said, dings, top: !!G.p.top}; }""")
    check('Take the gondola up' in r['steps'], 'the way to Kok-Tobe is told in steps', r['steps'])
    check(r['done'] and r['top'] and 'gondola' in r['rode'], 'following the banner alone leads up Kok-Tobe', f"{r['rode']}, {r['secs']} s, {r['far']} m on foot, stuck {r['stuck']} times")
    ride = next((q for q in r['rode'] if q != 'gondola'), None)
    check(not ride or 'Get off at the next stop' in r['seen'] and r['said'], 'the last stop but one is called out on board', r['said'])
    r = page.evaluate("""() => { const out = []; for (const v of fleet.filter(v => v.path.line == 'tram').slice(0, 8)) { const a = v.next; for (let i = 0; i < 9000 && v.next == a; i++) G.step(.05); const p = G.guide.plan({ride: v}, {x: a.sx, z: a.sz, name: 'x'}); const l = p?.legs[0];
        out.push([v.path.name, l && l.k == 'ride' ? [l.n, Math.round(l.secs)] : 'gets off', Math.round(p?.secs)]); } return out; }""")
    check(len(r) == 8 and all(q[1] == 'gets off' or q[1][0] < 15 for q in r), 'whoever asks just after the doors have shut is not sent all the way round the line', r)
    r = page.evaluate("""async () => { const T = G.guide; await at('kbtu'); if (!byRide()) return {};
      const on = await follow(() => !!G.ride, 1200); if (!G.ride) return {on}; const stay = () => T.state().trip?.count > 0; stay.stay = 1; const was = words('gt'); const o = await follow(stay, 900); return {on: on.done, was, o: o.done, toast: document.getElementById('toast').innerText, now: T.state().trip?.legs.map(l => l.k), title: words('gt')}; }""")
    check(r.get('on') is True and r.get('o') and 'That was your stop' in r['toast'] and r['now'], 'who stays on past the stop gets a new way', r)
    r = page.evaluate("""async () => { G.ride = null; await at('kbtu'); if (!byRide()) return null; const T = G.guide.state; await follow(() => /Wait here/.test(plain('gs')), 600); key('KeyW', 0); const n = T().trip.count || 0;
      let gone = 0; for (let i = 0; i < 40000 && !(T().trip.count > n); i++) { G.step(.05); gone ||= /is here/.test(plain('gt')) ? 1 : 0; if (/is here/.test(plain('gt')) === false && gone == 1) gone = 2; if (gone == 2 && i > 30000) break; } return [gone, T().trip.count || 0, words('gt')]; }""")
    check(r and r[0] and r[2], 'who lets a vehicle go is told of the next one', r)


def guide_ways(page):
    """Out of courtyards and up from the metro the arrow never points at a wall."""
    guided(page)
    # yards from which one can walk out, but whose nearest pavement lies behind a house
    r = page.evaluate("""async () => { const out = []; for (const [x, z] of [[-620, 420], [1128, 864], [-34, -383], [417, 361], [-57, -380], [-575, 399]]) { G.guide.end(); G.ride = null; G.go({sx: x, sz: z, yaw: 0}); await G.settle(); adv(4); tap('near'); document.querySelector('#shr button').click(); adv(2);
        const g = G.guide.state().pick.at, o = await follow(() => Math.hypot(G.p.x - g.x, G.p.z - g.z) < 4 || METRO.inside || G.ride, 240); if (METRO.inside) METRO.quit(); G.ride = null; out.push([x, z, o.done, o.secs, o.stuck]); } return out; }""")
    check(all(q[2] and q[4] < 4 for q in r), 'from a courtyard the arrows lead out through the gate, not at the wall', r)
    r = page.evaluate("""async () => { const out = []; for (const w of METRO.WAYS) { G.guide.end(); METRO.visit(w.st.k, 0, 0, 0); adv(6); const [x, z] = w.out(90, -60); G.guide.to({x, z, name: 'X'}, true); adv(4);
        await follow(() => !METRO.inside, 200); if (METRO.inside) { out.push([w.st.n.en, w.d.ref, 'not up']); continue; } await G.settle(); adv(12);
        const p = G.p, up = METRO.WAYS.map(q => [Math.hypot(q.x - p.x, q.z - p.z), q]).sort((a, b) => a[0] - b[0])[0][1], a = G.guide.state().aim, [ox, oz] = up.out(0, -5), t = G.time;
        const off = a ? Math.abs(((Math.atan2(a[0] - p.x, a[1] - p.z) - Math.atan2(ox - p.x, oz - p.z)) * 57.3 + 540) % 360 - 180) : 999;
        await follow(() => METRO.inside || Math.hypot(p.x - up.x, p.z - up.z) > up.L / 2 + 4 || !G.guide.state().mode, 40); out.push([up.st.n.en, up.d.ref, Math.round(off), METRO.inside ? 'down again' : 'out', Math.round(G.time - t)]); if (METRO.inside) METRO.quit(); } return out; }""")
    bad = [q for q in r if q[2] == 'not up' or q[2] > 20 or q[3] != 'out' or q[4] > 15]
    check(len(r) > 10 and not bad, 'who comes up from the metro is led up the stairs and out', bad or f'{len(r)} exits')


def guide_line(page):
    """The other direction of a line stops across the street and belongs to the same loop: the player is sent to the right one."""
    guided(page)
    for kind in ('tram', 'trolley', 'bus'):
        r = page.evaluate("""async kind => { const T = G.guide.state, S = stops.filter(s => s.path.line == kind); let a, o, b;
          for (const s of S) { const L = s.path, row = L.row, q = row.find(q => q !== s && Math.hypot(q.sx - s.sx, q.sz - s.sz) < 40 && L.ahead(q.s, s.s) > 1500 && L.ahead(s.s, q.s) > 3000); if (!q) continue;
            for (const h of [5, 4, 6]) { const e = row[(row.indexOf(s) + h) % row.length]; G.guide.end(); G.ride = null; G.go({sx: s.sx, sz: s.sz, yaw: 0}); G.guide.to({x: e.sx, z: e.sz, name: 'a friend'}, true); const l = T().trip?.legs.find(l => l.k == 'ride'); if (l && l.options.some(o => o.a === s)) { [a, o, b] = [s, q, l.b]; break; } } if (a) break; }
          if (!a) return null; await G.settle(); adv(6); const L = a.path; let wrong = 0, v = null;
          for (let i = 0; i < 20000 && !v; i++) { Object.assign(G.p, {x: a.sx, z: a.sz, mx: 0, mz: 0}); G.step(.05); v = fleet.find(v => v.path === L && v.next === o && v.door > .9 && v.dwell > 6 && !fleet.some(w => w !== v && w.door > .5 && Math.hypot(w.x - a.sx, w.z - a.sz) < 40)); }
          if (!v) return null; adv(3); wrong = / is here/.test(plain('gt')); const said = plain('gt'), wave = [G.guide.wants(v, o.s), G.guide.wants(v, a.s)]; const on = G.time; G.boardV(v); adv(8); const t = document.getElementById('toast').innerText, l = T().trip?.legs.map(l => l.k == 'ride' ? `${l.k} ${l.n ?? ''}` : l.k); G.ride = null; G.guide.end();
          return {line: L.name, at: a.name, far: Math.round(Math.hypot(o.sx - a.sx, o.sz - a.sz)), wrong, said, wave, t, l}; }""", kind)
        check(r and not r['wrong'] and r['wave'] == [False, True], f'{kind}: the vehicle that goes the other way is not offered', r)
        check(r and 'goes the other way' in r['t'] and r['l'], f'{kind}: who boards it all the same is told at once and gets a new way', r and [r['t'], r['l']])
    r = page.evaluate("""async () => { await at('bazaar'); const l = points().find(p => /Almaty-2/.test(p.name)); G.guide.to(l, true); const said = Math.round(G.guide.state().trip.secs), t = G.time; const o = await follow(() => G.guide.state().mode != 'trip', 2400); return {name: l.name, said, secs: o.secs, rode: o.rode, done: o.done, stuck: o.stuck, seen: o.seen.slice(-6)}; }""")
    check(r['done'] and r['secs'] < r['said'] * 1.6 + 120, 'Green Bazaar to Almaty-2 takes about as long as promised', r)


def guide_looks(page):
    """To look at the way to a second place, and to close it again, changes nothing about the trip that is running."""
    guided(page)
    r = page.evaluate("""async () => { await at('opera'); const place = (id) => LANDMARKS.find(l => l.id == id), T = G.guide.state, out = []; G.guide.to(place('tsum')); tap('shgo'); adv(8); out.push(plain('gt')); const legs = T().trip.legs.length;
      G.guide.to(place('spire')); adv(8); out.push(words('sheet').slice(0, 40), T().trip?.to.name); document.querySelector('#sheet header button').click(); adv(8); out.push(plain('gt'), T().trip?.to.name, words('sheet'), T().trip?.legs.length == legs);
      G.guide.to(place('spire')); adv(4); tap('shgo'); adv(8); out.push(T().trip?.to.name); G.guide.end(); G.guide.to(place('tsum')); document.querySelector('#sheet header button').click(); adv(4); out.push(T().mode, words('guide')); return out; }""")
    check(r[0] and r[3] == r[0] and 'Spire' in r[1] and r[2] == 'TsUM' and r[4] == 'TsUM' and r[5] == '' and r[6], 'a look at a second way, closed with the cross, leaves the trip as it was', r)
    check('Spire' in r[7] and r[8] == '' and r[9] == '', 'Start takes the second way; without a trip the cross leaves nothing behind', r[7:])
    r = page.evaluate("""async () => { await at('kbtu'); const first = byRide(); if (!first) return null; await follow(() => !!G.ride, 900); if (!G.ride) return null; adv(8); const was = plain('gt'), to = G.guide.state().trip.to.name; G.guide.to(LANDMARKS.find(l => l.id == 'spire')); adv(4); const during = plain('gt');
      document.querySelector('#sheet header button').click(); adv(4); return [was, during, plain('gt'), to, G.guide.state().trip.to.name]; }""")
    check(r and 'Get off' in r[0] and 'Get off' in r[1] and 'Get off' in r[2] and r[3] == r[4], 'the same on board', r)


def guide_metro(page):
    """Led down to the train, through the gates to the right side, and up at the right exit; the strip in every vehicle."""
    guided(page)
    for a, b in (('opera', 'circus'),):
        r = page.evaluate("""async ([a, b]) => { await at(a); const l = LANDMARKS.find(l => l.id == b), T = G.guide; T.to({x: l.sx, z: l.sz, name: l.n}); const legs = T.state().draft.legs.map(l => l.k); tap('shgo');
          let strip = ''; const o = await follow(() => { if (METRO.ride) strip ||= words('strip'); return T.state().mode != 'trip'; }, 2000); return {...o, legs, strip, off: Math.hypot(G.p.x - l.sx, G.p.z - l.sz)}; }""", [a, b])
        check(r['done'] and r['off'] < 12 and r['stuck'] < 8, f'{a} to {b}: the banner alone leads there', f"{r['legs']} {r['rode']}, {r['secs']} s, stuck {r['stuck']} times")
        check('metro' in r['legs'] and r['strip'].startswith('M |'), 'the strip shows the metro line', r['strip'])
    for kind in ('tram', 'trolley', 'bus'):
        r = page.evaluate("""async k => { G.guide.end(); let v; G.ride = null; for (let i = 0; i < 9000 && !(v = fleet.find(v => v.path.line == k && !v.driver && v.dwell > 2 && v.door > .9 && !v.extra)); i++) G.step(.05); G.boardV(v); let dings = 0; const f = G.sound; G.sound = (n, ...a) => { if (n == 'ding') dings++; return f(n, ...a); };
          const a = v.next; for (let i = 0; i < 6000 && v.next == a; i++) G.step(.05); adv(10); const s = words('strip'), t = document.getElementById('toast').innerText, n = v.next.name; for (let i = 0; i < 8000 && !(v.dwell > 0 && !v.extra); i++) G.step(.05); adv(8); G.sound = f;
          return {s, t, n, dings, on: !!G.ride, at: words('strip')}; }""", kind)
        n = re.sub(' (street|avenue)$', '', r['n'], flags=re.I)      # the map writes both Street and street
        check(f'Next {n}' in r['s'] and '→' in r['s'] and r['n'] in r['t'] and 'Now at' in r['at'] and r['dings'] >= 1, f'{kind}: the strip and the chime name the next stop', r)


def guide_years(page):
    """The guide works without the metro and with the lines of other years."""
    for year in (2000, 1992):
        page.goto(page.url.split('?')[0] + f'?test&year={year}'); page.wait_for_function('window.G && G.ready', timeout=180000)
        page.evaluate(harness.HELPERS + ';0'); page.evaluate("G.start(); document.getElementById('title').hidden = true; adv(4)"); guided(page)
        r = page.evaluate("""async () => { await at('kbtu'); tap('near'); const rows = words('shr'); document.querySelector('#shr button').click(); const o = await follow(() => !!G.ride, 400); const strip = (adv(8), words('strip'));
          G.ride = null; await at('opera'); G.guide.to(LANDMARKS.find(l => l.id == 'koktobe')); const legs = G.guide.state().draft.legs.map(l => l.k); return {rows, secs: o.secs, ok: o.done, strip, legs, ends: paths.map(p => p.heads.map(e => e[0]).join(' - '))}; }""")
        check(r['ok'] and 'Metro' not in r['rows'] and '→' in r['strip'], f'{year}: Nearest stop leads on board', f"{r['secs']} s; {r['strip']}")
        check('gondola' in r['legs'] and 'metro' not in r['legs'] and all(' - ' in e for e in r['ends']), f'{year}: a way up Kok-Tobe, and every line knows its ends', r['legs'])


def two_minutes(page):
    """From places in the centre somebody who runs, and looks only at Nearest stop and the arrows, is on board in about two minutes.
    It depends on what happens to come: two moments at each place. Over 70 starts about nine in ten took less than two minutes; whoever just misses one may need three."""
    guided(page)
    took = []
    for id in ('kbtu', 'opera', 'tsum', 'cathedral', 'bazaar', 'spire', 'arasan', 'library', 'academy', 'hotel'):
        for later in (0, 90):
            r = page.evaluate("""async ([id, later]) => { if (!LANDMARKS.some(l => l.id == id)) return null; await at(id); adv(later * 20); await at(id); const t = G.time; tap('near'); const row = document.querySelector('#shr button'), said = row.innerText.replace(/\\n+/g, ' '); row.click();
              const o = await follow(() => !!(G.ride || METRO.ride), 420); const by = G.ride ? G.ride.v.path.name : METRO.ride ? 'metro' : null; G.ride = null; if (METRO.inside) METRO.quit(); return {...o, secs: Math.round(G.time - t), said, by}; }""", [id, later])
            if r is None: check(False, f'{id} is a place'); continue
            print(f"       {id:10} {r['secs']:4} s  {r['by']}, {r['far']} m on foot, {r['wait']:.0f} s waiting, stuck {r['stuck']} times, {r['queue']} times behind a car   ({r['said']})", flush=True)
            took.append((r['secs'] if r['by'] else 999, id))
            check(r['by'] and r['stuck'] < 3 and r['wet'] < .5, f'{id}: the arrows lead on board, dry and without a wall in the way')
    late = [q for q in took if q[0] > 120]
    check(len(late) <= len(took) * .2, 'on board within two minutes at least 8 times out of 10', f'{len(took) - len(late)} of {len(took)}, the others {late}, the slowest {max(took)}')


# how much of the city is on the screen (1: all that fits), and how far its middle is from the middle of the screen, in screens
CITY = """(() => { const c = document.getElementById('mapc').getBoundingClientRect(), v = G.travel.view, m = G.map ?? map, f = (x, a, b, size) => { const h = size / 2 / v.k; return [Math.max(0, Math.min(b, x + h) - Math.max(a, x - h)) / Math.min(b - a, 2 * h), Math.abs(x - (a + b) / 2) * v.k / size]; };
  const [p, q] = [f(v.x, m.x0, m.x1, c.width), f(v.z, m.z0, m.z1, c.height)]; return [p[0] * q[0], Math.max(p[1], q[1]), v.x, v.z, v.k]; })()"""


def travel_map(page):
    """The city map: opening, closing, dragging, pinching, finding, tapping, going there; and that nothing hears a key behind it"""
    bad = page.evaluate("""async () => { const bad = []; for (const l of LANDMARKS) { if (l.top) continue; G.go(l); await G.settle(150); const p = G.p, C = W.city;
      for (const n of ['road', 'water', 'river', 'aryk']) if (C.on(n, p.x, p.z)) bad.push(l.n + ': ' + n); } return bad; }""")
    check(not bad, 'the place chosen for each sight is off roads and out of water', bad)
    shut = "() => document.getElementById('map').hidden"
    r = page.evaluate("""() => { const v = fleet.find(v => v.kind == 'tram'), hit = (...c) => c.forEach(c => { key(c, 1); key(c, 0); }); G.boardV(v, true); adv(4); const was = [G.tod, v.doorT, !!G.ride?.drive, G.view]; hit('KeyM');
      const open = !document.getElementById('map').hidden; hit('KeyT', 'KeyG', 'KeyF', 'KeyC', 'KeyV', 'KeyB', 'KeyE', 'Space'); const now = [G.tod, v.doorT, !!G.ride?.drive, G.view]; hit('KeyM'); return [open, was, now, document.getElementById('map').hidden]; }""")
    check(r[0] and r[3], 'M opens the map, also while driving, and M closes it')
    check(r[1] == r[2], 'behind the open map no key changes the time, opens doors or leaves the cab', f'{r[1]} -> {r[2]}')
    page.evaluate("G.ride.v.release(); G.ride = null; G.go(LANDMARKS[0])")
    ok = []
    for opens in ('mini', 'mapo'):
        for closes in ('Escape', 'mapx'):
            page.evaluate(f"tap('{opens}')"); a = page.evaluate(shut)
            page.evaluate("key('Escape', 1)" if closes == 'Escape' else "tap('mapx')"); ok.append(not a and page.evaluate(shut))
    check(all(ok), 'the small map and its label open the map; Escape and the button close it', ok)
    # a wide screen
    page.evaluate("tap('mapo')"); page.wait_for_timeout(100)
    k = page.evaluate("G.travel.view.k"); page.mouse.move(700, 300); page.mouse.wheel(0, -300); page.wait_for_timeout(250)
    x = page.evaluate("[G.travel.view.k, G.travel.view.x]"); page.mouse.down(); page.mouse.move(600, 300, steps=4); page.mouse.up(); page.wait_for_timeout(200)
    y = page.evaluate("G.travel.view.x"); check(x[0] > k * 1.2 and abs((y - x[1]) * x[0] - 100) < 12, 'the wheel zooms, dragging moves the map with the hand', [k, *x, y])
    check(page.evaluate("document.querySelectorAll('#mapr .pt').length") > 3, 'on a wide screen the panel lists what is in view')
    page.mouse.move(980, 40); [page.mouse.wheel(0, 400) for _ in range(30)]; page.wait_for_timeout(300); r = page.evaluate(CITY)
    check(r[0] > .8 and r[1] < .3, 'however far one zooms out with the wheel, the city stays in view', r)
    page.evaluate("G.travel.look(0, 60, .5)"); page.wait_for_timeout(200); y = page.evaluate("G.travel.view.x"); x = [page.evaluate("G.travel.view.k")]
    page.keyboard.press('ArrowRight'); page.keyboard.press('+'); check(page.evaluate("G.travel.view.x") > y and page.evaluate("G.travel.view.k") > x[0], 'arrows and + move and zoom it')
    for text, want in (('Комсомольская', 'Tole Bi Street'), ('komsomolsk', 'Tole Bi Street'), ('furmanov', 'Nazarbayev Avenue'), ('Lenin Avenue', 'Dostyk Avenue'), ('проспект ленина', 'Dostyk Avenue'), ('абылай хан', 'Abyl'), ('Дворец пионеров', 'Palace of Schoolchildren'), ('opera', 'Abay Opera House'), ('цум', 'TsUM'), ('Brezhnev', 'Republic Square'), ('көк базар', 'Green Bazaar')):
        page.fill('#mapq', text); page.wait_for_timeout(60); r = page.evaluate("t => G.travel.results(t)", text)
        check(any(want in n for n in r[:3]), f'the search finds “{text}”', r[:3])
    page.fill('#mapq', 'mmm'); check(not page.evaluate(shut), 'letters typed in the search do not close the map')
    page.keyboard.press('Escape'); check(page.evaluate(shut), 'Escape closes it from the search')
    page.evaluate("G.winter = true; tap('mapo')"); r = page.evaluate("[...document.querySelectorAll('#mapf button')].map(b => b.dataset.kind)")
    check('scooter' not in r and 'bike' in r, 'in winter the scooters are put away, on the map too', r); page.evaluate("tap('mapx'); G.winter = false")
    # a phone
    ph = open_game(page.context.browser, page.url, width=390, height=844, mobile=True)
    r = ph.evaluate("(() => { const b = document.getElementById('mapo').getBoundingClientRect(), m = document.getElementById('mini').getBoundingClientRect(); return [document.getElementById('mapo').textContent, b.width, b.left >= m.left - 12 && b.right <= innerWidth]; })()")
    check(r[0] == 'Map' and r[2], 'a visible label says that the small map opens the map', r)
    ph.tap('#mapo'); ph.wait_for_timeout(200)
    r = ph.evaluate("""() => { const T = G.travel, out = []; document.querySelectorAll('#mapf [aria-pressed=false]').forEach(b => b.click()); for (const k of [.06, .2, .36, .8, 1.5, 3, 5]) { T.look(0, 60, k); const g = T.groups(); let m = 1e9;
      for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) m = Math.min(m, Math.hypot(g[i].x - g[j].x, g[i].z - g[j].z)); out.push([g.reduce((a, q) => a + q.n, 0), g.length, Math.round(m)]); } return [out, points().length]; }""")
    check(all(o[0] == r[1] and o[2] >= 43 for o in r[0]) and r[0][0][1] < r[0][-1][1], 'every point is there at every zoom, and none is closer to another than a finger', r)
    r = ph.evaluate("""() => { const c = document.getElementById('mapn').getBoundingClientRect(), small = [...document.querySelectorAll('#map button')].filter(b => b.offsetParent && b.offsetHeight < 44).map(b => b.id || b.textContent); return [document.getElementById('mapn').textContent, c.bottom <= innerHeight + 1 && c.height > 10, small]; }""")
    check('OpenStreetMap contributors' in r[0] and r[1] and not r[2], 'the credit is on the map, and no button is smaller than a finger', r)
    cdp = ph.context.new_cdp_session(ph)
    def touch(kind, *pts): cdp.send('Input.dispatchTouchEvent', {'type': 'touch' + kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, (x, y) in enumerate(pts)]})
    ph.evaluate("G.travel.look(0, 60, .5)"); touch('Start', (200, 400))
    for i in range(1, 6): touch('Move', (200 - i * 20, 400 + i * 10))
    touch('End'); r = ph.evaluate("[G.travel.view.x, G.travel.view.z]"); check(abs(r[0] - 200) < 20 and abs(r[1] + 40) < 20, 'one finger drags the map', r)
    ph.evaluate("G.travel.look(0, 60, .5)"); touch('Start', (150, 400), (250, 400))
    for i in range(1, 6): touch('Move', (150 - i * 10, 400), (250 + i * 10, 400))
    touch('End'); r = ph.evaluate("[G.travel.view.k, G.travel.view.x]"); check(.85 < r[0] < 1.15 and abs(r[1]) < 15, 'two fingers zoom it about the place between them', r)
    for name, w, h in (('phone', 390, 844), ('phone held sideways', 844, 390)):
        ph.set_viewport_size({'width': w, 'height': h}); ph.wait_for_timeout(200); ph.evaluate("G.travel.look(0, 60, .36)"); a, b = w * .45, h * .6
        for _ in range(5):
            touch('Start', (a, b - 90), (a, b + 90))
            for i in range(1, 7): touch('Move', (a, b - 90 + i * 12), (a, b + 90 - i * 12))
            touch('End')
        ph.wait_for_timeout(250); r = ph.evaluate(CITY); check(r[0] > .8 and r[1] < .3, f'{name}: and with two fingers', r)
    ph.set_viewport_size({'width': 390, 'height': 844}); ph.wait_for_timeout(250)
    r = ph.evaluate("""() => { const T = G.travel, o = LANDMARKS.find(l => l.id == 'opera'); T.look(o.x, o.z, 1.5); const q = T.groups().find(g => g.id == 'opera'); return [q.x, q.z, q.n]; }""")
    ph.touchscreen.tap(r[0] + 15, r[1] - 12); ph.wait_for_timeout(150)
    r = ph.evaluate("[document.querySelector('#mapcard h3')?.textContent, document.querySelector('#mapcard p')?.textContent, document.getElementById('mapway')?.hidden]")
    check(r[0] == 'Abay Opera House' and 'away' in r[1] and not r[2], 'a tap near a point opens its card, with “Take me there”', r)
    r = ph.evaluate("""() => { let got; const was = G.guide; G.guide = {...was, to: p => got = p}; const p = points().find(p => p.kind == 'tram'); tap('mapx'); G.travel.open(p); const b = document.getElementById('mapway'), seen = !b.hidden && b.offsetHeight >= 44; b.click(); G.guide = was; return [seen, got === p, document.getElementById('map').hidden]; }""")
    check(all(r), 'with a guide “Take me there” is shown and hands it the point', r)
    r = ph.evaluate("""async () => { const s = points().find(p => p.kind == 'scooter'); G.travel.open(s); const n = document.querySelector('#mapcard p').textContent; tap('mapgo'); for (let i = 0; i < 900 && (i < 3 || G.arriving); i++) await new Promise(r => setTimeout(r, 20));
      adv(4); G.hud(); return [n, document.getElementById('a0').textContent, document.getElementById('tA').textContent, s.name, Math.hypot(G.p.x - s.x, G.p.z - s.z), document.getElementById('map').hidden]; }""")
    check('here now' in r[0] and r[1] == 'Take the scooter' and r[2] == r[3] and r[4] < 5 and r[5], '“Go here” brings one to a scooter that can be taken, and says where that is', r)
    r = ph.evaluate("""async () => { const v = fleet.find(v => v.kind == 'bus'); G.boardV(v, true); adv(3); const p = points().find(p => p.id == 'tsum'); G.travel.open(p); const t = document.getElementById('mapcard').textContent; tap('mapx'); await G.arriveAt(p); adv(3); return [t.includes('You will leave the bus'), !G.ride, Math.hypot(G.p.x - p.sx, G.p.z - p.sz)]; }""")
    check(r[0] and r[1] and r[2] < 4, 'a jump from the driving seat leaves the bus behind, and the card says so', r)


ARRIVE = """
  // judged without the rule of arrive.js: the game's own ground, walls, vehicles and cars, and the player's own legs
  window.inHouse = (x, z) => [...W.city.c.values()].some(c => c.d && Math.abs(c.x + 128 - x) < 300 && Math.abs(c.z + 128 - z) < 300 && c.d.buildings.some(q => { if (q.s === 15) return false;
    let i = false; const p = q.p, X = (x - c.x) * 10, Z = (z - c.z) * 10; for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) if (p[a + 1] > Z !== p[b + 1] > Z && X < (p[b] - p[a]) * (Z - p[a + 1]) / (p[b + 1] - p[a + 1]) + p[a]) i = !i; return i; }));
  window.hitBy = () => { const p = G.p; for (const v of fleet) { const [a, b] = v.toLocal(p.x, p.z); if (Math.abs(a) < v.S.hw + .1 && Math.abs(b) < v.S.L / 2) return v.kind; }
    return cars.some(c => c.on && Math.hypot(c.x - p.x, c.z - p.z) < 1.2) ? 'car' : ''; };
  window.standing_ = () => { const p = G.p, bad = [], q = {x: p.x, z: p.z}, C = W.city;
    if (!p.top) { if (C.on('road', p.x, p.z)) bad.push('on a road'); if (C.on('water', p.x, p.z) || C.on('river', p.x, p.z)) bad.push('in water'); if (C.on('aryk', p.x, p.z) && C.groundAt(p.x, p.z) < .1) bad.push('in a ditch');
      if (METRO.clear(p.x, p.z)) bad.push('on the metro stairs'); if (inHouse(p.x, p.z)) bad.push('inside a house'); if (paths.some(l => l.p.some(o => Math.hypot(o[0] - p.x, o[1] - p.z) < 1.9))) bad.push('on a line');
      for (const n of ['trunk0', 'trunk1', 'trunk2', 'lamp', 'signal']) for (const l of pools.all[n].lists.values()) for (let i = 12; i < l.n * 16; i += 16) if (Math.hypot(l.m[i] - p.x, l.m[i + 2] - p.z) < .4) bad.push('in a ' + n); }
    pushOut(q, .4); if (Math.hypot(q.x - p.x, q.z - p.z) > .05) bad.push('in a wall'); if (hitBy()) bad.push('under a ' + hitBy());
    if (peds.some(w => w.on && w.mode != 'ride' && Math.hypot(w.x - p.x, w.z - p.z) < .6)) bad.push('in somebody'); return bad; };
  window.visit = async p => { if (METRO.inside) METRO.quit(); const ok = await G.arriveAt(p); if (!ok) return ['no place found']; const bad = standing_(), P = G.p, x = P.x, z = P.z, yaw = P.yaw, said = document.getElementById('tA').textContent;
    if (said != p.name) bad.push('its name is not shown: ' + said);
    const at = p.row ? [...standing.values()].flat().filter(o => o.ride && Math.hypot(o.x - x, o.z - z) < 2) : [p];   // a bicycle of the row, not its middle
    const off = Math.min(9, ...at.map(o => Math.atan2(o.x - x, o.z - z) - yaw).map(t => Math.abs(Math.atan2(Math.sin(t), Math.cos(t))))), far = Math.hypot(p.x - x, p.z - z); if (off > (p.sx === undefined ? .8 : .75)) bad.push('looks away by ' + off.toFixed(2)); if (p.sx === undefined && far > 15) bad.push(far.toFixed(0) + ' m off');
    if (p.row) { G.hud(); if (!['a0', 'a1'].some(b => /scooter|bicycle/.test(document.getElementById(b).hidden ? '' : document.getElementById(b).textContent))) bad.push('nothing to take'); }      // on the second button while a vehicle can be waved down
    for (let i = 0; i < 8; i++) { G.step(.05); if (hitBy()) { bad.push('run over by a ' + hitBy()); break; } } if (G.ride || G.gon || METRO.inside) bad.push('carried off'); if (Math.hypot(P.x - x, P.z - z) > .5) bad.push('pushed away');
    let away = 0; key('KeyW', 1); for (const t of [Math.PI, 1.6, -1.6, 2.4, -2.4, .8, -.8, 0]) { Object.assign(P, {x, z, yaw: yaw + t, mx: 0, mz: 0}); for (let i = 0; i < 26 && away < 3; i++) { G.step(.05); if (METRO.inside || G.ride) break; away = Math.max(away, Math.hypot(P.x - x, P.z - z)); } if (away >= 3) break; } key('KeyW', 0);
    if (away < 3) bad.push('cannot walk away'); return bad; };
  window.PT = points().map((p, i) => [p, Math.floor(p.x / 256), Math.floor(p.z / 256), i]).sort((a, b) => a[1] - b[1] || (a[1] % 2 ? b[2] - a[2] : a[2] - b[2]) || a[3] - b[3]).map(q => q[0]); PT.length"""


def arrive(part, parts):
    """Jump to every point of the city map and stand there: `part` of `parts`, neighbours together"""
    def run(page):
        n = page.evaluate(ARRIVE)
        a, b, bad, kinds = n * part // parts, n * (part + 1) // parts, {}, {}
        for i in range(a, b):
            r = page.evaluate("async i => [PT[i].kind, PT[i].id + ' ' + PT[i].name, await visit(PT[i])]", i)
            kinds[r[0]] = kinds.get(r[0], 0) + 1
            if r[2]: bad[r[1]] = r[2]
        for k, v in bad.items(): print('       ', k, v)
        check(b > a and not bad, 'at every point the player stands clear, faces it, reads its name and can walk away', f'{b - a} of {n}: {kinds}, {len(bad)} bad')
    return run


def joined(page):
    """Map and guide as one: "Take me there" on the card of every kind of point, the way drawn on the map, one list of stops for card, signs and map."""
    page = guided(open_game(page.context.browser, page.url, width=390, height=844, mobile=True))
    r = page.evaluate("""() => { const bad = [], n = {}; for (const p of points()) { if (!G.guide.knows(p)) { n.none = (n.none || 0) + 1; continue; } n[p.kind] = (n[p.kind] || 0) + 1; const w = G.guide.plan({x: -7, z: 101}, p); if (!w || !w.legs.length || !isFinite(w.secs)) bad.push(p.id + ' ' + p.name); } return [n, bad]; }""")
    check(not r[1] and r[0].get('none', 0) < 3, 'the guide knows a way to the points of the map, or does not offer one', r[1] or r[0])
    r = page.evaluate("""async () => { const out = []; for (const kind of ['sight', 'metro', 'tram', 'trolley', 'bus', 'bike', 'scooter', 'gondola']) { const p = points().find(p => p.kind == kind && Math.hypot(p.x - G.p.x, p.z - G.p.z) > 600); if (!p) continue;
        G.travel.open(p); const b = document.getElementById('mapway'), shown = !!b && !b.hidden && b.getClientRects().length > 0; b?.click(); const steps = words('shr'); const title = document.querySelector('#sheet h2').textContent; tap('shgo'); adv(8);
        out.push([kind, shown, !G.travel.isOpen, title, steps.length > 5, G.guide.state().mode == 'trip', G.guide.path.length > 1]); G.guide.end(); } return out; }""")
    check(len(r) == 8 and all(all(q[1:]) for q in r), 'the card of every kind of point offers "Take me there", which shows the steps and leads', [q[3] for q in r] if all(all(q[1:]) for q in r) else r)
    page.evaluate("() => { const p = points().find(p => p.id == 'opera'); G.travel.open(p); }"); page.wait_for_timeout(300); out = harness.OUT / 'layout'; out.mkdir(parents=True, exist_ok=True); page.screenshot(path=str(out / '390x844-map-card.png'))
    r = page.evaluate("""() => { document.getElementById('mapway').click(); tap('shgo'); adv(4); G.travel.open(); const c = document.getElementById('mapc'), g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 250 && Math.abs(d[i + 1] - 195) < 6 && Math.abs(d[i + 2] - 74) < 12) n++; return n; }""")
    page.screenshot(path=str(out / '390x844-map-led.png'))
    check(r > 60, 'the way is drawn on the city map too', f'{r} yellow points')
    r = page.evaluate("""async () => { G.travel.key({code: 'Escape'}); const p = points().find(p => p.id == 'circus'); G.travel.open(p); document.getElementById('mapgo').click(); await new Promise(r => setTimeout(r, 50)); for (let i = 0; i < 400 && G.arriving; i++) await new Promise(r => setTimeout(r, 50)); adv(4); return [G.guide.state().mode, document.getElementById('guide').hidden]; }""")
    check(r == ['', True], '"Go here" ends the guiding', r)
    r = page.evaluate("""() => { const bad = []; for (const g of G.guide.groups()) { const d = departures(g.x, g.z), p = points().filter(p => p.stop && d.stops.includes(p.stop)); if (d.stops.length != g.stops.length || p.length != 1 || p[0].lines.length != new Set(d.lines.map(l => l.name)).size) bad.push(g.name); } return [G.guide.groups().length, bad]; }""")
    check(r[0] > 90 and not r[1], 'stop card, signs and map agree which stops are one', r[1] or f'{r[0]} stops')
    page.context.close()


# every situation with something of its own on the screen; each leaves the game standing in it
SCENES = """
window.fresh = async (l, at = {}) => { G.guide.end(); if (METRO.inside) METRO.quit(); if (G.gon) G.gon = null; if (G.ride) G.ride = null; if (G.bike) tap('a0'); G.go({...l, ...at}); await G.settle(); adv(8); };
window.LM = (id) => LANDMARKS.find(l => l.id == id);
window.atStop = async (line = 'tram', n = 2) => { const s = stops.filter(s => s.path.line == line)[n]; await fresh({sx: s.sx, sz: s.sz, yaw: s.yaw + Math.PI - .5}); return s; };
window.roll = (f, n = 6000) => { for (let i = 0; i < n; i++) { G.step(.05); if (i % 3 == 0) G.hud(); if (f()) return true; } return false; };
window.offered = (t) => document.getElementById('a0').textContent.startsWith(t) && !document.getElementById('a0').hidden;
window.aboard = (line) => { let v; roll(() => v = fleet.find(v => v.path.line == line && !v.driver && v.dwell > 3 && v.door > .9 && !v.extra)); G.p.x = v.x; G.p.z = v.z; G.boardV(v); return v; };
window.SCENE = {
  foot: async () => { await fresh(LM('kbtu')); },
  options: async () => { await fresh(LM('kbtu')); if (document.getElementById('more').getClientRects().length) tap('more'); },
  list: async () => { await fresh(LM('kbtu')); tap('near'); },
  led: async () => { await fresh(LM('kbtu')); tap('near'); document.querySelector('#shr button').click(); adv(20); },
  waiting: async () => { const s = stops.find(s => s.group.length > 1 && s.group[0] == s); await fresh({sx: s.sx, sz: s.sz, yaw: s.yaw + 2.6}); adv(20); return !document.getElementById('tt').hidden; },
  coming: async () => { await atStop('tram'); return roll(() => !document.getElementById('tip').hidden && !offered('Board')); },
  wave: async () => { const L = paths.find(p => p.line == 'trolley'), s = L.stops[3].s + 90, a = L.at(s), d = L.dir(s), k = L.kerb(s) + 1; await fresh({sx: a.x - Math.cos(d) * k, sz: a.z + Math.sin(d) * k, yaw: d + Math.PI - .4}); return roll(() => offered('Wave')); },
  called: async () => { const ok = await SCENE.wave(); tap('a0'); adv(20); G.hud(); return ok; },
  doors: async () => { await atStop('trolley', 4); return roll(() => offered('Board')); },
  steps: async () => { await fresh(LM('spire')); G.guide.to(LM('koktobe')); },
  'led, waiting': async () => { await fresh(LM('kbtu')); tap('near'); document.querySelector('#shr button').click(); const g = G.guide.state().pick.at; G.p.x = g.x; G.p.z = g.z; adv(20); return true; },
  tram: async () => { await fresh(LM('kbtu')); const v = aboard('tram'); return roll(() => v.dwell <= 0 && v.v > 5); },
  'tram at a stop': async () => { await fresh(LM('kbtu')); aboard('tram'); adv(6); G.hud(); },
  'tram, led': async () => { await fresh(LM('kbtu')); const v = aboard('tram'); G.guide.to(LM('spire'), true); return roll(() => v.dwell <= 0 && v.v > 5); },
  seated: async () => { await fresh(LM('kbtu')); const v = aboard('trolley'); G.hud(); const r = G.ride; for (const z of [0, -1.5, -3, 1.5, 3]) { Object.assign(r, {lx: -.15, lz: z, mx: 0, mz: 0}); adv(3, .04); G.hud(); if (!document.getElementById('a3').hidden) break; } tap('a3'); adv(20); return r.mode == 'seat'; },
  driving: async () => { await fresh(LM('kbtu')); let v; roll(() => v = fleet.find(v => v.path.line == 'trolley' && !v.driver && v.dwell > 3 && v.door > .9)); G.boardV(v, true); adv(20); G.hud(); },
  bicycle: async () => { const p = points().find(p => p.kind == 'bike'); await fresh({sx: 0, sz: 100, yaw: 0}); G.stop = true; await G.arriveAt(p); await G.settle(); adv(4); G.hud(); tap(/^(Ride|Take)/.test(document.getElementById('a0').textContent) ? 'a0' : 'a1'); adv(10); return !!G.bike; },
  platform: async () => { await fresh(LM('opera')); METRO.visit(2, 2, 10, 0); adv(10); G.hud(); return METRO.inside; },
  'platform, led': async () => { await fresh(LM('opera')); METRO.visit(2, 2, 10, 0); adv(10); G.guide.to(LM('circus'), true); adv(10); G.hud(); return METRO.inside; },
  train: async () => { await fresh(LM('opera')); const b = METRO.visit(2, 0, 10, 0); METRO.q.x = 1 - b.L.hw; G.guide.to(LM('circus'), true); return roll(() => { if (!METRO.ride) METRO.q.x = 1 - b.L.hw; if (offered('Board the')) tap('a0'); return METRO.ride && !METRO.states[METRO.ride.i].stop && G.time > (window.T0 ||= G.time) + 6; }); },
  gondola: async () => { await fresh({sx: KT.A[0] - KT.d[0] * 9, sz: KT.A[1] - KT.d[1] * 9, yaw: 0}); return roll(() => { if (G.gon) return !G.gon.c.o.end; const c = cabins.find(c => c.o.end == 'A' && c.open > .8); if (c) { G.p.x = c.o.x + .4; G.p.z = c.o.z; } }); },
  hilltop: async () => { await fresh(LM('koktobe')); },
  'hilltop, led': async () => { await fresh(LM('koktobe')); G.guide.to(LM('opera'), true); adv(10); },
  arrived: async () => { await fresh(LM('kbtu')); await G.arriveAt(points().find(p => p.kind == 'tram')); await G.settle(); adv(4); },
};
/* everything on the screen as [name, left, top, right, bottom], and which of it lies on something else or runs off the edge */
window.clashes = () => { for (let i = 0; i < 4; i++) { G.hud(); G.step(.001); }      // the signs look where the buttons are every fourth time
  const ids = ['guide', 'strip', 'sheet', 'tt', 'tip', 'board', 'cab', 'a0', 'a1', 'a2', 'a3', 'jump', 'cam', 'cam2', 'stick', 'plate', 'more', 'opts', 'mini', 'mapo', 'near', 'score', 'toast'], out = [];
  const add = (n, e) => { const b = e.getBoundingClientRect(), o = getComputedStyle(e); if (b.width && b.height && o.visibility != 'hidden' && +o.opacity > .05) out.push([n, b.left, b.top, b.right, b.bottom]); };
  for (const id of ids) { const e = document.getElementById(id); if (id != 'toast' || e.classList.contains('on')) add(id, e); }
  [...document.querySelectorAll('#marks .mk')].filter(e => +e.style.opacity > .05).forEach(e => add('sign ' + e.innerText.replace(/\\s+/g, ' '), e));
  const bad = []; for (const [i, a] of out.entries()) { if (!a[0].startsWith('sign') && (a[1] < -1 || a[2] < -1 || a[3] > innerWidth + 1 || a[4] > innerHeight + 1)) bad.push(a[0] + ' off the screen');
    for (const b of out.slice(i + 1)) if (a[1] < b[3] - 1 && a[3] > b[1] + 1 && a[2] < b[4] - 1 && a[4] > b[2] + 1 && !(a[0].startsWith('sign') && b[0].startsWith('sign')) && !(a[0] == 'mini' && b[0] == 'mapo')) bad.push(a[0] + ' on ' + b[0]); }
  bad.push(...under()); return [bad, out.map(a => a[0])]; }; 0"""


KNOWN = [      # map id, address, use and floors as the map or the owner has them (None: guessed); where one stands and looks at its front
    ('w50876813', 'Abylai Khan 91', 'office (known)', '11 floors (known)', -159, -90, -1.46), ('w1481096255', 'Abylai Khan 135', 'office (known)', '1 to 5 floors (known)', -67, 1161, -1.5),
    ('w50652679', 'Abylai Khan 55', 'hotel (your word)', '5 floors (known)', -247, -822, -1.48), ('w50652252', 'Abylai Khan 60', 'office (guessed)', '7 floors (known)', -214, -826, 1.67),
    ('w50459837', 'Kazybek Bi 54', 'office (known)', '5 floors (known)', -158, 5, -1.48), ('w51008144', 'Abylai Khan 113', 'flats (known)', '4 floors (known)', -119, 440, -1.49),
    ('w51267913', 'Abylai Khan 147', 'flats (known)', '5 floors (known)', -25, 1392, -1.47), ('w51214861', 'Dostyk 97', 'flats (guessed)', '14 to 17 floors (known)', 1361, 2848, -1.13),
    ('w244071237', 'Panfilov 85', 'flats (guessed)', '8 floors (known)', 64, -757, -1.49), ('w258847861', 'Zhibek Zholy 99', 'office (known)', '2 floors (known)', 80, -653, -1.49)]
def tap(page):
    """?tap: a click or tap on a building says which it is, truly; without it nothing of this is there."""
    r = page.evaluate("() => ({fn: typeof G.tapAt, card: !!document.getElementById('tapcard'), files: performance.getEntriesByType('resource').filter(e => /cards|tap/.test(e.name)).length})")
    check(r == dict(fn='undefined', card=False, files=0), 'without ?tap there is no card and nothing is loaded for it', r)
    for mobile, (w, h) in ((False, (1280, 800)), (True, (390, 844))):
        p = open_game(page.context.browser, page.url + '&tap', w, h, mobile=mobile); p.wait_for_function('!!G.tapAt')
        press = lambda x, y: p.touchscreen.tap(x, y) if mobile else p.mouse.click(x, y)
        shown = lambda: p.evaluate("() => { const c = document.getElementById('tapcard'); return c.hidden ? null : c.innerText; }")
        for i, address, use, floors, x, z, yaw in KNOWN if not mobile else KNOWN[:2]:
            p.evaluate("async ([x, z, yaw]) => { G.go({sx: x, sz: z, yaw}); G.p.pitch = .12; await G.settle(); adv(2); draw(); document.querySelector('#tapcard .shut').click(); }", [x, z, yaw])
            press(w / 2, h * .42); p.wait_for_timeout(150); card = shown() or ''
            says = p.evaluate("([x, y]) => G.tapAt(x, y).then(a => a?.text)", [w / 2, h * .42]) or ''
            check(address in card and i in card and says.split(' | ')[:4] == [address, i, use, floors], f'{"phone" if mobile else "desktop"}: {address} is named', says or 'nothing')
        r = p.evaluate("() => { const b = document.querySelector('#tapcard .copy').getBoundingClientRect(); return [b.width, b.height, b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight]; }")
        check(r[0] >= 280 and r[1] >= 50 and r[2], 'the Copy button is large and on the screen', r)
        p.evaluate("() => { window.sent = []; navigator.clipboard ? navigator.clipboard.writeText = async t => { sent.push(t); } : 0; }"); p.click('#tapcard .copy'); p.wait_for_timeout(100)
        r = p.evaluate('() => [sent, document.querySelector("#tapcard .copy").textContent]'); check(len(r[0]) == 1 and '\n' not in r[0][0] and r[0][0].count(' | ') == 5 and r[1] == 'Copied', 'Copy copies one line', r)
        p.click('#tapcard .shut'); check(shown() is None, 'the card can be closed')
        if not mobile:
            yaw = p.evaluate('G.p.yaw'); p.mouse.move(700, 300); p.mouse.down(); p.mouse.move(800, 310, steps=4); p.mouse.up(); p.wait_for_timeout(100)
            check(shown() is None and p.evaluate('G.p.yaw') != yaw, 'dragging looks round and asks nothing')
            p.evaluate('G.p.pitch = 1.3; adv(2); draw()'); press(w / 2, 60); p.wait_for_timeout(100); check(shown() is None, 'the sky is no building')
        p.context.close()
    d = json.loads((harness.GAME / 'data' / 'cards.json').read_text()); names = json.loads((ROOT / 'data/facts/names.json').read_text())
    check(set(d) == {'s', 'c'} and all(len(c) in (7, 8) and (not c[1] or c[1][0].isdigit()) for c in d['c'].values()), 'the file behind it has addresses only, no names of businesses', len(d['c']))


def offices(page):
    """Offices, hotels and public buildings have a lobby, no balconies or air conditioners, and no shops but the mapped ones."""
    for name, x, z in (('Abylai Khan 60 and 55', -230, -826), ('Abylai Khan 91', -159, -90), ('Abylai Khan 135', -67, 1161), ('Dostyk', 1361, 2848)):
        r = page.evaluate("""async ([x, z]) => { G.go({sx: x, sz: z, yaw: 0}); await G.settle(); const LIVED = [0, 1, 2, 4, 5, 6, 7, 9, 11], out = {n: 0, lobby: 0, lived: [], shut: [], shops: [], signs: [], hung: []};
          for (const c of city().c.values()) { if (!c.nearG) continue; const mine = m => m.geometry?.attributes.position && !m.isInstancedMesh, fine = c.nearG.userData.cull.map(q => q.m).filter(mine);
            const walls = c.nearG.children.filter(m => mine(m) && m.geometry.attributes.sty && !fine.includes(m));
            for (const q of c.d.buildings) { const u = (q.u || 0) % 10; if (![3, 5, 6].includes(u) || q.b || KCX.skins?.has(q.id)) continue;
              const r = []; for (let i = 0; i < q.p.length; i += 2) r.push([c.x + q.p[i] / 10, c.z + q.p[i + 1] / 10]);
              const long = r.map((a, i) => Math.hypot(a[0] - r[(i + 1) % r.length][0], a[1] - r[(i + 1) % r.length][1])); if (Math.max(...long) < 8) continue;
              const on = (x, z, d) => r.some((a, i) => { const b = r[(i + 1) % r.length], l = long[i]; if (l < .05) return false; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, s = (x - a[0]) * ux + (z - a[1]) * uz, t = (x - a[0]) * uz - (z - a[1]) * ux; return s > .3 && s < l - .3 && Math.abs(t - d) < .02; });
              let lobby = 0, seen = 0, shop = 0;
              for (const m of walls) { const p = m.geometry.attributes.position, s = m.geometry.attributes.sty, uv = m.geometry.attributes.uv;
                for (let i = 0; i < s.count; i += 4) { const mx = (p.getX(i) + p.getX(i + 1)) / 2, mz = (p.getZ(i) + p.getZ(i + 1)) / 2; if (s.getX(i) !== q.s || !on(mx, mz, 0)) continue; seen++; const f = s.getW(i); if ((f >> 12) & 63 && uv.getY(i) <= 0) lobby++; if (f & 128 && uv.getY(i) <= .01) shop += uv.getX(i + 1) - uv.getX(i); } }
              if (!seen) continue; out.n++; if (LIVED.includes(q.s)) out.lived.push(q.id); if (q.s !== 3 && q.s !== 13) lobby ? out.lobby++ : out.shut.push(q.id);
              if (shop > (q.w || []).length * 3 + .1) out.shops.push(q.id + ' ' + shop.toFixed(0));
              let boards = 0; for (const m of fine) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, k = m.geometry.attributes.color;
                if (m.material === KCX.M.signs) { for (let i = 0; i < p.count; i += 4) if (on((p.getX(i) + p.getX(i + 1)) / 2, (p.getZ(i) + p.getZ(i + 1)) / 2, .2)) boards++; }
                else if (m.material === KCX.M.walls) { for (let i = 0; i < p.count; i += 4) for (const d of [.5, .75, .85, .95]) if (on((p.getX(i) + p.getX(i + 1)) / 2, (p.getZ(i) + p.getZ(i + 1)) / 2, d)) { out.hung.push(q.id + ' balcony'); break; } }
                else for (let i = 0; i < p.count; i += 4) if (Math.abs(Math.hypot(p.getX(i) - p.getX(i + 1), p.getZ(i) - p.getZ(i + 1)) - .42) < .005 && Math.abs(p.getY(i + 2) - p.getY(i) - .42) < .005 && [i, i + 1].every(j => on(p.getX(j), p.getZ(j), .37))) out.hung.push(q.id + ' air conditioner'); }
              if (boards > (q.w || []).length) out.signs.push(q.id + ' ' + boards); } }
          return out; }""", [x, z])
        check(r['n'] > 0 and not r['lived'], f'{name}: none of the offices, hotels and public buildings looks lived in', f"{r['n']} seen {r['lived'][:4]}")
        check(r['lobby'] > 0 and not r['shut'], 'each has its lobby', f"{r['lobby']}, without: {r['shut'][:6]}")
        check(not r['shops'] and not r['signs'], 'no shops or signs but those on the map', (r['shops'] + r['signs'])[:6])
        check(not r['hung'], 'no balconies, no air conditioners', sorted(set(r['hung']))[:6])


def marks(page):
    """The owner's page of the streets: a mark is kept, copied as text, and tools/osm/marks.py takes what is clear and refuses the rest."""
    sys.path.insert(0, str(ROOT / 'tools' / 'osm')); import marks as M
    url = (ROOT / 'docs' / 'streets' / 'index.html').as_uri(); ctx = page.context.browser.new_context(viewport=dict(width=390, height=844), has_touch=True, is_mobile=True); p = ctx.new_page()
    errors = []; p.on('pageerror', lambda e: errors.append(str(e))); p.on('requestfailed', lambda r: errors.append(r.url)); p.goto(url)
    r = p.evaluate("() => STREETS.map(s => [s.name, ...Object.values(s.sides).map(d => d.places.length)])")
    check([s[0] for s in r] == ['Abylai Khan', 'Dostyk', 'Abay', 'Tole Bi', 'Nazarbayev', 'Gogol', 'Panfilov'] and all(min(s[1:]) > 5 and len(s) == 3 for s in r), 'seven streets, both sides, Abylai Khan first', r)
    p.wait_for_function("document.querySelector('#strip img').naturalWidth > 1000"); size = sum(f.stat().st_size for f in (ROOT / 'docs/streets').glob('*.jpg')) / 1e6
    check(size < 40, 'the pictures together are under 40 MB', f'{size:.1f}'); check(p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'only the strip scrolls sideways')
    def judge(i, *steps):
        p.evaluate("i => document.querySelector(`#strip button[data-id=\"${i}\"]`).click()", i)
        for s in steps: p.fill(*s) if isinstance(s, tuple) else p.click(s)
        p.click('#one .main')
    judge('w50652679', '#right'); judge('w50655510', '#wrong [data-use=flats]', ('#floors', '3')); judge('w50654559', '#wrong [data-use=office]', ('#note', 'maybe | a bank'))
    p.reload(); p.click('#done'); text = p.input_value('#all textarea')
    check(not errors, 'the page opens from disk without a fault', errors[:3])
    check(text.splitlines()[1:] == ['w50652679 | Abylai Khan 55 | right: hotel | floors: 5', 'w50655510 | Abylai Khan 75 | wrong: flats | floors: 3', 'w50654559 | Abylai Khan 65 | wrong: office | note: maybe / a bank'], 'marks are kept between visits and copied one line each', text)
    ctx.close()
    before = M.buildings.FACTS.read_text()
    out, done, bad = M.add(text + """
w50876813 | Abylai Khan 91 | wrong: flats
w50655497 | Abylai Khan 99 | wrong: office
w50654582 | Abylai Khan 37 | wrong: something
w1 | Abylai Khan 1 | wrong: office
w50878611 | Abylai Khan 105 | wrong: office | floors: 4 or 5
w50876802 | Abylai Khan 83 | right: office
w50655493 | Abylai Khan 71 | note: green roof
w50652682 | Abylai Khan 59 | wrong: shop
w50652682 | Abylai Khan 59 | wrong: office
it is a hotel now""", '24 December 2026')
    got = {q['osm']: q for q in out}; new = got['w50655510']
    check([q['osm'] for _, q in done] == ['w50652679', 'w50655510'] and len(bad) == 11, 'two clear marks are taken, eleven unclear lines refused', [b[2] for b in bad])
    check(new['type'] == dict(value='flats', status='owner', source='The owner, 24 December 2026, marked on docs/streets') and new['floors']['value'] == 3 and new['floors']['status'] == 'owner', "they become the owner's word", new)
    check(got['w50652679']['type']['source'] == 'The owner, 23 December 2026' and len(out) == len(json.loads(before)) + 1 and M.buildings.FACTS.read_text() == before, 'nothing known is lost, and nothing is written unasked')


# ---------- names and languages ----------
LANGS = ('en', 'ru', 'kk')
sys.path.insert(0, str(ROOT / 'tools' / 'osm'))
SMALL = {'en': ('once ', 'today '), 'ru': ('раньше: ', 'сейчас: '), 'kk': ('бұрын: ', 'қазір: ')}
# the avenues, streets renamed late or never, streets that the table does not know in the past, and spellings that are easy to get wrong
STREETS = ['tole-bi', 'dostyk', 'abay', 'nazarbayev', 'abylai-khan', 'zhibek-zholy', 'gogol', 'panfilov', 'shevchenko', 'raiymbek', 'zheltoksan', 'baitursynov', 'satpaev', 'zenkov',
           'kabanbai-batyr', 'bogenbai-batyr', 'kunaev', 'seifullin', 'snegin', 'gabdullin', 'valikhanov', 'pushkin', 'kaldayakov', 'mametova', 'makataev']
SIGHTS = ['kbtu', 'opera', 'library', 'schoolchildren', 'lermontov', 'auezov', 'palace', 'akimat', 'station', 'officers', 'cathedral', 'koktobe']


def expected(year):
    """What every place is called: (large, small) in each language, straight from data/facts/names.json by the rules written there"""
    import check_names
    table = json.loads((ROOT / 'data/facts/names.json').read_text()); view = {2026: '2026', 2000: '2000', 1992: '1990-95'}[year]
    def of(key, lang, form='name'):
        place = table['places'][key]; big, small = check_names.names(table, view, place)
        l = lang if lang in (big or small) else 'ru'       # no Kazakh name: the whole label in Russian
        a = big and big[l][form]; b = small and l in small and small[l][form]
        second = SMALL[l][small is place['periods'][-1]] + b if b and b != a else ''
        return (a, second) if a else (second, '')
    return of, table


CYR, LAT, KAZ = r'[А-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]', r'[A-Za-z]', r'[ӘәҒғҚқҢңӨөҰұҮүҺһІі]'
# every text on the screen, piece by piece, with whether it is cut off
WORDS = r"""window.texts = () => { const out = [], seen = e => { for (let q = e; q && q != document.body; q = q.parentElement) if (+getComputedStyle(q).opacity < .05) return 0; return e.getClientRects().length && getComputedStyle(e).visibility != 'hidden'; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode.data.replace(/\u00ad/g, '').trim(), e = w.currentNode.parentElement; if (!t || /^(SCRIPT|STYLE)$/.test(e.tagName) || !seen(e)) continue;
    let cut = ''; const o = getComputedStyle(e); const r = document.createRange(); r.selectNodeContents(w.currentNode); const b = r.getBoundingClientRect(), box = e.getBoundingClientRect();
    if (b.right > box.right + 2 || b.left < box.left - 2 || (o.overflow != 'visible' && b.bottom > box.bottom + 3)) cut = 'over its box';
    for (let q = e; q && q.id != 'hud' && q.id != 'title' && q.id != 'map'; q = q.parentElement) { const c = getComputedStyle(q), a = q.getBoundingClientRect(); if (q.id != 'marks') if (c.overflowX == 'hidden' && (b.right > a.right + 2 || b.left < a.left - 2) || c.overflowY == 'hidden' && b.bottom > a.bottom + 3) cut = 'cut off by ' + (q.id || q.className || q.tagName); }
    if (!e.closest('#mapf') && !e.closest('#marks') && (b.left < -1 || b.right > innerWidth + 1)) cut = 'off the screen';
    out.push([t, e.closest('[id]')?.id || '', cut, e.closest('[lang]').lang]); } return out; }; 0"""


def tongue(texts, lang, russian=()):
    """What is written in the wrong letters, mixed, or cut off. russian: names without a Kazakh form, which stand in Russian"""
    import re
    bad = []
    for t, where, cut, own in texts:
        if cut: bad.append(f'{t!r} in {where}: {cut}')
        if t in ('Almaty Lines', '©', 'OpenStreetMap contributors', 'English', 'Русский', 'Қазақша') or where == 'keys': continue
        rest = re.sub(r'\b(M|TsUM)\b', '', t)
        if re.search(CYR, rest) and re.search(LAT, rest): bad.append(f'{t!r} in {where}: two alphabets')
        elif lang == 'en' and re.search(CYR, rest) or lang != 'en' and re.search(LAT, rest): bad.append(f'{t!r} in {where}: not {lang}')
        elif lang == 'ru' and re.search(KAZ, rest): bad.append(f'{t!r} in {where}: Kazakh letters in Russian')
    return bad


def names(year):
    """At 25 streets, 12 sights and every stop, in three languages: each name on the screen is the one of data/facts/names.json"""
    def run(page):
        of, table = expected(year)
        page = open_game(page.context.browser, page.url, width=390, height=844, mobile=True); page.wait_for_function('G.guide.ready', timeout=120000)
        page.evaluate(WORDS)
        page.evaluate("""() => { window.spotOn = {}; for (const r of map.roads) { const k = map.names[r.s]; if (!k) continue; const p = r.p; for (let i = 0; i + 3 < p.length; i += 2) { const x = (p[i] + p[i + 2]) / 2, z = (p[i + 1] + p[i + 3]) / 2; if (!spotOn[k] && streetAt(x, z) == k) spotOn[k] = [x, z]; } }
          window.txt = id => { const e = document.getElementById(id); return e.hidden ? '' : e.textContent; }; }""")
        look = lambda js, arg=None: {l: page.evaluate('([l, a]) => { setLang(l); return (' + js + ')(a); }', [l, arg]) for l in LANGS}
        bad, letters, modern, n = [], [], [], 0
        def same(got, want, what):
            nonlocal n; n += 1
            if list(got) != list(want): bad.append(f'{what}: {list(got)}, not {list(want)}')
        def read(r, what):
            for l in LANGS: letters.extend(f'{what}: {b}' for b in tongue(r[l], l))
        # the first page has gone; the street sign, with everything around it
        streets = [s for s in STREETS if s in table['places'] and page.evaluate('k => !!spotOn[k]', s)]
        for s in streets:
            r = look("""k => { [G.p.x, G.p.z] = spotOn[k]; G.hud(); return [txt('st'), txt('st2'), texts()]; }""", s)
            for l in LANGS: same(r[l][:2], of(s, l), f'{l} street sign, {s}')
            read({l: r[l][2] for l in LANGS}, s)
        check(len(streets) >= 20 and not bad, f'{year}: the street sign shows the names of the table at {len(streets)} streets in three languages', bad[:4])
        # sights: the card of the map, and what is said on arrival
        bad = []; m = 0
        keys = {'akimat': ['republic-square', 'city-hall'], 'officers': ['house-of-officers', 'folk-instruments-museum']}
        ids = page.evaluate('LANDMARKS.map(l => l.id)')
        for s in SIGHTS:
            if s not in ids: continue
            k = keys.get(s) or [next(q for q, p in table['places'].items() if s in p['match'].get('places', ()))]; m += 1
            r = look("""id => { const T = G.travel; if (T.isOpen) T.close(); T.open(points().find(p => p.id == id)); const q = s => document.querySelector('#mapcard ' + s)?.textContent || '', o = [q('h3'), q('.other'), q('.about'), texts()]; T.close(); return o; }""", s)
            for l in LANGS:
                w = [of(q, l) for q in k]; small = [b for _, b in w if b]
                cut = lambda b: next(b[len(p):] for p in SMALL[l] + SMALL['ru'] if b.startswith(p))
                want = [' · '.join(a for a, _ in w), small[0][:len(small[0]) - len(cut(small[0]))] + ' · '.join(map(cut, small)) if small else '']
                same(r[l][:2], want, f'{l} card, {s}')
                if s in ('lermontov', 'auezov'):
                    import check_names; big = check_names.names(table, {2026: '2026', 2000: '2000', 1992: '1990-95'}[year], table['places'][k[0]])[0]
                    title = big[l].get('title', {}).get('name', big[l]['name'])
                    if title not in r[l][2] or ('43' if s == 'lermontov' else '103') not in r[l][2]: bad.append(f'{l} {s}: the text lacks the title or the address: {r[l][2]}')
            read({l: r[l][3] for l in LANGS}, s)
        check(m >= 10 and not bad, f'{year}: the cards of {m} sights show them too, and the theatres their titles and addresses', bad[:4])
        # stops, ends of lines, signs
        bad = []
        r = look("() => [stops.map(s => [s.key, s.name, s.other, s.end, s.to]), paths.map(p => [p.S.head, p.heads.map(h => h[0])])]")
        for l in LANGS:
            for key, name, other, end, to in r[l][0]:
                same((name, other), of(key, l, 'short'), f'{l} stop {key}'); same([to], of(end, l, 'short')[:1], f'{l} end {end}')
        sign = 'kk' if year == 2026 else 'ru'
        for head, ends in r['en'][1]:
            for e in ends:
                import check_names; big = check_names.names(table, {2026: '2026', 2000: '2000', 1992: '1990-95'}[year], table['places'][e])[0]
                n += 1
                if big.get(sign, big['ru'])['short'].upper() not in head: bad.append(f'board {head}: no {e}')
        check(not bad, f'{year}: so do all stops, the ends of the lines and the boards over the windscreens', bad[:4])
        # the stop card, the strip and the lists, where names are longest
        for js, what in (("""async () => { let b = null, m = 0; for (const s of stops) if (s.group[0] === s && s.name.length + s.other.length > m) { m = s.name.length + s.other.length; b = s; } G.p.x = b.sx; G.p.z = b.sz; adv(2); G.hud(); }""", 'stop card'),
                         ("""async () => { const L = paths.reduce((a, p) => Math.max(...p.stops.map(s => s.name.length)) > Math.max(...a.stops.map(s => s.name.length)) ? p : a), s = L.stops.reduce((a, q) => q.name.length > a.name.length ? q : a), v = fleet.find(v => v.path === L); v.s = (s.s - 60 + L.len) % L.len; v.pickNext(); v.v = 6; G.boardV(v, false); adv(3); G.hud(); }""", 'on board'),
                         ("""async () => { if (G.ride) { G.ride.v.dwell = 9; G.ride = null; } G.p.x = -7; G.p.z = 101; adv(2); G.hud(); document.getElementById('near').click(); }""", 'nearest stops')):
            o = {}
            for l in LANGS:
                page.evaluate('l => setLang(l)', l); page.evaluate('(' + js + ')()'); page.wait_for_timeout(60); o[l] = page.evaluate('() => { document.getElementById("toast").classList.remove("on"); G.hud(); return texts(); }')
            read(o, what)
        page.evaluate("() => { G.guide.end(); setLang('en'); }")
        # the search finds old and new names in any language
        page.evaluate("G.travel.open()")
        for text, want in (('Komsomolskaya', 'tole-bi'), ('Төле би', 'tole-bi'), ('Ленина', 'dostyk'), ('Dostyk', 'dostyk'), ('Коммунистический', 'abylai-khan'), ('Фурманова', 'nazarbayev'), ('Фурманов', 'nazarbayev'), ('Жібек жолы', 'zhibek-zholy')):
            for l in LANGS:
                got = page.evaluate('([l, t]) => { setLang(l); return G.travel.results(t); }', [l, text]); w = of(want, l)[0]
                if not any(w == g for g in got): bad.append(f'{l} “{text}” finds {got[:4]}, not {w}')
        page.evaluate("G.travel.isOpen && G.travel.close()")
        check(not bad, f'{year}: the search finds old and new names in every language', bad[:4])
        check(not letters, f'{year}: no label mixes alphabets, is in another language or is cut off', letters[:6])
        if year == 1992:
            import re, check_names
            new = re.compile(check_names.MODERN)
            big = page.evaluate("() => { setLang('en'); return [...new Set(map.names)].map(k => [k, label(k)]).filter(([, o]) => o.known).map(([k, o]) => o.name); }")
            modern = [b for b in big if new.search(b)]
            check(len(big) > 200 and not modern, '1990-95: no modern name is the large one, on any street', modern[:5])
        print(f'       {n} names compared')
        page.context.close()
    return run


def tongues(page):
    """The language: chosen on the first page and in the game, remembered, and first guessed from the browser"""
    b, url = page.context.browser, page.url.split('?')[0]
    for tag, want in (('ru-RU', 'ru'), ('kk-KZ', 'kk'), ('de-DE', 'en')):
        ctx = b.new_context(locale=tag, viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True); p = ctx.new_page(); p.goto(url + '?test')
        p.wait_for_function("document.getElementById('intro')?.textContent.length > 40 && document.querySelectorAll('#lang button').length == 3 && window.G", timeout=180000); p.evaluate(WORDS)
        r = p.evaluate("[document.documentElement.lang, document.querySelector('#lang [aria-pressed=true]').dataset.lang, texts()]")
        check(r[0] == r[1] == want and not tongue(r[2], want), f'a browser in {tag} gets {want}, all of the first page', tongue(r[2], want)[:3] or r[0])
        if want == 'ru':
            p.evaluate("document.querySelector('#lang [data-lang=kk]').click()"); p.reload(); p.wait_for_function('window.G && G.ready', timeout=180000); p.evaluate(HELPERS + ';0'); p.evaluate(WORDS)
            r = p.evaluate("[document.documentElement.lang, texts()]")
            check(r[0] == 'kk' and not tongue(r[1], 'kk'), 'the choice is remembered', tongue(r[1], 'kk')[:3] or r[0])
            p.evaluate("G.start(); document.getElementById('title').hidden = true; adv(4); tap('more')")
            r = p.evaluate("() => { const l = [...document.querySelectorAll('#langs button')], tall = l.every(b => b.offsetHeight >= 44), o = [tall, l.length]; l[1].click(); return [...o, document.documentElement.lang, txt = document.getElementById('st').textContent, texts()]; }")
            check(r[0] and r[1] == 3 and r[2] == 'ru' and 'Толе би' in r[3] and not tongue(r[4], 'ru'), 'the menu in the game changes everything at once', tongue(r[4], 'ru')[:3] or r[3])
        ctx.close()


def cards(page):
    """Walking up to the front of every sight brings up its name, once; coming from the map does too"""
    r = page.evaluate("""async () => { const out = []; for (const l of LANDMARKS) { G.stamps = {}; G.p.top = false; if (l.top) continue;
        // from where one arrives by the map, straight at the building, until something is in the way
        G.p.x = -3000; G.p.z = -3000; G.hud(); quiet(); G.go({sx: l.sx, sz: l.sz, yaw: l.yaw}); await G.settle(); G.p.yaw = Math.atan2(l.x - G.p.x, l.z - G.p.z);
        let said = 0, d = 0; const tA = document.getElementById('tA'), on = document.getElementById('toast').classList; tA.textContent = '';
        for (let i = 0; i < 900 && !said; i++) { key('KeyW', 1); G.step(.05); if (i % 4 == 0) { G.hud(); if (on.contains('on') && tA.textContent == l.n) said = i + 1; } } key('KeyW', 0);
        out.push([l.id, said, Math.round(Math.hypot(G.p.x - l.sx, G.p.z - l.sz))]); } return out; }""")
    bad = [q for q in r if not q[1]]
    check(len(r) >= 23 and not bad, f'the name card comes up in front of all {len(r)} sights on foot', bad)
    # and along the walls, on every side, 15 m away: there the spot in front does not help. A nearer neighbour may speak first
    walls = json.loads((ROOT / 'public/data/sights.json').read_text())
    r = page.evaluate("""walls => { const out = [], A = document.getElementById('tA'), names = new Set(LANDMARKS.map(l => l.n)); G.told = 0; for (const l of LANDMARKS) { if (l.top || !walls[l.id]) continue; const p = walls[l.id].flat ? walls[l.id].reduce((a, b) => a.length > b.length ? a : b).map(v => v / 10) : [];
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
        // straight out from the outermost corner of each side
        const at = f => { let b = 0; for (let i = 2; i < p.length; i += 2) if (f(p[i], p[i + 1]) > f(p[b], p[b + 1])) b = i; return [p[b], p[b + 1]]; };
        const w = at((x, z) => -x), e = at((x, z) => x), n = at((x, z) => -z), s = at((x, z) => z);
        for (const [x, z] of [[w[0] - 15, w[1]], [e[0] + 15, e[1]], [n[0], n[1] - 15], [s[0], s[1] + 15]]) { G.stamps = {}; G.p.x = -3000; G.p.z = -3000; G.hud(); quiet(); A.textContent = ''; G.p.x = x; G.p.z = z; G.hud(); if (!names.has(A.textContent)) out.push([l.id, Math.round(x), Math.round(z), A.textContent]); } } return out; }""", walls)
    check(not r, 'and 15 m from the walls, on all four sides of each', r)
    r = page.evaluate("""async () => { const out = []; for (const id of ['lermontov', 'auezov', 'opera', 'library']) { const p = points().find(p => p.id == id), l = LANDMARKS.find(l => l.id == id); G.stamps = {}; await G.arriveAt(p);
        const a = document.getElementById('tA').textContent, b = document.getElementById('tB').textContent; document.getElementById('tA').textContent = ''; for (let i = 0; i < 120; i++) { G.step(.05); G.hud(); } out.push([id, a == l.n && b == l.t, !!G.stamps[id], document.getElementById('tA').textContent != l.n]); } return out; }""")
    check(all(all(q[1:]) for q in r), 'arriving from the map shows it once, with the text', r)


def signs(page):
    """The sign of a stop has a face on each side of its pole, and carries the names of the year in Kazakh and Russian"""
    r = page.evaluate("""() => { const s = stops[0].sign.geometry.attributes.position.array, z = []; for (let i = 2; i < s.length; i += 3) z.push(Math.abs(s[i])); return Math.min(...z); }""")
    check(r > .045, 'the pole of a stop sign (4.5 cm) stays inside it', r)


def layout(sizes, mobile, langs=()):
    """Nothing on the screen lies on anything else, in every situation; pictures in tools/out/layout. langs: the same in
    these languages, where no label may be cut off either"""
    def run(page):
        if mobile: page = open_game(page.context.browser, page.url, *sizes[0], mobile=True)
        page.wait_for_function('G.guide.ready', timeout=60000); page.evaluate(SCENES); page.evaluate(WORDS)
        out = harness.OUT / 'layout'; out.mkdir(parents=True, exist_ok=True)
        only = os.environ.get('SCENE', '').split('/') if os.environ.get('SCENE') else None
        for name in only or page.evaluate('Object.keys(SCENE)'):
            page.set_viewport_size(dict(width=sizes[0][0], height=sizes[0][1]))
            ok = page.evaluate('n => SCENE[n]()', name)
            for l in langs:
                page.evaluate('l => { setLang(l); draw(); if (SCENE.again) SCENE.again(); }', l); page.wait_for_timeout(120); bad = page.evaluate('clashes()')[0] + tongue(page.evaluate('texts()'), l)
                page.screenshot(path=str(out / f"{l}-{name.replace(', ', '-').replace(' ', '-')}.png")); check(ok is not False and not bad, f'{l}, {name}', '; '.join(bad[:5]) if bad else 'not reached' if ok is False else '')
            if langs: page.evaluate("setLang('en')")
            for w, h in sizes if not langs else ():
                page.set_viewport_size(dict(width=w, height=h)); page.wait_for_timeout(120)
                page.evaluate('() => adv(16)'); toast, shown = page.evaluate('clashes()'); quiet = page.evaluate('() => { draw(); return clashes(); }')
                page.screenshot(path=str(out / f"{w}x{h}-{name.replace(', ', '-').replace(' ', '-')}.png"))
                bad = sorted(set(toast + quiet[0])); check(ok is not False and not bad, f'{w} x {h}, {name}', '; '.join(bad) if bad else 'not reached' if ok is False else ' '.join(shown))
            page.evaluate("document.getElementById('tl').classList.contains('open') && tap('more')")
        if mobile: page.context.close()
    return run


def badge(page):
    """The host's badge in the lower right corner (needs BADGE=1) covers no button and no credit: title, map, album"""
    check(page.evaluate("!!document.getElementById('nl-badge-frame')"), 'the badge is there')
    out = harness.OUT / 'layout'; out.mkdir(parents=True, exist_ok=True)
    for w, h, mobile in ((390, 844, True), (360, 640, True), (844, 390, True), (1280, 800, False)):
        p = open_game(page.context.browser, page.url, width=w, height=h, mobile=mobile, start=False)
        def look(name):
            p.wait_for_timeout(250); r = p.evaluate('under()'); check(not r, f'{w} x {h}: {name}', r); p.screenshot(path=str(out / f'badge-{w}x{h}-{name.replace(" ", "-")}.png'))
        for l in ('en', 'ru', 'kk'):
            p.evaluate('l => setLang(l)', l); p.wait_for_timeout(100)
            r = p.evaluate("() => { const g = document.getElementById('go').getBoundingClientRect(), c = document.querySelector('.credit').getBoundingClientRect(); return [g.top >= 0 && g.bottom <= innerHeight, c.bottom <= innerHeight]; }"); check(all(r), f'{w} x {h}, {l}: the start button and the credit are on the screen', r); look('title ' + l)
        p.evaluate("() => { setLang('en'); G.start(); document.getElementById('title').hidden = true; adv(4); draw(); tap('mapo'); }"); look('map')
        p.evaluate("() => { const q = points().find(q => q.id == 'opera'); G.travel.open(q); }"); look('map card'); p.context.close()


# ---------- photo mode ----------
PHOTO = """
window.nums = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => ['number', 'boolean', 'string'].includes(typeof v) || (Array.isArray(v) && v.every(q => typeof q == 'number'))).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v]));
// everything that must stand still, and must be the same again afterwards; the camera and the light apart
window.still = () => JSON.stringify({ t: G.time, p: nums(G.p), ride: G.ride && nums(G.ride), gon: G.gon && [nums(G.gon), nums(G.gon.c.o)], bike: G.bike && nums(G.bike), q: METRO.q, mr: METRO.ride && nums(METRO.ride), trains: METRO.states.map(nums),
  fleet: fleet.map(v => [v.x, v.z, v.s, v.v, v.door, v.dwell]), cars: cars.map(c => [c.x, c.z, c.v]), peds: peds.map(w => [w.x, w.z, w.on, w.ph]), riders: riders.map(r => [r.x, r.z, r.ph]), cabins: cabins.map(c => [c.o.x, c.o.y, c.o.z, c.open]), stamps: G.stamps, taught: G.taught, saved: localStorage.getItem('almaty-lines-v2') });
window.scene = KCX.world.parent;
window.lit = () => JSON.stringify([G.tod, G.winter, G.rain, G.wint, G.wet, G.high, G.haze, G.renderer.toneMappingExposure, scene.fog, LAND.sunC.value, LAND.up.value, LAND.snow.value, document.getElementById('tod').textContent, drops().rain.visible, drops().snow.visible, KCX.leafM[0].alphaTest]);
window.eyes = () => JSON.stringify([G.cam.position.toArray(), G.cam.rotation.toArray(), G.cam.zoom, G.cam.fov, G.cam.aspect, G.cam.view && G.cam.view.enabled]);
window.shown = () => JSON.stringify(['mats', 'trail'].map(n => KCX.world.getObjectByName(n)?.visible));
window.press = (code) => { key(code, 1); key(code, 0); };
window.chip = (v) => document.querySelector(`#phopts [data-v="${v}"]`).click();
window.touch = (e, t, id, x, y) => document.getElementById(e).dispatchEvent(new PointerEvent(t, {pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true}));
window.steerTo = (a, secs) => { const c = G.photo.at, d = a - c.yaw - Math.PI, o = []; const k = [[Math.cos(d) > .38, 'KeyW'], [Math.cos(d) < -.38, 'KeyS'], [Math.sin(d) > .38, 'KeyA'], [Math.sin(d) < -.38, 'KeyD']]; k.forEach(([on, q]) => on && key(q, 1)); for (let t = 0; t < secs; t += .04) { const x = c.x, z = c.z; G.step(.04); o.push([c.x, c.z, Math.hypot(c.x - x, c.z - z), c.y]); } k.forEach(([on, q]) => on && key(q, 0)); return o; };
window.until = async (f, ms = 60000) => { for (let t = 0; t < ms; t += 40) { const r = f(); if (r) return r; await new Promise(r => setTimeout(r, 40)); } return null; };
// presses the shutter and waits for the file; returns its pixels
window.shoot = async () => { document.getElementById('phshutter').click(); const s = await until(() => { const n = G.photo.state().now; return n && n.file && !document.getElementById('phsave').disabled ? n : null; }); return s && pixels(s.file); };
window.pixels = async (f) => { const b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(b, 0, 0); window.last = { name: f.name, type: f.type, size: f.size, w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; return last; };
window.share_ = (im, x0, y0, x1, y1, f) => { let n = 0, all = 0; for (let y = Math.round(y0); y < y1; y += 3) for (let x = Math.round(x0); x < x1; x += 3) { const o = (y * im.w + x) * 4; all++; if (f(im.d[o], im.d[o + 1], im.d[o + 2])) n++; } return n / all; };
window.paper = (r, g, b) => r > 248 && g > 243 && b > 230; window.ink = (r, g, b) => r < 110 && g < 110 && b < 110;
window.apart = (a, b, h) => { let s = 0, n = 0; for (let i = 0; i < a.w * h * 4; i += 28) { s += Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]); n += 3; } return s / n; };
0"""


def in_and_out(page, name, reach=None):
    """Photo mode where the player is now: nothing moves, the camera moves as far as it may, afterwards all is as before."""
    r = page.evaluate("""() => { G.hud(); const cam = document.getElementById('cam'), b = cam.getBoundingClientRect(), up = !!b.width && document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('button') === cam;
      const a = [still(), lit(), eyes(), shown()]; tap('cam'); const opened = G.photo.isOpen, same = eyes() == a[2];
      const o = [], from = [G.photo.at.x, G.photo.at.z]; for (let i = 0; i < 8; i++) o.push(...steerTo(i * .785, 2.4)); const far = Math.max(...o.map(q => Math.hypot(q[0] - from[0], q[1] - from[1]))), leap = Math.max(...o.map(q => q[2]));
      if (!METRO.inside) { chip(3); chip('snow'); chip('film'); } adv(60, .05); const froze = still() == a[0]; const changed = METRO.inside || lit() != a[1];
      document.getElementById('phx').click(); const b2 = [still(), lit(), eyes(), shown()], t = G.time, v = fleet.map(v => [v.x, v.z]); G.step(.04);
      return {up, opened, same, froze, changed, far, leap, back: a.map((q, i) => q === b2[i]), open: G.photo.isOpen, dt: G.time - t, jump: Math.max(...fleet.map((q, i) => Math.hypot(q.x - v[i][0], q.z - v[i][1])))}; }""")
    check(r['up'] and r['opened'] and r['same'], f'{name}: the button is in reach and opens photo mode without a jump', [r['up'], r['opened'], r['same']])
    check(r['froze'] and r['changed'], f'{name}: nothing moves meanwhile, only the light of the photo changes', [r['froze'], r['changed']])
    lo, hi = reach or (1, 3.02)
    check(lo <= r['far'] <= hi and r['leap'] < .3, f'{name}: the camera moves a little and never leaps', f"{r['far']:.2f} m, step {r['leap']:.2f} m")
    check(all(r['back']) and not r['open'], f'{name}: leaving puts back player, light, camera and arrows', dict(zip(('world', 'light', 'camera', 'arrows'), r['back'])))
    check(abs(r['dt'] - .04) < 1e-6 and r['jump'] < 1, f'{name}: the game goes on from the same moment', f"{r['jump']:.2f} m")


def photo(page):
    """Photo mode in the street: in and out, keys, fingers, and no way through a wall."""
    page.evaluate(SCENES); page.evaluate(PHOTO)
    page.evaluate("() => fresh(LM('kbtu'))"); in_and_out(page, 'street')
    page.evaluate("() => { G.setTod(3); G.winter = true; adv(12); }")
    r = page.evaluate("() => [G.wint, G.wint > .05 && G.wint < .95]"); check(r[1], 'and once more while evening and snow are just coming', f'{r[0]:.2f}')
    in_and_out(page, 'street, halfway to snow')
    r = page.evaluate("""() => { G.setTod(1, true); G.winter = false; adv(100); const a = [still(), lit(), eyes()]; press('KeyP'); const on = G.photo.isOpen;
      for (const k of ['KeyE', 'KeyF', 'KeyV', 'KeyC', 'KeyG', 'KeyB', 'KeyM', 'KeyT', 'KeyN', 'ShiftLeft']) press(k); adv(4); const quiet = still() == a[0] && lit() == a[1] && !G.travel.isOpen && G.photo.isOpen && document.getElementById('sheet').hidden;
      press('Escape'); const off = !G.photo.isOpen; press('KeyP'); press('KeyP'); return [on, quiet, off, !G.photo.isOpen, still() == a[0], eyes() == a[2]]; }""")
    check(all(r), 'P opens and closes it, Escape closes it, and no other key of the game does anything', r)
    r = page.evaluate("""() => { tap('cam'); const c = G.photo.at, y = c.yaw, p = G.p.yaw; touch('phview', 'pointerdown', 1, 200, 300); touch('phview', 'pointermove', 1, 240, 300); const turned = c.yaw - y;
      touch('phview', 'pointerdown', 2, 240, 400); touch('phview', 'pointermove', 2, 240, 500); const zoom = c.zoom, flat = c.roll; for (let i = 1; i <= 10; i++) touch('phview', 'pointermove', 2, 240 + 12 * i, 500); const roll = c.roll; for (const i of [1, 2]) touch('phview', 'pointerup', i, 240, 400);
      document.getElementById('phview').dispatchEvent(new WheelEvent('wheel', {deltaY: -300, cancelable: true})); const wheel = c.zoom, cam = G.cam.zoom; document.getElementById('phlevel').click(); const level = [c.zoom, c.roll];
      const same = G.p.yaw == p; document.getElementById('phx').click(); return {turned, zoom, flat, roll, wheel, cam, level, same, back: G.cam.zoom}; }""")
    check(abs(r['turned']) > .1 and r['same'], 'a finger looks around, and the player does not turn with it', f"{r['turned']:.2f}")
    check(1.9 < r['zoom'] < 2.1 and r['flat'] == 0 and abs(r['roll']) > .1, 'two fingers zoom, and tilt once they clearly turn', f"{r['zoom']:.2f}, {r['roll']:.2f}")
    check(r['wheel'] > r['zoom'] and r['cam'] == r['wheel'] and r['level'] == [1, 0] and r['back'] == 1, 'the wheel zooms, "Straighten" and leaving undo it', r['level'])
    r = page.evaluate("""() => { tap('cam'); const s = document.getElementById('phstick').getBoundingClientRect(), c = G.photo.at, x = c.x, z = c.z, m = s.left + s.width / 2, n = s.top + s.height / 2; touch('phstick', 'pointerdown', 5, m, n); touch('phstick', 'pointermove', 5, m, n - 40); adv(20);
      const d = Math.hypot(c.x - x, c.z - z), f = ((c.x - x) * -Math.sin(c.yaw) + (c.z - z) * -Math.cos(c.yaw)) / d; touch('phstick', 'pointerup', 5, m, n); const X = c.x; adv(10); const stop = c.x == X; press('Escape'); return [d, f, stop]; }""")
    check(r[0] > .8 and r[1] > .99 and r[2], 'the small stick steps forward, and stops when let go', r)
    r = page.evaluate("""async () => { let n = 0, inside = 0, far = 0, held = 0, leap = 0; for (const id of ['kbtu', 'tsum', 'spire', 'opera', 'arasan', 'hotel']) { const l = LM(id); if (!l) continue; await fresh(l);
        // against the nearest wall: walk about until something is touched
        for (const a of [0, 1.6, 3.1, 4.7]) { Object.assign(G.p, {x: l.sx, z: l.sz, yaw: a, mx: 0, mz: 0}); key('KeyW', 1); key('ShiftLeft', 1); let i = 0, x, z; do { x = G.p.x; z = G.p.z; G.step(.05); } while (++i < 400 && !G.ride && Math.hypot(G.p.x - x, G.p.z - z) > .1 | i < 20); key('KeyW', 0); key('ShiftLeft', 0); if (G.ride) { G.ride = null; continue; } adv(6);
          press('KeyP'); const X = G.photo.at.x, Z = G.photo.at.z; for (let k = 0; k < 8; k++) for (const o of steerTo(k * .785, 2)) { n++; const q = {x: o[0], z: o[1]}; pushOut(q, .28); if (Math.hypot(q.x - o[0], q.z - o[1]) > .02) inside++; far = Math.max(far, Math.hypot(o[0] - X, o[1] - Z)); leap = Math.max(leap, o[2]); if (o[2] < .01) held++; } press('Escape'); } }
      return {n, inside, far, held, leap}; }""")
    check(r['n'] > 3000 and r['held'] > 200 and r['inside'] == 0 and r['far'] <= 3.02 and r['leap'] < .31, 'pushing the camera at walls from two dozen places never gets it into one', r)
    r = page.evaluate("() => { tap('near'); const a = document.getElementById('cam2').getClientRects().length > 0; tap('cam2'); const b = G.photo.isOpen, h = getComputedStyle(document.getElementById('sheet')).visibility; press('Escape'); const c = !document.getElementById('sheet').hidden; tap('shx'); G.travel.open(); G.photo.open(); const d = G.photo.isOpen; G.travel.key({code: 'Escape'}); return [a, b, h, c, d]; }")
    check(r == [True, True, 'hidden', True, False], 'with a sheet open the button waits under the street sign; behind the map there is none', r)


def photo_rides(page):
    """Photo mode in a tram on the move, at the wheel, in the gondola, on a bicycle, on Kok-Tobe and in the metro."""
    page.evaluate(SCENES); page.evaluate(PHOTO)
    for name, reach in (('tram', (1, 3.02)), ('seated', (.2, .52)), ('driving', (.2, .52)), ('gondola', (.3, 1.5)), ('hilltop', None), ('bicycle', None), ('platform', None), ('train', (1, 3.02))):
        ok = page.evaluate('n => SCENE[n]()', name); check(ok is not False, f'{name}: reached')
        if name == 'bicycle': page.evaluate("() => { key('KeyW', 1); adv(40); key('KeyW', 0); }")
        in_and_out(page, name, reach)
        r = page.evaluate("""() => { press('KeyP'); let bad = 0, n = 0; for (let i = 0; i < 8; i++) for (const o of steerTo(i * .785 + .3, 2)) { n++; const v = G.ride && !G.ride.out && G.ride.v; if (v) { const [a, b] = v.toLocal(o[0], o[1]); if (Math.abs(a) > v.S.hw - .2 || Math.abs(b) > v.S.L / 2 - .3) bad++; }
            if (G.gon) { const c = G.gon.c.o, k = Math.cos(c.yaw), s = Math.sin(c.yaw), x = o[0] - c.x, z = o[1] - c.z; if (Math.abs(x * k - z * s) > .56 || Math.abs(x * s + z * k) > .43) bad++; } if (METRO.ride) { const t = METRO.states[METRO.ride.i]; if (Math.abs(o[0] - G.photo.state().was.x) > 2.1) bad++; } }
          press('Escape'); return [n, bad]; }""")
        if name in ('tram', 'seated', 'driving', 'gondola', 'train'): check(r[0] > 300 and r[1] == 0, f'{name}: the camera stays inside', r)
        if name == 'bicycle': check(page.evaluate("() => { const m = G.bike.m; return m.limbs.visible && m.joints.visible; }"), 'the hands are back on the bars')
    r = page.evaluate("""async () => { await SCENE.tram(); const v = G.ride.v, s = v.s; tap('a2'); adv(3); G.hud(); press('KeyP'); steerTo(1, 1); press('Escape'); return [G.ride.out, v.s >= s]; }""")
    check(r == [True, True], 'the outside view of a tram can be photographed too', r)


def photo_picture(page):
    """The picture itself: size, shape, strip, looks, nothing of the interface."""
    page = open_game(page.context.browser, page.url, width=390, height=844, mobile=True)
    page.wait_for_function('G.guide.ready', timeout=60000); page.evaluate(SCENES); page.evaluate(PHOTO)
    page.evaluate("async () => { await fresh(LM('opera')); G.guide.to(LM('kbtu'), true); adv(30); const T = KCX.world.getObjectByName('trail').instanceMatrix.array; G.p.yaw = Math.atan2(T[12 + 32] - G.p.x, T[14 + 32] - G.p.z); G.p.pitch = -.35; adv(1, .001); draw(); }")
    lit = "(r, g, b) => r > 225 && g > 165 && g < 235 && b < 95"
    before = page.evaluate("f => { G.render(); const c = document.createElement('canvas'), e = G.renderer.domElement; c.width = e.width; c.height = e.height; const g = c.getContext('2d'); g.drawImage(e, 0, 0); const im = {w: c.width, d: g.getImageData(0, 0, c.width, c.height).data}; return share_(im, 0, 0, c.width, c.height, eval(f)); }", lit)
    r = page.evaluate("""async f => { const size = [G.renderer.domElement.width, G.renderer.domElement.height]; tap('cam'); const im = await shoot(); if (!im) return null; window.one = im; const H = Math.round(92 * im.w / 1080), t = im.h - H;
      return {w: im.w, h: im.h, name: im.name, type: im.type, kb: im.size / 1024 | 0, strip: share_(im, 0, t + 3, im.w, im.h, paper), above: share_(im, 0, t - 60, im.w, t - 4, paper), left: share_(im, 30, t + 10, im.w * .4, im.h - 10, ink), right: share_(im, im.w * .62, t + 10, im.w - 30, im.h - 10, ink), mid: share_(im, 0, t + 3, 24, im.h, paper),
        arrows: share_(im, 0, 0, im.w, t, eval(f)), words: G.photo.words(), same: size[0] == G.renderer.domElement.width && size[1] == G.renderer.domElement.height, view: G.cam.view?.enabled}; }""", lit)
    if not check_(r, 'a picture is taken'): return
    check(r['w'] == 1080 and abs(r['h'] / r['w'] - 844 / 390) < .003 and r['type'] == 'image/jpeg' and r['kb'] > 80, 'upright: at least 1080 px on the short side, in the shape of the screen', [r['w'], r['h'], r['kb']])
    check(r['strip'] > .7 and r['mid'] > .98 and r['above'] < .2 and r['left'] > .04 and r['right'] > .03, 'a slim strip with words on both sides lies along the lower edge', [round(r[k], 3) for k in ('strip', 'above', 'left', 'right')])
    check(before > .0005 and r['arrows'] < before / 20, 'the yellow arrows of the guide are on the screen but not in the picture', [round(before, 5), round(r['arrows'], 5)])
    check(r['same'] and not r['view'], 'afterwards the game draws at its own size again')
    r = page.evaluate("""async () => { const a = window.one; document.querySelector('#phonly input').click(); await until(() => !document.getElementById('phsave').disabled && G.photo.state().now.file); await new Promise(r => setTimeout(r, 200)); await until(() => !document.getElementById('phsave').disabled); const b = await pixels(G.photo.state().now.file), H = Math.round(92 * a.w / 1080);
      return {strip: share_(b, 0, b.h - H + 3, b.w * .5, b.h, paper), white: share_(b, b.w * .7, b.h - H, b.w - 30, b.h - 25, (r, g, c) => r > 235 && g > 235 && c > 235), rest: apart(a, b, a.h - H - 30)}; }""")
    check(r['strip'] < .1 and r['white'] > .02 and r['rest'] < 1, 'one tap leaves only the name of the game, on the same picture', {k: round(v, 3) for k, v in r.items()})
    r = page.evaluate("""async () => { tap('phback'); const o = {}, sat = (im) => { let s = 0, n = 0; for (let i = 0; i < im.w * (im.h - 100) * 4; i += 44) { s += Math.max(im.d[i], im.d[i + 1], im.d[i + 2]) - Math.min(im.d[i], im.d[i + 1], im.d[i + 2]); n++; } return s / n; };
      for (const l of ['natural', 'film', 'mono']) { chip(l); o[l] = await shoot(); tap('phback'); } const h = one.h - 100; return {same: apart(one, o.natural, h), film: apart(one, o.film, h), mono: apart(one, o.mono, h), sat: [sat(o.natural), sat(o.film), sat(o.mono)], css: getComputedStyle(document.getElementById('c')).filter}; }""")
    check(r['same'] < .5 and r['film'] > 8 and r['mono'] > 8 and r['sat'][2] < 3 < r['sat'][1] < r['sat'][0], 'the three looks differ; the same view twice gives the same picture', {k: round(v, 1) if isinstance(v, float) else v for k, v in r.items()})
    # the live view against the picture, in the old film look: both are made from the same numbers
    page.evaluate("() => { chip('film'); G.render(); document.querySelectorAll('#phopts, #phbar, #phtop').forEach(e => e.style.opacity = 0); }"); page.wait_for_timeout(500); live = page.screenshot(type='png')
    import base64
    r = page.evaluate("""async s => { document.querySelectorAll('#phopts, #phbar, #phtop').forEach(e => e.style.opacity = ''); const live = await pixels(await (await fetch('data:image/png;base64,' + s)).blob()), im = await shoot(), mean = (p, y0, y1) => { const m = [0, 0, 0]; let n = 0; for (let y = Math.round(p.h * y0); y < p.h * y1; y += 4) for (let x = 0; x < p.w; x += 4) { const o = (y * p.w + x) * 4; for (const i of [0, 1, 2]) m[i] += p.d[o + i]; n++; } return m.map(v => v / n); };
      let worst = 0; for (const y of [.02, .3, .6]) { const a = mean(live, y, y + .25), b = mean(im, y, y + .25); for (const i of [0, 1, 2]) worst = Math.max(worst, Math.abs(a[i] - b[i])); } tap('phback'); chip('natural'); return worst; }""", base64.b64encode(live).decode())
    check(r < 5, 'what one sees before the shot is what one gets', f'{r:.1f} of 255')
    page.set_viewport_size(dict(width=844, height=390)); page.wait_for_timeout(200)
    r = page.evaluate("async () => { G.render(); const im = await shoot(); tap('phback'); return [im.w, im.h, share_(im, 0, im.h - 74, im.w, im.h, paper)]; }")
    check(r[1] == 1080 and abs(r[0] / r[1] - 844 / 390) < .003 and r[2] > .8, 'sideways: the same the other way round', r)
    page.set_viewport_size(dict(width=390, height=844)); page.wait_for_timeout(200)
    r = page.evaluate("""async () => { const P = WebGL2RenderingContext.prototype, d = Object.getOwnPropertyDescriptor(P, 'drawingBufferWidth'), cap = (n) => Object.defineProperty(P, 'drawingBufferWidth', {configurable: true, get() { return Math.min(n, d.get.call(this)); }});
      cap(900); const a = await shoot(), said = document.getElementById('phsay').textContent; tap('phback'); cap(9); document.getElementById('phshutter').click(); await until(() => !document.getElementById('phworry').hidden, 20000); const none = [document.getElementById('phworry').textContent, G.photo.isOpen, !!G.photo.state().now];
      Object.defineProperty(P, 'drawingBufferWidth', d); const again = await shoot(); tap('phback'); return {w: a.w, said, none, again: again.w}; }""")
    check(r['w'] == 810 and 'smaller' in r['said'], 'with little memory the picture is smaller, and says so', [r['w'], r['said']])
    check('memory' in r['none'][0] and r['none'][1] and not r['none'][2] and r['again'] == 1080, 'with none it says so, the mode stays open, and the next one works', r['none'])
    page.context.close()


def check_(r, what):
    check(bool(r), what); return bool(r)


def photo_names(page):
    """The name on the strip follows the year and the place."""
    page.evaluate(SCENES); page.evaluate(PHOTO); year = page.evaluate('YEAR')
    r = page.evaluate("""async () => { const o = {}; const say = () => { press('KeyP'); const w = G.photo.words(); press('Escape'); return [w.place, w.year]; };
      await fresh({sx: 330, sz: 135, yaw: 1.57}); G.hud(); o.street = [...say(), document.getElementById('st').textContent]; await fresh(LM('opera')); o.sight = [...say(), LM('opera').n]; await fresh(LM('koktobe')); o.hill = say(); if (METRO.open) { METRO.visit(2, 2, 10, 0); adv(4); o.metro = say(); METRO.quit(); } return o; }""")
    check(r['street'][0] == r['street'][2] and r['street'][1] == str(year), f'{year}: in a street the picture carries the name on the street sign and the year', r['street'])
    check(r['sight'][0] == r['sight'][2] and r['sight'][1] == str(year), f'{year}: a sight in the middle of the picture gives its name', r['sight'])
    r2 = page.evaluate("""async () => { const o = {}, say = () => { press('KeyP'); const w = G.photo.words(); press('Escape'); return w.place; };
      for (const id of ['tsum', 'bazaar', 'lermontov', 'opera', 'kbtu', 'library']) { await fresh(LM(id)); o[id] = [say(), LM(id).n]; }
      await fresh({sx: 1154, sz: 1413, yaw: Math.atan2(1184 - 1154, 1204 - 1413)}); o.hotel = [say(), LM('hotel').n]; return o; }""")
    check(all(a == b for a, b in r2.values()), f'{year}: wide sights and a far tower give their names too', r2)
    check(r['hill'][0] == 'Kok-Tobe' and (year < 2011 or 'Almaly' in r['metro'][0]), f'{year}: the hill and the metro have theirs', [r['hill'], r.get('metro')])


def photo_album(page):
    """Share, Save, the album and what happens when the browser refuses."""
    page.evaluate(SCENES); page.evaluate(PHOTO)
    r = page.evaluate("""async () => { await fresh(LM('kbtu')); window.sent = []; navigator.canShare = (d) => !!d.files?.length; navigator.share = (d) => { sent.push({files: d.files, tap: window.tapping, keys: Object.keys(d)}); return window.answer || Promise.resolve(); };
      tap('cam'); document.getElementById('phshutter').click(); await until(() => G.photo.state().now); const early = document.getElementById('phshare').disabled; await until(() => !document.getElementById('phsave').disabled); const b = document.getElementById('phshare'), up = !b.hidden;
      window.tapping = true; b.click(); window.tapping = false; const f = sent[0]?.files[0], im = f && await pixels(f); return {early, up, n: sent.length, tap: sent[0]?.tap, keys: sent[0]?.keys, file: f instanceof File && f.type, size: f?.size, w: im?.w, h: im?.h, name: f?.name}; }""")
    check(r['early'] and r['up'] and r['tap'] and r['keys'] == ['files'] and r['file'] == 'image/jpeg' and r['size'] > 50000 and min(r['w'], r['h']) == 1080 and r['name'].endswith('-2026.jpg'), 'Share hands the finished picture to the phone, straight from the tap', r)
    r = page.evaluate("""async () => { const say = async (e) => { window.answer = Promise.reject(e); tap('phshare'); await new Promise(r => setTimeout(r, 80)); const p = document.getElementById('phsay'); return p.hidden ? '' : p.textContent; }; const a = await say(new DOMException('', 'AbortError')), b = await say(new DOMException('', 'NotAllowedError')); window.answer = null; return [a, b]; }""")
    check(r[0] == '' and 'Save' in r[1], 'putting the sheet away says nothing, a refusal says what to do', r)
    with page.expect_download() as d: page.evaluate("tap('phsave')")
    size = os.path.getsize(d.value.path()); check(d.value.suggested_filename.startswith('almaty-lines-') and size > 50000, 'Save downloads it', [d.value.suggested_filename, size])
    r = page.evaluate("""async () => { tap('phback'); navigator.canShare = undefined; const im = await shoot(); const r = [document.getElementById('phshare').hidden, document.getElementById('phsave').hidden]; tap('phback'); return r; }""")
    check(r == [True, False], 'where a phone cannot share there is only Save', r)
    r = page.evaluate("""async () => { await G.photo.state().keeping; const A = G.photo.album, a = (await A.list()).length; document.getElementById('phshutter').click(); await until(() => G.photo.state().now); tap('phback'); const shut = !G.photo.state().now; await until(() => false, 2500); await G.photo.state().keeping; const l = await A.list(); return [shut, l.length - a, !!(await A.read(l[0].id))]; }""")
    check(r == [True, 1, True], 'a photo closed at once is in the album all the same', r)
    r = page.evaluate("""async () => { const c = document.createElement('canvas'); c.width = 60; c.height = 120; const g = c.getContext('2d'), A = G.photo.album; for (let i = 0; i < 33; i++) { g.fillStyle = `rgb(${i * 7},0,0)`; g.fillRect(0, 0, 60, 120); const b = await new Promise(r => c.toBlob(r, 'image/jpeg')); await A.add({at: 1000 + i, place: 'Street ' + i, year: '2026', w: 60, h: 120}, b, b); }
      const l = await A.list(), all = await new Promise(r => { indexedDB.open('almaty-lines-photos').onsuccess = (e) => { const d = e.target.result, q = d.transaction('photos').objectStore('photos').count(); q.onsuccess = () => { d.close(); r(q.result); }; }; }); return [l.length, l[0].place, l[29].place, all]; }""")
    check(r == [30, 'Street 32', 'Street 3', 30], 'the album keeps the last 30, newest first, and lets go of the pictures of the others', r)
    page.reload(); page.wait_for_function('window.G && G.ready', timeout=90000); page.evaluate(HELPERS + ';0'); page.evaluate("G.start(); document.getElementById('title').hidden = true; adv(4)"); page.evaluate(PHOTO)
    r = page.evaluate("""async () => { tap('cam'); tap('phopen'); await until(() => document.querySelectorAll('#phgrid button').length, 9000); const g = [...document.querySelectorAll('#phgrid img')], note = document.getElementById('phnote').textContent; await until(() => g.every(i => i.complete)); const broken = g.filter(i => !i.naturalWidth).length;
      g[1].closest('button').click(); await until(() => !document.getElementById('phsave').disabled, 9000); const im = await pixels(G.photo.state().now.file); return {n: g.length, first: g[0].alt, broken, note, w: im.w, red: im.d[0], only: document.getElementById('phonly').hidden}; }""")
    check(r['n'] == 30 and 'Street 32' in r['first'] and not r['broken'] and r['w'] == 60 and abs(r['red'] - 31 * 7) < 4 and r['only'], 'after a reload the album is still there and a photo opens from it', r)
    check('this device only' in r['note'] and '30' in r['note'], 'it says that the photos live on this device only', r['note'])
    r = page.evaluate("""async () => { const d = document.getElementById('phdel'), n = async () => (await G.photo.album.list()).length, a = await n(); d.click(); const asks = d.textContent, b = await n(); d.click(); await until(() => document.querySelectorAll('#phgrid button').length == 29, 9000); const c = await n(), l = await G.photo.album.list(); press('Escape'); const cam = document.getElementById('phalbum').hidden && G.photo.isOpen; press('Escape'); return [a, asks, b, c, l.some(q => q.place == 'Street 31'), cam, G.photo.isOpen]; }""")
    check(r == [30, 'Tap again to delete', 30, 29, False, True, False], 'a photo is deleted by a second tap; Escape goes back step by step', r)
    r = page.evaluate("""async () => { const out = {}, P = IDBObjectStore.prototype, add = P.add, open = IDBFactory.prototype.open, say = () => { const p = document.getElementById('phsay'); return p.hidden ? '' : p.textContent; }; tap('cam');
      P.add = function () { throw new DOMException('', 'QuotaExceededError'); }; let im = await shoot(); await G.photo.state().keeping; out.full = [say(), !!im, document.getElementById('phsave').disabled]; tap('phback'); P.add = add;
      await new Promise(r => { const q = indexedDB.deleteDatabase('almaty-lines-photos'); q.onsuccess = r; });   // closes the open one
      IDBFactory.prototype.open = () => { throw new DOMException('', 'SecurityError'); }; im = await shoot(); await G.photo.state().keeping; out.refused = [say(), !!im, document.getElementById('phsave').disabled]; tap('phback'); tap('phopen'); await until(() => !document.getElementById('phnone').hidden, 5000); out.album = document.getElementById('phnone').textContent; IDBFactory.prototype.open = open; press('Escape');
      im = await shoot(); await G.photo.state().keeping; out.again = [say(), (await G.photo.album.list()).length]; tap('phback'); press('Escape'); return out; }""")
    check('No room' in r['full'][0] and r['full'][1:] == [True, False], 'a full device says so, and the picture can still be shared and saved', r['full'])
    check('does not let' in r['refused'][0] and r['refused'][1:] == [True, False] and 'does not let' in r['album'], 'so does a browser that keeps nothing', [r['refused'], r['album']])
    check(r['again'] == ['', 1], 'and once it is allowed again, photos are kept', r['again'])


def photo_layout(page, sizes):
    """Nothing in photo mode lies on anything else; pictures in tools/out/layout"""
    out = harness.OUT / 'layout'; out.mkdir(parents=True, exist_ok=True)
    for w, h, mobile in sizes:
        p = open_game(page.context.browser, page.url, width=w, height=h, mobile=mobile); p.evaluate(PHOTO)
        look = """ids => { const o = ids.flatMap(id => { const e = document.getElementById(id); if (!e) return [id + ' missing']; return id == 'phopts' ? [...e.querySelectorAll('button')].map(b => [b.textContent, b.getBoundingClientRect()]) : [[id, e.getBoundingClientRect()]]; }).filter(q => typeof q == 'string' || q[1].width), bad = o.filter(q => typeof q == 'string');
          const l = o.filter(q => typeof q != 'string'); l.forEach(([a, p], i) => { if (p.left < -1 || p.top < -1 || p.right > innerWidth + 1 || p.bottom > innerHeight + 1) bad.push(a + ' off the screen'); for (const [b, q] of l.slice(i + 1)) if (p.left < q.right - 1 && p.right > q.left + 1 && p.top < q.bottom - 1 && p.bottom > q.top + 1) bad.push(a + ' on ' + b); }); return [[...bad, ...under()], l.length]; }"""
        p.evaluate("() => { adv(4); draw(); tap('cam'); touch('phview', 'pointerdown', 1, 200, 200); touch('phview', 'pointerdown', 2, 200, 100); touch('phview', 'pointermove', 2, 200, 90); touch('phview', 'pointerup', 1, 0, 0); touch('phview', 'pointerup', 2, 0, 0); G.render(); }"); p.wait_for_timeout(400)
        r = p.evaluate(look, ['phx', 'phhint', 'phlevel', 'phopts', 'phstick', 'phshutter', 'phopen']); check(not r[0] and r[1] == 16, f'{w} x {h}: photo mode', r); p.screenshot(path=str(out / f'{w}x{h}-photo.png'))
        p.evaluate("async () => { navigator.canShare = () => true; navigator.share = async () => {}; await shoot(); await G.photo.state().keeping; document.getElementById('phsay').hidden = false; document.getElementById('phsay').textContent = 'This browser does not let the game keep photos (perhaps a private window). Share or save it now.'; }"); p.wait_for_timeout(300)
        r = p.evaluate(look, ['phimg', 'phsay', 'phonly', 'phshare', 'phsave', 'phdel']); check(not r[0] and r[1] == 6, f'{w} x {h}: the finished picture', r); p.screenshot(path=str(out / f'{w}x{h}-photo-done.png')); p.context.close()


SECTIONS = {'photo': photo, 'photo-rides': photo_rides, 'photo-picture': photo_picture, 'photo-names': photo_names, 'photo-names-1992': photo_names, 'photo-album': photo_album, 'photo-layout': lambda page: photo_layout(page, [(390, 844, True), (360, 640, True), (1280, 800, False)]), 'photo-layout-sideways': lambda page: photo_layout(page, [(844, 390, True), (667, 375, True)]), 'layout-phone': layout([(390, 844), (360, 640)], True), 'layout-desktop': layout([(1280, 800), (1000, 600)], False), 'layout-sideways': layout([(844, 390)], True), 'badge': badge, 'joined': joined, 'rides': rides, 'waving-tram': lambda page: waving(page, ['tram']), 'waving-trolley': lambda page: waving(page, ['trolley']), 'waving-bus': lambda page: waving(page, ['bus']), 'prompts': prompts, 'stops': stop_card, 'first-minute': first_minute, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic, 'streets': streets, 'facades': facades, 'transit': transit, 'clearance': clearance, 'lineside': lineside, 'light': light, 'eras': eras, 'people': people, 'metro': metro, 'metro-before': before_metro, 'bikes': bikes, 'bike-years': bike_years, 'phone': phone, 'places': places, 'map': travel_map, 'sound': sound, 'guide': guide, 'guide-trip': guide_trip, 'guide-metro': guide_metro, 'guide-years': guide_years, 'two-minutes': two_minutes, 'tap': tap, 'offices': offices, 'marks': marks, 'guide-ways': guide_ways, 'guide-line': guide_line, 'guide-looks': guide_looks, 'words-phone': layout([(390, 844)], True, ('ru', 'kk')), 'names-2026': names(2026), 'names-2000': names(2000), 'names-1992': names(1992), 'languages': tongues, 'cards': cards, 'signs': signs}
YEARS = {'metro-before': 2000, 'photo-names-1992': 1992, 'names-2000': 2000, 'names-1992': 1992}      # sections that need another year
for year, parts in ((2026, 6), (2000, 2), (1992, 2)):      # about a minute each
    for i in range(parts):
        SECTIONS[f'arrive-{year}-{i + 1}'] = arrive(i, parts)
        if year != 2026: YEARS[f'arrive-{year}-{i + 1}'] = year
if len(sys.argv) != 2:      # several sections: one process each, side by side
    names = sys.argv[1:] or list(SECTIONS)
    from concurrent.futures import ThreadPoolExecutor
    def one(n):
        r = subprocess.run([sys.executable, __file__, n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        print(r.stdout, flush=True)
        return r.returncode
    with ThreadPoolExecutor(2) as pool:      # two games at a time: more than that and a busy computer is too slow to load them
        bad = [n for n, c in zip(names, pool.map(one, names)) if c]
    print('SECTIONS FAILED: ' + ', '.join(bad) if bad else 'ALL SECTIONS PASSED')
    sys.exit(1 if bad else 0)
for name in sys.argv[1:]:
    print('\n== ' + name)
    with game(year=YEARS.get(name)) as page:      # a fresh game for each section
        SECTIONS[name](page)
print('\n' + (f'{len(FAILED)} FAILED: ' + '; '.join(FAILED) if FAILED else 'all passed'))
sys.exit(1 if FAILED else 0)
