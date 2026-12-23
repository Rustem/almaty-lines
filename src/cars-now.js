/* Almaty Lines - cars of today: a saloon and a crossover. Invented generic shapes, no make and no badges. */
import * as THREE from 'three';
import { Batch } from './city.js';

export function carNow(mats, suv) {
  const B = new Batch(false),
    w = '#fff',
    glass = '#161a1d',
    dark = '#1d1f21';
  const S = suv
    ? { W: 0.92, L: 2.2, sill: 0.3, r: 0.36, wz: 1.32, nose: 0.92, waist: 1.08, roof: 1.64, f0: 1.02, f1: 0.3, b1: -1.6, b0: -1.98, tail: 1.06 } // prettier-ignore
    : { W: 0.89, L: 2.25, sill: 0.22, r: 0.32, wz: 1.36, nose: 0.7, waist: 0.93, roof: 1.42, f0: 1.0, f1: 0.15, b1: -0.85, b0: -1.62, tail: 0.98 }; // prettier-ignore
  const R = S.r + 0.05,
    x1 = suv ? 0.68 : 0.6; // half width of the roof
  const X = (z) => S.W - 0.2 * Math.max(0, (Math.abs(z) - (S.L - 0.45)) / 0.45) ** 2; // the corners are rounded in plan
  const low = (z) => {
    const d = Math.min(Math.abs(z - S.wz), Math.abs(z + S.wz));
    return d < R ? Math.max(S.sill, S.r + Math.sqrt(R * R - d * d)) : S.sill;
  };
  const top = (z) =>
    z > S.f0
      ? S.nose + (S.waist - S.nose) * Math.sqrt((S.L - z) / (S.L - S.f0))
      : z < S.b0
        ? S.tail
        : S.waist + ((S.tail - S.waist) * (S.f0 - z)) / (S.f0 - S.b0);
  const zs = new Set([-S.L, -S.L + 0.2, S.L - 0.2, S.L, S.f0, S.b0]);
  for (const c of [-S.wz, S.wz]) for (let i = 0; i <= 6; i++) zs.add(c - R * Math.cos((i / 6) * Math.PI));
  const Z = [...zs].sort((a, b) => a - b);
  B.box('v', 0, 0.2, 0, (S.W - 0.2) * 2, 0.5, S.L * 2 - 0.3, dark); // floor and wheel wells
  for (let i = 1; i < Z.length; i++) {
    const a = Z[i - 1],
      b = Z[i];
    for (const s of [-1, 1])
      B.quad('v', [s * X(a), low(a + 1e-4), a], [s * X(b), low(b - 1e-4), b], [s * (X(b) - 0.05), top(b), b], [s * (X(a) - 0.05), top(a), a], [s, 0.15, 0], w); // prettier-ignore
    if (a >= S.f0 || b <= S.b0)
      B.quad('v', [0.05 - X(a), top(a), a], [X(a) - 0.05, top(a), a], [X(b) - 0.05, top(b), b], [0.05 - X(b), top(b), b], [0, 1, a > 0 ? 0.2 : 0], w); // prettier-ignore
  }
  for (const s of [-1, 1]) {
    // nose and tail: painted panel, dark lower part, lights at the corners, a plain number plate
    const z = s * S.L,
      x = X(z),
      h = top(z),
      face = (u, v, y, t, c, o) =>
        B.quad('v', [u, y, z + s * o], [v, y, z + s * o], [v, t, z + s * o], [u, t, z + s * o], [0, 0, s], c);
    face(-x, x, S.sill, h, w, 0);
    face(-x + 0.08, x - 0.08, S.sill + 0.02, S.sill + 0.2, dark, 0.01);
    if (s > 0) face(-0.42, 0.42, h - 0.2, h - 0.07, dark, 0.01);
    for (const k of [-1, 1])
      face(k * (x - 0.02), k * (x - 0.3), h - 0.19, h - 0.06, s > 0 ? '#f4f4ea' : '#a81d18', 0.012);
    face(-0.26, 0.26, S.sill + 0.22, S.sill + 0.33, '#e9e9e4', 0.02);
  }
  // cabin: painted shell, with the panes set just outside it so that the pillars stay painted
  const y0 = S.waist - 0.01,
    y1 = S.roof,
    x0 = S.W - 0.07,
    mix = (a, b, t) => a + (b - a) * t;
  const end = (za, zb, s) => {
    const p = (u, t, o) => [u * mix(x0, x1, t), mix(y0, y1, t) + o * 0.5, mix(za, zb, t) + s * o];
    B.quad('v', p(-1, 0, 0), p(1, 0, 0), p(1, 1, 0), p(-1, 1, 0), [0, 0.6, s], w);
    B.quad('v', p(-0.91, 0.06, 0.008), p(0.91, 0.06, 0.008), p(0.89, 0.93, 0.008), p(-0.89, 0.93, 0.008), [0, 0.6, s], glass); // prettier-ignore
  };
  end(S.f0, S.f1, 1);
  end(S.b0, S.b1, -1);
  B.quad('v', [-x1, y1, S.b1], [x1, y1, S.b1], [x1, y1, S.f1], [-x1, y1, S.f1], [0, 1, 0], w);
  for (const s of [-1, 1]) {
    const p = (u, t, o) => [s * (mix(x0, x1, t) + o), mix(y0, y1, t), mix(mix(S.b0, S.b1, t), mix(S.f0, S.f1, t), u)];
    B.quad('v', p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0), [s, 0.3, 0], w);
    for (const [a, b] of suv
      ? [
          [0.05, 0.25],
          [0.28, 0.58],
          [0.61, 0.93],
        ]
      : [
          [0.1, 0.5],
          [0.53, 0.93],
        ])
      // prettier-ignore
      B.quad('v', p(a, 0.1, 0.008), p(b, 0.1, 0.008), p(b, 0.88, 0.008), p(a, 0.88, 0.008), [s, 0.3, 0], glass);
    B.box('v', s * (S.W + 0.04), S.waist - 0.02, S.f0 - 0.3, 0.16, 0.12, 0.09, w); // mirror
    for (const z of [-S.wz, S.wz])
      for (const [r, x, c] of [
        [S.r, S.W - 0.05, '#1b1b1c'],
        [S.r * 0.66, S.W - 0.04, '#9a9da0'],
      ])
        // prettier-ignore
        for (let i = 0; i < 8; i += 2) {
          const q = (k) => [s * x, S.r + Math.sin((k * Math.PI) / 4) * r, z + Math.cos((k * Math.PI) / 4) * r];
          B.quad('v', [s * x, S.r, z], q(i), q(i + 1), q(i + 2), [s, 0, 0], c);
        }
  }
  const [m] = B.build(mats, new THREE.Group());
  return m.geometry;
}
