/* Almaty Lines - bicycles and electric scooters: where they stand, riding one, and the other people who ride.
   Places come from public/data/bikes.json (tools/osm/bikes.py); shapes from bikeforms.js.
   Heights are measured from the ground, as everywhere: 0 is the carriageway, KERB the pavement. */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import { H, KERB, map, net } from './map.js';
import { hash } from './chunks.js';
import { canvasTex } from './city.js';
import { YEAR } from './era.js';
import { KINDS } from './kinds.js';
import { W, groundAt, hold, on, pushOut, solid } from './world.js';
import { grade, point, shift } from './streets.js';
import { VMat, cars, fleet, signalGreen } from './transport.js';
import { CLOTH, SKIN } from './vehicles.js';
import { peds } from './people/index.js';
import { STEER, bay, dock, hoop, material, mine, parked, ridden, terminal, wrist } from './bikeforms.js';

const DOCKS = YEAR >= 2016, // the city's bicycle share opened that September
  SCOOTERS = YEAR >= 2019,
  RACKS = YEAR >= 2010; // hoops on the pavement; before that a bicycle leans here and there (estimated)
const PAINT = ['#23282c', '#7d2a26', '#24496b', '#2f5a3b', '#5b5f63', '#a8792c'];
const CELL = 64;
/* what each one can do. push: watts per kilogram; pull: strongest start; top: m/s where the motor or legs give up */
const KIND = {
  city: { push: 1.8, pull: 1.6, top: 7.2, eye: [1.6, -0.42], what: 'city bicycle' },
  own: { push: 2.1, pull: 1.8, top: 8.6, eye: [1.56, -0.42], what: 'bicycle' },
  scooter: { push: 4, pull: 1.6, top: 6.9, eye: [1.68, -0.5], what: 'scooter' }, // 25 km/h at most, by law
};

let mat, world, touch;
const pool = {}, // instanced meshes for what stands around the player
  grid = new Map(), // what stands where: bicycles, docks, hoops, paint
  slots = new Map(), // free or filled places in docking stations
  rows = [], // stations, racks and bays as wholes, for the city map: { k, x, z, yaw, n, gap, spots }
  riders = [],
  crew = {}, // instanced meshes for the riders, by kind
  own = new Map(); // the player's bicycle by kind and colour
