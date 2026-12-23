/* Almaty Lines - shapes and materials shared by everything underground. The functions add to a Batch. */
import * as THREE from 'three';
import { canvasTex, col } from '../city.js';

const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
/* a small seeded random source, so a station looks the same every time it is built */
export const seeded = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

/* polished stone: the floor is slightly see-through, and a mirrored copy of the hall hangs below it */
export function polished(map, a = 0.86, grazing = 0.55) {
  const m = L({ map, transparent: true, opacity: a });
  m.userData.a = a;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
       if (opacity < 0.99) diffuseColor.a *= 1.0 - ${grazing.toFixed(2)} * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);`,
    );
  };
  m.customProgramCacheKey = () => 'polished' + grazing;
  return m;
}
/* light and lit pictures keep the colour they are painted in: tone mapping would turn white into light grey */
export const lit = (map, o = {}) => new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false, ...o });
export const stone = (map, o = {}) => L({ map, ...o });

/* materials every station uses; made once */
let common;
export function mats() {
  if (common) return common;
  const tactile = canvasTex(64, 64, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(120,80,0,.28)';
      for (let i = 4; i < 64; i += 16) g.fillRect(i, 3, 8, 58);
      g.fillStyle = 'rgba(90,60,0,.5)';
      g.fillRect(0, 0, 64, 2);
    }),
    bed = canvasTex(128, 128, (g) => {
      g.fillStyle = '#3b3a38';
      g.fillRect(0, 0, 128, 128);
      const r = seeded(5);
      for (let i = 0; i < 900; i++) {
        const v = (30 + r() * 60) | 0;
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(r() * 128, r() * 128, 3, 3);
      }
      g.fillStyle = '#6d6a64';
      g.fillRect(0, 34, 128, 46);
      g.fillStyle = '#55524d';
      g.fillRect(0, 76, 128, 5);
    }),
    tube = canvasTex(256, 256, (g) => {
      // u: 12 m along the tunnel, v: round it
      g.fillStyle = '#4a4845';
      g.fillRect(0, 0, 256, 256);
      const r = seeded(9);
      for (let i = 0; i < 400; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '15,15,15' : '130,125,115'},.12)`;
        g.fillRect(r() * 256, r() * 256, 4 + r() * 30, 2 + r() * 4);
      }
      g.fillStyle = 'rgba(0,0,0,.55)';
      for (let i = 0; i < 12; i++) g.fillRect(i * 21.33, 0, 2, 256);
      g.fillStyle = '#23211f';
      for (const y of [52, 60, 68]) g.fillRect(0, y, 256, 3);
      for (const x of [128]) {
        const q = g.createRadialGradient(x, 190, 2, x, 190, 74);
        q.addColorStop(0, 'rgba(255,240,205,.95)');
        q.addColorStop(0.12, 'rgba(255,225,170,.5)');
        q.addColorStop(1, 'rgba(255,220,160,0)');
        g.fillStyle = q;
        g.fillRect(0, 100, 256, 156);
        g.fillStyle = '#fffbe8';
        g.fillRect(x - 9, 185, 18, 9);
      }
    }),
    ribs = canvasTex(8, 128, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 8, 128);
      g.fillStyle = 'rgba(40,46,54,.35)';
      for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 8, 5);
      g.fillStyle = 'rgba(255,255,255,.9)';
      for (let y = 6; y < 128; y += 16) g.fillRect(0, y, 8, 3);
    });
  common = {
    plain: L({}),
    steel: new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x888888, shininess: 40 }),
    ribs: L({ map: ribs }),
    glow: lit(null),
    glass: L({ transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
    tactile: L({ map: tactile }),
    bed: L({ map: bed }),
    tube: new THREE.MeshBasicMaterial({ map: tube, vertexColors: true }),
    two: L({ side: THREE.DoubleSide }),
  };
  return common;
}
/* materials that must not be thrown away with a station */
export const isShared = (m) => Object.values(mats()).includes(m);

/* A strip with smooth shading: pts are [x, y] of a cross-section, drawn from z0 to z1.
   o: c colour, or (i, z) => [r, g, b] factors; inside: [x, y] the side that is seen; us, vs: metres per texture repeat
   along and across, u0: z where the texture starts; n: pieces along z; rise(z): lifts the whole section (escalators) */
