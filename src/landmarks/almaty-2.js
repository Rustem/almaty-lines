/* Almaty-2 railway station, the north end of Abylai Khan Avenue, with Abylai Khan's monument in the square.
   Plan from the OpenStreetMap parts; the central block measured on reference/almaty-2/front-2018.jpg, the wings,
   rotundas, roofs and lettering on aerial-station.jpg (2022). See docs/sights/almaty-2.md.
   Estimated: every height, the north face and its canopy, the west end block and east annex, the night lighting,
   the shelters' height and fittings, the monument (size, facing, shape of horse and rider), the figure that stood here
   before 2000, the platforms' width. The marble is today's and is shown in every year.
   Frame: the middle of the central front, x east along the front, z out of the front (south). */
import { part, glass } from '../city.js';
import { YEAR } from '../era.js';
import { W } from '../world.js';

const MX = -329,
  MZ = -1988,
  YAW = 0.08,
  COS = Math.cos(YAW),
  SIN = Math.sin(YAW);
const TRIM = '#dcd9d1',
  SHADE = '#b9b6ae',
  GILT = '#5e4c2a', // dull bronze-gold: daylight in the game lifts it to about #8a6d32
  GILT_LIT = '#6d5932',
  PLINTH = '#8a877c',
  BRONZE = '#4b4a38',
  ROOF = '#6d4b46', // weathered red-brown painted metal
  WALL = '#d6d8db', // tint of the walls; columns are left white so that they stand out
  LETTER = '#2487bd',
  TAU = Math.PI * 2;
/* to the model's frame from map metres */
const local = (X, Z) => [(X - MX) * COS - (Z - MZ) * SIN, (X - MX) * SIN + (Z - MZ) * COS];
const toMap = (x, z) => [MX + x * COS + z * SIN, MZ - x * SIN + z * COS];
/* a fixed "random" number for a thing numbered n */
const rnd = (n) => {
  const s = Math.sin(n * 91.17 + 13.3) * 43758.5453;
  return s - Math.floor(s);
};

/* ---------- painted textures ---------- */
/* marble ashlar, 4 m square: panels 1.33 x 0.67 m with grey veins */
function marble(g, e, W, H) {
  part(g, '#cac9c4', 128, 0, 0, W, H);
  const w = W / 3,
    h = H / 6;
  let n = 0;
  for (let r = 0; r < 6; r++)
    for (let k = -1; k < 3; k++) {
      const x = k * w + (r % 2) * (w / 2),
        y = r * h,
        t = rnd(r * 7 + ((k + 3) % 3));
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      g.fillStyle = t < 0.6 ? `rgba(96,100,108,${0.06 + t * 0.34})` : `rgba(255,250,240,${(t - 0.6) * 0.75})`;
      g.fillRect(x, y, w, h);
      for (let v = 0; v < 4; v++) {
        n++;
        let px = x + rnd(n) * w,
          py = y + rnd(n + 0.3) * h;
        g.strokeStyle = `rgba(105,108,115,${0.12 + rnd(n + 0.6) * 0.22})`;
        g.lineWidth = 0.8 + rnd(n + 0.9) * 3;
        g.beginPath();
        g.moveTo(px, py);
        for (let s = 0; s < 4; s++) g.lineTo((px += 14 + rnd(n * 3 + s) * 22), (py += (rnd(n * 5 + s) - 0.35) * 26));
        g.stroke();
      }
      g.restore();
      g.fillStyle = 'rgba(70,68,64,.5)';
      g.fillRect(x, y, w, 2);
      g.fillRect(x, y, 2, h);
    }
}
/* everything that is one picture: windows, the great fanlight, doors, boards, the frieze. 512 square. */
const A = {
  tallLit: [0, 0, 96, 256],
  tall: [96, 0, 192, 256],
  sq: [192, 0, 256, 72],
  winLit: [192, 80, 280, 208],
  win: [288, 80, 376, 208],
  door: [0, 264, 120, 432],
  board: [384, 0, 512, 168],
  fan: [224, 288, 512, 432],
  frieze: [0, 448, 512, 512],
};
function sheet(g, e, W, H) {
  part(g, '#cfccc4', 128, 0, 0, W, H);
  const glow = (x, y, w, h, c) => {
    e.fillStyle = c;
    e.fillRect(x, y, w, h);
  };
  const pane = (r, lit, rows, cols, frame = '#e8e6e0') => {
    const [x, y, x1, y1] = r,
      w = x1 - x,
      h = y1 - y;
    part(g, frame, 190, x, y, w, h);
    glass(g, x + 7, y + 7, w - 14, h - 14, frame, 2);
    g.fillStyle = 'rgba(30,45,55,.45)';
    g.fillRect(x + 7, y + 7, w - 14, h - 14);
    if (lit) glow(x + 7, y + 7, w - 14, h - 14, 'rgba(255,196,110,.75)');
    g.fillStyle = frame;
    e.fillStyle = '#000';
    for (let i = 1; i < cols; i++) {
      g.fillRect(x + (w * i) / cols - 3, y, 6, h);
      e.fillRect(x + (w * i) / cols - 3, y, 6, h);
    }
    for (let i = 1; i < rows; i++) {
      g.fillRect(x, y + (h * i) / rows - 3, w, 6);
      e.fillRect(x, y + (h * i) / rows - 3, w, 6);
    }
  };
  pane(A.tallLit, true, 3, 2);
  pane(A.tall, false, 3, 2);
  pane(A.sq, false, 1, 2);
  pane(A.winLit, true, 2, 2);
  pane(A.win, false, 2, 2);
  // double doors of dark wood with glazed upper panels
  {
    const [x, y, x1, y1] = A.door,
      w = x1 - x,
      h = y1 - y;
    part(g, '#3a2418', 150, x, y, w, h);
    for (const s of [0, 1]) {
      const a = x + 10 + (s * w) / 2,
        b = w / 2 - 20;
      part(g, '#57656c', 90, a, y + 36, b, 68);
      glow(a, y + 36, b, 68, 'rgba(255,190,100,.8)');
      part(g, '#4d3122', 190, a, y + 114, b, 42);
      part(g, '#c9a24a', 200, x + w / 2 - 9 + s * 14, y + 100, 4, 22);
    }
    part(g, '#22150e', 80, x + w / 2 - 2, y, 4, h);
    part(g, '#57656c', 90, x + 10, y + 8, w - 20, 20);
    glow(x + 10, y + 8, w - 20, 20, 'rgba(255,190,100,.8)');
  }
  // blue information boards between two gilded strips
  {
    const [x, y, x1, y1] = A.board,
      w = x1 - x,
      h = y1 - y;
    part(g, '#cfccc4', 128, x, y, w, h);
    for (const a of [x + 2, x1 - 20]) {
      part(g, '#a5843a', 190, a, y, 18, h);
      g.fillStyle = '#6d541f';
      for (let k = y + 6; k < y1 - 6; k += 12) {
        g.beginPath();
        g.arc(a + 9, k, 4, 0, 7);
        g.fill();
      }
    }
    for (const [a, b, c] of [
      [8, 26, '#2a2320'],
      [42, 52, '#2a4f9c'],
      [102, 42, '#2a4f9c'],
    ]) {
      part(g, c, 180, x + 28, y + a, w - 56, b);
      g.fillStyle = a < 20 ? '#e0483a' : '#dfe6f4';
      for (let k = y + a + 8; k < y + a + b - 4; k += 9) g.fillRect(x + 36, k, (w - 72) * (0.5 + rnd(k) * 0.5), 3);
      glow(x + 28, y + a, w - 56, b, a < 20 ? 'rgba(220,60,40,.5)' : 'rgba(60,110,220,.35)');
    }
  }
  // the fanlight: twelve spokes and a small inner half circle
  {
    const [x, y, x1, y1] = A.fan,
      cx = (x + x1) / 2,
      R = y1 - y;
    part(g, '#e8e6e0', 190, x, y, x1 - x, R);
    const half = (ctx, r, c) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(cx, y1, r, Math.PI, TAU);
      ctx.fill();
    };
    half(g, R - 6, '#55646e');
    const q = g.createLinearGradient(x, y, x1, y1);
    q.addColorStop(0.2, 'rgba(190,210,225,.55)');
    q.addColorStop(0.55, 'rgba(190,210,225,0)');
    half(g, R - 6, q);
    half(e, R - 6, 'rgba(255,200,120,.8)');
    for (const [ctx, c] of [
      [g, '#eceae4'],
      [e, '#000'],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = 5;
      for (let i = 1; i < 12; i++) {
        const a = Math.PI + (i * Math.PI) / 12;
        ctx.beginPath();
        ctx.moveTo(cx, y1);
        ctx.lineTo(cx + Math.cos(a) * R, y1 + Math.sin(a) * R);
        ctx.stroke();
      }
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, y1, R * 0.33, Math.PI, TAU);
      ctx.stroke();
    }
    half(g, R * 0.3, '#cfccc4');
    half(e, R * 0.3, '#000');
    half(g, R * 0.19, '#77808a');
  }
  // dark bronze relief: a procession of small figures, no likeness of anyone
  {
    const [x, y, x1, y1] = A.frieze;
    part(g, '#4a3522', 110, x, y, x1, y1 - y);
    for (let i = 0; i < 40; i++) {
      const u = 8 + i * 12.6,
        t = rnd(i + 50) * 8;
      g.fillStyle = i % 3 ? '#77593a' : '#6a4d30';
      g.beginPath();
      g.arc(u, y + 15 + t, 5, 0, 7);
      g.fill();
      g.beginPath();
      g.ellipse(u + (rnd(i) - 0.5) * 6, y + 40 + t / 2, 6 + rnd(i + 9) * 3, 17, (rnd(i + 3) - 0.5) * 0.6, 0, 7);
      g.fill();
    }
    part(g, '#8a6d42', 200, x, y, x1, 5);
    part(g, '#8a6d42', 200, x, y1 - 5, x1, 5);
  }
}
const uvOf = ([x, y, x1, y1]) => {
  const a = x / 512,
    b = x1 / 512,
    c = 1 - y1 / 512,
    d = 1 - y / 512;
  return [a, c, b, c, b, d, a, d];
};

