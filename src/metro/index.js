/* Almaty Lines - the metro: going down, waiting, riding, coming up somewhere else.
   Underground is a scene of its own, so nothing of the city is drawn there and nothing of the metro above.
   The player's place there is METRO.q (x across, y up, z along the line); G.p.x, G.p.z keep the matching place on the
   map, so the small map and the street name go on working. game.js calls the functions of METRO and nothing else. */
import * as THREE from 'three';
import { canvasTex } from '../city.js';
import { clamp, lerp } from '../math.js';
import { KERB } from '../map.js';
import { YEAR } from '../era.js';
import {
  ALL,
  HALF,
  LINE,
  OPEN,
  TAIL,
  arrivals,
  buildLine,
  half,
  minutes,
  real,
  track,
  trainAt,
  trackX,
} from './line.js';
import { LOOKS } from './looks.js';
import { buildStation } from './station.js';
import { mats, sweep } from './kit.js';
import { Crowd } from './people.js';
import { Batch } from '../city.js';
import { DOORS, HW, LEN, Train, WALLS, freeSeat, setLed } from './train.js';
import { REPLACED, WAYS, before, buildWays, local, nearWay, plantWays, stairWalk } from './street.js';

const EYE = 1.66,
  R = 0.28;
let K, // what game.js lends: { G, cam, renderer, input, toast, settle, applyLight, streetName }
  under,
  sky,
  clock,
  crowd,
  drawn = [],
  busy = false, // fading
  veil,
  bob = 0,
  peopled = null,
  hum = 0;
const built = new Map(),
  looks = {},
  states = [],
  q = { x: 0, y: 0, z: 0, mx: 0, mz: 0 };
const o1 = {},
  o2 = {};
const name = (st) => st.n.en;
const lookOf = (st) => (looks[name(st)] ||= LOOKS[name(st)]());

function makeUnder() {
  under = new THREE.Scene();
  under.background = new THREE.Color(0x060605);
  under.fog = new THREE.Fog(0x0b0a09, 130, 420);
  under.add(new THREE.HemisphereLight(0xffffff, 0xd6cec2, 2.7));
  const d = new THREE.DirectionalLight(0xfff4e2, 0.8);
  d.position.set(0.35, 1, 0.22);
  under.add(d);
  sky = new THREE.MeshBasicMaterial({ color: 0xcfe2f0 });
  clock = new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, () => {}, false), vertexColors: true });
  // the running tunnels, one piece from end to end
  const B = new Batch(false),
    S = LINE.stations;
  for (const dir of [1, -1]) {
    // they stop just short of the end walls of the stations, so their rims do not flicker through
    const cuts = [-TAIL - 90, ...S.flatMap((s) => [s.s - HALF - 0.06, s.s + HALF + 0.06]), LINE.len + TAIL + 90];
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i],
        b = cuts[i + 1],
        n = Math.ceil((b - a) / 60);
      for (let j = 0; j < n; j++) {
        const z0 = a + ((b - a) * j) / n,
          z1 = a + ((b - a) * (j + 1)) / n,
          x = trackX(dir, (z0 + z1) / 2),
          ring = [];
        for (let k = 0; k <= 12; k++) {
          const t = (k / 12) * Math.PI * 2 - Math.PI / 2;
          ring.push([x + Math.cos(t) * 2.5, 0.72 + Math.sin(t) * 2.5]);
        }
        sweep(B, 'tube', ring, z0, z1, { inside: [x, 0.72], us: 12, vs: 15.7 });
      }
    }
    // sleepers and rails, the third rail under its yellow cover on the side away from the platform
    const zs = [-TAIL - 90];
    for (let z = -TAIL - 90; z < LINE.len + TAIL + 90; z += 60) zs.push(z + 60);
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [zs[i], zs[i + 1]],
        x = trackX(dir, a),
        X = trackX(dir, b),
        strip = (m, l, w, y, c, uv) =>
          B.quad(m, [x + l - w, y, a], [x + l + w, y, a], [X + l + w, y, b], [X + l - w, y, b], [0, 1, 0], c, uv);
      strip('bed', 0, 1.9, -1.1, '#fff', [0, a / 0.6, 1, a / 0.6, 1, b / 0.6, 0, b / 0.6]);
      for (const l of [-0.76, 0.76]) {
        strip('plain', l, 0.035, -0.94, '#c9cdd1');
        for (const e of [-1, 1])
          B.quad(
            'plain',
            [x + l + e * 0.05, -1.1, a],
            [X + l + e * 0.05, -1.1, b],
            [X + l + e * 0.035, -0.94, b],
            [x + l + e * 0.035, -0.94, a],
            [e, 0, 0],
            '#5b4a3c',
          );
      }
      const l = -dir * 1.5;
      strip('plain', l, 0.11, -0.72, '#d9c32a');
      for (const e of [-1, 1])
        B.quad(
          'plain',
          [x + l + e * 0.11, -0.9, a],
          [X + l + e * 0.11, -0.9, b],
          [X + l + e * 0.11, -0.72, b],
          [x + l + e * 0.11, -0.72, a],
          [e, 0, 0],
          '#b7a41d',
        );
    }
  }
  const g = new THREE.Group();
  B.build(mats(), g, { shadow: false });
  under.add(g);
  drawn = [0, 1, 2].map(() => new Train(under, (d) => LINE.ends[d].name.kk));
  crowd = new Crowd(under);
}
/* the station the player is at or comes to; only the last two are kept */
function station(k) {
  let b = built.get(k);
  if (!b) {
    if (built.size > 1) {
      const far = [...built.keys()].sort((a, c) => Math.abs(c - k) - Math.abs(a - k))[0];
      const old = built.get(far);
      under.remove(old.g);
      old.dispose();
      built.delete(far);
    }
    const st = LINE.stations[k];
    b = buildStation(st, lookOf(st), sky, clock);
    built.set(k, b);
    under.add(b.g);
  }
  return b;
}
const at = () => built.get(METRO.k);

