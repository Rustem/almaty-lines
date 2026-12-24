/* Almaty Lines - the people of the city: who is out, where they are and what they are doing.
   One cast, made once: groups that walk, people who wait at stops, sit on benches and ride. All are drawn by Crowd. */
import * as THREE from 'three';
import { clamp, lerp } from '../math.js';
import { H, KERB } from '../map.js';
import { W, groundAt, pushOut } from '../world.js';
import { hash } from '../chunks.js';
import { grade } from '../streets.js';
import { VMat, fleet, stops } from '../transport.js';
import { TOPWALK } from '../koktobe.js';
import { Crowd } from './crowd.js';
import { look } from './look.js';
import { pose, stride } from './pose.js';
import { loadPaths } from './paths.js';
import { avoid, join, place, rnd, walkOn } from './walk.js';

const people = [],
  leaders = [],
  waiters = [],
  sitters = [],
  riders = [];
let crowd,
  first = true,
  count = 0,
  gather = 0;
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  rr = (a, b) => a + rnd() * (b - a);

/* how busy places are, as a share of the cast: docs/research/people.md, all estimated. [x, z, radius, share, how
   strongly they gather round the player and on the walk itself, 1 for a promenade that stays full on summer nights] */
const BUSY = [
  [40, -700, 190, 1, 1, 1],
  [955, -881, 160, 1, 0.8, 0],
  [130, -560, 170, 0.9, 0.7, 1],
  [130, -250, 170, 0.9, 0.7, 1],
  [130, 60, 170, 0.9, 0.7, 1],
  [130, 350, 170, 0.9, 0.7, 1],
  [815, -335, 220, 0.85, 0.5, 0],
  [0, -40, 170, 0.8, 0, 0],
  [835, -60, 120, 0.8, 0, 0],
];
function busy(G) {
  gather = 0;
  if (G.p.top) return G.winter ? 0.4 : 0.6;
  let b = 0.6,
    walk = 0;
  for (const [x, z, r, s, g, promenade] of BUSY) {
    const k = 1 - clamp((Math.hypot(G.p.x - x, G.p.z - z) - r) / 120, 0, 1);
    b = Math.max(b, lerp(0.6, s, k));
    gather = Math.max(gather, g * k);
    walk = Math.max(walk, promenade * k);
  }
  const night = G.winter ? 0.55 : lerp(0.55, 1, walk);
  return b * [0.85, 0.9, 1, night][G.tod] * (G.winter ? 0.75 : 1);
}

function person(kind, list, more, kid) {
  const p = Object.assign(look(people.length + 1, kind, kid), more),
    w = {
      i: people.length,
      look: p,
      x: 0,
      z: 0,
      y: 0,
      yaw: 0,
      on: false,
      go: 0,
      gait: 1,
      ph: rnd(),
      slack: rnd(),
      lean: 0,
    };
  Object.assign(w, {
    phone: 0,
    talk: 0,
    hand: 0,
    gaze: 0,
    grade: 0,
    step: 0,
    speed: 0,
    seat: 0,
    sit: false,
    mode: 'off',
  });
  const pace = p.child ? 1.1 : p.old ? 1.0 : p.age < 30 ? 1.45 : 1.35;
  w.v = pace * rr(0.9, 1.1);
  people.push(w);
  list?.push(w);
  return w;
}
/* w leads a group, and others join it */
function head(w) {
  w.group = [w];
  w.j = rnd();
  w.rest = rr(5, 120);
}
function add(w, kind, side, back, kid) {
  const f = person(kind, null, null, kid);
  Object.assign(f, { lead: w, side, back });
  w.group.push(f);
  w.v = Math.min(w.v, f.v) * (f.look.age < 8 ? 0.85 : 0.95);
  // small children are held by the hand
  if (f.look.child && f.look.h < 1.25 && !w.look.child) {
    f.held = true;
    w.look.bag = '';
  }
}
function kinfolk([[first], ...rest]) {
  const child = typeof first === 'number',
    w = person(child ? 'child' : first, leaders, null, first);
  head(w);
  for (const [who, side, back] of rest) {
    if (typeof who === 'number') add(w, 'child', side, back, who);
    else add(w, who, side, back);
  }
}
/* those who walk with children, first the one who leads; a number is a child, see KIDS in look.js. Behind it stand how far
   to the side and how far back it walks. Always the same number of children, whatever else chance brings */
