/* Almaty Lines - arriving somewhere without walking there: the one way to jump across the city.
   arriveAt(point) waits until the ground at the other end is loaded, finds a place where a person can really stand,
   puts the player there looking at the point, and says its name.
   The rule: the right side of the street, pavement before driveways and lawns, close to the point; never on a road, in
   water or an aryk, on the stairs of the metro, on rails, against a wall, a post or a tree, or in front of somebody, and
   never in a yard without a way out. Points are described in points.js. */
import { tr } from './lang.js';
import { map } from './map.js';
import { W, groundAt, on, onPad, pushOut } from './world.js';
import { pavedOver } from './landmarks/index.js';
import { paths } from './transport.js';
import { restock, waiting } from './bikes.js';
import { peds, updatePeds } from './people/index.js';
import { what } from './points.js';

const BODY = 0.45, // half the room a person needs
  AREA = 48, // metres around the point that are looked at
  RAIL = 2.3, // from the middle of a transit line: half a tram and a hand's breadth
  PATIENCE = 25e3; // ms before a slow connection is called a broken one
/* what one would rather stand on, as metres one would walk for it */
const FLOOR = { walk: 0, plaza: 0, path: 0, worn: 0, service: 3, yard: 4, pitch: 5, grass: 6 };

/* ---------- what lies around a place ---------- */
function inside(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
      c = !c;
  return c;
}
/* Everything that matters within AREA of x, z. sticks: [x, z, radius] of posts and trunks */
function survey(x, z, sticks) {
  const s = { floor: [], houses: [], rails: [], sticks: [], people: [] },
    near = (a, b, r = AREA) => Math.abs(a - x) < r && Math.abs(b - z) < r;
  for (const c of W.city.c.values()) {
    if (!c.d || c.x > x + AREA || c.z > z + AREA || c.x + map.chunk < x - AREA || c.z + map.chunk < z - AREA) continue;
    for (const n in FLOOR) {
      const f = c.d.ground[n] || [];
      for (let i = 0; i < f.length; i += 6) {
        const t = [0, 1, 2, 3, 4, 5].map((k) => (k % 2 ? c.z : c.x) + f[i + k] / 10);
        t.x0 = Math.min(t[0], t[2], t[4]);
        t.x1 = Math.max(t[0], t[2], t[4]);
        t.z0 = Math.min(t[1], t[3], t[5]);
        t.z1 = Math.max(t[1], t[3], t[5]);
        t.n = n;
        if (t.x0 < x + AREA && t.x1 > x - AREA && t.z0 < z + AREA && t.z1 > z - AREA) s.floor.push(t);
      }
    }
    for (const q of c.d.buildings) {
      if (q.s === 15) continue; // a roof on posts
      const p = [];
      for (let i = 0; i < q.p.length; i += 2) p.push([c.x + q.p[i] / 10, c.z + q.p[i + 1] / 10]);
      if (p.some(([a, b]) => near(a, b, 200))) s.houses.push(p);
    }
  }
  for (const p of paths) for (const q of p.p) if (near(...q)) s.rails.push(q);
  s.sticks = sticks(x, z, AREA);
  return s;
}
const floorOf = (s, x, z) => {
  let best = 99;
  for (const t of s.floor) {
    if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1 || FLOOR[t.n] > best) continue;
    const e = (a, b) => (t[b] - t[a]) * (z - t[a + 1]) - (t[b + 1] - t[a + 1]) * (x - t[a]),
      p = e(0, 2),
      q = e(2, 4),
      r = e(4, 0);
    if ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)) best = FLOOR[t.n];
    if (!best) return 0;
  }
  return pavedOver(x, z) ? 0 : best === 99 ? FLOOR.yard : best; // a landmark's own paving may cover a lawn
};
const _p = { x: 0, z: 0 };
/* would a wall or a thing push a circle of radius r away from here? */
function touches(x, z, r) {
  _p.x = x;
  _p.z = z;
  pushOut(_p, r);
  return Math.hypot(_p.x - x, _p.z - z) > 0.02;
}
/* any of the four or eight points around */
function around(x, z, r, n, f) {
  for (let i = 0; i < n; i++)
    if (f(x + Math.cos((i * 2 * Math.PI) / n) * r, z + Math.sin((i * 2 * Math.PI) / n) * r)) return true;
  return false;
}
const road = (x, z) => on('road', x, z),
  ditch = (x, z) => groundAt(x, z) < -0.05,
  wet = (x, z) => on('water', x, z);
