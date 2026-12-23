/* Central Stadium (1958) and the Baluan Sholak Sports Palace (1967) beside it, Abay Avenue. Plans from
   OpenStreetMap; the north gate measured on reference/central-stadium/stadium-2008-1.jpg, the statues on
   stadium-statues.jpg, the Palace front on palace-2018.jpg. See docs/sights/central-stadium.md.
   Local x runs west along the north fronts, z out towards Abay. Estimated: all heights, the south,
   east and west sides, their gates, friezes and scoreboard, seat and track colours, the floodlight masts, both
   buildings' backs, the night look, the Palace forecourt's levels, ramp, court and steps, the canopy's heights, tilt
   and trusses (from sight lines on the 2008 photo; its outline is mapped) and everything about 1992 and 2000. */
import * as THREE from 'three';
import { glass, lit, part } from '../city.js';
import { YEAR } from '../era.js';

const WALL = '#aaa59b',
  LIGHT = '#bbb4a7',
  SHADE = '#6f6b64',
  JOINT = '#8b877e',
  WHITE = '#e3e5e5',
  FIN = '#a9adb1',
  LETTER = '#2c3440',
  SILVER = '#b9bdc2',
  GRANITE = '#c6917f', // red-brown, under the statues
  REDSTONE = '#d0ab9e', // the Palace's pinkish-brown granite
  COPING = '#d2ac9e',
  IRON = '#34383b',
  CANOPY = '#cfcfca',
  STEEL = '#e4e4e0';
const BAY = 4.6, // one window bay of the curved wall
  REACH = 12.3, // metres of wall the painted texture covers, from the top down
  GATE = 11.5, // half the opening of the north gate
  SIDE = 15.6, // half the gate with its two pylons
  SW = 5.6, // one tile of the stone sheet, metres: four blocks by four courses
  SH = 3.28,
  PW = 3.2, // one tile of the Palace's paving, metres: eight by eight slabs of 0.4 x 0.6
  PH = 4.8,
  TERRACE = -0.5, // the Palace's porch floor, from the ground at the model's middle
  RAMPFOOT = -1.45;

/* ---------- the oval, from OpenStreetMap with its small jogs smoothed out ---------- */
const OUTER = [
  [0, 114.6],
  [12, 113.8],
  [28.6, 108],
  [44.1, 99],
  [55.4, 90],
  [70, 74],
  [77.4, 61],
  [82.2, 47],
  [85, 34],
  [87.2, 17],
  [88.2, 0],
  [87.4, -14],
  [86.2, -25.7],
  [83.7, -39.2],
  [77.4, -59.7],
  [70, -74],
  [63, -83],
  [52, -95],
  [42, -102.5],
  [30, -108.5],
  [19.5, -112.3],
  [8, -114.2],
  [0, -114.6],
  [-10, -114],
  [-22.4, -111],
  [-38.5, -104.5],
  [-52, -95],
  [-62, -84.5],
  [-71.3, -72.6],
  [-77.8, -57],
  [-83.8, -37.6],
  [-86.8, -19.7],
  [-88, 0],
  [-87, 19],
  [-84, 38],
  [-79, 56],
  [-71, 73],
  [-61, 85],
  [-49, 96],
  [-36, 104.5],
  [-22, 110.5],
  [-10, 113.9],
];
const INNER = [
  [0, 101],
  [15.6, 98.5],
  [29.3, 91.5],
  [42, 82],
  [50, 72],
  [53.5, 60],
  [55, 40],
  [55.5, 0],
  [54.5, -40],
  [52, -64],
  [45, -76],
  [35, -87],
  [22, -95.5],
  [5, -100],
  [-5, -100.5],
  [-18, -98.5],
  [-33, -91],
  [-45, -81],
  [-52, -68],
  [-55.5, -48],
  [-57, -30],
  [-58, 0],
  [-58, 36],
  [-55, 55],
  [-49, 70],
  [-38, 84],
  [-24, 94],
  [-10, 100],
];
/* the outer ring resampled every metre or so: s metres along it from the middle of the north gate, towards +x */
const RING = (() => {
  const dense = [],
    n = OUTER.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => OUTER[(i + k + n) % n]);
    for (let j = 0; j < 8; j++) {
      const t = j / 8,
        f = (k) =>
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * t +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      dense.push([f(0), f(1)]);
    }
  }
  const len = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1],
      b = dense[i % dense.length];
    len.push(len[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = len[dense.length],
    N = Math.round(L),
    pts = [];
  for (let i = 0, j = 0; i < N; i++) {
    const s = (i * L) / N;
    while (len[j + 1] < s) j++;
    const a = dense[j],
      b = dense[(j + 1) % dense.length],
      t = (s - len[j]) / (len[j + 1] - len[j] || 1);
    pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return { L, N, pts };
})();
const L = RING.L;
/* the point s along the ring and d out from it, with the outward direction */
function ring(s, d = 0) {
  const { N, pts } = RING,
    u = (((s / L) % 1) + 1) % 1,
    k = u * N,
    i = Math.floor(k) % N,
    t = k - Math.floor(k),
    p = pts[i],
    q = pts[(i + 1) % N],
    a = pts[(i - 2 + N) % N],
    b = pts[(i + 3) % N],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    nx = -(b[1] - a[1]) / l,
    nz = (b[0] - a[0]) / l;
  return { x: p[0] + (q[0] - p[0]) * t + nx * d, z: p[1] + (q[1] - p[1]) * t + nz * d, nx, nz };
}
const at = (s, d, y) => {
  const p = ring(s, d);
  return [p.x, y, p.z];
};
/* how far from the middle a ring lies in the direction of (x, z) */
function reach(poly, x, z) {
  const l = Math.hypot(x, z),
    ux = x / l,
    uz = z / l;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i],
      [bx, bz] = poly[(i + 1) % poly.length],
      ex = bx - ax,
      ez = bz - az,
      den = ux * ez - uz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const r = (ax * ez - az * ex) / den,
      t = (ax * uz - az * ux) / den;
    if (r > 0 && t >= -1e-6 && t <= 1 + 1e-6) return r;
  }
  return 90;
}

/* ---------- shapes that follow the curve ---------- */
/* a solid with four corners in (s, y), from depth d0 to d1; `skip`: n front, b back, o the edges */
function prism(B, c, d0, d1, color, skip = '') {
  const s = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4,
    y = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4,
    { nx, nz } = ring(s),
    face = (d) => c.map(([a, b]) => at(a, d, b));
  if (!skip.includes('n')) B.quad('plain', ...face(d1), [nx, 0, nz], color);
  if (!skip.includes('b')) B.quad('plain', ...face(d0), [-nx, 0, -nz], color);
  if (!skip.includes('o'))
    for (let i = 0; i < 4; i++) {
      const p = c[i],
        q = c[(i + 1) % 4];
      let h = q[1] - p[1],
        v = p[0] - q[0];
      if (h * ((p[0] + q[0]) / 2 - s) + v * ((p[1] + q[1]) / 2 - y) < 0) [h, v] = [-h, -v];
      // h runs along the ring (to +s), v up
      B.quad(
        'plain',
        at(p[0], d0, p[1]),
        at(q[0], d0, q[1]),
        at(q[0], d1, q[1]),
        at(p[0], d1, p[1]),
        [nz * h, v, -nx * h],
        color,
      );
    }
}
/* a long bar from s0 to s1, cut into short pieces so it bends */
function band(B, s0, s1, d0, d1, y0, y1, color, step = 4) {
  const n = Math.max(1, Math.ceil((s1 - s0) / step));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n,
      b = s0 + ((s1 - s0) * (i + 1)) / n;
    prism(
      B,
      [
        [a, y0],
        [b, y0],
        [b, y1],
        [a, y1],
      ],
      d0,
      d1,
      color,
    );
  }
}
const post = (B, s, d, w, y0, y1, color) => band(B, s - w / 2, s + w / 2, d - w / 2, d + w / 2, y0, y1, color);
/* a straight beam between two points, square in section */
function beam(B, p, q, w, color, mat = 'plain') {
  const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    l = Math.hypot(...v) || 1,
    flat = Math.hypot(v[0], v[2]),
    a = flat < 0.01 ? [w / 2, 0, 0] : [(-v[2] / flat) * (w / 2), 0, (v[0] / flat) * (w / 2)],
    b = [(v[1] * a[2] - v[2] * a[1]) / l, (v[2] * a[0] - v[0] * a[2]) / l, (v[0] * a[1] - v[1] * a[0]) / l],
    c = (o, i, j) => [o[0] + a[0] * i + b[0] * j, o[1] + a[1] * i + b[1] * j, o[2] + a[2] * i + b[2] * j],
    K = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
  for (let k = 0; k < 4; k++) {
    const [i, j] = K[k],
      [m, n] = K[(k + 1) % 4];
    B.quad(
      mat,
      c(p, i, j),
      c(q, i, j),
      c(q, m, n),
      c(p, m, n),
      [a[0] * (i + m) + b[0] * (j + n), a[1] * (i + m) + b[1] * (j + n), a[2] * (i + m) + b[2] * (j + n)],
      color,
    );
  }
}
/* a tapering round limb from p to q */
function limb(B, p, q, r0, r1, color) {
  const v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
    l = Math.hypot(...v),
    n = v.map((k) => k / l),
    a = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [n[2], 0, -n[0]],
    al = Math.hypot(...a),
    u = a.map((k) => k / al),
    w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
    e = (k) => {
      const t = (k * Math.PI) / 3;
      return u.map((c, i) => c * Math.cos(t) + w[i] * Math.sin(t));
    };
  for (let k = 0; k < 6; k++) {
    const A = e(k),
      C = e(k + 1);
    B.quad(
      'plain',
      p.map((c, i) => c + A[i] * r0),
      p.map((c, i) => c + C[i] * r0),
      q.map((c, i) => c + C[i] * r1),
      q.map((c, i) => c + A[i] * r1),
      A.map((c, i) => c + C[i]),
      color,
    );
  }
}
/* draped over the ground: cells of a rectangle that `keep` accepts */
function drape(B, ground, x0, z0, x1, z1, step, up, color, keep, mat = 'plain') {
  const nx = Math.ceil((x1 - x0) / step),
    nz = Math.ceil((z1 - z0) / step),
    p = (x, z) => [x, ground(x, z) + up, z];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = x0 + ((x1 - x0) * i) / nx,
        b = x0 + ((x1 - x0) * (i + 1)) / nx,
        c = z0 + ((z1 - z0) * j) / nz,
        d = z0 + ((z1 - z0) * (j + 1)) / nz;
      if (keep && !keep((a + b) / 2, (c + d) / 2)) continue;
      B.quad(mat, p(a, d), p(b, d), p(b, c), p(a, c), [0, 1, 0], typeof color === 'function' ? color(i, j) : color, [
        a / PW,
        d / PH,
        b / PW,
        d / PH,
        b / PW,
        c / PH,
        a / PW,
        c / PH,
      ]);
    }
}