export function sweep(B, mat, pts, z0, z1, o = {}) {
  const b = B.buf(mat, 0, 0),
    n = o.n || 1,
    m = pts.length,
    [hx, hy] = o.inside || [0, 2],
    base = col(o.c || '#fff'),
    N = [],
    V = [0];
  for (let i = 0; i < m; i++) {
    const p = pts[Math.max(0, i - 1)],
      q = pts[Math.min(m - 1, i + 1)],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = (q[1] - p[1]) / l,
      ny = (p[0] - q[0]) / l;
    if (nx * (hx - pts[i][0]) + ny * (hy - pts[i][1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    N.push([nx, ny]);
    if (i) V.push(V[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const k0 = b.p.length / 3,
    [X, Z, k, s] = B.tf || [0, 0, 1, 0]; // Batch.at() turns this too
  for (let j = 0; j <= n; j++) {
    const z = z0 + ((z1 - z0) * j) / n,
      up = o.rise ? o.rise(z) : 0;
    for (let i = 0; i < m; i++) {
      const t = o.tint ? o.tint(i / (m - 1), z) : 1;
      b.p.push(X + pts[i][0] * k + z * s, pts[i][1] + up, Z - pts[i][0] * s + z * k);
      b.n.push(N[i][0] * k, N[i][1], -N[i][0] * s);
      b.u.push((z - (o.u0 || 0)) / (o.us || 1), (V[i] + (o.v0 || 0)) / (o.vs || 1));
      b.c.push(base[0] * t, base[1] * t, base[2] * t);
    }
  }
  // which way round: compare the first face with its normal
  const e = Math.max(0, (m >> 1) - 1),
    dx = pts[e + 1][0] - pts[e][0],
    dy = pts[e + 1][1] - pts[e][1],
    flip = (dy * N[e][0] - dx * N[e][1]) * Math.sign(z1 - z0) < 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m - 1; i++) {
      const a = k0 + j * m + i,
        d = a + m;
      flip ? b.i.push(a, d + 1, a + 1, a, d, d + 1) : b.i.push(a, a + 1, d + 1, a, d + 1, d);
    }
}
/* half an ellipse from (x0, y0) over the crown to (x1, y1) */
export function arch(x0, y0, x1, y1, crown, n = 14, power = 1) {
  const a = [],
    xm = (x0 + x1) / 2,
    r = (x1 - x0) / 2;
  for (let i = 0; i <= n; i++) {
    const t = Math.PI * (1 - i / n),
      u = Math.cos(t),
      y = y0 + ((y1 - y0) * (u + 1)) / 2;
    a.push([xm + r * u, y + (crown - y) * Math.pow(Math.sin(t), power)]);
  }
  return a;
}
/* the highest point of a cross-section above x */
export function roofAt(pts, x) {
  let y = -1;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    if (Math.min(a[0], b[0]) - 1e-6 > x || Math.max(a[0], b[0]) + 1e-6 < x) continue;
    const d = b[0] - a[0];
    y = Math.max(y, Math.abs(d) < 1e-6 ? Math.max(a[1], b[1]) : a[1] + ((b[1] - a[1]) * (x - a[0])) / d);
  }
  return y;
}
/* An upright wall across the hall that fills the section, seen from the side `to` (+1: from larger z).
   o.floor(x): where it starts (openings), o.uv(x, y); o.over: how far it runs on behind the vault, so that no gap is
   left where the two outlines are cut into different pieces */
export function gable(B, mat, x0, x1, top, z, to, o = {}) {
  const n = o.n || 24,
    uv = o.uv || ((x, y) => [x / (o.s || 1), y / (o.s || 1)]),
    lo = o.floor || (() => 0),
    over = o.over || 0,
    // both pieces beside an upright joint use one height, unless the outline really jumps there
    at = (f, x, d) => {
      const e = (x1 - x0) * 1e-5,
        p = f(Math.min(x1 - e, Math.max(x0 + e, x + d * e))),
        q = f(Math.min(x1 - e, Math.max(x0 + e, x - d * e)));
      return Math.abs(p - q) < 0.06 ? (p + q) / 2 : p;
    };
  let xs = [];
  for (let i = 0; i <= n; i++) xs.push(x0 + ((x1 - x0) * i) / n);
  if (o.cuts) xs = [...xs, ...o.cuts].sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i],
      b = xs[i + 1];
    if (b - a < 1e-4) continue;
    const ya = at(lo, a, 1),
      yb = at(lo, b, -1),
      ta = at(top, a, 1) + over,
      tb = at(top, b, -1) + over;
    if (ta <= ya + 0.001 && tb <= yb + 0.001) continue;
    B.quad(mat, [a, ya, z], [b, yb, z], [b, Math.max(yb, tb), z], [a, Math.max(ya, ta), z], [0, 0, to], o.c || '#fff', [
      ...uv(a, ya),
      ...uv(b, yb),
      ...uv(b, tb),
      ...uv(a, ta),
    ]);
  }
}
/* One side of an arcade: a wall that may lean, pierced by equal openings.
   s: side (+1, -1); X(y): distance of its face from the middle; back: distance of its other face;
   zs: middles of the openings, w: their width, shape(u): height of the opening at u -1..1; frame: width of the surround;
   All pieces are cut at the same heights (Y below), jambs too: on a wall that leans in a curve, two neighbours cut at
   different heights leave a crack between them.
   inner: { from, mat, c, plinth, plinthMat, plinthC }: another lining from that distance on, over a plinth */
export function arcade(B, o) {
  const { s, X, back, z0, z1, top, zs, w, shape, wall, trim } = o,
    N = o.n || 12,
    R = o.rows || 7,
    us = o.us || 1,
    vs = o.vs || us,
    feet = shape ? [shape(-1), shape(1)].filter((y) => y > 0.01 && y < top) : [],
    Y = [
      0,
      ...Array.from({ length: R - 1 }, (_, i) => (top * (i + 1)) / R).filter((y) =>
        feet.every((f) => Math.abs(f - y) > 0.12),
      ),
      ...new Set(feet),
      top,
    ].sort((a, b) => a - b),
    leans = Y.some((y) => Math.abs(X(y) - X(0) - ((X(top) - X(0)) * y) / top) > 1e-4),
    patch = (a, b, ya, yb) => {
      for (let r = 0; r + 1 < Y.length; r++) {
        if (Y[r + 1] <= Math.min(ya, yb) + 1e-6) continue;
        const p = (z, y) => [s * X(y), y, z],
          q = [
            p(a, Math.max(ya, Y[r])),
            p(b, Math.max(yb, Y[r])),
            p(b, Math.max(yb, Y[r + 1])),
            p(a, Math.max(ya, Y[r + 1])),
          ];
        const m = (q[0][1] + q[2][1]) / 2;
        B.quad(
          wall,
          ...q,
          [-s, (X(m + 0.05) - X(m - 0.05)) / 0.1, 0],
          o.c || '#fff',
          q.flatMap((v) => [v[2] / us, v[1] / vs]),
        );
      }
      const f = (z, y) => [s * back, y, z],
        q = [f(a, ya), f(b, yb), f(b, o.backTop || top), f(a, o.backTop || top)];
      B.quad(
        o.outer || wall,
        ...q,
        [s, 0, 0],
        o.outerC || o.c || '#fff',
        q.flatMap((v) => [v[2] / us, v[1] / vs]),
      );
    };
  let z = z0;
  const h = w / 2,
    fw = o.frame || 0;
  for (const c of [...zs].sort((a, b) => a - b)) {
    if (c - h > z) patch(z, c - h, 0, 0);
    const cuts = (y) => (leans ? Y.filter((v) => v > 0 && v < y - 1e-6) : []),
      path = [[c - h, 0], ...cuts(shape(-1)).map((y) => [c - h, y])];
    for (let j = 0; j <= N; j++) {
      const u = -1 + (2 * j) / N;
      path.push([c + u * h, shape(u)]);
      if (j < N) patch(c + u * h, c + (u + 2 / N) * h, shape(u), shape(u + 2 / N));
    }
    path.push(
      ...cuts(shape(1))
        .reverse()
        .map((y) => [c + h, y]),
      [c + h, 0],
    );
    // the outward direction at each point of the opening's edge
    const out = path.map((p, i) => {
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return i === 0 ? [-1, 0] : i === path.length - 1 ? [1, 0] : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
    for (let i = 0; i + 1 < path.length; i++) {
      const [a, b] = [path[i], path[i + 1]],
        mid = [0, -(out[i][1] + out[i + 1][1]) / 2, -(out[i][0] + out[i + 1][0]) / 2];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) continue;
      const lift = fw ? 0.05 : 0;
      B.quad(
        trim,
        [s * (X(a[1]) - lift), a[1], a[0]],
        [s * (X(b[1]) - lift), b[1], b[0]],
        [s * (back + lift), b[1], b[0]],
        [s * (back + lift), a[1], a[0]],
        mid,
        o.reveal || o.trimC,
        [0, a[1], 0, b[1], 1, b[1], 1, a[1]],
      );
      if (o.inner) {
        // laid just in front of the first lining
        const q = o.inner,
          k = (p, d) => [p[1] + mid[1] * d, p[0] + mid[2] * d],
          strip = (m, y0, y1, d, x1, c) => {
            const [A, D] = [k([a[0], a[1] < b[1] ? y0 : y1], d), k([b[0], a[1] < b[1] ? y1 : y0], d)];
            B.quad(m, [s * q.from, ...A], [s * q.from, ...D], [s * x1, ...D], [s * x1, ...A], mid, c, [
              q.from / us,
              (A[0] + A[1]) / us,
              q.from / us,
              (D[0] + D[1]) / us,
              x1 / us,
              (D[0] + D[1]) / us,
              x1 / us,
              (A[0] + A[1]) / us,
            ]);
          };
        const [y0, y1] = [Math.min(a[1], b[1]), Math.max(a[1], b[1])];
        if (y1 > q.plinth) strip(q.mat, Math.max(y0, q.plinth), y1, 0.02, back - 0.35, q.c);
        if (y0 < q.plinth) strip(q.plinthMat, y0, Math.min(y1, q.plinth), 0.04, back - 0.35, q.plinthC);
      }
      if (!fw) continue;
      const A = [a[0] + out[i][0] * fw, Math.min(top - 0.02, a[1] + out[i][1] * fw)],
        D = [b[0] + out[i + 1][0] * fw, Math.min(top - 0.02, b[1] + out[i + 1][1] * fw)];
      for (const f of [0, 1]) {
        const x = (y) => (f ? s * (back + lift) : s * (X(y) - lift));
        B.quad(
          trim,
          [x(a[1]), a[1], a[0]],
          [x(b[1]), b[1], b[0]],
          [x(D[1]), D[1], D[0]],
          [x(A[1]), A[1], A[0]],
          [f ? s : -s, 0, 0],
          o.trimC,
          [a[0], a[1], b[0], b[1], D[0], D[1], A[0], A[1]],
        );
      }
    }
    z = c + h;
  }
  if (z1 > z) patch(z, z1, 0, 0);
}
/* a thin square bar between two points */
export function bar(B, mat, a, b, t, color) {
  const d = b.map((v, i) => v - a[i]),
    l = Math.hypot(...d) || 1,
    f = d.map((v) => v / l),
    u = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
    X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
    n = (v) => v.map((q) => q / (Math.hypot(...v) || 1)),
    r = n(X(f, u)),
    w = n(X(r, f));
  for (const [p, q] of [
    [r, w],
    [w, r],
  ])
    for (const s of [1, -1]) {
      const c = (o, k) => o.map((v, i) => v + p[i] * s * (t / 2) + q[i] * k * (t / 2));
      B.quad(
        mat,
        c(a, -1),
        c(b, -1),
        c(b, 1),
        c(a, 1),
        p.map((v) => v * s),
        color,
      );
    }
}
/* a rectangle carrying a picture; facing: the way it looks along x or z */
export function panel(B, mat, x, y, z, w, h, facing, color = '#fff', uv = [0, 0, 1, 1]) {
  const [fx, fz] = facing,
    dx = (fz * w) / 2,
    dz = (-fx * w) / 2,
    [a, b, c, d] = uv;
  B.quad(
    mat,
    [x - dx, y, z - dz],
    [x + dx, y, z + dz],
    [x + dx, y + h, z + dz],
    [x - dx, y + h, z - dz],
    [fx, 0, fz],
    color,
    [a, b, c, b, c, d, a, d],
  );
}
/* plain standing or sitting person in one piece, like the riders of the trams */
export function person(B, x, y, z, yaw, seat, c) {
  B.at(x, z, yaw);
  if (seat) {
    B.box('plain', 0, y, 0, 0.4, 0.52, 0.24, c[0], 'b');
    B.box('plain', 0, y - 0.04, 0.24, 0.36, 0.14, 0.44, c[3]);
    B.box('plain', 0, y - 0.46, 0.42, 0.34, 0.44, 0.13, c[3], 'b');
  } else {
    B.box('plain', 0, y, 0, 0.3, 0.8, 0.18, c[3], 'b');
    B.box('plain', 0, y + 0.8, 0, 0.42, 0.62, 0.24, c[0], 'b');
    y += 0.88;
  }
  B.box('plain', 0, y + 0.55, 0.01, 0.19, 0.24, 0.2, c[1]);
  B.box('plain', 0, y + 0.74, -0.02, 0.22, 0.1, 0.24, c[2]);
  B.at();
}
