/* Ascension (Zenkov) Cathedral in Panfilov Park, wood, 1904-07, as repainted by 2020.
   Plan: OpenStreetMap parts. Heights: reference/ascension-cathedral/side-2023.jpg, whose camera was solved from the six
   dome axes at their mapped places: 45 m to the top of the bell tower cross, 39.5 m for the main dome, 32 m for the
   corner ones. The paving and lawns around it: aerial-2023.jpg. See docs/sights/ascension-cathedral.md.
   Frame: origin under the main dome, x east (altar), z south (the classic view), -x is the west front.
   ESTIMATED: the east end, window counts on the western arm, the north side (as the south), the years before 2017,
   the height of the bank that carries the paving on the north side. */
import { ShapeUtils, Vector2 } from 'three';
import { H, KERB } from '../map.js';
import { W as WORLD } from '../world.js';
const { PI, sin, cos, tan, hypot, sqrt } = Math;
const T8 = tan(PI / 8);

/* ---------- two painted sheets, 512 x 512 units, so that the whole church is two materials plus gold and roof ---------- */
const WALL = '#f9d588',
  WHITE = '#fbfaf4',
  LINE = '#c9c4b4',
  RED = '#d02f30',
  BLUE = '#3389c8',
  TEAL = '#4a9f88',
  GREEN = '#66a565',
  AQUA = '#55a89c',
  CREAM = '#ece6d6',
  OCHRE = '#eccb80',
  GOLD = '#d4ab48', // painted, not the shared mirror-like gold: that one turns grey on the side away from the sun
  UP = 0.7; // the ground falls 1.7 m from the south door to the north one; the floor is level, set for the south

/* sheet: name -> [x, y, w, h, metres wide, metres high] */
const A = {
  drumWin: [2, 2, 100, 142, 4.2, 5.9],
  cornerWin: [108, 2, 58, 112, 2.2, 4.2],
  upWin: [172, 2, 76, 118, 2.5, 3.9],
  bigWin: [254, 2, 92, 128, 3.3, 4.5],
  lowWin: [352, 2, 106, 110, 3.7, 3.8],
  lowOne: [2, 150, 78, 108, 2.7, 3.7],
  door: [86, 150, 84, 98, 3, 3.5],
  west: [176, 150, 128, 146, 5, 5.7],
  dormer: [310, 150, 54, 92, 2, 3.4],
  grid: [370, 150, 40, 40, 2, 2],
  lantern: [416, 150, 28, 40, 0.7, 1],
  pil: [450, 150, 34, 140, 1.25, 5.2],
  panel: [370, 196, 74, 26, 4, 1.4],
  bal: [370, 228, 74, 34, 2.4, 1.1],
  gilt: [310, 268, 74, 32, 2, 0.87],
  dentil: [2, 304, 300, 18, 8, 0.48],
  stripe: [2, 328, 300, 18, 8, 0.48],
  lace: [2, 352, 300, 26, 7.2, 0.62],
  toothRed: [2, 384, 300, 14, 8, 0.37],
  corner: [320, 306, 34, 34, 1, 1],
  fan: [370, 306, 40, 40, 1.2, 1.2],
  ornament: [290, 408, 98, 98, 5.4, 5.4],
  gore: [396, 408, 60, 98, 1, 1],
};
const SW = {
  wall: WALL,
  white: WHITE,
  red: RED,
  blue: BLUE,
  green: GREEN,
  teal: AQUA,
  plinth: '#a5413a',
  dark: '#2a2623',
  gold: GOLD,
};
Object.keys(SW).forEach((k, i) => (A[k] = [4 + i * 30, 410, 22, 96, 1, 1]));

const K = {
  main: [2, 2, 192, 276, 6.4, 9.2],
  small: [200, 2, 106, 204, 3.2, 6.2],
  tent: [312, 2, 196, 290, 7, 10.4],
  kMain: [2, 300, 204, 96, 6.4, 3],
  kSmall: [212, 300, 112, 62, 3.2, 1.77],
  kTower: [330, 300, 96, 58, 2.6, 1.57],
};

function cell(g, e, [x, y, w, h, mw, mh], glow, paint) {
  for (const G of [g, e]) {
    G.save();
    G.beginPath();
    G.rect(x - 2, y - 2, w + 4, h + 4);
    G.clip();
    G.translate(x, y);
    G.scale(w / mw, h / mh);
    paint(G, G === e, mw, mh);
    G.restore();
  }
  // by night the same picture under floodlights from below: [colour at the foot, colour at the top]
  e.save();
  e.globalCompositeOperation = 'multiply';
  const q = e.createLinearGradient(0, y + h, 0, y);
  q.addColorStop(0, glow[0]);
  q.addColorStop(1, glow[1]);
  e.fillStyle = q;
  e.fillRect(x - 2, y - 2, w + 4, h + 4);
  e.restore();
}
const box = (G, c, x, y, w, h) => {
  G.fillStyle = c;
  G.fillRect(x, y, w, h);
};
const shape = (G, c, pts) => {
  G.fillStyle = c;
  G.beginPath();
  pts.forEach((p, i) => (i ? G.lineTo(...p) : G.moveTo(...p)));
  G.fill();
};
const stroke = (G, c, w, pts) => {
  G.strokeStyle = c;
  G.lineWidth = w;
  G.beginPath();
  pts.forEach((p, i) => (i ? G.lineTo(...p) : G.moveTo(...p)));
  G.stroke();
};
/* the white lattice: a grid with crossed corners */
function lattice(G, night, x, y, w, h, nx, ny) {
  const q = G.createLinearGradient(0, y, 0, y + h);
  q.addColorStop(0, night ? '#6b4320' : '#20272c');
  q.addColorStop(1, night ? '#a8682c' : '#46525a');
  G.fillStyle = q;
  G.fillRect(x, y, w, h);
  const a = w / nx,
    b = h / ny,
    t = nx > 3 ? 0.1 : 0.075;
  for (let i = 0; i <= nx; i++) box(G, WHITE, x + i * a - t / 2, y, t, h);
  for (let j = 0; j <= ny; j++) box(G, WHITE, x, y + j * b - t / 2, w, t);
  for (const i of nx > 2 ? [0, nx - 1] : [0, 1])
    for (let j = 0; j < ny; j += ny - 1 || 1) {
      stroke(G, WHITE, 0.05, [
        [x + i * a, y + j * b],
        [x + i * a + a, y + j * b + b],
      ]);
      stroke(G, WHITE, 0.05, [
        [x + i * a + a, y + j * b],
        [x + i * a, y + j * b + b],
      ]);
    }
  if (nx > 2)
    for (let j = 1; j < ny - 1; j += 2) {
      G.strokeStyle = WHITE;
      G.lineWidth = 0.05;
      G.beginPath();
      G.ellipse(x + w / 2, y + j * b + b / 2, a * 0.42, b * 0.42, 0, 0, 7);
      G.stroke();
    }
}
/* carved white head: a low peak with teeth under it */
function head(G, w, y, h) {
  const pts = [
    [0.02, y + h],
    [0.02, y + h * 0.5],
    [w * 0.26, y + h * 0.46],
    [w * 0.4, y + h * 0.18],
    [w * 0.5, y],
    [w * 0.6, y + h * 0.18],
    [w * 0.74, y + h * 0.46],
    [w - 0.02, y + h * 0.5],
    [w - 0.02, y + h],
  ];
  shape(G, WHITE, pts);
  for (const [o, c, l] of [
    [0.16, LINE, 0.05],
    [0.3, '#a9a391', 0.09],
    [0.44, LINE, 0.04],
  ]) {
    G.setLineDash(l > 0.08 ? [0.07, 0.07] : []);
    stroke(
      G,
      c,
      l,
      pts.slice(1, 8).map(([a, b]) => [a, b + o * h]),
    );
  }
  G.setLineDash([]);
}
const window_ =
  (hd, n, nx, ny, peak = true) =>
  (G, night, w, h) => {
    box(G, WALL, -1, -1, w + 2, h + 2);
    if (peak) head(G, w, 0.05, hd);
    else {
      box(G, WHITE, 0, 0.1, w, hd - 0.1);
      for (let x = 0.1; x < w; x += 0.16) box(G, '#b5af9d', x, hd * 0.45, 0.08, 0.16);
      box(G, LINE, 0, hd * 0.85, w, 0.05);
    }
    const s = w * 0.14,
      foot = h - 0.4,
      cw = (w - 2 * s - (n - 1) * 0.35) / n;
    box(G, WHITE, 0.1, hd, w - 0.2, foot - hd);
    for (let i = 0; i <= n; i++) {
      const x = i === 0 ? 0.14 : i === n ? w - s + 0.02 : s + i * cw + (i - 1) * 0.35 + 0.04,
        k = i === 0 || i === n ? s - 0.16 : 0.27;
      box(G, '#d7ac4c', x, hd + 0.06, k, 0.32);
      box(G, '#f3dd9c', x + k * 0.35, hd + 0.1, k * 0.3, 0.24);
      for (let q = 0.2; q < 1; q += 0.3) box(G, LINE, x + k * q, hd + 0.5, 0.035, foot - hd - 0.6);
    }
    for (let i = 0; i < n; i++) lattice(G, night, s + i * (cw + 0.35), hd + 0.06, cw, foot - hd - 0.16, nx, ny);
    box(G, WHITE, 0, foot, w, 0.2);
    box(G, '#aaa493', 0, foot + 0.2, w, 0.05);
    for (const x of [0.1, w - 0.4]) box(G, WHITE, x, foot + 0.2, 0.3, 0.2);
  };
