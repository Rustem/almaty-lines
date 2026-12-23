/* Abay Opera and Ballet Theatre, Kabanbai Batyr 110. Plan from OpenStreetMap; heights scaled from the 35 m front on
   reference/opera/ (aerial-2018, front-day-2018, fountain-2019). See docs/sights/opera.md. The front faces north.
   Estimated: every height, the rear and the ground storey of the sides, night light, the drawing of the frieze, the
   fountain jets, and everything that differs before the reconstruction of 1995-2000. */
import { YEAR } from '../era.js';
import { glass as pane, lit, part as patch } from '../city.js';

const OLD = YEAR < 2000, // before the frieze was gilded and the roof ornament cut back to the front
  YEL = '#ebc368',
  WHITE = '#eceae4',
  SHADE = '#cfccc4',
  GOLD = OLD ? '#d8d0bd' : '#a98a3c',
  GILT = '#b8923a',
  GREEN = '#3d7359',
  GRANITE = '#74757a',
  STEP = '#96685f',
  PINK = '#c9a58f',
  T = 1, // the terrace, above the ground under the front
  LEDGE = T + 6.3, // top of the ground storey
  ARCHI = T + 16.2, // underside of the beam on the columns
  FRIEZE = T + 17,
  CORN = T + 19.5,
  SKIRT = T + 20.8,
  EAVES = T + 18, // the lower roof of the body
  PX = 17.55, // half the width of the front block
  PY = 11.25, // where its two solid pylons begin
  BACK = -5.2, // the wall behind the columns
  X0 = -26.4,
  X1 = 25.8,
  Z0 = -6.8,
  Z1 = -90.3,
  BAY = 4.2;
const COLS = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => i * BAY),
  DOORS = [-2, -1, 0, 1, 2].map((i) => i * BAY),
  RIM = { x0: -23.4, x1: 24.4, z0: 30.6, z1: 41.8 };

/* ---------- painted ornament: one sheet, pieces by name [x, y, w, h] of 1024 x 512 ---------- */
const A = {
  frieze: [0, 0, 1024, 100],
  band: [0, 100, 1024, 26],
  dent: [0, 126, 1024, 24],
  rust: [0, 150, 1024, 82],
  arch: [0, 232, 96, 280],
  door: [100, 232, 92, 140],
  kassa: [100, 372, 92, 140],
  hall: [196, 232, 90, 280],
  showA: [290, 232, 150, 246],
  showB: [444, 232, 150, 246],
  capital: [600, 232, 64, 56],
  foot: [600, 292, 64, 30],
  panel: [600, 326, 110, 50],
  poster: [600, 380, 120, 120],
  clock: [670, 232, 64, 64],
  white: [740, 232, 60, 60],
  yellow: [810, 232, 60, 60],
  loggia: [810, 300, 60, 60],
  lattice: [880, 232, 40, 60],
};
const uv = ([x, y, w, h], n = 1) => {
  const whole = w === 1024,
    a = whole ? 0 : (x + 1) / 1024,
    b = whole ? n : (x + w - 1) / 1024,
    v1 = 1 - (y + 1) / 512,
    v0 = 1 - (y + h - 1) / 512;
  return [a, v0, b, v0, b, v1, a, v1];
};
/* every facade canvas is 512 x 512: the sheet is painted at half width. patch() and pane() also paint relief and
   reflection layers that know nothing of that, so they get halved numbers on a canvas stretched back */