/* ---------- on foot ---------- */
/* height of the floor under a point of station b, near height y; null where nobody can stand */
function floorAt(b, x, z, y) {
  let best = null,
    m = 0.75;
  b.belt = 0;
  for (const r of b.walk) {
    if (x < r[0] || x > r[2] || z < r[1] || z > r[3]) continue;
    const h = r[4] + ((r[5] - r[4]) * (z - r[1])) / (r[3] - r[1] || 1),
      d = Math.abs(h - y);
    if (d < m) {
      m = d;
      best = h;
      b.belt = r[6] || 0;
    }
  }
  return best;
}
function walkUnder(dt) {
  const { G, input: I } = K,
    p = G.p,
    b = at(),
    s = b.st.s,
    sp = I.run ? 6 : 3.2,
    fx = Math.sin(p.yaw),
    fz = Math.cos(p.yaw);
  let mx = fx * I.y - fz * I.x,
    mz = fz * I.y + fx * I.x;
  const l = Math.hypot(mx, mz);
  if (l > 1) {
    mx /= l;
    mz /= l;
  }
  const e = Math.min(1, dt * 10);
  q.mx = lerp(q.mx, mx * sp, e);
  q.mz = lerp(q.mz, mz * sp, e);
  p.mx = q.mx; // for the sound of the steps
  p.mz = q.mz;
  floorAt(b, q.x, q.z - s, q.y);
  const carry = b.belt,
    n = Math.max(1, Math.ceil((Math.hypot(q.mx, Math.abs(q.mz) + Math.abs(carry)) * dt) / 0.12));
  for (let i = 0; i < n; i++) {
    const tryTo = (x, z) => {
      const h = floorAt(b, x, z - s, q.y);
      if (h === null) return false;
      q.x = x;
      q.z = z;
      q.y = h;
      return true;
    };
    const dx = (q.mx * dt) / n,
      dz = ((q.mz + carry) * dt) / n;
    if (!tryTo(q.x + dx, q.z + dz)) {
      const a = tryTo(q.x + dx, q.z),
        c = tryTo(q.x, q.z + dz);
      // slide off the corner of a pier instead of sticking to it
      if (!a && !c) q.mx *= 0.5;
    }
    for (const w of b.blocks) {
      const X = clamp(q.x, w[0], w[2]),
        Z = clamp(q.z - s, w[1], w[3]),
        ux = q.x - X,
        uz = q.z - s - Z,
        d = Math.hypot(ux, uz);
      if (d >= R || d < 1e-6) continue;
      tryTo(X + (ux / d) * R, s + Z + (uz / d) * R);
    }
  }
  // through the open doors of a train
  const side = Math.sign(q.x),
    t = standing(-side);
  if (t && t.door > 0.6 && Math.abs(q.x) > b.L.hw - 0.42 && q.mx * side > 0.25 && q.y < 0.1) {
    const [lx, lz] = inTrain(t, q.x, q.z);
    if (DOORS.some((d) => Math.abs(d - lz) < 0.6)) return enterTrain(t, lx, lz);
  }
  bob += Math.hypot(q.mx, q.mz) * dt * 1.9;
  K.cam.position.set(q.x, q.y + EYE + Math.abs(Math.sin(bob)) * 0.03 * Math.min(1, Math.hypot(q.mx, q.mz) / 3), q.z);
  K.cam.rotation.set(p.pitch, p.yaw + Math.PI, 0);
  // the gates
  const depth = Math.abs(q.z - s),
    e2 = Math.sign(q.z - s),
    gate = Math.abs(b.exits['z' + e2] || 1e9) + 7.5;
  if (METRO.gate !== undefined && METRO.gate > gate && depth <= gate && YEAR >= 2026)
    K.toast('Ticket gates', 'A ride costs 120 tenge, however far you go.');
  METRO.gate = depth;
  for (const w of b.exits)
    if (Math.abs(q.x - w.x) < 1.5 && Math.sign(w.e) === e2 && (q.z - s - w.out) * w.e > 0 && Math.abs(q.y - w.y) < 0.5)
      return goUp(w);
}

