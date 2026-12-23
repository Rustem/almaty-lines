/* Almaty Lines - rails, wires, stops, vehicles, cars and walkers */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import { H, map, nearestRoad, net } from './map.js';
import { groundAt, hold, on, pushOut } from './world.js';
import { buildCars as carsOn, carMesh, cars, updateCars as moveCars, walkOn } from './streets.js';
import { rnd, rr, pick, Batch, canvasTex, solid } from './city.js';
import { TOPWALK } from './koktobe.js';
import { YEAR } from './era.js';
import { carThen, paintWhite } from './cars-then.js';

const RED = '#c0322a',
  CREAM = '#f1e6cc';
const LINES = {
  tram: {
    no: '4',
    kind: 'Tram',
    color: '#c0322a',
    L: 14.4,
    vmax: 10.5,
    acc: 1.0,
    n: 6,
    a: RED,
    b: CREAM,
    stripe: '#e9c25a',
    head: '4 · ТӨЛЕ БИ – БАЙЗАҚОВ',
  },
  trolley: {
    no: '9',
    kind: 'Trolleybus',
    color: '#2b6fb0',
    L: 11.8,
    vmax: 11.5,
    acc: 1.3,
    n: 3,
    a: '#2f6ea8',
    b: '#e9eef0',
    stripe: '#f3f0e4',
    head: '9 · ДОСТЫҚ – КБТУ',
  },
  bus: {
    no: '2',
    kind: 'Bus',
    color: '#d99a1c',
    L: 10.6,
    vmax: 12,
    acc: 1.15,
    n: 3,
    a: '#e0a321',
    b: '#f4eee0',
    stripe: '#a4382b',
    head: '2 · ОПЕРА – БҰҚАР ЖЫРАУ',
  },
};

/* A closed line from net.json, resampled every metre, with speed limits, stops and signal lines */
class Path {
  constructor(L) {
    const S = LINES[L.mode],
      pts = L.p;
    this.line = L.mode;
    this.name = `${S.kind} ${L.no}`;
    this.p = [];
    let carry = 0;
    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i],
        z = pts[i + 1],
        X = pts[(i + 2) % pts.length],
        Z = pts[(i + 3) % pts.length],
        l = Math.hypot(X - x, Z - z);
      let s = carry;
      while (s < l) {
        this.p.push([x + ((X - x) * s) / l, z + ((Z - z) * s) / l]);
        s += 1;
      }
      carry = s - l;
    }
    const N = (this.len = this.p.length),
      k = N / L.len;
    this.v = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const h0 = this.dir(i - 4),
        h1 = this.dir(i + 4);
      let d = Math.abs(h1 - h0);
      if (d > Math.PI) d = 2 * Math.PI - d;
      this.v[i] = d < 0.03 ? 99 : clamp(1.75 / Math.sqrt(d / 8), 3.2, 99);
    }
    this.gates = L.gates.map(([s, phase]) => ({ s: Math.round(s * k) % N, ns: phase === 0 }));
    this.stops = L.stops.map(([n, s]) => {
      const i = Math.round(s * k) % N;
      return {
        name: n[2] || n[1] || n[0] || 'Stop',
        kk: n[0],
        ru: n[1],
        s: i,
        x: this.p[i][0],
        z: this.p[i][1],
        yaw: this.dir(i),
        wait: 2 + ((rnd() * 5) | 0),
        path: this,
      };
    });
    const ends = [this.stops[0], this.stops[this.stops.length >> 1]].map((q) => (q?.kk || q?.name || '').toUpperCase());
    this.S = { ...S, no: L.no, head: `${L.no} · ${ends.join(' – ')}`, n: Math.max(3, Math.round(N / 2100)) };
  }
  /* metres from the line to the right-hand kerb */
  kerb(i) {
    const [x, z] = this.p[((i % this.len) + this.len) % this.len],
      d = this.dir(i),
      q = nearestRoad(x, z, 16, (s) => s.k !== 'pedestrian');
    if (!q) return 2;
    return clamp(q.road.w / 2 - ((q.x - x) * Math.cos(d) - (q.z - z) * Math.sin(d)), 1.6, 14);
  }
  dir(i) {
    const N = this.p.length,
      a = this.p[(((i | 0) % N) + N) % N],
      b = this.p[((i | 0) + 1 + N * 2) % N];
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  at(s, o = {}) {
    const N = this.len;
    s = ((s % N) + N) % N;
    const i = s | 0,
      f = s - i,
      a = this.p[i],
      b = this.p[(i + 1) % N];
    o.x = a[0] + (b[0] - a[0]) * f;
    o.z = a[1] + (b[1] - a[1]) * f;
    return o;
  }
  ahead(from, to) {
    return (((to - from) % this.len) + this.len) % this.len;
  }
  nearest(x, z) {
    let m = 1e9,
      k = 0;
    for (let i = 0; i < this.len; i++) {
      const d = (this.p[i][0] - x) ** 2 + (this.p[i][1] - z) ** 2;
      if (d < m) {
        m = d;
        k = i;
      }
    }
    return k;
  }
}
const paths = [],
  stops = [];
function buildPaths() {
  for (const l of net.lines) paths.push(new Path(l));
  for (const p of paths) stops.push(...p.stops);
}

