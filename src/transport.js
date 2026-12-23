/* Almaty Lines - rails, wires, stops, vehicles, cars and walkers */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import {
  RIVER_X,
  NS,
  EW,
  BX0,
  BX1,
  BZ0,
  BZ1,
  rnd,
  rr,
  pick,
  Batch,
  canvasTex,
  solid,
  pushOut,
  onBridge,
  blocks,
  intersections,
} from './city.js';
import { TOPWALK } from './koktobe.js';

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

/* closed path resampled every metre, with speed limits, stops and signal lines */
class Path {
  constructor(line, corners, name) {
    this.line = line;
    this.name = name;
    const raw = [],
      n = corners.length;
    for (let i = 0; i < n; i++) {
      const [px, pz] = corners[(i + n - 1) % n],
        [x, z, r] = corners[i],
        [qx, qz] = corners[(i + 1) % n];
      const a = Math.hypot(px - x, pz - z),
        b = Math.hypot(qx - x, qz - z),
        ux = (px - x) / a,
        uz = (pz - z) / a,
        vx = (qx - x) / b,
        vz = (qz - z) / b;
      const cos = clamp(ux * vx + uz * vz, -1, 1),
        th = Math.acos(cos);
      if (Math.PI - th < 0.02) {
        raw.push([x, z]);
        continue;
      }
      let t = Math.min(r / Math.tan(th / 2), a * 0.49, b * 0.49);
      const R = t * Math.tan(th / 2),
        bx = ux + vx,
        bz = uz + vz,
        bl = Math.hypot(bx, bz),
        cx = x + ((bx / bl) * R) / Math.sin(th / 2),
        cz = z + ((bz / bl) * R) / Math.sin(th / 2);
      const a0 = Math.atan2(z + uz * t - cz, x + ux * t - cx);
      let a1 = Math.atan2(z + vz * t - cz, x + vx * t - cx),
        d = a1 - a0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const k = Math.max(4, Math.ceil((Math.abs(d) * R) / 1));
      for (let j = 0; j <= k; j++) raw.push([cx + Math.cos(a0 + (d * j) / k) * R, cz + Math.sin(a0 + (d * j) / k) * R]);
    }
    raw.push(raw[0]);
    this.p = [];
    let carry = 0;
    for (let i = 0; i < raw.length - 1; i++) {
      const [x, z] = raw[i],
        [X, Z] = raw[i + 1],
        l = Math.hypot(X - x, Z - z);
      let s = carry;
      while (s < l) {
        this.p.push([x + ((X - x) * s) / l, z + ((Z - z) * s) / l]);
        s += 1;
      }
      carry = s - l;
    }
    this.len = this.p.length;
    const N = this.len;
    this.v = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const h0 = this.dir(i - 4),
        h1 = this.dir(i + 4);
      let d = Math.abs(h1 - h0);
      if (d > Math.PI) d = 2 * Math.PI - d;
      this.v[i] = d < 0.03 ? 99 : clamp(1.75 / Math.sqrt(d / 8), 3.2, 99);
    }
    this.gates = [];
    let inside = null;
    for (let i = 0; i < N; i++) {
      const [x, z] = this.p[i],
        q = intersections.find((q) => Math.abs(q.x - x) < q.n.hw + 6.5 && Math.abs(q.z - z) < q.e.hw + 6.5);
      if (q && q !== inside) this.gates.push({ s: i, ns: Math.abs(Math.cos(this.dir(i - 1))) > 0.7 });
      inside = q;
    }
    this.stops = [];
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
  addStop(name, x, z) {
    const N = this.len,
      d = this.p.map((q) => Math.hypot(q[0] - x, q[1] - z));
    for (let i = 0; i < N; i++)
      if (d[i] < 17 && d[i] <= d[(i + 1) % N] && d[i] < d[(i + N - 1) % N]) {
        if (!this.stops.some((q) => Math.abs(q.s - i) < 12))
          this.stops.push({
            name,
            s: i,
            x: this.p[i][0],
            z: this.p[i][1],
            yaw: this.dir(i),
            wait: 2 + ((rnd() * 5) | 0),
            path: this,
          });
      }
    this.stops.sort((a, b) => a.s - b.s);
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
/* keep-right loop around the given corner junctions */
function loop(c, rev) {
  if (rev) c = [...c].reverse();
  const n = c.length,
    seg = c.map((p, i) => {
      const q = c[(i + 1) % n],
        ns = p[0] === q[0],
        dx = Math.sign(q[0] - p[0]),
        dz = Math.sign(q[1] - p[1]),
        off = !ns && p[1] === 650 ? 14.2 : 5.1;
      return { ns, v: ns ? p[0] - dz * off : p[1] + dx * off };
    });
  return c.map((p, i) => {
    const a = seg[(i + n - 1) % n],
      b = seg[i];
    return [a.ns ? a.v : b.v, a.ns ? b.v : a.v, 9];
  });
}
const paths = [],
  stops = [];
function buildPaths() {
  const g = 1.7,
    r = 15.4,
    q = 12;
  paths.push(
    new Path(
      'tram',
      [
        [-600 + g, 200 + g, r],
        [-600 + g, -300 + g, q],
        [560, -300 + g, 14],
        [572, -288, 12],
        [592, -288, 11],
        [592, -312, 11],
        [572, -312, 12],
        [560, -300 - g, 14],
        [-600 - g, -300 - g, r],
        [-600 - g, 200 - g, q],
        [-862, 200 - g, 14],
        [-874, 188, 12],
        [-894, 188, 11],
        [-894, 212, 11],
        [-874, 212, 12],
        [-862, 200 + g, 14],
      ],
      'Tram 4',
    ),
  );
  const T = [
      [500, 400],
      [500, -600],
      [-100, -600],
      [-100, 400],
    ],
    U = [
      [100, 0],
      [-840, 0],
      [-840, 650],
      [-400, 650],
      [-400, 520],
      [100, 520],
    ];
  for (const k of [0, 1]) paths.push(new Path('trolley', loop(T, k), 'Trolleybus 9'));
  for (const k of [0, 1]) paths.push(new Path('bus', loop(U, k), 'Bus 2'));
  const S = {
    tram: [
      ['Dostyk Ave (Lenina)', 455, -300],
      ['Kunaev St (Karla Marksa)', 250, -300],
      ['Nazarbayev Ave (Furmanova)', 55, -300],
      ['KBTU · Old Square', -50, -300],
      ['Zheltoksan St (Mira)', -250, -300],
      ['Seifullin Ave', -445, -300],
      ['Bogenbai Batyr St', -600, -150],
      ['Zhambyl St', -600, 50],
      ['Vesnovka embankment', -670, 200],
      ['Baizakov St', -800, 200],
    ],
    trolley: [
      ['Abay – Lenina', 500, 345],
      ['Shevchenko St', 500, 150],
      ['Kabanbai Batyr St', 500, -50],
      ['Tole Bi St', 500, -250],
      ['Panfilov Park', 500, -500],
      ['Gogol – Kunaev', 250, -600],
      ['Gogol – Panfilov', 50, -600],
      ['TsUM', -100, -550],
      ['KBTU', -100, -350],
      ['Kabanbai Batyr – Opera', -100, 50],
      ['Kurmangazy St', -100, 250],
      ['Nazarbayev Ave', 55, 400],
      ['Academy of Sciences', 350, 400],
    ],
    bus: [
      ['Opera House', -30, 0],
      ['Zheltoksan St (Mira)', -250, 0],
      ['Masanchi St', -550, 0],
      ['Vesnovka · Kabanbai Batyr', -665, 0],
      ['Shevchenko St', -840, 250],
      ['Circus', -840, 455],
      ['Bukhar Zhyrau – Baizakov', -795, 650],
      ['Bukhar Zhyrau · Vesnovka', -665, 650],
      ['Botanichesky Blvd', -450, 650],
      ['Satpayev St', -250, 520],
      ['Republic Square', -50, 520],
      ['Abay Ave', 100, 450],
      ['Kurmangazy St', 100, 250],
      ['Zhambyl St (Dzhambula)', 100, 50],
    ],
  };
  for (const p of paths) {
    for (const s of S[p.line]) p.addStop(...s);
    stops.push(...p.stops);
  }
}

/* rails, overhead wires, poles and shelters */
function buildLineside(world, M) {
  const B = new Batch(),
    wires = [],
    w = (a, b) => wires.push(...a, ...b),
    poles = new Set();
  for (const p of paths) {
    const step = 2,
      N = p.len,
      tram = p.line === 'tram';
    if (p.line === 'bus') continue;
    const side = (i, o) => {
      const d = p.dir(i),
        q = p.p[((i % N) + N) % N];
      return [q[0] - Math.cos(d) * o, q[1] + Math.sin(d) * o];
    };
    for (let i = 0; i < N; i += step) {
      const j = Math.min(N, i + step);
      if (tram)
        for (const o of [-0.76, 0.76]) {
          const a = side(i, o - 0.05),
            b = side(i, o + 0.05),
            c = side(j, o + 0.05),
            d = side(j, o - 0.05);
          B.quad(
            'plain',
            [a[0], 0.022, a[1]],
            [b[0], 0.022, b[1]],
            [c[0], 0.022, c[1]],
            [d[0], 0.022, d[1]],
            [0, 1, 0],
            '#b9bcc0',
          );
          if (i % 4 === 0) {
            const e = side(i, o - 0.16),
              f = side(i, o + 0.16),
              g = side(Math.min(N, i + 4), o + 0.16),
              h = side(Math.min(N, i + 4), o - 0.16);
            B.quad(
              'plain',
              [e[0], 0.01, e[1]],
              [f[0], 0.01, f[1]],
              [g[0], 0.01, g[1]],
              [h[0], 0.01, h[1]],
              [0, 1, 0],
              '#4a4643',
            );
          }
        }
      for (const o of tram ? [0] : [-0.3, 0.3]) {
        const a = side(i, o),
          b = side(j, o);
        w([a[0], 5.75, a[1]], [b[0], 5.75, b[1]]);
      }
    }
    for (let i = 0; i < N; i += 30) {
      const d = p.dir(i),
        straight = Math.abs(Math.sin(2 * d)) < 0.05,
        q = p.p[i];
      if (!straight) continue;
      const off = tram ? 8.1 - 1.7 : 3;
      if (intersections.some((t) => Math.abs(t.x - q[0]) < 13 && Math.abs(t.z - q[1]) < 13)) continue;
      if (Math.abs(q[0] - RIVER_X) < 12) continue;
      const a = side(i, off);
      B.cyl('plain', a[0], 0, a[1], 0.12, 7, '#6f7b78', 7, 0.08);
      w(
        [a[0], 6.7, a[1]],
        [...side(i, 0)].length ? [side(i, tram ? -1.7 : -0.4)[0], 5.78, side(i, tram ? -1.7 : -0.4)[1]] : a,
      );
    }
  }
  for (const s of stops) {
    const d = s.yaw,
      rx = -Math.cos(d),
      rz = Math.sin(d),
      fx = Math.sin(d),
      fz = Math.cos(d),
      blvd = Math.abs(s.z) > 630,
      hw = blvd ? 19 - 14.2 : s.path.line === 'tram' ? 7 - 1.7 : 1.9,
      o = hw + 6.2;
    s.sx = s.x + rx * (hw + 3.6);
    s.sz = s.z + rz * (hw + 3.6);
    s.rx = rx;
    s.rz = rz;
    const cx = s.x + rx * o,
      cz = s.z + rz * o,
      L = 2.2,
      c = LINES[s.path.line].color;
    const ew = Math.abs(fx) > 0.5,
      bx = (f, y, r, sf, sy, sr, col, m = 'plain') => {
        const x = cx + fx * f + rx * r,
          z = cz + fz * f + rz * r;
        ew ? B.box(m, x, y, z, sf, sy, sr, col) : B.box(m, x, y, z, sr, sy, sf, col);
      };
    bx(0, 0.14, 0.9, 4.6, 0.75, 0.06, '#6f8a88');
    bx(0, 0.95, 0.9, 4.4, 1.35, 0.03, '#a9bcbd');
    for (const f of [-2.2, -0.75, 0.75, 2.2]) bx(f, 0.14, 0.92, 0.07, 2.35, 0.08, '#55625f');
    bx(0, 1.25, 0.86, 1.1, 0.8, 0.03, '#f1ead8');
    bx(0, 1.8, 0.845, 1.1, 0.2, 0.03, c);
    bx(0, 2.45, 0.1, 5, 0.14, 2, c);
    for (const f of [-2.2, 2.2]) bx(f, 0.14, -0.6, 0.09, 2.35, 0.09, '#7c8583');
    bx(0, 0.55, 0.55, 3.4, 0.1, 0.45, '#9b6b3e');
    for (const f of [-1.4, 1.4]) bx(f, 0.14, 0.55, 0.1, 0.42, 0.4, '#5b5b58');
    const px = s.x + rx * (hw + 0.8) + fx * 4,
      pz = s.z + rz * (hw + 0.8) + fz * 4;
    B.cyl('plain', px, 0, pz, 0.045, 3, '#d8dbdc', 6);
    s.signX = px;
    s.signZ = pz;
    solid(
      cx + rx * 0.9 - Math.abs(fx) * 2.3 - 0.1,
      cz + rz * 0.9 - Math.abs(fz) * 2.3 - 0.1,
      cx + rx * 0.9 + Math.abs(fx) * 2.3 + 0.1,
      cz + rz * 0.9 + Math.abs(fz) * 2.3 + 0.1,
    );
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
        g.fillText({ tram: 'T', trolley: 'Ш', bus: 'A' }[s.path.line] + LINES[s.path.line].no, W / 2, 76);
        g.fillStyle = '#1c1c1c';
        g.font = '700 25px "Golos Text",Arial';
        g.fillText(s.name, W / 2, 132, 244);
      },
      false,
    );
    const m = new THREE.Mesh(signGeo, new THREE.MeshLambertMaterial({ map: t })),
      back = new THREE.Mesh(signGeo, m.material);
    back.rotation.y = Math.PI;
    m.add(back);
    m.position.set(px, 2.75, pz);
    m.rotation.y = d + Math.PI;
    world.add(m);
    s.sign = m;
    {
      const h = new THREE.Group();
      s.led = h;
      h.position.set(cx - fx * 0 - rx * 0.75, 2.02, cz - rz * 0.75);
      h.rotation.y = Math.atan2(-rx, -rz);
      world.add(h);
      h.visible = false;
    }
  }
  B.build(M, world);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  world.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x23282a })));
}
const signGeo = new THREE.PlaneGeometry(1.1, 0.69);
/* arrivals: seconds until each vehicle reaches a stop, from its distance, the stops on the way and
   the junctions. The three rates per line were fitted to the game's own traffic (about 7 s off on average). */