let ends, // starts of every line a cyclist can follow, by cell
  dirty = true,
  ax = 1e9,
  az = 1e9,
  beams,
  glow,
  myLegs = {};
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _r = new THREE.Quaternion(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(1, 1, 1),
  _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  _up = new THREE.Vector3(0, 1, 0),
  _c = new THREE.Color(),
  _axis = new THREE.Vector3(),
  _w = new THREE.Vector3(),
  _el = new THREE.Vector3(),
  _sh = new THREE.Vector3(),
  _d = new THREE.Vector3(),
  _l = {};
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const key = (x, z) => Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
const put = (g, o) => {
  const k = key(o.x, o.z);
  (g.get(k) || g.set(k, []).get(k)).push(o);
  return o;
};
function each(g, x, z, r, f) {
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
      for (const o of g.get(i + ',' + j) || []) f(o);
}

/* ---------- setting everything out ---------- */
function setOut(d) {
  const at = (q) => ({ x: q[0] / 10, z: q[1] / 10, yaw: q[2] / 100, n: q[3], id: q[0] + ':' + q[1] }),
    beside = (s, off, ahead = 0) => ({
      x: s.x + Math.cos(s.yaw) * off + Math.sin(s.yaw) * ahead,
      z: s.z - Math.sin(s.yaw) * off + Math.cos(s.yaw) * ahead,
      yaw: s.yaw,
    }),
    block = (o, r) => solid(o.x - r, o.z - r, o.x + r, o.z + r),
    // none of a row may stand on the stairs down to the metro
    free = (s) => {
      for (let i = 0; i < s.n; i++) {
        const o = beside(s, (i - s.n / 2) * 0.75);
        if (W.blocked(o.x, o.z)) return false;
      }
      return true;
    };
  // every station and bay has something to take; a rack without a bicycle stands there but is not on the map
  const row = (k, s, gap, spots, filled) => {
    const r = { k, ...s, gap, spots };
    if (!filled && k !== 'own') restock(r);
    if (filled || k !== 'own') rows.push(r);
  };
  if (DOCKS)
    for (const s of d.stands.map(at).filter(free)) {
      const spots = [];
      let filled = 0;
      for (let i = 0; i < s.n; i++) {
        const o = beside(s, (i - s.n / 2) * 0.7);
        put(grid, { k: 'dock', ...o });
        block(beside(o, 0.17, 0.5), 0.1);
        const slot = put(slots, { ...o, bike: null });
        spots.push({ k: 'city', ride: true, slot, turn: true, ...o });
        if (hash(s.id + i) < 0.68 && ++filled) slot.bike = put(grid, { ...spots[i] });
      }
      row('city', s, 0.7, spots, filled);
      const t = beside(s, (s.n / 2) * 0.7 + 0.45, 0.45);
      put(grid, { k: 'terminal', ...t });
      block(t, 0.28);
    }
  for (const s of d.racks.map(at).filter(free)) {
    if (!RACKS && hash(s.id + 'old') > 0.3) continue;
    const spots = [];
    for (let i = 0; i < s.n; i++) {
      const o = beside(s, (i - (s.n - 1) / 2) * 0.75),
        h = hash(s.id + 'r' + i);
      if (RACKS) put(grid, { k: 'hoop', ...o });
      if (RACKS ? h > 0.42 : i) continue;
      spots.push({
        k: 'own',
        ride: true,
        turn: true,
        c: ((h * 1000) % PAINT.length) | 0,
        lean: 0.09,
        ...beside(o, 0.16, h - 0.2),
      });
      put(grid, { ...spots.at(-1) });
    }
    row('own', s, 0.75, spots, spots.length);
  }
  if (SCOOTERS)
    for (const s of d.bays.map(at).filter(free)) {
      const full = 0.35 + hash(s.id) * 0.5,
        spots = [];
      let filled = 0;
      for (let i = 0; i < s.n; i++) {
        const o = beside(s, (i - (s.n - 1) / 2) * 0.65);
        put(grid, { k: 'bay', ...o });
        const h = hash(s.id + 's' + i);
        spots.push({
          k: 'scooter',
          ride: true,
          turn: true,
          bay: true,
          lean: 0.07,
          ...o,
          yaw: o.yaw + (Math.min(1, h / full) - 0.5) * 0.35,
        });
        if (h < full && ++filled) put(grid, { ...spots[i] });
      }
      row('scooter', s, 0.65, spots, filled);
    }
  /* lines for the other riders: real cycle paths and lanes, else the edge of the street */
  ends = new Map();
  const add = (p, fwd, off, cut0, cut1, more) => {
    const k = fwd ? 0 : p.length - 2;
    put(ends, { x: p[k], z: p[k + 1], line: null, make: () => shift(p, fwd, off, cut0, cut1), ...more });
  };
  if (DOCKS)
    for (const [two, q] of d.lanes) {
      const p = q.map((v) => v / 10);
      add(p, true, two ? 0.7 : 0, 0, 0, { track: true });
      if (two) add(p, false, 0.7, 0, 0, { track: true });
    }
  for (const e of net.edges) {
    if (e.k > 6 || e.len < 25) continue;
    const parkedCars = e.k > 4 && e.w > 6.4,
      off = e.w / 2 - (parkedCars ? 2.5 : 0.55),
      cut = (n) => Math.min(e.len * 0.4, net.nodes[n].w / 2 + 1);
    add(e.p, true, off, cut(e.a), cut(e.b), { gate: e.g[0] });
    if (!e.one) add(e.p, false, off, cut(e.b), cut(e.a), { gate: e.g[1] });
  }
}
/* what can be taken at a row just now */
export function waiting(r, G) {
  const c = Math.cos(r.yaw),
    s = Math.sin(r.yaw),
    list = [];
  if (r.k !== 'scooter' || !G.winter)
    each(grid, r.x, r.z, r.n * r.gap, (o) => {
      const dx = o.x - r.x,
        dz = o.z - r.z;
      if (
        o.ride &&
        o.k === r.k &&
        Math.abs(dx * c - dz * s) < (r.n * r.gap) / 2 + 0.8 &&
        Math.abs(dx * s + dz * c) < 1.5
      )
        list.push(o);
    });
  return list;
}
/* somebody brought one back: for a row the player comes to and finds empty */
export function restock(r) {
  const o = { ...r.spots[r.spots.length >> 1] };
  if (o.slot) o.slot.bike = o;
  put(grid, o);
  dirty = true;
}
const lineOf = (o) => (o.line ||= Object.assign(o.make(), { gate: o.gate ?? -1, track: !!o.track }));

function many(geo, n, shadow, colours) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.castShadow = shadow;
  m.receiveShadow = true;
  m.visible = false;
  m.count = 0;
  for (const [k, s] of colours) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s).fill(1), s);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(k, a);
  }
  world.add(m);
  return m;
}
const RIDER = [
  ['iCloth', 4],
  ['iLeg', 3],
  ['iSkin', 3],
  ['iFrame', 3],
];
/* call once, after the streets exist */
export async function buildBikes(parent, isTouch) {
  world = parent;
  touch = isTouch;
  let d;
  try {
    const r = await fetch('data/bikes.json');
    if (!r.ok) throw new Error(r.status);
    d = await r.json();
  } catch (e) {
    return console.warn('No bicycles today', e); // the rest of the city works without them
  }
  setOut(d);
  mat = material();
  const k = touch ? 0.6 : 1,
    N = (n) => Math.round(n * k);
  pool.own = many(parked('own'), N(44), true, [['iFrame', 3]]);
  if (DOCKS) {
    pool.city = many(parked('city'), N(36), true, []);
    pool.dock = many(dock(), N(60), true, []);
    pool.terminal = many(terminal(), 6, true, []);
  }
  if (SCOOTERS) {
    pool.scooter = many(parked('scooter'), N(50), true, []);
    pool.bay = many(bay(), N(60), false, []);
  }
  if (RACKS) pool.hoop = many(hoop(), N(70), true, []);
  const n = YEAR < 2010 ? 3 : touch ? 6 : 9;
  for (let i = 0; i < n; i++) {
    const h = (s) => hash('rider' + i + s),
      kind = SCOOTERS && i % 5 < 2 ? 'scooter' : DOCKS && i % 5 === 2 ? 'city' : 'own';
    riders.push({
      i,
      kind,
      x: 1e6,
      z: 1e6,
      y: 0,
      v: 0,
      yaw: 0,
      lean: 0,
      ph: h('p') * 6,
      line: null,
      vm: (kind === 'scooter' ? 4.6 : 3.7) + h('v') * 1.6,
      paint: [CLOTH[(h('c') * CLOTH.length) | 0], ['#2d3440', '#3f3a35', '#23272b', '#4a5a70'][(h('l') * 4) | 0]],
      skin: SKIN[(h('s') * SKIN.length) | 0],
      frame: PAINT[(h('f') * PAINT.length) | 0],
      seed: (h('r') * 1e9) | 0,
    });
  }
  for (const kind of new Set(riders.map((r) => r.kind)))
    crew[kind] = many(ridden(kind), riders.filter((r) => r.kind === kind).length, true, RIDER);
  glow = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffe2a4,
    map: canvasTex(
      64,
      64,
      (g) => {
        const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        for (const [t, c] of [
          [0, '#bbb'],
          [0.5, '#444'],
          [1, '#000'],
        ])
          q.addColorStop(t, c);
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 64);
      },
      false,
    ),
  });
  // a small pool of lamplight on the ground in front of every rider at night
  beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 5).rotateX(-Math.PI / 2).rotateY(Math.PI), glow, n + 1);
  beams.frustumCulled = false;
  beams.visible = false;
  world.add(beams);
}