/* rails, overhead wires, poles and shelters */
function buildLineside(world, M) {
  const B = new Batch(),
    wires = new Map(), // by map square, so that far ones are not drawn
    w = (a, b) => {
      const k = Math.floor(a[0] / 512) + ',' + Math.floor(a[2] / 512);
      (wires.get(k) || wires.set(k, []).get(k)).push(
        a[0],
        a[1] + H(a[0], a[2]),
        a[2],
        b[0],
        b[1] + H(b[0], b[2]),
        b[2],
      );
    },
    wired = new Set(), // lines that share a street share its wires and poles
    fresh = (q, r) => {
      const k = Math.round(q[0] / r) + ',' + Math.round(q[1] / r);
      return !wired.has(k + '|' + r) && wired.add(k + '|' + r);
    };
  B.lift = H;
  for (const p of paths) {
    const N = p.len,
      tram = p.line === 'tram';
    if (p.line === 'bus') continue;
    const side = (i, o) => {
      const d = p.dir(i),
        q = p.p[((i % N) + N) % N];
      return [q[0] - Math.cos(d) * o, q[1] + Math.sin(d) * o];
    };
    if (tram)
      for (let i = 0; i < N; i += 2) {
        const j = Math.min(N, i + 2);
        for (const o of [-0.76, 0.76])
          for (const [h, y, c] of [
            [0.05, 0.03, '#b9bcc0'],
            [0.16, 0.02, '#4a4643'],
          ]) {
            const q = [side(i, o - h), side(i, o + h), side(j, o + h), side(j, o - h)].map((q) => [q[0], y, q[1]]);
            B.quad('plain', ...q, [0, 1, 0], c);
          }
      }
    for (let i = 0; i < N; i += 5) {
      if (!fresh(side(i, 0), 4)) continue;
      for (const o of tram ? [0] : [-0.3, 0.3]) {
        const a = side(i, o),
          b = side(Math.min(N, i + 5), o);
        w([a[0], 5.75, a[1]], [b[0], 5.75, b[1]]);
      }
    }
    for (let i = 0; i < N; i += 30) {
      const bend = Math.abs(Math.sin(p.dir(i + 6) - p.dir(i - 6)));
      if (bend > 0.06 || p.gates.some((g) => p.ahead(g.s, i) < 34 || p.ahead(i, g.s) < 6)) continue;
      const a = side(i, p.kerb(i) + 0.7);
      if (!fresh(a, 16)) continue;
      B.cyl('plain', a[0], 0, a[1], 0.12, 7, '#6f7b78', 7, 0.08);
      const e = side(i, tram ? 0 : -0.4);
      w([a[0], 6.7, a[1]], [e[0], 5.78, e[1]]);
    }
  }
  for (const s of stops) {
    const d = s.yaw,
      rx = -Math.cos(d),
      rz = Math.sin(d),
      fx = Math.sin(d),
      fz = Math.cos(d),
      hw = s.path.kerb(s.s),
      o = hw + 2.6;
    s.sx = s.x + rx * (hw + 0.9);
    s.sz = s.z + rz * (hw + 0.9);
    s.rx = rx;
    s.rz = rz;
    s.hw = hw;
    const cx = s.x + rx * o,
      cz = s.z + rz * o,
      c = s.path.S.color;
    s.quiet = !fresh([cx, cz], 26); // another line already put a shelter here
    const bx = (f, y, r, sf, sy, sr, col, m = 'plain') => B.box(m, -r, y, f, sr, sy, sf, col);
    if (!s.quiet) {
      B.at(cx, cz, d);
      bx(0, 0.14, 0.9, 4.6, 0.75, 0.06, '#6f8a88');
      bx(0, 0.95, 0.9, 4.4, 1.35, 0.03, '#a9bcbd');
      for (const f of [-2.2, -0.75, 0.75, 2.2]) bx(f, 0.14, 0.92, 0.07, 2.35, 0.08, '#55625f');
      bx(0, 1.25, 0.86, 1.1, 0.8, 0.03, '#f1ead8');
      bx(0, 1.8, 0.845, 1.1, 0.2, 0.03, c);
      bx(0, 2.45, 0.1, 5, 0.14, 2, c);
      for (const f of [-2.2, 2.2]) bx(f, 0.14, -0.6, 0.09, 2.35, 0.09, '#7c8583');
      bx(0, 0.55, 0.55, 3.4, 0.1, 0.45, '#9b6b3e');
      for (const f of [-1.4, 1.4]) bx(f, 0.14, 0.55, 0.1, 0.42, 0.4, '#5b5b58');
      B.at();
      for (const f of [-2, -1, 0, 1, 2]) {
        const X = cx + rx * 0.9 + fx * f,
          Z = cz + rz * 0.9 + fz * f;
        solid(X - 0.5, Z - 0.1, X + 0.5, Z + 0.1);
      }
    }
    const px = s.x + rx * (hw + 0.6) + fx * (s.quiet ? 5.4 : 4),
      pz = s.z + rz * (hw + 0.6) + fz * (s.quiet ? 5.4 : 4);
    B.cyl('plain', px, 0, pz, 0.045, 3, '#d8dbdc', 6);
    s.signX = px;
    s.signZ = pz;
    const t = canvasTex(
      256,
      160,
      (g, W, H) => {
        g.fillStyle = '#fffdf5';
        g.fillRect(0, 0, W, H);
        g.fillStyle = c;
        g.fillRect(0, 0, W, 92);
        g.fillStyle = '#fff';
        g.font = '800 80px Unbounded,Arial';
        g.textAlign = 'center';
        g.fillText({ tram: 'T', trolley: 'Ш', bus: 'A' }[s.path.line] + s.path.S.no, W / 2, 76);
        g.fillStyle = '#1c1c1c';
        g.font = '700 25px "Golos Text",Arial';
        g.fillText(s.kk || s.name, W / 2, 132, 244);
      },
      false,
    );
    const m = new THREE.Mesh(signGeo, new THREE.MeshLambertMaterial({ map: t })),
      back = new THREE.Mesh(signGeo, m.material);
    back.rotation.y = Math.PI;
    m.add(back);
    m.position.set(px, H(px, pz) + 2.75, pz);
    m.rotation.y = d + Math.PI;
    world.add(m);
    s.sign = m;
    {
      const h = new THREE.Group();
      s.led = h;
      h.position.set(cx - rx * 0.75, H(cx, cz) + 2.02, cz - rz * 0.75);
      h.rotation.y = Math.atan2(-rx, -rz);
      world.add(h);
      h.visible = false;
    }
  }
  B.build(M, world);
  const wm = new THREE.LineBasicMaterial({ color: 0x23282a });
  for (const a of wires.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    world.add(new THREE.LineSegments(g, wm));
  }
}
const signGeo = new THREE.PlaneGeometry(1.1, 0.69);
/* arrivals: seconds until each vehicle reaches a stop, from its distance, the stops on the way and
   the junctions. The three rates per line were fitted to the game's own traffic (about 9 s off on average). */
const RATE = { tram: [0.088, 17.07, 8.96], trolley: [0.099, 13.98, 5.62], bus: [0.103, 11.39, 3.52] };
function arrivals(q) {
  const p = q.path,
    r = RATE[p.line],
    out = [];
  for (const v of fleet) {
    if (v.path !== p || v.free || v.driver) continue;
    if (v.next === q && v.dwell > 1.3 && !v.extra) {
      out.push(0);
      continue;
    }
    const d = p.ahead(v.s, q.s);
    let n = 0,
      g = 0;
    for (const s of p.stops) if (p.ahead(v.s, s.s) < d - 2) n++;
    for (const s of p.gates) if (p.ahead(v.s, s.s) < d) g++;
    out.push(Math.max(3, d * r[0] + n * r[1] + g * r[2] + Math.max(0, v.dwell)));
  }
  return out.sort((a, b) => a - b);
}
const waitText = (t) =>
  t < 1 ? 'here now' : t < 55 ? `${Math.max(5, Math.round(t / 5) * 5)} s` : `${Math.round(t / 60) || 1} min`;
