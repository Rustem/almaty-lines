/* Almaty Lines - where people walk: along pavements and pedestrian streets, round corners, and across the road when it
   is their turn. A walker w leads its group; it keeps x, z, yaw, line (a pavement), s (metres along it) and mode:
   'walk', 'wait' at the kerb, 'cross', 'stop' (looks at something, talks), 'off' (nowhere to be). */
import { net } from '../map.js';
import { W, on, pushOut } from '../world.js';
import { cars, crossing, near, pavement, point, walkway } from '../streets.js';
import { random } from './look.js';
import { pathsNear } from './paths.js';

export const CYCLE = 26; // seconds of a full signal cycle, see signalGreen in transport.js
const rnd = random(20261223);
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* does the street e, near its end at node n, lie between two points? */
function between(e, n, ax, az, bx, bz) {
  const atA = net.nodes[e.a] === n,
    m = e.p.length;
  let left = 45;
  for (let i = 0; i + 3 < m && left > 0; i += 2) {
    const k = atA ? i : m - 4 - i,
      [x0, z0, x1, z1] = [e.p[k], e.p[k + 1], e.p[k + 2], e.p[k + 3]],
      side = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
    if (
      side(ax, az, bx, bz, x0, z0) * side(ax, az, bx, bz, x1, z1) < 0 &&
      side(x0, z0, x1, z1, ax, az) * side(x0, z0, x1, z1, bx, bz) < 0
    )
      return true;
    left -= Math.hypot(x1 - x0, z1 - z0);
  }
  return false;
}
const around = (n) => {
  if (!n.all) {
    n.all = [];
    for (const m of net.nodes) m.all ||= [];
    for (const e of net.edges) {
      net.nodes[e.a].all.push(e);
      if (e.b !== e.a) net.nodes[e.b].all.push(e);
    }
  }
  return n.all;
};
/* which signal the cars on street e obey at node n: 0, 1, or -1 for none */
function gate(e, n) {
  const own = (f) => (net.nodes[f.b] === n ? f.g[0] : f.g[1]),
    dir = (f) => {
      const a = net.nodes[f.a] === n,
        m = f.p.length;
      return a
        ? Math.atan2(f.p[2] - f.p[0], f.p[3] - f.p[1])
        : Math.atan2(f.p[m - 4] - f.p[m - 2], f.p[m - 3] - f.p[m - 1]);
    };
  if (own(e) >= 0) return own(e);
  // a one-way street leading away has no signal of its own: go by the others at this junction
  for (const f of around(n))
    if (f !== e && own(f) >= 0) return Math.abs(Math.sin(dir(f) - dir(e))) < 0.6 ? own(f) : 1 - own(f);
  return -1;
}
/* seconds for which the cars behind this gate will still stand; 0 while they have green */
export function redFor(g, time) {
  const p = time % CYCLE;
  if (g === 0) return p < 11 ? 0 : CYCLE - p;
  return p < 13 ? 13 - p : p < 24 ? 0 : CYCLE - p + 13;
}
/* may this walker step off the kerb now? */
function clear(w, time) {
  const c = w.road,
    need = c.width / w.v + 1;
  if (c.gate >= 0) return redFor(c.gate, time) >= Math.min(need, 13.5);
  if (w.waited > 7) return true; // cars give way to someone who has waited, as at a zebra
  for (const o of cars) {
    const dx = c.x - o.x,
      dz = c.z - o.z,
      d = Math.hypot(dx, dz);
    if (o.v > 1 && d < 6 + o.v * 3.2 && dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw) > -2) return false;
  }
  return true;
}

/* the street a path crosses, and the signal that stops its cars if there is one near by */
function crossOver(foot) {
  const e = net.edges[foot.road],
    x = (foot.a.x + foot.b.x) / 2,
    z = (foot.a.z + foot.b.z) / 2;
  if (foot.gate === undefined) {
    const [a, b] = [net.nodes[e.a], net.nodes[e.b]],
      n = Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b;
    foot.gate = Math.hypot(n.x - x, n.z - z) < 35 ? gate(e, n) : -1;
  }
  return { gate: foot.gate, width: foot.len, x, z };
}
function onward(w, old) {
  const f = old.o.foot,
    n = old.d ? f.b : f.a,
    opts = (n?.out || []).filter((o) => o !== old.o),
    pull = (o) => (o.foot.share || 2.5) ** 1.5; // mostly along the busier paths
  let r = rnd() * opts.reduce((a, o) => a + pull(o), 0);
  const o = opts.find((q) => (r -= pull(q)) <= 0);
  w.s = 0;
  if (!o) {
    w.line = pavement(old.o, old.side, 1 - old.d, w.j);
    return;
  }
  w.line = pavement(o, old.side, o.foot.a === n ? 1 : 0, w.j);
  if (o.foot.road < 0) return;
  w.road = crossOver(o.foot);
  w.mode = 'wait';
  w.waited = 0;
}