function sheetWall(g, e) {
  const F = ['#b88a4c', '#644a28'], // floodlit storeys
    D = ['#9c7444', '#5e4428'],
    N = ['#fff', '#fff'];
  cell(g, e, A.drumWin, D, window_(1.35, 2, 3, 6));
  cell(g, e, A.cornerWin, D, window_(0.95, 1, 3, 5));
  cell(g, e, A.upWin, F, window_(1.15, 1, 4, 5));
  cell(g, e, A.bigWin, F, window_(1.2, 1, 5, 6));
  cell(g, e, A.lowWin, F, window_(0.6, 2, 4, 6, false));
  cell(g, e, A.lowOne, F, window_(0.6, 1, 5, 6, false));
  // south and north door: dark blue-grey, carved, brass foot
  cell(g, e, A.door, F, (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    box(G, '#4d8d6c', 0.4, 0.2, w - 0.8, 0.12);
    box(G, '#45565f', 0.4, 0.32, w - 0.8, h);
    for (const x of [0.4, w / 2 + 0.02])
      for (let j = 0; j < 4; j++) {
        const a = (w - 0.8) / 2 - 0.02;
        box(G, '#33424c', x + 0.08, 0.42 + j * 0.72, a - 0.16, 0.64);
        shape(G, '#5d707b', [
          [x + a / 2, 0.46 + j * 0.72],
          [x + a - 0.14, 0.74 + j * 0.72],
          [x + a / 2, 1.02 + j * 0.72],
          [x + 0.14, 0.74 + j * 0.72],
        ]);
      }
    box(G, '#c9a04a', 0.4, h - 0.18, w - 0.8, 0.18);
    for (const s of [-0.1, 0.05]) box(G, '#d9b45c', w / 2 + s, 1.7, 0.05, 0.5);
  });
  // west door under its big fanlight
  cell(g, e, A.west, ['#f0e2cc', '#e2b878'], (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    const c = w / 2,
      y = 2.55,
      glass = n ? '#e8963e' : '#2a3136';
    for (const [r, k] of [
      [2.3, WHITE],
      [2.12, glass],
      [1.45, WHITE],
      [1.25, glass],
    ]) {
      G.fillStyle = k;
      G.beginPath();
      G.arc(c, y, r, PI, 0);
      G.fill();
    }
    for (let i = 0; i <= 12; i++) {
      const a = (PI * i) / 12,
        p = (r, b = a) => [c - cos(b) * r, y - sin(b) * r];
      stroke(G, WHITE, 0.07, [p(0.35), p(1.25)]);
      if (i < 12) {
        stroke(G, WHITE, 0.06, [p(1.45), p(2.12, a + PI / 12)]);
        stroke(G, WHITE, 0.06, [p(2.12), p(1.45, a + PI / 12)]);
      }
      if (i % 4 === 0) stroke(G, WHITE, 0.2, [p(1.4), p(2.2)]);
    }
    box(G, WHITE, 0, y - 0.02, w, h);
    for (const x of [0.3, w - 0.85]) lattice(G, n, x, y + 0.2, 0.55, 2.4, 1, 6);
    lattice(G, n, c - 1.05, y + 0.12, 2.1, 0.32, 6, 1);
    for (const s of [0, 1]) {
      const x = c - 1.05 + s * 1.07;
      box(G, '#e4e8ea', x, y + 0.5, 1.03, h);
      lattice(G, n, x + 0.12, y + 0.62, 0.8, 1.3, 2, 3);
      box(G, '#b9c0c3', x + 0.12, y + 2.1, 0.8, 0.85);
      box(G, '#e4e8ea', x + 0.18, y + 2.16, 0.68, 0.73);
    }
    box(G, '#7f868a', c - 0.02, y + 0.5, 0.04, h);
  });
  cell(g, e, A.dormer, ['#e8cfa0', '#c09a62'], (G, n, w, h) => {
    box(G, WALL, -1, -1, w + 2, h + 2);
    for (const x of [0, w - 0.4]) {
      box(G, WHITE, x, 0.5, 0.4, h);
      box(G, '#d7ac4c', x + 0.08, 0.6, 0.24, 0.3);
    }
    const c = w / 2;
    for (const [r, k] of [
      [0.52, WHITE],
      [0.4, n ? '#8a5a2a' : '#232a30'],
    ]) {
      G.fillStyle = k;
      G.beginPath();
      G.arc(c, 0.75, r, PI, 0);
      G.fill();
      G.fillRect(c - r, 0.74, 2 * r, 2.1);
    }
    for (let j = 0; j < 7; j++)
      for (const s of [-1, 1])
        stroke(G, WHITE, 0.05, [
          [c - s * 0.4, 0.55 + j * 0.33],
          [c + s * 0.4, 0.88 + j * 0.33],
        ]);
    box(G, WHITE, 0.3, 2.84, w - 0.6, 0.14);
  });
  cell(g, e, A.grid, ['#e8cda4', '#d8b88c'], (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    box(G, RED, 0.3, 0.4, 1.4, 1.2);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(G, WHITE, 0.4 + i * 0.44, 0.5 + j * 0.37, 0.32, 0.26);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(G, RED, 0.48 + i * 0.44, 0.57 + j * 0.37, 0.16, 0.12);
  });
  cell(g, e, A.lantern, ['#f0c0a0', '#e09878'], (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    box(G, '#d8414e', 0.12, 0.1, w - 0.24, 0.6);
    box(G, '#e8707a', 0.2, 0.18, w - 0.4, 0.44);
    box(G, '#d8414e', 0.1, 0.8, w - 0.2, 0.1);
  });
  cell(g, e, A.pil, D, (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    for (const x of [0.28, 0.58, 0.88]) {
      box(G, OCHRE, x, 0.4, 0.13, 2.6);
      box(G, OCHRE, x, 3.2, 0.13, 1.5);
    }
  });
  cell(g, e, A.panel, D, (G, n, w, h) => {
    box(G, WALL, -1, -1, w + 2, h + 2);
    G.strokeStyle = WHITE;
    G.lineWidth = 0.09;
    G.strokeRect(0.25, 0.3, w - 0.5, h - 0.6);
    G.strokeStyle = '#cdb98a';
    G.lineWidth = 0.03;
    G.strokeRect(0.32, 0.37, w - 0.64, h - 0.74);
  });
  cell(g, e, A.bal, D, (G, n, w, h) => {
    box(G, '#4a4039', -1, -1, w + 2, h + 2);
    box(G, WHITE, 0, 0, w, 0.16);
    box(G, WHITE, 0, h - 0.18, w, 0.3);
    for (let x = 0.06; x < w; x += 0.24) {
      box(G, WHITE, x + 0.03, 0.1, 0.07, h - 0.2);
      box(G, WHITE, x, 0.4, 0.13, 0.32);
    }
  });
  cell(g, e, A.gilt, ['#e0b070', '#c89858'], (G, n, w, h) => {
    box(G, '#a8604a', -1, -1, w + 2, h + 2);
    for (let x = 0; x < w + 0.1; x += 0.2) box(G, '#dcb45c', x - 0.02, 0, 0.045, h);
    for (let y = 0.02; y < h; y += 0.2) box(G, '#dcb45c', 0, y, w, 0.045);
    for (let x = 0; x < w; x += 0.4)
      for (let y = 0.02; y < 0.8; y += 0.4) {
        box(G, '#f1d07e', x + 0.13, y + 0.13, 0.16, 0.16);
      }
    box(G, '#e6c068', 0, 0, w, 0.09);
    box(G, '#e6c068', 0, h - 0.08, w, 0.09);
  });
  // eaves: a white board, a red line, teeth. The thin blue line beside the red one is left out: together they blur to purple
  cell(g, e, A.dentil, ['#b89562', '#7c6240'], (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    box(G, RED, 0, 0.13, w, 0.055);
    for (let x = 0; x < w; x += 0.2) box(G, '#9c9686', x, 0.27, 0.09, 0.15);
  });
  cell(g, e, A.stripe, ['#b89562', '#7c6240'], (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    box(G, GREEN, 0, -0.1, w, 0.16);
    box(G, BLUE, 0, 0.1, w, 0.1);
    box(G, RED, 0, 0.24, w, 0.12);
  });
  cell(g, e, A.toothRed, ['#b89562', '#7c6240'], (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    for (let x = 0; x < w; x += 0.25) box(G, RED, x, 0.1, 0.13, 0.2);
  });
  // cast lace along the roof edge; the gaps show the roof behind it
  cell(g, e, A.lace, ['#7a6446', '#5a4a34'], (G, n, w, h) => {
    box(G, n ? '#234035' : '#8cc9b1', -1, -1, w + 2, h + 2);
    box(G, WHITE, 0, h - 0.1, w, 0.2);
    box(G, WHITE, 0, 0.02, w, 0.07);
    for (let x = 0; x < w - 0.1; x += 0.6) {
      box(G, WHITE, x - 0.03, 0, 0.06, h);
      for (const [r, X, Y] of [
        [0.15, 0.3, 0.3],
        [0.08, 0.1, 0.17],
        [0.08, 0.5, 0.17],
        [0.08, 0.1, 0.43],
        [0.08, 0.5, 0.43],
      ]) {
        G.strokeStyle = WHITE;
        G.lineWidth = 0.055;
        G.beginPath();
        G.arc(x + X, Y, r, 0, 7);
        G.stroke();
      }
    }
  });
  cell(g, e, A.corner, D, (G, n, w, h) => {
    box(G, WHITE, -1, -1, w + 2, h + 2);
    box(G, OCHRE, 0.2, 0.2, 0.6, 0.6);
    box(G, WALL, 0.28, 0.28, 0.44, 0.44);
  });
  // carved rosette for the tympana
  cell(g, e, A.fan, F, (G, n, w, h) => {
    box(G, WALL, -1, -1, w + 2, h + 2);
    for (const [r, c] of [
      [0.58, WHITE],
      [0.44, LINE],
      [0.4, WHITE],
      [0.26, WALL],
    ]) {
      G.fillStyle = c;
      G.beginPath();
      G.arc(0.6, 0.6, r, 0, 7);
      G.fill();
    }
  });
  // one side of an onion: seams dark, the sky's light down the middle, darker where it turns under
  cell(g, e, A.gore, ['#e8b468', '#a87a40'], (G) => {
    const q = G.createLinearGradient(0, 0, 1, 0);
    for (const [k, c] of [
      [0, '#8c6a26'],
      [0.07, '#bd9840'],
      [0.36, '#d6b053'],
      [0.52, '#f0d892'],
      [0.68, '#d2ab4e'],
      [0.93, '#b18a36'],
      [1, '#8c6a26'],
    ])
      q.addColorStop(k, c);
    box(G, q, -1, -1, 3, 3);
    const v = G.createLinearGradient(0, 0, 0, 1);
    v.addColorStop(0, 'rgba(110,70,10,0)');
    v.addColorStop(0.72, 'rgba(110,70,10,0)');
    v.addColorStop(1, 'rgba(110,70,10,.45)');
    box(G, v, -1, -1, 3, 3);
  });
  // the pattern laid in the paving
  cell(g, e, A.ornament, ['#5a4c3c', '#5a4c3c'], (G, n, w, h) => {
    box(G, '#a39b8e', -1, -1, w + 2, h + 2);
    const c = w / 2,
      dia = (x, y, k, col) =>
        shape(G, col, [
          [x, y - k],
          [x + k, y],
          [x, y + k],
          [x - k, y],
        ]);
    G.strokeStyle = '#dcd8ce';
    G.lineWidth = 0.16;
    G.strokeRect(0.2, 0.2, w - 0.4, h - 0.4);
    for (const x of [-1, 0, 1])
      for (const y of [-1, 0, 1]) {
        dia(c + x * 1.55, c + y * 1.55, 0.86, '#dcd8ce');
        dia(c + x * 1.55, c + y * 1.55, 0.58, '#8d857a');
        dia(c + x * 1.55, c + y * 1.55, 0.3, '#dcd8ce');
      }
  });
  const glow = {
    gold: ['#e8b468', '#a87a40'],
    wall: ['#b88a4c', '#644a28'],
    white: ['#bfa273', '#75593a'],
    plinth: ['#6a4030', '#6a4030'],
    dark: ['#604020', '#302010'],
  };
  for (const k in SW) cell(g, e, A[k], glow[k] || ['#d0a070', '#a07850'], (G) => box(G, SW[k], -1, -1, 3, 3));
}
/* harlequin tiles. Rows from the foot up: white ones with a small brown motif between rows of one colour each */
const tiles = (pw, ph, colours, s) => (G, n, w, h) => {
  box(G, CREAM, -1, -1, w + 2, h + 2);
  for (let r = 0; r * ph * 0.5 < h + ph; r++)
    for (let i = -5; i <= 5; i++) {
      const odd = r % 2,
        x = w / 2 + (i + (odd ? 0.5 : 0)) * pw,
        y = h - (r * ph) / 2,
        d = (k) => [
          [x, y - (ph / 2) * k],
          [x + (pw / 2) * k, y],
          [x, y + (ph / 2) * k],
          [x - (pw / 2) * k, y],
        ];
      shape(G, '#8d6b45', d(1));
      shape(G, odd ? CREAM : colours[(r / 2) % colours.length], d(0.94));
      if (odd) {
        for (const [a, b] of [
          [0, 0],
          [0.13, 0],
          [-0.13, 0],
          [0, 0.15],
          [0, -0.15],
        ])
          box(G, '#a68a64', x + a * s - 0.04 * s, y + b * s - 0.04 * s, 0.08 * s, 0.08 * s);
      }
    }
};
/* the fans that ring every dome. r: rim, white teeth, blue field, petals, inner half circle */
const fan = (petals, inner) => (G, n, w, h) => {
  const half = (rr, c) => {
    G.fillStyle = c;
    G.beginPath();
    G.ellipse(w / 2, h, (rr * w) / 2, rr * h, 0, PI, 0);
    G.fill();
  };
  box(G, '#f7e0a4', -1, -1, w + 2, h + 2);
  half(0.99, WHITE);
  half(0.955, petals ? '#f5d48c' : WHITE);
  half(0.84, '#c8a765');
  half(0.82, WHITE);
  const p = (a, r) => [w / 2 - (cos(a) * r * w) / 2, h - sin(a) * r * h];
  for (let i = 0; i < 44; i++) {
    const a = (PI * (i + 0.5)) / 44;
    stroke(G, '#5f7f98', w * 0.004, [p(a, 0.76), p(a, 0.81)]);
  }
  half(0.76, BLUE);
  if (petals) {
    half(0.62, WHITE);
    for (let i = 0; i < petals; i++) {
      const a = (PI * (i + 0.5)) / petals,
        [x, y] = p(a, 0.6);
      G.fillStyle = WHITE;
      G.beginPath();
      G.arc(x, y, (w * 0.62) / petals / 1.15, 0, 7);
      G.fill();
    }
    for (let i = 0; i < petals; i++) {
      const a = (PI * (i + 0.5)) / petals,
        k = 1.05 / petals;
      G.fillStyle = '#e3483f';
      G.beginPath();
      [
        p(a - k * 0.95, 0.4),
        p(a - k * 1.05, 0.58),
        p(a - k * 0.6, 0.665),
        p(a, 0.69),
        p(a + k * 0.6, 0.665),
        p(a + k * 1.05, 0.58),
        p(a + k * 0.95, 0.4),
      ].forEach((q, j) => (j ? G.lineTo(...q) : G.moveTo(...q)));
      G.fill();
    }
    half(0.41, '#b9b3a2');
    half(0.4, WHITE);
  } else half(0.56, WHITE);
  if (inner === 'glass') {
    half(0.27, n ? '#d88a3a' : '#23292e');
    for (let i = 0; i <= 8; i++) {
      stroke(G, WHITE, 0.045, [p((PI * i) / 8, 0), p((PI * i) / 8, 0.27)]);
      if (i < 7) stroke(G, WHITE, 0.045, [p((PI * i) / 8, 0.27), p((PI * (i + 2)) / 8, 0.17)]);
    }
  } else {
    half(petals ? 0.3 : 0.5, petals ? BLUE : '#8fc3e4');
    half(petals ? 0.24 : 0.36, WHITE);
    half(petals ? 0.18 : 0.3, '#e3483f');
  }
};
function sheetTile(g, e) {
  const dim = ['#6a5636', '#2c2620'],
    bright = ['#ffe2b0', '#d8b078'];
  cell(g, e, K.main, dim, tiles(1.12, 1.36, [TEAL, RED, BLUE], 1));
  cell(g, e, K.small, dim, tiles(1.02, 1.3, [TEAL, BLUE], 1));
  cell(g, e, K.tent, ['#8a6c40', '#4a3a28'], tiles(1.14, 1.62, [BLUE, TEAL, RED], 1));
  cell(g, e, K.kMain, ['#c89a5c', '#9a7440'], fan(11, 'glass'));
  cell(g, e, K.kSmall, bright, fan(9, 'rings'));
  cell(g, e, K.kTower, bright, fan(0, 'rings'));
}

/* ---------- geometry ---------- */
const uvOf = ([x, y, w, h], a = 0, b = 0, c = 1, d = 1) => {
  const u0 = (x + w * a) / 512,
    u1 = (x + w * c) / 512,
    v0 = 1 - (y + h * (1 - b)) / 512,
    v1 = 1 - (y + h * (1 - d)) / 512;
  return [u0, v0, u1, v0, u1, v1, u0, v1];
};
const flatUV = {};
for (const k in SW) flatUV[k] = uvOf(A[k], 0.4, 0.05, 0.6, 0.95);

