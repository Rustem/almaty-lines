/* Almaty Central Mosque, Pushkin 16. Plan from OpenStreetMap; heights and the front measured on
   reference/central-mosque/panorama-2013.jpg against that plan (about +-10%), fixed by two published figures: main dome
   36 m, minaret 47 m. The west end follows dome-ceramic-2008.jpg, the roof sphere-2023.jpg. See docs/sights/central-mosque.md.
   Measured on the 2008 photo with its camera worked out from the plan (+-0.7 m): the small west dome, and where the
   first four openings of the south wall stand, how wide they are and where they end.
   The front faces east: local x runs north along it, z out towards the forecourt.
   ESTIMATED, no photo: how many openings the south wall has, their foot and glass, all of the north wall, the drum's lower storey and its
   colour today, the inside of the arcade, how far the terrace runs, all light at night, and the plot before 1999. */
import { part } from '../city.js';
import { YEAR } from '../era.js';

const T = 2, // terrace floor above the ground in front; every height below is counted from it unless said otherwise
  WALL = 10,
  PAR = 11, // underside of the parapet
  TOP = 14,
  ROOF = 13.1,
  ZF = -5.7, // the east wall
  ZB = -58.3, // the west wall
  XS = -19.6,
  XN = 18.9,
  PW = 6.75, // half the portal
  PT = 18.8,
  MIN = [-30.1, 3.5],
  DOME = [-0.1, -43.3],
  APSE = [-0.6, -58.6],
  GILT = YEAR >= 2011, // gilded 2010-11
  TILED = YEAR >= 2006 && !GILT; // patterned ceramic from 2006, plain blue before
const TURRETS = [
  [19.1, -5.8],
  [-19.5, -5.8],
  [-19.7, -58],
  [18.9, -58.5],
];
/* the outline, front wall first, going round so that the outside is on the same hand */
const PLAN = [
  [XS, ZF],
  [XN, ZF],
  [XN, ZB],
  [6.7, ZB],
  [3.5, -64.5],
  [-4.9, -64.5],
  [-7.9, ZB],
  [XS, ZB],
];
/* terrace: the steps lie between two planted corners, wider at the bottom, as on the map */
const TX0 = -34.5,
  TX1 = 26,
  TZ0 = -69,
  TZ1 = 5.4,
  TZ2 = 9.4,
  SX0 = -9.6,
  SX1 = 4.6;
const SLAB = 'mosqueSlab',
  ART = 'mosqueArt',
  WHITE = '#e9e7e1',
  MOULD = '#bdbab3',
  SHADE = '#a5a29b',
  GRANITE = '#503a33',
  STEPS = ['#6a5750', '#776259'],
  METAL = '#3f8cb4',
  GOLD = '#f2f23c',
  BLUE = '#2c78c4';

/* ---------- painted sheets ---------- */
/* 4.4 x 4.8 m of pale marble slabs with open joints, one above another */
function slabs(g, e, W, H) {
  part(g, '#85827c', 70, 0, 0, W, H);
  const tone = ['#d9d7d1', '#d3d1cb', '#dddbd6', '#cfcdc7', '#d6d4cd'];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 4; c++) {
      const x = c * 128,
        y = r * 64,
        k = (r * 7 + c * 3 + ((r * c) % 4)) % 5;
      part(g, tone[k], 150 + k * 3, x + 1.5, y + 1.5, 125, 61);
      g.strokeStyle = 'rgba(120,118,114,.13)'; // veins
      g.beginPath();
      g.moveTo(x + 6, y + 12 + k * 7);
      g.quadraticCurveTo(x + 50, y + 50 - k * 8, x + 120, y + 20 + k * 6);
      g.stroke();
    }
  e.fillStyle = '#4a4032'; // floodlit, estimated
  e.fillRect(0, 0, W, H);
}
const R = {
  win: [4, 4, 100, 300],
  panel: [4, 308, 100, 352],
  band: [110, 4, 174, 260],
  span: [184, 4, 344, 108],
  carve: [184, 116, 224, 372],
  door: [234, 116, 298, 260],
  stain: [310, 116, 350, 190],
  drum: [0, 440, 512, 500],
  dark: [364, 4, 464, 300],
};
function art(g, e, W, H) {
  part(g, '#d6d4cd', 128, 0, 0, W, H);
  const diamond = (q, x, y, a, b, c) => {
    q.fillStyle = c;
    q.beginPath();
    q.moveTo(x, y - b);
    q.lineTo(x + a, y);
    q.lineTo(x, y + b);
    q.lineTo(x - a, y);
    q.fill();
  };
  // window: blue panes in a tan lattice
  part(g, '#8a7d63', 150, 0, 0, 104, 304);
  for (let r = 0; r < 12; r++)
    for (let c = 0; c < 4; c++) {
      const x = 9 + c * 22,
        y = 8 + r * 24.4;
      part(g, (r + c) % 2 ? '#40649c' : '#5279ae', 60, x, y, 19, 21);
      diamond(g, x + 9.5, y + 10.5, 6, 7, '#b4cbe0');
      diamond(g, x + 9.5, y + 10.5, 3.4, 4.2, '#35558a');
      e.fillStyle = (r + c) % 2 ? '#d99a4c' : '#b98a58';
      e.fillRect(x, y, 19, 21);
      diamond(e, x + 9.5, y + 10.5, 6, 7, '#ffe2a8');
    }
  // the deep openings of the long walls: dark glass, thin bars
  part(g, '#1d2126', 60, 360, 0, 108, 304);
  for (let r = 0; r < 10; r++)
    for (let c = 0; c < 3; c++) {
      part(g, (r + c) % 2 ? '#262c33' : '#2c333b', 50, 366 + c * 33, 6 + r * 29.6, 30, 27);
      e.fillStyle = (r * 2 + c) % 3 ? '#a87a44' : '#8c6234';
      e.fillRect(366 + c * 33, 6 + r * 29.6, 30, 27);
    }
  // blue tile: a panel, a long border, a field for the corners of the portal
  const tiles = (x0, y0, x1, y1, s) => {
    part(g, '#849fb0', 140, x0, y0, x1 - x0, y1 - y0);
    g.save();
    g.beginPath();
    g.rect(x0, y0, x1 - x0, y1 - y0);
    g.clip();
    for (let y = y0; y <= y1; y += s)
      for (let x = x0; x <= x1; x += s) {
        diamond(g, x, y, s * 0.46, s * 0.46, '#7692a6');
        diamond(g, x, y, s * 0.27, s * 0.27, '#9db2be');
        diamond(g, x + s / 2, y + s / 2, s * 0.2, s * 0.2, '#6a889f');
      }
    g.restore();
    e.fillStyle = '#1c2a38';
    e.fillRect(x0, y0, x1 - x0, y1 - y0);
  };
  tiles(0, 304, 104, 356, 12);
  tiles(106, 0, 178, 264, 12.8);
  part(g, '#dfe6ea', 150, 113, 0, 3, 264);
  part(g, '#dfe6ea', 150, 168, 0, 3, 264);
  tiles(180, 0, 348, 112, 8);
  // carved marble strip
  part(g, '#cbc8c1', 140, 180, 112, 48, 264);
  part(g, '#98958e', 90, 184, 112, 2, 264);
  part(g, '#98958e', 90, 222, 112, 2, 264);
  for (let i = 0; i < 16; i++) {
    diamond(g, 204, 124 + i * 16, 14, 7.4, '#aeaba4');
    diamond(g, 204, 124 + i * 16, 8, 4.2, '#d9d6cf');
  }
  // carved oak doors under a pale fanlight
  part(g, '#4c2614', 100, 230, 112, 72, 152);
  part(g, '#c9c5bc', 130, 234, 154, 64, 5);
  part(g, '#23282c', 60, 238, 118, 56, 34);
  for (const x of [237, 268])
    for (const [y, h] of [
      [164, 28],
      [197, 28],
      [230, 26],
    ]) {
      part(g, '#6e3a1f', 150, x, y, 27, h);
      diamond(g, x + 13.5, y + h / 2, 9, h * 0.36, '#8a5230');
    }
  e.fillStyle = '#ffc36a';
  e.fillRect(238, 118, 56, 34);
  // coloured glass of the drum
  part(g, '#3a3630', 80, 306, 112, 48, 82);
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 3; c++) {
      g.fillStyle = ['#6fa6c4', '#c98f4a', '#86b3a8', '#4d7fae'][(r * 2 + c) % 4];
      g.fillRect(311 + c * 13, 117 + r * 12.4, 11, 10.6);
      e.fillStyle = ['#8fc4e0', '#ffb45a', '#ffe0a0'][(r + c) % 3];
      e.fillRect(311 + c * 13, 117 + r * 12.4, 11, 10.6);
    }
  // the drum's band: a plain ornament where the photo shows lettering we cannot read
  part(g, '#cdbb98', 128, 0, 436, W, 68);
  part(g, '#a8946c', 100, 0, 444, W, 3);
  part(g, '#a8946c', 100, 0, 492, W, 3);
  for (let i = 0; i < 32; i++) {
    diamond(g, 8 + i * 16, 468, 7, 16, '#e4dac2');
    diamond(g, 8 + i * 16, 468, 3.4, 8, '#b7a27a');
  }
  e.fillStyle = '#4a3a20';
  e.fillRect(0, 436, W, 68);
}