function next(w) {
  const old = w.line;
  if (old.o.foot) return onward(w, old);
  const e = old.o.e,
    n = net.nodes[old.d ? e.b : e.a],
    opts = [];
  for (const f of around(n))
    for (const side of [-1, 1]) {
      if (f === e && side === old.side) continue;
      if (!walkway(f, f === e ? -old.side : side, net.nodes[f.a] === n ? 1 : 0)) continue; // a median
      const l = pavement({ e: f }, f === e ? -old.side : side, net.nodes[f.a] === n ? 1 : 0, w.j),
        r = Math.hypot(l.p[0][0] - w.x, l.p[0][1] - w.z);
      if (r > 34 || l.len < 6) continue;
      const over = around(n).filter((q) => between(q, n, w.x, w.z, l.p[0][0], l.p[0][1]));
      if (over.length < 2) opts.push([f === e ? 0.12 : over.length ? 1 : 1.2, l, over[0]]);
    }
  let r = rnd() * opts.reduce((a, q) => a + q[0], 0);
  const go = opts.find((q) => (r -= q[0]) <= 0);
  w.s = 0;
  if (!go) {
    // the end of a street: turn round
    w.line = pavement(old.o, walkway(e, -old.side, 1 - old.d) ? -old.side : old.side, 1 - old.d, w.j);
    return;
  }
  w.line = go[1];
  if (!go[2]) return;
  const q = go[1].p[0];
  w.road = { gate: n.w > 5 ? gate(go[2], n) : -1, width: go[2].w + 3, x: (w.x + q[0]) / 2, z: (w.z + q[1]) / 2 };
  w.mode = 'wait';
  w.waited = 0;
}

/* a mapped path may run down the middle of a street where a long pool lies: walk along its bank, always the same one */
function bank(w, q) {
  if (!on('water', q[0], q[1])) return q;
  const c = Math.cos(q[2]),
    s = Math.sin(q[2]);
  if (!w.bank) w.bank = (w.x - q[0]) * c - (w.z - q[1]) * s < 0 ? -1 : 1;
  for (const k of [w.bank, -w.bank])
    for (let a = 0.8; a < 7; a += 0.6) {
      const x = q[0] + c * k * a,
        z = q[1] - s * k * a;
      if (!on('water', x, z)) return [x + c * k * 0.5, z - s * k * 0.5, q[2]];
    }
  return q;
}

/* put a walker on some pavement within `r1` of p, not nearer than r0 and not where it would pop up in view;
   gather 0..1: how much they keep to the busiest paths, such as a pedestrian street, and come this way */
export function place(w, p, r0, r1, seen, gather = 0) {
  const all = near(p.x, p.z, r1).filter((o) => o.e.k > 0 && o.e.len > 25),
    feet = pathsNear(p.x, p.z, r1).filter((o) => o.foot.share > 0),
    pull = (o) => o.foot.share ** (1 + gather) * o.foot.len,
    sum = feet.reduce((a, o) => a + pull(o), 0),
    some = () => {
      let q = rnd() * sum;
      return feet.find((o) => (q -= pull(o)) <= 0) || feet[0];
    };
  for (let t = 0; t < 16 && all.length + feet.length; t++) {
    const o = feet.length && (!all.length || rnd() < 0.65 + 0.3 * gather) ? some() : all[(rnd() * all.length) | 0],
      side = rnd() < 0.5 ? 1 : -1,
      d = rnd() < 0.5 ? 1 : 0;
    if (o.e && !walkway(o.e, side, d)) continue;
    let l = pavement(o, side, d, w.j),
      s = rnd() * l.len,
      q = point(l, s);
    // where many gather they come towards the player, and so pass through the view instead of leaving behind it
    if (seen && rnd() < gather && Math.sin(q[2]) * (p.x - q[0]) + Math.cos(q[2]) * (p.z - q[1]) < 0) {
      l = pavement(o, -side, 1 - d, w.j);
      s = l.len - s;
      q = point(l, s);
    }
    const r = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (r > r1 || r < r0 || on('road', q[0], q[1]) || W.blocked(q[0], q[1]) || seen?.(q[0], q[1], r)) continue;
    w.bank = 0;
    q = bank({ ...w, x: q[0] + rnd() - 0.5, z: q[1] + rnd() - 0.5 }, q);
    const c = { x: q[0], z: q[1] };
    if (pushOut(c, 0.3)) continue;
    Object.assign(w, { line: l, s, x: q[0], z: q[1], yaw: q[2], mode: 'walk', stuck: 0, dodge: 0 });
    return true;
  }
  w.line = null;
  w.mode = 'off';
  return false;
}
/* join the nearest pavement, from wherever the walker is */
export function join(w) {
  let best = null,
    m = 25;
  for (const o of [...near(w.x, w.z, 25), ...pathsNear(w.x, w.z, 25).filter((q) => q.foot.share)])
    for (const side of [-1, 1]) {
      if (o.e && !walkway(o.e, side, 1)) continue;
      const l = pavement(o, side, 1, w.j);
      for (let s = 0; s < l.len; s += 3) {
        const q = point(l, s),
          d = Math.hypot(q[0] - w.x, q[1] - w.z);
        if (d < m) {
          m = d;
          best = [l, s];
        }
      }
    }
  if (!best) return ((w.mode = 'off'), (w.line = null));
  [w.line, w.s] = best;
  w.mode = 'walk';
  w.stuck = 0;
}