const half = (g, f) => {
  g.save();
  g.scale(2, 1);
  f();
  g.restore();
};
const part = (g, c, v, x, y, w, h) => half(g, () => patch(g, c, v, x / 2, y, w / 2, h));
const glass = (g, x, y, w, h, frame, split) => half(g, () => pane(g, x / 2, y, w / 2, h, frame, split));
function sheet(g, e) {
  g.scale(0.5, 1);
  e.scale(0.5, 1);
  let s = 4711;
  const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296,
    box = (n, c, h = 128) => part(g, c, h, ...A[n]),
    glow = (n, c) => {
      e.fillStyle = c;
      e.fillRect(...A[n]);
    },
    inside = (n, f) => {
      for (const q of [g, e]) {
        q.save();
        q.beginPath();
        q.rect(...A[n]);
        q.clip();
      }
      f(...A[n]);
      g.restore();
      e.restore();
    },
    dark = OLD ? '#a99f8b' : '#7a5c20',
    mid = OLD ? '#d9d1bf' : '#c49a3c',
    light = OLD ? '#eee8da' : '#efc96c';
  // the frieze: riders, dancers and musicians among leaves, only suggested
  inside('frieze', (X, Y, W, H) => {
    part(g, dark, 60, X, Y, W, H);
    const line = (c, w, p) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.stroke();
    };
    const relief = (w, p) => {
      line(
        OLD ? '#8d8370' : '#4a3610',
        w + 1,
        p.map(([a, b]) => [a + 1.8, b + 1.8]),
      );
      line(mid, w, p);
      line(
        light,
        w * 0.4,
        p.map(([a, b]) => [a - w * 0.2, b - w * 0.2]),
      );
    };
    for (let i = 0; i < 110; i++) {
      const x = i * 9.4 + r() * 6,
        y = 16 + r() * 66,
        k = 5 + r() * 6;
      relief(
        2.4,
        Array.from({ length: 9 }, (_, j) => [
          x + Math.cos(j * 0.8) * (k - j * 0.5),
          y + Math.sin(j * 0.8) * (k - j * 0.5),
        ]),
      );
    }
    const man = (x, y, h, arms, step) => {
      // a long robe, wide at the hem
      for (const [c, d] of [
        [OLD ? '#8d8370' : '#4a3610', 2],
        [mid, 0],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x + d - h * 0.09, y + d - h * 0.76);
        g.lineTo(x + d + h * 0.09, y + d - h * 0.76);
        g.lineTo(x + d + h * 0.1, y + d - h * 0.48);
        g.lineTo(x + d + step * 0.9 + h * 0.1, y + d - h * 0.1);
        g.lineTo(x + d - step * 0.9 - h * 0.1, y + d - h * 0.1);
        g.lineTo(x + d - h * 0.1, y + d - h * 0.48);
        g.fill();
      }
      for (let k = -1; k < 2; k++)
        line(k ? light : dark, 1.2, [
          [x + k * h * 0.04, y - h * 0.48],
          [x + k * (step * 0.7 + 2), y - h * 0.12],
        ]);
      relief(h * 0.14, [
        [x - step, y],
        [x - step * 0.3, y - h * 0.25],
        [x, y - h * 0.45],
      ]);
      relief(h * 0.14, [
        [x + step, y],
        [x + step * 0.5, y - h * 0.22],
        [x, y - h * 0.45],
      ]);
      relief(h * 0.21, [
        [x, y - h * 0.42],
        [x, y - h * 0.72],
      ]);
      for (const q of [-1, 1])
        relief(h * 0.09, [
          [x, y - h * 0.74],
          [x + q * h * 0.22, y - h * (0.62 + arms * 0.1)],
          [x + q * h * 0.3, y - h * (0.62 + arms * 0.32)],
        ]);
      relief(h * 0.17, [
        [x, y - h * 0.9],
        [x + 0.5, y - h * 0.91],
      ]);
    };
    for (let i = 0; i < 34; i++) {
      const x = 16 + i * 30.2 + (r() - 0.5) * 8;
      if (i % 5 === 2) {
        const d = r() < 0.5 ? -1 : 1; // a horse and its rider
        relief(15, [
          [x - d * 13, 58],
          [x + d * 11, 56],
        ]);
        relief(8, [
          [x + d * 13, 54],
          [x + d * 21, 36],
          [x + d * 28, 40],
        ]);
        for (const q of [-15, -9, 9, 14])
          relief(4, [
            [x + d * q, 62],
            [x + d * (q + 5), 78],
            [x + d * (q + 1), 93],
          ]);
        man(x, 66, 54, r() * 2 - 0.6, 6);
      } else if (i % 5 === 4) {
        man(x, 94, 60, -0.8, 12); // sits with a dombra
        relief(4, [
          [x - 14, 62],
          [x + 18, 38],
        ]);
        relief(12, [
          [x - 13, 63],
          [x - 11, 62],
        ]);
      } else man(x, 94, 72 + r() * 10, r() * 2 - 0.3, 6 + r() * 8);
    }
    part(g, light, 200, X, Y, W, 4);
    part(g, light, 200, X, Y + H - 4, W, 4);
  });
  if (!OLD) glow('frieze', 'rgba(255,176,60,.26)');
  // the beam: a row of leaves over a row of beads
  inside('band', (X, Y, W, H) => {
    part(g, OLD ? '#d5cebf' : '#8a7132', 120, X, Y, W, H);
    for (let x = 0; x < W; x += 16) {
      part(g, WHITE, 210, x + 2, Y + 4, 9, 11);
      part(g, dark, 70, x + 5, Y + 7, 3, 8);
    }
    for (let x = 0; x < W; x += 8) part(g, WHITE, 200, x + 1, Y + 19, 5, 4);
    part(g, WHITE, 220, X, Y, W, 3);
  });
  glow('band', 'rgba(255,190,100,.22)');
  inside('dent', (X, Y, W, H) => {
    part(g, '#b7b2a4', 60, X, Y, W, H);
    for (let x = 0; x < W; x += 12) part(g, WHITE, 230, x, Y + 3, 7.5, H - 8);
    part(g, WHITE, 200, X, Y + H - 4, W, 4);
  });
  // yellow render with grooves, for the ground storey
  box('rust', YEL);
  for (let i = 1; i < 6; i++) part(g, '#b18a3c', 40, 0, 150 + i * 13.7, 1024, 1.6);
  const lamp = e.createLinearGradient(0, 150, 0, 232);
  lamp.addColorStop(0, 'rgba(255,180,90,.1)');
  lamp.addColorStop(1, 'rgba(255,180,90,.34)');
  glow('rust', lamp);
  box('white', WHITE);
  glow('white', 'rgba(255,214,160,.4)');
  box('yellow', YEL);
  glow('yellow', 'rgba(255,180,84,.2)');
  box('loggia', '#e6bf6c');
  glow('loggia', 'rgba(255,176,80,.4)');
  // a bay of the loggia: pointed ornamental frame, two dark windows, a lattice between them
  inside('arch', (X, Y, W, H) => {
    part(g, '#e6bf6c', 120, X, Y, W, H);
    e.fillStyle = 'rgba(255,176,80,.4)';
    e.fillRect(X, Y, W, H);
    const shape = (k) => {
      g.beginPath();
      g.moveTo(X + k, Y + H);
      g.lineTo(X + k, Y + 62);
      g.quadraticCurveTo(X + k + 2, Y + 26 + k * 0.4, X + W / 2, Y + 3 + k * 1.1);
      g.quadraticCurveTo(X + W - k - 2, Y + 26 + k * 0.4, X + W - k, Y + 62);
      g.lineTo(X + W - k, Y + H);
      g.closePath();
    };
    shape(3);
    g.fillStyle = '#e9e2d0';
    g.fill();
    shape(6);
    g.setLineDash([4, 4]);
    g.lineWidth = 4;
    g.strokeStyle = '#b99a55';
    g.stroke();
    g.setLineDash([]);
    shape(13);
    g.fillStyle = '#dcbf7c';
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = '#f0eadb';
    g.stroke();
    g.save();
    shape(16);
    g.clip();
    g.strokeStyle = '#f0ead8';
    g.lineWidth = 2;
    for (let y = -4; y < 22; y++)
      for (const q of [-1, 1]) {
        g.beginPath();
        g.moveTo(X + W / 2 - q * 40, Y + y * 16);
        g.lineTo(X + W / 2 + q * 40, Y + y * 16 + 64);
        g.stroke();
      }
    g.restore();
    for (const [y, h] of [
      [66, 62],
      [196, 66],
    ]) {
      part(g, '#e6dcc4', 190, X + 23, Y + y - 6, W - 46, h + 12);
      glass(g, X + 28, Y + y, W - 56, h, '#2c2a28', 2);
      lit(e, X + 28, Y + y, W - 56, h, 1);
    }
  });
  // the entrance doors: grey ornamental frame, white leaf doors with dark glass
  for (const n of ['door', 'kassa'])
    inside(n, (X, Y, W, H) => {
      part(g, WHITE, 200, X, Y, W, H);
      part(g, '#8d9096', 120, X + 4, Y + 4, W - 8, H - 4);
      for (let i = 0; i < 30; i++) {
        part(g, '#d3d2cc', 190, X + 5, Y + 14 + i * 5, 5, 2.6);
        part(g, '#d3d2cc', 190, X + W - 10, Y + 14 + i * 5, 5, 2.6);
        if (i < 16) part(g, '#d3d2cc', 190, X + 7 + i * 5, Y + 6, 2.6, 5);
      }
      part(g, WHITE, 170, X + 13, Y + 14, W - 26, H - 14);
      for (const q of [0, 1]) {
        const x = X + 21 + q * 26;
        part(g, '#d9d6cc', 200, x, Y + 42, 24, H - 42);
        glass(g, x + 5, Y + 48, 14, 58, '#efece4', 1);
        e.fillStyle = 'rgba(255,206,130,.95)';
        e.fillRect(x + 5, Y + 48, 14, 58);
        part(g, '#bdb9ad', 120, x + 5, Y + 114, 14, 20);
      }
      part(g, GILT, 220, X + 43, Y + 84, 6, 10);
      e.fillStyle = 'rgba(255,214,160,.3)';
      e.fillRect(X, Y, W, 40);
      if (n === 'kassa') {
        g.fillStyle = '#3a3a3a';
        g.font = '700 14px Georgia,serif';
        g.textAlign = 'center';
        g.fillText('КАССА', X + W / 2, Y + 34);
      }
    });
  // the tall window of the side foyers
  inside('hall', (X, Y, W, H) => {
    part(g, WHITE, 180, X, Y, W, H);
    glass(g, X + 5, Y + 5, W - 10, H - 10, '#3a3a38', 4);
    e.fillStyle = 'rgba(255,196,112,.8)';
    e.fillRect(X + 5, Y + 5, W - 10, H - 10);
    for (let i = 1; i < 9; i++) part(g, '#3a3a38', 150, X + 5, Y + 5 + i * 30, W - 10, 2.4);
    e.fillStyle = '#1a1208';
    for (let i = 1; i < 9; i++) e.fillRect(X + 5, Y + 5 + i * 30, W - 10, 2.4);
    for (let i = 1; i < 4; i++) e.fillRect(X + 5 + i * 20 - 1, Y + 5, 2.4, H - 10);
  });
  // invented show banners
  const show = (n, a, b, c, title, sub) =>
    inside(n, (X, Y, W, H) => {
      part(g, a, 130, X, Y, W, H);
      g.fillStyle = b;
      g.beginPath();
      g.arc(X + W * 0.56, Y + H * 0.56, W * 0.33, 0, 7);
      g.fill();
      g.strokeStyle = c;
      g.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        g.lineWidth = 7 - i * 0.8;
        g.beginPath();
        g.moveTo(X + 14 + i * 7, Y + H - 14);
        g.bezierCurveTo(
          X + 20 + i * 4,
          Y + H * 0.6,
          X + W * 0.9 - i * 6,
          Y + H * 0.72,
          X + W * 0.62 + i * 5,
          Y + H * 0.36 + i * 5,
        );
        g.stroke();
      }
      g.fillStyle = c;
      g.textAlign = 'center';
      g.font = '700 30px Georgia,serif';
      g.fillText(title, X + W / 2, Y + 44, W - 16);
      g.font = '600 13px Georgia,serif';
      g.fillText(sub, X + W / 2, Y + 64, W - 16);
      e.fillStyle = 'rgba(255,220,180,.12)';
      e.fillRect(X, Y, W, H);
    });
  show('showA', '#c8391f', '#e98a2c', '#fff0d2', 'ОПЕРА', 'ЖАҢА МАУСЫМ');
  show('showB', '#2b2350', '#7a4a9c', '#f3e6ff', 'БАЛЕТ', 'НОВЫЙ СЕЗОН');
  inside('poster', (X, Y, W, H) => {
    part(g, '#efece2', 150, X, Y, W, H);
    part(g, '#b9a27a', 150, X + 5, Y + 5, W - 10, H - 10);
    part(g, '#f4efe2', 140, X + 9, Y + 9, W - 18, H - 18);
    g.fillStyle = '#a3262a';
    g.textAlign = 'center';
    g.font = '700 23px Georgia,serif';
    g.fillText('АФИША', X + W / 2, Y + 42);
    for (let i = 0; i < 5; i++)
      part(g, '#6a6058', 130, X + 24 + (i % 2) * 8, Y + 58 + i * 9, W - 48 - (i % 2) * 16, 2.5);
    e.fillStyle = 'rgba(255,232,190,.6)';
    e.fillRect(X + 9, Y + 9, W - 18, H - 18);
  });
  // capital: rows of leaves
  inside('capital', (X, Y, W, H) => {
    part(g, dark, 70, X, Y, W, H);
    for (let j = 0; j < 3; j++)
      for (let i = -1; i < 6; i++) {
        const x = X + i * 13 + (j % 2) * 6.5,
          y = Y + H - j * 16;
        g.fillStyle = j % 2 ? mid : light;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x - 2, y - 15, x + 6, y - 21);
        g.quadraticCurveTo(x + 14, y - 15, x + 12, y);
        g.fill();
        part(g, dark, 90, x + 5.4, y - 16, 1.4, 15);
      }
    part(g, light, 210, X, Y, W, 6);
  });
  glow('capital', 'rgba(255,180,70,.3)');
  inside('foot', (X, Y, W, H) => {
    part(g, WHITE, 180, X, Y, W, H);
    part(g, '#35332f', 80, X, Y + 5, W, 20);
    for (let i = 0; i < 6; i++) {
      part(g, WHITE, 200, X + 2 + i * 11, Y + 8, 7, 9);
      part(g, WHITE, 200, X + 4 + i * 11, Y + 19, 3, 3);
    }
  });
  inside('panel', (X, Y, W, H) => {
    part(g, dark, 90, X, Y, W, H);
    g.strokeStyle = light;
    g.lineWidth = 3;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++)
        for (const q of [-1, 1]) {
          g.beginPath();
          g.arc(X + 11 + i * 22 + q * 4, Y + 9 + j * 16, 5, q > 0 ? 0 : 3.2, q > 0 ? 4.8 : 7.9);
          g.stroke();
        }
    g.strokeRect(X + 2, Y + 2, W - 4, H - 4);
  });
  inside('lattice', (X, Y, W, H) => {
    part(g, OLD ? '#8f8878' : '#4a3f24', 70, X, Y, W, H);
    g.strokeStyle = OLD ? '#d8d0c0' : '#a08542';
    g.lineWidth = 2.6;
    for (let i = -4; i < 9; i++)
      for (const q of [-1, 1]) {
        g.beginPath();
        g.moveTo(X + 20 - q * 30, Y + i * 12);
        g.lineTo(X + 20 + q * 30, Y + i * 12 + 36);
        g.stroke();
      }
  });
  inside('clock', (X, Y, W) => {
    const c = X + W / 2,
      d = Y + W / 2;
    part(g, '#2e2a24', 120, X, Y, W, W);
    for (const [q, rr, f] of [
      [g, 30, '#f7f3e6'],
      [e, 28, 'rgba(255,240,205,.95)'],
    ]) {
      q.fillStyle = f;
      q.beginPath();
      q.arc(c, d, rr, 0, 7);
      q.fill();
      q.strokeStyle = '#1d1a16';
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        q.lineWidth = i % 3 ? 1.6 : 3.4;
        q.beginPath();
        q.moveTo(c + Math.sin(a) * 21, d + Math.cos(a) * 21);
        q.lineTo(c + Math.sin(a) * 26, d + Math.cos(a) * 26);
        q.stroke();
      }
      q.lineWidth = 3;
      q.beginPath();
      q.moveTo(c - 10, d - 8);
      q.lineTo(c, d);
      q.lineTo(c + 7, d - 19);
      q.stroke();
    }
  });
}
/* four bays of the long sides, 18 m high: a ground storey, then two rows of narrow windows (pilasters are modelled) */
function sides(g, e, W, H) {
  const m = H / 18,
    bw = W / 4,
    y = (h) => H - h * m;
  patch(g, YEL, 128, 0, 0, W, H);
  for (let k = 0.95; k < 6; k += 0.9) patch(g, '#b18a3c', 60, 0, y(k + 0.4), W, 1.8);
  if (OLD) for (let k = 7; k < 17; k += 0.7) patch(g, '#c39c4c', 90, 0, y(k), W, 1.4);
  patch(g, GRANITE, 160, 0, y(1.2), W, 1.2 * m);
  for (let b = 0; b < 4; b++) {
    const x = (b + 0.5) * bw,
      w = 1.25 * (bw / 3.75);
    for (const [k, h, trim] of [
      [3.1, 2.1, 0],
      [7.3, 3.5, 1],
      [12.2, 3.2, 0],
    ]) {
      if (trim) {
        patch(g, WHITE, 190, x - w / 2 - 9, y(k + h) - 8, w + 18, h * m + 10);
        patch(g, WHITE, 225, x - w / 2 - 14, y(k + h) - 13, w + 28, 7);
      }
      pane(g, x - w / 2, y(k + h), w, h * m, '#3a3632', 2);
      lit(e, x - w / 2, y(k + h), w, h * m, 0.45);
      patch(g, SHADE, 205, x - w / 2 - 5, y(k) + 2, w + 10, 4);
    }
  }
}