/* A wall you look at from outside: u to the right, y up, o out of it. a: the way it faces, 0 south, PI/2 east */
class Face {
  constructor(B, cx, cz, a, d = 0) {
    Object.assign(this, { B, cx, cz, a, d, s: sin(a), c: cos(a) });
    this.n = [this.s, 0, this.c];
  }
  p(u, y, o = 0) {
    const r = this.d + o;
    return [this.cx + this.s * r + this.c * u, y, this.cz + this.c * r - this.s * u];
  }
  /* flat colour, corners [u, y, o]; hint in the same frame */
  q(sw, a, b, c, d, h = [0, 0, 1]) {
    const B = this.B,
      H = [this.c * h[0] + this.s * h[2], h[1], this.c * h[2] - this.s * h[0]],
      P = [a, b, c, d].map((q) => this.p(...q));
    if (sw[0] === '#') B.quad('plain', ...P, H, sw);
    else B.quad('ascWall', ...P, H, '#fff', flatUV[sw]);
  }
  /* a picture from the sheet */
  pic(name, u, y, w, h, o) {
    this.B.quad(
      'ascWall',
      this.p(u - w / 2, y, o),
      this.p(u + w / 2, y, o),
      this.p(u + w / 2, y + h, o),
      this.p(u - w / 2, y + h, o),
      this.n,
      '#fff',
      uvOf(A[name]),
    );
  }
  /* a board: front, top, underside, ends. ends: '' none */
  slab(sw, u0, u1, y0, y1, o0, o1, ends = 'lr', top = sw) {
    this.q(sw, [u0, y0, o1], [u1, y0, o1], [u1, y1, o1], [u0, y1, o1]);
    this.q(top, [u0, y1, o1], [u1, y1, o1], [u1, y1, o0], [u0, y1, o0], [0, 1, 0]);
    if (y0 > 1.3) this.q(sw, [u0, y0, o1], [u1, y0, o1], [u1, y0, o0], [u0, y0, o0], [0, -1, 0]);
    if (ends.includes('l')) this.q(sw, [u0, y0, o0], [u0, y0, o1], [u0, y1, o1], [u0, y1, o0], [-1, 0, 0]);
    if (ends.includes('r')) this.q(sw, [u1, y0, o0], [u1, y0, o1], [u1, y1, o1], [u1, y1, o0], [1, 0, 0]);
  }
  /* a patterned strip along a wall, the pattern keeping its size */
  strip(name, a, b, o, h = A[name][5]) {
    const m = A[name][4],
      l = hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.ceil(l / m - 0.01);
    for (let i = 0; i < n; i++) {
      const t = i / n,
        k = (i + 1) / n,
        P = (t, dy) => this.p(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + dy, o);
      this.B.quad('ascWall', P(t, 0), P(k, 0), P(k, h), P(t, h), this.n, '#fff', uvOf(A[name], 0, 0, l / n / m, 1));
    }
  }
  /* wall under a broken line of points, a moulding along the line, a cover running back from o to back */
  gable(pts, y0, o, back, { fill = 'wall', rim = 0.42, cover, over = 0.3, trim = 'dentil' } = {}) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      if (b[0] - a[0] > 0.01) {
        if (fill) this.q(fill, [a[0], y0, o], [b[0], y0, o], [b[0], b[1], o], [a[0], a[1], o]);
        this.strip(trim, [a[0], a[1] - rim], [b[0], b[1] - rim], o + over, rim);
        this.q(
          'white',
          [a[0], a[1] - rim, o + over],
          [b[0], b[1] - rim, o + over],
          [b[0], b[1] - rim, o],
          [a[0], a[1] - rim, o],
          [0, -1, 0],
        );
      } else {
        const s = b[1] > a[1] ? -1 : 1,
          t = 0.35;
        this.q(
          'white',
          [a[0], Math.min(a[1], b[1]) - rim, o + over],
          [a[0] - s * t, Math.min(a[1], b[1]) - rim, o + over],
          [a[0] - s * t, Math.max(a[1], b[1]), o + over],
          [a[0], Math.max(a[1], b[1]), o + over],
        );
      }
      const dx = b[0] - a[0],
        dy = b[1] - a[1];
      this.q(
        cover,
        [a[0], a[1], o + over + 0.06],
        [b[0], b[1], o + over + 0.06],
        [b[0], b[1], back],
        [a[0], a[1], back],
        [-dy, dx, 0],
      );
    }
  }
}
const eight = (B, x, z, R, f, turn = 0) => {
  for (let i = 0; i < 8; i++) f(new Face(B, x, z, (i * PI) / 4 + turn, R), i);
};
/* n flat gores round an upright axis. prof: [distance to the flat, y] from the foot up */
function gores(B, x, z, prof, n, put) {
  const t = tan(PI / n);
  for (let i = 0; i < n; i++) {
    const f = new Face(B, x, z, (i * 2 * PI) / n);
    let s = 0;
    for (let j = 0; j + 1 < prof.length; j++) {
      const [r0, y0] = prof[j],
        [r1, y1] = prof[j + 1],
        l = hypot(r1 - r0, y1 - y0);
      put(
        f,
        [f.p(-r0 * t, y0, r0), f.p(r0 * t, y0, r0), f.p(r1 * t, y1, r1), f.p(-r1 * t, y1, r1)],
        [r0 * t, r1 * t, s, s + l],
        [f.s * (y1 - y0), r0 - r1, f.c * (y1 - y0)],
        j,
      );
      s += l;
    }
  }
}
const goldGores = (B, x, z, prof, n = 8) =>
  gores(B, x, z, prof, n, (f, q, m, h, j) =>
    B.quad('ascWall', ...q, h, '#fff', uvOf(A.gore, 0, j / (prof.length - 1), 1, (j + 1) / (prof.length - 1))),
  );
const swGores = (B, x, z, prof, cols, n = 8) =>
  gores(B, x, z, prof, n, (f, q, m, h, j) =>
    cols[j][0] === '#'
      ? B.quad('plain', ...q, h, cols[j])
      : B.quad('ascWall', ...q, h, '#fff', flatUV[cols[j]] || uvOf(A[cols[j]])),
  );
function tiled(B, x, z, prof, n, sheet) {
  const [, , , , mw, mh] = K[sheet];
  gores(B, x, z, prof, n, (f, q, [a, b, s, t], h) => {
    const U = (m) => (K[sheet][0] + (K[sheet][2] * (m + mw / 2)) / mw) / 512,
      V = (m) => 1 - (K[sheet][1] + K[sheet][3] * (1 - m / mh)) / 512;
    B.quad('ascTile', ...q, h, '#fff', [U(-a), V(s), U(a), V(s), U(b), V(t), U(-b), V(t)]);
  });
}
/* raised bands where the gores meet */
function ribs(B, x, z, prof, n, w, mat = 'gold', turn = PI / n) {
  const k = 1 / cos(PI / n);
  for (let i = 0; i < n; i++) {
    const f = new Face(B, x, z, (i * 2 * PI) / n + turn);
    for (let j = 0; j + 1 < prof.length; j++) {
      const [r0, y0] = prof[j],
        [r1, y1] = prof[j + 1];
      for (const s of [-1, 1])
        f.q(
          mat,
          [0, y0 + 0.05, r0 * k + 0.09],
          [0, y1 + 0.05, r1 * k + 0.09],
          [s * w, y1, r1 * k - w * 0.38 + 0.03],
          [s * w, y0, r0 * k - w * 0.38 + 0.03],
          [s * 0.5, r0 - r1, y1 - y0 + 0.1],
        );
    }
  }
}
/* one round-headed fan standing on a cornice, with its green barrel roof */
function koko(f, u, y, a, b, sheet, o, back, n) {
  const [, , , , mw, mh] = K[sheet],
    P = (i) => [u - cos((PI * i) / n) * a, sin((PI * i) / n) * b],
    uv = (i) => {
      const c = (0.5 - cos((PI * i) / n) / 2) * 0.99 + 0.005,
        s = sin((PI * i) / n) * 0.99;
      return [(K[sheet][0] + K[sheet][2] * c) / 512, 1 - (K[sheet][1] + K[sheet][3] * (1 - s)) / 512];
    },
    o0 = [(K[sheet][0] + K[sheet][2] / 2) / 512, 1 - (K[sheet][1] + K[sheet][3]) / 512];
  for (let i = 0; i < n; i++) {
    const p = P(i),
      q = P(i + 1);
    f.B.quad(
      'ascTile',
      f.p(u, y, o),
      f.p(p[0], y + p[1], o),
      f.p(q[0], y + q[1], o),
      f.p(q[0], y + q[1], o),
      f.n,
      '#fff',
      [...o0, ...uv(i), ...uv(i + 1), ...uv(i + 1)],
    );
    const m = (i + 0.5) / n;
    f.q(
      'green',
      [p[0], y + p[1], o + 0.1],
      [q[0], y + q[1], o + 0.1],
      [q[0], y + q[1], back],
      [p[0], y + p[1], back],
      [-cos(PI * m), sin(PI * m), 0],
    );
  }
}
/* gold cross seen broad from the west, guyed by four chains to the neck of the onion */
function cross(B, x, y, z, h, w, foot, r, chains = true) {
  const west = new Face(B, x, z, -PI / 2),
    g = (a, b, c, d, e) => {
      west.slab('gold', b - e / 2, b + e / 2, a, a + d, -c / 2, c / 2);
      west.q(
        'gold',
        [b - e / 2, a, -c / 2],
        [b + e / 2, a, -c / 2],
        [b + e / 2, a + d, -c / 2],
        [b - e / 2, a + d, -c / 2],
        [0, 0, -1],
      );
    };
  g(y, 0, 0.12, h, 0.12);
  g(y + h * 0.66, 0, 0.1, 0.13, w * 2);
  g(y + h * 0.82, 0, 0.1, 0.1, w * 0.9);
  g(y + h * 0.42, 0, 0.1, 0.1, w);
  for (const [a, b] of [
    [h * 0.66, w],
    [h * 0.66, -w],
    [h * 0.98, 0],
    [h * 0.82, w * 0.42],
    [h * 0.82, -w * 0.42],
  ])
    g(y + a - 0.09, b, 0.14, 0.3, 0.3);
  // the open diamond of rays round the crossing
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      for (const d of [-1, 1])
        B.quad(
          'ascWall',
          [x, y + h * 0.68, z + s * w * 0.72],
          [x, y + h * 0.68 + 0.12, z + s * w * 0.72],
          [x, y + h * (0.68 + t * 0.22) + 0.06, z],
          [x, y + h * (0.68 + t * 0.22) - 0.06, z],
          [d, 0, 0],
          '#fff',
          flatUV.gold,
        );
  if (chains)
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const a = [x, y + h * 0.66, z + s * w * 0.95],
          b = [x + t * r * 0.72, foot, z + s * r * 0.72];
        for (const d of [-1, 1])
          B.quad('ascWall', a, [a[0], a[1], a[2] + 0.05], [b[0], b[1], b[2] + 0.05], b, [d, 0, 0], '#fff', flatUV.gold);
      }
}
const ONION = [
  [0.5, 0],
  [0.86, 0.09],
  [1, 0.22],
  [0.98, 0.34],
  [0.82, 0.47],
  [0.55, 0.59],
  [0.33, 0.7],
  [0.21, 0.82],
  [0.15, 1],
];
function onion(B, x, y, z, r, h) {
  const p = ONION.map(([a, b]) => [a * r, y + b * h]);
  goldGores(B, x, z, p);
}
const ball = (B, x, y, z, r) =>
  goldGores(
    B,
    x,
    z,
    [
      [0.02, y - r],
      [r * 0.75, y - r * 0.65],
      [r, y],
      [r * 0.75, y + r * 0.65],
      [0.02, y + r],
    ],
    6,
  );

/* The upper parts below are drawn in the proportions first read from the photo, which came out too tall. Each stage is
   brought to its real height here: [height as drawn, metres above the floor line], measured on side-2023.jpg with the
   solved camera. A Batch that moves every point it is given; near and far versions go through the same table. */
const STAGES = {
  main: [
    [14, 14], // foot of the drum
    [17, 16.2], // sill
    [24.3, 22.5], // foot of the fans
    [32.6, 30.5], // top of the tiles
    [35.75, 32.8], // foot of the onion
    [39.35, 35.7], // ball
    [43.5, 39.5],
  ],
  corner: [
    [12, 12],
    [14.55, 14.3],
    [19.2, 18],
    [25.2, 23.5],
    [26.85, 25.1],
    [30.3, 28.5],
    [34.7, 32],
  ],
  tower: [
    [12.5, 12.5],
    [16.3, 15.6], // belfry floor
    [20.5, 19.2],
    [21.33, 19.9], // lower fans
    [24.53, 22.8], // upper fans
    [27.55, 26.2], // sill of the dormers
    [33.3, 31.2],
    [34.45, 32.1], // upper neck
    [37.6, 35], // big onion
    [41.1, 37.6],
    [42.7, 39.3], // small onion
    [45, 41.4], // ball
    [50.5, 45],
  ],
};
function staged(B, table) {
  const Y = (y) => {
      let i = 0;
      while (i < table.length - 2 && y > table[i + 1][0]) i++;
      const [[a, p], [b, q]] = [table[i], table[i + 1]];
      return y <= a ? y - a + p : p + ((y - a) * (q - p)) / (b - a);
    },
    v = ([x, y, z]) => [x, Y(y), z];
  return {
    quad: (m, a, b, c, d, ...rest) => B.quad(m, v(a), v(b), v(c), v(d), ...rest),
    box: (m, x, y, z, w, h, ...rest) => B.box(m, x, Y(y), z, w, Y(y + h) - Y(y), ...rest),
    lathe: (m, x, z, prof, ...rest) =>
      B.lathe(
        m,
        x,
        z,
        prof.map(([r, y]) => [r, Y(y)]),
        ...rest,
      ),
    cyl: (m, x, y, z, r, h, ...rest) => B.cyl(m, x, Y(y), z, r, Y(y + h) - Y(y), ...rest),
  };
}

const MAIN = [
    [6.95, 24.3],
    [6.85, 25.7],
    [6.55, 27.1],
    [5.95, 28.5],
    [5.05, 29.8],
    [3.95, 31],
    [2.95, 31.9],
    [2.4, 32.6],
  ],
  SMALL = [
    [3.5, 19.2],
    [3.48, 20.5],
    [3.28, 21.8],
    [2.88, 22.8],
    [2.32, 23.7],
    [1.62, 24.5],
    [0.95, 25.2],
  ],
  TENT = [
    [3.22, 24.6],
    [2.6, 27.3],
    [0.98, 34.6],
  ],
  CORNERS = [
    [9.5, 9.9],
    [-9.3, 10],
    [-9.2, -9.9],
    [9.5, -9.85],
  ],
  TX = -22.4, // bell tower: OpenStreetMap says -21.5, the photo -23
  TZ = 0.3;

