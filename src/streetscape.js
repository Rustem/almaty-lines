/* Almaty Lines - what makes a street of this city: aryks with their slabs, the rivers in stepped concrete, paint on the
   road, railings and fences. Built into the meshes of a near chunk (chunks.js) from the lines tools/osm/bake.py wrote.
   Shapes and sizes are estimates from docs/research/streetscape.md; positions say in bake.py which are mapped. */
import * as THREE from 'three';
import { H, KERB, map } from './map.js';
import { canvasTex, col, dress } from './city.js';

export const LIP = 0.03; // the rim of an aryk stands this much above the ground
const deep = (w) => (w > 1.2 ? 0.75 : w > 0.6 ? 0.45 : 0.27);

export function streetMaterials(M) {
  const decal = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  M.mark = dress(new THREE.MeshLambertMaterial({ vertexColors: true, ...decal }), 'mark', 0.55);
  M.brook = M.water.clone(); // aryk water: the same moving picture, but it can dry up in winter
  M.brook.color.set(0x8c9184); // meltwater, silty; the houses and trees above leave little sky in it
  M.brook.reflectivity = 0.16;
  M.rail = new THREE.MeshLambertMaterial({
    vertexColors: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    map: canvasTex(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#fff';
      for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 5, 8, 5, h - 18);
      g.fillRect(0, 4, w, 9);
      g.fillRect(0, h - 24, w, 7);
      g.fillRect(0, 0, 9, h);
    }),
  });
  for (const k of ['mark', 'brook', 'rail']) M[k].userData.noCast = true;
}

/* a four-cornered face; the order of the corners does not matter for lighting, `n` says which way it looks */
function face(out, mat, p, n, color, uv, gy) {
  const b = out.buf(mat),
    c = col(color),
    [a, q, , s] = p,
    u = [q[0] - a[0], q[1] - a[1], q[2] - a[2]],
    w = [s[0] - a[0], s[1] - a[1], s[2] - a[2]];
  let x = u[1] * w[2] - u[2] * w[1],
    y = u[2] * w[0] - u[0] * w[2],
    z = u[0] * w[1] - u[1] * w[0];
  const l = Math.hypot(x, y, z) || 1,
    d = x * n[0] + y * n[1] + z * n[2] < 0 ? -1 : 1;
  x *= d / l;
  y *= d / l;
  z *= d / l;
  const o = b.k;
  p.forEach((v, i) => {
    const t = uv ? uv[i] : [(v[0] + v[1]) / 4, (v[2] + v[1]) / 4];
    out.v(b, v[0], v[1], v[2], x, y, z, t[0], t[1], c, gy ?? v[1] - 0.1);
  });
  d > 0 ? b.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : b.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
}

/* where a line crosses the folds of the ground, so that long flat things can bend there: fractions 0..1 */
export function folds(ax, az, bx, bz) {
  const t = [0, 1],
    S = map.cell || 64;
  for (const [a, b] of [
    [ax, bx],
    [az, bz],
    [ax + az, bx + bz],
  ])
    for (let k = Math.ceil(Math.min(a, b) / S); k * S < Math.max(a, b); k++) t.push((k * S - a) / (b - a));
  return t.sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 0.002);
}
/* a polyline from chunk decimetres to metres, with a point at every fold */
function follow(q, from, ox, oz) {
  const P = [[ox + q[from] / 10, oz + q[from + 1] / 10]];
  for (let i = from; i + 3 < q.length; i += 2) {
    const [ax, az, bx, bz] = [ox + q[i] / 10, oz + q[i + 1] / 10, ox + q[i + 2] / 10, oz + q[i + 3] / 10];
    for (const t of folds(ax, az, bx, bz)) if (t > 0) P.push([ax + (bx - ax) * t, az + (bz - az) * t]);
  }
  return P;
}
/* the sideways direction at each point, longer in corners so that the width stays */
function normals(P) {
  const D = P.slice(1).map((p, i) => {
    const l = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]) || 1;
    return [(p[0] - P[i][0]) / l, (p[1] - P[i][1]) / l];
  });
  return P.map((_, i) => {
    const a = D[Math.max(0, i - 1)],
      b = D[Math.min(D.length - 1, i)],
      x = a[0] + b[0],
      z = a[1] + b[1],
      l = Math.max(0.8, (x * x + z * z) / 2);
    return [-z / l, x / l];
  });
}