/* ---------- building blocks ---------- */
/* a marble wall from (x0, z0) to (x1, z1) */
function wall(B, x0, z0, x1, z1, y0, y1, n, color = WALL) {
  const l = Math.hypot(x1 - x0, z1 - z0) / 4;
  B.quad('a2stone', [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, color, [
    0,
    y0 / 4,
    l,
    y0 / 4,
    l,
    y1 / 4,
    0,
    y1 / 4,
  ]);
}
/* a picture from the sheet, flat, facing +z (dir 1) or -z (dir -1) */
function pic(B, name, x, y, z, w, h, dir = 1) {
  const a = x - (w / 2) * dir,
    b = x + (w / 2) * dir;
  B.quad('a2sheet', [a, y, z], [b, y, z], [b, y + h, z], [a, y + h, z], [0, 0, dir], '#fff', uvOf(A[name]));
}
/* a window with its sill and hood */
function windowAt(B, name, x, y, z, w, h, dir = 1, hood = true) {
  pic(B, name, x, y, z + 0.05 * dir, w, h, dir);
  B.box('plain', x, y - 0.16, z + 0.1 * dir, w + 0.34, 0.16, 0.22, TRIM);
  if (hood) B.box('plain', x, y + h, z + 0.09 * dir, w + 0.34, 0.18, 0.2, TRIM);
}
/* a many-sided marble shaft, flat facets */
function shaft(B, x, z, y0, r0, y1, r1, mat = 'a2stone', color = '#fff', n = 10) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU,
      b = ((i + 1) / n) * TAU,
      m = (a + b) / 2,
      u = (i / n) * 1.3;
    B.quad(
      mat,
      [x + Math.sin(a) * r0, y0, z + Math.cos(a) * r0],
      [x + Math.sin(b) * r0, y0, z + Math.cos(b) * r0],
      [x + Math.sin(b) * r1, y1, z + Math.cos(b) * r1],
      [x + Math.sin(a) * r1, y1, z + Math.cos(a) * r1],
      [Math.sin(m), 0, Math.cos(m)],
      color,
      [u, y0 / 4, u + 0.13, y0 / 4, u + 0.13, y1 / 4, u, y1 / 4],
    );
  }
}
/* a tall column of the portal: base ring, shaft, gilded Corinthian capital */
function column(B, x, z, y0, top) {
  B.box('plain', x, y0, z, 1.3, 0.18, 1.3, PLINTH);
  shaft(B, x, z, y0 + 0.18, 0.66, y0 + 0.4, 0.6, 'plain', '#55534d');
  shaft(B, x, z, y0 + 0.4, 0.53, top - 1.05, 0.46);
  shaft(B, x, z, top - 1.05, 0.54, top - 0.93, 0.54, 'plain', GILT);
  shaft(B, x, z, top - 0.93, 0.47, top - 0.2, 0.66, 'plain', GILT, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    B.box('plain', x + Math.sin(a) * 0.56, top - 0.93, z + Math.cos(a) * 0.56, 0.2, 0.36, 0.2, GILT_LIT);
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) B.box('plain', x + s * 0.54, top - 0.44, z + t * 0.54, 0.24, 0.26, 0.24, GILT_LIT);
  B.box('plain', x, top - 0.2, z, 1.36, 0.2, 1.36, TRIM);
}
/* the lower, plainer columns of the wings: scroll capitals */
function ionic(B, x, z, y0, top) {
  B.box('plain', x, y0, z, 1.14, 0.14, 1.14, PLINTH);
  shaft(B, x, z, y0 + 0.14, 0.55, y0 + 0.34, 0.5, 'plain', SHADE, 8);
  shaft(B, x, z, y0 + 0.34, 0.46, top - 0.45, 0.4, 'a2stone', '#fff', 8);
  B.box('plain', x, top - 0.45, z, 0.86, 0.29, 0.86, GILT);
  for (const s of [-1, 1]) B.box('plain', x + s * 0.47, top - 0.6, z + 0.05, 0.24, 0.34, 0.92, GILT_LIT);
  B.box('plain', x, top - 0.16, z, 1.16, 0.16, 1.08, TRIM);
}
/* a moulded cornice along the front from x0 to x1, its face at z, its top at y */
function cornice(B, x0, x1, z, y, back = 0.6) {
  const slab = (out, y0, h, c) =>
    B.box('plain', (x0 + x1) / 2, y0, z - back / 2 + out / 2, x1 - x0 + out, h, back + out, c);
  slab(0.16, y - 0.85, 0.18, SHADE);
  slab(0.46, y - 0.47, 0.2, TRIM);
  slab(0.62, y - 0.27, 0.27, '#e2dfd7');
  for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.62) B.box('plain', x, y - 0.67, z + 0.16, 0.28, 0.2, 0.32, TRIM, 'b');
}
/* a gilded standing figure, about 1.8 m, with no likeness of anyone */
function figure(B, x, y, z, k = 1, color = GILT) {
  const l = (p) => p.map(([r, h]) => [r * k, y + h * k]);
  B.lathe(
    'plain',
    x,
    z,
    l([
      [0.3, 0],
      [0.24, 0.55],
      [0.2, 0.95],
      [0.3, 1.38],
      [0.1, 1.5],
    ]),
    7,
    color,
  );
  B.lathe(
    'plain',
    x,
    z,
    l([
      [0.08, 1.48],
      [0.16, 1.62],
      [0.12, 1.76],
      [0.01, 1.82],
    ]),
    7,
    color,
  );
  for (const s of [-1, 1]) B.box('plain', x + s * 0.3 * k, y + 0.82 * k, z, 0.11 * k, 0.6 * k, 0.16 * k, color);
}

