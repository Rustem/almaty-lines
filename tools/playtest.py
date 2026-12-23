"""Plays the parts of the game that must keep working, and fails loudly if one breaks.

    python3 tools/playtest.py            # everything, sections in parallel
    python3 tools/playtest.py gondola    # one section: see SECTIONS at the end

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
    check(r[0] > 200 and r[1] < .25 and not r[2], 'walkers keep to the pavements except to cross', f'{r[1] * 100:.0f}% on the road')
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
    check(r['walls'] and r['old'] <= 3, 'wall textures are painted only when a building that wears them is seen', f"{r['old']} of {r['all'] - 1} older ones")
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


SECTIONS = {'rides': rides, 'gondola': gondola, 'timetable': timetable, 'traffic': traffic, 'streets': streets, 'facades': facades}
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