/* ---------- paint ---------- */
const WHITE = '#e6e3d8',
  YELLOW = '#dd9f22',
  UP = [0, 1, 0];
function strip(out, ax, az, bx, bz, w, color) {
  const l = Math.hypot(bx - ax, bz - az);
  if (l < 0.05) return;
  const nx = (-(bz - az) / l) * (w / 2),
    nz = ((bx - ax) / l) * (w / 2),
    P = (t, s) => {
      const x = ax + (bx - ax) * t + nx * s,
        z = az + (bz - az) * t + nz * s;
      return [x, H(x, z) + 0.012, z];
    },
    f = folds(ax, az, bx, bz);
  for (let i = 1; i < f.length; i++)
    face(out, 'mark', [P(f[i - 1], -1), P(f[i], -1), P(f[i], 1), P(f[i - 1], 1)], UP, color);
}
function paint(d, ox, oz, out) {
  for (const q of d.marks || []) {
    let s = 0;
    for (let i = 1; i + 3 < q.length; i += 2) {
      const [ax, az, bx, bz] = [ox + q[i] / 10, oz + q[i + 1] / 10, ox + q[i + 2] / 10, oz + q[i + 3] / 10],
        l = Math.hypot(bx - ax, bz - az) || 1,
        ux = (bx - ax) / l,
        uz = (bz - az) / l;
      if (q[0] === 1) {
        // 3 m of paint, 6 m of road
        for (let k = Math.floor(s / 9) * 9; k < s + l; k += 9) {
          const a = Math.max(0, k - s),
            b = Math.min(l, k + 3 - s);
          if (b - a > 0.3) strip(out, ax + ux * a, az + uz * a, ax + ux * b, az + uz * b, 0.13, WHITE);
        }
      } else if (q[0] === 2)
        for (const o of [-0.13, 0.13]) strip(out, ax - uz * o, az + ux * o, bx - uz * o, bz + ux * o, 0.12, WHITE);
      else strip(out, ax, az, bx, bz, q[0] === 3 ? 0.4 : 0.13, WHITE);
      s += l;
    }
  }
  // crossings: bars along the traffic, white and yellow in turn, close together
  for (const [a, b, c, e, tx, tz] of d.zebra || []) {
    const ax = ox + a / 10,
      az = oz + b / 10,
      l = Math.hypot(c - a, e - b) / 10,
      ux = (c - a) / 10 / l,
      uz = (e - b) / 10 / l,
      n = Math.max(3, Math.round((l - 0.5) / 0.74)),
      gap = (l - 0.5) / n;
    for (let i = 0; i < n; i++) {
      const s = 0.25 + gap * (i + 0.5),
        x = ax + ux * s,
        z = az + uz * s,
        h = 0.02;
      strip(out, x - tx * h, z - tz * h, x + tx * h, z + tz * h, 0.53, i % 2 ? YELLOW : WHITE);
    }
  }
}

/* ---------- aryks ---------- */
const CONC = '#cfcabd',
  WET = '#8d8a7e';
