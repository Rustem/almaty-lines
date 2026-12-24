/* Almaty Lines - the way on foot: a line on the small map and yellow arrows on the pavement.
   The network of graph.js knows the streets; here the next hundred metres are tried against what really stands there in
   the year shown (walls, posts, benches, landmarks, parked cars, water), and the line is led round it. */
import * as THREE from 'three';
import { H } from '../map.js';
import { W, groundAt, on, pushOut } from '../world.js';
import { METRO } from '../metro/index.js';
import { local } from '../metro/street.js';
import { field, graph, pieces, reach, snap, spread, wayTo } from './graph.js';

const ROOM = 0.45, // metres beside a wall at the least
  EASY = 0.9, // and where there is space
  LOOK = 100, // metres of the way that are tried and drawn
  STEP = 1.7, // from arrow to arrow
  N = 56,
  CELL = 0.7,
  STRAY = 15;
let mesh, f;
const q = { x: 0, z: 0 },
  P = []; // the way: [x, z, piece of the network, metres from its start]
export const trail = {
  on: false,
  line: [], // [x, z] from the player to the goal, for the maps
  left: 0, // metres to go
  at: 0, // metres of the way behind the player
  goal: null,
  arrows: [], // [x, z] of the arrows that are drawn
};
let tried = 0, // metres of the way that are known to be clear
  shown = -1,
  lost = 0,
  floor = 0, // metres above the street
  way = null, // the metro entrance the way leads to
  up = null; // and the one the player is coming up from

/* is something in the way of a walker here? */
function bad(x, z, room = EASY) {
  q.x = x;
  q.z = z;
  if (pushOut(q, room) && Math.hypot(q.x - x, q.z - z) > 0.02) return true;
  if (W.city && (W.city.on('water', x, z) || W.city.on('river', x, z))) return true;
  const w = METRO.clear(x, z) && stairs(x, z);
  return !!w && w !== way && w !== up;
}
/* the metro entrance on whose stairs x, z lies */
function stairs(x, z) {
  if (W.wellAt(x, z) === null) return null;
  return METRO.WAYS.find((w) => {
    const [a, b] = local(w, x, z);
    return w.pav ? Math.abs(a) < 4.6 && b > -3.9 && b < 1.4 : Math.abs(a) < w.hw + 0.1 && b > 0 && b < w.back + 0.6;
  });
}
const mouth = (w) => w.out(0, w.pav ? -4.5 : -1.5); // in front of it, on the pavement
export function free(ax, az, bx, bz, room = EASY) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
  for (let i = 1; i <= n; i++) if (bad(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, room)) return false;
  return true;
}

/* the shortest way round between two clear points, on a grid of the squares about them; null if there is none */
const grid = new Int8Array(120 * 120),
  cost = new Float32Array(120 * 120),
  prev = new Int32Array(120 * 120);