/* ---------- drawing on an upright plane ---------- */
/* a plane through (ox, oz) running along u and facing n */
const plane = (ox, oz, ux, uz) => ({ ox, oz, ux, uz, nx: -uz, nz: ux });
const at = (F, s, y, d = 0) => {
  if (F.R) {
    const a = F.a + s / F.R;
    return [F.x + Math.sin(a) * (F.R + d), y + T, F.z + Math.cos(a) * (F.R + d)];
  }
  return [F.ox + F.ux * s + F.nx * d, y + T, F.oz + F.uz * s + F.nz * d];
};
/* the same drawn round an upright cylinder, s measured along the curve from bearing a */
const curved = (x, z, R, a) => ({ ...plane(x, z, Math.cos(a), -Math.sin(a)), x, z, R, a });
const suv = (s, y) => [s / 4.4, y / 4.8];
const rect = (r, a, b) => [(r[0] + (r[2] - r[0]) * a) / 512, 1 - (r[3] - (r[3] - r[1]) * b) / 512];
/* four points [s, y] on the plane, d in front of it; region: part of the painted sheet, over box [s0, y0, s1, y1] */
function face(B, F, mat, pts, d, color = '#fff', region, box) {
  const uv = pts.flatMap(([s, y]) =>
    region ? rect(region, (s - box[0]) / (box[2] - box[0]), (y - box[1]) / (box[3] - box[1])) : suv(s, y),
  );
  B.quad(mat, ...pts.map(([s, y]) => at(F, s, y, d)), [F.nx, 0, F.nz], color, uv);
}
const strip = (B, F, mat, s0, s1, y0, y1, d, color, region, box) =>
  face(B, F, mat, [[s0, y0], [s1, y0], [s1, y1], [s0, y1]], d, color, region, box); // prettier-ignore
/* a bar standing out of the plane from d0 to d1 */
function bar(B, F, mat, s0, s1, y0, y1, d0, d1, color) {
  strip(B, F, mat, s0, s1, y0, y1, d1, color);
  const q = (a, b, c, e, n) => B.quad(mat, a, b, c, e, n, color);
  for (const [y, n] of [
    [y0, -1],
    [y1, 1],
  ])
    q(at(F, s0, y, d0), at(F, s1, y, d0), at(F, s1, y, d1), at(F, s0, y, d1), [0, n, 0]);
  for (const [s, n] of [
    [s0, -1],
    [s1, 1],
  ])
    q(at(F, s, y0, d0), at(F, s, y1, d0), at(F, s, y1, d1), at(F, s, y0, d1), [F.ux * n, 0, F.uz * n]);
}
/* half of a keel arch from the springing (1, 0) to the point (0, 1) */
const KEEL = [
    [1, 0],
    [0.98, 0.2],
    [0.91, 0.4],
    [0.76, 0.6],
    [0.52, 0.79],
    [0.26, 0.92],
    [0, 1],
  ],
  KEEL3 = [
    [1, 0],
    [0.86, 0.45],
    [0.5, 0.78],
    [0, 1],
  ],
  // the portal: round shoulders, then almost straight up to a sharp point
  ARCH = [
    [1, 0],
    [0.985, 0.13],
    [0.93, 0.26],
    [0.82, 0.39],
    [0.62, 0.55],
    [0.31, 0.775],
    [0, 1],
  ],
  ARCH3 = [
    [1, 0],
    [0.93, 0.26],
    [0.62, 0.55],
    [0, 1],
  ],
  // the long walls: two plain arcs meeting in a sharp point
  LANCET = [0, 1, 2, 3, 4].map((i) => {
    const t = (i / 4) * Math.acos(0.93 / 1.93);
    return [Math.max(0, 1.93 * Math.cos(t) - 0.93), (1.93 * Math.sin(t)) / Math.sqrt(2.86)];
  });
/* openings: c middle, w width, y sill, sp where the arch begins, top its point */
const arc = (o, k = KEEL) => k.map(([a, b]) => [(a * o.w) / 2, o.sp + (o.top - o.sp) * b]);
/* a wall with pointed openings cut into it */
function wall(B, F, s0, s1, y0, y1, holes = [], d = 0, mat = SLAB, color = '#fff', k = KEEL) {
  let s = s0;
  for (const o of holes) {
    const a = o.c - o.w / 2,
      b = o.c + o.w / 2,
      p = arc(o, k);
    if (a > s) strip(B, F, mat, s, a, y0, y1, d, color);
    if (o.y > y0) strip(B, F, mat, a, b, y0, o.y, d, color);
    for (let i = 0; i < p.length - 1; i++)
      for (const e of [-1, 1])
        face(
          B,
          F,
          mat,
          [
            [o.c + e * p[i][0], p[i][1]],
            [o.c + e * p[i + 1][0], p[i + 1][1]],
            [o.c + e * p[i + 1][0], y1],
            [o.c + e * p[i][0], y1],
          ],
          d,
          color,
        );
    s = b;
  }
  if (s1 > s) strip(B, F, mat, s, s1, y0, y1, d, color);
}
/* the thickness of the wall inside an opening */
function reveal(B, F, o, d0, d1, color, k = KEEL) {
  const p = arc(o, k),
    line = [[-o.w / 2, o.y], ...p.map(([a, y]) => [-a, y]), ...p.slice(0, -1).reverse(), [o.w / 2, o.y]];
  const my = (o.y + o.top) / 2;
  const seg = (a, b) => {
    const cs = -(a[0] + b[0]) / 2,
      cy = my - (a[1] + b[1]) / 2,
      vertical = Math.abs(a[0] - b[0]) < 1e-6;
    B.quad(
      'plain',
      at(F, o.c + a[0], a[1], d1),
      at(F, o.c + b[0], b[1], d1),
      at(F, o.c + b[0], b[1], d0),
      at(F, o.c + a[0], a[1], d0),
      vertical ? [F.ux * cs, 0, F.uz * cs] : [F.ux * cs * 0.2, cy, F.uz * cs * 0.2],
      color,
    );
  };
  for (let i = 0; i < line.length - 1; i++) seg(line[i], line[i + 1]);
  seg(line[line.length - 1], line[0]);
}
/* what fills an opening */
function fill(B, F, o, d, mat, color, region, k = KEEL) {
  const p = arc(o, k),
    box = [o.c - o.w / 2, o.y, o.c + o.w / 2, o.top];
  strip(B, F, mat, box[0], box[2], o.y, o.sp, d, color, region, box);
  for (let i = 0; i < p.length - 1; i++)
    face(
      B,
      F,
      mat,
      [
        [o.c - p[i][0], p[i][1]],
        [o.c + p[i][0], p[i][1]],
        [o.c + p[i + 1][0], p[i + 1][1]],
        [o.c - p[i + 1][0], p[i + 1][1]],
      ],
      d,
      color,
      region,
      box,
    );
}