const at = (P, N, i, o, y) => [P[i][0] + N[i][0] * o, y, P[i][1] + N[i][1] * o];
function aryk(q, ox, oz, out, covers, seed) {
  const w = q[0] / 10,
    r = w / 2,
    D = deep(w),
    P = follow(q, 2, ox, oz),
    N = normals(P),
    h = P.map((p) => H(p[0], p[1]) + KERB),
    down = h[0] > h[h.length - 1] ? -1 : 1; // the picture of the water slides towards smaller v
  let s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const j = i + 1,
      l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]),
      Q = (o0, y0, o1, y1) => [
        at(P, N, i, o0, h[i] + y0),
        at(P, N, j, o0, h[j] + y0),
        at(P, N, j, o1, h[j] + y1),
        at(P, N, i, o1, h[i] + y1),
      ];
    face(out, 'conc', Q(-r, -D, r, -D), UP, WET);
    if (q[1] & 1)
      face(out, 'brook', Q(-r, -D * 0.62, r, -D * 0.62), UP, '#fff', [
        [0, (down * s) / 2],
        [0, (down * (s + l)) / 2],
        [w / 2, (down * (s + l)) / 2],
        [w / 2, (down * s) / 2],
      ]);
    for (const e of [-1, 1]) {
      const inward = [-N[i][0] * e, 0, -N[i][1] * e];
      face(out, 'conc', Q(e * r, -D, e * r, LIP), inward, '#aaa598');
      // the rim is wide enough to cover the edge of the hole in the ground, cut 14 cm outside the channel (bake.py)
      face(out, 'conc', Q(e * r, LIP, e * (r + 0.2), LIP), UP, CONC);
      face(out, 'conc', Q(e * (r + 0.2), LIP, e * (r + 0.2), -0.04), [-inward[0], 0, -inward[2]], CONC);
    }
    s += l;
  }
  // a dark mouth where it goes under a path or a road
  for (const [flag, i, k] of [
    [2, 0, 1],
    [4, P.length - 1, P.length - 2],
  ])
    if (q[1] & flag) {
      const u = [P[k][0] - P[i][0], P[k][1] - P[i][1]],
        l = Math.hypot(...u) || 1;
      slab(out, [], P[i][0], P[i][1], [u[0] / l, u[1] / l], 0.22, r + 0.25, LIP + 0.015);
      face(
        out,
        'conc',
        [at(P, N, i, -r, h[i] - D), at(P, N, i, r, h[i] - D), at(P, N, i, r, h[i] + LIP), at(P, N, i, -r, h[i] + LIP)],
        [P[k][0] - P[i][0], 0, P[k][1] - P[i][1]],
        '#24221f',
      );
    }
  // concrete slabs to step across on, here and there
  let next = 9 + seed * 20;
  s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
    for (; next < s + l; next += 24 + ((seed * 971 + next) % 17)) {
      const t = next - s;
      if (t < 0.8 || t > l - 0.8) continue;
      const u = [(P[i + 1][0] - P[i][0]) / l, (P[i + 1][1] - P[i][1]) / l];
      slab(out, covers, P[i][0] + u[0] * t, P[i][1] + u[1] * t, u, 0.6, r + 0.28, 0.09);
    }
    s += l;
  }
}
/* a flat plate over an aryk: centre, direction along the channel, half length, half width, height above the ground */
function slab(out, covers, x, z, u, a, b, up, mat = 'conc', color = '#c3bdaf') {
  const n = Math.max(1, Math.ceil(a / 1.6)),
    n1 = [-u[1], u[0]],
    P = (s, o, y) => {
      const X = x + u[0] * s + n1[0] * o,
        Z = z + u[1] * s + n1[1] * o;
      return [X, H(X, Z) + KERB + y, Z];
    };
  for (let i = 0; i < n; i++) {
    const s0 = -a + (2 * a * i) / n,
      s1 = -a + (2 * a * (i + 1)) / n;
    for (const [o0, o1] of b > 1.5
      ? [
          [-b, 0],
          [0, b],
        ]
      : [[-b, b]])
      face(out, mat, [P(s0, o0, up), P(s1, o0, up), P(s1, o1, up), P(s0, o1, up)], UP, color);
    for (const e of [-1, 1])
      face(
        out,
        'conc',
        [P(s0, e * b, -0.04), P(s1, e * b, -0.04), P(s1, e * b, up), P(s0, e * b, up)],
        [n1[0] * e, 0, n1[1] * e],
        color,
      );
  }
  for (const e of [-1, 1])
    face(
      out,
      'conc',
      [P(e * a, -b, -0.05), P(e * a, b, -0.05), P(e * a, b, up), P(e * a, -b, up)],
      [u[0] * e, 0, u[1] * e],
      color,
    );
  covers.push([x, z, u[0], u[1], a, b, up]);
}