/* ---------- trains ---------- */
const standing = (dir) => states.find((t) => t.stop && t.k === METRO.k && t.dir === dir);
/* scene x, z to the train's own coordinates */
const inTrain = (t, x, z) => [(x - trackX(t.dir, t.z)) * t.dir, (z - t.z) * t.dir];
function enterTrain(t, lx, lz) {
  const m = q.mx * t.dir,
    n = q.mz * t.dir;
  METRO.ride = {
    i: t.i,
    lx: Math.min(lx, 1.6),
    lz,
    mx: m,
    mz: n,
    dir: t.dir,
    step: 0,
    seat: null,
    ease: 0.3,
    eye: [lx, EYE, lz],
    k: t.k,
    stop: true,
  };
  const to = LINE.ends[t.dir].name;
  K.toast(
    `Metro to ${to.en}`,
    K.touch ? 'Walk through the train with the stick, or sit down.' : 'Walk through the train, C to sit.',
  );
  K.G.rides.metro = 1;
}
function leaveTrain(t) {
  const r = METRO.ride,
    st = LINE.stations[t.k],
    side = -t.dir;
  METRO.ride = null;
  METRO.k = t.k;
  const b = station(t.k);
  q.x = side * (b.L.hw - 0.45);
  q.z = t.z + r.lz * t.dir;
  q.y = 0;
  q.mx = side * -1;
  q.mz = 0;
  // no standing beyond the walkable strip
  q.z = clamp(q.z, st.s - HALF + 0.6, st.s + HALF - 0.6);
  K.toast(st.n.en, `${st.n.kk} бекеті · станция ${st.n.ru}`);
}
function walkTrain(t, dt) {
  const { G, input: I } = K,
    r = METRO.ride,
    p = G.p;
  if (r.dir !== t.dir) {
    // the train turned back behind the terminal: its ends swap, and the traveller stays where they are
    r.dir = t.dir;
    r.lx *= -1;
    r.lz *= -1;
    r.eye[0] *= -1;
    r.eye[2] *= -1;
    r.mx *= -1;
    r.mz *= -1;
    if (r.seat) r.seat = [-r.seat[0], -r.seat[1]];
  }
  const yaw = p.yaw - (t.dir > 0 ? 0 : Math.PI);
  if (r.seat) {
    if (Math.hypot(I.x, I.y) > 0.5) stand();
  } else {
    const sp = I.run ? 3 : 1.9,
      fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    let mx = fx * I.y - fz * I.x,
      mz = fz * I.y + fx * I.x;
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
    const k = Math.min(1, dt * 9);
    r.mx = lerp(r.mx, mx * sp, k);
    r.mz = lerp(r.mz, mz * sp, k);
    const n = Math.max(1, Math.ceil((Math.hypot(r.mx, r.mz) * dt) / 0.05)),
      open = t.stop && t.door > 0.6;
    for (let i = 0; i < n; i++) {
      r.lx += (r.mx * dt) / n;
      r.lz += (r.mz * dt) / n;
      for (const b of WALLS) {
        const X = clamp(r.lx, b[0], b[2]),
          Z = clamp(r.lz, b[1], b[3]),
          dx = r.lx - X,
          dz = r.lz - Z,
          d = Math.hypot(dx, dz);
        if (d >= 0.18) continue;
        if (d > 1e-5) {
          r.lx = X + (dx / d) * 0.18;
          r.lz = Z + (dz / d) * 0.18;
        } else r.lx = Math.sign(r.lx || 1) * (Math.min(Math.abs(b[0]), Math.abs(b[2])) - 0.18);
      }
      r.lz = clamp(r.lz, -LEN / 2 + 2.6, LEN / 2 - 2.6);
      r.lx = Math.max(r.lx, -0.98);
      if (r.lx > 0.98) {
        // the doors are on the left at every station here
        const d = DOORS.reduce((a, z) => (Math.abs(z - r.lz) < Math.abs(a - r.lz) ? z : a), 1e9);
        if (open && Math.abs(d - r.lz) < 0.62) {
          if (r.lx > 1.42 && r.mx > 0.15) return leaveTrain(t);
        } else r.lx = 0.98;
      }
    }
    r.step += Math.hypot(r.mx, r.mz) * dt * 2.3;
  }
  const c = r.seat ? [r.seat[0] * 0.95, 1.2, r.seat[1]] : [r.lx, EYE - 0.04 + Math.abs(Math.sin(r.step)) * 0.02, r.lz];
  r.ease = Math.max(0, r.ease - dt);
  const f = r.ease > 0 ? 1 - Math.exp(-dt * 9) : 1;
  for (let i = 0; i < 3; i++) r.eye[i] = lerp(r.eye[i], c[i], f);
  const sh = Math.min(1, t.v / 9),
    T = G.time;
  q.x = trackX(t.dir, t.z) + r.eye[0] * t.dir;
  q.z = t.z + r.eye[2] * t.dir;
  q.y = 0;
  K.cam.position.set(q.x + Math.sin(T * 2.3) * 0.006 * sh, r.eye[1] + Math.sin(T * 19) * 0.003 * sh, q.z);
  K.cam.rotation.set(p.pitch, p.yaw + Math.PI, Math.sin(T * 1.6) * 0.004 * sh);
  announce(t, r);
}
function sit() {
  const r = METRO.ride;
  if (!r) return;
  if (r.seat) return stand();
  const s = freeSeat(r.lx, r.lz);
  if (!s) return;
  r.seat = s;
  r.ease = 0.8;
  r.mx = r.mz = 0;
}
function stand() {
  const r = METRO.ride;
  r.lx = Math.sign(r.seat[0]) * 0.3;
  r.lz = r.seat[1];
  r.seat = null;
  r.ease = 0.5;
}
/* signs and voice. The station names are real; the wording is ours (docs/research/metro-line.md section 8) */
function announce(t, r) {
  const S = LINE.stations,
    st = S[t.k];
  if (t.stop) {
    setLed(st.n.kk + ' бекеті');
    if (r.said !== 'at' + t.k) {
      r.said = 'at' + t.k;
      if (r.k !== t.k || !r.stop) {
        const last = (t.dir > 0 && t.k === S.length - 1) || (t.dir < 0 && t.k === 0);
        K.toast(
          st.n.en,
          last && t.k
            ? `${st.n.kk} бекеті. The line goes on to ${LINE.ends[1].name.en}, beyond this map. Get off, or ride back.`
            : `${st.n.kk} бекеті · ${st.n.ru}`,
        );
        K.G.sound('ding');
      }
      r.k = t.k;
    }
    r.stop = t.door > 0;
    if (t.left < 5 && !r.shut) {
      r.shut = true;
      K.G.sound('ding');
    }
  } else {
    r.shut = false;
    if (t.out) setLed(t.dir > 0 ? LINE.ends[1].name.kk : 'Тұйық');
    else setLed('Келесі бекет: ' + st.n.kk);
    const key = 'to' + t.k + t.dir + (t.out ? 'x' : '');
    if (r.said !== key) {
      r.said = key;
      r.stop = false;
      t.out
        ? K.toast(
            'This train turns back here',
            t.dir > 0 ? 'Beyond this map the line goes on; here it returns.' : 'It comes back on the other track.',
          )
        : K.toast(`Next station: ${st.n.en}`, `Келесі бекет: ${st.n.kk} · Следующая станция: ${st.n.ru}`);
    }
  }
}