/* turn round and go back the same way */
function back(w) {
  const l = w.line,
    side = l.o.e && !walkway(l.o.e, -l.side, 1 - l.d) ? l.side : -l.side;
  w.stuck = 0;
  w.line = pavement(l.o, side, 1 - l.d, w.j);
  w.s = Math.max(0, w.line.len - w.s);
  w.mode = 'walk';
}
export function walkOn(w, dt, G) {
  const time = G.time,
    p = G.p;
  if (w.mode === 'wait') {
    w.waited += dt;
    const c = w.road;
    w.yaw += turn(Math.atan2(c.x - w.x, c.z - w.z) - w.yaw) * Math.min(1, dt * 3);
    w.speed = 0;
    if ((w.waited > 0.5 && clear(w, time)) || w.waited > 60) w.mode = 'cross';
    return;
  }
  if (w.mode === 'stop') {
    w.speed = 0;
    if ((w.pause -= dt) < 0) w.mode = 'walk';
    return;
  }
  // aim a little ahead on the line; reaching the start of a new line is how corners and crossings happen
  let q = bank(w, point(w.line, w.s)),
    d = Math.hypot(q[0] - w.x, q[1] - w.z),
    v = w.v * (w.mode === 'cross' ? 1.15 : 1);
  if (d < 1.2) {
    if (w.mode === 'cross') w.mode = 'walk';
    w.s += v * dt + (1.2 - d) * 0.5;
    if (w.s >= w.line.len) return next(w);
    q = bank(w, point(w.line, w.s));
    d = Math.hypot(q[0] - w.x, q[1] - w.z);
  }
  if (d < 0.01) return;
  if (w.mode === 'walk' && W.blocked(q[0], q[1]) && !W.blocked(w.x, w.z)) return back(w); // a metro entrance
  let y = Math.atan2(q[0] - w.x, q[1] - w.z);
  if (w.dodge) y -= Math.atan2(w.dodge, 1.6);
  // the player in the way: slow down a little and walk round, on the side that is nearer to the way already taken
  const dx = p.x - w.x,
    dz = p.z - w.z,
    r = Math.hypot(dx, dz),
    off = turn(Math.atan2(dx, dz) - y);
  if (r < 2 && Math.abs(off) < 1.5 && !G.ride && !G.gon) {
    const clearance = Math.min(1.5, Math.asin(Math.min(1, 0.95 / r)) + (r < 1 ? 0.2 : 0));
    if (Math.abs(off) < clearance) y += off - (off > 0 ? clearance : -clearance);
    if (r < 1.1) v *= 0.7;
  }
  w.yaw += turn(y - w.yaw) * Math.min(1, dt * 5);
  const x0 = w.x,
    z0 = w.z;
  w.x += Math.sin(w.yaw) * v * dt;
  w.z += Math.cos(w.yaw) * v * dt;
  if (((w.tick = (w.tick || 0) + 1) & 3) === 0 && w.mode === 'walk') pushOut(w, 0.28);
  const got = (w.x - x0) * Math.sin(y) + (w.z - z0) * Math.cos(y);
  w.speed = v;
  w.stuck = got < v * dt * 0.2 && v > 0.5 ? (w.stuck || 0) + dt : Math.max(0, (w.stuck || 0) - dt);
  if (w.stuck > 1.5) {
    // something stands in the way: turn back
    back(w);
  }
  if (w.mode !== 'cross') return;
  if (!w.mark) crossing.push((w.mark = {}));
  w.mark.x = w.x;
  w.mark.z = w.z;
  w.mark.t = time;
}
/* step aside, to the right, for people coming the other way and for the player */
export function avoid(w, all, p) {
  const s = Math.sin(w.yaw),
    c = Math.cos(w.yaw);
  let want = 0;
  const look = (o, r) => {
    const f = (o.x - w.x) * s + (o.z - w.z) * c,
      a = (o.x - w.x) * -c + (o.z - w.z) * s; // to the right of w
    if (f > 0.1 && f < 2.8 && Math.abs(a) < r) want = a > 0.25 ? -(r - a) : r + a; // pass on the freer side
  };
  for (const o of all) if (o !== w && o.lead !== w && o.lead !== w.lead && Math.abs(o.x - w.x) < 3) look(o, 0.65);
  look(p, 0.8);
  w.dodge = Math.max(-0.8, Math.min(0.8, want));
}
export { rnd };