/* ---------- helpers ---------- */
/* an upright picture from the sheet, facing out of the front */
const pic = (B, n, x, y, z, w, h, rep) =>
  B.quad(
    'operaArt',
    [x - w / 2, y, z],
    [x + w / 2, y, z],
    [x + w / 2, y + h, z],
    [x - w / 2, y + h, z],
    [0, 0, 1],
    '#fff',
    uv(A[n], rep),
  );
/* a wall from (xa, za) to (xb, zb) with a piece of the sheet on it */
const wall = (B, n, xa, za, xb, zb, y0, y1, hint, rep) =>
  B.quad('operaArt', [xa, y0, za], [xb, y0, zb], [xb, y1, zb], [xa, y1, za], hint, '#fff', uv(A[n], rep));
/* four upright faces with a piece of the sheet, r1 half-width at the top */
function post(B, n, x, z, y0, y1, r0, r1 = r0) {
  for (const [a, b] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ])
    B.quad(
      'operaArt',
      [x + a * r0 - b * r0, y0, z + b * r0 + a * r0],
      [x + a * r0 + b * r0, y0, z + b * r0 - a * r0],
      [x + a * r1 + b * r1, y1, z + b * r1 - a * r1],
      [x + a * r1 - b * r1, y1, z + b * r1 + a * r1],
      [a, 0, b],
      '#fff',
      uv(A[n]),
    );
}
const block = (B, x0, x1, z0, z1, y, h, color, d = 0, mat = 'plain') =>
  B.box(mat, (x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0) + d * 2, h, Math.abs(z1 - z0) + d * 2, color);
