/* Lermontov Russian Drama Theatre, Abay Avenue 43 (1969). Footprint: OSM w51267943 (a 61 m square turned 5 degrees)
   and the stage tower w1368043249. Shapes measured on reference/lermontov-theatre/front-2007.jpg; heights are scaled
   from it (estimated). See docs/sights/lermontov-theatre.md. The front faces south. */
import { YEAR } from '../era.js';
import { W as WORLD } from '../world.js';

const WHITE = '#e8e6df',
  SHADE = '#cbc8c0',
  DEEP = '#b4b1a9',
  LEDGE = '#a9a59b',
  PLINTH = '#a59d90',
  PAVE = '#a39b91',
  KERB = '#a39485',
  ROOF = '#878787',
  RED = '#9a2436',
  GREY = '#6f7276',
  H = 30.5, // half of the square
  T = 2, // the terrace above the middle of the site
  Y0 = T + 4.5, // where the white block starts
  YL = Y0 + 4.6, // the ledge between its two tiers
  Y1 = T + 15, // parapet
  // stage tower: a camera solved from the fins of front-2007.jpg puts its top 11.5-14 m over the parapet (estimated)
  TOP = T + 27,
  MOD = 6.75,
  N = 9,
  U0 = (-N * MOD) / 2,
  TOWER = [-4.7, 17.6, -25.6, -6.2];

const AT = { x: 77.4, z: 1395.4 };

/* ---------- painted textures: two atlases split in half, and the back elevation ---------- */
let seed = 9;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

/* top half: white concrete, with the uplight of the white block at night. Bottom half: the stage tower's relief */
function white(g, e, W, Hh) {
  const half = Hh / 2;
  g.fillStyle = '#fbfaf7';
  g.fillRect(0, 0, W, half);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(110,104,92,${0.015 + rnd() * 0.035})`;
    const x = rnd() * W,
      y = rnd() * half;
    g.fillRect(x, y, 2 + rnd() * 5, Math.min(half - y, 6 + rnd() * 40));
  }
  if (YEAR >= 2017) {
    const at = (y) => half * (1 - (y - Y0) / (Y1 - Y0));
    for (const [from, to, a] of [
      [Y0, YL, 0.5],
      [YL, Y1, 0.42],
    ]) {
      const q = e.createLinearGradient(0, at(from), 0, at(to));
      q.addColorStop(0, `rgba(255,208,150,${a})`);
      q.addColorStop(0.5, `rgba(255,208,150,${a * 0.35})`);
      q.addColorStop(1, `rgba(255,208,150,.07)`);
      e.fillStyle = q;
      e.fillRect(0, at(to), W, at(from) - at(to));
    }
  }
  // the relief: two bands of upright ribs, three at a time joined into E shapes that point up and down by turns,
  // the top band running right up to the edge; plain ribs below, where the parapet hides the tower
  g.fillStyle = '#cdc7b6';
  g.fillRect(0, half, W, half);
  const rib = (x, y, w, h) => {
    g.fillStyle = 'rgba(70,60,40,.5)';
    g.fillRect(x + 7, y + 4, w, h);
    g.fillStyle = '#f8f5ea';
    g.fillRect(x, y, w, h);
  };
  const step = W / 12,
    wide = step * 0.46;
  for (const [band, y] of [half + 3, half + 93].entries()) {
    for (let k = 0; k < 4; k++) {
      const x = k * step * 3 + 6,
        down = (k + band) % 2;
      for (let j = 0; j < 3; j++) rib(x + j * step, y + (down ? 0 : j === 1 ? 24 : 0), wide, j === 1 ? 58 : 82);
      rib(x, down ? y : y + 66, step * 2 + wide, 16);
    }
  }
  for (let i = 0; i < 12; i++) rib(i * step + 6, half + 186, wide, half - 190);
}

/* top half: one 6.75 m bay of the glass ground floor. Bottom half: one storey of the plain back wall */
function dark(g, e, W, Hh) {
  const half = Hh / 2;
  const q = g.createLinearGradient(0, 0, 0, half);
  q.addColorStop(0, '#0e1216');
  q.addColorStop(0.6, '#1a2026');
  q.addColorStop(1, '#2c3237');
  g.fillStyle = q;
  g.fillRect(0, 0, W, half);
  const pw = W / 4;
  for (let i = 0; i < 4; i++) {
    const l = e.createLinearGradient(0, 0, 0, half),
      a = 0.45 + rnd() * 0.4;
    l.addColorStop(0, `rgba(255,214,150,${a})`);
    l.addColorStop(1, `rgba(255,170,90,${a * 0.6})`);
    e.fillStyle = l;
    e.fillRect(i * pw + 5, 8, pw - 10, half - 16);
    // people and pillars inside the lit foyer, seen as darker shapes
    e.fillStyle = 'rgba(60,30,10,.55)';
    e.fillRect(i * pw + 20 + rnd() * 60, half * (0.55 + rnd() * 0.1), 14, half * 0.4);
    g.fillStyle = 'rgba(190,205,215,.07)';
    g.beginPath();
    g.moveTo(i * pw + 20, 0);
    g.lineTo(i * pw + 60, 0);
    g.lineTo(i * pw + 25, half);
    g.lineTo(i * pw - 15, half);
    g.fill();
  }
  const bar = (x, y, w, h) => {
    g.fillStyle = '#b5ad8c';
    g.fillRect(x, y, w, h);
    e.fillStyle = '#000';
    e.fillRect(x, y, w, h);
  };
  for (let i = 0; i <= 4; i++) bar(i * pw - 3, 0, 6, half);
  bar(0, half * 0.8, W, 5);
  bar(0, 0, W, 6);
  bar(0, half - 8, W, 8);
  // the piers: rough grey-beige stone, a dense aggregate of small chips (the lower half is 9 m by 4.5 m)
  g.fillStyle = '#968d80';
  g.fillRect(0, half, W, half);
  for (const [n, min, max] of [
    [80, 14, 30],
    [3800, 2.5, 7],
    [3000, 1.5, 3.5],
  ])
    for (let i = 0; i < n; i++) {
      const x = rnd() * W,
        r = min + rnd() * (max - min),
        y = half + r + rnd() * (half - 2 * r),
        tone = ['#777063', '#837a6d', '#a89f90', '#b4ac9d', '#8b7d6c', '#9d9588', '#6d685f'][(rnd() * 7) | 0];
      g.globalAlpha = max > 20 ? 0.3 : 0.7;
      g.fillStyle = tone;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566 + rnd() * 0.8,
          q = r * (0.45 + rnd() * 0.4);
        g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.fill();
    }
  g.globalAlpha = 1;
}

/* the north wall, five storeys: top half the wing on the viewer's left (26.5 m wide), bottom half the one on the right.
   Which window stands where is estimated; the sources say only plain wall, square and rectangular windows of
   different sizes, and ribbon windows */
// per storey from the parapet down: [metres from the wing's left end, width, height, sill above the storey floor]
const BACK = [
  [
    [
      [3, 1.1, 1.1, 1.4],
      [5.4, 1.1, 1.1, 1.4],
      [19.5, 2.6, 0.9, 1.8],
    ],
    [[1.6, 23, 1.3, 1.1]],
    [
      [2, 1.1, 2.2, 0.8],
      [4.2, 1.1, 2.2, 0.8],
      [6.4, 1.1, 2.2, 0.8],
      [8.6, 1.1, 2.2, 0.8],
      [21.5, 1.8, 1.8, 1],
    ],
    [
      [3, 2.2, 1.8, 0.9],
      [9, 1.2, 1.2, 1.3],
      [12, 1.2, 1.2, 1.3],
      [15, 1.2, 1.2, 1.3],
      [22, 0.8, 0.8, 1.9],
    ],
    [
      [2.5, 1.5, 1.5, 1],
      [7, 1.5, 1.5, 1],
      [13, 1.4, 2.4, 0],
      [18, 3.2, 1.4, 1.1],
    ],
  ],
  [
    [
      [17, 1, 2.3, 0.6],
      [19, 1, 2.3, 0.6],
      [21, 1, 2.3, 0.6],
    ],
    [
      [9.5, 15.5, 1.3, 1.1],
      [2.5, 1.6, 1.6, 1],
    ],
    [
      [3, 2.8, 1.7, 0.9],
      [8, 1.2, 1.2, 1.2],
      [15, 4.6, 1.7, 0.9],
      [23, 1.2, 1.2, 1.2],
    ],
    [
      [2, 1.2, 1.2, 1.3],
      [4.5, 1.2, 1.2, 1.3],
      [12, 0.8, 0.8, 1.8],
      [18.5, 1.4, 2.3, 0.7],
      [21, 1.4, 2.3, 0.7],
    ],
    [
      [4, 2.4, 1.3, 1.2],
      [11, 1.4, 2.4, 0],
      [16, 1.5, 1.5, 1],
      [22, 1.5, 1.5, 1],
    ],
  ],
];
const WING = H - 4;
function rear(g, e, W, Hh) {
  const half = Hh / 2,
    px = W / WING,
    st = half / 5;
  g.fillStyle = '#d9d5ca';
  g.fillRect(0, 0, W, Hh);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(105,96,80,${0.02 + rnd() * 0.04})`;
    g.fillRect(rnd() * W, rnd() * Hh, 2 + rnd() * 6, 6 + rnd() * 30);
  }
  // the storey height in metres is near 3.5
  const py = st / 3.5;
  BACK.forEach((rows, side) =>
    rows.forEach((row, i) => {
      const floor = side * half + (i + 1) * st;
      g.fillStyle = 'rgba(90,82,66,.16)';
      g.fillRect(0, floor - 2, W, 2);
      for (const [x0, w0, h0, sill] of row) {
        const x = x0 * px,
          w = w0 * px,
          h = h0 * py,
          y = floor - sill * py - h;
        g.fillStyle = '#aaa598';
        g.fillRect(x - 3, y - 3, w + 6, h + 6);
        g.fillStyle = '#36424c';
        g.fillRect(x, y, w, h);
        g.fillStyle = '#b9b6ac';
        const panes = Math.max(2, Math.round(w0 / 0.9));
        for (let k = 1; k < panes; k++) g.fillRect(x + (w * k) / panes - 1, y, 2, h);
        for (let k = 0; k < panes; k++)
          if (rnd() < 0.3) {
            e.fillStyle = `rgba(255,196,120,${0.55 + rnd() * 0.3})`;
            e.fillRect(x + (w * k) / panes + 1, y, w / panes - 2, h);
          }
      }
    }),
  );
}