const KIN = [
  [['parent'], [0, 0.66, 0]],
  [['parent'], [2, 0.64, 0], [1, 0.35, -1.0]],
  [['grand'], [5, 0.66, 0]],
  [[3], [4, 0.62, 0.05], [7, 0.3, 0.95]],
  [['parent'], [6, 0.62, 0], ['parent', 1.24, 0]],
  [['parent'], [8, 0.68, 0]],
]; // prettier-ignore
function buildPeds(world, touch, shadowMat) {
  loadPaths().then(() => (first = !G0?.started), console.warn);
  const n = touch ? 62 : 90;
  const kin = touch ? KIN.slice(0, 4) : KIN,
    every = touch ? 6 : 7;
  while (people.length < n) {
    // spread through the first part of the list, so that they are out wherever there is some life
    const family = leaders.length % every === 1 && kin[(leaders.length / every) | 0];
    if (family) {
      kinfolk(touch && family[0][0] === 3 ? family.slice(0, 2) : family);
      continue;
    }
    // alone 55%, pairs 30%, threes 10%, the rest with a pram: estimated in the research
    const r = rnd(),
      w = person(r > 0.95 ? 'parent' : r < 0.2 ? 'student' : '', leaders, r > 0.95 ? { pram: true, bag: '' } : null);
    head(w);
    if (r > 0.6 && r <= 0.95) add(w, w.look.age < 23 ? 'student' : '', 0.66, 0);
    else if (r > 0.5 && r <= 0.6) {
      add(w, 'student', 0.7, 0.05);
      add(w, 'student', 0.3, 0.95);
    }
  }
  for (let i = 0; i < (touch ? 11 : 15); i++) person(i % 5 === 4 ? 'student' : '', waiters);
  for (let i = 0; i < (touch ? 8 : 12); i++) Object.assign(person('', sitters), { sit: true });
  for (let i = 0; i < (touch ? 20 : 32); i++) Object.assign(person('', riders), { sit: true }).look.role = 'rider';
  for (const w of sitters) if (w.look.bag === 'pack') w.look.bag = '';
  for (const w of waiters) if (w.look.bag === 'pack' && w.i % 2) w.look.bag = '';
  crowd = new Crowd(
    world,
    people.map((w) => w.look),
    shadowMat,
  );
  people.forEach((w, i) => (w.F = crowd.frames[i]));
  crowd.mat.emissive = VMat.v.emissive; // the glow of the lamps at night, as on the trams
  crowd.dress('summer');
}