/* stacked slabs round a block, from [height, reach, colour] */
function cornice(B, x0, x1, z0, z1, y, list) {
  for (const [h, d, c] of list) {
    block(B, x0, x1, z0, z1, y, h, c, d);
    y += h;
  }
}
const sheetRoof = (B, a, b, c, d, hint) => {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) / 4,
    r = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 4;
  B.quad('roof', a, b, c, d, hint, GREEN, [0, 0, l, 0, l, r, 0, r]);
};
/* a green roof rising `h` over `inset` metres on every side to a flat top */
function hip(B, x0, x1, z0, z1, y, h, inset) {
  const o = [
      [x0, y, z1],
      [x1, y, z1],
      [x1, y, z0],
      [x0, y, z0],
    ],
    t = [
      [x0 + inset, y + h, z1 - inset],
      [x1 - inset, y + h, z1 - inset],
      [x1 - inset, y + h, z0 + inset],
      [x0 + inset, y + h, z0 + inset],
    ];
  for (let i = 0; i < 4; i++) sheetRoof(B, o[i], o[(i + 1) % 4], t[(i + 1) % 4], t[i], [0, 1, 0]);
  sheetRoof(B, ...t, [0, 1, 0]);
}
/* a low gable with its ridge along z (or along x), a green edge and coloured ends */
function gable(B, x0, x1, z0, z1, y, h, end, along = 'z') {
  const sw = along === 'x',
    P = (u, v, w) => (sw ? [w, v, u] : [u, v, w]),
    [a0, a1, b0, b1] = sw ? [z0, z1, x0, x1] : [x0, x1, z0, z1],
    m = (a0 + a1) / 2,
    o = 0.7;
  for (const s of [-1, 1]) {
    const e = s < 0 ? a0 - o : a1 + o,
      n = P(s, 4, 0);
    sheetRoof(B, P(e, y, b0 - o), P(e, y, b1 + o), P(m, y + h, b1 + o), P(m, y + h, b0 - o), n);
    B.quad(
      'plain',
      P(e, y - 0.3, b0 - o),
      P(e, y - 0.3, b1 + o),
      P(m, y + h - 0.3, b1 + o),
      P(m, y + h - 0.3, b0 - o),
      P(-s, -4, 0),
      SHADE,
    );
    B.quad('plain', P(e, y - 0.3, b0 - o), P(e, y - 0.3, b1 + o), P(e, y, b1 + o), P(e, y, b0 - o), P(s, 0, 0), GREEN);
    for (const [w, d] of [
      [b0 - o, -1],
      [b1 + o, 1],
    ])
      B.quad('plain', P(e, y - 0.3, w), P(m, y + h - 0.3, w), P(m, y + h, w), P(e, y, w), P(0, 0, d), GREEN);
  }
  for (const [w, d] of [
    [b0, -1],
    [b1, 1],
  ])
    B.quad('plain', P(a0, y - 0.3, w), P(a1, y - 0.3, w), P(m, y + h - 0.2, w), P(m, y + h - 0.2, w), P(0, 0, d), end);
}

/* ---------- the masses, shared by the near model and the far silhouette ---------- */
function masses(B, near) {
  const up = (x0, z0, x1, z1, y0, y1, n, mat = 'plain', color = YEL, bay = 3.75, tile = 18) => {
    const u = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / bay)) / 4;
    B.quad(near ? mat : 'plain', [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, color, [
      0,
      (y0 - T) / tile,
      u,
      (y0 - T) / tile,
      u,
      (y1 - T) / tile,
      0,
      (y1 - T) / tile,
    ]);
  };
  const S = ['operaSide', near ? '#fff' : '#cfae62'],
    top = EAVES - 1.4;
  // the body: long sides with windows, the rear, the plain foyer wings at the front
  up(X1, -22, X1, Z1, T, top, [1, 0, 0], ...S);
  up(X0, -22, X0, Z1, T, top, [-1, 0, 0], ...S);
  up(X0, Z1, X1, Z1, T, top, [0, 0, -1], ...S);
  cornice(B, X0, X1, Z0, Z1, top, [
    [0.55, 0.15, WHITE],
    [0.4, 0.4, SHADE],
    [0.4, 0.85, WHITE],
    [0.08, 0.95, GREEN],
  ]);
  hip(B, X0 - 0.9, X1 + 0.9, Z1 - 0.9, Z0 + 0.9, EAVES + 0.04, 2.6, 11);
  // the stage tower: a wide box with a low gable to the front, shoulders standing forward on both sides
  const tx = -0.4,
    tw = 17.8,
    ty = T + 25;
  for (const s of [-1, 1]) {
    block(B, tx + s * 12, tx + s * tw, -46.5, -52, T + 15, ty - T - 15, YEL);
    block(B, tx + s * 12, tx + s * tw, -46.5, -52, ty - 2.6, 0.3, GREEN, 0.12);
    block(B, tx + s * 11.6, tx + s * (tw + 0.3), -46.2, -52, ty, 0.35, WHITE, 0.1);
  }
  block(B, tx - tw, tx + tw, -49.7, -73.2, T + 15, ty - T - 15 + 0.35, YEL);
  block(B, tx - 11.6, tx + 11.6, -49.7, -60, ty - 0.1, 0.35, WHITE, 0.25);
  for (const s of [-1, 1]) B.box('plain', tx + s * tw, ty - 2.6, -62, 0.24, 0.3, 22.4, GREEN);
  gable(B, tx - tw, tx + tw, -73.2, -47.2, ty + 0.6, 4.8, YEL);
  block(B, tx - 2.6, tx + 2.6, -50, -60, ty + 4, 1.9, GREEN);
  gable(B, tx - 2.6, tx + 2.6, -60, -50, ty + 5.9, 1.5, GREEN);
  block(B, tx - tw, tx + tw, -73.2, Z1, T + 15, 8, YEL);
  block(B, tx - tw, tx + tw, -73.2, Z1, T + 23, 0.4, WHITE, 0.3);
  hip(B, tx - tw - 0.4, tx + tw + 0.4, Z1 - 0.4, -72.8, T + 23.4, 1.6, 7);
  // the two-storey rear building and the short wings that join it
  const low = (x0, x1, z0, z1, h) => {
    const M = ['st3', near ? '#fff' : '#d6c69a', 3.5, 23];
    up(x0, z1, x1, z1, T, h, [0, 0, 1], ...M);
    up(x0, z0, x1, z0, T, h, [0, 0, -1], ...M);
    up(x1, z0, x1, z1, T, h, [1, 0, 0], ...M);
    up(x0, z0, x0, z1, T, h, [-1, 0, 0], ...M);
    block(B, x0, x1, z0, z1, h, 0.35, WHITE, 0.35);
  };
  low(14.9, 40.8, -116.8, -103, 16.6);
  low(-44.2, -18.6, -116.6, -102.6, 16.6);
  low(-18.6, 14.9, -116.6, -105.6, 13.8);
  gable(B, 14.9, 40.8, -116.8, -103, 16.95, 2.6, '#d6c69a', 'x');
  gable(B, -44.2, -18.6, -116.6, -102.6, 16.95, 2.6, '#d6c69a', 'x');
  gable(B, -18, 14.3, -116.6, -105.6, 14.15, 2, '#d6c69a', 'x');
  for (const x of [13, -16.7]) {
    block(B, x - 2, x + 2, -105.8, Z1, 6.4, 4.4, '#d6c69a');
    block(B, x - 2, x + 2, -105.8, Z1, 10.8, 0.3, GREEN, 0.3);
  }
  block(B, -15, 11, -105.7, -100, 2, 6, '#d6c69a');
  block(B, -15, 11, -105.7, -100, 8, 0.25, GREEN, 0.25);
  // top of the front block
  for (const [x, z0, z1] of [
    [PX, 0, -8],
    [PX + 1.9, Z0, -13],
  ]) {
    for (const s of [-1, 1]) up(s * x, z0, s * x, z1, x > PX ? EAVES - 0.6 : ARCHI, CORN, [s, 0, 0]);
    cornice(B, -x, x, z0, z1, CORN, [
      [0.4, 0.2, SHADE],
      [0.35, 0.65, WHITE],
      [0.45, 1.15, WHITE],
      [0.1, 1.25, '#1f5a3e'],
    ]);
    hip(B, -x - 1.2, x + 1.2, z1 - 1.2, z0 + 1.2, SKIRT, 0.95, 2.1);
  }
  up(-PX - 1.9, -13, PX + 1.9, -13, EAVES, CORN, [0, 0, -1]);
  for (const s of [-1, 1]) up(s * PX, Z0, s * (PX + 1.9), Z0, EAVES - 0.6, CORN, [0, 0, 1]);
}