/* ---------- rivers ---------- */
/* half a cross-section: share of the width from the rim, share of the depth */
const STEPS = [
  [0, 0],
  [0.025, 0.4],
  [0.11, 0.44],
  [0.15, 0.78],
  [0.22, 0.82],
  [0.25, 1],
];
function river(q, ox, oz, out) {
  const sec = (k) => {
      const L = [ox + q[k] / 10, oz + q[k + 1] / 10],
        R = [ox + q[k + 2] / 10, oz + q[k + 3] / 10],
        y = q[k + 4] / 10,
        hl = H(...L) - 0.08, // just under a road that crosses; the rim above is drawn with the railing
        hr = H(...R) - 0.08;
      return (f, d) => {
        const t = f < 0.5 ? hl : hr;
        return [L[0] + (R[0] - L[0]) * f, t + (y - t) * d, L[1] + (R[1] - L[1]) * f];
      };
    },
    A = sec(0),
    B = sec(5),
    a = A(0.5, 1),
    b = B(0.5, 1),
    fall = a[1] - b[1] > 0.25 && Math.hypot(a[0] - b[0], a[2] - b[2]) < 1.6;
  for (const m of [0, 1]) {
    const f = (v) => (m ? 1 - v : v),
      dir = [A(f(0.5), 1)[0] - A(f(0), 1)[0], 3, A(f(0.5), 1)[2] - A(f(0), 1)[2]];
    for (let i = 0; i + 1 < STEPS.length; i++) {
      const [f0, d0] = STEPS[i],
        [f1, d1] = STEPS[i + 1];
      face(
        out,
        'conc',
        [A(f(f0), d0), B(f(f0), d0), B(f(f1), d1), A(f(f1), d1)],
        dir,
        i % 2 ? '#c2bdb0' : i === 4 ? '#7f7c70' : '#a8a497',
      );
    }
  }
  const W = Math.hypot(A(0, 1)[0] - A(1, 1)[0], A(0, 1)[2] - A(1, 1)[2]) * 0.5,
    l = Math.hypot(a[0] - b[0], a[2] - b[2]) + a[1] - b[1],
    lift = (p, y) => [p[0], p[1] + y, p[2]];
  face(
    out,
    'water',
    [lift(A(0.2, 1), 0.3), lift(B(0.2, 1), 0.3), lift(B(0.8, 1), 0.3), lift(A(0.8, 1), 0.3)],
    [b[0] - a[0], 1, b[2] - a[2]],
    fall ? '#fff' : '#c9cfc4',
    [
      [0, 0],
      [0, -l / 3],
      [W / 3, -l / 3],
      [W / 3, 0],
    ],
  );
  if (fall) {
    // white water over a weir and at its foot
    const n = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      g = (p, e, y) => [p[0] + ((b[0] - a[0]) / n) * e, p[1] + y, p[2] + ((b[2] - a[2]) / n) * e],
      [p, q1, r, t] = [A(0.21, 1), A(0.79, 1), B(0.79, 1), B(0.21, 1)];
    face(
      out,
      'foam',
      [g(p, 0.06, 0.3), g(q1, 0.06, 0.3), g(r, 0.08, 0.32), g(t, 0.08, 0.32)],
      [b[0] - a[0], 1, b[2] - a[2]],
      '#fff',
    );
    face(out, 'foam', [g(t, 0.08, 0.32), g(r, 0.08, 0.32), g(r, 1.1, 0.32), g(t, 1.1, 0.32)], UP, '#e8f0ee');
  }
  // the mouth of a culvert
  for (const [flag, s, o] of [
    [1, A, B],
    [2, B, A],
  ])
    if (q[10] & flag) {
      const n = [o(0.5, 1)[0] - s(0.5, 1)[0], 0, o(0.5, 1)[2] - s(0.5, 1)[2]];
      face(out, 'conc', [s(0, 1), s(1, 1), s(1, 0.4), s(0, 0.4)], n, '#1f1e1c');
      face(out, 'conc', [s(0, 0.4), s(1, 0.4), s(1, 0), s(0, 0)], n, CONC);
    }
}
/* the edge of the open water: a railing everywhere, and the side of the deck where a bridge crosses */
function railing(q, ox, oz, out, solids) {
  const P = follow(q, 1, ox, oz),
    deck = q[0] === 1,
    y0 = deck ? KERB : KERB + 0.22;
  let s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      l = Math.hypot(bx - ax, bz - az);
    if (l < 0.05) continue;
    const nx = (bz - az) / l, // away from the water
      nz = (ax - bx) / l,
      Y = (x, z, y) => [x, H(x, z) + y, z],
      o = 0.12;
    solids.push([ax, az, bx, bz, nx, nz]);
    face(
      out,
      'rail',
      [
        Y(ax + nx * o, az + nz * o, y0),
        Y(bx + nx * o, bz + nz * o, y0),
        Y(bx + nx * o, bz + nz * o, y0 + 1),
        Y(ax + nx * o, az + nz * o, y0 + 1),
      ],
      [nx, 0, nz],
      '#4d5a55',
      [
        [s, 0],
        [s + l, 0],
        [s + l, 1],
        [s, 1],
      ],
    );
    // the side of the deck, or the concrete rim of the bank
    const E = (e, y, k) => (k ? Y(bx + nx * e, bz + nz * e, y) : Y(ax + nx * e, az + nz * e, y)),
      top = deck ? y0 + 0.12 : y0;
    for (const [e0, h0, e1, h1, n, c] of [
      [0, deck ? -0.75 : -0.12, 0, top, [-nx, 0, -nz], '#a5a093'],
      [0, top, 0.3, top, UP, CONC],
      [0.3, top, 0.3, -0.05, [nx, 0, nz], CONC],
    ])
      face(out, 'conc', [E(e0, h0, 0), E(e0, h0, 1), E(e1, h1, 1), E(e1, h1, 0)], n, c);
    s += l;
  }
}