const towards = (q) => {
  const s = q.path.stops;
  return s[(s.indexOf(q) + 1) % s.length].name;
};

/* ---------- vehicle bodies. Local axes: +z forward, -x is the kerb (door) side ---------- */
const VMat = {};
function vehicleMesh(kind, S) {
  const L = S.L,
    H = L / 2,
    W = 1.25,
    B = new Batch(false),
    inn = '#d8d2c2',
    tram = kind === 'tram',
    bus = kind === 'bus';
  const F0 = 0.34,
    FL = 0.86,
    SILL = 1.72,
    HEAD = 2.62,
    TOP = 2.98;
  const doors = tram
    ? [
        [-5.2, -3.9],
        [-0.65, 0.65],
        [4.2, 5.4],
      ]
    : bus
      ? [
          [-3.3, -2.0],
          [3.55, 4.65],
        ]
      : [
          [-4.9, -3.6],
          [-0.3, 1.0],
          [4.1, 5.2],
        ];
  const skin = (x0, z0, x1, z1, y0, y1, c) => {
    const nx = z1 - z0,
      nz = x0 - x1,
      s = nx * (x0 + x1) + nz * (z0 + z1) < 0 ? -1 : 1,
      l = Math.hypot(nx, nz),
      ux = (nx / l) * s,
      uz = (nz / l) * s;
    B.quad('v', [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [ux, 0, uz], c);
    const k = 0.045;
    B.quad(
      'v',
      [x0 - ux * k, y0, z0 - uz * k],
      [x1 - ux * k, y0, z1 - uz * k],
      [x1 - ux * k, y1, z1 - uz * k],
      [x0 - ux * k, y1, z0 - uz * k],
      [-ux, 0, -uz],
      inn,
    );
  };
  const glassQ = (x0, z0, x1, z1, y0, y1) =>
    B.quad(
      'glass',
      [x0, y0, z0],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z0],
      [Math.abs(x0 + x1) > 0.1 ? x0 + x1 : 0, 0, z0 + z1],
      '#fff',
    );
  const face = (x0, z0, x1, z1, win = true, pillar = 0.07) => {
    skin(x0, z0, x1, z1, F0, 1.32, S.a);
    skin(x0, z0, x1, z1, 1.32, 1.44, S.stripe);
    skin(x0, z0, x1, z1, 1.44, SILL, tram ? S.b : S.a);
    skin(x0, z0, x1, z1, HEAD, TOP, S.b);
    if (!win) return skin(x0, z0, x1, z1, SILL, HEAD, S.b);
    const l = Math.hypot(x1 - x0, z1 - z0),
      t = pillar / l,
      m = (q) => [x0 + (x1 - x0) * q, z0 + (z1 - z0) * q];
    skin(x0, z0, ...m(t), SILL, HEAD, S.b);
    skin(...m(1 - t), x1, z1, SILL, HEAD, S.b);
    glassQ(...m(t), ...m(1 - t), SILL, HEAD);
  };
  const e = 0.75,
    side = (x, gaps) => {
      let z = -H + e;
      const end = H - e,
        cut = [...gaps, [end, end]];
      for (const [a, b] of cut) {
        const n = Math.max(1, Math.round((a - z) / 1.45));
        if (a - z > 0.05)
          for (let i = 0; i < n; i++) face(x, z + ((a - z) * i) / n, x, z + ((a - z) * (i + 1)) / n, a - z > 0.5);
        if (b > a) skin(x, a, x, b, HEAD, TOP, S.b);
        z = b;
      }
    };
  side(W, []);
  side(-W, doors);
  const nose = tram ? 0.82 : 0.98;
  for (const s of [-1, 1]) {
    face(W, s * (H - e), nose, s * H, true);
    face(-W, s * (H - e), -nose, s * H, true);
    face(-nose, s * H, nose, s * H, true, 0.05);
  }
  // domed roof
  const pr = [
      [W, TOP],
      [W - 0.1, TOP + 0.14],
      [0.85, TOP + 0.26],
      [0.4, TOP + 0.32],
      [0, TOP + 0.33],
    ],
    rc = tram ? '#c9beab' : '#dcdcd6',
    E = H - 0.55;
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const a = pr[i],
        b = pr[i + 1];
      B.quad(
        'v',
        [s * a[0], a[1], -E],
        [s * a[0], a[1], E],
        [s * b[0], b[1], E],
        [s * b[0], b[1], -E],
        [s * 0.4, 1, 0],
        rc,
      );
      for (const f of [-1, 1]) {
        const ax = i ? a[0] * 0.82 : nose;
        B.quad(
          'v',
          [s * a[0], a[1], f * E],
          [s * ax, TOP + (i ? a[1] - TOP : 0) * 0.6, f * H],
          [s * b[0] * 0.8, TOP + (b[1] - TOP) * 0.6, f * H],
          [s * b[0], b[1], f * E],
          [0, 1, f],
          rc,
        );
      }
    }
  for (const f of [-1, 1])
    B.quad('v', [-W, TOP, f * (H - e)], [W, TOP, f * (H - e)], [nose, TOP, f * H], [-nose, TOP, f * H], [0, 1, 0], rc);
  B.quad(
    'v',
    [-W + 0.05, TOP - 0.01, -E],
    [W - 0.05, TOP - 0.01, -E],
    [W - 0.05, TOP - 0.01, E],
    [-W + 0.05, TOP - 0.01, E],
    [0, -1, 0],
    '#ece6d6',
  );
  B.quad('v', [-W, FL, -E], [W, FL, -E], [W, FL, E], [-W, FL, E], [0, 1, 0], '#7c5e46');
  B.box('v', 0, 0.3, 0, 2.2, 0.5, L - 1.8, '#25272a');
  // ends of the floor, seats, rails
  for (const s of [-1, 1]) {
    for (let z = -H + 1.4; z < H - 3; z += 0.95) {
      if (s < 0 && doors.some((d) => z > d[0] - 0.55 && z < d[1] + 0.45)) continue;
      const c = tram ? '#a26a3a' : bus ? '#7d3f34' : '#3f5f78',
        w = s > 0 ? 0.86 : 0.5,
        x = s * (W - 0.08 - w / 2);
      B.box('v', x, FL, z, w * 0.5, 0.42, 0.3, '#4a4a48');
      B.box('v', x, FL + 0.42, z, w, 0.08, 0.45, c);
      B.box('v', x, FL + 0.48, z - 0.22, w, 0.5, 0.07, c);
    }
    B.box('v', s * 0.55, 2.72, 0, 0.035, 0.035, L - 3.2, '#d9b13b');
  }
  for (const [a, b] of doors)
    for (const z of [a - 0.08, b + 0.08]) B.cyl('v', -W + 0.42, FL, z, 0.02, 2.05, '#d9b13b', 6);
  for (const [a, b] of doors) {
    B.box('v', -W + 0.16, F0, (a + b) / 2, 0.3, 0.26, b - a, '#6f7475');
    B.box('v', -W + 0.33, F0, (a + b) / 2, 0.04, FL - F0 - 0.005, b - a, '#8c8f8c');
    B.box('v', -W + 0.06, FL + 0.001, (a + b) / 2, 0.1, 0.01, b - a, '#e0b83a');
    B.box('v', -W + 0.42, FL + 1.12, b + 0.08, 0.12, 0.2, 0.09, '#b8382c');
  }
  for (let z = -H + 1.9; z < H - 3; z += 0.62)
    for (const s of [-1, 1]) {
      const x = s * 0.55;
      B.box('v', x, 2.52, z, 0.012, 0.2, 0.03, '#3a3530');
      B.box('v', x, 2.43, z, 0.02, 0.02, 0.13, '#efe6d0');
      for (const q of [-0.055, 0.055]) B.box('v', x, 2.43, z + q, 0.02, 0.1, 0.02, '#efe6d0');
    }
  const cz = H - 1.75;
  B.box('v', 0.55, FL, cz - 0.85, 1.3, 1.05, 0.05, '#b9ad97');
  B.box('v', 0.62, FL, cz - 0.3, 0.5, 0.5, 0.5, '#333');
  B.box('v', 0.62, FL + 0.5, cz - 0.52, 0.5, 0.7, 0.1, '#2c2c2c');
  B.box('v', 0.1, FL, H - 0.72, 2, 0.78, 0.5, '#59605c');
  B.box('v', 0.55, FL + 0.78, H - 0.75, 0.9, 0.1, 0.4, '#2b2e2e');
  for (let i = 0; i < 4; i++)
    B.box('v', 0.25 + i * 0.18, FL + 0.88, H - 0.72, 0.07, 0.05, 0.07, ['#d33', '#3b5', '#fc3', '#eee'][i]);
  if (tram) {
    B.box('v', 0.95, FL + 0.75, H - 1.1, 0.22, 0.3, 0.22, '#6c6f6c');
    B.box('v', 0.9, FL + 1.05, H - 1.1, 0.34, 0.04, 0.05, '#caa24a');
  }
  // running gear
  const wheel = (x, z, r) => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283,
        b = ((i + 1) / 14) * 6.283,
        y = r,
        A = [Math.cos(a) * r, Math.sin(a) * r],
        D = [Math.cos(b) * r, Math.sin(b) * r],
        s = Math.sign(x);
      B.quad(
        'v',
        [x, y, z],
        [x, y + A[1], z + A[0]],
        [x, y + D[1], z + D[0]],
        [x, y, z],
        [s, 0, 0],
        i % 7 ? '#2a2a2b' : '#3a3a3b',
      );
      B.quad(
        'v',
        [x, y + A[1], z + A[0]],
        [x - s * 0.3, y + A[1], z + A[0]],
        [x - s * 0.3, y + D[1], z + D[0]],
        [x, y + D[1], z + D[0]],
        [0, Math.sin(a), Math.cos(a)],
        '#1c1c1d',
      );
      const k = 0.5,
        h = s * 0.012;
      B.quad(
        'v',
        [x + h, y, z],
        [x + h, y + A[1] * k, z + A[0] * k],
        [x + h, y + D[1] * k, z + D[0] * k],
        [x + h, y, z],
        [s, 0, 0],
        '#a9adb0',
      );
    }
  };
  if (tram)
    for (const z of [-H * 0.55, H * 0.55])
      for (const q of [-0.85, 0.85]) for (const s of [-1, 1]) wheel(s * 1.0, z + q, 0.36);
  else for (const z of [-H * 0.52, H * 0.56]) for (const s of [-1, 1]) wheel(s * (W + 0.02), z, 0.49);
  B.box('v', 0, 0.42, H + 0.04, 1.7, 0.22, 0.12, '#9da2a3');
  B.box('v', 0, 0.42, -H - 0.04, 1.7, 0.22, 0.12, '#9da2a3'); // bumpers
  const lampsF = tram ? [0] : [-0.72, 0.72];
  for (const x of lampsF)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        b = ((i + 1) / 12) * 6.283,
        r = tram ? 0.19 : 0.14,
        y = 1.02,
        z = H + 0.03;
      B.quad(
        'head',
        [x, y, z],
        [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
        [x + Math.cos(b) * r, y + Math.sin(b) * r, z],
        [x, y, z],
        [0, 0, 1],
      );
    }
  for (const s of [-1, 1]) B.box('tail', s * 0.72, 0.95, -H - 0.02, 0.22, 0.13, 0.05, '#fff');
  for (let z = -H + 2; z < H - 2; z += 2.2) B.box('inlamp', 0, TOP - 0.05, z, 0.22, 0.04, 1.1, '#fff');
  if (tram) {
    for (const s of [-1, 1]) {
      const y = TOP + 0.35;
      B.box('v', s * 0.6, y - 0.05, 0, 0.06, 0.06, 1.6, '#444');
    }
    B.box('v', 0, 5.68, 0, 1.5, 0.05, 0.12, '#333');
    for (const f of [-1, 1])
      for (const s of [-0.55, 0.55]) {
        B.quad(
          'v',
          [s - 0.02, 3.35, 0],
          [s + 0.02, 3.35, 0],
          [s + 0.02, 4.5, f * 1.05],
          [s - 0.02, 4.5, f * 1.05],
          [0, 0.1, f],
          '#444',
        );
        B.quad(
          'v',
          [s - 0.02, 4.5, f * 1.05],
          [s + 0.02, 4.5, f * 1.05],
          [s + 0.02, 5.68, 0],
          [s - 0.02, 5.68, 0],
          [0, 0.1, f],
          '#444',
        );
        B.quad(
          'v',
          [s - 0.02, 3.35, 0],
          [s + 0.02, 3.35, 0],
          [s + 0.02, 4.5, f * 1.05],
          [s - 0.02, 4.5, f * 1.05],
          [0, -0.1, -f],
          '#444',
        );
      }
    B.box('v', 0, TOP + 0.3, 3.4, 1.2, 0.3, 1.8, '#8d8778');
  }
  if (kind === 'trolley') {
    B.box('v', 0, TOP + 0.3, -1.4, 1.3, 0.25, 3, '#b9bcb6');
    B.box('v', 0, TOP + 0.3, 2.8, 1.2, 0.22, 1.8, '#b9bcb6');
  }
  if (bus) for (const z of [-2.6, 1.4]) B.box('v', 0, TOP + 0.3, z, 0.8, 0.12, 0.9, '#c9c4b4');
  const g = new THREE.Group();
  for (const m of B.build(VMat, g)) if (m.material !== VMat.v) m.castShadow = false;
  // destination blinds
  const bt = canvasTex(
    1024,
    128,
    (c, w, h) => {
      c.fillStyle = '#17191a';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffe9a8';
      c.font = '700 78px "Golos Text",Arial';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(S.head, w / 2, h / 2 + 4, 980);
    },
    false,
  );
  const bm = new THREE.MeshBasicMaterial({ map: bt }),
    bf = new THREE.Mesh(new THREE.PlaneGeometry(nose * 1.9, 0.25), bm);
  bf.position.set(0, 2.8, H + 0.025);
  g.add(bf);
  const bs = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.25), bm);
  bs.position.set(-W - 0.02, 2.8, 2.4);
  bs.rotation.y = -Math.PI / 2;
  g.add(bs);
  // sliding doors
  g.userData.doors = [];
  for (const [a, b] of doors)
    for (const s of [0, 1]) {
      const w = (b - a) / 2,
        D = new Batch(false),
        c = tram ? S.b : S.a;
      const f = (y0, y1, z0, z1, m) => {
        D.quad(m, [0, y0, z0], [0, y0, z1], [0, y1, z1], [0, y1, z0], [-1, 0, 0], c);
        if (m === 'v') D.quad(m, [0.04, y0, z0], [0.04, y0, z1], [0.04, y1, z1], [0.04, y1, z0], [1, 0, 0], inn);
      };
      f(F0 + 0.05, 1.35, 0.02, w - 0.02, 'v');
      f(HEAD - 0.1, HEAD, 0.02, w - 0.02, 'v');
      f(1.35, HEAD - 0.1, 0.02, 0.09, 'v');
      f(1.35, HEAD - 0.1, w - 0.09, w - 0.02, 'v');
      f(1.35, HEAD - 0.1, 0.09, w - 0.09, 'glass');
      const d = new THREE.Group();
      D.build(VMat, d, { shadow: false });
      d.position.set(-W - 0.03, 0, a + s * w);
      d.userData = { z: a + s * w, dz: (s ? 1 : -1) * (w - 0.1) };
      g.add(d);
      g.userData.doors.push(d);
    }
  g.userData.doorZ = doors.map((d) => (d[0] + d[1]) / 2);
  if (kind === 'trolley') {
    g.userData.poles = [-1, 1].map((s) => {
      const m = new THREE.Mesh(poleGeo, VMat.pole);
      m.castShadow = true;
      g.add(m);
      return m;
    });
  }
  // riders
  g.userData.riders = [];
  const rs = [];
  for (let z = -H + 1.4; z < H - 3; z += 0.95) {
    rs.push([0.95, z], [0.55, z]);
    if (!doors.some((d) => z > d[0] - 0.55 && z < d[1] + 0.45)) rs.push([-0.92, z]);
  }
  rs.sort(() => rnd() - 0.5);
  for (const [x, z] of rs.slice(0, 11)) {
    const P = new Batch(false),
      c = pick(CLOTH),
      sk = pick(SKIN);
    P.box('v', 0, 0, 0, 0.4, 0.52, 0.24, c, 'b');
    P.box('v', 0, -0.04, 0.22, 0.36, 0.14, 0.4, '#3a3f4a');
    P.box('v', 0, 0.55, 0.01, 0.19, 0.24, 0.2, sk);
    P.box('v', 0, 0.74, -0.02, 0.22, 0.1, 0.24, pick(HAIR));
    const q = new THREE.Group();
    P.build(VMat, q, { shadow: false });
    q.position.set(x, FL + 0.52, z);
    q.userData.seat = [x, z];
    g.add(q);
    g.userData.riders.push(q);
  }
  g.userData.seats = rs;
  g.userData.doorR = doors;
  // what a person walking inside bumps into: [x0, z0, x1, z1]
  const W0 = [];
  for (const [x, z] of rs)
    if (x !== 0.55) W0.push(x > 0 ? [0.31, z - 0.26, 1.2, z + 0.26] : [-1.2, z - 0.26, -0.67, z + 0.26]);
  W0.push([-0.1, H - 2.68, 1.3, H]);
  W0.push([-1.3, H - 1.05, 1.3, H]);
  W0.push([-1.3, -H, 1.3, -H + 0.35]);
  g.userData.walls = W0;
  return g;
}
const poleGeo = new THREE.CylinderGeometry(0.022, 0.035, 1, 5).translate(0, 0.5, 0).rotateX(Math.PI / 2);
const CLOTH = [
    '#b8433a',
    '#2f5f8a',
    '#e2d7bd',
    '#4d6b4f',
    '#d39b3c',
    '#6a4a72',
    '#37424c',
    '#c96f8f',
    '#7aa3b5',
    '#8b5a3a',
    '#f0eee6',
  ],
  SKIN = ['#e0b08c', '#cf9a74', '#e9c3a4', '#b98560'],
  HAIR = ['#1d1713', '#2e2019', '#4b3323', '#8d8a86', '#1a1a1c'];