/* ---------- lettering: strokes on a grid 4 wide and 6 tall ---------- */
const GLYPH = {
  А: '00 26 40,12 32',
  В: '00 06 36 45 33 03,33 42 41 30 00',
  Д: '00 01 41 40,11 26 36 31',
  Е: '40 00 06 46,03 33',
  Ж: '00 46,06 40,20 26',
  З: '05 16 36 45 33 13,33 42 41 30 10 01',
  И: '06 00 46 40',
  Й: '06 00 46 40,17 37',
  І: '20 26',
  К: '00 06,46 13,13 40',
  Л: '00 10 26 46 40',
  М: '00 06 23 46 40',
  Н: '00 06,40 46,03 43',
  О: '10 01 05 16 36 45 41 30 10',
  Р: '00 06 36 45 44 33 03',
  Т: '06 46,26 20',
  Ы: '06 00 10 21 12 03,46 40',
  '-': '13 33',
  2: '05 16 36 45 44 00 40',
};
/* letters h tall, standing on y, centred on x, `width` long at most, read from +z (dir 1) or -z (dir -1) */
function words(B, text, x, y, z, h, width, dir = 1) {
  const adv = (c) => (c === ' ' ? 3.4 : c === 'І' ? 3 : c === 'Ы' ? 6.4 : 5.8);
  const total = [...text].reduce((a, c) => a + adv(c), 0) - 1.8,
    k = Math.min(h / 6, width / total),
    t = h * 0.085;
  let u = -total / 2;
  for (const c of text) {
    const off = c === 'І' ? -1.4 : c === 'Ы' ? 0.4 : 0;
    for (const stroke of c === ' ' ? [] : GLYPH[c].split(',')) {
      const p = stroke.split(' ').map((q) => [(u + off + +q[0]) * k, (+q[1] * h) / 6]);
      for (let i = 1; i < p.length; i++) {
        const [a, b] = [p[i - 1], p[i]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          ex = ((b[0] - a[0]) / l) * t,
          ey = ((b[1] - a[1]) / l) * t,
          at = (q, s, w) => [x + (q[0] + s * ex - w * ey) * dir, y + q[1] + s * ey + w * ex, z];
        B.quad('lamp', at(a, -1, -1), at(b, 1, -1), at(b, 1, 1), at(a, -1, 1), [0, 0, dir], LETTER);
      }
    }
    u += adv(c);
  }
}

/* ---------- the station ---------- */
const PAIRS = [-10.5, -9.2, -6.35, -5.05, 5.05, 6.35, 9.2, 10.5].map((x) => x + 0.15);
const WINGS = [
  { x0: -48, x1: -11.9, col: (i) => -45.6 + i * 3.45, back: -25.3 },
  { x0: 12.2, x1: 49.8, col: (i) => 15.0 + i * 3.45, back: -26.5 },
];
const ROT = [
  { x: -54.3, z: -3.3, r: 6.4 },
  { x: 55.95, z: -3.2, r: 6.2 },
];
const CB = -29.2; // the back of the central block

function central(B) {
  const Z = -1.8, // the wall behind the columns
    top = 8.7;
  // back wall of the portal, the sides where it steps forward from the wings, and above the wings
  wall(B, -11.9, Z, 12.2, Z, -2, top, [0, 0, 1]);
  wall(B, -11.9, -4.1, -11.9, Z, -2, top, [-1, 0, 0]);
  wall(B, 12.2, -4.1, 12.2, Z, -2, top, [1, 0, 0]);
  wall(B, -11.9, CB, -11.9, -4.1, 10, 11.4, [-1, 0, 0]);
  wall(B, 12.2, CB, 12.2, -4.1, 10, 11.4, [1, 0, 0]);
  wall(B, -11.9, CB, 12.2, CB, -2, 11.4, [0, 0, -1]);
  // north of the wings the block stands free, so its sides go down to the ground
  wall(B, -11.9, CB, -11.9, WINGS[0].back + 0.1, -2, 10, [-1, 0, 0]);
  wall(B, 12.2, CB, 12.2, WINGS[1].back + 0.1, -2, 10, [1, 0, 0]);

  // two stone platforms under the column pairs, the columns, and a window per storey between the pairs
  for (const s of [-1, 1]) {
    const x = 0.15 + s * 7.8;
    B.box('a2stone', x, -1, -0.95, 7, 1.95, 1.7, '#a8a498');
    B.box('plain', x, 0.95, -0.95, 7.16, 0.12, 1.86, TRIM);
    windowAt(B, s < 0 ? 'winLit' : 'win', 0.15 + s * 7.8, 1.45, Z, 1.5, 1.8);
    windowAt(B, s < 0 ? 'win' : 'winLit', 0.15 + s * 7.8, 4.45, Z, 1.4, 2);
    B.box('plain', x, 3.75, Z + 0.06, 2.2, 0.22, 0.12, TRIM);
  }
  for (const x of PAIRS) column(B, x, -0.75, 1.05, top);
  // pilasters behind the outer columns
  for (const x of [-11.55, 11.85]) B.box('plain', x, 0, Z + 0.1, 0.6, top, 0.2, TRIM);

  // the arch: a moulded half ring on short jambs, the fanlight inside it
  const cy = 3.55,
    seg = 22,
    ring = (r0, r1, z, color) => {
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI,
          b = ((i + 1) / seg) * Math.PI,
          p = (r, t, d = z) => [0.15 - Math.cos(t) * r, cy + Math.sin(t) * r, d];
        B.quad('plain', p(r0, a), p(r0, b), p(r1, b), p(r1, a), [0, 0, 1], color);
        B.quad('plain', p(r0, a), p(r0, b), p(r0, b, Z), p(r0, a, Z), [Math.cos(a), -Math.sin(a), 0], SHADE);
        B.quad('plain', p(r1, a), p(r1, b), p(r1, b, Z), p(r1, a, Z), [-Math.cos(a), Math.sin(a), 0], TRIM);
      }
    };
  ring(2.95, 3.25, Z + 0.2, '#e0ddd5');
  ring(3.25, 3.55, Z + 0.34, SHADE);
  ring(3.55, 3.85, Z + 0.46, '#e0ddd5');
  const [fx0, fy0, fx1, fy1] = A.fan,
    fan = (t) => [0.15 - Math.cos(t) * 2.95, cy + Math.sin(t) * 2.95, Z + 0.06],
    fuv = (t) => [
      (fx0 + fx1) / 1024 - (Math.cos(t) * (fx1 - fx0)) / 1024,
      1 - fy1 / 512 + (Math.sin(t) * (fy1 - fy0)) / 512,
    ];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI,
      b = ((i + 1) / seg) * Math.PI,
      c = [0.15, cy, Z + 0.06],
      uc = [(fx0 + fx1) / 1024, 1 - fy1 / 512];
    B.quad('a2sheet', c, fan(a), fan(b), c, [0, 0, 1], '#fff', [...uc, ...fuv(a), ...fuv(b), ...uc]);
  }
  for (const s of [-1, 1]) B.box('plain', 0.15 + s * 3.4, 3.2, Z + 0.25, 1.1, 0.4, 0.5, '#e0ddd5');
  B.box('plain', 0.15, 3.3, Z + 0.15, 5.9, 0.28, 0.3, TRIM);
  // two double doors, the boards and gilded strips between them
  for (const x of [-2.05, 2.45]) {
    pic(B, 'door', x, 0.1, Z + 0.07, 1.8, 2.65);
    B.box('plain', x, 2.75, Z + 0.12, 2.15, 0.22, 0.24, TRIM);
    for (const s of [-1, 1]) B.box('plain', x + s * 0.99, 0.1, Z + 0.1, 0.18, 2.65, 0.2, TRIM);
  }
  pic(B, 'board', 0.2, 0.35, Z + 0.09, 2.3, 2.85);
  // the bronze frieze above the arch
  pic(B, 'frieze', 0.15, 7.6, Z + 0.08, 9.2, 0.95);

  // entablature, cornice, attic with its panels, piers and four gilded figures
  B.box('a2stone', 0.15, top, -0.95, 23.6, 1.85, 1.9, WALL);
  wall(B, -11.65, 0.02, 11.95, 0.02, top, 10.5, [0, 0, 1]);
  B.box('plain', 0.15, top + 0.62, 0, 23.72, 0.12, 0.14, TRIM);
  cornice(B, -11.9, 12.2, 0.05, 11.35, 1.9);
  B.box('a2stone', 0.25, 11.35, -1.15, 21.4, 2.5, 1.7, WALL);
  wall(B, -10.45, -0.29, 10.95, -0.29, 11.35, 13.85, [0, 0, 1], '#cbced2');
  for (const [x, w] of [
    [0.2, 8.6],
    [-7.55, 2.9],
    [7.95, 2.9],
  ]) {
    B.box('plain', x, 11.75, -0.3, w + 0.2, 1.8, 0.06, TRIM);
    wall(B, x - w / 2, -0.25, x + w / 2, -0.25, 11.87, 13.43, [0, 0, 1], '#b9bdc3');
  }
  for (const x of [-9.55, -5.45, 5.75, 10.05]) {
    B.box('plain', x, 11.35, -0.2, 1.15, 2.5, 0.2, TRIM);
    B.box('plain', x, 11.35, 0.22, 0.8, 0.16, 0.66, SHADE);
    figure(B, x, 11.5, 0.25);
  }
  B.box('plain', 0.25, 13.85, -1.15, 21.9, 0.14, 2.1, '#e2dfd7');
  B.box('plain', 0.25, 13.99, -1.15, 21.6, 0.16, 1.8, TRIM);
  // the name on the roof, as in 2022: two lines well apart, each on its own rail under the letters
  for (const y of [14.5, 15.92]) B.box('plain', 0.25, y - 0.14, -0.3, 20.8, 0.05, 0.06, '#55595c');
  for (let x = -10; x <= 10.6; x += 5.1) B.box('plain', x, 14.1, -0.34, 0.07, 1.8, 0.07, '#55595c');
  words(B, 'АЛМАТЫ-2 ТЕМІРЖОЛ ВОКЗАЛЫ', 0.25, 15.92, -0.22, 0.78, 20.4);
  words(B, 'ЖЕЛЕЗНОДОРОЖНЫЙ ВОКЗАЛ АЛМАТЫ-2', 0.25, 14.5, -0.22, 0.72, 20.4);

  // the red-brown metal roof, its ridge running north, and its north gable
  const E = 11.4,
    R = 13.7,
    S = -2;
  for (const s of [-1, 1]) {
    const x = 0.15 + s * 12.3;
    B.quad('plain', [x, E, S], [x, E, CB - 0.3], [0.15, R, CB - 0.3], [0.15, R, S], [s * 0.2, 1, 0], ROOF);
    for (let z = S - 1.2; z > CB; z -= 1.4)
      B.quad(
        'plain',
        [x, E + 0.04, z],
        [x, E + 0.04, z - 0.1],
        [0.15, R + 0.04, z - 0.1],
        [0.15, R + 0.04, z],
        [s * 0.2, 1, 0],
        '#523c39',
      );
  }
  for (const [z, n] of [
    [CB, -1],
    [S, 1],
  ])
    B.quad('plain', [-11.9, E - 0.1, z], [12.2, E - 0.1, z], [0.15, R, z], [0.15, R, z], [0, 0, n], SHADE);
  B.box('plain', 0.15, E - 0.2, CB, 24.6, 0.3, 0.5, TRIM);
}