/* the openwork crest along a line on the roof: cups with a leaf inside, standing on a band of curls */
function crest(B, xa, za, xb, zb, y, k = 1) {
  const l = Math.hypot(xb - xa, zb - za),
    ux = (xb - xa) / l,
    uz = (zb - za) / l,
    n = Math.round(l / (0.9 * k)),
    c = '#c3c2bd';
  const flat = (o, p, col = c) => {
    const q = p.map(([a, b]) => [xa + ux * (o + a * k), y + b * k, za + uz * (o + a * k)]);
    for (const s of [-1, 1]) B.quad('plain', ...q, [-uz * s, 0, ux * s], s > 0 ? col : SHADE);
  };
  for (const [h, t] of [
    [0, 0.12],
    [0.72, 0.08],
  ])
    flat(0, [
      [0, h],
      [l / k, h],
      [l / k, h + t],
      [0, h + t],
    ]);
  const cup = [
    [-0.33, 1.74, 0.1],
    [-0.33, 1.34, 0.08],
    [-0.16, 1.06, 0.07],
    [0.16, 1.06, 0.07],
    [0.33, 1.34, 0.08],
    [0.33, 1.74, 0.1],
  ];
  for (let i = 0; i < n; i++) {
    const o = ((i + 0.5) * l) / n;
    for (let j = 0; j < 5; j++) {
      // each point is widened along the average direction of the pieces that meet there
      const e = [cup[j], cup[j + 1]].map(([a, b, w], m) => {
        const p = cup[Math.max(0, j + m - 1)],
          q = cup[Math.min(5, j + m + 1)],
          t = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
          nx = (-(q[1] - p[1]) / t) * w,
          ny = ((q[0] - p[0]) / t) * w;
        return [
          [a - nx, b - ny],
          [a + nx, b + ny],
        ];
      });
      flat(o, [e[0][0], e[1][0], e[1][1], e[0][1]]);
    }
    flat(o, [
      [0, 1.1],
      [0.13, 1.4],
      [0, 1.72],
      [-0.13, 1.4],
    ]);
    flat(o, [
      [-0.07, 0.1],
      [0.07, 0.1],
      [0.07, 1.02],
      [-0.07, 1.02],
    ]);
    for (const s of [-1, 1])
      flat(o, [
        [s * 0.1, 0.42],
        [s * 0.26, 0.2],
        [s * 0.42, 0.42],
        [s * 0.26, 0.64],
      ]);
  }
}
/* the light lattice railing on the edge of the lower roof */
function railing(B, x, za, zb, s) {
  const y = EAVES + 0.1,
    n = Math.round(Math.abs(zb - za) / 1.6),
    d = (zb - za) / n,
    c = '#d5dad6';
  const flat = (a, b, e, f) => {
    for (const q of [-1, 1]) B.quad('plain', a, b, e, f, [q, 0, 0], c);
  };
  for (const h of [0.12, 0.85]) flat([x, y + h, za], [x, y + h, zb], [x, y + h + 0.07, zb], [x, y + h + 0.07, za]);
  for (let i = 0; i < n; i++) {
    const a = za + d * i,
      b = a + d;
    flat([x, y - 0.1, a - 0.05], [x, y - 0.1, a + 0.05], [x, y + 1, a + 0.05], [x, y + 1, a - 0.05]);
    flat([x, y + 0.15, a], [x, y + 0.24, a], [x, y + 0.88, b], [x, y + 0.79, b]);
    flat([x, y + 0.79, a], [x, y + 0.88, a], [x, y + 0.24, b], [x, y + 0.15, b]);
  }
}