/* ---------- a face of the block: u runs along it, d sticks out of it ---------- */
const FACES = {
  front: (u, y, d) => [u, y, H + d],
  east: (u, y, d) => [H + d, y, -u],
  west: (u, y, d) => [-H - d, y, u],
};
function face(B, map) {
  const o = map(0, 0, 0),
    n = (u, y, d) => map(u, y, d).map((v, i) => v - o[i]);
  const q = (mat, pts, nrm, color, uv) =>
    B.quad(mat, ...pts.map((p) => map(...p)), n(...nrm), color, uv || [0, 0, 1, 0, 1, 1, 0, 1]);
  return {
    q,
    /* flat piece facing out at depth d, from (u0,y0) to (u1,y1) */
    rect: (mat, u0, u1, y0, y1, d, color, uv) =>
      q(
        mat,
        [
          [u0, y0, d],
          [u1, y0, d],
          [u1, y1, d],
          [u0, y1, d],
        ],
        [0, 0, 1],
        color,
        uv,
      ),
    /* a box standing out of the face, without its back */
    box(mat, u0, u1, y0, y1, d0, d1, color, side = color) {
      const P = (u, y, d) => [u, y, d];
      q(mat, [P(u0, y0, d1), P(u1, y0, d1), P(u1, y1, d1), P(u0, y1, d1)], [0, 0, 1], color);
      q(mat, [P(u0, y0, d0), P(u0, y0, d1), P(u0, y1, d1), P(u0, y1, d0)], [-1, 0, 0], side);
      q(mat, [P(u1, y0, d0), P(u1, y0, d1), P(u1, y1, d1), P(u1, y1, d0)], [1, 0, 0], side);
      q(mat, [P(u0, y1, d0), P(u1, y1, d0), P(u1, y1, d1), P(u0, y1, d1)], [0, 1, 0], color);
      q(mat, [P(u0, y0, d0), P(u1, y0, d0), P(u1, y0, d1), P(u0, y0, d1)], [0, -1, 0], side);
    },
  };
}