/* ---------- round things ---------- */
/* a turned piece, each part of the profile with its own flat light, so that mouldings stay sharp */
function turned(B, mat, x, z, prof, seg, color) {
  for (let j = 0; j < prof.length - 1; j++) {
    const [r0, y0] = prof[j],
      [r1, y1] = prof[j + 1];
    B.lathe(mat, x, z, [[r0, y0 + T], [r1, y1 + T + 1e-4]], seg, prof[j][2] || color); // prettier-ignore
    if (mat === SLAB) {
      // whole slabs round the shaft, courses level with the walls
      const u = B.buf(mat).u,
        n = Math.max(1, Math.round((Math.max(r0, r1) * 2 * Math.PI) / 1.1)) / 4;
      for (let i = 0, o = u.length - 4 * (seg + 1); i <= seg; i++) {
        u[o + i * 2] = u[o + (seg + 1 + i) * 2] = (i / seg) * n;
        u[o + i * 2 + 1] = y0 / 4.8;
        u[o + (seg + 1 + i) * 2 + 1] = y1 / 4.8;
      }
    }
  }
}
/* smooth domes */
const dome = (B, mat, x, z, y, r, h, shape, seg, color, tint) =>
  B.lathe(mat, x, z, shape.map(([a, b]) => [a * r, T + y + b * h]), seg, color, tint); // prettier-ignore
const BIG = [
    [0.965, 0],
    [0.995, 0.09],
    [1, 0.18],
    [0.985, 0.3],
    [0.945, 0.43],
    [0.875, 0.56],
    [0.77, 0.69],
    [0.63, 0.805],
    [0.46, 0.895],
    [0.28, 0.955],
    [0.12, 0.985],
    [0.001, 1],
  ],
  CAP = [
    [1, 0],
    [1, 0.18],
    [0.93, 0.42],
    [0.78, 0.65],
    [0.52, 0.85],
    [0.22, 0.96],
    [0.001, 1],
  ],
  // the small west dome: full at the foot, then nearly straight sides up to a point
  ONION = [
    [1, 0],
    [1.01, 0.1],
    [0.99, 0.21],
    [0.94, 0.33],
    [0.855, 0.45],
    [0.725, 0.575],
    [0.53, 0.715],
    [0.28, 0.855],
    [0.001, 1],
  ];
/* a stack of two rings: the gallery of a turret or the minaret; r the shaft, q the widest ring */
function gallery(B, x, z, y, h, r, q, seg) {
  const w = q - r;
  turned(
    B,
    'plain',
    x,
    z,
    [
      [r, y, SHADE],
      [r + w * 0.55, y + h * 0.2, WHITE],
      [r + w * 0.6, y + h * 0.4, MOULD],
      [r + w * 0.4, y + h * 0.42, SHADE],
      [q, y + h * 0.66, WHITE],
      [q, y + h, MOULD],
      [q - 0.22, y + h, SHADE],
      [q - 0.22, y + h * 0.8, MOULD],
      [r * 0.6, y + h * 0.8],
    ],
    seg,
    WHITE,
  );
}
/* eight thin piers with pointed openings between, open to the sky, and the cap above */
function lantern(B, x, z, r, y0, y1, q, capY, capR, capH, seg) {
  const half = r * Math.tan(Math.PI / 8);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + Math.PI / 8,
      s = Math.sin(a),
      c = Math.cos(a),
      F = plane(x + s * r, z + c * r, c, -s),
      G = plane(x + s * (r - 0.26), z + c * (r - 0.26), -c, s),
      o = { c: 0, w: half * 1.12, y: y0 + (y1 - y0) * 0.16, sp: y0 + (y1 - y0) * 0.66, top: y0 + (y1 - y0) * 0.88 };
    wall(B, F, -half, half, y0, y1, [o], 0, 'plain', WHITE, KEEL3);
    wall(B, G, -half * 0.86, half * 0.86, y0, y1, [o], 0, 'plain', SHADE, KEEL3);
    reveal(B, F, o, 0, -0.26, MOULD, KEEL3);
  }
  const h = capY - y1;
  turned(
    B,
    'plain',
    x,
    z,
    [
      [0.01, y1 - 0.05, SHADE],
      [r, y1 - 0.04, SHADE],
      [r + (q - r) * 0.6, y1 + h * 0.34, MOULD],
      [r + (q - r) * 0.55, y1 + h * 0.42, SHADE],
      [q, y1 + h * 0.62, WHITE],
      [q, y1 + h, WHITE],
      [capR * 0.9, y1 + h + 0.12],
    ],
    seg,
    WHITE,
  );
  dome(B, GILT ? 'gold' : 'plain', x, z, capY, capR, capH, CAP, seg, GILT ? GOLD : BLUE);
}
/* a spike with two balls and, on the big dome, a crescent seen from the front */
function finial(B, x, z, y, h, crescent) {
  B.lathe(
    'gold',
    x,
    z,
    [
      [h * 0.05, y - 0.15],
      [h * 0.03, y + h * 0.1],
      [h * 0.085, y + h * 0.2],
      [h * 0.03, y + h * 0.3],
      [h * 0.06, y + h * 0.42],
      [h * 0.018, y + h * 0.5],
      [h * 0.012, y + h * (crescent ? 0.64 : 1)],
    ].map(([r, v]) => [r, v + T]),
    8,
    GOLD,
  );
  if (!crescent) return;
  const r = h * 0.2,
    cy = y + h * 0.82,
    F = plane(x, z, 1, 0),
    G = plane(x, z, -1, 0),
    N = 14;
  // open at the top: thick at the bottom, two points above
  const p = (i, inner) => {
    const a = Math.PI * (0.5 + (0.16 + (i / N) * 1.68) * 1),
      t = Math.sin((i / N) * Math.PI) * 0.34;
    const q = inner ? r * (1 - t) : r;
    return [Math.cos(a) * q, cy + Math.sin(a) * q + (inner ? r * 0.04 : 0)];
  };
  for (let i = 0; i < N; i++) {
    const m = [p(i, 0), p(i + 1, 0), p(i + 1, 1), p(i, 1)];
    face(B, F, 'gold', m, 0.05, GOLD);
    face(B, G, 'gold', m.map(([s, v]) => [-s, v]), 0.05, GOLD); // prettier-ignore
  }
}