/* ---------- between the street and the ticket hall ---------- */
function fade(then) {
  if (busy) return;
  busy = true;
  if (!veil) {
    veil = document.createElement('div');
    veil.style.cssText =
      'position:fixed;inset:0;background:#0b0a09;opacity:0;transition:opacity .28s;pointer-events:none;z-index:3';
    document.body.append(veil);
  }
  veil.style.opacity = 1;
  const done = () => {
      busy = false;
      veil.style.opacity = 0;
    },
    go = () => {
      const p = then();
      p ? p.then(done, done) : done();
    };
  // tests stop the clock and step by hand: no waiting then
  K.G.stop ? go() : setTimeout(go, 300);
}
/* underground, in the ticket hall of the entrance's station */
function arriveDown(w) {
  if (!under) makeUnder();
  const { G } = K;
  METRO.inside = true;
  METRO.ride = null;
  METRO.k = w.st.k;
  const b = station(w.st.k),
    e = b.exits.find((x) => x.d === w.d);
  Object.assign(q, { x: e.x, y: e.y, z: b.st.s + e.z, mx: 0, mz: 0 });
  G.p.yaw = e.yaw;
  G.p.pitch = 0;
  G.p.mx = G.p.mz = 0;
  METRO.gate = undefined;
  sky.color.set([0xd8e6ee, 0xcfe2f0, 0xe8bd92, 0x1d2740][G.tod]);
  K.toast(`${w.st.n.en} metro station`, `${w.st.n.kk} бекеті. The trains are down past the gates.`);
  G.sound('door');
  METRO.step(0.001);
}
const goDown = (w) => fade(() => arriveDown(w));
function goUp(x) {
  const w = WAYS.find((w) => w.d === x.d);
  fade(async () => {
    surface();
    const p = K.G.p,
      b = w.pav ? -0.9 : w.back - 1.1,
      [X, Z] = w.out(0, b);
    Object.assign(p, { x: X, z: Z, yaw: w.yaw + Math.PI, pitch: 0, vy: 0, mx: 0, mz: 0, top: false, air: 0 });
    p.y = w.pav ? KERB + 1.05 : -5;
    K.ground(p);
    await K.settle();
    const s = K.streetName(w.x, w.z);
    K.toast(s?.en || 'Almaty', `You came up at ${w.st.n.en}, exit ${w.d.ref}.`);
  });
}
function surface() {
  METRO.inside = false;
  METRO.ride = null;
  peopled = null;
  K.applyLight();
}

