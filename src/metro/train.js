/* Almaty Lines - the metro train: four cars with open gangways, from docs/research/metro-line.md section 3 and the
   photos in reference/metro-line/. y 0 is the floor, level with the platform. z runs along the train, whose two ends
   are the same, so turning it round changes nothing. The door positions are estimated; their number and width are not. */
import * as THREE from 'three';
import { Batch, canvasTex } from '../city.js';
import { CLOTH, HAIR, SKIN } from '../transport.js';
import { bar, mats, panel, person, seeded } from './kit.js';

export const CAR = 19.45, // 77.8 m in four
  LEN = 77.8,
  HW = 1.34,
  IN = 1.22; // inner half width
const SILVER = '#c3c8ce',
  BLUE = '#2f62c4',
  YELLOW = '#f0b52a',
  WHITE = '#eceef0',
  ROOF = '#9ba1a8',
  DW = 0.65, // half a doorway
  DH = 1.92, // its height
  CEIL = 2.16,
  CAB = LEN / 2 - 2.3; // where the passengers' room ends

const cars = [0, 1, 2, 3].map((i) => (i - 1.5) * CAR);
/* middles of the doorways along the train */
export const DOORS = cars.flatMap((c, i) => {
  const o = i === 0 ? 1.1 : i === 3 ? -1.1 : 0; // the end cars give up room to the cab
  return [-7.2, -2.4, 2.4, 7.2].map((d) => c + d + (Math.abs(o) ? o * (Math.sign(o) === -Math.sign(d) ? 1 : 0.55) : 0));
});
const joints = [-CAR, 0, CAR];
/* benches: [z from, z to]; six seats between doors, short ones beside the gangways */
const benches = [];
{
  const cut = [-CAB, ...DOORS.flatMap((d) => [d - DW, d + DW]), CAB];
  for (let i = 0; i < cut.length; i += 2) {
    let a = cut[i] + 0.24,
      b = cut[i + 1] - 0.24;
    const j = joints.find((j) => j > a && j < b);
    for (const [p, q] of j === undefined
      ? [[a, b]]
      : [
          [a, j - 0.62],
          [j + 0.62, b],
        ]) {
      const n = Math.min(6, Math.floor((q - p) / 0.46));
      if (n > 0) benches.push([(p + q) / 2 - n * 0.23, (p + q) / 2 + n * 0.23, n]);
    }
  }
}
export const SEATS = benches.flatMap(([a, , n]) =>
  Array.from({ length: n }, (_, i) => a + 0.23 + i * 0.46).flatMap((z) => [
    [0.92, z],
    [-0.92, z],
  ]),
);
/* what a person inside bumps into, [x0, z0, x1, z1], as for the vehicles in transport.js */
export const WALLS = [
  ...benches.flatMap(([a, b]) => [
    [0.6, a, 1.4, b],
    [-1.4, a, -0.6, b],
  ]),
  ...joints.flatMap((z) => [
    [0.66, z - 0.45, 1.4, z + 0.45],
    [-1.4, z - 0.45, -0.66, z + 0.45],
  ]),
];
const seatTaken = new Set();
{
  const r = seeded(31);
  SEATS.forEach((_, i) => r() < 0.42 && seatTaken.add(i));
}
export const freeSeat = (x, z) => {
  let s = null,
    m = 1.2;
  SEATS.forEach((q, i) => {
    const d = Math.hypot(q[0] - x, q[1] - z);
    if (!seatTaken.has(i) && d < m) {
      m = d;
      s = q;
    }
  });
  return s;
};