/* ---------- walkers ---------- */
let G0;
const seen = (x, z) => {
  const c = G0.cam.position,
    dx = x - c.x,
    dz = z - c.z,
    d = Math.hypot(dx, dz),
    y = G0.cam.rotation.y;
  return d < 100 && (d < 12 || (-dx * Math.sin(y) - dz * Math.cos(y)) / d > 0.35);
};
function strollTop(w, dt, G) {
  const [x0, z0, x1, z1] = TOPWALK;
  if (!w.top || Math.hypot(w.tx - w.x, w.tz - w.z) < 0.6) {
    if (!w.top) Object.assign(w, { x: rr(x0, x1), z: rr(z0, z1), top: true, line: null, mode: 'top', fresh: true });
    w.tx = rr(x0, x1);
    w.tz = rr(z0, z1);
  }
  w.yaw += turn(Math.atan2(w.tx - w.x, w.tz - w.z) - w.yaw) * Math.min(1, dt * 3);
  const near = Math.hypot(w.x - G.p.x, w.z - G.p.z) < 1.1;
  if ((w.rest -= dt) < 0) w.rest = rr(20, 60);
  w.speed = near || w.rest < 9 ? 0 : w.v * 0.75;
  w.x += Math.sin(w.yaw) * w.speed * dt;
  w.z += Math.cos(w.yaw) * w.speed * dt;
  if (((w.tick = (w.tick || 0) + 1) & 3) === 0 && pushOut(w, 0.3) && rnd() < 0.1) w.tx = rr(x0, x1);
}
function lead(w, dt, G, want) {
  const p = G.p;
  if (p.top) {
    w.on = want;
    return want && strollTop(w, dt, G);
  }
  if (w.top) Object.assign(w, { top: false, mode: 'off', line: null });
  const d = Math.hypot(w.x - p.x, w.z - p.z);
  if (w.mode === 'off' || d > 140 || (d > 140 - 82 * gather && !seen(w.x, w.z)) || (!want && !seen(w.x, w.z))) {
    w.on = false;
    w.mode = 'off';
    if (!want || (!first && budget-- <= 0)) return;
    // in a busy place half of them come from near by, behind the player's back, and half from the far end of the view
    const close = gather > 0 && rnd() < 0.5 * gather,
      r0 = first ? 3 : close ? 15 : 40 + 50 * gather,
      r1 = first ? 110 - 40 * count - 8 * gather : close ? 58 : 128;
    if (!place(w, p, r0, r1, first ? null : seen, gather)) return;
    w.on = w.fresh = true;
  }
  if (w.mode === 'walk' && (w.rest -= dt) < 0) {
    // stop for a while: to talk, to look at a phone, to look around
    w.rest = rr(45, 170);
    if (d > 3 && (w.look.phone || w.group.length > 1)) Object.assign(w, { mode: 'stop', pause: rr(7, 24) });
  }
  walkOn(w, dt, G);
}
function follow(f, w, dt) {
  f.on = w.on;
  f.fresh = w.fresh;
  f.mode = w.mode;
  if (!w.on) return;
  // on the side away from the road, so that a child never walks next to it
  const talk = w.mode === 'stop',
    side = (w.line?.side || 1) * f.side,
    s = Math.sin(w.yaw),
    c = Math.cos(w.yaw),
    k = w.speed * 0.22 - f.back * (talk ? 0.6 : 1),
    x = w.x - c * side + s * k,
    z = w.z + s * side + c * k,
    d = Math.hypot(x - f.x, z - f.z);
  if (w.fresh || d > 7) {
    f.x = x;
    f.z = z;
    f.yaw = w.yaw;
  } else {
    const q = Math.min(1 - Math.exp(-dt * 4.5), ((w.v * 1.7 + 0.3) * dt) / (d || 1));
    f.x += (x - f.x) * q;
    f.z += (z - f.z) * q;
  }
  f.speed = w.speed;
  const to = talk ? Math.atan2(w.x - f.x, w.z - f.z) : w.yaw;
  f.yaw += turn(to - f.yaw) * Math.min(1, dt * 5);
  if (f.held) {
    f.hand = side > 0 ? 1 : -1;
    w.hand = -f.hand;
  }
}

