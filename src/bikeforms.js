/* Almaty Lines - the shapes of bicycles, scooters, docks and their riders, drawn in code.
   Local frame: z points forward, +x is the rider's LEFT, y is up, the middle between the wheels is the origin.
   Sizes are estimated from photos in reference/bikes-scooters/ (see docs/research/bikes-scooters.md); no lettering. */
import * as THREE from 'three';
import { VMat } from './transport.js';

const PLAIN = 0,
  CLOTH = 1,
  TROUSERS = 2,
  SKIN = 3,
  FRAME = 4,
  LAMP = 5,
  TAIL = 6;
const C = new THREE.Color();
/* paint for each part, or one of these letters where the colour differs from bicycle to bicycle */
const ROLE = { cloth: CLOTH, trousers: TROUSERS, skin: SKIN, frame: FRAME, lamp: LAMP, tail: TAIL };

class Mold {
  constructor(own = {}) {
    Object.assign(this, { p: [], n: [], c: [], a: [], l: [], i: [], own, leg: null });
  }
  v(x, y, z, nx, ny, nz, color) {
    const role = ROLE[color] || PLAIN,
      own = role && this.own[color]; // a colour fixed now instead of per instance
    C.set(own || (role ? (role === LAMP ? '#fff3d0' : role === TAIL ? '#a01a14' : '#fff') : color));
    this.c.push(C.r, C.g, C.b);
    this.n.push(nx, ny, nz);
    if (this.leg) {
      const q = this.leg.at(x, y, z);
      this.p.push(q[0], q[1], q[2]);
      this.l.push(x, y, z);
      this.a.push(role, this.leg.part, this.leg.side);
    } else {
      this.p.push(x, y, z);
      this.l.push(0, 0, 0);
      this.a.push(own ? PLAIN : role, 0, 0);
    }
    return this.p.length / 3 - 1;
  }
  /* round bar from a to b; `wide` flattens or widens it sideways */
  tube(a, b, r0, r1, seg, color, wide = 1, cap = true) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
      u = Math.abs(d.x) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0),
      w = new THREE.Vector3().crossVectors(d, u).normalize();
    u.crossVectors(w, d);
    const ring = (q, r, n) =>
      Array.from({ length: seg + 1 }, (_, i) => {
        const t = (i / seg) * Math.PI * 2,
          s = Math.sin(t),
          c = Math.cos(t) * wide,
          x = u.x * c + w.x * s,
          y = u.y * c + w.y * s,
          z = u.z * c + w.z * s;
        return this.v(
          q[0] + x * r,
          q[1] + y * r,
          q[2] + z * r,
          ...(n ? [d.x * n, d.y * n, d.z * n] : [x, y, z]),
          color,
        );
      });
    const A = ring(a, r0),
      B = ring(b, r1);
    for (let i = 0; i < seg; i++) this.i.push(A[i], B[i + 1], B[i], A[i], A[i + 1], B[i + 1]);
    if (cap)
      for (const [q, r, n] of [
        [a, r0, -1],
        [b, r1, 1],
      ]) {
        if (r < 0.012) continue;
        const R = ring(q, r, n);
        for (let i = 1; i < seg - 1; i++) n > 0 ? this.i.push(R[0], R[i], R[i + 1]) : this.i.push(R[0], R[i + 1], R[i]);
      }
    return this;
  }
  path(pts, r, seg, color, wide) {
    for (let i = 0; i + 1 < pts.length; i++)
      this.tube(pts[i], pts[i + 1], r, r, seg, color, wide, i === 0 || i === pts.length - 2);
    return this;
  }
  /* closed soft body through rings [y, z, half width, half depth, lean forward], from the bottom up. Neighbours share
     their ring, so nothing can open between them */
  loft(rings, color, seg = 12) {
    const soft = (v) => Math.sign(v) * Math.abs(v) ** 0.85, // a little squarer than an ellipse
      P = rings.map(([y, z, rx, rz, lean]) =>
        Array.from({ length: seg + 1 }, (_, i) => {
          const t = ((i % seg) / seg) * Math.PI * 2,
            f = soft(Math.cos(t)) * rz;
          return new THREE.Vector3(soft(Math.sin(t)) * rx, y - Math.sin(lean) * f, z + Math.cos(lean) * f);
        }),
      ),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      last = rings.length - 1,
      o = P.map((R, j) =>
        R.map((q, i) => {
          a.subVectors(R[(i + 1) % seg], R[(i + seg - 1) % seg]);
          b.subVectors(P[Math.min(j + 1, last)][i], P[Math.max(j - 1, 0)][i]);
          a.cross(b).normalize();
          return this.v(q.x, q.y, q.z, a.x, a.y, a.z, color);
        }),
      );
    for (let j = 0; j < last; j++)
      for (let i = 0; i < seg; i++) {
        const [q, r, t, u] = [o[j][i], o[j][i + 1], o[j + 1][i], o[j + 1][i + 1]];
        this.i.push(q, r, u, q, u, t);
      }
    for (const [j, s] of [
      [0, -1],
      [last, 1],
    ]) {
      const l = rings[j][4],
        R = P[j].map((q) => this.v(q.x, q.y, q.z, 0, Math.cos(l) * s, Math.sin(l) * s, color));
      for (let i = 1; i < seg - 1; i++) s > 0 ? this.i.push(R[0], R[i], R[i + 1]) : this.i.push(R[0], R[i + 1], R[i]);
    }
    return this;
  }
  /* upright flat piece of any outline [z, y], seen from both sides, with an optional hole */
  plate(x, edge, color, hole = []) {
    const V = (l) => l.map(([z, y]) => new THREE.Vector2(z, y)),
      all = [...edge, ...hole],
      tris = THREE.ShapeUtils.triangulateShape(V(edge), hole.length ? [V(hole)] : []);
    for (const s of [1, -1]) {
      const o = all.map(([z, y]) => this.v(x, y, z, s, 0, 0, color));
      for (const [a, b, c] of tris) {
        const [p, q, r] = [all[a], all[b], all[c]],
          left = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]);
        left * s > 0 ? this.i.push(o[a], o[b], o[c]) : this.i.push(o[a], o[c], o[b]);
      }
    }
    return this;
  }
  /* flat piece seen from both sides */
  sheet(pts, color) {
    const a = new THREE.Vector3(...pts[0]),
      n = new THREE.Vector3(...pts[1])
        .sub(a)
        .cross(new THREE.Vector3(...pts[2]).sub(a))
        .normalize();
    for (const s of [1, -1]) {
      const o = pts.map((q) => this.v(...q, n.x * s, n.y * s, n.z * s, color));
      for (let i = 1; i < o.length - 1; i++)
        s > 0 ? this.i.push(o[0], o[i], o[i + 1]) : this.i.push(o[0], o[i + 1], o[i]);
    }
    return this;
  }
  box(cx, y0, cz, sx, sy, sz, color, tilt = 0) {
    const P = (x, y, z) => [cx + (x * sx) / 2, y0 + y * sy, cz + (z * sz) / 2 + tilt * y * sy];
    for (const [q, n] of [
      [
        [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)],
        [0, 1, 0],
      ],
      [
        [P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1)],
        [0, -1, 0],
      ],
      [
        [P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1)],
        [0, 0, 1],
      ],
      [
        [P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1)],
        [0, 0, -1],
      ],
      [
        [P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1)],
        [1, 0, 0],
      ],
      [
        [P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1)],
        [-1, 0, 0],
      ],
    ]) {
      const o = q.map((p) => this.v(...p, ...n, color));
      this.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    }
    return this;
  }
  ball(cx, cy, cz, rx, ry, rz, color, seg = 8, from = 0, to = Math.PI) {
    const rows = 5,
      o = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= seg; i++) {
        const t = from + ((to - from) * j) / rows,
          f = (i / seg) * Math.PI * 2,
          x = Math.sin(t) * Math.sin(f),
          y = Math.cos(t),
          z = Math.sin(t) * Math.cos(f);
        o.push(this.v(cx + x * rx, cy + y * ry, cz + z * rz, x, y, z, color));
      }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < seg; i++) {
        const a = o[j * (seg + 1) + i],
          b = o[j * (seg + 1) + i + 1],
          c = o[(j + 1) * (seg + 1) + i],
          d = o[(j + 1) * (seg + 1) + i + 1];
        this.i.push(a, c, d, a, d, b);
      }
    return this;
  }
  wheel(y, z, R, fine, rim, tyre = 0.022) {
    const n = fine ? 30 : 14,
      m = fine ? 6 : 3,
      P = (t, r, x) => [x, y + Math.cos(t) * r, z + Math.sin(t) * r],
      o = [];
    for (let i = 0; i <= n; i++)
      for (let k = 0; k <= m; k++) {
        const t = (i / n) * Math.PI * 2,
          f = (k / m) * Math.PI * 2,
          e = Math.cos(f),
          q = P(t, R - tyre + e * tyre, Math.sin(f) * tyre);
        o.push(this.v(...q, Math.sin(f), Math.cos(t) * e, Math.sin(t) * e, '#17181a'));
      }
    for (let i = 0; i < n; i++)
      for (let k = 0; k < m; k++) {
        const a = o[i * (m + 1) + k],
          b = o[i * (m + 1) + k + 1],
          c = o[(i + 1) * (m + 1) + k],
          d = o[(i + 1) * (m + 1) + k + 1];
        this.i.push(a, d, b, a, c, d);
      }
    if (R < 0.2) return this.tube([-0.03, y, z], [0.03, y, z], R * 0.62, R * 0.62, 8, rim);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        b = ((i + 1) / n) * Math.PI * 2;
      this.sheet(
        [P(a, R - tyre * 2.7, 0), P(a, R - tyre * 1.6, 0), P(b, R - tyre * 1.6, 0), P(b, R - tyre * 2.7, 0)],
        rim,
      );
    }
    for (let i = 0, k = fine ? 18 : 6; i < k; i++) {
      const a = (i / k) * Math.PI * 2 + 0.2,
        w = fine ? 0.004 : 0.012,
        s = (i % 2 ? 1 : -1) * 0.02;
      if (fine) this.tube(P(a, 0.02, s), P(a, R - tyre * 2, 0), 0.0018, 0.0018, 3, '#c9cdd0', 1, false);
      else
        this.sheet(
          [P(a - w * 2, 0.03, 0), P(a - w / 3, R - 0.05, 0), P(a + w / 3, R - 0.05, 0), P(a + w * 2, 0.03, 0)],
          '#aeb3b6',
        );
    }
    return this.tube([-0.045, y, z], [0.045, y, z], 0.025, 0.025, 6, '#8d9294');
  }
  build() {
    const g = new THREE.BufferGeometry(),
      A = (k, a, s = 3) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    A('position', this.p);
    A('normal', this.n);
    A('color', this.c);
    A('aPart', this.a);
    A('aLeg', this.l);
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

const WB = 0.53, // half the wheelbase
  WR = 0.325;
const GREEN = '#8cc63f',
  BLUE = '#1f3f9a',
  SILVER = '#a9afb3',
  TEAL = '#17a398';
export const GRIP = { city: [0.27, 1.09, 0.22], own: [0.28, 1.03, 0.36], scooter: [0.25, 1.13, 0.29] };
/* the steering axis, along the head tube: a point on it [y, z], and how far forward it goes for each metre up */
export const STEER = { city: [0.9, 0.36, -0.27], own: [0.7, 0.4, -0.306], scooter: [0.26, 0.445, -0.161] };
/* where the player's cuff ends and the arm begins; x is 1 for the left hand, -1 for the right */
export const wrist = (kind, x) => [x * (GRIP[kind][0] + 0.012), GRIP[kind][1] + 0.03, GRIP[kind][2] - 0.12];

/* the city bicycle's rear panel: metres forward of and above the hub */
const GUARD = {
  top: [
    [0.242, 0.262],
    [0.183, 0.321],
    [0.087, 0.364],
    [-0.025, 0.378],
    [-0.138, 0.361],
    [-0.25, 0.319],
    [-0.357, 0.243],
  ],
  under: [
    [-0.244, 0.24],
    [-0.194, 0.213],
    [-0.003, 0.085],
    [0.037, 0.07],
    [0.143, 0.083],
    [0.169, 0.13],
    [0.225, 0.22],
  ],
  greenTop: [
    [0.226, 0.262],
    [0.16, 0.307],
    [0.07, 0.344],
    [-0.025, 0.356],
    [-0.126, 0.343],
    [-0.239, 0.305],
    [-0.32, 0.2565],
  ],
  greenUnder: [
    [-0.242, 0.253],
    [-0.19, 0.226],
    [-0.018, 0.11],
    [0.025, 0.139],
    [0.098, 0.147],
    [0.132, 0.17],
    [0.205, 0.234],
  ],
};
/* what does not turn with the handlebar */
function body(m, kind, fine) {
  const s = fine ? 10 : 5;
  if (kind === 'scooter') {
    m.box(0, 0.13, -0.04, 0.2, 0.055, 0.66, '#2b3033');
    m.box(0, 0.186, -0.05, 0.17, 0.006, 0.52, '#14171a');
    m.box(0, 0.115, -0.04, 0.205, 0.03, 0.62, TEAL);
    m.tube([0, 0.17, 0.27], [0, 0.27, 0.43], 0.035, 0.03, s, TEAL);
    m.tube([0, 0.25, 0.447], [0, 0.37, 0.427], 0.044, 0.042, s, TEAL); // the head, which the column turns in
    m.wheel(0.115, -0.44, 0.115, fine, '#3a4043', 0.03);
    m.sheet(
      [
        [-0.045, 0.2, -0.34],
        [0.045, 0.2, -0.34],
        [0.045, 0.25, -0.46],
        [-0.045, 0.25, -0.46],
      ],
      '#22272a',
    );
    m.sheet(
      [
        [-0.045, 0.25, -0.46],
        [0.045, 0.25, -0.46],
        [0.045, 0.2, -0.57],
        [-0.045, 0.2, -0.57],
      ],
      '#22272a',
    );
    m.box(0, 0.2, -0.58, 0.07, 0.03, 0.015, 'tail');
    return m;
  }
  const bb = [0, 0.29, -0.05],
    rear = [0, WR, -WB];
  m.wheel(WR, -WB, WR, fine, '#c3c8ca');
  if (kind === 'city') {
    // the head tube, on the steering axis, and one thick step-through tube curving down from it
    m.tube([0, 0.7, 0.414], [0, 0.92, 0.355], 0.035, 0.035, s, SILVER);
    m.path(
      [
        [0, 0.81, 0.384],
        [0, 0.68, 0.29],
        [0, 0.52, 0.17],
      ],
      0.036,
      s,
      SILVER,
    );
    m.path(
      [
        [0, 0.74, 0.333],
        [0, 0.68, 0.29],
        [0, 0.56, 0.2],
      ],
      0.0385,
      s,
      BLUE,
    );
    m.path(
      [
        [0, 0.52, 0.17],
        [0, 0.36, 0.05],
        [0, 0.3, -0.08],
      ],
      0.036,
      s,
      SILVER,
    );
    m.tube([0, 0.3, -0.05], [0, 0.72, -0.2], 0.022, 0.02, s, SILVER);
    for (const x of [-0.055, 0.055])
      m.path(
        [
          [x * 0.5, 0.3, -0.06],
          [x, 0.33, -0.3],
          [x, WR, -WB],
        ],
        0.014,
        s - 1,
        SILVER,
      );
    m.box(0.062, 0.24, -0.27, 0.02, 0.12, 0.46, '#1b1d1f');
    // solid rear panel, outline measured from station-2019.jpg: green, bordered dark blue, down to just above the hub
    const curve = (pts, n) =>
        new THREE.SplineCurve(pts.map(([f, u]) => new THREE.Vector2(f - WB, u + WR)))
          .getPoints(n)
          .map((q) => [q.x, q.y]),
      at = (pts) => pts.map(([f, u]) => [f - WB, u + WR]),
      n = fine ? 20 : 9,
      top = curve(GUARD.top, n),
      edge = [...top, ...at(GUARD.under)],
      field = [...curve(GUARD.greenTop, n), ...at(GUARD.greenUnder)];
    for (const x of [-0.06, 0.06]) m.plate(x, edge, '#18264f', field).plate(x, field, GREEN);
    for (let i = 0; i < n; i++) {
      const [a, b] = [top[i], top[i + 1]];
      m.sheet(
        [
          [-0.06, a[1], a[0]],
          [0.06, a[1], a[0]],
          [0.06, b[1], b[0]],
          [-0.06, b[1], b[0]],
        ],
        '#18264f',
      );
    }
    m.box(0, WR + 0.265, -WB - 0.342, 0.06, 0.05, 0.04, 'tail', 1.4); // the light lies on the panel's edge, behind
  } else {
    const head = [0, 0.84, 0.36],
      low = [0, 0.74, 0.39],
      seat = [0, 0.76, -0.19];
    m.tube(head, [0, 0.72, -0.18], 0.017, 0.017, s, 'frame');
    m.tube(low, bb, 0.021, 0.021, s, 'frame');
    m.tube(bb, seat, 0.018, 0.018, s, 'frame');
    m.tube([0, 0.7, 0.4], [0, 0.88, 0.345], 0.024, 0.024, s, 'frame');
    for (const x of [-0.05, 0.05]) {
      m.tube([x * 0.5, 0.29, -0.06], [x, WR, -WB], 0.01, 0.01, s - 1, 'frame');
      m.tube([x * 0.3, 0.72, -0.18], [x, WR, -WB], 0.009, 0.009, s - 1, 'frame');
    }
    m.box(0, 0.62, -0.272, 0.05, 0.035, 0.025, 'tail', 0.93); // on the seat stays
  }
  m.tube([0, 0.7, -0.18], [0, 0.89, -0.24], 0.013, 0.013, s, '#b9bec1');
  // saddle: wide behind, narrow nose
  m.sheet(
    [
      [-0.09, 0.935, -0.36],
      [0.09, 0.935, -0.36],
      [0.075, 0.93, -0.22],
      [0.022, 0.925, -0.06],
      [-0.022, 0.925, -0.06],
      [-0.075, 0.93, -0.22],
    ],
    '#1b1c1e',
  );
  m.box(0, 0.88, -0.28, 0.15, 0.05, 0.15, '#1b1c1e');
  m.box(0, 0.89, -0.14, 0.05, 0.035, 0.16, '#1b1c1e');
  m.tube([-0.045, 0.29, -0.05], [-0.055, 0.29, -0.05], 0.09, 0.09, fine ? 18 : 8, '#34393c');
  if (!fine)
    for (const x of [-1, 1]) {
      m.tube([x * 0.07, 0.29, -0.05], [x * 0.08, 0.29 - x * 0.12, -0.05 + x * 0.12], 0.01, 0.01, 4, '#54595c');
      m.box(x * 0.13, 0.28 - x * 0.12, -0.05 + x * 0.12, 0.09, 0.02, 0.07, '#22262a');
    }
  return m;
}
/* what turns: fork, front wheel, handlebar */
function front(m, kind, fine) {
  const s = fine ? 10 : 5,
    [gx, gy, gz] = GRIP[kind];
  if (kind === 'scooter') {
    m.wheel(0.115, 0.47, 0.115, fine, '#3a4043', 0.03);
    m.tube([0, 0.26, 0.445], [0, 1.1, 0.31], 0.034, 0.028, fine ? 12 : 6, TEAL);
    for (const x of [-0.045, 0.045]) m.tube([x, 0.115, 0.47], [x * 0.7, 0.28, 0.445], 0.012, 0.014, s - 1, '#2b3033');
    m.sheet(
      [
        [-0.045, 0.24, 0.36],
        [0.045, 0.24, 0.36],
        [0.045, 0.26, 0.5],
        [-0.045, 0.26, 0.5],
      ],
      '#22272a',
    );
    m.sheet(
      [
        [-0.045, 0.26, 0.5],
        [0.045, 0.26, 0.5],
        [0.045, 0.17, 0.6],
        [-0.045, 0.17, 0.6],
      ],
      '#22272a',
    );
    m.box(0, 1.075, 0.33, 0.08, 0.05, 0.05, '#22272a');
    m.box(0, 1.0, 0.36, 0.05, 0.045, 0.03, 'lamp');
    m.box(0, 1.13, 0.29, 0.085, 0.022, 0.09, '#1c2023');
    m.box(0, 1.152, 0.285, 0.06, 0.002, 0.055, '#3f5f66');
    m.tube([0.065 - gx, gy, 0.305], [gx - 0.065, gy, 0.305], 0.014, 0.014, s, '#2b3033');
  } else {
    m.wheel(WR, WB, WR, fine, '#c3c8ca');
    for (const x of [-0.05, 0.05])
      m.path(
        [
          [x, WR, WB],
          [x, 0.66, 0.44],
          [x * 0.35, 0.705, 0.4],
        ],
        0.013,
        s - 1,
        kind === 'city' ? SILVER : 'frame',
      );
    const n = fine ? 12 : 6;
    if (kind === 'city')
      for (let i = 0; i < n; i++) {
        const P = (k, x) => {
          const a = -0.9 + (2.5 * k) / n;
          return [x, WR + Math.cos(a) * 0.355, WB - Math.sin(a) * 0.355];
        };
        m.sheet([P(i, -0.035), P(i, 0.035), P(i + 1, 0.035), P(i + 1, -0.035)], '#18264f');
      }
    m.tube(
      [0, 0.72, kind === 'city' ? 0.409 : 0.394],
      [0, kind === 'city' ? 1.04 : 0.97, kind === 'city' ? 0.322 : 0.317],
      kind === 'city' ? 0.024 : 0.015,
      0.018,
      s,
      SILVER,
    );
    if (kind === 'city') {
      // the open carrier moulded round the head
      const b = [
          [0.1, 0.8, 0.44],
          [0.1, 0.84, 0.6],
          [0.15, 1.03, 0.68],
          [0.15, 1.06, 0.42],
        ],
        o = b.map(([x, y, z]) => [-x, y, z]);
      m.sheet(b, BLUE).sheet(o, BLUE);
      m.sheet([b[0], b[1], o[1], o[0]], '#15171a');
      m.sheet([b[1], [0.115, 0.9, 0.62], [-0.115, 0.9, 0.62], o[1]], '#15171a');
      m.path([b[3], b[2], o[2], o[3]], 0.011, s - 1, '#15171a');
      m.box(0, 0.76, 0.5, 0.06, 0.045, 0.03, 'lamp');
      m.path(
        [
          [-0.13, 1.09, 0.31],
          [-0.05, 1.055, 0.33],
          [0.05, 1.055, 0.33],
          [0.13, 1.09, 0.31],
        ],
        0.015,
        s,
        SILVER,
      );
      for (const x of [-1, 1]) m.tube([x * 0.13, 1.09, 0.31], [x * 0.2, gy, gz + 0.045], 0.014, 0.014, s, SILVER);
    } else {
      m.tube([0.065 - gx, gy, 0.375], [gx - 0.065, gy, 0.375], 0.014, 0.014, s, '#2a2d30');
      m.tube([0, 0.97, 0.317], [0, 1.03, 0.375], 0.02, 0.02, s, '#2a2d30');
      m.box(0, 0.94, 0.4, 0.045, 0.045, 0.04, 'lamp');
    }
  }
  const back = kind === 'city' ? 0.045 : 0.012;
  for (const x of [-1, 1]) {
    m.tube([x * (gx - 0.07), gy, gz + back], [x * (gx + 0.06), gy, gz - back], 0.017, 0.017, s, '#16181a');
    m.tube(
      [x * (gx - 0.1), gy - 0.005, gz + back + 0.03],
      [x * (gx + 0.03), gy - 0.02, gz + 0.055],
      0.005,
      0.004,
      4,
      '#8d9294',
    );
  }
  if (fine) {
    // the bell, by the left thumb
    m.ball(gx - 0.12, gy + 0.018, gz + back, 0.027, 0.022, 0.027, '#d4d8da', 12, 0, Math.PI / 2);
    m.tube([gx - 0.12, gy, gz + back], [gx - 0.12, gy + 0.018, gz + back], 0.02, 0.026, 10, '#3a3f42');
  }
  return m;
}
/* the player's own hands and cuffs, which go with the grips */
function hands(m, kind) {
  const [gx, gy, gz] = GRIP[kind];
  for (const x of [-1, 1]) {
    const w = [x * (gx + 0.005), gy + 0.022, gz - 0.075];
    m.ball(x * gx, gy + 0.024, gz - 0.018, 0.045, 0.022, 0.05, 'skin', 12);
    for (let i = 0; i < 4; i++) {
      const fx = x * (gx - 0.034 + i * 0.022);
      m.path(
        [
          [fx, gy + 0.028, gz + 0.012],
          [fx, gy + 0.018, gz + 0.036],
          [fx, gy - 0.012, gz + 0.034],
          [fx, gy - 0.024, gz + 0.008],
        ],
        0.0105,
        7,
        'skin',
      );
      m.ball(fx, gy + 0.022, gz + 0.03, 0.0115, 0.0115, 0.0115, 'skin', 6);
    }
    m.path(
      [
        [x * (gx - 0.03), gy + 0.02, gz - 0.03],
        [x * (gx - 0.055), gy + 0.022, gz - 0.002],
        [x * (gx - 0.056), gy + 0.008, gz + 0.024],
      ],
      0.0125,
      7,
      'skin',
    );
    m.tube([x * gx, gy + 0.024, gz - 0.04], w, 0.03, 0.026, 10, 'skin', 1.2);
    m.tube(w, wrist(kind, x), 0.036, 0.04, 12, 'cloth', 1.1);
  }
  return m;
}

/* ---------- the rider ---------- */
const HIP = [0.97, -0.2],
  CRANK = [0.29, -0.05, 0.16],
  LEG = 0.42;
/* thigh, shin and foot of a pedalling leg: twin of the vertex shader below */
function pedal(phase, side) {
  const a = phase + (side > 0 ? 0 : Math.PI),
    ay = CRANK[0] + Math.cos(a) * CRANK[2] + 0.085,
    az = CRANK[1] + Math.sin(a) * CRANK[2] - 0.05,
    dy = ay - HIP[0],
    dz = az - HIP[1],
    d = Math.hypot(dy, dz),
    k = Math.sqrt(Math.max(0, LEG * LEG - (d * d) / 4)),
    ky = HIP[0] + dy / 2 - (dz / d) * -k,
    kz = HIP[1] + dz / 2 - (dy / d) * k;
  return { ay, az, ky, kz };
}
function legs(m) {
  for (const side of [1, -1]) {
    const q = pedal(0, side),
      on = (part, y0, z0, y1, z1) => {
        const l = Math.hypot(y1 - y0, z1 - z0),
          uy = (y1 - y0) / l,
          uz = (z1 - z0) / l;
        m.leg = { part, side, at: (x, y, z) => [x, y0 + uy * y - uz * z, z0 + uz * y + uy * z] };
      };
    on(1, ...HIP, q.ky, q.kz);
    m.ball(side * 0.085, 0, 0, 0.085, 0.085, 0.085, 'trousers', 8);
    m.tube([side * 0.085, 0, 0], [side * 0.095, LEG, 0], 0.085, 0.06, 8, 'trousers', 1, false);
    m.ball(side * 0.095, LEG, 0, 0.061, 0.061, 0.061, 'trousers', 8);
    on(2, q.ky, q.kz, q.ay, q.az);
    m.tube([side * 0.095, 0, 0], [side * 0.1, LEG - 0.02, 0], 0.06, 0.045, 8, 'trousers');
    m.leg = { part: 3, side, at: (x, y, z) => [x, y + q.ay, z + q.az] };
    m.box(side * 0.105, -0.08, 0.05, 0.085, 0.07, 0.25, '#2a2a2c');
    m.leg = null;
  }
  return m;
}
function standing(m) {
  for (const side of [1, -1]) {
    const z = side * 0.12 - 0.05;
    m.ball(side * 0.085, 0.99, -0.14, 0.085, 0.06, 0.085, 'trousers', 8); // round, seen from above
    m.tube([side * 0.085, 0.99, -0.14], [side * 0.075, 0.6, -0.06 + side * 0.07], 0.085, 0.062, 8, 'trousers');
    m.ball(side * 0.075, 0.6, -0.06 + side * 0.07, 0.063, 0.063, 0.063, 'trousers', 8);
    m.tube([side * 0.075, 0.6, -0.06 + side * 0.07], [side * 0.05, 0.27, z], 0.062, 0.048, 8, 'trousers');
    m.box(side * 0.05, 0.19, z + 0.05, 0.085, 0.08, 0.26, '#2a2a2c');
  }
  return m;
}
function person(m, kind) {
  const up = kind === 'scooter',
    [gx, gy, gz] = GRIP[kind],
    hem = up ? [0.92, -0.14] : [1.02, -0.2],
    neck = up ? [0, 1.47, -0.1] : [0, 1.46, kind === 'city' ? -0.03 : 0.05],
    lean = Math.atan2(neck[2] - hem[1], neck[1] - hem[0]),
    // a ring of the jacket: t runs from the hem to the collar along a slightly rounded back
    ring = (t, rx, rz) => [
      hem[0] + (neck[1] - hem[0]) * t,
      hem[1] + (neck[2] - hem[1]) * t - Math.sin(t * Math.PI) * 0.02,
      rx,
      rz,
      lean,
    ];
  // hips in trousers: under the hem when standing, on the saddle when seated; the thighs start inside them
  m.loft(
    up
      ? [
          [0.85, -0.14, 0.13, 0.08, 0],
          [0.88, -0.14, 0.162, 0.112, 0],
          [1, -0.14, 0.162, 0.115, 0],
        ]
      : [
          [0.925, -0.22, 0.12, 0.09, 0],
          [0.955, -0.22, 0.158, 0.118, 0],
          [1.01, -0.215, 0.162, 0.118, lean / 2],
          [1.07, -0.19, 0.14, 0.095, lean],
        ],
    'trousers',
  );
  m.loft(
    [
      ring(0, 0.172, 0.124),
      ring(0.03, 0.184, 0.136),
      ring(0.35, 0.168, 0.122),
      ring(0.64, 0.184, 0.13),
      ring(0.82, 0.182, 0.112),
      ring(0.92, 0.125, 0.082),
      ring(1, 0.064, 0.062),
    ],
    'cloth',
  );
  m.tube([0, neck[1] - 0.03, neck[2] - 0.005], [0, neck[1] + 0.11, neck[2] + 0.03], 0.05, 0.048, 8, 'skin');
  const h = [0, neck[1] + 0.16, neck[2] + 0.04];
  m.ball(...h, 0.078, 0.115, 0.095, 'skin', 10);
  m.ball(h[0], h[1] + 0.025, h[2] - 0.018, 0.088, 0.108, 0.1, '#2a211c', 10, 0, 1.75);
  m.box(0, h[1] - 0.012, h[2] + 0.092, 0.024, 0.036, 0.02, 'skin');
  for (const x of [-1, 1]) {
    const sh = [x * 0.17, neck[1] - 0.085, neck[2] - 0.02],
      el = [x * 0.27, (sh[1] + gy) / 2 - 0.09, (sh[2] + gz) / 2 - 0.05];
    m.ball(...sh, 0.06, 0.06, 0.06, 'cloth', 8);
    m.tube(sh, el, 0.058, 0.046, 8, 'cloth', 1, false);
    m.ball(...el, 0.047, 0.047, 0.047, 'cloth', 8);
    m.tube(el, [x * gx, gy + 0.03, gz - 0.06], 0.046, 0.034, 8, 'cloth');
    m.ball(x * gx, gy + 0.02, gz - 0.01, 0.045, 0.034, 0.055, 'skin', 7);
  }
  return m;
}

/* ---------- the pieces the game asks for ---------- */
export const parked = (kind) => front(body(new Mold(), kind, false), kind, false).build();
export function ridden(kind) {
  const m = front(body(new Mold(), kind, false), kind, false);
  return person(kind === 'scooter' ? standing(m) : legs(m), kind).build();
}
/* the player's bicycle in two pieces, in its own colour, the parts of a sleeve, and the legs under the camera.
   The arms are apart because they reach from shoulders that stay put to hands that turn: `limb` is a metre of sleeve
   along y, to be stretched between two points, and `joint` closes its ends */
export const mine = (kind, frame) => {
  const own = { frame, skin: '#d9a883', cloth: '#3c4a5c' };
  return {
    body: body(new Mold(own), kind, true).build(),
    front: hands(front(new Mold(own), kind, true), kind).build(),
    limb: new Mold(own).tube([0, 0, 0], [0, 1, 0], 0.044, 0.04, 12, 'cloth', 1, false).build(),
    joint: new Mold(own).ball(0, 0, 0, 0.045, 0.045, 0.045, 'cloth', 12).build(),
    legs: (kind === 'scooter' ? standing(new Mold()) : legs(new Mold())).build(),
  };
};
/* one place in a docking station: a piece of the plate strip and its leaning post */
export function dock() {
  const m = new Mold();
  m.box(0, 0, 0.35, 0.7, 0.05, 1.05, '#b9bcba');
  m.box(0.17, 0.05, 0.62, 0.17, 0.78, 0.2, '#8f9698', -0.42);
  m.box(0.17, 0.09, 0.515, 0.15, 0.72, 0.004, GREEN, -0.42);
  m.box(0.256, 0.09, 0.62, 0.004, 0.72, 0.17, GREEN, -0.42);
  m.box(0.084, 0.09, 0.62, 0.004, 0.72, 0.17, GREEN, -0.42);
  m.box(0.17, 0.62, 0.288, 0.11, 0.09, 0.006, '#f1f3ee', -0.42);
  m.tube([0.17, 0.05, 0.62], [0.17, 0.09, 0.61], 0.15, 0.11, 10, '#8f9698');
  return m.build();
}
export function terminal() {
  const m = new Mold();
  m.box(0, 0, 0, 0.9, 0.05, 0.9, '#b9bcba');
  m.box(0, 0.05, 0, 0.6, 1.95, 0.3, '#8d9496');
  m.box(0, 2, 0, 0.6, 0.13, 0.22, '#a7adaf', 0.1);
  m.box(0, 0.55, -0.153, 0.48, 1.05, 0.006, GREEN);
  m.box(0, 1.66, -0.153, 0.48, 0.14, 0.006, '#eef0ea');
  m.box(0, 1.2, -0.158, 0.26, 0.2, 0.006, '#20282c');
  for (let i = 0; i < 5; i++) m.box(0, 0.66 + i * 0.09, -0.158, 0.38, 0.035, 0.004, '#d9eebd');
  m.ball(0, 2.13, 0, 0.07, 0.09, 0.07, '#17191b', 10, 0, Math.PI / 2);
  m.tube([0.18, 0.05, 0.24], [0.18, 3, 0.24], 0.032, 0.032, 8, '#9aa0a2');
  m.box(0.18, 2.98, 0.24, 0.62, 0.04, 0.62, '#5c6468');
  m.box(0.18, 3.021, 0.24, 0.56, 0.004, 0.56, '#16233c');
  return m.build();
}
export const hoop = () =>
  new Mold()
    .path(
      [
        [0, 0, -0.35],
        [0, 0.62, -0.35],
        [0, 0.75, -0.24],
        [0, 0.75, 0.24],
        [0, 0.62, 0.35],
        [0, 0, 0.35],
      ],
      0.024,
      6,
      '#8b9092',
    )
    .build();
/* outline of a scooter bay for one scooter; the real paint is unknown (estimated) */
export function bay() {
  const m = new Mold(),
    up = (x0, z0, x1, z1) => {
      const o = [
        [x0, z0],
        [x0, z1],
        [x1, z1],
        [x1, z0],
      ].map(([x, z]) => m.v(x, 0.022, z, 0, 1, 0, '#e9e8e2'));
      m.i.push(o[0], o[1], o[2], o[0], o[2], o[3]);
    };
  up(-0.325, 0.9, 0.325, 1);
  up(-0.325, -1, 0.325, -0.9);
  up(-0.325, -0.9, -0.29, 0.9);
  up(0.29, -0.9, 0.325, 0.9);
  return m.build();
}

/* one material for all of it. Instances carry their colours, and the legs of a cyclist turn in the shader */
export function material() {
  const m = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x2c2c2c, shininess: 38 });
  m.emissive = VMat.v.emissive; // people glow a little under street lamps, all alike
  m.userData.night = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = m.userData.night;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec3 aPart,aLeg;varying vec3 vGlow;