/* everything above the roofs. lo: the cheap version */
function domes(batch, lo) {
  let B = staged(batch, STAGES.main);
  // --- main drum and dome
  eight(B, 0, 0, 7, (f) => {
    const w = 7 * T8;
    f.q('wall', [-w, 14, 0], [w, 14, 0], [w, 24, 0], [-w, 24, 0]);
    const ring = (sw, y0, y1, o, top = sw) => f.slab(sw, -(7 + o) * T8, (7 + o) * T8, y0, y1, 0, o, '', top);
    ring('white', 23.75, 24.3, 0.62, 'green');
    koko(f, 0, 24.28, 7.42 * T8, 2.75, 'kMain', 0.42, -1.5, lo ? 6 : 12);
    if (lo) return f.pic('drumWin', 0, 17.1, 4.1, 5.8, 0.06);
    f.strip('dentil', [-7.4 * T8, 23.3], [7.4 * T8, 23.3], 0.4, 0.46);
    ring('white', 23.3, 23.75, 0.38);
    ring('white', 16.2, 16.62, 0.3);
    f.strip('stripe', [-7.32 * T8, 16.2], [7.32 * T8, 16.2], 0.32, 0.42);
    f.pic('panel', 0, 14.85, 4.6, 1.3, 0.05);
    f.pic('drumWin', 0, 17, 4.1, 5.75, 0.08);
    f.slab('white', -2.05, 2.05, 17.1, 17.32, 0, 0.28);
    f.slab('white', -2.1, 2.1, 21.42, 21.62, 0, 0.3);
    for (const s of [-1, 1]) {
      f.slab('white', s * 2.52 - 0.5, s * 2.52 + 0.5, 16.62, 22.2, 0, 0.2);
      f.pic('pil', s * 2.52, 16.8, 0.98, 5.3, 0.22);
      f.slab('wall', s * 2.52 - 0.52, s * 2.52 + 0.52, 22.2, 23.3, 0, 0.24);
      f.pic('corner', s * 2.52, 22.3, 0.9, 0.85, 0.26);
      f.slab('red', s * 2.52 - 0.55, s * 2.52 + 0.55, 23.14, 23.3, 0, 0.3);
    }
  });
  tiled(B, 0, 0, MAIN, 8, 'main');
  ribs(B, 0, 0, MAIN, 8, 0.17);
  swGores(
    B,
    0,
    0,
    [
      [2.55, 32.35],
      [2.62, 32.75],
      [2.62, 32.95],
      [2.72, 32.95],
      [2.72, 33.2],
      [0, 33.21],
    ],
    ['red', 'blue', 'white', 'white', 'white'],
  );
  // gallery with its gilt lattice, red and white neck, red collar
  eight(B, 0, 0, 2.5, (f) => {
    f.pic('gilt', 0, 33.2, 5 * T8, 1.05, 0);
    if (!lo) {
      f.slab('gold', -2.5 * T8, 2.5 * T8, 34.22, 34.3, -0.06, 0.03, '');
      const b = 2.5 * T8;
      f.q('gold', [-b, 33.2, -0.03], [b, 33.2, -0.03], [b, 34.25, -0.03], [-b, 34.25, -0.03], [0, 0, -1]);
    }
  });
  swGores(
    B,
    0,
    0,
    [
      [1.15, 33.2],
      [1.15, 35.2],
      [1.5, 35.35],
      [1.5, 35.75],
      [0.6, 35.8],
    ],
    ['lantern', 'red', 'red', 'red'],
  );
  onion(B, 0, 35.75, 0, 1.4, 3.3);
  ball(B, 0, 39.35, 0, 0.36);
  cross(B, 0, 39.6, 0, 3.9, 0.62, 36, 1.5, !lo);

  // --- four corner drums
  B = staged(batch, STAGES.corner);
  for (const [x, z] of CORNERS) {
    eight(B, x, z, 3.55, (f) => {
      const w = 3.55 * T8,
        ring = (sw, y0, y1, o, top = sw) => f.slab(sw, -(3.55 + o) * T8, (3.55 + o) * T8, y0, y1, 0, o, '', top);
      f.q('wall', [-w, 12, 0], [w, 12, 0], [w, 19, 0], [-w, 19, 0]);
      ring('white', 18.85, 19.2, 0.46, 'green');
      koko(f, 0, 19.18, 3.86 * T8, 1.65, 'kSmall', 0.32, -0.9, lo ? 5 : 8);
      f.pic('cornerWin', 0, 14.55, 2.05, 3.95, 0.06);
      if (lo) return;
      f.strip('dentil', [-3.85 * T8, 18.42], [3.85 * T8, 18.42], 0.3, 0.43);
      ring('white', 18.42, 18.85, 0.28);
      ring('white', 13.95, 14.35, 0.24);
      f.strip('stripe', [-3.81 * T8, 13.95], [3.81 * T8, 13.95], 0.26, 0.4);
      f.pic('panel', 0, 12.95, 2.5, 0.95, 0.04);
      f.slab('white', -1.03, 1.03, 14.65, 14.82, 0, 0.2);
      f.slab('white', -1.06, 1.06, 17.42, 17.58, 0, 0.2);
    });
    tiled(B, x, z, SMALL, 8, 'small');
    ribs(B, x, z, SMALL, 8, 0.11);
    swGores(
      B,
      x,
      z,
      [
        [1.18, 25],
        [1.25, 25.35],
        [0.86, 25.4],
        [0.8, 26.35],
        [1.2, 26.45],
        [1.25, 26.85],
        [0.5, 26.9],
      ],
      ['red', 'red', 'lantern', 'red', 'red', 'red'],
    );
    onion(B, x, 26.85, z, 1.12, 3.2);
    ball(B, x, 30.3, z, 0.29);
    cross(B, x, 30.5, z, 4.2, 0.55, 26.9, 1.2, !lo);
  }

  // --- bell tower
  B = staged(batch, STAGES.tower);
  const four = (d, f) => {
    for (let i = 0; i < 4; i++) f(new Face(B, TX, TZ, (i * PI) / 2, d), i);
  };
  four(3.75, (f) => {
    const W = 3.75,
      ring = (sw, y0, y1, o, top = sw) => f.slab(sw, -W - o, W + o, y0, y1, 0, o, '', top);
    f.q('wall', [-W, 12.5, 0], [W, 12.5, 0], [W, 16.3, 0], [-W, 16.3, 0]);
    ring('white', 15.35, 15.7, 0.35, 'teal');
    ring('white', 16.1, 16.35, 0.18, 'teal');
    // corner piers and the two slim ones
    for (const s of [-1, 1]) {
      f.slab('wall', s * 3 - 0.75, s * 3 + 0.75, 16.3, 20.5, -1.5, 0);
      f.slab('wall', s * 1.42 - 0.44, s * 1.42 + 0.44, 16.3, 20.5, -0.9, -0.04);
      if (lo) continue;
      for (const [u, w] of [
        [3, 0.78],
        [1.42, 0.48],
      ]) {
        f.slab('white', s * u - w, s * u + w, 19.7, 19.9, -0.3, 0.1);
        f.slab('white', s * u - w, s * u + w, 16.35, 16.8, -0.3, 0.08);
        f.pic('corner', s * u, 17.1, w * 1.5, 2.4, 0.03);
      }
      f.pic('bal', s * 2.05, 16.4, 0.5, 1.15, -0.4);
    }
    f.pic('bal', 0, 16.4, 2, 1.15, -0.35);
    f.q('wall', [-W, 20.4, 0], [W, 20.4, 0], [W, 24.1, 0], [-W, 24.1, 0]);
    ring('white', 20.95, 21.35, 0.4, 'green');
    ring('white', 24.05, 24.55, 0.5, 'green');
    for (const y of [21.33, 24.53])
      for (const u of [-2.55, 0, 2.55]) koko(f, u, y, 1.26, 1.36, 'kTower', 0.24, y > 23 ? -1.3 : -0.05, lo ? 5 : 8);
    if (lo) return;
    f.strip('dentil', [-W - 0.28, 20.5], [W + 0.28, 20.5], 0.3, 0.45);
    f.strip('dentil', [-W - 0.35, 23.6], [W + 0.35, 23.6], 0.37, 0.45);
    ring('white', 20.5, 20.95, 0.28);
    ring('white', 23.6, 24.05, 0.35);
  });
  B.quad(
    'ascWall',
    [TX - 3.7, 16.32, TZ - 3.7],
    [TX + 3.7, 16.32, TZ - 3.7],
    [TX + 3.7, 16.32, TZ + 3.7],
    [TX - 3.7, 16.32, TZ + 3.7],
    [0, 1, 0],
    '#fff',
    flatUV.teal,
  );
  B.quad(
    'ascWall',
    [TX - 3.7, 20.45, TZ - 3.7],
    [TX + 3.7, 20.45, TZ - 3.7],
    [TX + 3.7, 20.45, TZ + 3.7],
    [TX - 3.7, 20.45, TZ + 3.7],
    [0, -1, 0],
    '#fff',
    flatUV.dark,
  );
  if (!lo)
    for (const [x, z, r] of [
      [0, 0, 0.75],
      [1.7, 1.4, 0.4],
      [-1.7, 1.4, 0.4],
      [1.7, -1.4, 0.32],
      [-1.7, -1.4, 0.32],
    ]) {
      const y = 19.2 - r * 1.7;
      B.lathe(
        'plain',
        TX + x,
        TZ + z,
        [
          [r, y],
          [r * 0.72, y + r * 0.5],
          [r * 0.55, y + r * 1.3],
          [0.05, y + r * 1.7],
        ],
        10,
        '#6b5530',
      );
      B.box('plain', TX + x, y + r * 1.65, TZ + z, 0.07, 20.45 - y - r * 1.65, 0.07, '#3a3029');
    }
  tiled(B, TX, TZ, TENT, 4, 'tent');
  ribs(B, TX, TZ, TENT, 4, 0.17, '#f1d894');
  four(0, (f) => {
    // gabled window on each side of the tent, with a red-toothed hood and a small white cross
    const y = 27.55,
      o = 2.72;
    f.slab('white', -1.15, 1.15, y - 0.2, y, 1.4, o + 0.1);
    f.pic('dormer', 0, y, 2, 3.35, o);
    for (const s of [-1, 1]) f.q('wall', [s, y, o], [s, y + 3.4, o], [s, y + 3.4, 0.9], [s, y, 1.6], [s, 0, 0]);
    f.gable(
      [
        [-1.5, 30.7],
        [-0.95, 31],
        [0, 33.3],
        [0.95, 31],
        [1.5, 30.7],
      ],
      30.5,
      o + 0.02,
      0.7,
      { rim: 0.36, over: 0.24, cover: 'green', trim: 'toothRed' },
    );
    if (!lo) {
      f.slab('white', -0.05, 0.05, 33.2, 34.4, o, o + 0.1);
      f.slab('white', -0.34, 0.34, 33.85, 33.97, o, o + 0.1);
      f.slab('white', -0.2, 0.2, 34.12, 34.2, o, o + 0.1);
    }
    // turret on the corner to the right of this side
    const g = new Face(B, ...[f.p(1.72, 0, 1.72)].map((p) => [p[0], p[2]])[0], f.a);
    for (let i = 0; i < 4; i++) {
      const t = new Face(B, g.cx, g.cz, (i * PI) / 2, 0.62);
      t.slab('white', -0.62, 0.62, 28.9, 31.3, -0.1, 0, '');
      t.slab('green', -0.8, 0.8, 31.3, 31.46, 0, 0.18, '');
      const U = K.tent,
        uv = uvOf(U, 0.36, 0.312, 0.62, 0.47);
      B.quad(
        'ascTile',
        t.p(-0.76, 31.46, 0.14),
        t.p(0.76, 31.46, 0.14),
        t.p(0.56, 33, -0.06),
        t.p(-0.56, 33, -0.06),
        t.n,
        '#fff',
        uv,
      );
      if (!lo) {
        t.slab('white', -0.6, 0.6, 33, 33.12, -0.6, 0, '');
        for (const u of [-0.42, 0, 0.42]) t.slab('white', u - 0.05, u + 0.05, 33.1, 33.65, -0.1, -0.02);
        t.slab('white', -0.56, 0.56, 33.6, 33.7, -0.1, 0, '');
      } else t.slab('white', -0.56, 0.56, 33, 33.7, -0.56, 0, '');
    }
    const [sx, , sz] = f.p(2.25, 0, 2.25);
    B.cyl('plain', sx, 33, sz, 0.09, 1.9, WHITE, 4, 0.01);
  });
  four(1.02, (f) => {
    const ring = (sw, y0, y1, o, top = sw) => f.slab(sw, -1.02 - o, 1.02 + o, y0, y1, 0, o, '', top);
    f.pic('grid', 0, 35.1, 2.04, 2.1, 0);
    ring('red', 34.45, 34.7, 0.3);
    ring('green', 34.7, 34.9, 0.24);
    ring('white', 34.9, 35.2, 0.12);
    ring('white', 37.05, 37.3, 0.2);
    ring('red', 37.3, 37.65, 0.36);
  });
  B.box('plain', TX, 37.6, TZ, 2.3, 0.06, 2.3, RED);
  onion(B, TX, 37.6, TZ, 1.55, 3.9);
  swGores(
    B,
    TX,
    TZ,
    [
      [0.5, 41.1],
      [0.42, 41.3],
      [0.42, 42.3],
      [0.66, 42.45],
      [0.66, 42.7],
      [0.2, 42.75],
    ],
    ['red', 'lantern', 'red', 'red', 'red'],
  );
  onion(B, TX, 42.7, TZ, 0.8, 2);
  ball(B, TX, 45, TZ, 0.34);
  cross(B, TX, 45.3, TZ, 5.2, 0.8, 38, 1.5, !lo);
}

/* ---------- walls and roofs ---------- */
const M0 = -14.2,
  M1 = 13.9,
  Z = 14.1,
  AN = -7.4, // western arm, north and south side
  AS = 8.05,
  AM = (AN + AS) / 2,
  AX = -29.1,
  WX = -37.1;