/* ---------- fences, walls and hedges, where mapped; how they look is estimated ---------- */
const FENCE = [
  ['rail', 1.35, 0, '#5c6a60'],
  ['conc', 1.8, 0.1, '#c9bfa9'],
  ['grass', 1, 0.3, '#7d8f6a'],
];
function fence(q, ox, oz, out, solids) {
  const P = follow(q, 1, ox, oz),
    [mat, h, r, color] = FENCE[q[0]];
  let s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      l = Math.hypot(bx - ax, bz - az);
    if (l < 0.05) continue;
    const nx = (bz - az) / l,
      nz = (ax - bx) / l,
      E = (e, y, k) => {
        const x = (k ? bx : ax) + nx * e,
          z = (k ? bz : az) + nz * e;
        return [x, H(x, z) + KERB + y, z];
      },
      uv = [
        [s, 0],
        [s + l, 0],
        [s + l, 1],
        [s, 1],
      ];
    solids.push([ax, az, bx, bz, nx, nz, 1]);
    for (const e of r ? [-1, 1] : [1])
      face(
        out,
        mat,
        [E(e * r, -0.1, 0), E(e * r, -0.1, 1), E(e * r, h, 1), E(e * r, h, 0)],
        [nx * e, 0, nz * e],
        color,
        uv,
      );
    if (r) face(out, mat, [E(-r, h, 0), E(-r, h, 1), E(r, h, 1), E(r, h, 0)], UP, color);
    s += l;
  }
}

/* everything above for one near chunk. Returns the plates one can stand on over an aryk. */
export function streetscape(c, out, solids, stops, hash) {
  const d = c.d,
    covers = [];
  paint(d, c.x, c.z, out);
  (d.aryks || []).forEach((q, i) => aryk(q, c.x, c.z, out, covers, hash(c.k + 'a' + i)));
  for (const q of d.river || []) river(q, c.x, c.z, out);
  for (const q of d.rail || []) railing(q, c.x, c.z, out, solids);
  for (const q of d.fence || []) fence(q, c.x, c.z, out, solids);
  // a paved place to wait at every stop, over the grass and the aryk
  for (const s of stops) {
    if (s.quiet || s.rx === undefined) continue;
    const x = s.x + s.rx * (s.hw + 2.2),
      z = s.z + s.rz * (s.hw + 2.2);
    if (Math.floor(x / map.chunk) === c.i && Math.floor(z / map.chunk) === c.j)
      slab(out, covers, x, z, [Math.sin(s.yaw), Math.cos(s.yaw)], 5, 1.95, 0.05, 'pave', '#fff');
  }
  return covers;
}
/* height of a plate above the pavement at a point, or -1 */
export function covered(covers, x, z) {
  for (const [X, Z, u, v, a, b, up] of covers) {
    const dx = x - X,
      dz = z - Z;
    if (Math.abs(dx * u + dz * v) < a && Math.abs(dz * u - dx * v) < b) return up;
  }
  return -1;
}