/* ---------- what stands near the player ---------- */
const near = {};
/* flat things lie on the slope; the rest stands upright, nose along it */
function lay(o, flat) {
  const x = o.x,
    z = o.z;
  if (flat) {
    _v.set(H(x - 0.5, z) - H(x + 0.5, z), 1, H(x, z - 0.5) - H(x, z + 0.5)).normalize();
    _q.setFromUnitVectors(_up, _v).multiply(_r.setFromAxisAngle(_up, o.yaw));
  } else _q.setFromEuler(_e.set(-Math.atan(grade(x, z, o.yaw, 0.5)), o.yaw, o.lean || 0));
  return _m.compose(_v.set(x, H(x, z) + groundAt(x, z) + (o.slot ? 0.05 : 0), z), _q, _s);
}
function refresh(x, z, G) {
  const R = touch ? 85 : 125;
  for (const k in pool) (near[k] ||= []).length = 0;
  each(grid, x, z, R, (o) => {
    if (o.bay && G.winter) return; // rental scooters are put away for the winter
    o.d = (o.x - x) ** 2 + (o.z - z) ** 2;
    if (o.d < R * R) near[o.k]?.push(o);
  });
  for (const k in pool) {
    const m = pool[k],
      a = near[k].sort((p, q) => p.d - q.d);
    m.count = Math.min(a.length, m.instanceMatrix.count);
    m.visible = m.count > 0;
    const f = m.geometry.attributes.iFrame;
    for (let i = 0; i < m.count; i++) {
      m.setMatrixAt(i, lay(a[i], k === 'dock' || k === 'bay' || k === 'terminal'));
      if (f) {
        _c.set(PAINT[a[i].c || 0]);
        f.setXYZ(i, _c.r, _c.g, _c.b);
      }
    }
    m.instanceMatrix.needsUpdate = true;
    if (f) f.needsUpdate = true;
  }
}
/* the bicycle or scooter within reach, if any */
export function reach(G) {
  if (!mat || G.p.top || G.p.y > 1.2) return null;
  let best = null,
    m = 1.9 ** 2;
  each(grid, G.p.x, G.p.z, 2, (o) => {
    if (!o.ride || (o.bay && G.winter)) return;
    const dx = o.x - G.p.x,
      dz = o.z - G.p.z,
      d = dx * dx + dz * dz - (dx * Math.sin(G.p.yaw) + dz * Math.cos(G.p.yaw)) * 0.5; // what you look at wins
    if (d < m) {
      m = d;
      best = o;
    }
  });
  return best;
}
export const offer = (o) =>
  o.k === 'scooter' ? 'Take the scooter' : o.k === 'city' ? 'Take the city bicycle' : 'Borrow the bicycle';

