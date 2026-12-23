/* Auezov Kazakh Drama Theatre, Abay Avenue 103, as it stood before the repair that began in 2024. Plan from
   OpenStreetMap; heights scaled from the 63.5 m front on reference/auezov-theatre/front-tyl-2018.jpg; the corner and
   the east side from southeast-savin-2012.jpg. See docs/sights/auezov-theatre.md. The front faces south.
   Estimated: every height, the west side (a mirror of the east), the north face, the roof, the statue's shape, the
   fountain jets, the metro entrance, night light, and the playbill boards (seen 2009 and 2012) in the years before 2015. */
import { part, col } from '../city.js';
import { H } from '../map.js';
import { YEAR } from '../era.js';

const T = 2.4, // top of the steps above the ground at the middle of the front
  TOP = T + 19.6, // under the coping
  PITCH = 7.9, // pylon to pylon
  XB = 28.65, // outer face of the end pylons
  XT = 31.8, // half the width of the roof edge
  // the side pylons: the first stands well back, because the carved V is wide on this face (fitted to the 2012 photo)
  SIDE = [-12.6, -21.8, -31, -40.2],
  END = SIDE[3] - 0.9, // where the side bays give way to the flat wall
  PYLONS = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((k) => k * PITCH),
  STEPS = 15,
  TREAD = 0.47,
  TILE = 3.7, // four carved squares
  Z_TOP = 3.5,
  EDGE = 54.5, // the square ends here in three low steps; the map has asphalt beyond
  PZ = EDGE + 2.6, // the white planters below them
  METRO = YEAR >= 2012, // the line opened in December 2011; a building fence stood here in 2009
  Z_FOOT = Z_TOP + STEPS * TREAD,
  GRANITE = '#5b5b5d',
  PLINTH = '#4e4e50',
  STONE = '#e4deda',
  DARK = '#232120',
  COPING = YEAR < 2015 ? '#6e3a30' : '#d6d0cb';

