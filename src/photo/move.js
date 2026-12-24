/* Almaty Lines - how far the camera of photo mode may go: a few metres from where the player stands, by the rules that
   hold for the player there. Nothing of the player moves, only `o`, the place of the camera. */
import { clamp, lerp } from '../math.js';
import { H, map } from '../map.js';
import { groundAt, hold, pushOut } from '../world.js';
import { bump, riders } from '../bikes.js';
import { peds } from '../people/index.js';
import { KT } from '../koktobe.js';
import { METRO } from '../metro/index.js';
import { trackX } from '../metro/line.js';
import { LEN, WALLS } from '../metro/train.js';

export const REACH = 3; // metres
const STEP = 0.1,
  LEAN = 0.35; // from a seat one only leans

/* keep a circle out of boxes [x0, z0, x1, z1]; the same sum as in the vehicles, trains and halls */
function offBoxes(p, boxes, r) {
  for (const b of boxes) {
    const x = clamp(p.x, b[0], b[2]),
      z = clamp(p.z, b[1], b[3]),
      dx = p.x - x,
      dz = p.z - z,
      d = Math.hypot(dx, dz);
    if (d >= r || d < 1e-6) continue;
    p.x = x + (dx / d) * r;
    p.z = z + (dz / d) * r;
  }
}
const inBoxes = (p, boxes) => boxes.some((b) => p.x > b[0] && p.x < b[2] && p.z > b[1] && p.z < b[3]);

/* Returns (dx, dz) => void, which moves `o` ({ x, y, z } in the scene) as far as it may go. */
export function mover(G, o) {
  const from = { x: o.x, z: o.z },
    n = { x: 0, y: 0, z: 0 },
    allowed = METRO.inside ? (METRO.ride ? train(o) : hall(o)) : G.gon ? cabin(G, o) : G.ride && !G.ride.out ? aboard(G, o) : street(G, o), // prettier-ignore
    far = () => Math.hypot(n.x - from.x, n.z - from.z);
  return (dx, dz) => {
    const k = Math.ceil(Math.hypot(dx, dz) / STEP);
    for (let i = 0; i < k; i++) {
      Object.assign(n, { x: o.x + dx / k, y: o.y, z: o.z + dz / k });
      if (!allowed(n)) continue;
      const d = far();
      if (d > REACH) {
        // along the edge of the circle
        n.x = from.x + ((n.x - from.x) / d) * REACH;
        n.z = from.z + ((n.z - from.z) / d) * REACH;
        if (!allowed(n) || far() > REACH + 0.01) continue;
      }
      if (Math.hypot(n.x - o.x, n.z - o.z) > STEP * 3) continue; // pushed to somewhere else, perhaps past a wall
      Object.assign(o, n);
    }
  };
}
/* Each of these gets the place wished for, corrects it, and says whether one can be there. */
function street(G, o) {
  const p = G.p,
    high = G.ride ? 1e9 : 0; // the view of a vehicle from outside hangs in the air, over people and cars
  let foot = high ? o.y - H(o.x, o.z) : p.y,
    floor = high ? foot : groundAt(o.x, o.z, foot);
  const eye = o.y - H(o.x, o.z) - foot;
  return (n) => {
    if (foot > -1.2) pushOut(n, 0.38);
    if (!high) {
      for (const l of [peds, riders])
        for (const w of l) {
          if (!(l === peds ? w.on && w.mode !== 'ride' : w.line) || Math.abs(w.x - n.x) > 1) continue;
          const d = Math.hypot(n.x - w.x, n.z - w.z);
          if (d >= 0.55 || d < 1e-6) continue;
          n.x = w.x + ((n.x - w.x) / d) * 0.55;
          n.z = w.z + ((n.z - w.z) / d) * 0.55;
        }
      bump(n);
      if (foot > -1.2 && pushOut(n, 0.3)) bump(n);
    }
    if (p.top) {
      n.x = clamp(n.x, KT.cx - KT.hx + 1, KT.cx + KT.hx - 1);
      n.z = clamp(n.z, KT.cz - KT.hz + 1, KT.cz + KT.hz - 1);
    } else hold(n, map);
    const g = high ? foot : groundAt(n.x, n.z, foot);
    if (Math.abs(g - floor) > 0.45) return false; // not down into a channel, nor up a wall
    floor = g;
    foot = high ? foot : lerp(foot, g, 0.4); // over a kerb without a jerk
    n.y = H(n.x, n.z) + foot + eye;
    return true;
  };
}
function aboard(G, o) {
  const r = G.ride,
    v = r.v,
    walls = v.g.userData.walls,
    [a0, b0] = v.toLocal(o.x, o.z),
    q = { x: 0, z: 0 },
    sits = r.drive || r.mode === 'seat';
  return (n) => {
    [q.x, q.z] = v.toLocal(n.x, n.z);
    const W = v.S.hw - 0.27;
    if (sits) {
      q.x = clamp(clamp(q.x, a0 - LEAN, a0 + LEAN), -W, W);
      q.z = clamp(q.z, b0 - LEAN, b0 + (r.drive ? 0.1 : LEAN)); // the windscreen is close
    } else {
      offBoxes(q, walls, 0.19);
      q.x = clamp(q.x, -W, W);
      q.z = clamp(q.z, -v.S.L / 2 + 0.6, v.S.L / 2 - 1.2);
      if (inBoxes(q, walls)) return false;
    }
    v.local(q.x, q.z, n);
    n.y = o.y + (q.z - v.toLocal(o.x, o.z)[1]) * v.gradeAt(q.z);
    return true;
  };
}
function cabin(G) {
  const c = G.gon.c.o,
    s = Math.sin(c.yaw),
    k = Math.cos(c.yaw);
  return (n) => {
    const dx = n.x - c.x,
      dz = n.z - c.z,
      a = clamp(dx * k - dz * s, -KT.room[0], KT.room[0]),
      b = clamp(dx * s + dz * k, -KT.room[1], KT.room[1]);
    n.x = c.x + a * k + b * s;
    n.z = c.z - a * s + b * k;
    return true;
  };
}
function hall(o) {
  const b = METRO.station(),
    s = b.st.s,
    eye = o.y - METRO.q.y,
    q = { x: 0, z: 0 };
  let y = METRO.q.y;
  return (n) => {
    q.x = n.x;
    q.z = n.z - s;
    offBoxes(q, b.blocks, 0.28);
    const h = METRO.floorAt(q.x, q.z, y);
    if (h === null || inBoxes(q, b.blocks)) return false;
    y = h;
    n.x = q.x;
    n.y = y + eye;
    n.z = q.z + s;
    return true;
  };
}
function train(o) {
  const r = METRO.ride,
    t = METRO.states[r.i],
    x0 = trackX(t.dir, t.z),
    q = { x: 0, z: 0 },
    a0 = (o.x - x0) * t.dir,
    b0 = (o.z - t.z) * t.dir;
  return (n) => {
    q.x = (n.x - x0) * t.dir;
    q.z = (n.z - t.z) * t.dir;
    if (r.seat) {
      q.x = clamp(clamp(q.x, a0 - LEAN, a0 + LEAN), -0.98, 0.98);
      q.z = clamp(q.z, b0 - LEAN, b0 + LEAN);
    } else {
      offBoxes(q, WALLS, 0.18);
      q.x = clamp(q.x, -0.98, 0.98);
      q.z = clamp(q.z, -LEN / 2 + 2.6, LEN / 2 - 2.6);
      if (inBoxes(q, WALLS)) return false;
    }
    n.x = x0 + q.x * t.dir;
    n.z = t.z + q.z * t.dir;
    return true;
  };
}