/* ---------- what everything shows ---------- */
function paintClock() {
  const T = K.G.time,
    sec = Math.floor(T);
  if (clock.userData.s === sec + METRO.k * 1e6) return;
  clock.userData.s = sec + METRO.k * 1e6;
  const g = clock.map.image.getContext('2d');
  // upper half: trains towards the west, lower half: towards Raiymbek batyr
  [1, -1].forEach((d, i) => {
    const y = i * 128,
      a = arrivals(METRO.k, d, T)[0];
    g.fillStyle = '#120d08';
    g.fillRect(0, y, 512, 128);
    g.fillStyle = '#ff9a2a';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = '700 40px "Golos Text",Arial';
    g.fillText(LINE.ends[d].name.kk, 18, y + 66, 300);
    g.textAlign = 'right';
    g.font = '700 74px "Golos Text",Arial';
    g.fillText(a < 1 ? '•••' : `${Math.floor(a / 60)}:${String(Math.floor(a % 60)).padStart(2, '0')}`, 496, y + 68);
  });
  clock.map.needsUpdate = true;
}
function show(t) {
  // trains near the camera, on at most three drawn ones
  const z = K.cam.position.z,
    near = states.filter((s) => Math.abs(s.z - z) < 330).sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z));
  drawn.forEach((d, i) => {
    const s = near[i];
    d.g.visible = !!s;
    if (s) {
      d.place(s, trackX(s.dir, s.z));
      d.riders.visible = Math.abs(s.z - z) < 120;
    }
  });
  // the station nearest to the player, built before the train comes out of the tunnel
  let k = METRO.k;
  if (t) {
    k = t.k;
    METRO.k = t.k;
    if (!t.out && !t.back && Math.abs(LINE.stations[k].s - t.z) > 420 && !built.has(k)) k = null;
  }
  const S = k === null ? null : station(k);
  for (const b of built.values()) {
    b.g.visible = Math.abs(b.st.s - z) < 460;
    const low = !!K.G.low;
    if (b.low !== low) {
      b.low = low;
      b.mirror.visible = !low;
      for (const m of b.floors) m.opacity = low ? 1 : m.userData.a;
    }
  }
  if (S && peopled !== S) {
    peopled = S;
    crowd.open(S);
  }
  if (peopled) {
    const st = peopled.st;
    const here = states
      .filter((s) => s.stop && s.k === st.k)
      .map((s) => ({ side: -s.dir, door: s.door, left: s.left }));
    crowd.step(Math.min(0.1, METRO.dt), here, METRO.ride ? null : { x: q.x, z: q.z - st.s });
    for (const b of peopled.belts) {
      const f = ((K.G.time * 0.75) / b.dz) % 1,
        s = b.dir > 0 ? f : 1 - f;
      b.m.position.set(b.x, b.y + (s - 1) * b.dy, b.z + (s - 1) * b.dz * b.e);
    }
  }
  paintClock();
}
/* the player's place on the map */
function onMap() {
  const p = K.G.p,
    b = built.get(METRO.k);
  real(q.z, METRO.ride ? 0 : q.x, o1);
  if (!METRO.ride && b) {
    const z = q.z - b.st.s,
      e = Math.sign(z),
      d = (Math.abs(z) - HALF - 6) / Math.max(4, Math.abs(b.exits['z' + e] || 60) - HALF - 6);
    if (d > 0) {
      // on the way up the long escalator the map slides over to the entrances
      const w = b.exits.filter((x) => x.e === e),
        n = w.length || 1;
      let X = 0,
        Z = 0;
      for (const x of w) {
        X += x.d.mouth[0] / n;
        Z += x.d.mouth[1] / n;
      }
      const t = clamp(d, 0, 1);
      real(b.st.s + e * (HALF + 6), 0, o2);
      o1.x = lerp(o2.x, X, t);
      o1.z = lerp(o2.z, Z, t);
    }
  }
  p.x = o1.x;
  p.z = o1.z;
  p.y = KERB;
  METRO.yaw = p.yaw + o1.yaw;
}

