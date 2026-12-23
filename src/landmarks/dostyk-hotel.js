/* The Dostyk Hotel (1983), 36 Kurmangazy Street at the corner of Kunaev: deep red walls, cream cut-cornered hoods
   over canted bays, a two-part ribbed white roof, a flat portico and a colonnade of flags that curves in, away from
   the street. Plan from OpenStreetMap (the colonnade follows the mapped fence, w1396554647, with gates for the steps
   and the two driveways); the north front after reference/dostyk-hotel/corner-2026.jpg. See docs/sights/dostyk-
   hotel.md.
   The frame: the middle of the north front, local +z out of it (north), +x to the west. The long wing runs back
   along Kunaev at local x -17.6.
   Estimated: all heights, the bay widths, the canopy over the doors that carries the name, the whole east front (no
   photo), the plain south and west sides, the glazed terrace on Kunaev, the glass pyramid over the low part, the
   colonnade's exact curve, the flags, the night lighting, and what differed before the 2007-2009 reconstruction
   (here only the stars, the English lettering, the terrace and the advertising board). */
import { glass, lit, part } from '../city.js';

const RED = '#bd7c8e',
  CREAM = '#e8e0c2',
  SHADE = '#cfc6a6',
  WHITE = '#f1f1ee',
  RIB = '#e4e6ea',
  RIBSIDE = '#a3b0c4',
  SOFFIT = '#77747a',
  STONE = '#a69e8b',
  COLUMN = '#85877f',
  IRON = '#1a1c20',
  BRONZE = '#8a7650',
  STAR = '#8f8d86',
  SHRUB = '#2f4a2c',
  ROOF = '#8d8c87';

const EAVE = 15.35, // the underside of the roof band
  FASCIA = 16.5, // the top of its upright ribbed face
  CREST = 18.15,
  OVER = 1.25;

/* ---------- the plan: an L; each side runs left to right as seen from outside ---------- */
const side = (x, z, dx, dz, len) => ({ x, z, dx, dz, len, nx: -dz, nz: dx });
const NORTH = side(-17.6, 0, 1, 0, 35.2),
  EAST = side(-17.6, -97.6, 0, 1, 97.6),
  SOUTH = side(2.7, -97.6, -1, 0, 20.3),
  INNER = side(2.7, -27.4, 0, -1, 70.2),
  BACK = side(17.6, -27.4, -1, 0, 14.9),
  WEST = side(17.6, 0, 0, -1, 27.4);
const ring = (d) => [
  [-17.6 - d, d],
  [-17.6 - d, -97.6 - d],
  [2.7 + d, -97.6 - d],
  [2.7 + d, -27.4 - d],
  [17.6 + d, -27.4 - d],
  [17.6 + d, d],
];

/* ---------- the painted sheet, 512 square ---------- */
const S = {
  panes: [0, 0, 256, 256], // four dark blue windows across, two down
  stone: [256, 0, 512, 256],
  en: [0, 256, 512, 320],
  kz: [0, 320, 512, 384],
  board: [0, 384, 256, 512],
  doors: [256, 384, 512, 512],
};
function sheet(g, e) {
  // tall windows: a pale frame, one mullion and two transoms, sky in the upper part
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) {
      const x = i * 64,
        y = j * 128;
      part(g, '#aab3bd', 120, x, y, 64, 128);
      glass(g, x + 3, y + 3, 58, 122, '#9aa8b8', 2);
      const q = g.createLinearGradient(0, y, 0, y + 128);
      q.addColorStop(0, 'rgba(70,112,165,.8)');
      q.addColorStop(0.55, 'rgba(33,60,95,.82)');
      q.addColorStop(1, 'rgba(25,45,74,.85)');
      g.fillStyle = q;
      g.fillRect(x + 3, y + 3, 58, 122);
      g.fillStyle = '#c3c9cf';
      g.fillRect(x + 31, y + 3, 2, 122);
      g.fillRect(x + 3, y + 44, 58, 2);
      g.fillRect(x + 3, y + 96, 58, 2);
      lit(e, x + 4, y + 4, 56, 120, 0.38);
      e.fillStyle = '#000';
      e.fillRect(x + 30, y, 4, 128);
    }
  // rough grey slabs
  const [a, b, c, d] = S.stone;
  part(g, '#77715f', 80, a, b, c - a, d - b);
  for (let r = 0; r < 8; r++)
    for (let k = -1; k < 5; k++) {
      const x = a + k * 58 + ((r * 23) % 58),
        x0 = Math.max(a, x),
        x1 = Math.min(c, x + 55);
      if (x1 > x0)
        part(
          g,
          ['#aaa28f', '#9c9584', '#b2ab98', '#a39b87', '#948d7d'][(r * 3 + k * 7 + 20) % 5],
          140 + ((r * 31 + k * 17) % 50),
          x0,
          b + r * 32,
          x1 - x0,
          29,
        );
    }
  // the name, in both languages
  const word = (rect, text) => {
    const [x0, y0, x1, y1] = rect;
    part(g, CREAM, 128, x0, y0, x1 - x0, y1 - y0);
    for (const [q, col] of [
      [g, '#6f6d66'],
      [e, '#ffdc96'],
    ]) {
      q.fillStyle = col;
      q.font = '400 46px Georgia,"Times New Roman",serif';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.fillText(text, (x0 + x1) / 2, (y0 + y1) / 2 + 2, x1 - x0 - 12);
    }
  };
  word(S.en, 'DOSTYK HOTEL');
  word(S.kz, 'ДОСТЫҚ ҚОНАҚ ҮЙІ');
  // an invented poster: hills and a sun, no words
  {
    const [x0, y0] = S.board;
    for (const q of [g, e]) {
      const k = q === e ? 0.6 : 1;
      q.globalAlpha = k;
      q.fillStyle = '#7fc0dc';
      q.fillRect(x0, y0, 256, 128);
      q.fillStyle = '#f2c14e';
      q.beginPath();
      q.arc(x0 + 190, y0 + 40, 20, 0, 7);
      q.fill();
      for (const [dx, h, col] of [
        [20, 70, '#4d7d8c'],
        [110, 92, '#35606f'],
        [210, 60, '#4d8a5e'],
      ]) {
        q.fillStyle = col;
        q.beginPath();
        q.moveTo(x0 + Math.max(0, dx - 80), y0 + 128);
        q.lineTo(x0 + dx, y0 + 128 - h);
        q.lineTo(x0 + Math.min(256, dx + 80), y0 + 128);
        q.fill();
      }
      q.globalAlpha = 1;
    }
  }
  // the entrance: glass doors with a warm lobby behind them
  {
    const [x0, y0] = S.doors;
    part(g, '#3a3430', 90, x0, y0, 256, 128);
    for (let i = 0; i < 6; i++) {
      glass(g, x0 + i * 42 + 6, y0 + 10, 34, 112, '#c9b98e', 1);
      const q = e.createLinearGradient(0, y0, 0, y0 + 128);
      q.addColorStop(0, '#ffcf88');
      q.addColorStop(1, '#a8743a');
      e.fillStyle = q;
      e.fillRect(x0 + i * 42 + 7, y0 + 11, 32, 110);
    }
  }
}