function wing(B, w, n) {
  const Z = -4.1,
    mid = (w.x0 + w.x1) / 2,
    len = w.x1 - w.x0;
  wall(B, w.x0, Z, w.x1, Z, -2, 10.2, [0, 0, 1]);
  wall(B, w.x0, w.back, w.x1, w.back, -2, 10.7, [0, 0, -1]);
  // the plinth, the ten giant columns, a tall window in each bay
  B.box('a2stone', mid, -1, -3.55, len, 1.75, 1.15, '#a8a498');
  for (let i = 0; i < 10; i++) ionic(B, w.col(i), -3.45, 0.75, 6.75);
  for (let i = 0; i < 9; i++) {
    const x = w.col(i) + 1.725,
      h = rnd(n * 20 + i);
    windowAt(B, h < 0.55 ? 'tallLit' : 'tall', x, 1.25, Z, 1.75, 4.5);
  }
  for (const x of [w.col(0) - 1.55, w.col(9) + 1.55]) windowAt(B, 'win', x, 1.6, Z, 1.1, 1.8);
  // architrave, the deep band with small square windows, cornice and parapet
  B.box('plain', mid, 6.75, -3.75, len, 0.5, 1.4, TRIM);
  wall(B, w.x0, -3.2, w.x1, -3.2, 7.25, 9.4, [0, 0, 1]);
  B.quad('plain', [w.x0, 7.25, -3.2], [w.x1, 7.25, -3.2], [w.x1, 7.25, Z], [w.x0, 7.25, Z], [0, -1, 0], SHADE);
  for (let i = 0; i < 6; i++) windowAt(B, 'sq', w.col(0) + 2.9 + i * 5.05, 7.65, -3.2, 1.05, 1.05, 1, false);
  cornice(B, w.x0, w.x1, -3.15, 10.2, 1.1);
  B.box('plain', mid, 10.2, -3.4, len, 0.55, 0.4, TRIM);
  // nearly flat rusty-grey metal roof with seams and vents
  B.quad(
    'plain',
    [w.x0, 10.15, -3.2],
    [w.x1, 10.15, -3.2],
    [w.x1, 10.15, w.back],
    [w.x0, 10.15, w.back],
    [0, 1, 0],
    '#83756a',
  );
  for (let x = w.x0 + 1.5; x < w.x1; x += 2)
    B.box('plain', x, 10.15, (w.back - 3.6) / 2, 0.08, 0.07, -w.back - 3.8, '#6b5f56', 'b');
  for (let i = 0; i < 4; i++) B.box('plain', w.x0 + 6 + i * 8, 10.15, -12 - rnd(n + i) * 8, 0.8, 0.7, 0.8, '#9a9a96');
  B.box('plain', mid, 10.2, w.back + 0.2, len, 0.5, 0.4, TRIM);
  // the north side faces the tracks: two rows of windows under a long canopy with a blue edge
  for (let x = w.x0 + 2; x < w.x1 - 1; x += 3.45) {
    windowAt(B, rnd(x) < 0.5 ? 'winLit' : 'win', x, 1.1, w.back, 1.6, 2.4, -1);
    windowAt(B, rnd(x + 7) < 0.35 ? 'winLit' : 'win', x, 6, w.back, 1.6, 2.6, -1);
  }
  B.box('plain', mid, 4.3, w.back - 2.2, len, 0.18, 4.4, '#8c9296');
  B.box('plain', mid, 4.15, w.back - 4.4, len, 0.45, 0.12, '#2b5b87');
  for (let x = w.x0 + 1; x < w.x1; x += 6) B.cyl('plain', x, -1, w.back - 4.1, 0.11, 5.3, '#5d6468', 6);
}

/* the marble-faced wall that rises between each wing and its end, higher at the back. It starts below the lower
   roof, and at the back it comes down to the ground as a pilaster over the joint of the two walls. */
function divider(B, x, back) {
  const low = 8.6,
    b = back - 0.08;
  for (const s of [-1, 1]) {
    const a = x + s * 0.25;
    B.quad('a2stone', [a, low, -3.3], [a, low, b], [a, 13, b], [a, 11, -3.3], [s, 0, 0], WALL, [
      0,
      low / 4,
      5.5,
      low / 4,
      5.5,
      3.25,
      0,
      2.75,
    ]);
    wall(B, a, back + 0.1, a, b, -2, low, [s, 0, 0]);
  }
  B.quad('plain', [x - 0.35, 11, -3.3], [x + 0.35, 11, -3.3], [x + 0.35, 13, b], [x - 0.35, 13, b], [0, 1, 0], TRIM);
  wall(B, x - 0.25, -3.3, x + 0.25, -3.3, low, 11, [0, 0, 1]);
  wall(B, x - 0.25, b, x + 0.25, b, -2, 13, [0, 0, -1]);
}