function body(B, lo, old, ground) {
  const roofC = old ? '#566b61' : '#5fa27f',
    seamC = old ? '#465a52' : '#529272';
  /* standing-seam roof, a-b along the eave, d-c along the top; seams run up */
  const roof = (a, b, c, d, hint = [0, 1, 0]) => {
    B.quad('plain', a, b, c, d, hint, roofC);
    if (lo) return;
    const l = hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.floor(l / 1.15),
      mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t + (i === 1 ? 0.045 : 0));
    for (let i = 1; i < n; i++) {
      const t = i / n,
        w = 0.035 / l;
      B.quad('plain', mix(a, b, t - w), mix(a, b, t + w), mix(d, c, t + w), mix(d, c, t - w), hint, seamC);
    }
  };
  /* one storey of one wall between two corners, seen from outside from left to right */
  const wall = (x0, z0, x1, z1, y0, y1, { win = [], pil = [], foot, eave = 0.6 } = {}) => {
    const l = hypot(x1 - x0, z1 - z0),
      h = l / 2,
      f = new Face(B, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0));
    // the wall itself in two halves of height, so that the floodlight falls off gently
    f.q('wall', [-h, y0, 0], [h, y0, 0], [h, y1, 0], [-h, y1, 0]);
    f.slab('white', -h - eave, h + eave, y1 - 0.2, y1 + 0.06, 0, eave, 'lr', roofC);
    for (const [u, name, y, k = 1] of win) {
      const [, , , , w, wh] = A[name];
      f.pic(name, u, y, w * k, wh, 0.07);
      if (lo) continue;
      f.slab('white', u - (w * k) / 2, u + (w * k) / 2, y + 0.2, y + 0.38, 0, 0.24, '');
      f.slab(
        'white',
        u - (w * k) / 2 - 0.04,
        u + (w * k) / 2 + 0.04,
        y + wh - (name[0] === 'l' ? 0.28 : 0.78),
        y + wh - (name[0] === 'l' ? 0.1 : 0.62),
        0,
        0.26,
      );
    }
    if (foot) {
      f.slab('plinth', -h - 0.22, h + 0.22, -0.4, 0.5, 0, 0.22);
      f.slab('#8d8a84', -h - 0.3, h + 0.3, -2.8, -0.4, 0, 0.3);
      f.slab('white', -h - 0.18, h + 0.18, 0.5, 0.75, 0, 0.18);
      f.slab('teal', -h - 0.12, h + 0.12, 0.98, 1.22, 0, 0.12);
    } else if (!lo) f.slab('white', -h, h, y0 + 1.35, y0 + 1.5, 0, 0.08);
    if (!lo) {
      f.strip('dentil', [-h - 0.3, y1 - 0.64], [h + 0.3, y1 - 0.64], 0.3, 0.46);
      f.slab('white', -h - 0.28, h + 0.28, y1 - 0.64, y1 - 0.2, 0, 0.28);
    }
    for (const u of pil) {
      const b = foot ? 1.22 : y0;
      f.slab('white', u - 0.5, u + 0.5, b, y1 - 0.64, 0, 0.2);
      if (lo) continue;
      f.slab('white', u - 0.58, u + 0.58, b, b + 0.75, 0, 0.27, 'lr', 'teal');
      f.slab('white', u - 0.58, u + 0.58, y1 - 1.75, y1 - 1.6, 0, 0.3);
      f.pic('corner', u, y1 - 1.55, 0.85, 0.85, 0.22);
    }
    return f;
  };
  /* white lace standing on the roof edge, seen from both sides */
  const lace = (x0, z0, x1, z1, y) => {
    if (lo) return;
    for (const s of [0, 1]) {
      const [a, b, c, d] = s ? [x1, z1, x0, z0] : [x0, z0, x1, z1],
        l = hypot(c - a, d - b),
        f = new Face(B, (a + c) / 2, (b + d) / 2, Math.atan2(-(d - b), c - a));
      f.strip('lace', [-l / 2, y], [l / 2, y], 0.03, 0.62);
      if (s)
        for (let u = -l / 2; u < l / 2 + 0.1; u += 1.8) f.slab('white', u - 0.05, u + 0.05, y, y + 0.85, -0.05, 0.05);
    }
  };
  const L = 5.7, // eave of the lower storey
    U = 12.6, // and of the upper one
    I = 0.5; // the upper storey stands back by this much
  /* the narrow green roof between the storeys: a, b outside corners, s, t how the top corners step in along x and z */
  const band = (x0, z0, x1, z1) => {
    const l = hypot(x1 - x0, z1 - z0),
      nx = -(z1 - z0) / l,
      nz = (x1 - x0) / l,
      ux = (x1 - x0) / l,
      uz = (z1 - z0) / l,
      p = (x, z, o, e, y) => [x + nx * o + ux * e, y, z + nz * o + uz * e];
    roof(
      p(x0, z0, 0.65, -0.65, L + 0.06),
      p(x1, z1, 0.65, 0.65, L + 0.06),
      p(x1, z1, -I, -I, L + 0.9),
      p(x0, z0, -I, I, L + 0.9),
      [nx * 0.3, 1, nz * 0.3],
    );
  };

  // --- the great square under the five domes
  for (const s of [1, -1]) {
    // s = 1 the south side; the north one is its mirror image (estimated)
    const lowSide = {
        foot: 1,
        win: [
          [-10.5 * s, 'lowWin', 1.45],
          [10.4 * s, 'lowWin', 1.45],
        ],
        pil: [-13.55, 13.55],
      },
      upSide = {
        win: [
          [-10.1, 'upWin', 7.75, 0.86],
          [-4.75, 'upWin', 7.75],
          [0, 'bigWin', 7.75],
          [4.75, 'upWin', 7.75],
          [10.1, 'upWin', 7.75, 0.86],
        ],
        pil: [-13.05, -6.8, -2.85, 2.85, 6.8, 13.05],
      },
      side = (x0, x1, z, y0, y1, o) => (s > 0 ? wall(x0, z, x1, z, y0, y1, o) : wall(x1, -z, x0, -z, y0, y1, o));
    side(M0, M1, Z, -2.5, L, lowSide);
    const f = side(M0 + I, M1 - I, Z - I, L, U, upSide);
    s > 0 ? band(M0, Z, M1, Z) : band(M1, -Z, M0, -Z);
    // the stepped gable that breaks the eave, two rosettes and white lace on its top
    f.gable(
      [
        [-2.75, U],
        [-1.35, U + 1.95],
        [1.35, U + 1.95],
        [2.75, U],
      ],
      U - 0.7,
      0.35,
      -5.5,
      { rim: 0.46, cover: roofC },
    );
    if (!lo) {
      for (const u of [-0.55, 0.55]) f.pic('fan', u, U + 0.35, 0.95, 0.95, 0.4);
      for (const [w, y, h] of [
        [1.05, 0, 0.16],
        [0.7, 0.16, 0.3],
        [0.4, 0.46, 0.3],
        [0.09, 0.76, 0.85],
        [0.32, 1.15, 0.1],
      ])
        f.slab('white', -w, w, U + 1.95 + y, U + 1.95 + y + h, 0.45, 0.6);
      for (const [a, b] of [
        [-5.9, -3.1],
        [3.1, 5.9],
      ]) {
        const p = f.p(a, 0, -0.35),
          q = f.p(b, 0, -0.35);
        lace(p[0], p[2], q[0], q[2], U + 0.35);
      }
      for (const [a, b] of [
        [-13.9, -12.4],
        [12.4, 13.9],
      ]) {
        const p = f.p(a, 0, -0.35),
          q = f.p(b, 0, -0.35);
        lace(p[0], p[2], q[0], q[2], U + 0.35);
      }
    }
    porch(B, s, lo, roof, roofC, ground);
  }
  // west and east sides of the square beside the arms
  for (const [a, b] of [
    [AS, Z],
    [-Z, AN],
  ]) {
    const pil = [a > 0 ? 2.6 : -2.6],
      m = (a + b) / 2;
    wall(M0, a, M0, b, -2.5, L, { foot: 1, win: [[0, 'lowOne', 1.45]], pil });
    band(M0, a, M0, b);
    wall(M0 + I, Math.max(a, -Z + I), M0 + I, Math.min(b, Z - I), L, U, {
      win: [[0, 'upWin', 7.75, 0.86]],
      pil: [a > 0 ? 2.2 : -2.2],
    });
    void m;
  }
  wall(M1 - I, Z - I, M1 - I, -Z + I, L, U, {
    win: [
      [-10.8, 'upWin', 7.75, 0.86],
      [10.8, 'upWin', 7.75, 0.86],
    ],
    pil: [-13.05, 13.05],
  });
  // roof: four slopes up to the drum
  {
    const e = 0.62,
      x0 = M0 + I - e,
      x1 = M1 - I + e,
      z = Z - I + e,
      t = 6.9,
      y = 16,
      E = U + 0.07;
    roof([x0, E, z], [x1, E, z], [t, y, t], [-t, y, t]);
    roof([x1, E, -z], [x0, E, -z], [-t, y, -t], [t, y, -t]);
    roof([x1, E, z], [x1, E, -z], [t, y, -t], [t, y, t]);
    roof([x0, E, -z], [x0, E, z], [-t, y, t], [-t, y, -t]);
    B.quad('plain', [-t, y, t], [t, y, t], [t, y, -t], [-t, y, -t], [0, 1, 0], roofC);
  }

  // --- the western arm that carries the bell tower
  const al = (AX + M0) / 2; // its middle
  void al;
  for (const s of [1, -1]) {
    const z = s > 0 ? AS : AN,
      go = (x0, x1, zz, y0, y1, o) => (s > 0 ? wall(x0, zz, x1, zz, y0, y1, o) : wall(x1, zz, x0, zz, y0, y1, o));
    go(AX, M0, z, -2.5, L, {
      foot: 1,
      win: [
        [-4.9, 'lowWin', 1.45, 0.9],
        [0, 'lowWin', 1.45, 0.9],
        [4.9, 'lowWin', 1.45, 0.9],
      ],
      pil: [-2.45, 2.45],
    });
    s > 0 ? band(AX, z, M0, z) : band(M0, z, AX, z);
    go(AX, M0 + I, z - s * I, L, U, {
      win: [
        [-4.9, 'upWin', 7.75],
        [0, 'upWin', 7.75],
        [4.9, 'upWin', 7.75],
      ],
      pil: [-7.1, -2.45, 2.45],
    });
    const e = z - s * I + s * 0.62;
    roof([AX - 0.3, U + 0.07, e], [-7, U + 0.07, e], [-7, 16.1, AM], [AX - 0.3, 16.1, AM]);
    lace(AX, z - s * 0.6, M0, z - s * 0.6, U + 0.3);
  }
  // its west front: a gable end rising to a pointed arch with a medallion, a lower gable before it
  {
    const f = wall(AX, AN + I, AX, AS - I, L, U, {
        win: [
          [-5, 'upWin', 7.75],
          [5, 'upWin', 7.75],
          [0, 'bigWin', 7.75],
        ],
        pil: [-6.75, -3, 3, 6.75],
      }),
      side = [
        [-7.85, 12.75],
        [-3.5, 14.75],
        [-3.4, 15.15],
        [-2.65, 15.25],
        [-2.55, 15.9],
        [-2.36, 16.7],
        [-1.95, 17.45],
        [-1.35, 18.05],
        [-0.65, 18.45],
        [-0.25, 18.7],
        [0, 19.15],
      ],
      line = [
        ...side,
        ...side
          .slice(0, -1)
          .reverse()
          .map(([a, b]) => [-a, b]),
      ];
    f.gable(line, U - 0.1, 0.25, -0.5, { rim: 0.6, cover: roofC, over: 0.3 });
    // its back, seen from the tower and the park behind
    for (let i = 0; i + 1 < line.length; i++)
      f.q(
        'white',
        [line[i][0], U, -0.5],
        [line[i + 1][0], U, -0.5],
        [...line[i + 1], -0.5],
        [...line[i], -0.5],
        [0, 0, -1],
      );
    f.pic('fan', 0, 15, 2.1, 2.1, 0.32);
    // round the medallion: the broad white edge of the keel, a toothed band inside it
    const arc = (sw, r0, r1, o) => {
      const n = lo ? 8 : 16,
        p = (r, i) => [-cos((PI * i) / n) * r, 15.9 + sin((PI * i) / n) * r * 0.98, o];
      for (let i = 0; i < n; i++) f.q(sw, p(r0, i), p(r0, i + 1), p(r1, i + 1), p(r1, i));
    };
    arc('white', 1.95, 2.5, 0.6);
    arc('red', 1.88, 1.96, 0.6);
    arc('white', 1.4, 1.62, 0.36);
    if (!lo)
      for (let i = 0; i < 24; i++) {
        const a = (PI * (i + 0.5)) / 24,
          p = (r, d) => [-cos(a + d) * r, 15.9 + sin(a + d) * r, 0.36];
        f.q('white', p(1.68, -0.03), p(1.68, 0.03), p(1.8, 0.03), p(1.8, -0.03));
      }
    f.gable(
      [
        [-2.9, U],
        [0, U + 1.95],
        [2.9, U],
      ],
      U - 0.7,
      0.75,
      0.2,
      { rim: 0.5, cover: roofC, fill: 'white' },
    );
    f.slab('white', -0.08, 0.08, 19, 21, 0.1, 0.26);
    f.slab('white', -0.55, 0.55, 20.05, 20.22, 0.1, 0.26);
    f.slab('white', -0.3, 0.3, 20.5, 20.62, 0.1, 0.26);
  }
  narthex(B, lo, wall, roof, roofC, lace, L, ground);

  // --- the altar end: low rooms round a taller middle. Its real look is unknown, only the outline is sure
  {
    const x0 = M1,
      x1 = 16.2,
      x2 = 17.9,
      n = -8.85,
      s = 8.5,
      up = 15.95 - I;
    wall(x0, Z, x1, Z, -2.5, L, { foot: 1 });
    wall(x1, Z, x1, s, -2.5, L, { foot: 1, win: [[0, 'lowOne', 1.45]], pil: [-2.3] });
    wall(x1, n, x1, -Z, -2.5, L, { foot: 1, win: [[0, 'lowOne', 1.45]], pil: [2.1] });
    wall(x1, -Z, x0, -Z, -2.5, L, { foot: 1 });
    wall(x1, s, x2, s, -2.5, L, { foot: 1 });
    wall(x2, n, x1, n, -2.5, L, { foot: 1 });
    wall(x2, s, x2, n, -2.5, L, {
      foot: 1,
      win: [
        [-5.7, 'lowOne', 1.45],
        [0, 'lowWin', 1.45],
        [5.7, 'lowOne', 1.45],
      ],
      pil: [-8.1, -2.8, 2.8, 8.1],
    });
    wall(up, 7.45, up, -8.1, L, U, {
      win: [
        [-4.8, 'upWin', 7.75],
        [0, 'bigWin', 7.75],
        [4.8, 'upWin', 7.75],
      ],
      pil: [-7.2, -2.6, 2.6, 7.2],
    });
    wall(M1 - I, 7.45, up, 7.45, L, U);
    wall(up, -8.1, M1 - I, -8.1, L, U);
    const E = L + 0.06,
      e = 0.62;
    roof([x1 + e, E, Z + e], [x1 + e, E, s], [M1 - I, 8.2, s], [M1 - I, 8.2, Z - I]);
    roof([x0, E, Z + e], [x1 + e, E, Z + e], [M1 - I, 8.2, Z - I], [M1 - I - 0.6, 6.6, Z - I], [0, 1, 0.6]);
    roof([x1 + e, E, n], [x1 + e, E, -Z - e], [M1 - I, 8.2, -Z + I], [M1 - I, 8.2, n]);
    roof([x1 + e, E, -Z - e], [x0, E, -Z - e], [M1 - I - 0.6, 6.6, -Z + I], [M1 - I, 8.2, -Z + I], [0, 1, -0.6]);
    roof([x2 + e, E, s + e], [x2 + e, E, n - e], [up, 7.9, n + 0.5], [up, 7.9, s - 0.5]);
    roof([x1 - 1, E, s + e], [x2 + e, E, s + e], [up, 7.9, s - 0.5], [M1 - I, 7.9, s - 0.5], [0, 1, 0.8]);
    roof([x2 + e, E, n - e], [x1 - 1, E, n - e], [M1 - I, 7.9, n + 0.5], [up, 7.9, n + 0.5], [0, 1, -0.8]);
    const q = up + 0.62;
    roof([q, U + 0.07, 8.07], [q, U + 0.07, -0.3], [6, 16.05, -0.3], [6, 16.05, -0.3]);
    roof([q, U + 0.07, -0.3], [q, U + 0.07, -8.72], [6, 16.05, -0.3], [6, 16.05, -0.3]);
    roof([10, U + 0.07, 8.07], [q, U + 0.07, 8.07], [6, 16.05, -0.3], [6, 16.05, -0.3], [0, 1, 0.5]);
    roof([q, U + 0.07, -8.72], [10, U + 0.07, -8.72], [6, 16.05, -0.3], [6, 16.05, -0.3], [0, 1, -0.5]);
  }
}