/* ---------- people waiting at stops: [along, out from the kerb, seated] ---------- */
const SLOTS = [
  [-1.1, 3.02, 1],
  [2.9, 1.5],
  [0.95, 3.02, 1],
  [-2.7, 1.35],
  [0.3, 1.45],
  [3.7, 2.3],
  [-0.1, 3.02, 1],
  [-3.6, 2.1],
];
const slotAt = (s, [f, r]) => [
  s.x + s.rx * (s.hw + r) + Math.sin(s.yaw) * f,
  s.z + s.rz * (s.hw + r) + Math.cos(s.yaw) * f,
];
function step(w, x, z, v, dt) {
  const dx = x - w.x,
    dz = z - w.z,
    d = Math.hypot(dx, dz);
  if (d < 0.06) {
    w.speed = 0;
    return true;
  }
  const k = Math.min(1, (v * dt) / d);
  w.x += dx * k;
  w.z += dz * k;
  w.speed = v;
  if (d > 0.3) w.yaw += turn(Math.atan2(dx, dz) - w.yaw) * Math.min(1, dt * 7);
  return false;
}
const _o = {};
function queue(G) {
  const p = G.p;
  for (const s of stops) {
    if (s.quiet || G.p.top) continue;
    const d = Math.hypot(s.x - p.x, s.z - p.z);
    s.people ||= Array(SLOTS.length).fill(null);
    if (d > 95) {
      for (let i = 0; i < SLOTS.length; i++)
        if (s.people[i]) {
          Object.assign(s.people[i], { on: false, mode: 'off', stop: null });
          s.people[i] = null;
        }
      continue;
    }
    if (d > 85) continue;
    const here = s.people.filter(Boolean).length,
      want = Math.min(s.wait, SLOTS.length - 1);
    if (here >= want) continue;
    const w = waiters.find((q) => !q.on),
      free = SLOTS.map((_, i) => i).filter((i) => !s.people[i]);
    if (!w) continue;
    const k = free[(hash(s.name + here) * free.length) | 0],
      [x, z] = slotAt(s, SLOTS[k]);
    let from = [x, z];
    if (!first && seen(x, z)) {
      // never out of thin air: they come along the pavement, from where nobody looks
      from = [-34, 34].map((f) => slotAt(s, [f, 2])).find((q) => !seen(...q) && groundAt(...q) > 0.05);
      if (!from) continue;
    }
    s.people[k] = w;
    Object.assign(w, { on: true, fresh: true, mode: 'come', stop: s, slot: k, sit: false, x: from[0], z: from[1] });
  }
}
function stand(w, dt, G) {
  const s = w.stop,
    slot = SLOTS[w.slot],
    bus = fleet.find((v) => v.next === s && v.door > 0.7 && !v.free && !v.extra);
  if (bus && w.mode !== 'board' && w.mode !== 'come' && (s.due || s.people.filter(Boolean).length > s.wait)) {
    s.due = false;
    s.people[w.slot] = null;
    w.mode = 'board';
    w.bus = bus;
  }
  if (w.mode === 'board') {
    const v = w.bus;
    w.sit = false;
    if (v.door < 0.4) {
      // too late: wait for the next one
      const k = s.people.findIndex((q, i) => !q && !SLOTS[i][2]);
      if (k < 0) return Object.assign(w, { on: false, mode: 'off', stop: null });
      s.people[k] = w;
      w.slot = k;
      w.mode = 'come';
      return;
    }
    const z = v.g.userData.doorZ.reduce(
        (a, q) => {
          v.local(-1.8, q, _o);
          const d = Math.hypot(_o.x - w.x, _o.z - w.z);
          return d < a[0] ? [d, q] : a;
        },
        [1e9, 0],
      )[1],
      [lx] = v.toLocal(w.x, w.z);
    v.local(w.in || lx > -2 ? ((w.in = true), -0.2) : -1.9, z, _o);
    if (step(w, _o.x, _o.z, 1.25, dt) || (w.in && lx > -0.75))
      Object.assign(w, { on: false, mode: 'off', stop: null, in: false });
    return;
  }
  const [x, z] = slotAt(s, slot);
  if (w.mode === 'come') {
    if (!step(w, x, z, w.v, dt)) return;
    w.mode = 'stay';
  }
  w.sit = !!slot[2];
  w.seat = 0.51;
  const face = Math.atan2(-s.rx, -s.rz);
  w.yaw += turn(face + (w.sit ? 0 : (w.slack - 0.6) * 1.1) - w.yaw) * Math.min(1, dt * 3);
}
/* some of those on board get off where the player can see it */
function alight(v, G) {
  const out = leaders
    .filter(
      (w) =>
        w.group.length === 1 &&
        !w.look.pram &&
        !w.top &&
        (w.mode === 'off' || !seen(w.x, w.z)) &&
        Math.hypot(w.x - G.p.x, w.z - G.p.z) > 30,
    )
    .slice(0, 1 + ((rnd() * 3) | 0));
  out.forEach((w, i) => {
    const D = v.g.userData.doorZ;
    v.local(-1.45, D[i % D.length] + (i > 1 ? 0.3 : 0), _o);
    Object.assign(w, { x: _o.x, z: _o.z, yaw: v.yaw - Math.PI / 2, on: true, fresh: true });
    join(w);
    if (w.mode === 'off') w.on = false;
  });
}