/* ---------- lamplight on the ground ---------- */
/* Squares of light that lie on the ground: each is cut along the folds of the terrain, so that it bends with it and no
   slope swallows a part. list: [x, z, yaw] of the lamps; pool: size and distance in front; out: { p, u, i }. */
export function lightPools(list, [size, ahead], out, tint) {
  const C = map.cell,
    r = size / 2;
  for (const l of list) {
    const [x, z, yaw] = l,
      k = tint(l.s),
      s = Math.sin(yaw),
      c = Math.cos(yaw),
      X = x + s * ahead,
      Z = z + c * ahead;
    let parts = [
      [
        [-r, -r],
        [-r, r],
        [r, r],
        [r, -r],
      ].map(([a, b]) => [X + a * c + b * s, Z - a * s + b * c]),
    ];
    for (const f of [(q) => q[0], (q) => q[1], (q) => q[0] + q[1]]) {
      const v = parts.flat().map(f);
      for (let k = Math.ceil(Math.min(...v) / C); k * C < Math.max(...v); k++)
        parts = parts.flatMap((q) => [half(q, f, k * C, 1), half(q, f, k * C, -1)]).filter((q) => q.length > 2);
    }
    for (const q of parts) {
      const o = out.p.length / 3;
      for (const [a, b] of q) {
        const dx = a - X,
          dz = b - Z;
        out.c.push(...k);
        out.p.push(a, H(a, b) + KERB + 0.1, b); // over the slabs of the aryks
        out.u.push(0.5 + (dx * c - dz * s) / size, 0.5 + (dx * s + dz * c) / size);
      }
      for (let i = 1; i + 1 < q.length; i++) out.i.push(o, o + i, o + i + 1);
    }
  }
}
/* the part of a convex shape where side * (f - at) is positive */
function half(q, f, at, side) {
  const out = [];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length],
      u = (f(a) - at) * side,
      v = (f(b) - at) * side;
    if (u >= 0) out.push(a);
    if (u * v < 0) out.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)]);
  });
  return out;
}
export function poolGeometry(o) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3));
  g.setIndex(o.i);
  g.computeBoundingSphere();
  return g;
}

/* ---------- what stands on the pavement: shapes for the pools of pool.js. Local z looks at the road (lamps) or at
   the oncoming traffic (signals, whose arm reaches over the road along -x). Looks: reference/streetscape. ---------- */
