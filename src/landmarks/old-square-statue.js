/* The Lenin monument on the old square, 1957 to 1997: 12 m, bronze on red granite, a figure in the middle of a speech
   (Wikipedia, list of monuments). A plain figure without a face. Estimated: that it stood where today's soldiers'
   monument is, that it faced the Government House, and every proportion. */
const GRANITE = '#8a4a40',
  DARK = '#6f3b34',
  BRONZE = '#4a4a3c';

export default {
  x: 19,
  z: 210,
  yaw: Math.PI,
  to: 1997,
  walls: [
    [-2.6, -2.6, 2.6, -2.6],
    [2.6, -2.6, 2.6, 2.6],
    [2.6, 2.6, -2.6, 2.6],
    [-2.6, 2.6, -2.6, -2.6],
  ],
  build(B) {
    for (const [i, w] of [9, 7.4, 5.8].entries())
      B.box('plain', 0, 0.1 + i * 0.16, 0, w, 0.16, w, i % 2 ? '#a39a90' : '#b3aaa0');
    B.box('plain', 0, 0.58, 0, 4.4, 0.7, 4.4, DARK);
    // the tapering block
    const y0 = 1.28,
      y1 = 5.6,
      a = 1.6,
      b = 1.3;
    for (const [nx, nz] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const p = (s, r, y) => [nx * r + nz * s * r, y, nz * r + nx * s * r];
      B.quad('plain', p(-1, a, y0), p(1, a, y0), p(1, b, y1), p(-1, b, y1), [nx, 0, nz], GRANITE);
    }
    B.box('plain', 0, y1, 0, 3, 0.35, 3, DARK);
    const f = y1 + 0.35; // the figure, about 6 m
    B.box('plain', 0, f, 0, 1.9, 0.18, 1.7, BRONZE);
    for (const [s, z] of [
      [-0.36, 0.28],
      [0.36, -0.16],
    ]) {
      B.box('plain', s, f + 0.18, z + 0.14, 0.42, 0.25, 0.95, BRONZE);
      B.cyl('plain', s, f + 0.3, z, 0.27, 1.8, BRONZE, 8, 0.33);
    }
    // long open coat, broad shoulders, head
    B.lathe(
      'plain',
      0,
      0,
      [
        [0.98, f + 1.35],
        [0.86, f + 2.4],
        [0.8, f + 3.4],
        [0.98, f + 4.35],
        [0.72, f + 4.75],
        [0.26, f + 4.95],
        [0.24, f + 5.1],
        [0.38, f + 5.3],
        [0.4, f + 5.6],
        [0.28, f + 5.9],
        [0, f + 5.98],
      ],
      12,
      BRONZE,
    );
    const limb = (p, q, r) => {
      const d = q.map((v, i) => v - p[i]),
        l = Math.hypot(...d),
        // two directions square to the limb
        u = [d[1], -d[0], 0].map((v) => (v / (Math.hypot(d[0], d[1]) || 1)) * r),
        w = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l],
        c = (o, i, j) => o.map((v, k) => v + u[k] * i + w[k] * j);
      for (const [i, j, m, n] of [
        [1, 1, 1, -1],
        [1, -1, -1, -1],
        [-1, -1, -1, 1],
        [-1, 1, 1, 1],
      ])
        B.quad(
          'plain',
          c(p, i, j),
          c(p, m, n),
          c(q, m * 0.8, n * 0.8),
          c(q, i * 0.8, j * 0.8),
          u.map((v, k) => v * (i + m) + w[k] * (j + n)),
          BRONZE,
        );
    };
    limb([0.85, f + 4.4, 0], [1.3, f + 3.5, 0.5], 0.25); // one arm held out to the listeners
    limb([1.3, f + 3.5, 0.5], [1.35, f + 3.7, 1.6], 0.2);
    limb([-0.85, f + 4.4, 0], [-1.08, f + 3.2, 0.15], 0.25);
    limb([-1.08, f + 3.2, 0.15], [-0.7, f + 3, 0.85], 0.2);
  },
};