/* a round pavilion: half of it stands out of the front */
function rotunda(B, R, n) {
  const N = 12,
    p = (r, i, y) => {
      const t = -Math.PI / 2 + (i * Math.PI) / N;
      return [R.x + Math.sin(t) * r, y, R.z + Math.cos(t) * r];
    },
    band = (r, y0, y1, color) => {
      for (let i = 0; i < N; i++) {
        const t = -Math.PI / 2 + ((i + 0.5) * Math.PI) / N,
          h = [Math.sin(t), 0, Math.cos(t)];
        B.quad('plain', p(r, i, y0), p(r, i + 1, y0), p(r, i + 1, y1), p(r, i, y1), h, color);
      }
    },
    lid = (r, y, color, up = 1) => {
      const c = [R.x, y, R.z];
      for (let i = 0; i < N; i++) B.quad('plain', c, p(r, i, y), p(r, i + 1, y), c, [0, up, 0], color);
    };
  const r = R.r - 0.45;
  for (let i = 0; i < N; i++) {
    const t = -Math.PI / 2 + ((i + 0.5) * Math.PI) / N,
      a = p(r, i, 0),
      b = p(r, i + 1, 0);
    wall(B, a[0], a[2], b[0], b[2], -2, 9, [Math.sin(t), 0, Math.cos(t)]);
  }
  band(R.r + 0.05, -1, 0.8, PLINTH);
  lid(R.r + 0.05, 0.8, TRIM);
  // seven square pilasters, tall windows between them
  for (let k = 0; k < 7; k++) {
    const x = R.x + Math.sin(-Math.PI / 2 + (k * Math.PI) / 6) * r,
      z = R.z + Math.cos(-Math.PI / 2 + (k * Math.PI) / 6) * r;
    shaft(B, x, z, 0.8, 0.5, 6.7, 0.45, 'a2stone', '#fff', 8);
    B.box('plain', x, 6.7, z, 1.1, 0.45, 1.1, TRIM);
  }
  for (let k = 0; k < 6; k++) {
    const i = k * 2,
      t = -Math.PI / 2 + ((i + 1) * Math.PI) / N,
      d = r + 0.06,
      half = 0.95,
      at = (u, y) => [R.x + Math.sin(t) * d + Math.cos(t) * u, y, R.z + Math.cos(t) * d - Math.sin(t) * u];
    // centred on the corner between two facets, where the wall is at the full r: stand just outside it
    B.quad(
      'a2sheet',
      at(-half, 1.3),
      at(half, 1.3),
      at(half, 6.2),
      at(-half, 6.2),
      [Math.sin(t), 0, Math.cos(t)],
      '#fff',
      uvOf(A[rnd(n + k) < 0.5 ? 'tallLit' : 'tall']),
    );
    for (const [y, h] of [
      [1.1, 0.2],
      [6.2, 0.22],
    ]) {
      const q = at(-half - 0.1, y),
        w = at(half + 0.1, y),
        o = (v, dy) => [v[0] + Math.sin(t) * 0.2, y + dy, v[2] + Math.cos(t) * 0.2];
      B.quad('plain', o(q, 0), o(w, 0), o(w, h), o(q, h), [Math.sin(t), 0, Math.cos(t)], TRIM);
      B.quad('plain', o(q, h), o(w, h), [w[0], y + h, w[2]], [q[0], y + h, q[2]], [0, 1, 0], TRIM);
    }
  }
  band(R.r - 0.1, 7.15, 7.7, TRIM);
  band(R.r + 0.15, 8.5, 8.8, SHADE);
  lid(R.r + 0.15, 8.5, SHADE, -1);
  band(R.r + 0.5, 8.8, 9.35, '#e2dfd7');
  lid(R.r + 0.5, 8.8, TRIM, -1);
  lid(R.r + 0.5, 9.35, TRIM);
  band(R.r - 0.8, 9.35, 10.3, TRIM);
  lid(R.r - 0.8, 10.3, '#7d6e62');
  // the flat backs of the cornice and the drum, seen over the roof behind
  for (const [w, y0, y1] of [
    [R.r + 0.5, 8.8, 9.35],
    [R.r - 0.8, 9.35, 10.3],
  ])
    B.quad('plain', [R.x - w, y0, R.z], [R.x + w, y0, R.z], [R.x + w, y1, R.z], [R.x - w, y1, R.z], [0, 0, -1], TRIM);
  // the back half of the drum is inside the building
  wall(B, R.x - r, R.z, R.x - r, -25, -2, 8.9, [-1, 0, 0]);
}

function ends(B) {
  // between each rotunda and its wing, and the roof behind it
  for (const [x0, x1, back] of [
    [-60.7, -48, -25.3],
    [49.8, 62.3, -26.5],
  ]) {
    wall(B, x0, back, x1, back, -2, 9, [0, 0, -1]);
    wall(B, x0, -3.4, x1, -3.4, -2, 9, [0, 0, 1]); // shows only as a strip either side of the round front
    wall(B, x0, -3.4, x0, back, -2, 9, [-1, 0, 0]);
    wall(B, x1, -3.4, x1, back, -2, 9, [1, 0, 0]);
    B.quad('plain', [x0, 9, -3.3], [x1, 9, -3.3], [x1, 9, back], [x0, 9, back], [0, 1, 0], '#83756a');
    B.box('plain', (x0 + x1) / 2, 9, back + 0.2, x1 - x0, 0.35, 0.4, TRIM);
    for (let x = x0 + 2; x < x1 - 1; x += 3.4) windowAt(B, 'win', x, 1.4, back, 1.5, 2.6, -1);
  }
  divider(B, -48.2, -25.3);
  divider(B, 50, -26.5);
  // the low west end block
  wall(B, -65.5, -3.4, -60.7, -3.4, -2, 5, [0, 0, 1]);
  wall(B, -65.5, -25, -60.7, -25, -2, 5, [0, 0, -1]);
  wall(B, -65.5, -25, -65.5, -3.4, -2, 5, [-1, 0, 0]);
  B.box('plain', -63.1, 5, -14.2, 5.2, 0.35, 22, TRIM);
  windowAt(B, 'winLit', -63.1, 1.2, -3.4, 1.6, 2.4);
  for (let z = -7; z > -24; z -= 4.2) {
    B.quad(
      'a2sheet',
      [-65.55, 1.2, z - 0.8],
      [-65.55, 1.2, z + 0.8],
      [-65.55, 3.5, z + 0.8],
      [-65.55, 3.5, z - 0.8],
      [-1, 0, 0],
      '#fff',
      uvOf(A.win),
    );
  }
  annex(B);
}
/* the one-storey east annex with its pale hipped roof and small portico */
function annex(B) {
  const h = 4.3,
    roof = (x0, x1, z0, z1, rise) => {
      const mz = (z0 + z1) / 2,
        d = Math.min((x1 - x0) / 2, (z1 - z0) / 2),
        c = '#cfccc2';
      const a = [x0 + d, h + rise, mz],
        b = [x1 - d, h + rise, mz];
      B.quad('plain', [x0, h, z1], [x1, h, z1], b, a, [0, 1, 0.3], c);
      B.quad('plain', [x0, h, z0], [x1, h, z0], b, a, [0, 1, -0.3], c);
      B.quad('plain', [x0, h, z0], [x0, h, z1], a, a, [-0.3, 1, 0], '#bbb8ae');
      B.quad('plain', [x1, h, z0], [x1, h, z1], b, b, [0.3, 1, 0], '#bbb8ae');
    };
  for (const [x0, z0, x1, z1] of [
    [62.3, -26.6, 69.2, -3],
    [69.2, -26.7, 86, -16.9],
    [86, -26.8, 96.5, -14.8],
  ]) {
    wall(B, x0, z1, x1, z1, -2, h, [0, 0, 1]);
    wall(B, x0, z0, x1, z0, -2, h, [0, 0, -1]);
    wall(B, x1, z0, x1, z1, -2, h, [1, 0, 0]);
    B.box('plain', (x0 + x1) / 2, h - 0.35, (z0 + z1) / 2, x1 - x0 + 0.6, 0.35, z1 - z0 + 0.6, TRIM);
    roof(x0 - 0.3, x1 + 0.3, z0 - 0.3, z1 + 0.3, 1.7);
    for (let x = x0 + 1.8; x < x1 - 1; x += 3) {
      windowAt(B, rnd(x) < 0.5 ? 'winLit' : 'win', x, 1.1, z1, 1.3, 2.2);
      windowAt(B, 'win', x, 1.1, z0, 1.3, 2.2, -1);
    }
  }
  for (const x of [87, 90, 92.6, 95.6]) {
    B.box('plain', x, -0.5, -12.6, 0.75, 0.75, 0.75, PLINTH);
    B.cyl('plain', x, 0.25, -12.6, 0.3, 3.4, '#e2dfd7', 8, 0.25);
  }
  B.box('plain', 91.3, 3.65, -13.6, 10, 0.6, 2.8, TRIM);
  B.quad(
    'plain',
    [86.3, 4.25, -12.2],
    [96.3, 4.25, -12.2],
    [91.3, 5.9, -12.2],
    [91.3, 5.9, -12.2],
    [0, 0, 1],
    '#e2dfd7',
  );
  for (const s of [-1, 1])
    B.quad(
      'plain',
      [91.3 + s * 5.2, 4.25, -12],
      [91.3 + s * 5.2, 4.25, -16],
      [91.3, 6, -16],
      [91.3, 6, -12],
      [s * 0.3, 1, 0],
      '#cfccc2',
    );
}