/* the one-storey porch in the middle of the south and north sides, with the curved hood over its door */
const PW = 7.3,
  PZ = 16.4,
  PF = 0.9; // its floor
function porch(B, s, lo, roof, roofC, ground) {
  const f = new Face(B, 0, 0, s > 0 ? 0 : PI, PZ),
    E = 5.75,
    e = 0.65,
    R = (a, b, c, d, h) => roof(f.p(...a), f.p(...b), f.p(...c), f.p(...d), h);
  f.q('wall', [-PW, -2.5, 0], [PW, -2.5, 0], [PW, E, 0], [-PW, E, 0]);
  for (const k of [-1, 1]) {
    f.q('wall', [k * PW, -2.5, 0], [k * PW, E, 0], [k * PW, E, Z - PZ], [k * PW, -2.5, Z - PZ], [k, 0, 0]);
    f.slab('plinth', k * 4.7 - 2.8, k * 4.7 + 2.8, -0.4, 0.5, 0, 0.22);
    f.slab('#8d8a84', k * 4.7 - 2.9, k * 4.7 + 2.9, -2.8, -0.4, 0, 0.3);
    f.slab('white', k * 4.7 - 2.78, k * 4.7 + 2.78, 0.5, 0.75, 0, 0.18);
    f.slab('teal', k * 4.7 - 2.7, k * 4.7 + 2.7, 0.98, 1.22, 0, 0.12);
    f.slab('#8d8a84', k > 0 ? PW : -PW - 0.28, k > 0 ? PW + 0.28 : -PW, -2.8, -0.4, Z - PZ, 0.28);
    f.slab('plinth', k > 0 ? PW : -PW - 0.2, k > 0 ? PW + 0.2 : -PW, -0.4, 0.5, Z - PZ, 0.2);
    f.pic('lowOne', k * 4.55, 1.45, 2.6, 3.7, 0.07);
    if (!lo) {
      f.slab('white', k * 4.55 - 1.3, k * 4.55 + 1.3, 1.65, 1.83, 0, 0.24);
      f.slab('white', k * 4.55 - 1.34, k * 4.55 + 1.34, 4.88, 5.06, 0, 0.26, '');
      f.strip('dentil', [k > 0 ? 2.2 : -PW - 0.3, E - 0.64], [k > 0 ? PW + 0.3 : -2.2, E - 0.64], 0.3, 0.46);
      for (const u of [2.62, 6.72]) {
        f.slab('white', k * u - 0.5, k * u + 0.5, 1.22, E - 0.64, 0, 0.22);
        f.slab('white', k * u - 0.58, k * u + 0.58, 1.22, 1.95, 0, 0.3, 'lr', 'teal');
        f.slab('white', k * u - 0.58, k * u + 0.58, E - 1.72, E - 1.57, 0, 0.32);
        f.pic('corner', k * u, E - 1.52, 0.85, 0.85, 0.24);
      }
      // lantern beside the door
      const [x, , z] = f.p(k * 2.62, 0, 0.55);
      B.box('plain', x, 3.75, z, 0.1, 0.12, 0.7, '#1c1f20');
      B.box('lamp', x, 3.2, z, 0.26, 0.42, 0.26, '#fff');
      B.box('plain', x, 3.62, z, 0.36, 0.14, 0.36, '#1c1f20');
      B.box('plain', x, 3.1, z, 0.3, 0.1, 0.3, '#1c1f20');
    }
    f.slab('white', k > 0 ? 2.2 : -PW - e, k > 0 ? PW + e : -2.2, E - 0.2, E + 0.06, 0, e, 'lr', roofC);
    f.slab('white', k > 0 ? PW : -PW - e, k > 0 ? PW + e : -PW, E - 0.2, E + 0.06, Z - PZ, e, 'lr', roofC);
    R(
      [k * (PW + e), E + 0.07, e],
      [k * (PW + e), E + 0.07, Z - PZ - 0.6],
      [k * 4.6, 8.15, Z - PZ - 0.6],
      [k * 4.6, 8.15, Z - PZ - 0.6],
      s > 0 ? [k, 1, 0] : [-k, 1, 0],
    );
  }
  R([-PW - e, E + 0.07, e], [PW + e, E + 0.07, e], [4.6, 8.15, Z - PZ - 0.6], [-4.6, 8.15, Z - PZ - 0.6], [0, 1, 0]);
  f.gable(
    [
      [-2.25, E + 0.75],
      [-1.75, E + 0.75],
      [0, E + 2.15],
      [1.75, E + 0.75],
      [2.25, E + 0.75],
    ],
    E - 0.4,
    0.7,
    -1.8,
    { rim: 0.42, cover: roofC, over: 0.22 },
  );
  for (const k of [-1, 1])
    f.q(
      'white',
      [k * 2.25, E - 0.3, 0.7],
      [k * 2.25, E + 0.75, 0.7],
      [k * 2.25, E + 0.75, -0.8],
      [k * 2.25, E - 0.3, -0.8],
      [k, 0, 0],
    );
  f.q('white', [-2.25, E - 0.4, 0.7], [2.25, E - 0.4, 0.7], [2.25, E - 0.4, 0], [-2.25, E - 0.4, 0], [0, -1, 0]);
  if (!lo) {
    f.pic('fan', 0, E + 0.35, 0.8, 0.8, 0.76);
    for (const [w, y, h] of [
      [0.45, 0, 0.2],
      [0.22, 0.2, 0.35],
      [0.07, 0.5, 1],
      [0.32, 0.95, 0.1],
    ])
      f.slab('white', -w, w, E + 2.1 + y, E + 2.1 + y + h, 0.7, 0.84);
  }
  // door and hood
  f.pic('door', 0, PF, 3, 3.55, 0.08);
  const n = lo ? 4 : 10,
    H = (i) => [-cos((PI * i) / n) * 2.15, 4.55 + sin((PI * i) / n) * 1.1];
  for (let i = 0; i < n; i++) {
    const a = H(i),
      b = H(i + 1),
      up = [-cos((PI * (i + 0.5)) / n), sin((PI * (i + 0.5)) / n), 0];
    f.q('#4a9f92', [...a, 2], [...b, 2], [...b, 0], [...a, 0], up);
    f.q(
      'white',
      [a[0], a[1] - 0.05, 2],
      [b[0], b[1] - 0.05, 2],
      [b[0], b[1] - 0.05, 0],
      [a[0], a[1] - 0.05, 0],
      up.map((v) => -v),
    );
    f.q('white', [...a, 2.02], [...b, 2.02], [b[0] * 0.92, b[1] - 0.24, 2.02], [a[0] * 0.92, a[1] - 0.24, 2.02]);
  }
  for (const k of [-1, 1]) {
    f.slab('white', k * 2 - 0.07, k * 2 + 0.07, 3.6, 4.55, 0, 0.14);
    for (const d of [-1, 1])
      f.q('white', [k * 2, 3.7, 0.1], [k * 2, 3.9, 0.1], [k * 2, 4.6, 1.8], [k * 2, 4.45, 1.8], [d, 0, 0]);
  }
  if (lo) return;
  for (const [w, y] of [
    [0.5, 0],
    [0.3, 0.18],
    [0.12, 0.36],
  ])
    f.slab('white', -w, w, 5.62 + y, 5.8 + y, 1.85, 1.95);
  // half-round granite steps, six risers
  steps(s).forEach(([r, y]) => {
    const N = 18,
      C = (k) => [-cos((PI * k) / N) * r, y, sin((PI * k) / N) * r + 0.2];
    for (let k = 0; k < N; k++) {
      const a = C(k),
        b = C(k + 1),
        m = (PI * (k + 0.5)) / N;
      f.q('#c2beb6', [0, y, 0], a, b, b, [0, 1, 0]);
      f.q('#96938c', [a[0], y - 0.35, a[2]], [b[0], y - 0.35, b[2]], b, a, [-cos(m), 0, sin(m)]);
    }
    f.slab('#aaa7a0', -r, r, -1, y - 0.002, 0, 0.2);
  });
  // black railings on both sides of the door
  for (const k of [-1, 1]) {
    const pts = [
      [1.75, 0.3],
      [1.95, 2.2],
      [3.5, 4.55],
    ];
    rail(
      B,
      pts.map(([u, o]) => f.p(k * u, 0, o)),
      [PF, PF, 0.05],
    );
  }
}
/* [radius, height] of the half-round steps: six risers on the south side, eight on the north, where the ground is lower */
const steps = (s) =>
  s > 0
    ? [0, 1, 2, 3, 4, 5].map((i) => [2.4 + i * 0.6, PF - i * 0.15])
    : [...Array(8).keys()].map((i) => [2.4 + i * 0.45, PF - i * 0.15]);
/* an iron railing through points, standing at heights h */
function rail(B, pts, h) {
  const K_ = '#23272a';
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i],
      b = pts[i + 1],
      l = hypot(b[0] - a[0], b[2] - a[2]),
      n = Math.max(1, Math.round(l / 0.45)),
      nx = (b[2] - a[2]) / l,
      nz = -(b[0] - a[0]) / l;
    for (const [y, t] of [
      [0.92, 0.07],
      [0.15, 0.04],
    ])
      for (const d of [-1, 1]) {
        B.quad(
          'plain',
          [a[0], h[i] + y, a[2]],
          [b[0], h[i + 1] + y, b[2]],
          [b[0], h[i + 1] + y + t, b[2]],
          [a[0], h[i] + y + t, a[2]],
          [nx * d, 0, nz * d],
          K_,
        );
      }
    for (let k = 0; k <= n; k++) {
      const t = k / n,
        w = k % n ? 0.02 : 0.045;
      B.box(
        'plain',
        a[0] + (b[0] - a[0]) * t,
        h[i] + (h[i + 1] - h[i]) * t - 0.1,
        a[2] + (b[2] - a[2]) * t,
        w,
        k % n ? 1.03 : 1.2,
        w,
        K_,
        'b',
      );
    }
  }
}