export function round(a, b) {
  const room = 13,
    x0 = Math.min(a[0], b[0]) - room,
    z0 = Math.min(a[1], b[1]) - room,
    nx = Math.ceil((Math.abs(a[0] - b[0]) + room * 2) / CELL),
    nz = Math.ceil((Math.abs(a[1] - b[1]) + room * 2) / CELL);
  if (nx > 120 || nz > 120) return null;
  grid.fill(0, 0, nx * nz);
  cost.fill(1e9, 0, nx * nz);
  const id = (p) => Math.floor((p[0] - x0) / CELL) * nz + Math.floor((p[1] - z0) / CELL),
    px = (k) => x0 + (((k / nz) | 0) + 0.5) * CELL,
    pz = (k) => z0 + ((k % nz) + 0.5) * CELL,
    s = id(a),
    t = id(b),
    tx = px(t),
    tz = pz(t),
    // 1 clear, 2 carriageway, ditch or close to a wall, 3 blocked
    look = (k) => {
      if (!grid[k]) {
        const x = px(k),
          z = pz(k);
        grid[k] = bad(x, z, ROOM) ? 3 : bad(x, z) || on('road', x, z) || groundAt(x, z) < 0 ? 2 : 1;
      }
      return grid[k];
    },
    open = [[0, s]];
  grid[s] = grid[t] = 1;
  cost[s] = 0;
  prev[s] = -1;
  let guard = 0;
  while (open.length && guard++ < 9000) {
    let m = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
    const [, u] = open[m];
    open[m] = open[open.length - 1];
    open.pop();
    if (u === t) {
      const l = [];
      for (let k = prev[t]; k >= 0 && k !== s; k = prev[k]) l.push([px(k), pz(k)]);
      l.reverse();
      l.push(b);
      return tight(a, l);
    }
    if (grid[u] === 4) continue;
    grid[u] = 4;
    const i = (u / nz) | 0,
      j = u % nz;
    for (let di = -1; di < 2; di++)
      for (let dj = -1; dj < 2; dj++) {
        if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= nx || j + dj >= nz) continue;
        const v = (i + di) * nz + j + dj,
          k = look(v);
        if (k > 2 || (di && dj && (look(i * nz + j + dj) === 3 || look((i + di) * nz + j) === 3))) continue;
        const c = cost[u] + Math.hypot(di, dj) * CELL * (k === 2 ? 3 : 1);
        if (c < cost[v]) {
          cost[v] = c;
          prev[v] = u;
          open.push([c + Math.hypot(px(v) - tx, pz(v) - tz), v]);
        }
      }
  }
  return null;
}

/* pull the string tight that begins at a */
function tight(a, l) {
  const out = [];
  let from = a,
    i = 0;
  while (i < l.length) {
    let j = Math.min(l.length - 1, i + 24);
    while (j > i && !free(from[0], from[1], l[j][0], l[j][1])) j--;
    out.push((from = l[j]));
    i = j + 1;
  }
  return out;
}

/* ---------- from a courtyard to the network ---------- */
const FAR = 110, // metres from a yard to a pavement at the most
  SIDE = Math.ceil((FAR * 2) / CELL),
  MORE = 40; // the first pavement one comes to need not be the best: look on for so many metres
let yard, back;
/* Every way out of here on foot, by walking in all directions at once until pieces of the network are met: places as from
   snap(), each with `via`, the points one walks to get there. Empty where there is no way. */
function flood(x, z) {
  yard ||= new Float32Array(SIDE * SIDE);
  back ||= new Int32Array(SIDE * SIDE);
  yard.fill(1e9);
  const x0 = x - FAR,
    z0 = z - FAR,
    px = (k) => x0 + (((k / SIDE) | 0) + 0.5) * CELL,
    pz = (k) => z0 + ((k % SIDE) + 0.5) * CELL,
    cell = (u, v) => Math.floor((u - x0) / CELL) * SIDE + Math.floor((v - z0) / CELL),
    net = new Map(),
    met = new Set(),
    out = [],
    turn = [[cell(x, z)]]; // squares by their distance in tenths of a metre
  pieces(x, z, FAR - 1, (u, v, e, place) => net.set(cell(u, v), [e, place]));
  yard[turn[0][0]] = 0;
  back[turn[0][0]] = -1;
  let end = 1e9;
  for (let c = 0; c < turn.length && c < end && out.length < 8; c++)
    for (const k of turn[c] || []) {
      if (yard[k] < c) continue;
      const n = net.get(k);
      if (n && !met.has(n[0])) {
        met.add(n[0]);
        end = Math.min(end, c + MORE * 10);
        const l = [];
        for (let u = k; u >= 0 && back[u] >= 0; u = back[u]) l.push([px(u), pz(u)]);
        out.push(Object.assign(n[1](c / 10), { via: tight([x, z], l.reverse()) }));
      }
      const i = (k / SIDE) | 0,
        j = k % SIDE;
      for (let di = -1; di < 2; di++)
        for (let dj = -1; dj < 2; dj++) {
          if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= SIDE || j + dj >= SIDE) continue;
          const v = k + di * SIDE + dj;
          if (yard[v] < 0) continue; // blocked
          let w = c + (di && dj ? 10 : 7);
          if (w >= yard[v]) continue;
          if (yard[v] === 1e9 && bad(px(v), pz(v), ROOM)) {
            yard[v] = -1;
            continue;
          }
          if (di && dj && (yard[k + dj] < 0 || yard[k + di * SIDE] < 0)) continue; // not round a corner
          yard[v] = w;
          back[v] = k;
          (turn[w] ||= []).push(v);
        }
    }
  return out;
}
/* Where somebody at x, z gets onto the network: places as from snap(), d the metres they walk to it and `via` the points
   on that way. Up the stairs first, straight to it if nothing stands between, else out of the yard. */