const fleet = [];
const signalGreen = (t, ns) => {
  const p = t % 26;
  return ns ? p < 10.5 : p >= 13 && p < 23.5;
};
const _a = {},
  _b = {};
class Vehicle {
  constructor(path, s, world) {
    this.path = path;
    this.kind = path.line;
    this.S = path.S;
    this.s = s;
    this.v = 0;
    this.x = this.z = this.yaw = 0;
    this.door = 0;
    this.doorT = 0;
    this.dwell = 0;
    this.driver = null;
    this.free = false;
    this.blend = 0;
    this.pax = 3 + ((rnd() * 6) | 0);
    this.g = vehicleMesh(this.kind, this.S);
    this.g.rotation.order = 'YXZ';
    world.add(this.g);
    this.pickNext();
    this.place();
    this.beam = new THREE.Mesh(beamGeo, VMat.beam);
    this.beam.position.set(0, 0.06, this.S.L / 2 + 7);
    this.g.add(this.beam);
    this.showPax();
  }
  pickNext(skip = 0) {
    const p = this.path;
    let m = 1e9;
    for (const q of p.stops) {
      const d = p.ahead(this.s, q.s);
      if (d > skip && d < m) {
        m = d;
        this.next = q;
      }
    }
  }
  showPax() {
    this.g.userData.riders.forEach((r, i) => {
      r.visible =
        i < this.pax &&
        !(this.hide && Math.hypot(r.userData.seat[0] - this.hide[0], r.userData.seat[1] - this.hide[1]) < 0.8);
    });
  }
  place(dt = 0) {
    if (!this.free) {
      const k = this.S.L * 0.27;
      this.path.at(this.s + k, _a);
      this.path.at(this.s - k, _b);
      let x = (_a.x + _b.x) / 2,
        z = (_a.z + _b.z) / 2,
        y = Math.atan2(_a.x - _b.x, _a.z - _b.z);
      if (this.blend > 0) {
        this.blend = Math.max(0, this.blend - dt / 3);
        const q = this.blend * this.blend * (3 - 2 * this.blend);
        x = lerp(x, this.from.x, q);
        z = lerp(z, this.from.z, q);
        let d = this.from.yaw - y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        y += d * q;
      }
      this.x = x;
      this.z = z;
      this.yaw = y;
    }
    const l = this.S.L * 0.36,
      sn = Math.sin(this.yaw) * l,
      cs = Math.cos(this.yaw) * l,
      f = H(this.x + sn, this.z + cs),
      b = H(this.x - sn, this.z - cs);
    this.y = (f + b) / 2; // ground height under the middle
    this.grade = (f - b) / (2 * l);
    this.g.position.set(this.x, this.y, this.z);
    this.g.rotation.set(-Math.atan(this.grade), this.yaw, 0);
    for (const d of this.g.userData.doors) {
      d.position.z = d.userData.z + d.userData.dz * this.door;
      d.position.x = -1.28 - Math.min(0.05, this.door * 0.3);
    }
    if (this.kind === 'trolley' && !this.free) {
      this.path.at(this.s - this.S.L * 0.27 - 4.2, _a);
      const h = this.path.dir(this.s - 7.4),
        c = Math.cos(this.yaw),
        n = Math.sin(this.yaw);
      this.g.userData.poles.forEach((m, i) => {
        const o = i ? 0.3 : -0.3,
          wx = _a.x + Math.cos(h) * o - this.x,
          wz = _a.z - Math.sin(h) * o - this.z,
          lx = wx * c - wz * n,
          lz = wx * n + wz * c,
          bx = o,
          by = 3.5,
          bz = -1.2;
        m.position.set(bx, by, bz);
        const dx = lx - bx,
          dy = 5.75 - by,
          dz = lz - bz,
          l = Math.hypot(dx, dy, dz);
        m.scale.z = l;
        m.rotation.set(-Math.asin(dy / l), Math.atan2(dx, dz), 0, 'YXZ');
      });
    }
  }
  local(lx, lz, o = {}) {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw);
    o.x = this.x + lx * c + lz * s;
    o.z = this.z - lx * s + lz * c;
    return o;
  }
  toLocal(x, z) {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw),
      dx = x - this.x,
      dz = z - this.z;
    return [dx * c - dz * s, dx * s + dz * c];
  }
  update(dt, G) {
    const p = this.path,
      H = this.S.L / 2;
    if (this.driver) this.drive(dt, G);
    else {
      let lim = this.S.vmax;
      const brake = (d) => Math.sqrt(Math.max(0, 2 * 0.95 * d));
      for (let i = 0; i < 26; i += 3)
        ((lim = Math.min(lim, Math.hypot(p.v[((this.s + H * 0.6 + i) | 0) % p.len], brake(i)))),
          (lim = i ? lim : Math.min(lim, p.v[this.s | 0] + 0.5, p.v[((this.s - H * 0.6 + p.len) | 0) % p.len] + 1)));
      const ds = p.ahead(this.s, this.next.s);
      if (this.dwell > 0) {
        lim = 0;
        if (this.hold > 0 && this.dwell < 2.2 && G.atDoor?.(this)) this.hold -= dt;
        else this.dwell -= dt;
        if (this.dwell > 1.3) this.doorT = 1;
        else this.doorT = 0;
        if (this.dwell <= 0) {
          if (!this.extra) {
            this.last = this.next;
            this.pickNext(6);
          }
          this.extra = false;
          G.depart?.(this);
        }
      } else if (this.req && (ds > 14 || this.v < 0.1)) {
        let d = 0;
        if (this.req === 'wave') {
          const [a, b] = this.toLocal(G.p.x, G.p.z);
          if (G.ride || Math.abs(a) > 18 || b < -9) this.req = null;
          d = Math.max(0, b - 0.2);
        } else if (p.gates.some((g) => p.ahead(g.s, this.s + H) < 34 || p.ahead(this.s + H, g.s) < 1)) d = 99;
        if (this.req) {
          lim = Math.min(lim, brake(d));
          if (d < 0.6 && this.v < 0.12) {
            this.v = 0;
            this.req = null;
            this.extra = true;
            this.dwell = 11;
            this.hold = 9;
            G.halt?.(this);
          }
        }
      } else if (ds < 60) {
        lim = Math.min(lim, brake(Math.max(0, ds - 0.25)));
        if (ds < 0.5 || ds > p.len - 1.5) {
          this.v = 0;
          this.dwell = 9.5;
          this.hold = 9;
          this.req = null;
          const n = this.next,
            off = Math.min(this.pax, (rnd() * 4) | 0),
            on = Math.min(n.wait, 11 - this.pax + off);
          this.pax += on - off;
          n.wait += ((rnd() * 4) | 0) - on;
          n.wait = Math.max(0, n.wait);
          setTimeout(() => this.showPax(), 1500);
          G.arrive?.(this, n);
        }
      }
      for (const g of p.gates) {
        const d = p.ahead(this.s + H, g.s);
        if (d < 45 && !signalGreen(G.time, g.ns) && brake(d) > this.v * 0.75)
          lim = Math.min(lim, brake(Math.max(0, d - 0.8)));
      }
      for (const o of fleet)
        if (o !== this && o.path === p && !o.free) {
          const d = p.ahead(this.s, o.s) - o.S.L / 2 - H;
          if (d < 45 && d > -H) lim = Math.min(lim, brake(Math.max(0, d - 3)));
        }
      const chk = (x, z, r) => {
        const [a, b] = this.toLocal(x, z);
        if (Math.abs(a) < 1.5 + r && b > H - 0.5 && b < H + 16) {
          lim = Math.min(lim, brake(Math.max(0, b - H - 1.6 - r)));
          return b - H < 9;
        }
      };
      if (!G.ride && chk(G.p.x, G.p.z, 0.3) && G.time - (this.bell || 0) > 3) {
        this.bell = G.time;
        G.sound?.(this.kind === 'tram' ? 'bell' : 'horn', this);
      }
      for (const o of fleet) {
        if (o === this || Math.abs(o.x - this.x) + Math.abs(o.z - this.z) > 60) continue;
        if (o.free) chk(o.x, o.z, 2.6);
        else if (o.path !== p && Math.cos(o.yaw - this.yaw) > 0.7) {
          o.local(0, -o.S.L / 2, _a);
          chk(_a.x, _a.z, 0.8);
        }
      }
      for (const o of cars)
        if (Math.abs(o.x - this.x) + Math.abs(o.z - this.z) < 45 && Math.cos(o.yaw - this.yaw) > 0.6)
          chk(o.x, o.z, 1.2);
      if (this.door > 0.02) lim = 0;
      this.v = this.v < lim ? Math.min(lim, this.v + this.S.acc * dt) : Math.max(lim, this.v - 3.2 * dt);
      this.s = (this.s + this.v * dt) % p.len;
    }
    this.door += clamp(this.doorT - this.door, -dt * 1.3, dt * 1.3);
    this.place(dt);
  }
  drive(dt, G) {
    const c = G.input,
      H = this.S.L / 2;
    if (c.gas && this.door < 0.05) this.v += this.S.acc * 1.25 * dt * (c.rev ? -1 : 1);
    if (c.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 3.4 * dt);
    if (!c.gas) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 0.22 * dt);
    this.v = clamp(this.v, this.free ? -3 : 0, this.S.vmax * 1.25);
    if (!this.free) {
      const q = this.path.v[((this.s + 2) | 0) % this.path.len];
      if (this.v > q * 1.5) {
        this.v = q * 1.5;
      }
      for (const o of fleet)
        if (o !== this && o.path === this.path && !o.free) {
          const d = this.path.ahead(this.s, o.s) - o.S.L / 2 - H;
          if (d < 1.2 && d > -H) this.v = 0;
        }
      this.s = (this.s + this.v * dt) % this.path.len;
    } else {
      this.steer = lerp(this.steer || 0, c.steer, Math.min(1, dt * 4));
      const x0 = this.x,
        z0 = this.z,
        y0 = this.yaw,
        wb = 5.8,
        st = this.steer * lerp(0.62, 0.22, clamp(Math.abs(this.v) / 13, 0, 1));
      this.yaw -= ((this.v * Math.tan(st)) / wb) * dt;
      this.x += Math.sin(this.yaw) * this.v * dt;
      this.z += Math.cos(this.yaw) * this.v * dt;
      let bad = false;
      for (const q of [-H + 1.3, 0, H - 1.3]) {
        const p = this.local(0, q);
        if (pushOut(p, 1.25) || hold(p, map) || on('water', p.x, p.z)) bad = true;
      }
      if (bad) {
        this.x = x0;
        this.z = z0;
        this.yaw = y0;
        if (Math.abs(this.v) > 2) G.sound?.('thud', this);
        this.v *= -0.2;
      }
    }
  }
  takeOver() {
    this.driver = 'player';
    this.dwell = 0;
    this.doorT = 0;
    this.req = null;
    this.extra = false;
    if (this.kind === 'bus') {
      this.free = true;
      this.steer = 0;
    }
  }
  release() {
    this.driver = null;
    if (this.free) {
      this.free = false;
      this.from = { x: this.x, z: this.z, yaw: this.yaw };
      this.blend = 1;
      this.s = this.path.nearest(this.x, this.z);
    }
    this.v = Math.max(0, this.v);
    this.doorT = 0;
    this.pickNext(3);
  }
}
const beamGeo = new THREE.PlaneGeometry(7, 14).rotateX(-Math.PI / 2).rotateY(Math.PI);