/* the red tile: fine level courses, about 25 cm each; one repeat is 2 m square and takes the wall's colour */
function tile(g) {
  part(g, '#ffffff', 128, 0, 0, 512, 512);
  for (let r = 0; r < 8; r++) {
    for (let k = 0; k < 8; k++)
      part(
        g,
        ['#ffffff', '#f4f4f4', '#fafafa', '#ececec'][(r * 5 + k * 3) % 4],
        135,
        k * 64 + (r % 2) * 32,
        r * 64,
        62,
        58,
      );
    part(g, '#bdbdbd', 90, 0, r * 64 + 57, 512, 7);
  }
}

/* ---------- drawing helpers ---------- */
/* the four uv corners of a canvas rectangle */
const uv = ([x0, y0, x1, y1]) => {
  const u0 = (x0 + 0.5) / 512,
    u1 = (x1 - 0.5) / 512,
    v0 = 1 - (y1 - 0.5) / 512,
    v1 = 1 - (y0 + 0.5) / 512;
  return [u0, v0, u1, v0, u1, v1, u0, v1];
};
const pane = (k) => {
  const x = (((k % 4) + 4) % 4) * 64,
    y = (((k >> 2) % 2) + 2) % 2 ? 128 : 0;
  return uv([x, y, x + 64, y + 128]);
};
/* a point on side s: u along it, y up, d out of it */
const at = (s, u, y, d = 0) => [s.x + s.dx * u + s.nx * d, y, s.z + s.dz * u + s.nz * d];
/* an upright piece from (u0, d0) to (u1, d1) */
function face(B, s, u0, u1, y0, y1, color, d0 = 0, d1 = d0, mat = 'plain', tex) {
  const l = u1 - u0,
    n = [s.nx * l - s.dx * (d1 - d0), 0, s.nz * l - s.dz * (d1 - d0)];
  B.quad(mat, at(s, u0, y0, d0), at(s, u1, y0, d1), at(s, u1, y1, d1), at(s, u0, y1, d0), n, color, tex);
}
/* a ledge standing out of a side: front, top, underside and both ends */
function band(B, s, u0, u1, y0, y1, d, color) {
  face(B, s, u0, u1, y0, y1, color, d);
  for (const [y, up] of [
    [y1, 1],
    [y0, -1],
  ])
    B.quad(
      'plain',
      at(s, u0, y, 0),
      at(s, u1, y, 0),
      at(s, u1, y, d),
      at(s, u0, y, d),
      [0, up, 0],
      up > 0 ? color : SHADE,
    );
  for (const [u, k] of [
    [u0, -1],
    [u1, 1],
  ])
    B.quad('plain', at(s, u, y0, 0), at(s, u, y0, d), at(s, u, y1, d), at(s, u, y1, 0), [s.dx * k, 0, s.dz * k], color);
}
/* red tiled wall */
function red(B, s, u0, u1, y0, y1, d = 0) {
  const t = [u0 / 2, y0 / 2, u1 / 2, y0 / 2, u1 / 2, y1 / 2, u0 / 2, y1 / 2];
  face(B, s, u0, u1, y0, y1, RED, d, d, 'dhTile', t);
}
/* granite, cut into pieces so the slabs keep their size */
function stone(B, s, u0, u1, y0, y1, d = 0) {
  const n = Math.ceil((u1 - u0) / 6),
    m = Math.ceil((y1 - y0) / 6.2);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      face(
        B,
        s,
        u0 + ((u1 - u0) * i) / n,
        u0 + ((u1 - u0) * (i + 1)) / n,
        y0 + ((y1 - y0) * j) / m,
        y0 + ((y1 - y0) * (j + 1)) / m,
        '#fff',
        d,
        d,
        'dhSheet',
        uv(S.stone),
      );
}
/* a window, its sill lifted clear of the sloping ground; left out if too little of it would show */
function window_(B, s, u, y, w, h, k, ground, d = 0.04) {
  const g = Math.max(...[-w / 2, 0, w / 2].map((o) => ground(...[0, 2].map((i) => at(s, u + o, 0, d)[i])))),
    sill = Math.max(y, g + 0.45),
    high = y + h - sill;
  if (high < 0.7) return;
  face(B, s, u - w / 2 - 0.12, u + w / 2 + 0.12, sill - 0.12, y + h + 0.12, CREAM, d);
  face(B, s, u - w / 2, u + w / 2, sill, y + h, '#fff', d + 0.03, d + 0.03, 'dhSheet', pane(k));
}