export function starts(x, z) {
  const s = stairs(x, z),
    was = up;
  up = s;
  const [u, v] = s ? mouth(s) : [x, z],
    q = snap(u, v, 250, (a, b) => free(u, v, a, b, ROOM));
  let l = q ? [q] : [];
  if (q && !free(u, v, q.x, q.z, ROOM)) {
    const o = flood(u, v);
    if (o.length) l = o;
  }
  up = was;
  for (const o of l) {
    o.via ||= [];
    if (!s) continue;
    o.via.unshift([u, v]);
    o.d += Math.hypot(u - x, v - z);
  }
  return l;
}

function measure() {
  let s = 0;
  P.forEach((p, i) => {
    if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    p[3] = s;
  });
}
const length = () => (P.length ? P[P.length - 1][3] : 0);
/* the point s metres along the way: [x, z, heading, piece] */
const here = [0, 0, 0, null];
export function point(s) {
  let i = 0;
  while (i < P.length - 2 && P[i + 1][3] < s) i++;
  const a = P[i],
    b = P[i + 1] || a,
    t = Math.min(1, Math.max(0, (s - a[3]) / (b[3] - a[3] || 1)));
  here[0] = a[0] + (b[0] - a[0]) * t;
  here[1] = a[1] + (b[1] - a[1]) * t;
  here[2] = Math.atan2(b[0] - a[0], b[1] - a[1]);
  here[3] = a[2];
  return here;
}
/* try the way from metre a to metre b; false if a piece of it cannot be walked */
function tidy(a, b) {
  const l = [];
  for (let s = a; ; s += 0.7) {
    const p = point(Math.min(s, b));
    l.push([p[0], p[1], p[3], bad(p[0], p[1])]);
    if (s >= b) break;
  }
  if (!l.some((p) => p[3])) return true;
  const end = length(),
    out = [];
  let ok = true;
  for (let i = 0; i < l.length; i++) {
    if (!l[i][3]) {
      out.push(l[i]);
      continue;
    }
    let j = i;
    // to where it is clear, and still clear two steps on: two things may stand close together
    while (j < l.length && (l[j][3] || l[Math.min(l.length - 1, j + 2)][3])) j++;
    // a little run-up, so that the way swings out gently; at the very ends there is nothing to swing from
    const u = Math.max(0, out.length - 3),
      from = out[u] || l[i],
      to = l[Math.min(l.length - 1, j + 2)];
    if (to[3] && b < end - 0.1) {
      // still blocked where this stretch ends: the next one begins before it
      tried = Math.max(a, a + (i - 3) * 0.7);
      splice(a, a + i * 0.7, out);
      return true;
    }
    const w = round(from, to);
    if (!w) {
      const e = l[i][2];
      if (e && isFinite(e.cost)) {
        e.cost = Infinity;
        shut.push(e);
      }
      ok = false;
      for (; i < j; i++) out.push(l[i]);
    } else {
      out.length = Math.min(out.length, u + 1);
      out.push(...w.map((p) => [p[0], p[1], null, false]));
      i = Math.min(l.length - 1, j + 2);
    }
  }
  splice(a, b, out);
  return ok;
}
function ahead(a, b) {
  const n = length();
  tried = b;
  const ok = tidy(a, b);
  if (tried === b) tried = Math.min(length(), b + length() - n); // the way has become longer
  return ok;
}
const shut = []; // pieces found closed while leading there
function splice(a, b, mid) {
  let i = 0;
  while (i < P.length && P[i][3] <= a + 0.01) i++;
  let j = i;
  while (j < P.length && P[j][3] < b - 0.01) j++;
  P.splice(i, j - i, ...mid.map((p) => [p[0], p[1], p[2], 0]));
  measure();
}

