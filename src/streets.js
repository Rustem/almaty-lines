/* Almaty Lines - what moves and stands along the real streets: cars, people, lamps, parked cars, signals. */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import { H, map, net } from './map.js';
import { on } from './world.js';
import { hash, onSurface } from './chunks.js';
import { THEN } from './era.js';
import { PAINTS, second } from './cars-then.js';

const CELL = 128;
let grid; // street pieces by cell, to find those near the player
function near(x, z, r) {
  if (!grid) {
    grid = new Map();
    const add = (e, foot) => {
      const seen = new Set();
      for (let k = 0; k + 3 < e.p.length; k += 2) {
        const l = Math.hypot(e.p[k + 2] - e.p[k], e.p[k + 3] - e.p[k + 1]),
          n = Math.ceil(l / 60) || 1;
        for (let i = 0; i <= n; i++)
          seen.add(
            Math.floor(lerp(e.p[k], e.p[k + 2], i / n) / CELL) +
              ',' +
              Math.floor(lerp(e.p[k + 1], e.p[k + 3], i / n) / CELL),
          );
      }
      for (const k of seen) (grid.get(k) || grid.set(k, []).get(k)).push(foot ? { foot: e } : { e });
    };
    for (const e of net.edges) add(e);
    for (const s of map.roads) if (s.k === 'pedestrian') add(s, true);
  }
  const out = [],
    a = Math.floor((x - r) / CELL),
    b = Math.floor((x + r) / CELL),
    c = Math.floor((z - r) / CELL),
    d = Math.floor((z + r) / CELL);
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) out.push(...(grid.get(i + ',' + j) || []));
  return out;
}