/* ---------- one bay of the upper floors: canted glass in two storeys under a cut-cornered hood ---------- */
const HOOD_OUT = [
    [-3.15, 11.45],
    [-3.15, 12.7],
    [-1.75, 14.3],
    [1.75, 14.3],
    [3.15, 12.7],
    [3.15, 11.45],
  ],
  HOOD_IN = [
    [-2.5, 11.45],
    [-2.5, 12.45],
    [-1.45, 13.65],
    [1.45, 13.65],
    [2.5, 12.45],
    [2.5, 11.45],
  ];
function bay(B, s, c, k) {
  const P = [
      [-2.4, 0.08],
      [-1.2, 0.95],
      [1.2, 0.95],
      [2.4, 0.08],
    ],
    n = [s.nx, 0, s.nz];
  for (let i = 0; i < 3; i++) {
    const [a, p] = P[i],
      [b, q] = P[i + 1];
    face(B, s, c + a, c + b, 7, 9.25, '#fff', p, q, 'dhSheet', pane(k * 3 + i + 4));
    face(B, s, c + a, c + b, 6.55, 7, CREAM, p, q);
    face(B, s, c + a, c + b, 9.25, 10.3, CREAM, p, q);
    face(B, s, c + a, c + b, 10.3, 13.65, '#fff', p, q, 'dhSheet', pane(k * 3 + i));
    // the window bars' shadow line under the spandrel and the sill
    face(B, s, c + a, c + b, 10.14, 10.3, SHADE, p + 0.04, q + 0.04);
  }
  for (const y of [6.55, 10.3]) {
    const v = P.map(([a, d]) => at(s, c + a, y, d));
    B.quad('plain', ...v, [0, y < 8 ? -1 : 1, 0], SHADE);
  }
  // the hood: a deep box standing far out from the glass, its cheeks ending in the air above the sill
  const F = 2.05,
    pt = ([u, y], d) => at(s, c + u, y, d);
  for (let i = 0; i < 5; i++) {
    const a = HOOD_OUT[i],
      b = HOOD_OUT[i + 1],
      p = HOOD_IN[i],
      q = HOOD_IN[i + 1];
    B.quad('plain', pt(a, F), pt(b, F), pt(q, F), pt(p, F), n, CREAM);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      ou = -(b[1] - a[1]) / l,
      oy = (b[0] - a[0]) / l;
    B.quad('plain', pt(a, 0), pt(b, 0), pt(b, F), pt(a, F), [s.dx * ou, oy, s.dz * ou], i === 2 ? WHITE : CREAM);
    B.quad('plain', pt(p, 0), pt(q, 0), pt(q, F), pt(p, F), [-s.dx * ou, -oy, -s.dz * ou], SHADE);
  }
  for (const i of [0, 5])
    B.quad('plain', pt(HOOD_OUT[i], 0), pt(HOOD_IN[i], 0), pt(HOOD_IN[i], F), pt(HOOD_OUT[i], F), [0, -1, 0], SHADE);
}
/* a white ribbed pilaster between two bays, and the dark gap between their hoods above it */
function ribs(B, s, u) {
  for (const o of [-0.3, 0, 0.3]) band(B, s, u + o - 0.11, u + o + 0.11, 6.4, 11.45, o ? 0.3 : 0.48, WHITE);
  face(B, s, u - 0.4, u + 0.4, 11.45, 14.3, '#55484c', 0.04);
}