/* west front, ground floor: a low hall across the arm with the main door under a big toothed gable */
function narthex(B, lo, wall, roof, roofC, lace, L, ground) {
  const f = wall(WX, AN, WX, AS, -2.5, L, {
      foot: 1,
      win: [
        [-5.4, 'lowOne', 1.45],
        [5.4, 'lowOne', 1.45],
      ],
      pil: [-7.2, 7.2, -3.55, 3.55],
    }),
    e = 0.62,
    E = L + 0.07,
    T = 8.1;
  wall(WX, AS, AX, AS, -2.5, L, { foot: 1, win: [[0, 'lowOne', 1.45]], pil: [-3.4, 3.4] });
  wall(AX, AN, WX, AN, -2.5, L, { foot: 1, win: [[0, 'lowOne', 1.45]], pil: [-3.4, 3.4] });
  roof([WX - e, E, AN - e], [WX - e, E, AS + e], [AX, T, AS - 3], [AX, T, AN + 3]);
  roof([WX - e, E, AS + e], [AX, E, AS + e], [AX, T, AS - 3], [AX, T, AS - 3], [0, 1, 0.5]);
  roof([AX, E, AN - e], [WX - e, E, AN - e], [AX, T, AN + 3], [AX, T, AN + 3], [0, 1, -0.5]);
  // the porch block, 1.4 m proud of the hall
  const o = 1.4,
    H = 7,
    g = [
      [-4.7, H],
      [-2.75, H + 0.05],
      [0, H + 1.95],
      [2.75, H + 0.05],
      [4.7, H],
    ];
  for (const k of [-1, 1]) {
    f.slab('white', k * 3.55 - 0.65, k * 3.55 + 0.65, -2.5, H, 0, o);
    f.pic('corner', k * 3.55, 5.6, 0.95, 0.95, o + 0.03);
    f.slab('wall', k * 3.55 - 0.4, k * 3.55 + 0.4, 2.2, 5.1, 0, o + 0.04);
    f.slab('white', k * 3.55 - 0.72, k * 3.55 + 0.72, 1.2, 1.95, 0, o + 0.1, 'lr', 'teal');
    f.q('wall', [k * 4.2, L, o - 0.1], [k * 4.2, H, o - 0.1], [k * 4.2, H, -4], [k * 4.2, L, -4], [k, 0, 0]);
    f.q(
      'white',
      [k * 4.7, H - 0.5, o + 0.55],
      [k * 4.7, H, o + 0.55],
      [k * 4.7, H, -4],
      [k * 4.7, H - 0.5, -4],
      [k, 0, 0],
    );
    f.q(
      'white',
      [k * 4.7, H - 0.5, o + 0.55],
      [k * 4.2, H - 0.5, o + 0.55],
      [k * 4.2, H - 0.5, -4],
      [k * 4.7, H - 0.5, -4],
      [0, -1, 0],
    );
  }
  // wall over the arch, cut round it
  const R = 2.5,
    y = 3.75,
    n = lo ? 6 : 14,
    top = (u) => H + 0.05 + (1 - Math.abs(u) / 2.75) * 1.9 - 0.3;
  for (let i = 0; i < n; i++) {
    const a = [-cos((PI * i) / n) * R, y + sin((PI * i) / n) * R],
      b = [-cos((PI * (i + 1)) / n) * R, y + sin((PI * (i + 1)) / n) * R],
      m = (PI * (i + 0.5)) / n;
    f.q('wall', [...a, o], [...b, o], [b[0], top(b[0]), o], [a[0], top(a[0]), o]);
    f.q('white', [...a, o], [...b, o], [...b, 0], [...a, 0], [cos(m), -sin(m), 0]);
    // mouldings close round the arch, each standing a little further out
    for (const [sw, r0, r1, d] of [
      ['white', 1, 1.09, 0.04],
      [OCHRE, 1.09, 1.13, 0.05],
      ['white', 1.13, 1.2, 0.12],
    ]) {
      const p = (q, r) => [q[0] * r, y + (q[1] - y) * r, o + d];
      f.q(sw, p(a, r1), p(b, r1), p(b, r0), p(a, r0));
      if (d > 0.1)
        f.q(
          'white',
          p(a, r1),
          p(b, r1),
          [...p(b, r1).slice(0, 2), o],
          [...p(a, r1).slice(0, 2), o],
          [-cos(m), sin(m), 0],
        );
    }
  }
  for (const k of [-1, 1])
    f.q('wall', [k * R, y, o - 0.02], [k * 4.2, y, o - 0.02], [k * 4.2, H, o - 0.02], [k * R, H, o - 0.02]);
  f.gable(g, H - 0.4, o - 0.02, -5.2, { fill: null, rim: 0.55, over: 0.6, cover: roofC, trim: 'dentil' });
  // the door picture stands clear of the eave of the hall, which runs through behind it
  f.pic('west', 0, 1.05, 5.1, 5.4, 0.8);
  // second moulding under the gable and its dark metal edge
  for (let i = 0; i < 4; i++) {
    const [a, b] = [g[i], g[i + 1]],
      e = o + 0.64;
    f.q(
      'white',
      [a[0], a[1] - 0.95, o + 0.3],
      [b[0], b[1] - 0.95, o + 0.3],
      [b[0], b[1] - 0.5, o + 0.3],
      [a[0], a[1] - 0.5, o + 0.3],
    );
    f.q(
      'white',
      [a[0], a[1] - 0.95, o + 0.3],
      [b[0], b[1] - 0.95, o + 0.3],
      [b[0], b[1] - 0.95, o],
      [a[0], a[1] - 0.95, o],
      [0, -1, 0],
    );
    f.q(
      'red',
      [a[0], a[1] - 0.62, o + 0.32],
      [b[0], b[1] - 0.62, o + 0.32],
      [b[0], b[1] - 0.54, o + 0.32],
      [a[0], a[1] - 0.54, o + 0.32],
    );
    f.q('#4b4a45', [a[0], a[1] - 0.1, e], [b[0], b[1] - 0.1, e], [b[0], b[1] + 0.06, e], [a[0], a[1] + 0.06, e]);
  }
  if (!lo) {
    // its cross is dark iron; the one on the keel behind is white (night-2024.jpg)
    const I = '#2b2624';
    f.slab(I, -0.06, 0.06, H + 1.9, H + 3.5, o + 0.4, o + 0.52);
    for (const [w, q, h] of [
      [0.36, 1.92, 0.14],
      [0.22, 2.06, 0.16],
      [0.4, 2.95, 0.12],
      [0.2, 3.26, 0.1],
    ])
      f.slab(I, -w, w, H + q, H + q + h, o + 0.4, o + 0.52);
    // steps: seven risers between granite blocks, then a wider foot
    for (let i = 0; i < 9; i++)
      f.slab(
        i % 2 ? '#8f8c86' : '#9c9992',
        i > 4 ? -5.4 : -2.3,
        i > 4 ? 5.4 : 2.3,
        -1.5,
        1.05 - i * 0.15,
        0,
        o + 1.1 + i * 0.36,
      );
    for (const k of [-1, 1]) {
      f.slab('#6f6c69', k * 2.85 - 0.55, k * 2.85 + 0.55, -1.5, 1.35, 0, o + 1.75);
      rail(B, [f.p(k * 2.3, 0, 0.9), f.p(k * 2.3, 0, o + 1.2), f.p(k * 2.3, 0, o + 2.6)], [1.05, 1.05, 0.45]);
      const P = [f.p(k * 3.6, 0, o + 1.5), f.p(k * 7.6, 0, o + 1.5)];
      rail(
        B,
        P,
        P.map((p) => ground(p[0], p[2]) + 0.14),
      );
      const [x, , z] = f.p(k * 2.95, 0, o + 0.35);
      B.box('lamp', x, 3.9, z, 0.24, 0.4, 0.24, '#fff');
      B.box('plain', x, 4.3, z, 0.36, 0.15, 0.36, '#1c1f20');
    }
    lace(AX - 1.2, AN + 2.2, AX - 1.2, AS - 2.2, T - 0.25);
  }
}

/* ---------- around it ---------- */
/* park lamp with three lanterns, as on the west side at night */
function lamp(B, x, y, z, a) {
  const c = '#191c1d';
  B.cyl('plain', x, y - 0.1, z, 0.2, 0.7, c, 6, 0.12);
  B.cyl('plain', x, y + 0.6, z, 0.065, 3.3, c, 5, 0.05);
  for (const [u, h] of [
    [0, 4],
    [0.72, 3.55],
    [-0.72, 3.55],
  ]) {
    const X = x + cos(a) * u,
      W = z - sin(a) * u;
    if (u)
      (B.quad(
        'plain',
        [x, y + 3.2, z],
        [x, y + 3.3, z],
        [X, y + h + 0.05, W],
        [X, y + h - 0.05, W],
        [sin(a), 0, cos(a)],
        c,
      ),
        B.quad(
          'plain',
          [x, y + 3.2, z],
          [x, y + 3.3, z],
          [X, y + h + 0.05, W],
          [X, y + h - 0.05, W],
          [-sin(a), 0, -cos(a)],
          c,
        ));
    B.lathe(
      'lamp',
      X,
      W,
      [
        [0.11, y + h],
        [0.2, y + h + 0.42],
      ],
      4,
      '#fff',
    );
    B.lathe(
      'plain',
      X,
      W,
      [
        [0.25, y + h + 0.42],
        [0.12, y + h + 0.6],
        [0.02, y + h + 0.75],
      ],
      4,
      c,
    );
  }
}
/* tall pine: bare trunk, whorls of drooping branches, each a leaf shape lit from both sides */
function pine(B, x, y, z, h, seed) {
  B.cyl('plain', x, y - 0.3, z, 0.24, h * 0.9, '#7d5a41', 6, 0.06);
  const G = ['#4d6638', '#5b7340', '#65793f', '#435a31', '#6f8248'];
  for (let k = 0; k < 11; k++) {
    const t = k / 10,
      n = t > 0.8 ? 5 : 6,
      Y = y + h * (0.2 + t * 0.74);
    for (let i = 0; i < n; i++) {
      const q = sin(seed * 5 + k * 3.7 + i * 2.3),
        a = seed + k * 0.9 + ((i + q * 0.3) * 2 * PI) / n,
        r = (0.55 + 2.1 * (1 - t) ** 0.6 * Math.min(1, 0.55 + t * 3)) * (1 + q * 0.28),
        w = r * 0.42,
        [s, c] = [sin(a), cos(a)],
        P = (d, e, v) => [x + s * d + c * e, Y + v, z + c * d - s * e],
        col = G[(i * 2 + k + (q > 0 ? 1 : 0)) % 5];
      for (const up of [1, -1])
        B.quad(
          'plain',
          P(0.05, 0, 0.6),
          P(r * 0.6, w, 0.16),
          P(r, 0, 0.3 + q * 0.2),
          P(r * 0.6, -w, 0.3),
          [0, up, 0],
          col,
        );
    }
  }
}
function setting(B, ground, old) {
  const y = (x, z) => ground(x, z) + 0.14;
  // the axes of the three doors stay open, as in aerial-2023.jpg
  for (const [x, z, h] of [
    [-19.4, 11.8, 15],
    [-24.4, 13.6, 16.5],
    [-20.6, 17.4, 14],
    [-23.2, -15.4, 16],
    [-29.4, -14.8, 14.5],
    [22.6, 7.2, 14],
    [22.6, -9.4, 13],
    [17.2, -23.4, 14.5],
    [17, -34, 14],
    [13, -42.4, 13],
    [-17.4, -33.4, 15],
    [-13.4, -40.8, 13.5],
    [38, 8, 12],
  ])
    pine(B, x, y(x, z), z, h, x * 0.7 + z);
  // clipped round bushes on both sides of the porches
  for (const s of [1, -1])
    for (const x of [-13, -11.2, -9.4, 9.4, 11.2, 13]) {
      const z = s * 17.4,
        g = y(x, z);
      B.lathe(
        'plain',
        x,
        z,
        [
          [0.3, g - 0.05],
          [0.55, g + 0.35],
          [0.42, g + 0.75],
          [0.03, g + 0.95],
        ],
        7,
        '#7d7f3a',
        (i, j) => ['#7d7f3a', '#8b8b42', '#6d7234'][(i + j) % 3],
      );
    }
  if (!old)
    for (const [x, z, a] of [
      [-53.4, -5.6, PI / 2],
      [-53.4, 6.2, PI / 2],
      [-41.5, -11, PI / 2],
      [-41.5, 11, PI / 2],
      [-9.5, 20.4, 0],
      [9.5, 20.4, 0],
      [-7.6, -27.6, 0],
      [6.4, -27.6, 0],
      [26.5, 14, PI / 2],
      [26.5, -14, PI / 2],
    ])
      lamp(B, x, y(x, z), z, a);
  for (const z of [-9, 9.6]) {
    const x = -53.6,
      g = y(x, z);
    for (const [dx, h, w, t] of [
      [0, 0.45, 0.5, 0.07],
      [-0.27, 0.62, 0.06, 0.4],
    ])
      B.box('plain', x + dx, g + h, z, w, t, 2.2, '#5a3427');
    for (const k of [-0.9, 0.9]) B.box('plain', x, g - 0.05, z + k, 0.45, 0.5, 0.08, '#1c1f20');
  }
}
/* ---------- the paved octagon, its kerbed lawns and the bank under it, all from aerial-2023.jpg ---------- */
const OX = 820.3,
  OZ = -338.36,
  YAW = 0.0798,
  /* the edge of the paving, [x, z] */
  EDGE = [
    [-55, -17],
    [-55, 21],
    [-42, 41],
    [10, 41],
    [28, 32],
    [50, 11],
    [51, -14.4],
    [28, -37.4],
    [28, -46],
    [-22.5, -46],
    [-22.5, -36],
    [-30.2, -27],
  ],
  LAWNS = [
    // south: two rectangles with a path between them, the pines by the shop, a strip on each side of the porch
    [
      [1.2, 34.4],
      [1.2, 24.7],
      [6.3, 24.7],
      [13.4, 21.6],
      [24.2, 21.6],
      [24.2, 31.2],
      [20.9, 34.4],
    ],
    [
      [-2.7, 34.4],
      [-41.8, 34.4],
      [-41.8, 23.9],
      [-15.5, 23.9],
      [-9.7, 24.7],
      [-2.7, 24.7],
    ],
    [
      [-16.8, 19],
      [-26.4, 19],
      [-26.4, 9.6],
      [-16.8, 9.6],
    ],
    [
      [8.3, 15.4],
      [15.4, 15.4],
      [15.4, 18.6],
      [8.3, 18.6],
    ],
    [
      [-8.3, 18.6],
      [-15.4, 18.6],
      [-15.4, 15.4],
      [-8.3, 15.4],
    ],
    // east
    [
      [20.6, 16.2],
      [20.6, -15.6],
      [24.6, -15.6],
      [24.6, 16.2],
    ],
    [
      [29, 16.7],
      [29, -24.9],
      [36, -24.9],
      [46.7, -14.4],
      [46.7, 7.5],
      [36.5, 16.7],
    ],
    // north
    [
      [8, -15.4],
      [8, -26.2],
      [19.3, -26.2],
      [19.3, -15.4],
    ],
    [
      [-9, -15.4],
      [-15.7, -15.4],
      [-15.7, -9.2],
      [-38.4, -9.2],
      [-38.4, -14.6],
      [-29.5, -21],
      [-25, -26.2],
      [-9, -26.2],
    ],
    [
      [1.5, -33.6],
      [1.5, -45.8],
      [22, -45.8],
      [19, -38],
      [19, -29.5],
      [11.4, -29.5],
      [3.7, -33.6],
    ],
    [
      [-2.7, -33.6],
      [-6.5, -33.6],
      [-12.3, -29.5],
      [-21.4, -29.5],
      [-21.4, -37],
      [-14.2, -45.8],
      [-2.7, -45.8],
    ],
  ],
  ORNAMENTS = [
    [-46.3, 8.5],
    [-46.3, -1.6],
    [-46.3, -11.6],
  ],
  /* the level ground at the foot of the walls, and its height below the floor line */
  FOOT = [
    [-49.5, -11],
    [-6.5, -22.8],
    [6.5, -22.8],
    [22, -10],
    [22, 12],
    [-49.5, 12],
  ],
  FOOT_Y = -0.3,
  CELL = 5;
const inside = (P, x, z) => {
  let q = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i],
      [c, d] = P[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) q = !q;
  }
  return q;
};
const far2 = (P, x, z) =>
  Math.min(
    ...P.map(([a, b], i) => {
      const [c, d] = P[(i + 1) % P.length],
        u = c - a,
        v = d - b,
        t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)));
      return hypot(x - a - u * t, z - b - v * t);
    }),
  );
const world = (x, z) => [OX + x * cos(YAW) + z * sin(YAW), OZ - x * sin(YAW) + z * cos(YAW)];
/* the lawn or path of the map, from the floor line of the church */
const natural = (x, z) => H(...world(x, z)) - H(OX, OZ) + KERB - UP;
/* The terrain falls 1.7 m from the south wall to the north one, the real site is near flat (estimated). The paving is
   carried level round the church on a low bank that runs out to the terrain at the edge of the octagon. */