/* ---------- painted stone and glass ---------- */
const rnd = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) + k)))).join()})`;
};
const veins = (g, r, W, H, n) => {
  g.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    let x = r() * W,
      y = r() * H;
    g.strokeStyle = `rgba(105,92,84,${0.08 + r() * 0.14})`;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 4; k++) g.lineTo((x += r() * 16 - 8), (y += 4 + r() * 16));
    g.stroke();
  }
};
/* marble in courses: cols x rows slabs on the canvas */
function courses(cols, rows, base, spread, seed, stagger) {
  return (g, e, W, H) => {
    const r = rnd(seed),
      w = W / cols,
      h = H / rows;
    part(g, shade(base, -34), 100, 0, 0, W, H);
    for (let j = 0; j < rows; j++)
      for (let i = -1; i < cols; i++) {
        const x = i * w + (stagger && j % 2 ? w / 2 : 0);
        part(g, shade(base, (r() - 0.5) * spread), 134, x + 1.5, j * h + 1.5, w - 3, h - 3);
      }
    veins(g, r, W, H, 60);
  };
}
/* the leaning panels: carved squares in columns, the squares alternating between three upright slots with a level joint
   through them and a plain one with a boss, each column half a step off the next (counted on the 2018 front photo: six
   columns between two pylons, about 4.6 repeats up). Same pale marble as above; the dark joints carry the pattern. */
function relief(g, e, W, H) {
  const r = rnd(91),
    s = W / 4,
    INK = '#6a625d';
  part(g, '#cdc5bf', 134, 0, 0, W, H);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = i * s,
        y = j * s;
      part(g, shade('#cec6c0', (r() - 0.5) * 14), 134, x, y, s, s);
      if ((i + j) % 2) {
        part(g, '#b0a8a2', 105, x + s / 2 - 9, y + s / 2 - 5, 18, 14);
        part(g, '#e6e0db', 165, x + s / 2 - 9, y + s / 2 - 9, 18, 6);
        continue;
      }
      for (const k of [0.27, 0.5, 0.73]) {
        part(g, '#8c847e', 92, x + s * k - 5, y + 14, 9, s - 28);
        part(g, '#e2dcd7', 160, x + s * k + 4, y + 14, 4, s - 28);
      }
      part(g, INK, 70, x, y + s / 2 - 5, s, 10);
      part(g, '#e2dcd7', 160, x, y + s / 2 + 5, s, 4);
    }
  // the upright joints step from side to side with the squares
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) part(g, INK, 76, i * s + ((i + j) % 2 ? -8 : 1), j * s, 7, s);
  veins(g, r, W, H, 40);
}
/* tall slabs of the smooth band, one above each column of carving */
function slabs(g, e, W, H) {
  const r = rnd(23),
    w = W / 4;
  part(g, '#8f8781', 100, 0, 0, W, H);
  for (let i = 0; i < 4; i++) part(g, shade('#d6cec8', (r() - 0.5) * 14), 134, i * w + 3, 0, w - 6, H);
  veins(g, r, W, H, 90);
}
function glazing(g, e, W, H) {
  const r = rnd(317),
    w = W / 4;
  g.fillStyle = '#4a3f38';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 2; j++) {
      const x = i * w + 7,
        y = j ? H * 0.3 + 4 : 6,
        h = j ? H * 0.7 - 10 : H * 0.3 - 8;
      const q = g.createLinearGradient(x, y, x + w, y + h);
      q.addColorStop(0, '#2b3138');
      q.addColorStop(0.5, '#171a1e');
      q.addColorStop(1, '#22262a');
      g.fillStyle = q;
      g.fillRect(x, y, w - 14, h);
      if (r() < 0.55) {
        e.fillStyle = ['#c98f45', '#a87838', '#8c6a3c', '#d8a860'][(r() * 4) | 0];
        e.fillRect(x, y, w - 14, h);
        e.fillStyle = '#000';
        e.fillRect(x + w / 2 - 10, y, 4, h);
      }
    }
}

/* ---------- shapes ---------- */
/* a quad of painted stone: the texture is measured in metres, along the face and up */
function face(B, mat, p, hint, su, sv = su, color = '#fff') {
  const flat = Math.abs(hint[1]) > 0.7,
    side = Math.abs(hint[0]) > Math.abs(hint[2]),
    uv = p.flatMap((q) => [(side && !flat ? q[2] : q[0]) / su, (flat ? q[2] : q[1]) / sv]);
  B.quad(mat, p[0], p[1], p[2], p[3], hint, color, uv);
}
const stone = (B, p, hint) => face(B, 'auezovStone', p, hint, 4, 4);
const glass = (B, p, hint) => face(B, 'auezovGlass', p, hint, 4, 3.6);
/* a block of marble with every face painted */
function block(B, x0, x1, y0, y1, z0, z1, mat = 'auezovStone', su = 4, sv = su) {
  const f = (p, hint) => face(B, mat, p, hint, su, sv);
  for (const [z, n] of [
    [z0, -1],
    [z1, 1],
  ])
    f(
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      [0, 0, n],
    );
  for (const [x, n] of [
    [x0, -1],
    [x1, 1],
  ])
    f(
      [
        [x, y0, z0],
        [x, y0, z1],
        [x, y1, z1],
        [x, y1, z0],
      ],
      [n, 0, 0],
    );
  for (const [y, n] of [
    [y0, -1],
    [y1, 1],
  ])
    f(
      [
        [x0, y, z0],
        [x1, y, z0],
        [x1, y, z1],
        [x0, y, z1],
      ],
      [0, n, 0],
    );
}

/* One face of the theatre is drawn in (u, d): u along it, d outwards from the line of the roof edge. `map` turns
   that into local x, z; `n` is the outward direction, `t` the direction of u. The front and both sides share it. */
const FRONT = { map: (u, y, d) => [u, y, d], n: [0, 0, 1], t: [1, 0, 0] };
const flank = (s) => ({ map: (u, y, d) => [s * (XT + d), y, u], n: [s, 0, 0], t: [0, 0, 1] });
const along = (F, k) => [F.t[0] * k, 0, F.t[2] * k];

/* what stands between two pylons */
function bay(B, F, u0, u1, door) {
  const P = F.map,
    n = F.n,
    q = (d0, y0, d1, y1) => [P(u0, y0, d0), P(u1, y0, d0), P(u1, y1, d1), P(u0, y1, d1)],
    c = (u0 + u1) / 2;
  // the doors, deep in shadow
  glass(B, q(-3, T, -3, T + 3.6), n);
  for (const u of [c - 1.6, c, c + 1.6]) {
    B.quad(
      'plain',
      P(u - 0.06, T, -2.94),
      P(u + 0.06, T, -2.94),
      P(u + 0.06, T + 3.6, -2.94),
      P(u - 0.06, T + 3.6, -2.94),
      n,
      DARK,
    );
    if (door && u === c)
      for (const s of [-1, 1]) {
        const a = u + s * 0.75 - 0.68,
          b = a + 1.36;
        B.quad('plain', P(a, T, -2.9), P(b, T, -2.9), P(b, T + 2.9, -2.9), P(a, T + 2.9, -2.9), n, '#351c18');
        B.quad(
          'plain',
          P(a + 0.2, T + 1.2, -2.87),
          P(b - 0.2, T + 1.2, -2.87),
          P(b - 0.2, T + 2.6, -2.87),
          P(a + 0.2, T + 2.6, -2.87),
          n,
          '#1c100e',
        );
      }
  }
  B.quad(
    'plain',
    P(u0, T + 3.6, -3),
    P(u1, T + 3.6, -3),
    P(u1, T + 3.6, -2.2),
    P(u0, T + 3.6, -2.2),
    [0, -1, 0],
    '#6d6762',
  );
  stone(B, q(-2.2, T + 3.6, -2.2, T + 5.9), n);
  glass(B, q(-2.2, T + 5.9, -2.2, T + 7.4), n);
  B.quad(
    'plain',
    P(u0, T + 7.4, -2.2),
    P(u1, T + 7.4, -2.2),
    P(u1, T + 7.4, -1.8),
    P(u0, T + 7.4, -1.8),
    [0, -1, 0],
    '#7c7571',
  );
  // the crown: tiles leaning out, then tall smooth slabs. It stops short of the pylons: a dark slot runs up either side
  const h = (u1 - u0) / 2 - 1.2,
    [a, b] = [c - h, c + h],
    p = (mat, d0, y0, d1, y1) =>
      B.quad(mat, P(a, y0, d0), P(b, y0, d0), P(b, y1, d1), P(a, y1, d1), n, '#fff', [
        ...[-h / TILE, (y0 - T - 16) / TILE],
        ...[h / TILE, (y0 - T - 16) / TILE],
        ...[h / TILE, (y1 - T - 16) / TILE],
        ...[-h / TILE, (y1 - T - 16) / TILE],
      ]);
  p('auezovRelief', -1.8, T + 7.4, 0, T + 16);
  p('auezovSlab', 0, T + 16, 0, TOP);
  B.quad('plain', P(u0, T + 7.4, -2.2), P(u1, T + 7.4, -2.2), P(u1, TOP, -0.8), P(u0, TOP, -0.8), n, '#2e2926');
  for (const [u, k] of [
    [a, -1],
    [b, 1],
  ]) {
    B.quad(
      'plain',
      P(u, T + 7.4, -2.2),
      P(u, T + 7.4, -1.8),
      P(u, T + 16, 0),
      P(u, T + 16, -0.98),
      along(F, k),
      '#8b837d',
    );
    B.quad('plain', P(u, T + 16, -0.98), P(u, T + 16, 0), P(u, TOP, 0), P(u, TOP, -0.8), along(F, k), '#8b837d');
  }
}
/* the solid stone balcony of a bay: a tray with its underside cut back */
function tray(B, F, u0, u1, i0 = 0.5, i1 = 0.5, back = -2.2, front = -0.15) {
  const P = F.map,
    y0 = T + 3.6,
    y1 = T + 4.35,
    y2 = T + 5.9,
    low = front - 0.75;
  stone(B, [P(u0 + i0, y0, low), P(u1 - i1, y0, low), P(u1, y1, front), P(u0, y1, front)], F.n);
  stone(B, [P(u0, y1, front), P(u1, y1, front), P(u1, y2, front), P(u0, y2, front)], F.n);
  stone(B, [P(u0 + i0, y0, back), P(u1 - i1, y0, back), P(u1 - i1, y0, low), P(u0 + i0, y0, low)], [0, -1, 0]);
  stone(B, [P(u0, y2, back), P(u1, y2, back), P(u1, y2, front), P(u0, y2, front)], [0, 1, 0]);
  for (const [u, i, s] of [
    [u0, i0, -1],
    [u1, i1, 1],
  ]) {
    const v = u - s * i;
    stone(B, [P(v, y0, back), P(v, y0, low), P(u, y1, front), P(u, y1, back)], along(F, s));
    stone(B, [P(u, y1, back), P(u, y1, front), P(u, y2, front), P(u, y2, back)], along(F, s));
  }
}
/* boards with play titles (only suggested), or the pale ones that glow at dusk */
function board(B, F, u, k) {
  const P = F.map,
    q = (mat, a, b, y0, y1, d, color) => B.quad(mat, P(a, y0, d), P(b, y0, d), P(b, y1, d), P(a, y1, d), F.n, color);
  if (YEAR >= 2015) return q('lamp', u - 1.5, u + 1.5, T + 4.75, T + 5.4, -0.02, '#e8e6e2');
  q('plain', u - 2.2, u + 2.2, T + 4.6, T + 5.7, -0.05, '#33468f');
  q('plain', u - 1.9, u - 1.55, T + 4.85, T + 5.45, 0.01, '#e8e8ee');
  let a = u - 1.2;
  for (let i = 0; a < u + 1.5; i++) {
    const w = 0.35 + Math.abs(Math.sin(k * 3.7 + i * 2.3)) * 0.8;
    q('plain', a, Math.min(u + 1.9, a + w), T + 4.98, T + 5.34, 0.01, '#e8e8ee');
    a += w + 0.18;
  }
}
/* a tall fin of smooth stone, wider at the foot, with its thin double rib */
function pylon(B, F, u, ribs = true) {
  const P = F.map,
    y0 = T - 0.1,
    y1 = TOP + 0.05,
    a = 1.12,
    b = 0.86,
    d0 = 0.55,
    d1 = 0.18,
    back = -3; // to the doors, or one looks along the whole front between the two
  face(B, 'auezovStone', [P(u - a, y0, d0), P(u + a, y0, d0), P(u + b, y1, d1), P(u - b, y1, d1)], F.n, 2.6, 4);
  for (const s of [-1, 1])
    stone(B, [P(u + s * a, y0, back), P(u + s * a, y0, d0), P(u + s * b, y1, d1), P(u + s * b, y1, back)], along(F, s));
  if (!ribs) return;
  // the bold double rib: two bars side by side with a dark groove between, from the foot to the top of the carving,
  // where they meet in a point
  const d = (y) => d0 + ((d1 - d0) * (y - y0)) / (y1 - y0),
    lo = T + 0.15,
    hi = T + 15.7,
    tip = T + 16.25,
    R = 0.3,
    bar = (a, b, out, color, mat = 'plain') =>
      B.quad(
        mat,
        P(a, lo, d(lo) + out),
        P(b, lo, d(lo) + out),
        P(b, hi, d(hi) + out),
        P(a, hi, d(hi) + out),
        F.n,
        color,
      );
  bar(u - 0.52, u + 0.52, 0.015, '#6f6762'); // the shadow line either side
  bar(u - 0.08, u + 0.08, 0.06, '#38322f');
  for (const s of [-1, 1]) {
    const [l, r] = s < 0 ? [u - 0.38, u - 0.08] : [u + 0.08, u + 0.38];
    bar(l, r, R, '#f3eeea');
    for (const [x, k] of [
      [l, -1],
      [r, 1],
    ])
      B.quad(
        'plain',
        P(x, lo, d(lo)),
        P(x, lo, d(lo) + R),
        P(x, hi, d(hi) + R),
        P(x, hi, d(hi)),
        along(F, k),
        x === u - 0.08 || x === u + 0.08 ? '#4a433f' : '#a39b95',
      );
    // half of the pointed cap, and its shadow on the stone
    const cap = (w, y, out, color) =>
      B.quad(
        'plain',
        P(u, hi, d(hi) + out),
        P(u + s * w, hi, d(hi) + out),
        P(u, y, d(y) + out),
        P(u, y, d(y) + out),
        F.n,
        color,
      );
    cap(0.38, tip, R, '#f3eeea');
    cap(0.55, tip + 0.24, 0.015, '#5b534e');
    B.quad(
      'plain',
      P(u + s * 0.38, hi, d(hi)),
      P(u + s * 0.38, hi, d(hi) + R),
      P(u, tip, d(tip) + R),
      P(u, tip, d(tip)),
      [along(F, s)[0], 0.7, along(F, s)[2]],
      '#d8d1cb',
    );
  }
}
/* the black wrought lantern of each bay: a slim upright cluster of thick prisms at staggered heights, widest about the
   middle and drawing in again underneath */
function lantern(B, F, u) {
  const P = F.map,
    n = F.n,
    prism = (du, y0, y1, w, d) => {
      const a = u + du - w / 2,
        b = a + w,
        y = T + y1,
        l = T + y0;
      B.quad('plain', P(a, l, d), P(b, l, d), P(b, y, d), P(a, y, d), n, DARK);
      for (const [x, k] of [
        [a, -1],
        [b, 1],
      ])
        B.quad('plain', P(x, l, d - 0.5), P(x, l, d), P(x, y, d), P(x, y, d - 0.5), along(F, k), '#2b2927');
      B.quad('plain', P(a, y, d - 0.5), P(b, y, d - 0.5), P(b, y, d), P(a, y, d), [0, 1, 0], '#35322f');
      B.quad('plain', P(a, l, d - 0.5), P(b, l, d - 0.5), P(b, l, d), P(a, l, d), [0, -1, 0], '#121111');
    };
  prism(-0.02, 7.45, 10.9, 0.2, -0.55);
  prism(-0.32, 7.75, 10.15, 0.21, -0.72);
  prism(0.3, 7.6, 9.85, 0.21, -0.68);
  prism(-0.64, 8.15, 9.45, 0.2, -0.8);
  prism(0.62, 8.0, 9.2, 0.2, -0.78);
}
/* the folded V where the crown turns a front corner: a narrow face to the front and a wide one down the side, running
   out to the first side pylon at the top and drawing back to the corner below */
function corner(B, s) {
  const x = (v) => s * v,
    XC = XB + 0.25, // a dark slot between the end pylon and the fold
    z1 = SIDE[0] + 0.86, // inner face of the first side pylon
    zc = -6.8, // the foot of the side face
    D = [x(31.74), T + 16, -0.06],
    A = [x(XC), T + 7.4, -1.8],
    A2 = [x(29.9), T + 7.4, -3.25],
    C = [x(29.9), T + 7.4, zc],
    E = [x(XC), T + 16, 0],
    z2 = z1 + 0.3,
    E2 = [x(XT), T + 16, z2],
    n = [s * 0.7, -0.5, 0.7],
    q = (p, hint, mat = 'auezovStone') => face(B, mat, p, hint, 4, 4);
  face(B, 'auezovRelief', [A, D, E, E], [0, -0.2, 1], TILE);
  face(B, 'auezovRelief', [A2, C, E2, D], [s, -0.2, 0], TILE);
  face(B, 'auezovRelief', [A, A2, D, D], n, TILE);
  face(B, 'auezovSlab', [E, D, [x(XT), TOP, 0], [x(XC), TOP, 0]], [0, 0, 1], TILE);
  face(B, 'auezovSlab', [E2, D, [x(XT), TOP, 0], [x(XT), TOP, z2]], [s, 0, 0], TILE);
  for (const p of [
    [
      [x(28.3), T + 7.4, -2.2],
      [x(29.4), T + 7.4, -2.2],
      [x(29.4), TOP, -0.8],
      [x(28.3), TOP, -0.8],
    ],
    [
      [x(XT - 0.8), T + 16, z1 - 0.2],
      [x(XT - 0.8), T + 16, z2 + 0.4],
      [x(XT - 0.8), TOP, z2 + 0.4],
      [x(XT - 0.8), TOP, z1 - 0.2],
    ],
  ])
    B.quad('plain', ...p, p[0][2] > -3 ? [0, 0, 1] : [s, 0, 0], '#2e2926');
  // the plain stone behind, and the sloping underside of the fold
  q(
    [
      [x(29.6), T + 7.4, z1],
      [x(29.6), T + 7.4, zc],
      [x(29.6), T + 16, zc],
      [x(29.6), T + 16, z1],
    ],
    [s, 0, 0],
  );
  q([C, E2, [x(29.6), T + 16, z1], [x(29.6), T + 7.4, zc]], [s * 0.3, -0.7, -0.7]);
  // under it: dark glazing, and the balcony wrapping round the corner
  B.quad('plain', A, A2, [x(29.6), T + 7.4, -3.3], [x(XB), T + 7.4, -3], [0, -1, 0], '#7c7571');
  B.quad('plain', A2, C, [x(29.6), T + 7.4, zc], [x(29.6), T + 7.4, -3.25], [0, -1, 0], '#7c7571');
  glass(
    B,
    [
      [x(3.5 * PITCH), T, -3], // from where the last full bay's glass ends
      [x(29.6), T, -3],
      [x(29.6), T + 7.4, -3],
      [x(3.5 * PITCH), T + 7.4, -3],
    ],
    [0, 0, 1],
  );
  glass(
    B,
    [
      [x(29.6), T, SIDE[0]], // runs in behind the first side pylon
      [x(29.6), T, -3],
      [x(29.6), T + 7.4, -3],
      [x(29.6), T + 7.4, SIDE[0]],
    ],
    [s, 0, 0],
  );
  const [a, b] = s < 0 ? [-31.55, -XB] : [XB, 31.55];
  tray(B, FRONT, a, b, s < 0 ? 0.8 : 0, s < 0 ? 0 : 0.8, -3.3);
  tray(B, flank(s), z1, -3.3, 0.8, 0, -2.2, -0.25);
}

/* a smooth surface through rows of points; hint(p, i, j) points outwards */
function skin(B, rows, hint, color, mat = 'plain') {
  const [X, Z, k, s] = B.tf,
    m = rows[0].length,
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
    dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
    q = B.buf(mat, X, Z),
    o = q.p.length / 3,
    c = col(color);
  rows.forEach((row, i) =>
    row.forEach((p, j) => {
      const loop = Math.hypot(...sub(row[0], row[m - 1])) < 1e-6,
        l = row[j ? j - 1 : loop ? m - 2 : 0],
        r = row[j < m - 1 ? j + 1 : loop ? 1 : m - 1],
        h = hint(p, i, j);
      let n = cross(sub(r, l), sub(rows[Math.min(rows.length - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]));
      if (Math.hypot(...n) < 1e-7) n = h;
      const f = (dot(n, h) < 0 ? -1 : 1) / (Math.hypot(...n) || 1);
      n = n.map((v) => v * f);
      q.p.push(X + p[0] * k + p[2] * s, p[1], Z - p[0] * s + p[2] * k);
      q.n.push(n[0] * k + n[2] * s, n[1], n[2] * k - n[0] * s);
      q.u.push(j / (m - 1), i / (rows.length - 1));
      q.c.push(c[0], c[1], c[2]);
    }),
  );
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = o + i * m + j,
        b = a + 1,
        d = a + m,
        e = d + 1,
        g = cross(sub(rows[i][j + 1], rows[i][j]), sub(rows[i + 1][j + 1], rows[i][j])),
        g2 = cross(sub(rows[i + 1][j + 1], rows[i][j]), sub(rows[i + 1][j], rows[i][j]));
      if (dot([g[0] + g2[0], g[1] + g2[1], g[2] + g2[2]], hint(rows[i][j], i, j)) > 0) q.i.push(a, b, e, a, e, d);
      else q.i.push(a, e, b, a, d, e);
    }
}
/* a rounded limb through points [x, y, z, radius], closed at both ends */
function limb(B, pts, color, seg = 8) {
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))],
    unit = (v) => v.map((k) => k / (Math.hypot(...v) || 1)),
    cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
    mid = [],
    ring = (p, i, r, push) => {
      const d = unit([0, 1, 2].map((k) => at(i + 1)[k] - at(i - 1)[k])),
        s = unit(cross(d, [0.95, 0.1, 0.3])),
        t = cross(d, s),
        c = [0, 1, 2].map((k) => p[k] + d[k] * push);
      mid.push(c);
      return Array.from({ length: seg + 1 }, (_, j) => {
        const a = ((j % seg) / seg) * 6.2832;
        return [0, 1, 2].map((k) => c[k] + (s[k] * Math.cos(a) + t[k] * Math.sin(a)) * r);
      });
    },
    n = pts.length - 1,
    rows = [ring(pts[0], 0, 0.001, -pts[0][3] * 0.7), ring(pts[0], 0, pts[0][3] * 0.75, -pts[0][3] * 0.4)];
  pts.forEach((p, i) => rows.push(ring(p, i, p[3], 0)));
  rows.push(ring(pts[n], n, pts[n][3] * 0.75, pts[n][3] * 0.4), ring(pts[n], n, 0.001, pts[n][3] * 0.7));
  const last = rows.length - 1;
  skin(
    B,
    rows,
    (p, i) => {
      const c = i === 0 ? mid[1] : i === last ? mid[last - 1] : mid[i];
      return [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    },
    color,
  );
}
/* stacked ovals [y, half width, half depth, z]; a0..a1 leaves the front open, for a coat */
function ovals(B, x, y, z, prof, color, seg = 12, open = 0) {
  const rows = prof.map(([h, rx, rz, dz = 0]) =>
      Array.from({ length: seg + 1 }, (_, j) => {
        const a = open + ((open ? j : j % seg) / seg) * (6.28319 - 2 * open);
        return [x + Math.sin(a) * rx, y + h, z + dz + Math.cos(a) * rz];
      }),
    ),
    out = (k) => (p, i) => [(p[0] - x) * k, 0.001, (p[2] - z - (prof[i][3] || 0)) * k];
  skin(B, rows, out(1), color);
  if (open) skin(B, rows, out(-1), '#191817');
}

/* the seated writer: a plain figure in one very dark bronze, in an open coat, on a chair. No likeness. The figure is a
   little taller than its pedestal, as in the 2018 photo. */
function monument(B, g) {
  const z = 12.7,
    stone = (x, y, dz, sx, sy, sz, c) => B.box('plain', x, g + y, z + dz, sx, sy, sz, c);
  // two pale steps, then a tall block with a lower one at each side
  stone(0, -0.6, 0, 7, 0.95, 4.9, '#a5a19c');
  stone(0, 0.35, -0.1, 5.7, 0.3, 4, '#b1ada8');
  stone(0, 0.65, -0.2, 2.9, 2.6, 2.7, '#4b4c4f');
  stone(0, 3.25, -0.2, 2.1, 0.15, 2.3, '#515255');
  for (const s of [-1, 1]) {
    stone(s * 1.76, 0.65, -0.5, 0.62, 1.5, 2.1, '#434447');
    stone(s * 1.05, 0.7, 1.16, 0.75, 1.2, 0.04, '#54555a'); // the facing stones either side of the panel
    stone(s * 1.05, 1.98, 1.16, 0.75, 1.2, 0.04, '#505156');
  }
  stone(0, 0.65, 1.2, 1.25, 2.6, 0.14, '#55565a');
  stone(0, 1.05, 1.28, 0.95, 1.85, 0.04, '#3b3b3c');

  const y = g + 3.4,
    f = z - 0.25,
    [COAT, BODY, LEG, SKIN, CHAIR] = ['#393734', '#4b4742', '#45413c', '#544e47', '#2b2a27'],
    bar = (x, h, dz, sx, sy, sz) => B.box('plain', x, y + h, f + dz, sx, sy, sz, CHAIR),
    L = (pts, c, seg) =>
      limb(
        B,
        pts.map(([a, b, d, r]) => [a, y + b, f + d, r]),
        c,
        seg,
      );
  // chair
  bar(0, 1, -0.15, 1.5, 0.16, 1.3);
  for (const s of [-1, 1]) {
    for (const dz of [-0.72, 0.42]) bar(s * 0.82, 0, dz, 0.15, 1.72, 0.15);
    L(
      [
        [s * 0.84, 1.72, -0.75, 0.1],
        [s * 0.84, 1.76, 0.1, 0.11],
        [s * 0.84, 1.7, 0.55, 0.13],
      ],
      CHAIR,
      6,
    );
  }
  bar(0, 1, -0.82, 1.6, 1.25, 0.14);
  // body, then the coat hung from the shoulders and open in front
  ovals(
    B,
    0,
    y,
    f - 0.3,
    [
      [1.05, 0.5, 0.42],
      [1.5, 0.48, 0.4],
      [2, 0.55, 0.36],
      [2.38, 0.6, 0.28],
      [2.58, 0.36, 0.22],
      [2.68, 0.17, 0.17, 0.03],
      [2.85, 0.15, 0.16, 0.05],
    ],
    BODY,
  );
  ovals(
    B,
    0,
    y,
    f - 0.3,
    [
      [0.3, 1.02, 0.72, 0.1],
      [0.9, 1, 0.68, 0.06],
      [1.5, 0.98, 0.6, 0.02],
      [2, 0.88, 0.5],
      [2.35, 0.75, 0.38],
      [2.52, 0.55, 0.3],
      [2.66, 0.26, 0.24],
    ],
    COAT,
    16,
    0.5,
  );
  for (const s of [-1, 1]) {
    const cross = s > 0 ? 0.12 : 0; // one foot drawn across in front of the other
    L(
      [
        [s * 0.3, 1.32, -0.3, 0.3],
        [s * 0.36, 1.36, 0.3, 0.28],
        [s * 0.4, 1.33, 0.82, 0.25],
        [s * 0.37 - cross, 1.02, 0.98, 0.235],
        [s * 0.32 - cross * 1.8, 0.55, 0.95, 0.21],
        [s * 0.28 - cross * 2.4, 0.18, 0.92, 0.17],
      ],
      LEG,
    );
    L(
      [
        [s * 0.28 - cross * 2.4, 0.11, 0.92, 0.13],
        [s * 0.31 - cross * 2.4, 0.1, 1.22 + cross, 0.12],
      ],
      COAT,
      6,
    );
    // sleeve and hand: one on the thigh, one on the arm of the chair
    const hand = s < 0 ? [-0.48, 1.68, 0.36] : [0.8, 1.86, 0.38];
    L(
      [
        [s * 0.62, 2.4, -0.3, 0.24],
        [s * 0.86, 2.05, -0.25, 0.23],
        [s * 0.95, 1.8, -0.08, 0.21],
        [(s * 0.95 + hand[0]) / 2, 1.8, 0.16, 0.18],
        [...hand, 0.14],
      ],
      COAT,
    );
    L(
      [
        [...hand, 0.12],
        [hand[0] * 0.97, hand[1] - 0.04, hand[2] + 0.17, 0.1],
      ],
      SKIN,
      6,
    );
    // the edge of the coat, falling from the collar to the lap
    L(
      [
        [s * 0.2, 2.62, -0.1, 0.09],
        [s * 0.34, 2.25, 0.04, 0.1],
        [s * 0.5, 1.75, 0.12, 0.1],
        [s * 0.68, 1.3, 0.25, 0.12],
        [s * 0.72, 0.5, 0.3, 0.12],
      ],
      COAT,
      6,
    );
  }
  // head and a low round cap
  ovals(
    B,
    0,
    y,
    f - 0.22,
    [
      [2.74, 0.02, 0.02, 0.04],
      [2.78, 0.16, 0.17, 0.04],
      [2.92, 0.23, 0.25, 0.02],
      [3.1, 0.25, 0.27],
      [3.24, 0.25, 0.27],
    ],
    SKIN,
  );
  ovals(
    B,
    0,
    y,
    f - 0.23,
    [
      [3.16, 0.26, 0.28],
      [3.2, 0.275, 0.3],
      [3.36, 0.27, 0.29],
      [3.46, 0.22, 0.23],
      [3.49, 0.01, 0.01],
    ],
    COAT,
  );
}

function lampPost(B, x, y, z) {
  B.cyl('plain', x, y, z, 0.2, 0.7, '#c9c6c0', 8, 0.11);
  B.cyl('plain', x, y + 0.7, z, 0.09, 4.6, '#d4d2cc', 6, 0.06);
  for (const [dx, dz] of [
    [-0.45, 0],
    [0.45, 0],
    [0, -0.45],
    [0, 0.45],
  ]) {
    B.box('plain', x + dx / 2, y + 5.05, z + dz / 2, Math.abs(dx) + 0.08, 0.08, Math.abs(dz) + 0.08, '#5a5a58');
    B.box('lamp', x + dx, y + 5.15, z + dz, 0.32, 0.5, 0.32, '#fff');
    B.box('plain', x + dx, y + 5.65, z + dz, 0.42, 0.1, 0.42, '#5a5a58');
  }
}
function urn(B, x, y, z) {
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.34, y],
      [0.18, y + 0.2],
      [0.2, y + 0.45],
      [0.7, y + 0.75],
      [0.78, y + 0.95],
      [0.6, y + 0.9],
    ],
    9,
    '#8b847c',
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.6, y + 0.88],
      [0.4, y + 1.12],
      [0.01, y + 1.18],
    ],
    9,
    '#4d6b34',
    (i, j) => (j && i % 3 === 0 ? '#b8473c' : '#4d6b34'),
  );
}
/* The metro entrance south-west of the square (OSM w442490594). A low sweeping blue-green roof and a lit M beside it, after
   the shape right of the theatre in winter-dusk-mazur-2019.jpg: far off and blurred, so everything but the footprint,
   the colour and the sweep is estimated, and so is taking that shape for this entrance. */
function metro(B, ground) {
  const x0 = -43.4,
    x1 = -25,
    z0 = 51.3,
    z1 = 58.2,
    g = ground(-34, 55) + 0.14,
    slab = (a, b, c, d, y0, y1, color) => B.box('plain', (a + b) / 2, y0, (c + d) / 2, b - a, y1 - y0, d - c, color),
    // the roof starts near the ground in the west, swells, and dips a little over the way in at the east end
    top = (t, v) => g + 1.05 + 2.75 * Math.sin(Math.PI * 0.62 * t) ** 1.4 + 0.55 * (1 - v * v) * (0.4 + 0.6 * t),
    grid = (dy, e) =>
      Array.from({ length: 13 }, (_, i) =>
        Array.from({ length: 7 }, (_, j) => {
          const t = i / 12,
            v = j / 3 - 1;
          return [x0 - e + (x1 - x0 + 2 * e) * t, top(t, v) + dy, (z0 + z1) / 2 + ((z1 - z0) / 2 + e) * v];
        }),
      ),
    up = grid(0, 0.7),
    low = grid(-0.22, 0.7);
  skin(B, up, () => [0, 1, 0], '#356965');
  skin(B, low, () => [0, -1, 0], '#9fb3b0');
  for (let i = 0; i < 12; i++)
    for (const [j, n] of [
      [0, -1],
      [6, 1],
    ]) {
      B.quad('plain', low[i][j], low[i + 1][j], up[i + 1][j], up[i][j], [0, 0, n], '#d3dbd8');
      // glass between the parapet and the roof
      const z = n < 0 ? z0 + 0.1 : z1 - 0.1,
        a = x0 + ((x1 - x0) * i) / 12,
        b = x0 + ((x1 - x0) * (i + 1)) / 12,
        ya = top(i / 12, 0.97) - 0.1,
        yb = top((i + 1) / 12, 0.97) - 0.1;
      for (const k of [-1, 1])
        face(
          B,
          'auezovGlass',
          [
            [a, g + 0.6, z + k * 0.03],
            [b, g + 0.6, z + k * 0.03],
            [b, yb, z + k * 0.03],
            [a, ya, z + k * 0.03],
          ],
          [0, 0, k],
          4,
          3.6,
          '#dff2ec',
        );
    }
  for (let j = 0; j < 6; j++)
    for (const [i, n] of [
      [0, -1],
      [12, 1],
    ])
      B.quad('plain', low[i][j], low[i][j + 1], up[i][j + 1], up[i][j], [n, 0, 0], '#d3dbd8');
  for (const z of [z0, z1 - 0.2]) slab(x0, x1, z, z + 0.2, g - 0.5, g + 0.62, GRANITE);
  slab(x0, x0 + 0.2, z0, z1, g - 0.5, g + 1.1, GRANITE);
  for (const z of [z0 + 0.1, z1 - 0.1]) slab(x1 - 0.2, x1, z - 0.1, z + 0.1, g, top(1, 0.97) - 0.1, '#8d9093');
  // the stair, darkening as it goes down
  const a = x0 + 2.2,
    b = x1 - 2.6,
    c = z0 + 1.4,
    d = z1 - 1.4;
  slab(a - 0.3, b, c - 0.3, c, g - 0.5, g + 1.05, GRANITE);
  slab(a - 0.3, b, d, d + 0.3, g - 0.5, g + 1.05, GRANITE);
  slab(a - 0.3, a, c, d, g - 0.5, g + 1.05, GRANITE);
  const w = (b - a) / 10;
  for (let i = 0; i < 10; i++) {
    const v = (104 - i * 9).toString(16).padStart(2, '0'),
      x = b - (i + 1) * w;
    slab(x, x + w, c, d, g - 0.5, g + 0.06, '#' + v + v + v);
  }
  // a plain lit letter on a post, readable from both sides
  const sx = -30,
    sz = 49.6,
    y = ground(sx, sz) + 4.6;
  B.cyl('plain', sx, y - 4.6, sz, 0.09, 4.6, '#8d9093', 6);
  B.box('lamp', sx, y, sz, 1.5, 1.6, 0.3, '#f0a030');
  for (const k of [-1, 1]) {
    const q = (a, b, c, e) =>
      B.quad(
        'lamp',
        [sx + a, y + 0.25, sz + k * 0.17],
        [sx + b, y + 0.25, sz + k * 0.17],
        [sx + c, y + 1.35, sz + k * 0.17],
        [sx + e, y + 1.35, sz + k * 0.17],
        [0, 0, k],
        '#fff',
      );
    q(-0.55, -0.33, -0.33, -0.55);
    q(0.33, 0.55, 0.55, 0.33);
    q(-0.12, 0.12, -0.33, -0.55);
    q(-0.12, 0.12, 0.55, 0.33);
  }
}
/* height of the square's paving: on the slope of the ground, rising 40 cm over its southern third */
const X0 = -22,
  X1 = 23,
  square = (ground, x, z) => ground(x, z) + 0.17 + 0.42 * Math.max(0, Math.min(1, (z - 38) / (EDGE - 38)));
/* a raised basin of black stone with a ring of leaning jets and a tall plume in the middle */
function fountain(B, x0, x1, z0, z1, g, tall) {
  const xm = (x0 + x1) / 2,
    zm = (z0 + z1) / 2,
    rim = (a, b, c, d, h, color) => B.box('plain', (a + b) / 2, g - 0.8, (c + d) / 2, b - a, h + 0.8, d - c, color);
  for (const [a, b, c, d] of [
    [x0, x1, z0, z0 + 0.8],
    [x0, x1, z1 - 0.8, z1],
    [x0, x0 + 0.8, z0 + 0.8, z1 - 0.8],
    [x1 - 0.8, x1, z0 + 0.8, z1 - 0.8],
  ])
    rim(a, b, c, d, 0.3, '#8d8884');
  const i = 1.5;
  for (const [a, b, c, d] of [
    [x0 + i, x1 - i, z0 + i, z0 + i + 0.45],
    [x0 + i, x1 - i, z1 - i - 0.45, z1 - i],
    [x0 + i, x0 + i + 0.45, z0 + i + 0.45, z1 - i - 0.45],
    [x1 - i - 0.45, x1 - i, z0 + i + 0.45, z1 - i - 0.45],
  ])
    rim(a, b, c, d, 1, '#2b2b2d');
  B.quad(
    'plain',
    [x0 + 0.8, g + 0.12, z0 + 0.8],
    [x1 - 0.8, g + 0.12, z0 + 0.8],
    [x1 - 0.8, g + 0.12, z1 - 0.8],
    [x0 + 0.8, g + 0.12, z1 - 0.8],
    [0, 1, 0],
    '#2a2c2d',
  );
  B.flat('water', x0 + 1.9, z0 + 1.9, x1 - 1.9, z1 - 1.9, g + 0.86, '#fff', 6);
  // very thin, nearly straight streams slanting in from the rim
  const jet = (x, z, dx, dz) => {
    const p = [0, 1, 2, 3, 4, 5].map((k) => {
      const t = k / 5;
      return [x + dx * 3.2 * t, g + 0.95 + 2.6 * t - 1.1 * t * t, z + dz * 3.2 * t];
    });
    for (let k = 0; k < 5; k++) {
      const a = p[k],
        b = p[k + 1],
        w = 0.018 + k * 0.006;
      B.quad(
        'foam',
        [a[0] - dz * w, a[1], a[2] + dx * w],
        [a[0] + dz * w, a[1], a[2] - dx * w],
        [b[0] + dz * w, b[1], b[2] - dx * w],
        [b[0] - dz * w, b[1], b[2] + dx * w],
        [0, 1, 0],
        '#dfe8ee',
      );
    }
  };
  for (let x = x0 + 3; x < x1 - 2.5; x += 1.8) {
    jet(x, z0 + 1.2, 0, 1);
    jet(x, z1 - 1.2, 0, -1);
  }
  for (let z = z0 + 4; z < z1 - 3.5; z += 1.8) {
    jet(x0 + 1.2, z, 1, 0);
    jet(x1 - 1.2, z, -1, 0);
  }
  // the central plume: a dozen jets close together make a white curtain about a third as wide as it is tall; thin
  // streaks, thickest near a jet, thinning to mist at the edge
  const r = rnd(Math.round(x0 * 7 + 5000)),
    streak = (x, y, z, h, w, c) => {
      const yaw = r() * 3.14,
        a = Math.cos(yaw) * w,
        b = Math.sin(yaw) * w;
      B.quad(
        'foam',
        [x - a, y, z - b],
        [x + a, y, z + b],
        [x + a, y + h, z + b],
        [x - a, y + h, z - b],
        [-b, 0.6, a],
        c,
      );
    };
  for (let k = 0; k < 2400; k++) {
    const jet = k % 12,
      a0 = jet * 2.4,
      q0 = 0.52 * Math.sqrt(jet), // twelve nozzles spread over a circle
      high = tall * (0.8 + 0.2 * Math.abs(Math.sin(jet * 4.7))),
      up = Math.pow(r(), 1.15),
      a = r() * 6.283,
      q = (r() + r() * r()) * (0.35 + 0.75 * Math.sin(Math.PI * Math.min(1, 0.1 + up * 0.75))),
      spread = 1 + 0.35 * Math.sin(Math.PI * up),
      long = k % 4 === 0,
      h = Math.min(long ? 0.9 + r() * 2 : 0.25 + r() * 0.7, high * (1.04 - up)) + 0.1;
    streak(
      xm + Math.sin(a0) * q0 * spread + Math.sin(a) * q,
      g + 0.85 + up * high * 0.97,
      zm + Math.cos(a0) * q0 * spread + Math.cos(a) * q,
      h,
      (long ? 0.012 : 0.02) + r() * 0.03,
      k % 3 ? '#dbe4ea' : '#f2f7fa',
    );
  }
}

const tower = (B) => {
  const y1 = 39;
  block(B, -15.6, 15.6, TOP - 0.4, y1, -73, -44, 'auezovShell', 4, 3);
  B.box('plain', 0, y1, -58.5, 31.6, 0.4, 29.4, COPING);
  // figured panels: tall shallow fins
  for (let x = -12; x <= 12.1; x += 4.8) block(B, x - 0.35, x + 0.35, TOP, y1 - 1.6, -44, -43.7);
  for (const s of [-1, 1])
    for (let z = -69; z <= -47; z += 5.4) block(B, s * 15.6 - 0.3, s * 15.6 + 0.3, TOP, y1 - 1.6, z - 0.35, z + 0.35);
};

/* the long plain walls behind the glamour, and the north face */
function rear(B) {
  const Y = -5;
  for (const s of [-1, 1]) {
    const F = flank(s),
      x = s * XT,
      w = (z0, z1, d = 0, y1 = TOP) =>
        stone(B, [F.map(z0, Y, d), F.map(z1, Y, d), F.map(z1, y1, d), F.map(z0, y1, d)], F.n);
    w(-82, END);
    // the notch near the north end
    w(-86, -82, -2.6);
    for (const z of [-82, -86])
      stone(
        B,
        [
          [x, Y, z],
          [x - s * 2.6, Y, z],
          [x - s * 2.6, TOP, z],
          [x, TOP, z],
        ],
        [0, 0, z === -82 ? -1 : 1],
      );
    w(-110, -86);
    const win = (u, y, wd, h) =>
      glass(
        B,
        [
          F.map(u - wd / 2, y, 0.04),
          F.map(u + wd / 2, y, 0.04),
          F.map(u + wd / 2, y + h, 0.04),
          F.map(u - wd / 2, y + h, 0.04),
        ],
        F.n,
      );
    for (const u of [-47, -50.6]) win(u, T + 3, 0.9, 13.5);
    B.quad(
      'plain',
      F.map(-55.9, 0, 0.02),
      F.map(-56.1, 0, 0.02),
      F.map(-56.1, TOP, 0.02),
      F.map(-55.9, TOP, 0.02),
      F.n,
      '#6d6560',
    );
    // two short groups high up near the north end, pale frames and blinds; the rest of the wall is blank stone
    const pane = (u, y, wd, h) => {
      const f = (a, b, c, e, d, color) =>
        B.quad('plain', F.map(a, c, d), F.map(b, c, d), F.map(b, e, d), F.map(a, e, d), F.n, color);
      f(u - wd / 2 - 0.16, u + wd / 2 + 0.16, y - 0.3, y + h + 0.12, 0.03, '#efeae4');
      f(u - wd / 2, u + wd / 2, y, y + h, 0.06, '#aab0b0');
      f(u - wd / 2, u + wd / 2, y + h - 0.35, y + h, 0.09, '#5c5a57'); // shade under the lintel
      f(u - 0.05, u + 0.05, y, y + h - 0.35, 0.09, '#efeae4');
    };
    for (let k = 0; k < 5; k++) pane(-68.4 - k * 2.9, T + 13.2, 1.9, 3);
    for (let k = 0; k < 4; k++) pane(-73.6 - k * 2.2, T + 9.3, 1.5, 2);
    // the upper projection with slanted notches
    block(B, ...[x - s * 0.1, x + s * 0.9].sort((a, b) => a - b), T + 11, T + 18.4, -106, -88);
    for (let u = -104; u < -90; u += 3.2)
      B.quad(
        'plain',
        F.map(u, T + 12.2, 0.93),
        F.map(u + 1, T + 12.2, 0.93),
        F.map(u + 2.2, T + 17, 0.93),
        F.map(u + 1.2, T + 17, 0.93),
        F.n,
        '#3a3634',
      );
    for (const u of [-60, -96]) win(u, 0.3, 3, 3);
  }
  face(
    B,
    'auezovShell',
    [
      [-XT, Y, -110],
      [XT, Y, -110],
      [XT, TOP, -110],
      [-XT, TOP, -110],
    ],
    [0, 0, -1],
    4,
    3,
  );
  for (let x = -22; x <= 22.1; x += 11) {
    glass(
      B,
      [
        [x - 3.5, T + 7, -110.04],
        [x + 3.5, T + 7, -110.04],
        [x + 3.5, T + 11, -110.04],
        [x - 3.5, T + 11, -110.04],
      ],
      [0, 0, -1],
    );
    block(B, x - 4, x + 4, T + 5.6, T + 7, -111.4, -110);
    glass(
      B,
      [
        [x - 2, 0, -110.04],
        [x + 2, 0, -110.04],
        [x + 2, 3, -110.04],
        [x - 2, 3, -110.04],
      ],
      [0, 0, -1],
    );
  }
}

function build(B, { ground, year }) {
  // ---- the south front ----
  for (let i = 0; i < 7; i++) {
    const c = (i - 3) * PITCH;
    bay(B, FRONT, c - PITCH / 2, c + PITCH / 2, i >= 1 && i <= 5);
    tray(B, FRONT, c - 2.95, c + 2.95);
    board(B, FRONT, c, i);
    lantern(B, FRONT, c);
  }
  for (const u of PYLONS) pylon(B, FRONT, u);
  // ---- round the corners and down both sides ----
  for (const s of [-1, 1]) {
    corner(B, s);
    const F = flank(s);
    for (let i = 0; i < 3; i++) {
      const [u1, u0] = [SIDE[i], SIDE[i + 1]];
      bay(B, F, u0, u1, false);
      tray(B, F, u0 + 1, u1 - 1);
      if (i < 2) lantern(B, F, (u0 + u1) / 2);
    }
    for (const u of SIDE) pylon(B, F, u, false); // no ribs on the sides in the 2012 photo
    // the end of the side bays, closed against the flat wall
    const z = END,
      x = (d) => s * (XT + d);
    stone(
      B,
      [
        [x(-3), -5, z],
        [x(0), -5, z],
        [x(0), TOP, z],
        [x(-3), TOP, z],
      ],
      [0, 0, 1],
    );
  }
  rear(B);
  tower(B);

  // ---- roof, coping, flag ----
  B.quad(
    'plain',
    [-XT, TOP - 0.3, -1.9],
    [XT, TOP - 0.3, -1.9],
    [XT, TOP - 0.3, -110],
    [-XT, TOP - 0.3, -110],
    [0, 1, 0],
    '#77726e',
  );
  // the front edge is broken by the slots beside every pylon
  B.box('plain', 0, TOP, -1.38, XT * 2 - 1, 0.4, 1.15, COPING);
  for (let i = -3; i <= 3; i++) B.box('plain', i * PITCH, TOP, -0.38, PITCH - 2.4, 0.4, 1.06, COPING);
  for (const s of [-1, 1]) B.box('plain', s * 30.43, TOP, -0.9, 3.05, 0.4, 2.1, COPING);
  B.box('plain', 0, TOP, -109.9, XT * 2 + 0.3, 0.4, 0.5, COPING);
  for (const s of [-1, 1]) {
    B.box('plain', s * (XT - 0.9), TOP, (END - 2) / 2, 2.1, 0.4, -2 - END, COPING);
    B.box('plain', s * (XT - 0.1), TOP, (END - 82) / 2, 0.5, 0.4, 82 + END, COPING);
    B.box('plain', s * (XT - 2.6), TOP, -84, 0.5, 0.4, 4.6, COPING);
    B.box('plain', s * (XT - 0.1), TOP, -98, 0.5, 0.4, 24, COPING);
  }
  // each pylon carries the coping a little forward
  for (const u of PYLONS) B.box('plain', u, TOP + 0.02, -0.2, 1.84, 0.45, 0.9, COPING);
  B.cyl('plain', 0, TOP, -1, 0.09, 6.5, '#d8d8d6', 6, 0.05);
  B.quad(
    'plain',
    [0.05, TOP + 5.2, -1],
    [2.4, TOP + 4.9, -0.8],
    [2.4, TOP + 6.2, -0.8],
    [0.05, TOP + 6.5, -1],
    [0, 0, 1],
    year < 1992 ? '#b32821' : '#22a6c2',
  );
  if (year >= 1992) B.box('plain', 1.15, TOP + 5.5, -0.87, 0.45, 0.45, 0.04, '#e8c23c');

  // ---- terrace and the broad granite stair ----
  B.box('plain', 0, -5, 0.2, 61, 5 + T, 6.6, GRANITE);
  for (let i = 0; i < STEPS; i++) {
    const y = T - (T / STEPS) * (i + 0.5),
      z = Z_TOP + i * TREAD;
    B.box('plain', 0, -3, z + TREAD / 2, 61, 3 + y, TREAD, i % 2 ? '#646467' : GRANITE, 'b');
    B.box('plain', 0, y - 0.04, z + TREAD - 0.03, 61, 0.045, 0.1, '#838387', 'b');
  }
  for (const s of [-1, 1]) {
    // dark plinth walls at the ends of the stair and along the sides, with a paler coping
    B.box('plain', s * 33, -5, 2.5, 5, 5 + T, 11, PLINTH);
    B.box('plain', s * 33, T, 7.8, 5.2, 0.14, 0.6, '#8b8480');
    B.box('plain', s * 32.25, -5, -23, 6.5, 5 + T, 40, PLINTH);
    B.box('plain', s * 35.4, T, -17.5, 0.5, 0.3, 51, '#77767a');
    for (let z = -41; z < 7; z += 2.4) B.box('plain', s * 35.52, -3, z, 0.02, 3 + T, 0.07, '#2b2928');
    B.box('plain', s * 35.53, 0.75, -17.5, 0.02, 0.07, 51, '#2b2928');
    for (let x = 31.2; x < 35; x += 1.9) B.box('plain', s * x, -3, 8.02, 0.07, 3 + T, 0.02, '#2b2928');
    // handrails
    for (const x of [26.5, 29.8]) {
      const rail = (z0, y0, z1, y1) =>
        B.quad(
          'plain',
          [s * x, y0 + 0.98, z0],
          [s * x, y0 + 1.06, z0],
          [s * x, y1 + 1.06, z1],
          [s * x, y1 + 0.98, z1],
          [1, 0, 0],
          '#c9cbcc',
        );
      rail(Z_TOP, T, Z_FOOT, 0);
      for (let k = 0; k <= 4; k++)
        B.box('plain', s * x, T - (T / 4) * k - 0.1, Z_TOP + ((Z_FOOT - Z_TOP) / 4) * k, 0.07, 1.14, 0.07, '#b9bbbc');
    }
    lampPost(B, s * 32.6, T, 6.6);
    lampPost(B, s * 34.3, T, -7);
    lampPost(B, s * 34.3, T, -20);
    lampPost(B, s * 34.3, T, -36);
  }

  // ---- the square ----
  monument(B, ground(0, 12.4));
  if (METRO) metro(B, ground);
  // small grey blocks, one even tone, laid on the slope of the ground all round the fountains too. The game's paving
  // texture, tinted: each strip shows six of its plain courses and leaves out the coloured ones
  const lay = (x0, x1, z0, z1, at = (x, z) => ground(x, z) + 0.17) => {
      const nz = Math.ceil((z1 - z0) / 0.96),
        fold = (z) => -3.76 - 0.0875 * z, // the terrain folds along world x = -2048: strips are cut there
        cuts = [fold];
      for (let i = 0, n = Math.ceil((x1 - x0) / 9); i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        cuts.push(() => x);
      }
      for (let j = 0; j < nz; j++) {
        const c = z0 + ((z1 - z0) * j) / nz,
          d = z0 + ((z1 - z0) * (j + 1)) / nz,
          row = cuts.filter((f) => f(c) >= Math.min(x0, x1) && f(c) <= Math.max(x0, x1)).sort((p, q) => p(c) - q(c));
        for (let i = 0; i < row.length - 1; i++) {
          const [a0, b0, b1, a1] = [row[i](c), row[i + 1](c), row[i + 1](d), row[i](d)];
          B.quad(
            'pave',
            [a0, at(a0, c), c],
            [b0, at(b0, c), c],
            [b1, at(b1, d), d],
            [a1, at(a1, d), d],
            [0, 1, 0],
            '#c6ccd9',
            [a0 / 2.56, 0.9375, b0 / 2.56, 0.9375, b1 / 2.56, 0.5625, a1 / 2.56, 0.5625],
          );
        }
      }
    },
    sq = (x, z) => square(ground, x, z);
  lay(-30.5, 30.5, Z_FOOT - 0.1, 17);
  lay(X0, X1, 17, EDGE, sq);
  for (const [a, b, c, d] of [
    [-73, -30.5, 8, 17],
    [30.5, 51.5, 8, 17],
    // round the west basin
    [-73, X0, 17, 23],
    [-73, X0, 43.2, 62],
    [-24.6, X0, 23, 43.2],
    // round the east basin
    [X1, 51.5, 17, 22.6],
    [X1, 51.5, 42.5, EDGE],
    [X1, 25, 22.6, 42.5],
    [49, 51.5, 22.6, 42.5],
  ])
    lay(a, b, c, d);
  // three long low granite steps down to the asphalt on the Abay side, in pale greenish stones, and a kerb up the sides
  const tone = rnd(523),
    pale = ['#a9aa9d', '#b3b2a6', '#a2a599', '#b0aa9e'];
  for (let k = 0; k < 3; k++) {
    const z = EDGE + k * 0.4;
    for (let x = X0 - (k % 2) * 0.9; x < X1; x += 1.8) {
      const a = Math.max(X0, x),
        b = Math.min(X1, x + 1.8),
        low = (v) => ground(v, EDGE) + 0.14,
        y = (v, n) => low(v) + ((sq(v, EDGE) + 0.01 - low(v)) * (3 - n)) / 3,
        c = pale[(tone() * 4) | 0];
      B.quad('plain', [a, y(a, k), z], [b, y(b, k), z], [b, y(b, k), z + 0.4], [a, y(a, k), z + 0.4], [0, 1, 0], c);
      B.quad(
        'plain',
        [a, y(a, k + 1) - 0.02, z + 0.4],
        [b, y(b, k + 1) - 0.02, z + 0.4],
        [b, y(b, k), z + 0.4],
        [a, y(a, k), z + 0.4],
        [0, 0, 1],
        shade(c, -34),
      );
      B.quad(
        'plain',
        [a, y(a, k + 1), z + 0.41],
        [b, y(b, k + 1), z + 0.41],
        [b, y(b, k + 1) + 0.025, z + 0.41],
        [a, y(a, k + 1) + 0.025, z + 0.41],
        [0, 0, 1],
        '#4c4c48',
      );
    }
  }
  for (const [x, s] of [
    [X0, -1],
    [X1, 1],
  ])
    for (let z = 38; z < EDGE; z += 1.65) {
      const w = z + 1.65,
        a = sq(x, z) + 0.02,
        b = sq(x, w) + 0.02;
      B.quad('plain', [x, a, z], [x, b, w], [x - s * 0.35, b, w], [x - s * 0.35, a, z], [0, 1, 0], '#a9aa9d');
      B.quad('plain', [x, ground(x, z), z], [x, ground(x, w), w], [x, b, w], [x, a, z], [s, 0, 0], '#8f9085');
    }
  fountain(B, -72, -24.6, 23, 43.2, ground(-48, 33), 17);
  fountain(B, 25, 49, 22.6, 42.5, ground(37, 32), 13);
  for (const [x, z] of [
    [-23, 23],
    [-23, 33],
    [-23, 43],
    [23.3, 23],
    [23.3, 33],
    [23.3, 43],
    [-60, 46],
    [-38, 46],
    [33, 45.5],
    [43, 45.5],
  ])
    urn(B, x, ground(x, z), z);
  for (const s of [-1, 1]) {
    for (const z of [27, 39]) {
      const x = s * 20.5,
        g = square(ground, x, z);
      B.box('plain', x, g + 0.55, z, 0.75, 0.1, 2.6, '#2f7a52');
      B.box('plain', x + s * 0.4, g + 0.75, z, 0.1, 0.55, 2.6, '#2f7a52');
      for (const e of [-1, 1]) B.box('plain', x, g, z + e, 0.7, 0.58, 0.14, '#3a3d3c');
    }
    for (const [x, z] of [
      [21.5, 18],
      [21.2, 50],
    ])
      lampPost(B, s * x, square(ground, s * x, z), z);
  }
  for (const x of [-14, -4.5, 5.5, 15]) {
    const g = ground(x, PZ) + 0.14;
    B.box('plain', x, g, PZ, 2.6, 0.95, 1.1, '#e2dfd9');
    B.box('plain', x, g + 0.35, PZ + 0.56, 1.5, 0.16, 0.02, '#5d7d70');
    B.box('plain', x, g + 0.95, PZ, 2.3, 0.25, 0.85, '#6d7a3a');
    for (let k = 0; k < 7; k++)
      B.box(
        'plain',
        x - 0.9 + k * 0.3,
        g + 1.15,
        PZ + Math.sin(k * 4.1) * 0.25,
        0.18,
        0.18,
        0.18,
        k % 2 ? '#c2503e' : '#d9a03c',
      );
  }
}

/* from afar: the crown on its white fins, and the stage tower */
function far(B) {
  const q = (p, hint, color) => B.quad('plain', p[0], p[1], p[2], p[3], hint, color);
  const run = (F, u0, u1) => {
    const P = F.map;
    q([P(u0, -3, -2.4), P(u1, -3, -2.4), P(u1, T + 7.4, -2.4), P(u0, T + 7.4, -2.4)], F.n, '#4a4440');
    q([P(u0, T + 3.6, -0.3), P(u1, T + 3.6, -0.3), P(u1, T + 5.9, -0.3), P(u0, T + 5.9, -0.3)], F.n, '#d5cfca');
    q([P(u0, T + 7.4, -1.8), P(u1, T + 7.4, -1.8), P(u1, T + 16, 0), P(u0, T + 16, 0)], F.n, '#c0b9b3');
    q([P(u0, T + 16, 0), P(u1, T + 16, 0), P(u1, TOP + 0.4, 0), P(u0, TOP + 0.4, 0)], F.n, '#c9c3be');
  };
  run(FRONT, -XT, XT);
  for (const u of PYLONS) B.box('plain', u, -3, -0.9, 1.9, TOP + 3.4, 2.2, STONE);
  for (const s of [-1, 1]) {
    const F = flank(s);
    run(F, END, 0);
    for (const u of SIDE) B.box('plain', s * (XT - 0.9), -3, u, 2.2, TOP + 3.4, 1.9, STONE);
    q([F.map(-110, -5, 0), F.map(END, -5, 0), F.map(END, TOP + 0.4, 0), F.map(-110, TOP + 0.4, 0)], F.n, '#c6bdb4');
  }
  q(
    [
      [-XT, -5, -110],
      [XT, -5, -110],
      [XT, TOP + 0.4, -110],
      [-XT, TOP + 0.4, -110],
    ],
    [0, 0, -1],
    '#bfb2a0',
  );
  q(
    [
      [-XT, TOP, 0],
      [XT, TOP, 0],
      [XT, TOP, -110],
      [-XT, TOP, -110],
    ],
    [0, 1, 0],
    '#77726e',
  );
  B.box('plain', 0, TOP, -58.5, 31.2, 39.4 - TOP, 29, '#bfb2a0');
  B.box('plain', 0, -3, 3, 61, 4.2, 8, GRANITE);
  if (METRO) B.box('plain', -32, 1.2, 54.75, 14, 1.9, 7.5, '#4c8f8b'); // the metro entrance
}

/* the square south of z = 38 rises a little above the ground, so that it ends in steps: strips to stand on */
function squareFloors() {
  const c = Math.cos(this.yaw),
    s = Math.sin(this.yaw),
    b = H(this.x, this.z),
    ground = (x, z) => H(this.x + x * c + z * s, this.z - x * s + z * c) - b;
  const f = [];
  for (let x0 = X0; x0 < X1; x0 += 5)
    f.push(
      { x0, x1: x0 + 5, z0: 38, z1: EDGE, h0: square(ground, x0 + 2.5, 38), h1: square(ground, x0 + 2.5, EDGE) },
      {
        x0,
        x1: x0 + 5,
        z0: EDGE,
        z1: EDGE + 1.2,
        h0: square(ground, x0 + 2.5, EDGE),
        h1: ground(x0 + 2.5, EDGE + 1.2) + 0.14,
      },
    );
  return f;
}
const box = (x0, z0, x1, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
export default {
  id: 'auezov-theatre',
  x: -2044.25,
  z: 1617.65,
  yaw: 0.0873,
  skins: { w42650899: null, w1311709585: null, w442490594: null },
  facades: {
    auezovStone: courses(3, 5, '#d9d1ca', 18, 11, true),
    auezovSlab: slabs,
    auezovShell: courses(4, 6, '#cbbda8', 30, 41, true),
    auezovRelief: relief,
    auezovGlass: glazing,
  },
  get floors() {
    return [...squareFloors.call(this), ...this.stairs];
  },
  stairs: [
    { x0: -35.4, x1: 35.4, z0: -3, z1: Z_TOP, h0: T, h1: T },
    { x0: -30.5, x1: 30.5, z0: Z_TOP, z1: Z_FOOT, h0: T, h1: 0 },
    { x0: 30.5, x1: 35.4, z0: Z_TOP, z1: 8, h0: T, h1: T },
    { x0: -35.4, x1: -30.5, z0: Z_TOP, z1: 8, h0: T, h1: T },
    { x0: 29, x1: 35.4, z0: -43, z1: -3, h0: T, h1: T },
    { x0: -35.4, x1: -29, z0: -43, z1: -3, h0: T, h1: T },
  ],
  walls: [
    [-29.6, -3.3, 29.6, -3.3], // the doors
    ...PYLONS.map((u) => [u - 0.6, -0.1, u + 0.6, -0.1]),
    ...PYLONS.map((u) => [u, -2.4, u, -0.1]),
    ...[-1, 1].flatMap((s) => [
      [s * 29.3, END, s * 29.3, -3.3], // side doors
      ...SIDE.map((z) => [s * 29.6, z, s * 31.8, z]),
      [s * 29.3, END, s * 32, END],
      [s * 32, END, s * 32, -110],
      [s * 35.4, -43, s * 35.4, 8], // the edge of the plinth
      [s * 30.9, 8, s * 35.4, 8],
      [s * 30.9, 4, s * 30.9, 8],
      [s * 32, -43, s * 35.4, -43],
    ]),
    [-31.8, -110, 31.8, -110],
    ...box(-3, 11.2, 3, 14.4), // the monument
    ...(METRO ? box(-43.2, 51.5, -27.6, 58) : []), // the metro entrance
    ...box(-70.9, 24.1, -25.7, 42.1),
    ...box(26.1, 23.7, 47.9, 41.4),
  ],
  build,
  far,
};