/* ---------- the roof: a deep upright band of thick white tubes, and a second ribbed slope behind it ---------- */
function roof(B, near) {
  const lo = ring(OVER),
    mid = ring(OVER - 0.35),
    hi = ring(0.15),
    wall = ring(0);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6,
      v = ([x, z], y) => [x, y, z],
      dx = lo[j][0] - lo[i][0],
      dz = lo[j][1] - lo[i][1],
      l = Math.hypot(dx, dz),
      ux = dx / l,
      uz = dz / l,
      // square to the side, away from the building
      out = Math.hypot(wall[j][0] - wall[i][0], wall[j][1] - wall[i][1]),
      nx = (wall[j][1] - wall[i][1]) / out,
      nz = (wall[i][0] - wall[j][0]) / out;
    const sheet_ = (p, y0, q, y1, color, up) =>
      B.quad('plain', v(p[i], y0), v(p[j], y0), v(q[j], y1), v(q[i], y1), [nx, up, nz], color);
    sheet_(lo, EAVE, lo, FASCIA, near ? RIBSIDE : '#e6e8ec', 0);
    sheet_(lo, FASCIA, mid, FASCIA, '#8f97a8', 1); // a shaded ledge parts the two
    sheet_(mid, FASCIA, hi, CREST, near ? '#aab5c6' : '#dfe2e7', 0.8);
    B.quad('plain', v(wall[i], EAVE), v(wall[j], EAVE), v(lo[j], EAVE), v(lo[i], EAVE), [0, -1, 0], SOFFIT);
    if (!near) continue;
    const n = Math.round(l / 0.48),
      T = [ux, uz],
      along = (p, q, t, a, o, y) => [
        p[i][0] + (p[j][0] - p[i][0]) * t + T[0] * a + nx * o,
        y,
        p[i][1] + (p[j][1] - p[i][1]) * t + T[1] * a + nz * o,
      ];
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        y0 = EAVE - 0.16,
        y1 = FASCIA + 0.08,
        L = (y) => along(lo, lo, t, -0.19, 0, y),
        M = (y) => along(lo, lo, t, 0, 0.2, y),
        R = (y) => along(lo, lo, t, 0.19, 0, y);
      // the hanging tube: two flanks and its ends
      B.quad('plain', L(y0), M(y0), M(y1), L(y1), [nx - ux, 0, nz - uz], '#ffffff');
      B.quad('plain', M(y0), R(y0), R(y1), M(y1), [nx + ux, 0, nz + uz], '#dde3ec');
      B.quad('plain', L(y0), M(y0), R(y0), L(y0), [0, -1, 0], RIBSIDE);
      B.quad('plain', L(y1), M(y1), R(y1), L(y1), [0, 1, 0], WHITE);
      // the rib on the slope behind
      const foot = along(mid, mid, t, 0, 0.16, FASCIA + 0.14),
        top = along(hi, hi, t, 0, 0.14, CREST + 0.2);
      for (const a of [-0.15, 0.15])
        B.quad(
          'plain',
          along(mid, mid, t, a, 0, FASCIA),
          foot,
          top,
          along(hi, hi, t, a, 0, CREST),
          [nx + ux * a * 6, 0.8, nz + uz * a * 6],
          a < 0 ? WHITE : RIB,
        );
    }
  }
  const slab = (x0, z0, x1, z1) =>
    B.quad(
      'plain',
      [x0, CREST - 0.02, z0],
      [x1, CREST - 0.02, z0],
      [x1, CREST - 0.02, z1],
      [x0, CREST - 0.02, z1],
      [0, 1, 0],
      ROOF,
    );
  slab(-17.75, -27.55, 17.75, 0.15);
  slab(-17.75, -97.75, 2.85, -27.55);
}

/* ---------- the portico, the colonnade and the forecourt ---------- */
/* a smooth line through points */
function smooth(P, n = 3) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [P[i - 1] || P[i], P[i], P[i + 1], P[i + 2] || P[i + 1]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(
        [0, 1].map(
          (j) =>
            b[j] +
            0.5 *
              t *
              (c[j] - a[j] + t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j]))),
        ),
      );
    }
  }
  return [...out, P[P.length - 1]];
}
/* the colonnade's beam: from the portico it dips back from the street, comes forward again and ends squared */
const BEAM = [
  ...smooth([
    [-7.2, 10.9],
    [-5.6, 8.8],
    [-2.6, 7.2],
    [0.4, 6.85],
    [3.6, 7.45],
    [6.9, 9.2],
    [9.6, 11.6],
    [11, 12],
  ]),
  [15.3, 12],
  [15.3, 9.4],
];
/* a solid strip along a line, neighbouring pieces sharing their corners so that no slit opens */
function sweep(B, path, hw, y0, y1, color) {
  const nor = path.slice(1).map(([x, z], i) => {
    const dx = x - path[i][0],
      dz = z - path[i][1],
      l = Math.hypot(dx, dz);
    return [-dz / l, dx / l];
  });
  const edge = path.map(([x, z], k) => {
    const a = nor[k - 1] || nor[k],
      b = nor[k] || nor[k - 1],
      mx = a[0] + b[0],
      mz = a[1] + b[1],
      f = hw / (mx * b[0] + mz * b[1]);
    return [
      [x + mx * f, z + mz * f],
      [x - mx * f, z - mz * f],
    ];
  });
  const v = ([x, z], y) => [x, y, z];
  for (let i = 0; i < nor.length; i++) {
    const [a, b] = [edge[i], edge[i + 1]],
      [nx, nz] = nor[i];
    for (const [side_, k] of [
      [0, 1],
      [1, -1],
    ])
      B.quad('plain', v(a[side_], y0), v(b[side_], y0), v(b[side_], y1), v(a[side_], y1), [nx * k, 0, nz * k], color);
    B.quad('plain', v(a[0], y1), v(b[0], y1), v(b[1], y1), v(a[1], y1), [0, 1, 0], color);
    B.quad('plain', v(a[0], y0), v(b[0], y0), v(b[1], y0), v(a[1], y0), [0, -1, 0], SHADE);
  }
  for (const [k, i, way] of [
    [0, 0, -1],
    [path.length - 1, nor.length - 1, 1],
  ]) {
    const [a, b] = edge[k],
      [nx, nz] = nor[i];
    B.quad('plain', v(a, y0), v(b, y0), v(b, y1), v(a, y1), [nz * way, 0, -nx * way], color);
  }
}
function beam(B) {
  sweep(B, BEAM, 0.62, 3.9, 4.14, WHITE);
  sweep(B, BEAM, 0.5, 4.14, 5.0, CREAM);
  sweep(B, BEAM, 0.64, 5.0, 5.2, CREAM);
  sweep(B, BEAM, 0.78, 5.2, 5.5, WHITE);
}

/* the portico: x from X0 to X1, out to Z */
const X0 = -14.6,
  X1 = -7,
  Z = 12.1;