/* why nobody should be put here; '' if it is a good place */
function wrong(s, x, z) {
  if (onPad(x, z)) return touches(x, z, BODY) ? 'wall' : '';
  if (x < map.x0 + 31 || x > map.x1 - 31 || z < map.z0 + 31 || z > map.z1 - 31) return 'edge of the map';
  if (road(x, z) || around(x, z, BODY, 8, road)) return 'road';
  if (wet(x, z) || around(x, z, BODY, 4, wet)) return 'water';
  if (ditch(x, z) || around(x, z, 0.25, 4, ditch)) return 'ditch';
  if (W.blocked(x, z)) return 'metro stairs';
  for (const q of s.rails) if (Math.hypot(q[0] - x, q[1] - z) < RAIL) return 'line';
  for (const q of s.sticks) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + BODY) return 'post';
  for (const q of s.people) if (Math.hypot(q[0] - x, q[1] - z) < 1.1) return 'person';
  if (touches(x, z, BODY)) return 'wall';
  for (const p of s.houses) if (inside(p, x, z)) return 'indoors';
  return '';
}
/* a straight way to the thing: no road between, and no wall until the last metres */
function direct(x, z, tx, tz, last) {
  const l = Math.hypot(tx - x, tz - z);
  for (let d = 0.2; d < l; d += 0.2) {
    const a = x + ((tx - x) * d) / l,
      b = z + ((tz - z) * d) / l;
    if (road(a, b) || (d < l - last && touches(a, b, 0.1))) return false;
  }
  return true;
}
/* can one walk away from here? Spreads over the ground in steps of half a metre until it is 9 m off */
function open(x, z) {
  const seen = new Set(['0,0']),
    list = [[0, 0]];
  for (let i = 0; i < list.length && i < 2500; i++) {
    const [a, b] = list[i];
    if (Math.hypot(a, b) > 18) return true;
    for (const [u, v] of [
      [a + 1, b],
      [a - 1, b],
      [a, b + 1],
      [a, b - 1],
    ]) {
      const k = u + ',' + v;
      if (seen.has(k)) continue;
      seen.add(k);
      if (!touches(x + u / 2, z + v / 2, 0.38)) list.push([u, v]);
    }
  }
  return false;
}
/* a post or a back in the middle of the picture: worth stepping aside for */
function hidden(s, x, z, t) {
  const l = Math.hypot(t.x - x, t.z - z) || 1,
    ux = (t.x - x) / l,
    uz = (t.z - z) / l;
  let c = 0;
  for (const [list, far] of [
    [s.sticks, 7],
    [s.people, 3.5],
  ])
    for (const q of list) {
      const dx = q[0] - x,
        dz = q[1] - z,
        d = dx * ux + dz * uz;
      if (d < 0 || d > Math.min(far, l - 0.5) || Math.abs(dx * uz - dz * ux) > 0.25 + d * 0.09 + (q[2] || 0.25))
        continue;
      c = Math.max(c, 1 + 3 * (1 - d / far));
    }
  return c;
}

/* ---------- where to stand for each kind of point ---------- */
/* The things one may stop at: { x, z, want: metres off, dir: the best side, turn: how much that matters, r0, r1: nearest
   and farthest, last: metres before it where its own walls begin, pitch: of the eyes }, or with from: the place chosen by
   hand for a sight, and r1: how far one may stray from it. */