/* a piece of the white block: textured, so that it glows from below at night */
const vAt = (y) => 0.5 + (0.5 * (y - Y0)) / (Y1 - Y0);
function skin(F, pts, color = WHITE, nrm = [0, 0, 1]) {
  F.q(
    'lt_white',
    pts,
    nrm,
    color,
    pts.flatMap((p, i) => [i === 1 || i === 2 ? 0.9 : 0.1, vAt(p[1])]),
  );
}
const flat = (F, u0, u1, y0, y1, d, color) =>
  skin(
    F,
    [
      [u0, y0, d],
      [u1, y0, d],
      [u1, y1, d],
      [u0, y1, d],
    ],
    color,
  );

function upper(F, a, b) {
  const s = a + 0.55,
    d = 0.08;
  flat(F, a, s, YL, Y1, -0.22, SHADE); // the deep slot down the left side
  flat(F, s, b, YL, Y1, d);
  skin(
    F,
    [
      [s, YL, -0.22],
      [s, YL, d],
      [s, Y1, d],
      [s, Y1, -0.22],
    ],
    DEEP,
    [-1, 0, 0],
  );
  // the foot of the panel sweeps across the slot down to the ledge
  skin(F, [
    [a, YL, d],
    [s, YL, d],
    [s, YL + 0.95, d],
    [a, YL + 0.3, d],
  ]);
}

function lower(F, a, b) {
  const top = YL - 0.15,
    l = a + 0.5,
    r = b - 0.22,
    w = r - l,
    d = 0.14,
    back = -0.14;
  const arch = [
    [l, top - 0.58],
    [l + w * 0.14, top - 0.36],
    [l + w * 0.5, top - 0.3],
    [r - w * 0.14, top - 0.36],
    [r, top - 0.58],
  ];
  flat(F, a, l, Y0, top, d);
  flat(F, r, b, Y0, top, d);
  for (let i = 0; i < 4; i++) {
    const [u, y] = arch[i],
      [v, z] = arch[i + 1];
    skin(F, [
      [u, y, d],
      [v, z, d],
      [v, top, d],
      [u, top, d],
    ]);
    skin(
      F,
      [
        [u, Y0, back],
        [v, Y0, back],
        [v, z, back],
        [u, y, back],
      ],
      '#dedbd3',
    );
    skin(
      F,
      [
        [u, y, back],
        [v, z, back],
        [v, z, d],
        [u, y, d],
      ],
      DEEP,
      [0, -1, 0],
    );
  }
  skin(
    F,
    [
      [l, Y0, back],
      [l, Y0, d],
      [l, arch[0][1], d],
      [l, arch[0][1], back],
    ],
    DEEP,
    [1, 0, 0],
  );
  skin(
    F,
    [
      [r, Y0, back],
      [r, Y0, d],
      [r, arch[4][1], d],
      [r, arch[4][1], back],
    ],
    SHADE,
    [-1, 0, 0],
  );
  // the faint joint near the bottom of each panel
  F.rect('plain', l + 0.05, r - 0.05, Y0 + 1, Y0 + 1.05, back + 0.01, SHADE);
  F.rect('plain', a, b, top, YL, d - 0.05, SHADE);
}

function fin(F, u, w, d) {
  F.box('plain', u - w / 2, u + w / 2, Y0, Y1 + 0.16, -0.25, d, '#efede6', '#d2cfc7');
}

/* one whole front or side: glass and stone piers below, the floating white block above */
function side(B, map, lamps = true) {
  const F = face(B, map),
    end = -U0;
  // glass, set back under the block
  F.rect('lt_dark', -H + 1, H - 1, T, Y0, -1.05, '#fff', [
    (-H + 1 - U0) / MOD,
    0.5,
    (H - 1 - U0) / MOD,
    0.5,
    (H - 1 - U0) / MOD,
    1,
    (-H + 1 - U0) / MOD,
    1,
  ]);
  F.q(
    'plain',
    [
      [-H, Y0, -1.1],
      [H, Y0, -1.1],
      [H, Y0, 0.1],
      [-H, Y0, 0.1],
    ],
    [0, -1, 0],
    '#6d6a64',
  );
  for (let i = 0; i <= N; i++) {
    const u = Math.max(-H + 0.75, Math.min(H - 0.75, U0 + i * MOD + 0.65));
    // the stone pier: front and two flanks, each a different patch of the aggregate
    const stone = (p, q, nrm, color, from) => {
      const a = from / 9,
        b = a + Math.hypot(q[0] - p[0], q[1] - p[1]) / 9;
      F.q(
        'lt_dark',
        [
          [p[0], T, p[1]],
          [q[0], T, q[1]],
          [q[0], Y0, q[1]],
          [p[0], Y0, p[1]],
        ],
        nrm,
        color,
        [a, 0.005, b, 0.005, b, 0.495, a, 0.495],
      );
    };
    stone([u - 0.45, -0.15], [u + 0.45, -0.15], [0, 0, 1], '#fff', i * 1.7);
    stone([u - 0.45, -1.1], [u - 0.45, -0.15], [-1, 0, 0], '#d9d9d9', i * 1.7 + 3);
    stone([u + 0.45, -0.15], [u + 0.45, -1.1], [1, 0, 0], '#d9d9d9', i * 1.7 + 5);
  }
  // the ends of the block, the strips between modules
  flat(F, -H, U0 + 1.35, Y0, Y1, 0, WHITE);
  flat(F, end, H, Y0, Y1, 0, WHITE);
  for (let i = 0; i < N; i++) {
    const s = U0 + i * MOD,
      a = s + 1.35,
      m = s + 4.05,
      b = s + MOD;
    if (i) flat(F, s, a, Y0, Y1, 0, WHITE);
    for (const [u, v] of [
      [a, m],
      [m, b],
    ]) {
      upper(F, u, v);
      lower(F, u, v);
    }
    fin(F, a, 0.24, 0.46);
    fin(F, m, 0.12, 0.3);
    fin(F, b, 0.24, 0.46);
    // the sloping ledge between the tiers, with its little lamps
    F.q(
      'plain',
      [
        [a - 0.15, YL, 0.55],
        [b + 0.15, YL, 0.55],
        [b + 0.15, YL + 0.2, -0.1],
        [a - 0.15, YL + 0.2, -0.1],
      ],
      [0, 1, 0.3],
      LEDGE,
    );
    F.box('plain', a - 0.15, b + 0.15, YL - 0.09, YL, -0.1, 0.55, '#8f8b82');
    if (lamps)
      for (const u of [a + 1.35, m + 1.35]) {
        F.box('plain', u - 0.12, u + 0.12, YL + 0.08, YL + 0.3, 0.3, 0.52, '#2e2d2b');
        F.rect('lamp', u - 0.08, u + 0.08, YL + 0.3, YL + 0.34, 0.5, '#fff');
      }
  }
  // parapet: a flat coping, and its inner face seen from the air
  F.box('plain', -H - 0.05, H + 0.05, Y1 - 0.12, Y1 + 0.05, -0.55, 0.1, '#dedbd3');
  F.q(
    'plain',
    [
      [-H + 0.5, Y1 - 0.7, -0.55],
      [H - 0.5, Y1 - 0.7, -0.55],
      [H - 0.5, Y1, -0.55],
      [-H + 0.5, Y1, -0.55],
    ],
    [0, 0, -1],
    SHADE,
  );
}