/* ---------- cars ---------- */
let carGeo, carGeo2; // the second model stands beside the first in earlier years
function buildCars(world, n) {
  const B = new Batch(false),
    w = '#fff',
    k = '#20262b';
  B.box('v', 0, 0.38, 0, 1.62, 0.5, 4.1, w);
  B.box('v', 0, 0.3, 0, 1.5, 0.2, 3.9, '#333');
  const cab = (y0, y1, z0, z1, z2, z3, x0, x1, c, d) => {
    B.quad('v', [-x0, y0, z3], [x0, y0, z3], [x1, y1, z2], [-x1, y1, z2], [0, 0.5, 1], d);
    B.quad('v', [-x0, y0, z0], [x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], [0, 0.5, -1], d);
    for (const s of [-1, 1])
      B.quad('v', [s * x0, y0, z0], [s * x0, y0, z3], [s * x1, y1, z2], [s * x1, y1, z1], [s, 0.2, 0], d);
    B.quad('v', [-x1, y1, z1], [x1, y1, z1], [x1, y1, z2], [-x1, y1, z2], [0, 1, 0], c);
  };
  cab(0.88, 1.38, -1.5, -1.05, 0.35, 0.95, 0.77, 0.64, w, k);
  for (const s of [-1, 1]) for (const z of [-0.35, -1.2, 0.55]) B.box('v', s * 0.7, 0.88, z, 0.06, 0.5, 0.07, w);
  for (const z of [-1.28, 1.28])
    for (const s of [-1, 1])
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283,
          b = ((i + 1) / 10) * 6.283,
          r = 0.31,
          x = s * 0.83;
        B.quad(
          'v',
          [x, r, z],
          [x, r + Math.sin(a) * r, z + Math.cos(a) * r],
          [x, r + Math.sin(b) * r, z + Math.cos(b) * r],
          [x, r, z],
          [s, 0, 0],
          i % 3 ? '#222' : '#555',
        );
      }
  for (const s of [-1, 1]) {
    B.box('v', 0, 0.42, s * 2.08, 1.6, 0.13, 0.1, '#aeb3b5');
    for (const x of [-0.6, 0.6]) B.box('v', x, 0.62, s * 2.05, 0.3, 0.16, 0.04, s > 0 ? '#fff6d8' : '#c8291f');
  }
  const t = new THREE.Group(),
    [m] = B.build(VMat, t);
  carGeo = YEAR < 2010 ? carThen(VMat) : m.geometry;
  carGeo2 = YEAR < 1997 ? carThen(VMat, true) : YEAR < 2010 ? m.geometry : null;
  if (YEAR < 2010) paintWhite(VMat.car);
  carsOn(world, carGeo, VMat.car, n, carGeo2);
}
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _up = new THREE.Vector3(0, 1, 0);
const updateCars = (dt, G) => moveCars(dt, G, fleet, signalGreen);