function surf(x, z) {
  const n = natural(x, z);
  if (n >= FOOT_Y || !inside(EDGE, x, z)) return n;
  if (inside(FOOT, x, z)) return FOOT_Y;
  const a = far2(FOOT, x, z),
    b = far2(EDGE, x, z);
  return n + ((FOOT_Y - n) * b) / (a + b);
}
/* where the bank stands above the terrain: strips to walk on */
function bank() {
  const F = [];
  for (let x = -55; x < 51; x += 2.5)
    for (let z = -46; z < 14; z += 5) {
      const m = x + 2.5 / 2,
        [h0, h1] = [surf(m, z), surf(m, z + 5)];
      if (Math.max(h0 - natural(m, z), h1 - natural(m, z + 5)) < 0.04) continue;
      F.push({ x0: x, x1: x + 2.5, z0: z, z1: z + 5, h0: h0 + UP + 0.05, h1: h1 + UP + 0.05 });
    }
  return F;
}
/* a flat shape laid over the ground: cut into cells so that it follows the slope */
function lay(B, mat, P, up, color) {
  const V = P.map((p) => new Vector2(...p)),
    half = (Q, k, s, v) => {
      const R = [];
      Q.forEach((p, i) => {
        const q = Q[(i + 1) % Q.length],
          a = (p[k] - v) * s,
          b = (q[k] - v) * s;
        if (a >= 0) R.push(p);
        if (a * b < 0) R.push([0, 1].map((n) => p[n] + ((q[n] - p[n]) * a) / (a - b)));
      });
      return R;
    },
    at = ([x, z]) => [x, surf(x, z) + up, z];
  for (const t of ShapeUtils.triangulateShape(V, [])) {
    const T = t.map((i) => P[i]),
      [xs, zs] = [0, 1].map((k) => T.map((p) => p[k]));
    for (let x = Math.floor(Math.min(...xs) / CELL) * CELL; x < Math.max(...xs); x += CELL)
      for (let z = Math.floor(Math.min(...zs) / CELL) * CELL; z < Math.max(...zs); z += CELL) {
        if (x > M0 && x + CELL < M1 && z > -Z && z + CELL < Z) continue; // under the church
        let Q = half(half(T, 0, 1, x), 0, -1, x + CELL);
        Q = half(half(Q, 1, 1, z), 1, -1, z + CELL);
        for (let i = 1; i + 1 < Q.length; i += 2) {
          const q = [Q[0], Q[i], Q[i + 1], Q[Math.min(i + 2, Q.length - 1)]];
          B.quad(
            mat,
            ...q.map(at),
            [0, 1, 0],
            color,
            q.flatMap((p) => [p[0] / 4, p[1] / 4]),
          );
        }
      }
  }
}
function square(B) {
  lay(B, 'pave', EDGE, 0.05, '#e6e4e0');
  for (const P of LAWNS) {
    lay(B, 'grass', P, 0.11, '#fff');
    const turn = Math.sign(ShapeUtils.area(P.map((p) => new Vector2(...p))));
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.ceil(l / CELL),
        o = [((b[1] - a[1]) / l) * turn, ((a[0] - b[0]) / l) * turn],
        p = (k, d, up) => {
          const x = a[0] + ((b[0] - a[0]) * k) / n + o[0] * d,
            z = a[1] + ((b[1] - a[1]) * k) / n + o[1] * d;
          return [x, surf(x, z) + up, z];
        };
      for (let k = 0; k < n; k++) {
        B.quad(
          'plain',
          p(k, 0.12, 0.18),
          p(k + 1, 0.12, 0.18),
          p(k + 1, -0.12, 0.18),
          p(k, -0.12, 0.18),
          [0, 1, 0],
          '#b9b6af',
        );
        B.quad(
          'plain',
          p(k, 0.12, 0),
          p(k + 1, 0.12, 0),
          p(k + 1, 0.12, 0.18),
          p(k, 0.12, 0.18),
          [o[0], 0, o[1]],
          '#a3a099',
        );
      }
    });
  }
  for (const [x, z] of ORNAMENTS)
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        const p = (a, b) => [x + a * 2.7, surf(x + a * 2.7, z + b * 2.7) + 0.12, z + b * 2.7];
        B.quad(
          'ascWall',
          p(i - 1, j),
          p(i, j),
          p(i, j - 1),
          p(i - 1, j - 1),
          [0, 1, 0],
          '#fff',
          uvOf(A.ornament, i / 2, (1 - j) / 2, (i + 1) / 2, (2 - j) / 2),
        );
      }
}
/* The map scatters trees over the whole park and lets grass grow on its lawns. Inside the octagon the paving, the mown
   beds and the pines of the photo take their place, and the tree on the axis of the altar goes. */
function clearing(cx, cz) {
  const c = WORLD.city?.at(cx, cz);
  if (!c?.d) return;
  const here = (x, z) => {
      const [u, v] = [x - OX, z - OZ];
      return [u * cos(YAW) - v * sin(YAW), u * sin(YAW) + v * cos(YAW)];
    },
    mine = (x, z) => inside(EDGE, x, z) || (x > 50 && x < 64 && Math.abs(z) < 12);
  c.d.trees = c.d.trees.filter(([x, z]) => !mine(...here(c.x + x / 10, c.z + z / 10)));
  if (!c.low) return;
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 32; j++) if (mine(...here(c.x + i * 8 + 4, c.z + j * 8 + 4))) c.low.grass.delete(i * 100 + j);
}

/* the church shop south-west of it: one storey, yellow, green roof. Doors and windows estimated */
const SHOP = [-39.4, 12.1, -27.2, 22.9];
function shop(B, lo, old, g) {
  const [x0, z0, x1, z1] = SHOP,
    c = old ? '#566b61' : '#37836a',
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2;
  for (let i = 0; i < 4; i++) {
    const h = i % 2 ? (z1 - z0) / 2 : (x1 - x0) / 2,
      f = new Face(B, cx, cz, (i * PI) / 2, i % 2 ? (x1 - x0) / 2 : (z1 - z0) / 2);
    f.q('#ecd08c', [-h, g - 1.5, 0], [h, g - 1.5, 0], [h, g + 3.3, 0], [-h, g + 3.3, 0]);
    f.slab('#a5413a', -h - 0.1, h + 0.1, g - 1.5, g + 0.4, 0, 0.1);
    f.slab('#eeece4', -h - 0.7, h + 0.7, g + 3.1, g + 3.3, 0, 0.7);
    f.q(
      c,
      [-h - 0.75, g + 3.3, 0.75],
      [h + 0.75, g + 3.3, 0.75],
      [h - 1.6, g + 4.5, -1.6],
      [-h + 1.6, g + 4.5, -1.6],
      [0, 1, 0.4],
    );
    if (!lo)
      for (const u of [-3.4, 0, 3.4])
        f.pic(i === 1 && !u ? 'door' : 'lowOne', u, i === 1 && !u ? g + 0.15 : g + 0.75, 1.7, 2.3, 0.06);
  }
  B.quad(
    'plain',
    [x0 + 1.6, g + 4.5, z0 + 1.6],
    [x1 - 1.6, g + 4.5, z0 + 1.6],
    [x1 - 1.6, g + 4.5, z1 - 1.6],
    [x0 + 1.6, g + 4.5, z1 - 1.6],
    [0, 1, 0],
    old ? '#55675f' : '#4b5653',
  );
}

/* the Sunday school north-west of it: hipped roof with a gable on each side, yellow drum, tiled dome with a green
   cap. Outline and roof from aerial-2023.jpg; heights, windows and doors estimated */
function school(B, lo, old) {
  const c = old ? '#566b61' : '#5fa27f',
    X = 11.35,
    Q = 13.45,
    E = 5;
  for (let i = 0; i < 4; i++) {
    const h = i % 2 ? Q : X,
      f = new Face(B, 0, 0, (i * PI) / 2, i % 2 ? X : Q);
    f.q('#ecd08c', [-h, -2, 0], [h, -2, 0], [h, E, 0], [-h, E, 0]);
    f.slab('#a5413a', -h - 0.12, h + 0.12, -2, 1, 0, 0.12);
    f.slab('#eeece4', -h - 0.6, h + 0.6, E - 0.22, E, 0, 0.6);
    f.q(c, [-h - 0.65, E, 0.65], [h + 0.65, E, 0.65], [3.4, 8, 3.4 - f.d], [-3.4, 8, 3.4 - f.d], [0, 1, 0.4]);
    // the gable in the middle of the side, standing a little forward
    f.slab('#ecd08c', -4, 4, -2, E, 0, 0.5);
    f.gable(
      [
        [-4.5, E],
        [0, E + 1.9],
        [4.5, E],
      ],
      E - 0.4,
      0.52,
      3.4 - f.d,
      { cover: c, over: 0.35 },
    );
    for (const u of [-h + 2.6, -h + 5.4, -2.5, 0, 2.5, h - 5.4, h - 2.6]) {
      const mid = Math.abs(u) < 3;
      if (i === 3 && !u) f.pic('door', 0, 0.3, 2.2, 3.2, 0.6);
      else f.pic('lowOne', u, 1.6, 1.6, 2.6, mid ? 0.57 : 0.07);
    }
    if (!lo) f.slab('#c2beb6', i === 3 ? -2 : 0, i === 3 ? 2 : 0.01, -2, 0.3, 0.5, 1.9);
  }
  eight(B, 0, 0, 4.1, (f) => {
    const w = 4.1 * T8;
    f.q('#e9bd3c', [-w, 6, 0], [w, 6, 0], [w, 9.4, 0], [-w, 9.4, 0]);
    f.slab('#3f7f73', -4.6 * T8, 4.6 * T8, 9.3, 9.5, 0, 0.5, '');
  });
  const D = [
    [3.9, 9.5],
    [3.75, 10.6],
    [3.2, 11.8],
    [2.3, 12.8],
    [1.2, 13.5],
    [0.5, 13.75],
  ];
  tiled(B, 0, 0, D, 8, 'main');
  ribs(B, 0, 0, D, 8, 0.06, '#3f7f73');
  B.cyl('plain', 0, 13.65, 0, 0.62, 0.35, '#3f7f73', 8, 0.5);
}

const outline = (p) => p.map((a, i) => [...a, ...p[(i + 1) % p.length]]);
/* rectangles under the half-round steps, highest first */
const rounds = [];
for (const s of [1, -1])
  for (const [r, y] of steps(s))
    for (const [a, b] of [
      [0, 0.45],
      [0.45, 0.75],
      [0.75, 0.96],
    ]) {
      const w = r * sqrt(1 - ((a + b) / 2) ** 2),
        z = [s * (PZ + a * r), s * (PZ + 0.2 + b * r)];
      rounds.push({ x0: -w, x1: w, z0: Math.min(...z), z1: Math.max(...z), h0: y + UP, h1: y + UP });
    }
rounds.sort((a, b) => b.h0 - a.h0);

/* what can be stood on: the steps, highest first */
const STEPS = [
  { x0: WX - 2.5, x1: WX, z0: AM - 2.3, z1: AM + 2.3, h0: 1.05 + UP, h1: 1.05 + UP },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
    x0: WX - 2.5 - i * 0.36,
    x1: WX - 2.5 - (i - 1) * 0.36,
    z0: AM - (i > 5 ? 5.4 : 2.3),
    z1: AM + (i > 5 ? 5.4 : 2.3),
    h0: 1.05 + UP - i * 0.15,
    h1: 1.05 + UP - i * 0.15,
  })),
  ...rounds,
];
function draw(B, lo, api) {
  const lift = B.lift,
    ground = (x, z) => surf(x, z) - KERB,
    // before the restoration of 2017-20 the roof was dark tin and the lamps were not there; the dome paint of
    // those years is not known well enough to show, so it stays as today
    old = api.year < 2018;
  B.lift = () => lift() + UP;
  clearing(OX, OZ);
  body(B, lo, old, ground);
  domes(B, lo);
  shop(B, lo, old, ground(-33, 17) + 0.14);
  if (lo) return;
  square(B);
  setting(B, ground, old);
}
const cathedral = {
  id: 'ascension-cathedral',
  x: OX,
  z: OZ,
  yaw: YAW,
  skins: {
    w50648292: null,
    ...Object.fromEntries([529, 530, 531, 532, 533, 534, 535, 536, 537, 539].map((n) => ['w1456470' + n, null])),
  },
  facades: { ascWall: sheetWall, ascTile: sheetTile },
  get floors() {
    return [...STEPS, ...bank()];
  },
  walls: [
    ...outline([
      [WX, AN],
      [M0, AN],
      [M0, -Z],
      [-PW, -Z],
      [-PW, -PZ],
      [PW, -PZ],
      [PW, -Z],
      [16.2, -Z],
      [16.2, -8.85],
      [17.9, -8.85],
      [17.9, 8.5],
      [16.2, 8.5],
      [16.2, Z],
      [PW, Z],
      [PW, PZ],
      [-PW, PZ],
      [-PW, Z],
      [M0, Z],
      [M0, AS],
      [WX, AS],
    ]),
    // granite blocks and corner piers of the west porch
    ...[-1, 1].map((k) => [WX - 2.9, AM + k * 2.95, WX, AM + k * 2.95]),
    ...[-1, 1].map((k) => [WX - 1.1, AM + k * 3.75, WX, AM + k * 3.75]),
    ...outline([
      [SHOP[0], SHOP[1]],
      [SHOP[2], SHOP[1]],
      [SHOP[2], SHOP[3]],
      [SHOP[0], SHOP[3]],
    ]),
  ],
  build(B, api) {
    draw(B, false, api);
  },
  far(B, api) {
    draw(B, true, api);
  },
};
const schoolDraw = (lo) => (B, api) => {
  const lift = B.lift;
  B.lift = () => lift() + 0.5;
  clearing(OX - 72, OZ - 27); // the western edge of the paving lies in the same square of the map as the school
  school(B, lo, api.year < 2018);
};
const sundaySchool = {
  id: 'ascension-school',
  x: 748.2,
  z: -365.6,
  yaw: 0.182,
  skins: { w53588659: null, w1456470545: null },
  walls: outline([
    [-11.6, -13.7],
    [11.6, -13.7],
    [11.6, 13.7],
    [-11.6, 13.7],
  ]),
  build: schoolDraw(false),
  far: schoolDraw(true),
};
export default [cathedral, sundaySchool];