/* ---------- the player's ride ---------- */
function model(kind, c) {
  const k = kind === 'own' ? kind + c : kind;
  let o = own.get(k);
  if (!o) {
    const f = mine(kind, PAINT[c || 0]);
    o = { g: new THREE.Group(), front: new THREE.Mesh(f.front, mat) };
    o.g.rotation.order = 'YXZ';
    o.g.add(new THREE.Mesh(f.body, mat), o.front);
    // both sleeves in two draws: four lengths, and six round ends for wrists, elbows and shoulders
    o.arms = [1, -1].map((x) => ({ x, wrist: wrist(kind, x) }));
    o.limbs = new THREE.InstancedMesh(f.limb, mat, 4);
    o.joints = new THREE.InstancedMesh(f.joint, mat, 6);
    o.limbs.frustumCulled = o.joints.frustumCulled = false;
    o.g.add(o.limbs, o.joints);
    for (const m of o.g.children) m.receiveShadow = m.castShadow = true;
    if (!myLegs[kind]) {
      const l = (myLegs[kind] = many(f.legs, 1, true, RIDER));
      l.count = 1;
      _c.set('#3a4557');
      l.geometry.attributes.iLeg.setXYZ(0, _c.r, _c.g, _c.b);
    }
    o.g.visible = false;
    world.add(o.g);
    own.set(k, o);
  }
  return o;
}
export function take(o, G) {
  const p = G.p,
    list = grid.get(key(o.x, o.z));
  list.splice(list.indexOf(o), 1);
  if (o.slot) o.slot.bike = null;
  dirty = true;
  let x = o.x,
    z = o.z,
    yaw = o.yaw;
  if (o.turn) {
    // backed out of the rack and turned round, ready to go
    x -= Math.sin(yaw) * 1.5;
    z -= Math.cos(yaw) * 1.5;
    yaw += Math.PI;
  }
  const look = turnTo(yaw, p.yaw);
  G.bike = {
    kind: o.k,
    c: o.c,
    K: KIND[o.k],
    m: model(o.k, o.c),
    head: yaw,
    v: 0,
    steer: 0,
    lean: 0,
    rate: 0,
    y: p.y,
    pitchB: 0,
    off: 0,
    offV: 0,
    ph: 0,
    hf: KERB,
    ring: -9,
    yaw: look,
    swing: look, // still to turn, from how you stood to straight ahead
    swung: 0,
    pitch: -0.2,
    ease: 0.7,
    eye: [p.x, H(p.x, p.z) + p.y + 1.68, p.z],
  };
  Object.assign(p, { x, z, mx: 0, mz: 0, vy: 0 });
  pushOut(p, 0.4);
  G.bike.hf = G.bike.hr = groundAt(p.x, p.z, p.y);
}
/* puts it down where it is; with `step`, the player steps off beside it */
export function leave(G, step = true) {
  const b = G.bike,
    p = G.p;
  if (!b) return null;
  G.bike = null;
  b.m.g.visible = false;
  myLegs[b.kind].visible = false;
  let o = { k: b.kind, c: b.c, ride: true, x: p.x, z: p.z, yaw: b.head, lean: 0.09 },
    docked = false;
  if (b.kind === 'city') {
    // close to a free place in a docking station it goes back in
    let m = 2.6,
      s = null;
    each(slots, p.x, p.z, 3, (q) => {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (!q.bike && d < m) {
        m = d;
        s = q;
      }
    });
    if (s) {
      o = { k: 'city', ride: true, turn: true, slot: s, x: s.x, z: s.z, yaw: s.yaw };
      s.bike = o;
      docked = true;
    }
  }
  put(grid, o);
  dirty = true;
  if (step) {
    const x = p.x,
      z = p.z;
    for (const s of [1, -1, 0]) {
      // off to the left, unless there is a wall
      p.x = x + Math.cos(b.head) * 0.75 * s;
      p.z = z - Math.sin(b.head) * 0.75 * s;
      const a = p.x,
        c = p.z;
      pushOut(p, 0.38);
      if (Math.hypot(p.x - a, p.z - c) < 0.25) break;
    }
    p.y = groundAt(p.x, p.z, p.y);
    p.yaw = b.head + b.yaw;
    p.pitch = 0;
    Object.assign(p, { mx: 0, mz: 0, vy: 0, air: 0 });
  }
  return docked ? 'docked' : 'left';
}
export function ring(G) {
  G.bike.ring = G.time;
  G.sound('ring', G.p);
}
/* for photo mode, which may look at the bicycle from beside it: arms and legs without a body would show */
export const hands = (G, on) => {
  const { m, kind } = G.bike;
  m.limbs.visible = m.joints.visible = myLegs[kind].visible = on;
};
/* a metre of sleeve laid from one point to another, and a round end */
function span(m, i, a, b) {
  _d.subVectors(b, a);
  const l = _d.length();
  _r.setFromUnitVectors(_up, _d.divideScalar(l));
  m.setMatrixAt(i, _m.compose(a, _r, _d.set(1, l, 1)));
}
const knob = (m, i, p) => m.setMatrixAt(i, _m.makeTranslation(p.x, p.y, p.z));
/* fork, wheel and bars turn about the head tube; the arms follow the grips from shoulders that stay behind the eyes */
function turnBars(m, kind, angle) {
  const [y, z, s] = STEER[kind],
    q = m.front.quaternion.setFromAxisAngle(_axis.set(0, 1, s).normalize(), angle),
    ez = KIND[kind].eye[1];
  m.front.position.set(0, y, z).applyQuaternion(q).negate();
  m.front.position.y += y;
  m.front.position.z += z;
  m.arms.forEach((a, i) => {
    _w.fromArray(a.wrist).applyQuaternion(q).add(m.front.position);
    // the shoulder gives a little with a reaching arm, never so far that its end comes into the picture
    _sh.set(a.x * 0.27, 1.32, Math.min(ez - 0.08, ez - 0.22 + (_w.z - a.wrist[2]) * 0.5));
    _el.lerpVectors(_w, _sh, 0.45);
    _el.x += a.x * 0.035;
    _el.y -= 0.04;
    span(m.limbs, i * 2, _w, _el);
    span(m.limbs, i * 2 + 1, _el, _sh);
    knob(m.joints, i * 3, _w);
    knob(m.joints, i * 3 + 1, _el);
    knob(m.joints, i * 3 + 2, _sh);
  });
  m.limbs.instanceMatrix.needsUpdate = m.joints.instanceMatrix.needsUpdate = true;
}
/* where the floor is too high for a wheel, or there is water, or the map ends */
const barred = (x, z, h) => (on('water', x, z) && !on('road', x, z)) || groundAt(x, z, h) - h > 0.32;