/* ---------- people on the pavements ---------- */
const peds = [];
let pedM;
function buildPeds(world, n) {
  const mk = (f) => {
    const B = new Batch(false),
      g = new THREE.Group();
    f(B);
    return B.build(VMat, g)[0].geometry;
  };
  const torso = mk((B) => {
      B.lathe(
        'v',
        0,
        0,
        [
          [0.2, 0.78],
          [0.19, 1.0],
          [0.24, 1.34],
          [0.17, 1.44],
          [0.07, 1.47],
        ],
        8,
        '#fff',
      );
      for (const s of [-1, 1]) B.box('v', s * 0.27, 0.82, 0, 0.1, 0.58, 0.13, '#fff');
    }),
    head = mk((B) => {
      B.lathe(
        'v',
        0,
        0,
        [
          [0.05, 1.44],
          [0.1, 1.5],
          [0.115, 1.6],
          [0.09, 1.7],
          [0, 1.73],
        ],
        8,
        '#fff',
      );
    }),
    hair = mk((B) => {
      B.lathe(
        'v',
        0,
        -0.02,
        [
          [0.125, 1.6],
          [0.115, 1.7],
          [0, 1.77],
        ],
        8,
        '#fff',
      );
      B.box('v', 0, 1.5, -0.08, 0.2, 0.18, 0.08, '#fff');
    }),
    leg = mk((B) => {
      B.box('v', 0, -0.8, 0, 0.14, 0.82, 0.17, '#fff');
      B.box('v', 0, -0.8, 0.05, 0.14, 0.08, 0.27, '#444');
    });
  pedM = [torso, head, hair, leg, leg].map((g, i) => {
    const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), n);
    m.frustumCulled = false;
    m.castShadow = i !== 2;
    world.add(m);
    return m;
  });
  const C = new THREE.Color();
  for (let i = 0; i < n; i++) {
    peds.push({ x: 0, z: 0, yaw: 0, line: null, s: 0, j: rnd(), v: rr(0.9, 1.6), k: rr(0.9, 1.06), ph: rnd() * 6 });
    const t = pick(['#2d3440', '#3f3a35', '#6b6252', '#23272b', '#5a6c80']);
    [pick(CLOTH), pick(SKIN), pick(HAIR), t, t].forEach((c, j) => pedM[j].setColorAt(i, C.set(c)));
  }
}
function updatePeds(dt, G) {
  peds.forEach((p, i) => {
    const stop = Math.hypot(p.x - G.p.x, p.z - G.p.z) < 1.3 && !G.ride && !G.gon;
    if (G.p.top) {
      // the park's own walkers stroll from one spot to another
      const [x0, z0, x1, z1] = TOPWALK;
      if (!p.top || Math.hypot(p.tx - p.x, p.tz - p.z) < 0.6) {
        if (!p.top) Object.assign(p, { x: rr(x0, x1), z: rr(z0, z1), top: true, line: null });
        p.tx = rr(x0, x1);
        p.tz = rr(z0, z1);
      }
      const y = Math.atan2(p.tx - p.x, p.tz - p.z);
      p.yaw += Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)) * Math.min(1, dt * 4);
      if (!stop) {
        p.x += Math.sin(p.yaw) * p.v * dt;
        p.z += Math.cos(p.yaw) * p.v * dt;
      }
    } else {
      if (p.top) Object.assign(p, { top: false, line: null, x: 0 });
      if (!stop) walkOn(p, dt, G.p);
    }
    p.y = p.yaw;
    if (!stop) p.ph += p.v * dt * 4.4;
    const sw = stop ? 0 : Math.sin(p.ph) * 0.5,
      bob = Math.abs(Math.cos(p.ph)) * 0.03;
    _q.setFromAxisAngle(_up, p.y);
    _s.set(p.k, p.k, p.k);
    const gy = p.line || p.top ? H(p.x, p.z) + groundAt(p.x, p.z) : -99;
    _m.compose(_v.set(p.x, gy + bob, p.z), _q, _s);
    for (let j = 0; j < 3; j++) pedM[j].setMatrixAt(i, _m);
    for (const s of [-1, 1]) {
      const q2 = _q2.setFromAxisAngle(_xx, sw * s).premultiply(_q),
        c = Math.cos(p.y),
        n = Math.sin(p.y);
      _m.compose(_v.set(p.x + c * s * 0.1, gy + 0.8 * p.k + bob, p.z - n * s * 0.1), q2, _s);
      pedM[s < 0 ? 3 : 4].setMatrixAt(i, _m);
    }
  });
  for (const m of pedM) m.instanceMatrix.needsUpdate = true;
}
const _q2 = new THREE.Quaternion(),
  _xx = new THREE.Vector3(1, 0, 0);

export {
  peds,
  LINES,
  paths,
  stops,
  buildPaths,
  buildLineside,
  arrivals,
  waitText,
  towards,
  VMat,
  CLOTH,
  SKIN,
  HAIR,
  fleet,
  signalGreen,
  Vehicle,
  carGeo,
  carGeo2,
  cars,
  carMesh,
  buildCars,
  updateCars,
  buildPeds,
  updatePeds,
};