/* lead from x, z to the goal { x, z, way?: metro entrance, then?: [x, z] a last step beyond it }; false if there is no way */
export function lead(x, z, goal) {
  if (goal.floor) return over(x, z, goal);
  f ||= field();
  floor = 0;
  way = goal.way || null;
  up = stairs(x, z);
  if (up === way) up = null; // on the way down already
  const [u, v] = up ? mouth(up) : [x, z],
    direct = Math.hypot(goal.x - u, goal.z - v),
    straight = free(u, v, goal.x, goal.z, ROOM),
    // no way back to the network when the goal is nearer than that
    beside = direct < 25 && (straight || !!round([u, v], [goal.x, goal.z]));
  let from = [];
  for (let k = 0; k < 8; k++) {
    P.length = 0;
    // looked for again only where a piece it leads to turned out to be closed
    if (!beside && (!k || from.some((s) => !isFinite(s.e.cost)))) from = starts(x, z);
    if (beside) up && P.push([u, v, null, 0]);
    else {
      const ends = goalAt(goal, direct);
      if (!from.length || !ends.length) return false;
      spread(f, from);
      const to = ends.reduce((a, b) => (reach(f, b) < reach(f, a) ? b : a));
      if (!isFinite(reach(f, to))) return false;
      if (straight && direct < from[0].d + 2) up && P.push([u, v, null, 0]);
      else {
        const l = wayTo(f, to),
          s = from.find((s) => s.x === l[0][0] && s.z === l[0][1]) || from[0];
        for (const p of s.via) P.push([p[0], p[1], null, 0]);
        for (const p of l) P.push([p[0], p[1], p[2], 0]);
        for (const p of to.via.slice().reverse()) P.push([p[0], p[1], null, 0]);
      }
    }
    P.unshift([x, z, null, 0]);
    P.push([goal.x, goal.z, null, 0]);
    if (goal.then) P.push([goal.then[0], goal.then[1], null, 0]);
    measure();
    trail.goal = goal;
    trail.at = 0;
    tried = 0;
    trail.on = true;
    lost = 0;
    shown = -1;
    if (ahead(0, Math.min(LOOK, length())) || k === 7) break;
  }
  follow(x, z);
  return true;
}
/* where the network is left for the goal. The town far away is not there yet: only near it can walls be asked about */
function goalAt(goal, far) {
  if (goal.at) return goal.at;
  if (far < FAR) return (goal.at = starts(goal.x, goal.z));
  const s = snap(goal.x, goal.z, 250);
  return s ? [Object.assign(s, { via: [] })] : [];
}
/* on the hill there is no network: straight round what stands there. goal.floor: how high its paving lies */
function over(x, z, goal) {
  const l = free(x, z, goal.x, goal.z, ROOM) ? [[goal.x, goal.z]] : round([x, z], [goal.x, goal.z]);
  if (!l) return false;
  floor = goal.floor;
  way = up = null;
  P.length = 0;
  for (const p of [[x, z], ...l]) P.push([p[0], p[1], null, 0]);
  measure();
  Object.assign(trail, { goal, at: 0, on: true });
  tried = length();
  lost = 0;
  shown = -1;
  return follow(x, z);
}
export function drop() {
  trail.on = false;
  trail.line.length = trail.arrows.length = 0;
  trail.goal = null;
  way = up = null;
  for (const e of shut) e.cost = e.len; // the next walk may find it open: a parked car does not stay
  shut.length = 0;
  if (mesh) mesh.visible = false;
}
/* a few times a second: how far along is the player? false when they have strayed */
export function follow(x, z) {
  if (!trail.on) return true;
  let m = 1e9,
    s = trail.at;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az, , as] = P[i],
      [bx, bz, , bs] = P[i + 1];
    if (bs < trail.at - 12 || as > trail.at + 45) continue;
    const ex = bx - ax,
      ez = bz - az,
      t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))),
      d = Math.hypot(x - ax - ex * t, z - az - ez * t) + Math.abs(as + (bs - as) * t - trail.at) * 0.04;
    if (d < m) {
      m = d;
      s = as + (bs - as) * t;
    }
  }
  trail.at = s;
  lost = m > STRAY ? lost + 1 : 0;
  if (lost > 1) return false;
  trail.left = Math.max(0, length() - s);
  if (tried < length() && s + LOOK - 25 > tried) {
    if (!ahead(Math.max(0, tried - 2), Math.min(length(), s + LOOK))) return false;
  }
  trail.line.length = 0;
  trail.line.push([x, z]);
  for (const p of P) if (p[3] > s) trail.line.push(p);
  lay();
  return true;
}