export function ride(dt, G, cam, free) {
  const b = G.bike,
    K = b.K,
    p = G.p,
    I = G.input,
    gas = b.stop ? 0 : clamp(I.y, 0, 1),
    brake = b.stop || I.brake || I.y < -0.15,
    up = grade(p.x, p.z, b.head, 1);
  /* speed: legs or motor against rolling, air and the hill */
  if (b.v >= 0 && !(brake && b.v < 0.05)) {
    const sprint = I.run && b.kind !== 'scooter' ? 1.7 : 1,
      top = K.top * (sprint > 1 ? 1.12 : 1);
    let a = -(0.06 + 0.0065 * b.v * b.v) - 9.81 * up * (b.v > 0.05 || gas ? 1 : 0);
    if (gas) {
      a += b.v < top ? Math.min(K.pull, (K.push * sprint) / Math.max(b.v, 0.5)) * gas : 0;
      if (b.v < 1.2) a = Math.max(a, 1.1 * gas); // walked up what is too steep to ride
    }
    if (b.kind === 'scooter' && b.v > K.top) a = Math.min(a, -1.2); // the motor holds it back downhill
    if (brake) a -= 4.6;
    b.v = Math.max(0, b.v + a * dt);
    if (brake && b.v < 0.12) b.v = 0;
  } else b.v = I.y < -0.15 && !b.stop ? Math.max(-0.9, b.v - 2 * dt) : Math.min(0, b.v + 4 * dt); // feet down, backwards
  /* steering: a tight turn at walking pace, a wide one at speed */
  b.steer = lerp(b.steer, b.stop ? 0 : I.x, 1 - Math.exp(-dt * 6));
  const s = Math.abs(b.v),
    most = s < 0.7 ? 1.1 : Math.min(1.9, 3.3 / s),
    rate = b.steer * most * (b.v < -0.05 ? -1 : 1);
  b.rate = rate;
  b.head -= rate * dt;
  b.lean = lerp(b.lean, Math.atan((s * rate) / 9.81), 1 - Math.exp(-dt * 7));
  /* moving, a hand's breadth at a time, with a circle round the rider and one round the front wheel */
  const n = Math.max(1, Math.ceil((s * dt) / 0.15));
  let hit = 0;
  for (let i = 0; i < n; i++) {
    const fx = Math.sin(b.head),
      fz = Math.cos(b.head),
      x0 = p.x,
      z0 = p.z;
    p.x += (fx * b.v * dt) / n;
    p.z += (fz * b.v * dt) / n;
    const w = Math.sign(b.v || 1) * 0.72;
    if (barred(p.x + fx * w, p.z + fz * w, b.hf)) {
      p.x = x0;
      p.z = z0;
      hit = 1;
      break;
    }
    _l.x = p.x + fx * 0.6;
    _l.z = p.z + fz * 0.6;
    const ax = _l.x,
      az = _l.z;
    if (pushOut(_l, 0.28)) {
      const dx = _l.x - ax,
        dz = _l.z - az,
        l = Math.hypot(dx, dz) || 1,
        front = -(dx * fx + dz * fz) / l;
      p.x += dx;
      p.z += dz;
      if (front > 0.6) hit = Math.max(hit, front);
      else if (b.v > 0.3) b.head += Math.sign(dx * fz - dz * fx) * (0.25 + front) * dt * 1.6; // slides along the wall
    }
    pushOut(p, 0.36);
    if (hit) break;
  }
  if (hold(p, map)) hit = 1;
  if (bump(p)) hit = 1;
  if (hit && s > 0.4) {
    if (s > 2) G.sound('thud', p);
    b.offV += Math.min(1, s / 5) * 0.6;
    b.v *= -0.12;
  }
  /* the two wheels climb kerbs one after the other */
  const fx = Math.sin(b.head),
    fz = Math.cos(b.head),
    hf = groundAt(p.x + fx * WB, p.z + fz * WB, b.hf),
    hr = groundAt(p.x - fx * WB, p.z - fz * WB, b.hr);
  for (const d of [hf - b.hf, hr - b.hr])
    if (Math.abs(d) > 0.05 && s > 0.8) {
      b.offV += clamp(d, -0.2, 0.2) * Math.min(5, 1.5 + s * 0.7);
      if (d > 0) b.v *= 0.93;
      if (s > 2) G.sound('kerb', p);
    }
  b.hf = hf;
  b.hr = hr;
  const k = 1 - Math.exp(-dt * 16);
  b.y = lerp(b.y, (hf + hr) / 2, k);
  b.pitchB = lerp(b.pitchB, Math.atan(up + (hf - hr) / (2 * WB)), k);
  b.offV += (-160 * b.off - 13 * b.offV) * dt;
  b.off = clamp(b.off + b.offV * dt, -0.09, 0.09);
  if (gas && b.v > 0.2) b.ph += Math.min(b.v, 6.5) * dt * 1.45;
  p.y = b.y;

  /* the bicycle under you */
  const g = b.m.g,
    y = H(p.x, p.z) + b.y;
  g.visible = true;
  g.position.set(p.x, y, p.z);
  g.rotation.set(-b.pitchB, b.head, b.lean);
  turnBars(b.m, b.kind, clamp(-(rate * 1.05) / Math.max(s, 1.6), -0.6, 0.6) - b.steer * 0.05);
  const legs = myLegs[b.kind],
    a = legs.geometry.attributes.iCloth;
  g.updateMatrix();
  legs.visible = true;
  legs.setMatrixAt(0, g.matrix);
  legs.instanceMatrix.needsUpdate = true;
  a.setW(0, b.ph);
  a.needsUpdate = true;

  /* eyes: they lean with it, but less */
  if (b.swung < 1) {
    // just taken: the view comes round to the handlebar by itself, even standing still or with a finger on the screen
    const e = (t) => t * t * (3 - 2 * t),
      was = e(b.swung);
    b.swung = Math.min(1, b.swung + dt / 0.9);
    b.yaw -= b.swing * (e(b.swung) - was);
  } else if (free) b.yaw *= Math.exp(-dt * 2.2 * Math.min(1, s / 1.5));
  b.ease = Math.max(0, b.ease - dt);
  const [ey, ez] = K.eye,
    sway = Math.sin(b.ph) * 0.012 * (gas && b.kind !== 'scooter' ? 1 : 0),
    lx = -Math.sin(b.lean) * ey * 0.8 + sway,
    tx = p.x + fx * ez + fz * lx,
    tz = p.z + fz * ez - fx * lx,
    ty =
      y + ey * Math.cos(b.lean) + ez * Math.sin(b.pitchB) + b.off + Math.sin(G.time * 31) * 0.0012 * Math.min(1, s / 4);
  const q = b.ease > 0 ? 1 - Math.exp(-dt * 9) : 1;
  b.eye[0] = lerp(b.eye[0], tx, q);
  b.eye[1] = lerp(b.eye[1], ty, q);
  b.eye[2] = lerp(b.eye[2], tz, q);
  cam.position.set(b.eye[0], b.eye[1], b.eye[2]);
  const c = Math.cos(b.yaw);
  cam.rotation.set(b.pitch + Math.atan(up) * c * 0.8, b.head + b.yaw + Math.PI, -b.lean * 0.5 * c);
  p.yaw = b.head + b.yaw;
  p.mx = fx * b.v;
  p.mz = fz * b.v;

  /* a driver stuck behind you loses patience */
  if (G.time - (b.honk ?? -9) > 7)
    for (const o of cars) {
      const dx = p.x - o.x,
        dz = p.z - o.z,
        f = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw);
      if (
        o.on &&
        f > 2 &&
        f < 9 &&
        Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)) < 1.4 &&
        o.v < 1.5 &&
        o.still > 1
      ) {
        b.honk = G.time;
        G.sound('horn', o);
        break;
      }
    }
  if (b.stop && s < 0.15) return 'off';
}
const WB = 0.53;
/* cars and vehicles are solid; true if one stopped you */
function bump(p) {
  let hit = false;
  for (const c of cars) {
    if (Math.abs(c.x - p.x) > 4 || Math.abs(c.z - p.z) > 4) continue;
    const k = Math.cos(c.yaw),
      q = Math.sin(c.yaw),
      u = (p.x - c.x) * k - (p.z - c.z) * q,
      w = (p.x - c.x) * q + (p.z - c.z) * k,
      hx = 1.15,
      hz = 2.6;
    if (Math.abs(u) >= hx || Math.abs(w) >= hz) continue;
    if (hx - Math.abs(u) < hz - Math.abs(w)) {
      const m = Math.sign(u || 1) * hx - u;
      p.x += k * m;
      p.z -= q * m;
    } else {
      const m = Math.sign(w || 1) * hz - w;
      p.x += q * m;
      p.z += k * m;
      hit = true;
    }
  }
  for (const v of fleet) {
    const [a, b] = v.toLocal(p.x, p.z),
      hx = 1.7,
      hz = v.S.L / 2 + 0.7;
    if (Math.abs(a) >= hx || Math.abs(b) >= hz) continue;
    const side = hx - Math.abs(a) < hz - Math.abs(b),
      q = side ? v.local(Math.sign(a || 1) * hx, b) : v.local(a, Math.sign(b) * hz);
    p.x = q.x;
    p.z = q.z;
    if (!side) hit = true;
  }
  return hit;
}