const RATE = { tram: [0.2, 10.36, -0.61], trolley: [0.099, 18.15, 5.27], bus: [0.131, 13.54, 4.61] };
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
function vehicleMesh(kind) {
  const S = LINES[kind],
    L = S.L,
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
    this.S = LINES[path.line];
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
    this.g = vehicleMesh(this.kind);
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
    this.g.position.set(this.x, 0, this.z);
    this.g.rotation.y = this.yaw;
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
        } else if (
          intersections.some((q) => Math.abs(q.x - this.x) < q.n.hw + H && Math.abs(q.z - this.z) < q.e.hw + H)
        )
          d = 99;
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
      for (const o of fleet) if (o.free) chk(o.x, o.z, 2.6);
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
      let bad = Math.abs(this.x - RIVER_X) < 11.5 && !onBridge(this.x, this.z);
      for (const q of [-H + 1.3, 0, H - 1.3]) {
        const p = this.local(0, q);
        if (
          pushOut(p, 1.25) ||
          p.x < BX0 + 6 ||
          p.x > BX1 - 6 ||
          p.z < BZ0 + 6 ||
          p.z > BZ1 - 6 ||
          (Math.abs(p.x - RIVER_X) < 10.5 && !onBridge(p.x, p.z))
        )
          bad = true;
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
const parked = [],
  cars = [],
  lanes = new Map();
let carMesh;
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
  carMesh = new THREE.InstancedMesh(m.geometry, VMat.car, n);
  // parked along the quiet streets
  parked.geo = m.geometry;
  let q = 5;
  const pr = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (const ns of [true, false])
    for (const s of ns ? NS : EW) {
      if (s.river || s.walk || s.transit || s.tram || s.blvd) continue;
      for (let u = s.a + 24; u < s.b - 24; u += 6.6)
        for (const d of [-1, 1]) {
          if (pr() > 0.36) continue;
          if (
            intersections.some((j) => (ns ? j.x : j.z) === s.p && Math.abs((ns ? j.z : j.x) - u) < 19) ||
            (!ns && Math.abs(u - RIVER_X) < 16)
          )
            continue;
          const o = s.p + (ns ? -d : d) * 6.02,
            x = ns ? o : u,
            z = ns ? u : o;
          parked.push([
            x,
            z,
            1,
            ns ? (d > 0 ? 0 : Math.PI) : (d * Math.PI) / 2,
            0,
            [
              '#e4e2da',
              '#c9ccce',
              '#2c3035',
              '#8c2f28',
              '#31546f',
              '#8f9699',
              '#d8c9a2',
              '#4d5c4a',
              '#17191c',
              '#f3f2ee',
            ][(pr() * 10) | 0],
          ]);
          ns ? solid(x - 0.8, z - 2, x + 0.8, z + 2) : solid(x - 2, z - 0.8, x + 2, z + 0.8);
        }
    }
  carMesh.castShadow = true;
  carMesh.frustumCulled = false;
  world.add(carMesh);
  const st = [
      ...NS.filter((s) => !s.river && !s.walk).map((s) => ({ ...s, ns: true })),
      ...EW.map((s) => ({ ...s, ns: false })),
    ],
    C = new THREE.Color(),
    pal = [
      '#f0ece0',
      '#b5372c',
      '#2d5d86',
      '#d9c79a',
      '#5c7a55',
      '#c7cbcc',
      '#33373c',
      '#e08a2e',
      '#7fa7b8',
      '#7d2f36',
    ];
  for (let i = 0; i < n; i++) {
    const s = st[i % st.length],
      d = ((i / st.length) | 0) % 2 ? 1 : -1,
      off = s.blvd ? 10.4 : s.tram ? 5.2 : s.transit ? 1.9 : 3.3,
      key = s.p + '|' + s.ns + '|' + d;
    if (!lanes.has(key)) lanes.set(key, []);
    const c = {
      st: s,
      ns: s.ns,
      d,
      lane: lanes.get(key),
      u: lerp(s.a + 10, s.b - 10, rnd()),
      v: 0,
      vm: rr(8, 12),
      off: s.p + (s.ns ? -d : d) * off,
      cross: intersections
        .filter((q) => (s.ns ? q.x : q.z) === s.p)
        .map((q) => [s.ns ? q.z : q.x, (s.ns ? q.e.hw : q.n.hw) + 7]),
    };
    c.lane.push(c);
    cars.push(c);
    carMesh.setColorAt(i, C.set(pick(pal)));
  }
}
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _up = new THREE.Vector3(0, 1, 0);
function updateCars(dt, G) {
  cars.forEach((c, i) => {
    let lim = c.vm;
    const br = (d) => Math.sqrt(Math.max(0, 5 * d));
    for (const o of c.lane)
      if (o !== c) {
        const d = (o.u - c.u) * c.d;
        if (d > 0 && d < 40) lim = Math.min(lim, br(d - 5.6));
      }
    if (!signalGreen(G.time, c.ns))
      for (const [q, h] of c.cross) {
        const d = (q - c.u) * c.d - h - 2.3;
        if (d > -1 && d < 35 && br(d + 0.4) > c.v * 0.7) lim = Math.min(lim, br(d));
      }
    const x = c.ns ? c.off : c.u,
      z = c.ns ? c.u : c.off,
      look = (X, Z, r) => {
        const f = (c.ns ? Z - z : X - x) * c.d,
          l = Math.abs(c.ns ? X - x : Z - z);
        if (f > 0 && f < 16 + r && l < r + 0.4) lim = Math.min(lim, br(f - r - 3));
      };
    if (Math.abs(x - G.p.x) < 260 && Math.abs(z - G.p.z) < 260)
      for (const f of fleet) {
        if (Math.abs(f.x - x) + Math.abs(f.z - z) > 40) continue;
        for (const q of [-0.32, 0, 0.32]) {
          f.local(0, q * f.S.L, _a);
          look(_a.x, _a.z, 1.7);
        }
      }
    if (!G.ride) look(G.p.x, G.p.z, 1.1);
    c.v = c.v < lim ? Math.min(lim, c.v + 2 * dt) : Math.max(lim, c.v - 6 * dt);
    c.u += c.v * c.d * dt;
    if (c.u > c.st.b - 4) c.u = c.st.a + 5;
    if (c.u < c.st.a + 4) c.u = c.st.b - 5;
    const k = clamp(Math.min(c.u - c.st.a - 4, c.st.b - 4 - c.u) / 8, 0.01, 1);
    c.x = x;
    c.z = z;
    _q.setFromAxisAngle(_up, c.ns ? (c.d > 0 ? 0 : Math.PI) : (c.d * Math.PI) / 2);
    carMesh.setMatrixAt(i, _m.compose(_v.set(x, 0, z), _q, _s.set(k, k, k)));
  });
  carMesh.instanceMatrix.needsUpdate = true;
}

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
    peds.push({
      r: null,
      u: 0,
      d: rnd() < 0.5 ? 1 : -1,
      v: rr(0.9, 1.6),
      k: rr(0.9, 1.06),
      o: rr(4.2, 6.6),
      ph: rnd() * 6,
    });
    const t = pick(['#2d3440', '#3f3a35', '#6b6252', '#23272b', '#5a6c80']);
    [pick(CLOTH), pick(SKIN), pick(HAIR), t, t].forEach((c, j) => pedM[j].setColorAt(i, C.set(c)));
  }
}
function updatePeds(dt, G) {
  const near = G.p.top
    ? [TOPWALK]
    : blocks.filter(
        (r) => Math.abs(clamp(G.p.x, r[0], r[2]) - G.p.x) < 90 && Math.abs(clamp(G.p.z, r[1], r[3]) - G.p.z) < 90,
      );
  peds.forEach((p, i) => {
    const place = () => {
      const r = p.r,
        a = r[0] + p.o,
        b = r[1] + p.o,
        w = r[2] - r[0] - 2 * p.o,
        h = r[3] - r[1] - 2 * p.o,
        P = 2 * (w + h);
      let u = ((p.u % P) + P) % P;
      if (u < w) {
        p.x = a + u;
        p.z = b;
        p.y = Math.PI / 2;
      } else if ((u -= w) < h) {
        p.x = a + w;
        p.z = b + u;
        p.y = 0;
      } else if ((u -= h) < w) {
        p.x = a + w - u;
        p.z = b + h;
        p.y = -Math.PI / 2;
      } else {
        p.x = a;
        p.z = b + h - (u - w);
        p.y = Math.PI;
      }
      if (p.d < 0) p.y += Math.PI;
    };
    if (p.r) place();
    if (!p.r || Math.hypot(p.x - G.p.x, p.z - G.p.z) > 130) {
      p.r = pick(near) || blocks[0];
      p.u = rnd() * 600;
      place();
    }
    const stop = Math.hypot(p.x - G.p.x, p.z - G.p.z) < 1.3 && !G.ride;
    if (!stop) {
      p.u += p.v * p.d * dt;
      p.ph += p.v * dt * 4.4;
    }
    const sw = stop ? 0 : Math.sin(p.ph) * 0.5,
      bob = Math.abs(Math.cos(p.ph)) * 0.03;
    _q.setFromAxisAngle(_up, p.y);
    _s.set(p.k, p.k, p.k);
    const gy = p.r[4] || 0.14;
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
  parked,
  cars,
  carMesh,
  buildCars,
  updateCars,
  buildPeds,
  updatePeds,
};