export function streetKit(geoOf) {
  const kit = {},
    tri = (r, y, z, n = 3) => {
      // a round glow seen from every side: discs crossing one another
      const p = [],
        u = [],
        i = [];
      for (let k = 0; k < n; k++) {
        const a = (k * Math.PI) / n,
          o = p.length / 3;
        for (const [e, f] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          p.push(Math.cos(a) * e * r, y + f * r, z + Math.sin(a) * e * r);
          u.push((e + 1) / 2, (f + 1) / 2);
        }
        i.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      g.setIndex(i);
      return g;
    };
  // the plain road lamp: a tapered grey pole, a curved arm, a flat head
  const g = '#79827f';
  kit.lamp = geoOf((B) => {
    B.cyl('a', 0, 0, 0, 0.15, 0.5, '#6a7370', 7);
    B.cyl('a', 0, 0.5, 0, 0.1, 7.6, g, 7, 0.055);
    const arc = [
      [0, 8.05],
      [0.25, 8.5],
      [0.75, 8.85],
      [1.5, 9],
    ];
    for (let i = 0; i < 3; i++) {
      const [z0, y0] = arc[i],
        [z1, y1] = arc[i + 1],
        w = 0.035;
      for (const e of [-1, 1]) {
        B.quad('a', [e * w, y0 - w, z0], [e * w, y1 - w, z1], [e * w, y1 + w, z1], [e * w, y0 + w, z0], [e, 0, 0], g);
        B.quad(
          'a',
          [-w, y0 + e * w, z0],
          [w, y0 + e * w, z0],
          [w, y1 + e * w, z1],
          [-w, y1 + e * w, z1],
          [0, e, -e],
          g,
        );
      }
    }
    B.box('a', 0, 8.96, 1.78, 0.22, 0.09, 0.62, '#5f6765');
    B.box('b', 0, 8.92, 1.82, 0.17, 0.04, 0.46, '#fff');
  });
  kit.lamp.pool = [19, 2]; // light on the ground: metres across, metres in front of the post
  kit.lamp.glow = tri(1, 8.9, 1.8);
  // black ornamental post with hanging lanterns
  const k = '#1d1f20';
  kit.lantern = geoOf((B) => {
    B.cyl('a', 0, 0, 0, 0.2, 0.5, k, 8, 0.13);
    B.cyl('a', 0, 0.5, 0, 0.075, 4.3, k, 7, 0.055);
    B.cyl('a', 0, 4.8, 0, 0.03, 0.55, k, 5, 0.01);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        x = Math.sin(a) * 0.62,
        z = Math.cos(a) * 0.62;
      B.box('a', x / 2, 4.62, z / 2, Math.abs(x) + 0.05, 0.05, Math.abs(z) + 0.05, k);
      B.cyl('a', x, 4.42, z, 0.15, 0.2, k, 6, 0.03);
      B.cyl('b', x, 4.1, z, 0.09, 0.32, '#fff', 6, 0.14);
    }
  });
  kit.lantern.pool = [12, 0];
  kit.lantern.glow = tri(1, 4.25, 0);
  // traffic light: a dark square post with yellow bands at the foot, a head at eye height and one on an arm over the road
  const d = '#2c3133';
  kit.pole = geoOf((B) => {
    B.box('a', 0, 0, 0, 0.26, 6.3, 0.26, d);
    for (const y of [0.55, 0.8, 1.05]) B.box('a', 0, y, 0, 0.275, 0.12, 0.275, '#e0a526', 'b');
    B.box('a', -2.3, 6.05, 0, 4.6, 0.2, 0.2, d);
    B.box('a', 0, 2.55, 0.17, 0.3, 0.95, 0.12, '#15181a');
    B.box('a', -4.4, 5.72, 0.14, 0.34, 1, 0.16, '#15181a');
  }).a;
  const disc = (y0, y1) => {
    const a = new THREE.CircleGeometry(0.11, 10).translate(0, y0, 0.24),
      b = new THREE.CircleGeometry(0.13, 10).translate(-4.4, y1, 0.23),
      n = a.attributes.position.count,
      o = new THREE.BufferGeometry();
    for (const [q, s] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ])
      o.setAttribute(q, new THREE.Float32BufferAttribute([...a.attributes[q].array, ...b.attributes[q].array], s));
    o.setIndex([...a.index.array, ...Array.from(b.index.array, (v) => v + n)]);
    return o;
  };
  kit.disc = [disc(3.3, 6.5), disc(2.76, 5.95)];
  // a bench of wooden slats on dark metal, 1.8 m long; it looks along z
  kit.bench = geoOf((B) => {
    for (const z of [-0.14, 0.02, 0.18]) B.box('a', 0, 0.43, z, 1.8, 0.04, 0.13, '#9a6a3f', 'b');
    for (const y of [0.6, 0.78]) B.box('a', 0, y, -0.27, 1.8, 0.13, 0.035, '#9a6a3f', 'b');
    for (const x of [-0.72, 0.72]) {
      B.box('a', x, 0, 0.02, 0.05, 0.43, 0.42, '#2f3435', 'b');
      B.box('a', x, 0.43, -0.24, 0.05, 0.48, 0.04, '#2f3435', 'b');
    }
  }).a;
  kit.bin = geoOf((B) => {
    B.cyl('a', 0, 0.12, 0, 0.17, 0.62, '#4a5250', 9, 0.21);
    B.cyl('a', 0, 0.74, 0, 0.225, 0.06, '#2c3133', 9);
    B.box('a', 0, 0, 0, 0.12, 0.14, 0.12, '#2c3133', 'b');
  }).a;
  return kit;
}