/* ---------- the building ---------- */
/* the outline moved outwards by d */
function grown(d) {
  const n = PLAN.length,
    N = PLAN.map((a, i) => {
      const b = PLAN[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
  return PLAN.map((p, i) => {
    const a = N[(i + n - 1) % n],
      b = N[i],
      k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}
const edges = (P, f) =>
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    f(plane(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l), l, i);
  });
function band(B, d, y0, y1, mat, color) {
  edges(grown(d), (F, l) => strip(B, F, mat, 0, l, y0, y1, 0, color));
}
function shelf(B, d0, d1, y, up, color) {
  const P = grown(d0),
    Q = grown(d1);
  P.forEach((a, i) => {
    const j = (i + 1) % P.length,
      v = (p) => [p[0], y + T, p[1]];
    B.quad('plain', v(a), v(P[j]), v(Q[j]), v(Q[i]), [0, up, 0], color);
  });
}
const WIN = { w: 1.9, y: 2, sp: 6.1, top: 7.4 };
/* one tall lattice window in its shallow frame, with the blue panel under it; the hole itself is cut by wall() */
function lattice(B, F, o, frame) {
  reveal(B, F, o, 0, -0.32, MOULD);
  fill(B, F, o, -0.32, ART, '#fff', R.win);
  const w = o.w / 2 + 0.38;
  for (const e of [-1, 1]) bar(B, F, 'plain', o.c + e * w - 0.07, o.c + e * w + 0.07, 0.3, frame, 0, 0.09, MOULD);
  bar(B, F, 'plain', o.c - w - 0.07, o.c + w + 0.07, frame, frame + 0.14, 0, 0.09, SHADE);
  const a = o.c - o.w / 2,
    b = o.c + o.w / 2;
  bar(B, F, 'plain', a - 0.1, b + 0.1, o.y - 0.24, o.y, 0, 0.14, WHITE);
  strip(B, F, ART, a, b, 0.55, 1.6, 0.03, '#fff', R.panel, [a, 0.55, b, 1.6]);
}
/* the long walls: pointed openings in deep stepped reveals. The 2008 photo shows the first four, about 5.8 m apart, the
   first half hidden by the turret; carried on at that step they end evenly at eight (the total is estimated) */
const BAYS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 5.8 + i * 5.857),
  DEEP = { w: 3.2, y: 1.2, sp: 5.1, top: 7.8 },
  STEP = 0.27;
function recess(B, F, o) {
  let a = o;
  for (let i = 0; i < 3; i++) {
    const b = { ...a, w: a.w - STEP * 2, top: a.top - STEP * 1.75 },
      d = -0.36 * i,
      d1 = d - 0.36,
      p = arc(a, LANCET),
      q = arc(b, LANCET);
    reveal(B, F, a, d, d1, i % 2 ? SHADE : MOULD, LANCET);
    for (const e of [-1, 1]) {
      const f = (m) => [o.c + e * m[0], m[1]];
      face(B, F, 'plain', [[o.c + (e * a.w) / 2, o.y], [o.c + (e * b.w) / 2, o.y], f(q[0]), f(p[0])], d1, '#cfccc5'); // prettier-ignore
      for (let j = 0; j < p.length - 1; j++) face(B, F, 'plain', [f(p[j]), f(q[j]), f(q[j + 1]), f(p[j + 1])], d1, '#cfccc5'); // prettier-ignore
    }
    a = b;
  }
  reveal(B, F, a, -1.08, -1.3, SHADE, LANCET);
  fill(B, F, a, -1.3, ART, '#fff', R.dark, LANCET);
  bar(B, F, 'plain', o.c - o.w / 2 - 0.12, o.c + o.w / 2 + 0.12, o.y - 0.24, o.y, 0, 0.14, WHITE);
}
const HOLES = {
  0: [-14.1, -10.3, 10.3, 14.1].map((x) => ({ ...WIN, c: x - XS })),
  1: BAYS.map((c) => ({ ...DEEP, c })),
  2: [4.4, 8.1].map((c) => ({ ...WIN, c })),
  6: [3.5, 7.2].map((c) => ({ ...WIN, c })),
  7: BAYS.map((c) => ({ ...DEEP, c: 52.6 - c })).reverse(),
};
function body(B) {
  edges(PLAN, (F, l, i) => {
    const h = HOLES[i] || [];
    const long = i === 1 || i === 7;
    wall(B, F, 0, l, -0.2, WALL + 0.1, h, 0, SLAB, '#fff', long ? LANCET : KEEL);
    for (const o of h) long ? recess(B, F, o) : lattice(B, F, o, 8.25);
    if (i > 2 && i < 6) {
      // blank panels round the mihrab
      const m = i === 4 ? 2 : 1,
        w = l / m;
      for (let k = 0; k < m; k++) {
        const a = k * w + 0.7,
          b = (k + 1) * w - 0.7;
        for (const s of [a, b]) bar(B, F, 'plain', s - 0.08, s + 0.08, 0.6, 7.8, 0, 0.09, MOULD);
        for (const y of [0.6, 7.7]) bar(B, F, 'plain', a - 0.08, b + 0.08, y, y + 0.16, 0, 0.09, SHADE);
      }
    }
  });
  // plinth, lower moulding, the undercut cornice and the deep parapet
  band(B, 0.12, -0.2, 0.4, 'plain', MOULD);
  shelf(B, 0, 0.12, 0.4, 1, WHITE);
  band(B, 0.16, 8.5, 8.85, 'plain', WHITE);
  shelf(B, 0, 0.16, 8.5, -1, SHADE);
  shelf(B, 0, 0.16, 8.85, 1, WHITE);
  band(B, 0.2, WALL, WALL + 0.45, 'plain', MOULD);
  shelf(B, 0, 0.2, WALL, -1, SHADE);
  band(B, 0.38, WALL + 0.45, PAR, 'plain', SHADE);
  shelf(B, 0.2, 0.38, WALL + 0.45, -1, SHADE);
  band(B, 0.62, PAR, TOP, SLAB, '#fff');
  shelf(B, 0.38, 0.62, PAR, -1, SHADE);
  shelf(B, 0, 0.62, TOP, 1, WHITE);
  edges(PLAN, (F, l) => {
    const G = plane(F.ox + F.ux * l, F.oz + F.uz * l, -F.ux, -F.uz);
    strip(B, G, 'plain', 0, l, ROOF, TOP, 0, WHITE);
  });
  // the blue metal roof, falling a little from the middle line
  const top = (a, b, c, d, n) =>
    B.quad('roof', a, b, c, d, n, METAL, [a, b, c, d].flatMap((p) => [p[2] / 4, p[0] / 4])); // prettier-ignore
  const Y = ROOF + T;
  for (const [x, n] of [
    [XS, -1],
    [XN, 1],
  ])
    top([x, Y, ZF], [x, Y, ZB], [-0.3, Y + 0.8, ZB], [-0.3, Y + 0.8, ZF], [n * 0.05, 1, 0]);
  top([-7.9, Y, ZB], [6.7, Y, ZB], [3.5, Y, -64.5], [-4.9, Y, -64.5], [0, 1, 0]);
  B.quad('plain', [XS, Y, ZB], [XN, Y, ZB], [-0.3, Y + 0.8, ZB], [-0.3, Y + 0.8, ZB], [0, 0, -1], WHITE);
}
/* four dark tents of glass over the hall */
function skylights(B) {
  for (let i = 0; i < 4; i++) {
    const a = -8.2 - i * 5.75,
      b = a - 5.55,
      m = (a + b) / 2,
      y0 = T + ROOF,
      y1 = T + 14.6,
      y2 = T + 17.6,
      X = 3.7;
    B.box('plain', 0, y0, m, X * 2 + 0.3, y1 - y0, a - b, '#8f9294', 'b');
    const q = (p, r, s, t, n, c) => B.quad('plain', p, r, s, t, n, c);
    q([-X, y1, a], [X, y1, a], [1, y2, m], [-1, y2, m], [0, 0.6, 1], '#4d5256');
    q([-X, y1, b], [X, y1, b], [1, y2, m], [-1, y2, m], [0, 0.6, -1], '#4d5256');
    q([-X, y1, a], [-X, y1, b], [-1, y2, m], [-1, y2, m], [-1, 0.6, 0], '#5a6065');
    q([X, y1, a], [X, y1, b], [1, y2, m], [1, y2, m], [1, 0.6, 0], '#5a6065');
  }
}
function domes(B) {
  const [x, z] = DOME;
  // an eight-sided storey with coloured windows, then the round drum with its band
  const r = 10.4,
    half = r * Math.tan(Math.PI / 8);
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4,
      F = plane(x + Math.sin(a) * r, z + Math.cos(a) * r, Math.cos(a), -Math.sin(a)),
      h = [-2.6, 0, 2.6].map((c) => ({ c, w: 1.3, y: 15.3, sp: 17.1, top: 17.9 }));
    wall(B, F, -half, half, ROOF, 19, h, 0, SLAB, '#fff', KEEL3);
    for (const o of h) {
      reveal(B, F, o, 0, -0.25, MOULD, KEEL3);
      fill(B, F, o, -0.25, ART, '#fff', R.stain, KEEL3);
    }
    bar(B, F, 'plain', -half - 0.1, half + 0.1, 18.7, 19.1, 0, 0.25, WHITE);
    const c = [x, 19.4 + T, z];
    B.quad('plain', at(F, -half, 19.1, 0.1), at(F, half, 19.1, 0.1), c, c, [0, 1, 0], MOULD);
  }
  turned(B, 'plain', x, z, [[9.35, 19, '#c8b793'], [9.35, 22.6]], 40, '#c8b793'); // prettier-ignore
  const n0 = B.buf(ART).u.length;
  B.lathe(ART, x, z, [[9.4, 22.6 + T], [9.4, 25.2 + T]], 40, '#fff'); // prettier-ignore
  const u = B.buf(ART).u;
  for (let i = n0; i < u.length; i += 2) {
    u[i] *= 2;
    u[i + 1] = 1 - (u[i + 1] < 0.5 ? R.drum[3] : R.drum[1]) / 512;
  }
  const lip = GILT ? '#c9a45a' : TILED ? '#5d8f92' : BLUE;
  turned(B, 'plain', x, z, [[9.4, 25.15], [9.95, 25.55], [9.95, 25.8], [9.5, 25.95]], 40, lip); // prettier-ignore
  if (GILT) dome(B, 'gold', x, z, 25.85, 9.85, 10.3, BIG, 44, GOLD);
  else
    dome(B, 'plain', x, z, 25.85, 9.85, 10.3, BIG, 44, BLUE, TILED ? (i, j) => ['#5e9a9c', '#7fb3ad', '#4c8590'][(i + j) % 3] : null); // prettier-ignore
  finial(B, x, z, 36.05, 4, true);

  // the small dome over the mihrab
  const [mx, mz] = APSE;
  smallDrum(B, mx, mz);
  dome(B, GILT ? 'gold' : 'plain', mx, mz, RIM, 3.31, 5.1, ONION, 28, GILT ? GOLD : BLUE);
  finial(B, mx, mz, RIM + 5, 1.1);
}
/* a tall round drum of the same slabs with eight arched windows; the dome goes straight up from it */
const RIM = 18.9;
function smallDrum(B, x, z) {
  const Q = 3.25,
    w = 1.2,
    pitch = (Q * Math.PI) / 4,
    b = B.buf(SLAB),
    from = b.p.length;
  for (let k = 0; k < 8; k++) {
    const F = curved(x, z, Q, (k * Math.PI) / 4),
      o = { c: 0, w, y: 15.7, sp: 17.05, top: 17.7 },
      n = 3,
      d = (pitch - w) / n;
    wall(B, F, -w / 2, w / 2, ROOF, RIM, [o]);
    for (let i = 0; i < n; i++) strip(B, F, SLAB, w / 2 + i * d, w / 2 + (i + 1) * d, ROOF, RIM, 0, '#fff');
    reveal(B, F, o, 0, -0.3, SHADE);
    fill(B, F, o, -0.3, 'plain', '#7d8184');
    bar(B, F, 'plain', -w / 2, w / 2, 16.75, 16.83, -0.3, -0.24, WHITE);
  }
  // light it as one round wall, not as flat pieces
  const [X, Z, c, s] = B.tf || [0, 0, 1, 0],
    cx = X + x * c + z * s,
    cz = Z - x * s + z * c;
  for (let i = from; i < b.p.length; i += 3) {
    const nx = b.p[i] - cx,
      nz = b.p[i + 2] - cz,
      l = Math.hypot(nx, nz);
    b.n[i] = nx / l;
    b.n[i + 1] = 0;
    b.n[i + 2] = nz / l;
  }
}
function turret(B, x, z) {
  turned(B, SLAB, x, z, [[2.05, -0.2], [2.05, WALL + 0.1]], 20, '#fff'); // prettier-ignore
  turned(B, 'plain', x, z, [[2.2, -0.2], [2.2, 0.4], [2, 0.42]], 20, MOULD); // prettier-ignore
  turned(B, 'plain', x, z, [[2.05, 8.45, SHADE], [2.24, 8.5], [2.24, 8.85], [2.05, 8.9]], 20, WHITE); // prettier-ignore
  turned(
    B,
    'plain',
    x,
    z,
    [
      [2.05, WALL - 0.1, SHADE],
      [2.3, WALL, MOULD],
      [2.34, WALL + 0.45, SHADE],
      [2.55, WALL + 0.5, SHADE],
      [2.75, PAR],
    ],
    20,
    SHADE,
  );
  // the squared collar with cut corners, level with the parapet
  const w = 2.72,
    c = 1.15,
    P = [[-c, w], [c, w], [w, c], [w, -c], [c, -w], [-c, -w], [-w, -c], [-w, c]]; // prettier-ignore
  edges(
    P.map(([a, b]) => [x + a, z + b]),
    (F, l) => {
      strip(B, F, SLAB, 0, l, PAR, TOP + 0.02, 0, '#fff');
      for (const [y, n, col] of [
        [PAR, -1, SHADE],
        [TOP + 0.02, 1, WHITE],
      ])
        B.quad('plain', at(F, 0, y), at(F, l, y), [x, y + T, z], [x, y + T, z], [0, n, 0], col);
    },
  );
  turned(B, SLAB, x, z, [[1.68, TOP], [1.62, 17.5]], 18, '#fff'); // prettier-ignore
  gallery(B, x, z, 17.3, 2.7, 1.62, 2.45, 20);
  lantern(B, x, z, 1.5, 19.4, 22.9, 2.18, 24.7, 1.72, 1.85, 20);
  finial(B, x, z, 26.5, 0.9);
}
function minaret(B) {
  const [x, z] = MIN;
  B.cyl('plain', x, T - 3, z, 3.25, 3.25, GRANITE, 24, 3.15);
  turned(B, 'plain', x, z, [[2.95, 0.2], [2.95, 0.7], [2.6, 0.75]], 24, WHITE); // prettier-ignore
  turned(B, SLAB, x, z, [[2.62, 0.2], [2.55, 11.7]], 24, '#fff'); // prettier-ignore
  gallery(B, x, z, 11.5, 2.6, 2.55, 3.45, 24);
  turned(B, SLAB, x, z, [[2.5, 13.4], [2.45, 24.8]], 24, '#fff'); // prettier-ignore
  gallery(B, x, z, 24.6, 2.5, 2.45, 3.35, 24);
  turned(B, SLAB, x, z, [[2.4, 26.4], [2.35, 34.4]], 24, '#fff'); // prettier-ignore
  gallery(B, x, z, 34.2, 2.5, 2.35, 3.25, 24);
  lantern(B, x, z, 2.05, 36, 42.2, 3, 44.6, 2.25, 2.4, 24);
  finial(B, x, z, 46.9, 1.5);
}

/* the portal: marble frame, blue tile border, white fillet, tiled corners and the pointed niche */
const NR = 2.6; // half the niche
function portal(B) {
  const F = plane(0, 0, 1, 0),
    D = -0.6, // the tilework lies this far back
    I = 5.5,
    IT = 16.3,
    J = 4.15,
    JT = 14.6,
    K = 3.7,
    KT = 14.15,
    SP = 9.6;
  for (const e of [-1, 1]) {
    const s = (a, b) => (e < 0 ? [-b, -a] : [a, b]);
    strip(B, F, SLAB, ...s(I, PW), -0.2, PT, 0, '#fff');
    bar(B, F, 'plain', ...s(I, I + 0.18), 0, IT + 0.18, -0.1, 0.08, WHITE);
    // the carved strip in the frame, in lengths of 4.5 m
    for (let y = 0.5; y < 17; y += 4.4) {
      const h = Math.min(y + 4.4, 17.85),
        [a, b] = s(5.95, 6.55);
      strip(B, F, ART, a, b, y, h, 0.03, '#fff', R.carve, [a, y, b, y + 4.4]);
      if (h === 17.85) break;
    }
    B.quad(
      'plain',
      at(F, e * I, -0.2),
      at(F, e * I, IT),
      at(F, e * I, IT, D),
      at(F, e * I, -0.2, D),
      [-e, 0, 0],
      MOULD,
    );
    for (let y = 0; y < IT; y += 5.3) {
      const h = Math.min(y + 5.3, IT),
        [a, b] = s(J, I);
      strip(B, F, ART, a, b, y, h, D, '#fff', R.band, [a, y, b, y + 5.3]);
    }
    bar(B, F, 'plain', ...s(K, J), 0, JT, D, D + 0.24, WHITE);
    strip(B, F, 'plain', ...s(NR, K), -0.1, SP, D, '#d3d0c9');
    // engaged column with its capital
    const x = e * 3.12;
    turned(B, 'plain', x, D, [[0.52, 0], [0.52, 0.5, MOULD], [0.4, 0.6], [0.37, 8.5, SHADE], [0.44, 8.6], [0.44, 8.75, MOULD], [0.38, 8.8], [0.58, 9.35]], 12, WHITE); // prettier-ignore
    bar(B, F, 'plain', x - 0.6, x + 0.6, 9.3, SP + 0.1, D, D + 0.62, WHITE);
  }
  // across the top
  strip(B, F, SLAB, -I, I, IT, PT, 0, '#fff');
  bar(B, F, 'plain', -I, I, IT, IT + 0.18, -0.1, 0.08, WHITE);
  for (let i = 0; i < 3; i++) {
    // the carved strip lying on its side
    const a = -6.55 + (i * 13.1) / 3,
      b = a + 13.1 / 3,
      q = [rect(R.carve, 0, 0), rect(R.carve, 0, 1), rect(R.carve, 1, 1), rect(R.carve, 1, 0)].flat();
    B.quad(ART, at(F, a, 17.85, 0.03), at(F, b, 17.85, 0.03), at(F, b, 17.25, 0.03), at(F, a, 17.25, 0.03), [0, 0, 1], '#fff', q); // prettier-ignore
  }
  B.quad('plain', at(F, -I, IT), at(F, I, IT), at(F, I, IT, D), at(F, -I, IT, D), [0, -1, 0], SHADE);
  for (let i = 0; i < 2; i++) {
    const a = -I + i * I,
      q = [rect(R.band, 0, 0), rect(R.band, 0, 1), rect(R.band, 1, 1), rect(R.band, 1, 0)].flat();
    B.quad(ART, at(F, a, JT, D), at(F, a + I, JT, D), at(F, a + I, IT, D), at(F, a, IT, D), [0, 0, 1], '#fff', q);
  }
  bar(B, F, 'plain', -J, J, KT, JT, D, D + 0.24, WHITE);
  // tiled corners round the arch, then the arch itself
  const outer = arc({ w: 6.9, sp: SP, top: 13.75 }, ARCH),
    inner = arc({ w: NR * 2, sp: SP, top: 12.75 }, ARCH),
    box = [-K, SP, K, KT];
  for (const e of [-1, 1]) {
    face(B, F, ART, [[e * 3.45, SP], [e * K, SP], [e * K, KT], [e * 3.45, KT]], D, '#fff', R.span, box); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const a = outer[i],
        b = outer[i + 1],
        c = inner[i],
        d = inner[i + 1];
      face(B, F, ART, [[e * a[0], a[1]], [e * b[0], b[1]], [e * b[0], KT], [e * a[0], KT]], D, '#fff', R.span, box); // prettier-ignore
      face(B, F, 'plain', [[e * a[0], a[1]], [e * b[0], b[1]], [e * d[0], d[1]], [e * c[0], c[1]]], D + 0.2, WHITE); // prettier-ignore
      B.quad('plain', at(F, e * a[0], a[1], D), at(F, e * b[0], b[1], D), at(F, e * b[0], b[1], D + 0.2), at(F, e * a[0], a[1], D + 0.2), [e, 1, 0], WHITE); // prettier-ignore
      B.quad('plain', at(F, e * c[0], c[1], D), at(F, e * d[0], d[1], D), at(F, e * d[0], d[1], D + 0.2), at(F, e * c[0], c[1], D + 0.2), [-e, -1, 0], MOULD); // prettier-ignore
    }
  }
  // the round niche with its half dome
  const N = 12,
    ring = (r, y, i) => {
      const a = (Math.PI * i) / N;
      return [Math.cos(a) * r, y + T, D - Math.sin(a) * r];
    };
  const rows = [[NR, -0.1], [NR, 8.7], [NR - 0.14, 8.75], [NR - 0.14, 9.1], [NR, 9.15], ...inner]; // prettier-ignore
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < N; i++) {
      const [r0, y0] = rows[j],
        [r1, y1] = rows[j + 1],
        a = (Math.PI * (i + 0.5)) / N,
        k = (Math.PI * NR) / N / 4.4;
      B.quad(
        j ? 'plain' : SLAB,
        ring(r0, y0, i),
        ring(r0, y0, i + 1),
        ring(r1, y1, i + 1),
        ring(r1, y1, i),
        [-Math.cos(a), j > 4 ? -0.6 : 0, Math.sin(a)],
        j ? ['#e4e1d9', '#dcd9d1'][j % 2] : '#fff',
        [i * k, y0 / 4.8, (i + 1) * k, y0 / 4.8, (i + 1) * k, y1 / 4.8, i * k, y1 / 4.8],
      );
    }
  // the carved door in a marble arch at the back of it
  const dr = plane(0, -2.72, 1, 0),
    o = { c: 0, w: 1.9, y: 0.1, sp: 3.2, top: 4.2 };
  wall(B, dr, -1.4, 1.4, 0, 4.7, [o], 0, 'plain', WHITE);
  reveal(B, dr, o, 0, -0.16, MOULD);
  fill(B, dr, o, -0.16, ART, '#fff', R.door);
  B.quad(
    'plain',
    at(dr, -1.4, 4.7),
    at(dr, 1.4, 4.7),
    at(dr, 1.2, 4.7, -0.4),
    at(dr, -1.2, 4.7, -0.4),
    [0, 1, 0],
    WHITE,
  );
  // the block behind: a tall slab in front, a lower part with its own blue roof reaching back to the wall
  const Z1 = -3.4,
    LOW = 15.2;
  for (const e of [-1, 1]) {
    const S = e > 0 ? plane(PW, 0, 0, -1) : plane(-PW, ZF, 0, 1),
      f = (a, b) => (e > 0 ? [a, b] : [-ZF - b, -ZF - a]);
    strip(B, S, SLAB, ...f(0, -Z1), -0.2, PT, 0, '#fff');
    strip(B, S, SLAB, ...f(-Z1, -ZF + 0.4), -0.2, LOW, 0, '#fff');
    // three slits one above another
    for (const y of [0.9, 4.5, 8.1]) {
      const [a, b] = f(4.55, 4.85);
      strip(B, S, 'plain', a, b, y, y + 1.4, 0.03, '#2a2a2c');
      bar(B, S, 'plain', a - 0.1, b + 0.1, y - 0.12, y, 0, 0.08, MOULD);
    }
  }
  const y = T + PT,
    v = (x, h, z) => [x, h, z];
  B.quad('plain', v(-PW, y, 0), v(PW, y, 0), v(PW, y, Z1), v(-PW, y, Z1), [0, 1, 0], WHITE);
  const back = plane(PW, Z1, -1, 0);
  strip(B, back, SLAB, 0, PW * 2, LOW - 0.6, PT, 0, '#fff');
  const l = T + LOW;
  B.box('plain', 0, l - 0.5, ZF - 0.55, PW * 2, 0.5, 0.35, WHITE);
  strip(B, plane(PW, ZF - 0.72, -1, 0), SLAB, 0, PW * 2, ROOF, LOW, 0, '#fff');
  for (const e of [-1, 1]) B.box('plain', e * (PW - 0.15), l - 0.4, (Z1 + ZF) / 2 - 0.35, 0.3, 0.42, 3.1, WHITE);
  B.quad('roof', v(-PW + 0.3, l - 0.25, Z1), v(PW - 0.3, l - 0.25, Z1), v(PW - 0.3, l - 0.25, ZF - 0.4), v(-PW + 0.3, l - 0.25, ZF - 0.4), [0, 1, 0], METAL, [0, 0, 3.2, 0, 3.2, 0.6, 0, 0.6]); // prettier-ignore
  for (const e of [-1, 1])
    B.quad('plain', v(e * PW, l - 1.5, ZF - 0.72), v(e * PW, l - 1.5, ZF), v(e * PW, l, ZF), v(e * PW, l, ZF - 0.72), [e, 0, 0], WHITE); // prettier-ignore
}