/* ---------- benches and seats on board ---------- */
function benches(G) {
  const p = G.p,
    fill = G.tod === 3 ? 0.15 : G.winter ? 0.1 : 0.4;
  for (const s of W.seats) {
    const d = Math.hypot(s[0] - p.x, s[1] - p.z),
      want = d < 80 && hash('seat' + s[0].toFixed(1) + s[1].toFixed(1)) < fill;
    if (s.who && (d > 95 || (!want && !seen(s[0], s[1])))) {
      s.who.on = false;
      s.who = null;
    }
    if (!want || s.who || (!first && seen(s[0], s[1]))) continue;
    const w = sitters.find((q) => !q.on);
    if (!w) return;
    s.who = w;
    Object.assign(w, { on: true, fresh: true, mode: 'seat', x: s[0], z: s[1], yaw: s[2], seat: s[3] });
  }
}
function board(G) {
  const c = G.cam.position,
    near = fleet.map((v) => [G.ride?.v === v ? 0 : Math.hypot(v.x - c.x, v.z - c.z), v]).filter((q) => q[0] < 90);
  near.sort((a, b) => a[0] - b[0]);
  const want = new Set();
  // a vehicle gets figures for all its passengers or keeps its simple ones, so that nobody is there twice
  const full = new Set();
  for (const [d, v] of near) {
    const l = (v.g.userData.marks || []).filter((r) => r.visible);
    if (d > 60 || want.size + l.length > riders.length) continue;
    full.add(v);
    for (const r of l) {
      r.v = v;
      want.add(r);
    }
  }
  for (const v of fleet)
    if (!!v.peopled !== full.has(v)) {
      v.peopled = full.has(v);
      v.showPax();
    }
  for (const w of riders)
    if (w.place && !want.has(w.place)) {
      w.on = false;
      w.place.who = null;
      w.place = null;
    }
  for (const r of want) {
    if (r.who) continue;
    const w = riders.find((q) => !q.on);
    if (!w) return;
    r.who = w;
    Object.assign(w, { on: true, fresh: true, mode: 'ride', place: r, seat: 0.5 });
  }
}

/* people step over an aryk, not into it */
const overAryk = (x, z) => {
  const y = groundAt(x, z);
  return y < 0 ? KERB : y;
};
/* ---------- every frame ---------- */
let budget = 0,
  tick = 0,
  slow = 0;