/* ---------- the theatre's own name, in separate letters ---------- */
// strokes on a 4 x 6 grid, x then y from the bottom
const GLYPH = {
  А: '00 26 40|12 32',
  В: '00 06 36 45 44 33 03|33 42 41 30 00',
  Г: '00 06 46',
  Д: '00 01 41 40|01 16 36 31',
  Е: '46 06 00 40|03 33',
  И: '06 00 46 40',
  Й: '05 00 45 40|16 26',
  К: '00 06|46 03 40',
  Л: '00 26 46 40',
  М: '00 06 23 46 40',
  Н: '00 06|40 46|03 43',
  О: '10 01 05 16 36 45 41 30 10',
  П: '00 06 46 40',
  Р: '00 06 36 45 44 33 03',
  С: '45 36 16 05 01 10 30 41',
  Т: '06 46|20 26',
  У: '06 23|46 10 00',
  Ч: '06 04 13 43|46 40',
  Ы: '06 00 10 21 12 02|46 40',
  Ь: '06 00 30 41 32 02',
  Ю: '00 06|03 23|23 25 36 45 41 30 21 23',
  '.': '10 11',
};
function word(F, text, u, y, w, h, t, color, d) {
  for (const ch of text) {
    const g = GLYPH[ch];
    if (g)
      for (const line of g.split('|')) {
        const p = line.split(' ').map((s) => [u + (s[0] / 4) * w, y + (s[1] / 6) * h]);
        for (let i = 1; i < p.length; i++) {
          const [x0, y0] = p[i - 1],
            [x1, y1] = p[i],
            l = Math.hypot(x1 - x0, y1 - y0) || 1,
            ex = ((x1 - x0) / l) * (t / 2),
            ey = ((y1 - y0) / l) * (t / 2);
          F.q(
            'plain',
            [
              [x0 - ex + ey, y0 - ey - ex, d],
              [x1 + ex + ey, y1 + ey - ex, d],
              [x1 + ex - ey, y1 + ey + ex, d],
              [x0 - ex - ey, y0 - ey + ex, d],
            ],
            [0, 0, 1],
            color,
          );
        }
      }
    u += w * (ch === ' ' ? 0.9 : ch === '.' ? 0.6 : 1.45);
  }
}
const span = (text, w) =>
  [...text].reduce((s, ch) => s + w * (ch === ' ' ? 0.9 : ch === '.' ? 0.6 : 1.45), 0) - w * 0.45;
function sign(B) {
  const F = face(B, FACES.front),
    mid = -23.2,
    line = (text, y, w, h, t, color, c = mid) => word(F, text, c - span(text, w) / 2, y, w, h, t, color, 0.6);
  line('ГОСУДАРСТВЕННЫЙ АКАДЕМИЧЕСКИЙ', YL + 4.25, 0.24, 0.48, 0.07, GREY);
  line('РУССКИЙ', YL + 2.9, 0.23, 0.45, 0.07, GREY, mid - 4.7);
  line('ДРАМЫ', YL + 2.9, 0.3, 0.55, 0.08, GREY, mid + 4.5);
  line('ТЕАТР', YL + 2.33, 0.85, 1.6, 0.28, RED);
  line('ИМЕНИ М. Ю. ЛЕРМОНТОВА', YL + 1.5, 0.3, 0.55, 0.08, GREY);
  line('ОРЫС ДРАМА ТЕАТРЫ', YL + 0.75, 0.24, 0.42, 0.06, GREY);
}

/* ---------- the back, the roof and the stage tower ---------- */
function back(B, ground) {
  // five storeys between the highest ground along the back and the parapet; where the ground falls lower, a plinth
  let g0 = -99;
  for (let x = -H; x <= H; x += 5) g0 = Math.max(g0, ground(x, -H - 0.5));
  // the wing on the viewer's left when looking south is the east one (+x)
  for (const [x0, x1, v] of [
    [H, 4, 0.5],
    [-4, -H, 0],
  ]) {
    B.quad('lt_back', [x0, g0, -H], [x1, g0, -H], [x1, Y1, -H], [x0, Y1, -H], [0, 0, -1], '#fff', [
      0,
      v,
      1,
      v,
      1,
      v + 0.5,
      0,
      v + 0.5,
    ]);
    B.quad('plain', [x0, -5, -H], [x1, -5, -H], [x1, g0, -H], [x0, g0, -H], [0, 0, -1], '#a59d90');
  }
  // the shallow recess with glass from top to bottom
  B.quad(
    'lt_dark',
    [-4, -4, -H + 0.8],
    [4, -4, -H + 0.8],
    [4, Y1 - 1, -H + 0.8],
    [-4, Y1 - 1, -H + 0.8],
    [0, 0, -1],
    '#fff',
    [0, 0.5, 1, 0.5, 1, 1, 0, 1],
  );
  for (const s of [-1, 1])
    B.quad('plain', [s * 4, -4, -H], [s * 4, -4, -H + 0.8], [s * 4, Y1, -H + 0.8], [s * 4, Y1, -H], [-s, 0, 0], SHADE);
  B.box('plain', 0, Y1 - 1, -H + 0.4, 8, 1, 0.8, WHITE);
  B.box('plain', 0, Y1 - 0.12, -H + 0.25, H * 2, 0.17, 0.55, '#dedbd3');
}