/* a full, dark fir: overlapping tiers down to the ground */
function fir(B, x, z, g, h, n) {
  B.cyl('plain', x, g, z, 0.2, 0.8, '#4a3a2c', 6);
  for (let k = 0; k < 8; k++) {
    const y = g + 0.35 + h * 0.1 * k,
      r = (h / 4.6) * (1 - k / 9) + 0.15,
      c = ['#1c3628', '#22402e', '#294731'][(k + n) % 3];
    B.lathe(
      'plain',
      x + (rnd(n * 9 + k) - 0.5) * 0.2,
      z + (rnd(n * 7 + k) - 0.5) * 0.2,
      [
        [r * 0.5, y - 0.1],
        [r, y],
        [r * 0.62, y + h * 0.11],
        [0.03, y + h * 0.27],
      ],
      9,
      c,
    );
  }
}
/* two tight clumps, one in front of each wing near the central block */
const FIRS = [
  [-25.8, 5.2, 7.5],
  [-23.4, 3.8, 9],
  [-21, 6, 10],
  [-18.6, 4.2, 8],
  [17.8, 5.4, 8],
  [20.2, 3.8, 9.5],
  [22.6, 5.8, 8.5],
  [24.8, 4, 7],
];
/* The map has its own thin trees on the same spots. Take them out of the data before they are drawn. */
const CLEARED = new WeakSet();
function clearTrees() {
  const S = 256,
    d = W.city?.at(MX, MZ)?.d;
  if (!d || CLEARED.has(d)) return;
  CLEARED.add(d);
  const i = Math.floor(MX / S),
    j = Math.floor(MZ / S);
  d.trees = d.trees.filter((t) => {
    const [x, z] = local(i * S + t[0] / 10, j * S + t[1] / 10);
    return !(Math.abs(x) < 30 && z > -4 && z < 10);
  });
}

/* The two plain shelters at the kerb east of the entrance, open to the road: place and length from
   aerial-station.jpg, height and fittings estimated. [middle, length, bays] */
const SHELTERS = [
    [25, 8, 2],
    [34.6, 4.4, 1],
  ],
  SHELTER_Z = [13.3, 14.9]; // back and front
function shelter(B, x, w, bays, ground) {
  const [z0, z1] = SHELTER_Z,
    mid = (z0 + z1) / 2,
    g = ground(x, mid) + 0.14,
    IRON = '#5d6468',
    PANE = '#9fb2b6';
  B.box('plain', x, g + 2.4, mid + 0.1, w + 0.3, 0.14, z1 - z0 + 0.5, '#d3d7d8');
  for (let i = 0; i <= bays; i++) {
    const X = x - w / 2 + (w * i) / bays;
    for (const z of [z0, z1]) B.box('plain', X, g - 0.3, z, 0.09, 2.7, 0.09, IRON, 'b');
  }
  for (let i = 0; i < bays; i++) {
    const l = w / bays,
      X = x - w / 2 + l * (i + 0.5);
    B.box('plain', X, g + 0.3, z0, l - 0.09, 1.8, 0.03, PANE);
    B.box('plain', X, g + 2.1, z0, l - 0.09, 0.06, 0.06, IRON);
    B.box('plain', X, g + 0.24, z0, l - 0.09, 0.06, 0.06, IRON);
    B.box('plain', X, g + 0.44, z0 + 0.42, l - 0.8, 0.07, 0.4, '#8b6a48');
    for (const s of [-1, 1]) B.box('plain', X + s * (l / 2 - 0.7), g - 0.3, z0 + 0.42, 0.07, 0.74, 0.34, IRON, 'b');
  }
  for (const s of [-1, 1]) B.box('plain', x + (s * w) / 2, g + 0.3, mid, 0.03, 1.8, z1 - z0 - 0.09, PANE);
  B.box('lamp', x, g + 2.36, mid, w * 0.6, 0.04, 0.12, '#fff');
}

function forecourt(B, ground) {
  for (const [x, w, bays] of SHELTERS) shelter(B, x, w, bays, ground);
  FIRS.forEach(([x, z, h], i) => fir(B, x, z, ground(x, z), h, i));
  // the yellow tactile path from the doors to the kerb
  const strip = (x0, z0, x1, z1) => {
    const g = ground((x0 + x1) / 2, (z0 + z1) / 2) + 0.165;
    B.quad('plain', [x0, g, z0], [x1, g, z0], [x1, g, z1], [x0, g, z1], [0, 1, 0], '#d6ac2c');
  };
  for (let z = -1.6; z < 13; z += 2) strip(1.6, z, 2.05, Math.min(13, z + 2));
  for (let x = 2.05; x < 14; x += 2) strip(x, 12.55, Math.min(14, x + 2), 13);
  // the blue kiosk in front of the west wing
  const k = ground(-38, 11);
  B.box('plain', -38, k, 11, 7, 2.6, 2.6, '#22559c');
  B.box('plain', -38, k + 2.6, 11, 7.4, 0.2, 3, '#e4e6e8');
  for (const x of [-40.2, -38, -35.8]) pic(B, 'win', x, k + 0.8, 12.32, 1.6, 1.3);
  // thin lamp posts, kept off the view of the portal
  for (const [x, z] of [
    [-31, 12],
    [-13.5, 13],
    [14.5, 13],
    [36, 11],
  ]) {
    const g = ground(x, z);
    B.cyl('plain', x, g, z, 0.12, 6.2, '#565b60', 6, 0.07);
    B.box('plain', x, g + 6.2, z, 0.9, 0.08, 0.14, '#565b60');
    for (const s of [-1, 1]) B.box('lamp', x + s * 0.5, g + 6, z, 0.3, 0.22, 0.3, '#fff');
  }
}

/* A low black railing, like those in front, from the central block to the tracks. Its place is estimated: the edge of
   the playable map meets the back wall further east, and without it a walker is pushed through that wall. */
const RAIL = { x: -9, z0: -45, z1: CB };
function railing(B, ground) {
  const { x, z0, z1 } = RAIL,
    g = ground(x, (z0 + z1) / 2),
    mid = (z0 + z1) / 2,
    C = '#2b2d2f';
  for (const y of [0.15, 1.0]) B.box('plain', x, g + y, mid, 0.05, 0.05, z1 - z0, C);
  for (let z = z1 - 0.1; z >= z0; z -= 0.4) B.box('plain', x, g + 0.15, z, 0.03, 0.88, 0.03, C, 'b');
  for (let z = z1 - 0.1; z >= z0; z -= 3.2) B.box('plain', x, g - 0.2, z, 0.09, 1.35, 0.09, C, 'b');
}