/* a polyline moved sideways (to the right of travel) and cut back at both ends */
function shift(p, fwd, off, cut0, cut1) {
  const P = [],
    n = p.length / 2;
  for (let i = 0; i < n; i++) {
    const k = (fwd ? i : n - 1 - i) * 2;
    P.push([p[k], p[k + 1]]);
  }
  const O = P.map((q, i) => {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(n - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [q[0] - ((b[1] - a[1]) / l) * off, q[1] + ((b[0] - a[0]) / l) * off];
  });
  const s = measure(O),
    a = cut0,
    b = Math.max(a + 0.5, s.len - cut1),
    out = [point(s, a)];
  for (let i = 0; i < n; i++) if (s.s[i] > a + 0.2 && s.s[i] < b - 0.2) out.push(O[i]);
  out.push(point(s, b));
  return measure(out);
}
function measure(p) {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return { p, s, len: s[s.length - 1] };
}
function point(l, d) {
  let i = 1;
  while (i < l.p.length - 1 && l.s[i] < d) i++;
  const a = l.p[i - 1],
    b = l.p[i],
    n = l.s[i] - l.s[i - 1] || 1,
    t = clamp((d - l.s[i - 1]) / n, 0, 1);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
}

/* ---------- cars ---------- */
let seed = 77;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const cars = [];
let carMesh, carMesh2;
// e.h: room left on a one-way street for trams or buses coming the other way
const lanesOf = (e) =>
    e.one ? clamp(e.h ? Math.round((e.l * (e.w - e.h)) / e.w) : e.l, 1, 4) : clamp(Math.round(e.l / 2), 1, 3),
  laneCache = new Map();
function lane(i, d, n) {
  const key = i * 16 + d * 8 + n;
  let l = laneCache.get(key);
  if (l) return l;
  const e = net.edges[i],
    span = e.one ? e.w - (e.h || 0) : e.w / 2,
    w = span / lanesOf(e),
    cut = (q) => Math.min(e.len * 0.4, (net.nodes[q].out.length > 1 ? net.nodes[q].w / 2 : 0) + 4);
  l = shift(e.p, d, e.w / 2 - w * (n + 0.5), cut(d ? e.a : e.b), cut(d ? e.b : e.a));
  l.edge = e;
  l.arc = [i, d];
  l.gate = e.g[d ? 0 : 1];
  if (laneCache.size > 1500) laneCache.clear();
  laneCache.set(key, l);
  return l;
}
function choose(c) {
  const [i, d] = c.lane.arc,
    e = net.edges[i],
    end = point(c.lane, c.lane.len),
    opts = net.nodes[d ? e.b : e.a].out.filter((o) => o[0] !== i),
    all = opts.length ? opts : net.nodes[d ? e.b : e.a].out;
  if (!all.length) return null;
  let sum = 0;
  const w = all.map(([j, dj]) => {
    const f = net.edges[j],
      a = dj ? [f.p[0], f.p[1], f.p[2], f.p[3]] : [f.p.at(-2), f.p.at(-1), f.p.at(-4), f.p.at(-3)],
      t = Math.cos(Math.atan2(a[2] - a[0], a[3] - a[1]) - end[2]);
    return (sum += (t > 0.8 ? 6 : t > -0.6 ? 1 : 0.02) * (f.k < 5 ? 2 : 0.5));
  });
  const r = rnd() * sum,
    [j, dj] = all[w.findIndex((v) => v >= r)];
  c.next = lane(j, dj, Math.min(c.n, lanesOf(net.edges[j]) - 1));
  const a = end,
    b = point(c.next, 0),
    h = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45,
    P = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8,
      u = 1 - t,
      q = (m) => {
        const s = m ? Math.cos : Math.sin;
        return (
          u * u * u * a[m] +
          3 * u * u * t * (a[m] + s(a[2]) * h) +
          3 * u * t * t * (b[m] - s(b[2]) * h) +
          t * t * t * b[m]
        );
      };
    P.push([q(0), q(1)]);
  }
  c.turn = measure(P);
}
function spawn(c, p, far) {
  const opts = near(p.x, p.z, 260).filter((o) => o.e);
  for (let t = 0; t < 12 && opts.length; t++) {
    const { e } = opts[(rnd() * opts.length) | 0];
    if (e.k > 4 && rnd() < 0.75) continue;
    const d = e.one || rnd() < 0.5 ? 1 : 0;
    c.n = (rnd() * lanesOf(e)) | 0;
    const l = lane(e.i, d, c.n),
      s = rnd() * l.len,
      q = point(l, s),
      r = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (r > 270 || r < far || cars.some((o) => o !== c && Math.hypot(o.x - q[0], o.z - q[1]) < 9)) continue;
    Object.assign(c, { lane: l, on: l, s, x: q[0], z: q[1], yaw: q[2], v: c.vm * 0.6, age: 0, still: 0 });
    choose(c);
    return;
  }
  c.on = null;
  c.x = c.z = 1e6;
}
function buildCars(world, geo, mat, n, geo2) {
  carMesh = new THREE.InstancedMesh(geo, mat, n);
  carMesh.castShadow = true;
  carMesh.frustumCulled = false;
  world.add(carMesh);
  if (geo2) {
    carMesh2 = new THREE.InstancedMesh(geo2, mat, n); // the other model of the time
    carMesh2.castShadow = true;
    carMesh2.frustumCulled = false;
    world.add(carMesh2);
  }
  const C = new THREE.Color(),
    pal = PAINTS || [
      '#f3f2ee',
      '#f3f2ee',
      '#e4e2da',
      '#c9ccce',
      '#8f9699',
      '#33373c',
      '#17191c',
      '#17191c',
      '#7d2f36',
      '#2d5d86',
    ];
  for (let i = 0; i < n; i++) {
    cars.push({ i, vm: 8 + rnd() * 5, x: 1e6, z: 1e6, v: 0, yaw: 0, on: null });
    (carMesh2 && second(i) ? carMesh2 : carMesh).setColorAt(i, C.set(pal[(rnd() * pal.length) | 0]));
  }
}
const _none = new THREE.Matrix4().makeScale(0, 0, 0),
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  _o = {};
const brake = (d) => Math.sqrt(Math.max(0, 5 * d));
/* how the ground rises along a heading, as a gradient */
const grade = (x, z, yaw, r = 2) => {
  const s = Math.sin(yaw) * r,
    c = Math.cos(yaw) * r;
  return (H(x + s, z + c) - H(x - s, z - c)) / (2 * r);
};
function updateCars(dt, G, fleet, green) {
  const p = G.p;
  for (const c of cars) {
    if (!c.on || Math.hypot(c.x - p.x, c.z - p.z) > 300 || c.still > 45) spawn(c, p, cars.ready ? 110 : 12);
    if (!c.on) continue;
    let lim = c.on === c.turn ? Math.min(c.vm, Math.max(4.5, c.turn.len * 0.45)) : c.vm;
    const left = c.on.len - c.s,
      sx = Math.sin(c.yaw),
      cz = Math.cos(c.yaw),
      look = (X, Z, r, yaw) => {
        const f = (X - c.x) * sx + (Z - c.z) * cz;
        if (f < 0 || f > 20 + r) return;
        const l = Math.abs((X - c.x) * cz - (Z - c.z) * sx);
        if (l < r + 0.4 && (yaw === undefined || Math.cos(yaw - c.yaw) > 0.5 || f < 6))
          lim = Math.min(lim, brake(f - r - 2.9));
      };
    if (c.on === c.lane) {
      if (c.lane.gate >= 0 && !green(G.time, c.lane.gate === 0) && brake(left + 0.4) > c.v * 0.7)
        lim = Math.min(lim, brake(left - 2.4));
      if (c.turn) lim = Math.min(lim, Math.hypot(Math.max(4.5, c.turn.len * 0.45), brake(left)));
    }
    for (const o of cars)
      if (o !== c && Math.abs(o.x - c.x) < 22 && Math.abs(o.z - c.z) < 22) {
        const same = Math.cos(o.yaw - c.yaw) > 0.4;
        if (same ? (o.x - c.x) * sx + (o.z - c.z) * cz > 0.5 : o.i < c.i && o.v > 0.3)
          look(o.x, o.z, same ? 1.3 : 1.6, o.yaw);
      }
    for (const f of fleet) {
      if (Math.abs(f.x - c.x) + Math.abs(f.z - c.z) > 44) continue;
      for (const q of [-0.36, 0, 0.36]) {
        f.local(0, q * f.S.L, _o);
        look(_o.x, _o.z, 1.5);
      }
      // people cross the car lane to a tram in the middle of the street: wait behind it while it stands at a stop
      if (f.kind === 'tram' && f.dwell > 0 && Math.cos(f.yaw - c.yaw) > 0.7) {
        const [a, b] = f.toLocal(c.x, c.z),
          d = -f.S.L / 2 - b;
        if (a < -1 && a > -10 && d > 1.5) lim = Math.min(lim, brake(d - 3));
      }
    }
    if (!G.ride && !p.top) look(p.x, p.z, 1.1);
    c.v = c.v < lim ? Math.min(lim, c.v + 2 * dt) : Math.max(lim, c.v - 6 * dt);
    c.still = c.v < 0.1 ? c.still + dt : 0;
    c.age += dt;
    c.s += c.v * dt;
    if (c.s >= c.on.len) {
      c.s -= c.on.len;
      if (c.on === c.lane && c.turn) c.on = c.turn;
      else if (c.on === c.turn) {
        c.on = c.lane = c.next;
        c.n = Math.min(c.n, lanesOf(c.lane.edge) - 1);
        choose(c);
      } else c.on = null;
      if (!c.on) continue;
    }
    const q = point(c.on, c.s);
    c.x = q[0];
    c.z = q[1];
    c.yaw += Math.atan2(Math.sin(q[2] - c.yaw), Math.cos(q[2] - c.yaw)) * Math.min(1, dt * 8);
  }
  cars.ready = true;
  for (const c of cars) {
    const k = c.on ? clamp(c.age / 0.8, 0.01, 1) : 0.001;
    _q.setFromEuler(_e.set(-Math.atan(c.on ? grade(c.x, c.z, c.yaw) : 0), c.yaw, 0));
    _m.compose(_v.set(c.x, c.on ? H(c.x, c.z) : -99, c.z), _q, _s.set(k, k, k));
    if (!carMesh2) carMesh.setMatrixAt(c.i, _m);
    else {
      const b = second(c.i);
      (b ? carMesh2 : carMesh).setMatrixAt(c.i, _m);
      (b ? carMesh : carMesh2).setMatrixAt(c.i, _none);
    }
  }
  carMesh.instanceMatrix.needsUpdate = true;
  if (carMesh2) carMesh2.instanceMatrix.needsUpdate = true;
}