/* the two-storey passage from the corner to the minaret, three pointed openings on each floor */
const PASS = [
  [-28.3, 1.4],
  [-20.6, -5.4],
];
function passage(B) {
  const [a, b] = PASS,
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    W2 = 1.35,
    H1 = 4.1,
    H2 = 7.9,
    low = [2.2, 5, 7.8].map((c) => ({ c, w: 1.9, y: 0.02, sp: 2.1, top: 3.2 })),
    up = low.map((o) => ({ ...o, y: 5, sp: 6, top: 6.9 }));
  for (const e of [1, -1]) {
    const F =
        e > 0
          ? plane(a[0] - u[1] * W2, a[1] + u[0] * W2, u[0], u[1])
          : plane(b[0] + u[1] * W2, b[1] - u[0] * W2, -u[0], -u[1]),
      G = plane(F.ox + F.ux * l - F.nx * 0.35, F.oz + F.uz * l - F.nz * 0.35, -F.ux, -F.uz);
    const turn = (h) => h.map((o) => ({ ...o, c: l - o.c })).sort((p, q) => p.c - q.c),
      f = (h) => (e > 0 ? h : turn(h));
    for (const [h, y0, y1] of [
      [f(low), -0.2, H1],
      [f(up), H1, H2],
    ]) {
      wall(B, F, 0, l, y0, y1, h);
      wall(B, G, 0, l, y0, y1, turn(h), 0, 'plain', '#cfccc5');
      for (const o of h) reveal(B, F, o, 0, -0.35, WHITE);
    }
    bar(B, F, 'plain', 0, l, H1 - 0.1, H1 + 0.18, 0, 0.12, MOULD);
    bar(B, F, 'plain', 0, l, H2 - 0.02, H2 + 0.3, -0.35, 0.14, WHITE);
  }
  const p = (s, d, y) => [a[0] + u[0] * s - u[1] * d, y + T, a[1] + u[1] * s + u[0] * d];
  for (const [y, n, c] of [
    [H2 + 0.05, 1, METAL],
    [H2 - 0.2, -1, '#cfccc5'],
    [H1, 1, '#b9b5ad'],
    [H1 - 0.2, -1, '#cfccc5'],
  ])
    B.quad('plain', p(0, -1.1, y), p(l, -1.1, y), p(l, 1.1, y), p(0, 1.1, y), [0, n, 0], c);
}