/* the bodies, all four cars in one mesh per material */
function body() {
  const B = new Batch(false),
    out = (s, a, b, y0, y1, c, m = 'plain') =>
      B.quad(m, [s * HW, y0, a], [s * HW, y0, b], [s * HW, y1, b], [s * HW, y1, a], [s, 0, 0], c, [
        a,
        y0 / 0.8,
        b,
        y0 / 0.8,
        b,
        y1 / 0.8,
        a,
        y1 / 0.8,
      ]),
    inn = (s, a, b, y0, y1, c, m = 'plain') =>
      B.quad(m, [s * IN, y0, a], [s * IN, y0, b], [s * IN, y1, b], [s * IN, y1, a], [-s, 0, 0], c),
    glass = (s, a, b, y0, y1) =>
      B.quad('glass', [s * 1.29, y0, a], [s * 1.29, y0, b], [s * 1.29, y1, b], [s * 1.29, y1, a], [s, 0, 0], '#46565f');
  const plainSide = (s, a, b) => {
    if (b - a < 0.02) return;
    out(s, a, b, -0.62, 0.72, SILVER, 'ribs');
    out(s, a, b, 0.72, 0.9, BLUE);
    out(s, a, b, 0.9, 2.3, SILVER);
    inn(s, a, b, 0, CEIL, WHITE);
  };
  for (const s of [-1, 1]) {
    cars.forEach((c, i) => {
      const lo = i === 0 ? -LEN / 2 + 1.5 : c - CAR / 2 + 0.28,
        hi = i === 3 ? LEN / 2 - 1.5 : c + CAR / 2 - 0.28,
        ds = DOORS.slice(i * 4, i * 4 + 4);
      let z = lo;
      for (const d of [...ds, null]) {
        const a = z,
          b = d === null ? hi : d - DW,
          cab = (i === 0 && a === lo) || (i === 3 && d === null),
          w = b - a,
          win = cab ? 0 : w > 2 ? 0.55 : w > 1.1 ? 0.3 : 0;
        if (win) {
          const wa = a + win,
            wb = b - win;
          plainSide(s, a, wa);
          plainSide(s, wb, b);
          out(s, wa, wb, -0.62, 0.72, SILVER, 'ribs');
          out(s, wa, wb, 0.72, 0.9, BLUE);
          out(s, wa, wb, 0.9, 1.0, SILVER);
          out(s, wa, wb, 1.78, 2.3, SILVER);
          inn(s, wa, wb, 0, 1.0, WHITE);
          inn(s, wa, wb, 1.78, CEIL, WHITE);
          glass(s, wa, wb, 1.0, 1.78);
          for (const [p, q, y0, y1] of [
            [wa - 0.05, wa + 0.05, 0.96, 1.82],
            [wb - 0.05, wb + 0.05, 0.96, 1.82],
            [wa, wb, 0.96, 1.04],
            [wa, wb, 1.74, 1.82],
            [wa, wb, 1.5, 1.54],
          ])
            B.box('plain', s * 1.28, y0, (p + q) / 2, 0.14, y1 - y0, q - p, '#2b3036');
        } else plainSide(s, a, b);
        if (d === null) break;
        // over and beside the doorway
        out(s, d - DW, d + DW, DH, 2.3, SILVER);
        inn(s, d - DW, d + DW, DH, CEIL, WHITE);
        B.box('plain', s * 1.28, -0.05, d, 0.13, 0.055, DW * 2, '#7d8388');
        for (const e of [-1, 1]) B.box('plain', s * 1.28, 0, d + e * (DW + 0.02), 0.14, DH, 0.05, '#8f959b');
        z = d + DW;
      }
      // skirt and roof
      const R = [
        [HW, 2.3],
        [1.24, 2.46],
        [0.95, 2.58],
        [0.45, 2.63],
        [0, 2.64],
      ];
      for (let j = 0; j < 4; j++)
        B.quad(
          'plain',
          [s * R[j][0], R[j][1], lo],
          [s * R[j][0], R[j][1], hi],
          [s * R[j + 1][0], R[j + 1][1], hi],
          [s * R[j + 1][0], R[j + 1][1], lo],
          [s * (0.9 - j * 0.28), 0.3 + j * 0.3, 0],
          j ? ROOF : SILVER,
        );
    });
  }
  // ends of the cars and the gangways between them
  for (const j of joints)
    for (const e of [-1, 1]) {
      const z = j + e * 0.28;
      for (const s of [-1, 1]) {
        B.box('plain', s * 1.0, -0.6, z, 0.67, 3.1, 0.06, '#565c63');
        B.box('plain', s * 0.95, 0, z + e * 0.1, 0.55, CEIL, 0.05, WHITE);
        B.box('plain', s * 0.68, 0, j, 0.06, 2.05, 0.56, '#3a3d42');
        B.box('plain', s * 0.7, 0, z + e * 0.13, 0.09, 2.02, 0.05, '#a9aeb3');
      }
      B.box('plain', 0, 2.0, z, 1.4, 0.55, 0.1, WHITE);
      B.box('plain', 0, 2.0, z + e * 0.08, 1.3, 0.08, 0.05, '#a9aeb3');
      panel(B, 'led', 0, 2.06, z + e * 0.12, 0.8, 0.1, [0, e]);
    }
  B.box('plain', 0, 0, 0, 1.32, 0.012, LEN - 5, '#6f7378');
  B.quad('plain', [-IN, 0, -CAB], [IN, 0, -CAB], [IN, 0, CAB], [-IN, 0, CAB], [0, 1, 0], '#8b8f94');
  B.quad('plain', [-IN, CEIL, -CAB], [IN, CEIL, -CAB], [IN, CEIL, CAB], [-IN, CEIL, CAB], [0, -1, 0], '#cfd3d6');
  B.box('plain', 0, -0.95, 0, 2.3, 0.6, LEN - 3, '#26282b');
  for (const c of cars)
    for (const t of [-6.3, 6.3])
      for (const q of [-1.05, 1.05])
        for (const s of [-1, 1]) B.box('plain', s * 0.79, -1.06, c + t + q, 0.12, 0.5, 0.62, '#4b4d50');

  // inside: benches, glass screens, rails, straps, lights
  const STEEL = '#c9ced2';
  for (const [a, b, n] of benches)
    for (const s of [-1, 1]) {
      B.box('plain', s * 0.98, 0.14, (a + b) / 2, 0.44, 0.24, b - a, '#dfe2e5');
      B.box('plain', s * 0.92, 0.38, (a + b) / 2, 0.56, 0.05, b - a + 0.04, '#f2f4f5');
      B.box('plain', s * 1.18, 0.43, (a + b) / 2, 0.07, 0.56, b - a + 0.04, '#f2f4f5');
      for (let i = 0; i < n; i++) {
        const z = a + 0.23 + i * 0.46;
        B.box('plain', s * 0.9, 0.43, z, 0.44, 0.035, 0.39, '#2a63c9', 'b');
        B.box('plain', s * 1.13, 0.52, z, 0.045, 0.44, 0.37, '#2a63c9', 'b');
      }
      for (const [z, e] of [
        [a - 0.1, -1],
        [b + 0.1, 1],
      ]) {
        B.quad(
          'glass',
          [s * 0.62, 0.35, z],
          [s * IN, 0.35, z],
          [s * IN, 1.45, z],
          [s * 0.75, 1.45, z],
          [0, 0, e],
          '#2f7fae',
        );
        B.box('plain', s * 0.62, 0, z, 0.035, 1.1, 0.035, STEEL);
        bar(B, 'plain', [s * 0.62, 1.1, z], [s * 0.72, 1.5, z], 0.035, STEEL);
        bar(B, 'plain', [s * 0.72, 1.5, z], [s * IN, 1.6, z], 0.035, STEEL);
        B.box('plain', s * 0.56, 1.1, z, 0.032, CEIL - 1.1, 0.032, STEEL);
      }
    }
  for (const s of [-1, 1])
    for (const [i, c] of cars.entries()) {
      const a = i === 0 ? -CAB + 0.3 : c - CAR / 2 + 0.9,
        b = i === 3 ? CAB - 0.3 : c + CAR / 2 - 0.9;
      B.box('plain', s * 0.56, 1.92, (a + b) / 2, 0.03, 0.03, b - a, STEEL);
      B.box('glow', s * 0.86, CEIL - 0.035, (a + b) / 2, 0.24, 0.03, b - a, '#f4f8ff');
      for (let z = a + 0.4; z < b - 0.2; z += 0.55) {
        // a triangular blue handle on its strap
        B.quad(
          'two',
          [s * 0.56, 1.74, z - 0.018],
          [s * 0.56, 1.74, z + 0.018],
          [s * 0.56, 1.92, z + 0.018],
          [s * 0.56, 1.92, z - 0.018],
          [s, 0, 0],
          '#2f66cc',
        );
        for (const [p, q] of [
          [
            [0, 1.75],
            [-0.085, 1.6],
          ],
          [
            [0, 1.75],
            [0.085, 1.6],
          ],
          [
            [-0.09, 1.6],
            [0.09, 1.6],
          ],
        ])
          B.quad(
            'two',
            [s * 0.56, p[1] - 0.014, z + p[0]],
            [s * 0.56, q[1] - 0.014, z + q[0]],
            [s * 0.56, q[1] + 0.014, z + q[0]],
            [s * 0.56, p[1] + 0.014, z + p[0]],
            [s, 0, 0],
            '#2f66cc',
          );
      }
      for (const d of [-4.8, 0, 4.8]) panel(B, 'led', s * (IN - 0.03), 1.93, c + d, 0.9, 0.13, [-s, 0]);
    }
  // cab walls and noses
  for (const e of [-1, 1]) {
    B.box('plain', 0, 0, e * CAB, IN * 2, CEIL, 0.06, '#dfe2e4');
    B.box('plain', 0, 0, e * (CAB - 0.04), 0.7, 1.95, 0.03, '#b9bec3');
    B.box('plain', 0.22, 0.95, e * (CAB - 0.06), 0.06, 0.12, 0.03, '#40464c');
    panel(B, 'led', 0, 2.0, e * (CAB - 0.06), 0.8, 0.12, [0, -e]);
    nose(B, e);
  }
  return B;
}
/* the rounded silver front: blue band with two round lamps a side, black windscreen above, lit sign over it */
function nose(B, e) {
  const Z0 = LEN / 2 - 1.5,
    F = LEN / 2,
    // across the front, from one side to the other: [x at the foot, z] and how far each height leans back
    ring = (y) => {
      const back = y > 0.55 ? (y - 0.55) * 0.34 : (0.55 - y) * 0.1,
        w = y > 1.9 ? 1.34 - (y - 1.9) * 0.55 : 1.34;
      return [-1, -0.92, -0.68, -0.35, 0, 0.35, 0.68, 0.92, 1].map((u) => [
        u * w,
        y,
        e * (F - back - 0.62 * Math.pow(Math.abs(u), 3.2)),
      ]);
    },
    H = [
      [-0.85, '#8f959c'],
      [-0.42, SILVER],
      [0.12, BLUE],
      [0.78, '#14171b'],
      [1.95, '#24282d'],
      [2.32, ROOF],
      [2.6, null],
    ],
    out = (p) => [p[0], 0.15, e * 1.2];
  for (let i = 0; i + 1 < H.length; i++) {
    const a = ring(H[i][0]),
      b = ring(H[i + 1][0]);
    for (let j = 0; j < 8; j++) {
      const edge = j === 0 || j === 7;
      B.quad('steel', a[j], a[j + 1], b[j + 1], b[j], out(a[j]), i === 3 && edge ? SILVER : H[i][1]);
    }
    for (const j of [0, 8]) {
      // back to the full body
      const s = j ? 1 : -1,
        p = [s * (H[i][0] > 2.3 ? 1.24 : 1.34), H[i][0], e * Z0],
        q = [s * (H[i + 1][0] > 2.3 ? 1.1 : 1.34), H[i + 1][0], e * Z0];
      B.quad('steel', a[j], p, q, b[j], [s, 0, 0], i === 5 ? ROOF : SILVER);
    }
  }
  const top = ring(2.6);
  for (let j = 0; j < 8; j++)
    B.quad('steel', top[j], top[j + 1], [top[j + 1][0], 2.63, e * Z0], [top[j][0], 2.63, e * Z0], [0, 1, 0], ROOF);
  const disc = (m, x, y, z, r, c) => {
    for (let i = 0; i < 12; i += 2) {
      const p = (k) => {
        const t = (k / 12) * Math.PI * 2;
        return [x + Math.cos(t) * r, y + Math.sin(t) * r, z - e * Math.abs(Math.cos(t) * r) * 0.3];
      };
      B.quad(m, [x, y, z], p(i), p(i + 1), p(i + 2), [0, 0, e], c);
    }
  };
  for (const s of [-1, 1]) {
    for (const [x, y] of [
      [0.72, 0.38],
      [1.0, 0.56],
    ]) {
      const z = e * (F - 0.62 * Math.pow(x / 1.34, 3.2) + 0.035);
      disc('steel', s * x, y, z, 0.16, '#dfe3e6');
      disc('glow', s * x, y, z + e * 0.012, 0.11, '#fff6dc');
    }
    disc('glow', s * 0.98, 2.14, e * (F - 0.55 - 0.18), 0.09, '#c81f1c');
    B.box('plain', s * 1.42, 1.25, e * (Z0 + 0.35), 0.14, 0.32, 0.16, '#30343a'); // mirror pod
    B.box('plain', s * 1.345, 0.98, e * (Z0 - 0.1), 0.02, 0.8, 0.5, '#1d2125'); // the driver's side window
  }
  B.box('plain', 0, -0.72, e * (F - 0.1), 0.9, 0.34, 0.5, '#1c1e20');
  B.box('plain', 0, -0.62, e * (F + 0.22), 0.3, 0.24, 0.3, '#3d4044');
}