const M = new THREE.Matrix4();
/* summer or winter clothes at once, while the people stand still: for photo mode */
function dressPeds(winter) {
  crowd.dress(winter ? 'winter' : 'summer');
  crowd.flush();
}
function updatePeds(dt, G) {
  G0 = G;
  tick++;
  budget = 3;
  slow -= dt;
  crowd.dress((G.wint || 0) > 0.5 ? 'winter' : 'summer');
  const p = G.p,
    walkers = leaders.length;
  if (Math.hypot(p.x - (G.px ?? 1e9), p.z - (G.pz ?? 1e9)) > 60) first = true; // jumped across the map: fill it at once
  G.px = p.x;
  G.pz = p.z;
  if (first) {
    for (const w of people) Object.assign(w, { on: false, mode: 'off', top: false, stop: null });
    for (const s of stops) s.people = null;
    for (const s of W.seats) s.who = null;
    for (const w of riders) if (w.place) w.place = w.place.who = null;
  }
  if (slow < 0 || first) {
    slow = 0.3;
    count = busy(G);
    queue(G);
    if (first) for (let i = 0; i < 7; i++) queue(G);
    benches(G);
    board(G);
  }
  for (let i = 0; i < walkers && !parading; i++) {
    const w = leaders[i];
    w.fresh = false;
    lead(w, dt, G, (i + 0.5) / walkers < count);
    if (w.on && (tick + i) % 8 === 0) avoid(w, people, p);
    for (const f of w.group) if (f !== w) follow(f, w, dt);
    if (w.mode === 'stop' && w.group[1])
      w.yaw += turn(Math.atan2(w.group[1].x - w.x, w.group[1].z - w.z) - w.yaw) * Math.min(1, dt * 3);
  }
  for (const w of waiters) if (w.stop && !parading) stand(w, dt, G);
  for (const v of fleet) {
    if (v.door > 0.9 && v.dwell > 0 && v.let !== v.next && !v.extra) {
      v.let = v.next;
      v.let.due = true; // whoever else turns up, somebody who stood here gets in
      if (!G.p.top && !first && Math.hypot(v.x - p.x, v.z - p.z) < 60) alight(v, G);
    }
  }
  // nobody stands in the player's face
  if (!G.ride && !G.gon && !parading)
    for (const w of leaders)
      for (const f of w.group) {
        const dx = f.x - p.x,
          dz = f.z - p.z,
          d = Math.hypot(dx, dz);
        if (!f.on || d > 0.8 || d < 0.01) continue;
        const k = Math.min(0.8 - d, 2.5 * dt) / d;
        f.x += dx * k;
        f.z += dz * k;
      }
  first = false;
  for (const w of people) {
    if (parading) stage(w, dt, G);
    show(w, dt, G);
  }
  crowd.flush();
}
function show(w, dt, G) {
  const c = G.cam.position,
    k = w.i * 32,
    o = crowd.data;
  let size = 0;
  if (w.on) {
    if (w.mode === 'ride') {
      const v = w.place.v,
        [x, z] = w.place.userData.seat;
      v.local(x, z - 0.02, _o);
      w.x = _o.x;
      w.z = _o.z;
      w.yaw = v.yawAt(z);
      w.y = v.y + v.S.floor + v.gradeAt(z) * z;
    } else {
      if ((G.time * 20 + w.i) % 3 < 1.01 || w.fresh) w.floorAt = overAryk(w.x, w.z);
      w.step = w.fresh ? w.floorAt : lerp(w.step, w.floorAt, Math.min(1, dt * 9));
      w.y = H(w.x, w.z) + w.step;
    }
    const d = Math.hypot(w.x - c.x, w.y + 1 - c.y, w.z - c.z),
      own = w.mode === 'ride' && d < 0.5;
    crowd.setLevel(w.i, d > 165 || own ? 0 : d < (crowd.level[w.i] === 2 ? 15 : 12.5) ? 2 : 1);
    // the step follows the way actually gone
    const gone = w.fresh || w.sit ? 0 : Math.min(0.3, Math.hypot(w.x - w.ox, w.z - w.oz)),
      v = gone / dt;
    w.ox = w.x;
    w.oz = w.z;
    w.real = lerp(w.real || 0, v, Math.min(1, dt * 6));
    w.go = lerp(w.go, w.real > 0.15 ? 1 : 0, Math.min(1, dt * 6));
    w.gait = clamp(0.42 + 0.42 * w.real, 0.5, 1.08);
    w.ph += gone / stride(w);
    const still = w.go < 0.3,
      t = G.time * 0.045 + w.slack * 7,
      calls = w.look.phone && !w.look.pram && !w.hand && (still || w.sit ? t % 1 < 0.75 : w.slack > 0.72);
    w.phone = w.fresh ? +calls : lerp(w.phone, calls ? 1 : 0, Math.min(1, dt * 3));
    w.talk = w.mode === 'stop' ? (w.lead ? 0.8 : 1) : 0;
    w.grade = w.look.pram ? grade(w.x, w.z, w.yaw, 1) : 0;
    if (d < 165) {
      pose(w, G.time, o, k);
      o[k] = w.x;
      o[k + 1] = w.y;
      o[k + 2] = w.z;
      o[k + 3] = w.yaw;
      if (d < 45 && w.mode !== 'ride') size = 1;
    }
  } else crowd.setLevel(w.i, 0);
  M.makeScale(size || 0.001, 1, size || 0.001).setPosition(w.x, size ? w.y + 0.025 : -99, w.z);
  crowd.spots.setMatrixAt(w.i, M);
}
/* for tests and pictures: line up these people in front of the camera; walk 1 lets them walk on the spot */
let parading = null;
function parade(ids, { far = 3, gap = 0.9, yaw = 0, walk = 0, sit = false } = {}) {
  parading = ids && { ids, far, gap, yaw, walk, sit };
}
function stage(w, dt, G) {
  const { ids, far, gap, yaw, walk, sit } = parading,
    k = ids.indexOf(w.i),
    a = G.p.yaw,
    e = (k - (ids.length - 1) / 2) * gap;
  w.on = k >= 0;
  w.fresh = !w.floorAt;
  if (!w.on) return;
  Object.assign(w, { mode: 'parade', x: G.p.x + Math.sin(a) * far - Math.cos(a) * e, sit, seat: 0.5 });
  w.z = G.p.z + Math.cos(a) * far + Math.sin(a) * e;
  w.yaw = a + Math.PI + yaw;
  w.ox = w.x - w.v * dt * walk;
  w.oz = w.z;
}
export { people as peds, parade, buildPeds, dressPeds, updatePeds };