/* ---------- terrace, steps, planting ---------- */
/* its outline, seen from above, starting at the north-west corner */
const EDGE = [
  [TX1, TZ0],
  [TX1, TZ2],
  [6.2, TZ2],
  [SX1, TZ1],
  [SX0, TZ1],
  [-11.2, TZ2],
  [TX0, TZ2],
  [TX0, TZ0],
];
function terrace(B, ground) {
  const paving = (x0, z0, x1, z1) => B.flat('pave', x0, z0, x1, z1, T, '#d9d3cb');
  paving(TX0, TZ0, TX1, TZ1);
  paving(6.2, TZ1, TX1, TZ2);
  paving(TX0, TZ1, -11.2, TZ2);
  for (const [a, b] of [
    [6.2, SX1],
    [-11.2, SX0],
  ])
    B.quad('plain', [a, T, TZ1], [a, T, TZ2], [b, T, TZ1], [b, T, TZ1], [0, 1, 0], GRANITE);
  EDGE.forEach((a, i) => {
    const b = EDGE[(i + 1) % EDGE.length];
    if (i === 3) return; // the steps
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      F = plane(b[0], b[1], (a[0] - b[0]) / l, (a[1] - b[1]) / l),
      n = Math.ceil(l / 12);
    for (let k = 0; k < n; k++) {
      const s0 = (l * k) / n,
        s1 = (l * (k + 1)) / n,
        g = (s) => ground(...[at(F, s, 0)].map((p) => [p[0], p[2]])[0]) - T - 0.5;
      face(B, F, 'plain', [[s0, g(s0)], [s1, g(s1)], [s1, 0], [s0, 0]], 0, k % 2 ? '#543e37' : GRANITE); // prettier-ignore
    }
    bar(B, F, 'plain', -0.1, l + 0.1, -0.16, 0.1, -0.5, 0.1, '#614840');
  });
  const N = 11,
    drop = T - 0.05;
  for (let i = 0; i < N; i++) {
    const z = TZ1 + ((TZ2 - TZ1) * i) / N,
      d = (TZ2 - TZ1) / N,
      w = (1.6 * (i + 1)) / N;
    B.box('plain', (SX0 + SX1) / 2, -1, z + d / 2, SX1 - SX0 + w * 2, 1 + T - (drop * (i + 1)) / (N + 1), d, STEPS[i % 2], 'b'); // prettier-ignore
  }
  // planted corners either side of the steps, shrubs along the granite
  const seed = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646,
    r = seed(1458),
    shrub = (x, z, y, k) => {
      const q = 0.3 + r() * 0.26;
      B.lathe('plain', x, z, [[q * 0.5, y - 0.1], [q, y + q * 0.5], [q * 0.85, y + q * 1.05], [0.02, y + q * 1.5]], 7, '#3c5530', (i, j) => ['#334a2a', '#46633a', '#54713f'][(i * 2 + j + k) % 3]); // prettier-ignore
    };
  for (const [x0, x1] of [
    [6.9, 12.4],
    [-17.4, -11.9],
  ]) {
    B.box('plain', (x0 + x1) / 2, T, 7.4, x1 - x0, 0.14, 3, '#614840', 'b');
    B.flat('grass', x0 + 0.15, 6.05, x1 - 0.15, 8.75, T + 0.16, '#c8d0a8');
    for (let k = 0; k < 22; k++) shrub(x0 + 0.6 + (k * (x1 - x0 - 1.2)) / 21, 8.4 - r() * 1.9, T + 0.16, k);
  }
  // the long beds of roses by the road
  for (const [x0, x1] of [
    [6.6, 23.4],
    [-32, -11.5],
  ])
    for (let x = x0; x < x1; x += 0.27) {
      const z = 18.6 + r() * 1,
        X = x + r() * 0.3,
        g = ground(X, z) + 0.1,
        h = 0.35 + r() * 0.4,
        w = 0.15,
        a = r() * 3.1,
        p2 = r() * 0.24 - 0.12,
        c = Math.cos(a) * w,
        s = Math.sin(a) * w,
        green = ['#4c6a38', '#3f5a30', '#5b7842'][(r() * 3) | 0],
        rose = ['#c46a82', '#d98ea0', '#b2415c'][(r() * 3) | 0];
      for (const [p, q] of [
        [c, s],
        [-s, c],
      ])
        for (const n of [1, -1])
          B.quad('plain', [X - p * 0.5, g, z - q * 0.5], [X + p * 0.5, g, z + q * 0.5], [X + p, g + h, z + q], [X - p, g + h, z - q], [-q * n, 0.4, p * n], green); // prettier-ignore
      if (r() < 0.7) B.box('plain', X + p2, g + h - 0.04, z, 0.11, 0.1, 0.11, rose, 'b');
    }
  // black posts with a round flat head
  for (const [x, z] of LAMPS) {
    const g = ground(x, z);
    B.cyl('plain', x, g, z, 0.13, 0.5, '#1c1f20', 7, 0.1);
    B.cyl('plain', x, g + 0.5, z, 0.06, 3.3, '#1c1f20', 6, 0.05);
    B.cyl('lamp', x, g + 3.8, z, 0.34, 0.16, '#fff', 10, 0.4);
    B.cyl('plain', x, g + 3.97, z, 0.5, 0.1, '#2a2d2e', 12, 0.3);
  }
}
const LAMPS = [
  [17.5, 13.5],
  [7.8, 13.5],
  [-12.8, 13.5],
  [-24, 13.5],
];