const PCOLS = [
  [-13.9, 11.5],
  [-10.8, 11.5],
  [-7.7, 11.5],
];
const COLS = [
  [-5.6, 8.8],
  [-2.3, 7.1],
  [2.4, 7.15],
  [6.9, 9.2],
  [10.7, 12],
  [14.6, 12],
];
/* the railings on their plinth; the gaps are the steps to the doors and the two driveways */
const RAILS = [
  [
    [-14.3, 0.3],
    [-14.3, 3.2],
    [-14.3, 6],
    [-14.3, 8.8],
    [-13.9, 11.5],
    [-10.8, 11.5],
    [-7.7, 11.5],
  ],
  [
    [-7.7, 11.5],
    [-6.7, 9.8],
    [-5.6, 8.8],
    [-4, 7.75],
    [-2.3, 7.1],
  ],
  [
    [2.4, 7.15],
    [4.7, 7.95],
    [6.9, 9.2],
    [8.9, 11],
    [10.7, 12],
    [14.6, 12],
  ],
  [
    [14.6, 12],
    [15.3, 9.4],
    [15.3, 7],
    [15.3, 4.6],
    [18.4, 4.6],
  ],
  [
    [22.4, 4.6],
    [25.6, 4.6],
    [28.8, 4.6],
  ],
  [
    [32.8, 4.6],
    [33.6, 4.8],
  ],
];
const FLAGS = [
  ['#2aa6c9', '#2aa6c9', '#e8c23a'],
  ['#c8303a', '#f2f2ee', '#c8303a'],
  ['#f2f2ee', '#2f55a4', '#c8303a'],
  ['#c8303a', '#c8303a', '#f2f2ee'],
  ['#2e8a57', '#f2f2ee', '#c8303a'],
  ['#222426', '#c8303a', '#e8c23a'],
  ['#f2f2ee', '#c8303a', '#2f55a4'],
];
/* a thick rough grey column, fluted, on a stone block */
function column(B, x, z, ground, top) {
  const g = ground(x, z) - 0.3,
    base = g + 1.05,
    N = 16;
  B.box('plain', x, g, z, 1.25, base - g, 1.25, STONE);
  const p = (k, y) => {
    const r = k % 2 ? 0.45 : 0.52,
      a = (k / N) * Math.PI * 2;
    return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  };
  for (let k = 0; k < N; k++) {
    const a = ((k + 0.5) / N) * Math.PI * 2;
    B.quad(
      'plain',
      p(k, base),
      p(k + 1, base),
      p(k + 1, top - 0.2),
      p(k, top - 0.2),
      [Math.cos(a), 0, Math.sin(a)],
      k % 2 ? '#8b8d85' : COLUMN,
    );
  }
  B.box('plain', x, top - 0.22, z, 1.15, 0.22, 1.15, SHADE);
}
function flag(B, x, y, z, k) {
  B.box('plain', x, y - 0.5, z, 0.05, 1.7, 0.05, '#d8d8d4');
  FLAGS[k % FLAGS.length].forEach((c, i) => {
    const h = 1.15 - i * 0.22;
    for (const e of [1, -1])
      B.quad(
        'plain',
        [x + 0.03, y + h - 0.22, z + e * 0.01],
        [x + 0.6, y + h - 0.52, z + 0.18 + e * 0.01],
        [x + 0.6, y + h - 0.3, z + 0.18 + e * 0.01],
        [x + 0.03, y + h, z + e * 0.01],
        [0, 0, e],
        c,
      );
  });
}
/* tall black railings with small bronze diamonds, on a grey stone plinth, from p to q */
function fence(B, p, q, ground) {
  const dx = q[0] - p[0],
    dz = q[1] - p[1],
    l = Math.hypot(dx, dz),
    s = side(p[0], p[1], dx / l, dz / l, l),
    g0 = ground(...p),
    g1 = ground(...q),
    top = Math.max(g0, g1) + 0.7;
  for (const d of [0.28, -0.28]) face(B, s, 0, l, Math.min(g0, g1) - 0.3, top, STONE, d);
  for (const [u, k] of [
    [0, -1],
    [l, 1],
  ])
    B.quad(
      'plain',
      at(s, u, g0 - 0.3, -0.28),
      at(s, u, g0 - 0.3, 0.28),
      at(s, u, top, 0.28),
      at(s, u, top, -0.28),
      [s.dx * k, 0, s.dz * k],
      STONE,
    );
  B.quad(
    'plain',
    at(s, 0, top, -0.28),
    at(s, l, top, -0.28),
    at(s, l, top, 0.28),
    at(s, 0, top, 0.28),
    [0, 1, 0],
    SHADE,
  );
  for (let u = 0.1; u < l; u += 0.2) {
    const [x, , z] = at(s, u, 0);
    B.box('plain', x, top, z, 0.055, 1.95, 0.055, IRON, 'b');
  }
  for (const h of [0.2, 1.7]) for (const d of [0.05, -0.05]) face(B, s, 0, l, top + h, top + h + 0.09, IRON, d);
  const m = top + 0.95;
  for (const d of [0.09, -0.09])
    B.quad(
      'plain',
      at(s, l / 2 - 0.2, m, d),
      at(s, l / 2, m - 0.26, d),
      at(s, l / 2 + 0.2, m, d),
      at(s, l / 2, m + 0.26, d),
      [s.nx * d, 0, s.nz * d],
      BRONZE,
    );
}
/* a five-pointed star facing the way of side s */
function star(B, s, u, y, r, d) {
  const p = (k) => {
    const q = k % 2 ? r * 0.42 : r,
      a = (k * Math.PI) / 5;
    return at(s, u + Math.sin(a) * q, y + Math.cos(a) * q, d);
  };
  for (let k = 1; k < 10; k += 2) B.quad('plain', at(s, u, y, d), p(k - 1), p(k), p(k + 1), [s.nx, 0, s.nz], STAR);
}
/* the portico's three open sides: a cream lip, a tall strip of grey panels and a deep stepped cornice */
function portico(B) {
  const sides = [side(X0, Z, 1, 0, X1 - X0), side(X0, 0, 0, 1, Z), side(X1, Z, 0, -1, Z)];
  for (const s of sides) {
    band(B, s, -0.12, s.len + 0.12, 3.9, 4.22, 0.14, CREAM);
    face(B, s, 0, s.len, 4.22, 5.6, '#8a9095', 0.02);
    const n = Math.round(s.len / 1.5);
    for (let i = 0; i <= n; i++) {
      const u = (s.len * i) / n;
      band(B, s, u - 0.04, u + 0.04, 4.22, 5.6, 0.07, '#d8d9d4');
    }
    band(B, s, -0.2, s.len + 0.2, 5.6, 5.92, 0.22, CREAM);
    band(B, s, -0.42, s.len + 0.42, 5.92, 6.25, 0.44, CREAM);
    band(B, s, -0.66, s.len + 0.66, 6.25, 6.65, 0.68, WHITE);
  }
  for (const [y, up, c] of [
    [6.64, 1, ROOF],
    [3.9, -1, '#b5ad92'],
  ])
    B.quad('plain', [X0, y, 0], [X1, y, 0], [X1, y, Z], [X0, y, Z], [0, up, 0], c);
}