function tower(B) {
  const [x0, x1, z0, z1] = TOWER,
    y = Y1 - 0.7;
  const wall = (a, b, c, d, n) => {
    const l = Math.hypot(c - a, d - b) / 6.6;
    B.quad('lt_white', [a, y, b], [c, y, d], [c, TOP, d], [a, TOP, b], n, '#ddd7c8', [0, 0, l, 0, l, 0.5, 0, 0.5]);
  };
  wall(x0, z1, x1, z1, [0, 0, 1]);
  wall(x1, z0, x0, z0, [0, 0, -1]);
  wall(x1, z1, x1, z0, [1, 0, 0]);
  wall(x0, z0, x0, z1, [-1, 0, 0]);
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    w = x1 - x0,
    l = z1 - z0;
  B.box('plain', cx, TOP - 0.05, cz, w + 0.3, 0.22, l + 0.3, '#cfc8b8');
  if (YEAR >= 2008) {
    // the low pitched top added in the 2006-2008 works (shape estimated)
    const a = [x0 + 0.9, TOP + 0.17, z0 + 0.9],
      b = [x1 - 0.9, TOP + 0.17, z0 + 0.9],
      c = [x1 - 0.9, TOP + 0.17, z1 - 0.9],
      d = [x0 + 0.9, TOP + 0.17, z1 - 0.9],
      e = [x0 + 6, TOP + 1.3, cz],
      f = [x1 - 6, TOP + 1.3, cz];
    B.quad('plain', d, c, f, e, [0, 1, 0.3], '#8b8d8c');
    B.quad('plain', b, a, e, f, [0, 1, -0.3], '#8b8d8c');
    B.quad('plain', a, d, e, e, [-0.3, 1, 0], '#7d7f7e');
    B.quad('plain', c, b, f, f, [0.3, 1, 0], '#7d7f7e');
  }
  // the little box near the front edge
  B.box('plain', cx - 0.5, TOP, z1 - 1.3, 4.2, 1.35, 2, '#cfc8b8');
  B.box('plain', cx - 0.5, TOP + 1.35, z1 - 1.3, 4.7, 0.25, 2.5, '#bfb8a8');
}

/* ---------- entrances, terrace, steps ---------- */
function portal(B, u, w) {
  for (const s of [-1, 1]) {
    const x = u + (s * w) / 2,
      // a short square post whose front face curves outward towards its top
      z = (k) => H + 0.15 + 0.75 * (k / 5) ** 2.4,
      y = (k) => T + (3.3 * k) / 5;
    for (let k = 0; k < 5; k++) {
      B.quad(
        'plain',
        [x - 0.35, y(k), z(k)],
        [x + 0.35, y(k), z(k)],
        [x + 0.35, y(k + 1), z(k + 1)],
        [x - 0.35, y(k + 1), z(k + 1)],
        [0, -0.2, 1],
        '#eceae3',
      );
      for (const e of [-1, 1])
        B.quad(
          'plain',
          [x + e * 0.35, y(k), H - 1],
          [x + e * 0.35, y(k), z(k)],
          [x + e * 0.35, y(k + 1), z(k + 1)],
          [x + e * 0.35, y(k + 1), H - 1],
          [e, 0, 0],
          '#d6d3cb',
        );
    }
    B.quad(
      'plain',
      [x - 0.35, y(5), H - 1],
      [x + 0.35, y(5), H - 1],
      [x + 0.35, y(5), z(5)],
      [x - 0.35, y(5), z(5)],
      [0, 1, 0],
      '#eceae3',
    );
  }
  B.box('plain', u, T + 2.55, H - 0.35, w - 0.7, 0.45, 1.5, '#eae7df');
  for (const s of w > 3 ? [-1.1, 1.1] : [0]) {
    B.box('plain', u + s, T, H - 1.02, 1.7, 2.4, 0.08, '#b5ad8c');
    for (const k of [-0.4, 0.4]) B.box('lamp', u + s + k, T + 0.15, H - 0.97, 0.66, 2.05, 0.03, '#4a3d2e');
  }
}

function railing(B, x, z) {
  const c = '#dcdcd6';
  for (const s of [-1.6, 1.6]) B.box('plain', x + s, T, z, 0.1, 1.05, 0.1, c);
  for (const y of [0.15, 0.95]) B.box('plain', x, T + y, z, 3.2, 0.06, 0.05, c);
  // curved bars fanning out from the lower corner
  for (let k = 0; k < 8; k++) {
    const end = [x - 1.45 + Math.min(1, k / 4) * 2.95, T + (k < 4 ? 0.95 : 0.95 - (k - 4) * 0.2)],
      from = [x - 1.55, T + 0.18],
      ctl = [from[0] + (end[0] - from[0]) * 0.65, end[1] * 0.3 + from[1] * 0.7];
    let p = from;
    for (let i = 1; i <= 4; i++) {
      const t = i / 4,
        q = [0, 1].map((j) => (1 - t) * (1 - t) * from[j] + 2 * t * (1 - t) * ctl[j] + t * t * end[j]);
      B.quad('plain', [p[0], p[1], z], [q[0], q[1], z], [q[0], q[1] + 0.035, z], [p[0], p[1] + 0.035, z], [0, 0, 1], c);
      p = q;
    }
  }
}

/* a solid kerb whose top runs straight from (z0, y0) down to (z1, y1) */
function slope(B, x, w, z0, y0, z1, y1) {
  const a = x - w / 2,
    b = x + w / 2,
    foot = -4;
  B.quad('plain', [a, y1, z1], [b, y1, z1], [b, y0, z0], [a, y0, z0], [0, 1, 0.4], KERB);
  B.quad('plain', [a, foot, z1], [b, foot, z1], [b, y1, z1], [a, y1, z1], [0, 0, 1], KERB);
  B.quad('plain', [a, foot, z0], [b, foot, z0], [b, y0, z0], [a, y0, z0], [0, 0, -1], KERB);
  for (const [u, n] of [
    [a, -1],
    [b, 1],
  ])
    B.quad('plain', [u, foot, z0], [u, foot, z1], [u, y1, z1], [u, y0, z0], [n, 0, 0], KERB);
}