/* ---------- the monument in the square ---------- */
/* its own frame, so that it has its own steps and is loaded with its own square of the city */
const MON = [2.5, 74.8]; // in the station's frame
function monument(B) {
  const x = 0,
    z = 0,
    g = 0,
    // `under`: colour of the underside, for a slab wider than what carries it
    oct = (r, y0, y1, color, r1 = r, under = null) => {
      shaft(B, x, z, g + y0, r, g + y1, r1, 'plain', color, 8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          b = ((i + 1) / 8) * TAU,
          p = (t, R, y) => [x + Math.sin(t) * R, g + y, z + Math.cos(t) * R],
          disc = (R, y, up, c) => B.quad('plain', [x, g + y, z], p(a, R, y), p(b, R, y), [x, g + y, z], [0, up, 0], c);
        disc(r1, y1, 1, color);
        if (under) disc(r, y0, -1, under);
      }
    };
  oct(5.3, -1, 0.45, '#8d8682');
  oct(4.3, 0.45, 0.75, '#9a938e');
  oct(3.3, 0.75, 1.05, '#8d8682');
  if (YEAR < 2000) {
    // a standing figure stood in this square until 1992 (place and size estimated)
    if (YEAR <= 1992) {
      oct(1.6, 1.05, 1.8, '#77716d');
      oct(1.1, 1.8, 5, '#8d8682', 0.95);
      figure(B, x, g + 5, z, 2.4, '#4f5248');
    }
    return;
  }
  const COL = 1.3; // the corner columns stand wholly on the plinth and under the cornice
  oct(2.3, 1.05, 1.9, '#77716d');
  oct(1.25, 1.9, 6.4, '#ded9d0', 1.1);
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      B.box('plain', x + s * COL, g + 1.9, z + t * COL, 0.68, 0.3, 0.68, '#8d8682');
      B.cyl('plain', x + s * COL, g + 2.2, z + t * COL, 0.26, 4, '#e8e4dc', 8, 0.22);
      B.box('plain', x + s * COL, g + 6.1, z + t * COL, 0.66, 0.3, 0.66, '#8d8682');
    }
  oct(2.35, 6.4, 6.85, '#e8e4dc', 2.35, '#cfcac1');
  oct(2.55, 6.85, 7.1, '#8d8682', 2.55, '#8d8682');
  oct(1.75, 7.1, 7.9, '#ded9d0', 1.55);
  oct(1.6, 7.9, 8.2, '#77716d', 1.6, '#77716d');
  horse(B, x, g + 8.2, z);
}
/* a plain bronze rider facing west: staff in the right hand, bridle in the left */
function horse(B, x, y, z) {
  const k = 1.15,
    P = (u, v, w) => [x - u * k, y + v * k, z - w * k]; // u ahead (west), v up, w to the horse's right (north)
  /* a tapered limb from a to b, four-sided */
  const limb = (a, b, r0, r1, color = BRONZE) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d),
      n = d.map((v) => v / l),
      s = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [n[1], -n[0], 0],
      sl = Math.hypot(...s),
      e = s.map((v) => v / sl),
      f = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]],
      N = 7,
      at = (c, r, i) => {
        const t = (i / N) * TAU;
        return P(...c.map((v, j) => v + (e[j] * Math.cos(t) + f[j] * Math.sin(t)) * r));
      };
    for (let i = 0; i < N; i++) {
      const t = ((i + 0.5) / N) * TAU,
        h = e.map((v, j) => v * Math.cos(t) + f[j] * Math.sin(t));
      B.quad('plain', at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i), [-h[0], h[1], -h[2]], color);
      B.quad('plain', P(...a), at(a, r0, i), at(a, r0, i + 1), P(...a), [n[0], -n[1], n[2]], color);
      B.quad('plain', P(...b), at(b, r1, i), at(b, r1, i + 1), P(...b), [-n[0], n[1], -n[2]], color);
    }
  };
  limb([-1.05, 1.5, 0], [0, 1.45, 0], 0.5, 0.45); // hindquarters and belly
  limb([0, 1.45, 0], [0.75, 1.55, 0], 0.45, 0.5); // chest
  limb([0.7, 1.65, 0], [1.3, 2.45, 0], 0.34, 0.2); // neck
  limb([1.22, 2.55, 0], [1.75, 2.08, 0], 0.2, 0.11); // head
  for (const w of [-0.1, 0.1]) limb([1.24, 2.6, w], [1.22, 2.95, w], 0.08, 0.01);
  for (const w of [-0.28, 0.28]) {
    const up = w > 0; // one foreleg raised
    limb([0.75, 1.35, w], up ? [1.3, 0.95, w] : [0.8, 0.7, w], 0.18, 0.1);
    limb(up ? [1.3, 0.95, w] : [0.8, 0.7, w], up ? [1.15, 0.45, w] : [0.82, 0, w], 0.1, 0.09);
    limb([-0.95, 1.35, w], [-1.25, 0.72, w], 0.24, 0.11);
    limb([-1.25, 0.72, w], [-1.05, 0, w], 0.11, 0.09);
  }
  limb([-1.45, 1.75, 0], [-1.9, 0.6, 0], 0.16, 0.05); // tail
  const C = '#565440';
  limb([-0.15, 1.8, 0], [-0.05, 2.9, 0], 0.34, 0.3, C); // rider
  limb([-0.05, 2.9, 0], [0, 3.15, 0], 0.13, 0.13, C);
  limb([0, 3.1, 0], [0, 3.45, 0], 0.22, 0.17, C);
  limb([0, 3.45, 0], [0, 3.7, 0], 0.19, 0.01, C);
  limb([-0.1, 2.75, 0], [-0.75, 1.55, 0], 0.3, 0.5, C); // cloak
  for (const w of [-0.45, 0.45]) {
    limb([-0.15, 1.9, w * 0.6], [0.4, 1.75, w], 0.17, 0.13, C);
    limb([0.4, 1.75, w], [0.3, 1.0, w * 1.15], 0.12, 0.09, C);
  }
  limb([-0.05, 2.75, 0.3], [0.2, 2.35, 0.62], 0.12, 0.09, C);
  limb([0.2, 2.35, 0.62], [0.55, 2.55, 0.62], 0.09, 0.08, C);
  limb([0.55, 1.5, 0.65], [0.55, 4.1, 0.65], 0.045, 0.045); // staff
  limb([0.55, 4.05, 0.65], [0.55, 4.4, 0.65], 0.14, 0.01, GILT);
  limb([-0.05, 2.75, -0.3], [0.35, 2.25, -0.3], 0.12, 0.08, C);
  limb([0.35, 2.25, -0.3], [1.55, 2.15, -0.12], 0.025, 0.025); // rein
}

/* ---------- tracks and platforms north of the station, from OpenStreetMap, in map metres ---------- */
const TRACKS = [
  [-640, -2012, -612, -2012, -334, -2037],
  [-640, -2018, -615, -2019, -335, -2044, -115, -2064, -64, -2073, -45, -2077],
  [-640, -2023, -615, -2025, -590, -2027, -335, -2050, -107, -2070, -64, -2073],
  [-640, -2035, -613, -2035, -336, -2059, -215, -2070, -189, -2072, -139, -2072, -90, -2077, -56, -2080],
  [-640, -2047, -611, -2048, -581, -2052, -233, -2082, -213, -2081, -176, -2082, -127, -2076, -90, -2077],
  [-640, -2040, -624, -2039, -592, -2042, -215, -2075, -188, -2076, -144, -2078],
  [-334, -2037, -206, -2048, -190, -2051, -115, -2064],
  [-640, -2067, -591, -2079, -550, -2086, -100, -2127],
  [-640, -2080, -606, -2080, -574, -2090, -100, -2132],
];
const PLATFORMS = [
  [-600, -2030.7, -204, -2066],
  [-600, -2017.2, -201, -2052],
];
function railway(B, ground) {
  const along = (line, step, f) => {
    for (let i = 0; i + 3 < line.length; i += 2) {
      const a = local(line[i], line[i + 1]),
        b = local(line[i + 2], line[i + 3]),
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(dx, dz),
        n = Math.max(1, Math.round(l / step)),
        side = [-dz / l, dx / l];
      for (let k = 0; k < n; k++)
        f([a[0] + (dx * k) / n, a[1] + (dz * k) / n], [a[0] + (dx * (k + 1)) / n, a[1] + (dz * (k + 1)) / n], side);
    }
  };
  /* a flat ribbon following the ground, from o0 to o1 across the line */
  const ribbon = (p, q, s, o0, o1, y, color, mat = 'plain') => {
    const at = (c, o) => {
      const x = c[0] + s[0] * o,
        z = c[1] + s[1] * o;
      return [x, ground(c[0], c[1]) + y, z];
    };
    B.quad(mat, at(p, o0), at(q, o0), at(q, o1), at(p, o1), [0, 1, 0], color);
  };
  // the yard's gravel where the tracks run on past the northern edge of the mapped ground
  for (let X = -648; X < -40; X += 32)
    for (let Z = -2142; Z < -2047; Z += 19) {
      const at = (dx, dz) => {
        const [x, z] = local(X + dx, Z + dz);
        return [x, ground(x, z) + 0.05, z];
      };
      B.quad('plain', at(0, 0), at(32, 0), at(32, 19), at(0, 19), [0, 1, 0], '#8b847a');
    }
  TRACKS.forEach((line) => {
    along(line, 10, (p, q, s) => {
      ribbon(p, q, s, -1.55, 1.55, 0.165, '#6d665e');
      for (const o of [-0.76, 0.76]) {
        ribbon(p, q, s, o - 0.06, o + 0.06, 0.34, '#b9bcc0');
        // the rail's side, only the one seen from the station
        const at = (c, y) => [c[0] + s[0] * (o + 0.05), ground(c[0], c[1]) + y, c[1] + s[1] * (o + 0.05)];
        B.quad('plain', at(p, 0.19), at(q, 0.19), at(q, 0.34), at(p, 0.34), [s[0], 0, s[1]], '#5a463a');
      }
    });
    along(line, 1.9, (p, q, s) => {
      const m = [p[0] + (q[0] - p[0]) * 0.3, p[1] + (q[1] - p[1]) * 0.3];
      ribbon(p, m, s, -1.25, 1.25, 0.19, '#4a3d33');
    });
  });
  for (const line of PLATFORMS) {
    along(line, 10, (p, q, s) => {
      ribbon(p, q, s, -1.6, 1.6, 0.45, '#77767a');
      for (const o of [-1.6, 1.6]) {
        const at = (c, y) => [c[0] + s[0] * o, ground(c[0], c[1]) + y, c[1] + s[1] * o];
        B.quad('plain', at(p, 0.1), at(q, 0.1), at(q, 0.45), at(p, 0.45), [s[0] * o, 0, s[1] * o], '#a9a7a0');
        ribbon(p, q, s, o * 0.9 - 0.08, o * 0.9 + 0.08, 0.46, '#d9d7cf');
      }
    });
  }
}