/* ---------- people: they follow pavements, turn at corners and cross ---------- */
const FAST = 4; // metres from the kerb to the walking line where net.json does not say (e.f)
/* metres from the middle of the street to its walking line; 0 where there is none, as between two carriageways */
const walkway = (e, side, d) => (e.f ? e.f[side > 0 === !!d ? 0 : 1] / 10 : e.w / 2 + FAST);
function pavement(o, side, d, j) {
  if (o.foot) {
    const w = Math.max(1, o.foot.w / 2 - 1.5);
    return Object.assign(shift(o.foot.p, d, side * w * j, 0, 0), { o, side, d });
  }
  const e = o.e,
    cut = (q) => Math.min(e.len * 0.4, net.nodes[q].w / 2 + FAST);
  return Object.assign(
    shift(e.p, d, side * ((walkway(e, side, d) || e.w / 2 + 1) + j * 0.8), cut(d ? e.a : e.b), cut(d ? e.b : e.a)),
    {
      o,
      side,
      d,
    },
  );
}
/* where a walker goes next; `w` keeps x, z, yaw, line, s */
function stroll(w, p, first) {
  const old = w.line;
  if (old && !first) {
    if (old.o.foot) {
      w.line = pavement(old.o, old.side, 1 - old.d, w.j);
      w.s = 0;
      return;
    }
    const e = old.o.e,
      n = net.nodes[old.d ? e.b : e.a],
      opts = [];
    for (const f of new Set([...n.out.map((q) => net.edges[q[0]]), e]))
      for (const side of [-1, 1]) {
        const d = net.nodes[f.a] === n ? 1 : 0;
        if (!walkway(f, side, d)) continue;
        const l = pavement({ e: f }, side, d, w.j),
          r = Math.hypot(l.p[0][0] - w.x, l.p[0][1] - w.z);
        if (f === e && side === -old.side * 1 && opts.length) continue;
        opts.push([r, l]);
      }
    opts.sort((a, b) => a[0] - b[0]);
    const pick = opts.filter((q) => q[0] < 24 && q[1].o.e !== e),
      l = (pick.length ? pick[(rnd() * Math.min(3, pick.length)) | 0] : opts[0])?.[1];
    if (l) {
      w.line = l;
      w.s = 0;
      return;
    }
  }
  const all = near(p.x, p.z, 110).filter((o) => o.foot || (o.e.k > 0 && o.e.len > 25));
  for (let t = 0; t < 14 && all.length; t++) {
    const feet = all.filter((o) => o.foot),
      o = feet.length && rnd() < 0.55 ? feet[(rnd() * feet.length) | 0] : all[(rnd() * all.length) | 0],
      side = rnd() < 0.5 ? 1 : -1,
      d = rnd() < 0.5 ? 1 : 0;
    if (o.e && !walkway(o.e, side, d)) continue;
    const l = pavement(o, side, d, w.j),
      s = rnd() * l.len,
      q = point(l, s),
      r = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (r > 125 || (!first && r < 45) || on('road', q[0], q[1])) continue;
    Object.assign(w, { line: l, s, x: q[0], z: q[1], yaw: q[2] });
    return;
  }
  w.line = null;
}
function walkOn(w, dt, p) {
  if (!w.line || Math.hypot(w.x - p.x, w.z - p.z) > 135) stroll(w, p, !w.x);
  if (!w.line) return;
  w.s += 0.0001;
  // aim a little ahead on the line; reaching the start of a new line is how corners and crossings happen
  let q = point(w.line, w.s),
    d = Math.hypot(q[0] - w.x, q[1] - w.z);
  if (d < 1.2) {
    w.s += w.v * dt + (1.2 - d) * 0.5;
    if (w.s >= w.line.len) return stroll(w, p, false);
    q = point(w.line, w.s);
    d = Math.hypot(q[0] - w.x, q[1] - w.z);
  }
  if (d < 0.01) return;
  const y = Math.atan2(q[0] - w.x, q[1] - w.z);
  w.yaw += Math.atan2(Math.sin(y - w.yaw), Math.cos(y - w.yaw)) * Math.min(1, dt * 6);
  w.x += ((q[0] - w.x) / d) * w.v * dt;
  w.z += ((q[1] - w.z) / d) * w.v * dt;
}