function forecourt(B, { year, ground }) {
  const now = year >= 2009;
  portico(B);
  beam(B);

  // the canopy over the doors, further back, with the hotel's name on it in both languages
  const C = 5.6,
    back = side(X1, C, 1, 0, 16.5);
  face(B, back, 0, back.len, 3.1, 3.92, CREAM, 0);
  face(B, side(X0, C, 1, 0, X1 - X0), 0, X1 - X0, 3.1, 3.92, CREAM, 0);
  face(B, side(back.x + back.len, C, 0, -1, C), 0, C, 3.1, 3.92, CREAM, 0);
  for (const [y, up, c] of [
    [3.92, 1, ROOF],
    [3.1, -1, '#b5ad92'],
  ])
    B.quad('plain', [X1, y, 0], [9.5, y, 0], [9.5, y, C], [X1, y, C], [0, up, 0], c);
  const word = (x, rect) =>
    face(B, side(x - 2.8, C, 1, 0, 5.6), 0, 5.6, 3.17, 3.85, '#fff', 0.04, 0.04, 'dhSheet', uv(rect));
  word(-10.4, S.kz);
  if (now) word(-3.6, S.en);
  for (const [x, z] of PCOLS) column(B, x, z, ground, 3.9);
  for (let x = -12.5; x <= 8; x += 3.4) for (const z of [2, 4.4]) B.box('lamp', x, 3.03, z, 0.45, 0.07, 0.45, '#fff');
  for (const x of [-13, -9.8]) for (const z of [7.5, 10]) B.box('lamp', x, 3.83, z, 0.45, 0.07, 0.45, '#fff');

  // a landing before the doors and the steps up to it
  B.box('plain', 0, -3, 1.6, 14, 3.75, 3.2, '#b0a996');
  for (let i = 0; i < 6; i++)
    B.box('plain', 0, -3, 3.38 + i * 0.36, 10, 3.75 - (i + 1) * 0.15, 0.36, i % 2 ? '#b8b1a0' : '#a39c8b');

  // the columns, the flags on them, the railings, and dark shrubs behind
  COLS.forEach(([x, z], i) => {
    column(B, x, z, ground, 3.9);
    B.box('lamp', x - 0.75, 3.84, z, 0.3, 0.06, 0.3, '#fff');
    const g = ground(x, z);
    for (let k = 0; k < 2; k++) flag(B, x - 0.6 + k * 0.6, g + 1.95, z + 0.68, i * 2 + k);
  });
  for (const P of RAILS) for (let i = 0; i + 1 < P.length; i++) fence(B, P[i], P[i + 1], ground);
  [
    [-13, 9.9],
    [-11.9, 10.3],
    [-9.4, 10],
    [-13.2, 6.4],
    [-13.3, 3.6],
    [-6.2, 7.8],
    [-4.1, 6.3],
    [4.6, 6.4],
    [7.8, 8.4],
    [11.8, 10.6],
    [13.4, 10.4],
  ].forEach(([x, z], i) => {
    const h = 1.7 + (i % 3) * 0.3,
      g = ground(x, z);
    B.cyl('plain', x, g - 0.1, z, 0.65, h, SHRUB, 7, 0.45);
    B.cyl('plain', x, g + h - 0.1, z, 0.45, 0.45, SHRUB, 7, 0.02);
  });
  // five small stars on the beam, where it faces the corner
  if (now) {
    const a = [-2.3, 7.14],
      b = [0.4, 6.85],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      s = side(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, l);
    for (let i = 0; i < 5; i++) star(B, s, 0.45 + i * 0.45, 4.6, 0.2, 0.62);
  }
  // the grey block wall west of the colonnade, past the second driveway
  const g = ground(35.6, 4);
  const X = 33.6;
  stone(B, side(X, 5.6, 1, 0, 4.4), 0, 4.4, g - 0.5, 5.6);
  stone(B, side(X, 4.4, 0, 1, 1.2), 0, 1.2, g - 0.5, 5.6);
  stone(B, side(X + 4.4, 5.6, 0, -1, 1.2), 0, 1.2, g - 0.5, 5.6);
  stone(B, side(X + 4.4, 4.4, -1, 0, 4.4), 0, 4.4, g - 0.5, 5.6);
  B.box('plain', X + 2.2, 5.6, 5, 4.6, 0.25, 1.4, SHADE);
  // an advertising board on its post in front of the portico, the picture invented
  if (now) {
    const x = -13.4,
      z = 14,
      y = ground(x, z);
    B.box('plain', x, y - 0.2, z, 0.22, 1.7, 0.22, IRON);
    B.box('plain', x, y + 1.5, z, 3.1, 2.1, 0.22, '#3a3d42');
    face(B, side(x - 1.4, z, 1, 0, 2.8), 0, 2.8, y + 1.65, y + 3.45, '#fff', 0.13, 0.13, 'dhSheet', uv(S.board));
  }
}