/* ---------- the arrows ---------- */
export function buildArrows(world) {
  const g = new THREE.BufferGeometry(),
    v = [],
    c = [],
    ix = [],
    chevron = (w, y, a, b, col) => {
      // a: how far the point reaches, b: how thick it is
      const n = v.length / 3;
      v.push(0, y, a, w, y, a - 0.5, w, y, a - 0.5 - b, 0, y, a - b, -w, y, a - 0.5 - b, -w, y, a - 0.5);
      for (let i = 0; i < 6; i++) c.push(...col);
      ix.push(n, n + 2, n + 1, n, n + 3, n + 2, n, n + 4, n + 3, n, n + 5, n + 4);
    };
  chevron(0.55, 0, 0.42, 0.5, [0.1, 0.07, 0]); // a dark rim, for snow and pale paving
  chevron(0.47, 0.012, 0.34, 0.33, [1, 0.7, 0.03]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(ix);
  mesh = new THREE.InstancedMesh(
    g,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    }),
    N,
  );
  mesh.name = 'trail';
  mesh.frustumCulled = mesh.visible = mesh.matrixAutoUpdate = false;
  world.add(mesh);
}
// over a ditch it lies as on a bridge, on the stairs of the metro on the steps
const high = (x, z) => H(x, z) + (W.wellAt(x, z) ?? Math.max(0.03, groundAt(x, z, floor))) + 0.045;
function lay() {
  const k = Math.floor(trail.at / STEP) * 1e5 + tried;
  if (k === shown || !mesh) return;
  shown = k;
  const a = mesh.instanceMatrix.array,
    end = length();
  let n = 0;
  trail.arrows.length = 0;
  for (let s = (Math.floor(trail.at / STEP) + 3) * STEP; s < end && n < N; s += STEP) {
    const p = point(s),
      x = p[0],
      z = p[1],
      fx = Math.sin(p[2]),
      fz = Math.cos(p[2]),
      steps = W.wellAt(x, z) !== null,
      y = high(x, z) + (steps ? 0.1 : 0), // over the edges of the steps
      up = (high(x + fx * 0.4, z + fz * 0.4) - high(x - fx * 0.4, z - fz * 0.4)) / 0.8,
      tilt = (high(x + fz * 0.5, z - fx * 0.5) - high(x - fz * 0.5, z + fx * 0.5)) / 1,
      // over a kerb the arrow lies flat instead of standing on its edge; on stairs it leans with them
      e = steps ? Math.max(-0.7, Math.min(0.7, up)) : Math.abs(up) < 0.14 ? up : 0,
      r = Math.abs(tilt) < 0.1 ? tilt : 0;
    a.set([fz, r, -fx, 0, 0, 1, 0, 0, fx, e, fz, 0, x, y, z, 1], n * 16);
    trail.arrows.push([x, z]);
    n++;
  }
  mesh.count = n;
  mesh.visible = n > 0;
  mesh.instanceMatrix.needsUpdate = true;
}
export const show = (on) => mesh && (mesh.visible = on && trail.on && mesh.count > 0);
export const ready = () => graph.ready;