/* ---------- stone in blocks ---------- */
/* a face of granite or grey stone: corners a, b along the foot, then c, d; u0, u1 metres along the foot */
function stone(B, a, b, c, d, n, color, u0, u1) {
  B.quad('csStone', a, b, c, d, n, color, [
    u0 / SW,
    a[1] / SH,
    u1 / SW,
    b[1] / SH,
    u1 / SW,
    c[1] / SH,
    u0 / SW,
    d[1] / SH,
  ]);
}
/* a box of stone in the model's own frame */
function slab(B, x0, z0, x1, z1, y0, y1, color, top = color) {
  for (const [a, b, c, d, nx, nz] of [
    [x0, z1, x1, z1, 0, 1],
    [x1, z0, x0, z0, 0, -1],
    [x1, z1, x1, z0, 1, 0],
    [x0, z0, x0, z1, -1, 0],
  ])
    stone(B, [a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b], [nx, 0, nz], color, 0, Math.hypot(c - a, d - b));
  B.quad('plain', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], top);
}
/* a block of stone that follows the curve of the oval */
function clad(B, s0, s1, d0, d1, y0, y1, color) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 2.5));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n,
      b = s0 + ((s1 - s0) * (i + 1)) / n,
      { nx, nz } = ring((a + b) / 2);
    for (const [d, k] of [
      [d1, 1],
      [d0, -1],
    ])
      stone(B, at(a, d, y0), at(b, d, y0), at(b, d, y1), at(a, d, y1), [nx * k, 0, nz * k], color, a - s0, b - s0);
    B.quad('plain', at(a, d0, y1), at(b, d0, y1), at(b, d1, y1), at(a, d1, y1), [0, 1, 0], color);
  }
  for (const [e, k] of [
    [s0, -1],
    [s1, 1],
  ]) {
    const { nx, nz } = ring(e);
    stone(B, at(e, d0, y0), at(e, d1, y0), at(e, d1, y1), at(e, d0, y1), [nz * k, 0, -nx * k], color, 0, d1 - d0);
  }
}
/* large blocks with fine joints, painted pale so that each wall can tint it */
function stoneSheet(g) {
  const tone = ['#f4f2ef', '#e9e6e2', '#fbf9f6', '#eeebe7', '#e4e1dd'];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++) part(g, tone[(r * 3 + c * 2) % 5], 128, c * 128 - (r % 2) * 64, r * 128, 128, 128);
  for (let i = 0; i < 2600; i++)
    part(g, i % 3 ? '#dcd7d2' : '#ffffff', 128, (i * 193.7) % 509, (i * 71.3 + i * i * 0.37) % 509, 3, 3);
  for (let r = 0; r < 4; r++) {
    part(g, '#9f9a95', 70, 0, r * 128, 512, 4);
    for (let c = 0; c < 4; c++) part(g, '#9f9a95', 70, c * 128 + (r % 2) * 64, r * 128, 4, 128);
  }
}

/* grey paving slabs with dark joints, running towards the building, every other row shifted by half a slab */
function paveSheet(g) {
  const tone = ['#e2e0dc', '#d2d1cd', '#efede9', '#c6c6c3', '#dad7d1', '#cfd0ce', '#e8e4dd'];
  for (let c = 0; c < 8; c++)
    for (let r = 0; r < 9; r++) {
      const y = r * 64 - (c % 2) * 32;
      part(g, tone[(c * 3 + (r % 8) * 5 + (((r % 8) * c) % 3)) % 7], 128, c * 64, y, 64, 64);
    }
  for (let i = 0; i < 3000; i++)
    part(g, i % 2 ? '#bdbcb8' : '#f0eeea', 128, (i * 193.7) % 510, (i * 71.3 + i * i * 0.37) % 510, 2, 2);
  for (let c = 0; c < 8; c++) {
    part(g, '#74736f', 90, c * 64, 0, 2, 512);
    for (let r = 0; r < 8; r++) part(g, '#74736f', 90, c * 64, r * 64 + (c % 2) * 32, 64, 2);
  }
}