/* the terrace's three parts along the east side: from, to, floor and roof; ground(x, z) is the local height */
function terrace(ground) {
  const w = EAST.len / 14;
  return [7, 9, 11]
    .map((k) => {
      const [a, b] = [w * k, w * (k + 2)],
        h = [a, (a + b) / 2, b].map((u) => ground(EAST.x + EAST.nx * 2.3, EAST.z + u)),
        floor = Math.max(...h);
      return [a, b, floor, Math.min(5.9 - 0.4, floor + 3.2)];
    })
    .filter(([, , floor, top]) => top - floor > 2);
}

function build(B, api) {
  const now = api.year >= 2009,
    G = api.ground;

  /* the north front */
  const s = NORTH,
    m = s.len / 2;
  stone(B, s, 0, s.len, -5, 6.3);
  face(B, side(-5, 0.06, 1, 0, 10), 0, 10, 0.75, 3.8, '#fff', 0, 0, 'dhSheet', uv(S.doors));
  for (const x of [-12.5, -8.6, 8.6, 12.5]) window_(B, s, m + x, 1.3, 2.2, 2.3, x > 0 ? 5 : 2, G, 0.05);
  red(B, s, 0, 7.2, 6.3, EAVE);
  red(B, s, s.len - 7.2, s.len, 6.3, EAVE);
  face(B, s, 7.2, s.len - 7.2, 6.3, 14.3, CREAM);
  red(B, s, 7.2, s.len - 7.2, 14.8, EAVE);
  band(B, s, 7.2, s.len - 7.2, 14.3, 14.8, 0.3, CREAM);
  [-6.9, 0, 6.9].forEach((x, i) => bay(B, s, m + x, i + 1));
  for (const x of [-10.2, -3.45, 3.45, 10.2]) ribs(B, s, m + x);
  for (const x of [-12, 12]) {
    window_(B, s, m + x, 7, 1.25, 2.25, x > 0 ? 6 : 1, G);
    window_(B, s, m + x, 10.3, 1.25, 3.1, x > 0 ? 3 : 4, G);
  }
  for (const [a, b] of [
    [0, 7.2],
    [s.len - 7.2, s.len],
  ])
    for (const y of [9.55, 14.3]) band(B, s, a, b, y, y + 0.5, 0.18, CREAM);

  /* Kunaev: the same rhythm, fourteen bays along the long wing */
  const e = EAST,
    w = e.len / 14;
  stone(B, e, 0, e.len, -5, 6.3);
  red(B, e, 0, e.len, 6.3, EAVE);
  for (let i = 0; i < 14; i++) {
    const u = (i + 0.5) * w;
    bay(B, e, u, i + 2);
    if (i) ribs(B, e, i * w);
    for (const o of [-1.45, 1.45]) window_(B, e, u + o, 4.1, 2.1, 1.7, i + (o > 0 ? 1 : 0), G, 0.05);
    window_(B, e, u, 1.1, 4.6, 2.3, i + 2, G, 0.05);
  }
  band(B, e, 0, e.len, 5.95, 6.4, 0.3, CREAM);
  band(B, e, 0, e.len, 14.35, 14.8, 0.25, CREAM);
  for (const u of [0.55, e.len - 0.55])
    for (const y of [9.55, 12]) band(B, e, u - 0.55, u + 0.55, y, y + 0.5, 0.18, CREAM);
  // the glazed terrace added along the ground floor, in steps that follow the hill
  if (now)
    for (const [a, b, floor, top] of terrace(G)) {
      const n = Math.round((b - a) / 2.3);
      for (let i = 0; i < n; i++) {
        const u = a + ((b - a) * i) / n,
          v = a + ((b - a) * (i + 1)) / n;
        face(B, e, u, v, floor, top, '#fff', 2.3, 2.3, 'dhSheet', pane(i + 4));
        face(B, e, u - 0.07, u + 0.07, floor, top, WHITE, 2.34);
      }
      face(B, e, a, b, floor - 1.5, floor + 0.25, STONE, 2.36);
      band(B, e, a - 0.1, b + 0.1, top, top + 0.4, 2.55, CREAM);
      for (const u of [a, b])
        B.quad(
          'plain',
          at(e, u, floor - 1.5, 0),
          at(e, u, floor - 1.5, 2.3),
          at(e, u, top, 2.3),
          at(e, u, top, 0),
          [0, 0, u === a ? -1 : 1],
          CREAM,
        );
      // glazed ends too
      for (const [u, k] of [
        [a - 0.02, -1],
        [b + 0.02, 1],
      ])
        B.quad(
          'dhSheet',
          at(e, u, floor + 0.25, 0.15),
          at(e, u, floor + 0.25, 2.15),
          at(e, u, top - 0.1, 2.15),
          at(e, u, top - 0.1, 0.15),
          [0, 0, k],
          '#fff',
          pane(1),
        );
    }

  /* the sides nobody has photographed: plain red, a granite foot and rows of windows */
  for (const q of [SOUTH, INNER, BACK, WEST]) {
    stone(B, q, 0, q.len, -5, 6.3);
    red(B, q, 0, q.len, 6.3, EAVE);
    band(B, q, 0, q.len, 5.95, 6.4, 0.2, CREAM);
    band(B, q, 0, q.len, 14.35, 14.8, 0.2, CREAM);
    const n = Math.max(1, Math.round(q.len / 3.6));
    for (let i = 0; i < n; i++)
      for (const [j, y] of [4, 7.2, 10.6].entries())
        window_(B, q, ((i + 0.5) * q.len) / n, y, 1.7, j === 2 ? 2.8 : 1.9, i + j * 3, G);
  }

  roof(B, true);
  // the cross-shaped mast near the west end of the front
  B.box('plain', 10.5, CREST - 0.1, -1.3, 0.18, 3, 0.18, '#d4d7dc');
  for (const [y, w] of [
    [2.3, 1.2],
    [1.7, 0.7],
  ])
    B.box('plain', 10.5, CREST + y, -1.3, w, 0.13, 0.13, '#d4d7dc');
  // a technical floor set back on the long wing
  B.box('plain', -8, CREST - 0.2, -62, 9, 1.1, 22, '#bfbcb2');

  /* the low part in the notch: cream walls and a glass pyramid over the courtyard */
  const lw = side(16.5, -27.4, 0, -1, 28.1),
    le = side(16.5, -55.5, -1, 0, 13.8);
  for (const q of [lw, le]) {
    face(B, q, 0, q.len, -2, 6, SHADE);
    band(B, q, 0, q.len, 5.6, 6.1, 0.2, CREAM);
  }
  B.quad('plain', [2.7, 6, -55.5], [16.5, 6, -55.5], [16.5, 6, -27.4], [2.7, 6, -27.4], [0, 1, 0], ROOF);
  const tip = [9.6, 10.4, -41.5],
    c = [
      [3.6, 6.05, -35],
      [15.6, 6.05, -35],
      [15.6, 6.05, -48],
      [3.6, 6.05, -48],
    ];
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4];
    B.quad(
      'dhSheet',
      a,
      b,
      tip,
      tip,
      [(a[0] + b[0]) / 2 - tip[0], 1, (a[2] + b[2]) / 2 - tip[2]],
      '#fff',
      uv([0, 0, 256, 256]),
    );
  });

  forecourt(B, api);
}