/* ---------- the other riders ---------- */
const roll = (r) => (r.seed = (Math.imul(r.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function start(r, G, first) {
  const p = G.p,
    list = [];
  each(ends, p.x, p.z, 170, (o) => list.push(o));
  const tracks = list.filter((o) => o.track);
  for (let t = 0; t < 16 && list.length; t++) {
    const from = tracks.length && roll(r) < 0.65 ? tracks : list,
      l = lineOf(from[(roll(r) * from.length) | 0]),
      s = roll(r) * l.len,
      q = point(l, s),
      d = Math.hypot(q[0] - p.x, q[1] - p.z);
    if (d > 165 || d < (first ? 14 : 75)) continue;
    if (riders.some((o) => o !== r && o.line && Math.hypot(o.x - q[0], o.z - q[1]) < 12)) continue;
    Object.assign(r, { line: l, s, x: q[0], z: q[1], yaw: q[2], v: r.vm * 0.7, lean: 0, wait: 0, side: 0 });
    r.y = groundAt(r.x, r.z);
    return;
  }
  r.line = null;
}
/* the best line to go on with where this one ends */
function onward(r) {
  let best = null,
    m = 1e9;
  const e = r.line;
  each(ends, r.x, r.z, 32, (o) => {
    const dx = o.x - r.x,
      dz = o.z - r.z,
      d = Math.hypot(dx, dz);
    if (d > 32) return;
    const l = lineOf(o);
    if (l === e || l.len < 8) return;
    const q = l.p[0],
      t = Math.abs(turnTo(r.yaw, point(l, 0.5)[2])),
      way = Math.hypot(q[0] - r.x, q[1] - r.z),
      off = way > 4 ? Math.abs(turnTo(r.yaw, Math.atan2(q[0] - r.x, q[1] - r.z))) : 0,
      cost = way + t * 9 + off * 9 + (o.track ? 0 : 7) + roll(r) * 14;
    if (t > 2.3 && way > 9) return;
    if (cost < m) {
      m = cost;
      best = l;
    }
  });
  return best;
}
function rideOn(r, dt, G) {
  const p = G.p;
  if (!r.line || Math.hypot(r.x - p.x, r.z - p.z) > 185) start(r, G, !r.ready);
  r.ready = true;
  if (!r.line) return;
  let q = point(r.line, r.s),
    d = Math.hypot(q[0] - r.x, q[1] - r.z);
  for (let i = 0; i < 12 && d < 2.6 && r.s < r.line.len; i++) {
    r.s += 0.3;
    q = point(r.line, r.s);
    d = Math.hypot(q[0] - r.x, q[1] - r.z);
  }
  const sx = Math.sin(r.yaw),
    cz = Math.cos(r.yaw),
    me = !G.ride && !G.gon && !p.top;
  let lim = r.vm,
    side = 0;
  if (r.s >= r.line.len && d < 3) {
    if (r.line.gate >= 0 && !signalGreen(G.time, r.line.gate === 0)) lim = Math.max(0, d - 0.8) * 1.5;
    else {
      const l = onward(r);
      if (!l) return void (r.line = d < 1.5 ? null : r.line);
      r.line = l;
      r.s = 0;
      q = l.p[0];
    }
  }
  const ahead = (x, z, w, far) => {
    const f = (x - r.x) * sx + (z - r.z) * cz,
      l = (x - r.x) * cz - (z - r.z) * sx;
    return f > 0 && f < far && Math.abs(l) < w ? [f, l] : null;
  };
  if (me) {
    const a = ahead(p.x, p.z, 1.2, 9); // rides round you, on the freer side
    if (a) {
      side = a[1] > 0 ? 1.3 : -1.3;
      if (a[0] < 6 && G.time - (r.bell || -9) > 8) {
        r.bell = G.time;
        G.sound('ring', r);
      }
      if (a[0] < 1.6) lim = Math.min(lim, 1);
    }
  }
  for (const c of cars)
    if (c.v > 1 && Math.abs(c.x - r.x) + Math.abs(c.z - r.z) < 16) {
      const a = ahead(c.x, c.z, 1.6, 3 + r.v * 1.3);
      if (a) lim = Math.min(lim, Math.cos(c.yaw - r.yaw) > 0.7 ? Math.max(0, c.v - 0.5) : 0);
    }
  for (const o of riders)
    if (o !== r && o.line && Math.cos(o.yaw - r.yaw) > 0) {
      const a = ahead(o.x, o.z, 0.7, 4);
      if (a) lim = Math.min(lim, Math.max(0.8, o.v - 0.4));
    }
  for (const v of fleet) {
    if (Math.abs(v.x - r.x) + Math.abs(v.z - r.z) > 30) continue;
    const [a, b] = v.toLocal(r.x, r.z);
    if (Math.abs(a) < 1.75 && Math.abs(b) < v.S.L / 2 + 0.6) {
      const o = v.local(Math.sign(a || -1) * 1.75, b); // squeezes in at the kerb while it passes
      r.x = o.x;
      r.z = o.z;
    }
  }
  r.side = lerp(r.side, side, 1 - Math.exp(-dt * 3));
  const tx = q[0] - cz * r.side - r.x,
    tz = q[1] + sx * r.side - r.z,
    err = turnTo(r.yaw, Math.atan2(tx, tz));
  lim *= 1 - 0.6 * Math.min(1, Math.abs(err));
  r.v = r.v < lim ? Math.min(lim, r.v + 1.3 * dt) : Math.max(lim, r.v - 3.5 * dt);
  const rate = clamp(err * 3, -1.8, 1.8) * Math.min(1, r.v / 1.2 + 0.1);
  r.yaw += rate * dt;
  r.lean = lerp(r.lean, -Math.atan((r.v * rate) / 9.81), 1 - Math.exp(-dt * 6));
  r.x += Math.sin(r.yaw) * r.v * dt;
  r.z += Math.cos(r.yaw) * r.v * dt;
  r.wait = r.v < 0.2 ? r.wait + dt : 0;
  if (r.wait > 40) r.line = null;
  if (pushOut(r, 0.3) && (r.stuck = (r.stuck || 0) + dt) > 2.5) {
    r.stuck = 0;
    r.line = null;
  }
  r.y = lerp(r.y, groundAt(r.x, r.z), 1 - Math.exp(-dt * 14));
  r.ph += r.v * dt * 1.45;
  r.t = G.time;
}
/* walkers step out of the way of whoever rides at them; the bell gives them more warning */
function makeWay(r, v, yaw, warn, dt) {
  const sx = Math.sin(yaw),
    cz = Math.cos(yaw),
    far = 1.5 + v * (warn ? 2.2 : 1.1);
  for (const q of peds) {
    if (!q.on || q.mode === 'seat' || q.mode === 'ride') continue;
    const dx = q.x - r.x,
      dz = q.z - r.z;
    if (Math.abs(dx) + Math.abs(dz) > far * 1.5) continue;
    const f = dx * sx + dz * cz,
      l = dx * cz - dz * sx;
    if (f < -0.6 || f > far || Math.abs(l) > 1.05) continue;
    const step = (f < 1.3 ? 3.4 : 2) * dt * (l < 0 ? -1 : 1);
    q.x += cz * step;
    q.z -= sx * step;
  }
}

/* ---------- every step ---------- */
export function stepBikes(dt, G, cam) {
  if (!mat) return;
  const p = G.p,
    night = clamp(VMat.beam.opacity * 2, 0, 1),
    quiet = p.top || !G.started;
  mat.userData.night.value = 0.25 + night;
  glow.opacity = night * 0.55;
  if (G.winter !== refresh.winter) dirty = true;
  refresh.winter = G.winter;
  refresh.t = (refresh.t || 0) - dt;
  if (dirty || refresh.t < 0 || Math.hypot(cam.position.x - ax, cam.position.z - az) > 7) {
    ax = cam.position.x;
    az = cam.position.z;
    refresh.t = 3; // the ground under a place is known only once its chunk has loaded
    dirty = false;
    refresh(ax, az, G);
  }
  const b = G.bike;
  if (b && b.v > 0.8) makeWay(p, b.v, b.head, G.time - b.ring < 2.5, dt);
  for (const k in crew) crew[k].count = 0;
  let nb = 0;
  const lamp = (x, z, yaw) => {
    _q.setFromEuler(_e.set(-Math.atan(grade(x, z, yaw, 1)), yaw, 0));
    const f = 3.1;
    beams.setMatrixAt(
      nb++,
      _m.compose(
        _v.set(
          x + Math.sin(yaw) * f,
          H(x + Math.sin(yaw) * f, z + Math.cos(yaw) * f) + KERB + 0.05,
          z + Math.cos(yaw) * f,
        ),
        _q,
        _s,
      ),
    );
  };
  for (const r of riders) {
    if (quiet || (G.winter && (r.kind === 'scooter' || r.i % 2))) {
      r.line = null;
      r.ready = false;
      continue;
    }
    rideOn(r, dt, G);
    if (!r.line) continue;
    makeWay(r, r.v, r.yaw, false, dt);
    const m = crew[r.kind],
      i = m.count++,
      A = m.geometry.attributes;
    _q.setFromEuler(_e.set(-Math.atan(grade(r.x, r.z, r.yaw, 0.6)), r.yaw, r.lean));
    m.setMatrixAt(i, _m.compose(_v.set(r.x, H(r.x, r.z) + r.y, r.z), _q, _s));
    if (r.slot !== i) {
      r.slot = i;
      m.dress = true;
    }
    if (m.dress) {
      _c.set(r.paint[1]);
      A.iLeg.setXYZ(i, _c.r, _c.g, _c.b);
      _c.set(r.skin);
      A.iSkin.setXYZ(i, _c.r, _c.g, _c.b);
      _c.set(r.frame);
      A.iFrame.setXYZ(i, _c.r, _c.g, _c.b);
      _c.set(r.paint[0]);
      A.iCloth.setXYZ(i, _c.r, _c.g, _c.b);
      A.iLeg.needsUpdate = A.iSkin.needsUpdate = A.iFrame.needsUpdate = true;
    }
    A.iCloth.setW(i, r.ph);
    if (night > 0.05) lamp(r.x, r.z, r.yaw);
  }
  for (const k in crew) {
    const m = crew[k];
    m.dress = false;
    m.visible = m.count > 0;
    if (!m.visible) continue;
    m.instanceMatrix.needsUpdate = true;
    m.geometry.attributes.iCloth.needsUpdate = true;
  }
  if (b && night > 0.05) lamp(p.x, p.z, b.head);
  beams.count = nb;
  beams.visible = nb > 0;
  if (nb) beams.instanceMatrix.needsUpdate = true;
}
/* docking stations on the small map */
export function mapBikes(g, mx, mz) {
  g.fillStyle = KINDS.bike.color;
  each(grid, 0, 0, 5000, (o) => {
    if (o.k === 'terminal') g.fillRect(mx(o.x) - 2.5, mz(o.z) - 2.5, 5, 5);
  });
}
export { riders, grid as standing, slots, rows, KIND, bump };