let kit;
function make() {
  const M = mats(),
    shared = {
      ...M,
      led: new THREE.MeshBasicMaterial({ vertexColors: true, map: ledTex() }),
    };
  const g = new THREE.Group();
  body().build(shared, g, { shadow: false });
  // riders
  const P = new Batch(false),
    r = seeded(77),
    any = (a) => a[(r() * a.length) | 0],
    who = () => [any(CLOTH), any(SKIN), any(HAIR), any(['#2d3440', '#3f3a35', '#23272b', '#5a6c80'])];
  SEATS.forEach(
    ([x, z], i) => seatTaken.has(i) && person(P, x * 0.98, 0.47, z, x > 0 ? -Math.PI / 2 : Math.PI / 2, true, who()),
  );
  for (const z of DOORS) if (r() < 0.55) person(P, r() < 0.5 ? 0.3 : -0.3, 0, z + 1.1, r() * 6, false, who());
  const riders = new THREE.Group();
  P.build(shared, riders, { shadow: false });
  // door leaves: everything that slides the same way on one side is one mesh
  const leaves = [];
  for (const s of [-1, 1])
    for (const d of [-1, 1]) {
      const D = new Batch(false);
      for (const c of DOORS) {
        const a = d < 0 ? c - DW : c + 0.005,
          b = d < 0 ? c - 0.005 : c + DW,
          x = s * 1.352,
          xi = s * 1.24,
          f = (y0, y1, p, q, col, m = 'plain') => {
            D.quad(m, [x, y0, p], [x, y0, q], [x, y1, q], [x, y1, p], [s, 0, 0], col);
            if (m !== 'glass')
              D.quad(
                m,
                [xi, y0, p],
                [xi, y0, q],
                [xi, y1, q],
                [xi, y1, p],
                [-s, 0, 0],
                y0 < 0.9 ? '#e3e6e8' : '#cfd4d8',
              );
          };
        f(-0.05, 0.72, a, b, BLUE);
        f(0.72, 0.9, a, b, YELLOW);
        f(0.9, 1.0, a, b, SILVER);
        f(1.74, DH, a, b, SILVER);
        f(1.0, 1.74, a, a + 0.12, SILVER);
        f(1.0, 1.74, b - 0.12, b, SILVER);
        f(1.0, 1.74, a + 0.12, b - 0.12, '#46565f', 'glass');
      }
      const q = new THREE.Group();
      D.build(shared, q, { shadow: false });
      leaves.push({ q, s, d });
    }
  kit = { g, riders, leaves, led: shared.led, signs: {} };
  return kit;
}
let ledC;
function ledTex() {
  const t = canvasTex(512, 64, () => {}, false);
  ledC = { t, g: t.image.getContext('2d'), v: '' };
  return t;
}
const ledText = (g, w, h, s, px) => {
  g.fillStyle = '#170f08';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#ff8a1c';
  g.font = `700 ${px}px "Golos Text",Arial`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, w / 2, h / 2 + 3, w - 16);
};
/* what the signs inside say */
export function setLed(s) {
  if (!ledC || ledC.v === s) return;
  ledC.v = s;
  ledText(ledC.g, 512, 64, s, 44);
  ledC.t.needsUpdate = true;
}
/* one drawn train; dest(dir) gives the text over the windscreen */
export class Train {
  constructor(parent, dest) {
    const K = kit || make();
    this.g = new THREE.Group();
    this.g.add(K.g.clone(), (this.riders = K.riders.clone()));
    this.leaves = K.leaves.map((l) => {
      const q = l.q.clone();
      this.g.add(q);
      return { q, s: l.s, d: l.d };
    });
    this.signs = [-1, 1].map((e) => {
      const m = new THREE.Mesh(signGeo);
      m.position.set(0, 2.14, e * (LEN / 2 - 0.505));
      m.rotation.set(-0.32, e > 0 ? 0 : Math.PI, 0, 'YXZ');
      this.g.add(m);
      return m;
    });
    this.dest = dest;
    parent.add(this.g);
  }
  /* t: a state from trainAt(); x: its track */
  place(t, x) {
    this.g.position.set(x, 0, t.z);
    this.g.rotation.y = t.dir > 0 ? 0 : Math.PI;
    for (const l of this.leaves) l.q.position.z = l.s > 0 ? l.d * t.door * 0.6 : 0; // island platforms: doors on the left
    if (this.dir !== t.dir) {
      this.dir = t.dir;
      const m = (kit.signs[t.dir] ||= new THREE.MeshBasicMaterial({
        map: canvasTex(512, 64, (g, w, h) => ledText(g, w, h, this.dest(t.dir), 40), false),
      }));
      for (const s of this.signs) s.material = m;
    }
  }
}
const signGeo = new THREE.PlaneGeometry(1.45, 0.2);