#ifdef USE_INSTANCING
attribute vec4 iCloth;attribute vec3 iLeg,iSkin,iFrame;
#endif`,
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
float part=aPart.x;vGlow=part>5.5?vec3(1.,.06,.03):part>4.5?vec3(1.,.9,.7):vec3(0.);
#ifdef USE_INSTANCING
if(part>.5&&part<1.5)vColor*=iCloth.rgb;else if(part>1.5&&part<2.5)vColor*=iLeg;else if(part>2.5&&part<3.5)vColor*=iSkin;else if(part>3.5&&part<4.5)vColor*=iFrame;
#endif`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
vec2 legO=vec2(0.),legU=vec2(1.,0.);
#ifdef USE_INSTANCING
if(aPart.y>.5){float a=iCloth.w+(aPart.z>0.?0.:3.14159);
vec2 hip=vec2(${HIP}),an=vec2(${CRANK[0]}+cos(a)*${CRANK[2]}+.085,${CRANK[1]}+sin(a)*${CRANK[2]}-.05),d=an-hip;
float l=length(d),k=sqrt(max(0.,${LEG * LEG}-l*l/4.));vec2 kn=hip+d*.5+vec2(d.y,-d.x)/l*k;
if(aPart.y>2.5)legO=an;
else{legO=aPart.y<1.5?hip:kn;legU=normalize(aPart.y<1.5?kn-hip:an-kn);}
objectNormal.yz=legU*objectNormal.y+vec2(-legU.y,legU.x)*objectNormal.z;}
#endif`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
if(aPart.y>.5)transformed=vec3(aLeg.x,legO+legU*aLeg.y+vec2(-legU.y,legU.x)*aLeg.z);
#endif`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;varying vec3 vGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow*uNight*1.6;',
      );
  };
  return m;
}