const FRONT = H + 5.5, // outer edge of the terrace
  STEP = 0.45;
/* the barn-like gate in the walled-in underside, at the north end, where the ground is lowest (place and size
   estimated). Its leaves hang from a rail in front of the edge of the floor, 2 m high */
function gate(B, mid) {
  const top = T + 0.12;
  for (const s of [-1, 1]) {
    const z = mid + s * 0.86;
    B.box('plain', 36.05, -0.4, z, 0.1, top + 0.4, 1.68, '#6b5443', 'b');
    for (let k = -2; k <= 2; k++) B.box('plain', 36.1, -0.4, z + k * 0.28, 0.02, top + 0.4, 0.025, '#3d3027', 'b');
    for (const y of [0.3, top - 0.24]) B.box('plain', 36.12, y, z, 0.05, 0.16, 1.68, '#7d6552');
    // the brace rises from the hinge side to the middle
    const [a, b] = [z + s * 0.8, z - s * 0.8];
    B.quad(
      'plain',
      [36.14, 0.46, a],
      [36.14, 0.64, a],
      [36.14, top - 0.24, b],
      [36.14, top - 0.42, b],
      [1, 0, 0],
      '#7d6552',
    );
  }
  B.box('plain', 36.08, top, mid, 0.18, 0.12, 3.9, '#4a4640');
}

function terrace(B, year) {
  // plinth under a slab of block paving with darker joints: in front, and along the east side to the back corner
  const G0 = H - 1.2, // just behind the glass
    joint = '#7b746b';
  for (const [x0, x1, z0, z1] of [
    [-34, 36, G0, FRONT],
    [G0, 36, -H, G0],
  ]) {
    B.box('plain', (x0 + x1) / 2, -5, (z0 + z1) / 2, x1 - x0, T + 4.8, z1 - z0, PLINTH, 'b');
    B.box('plain', (x0 + x1) / 2, T - 0.2, (z0 + z1) / 2, x1 - x0, 0.202, z1 - z0, PAVE, 'b');
  }
  for (let x = -33; x < 36; x += 1.5) B.flat('plain', x, x > G0 ? -H : G0, x + 0.05, FRONT, T + 0.006, joint);
  for (let z = H - 0.4; z < FRONT; z += 1.2) B.flat('plain', -34, z, 36, z + 0.05, T + 0.008, joint);
  for (let z = H - 1.6; z > -H; z -= 1.2) B.flat('plain', G0, z, 36, z + 0.05, T + 0.008, joint);
  for (let i = 0; i < 10; i++) {
    const top = T - 0.18 * (i + 1),
      z = FRONT + STEP * i + STEP / 2;
    B.box('plain', 1, -4, z, 70, top + 4, STEP, i % 2 ? '#99938a' : '#a7a197', 'b');
    B.box('plain', 1, top - 0.02, z + STEP / 2 - 0.05, 70, 0.025, 0.09, '#5d5750');
  }
  // smooth sloping kerbs at the ends and between the two flights, as beside the steps in the photo
  for (const x of [-33.8, -12, 35.8]) slope(B, x, 0.4, FRONT, T + 0.25, FRONT + STEP * 10.4, T + 0.25 - 0.18 * 10.4);
  for (const x of [-33.9, 35.9]) B.box('plain', x, -4, H + 2.75, 0.3, T + 4.25, 5.5, KERB, 'b');
  for (const x of [-27, -18.5, 17.5, 26]) railing(B, x, FRONT - 0.25);
  // east: a kerb along the edge, and the space underneath
  B.box('plain', 35.9, T, -0.25, 0.25, 0.35, 60.5, KERB);
  B.box('plain', (H + 35.775) / 2, T, -H + 0.125, 35.775 - H, 0.35, 0.25, KERB);
  if (year > 2000) gate(B, -28.3);
  // before it was walled up in the early 2000s: dark bays at the low end (their number and size are estimated)
  else for (const z of [-28.2, -24, -19.8]) B.box('plain', 36, -0.4, z, 0.04, T + 0.15, 3.5, '#24221f', 'b');
  // west: the box office hall in the plinth the slope uncovers
  B.quad('plain', [-H, -5, -H], [-H, -5, G0], [-H, T, G0], [-H, T, -H], [-1, 0, 0], PLINTH);
  B.flat('plain', -H, -H, -H + 1.1, G0, T, PLINTH);
  for (let z = -24; z <= 20; z += 4.4) {
    B.box('plain', -H - 0.03, -0.15, z, 0.08, 1.75, 2.7, '#c9c5ba');
    B.box('lamp', -H - 0.09, -0.02, z, 0.04, 1.45, 2.4, '#3d3a34');
    B.box('plain', -H - 0.12, -0.02, z, 0.04, 1.45, 0.1, '#c9c5ba');
  }
  B.box('plain', -H - 0.3, 1.65, -2, 0.7, 0.18, 46, '#d5d1c8');
}

/* ---------- forecourt ---------- */
/* a small ragged conifer: drooping needle sprays of uneven length round a thin stem */
function fir(B, x, y, z, h) {
  const R = random(Math.round(x * 91 + z * 17));
  B.cyl('plain', x, y - 0.3, z, 0.14, h * 0.8, '#3d3027', 5, 0.03);
  const tiers = 16;
  for (let k = 0; k < tiers; k++) {
    const f = k / tiers,
      u = y + 0.5 + f * (h - 0.8),
      reach = h * 0.27 * (1 - f) + 0.25,
      n = Math.round(15 - f * 7);
    for (let i = 0; i < n; i++) {
      const a = ((i + R() * 0.8) / n) * 6.283 + k * 2.4,
        r = reach * (0.65 + R() * 0.55),
        dx = Math.sin(a),
        dz = Math.cos(a),
        w = r * (0.13 + R() * 0.12),
        base = [x, u + 0.35 + R() * 0.15, z],
        tip = [x + dx * r, u - 0.15 - R() * 0.25, z + dz * r],
        side = (s) => [x + dx * r * 0.55 + dz * w * s, u - R() * 0.12, z + dz * r * 0.55 - dx * w * s],
        a0 = side(1),
        a1 = side(-1),
        c = ['#1d2f23', '#263c2b', '#2f4a33', '#38543a'][(R() * 4) | 0];
      for (const up of [1, -1]) B.quad('plain', base, a0, tip, a1, [dx * 0.4 * up, up, dz * 0.4 * up], c);
    }
  }
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.22, y + h - 0.8],
      [0.01, y + h + 0.2],
    ],
    5,
    '#213527',
  );
}