/* ---------- painted sheets ---------- */
/* four bays of the curved wall, 12.3 m from the top: band, two rows of white-framed windows, rusticated render */
function wallSheet(g, e) {
  const Y = (m) => (m / REACH) * 512;
  part(g, WALL, 128, 0, 0, 512, 512);
  for (let y = Y(1.5), r = 0; y < 512; y += Y(0.55), r++) {
    part(g, JOINT, 100, 0, y, 512, 2);
    for (let x = r % 2 ? 0 : 24; x < 512; x += 48) part(g, JOINT, 100, x, y, 2, Y(0.55));
  }
  part(g, LIGHT, 190, 0, 0, 512, Y(0.3));
  part(g, '#b0aa9f', 140, 0, Y(0.3), 512, Y(0.9));
  part(g, SHADE, 80, 0, Y(1.2), 512, Y(0.15));
  part(g, LIGHT, 200, 0, Y(1.35), 512, Y(0.2));
  for (let i = 0; i < 4; i++) {
    const x = i * 128 + 25;
    for (const [top, h] of [
      [2.6, 2.6],
      [6.4, 2.4],
    ]) {
      part(g, '#8f8a81', 60, x - 9, Y(top) - 9, 96, Y(h) + 18);
      glass(g, x, Y(top), 78, Y(h), '#e6e4de', 3);
      part(g, '#e6e4de', 140, x, Y(top) + Y(h) * 0.66, 78, 3);
      lit(e, x, Y(top), 78, Y(h), top > 4 ? 0.3 : 0.12);
      part(g, LIGHT, 200, x - 9, Y(top + h) + 6, 96, 7);
    }
    part(g, '#96918a', 110, x, Y(5.6), 78, Y(0.4));
  }
  part(g, SHADE, 90, 0, Y(9.2), 512, Y(0.18));
  part(g, '#97928a', 150, 0, Y(9.38), 512, 512 - Y(9.38));
  for (let x = 0; x < 512; x += 64) part(g, JOINT, 110, x, Y(9.4), 2, 512);
}
/* the Palace's cladding, screen, sign, carved band and doors; the stadium's inscription and relief */
const R = {
  panel: [0, 0, 256, 256],
  title: [256, 0, 256, 96],
  relief: [256, 100, 256, 96],
  lattice: [256, 200, 256, 56],
  sign: [0, 260, 512, 40],
  screen: [0, 304, 512, 100],
  scroll: [0, 408, 512, 40],
  doors: [0, 452, 512, 60],
};
const uv = ([x, y, w, h], u0 = 0, u1 = 1, v0 = 0, v1 = 1) => {
  const a = (x + 1 + (w - 2) * u0) / 512,
    b = (x + 1 + (w - 2) * u1) / 512,
    d = 1 - (y + h - 1 - (h - 2) * v0) / 512,
    t = 1 - (y + h - 1 - (h - 2) * v1) / 512;
  return [a, d, b, d, b, t, a, t];
};
function sheet(g, e) {
  part(g, WHITE, 128, 0, 0, 512, 512);
  for (let i = 0; i <= 256; i += 42.6) {
    part(g, '#b9bec0', 80, i - 1, 0, 2, 256);
    part(g, '#b9bec0', 80, 0, i - 1, 256, 2);
  }
  const word = (c, text, x, y, size, w, color) => {
    c.fillStyle = color;
    c.font = `bold ${size}px Arial, sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, x, y, w);
  };
  // back of the scoreboard
  part(g, '#8f8b83', 128, 256, 0, 256, 96);
  part(g, '#b5afa3', 170, 262, 6, 244, 84);
  word(g, 'ЦЕНТРАЛЬНЫЙ', 384, 32, 30, 228, LETTER);
  word(g, 'СТАДИОН', 384, 66, 34, 228, LETTER);
  // relief: plain invented athletes
  part(g, '#9b968d', 110, 256, 100, 256, 96);
  g.strokeStyle = g.fillStyle = '#d2cdc2';
  g.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x = 288 + i * 64,
      s = i % 2 ? -1 : 1,
      line = (w, ...p) => {
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(x + p[0] * s, p[1]);
        for (let k = 2; k < p.length; k += 2) g.lineTo(x + p[k] * s, p[k + 1]);
        g.stroke();
      };
    g.beginPath();
    g.arc(x + 4 * s, 121, 8, 0, 7);
    g.fill();
    line(12, 2, 134, -4, 154);
    line(7, -4, 154, 14, 168, 10, 188);
    line(7, -4, 154, -14, 172, -26, 184);
    line(6, 2, 136, 18, 126, 24, 110);
    line(6, 2, 136, -16, 144, -24, 132);
  }
  // the lattice of angled slabs before the Palace's upper glazing, as first built
  part(g, '#6f7a80', 60, 256, 200, 256, 56);
  g.strokeStyle = '#cfd1cd';
  g.lineWidth = 3.5;
  for (let x = 256; x <= 512; x += 16) {
    g.beginPath();
    g.moveTo(x - 7, 214);
    g.lineTo(x + 7, 200);
    g.moveTo(x - 7, 228);
    g.lineTo(x + 7, 214);
    g.moveTo(x - 7, 242);
    g.lineTo(x + 7, 228);
    g.moveTo(x - 7, 256);
    g.lineTo(x + 7, 242);
    g.stroke();
  }
  // gold letters on white
  part(g, WHITE, 128, 0, 260, 512, 40);
  word(g, 'БАЛУАН ШОЛАҚ АТЫНДАҒЫ СПОРТ КЕШЕНІ', 256, 281, 25, 506, '#8f7534');
  word(e, 'БАЛУАН ШОЛАҚ АТЫНДАҒЫ СПОРТ КЕШЕНІ', 256, 281, 25, 506, '#c9a85a');
  // the dark slanting screen with its diamond grid
  part(g, '#98a3a0', 100, 0, 304, 512, 100);
  g.save();
  g.beginPath();
  g.rect(0, 304, 512, 100);
  g.clip();
  g.strokeStyle = '#a6b0ad';
  g.lineWidth = 1;
  for (let x = -100; x < 620; x += 20) {
    g.beginPath();
    g.moveTo(x, 304);
    g.lineTo(x + 100, 404);
    g.moveTo(x + 100, 304);
    g.lineTo(x, 404);
    g.stroke();
  }
  g.restore();
  // scroll ornament carved in the white band
  part(g, '#e8e8e4', 150, 0, 408, 512, 40);
  part(g, '#c4c6c4', 90, 0, 412, 512, 2);
  part(g, '#c4c6c4', 90, 0, 442, 512, 2);
  g.strokeStyle = '#a9aca9';
  g.lineWidth = 2.5;
  for (let x = 16; x < 512; x += 32) {
    g.beginPath();
    g.arc(x - 7, 431, 8, Math.PI * 0.2, Math.PI * 1.75);
    g.arc(x + 8, 423, 8, Math.PI * 1.1, Math.PI * 0.6);
    g.stroke();
  }
  // dark green glazing and doors
  part(g, '#27403c', 60, 0, 452, 512, 60);
  for (let i = 0; i < 16; i++) {
    const x = i * 32;
    glass(g, x + 3, 455, 26, 54, '#9aa3a0', 1);
    g.fillStyle = 'rgba(30,70,62,.55)';
    g.fillRect(x + 3, 455, 26, 54);
    lit(e, x + 3, 455, 26, 54, 0.7);
  }
}

/* ---------- letters: strokes on a 4 x 6 grid ---------- */
const O = [
  [1, 0],
  [3, 0],
  [4, 1.3],
  [4, 4.7],
  [3, 6],
  [1, 6],
  [0, 4.7],
  [0, 1.3],
  [1, 0],
];
const FONT = {
  О: [O],
  Р: [
    [
      [0, 0],
      [0, 6],
      [3, 6],
      [4, 5.2],
      [4, 3.6],
      [3, 2.8],
      [0, 2.8],
    ],
  ],
  Т: [
    [
      [0, 6],
      [4, 6],
    ],
    [
      [2, 6],
      [2, 0],
    ],
  ],
  А: [
    [
      [0, 0],
      [2, 6],
      [4, 0],
    ],
    [
      [0.8, 2],
      [3.2, 2],
    ],
  ],
  Л: [
    [
      [0, 0],
      [0.8, 0.6],
      [2, 6],
      [4, 6],
      [4, 0],
    ],
  ],
  Ы: [
    [
      [0, 6],
      [0, 0],
      [1.8, 0],
      [2.4, 0.8],
      [2.4, 2.4],
      [1.8, 3.2],
      [0, 3.2],
    ],
    [
      [4, 0],
      [4, 6],
    ],
  ],
  Қ: [
    [
      [0, 0],
      [0, 6],
    ],
    [
      [0, 2.8],
      [3.4, 6],
    ],
    [
      [1.2, 3.8],
      [3.4, 0],
      [4.2, 0],
      [4.2, -1],
    ],
  ],
  С: [
    [
      [4, 4.7],
      [3, 6],
      [1, 6],
      [0, 4.7],
      [0, 1.3],
      [1, 0],
      [3, 0],
      [4, 1.3],
    ],
  ],
  Д: [
    [
      [0, -0.8],
      [0, 0.4],
      [4, 0.4],
      [4, -0.8],
    ],
    [
      [0.6, 0.4],
      [1.6, 6],
      [3.5, 6],
      [3.5, 0.4],
    ],
  ],
  И: [
    [
      [0, 6],
      [0, 0],
      [4, 6],
      [4, 0],
    ],
  ],
  Н: [
    [
      [0, 0],
      [0, 6],
    ],
    [
      [4, 0],
      [4, 6],
    ],
    [
      [0, 3],
      [4, 3],
    ],
  ],
};
/* a word on the roof of the gate, facing out, from s0; slanted as on the photo */
function word(B, text, s0, y0, d, wide, high) {
  const step = wide / text.length,
    W = step * 0.7,
    t = 0.28;
  [...text].forEach((ch, i) => {
    for (const line of FONT[ch])
      for (let k = 0; k + 1 < line.length; k++) {
        const P = ([x, y]) => [s0 + i * step + (x / 4) * W + (y / 6) * 0.35, y0 + (y / 6) * high],
          a = P(line[k]),
          b = P(line[k + 1]),
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          u = [((b[0] - a[0]) / l) * t * 0.5, ((b[1] - a[1]) / l) * t * 0.5],
          v = [-u[1], u[0]];
        // the joints differ by a hair in depth so that overlapping strokes do not flicker
        prism(
          B,
          [
            [a[0] - u[0] - v[0], a[1] - u[1] - v[1]],
            [b[0] + u[0] - v[0], b[1] + u[1] - v[1]],
            [b[0] + u[0] + v[0], b[1] + u[1] + v[1]],
            [a[0] - u[0] + v[0], a[1] - u[1] + v[1]],
          ],
          d - 0.22,
          d + k * 0.006,
          LETTER,
          'b',
        );
      }
  });
}

/* a smooth round tube through points [x, y, z] of the model, with a radius at each; `flat` squeezes it
   along the axis `n`. Written straight into the batch so that neighbouring faces share their normals. */
function tube(B, pts, radii, color, sides = 8, n = null, flat = 1) {
  const [X, Z, k, s] = B.tf,
    T = (q) => [X + q[0] * k + q[2] * s, q[1], Z - q[0] * s + q[2] * k],
    R = (q) => [q[0] * k + q[2] * s, q[1], q[2] * k - q[0] * s],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    unit = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((v) => v / l);
    },
    buf = B.buf('plain', ...[0, 2].map((i) => T(pts[0])[i])),
    o = buf.p.length / 3,
    last = pts.length - 1;
  let u = null;
  pts.forEach((p, i) => {
    const t = unit(sub(pts[Math.min(last, i + 1)], pts[Math.max(0, i - 1)]));
    // carry the cross-section along the tube so that it does not twist
    const ref = u || n || (Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
      d = ref[0] * t[0] + ref[1] * t[1] + ref[2] * t[2];
    u = unit([ref[0] - t[0] * d, ref[1] - t[1] * d, ref[2] - t[2] * d]);
    const v = cross(t, u),
      slope = (radii[Math.max(0, i - 1)] - radii[Math.min(last, i + 1)]) / 0.5;
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2,
        c = Math.cos(a) * flat,
        e = Math.sin(a),
        q = [0, 1, 2].map((m) => p[m] + (u[m] * c + v[m] * e) * radii[i]),
        nn = unit([0, 1, 2].map((m) => u[m] * Math.cos(a) + v[m] * e * flat + t[m] * slope * 0.3));
      const w = R(nn),
        sheen = 0.86 + 0.3 * w[1] + 0.2 * w[0]; // painted in: the north front gets no sun to shine with
      buf.p.push(...T(q));
      buf.n.push(...w);
      buf.c.push(...color.map((v) => v * sheen));
      buf.u.push(0, 0);
    }
  });
  for (let i = 0; i < last; i++)
    for (let j = 0; j < sides; j++) {
      const a = o + i * sides + j,
        b = o + i * sides + ((j + 1) % sides);
      buf.i.push(a, b, b + sides, a, b + sides, a + sides);
    }
}
/* two silver athletes striding towards the gate, one behind the other, arms raised, hands open, on a red
   granite pedestal. Invented figures with plain faces, no likeness. */
function statues(B, s, d, g) {
  const base = g + 1.7;
  clad(B, s - 1.9, s + 1.9, d - 1.3, d + 1.3, g - 0.4, g + 1.5, GRANITE);
  band(B, s - 2.05, s + 2.05, d - 1.45, d + 1.45, g + 1.5, base, '#b98a7c');
  const skin = [0.57, 0.62, 0.7], // bright silver: they must stand out against the wall
    hair = [0.34, 0.38, 0.45];
  const figure = (ds, dd, h, turn, pose) => {
    // forward f is towards the gate, turned a little outwards; r is the figure's side towards the viewer
    const f = [-Math.cos(turn), Math.sin(turn)],
      r = [Math.sin(turn), Math.cos(turn)],
      P = ([a, y, z = 0]) => at(s + ds + (f[0] * a + r[0] * z) * h, d + dd + (f[1] * a + r[1] * z) * h, base + y * h),
      T = (line, radii, color = skin, sides = 8, n, flat) =>
        tube(
          B,
          line.map(P),
          radii.map((k) => k * h * 1.12),
          color,
          sides,
          n,
          flat,
        );
    // legs, each one unbroken surface from the hip to the toe, so that no joint shows
    for (const [z, knee, ankle, toe] of pose.legs) {
      const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, z],
        hip = [0, 1.02];
      T(
        [
          hip,
          mid(hip, knee, 0.45),
          mid(hip, knee, 0.88),
          [...knee, z],
          mid(knee, ankle, 0.3),
          mid(knee, ankle, 0.9),
          [...ankle, z],
          [...toe, z],
          [toe[0] + 0.08, toe[1], z],
        ],
        [0.11, 0.1, 0.07, 0.066, 0.075, 0.04, 0.038, 0.04, 0.012],
        skin,
        9,
      );
    }
    // body from the hips to the shoulders, broader across than deep
    T(
      [
        [0, 0.9],
        [0, 1.02],
        [0.04, 1.14],
        [0.1, 1.3],
        [0.13, 1.42],
        [0.15, 1.49],
        [0.16, 1.54],
      ],
      [0.08, 0.17, 0.12, 0.172, 0.18, 0.12, 0.05],
      skin,
      10,
      [f[0], 0, f[1]],
      0.78,
    );
    T(
      [
        [0.14, 1.48],
        [0.19, 1.63],
      ],
      [0.062, 0.052],
    );
    // head with a small chin and nose, and a mass of waved hair swept back
    T(
      [
        [0.22, 1.585],
        [0.215, 1.63],
        [0.205, 1.71],
        [0.2, 1.78],
        [0.195, 1.815],
      ],
      [0.03, 0.084, 0.108, 0.08, 0.02],
      skin,
      10,
    );
    T(
      [
        [0.29, 1.72],
        [0.325, 1.685],
      ],
      [0.018, 0.022],
      skin,
      5,
    );
    T(
      [
        [0.24, 1.825],
        [0.18, 1.83],
        [0.11, 1.79],
        [0.07, 1.71],
        [0.03, 1.63],
        [0.01, 1.57],
      ],
      [0.03, 0.105, 0.125, 0.11, 0.08, 0.02],
      hair,
      9,
    );
    for (const k of [-1, 1])
      T(
        [
          [0.23, 1.81, k * 0.05],
          [0.16, 1.77, k * 0.105],
          [0.11, 1.69, k * 0.1],
          [0.04, 1.66, k * 0.12],
        ],
        [0.025, 0.058, 0.045, 0.012],
        hair,
        6,
      );
    for (const [z, out_] of [
      [-0.07, 0.02],
      [0, -0.02],
      [0.07, 0.02],
    ])
      T(
        [
          [0.14, 1.8, z],
          [0.07, 1.74, z * 1.5 + out_],
          [0.05, 1.66, z * 1.2],
          [-0.02, 1.6, z * 1.7 + out_],
          [-0.04, 1.53, z * 1.4],
        ],
        [0.04, 0.05, 0.045, 0.032, 0.006],
        hair,
        6,
      );
    // arms, with an open hand of four fingers and a thumb
    for (const [z, elbow, wrist, palm] of pose.arms) {
      const root = [0.12, 1.45, z],
        mid = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
      T(
        [
          [0.13, 1.43, z * 0.5],
          root,
          mid(root, elbow, 0.5),
          mid(root, elbow, 0.9),
          elbow,
          mid(elbow, wrist, 0.25),
          wrist,
        ],
        [0.06, 0.07, 0.056, 0.046, 0.045, 0.048, 0.028],
      );
      const up = [palm[0] - wrist[0], palm[1] - wrist[1], palm[2] - wrist[2]],
        tip = (k, q = 1) => [palm[0] + up[0] * q, palm[1] + up[1] * q - Math.abs(k) * 0.012, palm[2] + k * 0.032];
      T([wrist, palm, tip(0, 0.25)], [0.028, 0.048, 0.03], skin, 6, [f[0], 0, f[1]], 0.45);
      for (const k of [-1.2, -0.4, 0.4, 1.2])
        T([[palm[0], palm[1], palm[2] + k * 0.026], tip(k)], [0.015, 0.009], skin, 4);
      T([wrist, [palm[0] - up[2] * 0.3, palm[1] - 0.01, palm[2] - Math.sign(z) * 0.075]], [0.022, 0.01], skin, 4);
    }
  };
  // in front, nearer the viewer: one hand held up and open ahead of her, the other swung back
  figure(0.15, 0.5, 1.75, 0.45, {
    legs: [
      [0.1, [0.36, 0.56], [0.36, 0.09], [0.47, 0.035]],
      [-0.1, [-0.17, 0.57], [-0.54, 0.24], [-0.56, 0.09]],
    ],
    arms: [
      [0.2, [0.22, 1.25, 0.42], [0.5, 1.56, 0.4], [0.54, 1.66, 0.4]],
      [-0.2, [-0.13, 1.33, -0.34], [-0.38, 1.18, -0.38], [-0.45, 1.13, -0.38]],
    ],
  });
  // behind, on the gate side of the pedestal: an arm curved up over her head
  figure(-0.45, -0.45, 1.8, 0.2, {
    legs: [
      [-0.1, [0.25, 0.55], [0.14, 0.09], [0.26, 0.035]],
      [0.1, [-0.06, 0.55], [-0.36, 0.13], [-0.31, 0.035]],
    ],
    arms: [
      [0.2, [0.02, 1.74, 0.31], [0.25, 2.03, 0.18], [0.33, 2.06, 0.14]],
      [-0.2, [0.4, 1.36, -0.3], [0.66, 1.52, -0.22], [0.75, 1.57, -0.21]],
    ],
  });
}

/* the north gate: pylons, two rows of square columns, deep lintel, openwork parapet, the big letters */
function gate(B, g) {
  const y = (h) => g + h;
  for (const s of [-6.9, -2.3, 2.3, 6.9])
    for (const d of [-0.75, -5.6]) post(B, s, d, 1.15, y(-0.6), y(9.6), d > -3 ? LIGHT : WALL);
  // ceiling, the beams that run back from each column, and the two lintels
  band(B, -GATE, GATE, -6.3, -1.35, y(10.9), y(11.4), SHADE);
  for (const s of [-10.9, -6.9, -2.3, 2.3, 6.9, 10.9])
    band(B, s - 0.45, s + 0.45, -6.3, -1.2, y(9.9), y(11), '#8d897f');
  band(B, -GATE, GATE, -1.35, -0.1, y(9.6), y(11.6), WALL);
  band(B, -GATE, GATE, -6.2, -5, y(9.6), y(11.4), '#8f8b82');
  band(B, -GATE, GATE, -6.3, 0, y(11.6), y(11.9), LIGHT);
  band(B, -GATE - 0.1, GATE + 0.1, -6.5, 0.35, y(11.9), y(12.15), '#c4beb1');
  // parapet of small square openwork panels
  band(B, -GATE, GATE, -0.35, 0.05, y(12.15), y(12.32), LIGHT, 2.9);
  band(B, -GATE, GATE, -0.35, 0.05, y(13.02), y(13.2), LIGHT, 2.9);
  for (let i = 0; i <= 25; i++) {
    const s = -GATE + (i * GATE * 2) / 25;
    post(B, s, -0.15, 0.3, y(12.3), y(13.05), LIGHT);
    if (i === 25) break;
    post(B, s + GATE / 25, -0.15, 0.09, y(12.3), y(13.05), WALL);
    band(B, s, s + (GATE * 2) / 25, -0.19, -0.11, y(12.63), y(12.72), WALL);
  }
  // pylons of large stone blocks with fine joints, and flat caps
  for (const k of [-1, 1]) {
    const [a, b] = k < 0 ? [-SIDE, -GATE] : [GATE, SIDE];
    clad(B, a, b, -6.6, 0.7, y(-1), y(13.3), '#aba69d');
    band(B, a - 0.25, b + 0.25, -6.8, 0.95, y(13.3), y(13.75), '#8e8a81');
  }
  // railing gates behind the columns, about 3 m high
  for (let s = -GATE + 0.2; s < GATE; s += 0.36)
    prism(
      B,
      [
        [s, y(0)],
        [s + 0.07, y(0)],
        [s + 0.07, y(3)],
        [s, y(3)],
      ],
      -6.85,
      -6.78,
      IRON,
      'o',
    );
  for (const h of [0.35, 2.5]) band(B, -GATE, GATE, -6.9, -6.75, y(h), y(h + 0.09), IRON);
  for (const s of [-9.2, -4.6, 0, 4.6, 9.2]) post(B, s, -6.82, 0.22, y(-0.3), y(3.25), IRON);
  // lamps under the lintel
  for (const s of [-9.2, -4.6, 0, 4.6, 9.2])
    (band(B, s - 0.2, s + 0.2, -3.5, -3.1, y(10.75), y(10.9), '#fff'), lamp(B, s, -3.3, y(10.68), 0.5));
  // the two words, the emblem left abstract (a ball over sweeping rings), seven flagpoles
  const top = y(13.75);
  for (const [a, b] of [
    [-13.9, -2.7],
    [2.9, 13.3],
  ])
    band(B, a, b, -0.5, -0.3, top - 0.18, top - 0.06, IRON);
  word(B, 'ОРТАЛЫҚ', -14.1, top, -0.15, 11.8, 2.15);
  word(B, 'СТАДИОН', 2.9, top, -0.15, 11, 2.15);
  for (let s = -13.5; s <= 13.5; s += 2.25) if (Math.abs(s) > 2.6) post(B, s, -0.45, 0.1, y(13.2), top, IRON);
  const loop = (cs, cy, a, b, turn, n, w) => {
    const P = (i) => {
      const t = (i / n) * Math.PI * 2,
        u = Math.cos(t) * a,
        v = Math.sin(t) * b;
      return at(cs + u * Math.cos(turn) - v * Math.sin(turn), -0.2, cy + u * Math.sin(turn) + v * Math.cos(turn));
    };
    for (let i = 0; i < n; i++) beam(B, P(i), P(i + 1), w, LETTER);
  };
  loop(0, y(14.7), 2, 0.75, 0.3, 18, 0.22);
  loop(0.2, y(14.8), 1.3, 0.45, 0.6, 14, 0.18);
  loop(0, y(16.55), 0.75, 0.75, 0, 14, 0.2);
  loop(0, y(16.55), 0.38, 0.38, 0, 8, 0.4);
  post(B, 0, -0.2, 0.16, y(13.2), y(16), IRON);
  for (let i = -3; i <= 3; i++) {
    const s = i * 2.7;
    post(B, s, -2.2, 0.09, y(12.1), y(19.4 - Math.abs(i) * 0.12), '#dfe1e0');
    if (i === 1) band(B, s + 0.05, s + 1.15, -2.22, -2.18, y(18.3), y(19), '#22a6c2');
  }
  statues(B, 13.6, 2.4, g);
}
function lamp(B, s, d, y, w) {
  const [x, , z] = at(s, d, 0);
  B.box('lamp', x, y, z, w, 0.14, w, '#fff');
}

/* ---------- the curved wall, the other gates, the bowl ---------- */
const PIER = 62; // where the upright block closes the north-west wing on the 2008 photo
/* The top of the curved wall. Beside the gate the 2008 photo puts it level with the underside of the lintel, about
   two thirds of the pylon's height, so 10 m; it climbs a little to the south, where the ground is higher. */
const crest = (g) => (s) => {
  const t = Math.min(1, Math.max(0, (60 - ring(s).z) / 120));
  return g + 10 + 1.8 * t * t * (3 - 2 * t);
};
function wall(B, ground, topAt) {
  const step = BAY / 2,
    from = SIDE,
    to = L - SIDE,
    n = Math.ceil((to - from) / step);
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / n,
      b = from + ((to - from) * (i + 1)) / n,
      p = ring(a, 0),
      q = ring(b, 0),
      { nx, nz } = ring((a + b) / 2),
      ua = (a - from) / (BAY * 4),
      ub = (b - from) / (BAY * 4),
      ta = topAt(a),
      tb = topAt(b),
      top = (ta + tb) / 2,
      y0 = top - REACH,
      low = Math.min(ground(p.x, p.z), ground(q.x, q.z)) - 0.5,
      foot = Math.max(low, y0);
    B.quad('csWall', [p.x, foot, p.z], [q.x, foot, q.z], [q.x, tb, q.z], [p.x, ta, p.z], [nx, 0, nz], '#fff', [
      ua,
      (foot - y0) / REACH,
      ub,
      (foot - y0) / REACH,
      ub,
      1,
      ua,
      1,
    ]);
    if (low < y0) B.quad('plain', [p.x, low, p.z], [q.x, low, q.z], [q.x, y0, q.z], [p.x, y0, p.z], [nx, 0, nz], JOINT);
    // parapet coping and the inner face of the wall above the seats
    B.quad('plain', at(a, 0.3, ta), at(b, 0.3, tb), at(b, -0.9, tb), at(a, -0.9, ta), [0, 1, 0], LIGHT);
    B.quad('plain', at(a, 0.3, ta - 0.3), at(b, 0.3, tb - 0.3), at(b, 0.3, tb), at(a, 0.3, ta), [nx, 0, nz], LIGHT);
    B.quad(
      'plain',
      at(a, 0, ta - 0.3),
      at(b, 0, tb - 0.3),
      at(b, 0.3, tb - 0.3),
      at(a, 0.3, ta - 0.3),
      [0, -1, 0],
      SHADE,
    );
    B.quad('plain', at(a, -0.9, ta - 3), at(b, -0.9, tb - 3), at(b, -0.9, tb), at(a, -0.9, ta), [-nx, 0, -nz], WALL);
  }
  // flat pilasters between the bays
  for (let s = from + 0.3; s < to; s += BAY) {
    const p = ring(s);
    prism(
      B,
      [
        [s - 0.33, ground(p.x, p.z) - 0.4],
        [s + 0.33, ground(p.x, p.z) - 0.4],
        [s + 0.33, topAt(s) - 1.5],
        [s - 0.33, topAt(s) - 1.5],
      ],
      0,
      0.28,
      '#b4aea2',
      'b',
    );
  }
}
/* upright end blocks closing the curved wings */
function piers(B, ground, topAt) {
  for (const s of [PIER, L - PIER]) {
    const p = ring(s),
      top = topAt(s),
      g = ground(p.x, p.z);
    band(B, s - 3, s + 3, -2, 0.9, g - 1, top + 1.1, '#b0aa9f');
    band(B, s - 3.25, s + 3.25, -2.2, 1.15, top + 1.1, top + 1.5, LIGHT);
    for (const d of [-1.5, 0, 1.5])
      prism(
        B,
        [
          [s + d - 0.25, g + 1],
          [s + d + 0.25, g + 1],
          [s + d + 0.25, top - 0.4],
          [s + d - 0.25, top - 0.4],
        ],
        0.9,
        1.05,
        LIGHT,
        'b',
      );
  }
}
/* a side or south gate: doors with railings, a relief of athletes above, a break in the parapet */
function sideGate(B, ground, topAt, s) {
  const p = ring(s),
    top = topAt(s),
    g = ground(p.x, p.z);
  band(B, s - 7, s + 7, -1, 0.55, g - 1, top + 0.7, '#a8a298');
  band(B, s - 7.3, s + 7.3, -1.2, 0.85, top + 0.7, top + 1.05, LIGHT);
  for (const d of [-4.2, 0, 4.2]) {
    prism(
      B,
      [
        [s + d - 1.4, g],
        [s + d + 1.4, g],
        [s + d + 1.4, g + 3.4],
        [s + d - 1.4, g + 3.4],
      ],
      0.5,
      0.6,
      '#2b2c2c',
      'b',
    );
    for (let k = -1.2; k <= 1.21; k += 0.4) post(B, s + d + k, 0.68, 0.07, g, g + 2.8, IRON);
  }
  const h0 = Math.min(g + 4, top - 2.6),
    h1 = Math.min(h0 + 2.6, top + 0.2);
  for (const k of [-1, 0, 1]) {
    const a = s + k * 4.4 - 2.1,
      b = s + k * 4.4 + 2.1;
    B.quad(
      'csSheet',
      at(a, 0.62, h0),
      at(b, 0.62, h0),
      at(b, 0.62, h1),
      at(a, 0.62, h1),
      [p.nx, 0, p.nz],
      '#fff',
      uv(R.relief),
    );
  }
}
function scoreboard(B, ground, topAt) {
  const s = L / 2,
    top = topAt(s),
    a = s - 10,
    b = s + 10,
    p = ring(s),
    y0 = top + 1.1,
    y1 = top + 7;
  for (const k of [-8, -3, 3, 8]) post(B, s + k, -1.6, 0.7, ground(p.x, p.z) - 0.5, y0 + 1, WALL);
  band(B, a, b, -2, -1.1, y0, y1, '#8f8b83', 2.5);
  for (let i = 0; i < 8; i++) {
    const c = a + i * 2.5,
      d = c + 2.5;
    B.quad(
      'csSheet',
      at(c, -1.08, y0 + 0.2),
      at(d, -1.08, y0 + 0.2),
      at(d, -1.08, y1 - 0.2),
      at(c, -1.08, y1 - 0.2),
      [p.nx, 0, p.nz],
      '#fff',
      uv(R.title, i / 8, (i + 1) / 8),
    );
  }
  // the screen that faces the pitch
  band(B, a + 1.2, b - 1.2, -2.12, -2, y0 + 0.8, y1 - 0.8, '#15181c', 2.5);
}
/* tiers of seats from the track up to the wall, the pitch, the track */
function bowl(B, ground, topAt, year) {
  const ROWS = 9,
    seg = 96,
    gap = GATE + 1.6,
    cuts = [];
  for (let i = 0; i <= seg; i++) cuts.push(gap + ((L - gap * 2) * i) / seg);
  // for each cut: the foot and the head of the tiers
  const col = cuts.map((s) => {
    const o = ring(s, -0.9),
      r = Math.hypot(o.x, o.z),
      k = Math.min(1, reach(INNER, o.x, o.z) / r),
      ix = o.x * k,
      iz = o.z * k,
      y0 = ground(ix, iz) + 1.3,
      y1 = Math.max(topAt(s) - 1.3, y0 + 2);
    return (t, up = 0) => [ix + (o.x - ix) * t, y0 + (y1 - y0) * t + up, iz + (o.z - iz) * t];
  });
  // colours are not known: muted blocks of blue, sand and grey; wooden benches before 1997
  const SEATS = year < 1997 ? ['#8a6a48', '#7d603f'] : ['#4f6d8c', '#4f6d8c', '#b3a27c', '#8d959b'];
  for (let i = 0; i < seg; i++) {
    const a = col[i],
      b = col[i + 1],
      m = a(0),
      n = b(0),
      out = [-(n[2] - m[2]), 0, n[0] - m[0]],
      inw = [-out[0], 0, -out[2]],
      aisle = i % 8 === 0,
      c = SEATS[Math.floor(i / 8) % SEATS.length];
    B.quad('plain', [m[0], m[1] - 2, m[2]], [n[0], n[1] - 2, n[2]], n, m, inw, '#8f8c85');
    for (let r = 0; r < ROWS; r++) {
      const t = r / ROWS,
        u = (r + 1) / ROWS,
        h = (b(u)[1] - b(t)[1] + a(u)[1] - a(t)[1]) / 2;
      B.quad('plain', a(t), b(t), b(u, -h), a(u, -h), [0, 1, 0], aisle ? '#9a978f' : c);
      B.quad('plain', a(u, -h), b(u, -h), b(u), a(u), inw, aisle ? '#7c7971' : '#8a877f');
    }
  }
  // the ends of the tiers beside the gate
  for (const [c, dir] of [
    [col[0], -1],
    [col[seg], 1],
  ])
    for (let r = 0; r < ROWS; r++) {
      const a = c(r / ROWS),
        b = c((r + 1) / ROWS);
      B.quad(
        'plain',
        [a[0], ground(a[0], a[2]) - 0.5, a[2]],
        [b[0], ground(b[0], b[2]) - 0.5, b[2]],
        [b[0], b[1], b[2]],
        [a[0], b[1], a[2]],
        [dir, 0, 0],
        '#9a958c',
      );
    }
  const inside = (x, z) => Math.hypot(x, z) < reach(INNER, x, z) + 2.5;
  drape(B, ground, -62, -104, 60, 104, 5.5, 0.24, '#a4574a', inside);
  const stripe = (i, j) => (j % 2 ? '#4f8a3c' : '#5c9845');
  drape(B, ground, -34, -55, 34, 55, 4.9, 0.32, stripe);
  const line = (x0, z0, x1, z1) => drape(B, ground, x0, z0, x1, z1, 3.5, 0.37, '#e8ece6');
  for (const z of [-52.5, 0, 52.4]) line(-32, z - 0.1, 32, z + 0.1);
  for (const x of [-32, 31.8]) line(x, -52.5, x + 0.2, 52.5);
  for (const k of [-1, 1]) {
    line(-20, k * 36 - 0.1, 20, k * 36 + 0.1);
    for (const x of [-20, 19.8]) line(x, Math.min(k * 36, k * 52.5), x + 0.2, Math.max(k * 36, k * 52.5));
    const z = k * 52.6,
      g = ground(0, z);
    for (const x of [-3.66, 3.66]) B.box('plain', x, g, z, 0.14, 2.6, 0.14, '#fff');
    B.box('plain', 0, g + 2.5, z, 7.46, 0.14, 0.14, '#fff');
  }
  for (let i = 0; i < 32; i++) {
    const P = (k, r) => {
      const t = (k / 32) * Math.PI * 2,
        x = Math.sin(t) * r,
        z = Math.cos(t) * r;
      return [x, ground(x, z) + 0.38, z];
    };
    B.quad('plain', P(i, 9), P(i + 1, 9), P(i + 1, 9.2), P(i, 9.2), [0, 1, 0], '#e8ece6');
  }
}
/* the flat canopy over the west stand, built about 2002-04; outline from OpenStreetMap */
const ROOF = [
  [51.6, 60.7],
  [71.6, 73.4],
  [76.3, 63.3],
  [80.5, 51.9],
  [84.3, 40.1],
  [87.4, 27.2],
  [89.5, 13.5],
  [90.2, -1.3],
  [90.1, -15.7],
  [88.4, -28.3],
  [85.7, -42.5],
  [81.7, -57.4],
  [73.3, -76.1],
  [53.2, -65],
];
/* The mapped outline, seen from the photographer's place, puts both ends of the roof where the 2008 photo has them.
   Heights are read off that photo and ESTIMATED: the back edge 24 m above the forecourt, the pitch edge tilted up to
   28.5, a deep wedge at the back, lattice trusses to about 30. The map says 20 m, which would hide most of the roof
   behind the wing from where the photo was taken. */
function canopy(B, ground, g, far) {
  const out = ROOF.slice(1, 13),
    n = out.length - 1,
    back = g + 24,
    front = g + 28.5,
    DEEP = 5, // how far the wedge hangs below the back edge, and how far it is drawn in there
    // the front edge, running north to south, matched to the back edge point by point
    inner = out.map((_, i) => [51.6 + (1.6 * i) / n, 60.7 - (125.7 * i) / n]),
    P = ([x, z], y) => [x, y, z],
    heel = out.map(([x, z]) => [x - DEEP, z]),
    // on the roof, k of the way from the back edge to the front, h above it
    R = (i, k, h) => [
      out[i][0] + (inner[i][0] - out[i][0]) * k,
      back + (front - back) * k + h,
      out[i][1] + (inner[i][1] - out[i][1]) * k,
    ];
  for (let i = 0; i < n; i++) {
    const j = i + 1;
    B.quad(
      'plain',
      P(inner[i], front - 0.7),
      P(inner[j], front - 0.7),
      P(heel[j], back - DEEP),
      P(heel[i], back - DEEP),
      [0, -1, 0],
      '#efece3',
    );
    B.quad('plain', R(i, 1, 0), R(j, 1, 0), R(j, 0, 0), R(i, 0, 0), [0, 1, 0], '#b4b9bb');
    B.quad('plain', P(inner[i], front - 0.7), P(inner[j], front - 0.7), R(j, 1, 0), R(i, 1, 0), [-1, 0, 0], STEEL);
    B.quad(
      'plain',
      P(heel[i], back - DEEP),
      P(heel[j], back - DEEP),
      R(j, 0, -0.6),
      R(i, 0, -0.6),
      [1, -0.5, 0],
      '#e6e3da',
    );
    B.quad('plain', R(i, 0, -0.6), R(j, 0, -0.6), R(j, 0, 0), R(i, 0, 0), [1, 0, 0], '#f4f4f0');
  }
  for (const [i, z] of [
    [0, 1],
    [n, -1],
  ]) {
    B.quad(
      'plain',
      P(inner[i], front - 0.7),
      P(heel[i], back - DEEP),
      R(i, 0, -0.6),
      R(i, 1, -0.6),
      [0, 0, z],
      '#efece3',
    );
    B.quad('plain', R(i, 1, -0.7), R(i, 0, -0.7), R(i, 0, 0), R(i, 1, 0), [0, 0, z], '#f8f8f4');
  }
  // bold white lattice trusses on the roof, tallest at the back, and the columns under the wedge
  const step = far ? 3 : 1,
    TALL = 6.2,
    REACHES = 0.74;
  const chord = (i, k) => R(i, k * REACHES + 0.02, 0.3 + (TALL - 0.3) * (1 - k));
  for (let i = 0; i <= n; i += step) {
    const x = heel[i][0] - 1,
      z = heel[i][1];
    beam(B, [x, ground(x, z), z], [x, back - DEEP + 0.6, z], 0.6, STEEL);
    beam(B, R(i, 0.02, 0), chord(i, 0), 0.5, STEEL);
    beam(B, chord(i, 0), chord(i, 1), 0.45, STEEL);
    if (far) continue;
    beam(B, R(i, 0.02, 0.3), chord(i, 1), 0.3, STEEL);
    for (let k = 1; k < 5; k++) {
      const foot = R(i, (k / 5) * REACHES + 0.02, 0.3);
      beam(B, foot, chord(i, k / 5), 0.26, STEEL);
      beam(B, foot, chord(i, (k - 1) / 5), 0.26, STEEL);
    }
  }
  for (let i = 0; i < n; i += step) {
    const j = Math.min(n, i + step);
    for (const k of far ? [0] : [0, 0.2]) beam(B, chord(i, k), chord(j, k), 0.36, STEEL);
    if (far) continue;
    beam(B, R(i, 0.02, 0.3), R(j, 0.02, 0.3), 0.3, STEEL);
    beam(B, chord(i, 0), R(j, 0.02, 0.3), 0.26, STEEL);
    beam(B, R(i, 0.02, 0.3), chord(j, 0), 0.26, STEEL);
  }
}
/* four lattice masts; their number and places are not known */
const MASTS = [80, 235, L - 235, L - 80];
function masts(B, ground, far) {
  for (const s of MASTS) {
    const p = ring(s, 6),
      g = ground(p.x, p.z),
      H = 43,
      C = (i, y) => {
        const r = 1.7 - (y / H) * 1.1;
        return [p.x + (i & 1 ? r : -r), g + y, p.z + (i & 2 ? r : -r)];
      };
    for (let i = 0; i < 4; i++) beam(B, C(i, 0), C(i, H), far ? 0.45 : 0.24, '#aeb3b6');
    if (!far)
      for (let y = 0; y < H - 6; y += 8)
        for (const [i, j] of [
          [0, 1],
          [1, 3],
          [3, 2],
          [2, 0],
        ]) {
          beam(B, C(i, y), C(j, y + 8), 0.1, '#aeb3b6');
          beam(B, C(i, y + 8), C(j, y + 8), 0.1, '#aeb3b6');
        }
    // the frame of lamps turned to the pitch
    const l = Math.hypot(p.x, p.z),
      tx = p.z / l,
      tz = -p.x / l,
      Q = (u, y, f = 0) => [p.x + tx * u - (p.x / l) * f, g + y, p.z + tz * u - (p.z / l) * f];
    B.quad('plain', Q(-3.6, H), Q(3.6, H), Q(3.6, H + 3.4), Q(-3.6, H + 3.4), [p.x, 0, p.z], '#565c61');
    B.quad(
      'plain',
      Q(-3.6, H, 0.1),
      Q(3.6, H, 0.1),
      Q(3.6, H + 3.4, 0.1),
      Q(-3.6, H + 3.4, 0.1),
      [-p.x, 0, -p.z],
      '#565c61',
    );
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const u = -3.3 + i * 1.15,
          y = H + 0.35 + j;
        B.quad(
          'lamp',
          Q(u, y, 0.2),
          Q(u + 0.85, y, 0.2),
          Q(u + 0.85, y + 0.65, 0.2),
          Q(u, y + 0.65, 0.2),
          [-p.x, 0, -p.z],
          '#d8d8d0',
        );
      }
  }
}

function conifer(B, x, z, g, h, k) {
  B.cyl('plain', x, g - 0.2, z, 0.25, 1.2, '#4a382a', 6);
  for (let i = 0; i < 6; i++) {
    const y = g + 0.9 + (h * i) / 7.5,
      r = h * 0.2 * (1 - i / 7) + 0.2;
    B.lathe(
      'plain',
      x,
      z,
      [
        [r * 0.35, y - 0.1],
        [r, y],
        [0.05, y + h * 0.3],
      ],
      9,
      '#2b4432',
      (a) => ['#263d2d', '#2f4a36', '#35503a'][(a + i + k) % 3],
    );
  }
}
/* the asphalt forecourt, its conifers and lamps, and the small round fountain towards Abay */
function forecourt(B, ground) {
  drape(
    B,
    ground,
    -36,
    108,
    36,
    150,
    3,
    0.17,
    (i, j) => ((i * 7 + j * 5) % 11 ? '#5b5854' : '#57544f'),
    (x, z) => Math.hypot(x, z) > reach(OUTER, x, z) - 0.5,
  );
  for (const [i, [x, z, h]] of [
    [-27, 135, 11],
    [-30, 141, 8.5],
    [-31, 130, 9.5],
    [31, 143, 8],
    [35, 134, 9.5],
  ].entries())
    conifer(B, x, z, ground(x, z), h, i);
  for (const [x, z] of [
    [-22, 127],
    [23, 127],
    [-22, 147],
    [23, 147],
  ]) {
    const g = ground(x, z);
    B.cyl('plain', x, g - 0.2, z, 0.13, 5, '#2c3032', 7, 0.08);
    B.box('plain', x, g + 4.75, z, 0.7, 0.1, 0.7, '#2c3032');
    B.box('lamp', x, g + 4.85, z, 0.42, 0.5, 0.42, '#fff');
  }
  const x = -16,
    z = 210,
    g = ground(x, z);
  B.lathe(
    'conc',
    x,
    z,
    [
      [4.2, g - 0.6],
      [4.2, g + 0.6],
      [3.7, g + 0.6],
      [3.7, g + 0.2],
    ],
    20,
    '#b8aca0',
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [3.75, g + 0.42],
      [0, g + 0.45],
    ],
    20,
    '#5d93a6',
  );
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI) / 4,
      r = i < 8 ? 2 : 0;
    B.cyl('lamp', x + Math.sin(a) * r, g + 0.4, z + Math.cos(a) * r, 0.09, i < 8 ? 1.1 : 2.3, '#dfeaee', 5, 0.02);
  }
}

function build(B, { ground, year }) {
  const g = ground(0, 114.6),
    top = crest(g);
  wall(B, ground, top);
  piers(B, ground, top);
  gate(B, g);
  for (const s of [L * 0.25, L * 0.5, L * 0.75, L * 0.37, L * 0.63]) sideGate(B, ground, top, s);
  scoreboard(B, ground, top);
  bowl(B, ground, top, year);
  if (year >= 2004) canopy(B, ground, g);
  masts(B, ground);
  forecourt(B, ground);
}
function far(B, { ground, year }) {
  const g = ground(0, 114.6),
    topAt = crest(g),
    n = 56;
  for (let i = 0; i < n; i++) {
    const a = SIDE + ((L - SIDE * 2) * i) / n,
      b = SIDE + ((L - SIDE * 2) * (i + 1)) / n,
      p = ring(a),
      q = ring(b),
      { nx, nz } = ring((a + b) / 2),
      top = topAt((a + b) / 2),
      y = Math.min(ground(p.x, p.z), ground(q.x, q.z)) - 1;
    B.quad('plain', at(a, 0, y), at(b, 0, y), at(b, 0, top), at(a, 0, top), [nx, 0, nz], '#a39e94');
    for (const h of [top - 5.1, top - 8.8])
      if (h > y + 1)
        B.quad(
          'plain',
          at(a + 1, 0.12, h),
          at(b - 1, 0.12, h),
          at(b - 1, 0.12, h + 2.6),
          at(a + 1, 0.12, h + 2.6),
          [nx, 0, nz],
          '#6d7276',
        );
    B.quad('plain', at(a, 0, top), at(b, 0, top), at(b, -14, top - 5), at(a, -14, top - 5), [0, 1, 0], '#7d8890');
  }
  for (const [a, b] of [
    [-SIDE, -GATE],
    [GATE, SIDE],
  ])
    band(B, a, b, -6.6, 0.7, g - 1, g + 13.7, '#a5a097');
  for (const s of [-6.9, -2.3, 2.3, 6.9]) post(B, s, -0.75, 1.3, g - 1, g + 9.6, LIGHT);
  band(B, -GATE, GATE, -6.3, 0.1, g + 9.6, g + 13.2, WALL, 8);
  for (const [a, b] of [
    [-13.8, -2.6],
    [3, 13.8],
  ])
    for (let i = 0; i < 7; i++) {
      const s = a + ((b - a) * i) / 7;
      prism(
        B,
        [
          [s, g + 13.8],
          [s + 1.15, g + 13.8],
          [s + 1.45, g + 15.9],
          [s + 0.3, g + 15.9],
        ],
        -0.35,
        -0.15,
        LETTER,
        'o',
      );
    }
  if (year >= 2004) canopy(B, ground, g, true);
  masts(B, ground, true);
}

const collide = [];
{
  const along = (s0, s1, d, step = 3) => {
    const n = Math.ceil((s1 - s0) / step);
    for (let i = 0; i < n; i++) {
      const a = ring(s0 + ((s1 - s0) * i) / n, d),
        b = ring(s0 + ((s1 - s0) * (i + 1)) / n, d);
      collide.push([a.x, a.z, b.x, b.z]);
    }
  };
  const across = (s, d0, d1) => {
    const a = ring(s, d0),
      b = ring(s, d1);
    collide.push([a.x, a.z, b.x, b.z]);
  };
  along(SIDE, L - SIDE, -0.2);
  along(-GATE, GATE, -6.8);
  for (const s of [-6.9, -2.3, 2.3, 6.9]) for (const d of [-0.75, -5.6]) along(s - 0.3, s + 0.3, d);
  for (const [a, b] of [
    [-SIDE, -GATE],
    [GATE, SIDE],
  ]) {
    for (const d of [-6.3, 0.35]) along(a + 0.3, b - 0.3, d);
    across(a + 0.3, -6.3, 0.35);
    across(b - 0.3, -6.3, 0.35);
  }
  // the statues' pedestal
  along(12, 15.2, 2.4, 1);
  for (const s of [PIER, L - PIER]) along(s - 2.8, s + 2.8, 0.6);
  for (const s of MASTS) along(s - 1.4, s + 1.4, 6, 1);
}

/* ====================== the Sports Palace ====================== */
/* its outline in the same frame, around its own middle: [x0, z0, x1, z1, height] */
const PARTS = [
  [-41, -59.2, 38.2, -39, 13],
  [-28.3, -39, 22, 41.8, 13],
  [-44.9, -39, -28.3, 41.8, 9],
  [22, -38.4, 38.2, 9, 9],
  [22, 9, 26.2, 41.8, 9],
  [38.2, -24, 43.6, 7, 3],
];
const F0 = 41.8, // the back of the front range
  F1 = 52.4; // the front
/* a wall face tiled with square white panels; u runs left to right seen from outside */
function panels(B, x0, z0, x1, z1, y0, y1, n, color = '#fff') {
  const l = Math.hypot(x1 - x0, z1 - z0),
    k = Math.max(1, Math.ceil(l / 8 - 0.02)),
    m = Math.max(1, Math.ceil((y1 - y0) / 8 - 0.05));
  for (let i = 0; i < k; i++)
    for (let j = 0; j < m; j++) {
      const a = i / k,
        b = (i + 1) / k,
        c = y0 + j * 8,
        d = Math.min(y1, c + 8);
      B.quad(
        'csSheet',
        [x0 + (x1 - x0) * a, c, z0 + (z1 - z0) * a],
        [x0 + (x1 - x0) * b, c, z0 + (z1 - z0) * b],
        [x0 + (x1 - x0) * b, d, z0 + (z1 - z0) * b],
        [x0 + (x1 - x0) * a, d, z0 + (z1 - z0) * a],
        n,
        color,
        uv(R.panel, 0, l / k / 8, 0, (d - c) / 8),
      );
    }
}
function block(B, x0, z0, x1, z1, y0, y1) {
  panels(B, x0, z1, x1, z1, y0, y1, [0, 0, 1]);
  panels(B, x1, z0, x0, z0, y0, y1, [0, 0, -1]);
  panels(B, x1, z1, x1, z0, y0, y1, [1, 0, 0]);
  panels(B, x0, z0, x0, z1, y0, y1, [-1, 0, 0]);
  B.quad('plain', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], '#8e9092');
  for (const [a, b, c, d] of [
    [x0, z0, x1, z0],
    [x0, z1, x1, z1],
    [x0, z0, x0, z1],
    [x1, z0, x1, z1],
  ])
    B.box('plain', (a + c) / 2, y1 - 0.1, (b + d) / 2, c - a + 0.4, 0.4, d - b + 0.4, '#cfd2d3');
}
/* a quad of the sheet facing out of the front, in n pieces */
function front(B, r, x0, x1, y0, y1, z0, z1 = z0, n = 1, reps = 1) {
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n,
      b = x0 + ((x1 - x0) * (i + 1)) / n;
    B.quad(
      'csSheet',
      [a, y0, z0],
      [b, y0, z0],
      [b, y1, z1],
      [a, y1, z1],
      [0, 0.4, 1],
      '#fff',
      reps > 1 ? uv(r) : uv(r, i / n, (i + 1) / n),
    );
  }
}
function palaceFront(B, ground, y, rebuilt) {
  const X0 = -31.9,
    A = -21.9,
    C = 16,
    X1 = 26,
    WZ = 50.2; // the wall with the letters, set back behind a balcony
  // the two end blocks with slim fins, chains of linked rings on the eastern one
  for (const [a, b] of [
    [X0, A],
    [C, X1],
  ]) {
    block(B, a, F0, b, F1, y(-4), y(16));
    const m = (a + b) / 2;
    if (rebuilt)
      for (const k of [-2.3, 0, 2.3]) {
        B.box('plain', m + k, y(5.2), F1 + 0.12, 1.05, 10.4, 0.24, FIN);
        for (const o of [-0.3, 0.3]) B.box('plain', m + k + o, y(5.2), F1 + 0.26, 0.08, 10.4, 0.06, '#d5d8da');
      }
    // small pale links on a darker strip, at the foot of the two gaps between the fins
    if (rebuilt && a === X0)
      for (const k of [-1.15, 1.15]) {
        B.box('plain', m + k, y(5.2), F1 + 0.04, 1, 2.5, 0.08, '#8b9195');
        for (let j = 0; j < 3; j++) {
          const c = y(5.65 + j * 0.8),
            P = (i) => [m + k + Math.sin((i * Math.PI) / 3) * 0.38, c + Math.cos((i * Math.PI) / 3) * 0.4, F1 + 0.1];
          for (let i = 0; i < 6; i++) beam(B, P(i), P(i + 1), 0.1, '#dfe2e3');
        }
      }
  }
  // behind the central wall
  B.quad('plain', [A, y(13), WZ - 0.1], [C, y(13), WZ - 0.1], [C, y(13), F0], [A, y(13), F0], [0, 1, 0], '#8e9092');
  // the upper wall with its gently arched top
  const N = 12,
    arch = (i) => 13.1 + Math.sin((i / N) * Math.PI) * 1.35;
  for (let i = 0; i < N; i++) {
    const a = A + ((C - A) * i) / N,
      b = A + ((C - A) * (i + 1)) / N;
    B.quad(
      'csSheet',
      [a, y(9.2), WZ],
      [b, y(9.2), WZ],
      [b, y(arch(i + 1)), WZ],
      [a, y(arch(i)), WZ],
      [0, 0, 1],
      '#fff',
      uv(R.panel, 0, 0.4, 0, (arch(i) - 9.2) / 8),
    );
    beam(B, [a, y(arch(i)), WZ - 0.1], [b, y(arch(i + 1)), WZ - 0.1], 0.4, '#cfd2d3');
    B.quad(
      'plain',
      [a, y(13), WZ - 0.6],
      [b, y(13), WZ - 0.6],
      [b, y(arch(i + 1)), WZ - 0.6],
      [a, y(arch(i)), WZ - 0.6],
      [0, 0, -1],
      '#c9ccce',
    );
  }
  if (rebuilt) {
    front(B, R.sign, A + 3.5, C - 3.5, y(11.15), y(13.05), WZ + 0.06);
    // the balcony below the letters, and under it the screen, which leans out at the top: on the photo its foot
    // stands further back than the balcony's edge
    B.box('plain', (A + C) / 2, y(9.1), (WZ + F1 + 0.3) / 2, C - A, 0.5, F1 + 0.3 - WZ, '#dfe2e3');
    for (const h of [10.05, 10.5]) B.box('plain', (A + C) / 2, y(h), F1 + 0.15, C - A, 0.06, 0.06, '#b9bec2');
    for (let x = A; x <= C; x += 1.5) B.box('plain', x, y(9.6), F1 + 0.15, 0.06, 0.95, 0.06, '#b9bec2');
    for (let i = 0; i < 3; i++) {
      const a = A + ((C - A) * i) / 3,
        b = A + ((C - A) * (i + 1)) / 3;
      B.quad(
        'csSheet',
        [a, y(4.9), 51.1],
        [b, y(4.9), 51.1],
        [b, y(9.1), F1 + 0.2],
        [a, y(9.1), F1 + 0.2],
        [0, -0.3, 1],
        '#fff',
        uv(R.screen, i / 3, (i + 1) / 3),
      );
    }
  } else {
    // as first built: glazing behind a lattice of angled slabs
    front(B, R.lattice, A, C, y(4.9), y(9.2), 50.5, 50.5, 4, 4);
    B.quad('plain', [A, y(9.2), 50.5], [C, y(9.2), 50.5], [C, y(9.2), WZ], [A, y(9.2), WZ], [0, 1, 0], '#cfd2d3');
  }
  // carved white band across the whole front, red granite ends, dark glazing between
  B.box('plain', (X0 + X1) / 2, y(4.75), 52, X1 - X0 + 0.6, 0.22, 2, REDSTONE);
  for (const [a, b] of [
    [X0, A],
    [A, C],
    [C, X1],
  ])
    front(B, R.scroll, a, b, y(3.45), y(4.75), F1 + 0.3, F1 + 0.3, a === A ? 3 : 1, 3);
  B.quad(
    'plain',
    [X0, y(3.45), F1 + 0.3],
    [X1, y(3.45), F1 + 0.3],
    [X1, y(3.45), 50.4],
    [X0, y(3.45), 50.4],
    [0, -1, 0],
    '#b9bcbc',
  );
  for (const [a, b] of [
    [X0, A],
    [C, X1],
  ]) {
    slab(B, a, F1 - 0.12, b, F1 + 0.32, y(-4), y(3.45), REDSTONE);
  }
  front(B, R.doors, A, C, TERRACE, y(3.45), 50.4, 50.4, 2, 2);
  slab(B, A, 49.7, C, 50.7, y(-4), TERRACE, REDSTONE);
  if (!rebuilt) return;
  // the oval glass porch on ribs, hung with small warm lights, on banded square columns
  const cx = -1,
    cz = 52.6,
    rx = 16,
    rz = 10,
    n = 24,
    P = (i, k, h) => {
      const t = -Math.PI / 2 + (i / n) * Math.PI;
      return [cx + Math.sin(t) * rx * k, y(h), cz + Math.cos(t) * rz * k];
    };
  // one unbroken sheet of pale green glass: lit from below ('lamp' takes no shading), tinted from above
  const rim = (k) => 7.3 - 1.55 * k * k;
  for (let i = 0; i < n; i++) {
    for (const [k0, k1] of [
      [0, 0.5],
      [0.5, 1],
    ]) {
      // each starts on its outer edge, so the panes that meet at the middle still have a normal
      const q = (up) =>
        [
          [i, k1],
          [i + 1, k1],
          [i + 1, k0],
          [i, k0],
        ].map(([a, k]) => P(a, k, rim(k) + up));
      B.quad('tint', ...q(0), [0, 1, 0], '#a9bcb6');
      B.quad('lamp', ...q(-0.04), [0, -1, 0], (i + (k0 ? 1 : 0)) % 2 ? '#86a79e' : '#8fb0a6');
    }
    const t = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI;
    B.quad(
      'tint',
      P(i, 1, 5.3),
      P(i + 1, 1, 5.3),
      P(i + 1, 1, 5.75),
      P(i, 1, 5.75),
      [Math.sin(t), 0, Math.cos(t)],
      '#cfe0d8',
    );
    for (const h of [5.3, 5.78]) beam(B, P(i, 1.005, h), P(i + 1, 1.005, h), 0.14, '#e1e6e7');
    beam(B, P(i, 0.5, rim(0.5) - 0.13), P(i + 1, 0.5, rim(0.5) - 0.13), 0.09, '#e6ecec');
  }
  // the curved metal ribs, close together, and the strings of small warm lights between and along them
  const bulb = ([x, h, z], w = 0.05) => {
    B.quad('lamp', [x - w, h, z - w], [x + w, h, z - w], [x + w, h, z + w], [x - w, h, z + w], [0, -1, 0], '#ffcf6e');
    B.quad('lamp', [x - w, h - w, z], [x + w, h - w, z], [x + w, h + w, z], [x - w, h + w, z], [0, 0, 1], '#ffcf6e');
  };
  for (let i = 0; i <= n; i++) {
    for (const [k0, k1] of [
      [i % 3 ? 0.5 : 0.04, 0.5],
      [0.5, 1],
    ])
      if (k0 < k1) beam(B, P(i, k0, rim(k0) - 0.14), P(i, k1, rim(k1) - 0.14), 0.12, '#e6ecec');
    if (i === n) break;
    for (let j = 0; j < 13; j++) {
      const k = 0.3 + j * 0.056 + ((i * 7 + j * 3) % 5) * 0.008;
      bulb(P(i + 0.25 + ((i * 3 + j * 5) % 7) / 14, k, rim(k) - 0.28 - ((i + j * 2) % 3) * 0.07));
    }
    for (let j = 0; j < 4; j++) bulb(P(i + j / 4, 1.012, 5.24 - ((i * 5 + j) % 3) * 0.08), 0.045);
  }
  for (const [x, z] of COLUMNS) {
    const h = y(5.85),
      v0 = TERRACE + 0.5;
    B.box('plain', x, TERRACE - 0.3, z, 0.8, 0.8, 0.8, '#c99a8c');
    for (let v = v0; v < h - 0.05; v += 1.15)
      for (const [o, t, w, c] of [
        [0, 0.75, 0.8, '#c99a8c'],
        [0.75, 0.18, 0.83, '#3a3636'],
        [0.93, 0.22, 0.83, '#e4e0da'],
      ])
        if (v + o < h) B.box('plain', x, v + o, z, w, Math.min(t, h - v - o), w, c);
  }
}
const COLUMNS = [
  [-12.5, 57.3],
  [-7.6, 60],
  [-2.8, 61.4],
  [2.2, 61.4],
  [7, 60],
  [11.2, 57.3],
];
/* The entrance is on two levels, as in the 2018 photo: a terrace at the doors, a ramp climbing to it on the
   east side and, beside the ramp, a court that stays low with a granite wall on two sides. All sizes estimated. */
const WALLX = -6, // the sloping wall between ramp and court
  EDGE = 63, // where the terrace drops to the court
  FOOT = 80, // the bottom of the ramp
  STAIR = [11, 16, 68]; // steps from the court up to the terrace: x0, x1, z at the foot
const slope = (z) => TERRACE + (RAMPFOOT - TERRACE) * Math.min(1, Math.max(0, (z - EDGE) / (FOOT - EDGE)));
function railing(B, x0, z0, y0, x1, z1, y1, high) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.7)),
    P = (i, h) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n + h, z0 + ((z1 - z0) * i) / n];
  for (let i = 0; i <= n; i++) beam(B, P(i, -0.05), P(i, high), 0.07, '#c8ced2');
  beam(B, P(0, high), P(n, high), 0.09, '#dde2e5');
  beam(B, P(0, high * 0.55), P(n, high * 0.55), 0.04, '#c8ced2');
}
function forecourtPalace(B, ground, rebuilt) {
  const paving = '#9a9c9e',
    court = '#87898a',
    up = 0.18,
    pave = (f, x0, z0, x1, z1, lift, color = paving) =>
      drape(B, f, x0, z0, x1, z1, 2.4, lift, color, undefined, 'csPave');
  if (!rebuilt) return pave(ground, -36, 52.6, 26, 84, up);
  pave(ground, -36, 52.6, -15, 84, up);
  pave(ground, 17, 52.6, 26, 84, up);
  pave(ground, -15, FOOT, 17, 84, up);
  pave(ground, WALLX, EDGE, 17, FOOT, up, court);
  // the terrace and the ramp; where the ground already stands higher they follow it
  pave((x, z) => Math.max(TERRACE, ground(x, z) + up), -15, 50.4, 17, EDGE, 0);
  pave((x, z) => Math.max(slope(z), ground(x, z) + up), -15, EDGE, WALLX, FOOT, 0);
  // the terrace's own retaining wall towards the court and at its west end
  const face = (x0, z0, x1, z1, n) => {
    const N = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2.5);
    for (let i = 0; i < N; i++) {
      const [ax, az, bx, bz] = [i, i, i + 1, i + 1].map((k, j) =>
          j % 2 ? z0 + ((z1 - z0) * k) / N : x0 + ((x1 - x0) * k) / N,
        ),
        u = (k) => (Math.hypot(x1 - x0, z1 - z0) * k) / N;
      stone(
        B,
        [ax, ground(ax, az) - 0.3, az],
        [bx, ground(bx, bz) - 0.3, bz],
        [bx, TERRACE, bz],
        [ax, TERRACE, az],
        n,
        REDSTONE,
        u(i),
        u(i + 1),
      );
    }
    B.box(
      'plain',
      (x0 + x1) / 2,
      TERRACE - 0.12,
      (z0 + z1) / 2,
      Math.abs(x1 - x0) + 0.34,
      0.18,
      Math.abs(z1 - z0) + 0.34,
      COPING,
    );
  };
  face(WALLX, EDGE, STAIR[0], EDGE, [0, 0, 1]);
  face(STAIR[1], EDGE, 17, EDGE, [0, 0, 1]);
  face(17, 52.4, 17, EDGE, [1, 0, 0]);
  railing(B, WALLX + 0.3, EDGE - 0.1, TERRACE, STAIR[0], EDGE - 0.1, TERRACE, 1.05);
  railing(B, 16.9, 52.6, TERRACE, 16.9, EDGE - 0.1, TERRACE, 1.05);
  // the steps down into the court
  const [s0, s1, sz] = STAIR,
    bottom = ground((s0 + s1) / 2, sz) + up,
    N = 9;
  for (let k = 0; k < N; k++) {
    const top = TERRACE - ((TERRACE - bottom) * (k + 1)) / (N + 1),
      z = EDGE + ((sz - EDGE) * k) / N;
    B.box(
      'plain',
      (s0 + s1) / 2,
      bottom - 0.5,
      z + (sz - EDGE) / N / 2,
      s1 - s0,
      top - bottom + 0.5,
      (sz - EDGE) / N,
      k % 2 ? '#a19e9a' : '#989591',
    );
  }
  for (const x of [s0, s1]) railing(B, x, EDGE, TERRACE, x, sz, bottom, 1);
  // the sloping granite wall beside the ramp: about a metre above it at the doors, lower at the foot
  const high = (z) => slope(z) + 1.05 - (0.55 * (z - EDGE)) / (FOOT - EDGE),
    M = 6;
  for (let i = 0; i < M; i++) {
    const a = EDGE + ((FOOT - EDGE) * i) / M,
      b = EDGE + ((FOOT - EDGE) * (i + 1)) / M;
    for (const [x, n] of [
      [WALLX - 0.25, -1],
      [WALLX + 0.25, 1],
    ])
      stone(
        B,
        [x, ground(x, a) - 0.3, a],
        [x, ground(x, b) - 0.3, b],
        [x, high(b), b],
        [x, high(a), a],
        [n, 0, 0],
        REDSTONE,
        a,
        b,
      );
    // the thick coping
    const C = (x, z, h) => [WALLX + x, high(z) + h, z];
    B.quad('plain', C(-0.36, a, 0.16), C(0.36, a, 0.16), C(0.36, b, 0.16), C(-0.36, b, 0.16), [0, 1, 0], COPING);
    for (const k of [-0.36, 0.36])
      B.quad('plain', C(k, a, -0.04), C(k, b, -0.04), C(k, b, 0.16), C(k, a, 0.16), [k, 0, 0], COPING);
    for (const k of [-1, 1])
      B.quad(
        'plain',
        C(k * 0.25, a, -0.04),
        C(k * 0.36, a, -0.04),
        C(k * 0.36, b, -0.04),
        C(k * 0.25, b, -0.04),
        [0, -1, 0],
        COPING,
      );
  }
  for (const [z, n] of [
    [EDGE, -1],
    [FOOT, 1],
  ]) {
    stone(
      B,
      [WALLX - 0.25, ground(WALLX, z) - 0.3, z],
      [WALLX + 0.25, ground(WALLX, z) - 0.3, z],
      [WALLX + 0.25, high(z), z],
      [WALLX - 0.25, high(z), z],
      [0, 0, n],
      REDSTONE,
      0,
      0.5,
    );
    B.quad(
      'plain',
      [WALLX - 0.36, high(z) - 0.04, z],
      [WALLX + 0.36, high(z) - 0.04, z],
      [WALLX + 0.36, high(z) + 0.16, z],
      [WALLX - 0.36, high(z) + 0.16, z],
      [0, 0, n],
      COPING,
    );
  }
  railing(B, WALLX, EDGE + 0.2, high(EDGE) + 0.16, WALLX, FOOT - 0.2, high(FOOT) + 0.16, 0.42);
}
function palace(B, { ground, year }) {
  const g = ground(-3, 55) + 0.15,
    y = (h) => g + h,
    rebuilt = year >= 2010;
  for (const [x0, z0, x1, z1, h] of PARTS) block(B, x0, z0, x1, z1, y(-4), y(h));
  // the low granite wing by the north-west corner
  slab(B, 26.2, 32, 38.2, 68, y(-4), y(3), REDSTONE);
  B.box('plain', 32.2, y(3), 50, 12.4, 0.25, 36.4, '#cfd2d3');
  front(B, R.scroll, 26.2, 38.2, y(1.9), y(3), 68.03, 68.03, 1, 2);
  // windows down the two long sides
  for (const [x, n, z0, z1] of [
    [-44.96, -1, -36, 38],
    [38.26, 1, -36, 6],
  ])
    for (let z = z0; z < z1; z += 4.2)
      B.quad(
        'csSheet',
        [x, y(2), n > 0 ? z + 2.4 : z],
        [x, y(2), n > 0 ? z : z + 2.4],
        [x, y(7.4), n > 0 ? z : z + 2.4],
        [x, y(7.4), n > 0 ? z + 2.4 : z],
        [n, 0, 0],
        '#fff',
        uv(R.doors, 0, 0.125),
      );
  palaceFront(B, ground, y, rebuilt);
  forecourtPalace(B, ground, rebuilt);
}
function palaceFar(B, { ground }) {
  const g = ground(-3, 55) + 0.15,
    box = (x0, z0, x1, z1, h, c) =>
      B.box('plain', (x0 + x1) / 2, g - 4, (z0 + z1) / 2, x1 - x0, h + 4, z1 - z0, c, 'b');
  for (const [x0, z0, x1, z1, h] of PARTS) box(x0, z0, x1, z1, h, '#d9dcdd');
  box(-31.9, F0, -21.9, F1, 16, WHITE);
  box(16, F0, 26, F1, 16, WHITE);
  box(-21.9, F0, 16, 50.2, 13.6, WHITE);
  box(-21.9, 50.2, 16, 52.2, 9.2, '#626b69');
  box(26.2, 32, 38.2, 68, 3.2, REDSTONE);
}

const pwalls = [];
for (const [x0, z0, x1, z1] of [
  ...PARTS,
  [-31.9, F0, -21.9, F1],
  [16, F0, 26, F1],
  [-21.9, F0, 16, 50.4],
  [26.2, 32, 38.2, 68],
])
  pwalls.push([x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]);
for (const [x, z] of COLUMNS) pwalls.push([x - 0.1, z, x + 0.1, z]);
if (YEAR >= 2010)
  pwalls.push(
    [WALLX, EDGE, WALLX, FOOT],
    [WALLX, EDGE, STAIR[0], EDGE],
    [STAIR[1], EDGE, 17, EDGE],
    [17, 52.4, 17, EDGE],
    [STAIR[0], EDGE, STAIR[0], STAIR[2]],
    [STAIR[1], EDGE, STAIR[1], STAIR[2]],
  );
/* what can be walked up: the terrace, the ramp and the steps (from 2010) */
const pfloors = [
  { x0: -15, x1: 17, z0: 50.4, z1: EDGE + 0.02, h0: TERRACE, h1: TERRACE },
  { x0: -15, x1: WALLX, z0: EDGE, z1: FOOT, h0: TERRACE, h1: RAMPFOOT },
  { x0: STAIR[0], x1: STAIR[1], z0: EDGE, z1: STAIR[2], h0: TERRACE, h1: -2.1 },
];

const YAW = Math.PI + 0.105;
export default [
  {
    id: 'central-stadium',
    x: -1540,
    z: 1926,
    yaw: YAW,
    skins: { r9099497: null, w1456509333: null },
    facades: { csWall: wallSheet, csSheet: sheet, csStone: stoneSheet, csPave: paveSheet },
    walls: collide,
    build,
    far,
  },
  {
    id: 'baluan-sholak',
    x: -1350,
    z: 1750,
    yaw: YAW,
    skins: Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`w145806412${i}`, null])),
    walls: pwalls,
    floors: YEAR >= 2010 ? pfloors : [],
    build: palace,
    far: palaceFar,
  },
];