/* ---------- what stands along the streets, by map chunk ---------- */
function furnish(solid) {
  const S = map.chunk,
    by = new Map(),
    add = (n, x, z, ...r) => {
      const k = Math.floor(x / S) + '_' + Math.floor(z / S);
      let b = by.get(k);
      if (!b) by.set(k, (b = { lamps: [], lanterns: [], parked: [], poles: [], signals: [[], []] }));
      (n === 0 || n === 1 ? b.signals[n] : b[n]).push([x, z, ...r]);
    };
  const away = (yaw, side) => [-Math.cos(yaw) * side, Math.sin(yaw) * side];
  const paint = PAINTS || ['#e4e2da', '#f3f2ee', '#c9ccce', '#8f9699', '#2c3035', '#17191c', '#8c2f28', '#31546f'];
  for (const e of net.edges) {
    const h = (k) => hash(e.i + ':' + k),
      l = measure(Array.from({ length: e.p.length / 2 }, (_, i) => [e.p[i * 2], e.p[i * 2 + 1]])),
      A = net.nodes[e.a],
      B = net.nodes[e.b],
      at = (s, off) => {
        const q = point(l, s);
        return [q[0] - Math.cos(q[2]) * off, q[1] + Math.sin(q[2]) * off, q[2]];
      };
    if (e.k < 7)
      for (let s = 16, i = 0; s < e.len - 8; s += e.k < 5 ? 15 : 21, i++) {
        const side = e.one && e.w > 9 ? 1 : i % 2 ? 1 : -1;
        if (side > 0 && e.one && i % 2) continue;
        if (h('post' + i) > THEN.poles) continue;
        const m = e.lamps?.[i] ?? [0, 0]; // moved off a car park or a driveway, by tools/osm/verge.py
        if (!m) continue;
        const q = at(s + m[0], side * (e.w / 2 + (m[1] ? 0.8 + m[1] / 10 : 0.36))); // between the kerb and the aryk
        add(
          'lamps',
          q[0],
          q[1],
          q[2] + (side > 0 ? Math.PI / 2 : -Math.PI / 2),
          ...away(q[2], side),
          e.s ?? 'e' + e.i,
          e.w,
          h('lit' + i) >= THEN.lit, // out of order
        );
      }
    if ((e.k === 6 || e.k === 5) && e.w > 6.4)
      for (let s = A.w / 2 + 10; s < e.len - B.w / 2 - 10; s += 6.4)
        for (const side of [-1, 1]) {
          const r = h(s.toFixed(1) + side);
          if (r > 0.3 * THEN.parked) continue;
          const q = at(s, side * (e.w / 2 - 1));
          add(
            'parked',
            q[0],
            q[1],
            1,
            q[2] + (side < 0 && !e.one ? Math.PI : 0),
            0,
            paint[((r / 0.3 / THEN.parked) * (paint.length - 0.02)) | 0],
          );
          solid(q[0] - 1.1, q[1] - 1.1, q[0] + 1.1, q[1] + 1.1);
        }
    for (const [k, n, end] of [
      [0, B, true],
      [1, A, false],
    ]) {
      if (e.g[k] < 0 || (k && e.one)) continue;
      const s = end ? e.len - Math.min(e.len * 0.4, n.w / 2 + 3.2) : Math.min(e.len * 0.4, n.w / 2 + 3.2),
        q = at(s, (end ? 1 : -1) * (e.w / 2 + 0.4));
      const r = [q[0], q[1], q[2] + (end ? Math.PI : 0), ...away(q[2], end ? 1 : -1)];
      add('poles', ...r);
      add(e.g[k], ...r); // the lamps face the traffic they stop
    }
  }
  // hanging lanterns along the pedestrian streets
  for (const s of map.roads) {
    if (s.k !== 'pedestrian') continue;
    const l = measure(Array.from({ length: s.p.length / 2 }, (_, i) => [s.p[i * 2], s.p[i * 2 + 1]]));
    for (let d = 9, i = 0; d < l.len - 4; d += 20, i++) {
      const q = point(l, d),
        o = (i % 2 ? 1 : -1) * (s.w / 2 + 0.3);
      add('lanterns', q[0] - Math.cos(q[2]) * o, q[1] + Math.sin(q[2]) * o, q[2], ...away(q[2], Math.sign(o)));
    }
  }
  return by;
}