function build(B, { ground }) {
  body(B);
  skylights(B);
  domes(B);
  for (const [x, z] of TURRETS) turret(B, x, z);
  minaret(B);
  portal(B);
  passage(B);
  terrace(B, ground);
}
/* from 300 m on: the same outline in a few hundred triangles */
function far(B) {
  const GLD = GILT ? ['gold', GOLD] : ['plain', TILED ? '#6aa0a0' : BLUE],
    SML = GILT ? GLD : ['plain', BLUE],
    pale = '#d3d1cb',
    turn = (x, z, p, n, c = pale) => B.lathe('plain', x, z, p.map(([r, y]) => [r, y + T]), n, c); // prettier-ignore
  band(B, 0, -T - 3, PAR, 'plain', pale);
  band(B, 0.6, PAR, TOP, 'plain', '#dad8d2');
  B.quad('plain', [XS, T + TOP, ZF], [XN, T + TOP, ZF], [XN, T + TOP, ZB], [XS, T + TOP, ZB], [0, 1, 0], METAL);
  B.box('plain', -0.7, T, -61.4, 9.5, TOP, 6.2, pale, 'b');
  B.box('plain', 0, -2, ZF / 2, PW * 2, T + PT + 2, -ZF, pale, 'b');
  const F = plane(0, 0.08, 1, 0);
  strip(B, F, 'plain', -5.5, 5.5, 0, 16.3, 0, '#7a9ab0');
  fill(B, F, { c: 0, w: 6.9, y: 0, sp: 9.6, top: 13.75 }, 0.08, 'plain', '#e6e4de', undefined, ARCH3);
  fill(B, F, { c: 0, w: 5.2, y: 0, sp: 9.6, top: 12.75 }, 0.16, 'plain', '#8f8c86', undefined, ARCH3);
  B.box('plain', 0, T + TOP, -19.7, 7.5, 2.6, 23, '#5a5f64', 'b');
  B.box('plain', (TX0 + TX1) / 2, -3, (TZ0 + TZ1) / 2, TX1 - TX0, T + 3, TZ1 - TZ0, GRANITE, 'b');
  for (const [x, z] of TURRETS) {
    turn(x, z, [[2, 0], [2.1, 10], [2.8, 11], [2.8, 14], [1.6, 14.1], [1.6, 17.3], [2.45, 19], [2.45, 20], [1.3, 20.1], [1.3, 22.8], [2.18, 24], [2.18, 24.8]], 8); // prettier-ignore
    dome(B, SML[0], x, z, 24.7, 1.9, 1.9, CAP, 8, SML[1]);
  }
  const g = (y) => [[2.5, y], [3.4, y + 1.7], [3.4, y + 2.5], [2.45, y + 2.55]]; // prettier-ignore
  turn(...MIN, [[2.6, -3], ...g(11.5), ...g(24.6), ...g(34.2), [1.8, 36.8], [1.8, 42], [3, 43.6], [3, 44.6]], 10);
  dome(B, SML[0], ...MIN, 44.6, 2.4, 2.4, CAP, 10, SML[1]);
  turn(...DOME, [[10.4, 14], [10.4, 19], [9.4, 19.1], [9.4, 25.9]], 16, '#c9b48c'); // prettier-ignore
  dome(B, GLD[0], ...DOME, 25.8, 9.85, 10.3, BIG, 22, GLD[1]);
  turn(...APSE, [[3.2, 14], [3.2, RIM]], 10); // prettier-ignore
  dome(B, SML[0], ...APSE, RIM, 3.3, 5.1, ONION, 10, SML[1]);
}