/* from far off: the red L, the cream front, the colonnade and the white roof */
function far(B) {
  for (const s of [NORTH, EAST, SOUTH, INNER, BACK, WEST]) {
    face(B, s, 0, s.len, -5, 6.3, STONE);
    face(B, s, 0, s.len, 6.3, EAVE, RED);
  }
  face(B, NORTH, 7.2, 28, 6.3, 14.8, CREAM, 0.6);
  for (const x of [-6.9, 0, 6.9]) face(B, NORTH, 15.4 + x, 19.8 + x, 7, 13.4, '#2b456b', 0.7);
  for (let i = 0; i < 14; i++) {
    const u = ((i + 0.5) * EAST.len) / 14;
    face(B, EAST, u - 2.6, u + 2.6, 6.8, 14, CREAM, 0.2);
    face(B, EAST, u - 1.9, u + 1.9, 7, 13.4, '#2b456b', 0.4);
  }
  roof(B, false);
  B.box('plain', (X0 + X1) / 2, -3, Z / 2, X1 - X0 + 1, 9.6, Z + 0.6, SHADE);
  sweep(B, BEAM, 0.7, 3.9, 5.5, CREAM);
  for (const [x, z] of COLS) B.box('plain', x, -1.5, z, 0.9, 5.4, 0.9, COLUMN);
}

/* the sides as wall lines, the columns, the railings and the block wall; the gates stay open */
const loop = (P) => P.map(([x, z], i) => [x, z, ...P[(i + 1) % P.length]]);
const lines = (P) => P.slice(1).map((p, i) => [...P[i], ...p]);
export default {
  id: 'dostyk-hotel',
  x: 645.8,
  z: 1223.85,
  yaw: Math.PI + 0.0941,
  from: 1983,
  skins: { w51155764: null, w1467269530: null, w1467269531: null },
  facades: { dhSheet: sheet, dhTile: tile },
  floors: [
    { x0: -7, x1: 7, z0: -0.5, z1: 3.2, h0: 0.75, h1: 0.75 },
    { x0: -5, x1: 5, z0: 3.2, z1: 5.5, h0: 0.75, h1: -0.2 },
  ],
  walls: [
    ...loop(ring(0)),
    [16.5, -27.4, 16.5, -55.5],
    [16.5, -55.5, 2.7, -55.5],
    ...RAILS.flatMap(lines),
    ...[...PCOLS, ...COLS].map(([x, z]) => [x - 0.2, z, x + 0.2, z]),
    // the sides of the landing, so that it is climbed by its steps
    [-7, 0, -7, 3.2],
    [7, 0, 7, 3.2],
    // the terrace's glass on Kunaev
    [-19.9, -48.8, -19.9, -7],
    [33.6, 5, 38, 5],
  ],
  build,
  far,
};