function build(B, { ground }) {
  clearTrees();
  central(B);
  WINGS.forEach((w, i) => wing(B, w, i));
  ROT.forEach((r, i) => rotunda(B, r, i * 11));
  ends(B);
  // names on the roofs: the east wing to the square, and facing the tracks
  words(B, 'АЛМАТЫ-2 ВОКЗАЛЫ', 31, 11.05, -3.3, 1.0, 17);
  for (let x = 22; x <= 40; x += 3) B.box('plain', x, 10.15, -3.38, 0.07, 1.8, 0.07, '#55595c');
  words(B, 'ВОКЗАЛ АЛМАТЫ-2', 31, 11.05, -26.4, 1.15, 19, -1);
  words(B, 'АЛМАТЫ-2 ТЕМІРЖОЛ ВОКЗАЛЫ', 0.15, 11.9, CB - 0.35, 0.9, 22, -1);
  forecourt(B, ground);
  railway(B, ground);
  railing(B, ground);
}

/* from across town: the blocks, the column rhythm, the attic and its blue name, the two round ends */
function far(B) {
  const M = '#b9b9b5',
    D = '#77787a';
  const bars = (x, z, y0, h, w) =>
    B.quad(
      'plain',
      [x - w / 2, y0, z],
      [x + w / 2, y0, z],
      [x + w / 2, y0 + h, z],
      [x - w / 2, y0 + h, z],
      [0, 0, 1],
      D,
    );
  B.box('plain', 0.15, -2, -15.5, 24.1, 13.4, 27.4, M, 'b');
  B.box('plain', 0.15, 8.7, -0.9, 24.1, 2.7, 1.9, TRIM, 'b');
  B.box('plain', 0.25, 11.4, -1.1, 21.4, 2.7, 1.7, M, 'b');
  bars(0.25, -0.22, 14.4, 0.6, 20);
  B.quad(
    'lamp',
    [-9.8, 15.92, -0.22],
    [10.3, 15.92, -0.22],
    [10.3, 16.7, -0.22],
    [-9.8, 16.7, -0.22],
    [0, 0, 1],
    '#3c86ac',
  );
  B.quad(
    'lamp',
    [-9.8, 14.5, -0.22],
    [10.3, 14.5, -0.22],
    [10.3, 15.22, -0.22],
    [-9.8, 15.22, -0.22],
    [0, 0, 1],
    '#3c86ac',
  );
  for (const x of PAIRS) bars(x, -1.6, 1, 7.6, 0.55);
  bars(0.15, -1.6, 0, 6.5, 6.4);
  for (const s of [-1, 1])
    B.quad(
      'plain',
      [0.15 + s * 12.3, 11.4, -2],
      [0.15 + s * 12.3, 11.4, CB],
      [0.15, 13.7, CB],
      [0.15, 13.7, -2],
      [s * 0.2, 1, 0],
      ROOF,
    );
  for (const w of WINGS) {
    const mid = (w.x0 + w.x1) / 2;
    B.box('plain', mid, -2, (w.back - 3.5) / 2, w.x1 - w.x0, 12.6, -w.back - 3.5, M, 'b');
    for (let i = 0; i < 9; i++) bars(w.col(i) + 1.72, -3.42, 1.2, 4.8, 1.8);
  }
  for (const R of ROT) {
    B.cyl('plain', R.x, -2, R.z, R.r, 11.3, M, 10);
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      const p = (u, y) => [
        R.x + Math.sin(a) * (R.r + 0.1) + Math.cos(a) * u,
        y,
        R.z + Math.cos(a) * (R.r + 0.1) - Math.sin(a) * u,
      ];
      B.quad('plain', p(-0.65, 1.2), p(0.65, 1.2), p(0.65, 6.2), p(-0.65, 6.2), [Math.sin(a), 0, Math.cos(a)], D);
    }
  }
  B.box('plain', -63.1, -2, -14.2, 5, 7, 21.6, M, 'b');
  B.box('plain', 79.4, -2, -21, 34, 7, 11, M, 'b');
}

/* ---------- what you bump into ---------- */
const box = (x0, z0, x1, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
const arc = (R) =>
  Array.from({ length: 8 }, (_, i) => {
    const p = (k) => {
      const t = -Math.PI / 2 + (k * Math.PI) / 8;
      return [R.x + Math.sin(t) * (R.r - 0.3), R.z + Math.cos(t) * (R.r - 0.3)];
    };
    return [...p(i), ...p(i + 1)];
  });
const walls = [
  // portal: the wall behind the columns, its returns, the columns and their platforms
  [-11.9, -2, 12.2, -2],
  [-11.9, -4.1, -11.9, -2],
  [12.2, -4.1, 12.2, -2],
  [-11.2, -0.7, -4.4, -0.7],
  [4.7, -0.7, 11.5, -0.7],
  // wings: the line of columns
  [-48, -3.45, -11.9, -3.45],
  [12.2, -3.45, 49.8, -3.45],
  ...ROT.flatMap(arc),
  // ends and the back
  [-60.4, -3.4, -65.3, -3.4],
  [-65.3, -3.4, -65.3, -24.8],
  [-65.3, -24.8, -48, -25],
  [-48, -25.1, -11.9, -25.1],
  [-11.9, -25.1, -11.9, -29],
  [-11.9, -29, 12.2, -29],
  [RAIL.x, RAIL.z0, RAIL.x, RAIL.z1],
  [12.2, -29, 12.2, -26.3],
  [12.2, -26.3, 96.2, -26.4],
  [96.2, -26.4, 96.2, -15],
  [96.2, -15, 86, -15],
  [86, -15, 86, -17.1],
  [86, -17.1, 69, -17.1],
  [69, -17.1, 69, -3.3],
  [69, -3.3, 62, -3.3],
  ...[87, 90, 92.6, 95.6].map((x) => [x - 0.1, -12.6, x + 0.1, -12.6]),
  ...box(-41.2, 10, -34.8, 12),
  // shelters: back and ends
  ...SHELTERS.flatMap(([x, w]) => [
    [x - w / 2, SHELTER_Z[0], x + w / 2, SHELTER_Z[0]],
    ...[x - w / 2, x + w / 2].map((X) => [X, SHELTER_Z[0], X, SHELTER_Z[1]]),
  ]),
  ...FIRS.map(([x, z]) => [x - 0.1, z, x + 0.1, z]),
];
const step = (r, y) => ({ x0: -r, x1: r, z0: -r, z1: r, h0: y, h1: y });

const station = {
  id: 'almaty-2',
  x: MX,
  z: MZ,
  yaw: YAW,
  from: 1939,
  skins: {
    w142743485: null,
    w1383257686: null,
    w1383257687: null,
    w1383257688: null,
    w1383257689: null,
    w1383257690: null,
  },
  facades: { a2stone: marble, a2sheet: sheet },
  walls,
  build,
  far,
};
const [monX, monZ] = toMap(...MON);
const rider = {
  id: 'almaty-2-monument',
  x: monX,
  z: monZ,
  yaw: YAW,
  skins: { w1248266563: null },
  floors: [step(3.0, 1.05), step(3.9, 0.75), step(4.9, 0.45)],
  walls: box(-1.7, -1.7, 1.7, 1.7),
  build: monument,
  far(B) {
    if (YEAR < 2000) return;
    B.box('plain', 0, 0, 0, 2.6, 8, 2.6, '#c9c4bc', 'b');
    B.box('plain', 0, 8, 0, 3, 2.6, 0.9, BRONZE);
    B.box('plain', 0, 10, 0, 0.7, 2.4, 0.7, BRONZE);
  },
};
export default [station, rider];