function front(B) {
  // ground storey: granite, grooved yellow render, the line above it
  const turn = [
    [-PX, 0, PX, 0, [0, 0, 1]],
    [PX, 0, PX, Z0, [1, 0, 0]],
    [-PX, 0, -PX, Z0, [-1, 0, 0]],
    [PX, Z0, X1, Z0, [0, 0, 1]],
    [X0, Z0, -PX, Z0, [0, 0, 1]],
    [X1, Z0, X1, -9.7, [1, 0, 0]],
    [X0, Z0, X0, -9.7, [-1, 0, 0]],
    [X1 + 0.8, -9.7, X1 + 0.8, -22.3, [1, 0, 0]],
    [X0 - 0.8, -9.7, X0 - 0.8, -22.3, [-1, 0, 0]],
  ];
  for (const [xa, za, xb, zb, n] of turn) {
    wall(B, 'rust', xa, za, xb, zb, T + 1.2, LEDGE, n, 1);
    if (xa === -PX && xb === PX) continue; // the front has its columns above
    wall(B, 'yellow', xa, za, xb, zb, LEDGE, za === 0 && zb === Z0 ? ARCHI + 0.1 : EAVES - 1.3, n);
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? X0 : X1,
      ends = [x, x + s * 0.8];
    for (const z of [-9.7, -22.3]) {
      const n = [0, 0, z > -10 ? 1 : -1];
      wall(B, 'rust', ends[0], z, ends[1], z, T + 1.2, LEDGE, n, 0.05);
      wall(B, 'yellow', ends[0], z, ends[1], z, LEDGE, EAVES - 1.3, n);
    }
    block(B, x - s * 2, x + s * 0.8, -9.7, -22.3, T - 4, 5.2, GRANITE, 0.12);
    block(B, x - s * 2, x + s * 0.8, -9.7, -22.3, LEDGE - 0.15, 0.28, '#c79f49', 0.14);
    cornice(B, x - s * 3, x + s * 0.8, -9.7, -22.3, EAVES - 1.42, [
      [0.55, 0.17, WHITE],
      [0.4, 0.42, SHADE],
      [0.41, 0.87, WHITE],
      [0.08, 0.97, GREEN],
    ]);
    // four tall pilasters with a great dark window in the middle
    const f = x + s * 0.8;
    for (const z of [-10.6, -13.1, -18.9, -21.4]) {
      B.box('plain', f, LEDGE + 0.15, z, 0.6, 9, 0.95, WHITE);
      B.box('plain', f, LEDGE + 0.15, z, 0.8, 0.6, 1.2, WHITE);
      B.box('plain', f, LEDGE + 8.4, z, 0.9, 0.75, 1.25, SHADE);
    }
    wall(B, 'hall', f + s * 0.05, -16 + s * 2.1, f + s * 0.05, -16 - s * 2.1, LEDGE + 0.5, LEDGE + 8.6, [s, 0, 0]);
    // the long side: slim pilasters between the windows
    block(B, x - s, x, -22, Z1, T - 4, 5.2, GRANITE, 0.12);
    block(B, x - s, x, -22, Z1, LEDGE - 0.15, 0.28, '#c79f49', 0.14);
    for (let i = 0; i < 19; i++) {
      const z = -22.6 - (i * (Z1 + 22.95) * -1) / 18;
      B.box('plain', x, LEDGE + 0.13, z, 0.5, 9.1, 0.75, WHITE);
      B.box('plain', x, LEDGE + 8.5, z, 0.8, 0.72, 1.05, SHADE);
    }
    if (OLD) crest(B, x + s * 0.3, -14, x + s * 0.3, Z1, EAVES + 0.1, 0.9);
    else railing(B, x + s * 0.3, -7.5, Z1, s);
  }
  block(B, X0, X1, Z0, -9.7, T - 4, 5.2, GRANITE, 0.12);
  block(B, X0, X1, Z0, -9.7, LEDGE - 0.15, 0.28, '#c79f49', 0.14);
  block(B, -PX, PX, 0, Z0, T - 4, 5.2, GRANITE, 0.12);
  block(B, -PX, PX, 0, Z0, LEDGE - 0.15, 0.28, '#c79f49', 0.16);

  // doors and the white banded piers under the columns
  DOORS.forEach((x, i) => {
    pic(B, i ? 'door' : 'kassa', x, T + 0.02, 0.2, 2.5, 3.85);
    B.box('plain', x, T, 0.09, 2.62, 3.95, 0.18, WHITE);
    B.box('plain', x, T + 4.55, 0.25, 0.22, 0.35, 0.5, '#4a4640');
    B.box('lamp', x, T + 4.3, 0.36, 0.2, 0.26, 0.2, '#fff');
  });
  for (const x of COLS) {
    B.box('plain', x, T, 0.1, 1.62, 1.2, 0.5, '#66676c');
    for (const s of [-1, 1]) wall(B, 'white', x + s * 0.75, 0, x + s * 0.75, 0.3, T + 1.2, LEDGE - 0.15, [s, 0, 0]);
    pic(B, 'white', x, T + 1.2, 0.3, 1.5, 5);
    for (const h of [2.05, 2.9, 3.75]) B.box('plain', x, T + h, 0.16, 1.51, 0.05, 0.3, '#b9b7b0');
    B.box('plain', x, T + 4.6, 0.2, 1.72, 0.22, 0.42, WHITE);
  }

  // the loggia: floor, side walls, ceiling, the ornamental bays
  B.quad(
    'plain',
    [-PY, LEDGE + 0.14, 0],
    [PY, LEDGE + 0.14, 0],
    [PY, LEDGE + 0.14, BACK],
    [-PY, LEDGE + 0.14, BACK],
    [0, 1, 0],
    '#a8a196',
  );
  B.quad('plain', [-PY, ARCHI, 0], [PY, ARCHI, 0], [PY, ARCHI, BACK], [-PY, ARCHI, BACK], [0, -1, 0], '#e4e0d6');
  wall(B, 'loggia', -PY, BACK, PY, BACK, LEDGE, ARCHI, [0, 0, 1]);
  for (const s of [-1, 1]) wall(B, 'loggia', s * PY, BACK, s * PY, 0, LEDGE, ARCHI, [-s, 0, 0]);
  for (const x of DOORS) pic(B, 'arch', x, LEDGE + 0.15, BACK + 0.06, 2.85, 9);
  for (const x of COLS) {
    const q = Math.abs(x) > 10;
    if (!q) {
      wall(B, 'white', x - 0.55, BACK + 0.3, x + 0.55, BACK + 0.3, LEDGE + 0.15, ARCHI - 1.1, [0, 0, 1]);
      for (const s of [-1, 1])
        wall(B, 'white', x + s * 0.55, BACK, x + s * 0.55, BACK + 0.3, LEDGE + 0.15, ARCHI - 1.1, [s, 0, 0]);
      pic(B, 'capital', x, ARCHI - 1.1, BACK + 0.4, 1.3, 1.1);
      B.box('plain', x, ARCHI - 1.1, BACK + 0.18, 1.28, 1.1, 0.4, GOLD);
    }
    // square columns: stepped foot with a black and white band, plain shaft, flaring leaf capital
    const z = -0.85;
    B.box('plain', x, LEDGE + 0.1, z, 1.75, 0.55, 1.75, WHITE);
    B.box('plain', x, LEDGE + 0.65, z, 1.6, 0.35, 1.6, WHITE);
    post(B, 'foot', x, z, LEDGE + 1, LEDGE + 1.5, 0.74);
    post(B, 'white', x, z, LEDGE + 1.5, ARCHI - 1.25, 0.67, 0.65);
    post(B, 'capital', x, z, ARCHI - 1.25, ARCHI - 0.18, 0.68, 0.92);
    B.box('plain', x, ARCHI - 0.18, z, 1.95, 0.2, 1.68, GOLD);
  }
  for (const x of DOORS) {
    const y = LEDGE + 0.13,
      z = -0.55;
    B.box('plain', x, y, z, BAY - 1.6, 0.22, 0.5, WHITE);
    B.box('plain', x, y + 1.05, z, BAY - 1.6, 0.2, 0.5, WHITE);
    for (let i = 0; i < 4; i++) B.box('plain', x - 1.2 + i * 0.8, y + 0.2, z, 0.24, 0.86, 0.36, WHITE);
    for (let i = 0; i < 3; i++) pic(B, 'lattice', x - 0.8 + i * 0.8, y + 0.2, z + 0.05, 0.58, 0.86);
  }

  // beam, frieze and the white panels over the pylons
  wall(B, 'band', -PX - 0.12, 0.2, PX + 0.12, 0.2, ARCHI, FRIEZE, [0, 0, 1], 2);
  for (const s of [-1, 1]) {
    wall(B, 'band', s * (PX + 0.12), 0.2, s * (PX + 0.12), Z0, ARCHI, FRIEZE, [s, 0, 0], 0.4);
    B.box('plain', s * (PX + 0.02), FRIEZE, -1.5, 0.14, CORN - FRIEZE, 3.2, WHITE);
  }
  block(B, -PX, PX, 0, -0.5, ARCHI, FRIEZE - ARCHI + 0.05, SHADE, 0.13);
  wall(B, 'frieze', -PY, 0.06, PY, 0.06, FRIEZE, CORN, [0, 0, 1], 1);
  for (const s of [-1, 1]) {
    const x = (s * (PX + PY)) / 2,
      w = PX - PY;
    pic(B, 'white', x, FRIEZE, 0.08, w, CORN - FRIEZE);
    pic(B, 'panel', x, FRIEZE + 0.55, 0.13, 3, 1.4);
    B.box('plain', s * PY, FRIEZE, 0.06, 0.14, CORN - FRIEZE, 0.14, WHITE);
    // the pylon: a frame of two pilasters and a lintel round a tall blank panel
    pic(B, 'yellow', x, LEDGE, 0, w, ARCHI - LEDGE);
    for (const q of [-1, 1]) {
      B.box('plain', x + q * 1.95, LEDGE + 0.13, 0.1, 0.8, 7.7, 0.4, WHITE);
      B.box('plain', x + q * 1.95, LEDGE + 0.13, 0.1, 1.1, 0.75, 0.6, WHITE);
      B.box('plain', x + q * 1.02, LEDGE + 1.2, 0.06, 0.24, 6.3, 0.24, WHITE);
    }
    B.box('plain', x, LEDGE + 7.75, 0.12, 4.9, 0.42, 0.45, WHITE);
    B.box('plain', x, LEDGE + 8.17, 0.12, 4.8, 0.25, 0.4, GOLD);
    B.box('plain', x, LEDGE + 8.42, 0.15, 5.2, 0.36, 0.6, WHITE);
    for (const h of [1.2, 7.26]) B.box('plain', x, LEDGE + h, 0.06, 2.28, 0.24, 0.24, WHITE);
    pic(B, 'panel', x, LEDGE + 0.4, 0.05, 2.2, 0.6);
    // show banner on the wall beside
    const b = (s * (PX + (s < 0 ? -X0 : X1))) / 2;
    B.box('plain', b, LEDGE + 0.6, Z0 + 0.1, 5.2, 8.5, 0.12, '#3a3a3a');
    pic(B, s < 0 ? 'showA' : 'showB', b, LEDGE + 0.65, Z0 + 0.2, 5.1, 8.4);
  }
  // teeth under the great cornice
  wall(B, 'dent', -PX - 0.23, 0.23, PX + 0.23, 0.23, CORN, CORN + 0.4, [0, 0, 1], 1);
  for (const s of [-1, 1])
    wall(B, 'dent', s * (PX + 0.23), 0.23, s * (PX + 0.23), Z0, CORN, CORN + 0.4, [s, 0, 0], 0.2);
  const c = PX - 0.7,
    y = SKIRT + 0.85;
  crest(B, -c, -0.75, c, -0.75, y);
  for (const s of [-1, 1]) {
    crest(B, s * c, -0.75, s * c, -7.6, y);
    crest(B, s * c, -7.6, s * (c + 1.9), -7.6, y);
    crest(B, s * (c + 1.9), -7.6, s * (c + 1.9), -12.2, y);
  }
  B.cyl('plain', 0, SKIRT, -6, 0.09, 8.4, '#e4e6e4', 6, 0.05);
  for (const s of [-1, 1]) {
    // the flag, plain sky blue with a yellow disc, hanging in a light wind
    const P = (u, v) => [0.06 + u * 2.6, SKIRT + 6.4 + v * 1.6 - u * u * 0.5, -6 + Math.sin(u * 5) * 0.22 + s * 0.015];
    for (let i = 0; i < 5; i++)
      B.quad('plain', P(i / 5, 0), P((i + 1) / 5, 0), P((i + 1) / 5, 1), P(i / 5, 1), [0, 0, s], '#1fa3c0');
    const o = P(0.5, 0.5);
    o[2] += s * 0.05;
    for (let i = 0; i < 6; i++) {
      const a = (k) => [o[0] + Math.sin((k * Math.PI) / 3) * 0.34, o[1] + Math.cos((k * Math.PI) / 3) * 0.34, o[2]];
      B.quad('plain', o, a(i), a(i + 1), a(i + 1), [0, 0, s], '#f2c832');
    }
  }
}