/* Posts stand beside the carriageway. Where another street, or a wider piece of the same one, lies under the planned
   place, the post moves away from its street to the first free ground, or is left out. c: { x, z, d, low };
   list: [x, z, yaw, and the direction away from the street]. */
const FOOT = 0.22; // half the width of the thickest foot
function free(c, x, z) {
  for (const [a, b] of [
    [0, 0],
    [FOOT, 0],
    [-FOOT, 0],
    [0, FOOT],
    [0, -FOOT],
  ])
    if (onSurface(c, 'road', x + a, z + b)) return false;
  return true;
}
function offRoad(c, list) {
  const S = map.chunk,
    out = [];
  for (const q of list) {
    const [x, z, yaw, ox, oz] = q;
    for (let d = 0; d < 4; d += 0.4) {
      const X = x + ox * d,
        Z = z + oz * d;
      if (X < c.x || Z < c.z || X >= c.x + S || Z >= c.z + S) break;
      if (!free(c, X, Z) || (d && onSurface(c, 'aryk', X, Z))) continue;
      out.push(Object.assign([X, Z, yaw], { s: q[5], dead: q[7] })); // s: the street, which decides the colour of its lamps
      break;
    }
  }
  return out;
}

export { offRoad, near, cars, carMesh, buildCars, updateCars, walkOn, furnish, grade, point, measure };