/* the dense clump of tall dark conifers by the west end: x, z, height (places and sizes estimated, from the photo) */
const FIRS = [
  [-37.5, 31, 12],
  [-38.6, 35.5, 13.5],
  [-40.2, 40, 11],
  [-42, 33, 12.5],
  [-39.5, 26.5, 9.5],
  [-43.5, 37.5, 10],
  [-36.2, 34, 7.5],
];
/* Trees of the map that stand right between the approaches and the name on the front, so that it cannot be read. They
   are moved to the lawn west of the firs (which ones: estimated). World position, then the new one in this frame. */
const MOVED = [
    [60.7, 1438.4, -47, 30],
    [74.3, 1444.1, -48, 39],
    [89.5, 1453.2, -47, 48],
    [64.8, 1447.6, -46, 57],
  ],
  SHIFTED = new WeakSet();
function moveTrees(out) {
  const S = 256,
    i = Math.floor(AT.x / S),
    j = Math.floor(AT.z / S),
    d = WORLD.city?.at(AT.x, AT.z)?.d;
  if (!d || SHIFTED.has(d)) return;
  SHIFTED.add(d);
  // changed in place, so that every other tree keeps its number and with it its size and colour
  d.trees.forEach(([x, z, kind], k) => {
    const to = MOVED.find(([X, Z]) => Math.hypot(i * S + x / 10 - X, j * S + z / 10 - Z) < 0.6);
    if (!to) return;
    const [X, Z] = out(to[2], to[3]);
    d.trees[k] = [Math.round((X - i * S) * 10), Math.round((Z - j * S) * 10), kind];
  });
}

const random = (s) => () => (s = (Math.imul(s | 0, 1664525) + 1013904223) >>> 0) / 4294967296;

/* one jet: a soft plume of fine drops, narrow at the nozzle and opening upwards, and the spray that falls round it */
function plume(B, x, g, z, h, seed) {
  const R = random(seed);
  const drop = (q, a, y, w, l) => {
    const px = x + Math.sin(a) * q,
      pz = z + Math.cos(a) * q,
      t = R() * 3.14,
      c = Math.cos(t) * w,
      d = Math.sin(t) * w;
    B.quad(
      'foam',
      [px - c, y, pz - d],
      [px + c, y, pz + d],
      [px + c * 0.2, y + l, pz + d * 0.2],
      [px - c * 0.2, y + l, pz - d * 0.2],
      [-d, 0.6, c],
      '#e4eef3',
    );
  };
  // rising water
  for (let i = 0; i < 45; i++) {
    const u = (i + R()) / 45,
      l = 0.1 + R() * 0.16;
    drop(R() * (0.03 + u * u * 0.13), R() * 6.283, g + 0.18 + u * (h - l - 0.15), 0.016 + (1 - u) * 0.012, l);
  }
  // falling spray, wider and finer the lower it gets
  for (let i = 0; i < 50; i++) {
    const t = R(),
      q = 0.08 + t * h * 0.34 * (0.7 + R() * 0.45);
    drop(q, R() * 6.283, g + 0.18 + (h - 0.2) * (1 - t * t) * (0.86 + R() * 0.14), 0.012, 0.035 + R() * 0.07);
  }
}

/* rims and jets round the two fountains, on the outlines OpenStreetMap gives (the water itself is the map's) */
function fountains(B, ground) {
  for (const [x0, x1, z0, z1] of [
    [-36.1, -18.2, 42.3, 63.4],
    [-6.4, 4.1, 43, 64.1],
  ]) {
    const piece = (x, z, w, l) => {
      const g = ground(x, z);
      B.box('conc', x, g - 0.4, z, w, 0.88, l, '#a49c92');
      B.box('conc', x, g + 0.48, z, w + 0.06, 0.1, l + 0.06, '#c3bcb1');
    };
    const nx = Math.ceil((x1 - x0) / 2),
      nz = Math.ceil((z1 - z0) / 2);
    for (let i = 0; i < nx; i++)
      for (const z of [z0, z1]) piece(x0 + ((i + 0.5) * (x1 - x0)) / nx, z, (x1 - x0) / nx + 0.01, 0.5);
    for (let i = 0; i < nz; i++)
      for (const x of [x0, x1]) piece(x, z0 + ((i + 0.5) * (z1 - z0)) / nz, 0.5, (z1 - z0) / nz + 0.01);
    for (let i = 1; i < 4; i++)
      for (let j = 1; j < 6; j++) {
        const x = x0 + ((x1 - x0) * i) / 4,
          z = z0 + ((z1 - z0) * j) / 6,
          g = ground(x, z),
          h = i === 2 ? 1.7 : 1;
        B.cyl('plain', x, g, z, 0.09, 0.22, '#55524c', 6);
        plume(B, x, g, z, h * 1.15, Math.round(x * 31 + z * 7));
      }
  }
}

function bed(B, ground, x, z0, z1, w) {
  for (let z = z0; z < z1; z += 2) {
    const g = ground(x, z + 1);
    for (const s of [-1, 1]) B.box('conc', x + (s * w) / 2, g - 0.3, z + 1, 0.22, 0.68, 2.01, KERB);
    B.box('plain', x, g - 0.3, z + 1, w - 0.2, 0.52, 2.01, '#47552f');
    // flowers and leaves: two crossed blades each
    for (let k = 0; k < 20; k++) {
      const u = x + ((k % 4) - 1.5) * (w / 4.6) + Math.sin(k * 5 + z) * 0.18,
        v = z + 0.2 + Math.floor(k / 4) * 0.4 + Math.cos(k * 3) * 0.1,
        t = g + 0.34 + (k % 3) * 0.05,
        c = ['#a63c44', '#5e7a38', '#6d8a40', '#bd625a', '#557032'][(k * 3 + (z | 0)) % 5];
      for (const [dx, dz] of [
        [0.1, 0],
        [0, 0.1],
      ])
        B.quad(
          'plain',
          [u - dx / 2, g + 0.2, v - dz / 2],
          [u + dx / 2, g + 0.2, v + dz / 2],
          [u + dx, t, v + dz],
          [u - dx, t, v - dz],
          [dz, 0.4, dx],
          c,
        );
    }
  }
  for (const z of [z0, z0 + Math.ceil((z1 - z0) / 2) * 2])
    B.box('conc', x, ground(x, z) - 0.3, z, w + 0.22, 0.68, 0.22, KERB);
}