function targets(p, G) {
  if (p.sx !== undefined) return [{ x: p.x, z: p.z, from: [p.sx, p.sz], yaw: p.yaw, r1: 45 }];
  if (p.way) return [{ x: p.x, z: p.z, want: p.way.pav ? 9 : 6, dir: p.way.yaw + Math.PI, r0: 3, r1: 16, last: 1.5 }];
  if (p.row) {
    if (!waiting(p.row, G).length) restock(p.row);
    // behind it, close enough to take it
    return waiting(p.row, G).map((o) => ({
      x: o.x,
      z: o.z,
      want: 1.45,
      dir: o.yaw + Math.PI,
      r0: 0.95,
      r1: 1.95,
      last: 1,
      pitch: -0.32,
      c: Math.hypot(o.x - p.x, o.z - p.z) * 0.1, // rather in the middle of the row
    }));
  }
  if (p.stop) {
    // on the pavement just past the sign: one sees its face, the shelter, and the vehicle that comes
    const s = p.stop,
      dir = Math.atan2(s.rx * 0.35 + Math.sin(s.yaw), s.rz * 0.35 + Math.cos(s.yaw));
    return [{ x: s.signX, z: s.signZ, want: 3.4, dir, turn: 4.5, r0: 1.6, r1: 14, last: 0.9 }];
  }
  return [{ x: p.x, z: p.z, want: 2, dir: null, r0: 1, r1: 20, last: 1 }];
}
function choose(list, s) {
  const all = [];
  for (const t of list) {
    // some sights are best seen from across the street: then a road between is no fault
    t.over = !!t.from && !direct(...t.from, t.x, t.z, 1e9);
    if (t.from) {
      for (let r = 0; r <= t.r1; r += r < 6 ? 0.5 : 1)
        for (let k = 0; k < (r ? 24 : 1); k++) {
          const a = (k * Math.PI) / 12;
          all.push({ t, x: t.from[0] + Math.sin(a) * r, z: t.from[1] + Math.cos(a) * r, c: r });
        }
    } else
      for (let r = t.r0; r <= t.r1; r += 0.35)
        for (let k = 0; k < 24; k++) {
          const a = (k * Math.PI) / 12,
            off = t.dir === null ? 0 : (1 - Math.cos(a)) * (t.turn || 1.6);
          all.push({
            t,
            x: t.x + Math.sin((t.dir || 0) + a) * r,
            z: t.z + Math.cos((t.dir || 0) + a) * r,
            c: Math.abs(r - t.want) + off + (t.c || 0),
          });
        }
  }
  for (const q of all) {
    const hand = q.t.from && q.c === 0; // chosen by eye: only a real fault moves it
    if (!onPad(q.x, q.z) && !hand) q.c += floorOf(s, q.x, q.z);
    q.c += hidden(s, q.x, q.z, q.t) * (hand ? 0.3 : 1);
  }
  all.sort((a, b) => a.c - b.c);
  for (const strict of [true, false]) {
    for (const q of all) {
      if (wrong(s, q.x, q.z)) continue;
      const { t } = q;
      if (strict && !t.over && !direct(q.x, q.z, t.x, t.z, t.from ? 1e9 : t.last)) continue;
      if (!onPad(q.x, q.z) && !open(q.x, q.z)) continue;
      const near = t.from && t.yaw !== undefined && Math.hypot(q.x - t.from[0], q.z - t.from[1]) < 5;
      return { sx: q.x, sz: q.z, pitch: t.pitch, yaw: near ? t.yaw : Math.atan2(t.x - q.x, t.z - q.z) };
    }
  }
  return null;
}

/* ---------- the journey ---------- */
let K; // what game.js lends: { G, cam, go, settle, toast, sticks }
export function connectArrivals(k) {
  K = k;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* Jumps to a point of points.js, or to { x, z, sx, sz, yaw } without a name. Resolves to true once the player stands
   there, to false if they stay where they were. */
export async function arriveAt(point) {
  const { G } = K,
    veil = document.getElementById('veil');
  if (G.arriving) return false;
  G.arriving = true; // the world stands still, see frame() in game.js
  veil.textContent = point.name ? tr('veil', { n: point.name }) : '';
  veil.classList.add('on');
  try {
    if (!G.stop && point.name) await wait(180);
    const at = { x: point.sx ?? point.x, z: point.sz ?? point.z },
      late = performance.now() + PATIENCE;
    let ready = false;
    while (!ready && performance.now() < late)
      ready = await Promise.race([K.settle(undefined, at), wait(late - performance.now()).then(() => false)]);
    if (!ready) {
      K.toast(tr('arrive.fail'), tr('arrive.fail.text'));
      return false;
    }
    const list = targets(point, G),
      s = survey(at.x, at.z, K.sticks);
    let spot = choose(list, s);
    if (!spot) {
      K.toast(tr('arrive.none'), tr('arrive.none.text'));
      return false;
    }
    if (point.name) G.guide?.end(); // whoever jumps is no longer led
    const top = !!point.top;
    K.go({ ...spot, top });
    if (!top) {
      // now the people of this place are out: do not stand in front of one
      updatePeds(0.001, G);
      s.people = peds.filter((w) => w.on && w.mode !== 'ride').map((w) => [w.x, w.z]);
      spot = choose(list, s) || spot;
      K.go({ ...spot, top });
    }
    if (point.name) {
      K.toast(point.name, point.text || what(point, G), undefined, point.other);
      G.nameShown?.(point.id);
      G.told = G.time + 4; // no other message on top of this one
    }
    return true;
  } finally {
    G.arriving = false;
    veil.classList.remove('on');
    K.settle(); // the streets farther off, while one looks around
  }
}
/* for tests: what is wrong with standing at x, z */
export const faultAt = (x, z) => wrong(survey(x, z, K.sticks), x, z);