/* one of the two lamp posts with clocks */
function clockPost(B, x, z) {
  const w = '#f0ede4';
  for (const [r, y, h, c] of [
    [3, 0, 0.22, PINK],
    [2.5, 0.22, 0.22, '#b98f7c'],
    [1.9, 0.44, 0.95, '#a9705f'],
    [1.65, 1.39, 0.2, PINK],
  ])
    B.box('plain', x, T + y, z, r, h, r, c);
  const y = T + 1.59;
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.5, y],
      [0.36, y + 0.5],
      [0.3, y + 0.75],
    ],
    10,
    w,
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.3, y + 0.72],
      [0.4, y + 0.85],
      [0.28, y + 1.15],
      [0.2, y + 1.2],
    ],
    10,
    GILT,
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.27, y + 1.2],
      [0.15, y + 3.6],
    ],
    8,
    w,
    (i) => (i % 2 ? w : '#d9d6cc'),
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.15, y + 3.55],
      [0.33, y + 3.75],
      [0.3, y + 3.9],
      [0.12, y + 4],
    ],
    10,
    GILT,
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.12, y + 4],
      [0.22, y + 4.35],
      [0.12, y + 4.7],
      [0.2, y + 5],
    ],
    8,
    w,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.3,
      sx = Math.sin(a),
      cz = Math.cos(a),
      P = (d, h) => [x + sx * d, y + h, z + cz * d];
    for (const [d0, h0, d1, h1] of [
      [0.1, 4.3, 0.5, 4.1],
      [0.5, 4.1, 0.82, 4.4],
    ])
      for (const s of [-1, 1])
        B.quad('plain', P(d0, h0), P(d1, h1), P(d1, h1 + 0.09), P(d0, h0 + 0.09), [cz * s, 0, -sx * s], GILT);
    const lx = x + sx * 0.82,
      lz = z + cz * 0.82;
    B.lathe(
      'plain',
      lx,
      lz,
      [
        [0.03, y + 4.35],
        [0.13, y + 4.45],
      ],
      6,
      GILT,
    );
    B.lathe(
      'lamp',
      lx,
      lz,
      [
        [0.1, y + 4.45],
        [0.17, y + 4.85],
      ],
      6,
      '#fff',
    );
    B.lathe(
      'plain',
      lx,
      lz,
      [
        [0.21, y + 4.85],
        [0.08, y + 5.02],
        [0, y + 5.18],
      ],
      6,
      GILT,
    );
  }
  // two faces set like an open book towards the street, each a shallow drum
  for (const s of [-1, 1]) {
    const a = s * 0.75,
      nx = Math.sin(a),
      nz = Math.cos(a),
      cy = y + 5.6,
      P = (k, r, d) => [
        x + nx * d + nz * Math.sin((k * Math.PI) / 7) * r,
        cy + Math.cos((k * Math.PI) / 7) * r,
        z + nz * d - nx * Math.sin((k * Math.PI) / 7) * r,
      ];
    const [u0, v0, , , u1, v1] = uv(A.clock),
      U = (k) => [
        (u0 + u1) / 2 + Math.sin((k * Math.PI) / 7) * (u1 - u0) * 0.5,
        (v0 + v1) / 2 + Math.cos((k * Math.PI) / 7) * (v1 - v0) * 0.5,
      ];
    for (let k = 0; k < 14; k++) {
      const p = P(k, 0.52, 0.6),
        q = P(k + 1, 0.52, 0.6);
      B.quad('operaArt', [x + nx * 0.6, cy, z + nz * 0.6], p, q, q, [nx, 0, nz], '#fff', [
        (u0 + u1) / 2,
        (v0 + v1) / 2,
        ...U(k),
        ...U(k + 1),
        ...U(k + 1),
      ]);
      const h = ((k + 0.5) * Math.PI) / 7;
      B.quad(
        'plain',
        P(k, 0.54, 0.61),
        P(k + 1, 0.54, 0.61),
        P(k + 1, 0.5, 0),
        P(k, 0.5, 0),
        [nz * Math.sin(h), Math.cos(h), -nx * Math.sin(h)],
        w,
      );
      B.quad('plain', [x, cy, z], P(k, 0.5, 0), P(k + 1, 0.5, 0), P(k + 1, 0.5, 0), [-nx, 0, -nz], w);
    }
  }
  // a gilded bird with raised wings
  const e = y + 6.2;
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.05, e],
      [0.13, e + 0.18],
      [0.07, e + 0.42],
      [0, e + 0.5],
    ],
    6,
    GILT,
  );
  for (const s of [-1, 1])
    for (const n of [-1, 1])
      B.quad(
        'plain',
        [x, e + 0.16, z],
        [x + s * 0.4, e + 0.38, z],
        [x + s * 0.72, e + 0.72, z - 0.1],
        [x + s * 0.12, e + 0.38, z],
        [0, 0, n],
        GILT,
      );
}
function stand(B, x, z) {
  for (const s of [-1, 1]) {
    B.box('plain', x + s * 1.25, T, z, 0.62, 0.35, 0.62, SHADE);
    B.box('plain', x + s * 1.25, T + 0.35, z, 0.42, 2.25, 0.42, WHITE);
  }
  B.box('plain', x, T + 2.6, z, 3.1, 0.35, 0.6, WHITE);
  B.box('plain', x, T + 2.95, z, 3.5, 0.16, 0.85, WHITE);
  B.box('plain', x, T + 0.5, z, 2, 1.9, 0.16, SHADE);
  pic(B, 'poster', x, T + 0.52, z + 0.1, 1.95, 1.85);
}