/* Yuri Pomerantsev, unveiled 2023: a plain figure with no likeness - long coat, umbrella, book */
function statue(B, ground, x, z) {
  const g = ground(x, z),
    B0 = '#5a4a36',
    B1 = '#6d5a40';
  B.box('conc', x, g - 0.2, z, 1.5, 0.55, 1.5, '#8a8580');
  const y = g + 0.35;
  for (const s of [-0.14, 0.14]) B.cyl('plain', x + s, y, z, 0.1, 0.55, B0, 7);
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.34, y + 0.45],
      [0.25, y + 1],
      [0.31, y + 1.4],
      [0.12, y + 1.55],
    ],
    10,
    B1,
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.08, y + 1.52],
      [0.15, y + 1.66],
      [0.13, y + 1.82],
      [0.01, y + 1.9],
    ],
    9,
    B0,
  );
  B.cyl('plain', x + 0.42, y, z + 0.1, 0.025, 1.05, B0, 5);
  B.cyl('plain', x + 0.42, y + 0.15, z + 0.1, 0.03, 0.65, B0, 6, 0.09);
  B.box('plain', x - 0.34, y + 0.9, z + 0.18, 0.12, 0.3, 0.24, '#4a3c2c');
}

function build(B, { ground, year, out }) {
  moveTrees(out);
  for (const k of ['front', 'east', 'west']) side(B, FACES[k]);
  sign(B);
  back(B, ground);
  tower(B);
  B.flat('plain', -H + 0.5, -H + 0.5, H - 0.5, H - 0.5, Y1 - 0.7, ROOF);
  for (const [x, z] of [
    [-20, -14],
    [-18, 8],
    [22, 12],
    [-4, 16],
  ])
    B.box('plain', x, Y1 - 0.7, z, 4, 0.7, 2.6, '#9a9a96');
  // the main one stands inside one glass bay, between the piers at u 4 and 10.8
  portal(B, 7.4, 4.5);
  portal(B, 19.6, 2.6);
  terrace(B, year);

  fountains(B, ground);
  bed(B, ground, -13.6, 43, 61, 3.2);
  bed(B, ground, 10.5, 43, 61, 3.2);
  for (const [x, z, h] of [
    [-15, 33.6, 4.6],
    [-12.4, 34, 5.2],
  ])
    fir(B, x, T, z, h);
  for (const [x, z, h] of FIRS) fir(B, x, ground(x, z), z, h);
  if (year >= 2023) statue(B, ground, 19.6, 66.7);
  // the stone with Abay's words, without lettering
  B.box('conc', -62, ground(-62, 80) - 0.2, 80, 2.2, 1.5, 0.7, '#77706a');
}

/* from far away: the white block with its fins over a dark base, and the tower */
function far(B) {
  B.box('plain', 0, -5, 0, H * 2 - 2, Y0 + 5, H * 2 - 2, '#2a2e32', 'b');
  B.box('plain', 0, Y0, 0, H * 2, Y1 - Y0, H * 2, '#dddbd4');
  // the foyer, a dim warm band after dark
  B.box('lamp', 0, T + 0.5, 0, H * 2 - 1.8, 3, H * 2 - 1.8, '#4a3f2c', 'b');
  B.flat('plain', -H + 0.5, -H + 0.5, H - 0.5, H - 0.5, Y1 + 0.05, ROOF);
  for (let i = 0; i <= N; i++) {
    const u = U0 + i * MOD;
    for (const [x, z, w, l] of [
      [u + 0.65, H, 1.4, 0.3],
      [H, u + 0.65, 0.3, 1.4],
      [-H, u + 0.65, 0.3, 1.4],
    ])
      B.box('plain', x, Y0, z, w, Y1 - Y0 + 0.15, l, '#f2f0ea');
  }
  for (const [x, z, w, l] of [
    [0, H, H * 2, 0.5],
    [H, 0, 0.5, H * 2],
    [-H, 0, 0.5, H * 2],
  ])
    B.box('plain', x, YL - 0.15, z, w, 0.3, l, LEDGE);
  const [x0, x1, z0, z1] = TOWER;
  B.box('plain', (x0 + x1) / 2, Y1, (z0 + z1) / 2, x1 - x0, TOP - Y1, z1 - z0, '#d9d3c4');
  B.box('plain', (x0 + x1) / 2, TOP, (z0 + z1) / 2, x1 - x0 - 3, 0.9, z1 - z0 - 3, '#8b8d8c');
}

const rect = (x0, z0, x1, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
export default {
  id: 'lermontov-theatre',
  ...AT,
  yaw: 0.091,
  skins: {
    w51267943: null,
    w1368043249: null,
  },
  facades: { lt_white: white, lt_dark: dark, lt_back: rear },
  floors: [
    { x0: -34, x1: 36, z0: H - 1.2, z1: FRONT, h0: T, h1: T },
    { x0: -34, x1: 36, z0: FRONT, z1: FRONT + STEP * 10, h0: T, h1: 0.2 },
    { x0: H - 1.2, x1: 36, z0: -H, z1: H - 1.2, h0: T, h1: T },
  ],
  walls: [
    // the building, at the line of the glass
    ...rect(-H + 0.2, -H, H - 1.1, H - 1.1),
    // portals
    ...[5.15, 9.65, 18.3, 20.9].map((x) => [x, H - 0.8, x, H + 0.9]),
    // the drops at the ends of the terrace
    [-34, H - 1.1, -34, FRONT + 3.5],
    [-34, H - 1.1, -H, H - 1.1],
    [36, -H, 36, 14],
    [H, -H, 36, -H],
    ...[-27, -18.5, 17.5, 26].map((x) => [x - 1.6, FRONT - 0.25, x + 1.6, FRONT - 0.25]),
    // trees and the statue
    ...[...FIRS, [-15, 33.6], [-12.4, 34], [19.6, 66.7]].map(([x, z]) => [x - 0.2, z, x + 0.2, z]),
  ],
  build,
  far,
};