/* ---------- what you bump into ---------- */
const ringOf = (x, z, r, n = 8) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n,
      b = ((i + 1) * 2 * Math.PI) / n;
    return [x + Math.sin(a) * r, z + Math.cos(a) * r, x + Math.sin(b) * r, z + Math.cos(b) * r];
  });
const PARTS = [
  'w1458254422', 'w26990209', 'w1348168867', 'w1368462454', 'w1458254423', 'w1348168871', 'w1368462449',
  'w1368462450', 'w1368462451', 'w1368462453', 'w1368462452', 'w1458254421',
]; // prettier-ignore
const skins = Object.fromEntries(PARTS.map((id) => [id, null]));
const FRAME = { x: 840.45, z: -1400.05, yaw: Math.PI / 2 + 0.0777 };

export default [
  {
    id: 'central-mosque',
    ...FRAME,
    from: 1999,
    skins,
    facades: { [SLAB]: slabs, [ART]: art },
    floors: [
      { x0: TX0, x1: TX1, z0: TZ0, z1: TZ1, h0: T, h1: T },
      { x0: 6.2, x1: TX1, z0: TZ1, z1: TZ2, h0: T, h1: T },
      { x0: TX0, x1: -11.2, z0: TZ1, z1: TZ2, h0: T, h1: T },
      { x0: -11.2, x1: 6.2, z0: TZ1, z1: TZ2, h0: T, h1: 0.14 },
    ],
    walls: [
      ...PLAN.map((a, i) => [...a, ...PLAN[(i + 1) % PLAN.length]]),
      ...TURRETS.flatMap(([x, z]) => ringOf(x, z, 1.7)),
      ...ringOf(...MIN, 2.5),
      // portal: its two sides, the front either side of the niche, and the back of the niche
      [-PW + 0.4, -0.4, -PW + 0.4, ZF],
      [PW - 0.4, -0.4, PW - 0.4, ZF],
      [-PW + 0.4, -0.4, -3.1, -0.5],
      [3.1, -0.5, PW - 0.4, -0.4],
      [-3, -0.5, -2.6, -2.2],
      [3, -0.5, 2.6, -2.2],
      [-2.6, -2.5, 2.6, -3.3],
      [-2.6, -3.3, 2.6, -2.5],
      [...PASS[0], ...PASS[1]],
      // granite edges, open at the steps and along the south, where the ground is almost level with the floor
      [TX1, TZ0, TX1, TZ2],
      [6.4, TZ2, TX1, TZ2],
      [6.2, TZ2, SX1 + 0.4, TZ1 + 0.4],
      [-11.2, TZ2, SX0 - 0.4, TZ1 + 0.4],
      [-11.4, TZ2, TX0, TZ2],
      [TX0, TZ0, TX1, TZ0],
      ...LAMPS.map(([x, z]) => [x, z, x, z]),
    ],
    build,
    far,
  },
  /* before 1999: an old Tatar mosque burned here in 1987 and the new one was built from 1993. No photo of the plot in
     between, so it is left as open ground (estimated). */
  { id: 'central-mosque-plot', ...FRAME, to: 1999, skins, build() {}, far() {} },
];