export const METRO = (window.METRO = {
  open: OPEN,
  inside: false,
  k: 0,
  q,
  ride: null,
  yaw: 0,
  dt: 0.016,
  replaced: REPLACED,
  LINE,
  WAYS,
  states,
  DOORS,
  /* once, after the map is loaded and before the city is built */
  prepare() {
    if (!OPEN) return;
    buildLine({
      'Raiymbek batyr': 6.45,
      'Zhibek Zholy': 11.35,
      Almaly: 11.35,
      Abay: 9.05,
      Baikonur: 9.05,
      'Auezov Theatre': 9.05,
    });
    for (let i = 0; i < LINE.trains; i++) states.push({});
    buildWays();
  },
  init(k) {
    K = k;
  },
  /* no trees, poles or buildings on an entrance */
  clear(x, z) {
    for (const w of WAYS) {
      if (Math.abs(x - w.x) > w.R || Math.abs(z - w.z) > w.R) continue;
      const [a, b] = local(w, x, z);
      if (Math.abs(a) < w.hw + 1.6 && b > -3 && b < w.L + 1.5) return true;
    }
    return false;
  },
  plant: plantWays,
  /* the walker in the street; true when they have gone down */
  street(p) {
    if (busy) return true;
    const w = WAYS.length && stairWalk(p);
    if (!w) return false;
    goDown(w);
    return METRO.inside;
  },
  step(dt) {
    if (!OPEN || !METRO.inside) return;
    METRO.dt = dt;
    states.forEach((s, i) => trainAt(i, K.G.time, s));
    const r = METRO.ride,
      t = r && states[r.i];
    if (!busy) {
      if (t) walkTrain(t, dt);
      else walkUnder(dt);
    }
    if (!METRO.inside) return;
    show(METRO.ride && states[METRO.ride.i]);
    onMap();
    hum = METRO.ride ? states[METRO.ride.i].v : 0;
    if (!METRO.ride)
      for (const s of states) {
        const d = Math.abs(s.z - q.z);
        if (d < 160 && q.y < 4) hum = Math.max(hum, s.v * (1 - d / 160) * 0.8);
      }
  },
  hum: () => hum,
  render(renderer) {
    renderer.toneMappingExposure = 1;
    renderer.render(under, K.cam);
  },
  hud({ show, txt, timetable }) {
    timetable(null);
    const r = METRO.ride,
      t = r && states[r.i],
      st = LINE.stations[METRO.k];
    let a0 = '',
      a3 = '',
      board = '';
    if (t) {
      txt('st', t.stop ? st.n.en : K.streetName(K.G.p.x, K.G.p.z)?.en || 'Metro');
      txt('st2', t.stop ? st.n.kk : 'above you');
      if (t.stop && t.door > 0.6) a0 = 'Step off';
      a3 = r.seat ? 'Stand up' : freeSeat(r.lx, r.lz) ? 'Sit' : '';
      const d = Math.abs(st.s - t.z);
      board = t.stop
        ? `At ${st.n.en}`
        : t.out || t.turn
          ? 'Turning back'
          : `Next: ${st.n.en} · ${Math.round(d)} m · ${Math.round(t.v * 3.6)} km/h`;
    } else {
      txt('st', st.n.en);
      txt('st2', `${st.n.kk} · metro`);
      const s = Math.sign(q.x),
        b = at(),
        T = b && Math.abs(q.x) > b.L.hw - 1.6 && q.y < 0.1 && standing(-s);
      if (T && T.door > 0.6) a0 = 'Board the train';
      board = [1, -1]
        .filter((d) => d > 0 || METRO.k > 0)
        .map(
          (d) =>
            `${d > 0 ? LINE.ends[1].name.en : LINE.ends[-1].name.en}: ${minutes(arrivals(METRO.k, d, K.G.time)[0])}`,
        )
        .join(' · ');
    }
    METRO.a0 = a0;
    txt('a0', a0);
    show('a0', !!a0);
    txt('a3', a3);
    show('a3', !!a3);
    for (const id of ['a1', 'a2', 'cab', 'rev', 'jump']) show(id, false);
    show('stick', true);
    txt('board', board);
    show('board', !!board);
  },
  act(i) {
    const r = METRO.ride;
    if (i === 3) return sit();
    if (i !== 0 || !METRO.a0) return;
    if (r) {
      const t = states[r.i];
      if (!(t.stop && t.door > 0.6)) return;
      if (r.seat) stand();
      r.lz = DOORS.reduce((a, z) => (Math.abs(z - r.lz) < Math.abs(a - r.lz) ? z : a), 1e9);
      leaveTrain(t);
      K.G.p.yaw = (-t.dir * -1 * Math.PI) / 2;
    } else {
      const t = standing(-Math.sign(q.x));
      if (!t) return;
      const [, lz] = inTrain(t, q.x, q.z);
      enterTrain(
        t,
        0.9,
        DOORS.reduce((a, z) => (Math.abs(z - lz) < Math.abs(a - lz) ? z : a), 1e9),
      );
      METRO.ride.ease = 0.7;
    }
  },
  /* the map jumps somewhere else */
  quit() {
    if (METRO.inside) surface();
  },
  /* ---------- the map ---------- */
  drawMap(g, mx, mz) {
    if (!OPEN) return;
    const P = track();
    g.save();
    g.strokeStyle = '#fff';
    g.lineWidth = 7;
    for (const [c, w, dash] of [
      ['#fff', 7, []],
      ['#c8232c', 4, [14, 6]],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.setLineDash(dash);
      g.lineCap = 'butt';
      g.beginPath();
      P.filter((p) => p[2] > LINE.at0 - 300).forEach((p, i) =>
        i ? g.lineTo(mx(p[0]), mz(p[1])) : g.moveTo(mx(p[0]), mz(p[1])),
      );
      g.stroke();
    }
    g.setLineDash([]);
    g.restore();
  },
  /* the M signs, upright however the map is turned; r: their size, ox, oz: where the map's own zero is */
  signs(g, mx, mz, r, turn = 0, ox = 0, oz = 0, far = 1e9) {
    for (const w of WAYS) {
      const x = mx(w.x) - ox,
        z = mz(w.z) - oz;
      if (Math.hypot(x, z) > far) continue;
      g.save();
      g.translate(x, z);
      g.rotate(turn);
      g.fillStyle = '#fff';
      g.strokeStyle = '#c8232c';
      g.lineWidth = r / 3.4;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = '#c8232c';
      g.font = `800 ${r * 1.25}px Unbounded,Arial`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('M', 0, r * 0.08);
      g.restore();
    }
  },
  /* buttons under the list of places: arrive in front of an entrance */
  buttons(go) {
    if (!OPEN) return [];
    return LINE.stations.map((st) => {
      const b = document.createElement('button'),
        n = document.createElement('i'),
        t = document.createElement('span');
      n.textContent = 'M';
      n.style.background = '#c8232c';
      t.textContent = `Metro ${st.n.en}`;
      b.append(n, t);
      b.onclick = () => go(before(WAYS.find((w) => w.st === st)));
      return b;
    });
  },
  nearWay,
  before,
  /* for tools: stand in station k at x, z (its own axes), looking along yaw */
  visit(k, x = 0, z = 0, yaw = 0, pitch = 0, y = 0) {
    if (!under) makeUnder();
    METRO.inside = true;
    METRO.ride = null;
    METRO.k = k;
    METRO.gate = undefined;
    sky.color.set([0xd8e6ee, 0xcfe2f0, 0xe8bd92, 0x1d2740][K.G.tod]);
    const b = station(k);
    Object.assign(q, { x, y, z: b.st.s + z, mx: 0, mz: 0 });
    Object.assign(K.G.p, { yaw, pitch });
    METRO.step(0.001);
    return b;
  },
  busy: () => busy,
  station: () => built.get(METRO.k),
  arrivals: (k, d) => arrivals(k, d, K.G.time),
  ALL,
  half,
  HW,
});