function square(B, ground) {
  // the terrace: paving, a wall of granite blocks with a pale coping, steps in the middle
  const E = 13.4,
    q = '#ddd6cc';
  B.flat('pave', -36, 0, 36, E, T, q);
  for (const s of [-1, 1]) {
    B.flat('pave', s < 0 ? -36 : PX, Z0, s < 0 ? -PX : 36, 0, T, q);
    B.flat('pave', s < 0 ? -36 : 25.5, -15, s < 0 ? -26 : 36, Z0, T, q);
    B.box('plain', s * 23.75, -4, E, 25, 3.85 + T, 0.5, '#7f8085');
    B.box('plain', s * 23.75, T - 0.16, E, 25.1, 0.24, 0.66, '#c9c4bb');
    B.box('plain', s * 36, -4, -0.8, 0.5, 3.85 + T, 28.9, '#7f8085');
    B.box('plain', s * 36, T - 0.16, -0.8, 0.66, 0.24, 28.9, '#c9c4bb');
    for (let i = 0; i < 4; i++)
      B.box('plain', s * 31, -3, -15.25 - i * 0.6, 9.6, 3 + T - 0.02 - i * 0.14, 0.62, i % 2 ? '#a9a49c' : '#b8b2a9');
    for (let x = 12.5; x < 36; x += 1.5) B.box('plain', s * x, -2, E + 0.25, 0.04, 1.85 + T, 0.03, '#5e5f63');
    B.box('plain', s * 23.75, T - 0.62, E + 0.25, 25, 0.04, 0.03, '#5e5f63');
    B.box('plain', s * 11.3, -4, E + 1.4, 0.5, 4 + T - 0.5, 2.6, '#7f8085');
  }
  for (let i = 0; i < 9; i++)
    B.box('plain', 0, -4, E + 0.18 + i * 0.36, 22.2, 4 + T - 0.01 - i * 0.15, 0.37, i % 2 ? STEP : '#a87a70');
  for (const s of [-1, 1]) {
    clockPost(B, s * 13.6, 11);
    stand(B, s * 18, 11.2);
  }

  // the fountain: a heavy rounded rim that follows the ground, green water, brass rings and jets
  const { x0, x1, z0, z1 } = RIM,
    prof = [
      [1.25, -0.6],
      [1.25, 0.32],
      [0.72, 0.36],
      [0.7, 0.62],
      [0.5, 0.86],
      [0.1, 0.98],
      [-0.3, 0.9],
      [-0.52, 0.66],
      [-0.55, 0.1],
    ];
  const side = (ax, az, bx, bz, ox, oz) => {
    const l = Math.hypot(bx - ax, bz - az),
      n = Math.ceil(l / 6);
    for (let i = 0; i < n; i++) {
      const at = (t, [d, h]) => {
        const x = ax + (bx - ax) * t,
          z = az + (bz - az) * t;
        return [x + ox * d, ground(x, z) + h, z + oz * d];
      };
      for (let j = 0; j + 1 < prof.length; j++) {
        const [d0, h0] = prof[j],
          [d1, h1] = prof[j + 1],
          a = h1 - h0,
          b = d0 - d1;
        B.quad(
          'plain',
          at(i / n, prof[j]),
          at((i + 1) / n, prof[j]),
          at((i + 1) / n, prof[j + 1]),
          at(i / n, prof[j + 1]),
          [ox * a, b, oz * a],
          j === 7 ? '#a58a72' : '#cda68f',
          [0, 0, l / n / 4, 0, l / n / 4, 0.1, 0, 0.1],
        );
      }
    }
  };
  side(x0, z0, x1, z0, 0, -1);
  side(x0, z1, x1, z1, 0, 1);
  side(x0, z0, x0, z1, -1, 0);
  side(x1, z0, x1, z1, 1, 0);
  for (const x of [x0, x1])
    for (const z of [z0, z1]) {
      const g = ground(x, z);
      B.box('plain', x, g - 0.6, z, 2.5, 0.95, 2.5, '#cfab94');
      B.box('plain', x, g + 0.3, z, 1.75, 0.7, 1.75, '#d8b59d');
      B.lathe(
        'plain',
        x,
        z,
        [
          [0.98, g + 1],
          [0.7, g + 1.18],
          [0, g + 1.26],
        ],
        12,
        '#cda68f',
      );
    }
  const nx = 8,
    W = (i, k) => {
      const x = x0 + ((x1 - x0) * i) / nx,
        z = z0 + ((z1 - z0) * k) / 2;
      return [x, ground(x, z) + 0.22, z];
    };
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < 2; k++)
      B.quad('water', W(i, k), W(i + 1, k), W(i + 1, k + 1), W(i, k + 1), [0, 1, 0], '#c6e0a4', [
        i * 1.4,
        k * 1.4,
        i * 1.4 + 1.4,
        k * 1.4,
        i * 1.4 + 1.4,
        k * 1.4 + 1.4,
        i * 1.4,
        k * 1.4 + 1.4,
      ]);
  const strip = (x, y, z, a, reach, h, w, t0 = 0, t1 = 1) => {
    // one thread of water, up and over
    const p = (t) => [x + Math.sin(a) * reach * t, y + h * (1 - (1.42 * t - 1) ** 2), z + Math.cos(a) * reach * t],
      n = 5;
    for (let i = 0; i < n; i++) {
      const s = p(t0 + ((t1 - t0) * i) / n),
        e = p(t0 + ((t1 - t0) * (i + 1)) / n),
        c = Math.cos(a * 3.1) * w,
        d = Math.sin(a * 3.1) * w;
      B.quad(
        'foam',
        [s[0] - c, s[1], s[2] - d],
        [s[0] + c, s[1], s[2] + d],
        [e[0] + c, e[1], e[2] + d],
        [e[0] - c, e[1], e[2] - d],
        [0, 1, 0.3],
        '#f4fbff',
      );
    }
  };
  for (let i = 0; i < 10; i++) {
    const x = x0 + 4.8 + (i % 5) * 9.55,
      z = i < 5 ? 33.6 : 38.9,
      y = ground(x, z) + 0.22;
    B.lathe(
      'plain',
      x,
      z,
      [
        [1.02, y + 0.2],
        [1.1, y + 0.27],
        [1.02, y + 0.34],
        [0.94, y + 0.27],
        [1.02, y + 0.2],
      ],
      14,
      '#9a7a35',
    );
    B.cyl('plain', x, y - 0.1, z, 0.08, 1, '#86692c', 6);
    for (let k = 0; k < 5; k++)
      B.box(
        'plain',
        x + Math.sin(k * 1.257) * 1.02,
        y - 0.1,
        z + Math.cos(k * 1.257) * 1.02,
        0.07,
        0.36,
        0.07,
        '#86692c',
      );
    for (let k = 0; k < 14; k++) strip(x, y + 0.75, z, k * 0.449, 1.35, 0.35, 0.025);
  }
  for (const [x, h] of [
    [-13.8, 6.2],
    [-4.3, 7.2],
    [5.3, 7.2],
    [14.8, 6.2],
  ]) {
    const y = ground(x, 36.2) + 0.2;
    for (let k = 0; k < 60; k++)
      strip(x, y, 36.2, k * 2.4, 0.4 + (k % 7) * 0.16, h * (0.55 + ((k * 7) % 11) * 0.045), 0.014 + (k % 3) * 0.009);
  }
}

function build(B, { ground }) {
  masses(B, true);
  front(B);
  square(B, ground);
}
/* from a distance: the masses, white columns on a shaded wall, the golden band */
function far(B) {
  masses(B, false);
  const Y = '#d8b059';
  block(B, -PX, PX, BACK, -7, 0, ARCHI, '#a98544');
  for (const s of [-1, 1]) block(B, s * PY, s * PX, 0, -7, 0, ARCHI, Y);
  block(B, -PY, PY, 0, -7, 0, LEDGE, Y);
  block(B, X0, X1, Z0, -22, 0, EAVES - 1.4, Y);
  block(B, -PX, PX, 0, -7, ARCHI, CORN - ARCHI, WHITE);
  B.box('plain', 0, FRIEZE, 0.1, PY * 2, CORN - FRIEZE, 0.3, GOLD);
  for (const x of COLS) B.box('plain', x, LEDGE, -0.85, 1.4, ARCHI - LEDGE, 1.4, WHITE);
  for (const s of [-1, 1])
    for (let i = 0; i < 19; i++) B.box('plain', s < 0 ? X0 : X1, LEDGE, -22.9 - i * 3.73, 0.6, 9, 1, WHITE);
  block(B, -PX + 0.7, PX - 0.7, -0.75, -12, SKIRT + 0.8, 1.5, '#c9c8c2');
}

const line = (x0, z0, x1, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
const ids = [482, 483, 484, 485, 486, 487, 488, 489, 490, 491];
export default {
  id: 'opera',
  x: 210.1,
  z: 727.15,
  yaw: -3.0506,
  skins: Object.fromEntries(ids.map((i) => ['w1459045' + i, null])),
  facades: { operaArt: (g, e) => sheet(g, e), operaSide: sides },
  floors: [
    { x0: -36, x1: 36, z0: -15, z1: 13.4, h0: T, h1: T },
    { x0: -11.1, x1: 11.1, z0: 13.4, z1: 16.6, h0: T, h1: -0.35 },
    { x0: -36, x1: -26, z0: -17.4, z1: -15, h0: 0.45, h1: T },
    { x0: 26, x1: 36, z0: -17.4, z1: -15, h0: 0.45, h1: T },
  ],
  walls: [
    ...line(-PX + 0.4, -0.3, PX - 0.4, -7),
    ...line(X0 + 0.4, Z0 - 0.4, X1 - 0.4, Z1 + 0.4),
    ...line(X0 - 0.4, -10.1, X1 + 0.4, -21.9),
    ...line(-43.8, -116.2, 40.4, -103.2),
    ...line(-18.4, -103, 14.8, -91),
    [-36, 13.4, -11.5, 13.4],
    [11.5, 13.4, 36, 13.4],
    [-36, 13.4, -36, -14.8],
    [36, 13.4, 36, -14.8],
    ...line(-14.6, 10, -12.6, 12),
    ...line(12.6, 10, 14.6, 12),
    [-19.3, 11.2, -16.7, 11.2],
    [16.7, 11.2, 19.3, 11.2],
    ...line(RIM.x0 - 0.6, RIM.z0 - 0.6, RIM.x1 + 0.6, RIM.z1 + 0.6),
  ],
  build,
  far,
};
