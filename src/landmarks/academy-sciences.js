/* Academy of Sciences of Kazakhstan (Gylym Ordasy), Shevchenko 28. Plan from the OpenStreetMap parts; the north
   front measured on reference/academy-sciences/front-2012.jpg, the south one on back-2023.jpg, the fountain on
   fountain-calendar.jpg. See docs/sights/academy-sciences.md.
   Estimated: every height, the east and west sides, the courtyards, the roofs, today's colour and lettering, the
   night lighting, the look of the memorials.
   Drawn in the frame of the north front: x to the viewer's right (west), z out of the front (north), y from the
   ground in front of the steps. */
import { part, glass } from '../city.js';
import { H } from '../map.js';
import { YEAR } from '../era.js';

const FX = 806,
  FZ = 1020.75,
  YAW = -3.047,
  MID = 75, // the model's own origin is this far behind the front, so it loads with the middle of the building
  SIN = Math.sin(YAW),
  COS = Math.cos(YAW),
  T = 2, // top of the front steps
  TS = 6.5, // pavement on Kurmangazy, where the south front stands
  WHITE = '#ece9e2',
  SHADE = '#cfcabd',
  YELLOW = '#eccd92',
  GRANITE = '#8d8985',
  RED_GRANITE = '#9a6a5e',
  MARBLE = '#c9c6bf',
  ROOF = '#c4673a',
  R = 1.2, // the middle of the north front stands back from its two pylons (estimated)
  FRAME = '#6e3b2a',
  floodlit = YEAR >= 2024;

/* ---------- painted sheets ---------- */
const glow = (e, x, y, w, h, a) => {
  if (!floodlit) return;
  const q = e.createLinearGradient(0, y, 0, y + h);
  q.addColorStop(0, `rgba(255,196,120,${a * 0.25})`);
  q.addColorStop(1, `rgba(255,196,120,${a})`);
  e.fillStyle = q;
  e.fillRect(x, y, w, h);
};
const speck = (g, x, y, w, h, n) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.07)';
    g.fillRect(x + ((i * 97.13) % w), y + ((i * 57.77 + i * i * 0.31) % h), 2, 2);
  }
};
/* yellow render ruled like blocks of stone, 4 x 4 m */
function stone(g, e, W, H) {
  part(g, YELLOW, 128, 0, 0, W, H);
  speck(g, 0, 0, W, H, 2600);
  for (let r = 0; r < 8; r++) {
    part(g, 'rgba(120,85,40,.3)', 75, 0, r * 64, W, 3);
    for (let x = r % 2 ? 64 : 0; x < W; x += 128) part(g, 'rgba(120,85,40,.24)', 80, x, r * 64, 3, 64);
  }
}
/* the wings: four bays, three floors of tall windows */
function wing(g, e, W, H) {
  part(g, YELLOW, 128, 0, 0, W, H);
  speck(g, 0, 0, W, H, 2600);
  const bw = W / 4;
  for (const [y, h, k] of [
    [30, 104, 0],
    [186, 126, 1],
    [358, 116, 2],
  ]) {
    for (let i = 0; i < 4; i++) {
      const x = i * bw + bw * 0.3,
        w = bw * 0.4;
      part(g, WHITE, 180, x - 9, y - 9, w + 18, h + 17);
      part(g, WHITE, 200, x - 15, y + h + 6, w + 30, 7);
      part(g, FRAME, 110, x - 3, y - 3, w + 6, h + 6);
      glass(g, x + 2, y + 2, w - 4, h - 4, FRAME, 2);
      part(g, FRAME, 120, x + w / 2 - 2, y, 4, h);
      part(g, FRAME, 120, x, y + h * 0.3, w, 4);
      const n = (i * 5 + k * 7 + 3) % 11;
      if (n < 4) {
        e.fillStyle = n === 1 ? '#8c7a5a' : '#e0b272';
        e.fillRect(x + 2, y + 2, w - 4, h - 4);
        e.fillStyle = '#000';
        e.fillRect(x + w / 2 - 2, y, 4, h);
        e.fillRect(x, y + h * 0.3, w, 4);
      }
      if (k < 2) part(g, WHITE, 165, x + 4, y + h + 19, w - 8, 16); // ornament panel
    }
  }
  part(g, WHITE, 190, 0, 148, W, 14);
  part(g, WHITE, 180, 0, 0, W, 8);
  for (const i of [0, 2, 4]) {
    part(g, WHITE, 170, i * bw - 11, 8, 22, H - 8);
    part(g, SHADE, 200, i * bw - 17, 10, 34, 20); // capital
    part(g, SHADE, 200, i * bw - 15, H - 14, 30, 14);
  }
}
/* one sheet of details, in canvas pixels */
const A = {
  frieze: [0, 0, 512, 64],
  sign: [0, 66, 512, 144],
  dark: [2, 148, 94, 302],
  lit: [98, 148, 190, 302],
  carve: [196, 150, 316, 270],
  rosette: [322, 150, 442, 270],
  white: [452, 150, 508, 300],
  niche: [452, 308, 508, 508],
  fan: [2, 308, 198, 510],
  door: [204, 308, 444, 420],
  band: [204, 432, 444, 502],
};
function sheet(g, e, W, H) {
  part(g, WHITE, 128, 0, 0, W, H);
  speck(g, 0, 0, W, H, 1500);
  // carved frieze: palmettes between two mouldings
  part(g, SHADE, 90, 0, 0, W, 64);
  part(g, WHITE, 200, 0, 0, W, 9);
  part(g, WHITE, 200, 0, 55, W, 9);
  g.fillStyle = WHITE;
  for (let x = 16; x < W; x += 32) {
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.ellipse(x + k * 6, 32 + Math.abs(k) * 4, 3.4, 15 - Math.abs(k) * 2.5, k * 0.45, 0, 7);
      g.fill();
    }
    g.fillRect(x + 14, 14, 4, 36);
  }
  glow(e, 0, 0, W, 64, 0.35);
  // the name, as it stood over the loggia in 2012
  g.fillStyle = '#4a4038';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 27px serif';
  g.fillText('ҚАЗАҚ ССР ҒЫЛЫМ АКАДЕМИЯСЫ', W / 2, 89, 480);
  g.fillText('АКАДЕМИЯ НАУК КАЗАХСКОЙ ССР', W / 2, 122, 480);
  glow(e, 0, 66, W, 78, 0.3);
  // two windows with wooden frames, one lit
  for (const [r, on] of [
    [A.dark, false],
    [A.lit, true],
  ]) {
    const [x, y, x1, y1] = r,
      w = x1 - x,
      h = y1 - y;
    part(g, FRAME, 160, x, y, w, h);
    glass(g, x + 8, y + 8, w - 16, h - 16, FRAME, 2);
    part(g, FRAME, 160, x + w / 2 - 3, y, 6, h);
    for (const q of [0.32, 0.66]) part(g, FRAME, 160, x, y + h * q, w, 5);
    if (on) {
      e.fillStyle = '#e6b470';
      e.fillRect(x + 8, y + 8, w - 16, h - 16);
      e.fillStyle = '#000';
      e.fillRect(x + w / 2 - 3, y, 6, h);
      for (const q of [0.32, 0.66]) e.fillRect(x, y + h * q, w, 5);
    }
  }
  // carved foliage for the corners over the arch
  g.strokeStyle = 'rgba(120,108,90,.55)';
  g.lineWidth = 3;
  for (let y = 160; y < 266; y += 20)
    for (let x = 206 + ((y / 20) % 2) * 10; x < 310; x += 20) {
      g.beginPath();
      g.arc(x, y, 8, 0, 5);
      g.arc(x, y, 3, 5, 9);
      g.stroke();
    }
  // eight-pointed rosette on yellow
  part(g, YELLOW, 128, 322, 150, 120, 120);
  const star = (r0, r1, n, color) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i * Math.PI) / n,
        r = i % 2 ? r1 : r0;
      g.lineTo(382 + Math.sin(a) * r, 210 - Math.cos(a) * r);
    }
    g.fill();
  };
  star(58, 46, 12, WHITE);
  star(40, 30, 8, SHADE);
  star(28, 14, 8, WHITE);
  // plain white and niche yellow that glow from below at night
  part(g, WHITE, 128, 446, 146, 66, 158);
  glow(e, 446, 146, 66, 158, 0.42);
  part(g, YELLOW, 128, 446, 304, 66, 208);
  for (let y = 320; y < 508; y += 22) part(g, 'rgba(120,85,40,.24)', 90, 452, y, 56, 2);
  glow(e, 446, 304, 66, 208, 0.4);
  // the glazing of the south arch: a fan of bars over rows of panes
  const [x0, y0, x1, y1] = A.fan,
    w = x1 - x0,
    cx = x0 + w / 2,
    cy = y0 + 86;
  part(g, '#6f8388', 40, x0, y0, w, y1 - y0);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = i % 3 ? 'rgba(20,35,45,.3)' : 'rgba(220,235,240,.2)';
    g.fillRect(x0 + ((i * 41) % (w - 24)), y0 + ((i * 67) % 180), 22, 18);
  }
  g.strokeStyle = FRAME;
  g.lineWidth = 4;
  for (const r of [30, 60, 90]) {
    g.beginPath();
    g.arc(cx, cy, r, Math.PI, 2 * Math.PI);
    g.stroke();
  }
  for (let i = 0; i <= 12; i++) {
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx - Math.cos((i * Math.PI) / 12) * 130, cy - Math.sin((i * Math.PI) / 12) * 130);
    g.stroke();
  }
  part(g, '#b9c4bf', 120, x0, cy, w, 22);
  for (let x = x0; x <= x1; x += w / 7) part(g, FRAME, 170, Math.min(x, x1 - 4), cy, 4, y1 - cy);
  for (const y of [cy, cy + 22, cy + 66, y1 - 4]) part(g, FRAME, 170, x0, y, w, 4);
  e.fillStyle = 'rgba(232,180,110,.55)';
  e.fillRect(x0 + 30, cy + 24, w - 60, 40);
  e.fillRect(x0 + 58, cy + 70, w - 116, 50);
  // grey marble door surround of the south wing
  part(g, MARBLE, 160, 204, 308, 240, 112);
  speck(g, 204, 308, 240, 112, 500);
  g.fillStyle = '#33292a';
  g.font = 'bold 25px sans-serif';
  g.fillText('ҒЫЛЫМ ОРДАСЫ', 324, 330, 220);
  part(g, FRAME, 100, 270, 350, 108, 70);
  for (const x of [280, 328]) glass(g, x, 358, 40, 54, FRAME, 2);
  // a quarter of the hoop round the fountain's sun: signs cut through gilt metal (which signs is estimated)
  part(g, '#dcae52', 128, 200, 426, 248, 82);
  g.strokeStyle = g.fillStyle = '#5a3a12';
  g.lineWidth = 7;
  g.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    const x = 244 + k * 80,
      arc = (cx, cy, r, a, b) => {
        g.beginPath();
        g.arc(cx, cy, r, a, b);
        g.stroke();
      };
    if (k === 1) arc(x, 467, 19, -2.2, 2.4);
    else {
      const up = k ? -1 : 1; // two bows, back to back or face to face
      arc(x, 467 - 17 - up * 20, 27, up > 0 ? 0.8 : -2.34, up > 0 ? 2.34 : -0.8);
      arc(x, 467 + 17 + up * 20, 27, up > 0 ? -2.34 : 0.8, up > 0 ? -0.8 : 2.34);
    }
    for (const q of [x - 40, x + 40]) {
      g.beginPath();
      for (const [a, b] of [
        [0, -13],
        [6, 0],
        [0, 13],
        [-6, 0],
      ])
        g.lineTo(q + a, 467 + b);
      g.fill();
    }
  }
}
const uv = ([x0, y0, x1, y1]) => {
  const a = x0 / 512,
    b = 1 - y1 / 512,
    c = x1 / 512,
    d = 1 - y0 / 512;
  return [a, b, c, b, c, d, a, d];
};

/* ---------- parts ---------- */
/* an upright face from a (on the viewer's left) to b */
function face(B, mat, ax, az, bx, bz, y0, y1, color = '#fff', map) {
  B.quad(mat, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [az - bz, 0, bx - ax], color, map);
}
/* a face painted with a tiling sheet, `w` x `h` metres to the tile */
function tiled(B, mat, ax, az, bx, bz, y0, y1, w, h) {
  const u = Math.hypot(bx - ax, bz - az) / w,
    v0 = y0 / h,
    v1 = y1 / h;
  face(B, mat, ax, az, bx, bz, y0, y1, '#fff', [0, v0, u, v0, u, v1, 0, v1]);
}
const slab = (B, x0, x1, z0, z1, y, h, color) =>
  B.box('plain', (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0, color);
/* a stepped white cornice round a rectangle */
function cornice(B, x0, x1, z0, z1, y, h, out = 0.9) {
  slab(B, x0 - out * 0.25, x1 + out * 0.25, z0 - out * 0.25, z1 + out * 0.25, y, h * 0.4, WHITE);
  slab(B, x0 - out * 0.55, x1 + out * 0.55, z0 - out * 0.55, z1 + out * 0.55, y + h * 0.4, h * 0.3, SHADE);
  slab(B, x0 - out, x1 + out, z0 - out, z1 + out, y + h * 0.7, h * 0.3, WHITE);
}
/* a window on a face looking along +z (s = 1) or -z (s = -1) */
function pane(B, x, z, y, w, h, s, on) {
  face(B, 'asSheet', x - (s * w) / 2, z, x + (s * w) / 2, z, y, y + h, '#fff', uv(on ? A.lit : A.dark));
}
/* the same on a face looking along x */
function sidePane(B, x, z, y, w, h, s, on) {
  face(B, 'asSheet', x, z + (s * w) / 2, x, z - (s * w) / 2, y, y + h, '#fff', uv(on ? A.lit : A.dark));
}
const seeded = (i) => (i * 37 + 11) % 7 < 2;

/* the pointed arch: half width a, rise h over the springing */
function arcY(x, a, h, spring) {
  const d = (h * h - a * a) / (2 * a),
    r = a + d;
  return spring + Math.sqrt(Math.max(0, r * r - (Math.abs(x) + d) ** 2));
}
const steps = (a, n = 20) => Array.from({ length: n + 1 }, (_, i) => -a + (2 * a * i) / n);
/* a band following two arches, from the floor up; drawn on the plane z, looking along s */
function archBand(B, cx, z, s, foot, a0, h0, a1, h1, spring, color) {
  const k = 12;
  const line = (a, h) => {
    const p = [[-a, foot]];
    for (let i = 0; i <= k; i++) p.push([-a + (a * i) / k, arcY(-a + (a * i) / k, a, h, spring)]);
    for (let i = 1; i <= k; i++) p.push([(a * i) / k, arcY((a * i) / k, a, h, spring)]);
    p.push([a, foot]);
    return p;
  };
  const A0 = line(a0, h0),
    A1 = line(a1, h1);
  for (let i = 0; i < A0.length - 1; i++)
    B.quad(
      'plain',
      [cx + A0[i][0], A0[i][1], z],
      [cx + A0[i + 1][0], A0[i + 1][1], z],
      [cx + A1[i + 1][0], A1[i + 1][1], z],
      [cx + A1[i][0], A1[i][1], z],
      [0, 0, s],
      color,
    );
}
/* the depth of an arched opening, between planes z0 and z1; inward faces */
function reveal(B, cx, z0, z1, foot, a, h, spring, color) {
  const p = [[-a, foot], ...steps(a, 24).map((x) => [x, arcY(x, a, h, spring)]), [a, foot]];
  for (let i = 0; i < p.length - 1; i++) {
    const [x0, y0] = p[i],
      [x1, y1] = p[i + 1];
    B.quad(
      'plain',
      [cx + x0, y0, z0],
      [cx + x1, y1, z0],
      [cx + x1, y1, z1],
      [cx + x0, y0, z1],
      [-(x0 + x1), spring - (y0 + y1) / 2, 0],
      color,
    );
  }
}
/* the loggia over each arch: eight slim columns, balustrade, windows behind */
function loggia(B, cx, z, s, y0, y1) {
  const back = z - s * 1.7;
  face(B, 'asSheet', cx - s * 6.9, back, cx + s * 6.9, back, y0, y1, '#b49a78', uv(A.niche));
  for (let i = 0; i < 7; i++) pane(B, cx - 5.4 + i * 1.8, back + s * 0.04, y0 + 0.5, 1.15, 2.2, s, seeded(i + 2));
  for (const e of [-1, 1])
    slab(B, cx + e * 6.9 - 0.12, cx + e * 6.9 + 0.12, back - 0.1, back + 0.1, y0, y1 - y0, SHADE);
  slab(B, cx - 6.9, cx + 6.9, Math.min(back, z), Math.max(back, z), y1 - 0.25, 0.25, WHITE);
  for (let i = 0; i < 8; i++) {
    const x = cx - 6.3 + i * 1.8,
      q = z - s * 0.3;
    B.box('plain', x, y0, q, 0.62, 0.3, 0.62, WHITE);
    B.cyl('plain', x, y0 + 0.3, q, 0.31, y1 - y0 - 1, WHITE, 8, 0.27);
    B.lathe(
      'plain',
      x,
      q,
      [
        [0.22, y1 - 0.7],
        [0.28, y1 - 0.55],
        [0.42, y1 - 0.4],
      ],
      8,
      SHADE,
    );
    B.box('plain', x, y1 - 0.4, q, 0.8, 0.18, 0.7, WHITE);
  }
  for (let i = 0; i < 7; i++) {
    const x = cx - 5.4 + i * 1.8;
    B.box('plain', x, y0 + 1.15, z - s * 0.2, 1.35, 0.18, 0.22, WHITE);
    B.box('plain', x, y0, z - s * 0.2, 1.35, 0.3, 0.2, WHITE, 'b');
    for (let k = -2; k <= 2; k++) B.box('plain', x + k * 0.25, y0 + 0.3, z - s * 0.2, 0.11, 0.85, 0.12, WHITE, 'b');
  }
}
/* low hipped metal roof */
function hip(B, x0, x1, z0, z1, y, rise, color = ROOF) {
  const w = x1 - x0,
    d = z1 - z0,
    k = Math.min(w, d) / 2,
    rx0 = w > d ? x0 + k : (x0 + x1) / 2,
    rx1 = w > d ? x1 - k : (x0 + x1) / 2,
    rz0 = w > d ? (z0 + z1) / 2 : z0 + k,
    rz1 = w > d ? (z0 + z1) / 2 : z1 - k,
    a = [x0, y, z1],
    b = [x1, y, z1],
    c = [x1, y, z0],
    e = [x0, y, z0],
    p = [rx0, y + rise, rz1],
    q = [rx1, y + rise, rz1],
    r = [rx1, y + rise, rz0],
    t = [rx0, y + rise, rz0];
  B.quad('plain', a, b, q, p, [0, 1, 0.4], color);
  B.quad('plain', c, e, t, r, [0, 1, -0.4], color);
  B.quad('plain', b, c, r, q, [0.4, 1, 0], color);
  B.quad('plain', e, a, p, t, [-0.4, 1, 0], color);
  B.quad('plain', p, q, r, t, [0, 1, 0], color);
}

/* ---------- the wings and everything behind ---------- */
/* one length of building: granite up to p, three floors of windows to top. `lift`: a passage under it */
function range(B, [x0, x1, z0, z1, p, top, lift, attic]) {
  const sides = [
    [x0, z1, x1, z1],
    [x1, z1, x1, z0],
    [x1, z0, x0, z0],
    [x0, z0, x0, z1],
  ];
  for (const [ax, az, bx, bz] of sides) {
    const l = Math.hypot(bx - ax, bz - az),
      u = Math.max(1, Math.round(l / 3.6)) / 4;
    face(B, 'asWing', ax, az, bx, bz, p, top - 1.1, '#fff', [0, 0, u, 0, u, 1, 0, 1]);
    if (lift === undefined) {
      face(B, 'plain', ax, az, bx, bz, -3, p, GRANITE);
      const n = Math.round(l / 3.6),
        ux = (bx - ax) / l,
        uz = (bz - az) / l;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) * (l / n),
          x = ax + ux * t - uz * 0.03,
          z = az + uz * t + ux * 0.03;
        face(
          B,
          'asSheet',
          x - ux * 0.7,
          z - uz * 0.7,
          x + ux * 0.7,
          z + uz * 0.7,
          p - 2.2,
          p - 0.6,
          '#fff',
          uv(seeded(i * 3 + Math.round(ax)) ? A.lit : A.dark),
        );
      }
    }
  }
  if (lift !== undefined) slab(B, x0, x1, z0, z1, lift, p - lift, YELLOW);
  else slab(B, x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2, p - 0.3, 0.32, '#a29e98');
  cornice(B, x0, x1, z0, z1, top - 1.1, 1.1, 0.8);
  if (attic) {
    for (const [ax, az, bx, bz] of sides) face(B, 'plain', ax, az, bx, bz, top, top + attic - 0.35, YELLOW);
    cornice(B, x0, x1, z0, z1, top + attic - 0.35, 0.35, 0.3);
    hip(B, x0, x1, z0, z1, top + attic + 0.01, 1.6);
  } else hip(B, x0 - 0.6, x1 + 0.6, z0 - 0.6, z1 + 0.6, top + 0.01, 2.2);
}
/* x0, x1, z0, z1, floor line, cornice top, underside over a passage, attic */
const RANGES = [];
for (const s of [-1, 1]) {
  const at = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  RANGES.push(
    [...at(15.35, 55.5), -43, -29.6, 4.5, 17], // north wing
    [...at(55.5, 74.6), -71.1, -16.5, 4.5, 18, undefined, 2.2], // end pavilion
    [...at(54.8, 68.6), -80.5, -71.1, s < 0 ? 9.6 : 8.5, s < 0 ? 17.6 : 16.8, s < 0 ? 8 : 6.4], // link over a passage
    [...at(56, 75.5), -143, -80.5, s < 0 ? 8.4 : 6, s < 0 ? 18.6 : 17], // side
    [...at(22.3, 56), -138.2, -120.2, s < 0 ? 8.1 : 6.6, s < 0 ? 17.8 : 16.6], // south wing
    [...at(14.2, 22.3), -138.1, -120.3, s < 0 ? 11 : 10, s < 0 ? 17.6 : 16.4, s < 0 ? 9.6 : 8], // link
  );
}
RANGES.push([-12, 10.5, -115.2, -42.6, 5, 16.2]); // the spine between the two courtyards

/* draw dz further out of the front; the returned function puts the frame back */
function shift(B, dz) {
  const tf = B.tf,
    [X, Z, k, s] = tf;
  B.tf = [X + dz * s, Z + dz * k, k, s];
  return () => (B.tf = tf);
}

/* ---------- the north front ---------- */
function front(B) {
  const X = 15.35,
    BACK = -36.4,
    BAND = T + 18,
    LOG = T + 19.4;
  // granite foot and yellow walls either side of the arch
  for (const s of [-1, 1]) {
    for (const [p, q, z] of [
      [6.9, X, 0],
      [5.2, 6.9, -R],
    ]) {
      const [a, b] = s > 0 ? [p, q] : [-q, -p],
        out = z ? 0 : 0.3;
      face(B, 'plain', a, z, b, z, -3, T + 2.5, GRANITE);
      tiled(B, 'asStone', a, z, b, z, T + 2.5, BAND, 4, 4);
      slab(B, a - (s < 0 ? out : 0), b + (s > 0 ? out : 0), z - 0.2, z + 0.3, T + 2.3, 0.3, '#a29e98');
    }
    // the corner where the pylon steps forward
    const c = s * 6.9,
      [z0, z1] = s > 0 ? [-R, 0] : [0, -R];
    face(B, 'plain', c, z0, c, z1, -3, T + 2.5, GRANITE);
    tiled(B, 'asStone', c, z0, c, z1, T + 2.5, BAND, 4, 4);
    cornice(B, Math.min(c, s * X), Math.max(c, s * X), BACK, 0, BAND, 1.4, 0.5);
    // the sides of the block, thirty metres clear of the wings
    const x = s * X;
    face(B, 'plain', x, s > 0 ? 0 : BACK, x, s > 0 ? BACK : 0, -3, T + 2.5, GRANITE);
    tiled(B, 'asStone', x, s > 0 ? 0 : BACK, x, s > 0 ? BACK : 0, T + 2.5, BAND, 4, 4);
    tiled(B, 'asStone', x, s > 0 ? 0 : BACK, x, s > 0 ? BACK : 0, LOG, T + 21.8, 4, 4);
    slab(B, x - 0.25, x + 0.25, BACK, 0, T + 2.3, 0.3, '#a29e98');
    for (let i = 0; i < 5; i++)
      for (const [k, [y, h]] of [
        [T + 3.6, 2.5],
        [T + 8, 2.7],
        [T + 12.4, 2.7],
      ].entries()) {
        const z = -4 - i * 6;
        B.box('plain', x, y - 0.3, z, 0.24, h + 0.55, 2, WHITE);
        sidePane(B, x + s * 0.14, z, y, 1.5, h, s, seeded(i * 3 + k + s));
      }
    // two windows stacked, a small white ornament between, a rosette high up
    const w = s * 11;
    for (const [y, h] of [
      [T + 7.7, 2.7],
      [T + 12, 2.5],
    ]) {
      slab(B, w - 1, w + 1, -0.05, 0.1, y - 0.15, h + 0.3, WHITE);
      pane(B, w, 0.13, y, 1.6, h, 1, seeded(s + y));
      slab(B, w - 1.15, w + 1.15, -0.05, 0.3, y - 0.4, 0.22, WHITE);
    }
    slab(B, w - 0.45, w + 0.45, -0.05, 0.12, T + 11, 0.65, WHITE);
    // rosette: a twelve-sided piece of the sheet
    const at = (i) => [w + Math.sin((i * Math.PI) / 6) * 1.15, T + 20.55 + Math.cos((i * Math.PI) / 6) * 1.15, 0.06];
    const st = (i) => [
      (382 + Math.sin((i * Math.PI) / 6) * 58) / 512,
      1 - (210 - Math.cos((i * Math.PI) / 6) * 58) / 512,
    ];
    for (let i = 0; i < 12; i++)
      B.quad('asSheet', [w, T + 20.55, 0.06], at(i), at(i + 1), at(i + 1), [0, 0, 1], '#fff', [
        382 / 512,
        1 - 210 / 512,
        ...st(i),
        ...st(i + 1),
        ...st(i + 1),
      ]);
    // upper pylon and its own cornice
    tiled(B, 'asStone', s > 0 ? 6.9 : -X, 0, s > 0 ? X : -6.9, 0, LOG, T + 21.8, 4, 4);
    cornice(B, s > 0 ? 6.9 : -X, s > 0 ? X : -6.9, BACK, 0, T + 21.8, 1.5, 0.8);
    // a blue plaque beside the arch
    slab(B, s * 7.8 - 0.45, s * 7.8 + 0.45, 0, 0.08, T + 3.4, 0.7, '#2c4a8a');
  }
  // the terrace inside the recess, then everything that stands back with the middle
  slab(B, -6.9, 6.9, -R, 0, -3, T + 3, '#96928d');
  const unshift = shift(B, -R);
  // the wall over the arch, the deep niche and its white moulded edge
  const spring = T + 9,
    xs = steps(5.2, 24);
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i], xs[i + 1]],
      p = arcY(a, 5.2, 7.5, spring),
      q = arcY(b, 5.2, 7.5, spring);
    B.quad('asStone', [a, p, 0], [b, q, 0], [b, BAND, 0], [a, BAND, 0], [0, 0, 1], '#fff', [
      a / 4,
      p / 4,
      b / 4,
      q / 4,
      b / 4,
      BAND / 4,
      a / 4,
      BAND / 4,
    ]);
  }
  archBand(B, 0, 0.22, 1, -0.5, 4.45, 6.6, 5.25, 7.55, spring, WHITE);
  archBand(B, 0, 0.12, 1, -0.5, 5.25, 7.55, 5.5, 7.85, spring, SHADE);
  reveal(B, 0, -0.5, 0.22, T, 4.45, 6.6, spring, WHITE);
  reveal(B, 0, -2.1, -0.5, T, 4.45, 6.6, spring, '#dcbd85');
  face(B, 'asSheet', -4.45, -2.1, 4.45, -2.1, T, T + 15.7, '#fff', uv(A.niche));
  slab(B, -4.45, 4.45, -2.1, 0, -3, T + 3, '#96928d');
  // carved white triangles in the upper corners
  const corner = uv(A.carve);
  for (const s of [-1, 1])
    B.quad(
      'asSheet',
      [s * 6.5, T + 12.2, 0.05],
      [s * 6.5, T + 17.6, 0.05],
      [s * 1.9, T + 17.6, 0.05],
      [s * 4.7, T + 14.9, 0.05],
      [0, 0, 1],
      '#fff',
      corner,
    );
  // the white stepped portal with a shaped top and the dark double door
  const portal = (w, y0, y1, z) => face(B, 'asSheet', -w, z, w, z, y0, y1, '#fff', uv(A.white));
  slab(B, -2.75, 2.75, -2.1, -1.65, T, 7.3, SHADE);
  portal(2.75, T, T + 7.3, -1.64);
  slab(B, -3, 3, -2.1, -1.4, T + 7.3, 0.45, WHITE);
  slab(B, -1.7, 1.7, -2.1, -1.55, T + 7.75, 0.8, SHADE);
  portal(1.7, T + 7.75, T + 8.55, -1.54);
  B.quad(
    'plain',
    [-1.7, T + 8.55, -1.54],
    [1.7, T + 8.55, -1.54],
    [0, T + 9.6, -1.54],
    [0, T + 9.6, -1.54],
    [0, 0, 1],
    WHITE,
  );
  face(B, 'asSheet', -2.3, -1.6, 2.3, -1.6, T + 5.55, T + 6.55, '#fff', uv(A.frieze));
  for (const x of [-2.3, -2, 2, 2.3]) slab(B, x - 0.07, x + 0.07, -1.7, -1.58, T, 5.5, SHADE);
  slab(B, -1.85, 1.85, -1.7, -1.55, T, 4.75, '#b9b3a6');
  slab(B, -1.55, 1.55, -1.7, -1.5, T, 4.5, FRAME);
  pane(B, 0, -1.48, T + 3.3, 2.7, 1.05, 1, true);
  for (const s of [-1, 1]) {
    slab(B, s * 0.72 - 0.68, s * 0.72 + 0.68, -1.6, -1.45, T, 3.15, '#4a2a1e');
    pane(B, s * 0.72, -1.43, T + 1.3, 0.8, 1.6, 1, false);
  }
  // the emblem over the portal: a plain gold disc with a rim
  const disc = (r, z, color) => {
    const at = (k) => [Math.sin((k * Math.PI) / 12) * r, T + 12.2 + Math.cos((k * Math.PI) / 12) * r, z];
    for (let k = 0; k < 24; k++) B.quad('plain', [0, T + 12.2, z], at(k), at(k + 1), at(k + 1), [0, 0, 1], color);
  };
  disc(1.15, -2.04, '#8a6a2a');
  disc(0.95, -2.0, '#c99a3e');
  disc(0.45, -1.97, '#a87f30');

  // the white band, the loggia, the pylons' inner sides
  cornice(B, -6.9, 6.9, BACK + R, 0, BAND, 1.4, 0.5);
  loggia(B, 0, 0, 1, LOG, T + 22.8);
  for (const s of [-1, 1])
    face(B, 'plain', s * 6.9, s > 0 ? -1.7 : R, s * 6.9, s > 0 ? R : -1.7, LOG, T + 21.8, YELLOW);

  // the middle attic: inscription, carved frieze, flat top
  slab(B, -10.4, 10.4, -10, 0, T + 22.8, 2.3, WHITE);
  face(B, 'asSheet', -6.5, 0.05, 6.5, 0.05, T + 22.85, T + 24.75, '#fff', uv(A.sign));
  for (const s of [-1, 1]) {
    slab(B, s * 8.6 - 1.7, s * 8.6 + 1.7, -0.1, 0.18, T + 23.45, 1.3, WHITE);
    slab(B, s * 6.75 - 0.15, s * 6.75 + 0.15, 0, 0.22, T + 22.8, 2.3, SHADE);
  }
  slab(B, -10.55, 10.55, -10.1, 0.2, T + 24.85, 0.25, SHADE);
  for (const [a, b, c, d] of [
    [-10.55, 0.22, 10.55, 0.22],
    [10.55, 0.2, 10.55, -10.1],
    [-10.55, -10.1, -10.55, 0.2],
  ]) {
    const u = Math.hypot(c - a, d - b) / 6;
    face(B, 'asSheet', a, b, c, d, T + 25.1, T + 26, '#fff', [
      0,
      1 - 64 / 512,
      Math.min(1, u / 3.5),
      1 - 64 / 512,
      Math.min(1, u / 3.5),
      1,
      0,
      1,
    ]);
  }
  slab(B, -10.4, 10.4, -10, 0, T + 25.1, 0.9, SHADE);
  for (let x = -10; x <= 10; x += 0.8) slab(B, x - 0.2, x + 0.2, 0.2, 0.75, T + 25.75, 0.3, WHITE);
  cornice(B, -10.5, 10.5, -10.1, 0.15, T + 26, 0.9, 0.95);
  slab(B, -10.3, 10.3, -9.8, 0, T + 26.9, 0.35, WHITE);

  unshift();

  // behind it: the rest of the roof of the central block
  hip(B, -X, X, BACK, -10.2, T + 23.35, 2.6);
  slab(B, -10.4, 10.4, -10.2 - R, -R - 0.1, T + 23.2, 0.25, '#a4543a');
  for (const s of [-1, 1])
    slab(B, Math.min(s * 10.4, s * X), Math.max(s * 10.4, s * X), -10.2, -0.1, T + 23.2, 0.25, '#a4543a');
  face(B, 'asStone', X, BACK, -X, BACK, T + 2, T + 18, '#fff', [0, 0, 8, 0, 8, 4, 0, 4]);

  // the flag
  B.cyl('plain', 0, T + 27.2, -2, 0.12, 7.5, '#dfe2df', 6, 0.06);
  for (const s of [1, -1]) {
    B.quad(
      'plain',
      [0.1, T + 32.6, -2],
      [3.8, T + 32.6, -2],
      [3.8, T + 34.6, -2],
      [0.1, T + 34.6, -2],
      [0, 0, s],
      '#1fa9bd',
    );
    B.box('plain', 1.95, T + 33.3, -2 + s * 0.02, 0.7, 0.6, 0.02, '#e8c040');
  }

  // the steps, their cheeks and the two lamps on reddish granite
  for (let i = 0; i < 12; i++)
    slab(B, -9.6, 9.6, i * 0.4, (i + 1) * 0.4, -2, 2 + T * (1 - (i + 1) / 13), i % 2 ? '#8d8985' : '#a19d98');
  for (const s of [-1, 1]) {
    slab(B, s * 11 - 1.4, s * 11 + 1.4, 0, 3, -2, 3.7, GRANITE);
    slab(B, s * 11 - 1.55, s * 11 + 1.55, -0.1, 3.15, 1.7, 0.22, '#a19d98');
    const x = s * 11.6,
      z = 6.4;
    B.box('plain', x, -1, z, 2.2, 2, 2.2, RED_GRANITE);
    B.box('plain', x, 1, z, 1.5, 1.3, 1.5, RED_GRANITE);
    B.box('plain', x, 2.3, z, 1.8, 0.25, 1.8, '#b08274');
    B.cyl('plain', x, 2.55, z, 0.22, 4.2, '#d8d5cd', 8, 0.13);
    const globe = (gx, y, gz, r) =>
      B.lathe(
        'lamp',
        gx,
        gz,
        [
          [0.02, y - r],
          [r * 0.85, y - r * 0.55],
          [r, y],
          [r * 0.85, y + r * 0.55],
          [0.02, y + r],
        ],
        8,
        '#fff',
      );
    globe(x, 7.6, z, 0.34);
    for (const [dx, dz] of [
      [-0.7, 0],
      [0.7, 0],
      [0, -0.7],
      [0, 0.7],
    ]) {
      B.box('plain', x + dx / 2, 6.55, z + dz / 2, Math.abs(dx) + 0.08, 0.08, Math.abs(dz) + 0.08, '#8a877f');
      globe(x + dx, 6.9, z + dz, 0.27);
    }
  }
}

/* ---------- the south front, on Kurmangazy: the same outline, the arch glazed (the wing of 1981) ---------- */
function south(B) {
  const C = -1,
    Z = -151.2, // the pylons
    Zc = -149.9, // the middle stands back a little
    Z0 = -115,
    BAND = TS + 17;
  for (const s of [-1, 1]) {
    // s: towards +x or -x; seen from the south, +x is on the left
    const a = C + s * 7.4,
      b = C + s * 14.85,
      [l, r] = s > 0 ? [b, a] : [a, b];
    face(B, 'plain', l, Z, r, Z, -1, TS + 1.3, GRANITE);
    tiled(B, 'asStone', l, Z, r, Z, TS + 1.3, BAND, 4, 4);
    tiled(B, 'asStone', l, Z, r, Z, BAND + 1.4, TS + 21, 4, 4);
    face(B, 'asStone', a, s > 0 ? Z : Zc, a, s > 0 ? Zc : Z, TS, TS + 21);
    face(B, 'plain', a, s > 0 ? Z : Zc, a, s > 0 ? Zc : Z, -1, TS, GRANITE);
    const z0 = s > 0 ? Z0 : Z,
      z1 = s > 0 ? Z : Z0;
    face(B, 'plain', b, z0, b, z1, -1, TS + 1.3, GRANITE);
    tiled(B, 'asStone', b, z0, b, z1, TS + 1.3, BAND, 4, 4);
    tiled(B, 'asStone', b, z0, b, z1, BAND + 1.4, TS + 21, 4, 4);
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 3; k++)
        sidePane(B, b + s * 0.05, -120 - i * 6, TS + 3 + k * 4.6, 1.5, 2.7, s, seeded(i + k * 5 + s));
    cornice(B, Math.min(a, b), Math.max(a, b), Z, Z0, TS + 21, 1.5, 0.75);
    // one tall strip of windows in a white frame
    const w = C + s * 11.3;
    slab(B, w - 1.35, w + 1.35, Z - 0.14, Z, TS + 1.8, 14.2, WHITE);
    for (let k = 0; k < 6; k++) pane(B, w, Z - 0.17, TS + 2.9 + k * 2.15, 1.55, 2.05, -1, seeded(k + s + 3));
    face(B, 'asSheet', w + 1.35, Z - 0.18, w - 1.35, Z - 0.18, TS + 1.8, TS + 2.75, '#fff', uv(A.frieze));
    slab(B, C + s * 8.1 - 0.5, C + s * 8.1 + 0.5, Z - 0.08, Z, TS + 4.4, 0.85, '#2c4a8a');
  }
  cornice(B, C - 14.85, C + 14.85, Z, Z0, BAND, 1.4, 0.45);
  // the white middle with the glazed arch and the door
  face(B, 'asSheet', C + 7.4, Zc, C - 7.4, Zc, -1, BAND, '#fff', uv(A.white));
  const spring = TS + 8.6,
    xs = steps(5.2, 24),
    [u0, , u1] = [A.fan[0] / 512, 0, A.fan[2] / 512],
    vy = (y) => 1 - (A.fan[3] - ((y - TS) / 15.6) * (A.fan[3] - A.fan[1])) / 512,
    ux = (x) => u0 + ((5.2 - x) / 10.4) * (u1 - u0);
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i], xs[i + 1]],
      p = arcY(a, 5.2, 7, spring),
      q = arcY(b, 5.2, 7, spring);
    B.quad(
      'asSheet',
      [C + a, TS, Zc - 0.06],
      [C + b, TS, Zc - 0.06],
      [C + b, q, Zc - 0.06],
      [C + a, p, Zc - 0.06],
      [0, 0, -1],
      '#fff',
      [ux(a), vy(TS), ux(b), vy(TS), ux(b), vy(q), ux(a), vy(p)],
    );
  }
  archBand(B, C, Zc - 0.5, -1, -0.5, 5.2, 7, 5.75, 7.65, spring, WHITE);
  archBand(B, C, Zc - 0.3, -1, -0.5, 5.75, 7.65, 6.55, 8.55, spring, SHADE);
  reveal(B, C, Zc - 0.5, Zc, TS, 5.2, 7, spring, SHADE);
  for (const s of [-1, 1]) {
    B.cyl('plain', C + s * 6.15, TS - 0.5, Zc - 0.55, 0.3, 9.4, WHITE, 8, 0.25);
    B.box('plain', C + s * 6.15, TS + 8.9, Zc - 0.55, 0.85, 0.6, 0.7, SHADE);
  }
  slab(B, C - 2.9, C + 2.9, Zc - 0.65, Zc, -0.5, TS + 5.7, MARBLE);
  face(B, 'asSheet', C + 2.9, Zc - 0.68, C - 2.9, Zc - 0.68, TS, TS + 5.2, '#fff', uv(A.door));
  loggia(B, C, Zc, -1, BAND + 1.4, TS + 21.8);
  // attic with seven yellow panels
  slab(B, C - 7.4, C + 7.4, Zc, Zc + 9, TS + 21.8, 2.9, WHITE);
  for (let i = -3; i <= 3; i++) {
    slab(B, C + i * 1.85 - 0.65, C + i * 1.85 + 0.65, Zc - 0.12, Zc, TS + 22.15, 2.1, SHADE);
    slab(B, C + i * 1.85 - 0.45, C + i * 1.85 + 0.45, Zc - 0.17, Zc, TS + 22.4, 1.6, YELLOW);
  }
  cornice(B, C - 7.4, C + 7.4, Zc, Zc + 9, TS + 24.7, 1, 0.8);
  // flat dark roof behind, and the courtyard face
  slab(B, C - 14.8, C + 14.8, Zc + 9, Z0, TS + 21.5, 0.4, '#4f4f4f');
  slab(B, C - 14.8, C + 14.8, Zc + 1.8, Zc + 9.2, TS + 21.3, 0.3, '#4f4f4f');
  face(B, 'asStone', C - 14.85, Z0, C + 14.85, Z0, TS - 2, BAND, '#fff', [0, 0, 7, 0, 7, 4, 0, 4]);
  tiled(B, 'asStone', C - 14.85, Z0, C + 14.85, Z0, BAND + 1.4, TS + 21.6, 4, 4);
  for (let i = -3; i <= 3; i++)
    for (let k = 0; k < 3; k++) pane(B, C + i * 3.8, Z0 + 0.05, TS + 3 + k * 4.6, 1.5, 2.7, 1, seeded(i + k * 3 + 9));
}

/* ---------- the grounds ---------- */
/* five by seven letters, for the free-standing red name west of the entrance */
const GLYPHS = {
  Ғ: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  Ы: ['10001', '10001', '11101', '10101', '10101', '10101', '11101'],
  Л: ['00111', '01001', '01001', '01001', '01001', '01001', '10001'],
  М: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  О: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  Р: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Д: ['00110', '01010', '01010', '01010', '01010', '11111', '10001'],
  А: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  С: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
};
function letters(B, ground, x, z, text) {
  const d = 0.22;
  for (const ch of text) {
    GLYPHS[ch]?.forEach((row, j) => {
      for (let i = 0; i < 5; i++) {
        if (row[i] !== '1') continue;
        let k = i;
        while (row[k + 1] === '1') k++;
        B.box(
          'plain',
          x + ((i + k + 1) / 2) * d,
          ground(x, z) + 0.45 + (6 - j) * d,
          z,
          (k - i + 1) * d,
          d,
          0.3,
          '#b3242a',
        );
        i = k;
      }
    });
    x += ch === ' ' ? 0.8 : 1.38;
  }
}
/* the Eastern Calendar fountain: twelve golden animals round a sunburst, on marble. The centre and size are those
   of the mapped basin (w1454393217), so that none of the map's water shows outside the rim. */
const FOUNTAIN = [-105.9, -10.4];
const GOLD = '#d2a144', // painted golden bronze: the shared mirror gold turns lilac in shade
  GOLD2 = '#a97a2a';

/* a smooth tube along `path` ([x, y, z]), `radii` one [across, up] pair or number per point; `side` is any direction
   not along the path. Ends are closed by giving them a tiny radius. */
function tube(B, path, radii, side, color, seg = 6) {
  const [X, Z, k, s] = B.tf,
    turn = ([x, y, z]) => [x * k + z * s, y, -x * s + z * k],
    b = B.buf('plain', X, Z),
    o = b.p.length / 3,
    n = path.length,
    unit = (v) => {
      const l = Math.hypot(...v) || 1;
      return v.map((c) => c / l);
    },
    cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  path.forEach((c, j) => {
    const p = path[Math.max(0, j - 1)],
      q = path[Math.min(n - 1, j + 1)],
      t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]),
      u = unit(cross(t, side)),
      v = cross(u, t),
      [ru, rv] = Array.isArray(radii[j]) ? radii[j] : [radii[j], radii[j]],
      tint = typeof color === 'function' ? color(j) : color,
      rgb = [1, 3, 5].map((i) => (parseInt(tint.slice(i, i + 2), 16) / 255) ** 2.2);
    const at = turn(c);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2,
        cu = Math.cos(a),
        sv = Math.sin(a),
        off = turn([0, 1, 2].map((d) => u[d] * cu * ru + v[d] * sv * rv)),
        nor = unit(turn([0, 1, 2].map((d) => (u[d] * cu) / (ru || 1e-3) + (v[d] * sv) / (rv || 1e-3))));
      b.p.push(X + at[0] + off[0], at[1] + off[1], Z + at[2] + off[2]);
      b.n.push(...nor);
      // the shine is painted on: lighter on top, darker underneath
      const lit = 1 + 0.45 * Math.max(0, nor[1]) ** 2 - 0.35 * Math.max(0, -nor[1]);
      b.u.push(i / seg, j / (n - 1));
      b.c.push(...rgb.map((v) => v * lit));
    }
  });
  const point = (j) => Math.max(...[radii[j]].flat()) <= 0.012;
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < seg; i++) {
      const a = o + j * (seg + 1) + i,
        c = a + seg + 1;
      // at a pointed end one triangle of the two has no width: leave it out
      if (!point(j)) b.i.push(a, a + 1, c + 1);
      if (!point(j + 1)) b.i.push(a, c + 1, c);
    }
}
/* One animal on its block at (x, y, z), looking along (dx, dz); k runs from the rat to the pig. Its parts are given
   as [forward, up, to the side] in metres. The shapes are estimated from the one photo. */
function animal(B, x, y, z, dx, dz, k) {
  const S = 1.2,
    P = ([f, h, w = 0]) => [x + (dx * f - dz * w) * S, y + h * S, z + (dz * f + dx * w) * S],
    SIDE = [-dz, 0, dx],
    scale = (r) => (Array.isArray(r) ? [r[0] * S, r[1] * S] : r * S),
    T = (path, radii, color = GOLD, side = SIDE, seg) => tube(B, path.map(P), radii.map(scale), side, color, seg);
  // an egg: half length a, half height b, half width c, leaning `tip` radians nose up
  const egg = (f, h, a, b, c, color = GOLD, w = 0, tip = 0) => {
    const q = [-1, -0.85, -0.5, 0, 0.5, 0.85, 1],
      r = q.map((t) => Math.max(0.06, Math.sqrt(1 - t * t)));
    T(
      q.map((t) => [f + t * a * Math.cos(tip), h + t * a * Math.sin(tip), w]),
      r.map((v) => [c * v, b * v]),
      color,
      [0, 1, 0],
    );
  };
  // a curl in the upright plane, starting at angle a0 (0 = forward, rising), `turns` turns from r0 in to r1
  const curl = (f, h, w, a0, turns, r0, r1, t0, t1, color = GOLD) => {
    const n = Math.ceil(turns * 8),
      q = Array.from({ length: n + 1 }, (_, i) => i / n);
    T(
      q.map((t) => {
        const a = a0 + t * turns * Math.PI * 2,
          r = r0 + (r1 - r0) * t;
        return [f + Math.cos(a) * r, h + Math.sin(a) * r, w];
      }),
      q.map((t) => (t === 1 ? 0.015 : t0 + (t1 - t0) * t)),
      color,
    );
  };
  const eyes = (f, h, w) => {
    for (const s of [-1, 1]) egg(f, h, 0.04, 0.04, 0.04, '#6a5030', s * w);
  };
  const lying = (color = GOLD) => {
    egg(-0.1, 0.4, 0.68, 0.4, 0.34, color);
    for (const s of [-1, 1]) {
      egg(-0.42, 0.3, 0.33, 0.29, 0.14, GOLD2, s * 0.25); // haunches
      T(
        [
          [0.3, 0.32, s * 0.2],
          [0.5, 0.1, s * 0.22],
          [0.86, 0.09, s * 0.22],
          [0.93, 0.08, s * 0.22],
        ],
        [0.14, 0.1, 0.09, 0.02],
      );
    }
  };
  if (k === 7) {
    // the ram: lying, a fleece, two great curled horns
    lying();
    for (let i = 0; i < 4; i++) egg(-0.5 + i * 0.23, 0.72 - Math.abs(i - 2) * 0.03, 0.16, 0.14, 0.27, GOLD2);
    T(
      [
        [0.25, 0.5],
        [0.45, 0.82],
        [0.55, 1.1],
      ],
      [0.27, 0.19, 0.15],
    );
    egg(0.72, 1.16, 0.3, 0.17, 0.16, GOLD, 0, -0.45);
    eyes(0.82, 1.2, 0.15);
    for (const s of [-1, 1]) curl(0.42, 1.18, s * 0.25, 1.1, 1.45, 0.36, 0.08, 0.13, 0.035, GOLD2);
  } else if (k === 9) {
    // the cockerel: a high S-shaped neck, comb, and a round fan of a tail
    egg(0.02, 0.66, 0.44, 0.37, 0.27, GOLD, 0, 0.2);
    for (const s of [-1, 1]) {
      T(
        [
          [0.04, 0.42, s * 0.13],
          [0.08, 0.06, s * 0.13],
          [0.28, 0.04, s * 0.13],
        ],
        [0.1, 0.07, 0.05],
      );
      egg(-0.02, 0.68, 0.3, 0.2, 0.07, GOLD2, s * 0.26, -0.3);
    }
    T(
      [
        [0.25, 0.75],
        [0.48, 0.98],
        [0.42, 1.25],
        [0.48, 1.45],
      ],
      [0.24, 0.15, 0.11, 0.11],
    );
    egg(0.54, 1.48, 0.18, 0.14, 0.12);
    eyes(0.58, 1.52, 0.11);
    T(
      [
        [0.66, 1.49],
        [0.92, 1.4],
      ],
      [0.09, 0.01],
      GOLD2,
    );
    for (let i = 0; i < 4; i++) egg(0.66 - i * 0.11, 1.66 + [0, 0.05, 0.03, -0.04][i], 0.065, 0.11, 0.045, GOLD2);
    egg(0.66, 1.3, 0.06, 0.13, 0.05, GOLD2);
    for (let i = 0; i < 8; i++) {
      const a = 1.3 + i * 0.29,
        l = 0.82 - Math.abs(i - 3) * 0.025,
        at = (t) => [-0.24 + Math.cos(a) * l * t, 0.74 + Math.sin(a) * l * t, (i % 2 ? 1 : -1) * 0.02];
      T(
        [at(0.15), at(0.6), at(0.88), at(1.02)],
        [
          [0.05, 0.07],
          [0.08, 0.13],
          [0.07, 0.13],
          [0.02, 0.02],
        ],
        i % 2 ? GOLD : GOLD2,
      );
    }
  } else if (k === 6) {
    // the horse: lying, neck arched high, muzzle tucked, a crest of mane, a curled tail
    lying();
    T(
      [
        [0.2, 0.45],
        [0.5, 0.85],
        [0.55, 1.25],
        [0.7, 1.52],
      ],
      [0.3, [0.14, 0.23], [0.12, 0.18], 0.12],
    );
    T(
      [
        [0.64, 1.55],
        [0.84, 1.48],
        [1.02, 1.2],
        [1.07, 1.1],
      ],
      [0.14, 0.14, 0.085, 0.04],
    );
    eyes(0.82, 1.53, 0.12);
    for (const s of [-1, 1])
      T(
        [
          [0.66, 1.62, s * 0.08],
          [0.64, 1.86, s * 0.11],
        ],
        [0.06, 0.008],
      );
    for (let i = 0; i < 6; i++)
      curl(0.34 + [0, -0.04, -0.03, 0, 0.08, 0.2][i], 0.82 + i * 0.165, 0, 0.6, 0.7, 0.12, 0.05, 0.07, 0.02, GOLD2);
    curl(-0.78, 0.78, 0, -1.6, -1.25, 0.34, 0.08, 0.12, 0.03, GOLD2);
    for (const s of [-1, 1]) curl(-0.35, 0.45, s * 0.36, 0, 1.3, 0.2, 0.04, 0.05, 0.02, GOLD2);
  } else if (k === 2) {
    // the tiger: standing, striped, the tail up and curled
    const stripe = (j) => (j % 2 ? '#8a6a34' : GOLD);
    T(
      [-0.75, -0.62, -0.46, -0.3, -0.14, 0.02, 0.18, 0.34, 0.5, 0.6].map((f, i) => [f, 0.7 + (i > 6 ? 0.04 : 0)]),
      [0.04, 0.25, 0.29, 0.26, 0.25, 0.26, 0.29, 0.31, 0.24, 0.05],
      stripe,
    );
    for (const s of [-1, 1])
      for (const [f, lean] of [
        [-0.5, -0.08],
        [0.36, 0.16],
      ]) {
        const g = f + s * 0.1;
        T(
          [
            [g, 0.65, s * 0.18],
            [g + lean, 0.32, s * 0.2],
            [g + lean * 0.8, 0.07, s * 0.2],
            [g + lean * 0.8 + 0.2, 0.05, s * 0.2],
          ],
          [0.15, 0.09, 0.085, 0.05],
        );
      }
    T(
      [
        [0.36, 0.78],
        [0.62, 1.04],
      ],
      [0.25, 0.19],
    );
    egg(0.73, 1.13, 0.25, 0.23, 0.23);
    egg(0.93, 1.05, 0.12, 0.11, 0.14, GOLD2);
    eyes(0.91, 1.19, 0.11);
    for (const s of [-1, 1]) egg(0.66, 1.37, 0.06, 0.11, 0.07, GOLD2, s * 0.15);
    T(
      [
        [-0.68, 0.74],
        [-0.98, 0.72],
        [-1.08, 0.98],
        [-0.98, 1.2],
      ],
      [0.1, 0.085, 0.08, 0.08],
      stripe,
    );
    curl(-0.76, 1.22, 0, Math.PI, -1.15, 0.22, 0.08, 0.08, 0.03);
  } else if (k === 4) {
    // the snail, in the dragon's place: a coiled shell, a raised head with two stalks
    T(
      [
        [-0.85, 0.06],
        [-0.55, 0.12],
        [0.1, 0.16],
        [0.5, 0.2],
        [0.68, 0.48],
        [0.74, 0.82],
        [0.8, 0.95],
      ],
      [0.03, [0.24, 0.1], [0.3, 0.15], [0.24, 0.18], 0.17, 0.15, 0.06],
      GOLD2,
    );
    egg(-0.12, 0.72, 0.4, 0.4, 0.16, GOLD2);
    curl(-0.12, 0.74, 0, -1.2, 2.3, 0.47, 0.04, 0.2, 0.06);
    for (const s of [-1, 1]) {
      T(
        [
          [0.77, 0.9, s * 0.07],
          [0.92, 1.3, s * 0.2],
        ],
        [0.05, 0.035],
      );
      egg(0.93, 1.34, 0.08, 0.08, 0.08, GOLD, s * 0.21);
    }
  } else if (k === 1) {
    // the ox: heavy, the head low, wide crescent horns
    lying();
    egg(0.2, 0.68, 0.4, 0.33, 0.33);
    egg(0.68, 0.94, 0.33, 0.24, 0.23, GOLD, 0, -0.55);
    egg(0.9, 0.76, 0.13, 0.12, 0.18, GOLD2);
    eyes(0.83, 1.02, 0.2);
    for (const s of [-1, 1])
      T(
        [
          [0.6, 1.12, s * 0.16],
          [0.62, 1.16, s * 0.48],
          [0.7, 1.36, s * 0.6],
          [0.78, 1.55, s * 0.52],
        ],
        [0.09, 0.075, 0.055, 0.01],
        GOLD2,
        [1, 0, 0],
      );
  } else if (k === 5) {
    // the snake: coils and a reared head
    for (const [h, r] of [
      [0.15, 0.55],
      [0.4, 0.42],
      [0.62, 0.28],
    ])
      tube(
        B,
        Array.from({ length: 15 }, (_, i) => {
          const a = (i * Math.PI) / 7;
          return P([Math.cos(a) * r - 0.1, h, Math.sin(a) * r]);
        }),
        Array(15).fill(0.16 * S),
        [0, 1, 0],
        h === 0.4 ? GOLD2 : GOLD,
      );
    T(
      [
        [0.05, 0.65],
        [0.32, 0.95],
        [0.22, 1.3],
        [0.4, 1.55],
      ],
      [0.15, 0.13, 0.11, 0.1],
    );
    egg(0.52, 1.56, 0.22, 0.1, 0.14);
    eyes(0.6, 1.62, 0.1);
  } else if (k === 11) {
    // the pig: round, a flat snout, a twist of a tail
    egg(-0.08, 0.6, 0.66, 0.46, 0.4);
    for (const s of [-1, 1])
      for (const f of [-0.42, 0.28])
        T(
          [
            [f, 0.35, s * 0.24],
            [f + 0.04, 0.02, s * 0.25],
          ],
          [0.14, 0.09],
        );
    egg(0.58, 0.8, 0.3, 0.27, 0.27);
    T(
      [
        [0.78, 0.76],
        [1.02, 0.74],
        [1.03, 0.74],
      ],
      [0.15, 0.13, 0.01],
      GOLD2,
    );
    eyes(0.78, 0.92, 0.17);
    for (const s of [-1, 1])
      T(
        [
          [0.52, 1.0, s * 0.16],
          [0.64, 1.22, s * 0.25],
        ],
        [0.1, 0.01],
        GOLD2,
      );
    curl(-0.8, 0.82, 0, -2, 1.6, 0.14, 0.05, 0.05, 0.02, GOLD2);
  } else if (k === 3) {
    // the hare: crouched, two long ears
    egg(-0.18, 0.48, 0.5, 0.4, 0.3, GOLD, 0, 0.3);
    for (const s of [-1, 1]) {
      egg(-0.38, 0.28, 0.36, 0.27, 0.12, GOLD2, s * 0.25);
      T(
        [
          [0.22, 0.55, s * 0.13],
          [0.38, 0.08, s * 0.14],
          [0.6, 0.06, s * 0.14],
        ],
        [0.11, 0.07, 0.05],
      );
      T(
        [
          [0.4, 1.12, s * 0.08],
          [0.24, 1.45, s * 0.13],
          [0.1, 1.75, s * 0.16],
          [0.04, 1.85, s * 0.17],
        ],
        [[0.05, 0.05], [0.05, 0.11], [0.04, 0.09], 0.01],
        GOLD2,
      );
    }
    egg(0.48, 0.98, 0.27, 0.21, 0.2);
    eyes(0.6, 1.05, 0.17);
    egg(-0.7, 0.55, 0.13, 0.14, 0.13);
  } else if (k === 0) {
    // the rat: a pointed nose, round ears, a long thin tail looped over its back
    egg(-0.12, 0.42, 0.55, 0.38, 0.3, GOLD, 0, 0.12);
    T(
      [
        [0.25, 0.55],
        [0.6, 0.72],
        [1.0, 0.62],
      ],
      [0.24, 0.18, 0.02],
    );
    eyes(0.66, 0.84, 0.14);
    for (const s of [-1, 1]) {
      egg(0.42, 0.98, 0.05, 0.19, 0.17, GOLD2, s * 0.19);
      egg(0.3, 0.12, 0.2, 0.1, 0.09, GOLD2, s * 0.25);
      egg(-0.4, 0.14, 0.26, 0.14, 0.1, GOLD2, s * 0.27);
    }
    curl(-0.48, 0.8, 0, -2.3, -0.9, 0.42, 0.24, 0.07, 0.02, GOLD2);
  } else {
    // the monkey and the dog sit upright
    const dog = k === 10;
    egg(-0.2, 0.38, 0.4, 0.34, 0.3);
    egg(0.02, 0.7, 0.45, 0.25, 0.24, GOLD, 0, 1.1);
    for (const s of [-1, 1]) {
      egg(-0.08, 0.24, 0.34, 0.2, 0.11, GOLD2, s * 0.27);
      T(
        dog
          ? [
              [0.2, 0.75, s * 0.15],
              [0.34, 0.06, s * 0.15],
              [0.5, 0.05, s * 0.15],
            ]
          : [
              [0.14, 0.95, s * 0.24],
              [0.45, 0.62, s * 0.22],
              [0.5, 1.12, s * 0.14],
            ],
        [0.1, 0.08, 0.06],
      );
    }
    egg(0.24, 1.32, 0.23, 0.23, 0.21);
    if (dog) {
      egg(0.48, 1.25, 0.2, 0.11, 0.12);
      egg(0.66, 1.29, 0.05, 0.05, 0.06, '#6a5030');
      for (const s of [-1, 1]) egg(0.16, 1.25, 0.1, 0.24, 0.05, GOLD2, s * 0.24);
      curl(-0.62, 0.55, 0, -1.7, -0.9, 0.3, 0.12, 0.08, 0.03, GOLD2);
    } else {
      egg(0.42, 1.24, 0.12, 0.1, 0.13, GOLD2);
      for (const s of [-1, 1]) egg(0.2, 1.34, 0.05, 0.11, 0.09, GOLD2, s * 0.24);
      curl(-0.8, 0.55, 0, -0.2, -1.3, 0.34, 0.07, 0.07, 0.025, GOLD2);
    }
    eyes(0.43, 1.39, 0.1);
  }
}
/* the sprays: soft ribbons that rise from the rim and break into drops, one static mesh */
const hash = (n) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
function spray(B, x, g, z, a, high, seed) {
  const dx = Math.sin(a),
    dz = Math.cos(a),
    path = (q) => {
      const r = 8.9 - q * 5.6;
      return [x + dx * r, g + 0.6 + high * 4 * q * (1 - q) * (1 - 0.12 * q), z + dz * r];
    },
    WATER = '#eef7fa';
  // the solid heart of the jet, only on the way up
  for (let i = 0; i < 6; i++) {
    const q0 = i * 0.07,
      q1 = q0 + 0.07,
      p = path(q0),
      q = path(q1),
      w0 = 0.07 + i * 0.035,
      w1 = i === 5 ? 0.02 : w0 + 0.035;
    B.quad(
      'foam',
      [p[0] - dz * w0, p[1], p[2] + dx * w0],
      [p[0] + dz * w0, p[1], p[2] - dx * w0],
      [q[0] + dz * w1, q[1], q[2] - dx * w1],
      [q[0] - dz * w1, q[1], q[2] + dx * w1],
      [dx, 1, dz],
      WATER,
    );
  }
  // drops: thicker and closer near the jet, wider apart and smaller towards the end
  for (let i = 0; i < 130; i++) {
    const n = seed * 131 + i,
      q = 0.12 + 0.88 * hash(n) ** 1.15,
      p = path(q),
      wide = 0.08 + q * q * 1.2,
      px = p[0] + (hash(n + 0.1) - hash(n + 0.2)) * wide,
      py = p[1] + (hash(n + 0.3) - hash(n + 0.4)) * wide,
      pz = p[2] + (hash(n + 0.5) - hash(n + 0.6)) * wide,
      r = 0.11 * (1.15 - q * 0.75),
      t = hash(n + 0.7) * Math.PI,
      ux = Math.cos(t) * r,
      uz = Math.sin(t) * r,
      long = r * (1.6 + hash(n + 0.8) * 2);
    B.quad(
      'foam',
      [px, py - long, pz],
      [px + ux, py, pz + uz],
      [px, py + long, pz],
      [px - ux, py, pz - uz],
      [-uz, 0, ux],
      WATER,
    );
  }
}
/* the sun on the pillar: a ball of wavy golden rays pointing every way, with a pierced hoop round its middle */
function sun(B, x, y, z) {
  const N = 170,
    at = (d, r, side, off) => [
      x + d[0] * r + side[0] * off,
      y + d[1] * r + side[1] * off,
      z + d[2] * r + side[2] * off,
    ];
  // a dark heart, so that daylight does not show through between the rays
  const ball = Array.from({ length: 7 }, (_, i) => -Math.PI / 2 + (i * Math.PI) / 6);
  tube(
    B,
    ball.map((a) => [x, y + Math.sin(a) * 0.85, z]),
    ball.map((a) => Math.max(0.01, Math.cos(a) * 0.85)),
    [1, 0, 0],
    '#7d551c',
    10,
  );
  for (let i = 0; i < N; i++) {
    const h = 1 - (2 * i + 1) / N,
      a = i * 2.39996,
      w = Math.sqrt(1 - h * h),
      d = [Math.sin(a) * w, h, Math.cos(a) * w];
    if (h < -0.95 || Math.abs(h) < 0.1) continue; // the pillar, the hoop
    const l = Math.hypot(d[0], d[2]),
      turn = hash(i + 0.3) * 6.28,
      e = [d[2] / l, 0, -d[0] / l],
      f = [d[1] * e[2], d[2] * e[0] - d[0] * e[2], -d[1] * e[0]],
      side = [0, 1, 2].map((c) => e[c] * Math.cos(turn) + f[c] * Math.sin(turn)),
      long = 1.75 + hash(i) * 0.2;
    tube(
      B,
      [at(d, 0.75, side, 0), at(d, 1.05, side, 0.07), at(d, 1.42, side, -0.06), at(d, long, side, 0.06)],
      [0.075, 0.065, 0.05, 0.008],
      side,
      i % 3 ? GOLD : GOLD2,
      3,
    );
  }
  const n = 24,
    R0 = 1.65,
    [u0, v0, u1, , , v1] = uv(A.band);
  for (let k = 0; k < n; k++) {
    const p = (i, r, h) => [x + Math.sin((i * Math.PI * 2) / n) * r, y + h, z + Math.cos((i * Math.PI * 2) / n) * r],
      m = ((k + 0.5) * Math.PI * 2) / n,
      out = [Math.sin(m), 0, Math.cos(m)],
      a = u0 + ((u1 - u0) * (k % 6)) / 6,
      b = a + (u1 - u0) / 6;
    for (const s of [1, -1]) {
      const r = s > 0 ? R0 : R0 - 0.05;
      B.quad(
        'asSheet',
        p(k, r, -0.27),
        p(k + 1, r, -0.27),
        p(k + 1, r, 0.27),
        p(k, r, 0.27),
        out.map((c) => c * s),
        s > 0 ? '#fff' : '#a98a60',
        [a, v0, b, v0, b, v1, a, v1],
      );
      B.quad(
        'plain',
        p(k, R0 - 0.05, s * 0.27),
        p(k + 1, R0 - 0.05, s * 0.27),
        p(k + 1, R0, s * 0.27),
        p(k, R0, s * 0.27),
        [0, s, 0],
        GOLD,
      );
    }
  }
  // barbed points standing out from the hoop; the photo shows two, the other two are estimated
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const q = (r, w) => [x + dx * r + dz * w, y, z + dz * r + dx * w];
    // the shaft runs in to the heart and carries the hoop
    tube(B, [q(0.8, 0), q(1.9, 0), q(2.2, 0)], [0.04, 0.04, 0.006], [0, 1, 0], GOLD, 4);
    for (const r of [1.84, 1.98]) {
      const h = r < 1.9 ? 0.2 : 0.13,
        c = q(r, 0);
      B.box('plain', c[0], y - h, c[2], 0.05, h * 2, 0.05, GOLD);
      B.box('plain', c[0], y - 0.025, c[2], dx ? 0.05 : h * 2, 0.05, dx ? h * 2 : 0.05, GOLD);
    }
  }
}
function fountain(B, ground) {
  const [x, z] = FOUNTAIN;
  // the rim and the water lie on the ground, gentle slope and all, so the map's own water never comes over them
  const g = ground(x, z) + 0.14,
    on = (i, r, up) => {
      const px = x + Math.sin((i * Math.PI) / 12) * r,
        pz = z + Math.cos((i * Math.PI) / 12) * r;
      return [px, ground(px, pz) + 0.14 + up, pz];
    };
  const ring = (r0, r1, y0, y1, color) => {
    for (let k = 0; k < 24; k++) {
      const at = on,
        m = ((k + 0.5) * Math.PI) / 12,
        c = k % 2 ? color : '#bbb8b2';
      B.quad(
        'plain',
        at(k, r0, y0),
        at(k + 1, r0, y0),
        at(k + 1, r0, y1),
        at(k, r0, y1),
        [Math.sin(m), 0, Math.cos(m)],
        c,
      );
      B.quad('plain', at(k, r0, y1), at(k + 1, r0, y1), at(k + 1, r1, y1), at(k, r1, y1), [0, 1, 0], c);
      B.quad(
        'plain',
        at(k, r1, y0),
        at(k + 1, r1, y0),
        at(k + 1, r1, y1),
        at(k, r1, y1),
        [-Math.sin(m), 0, -Math.cos(m)],
        c,
      );
    }
  };
  ring(11.25, 10.2, -2, 0.32, MARBLE);
  ring(10.2, 9.5, -2, 0.7, '#d4d1ca');
  for (let k = 0; k < 24; k++)
    B.quad(
      'plain',
      [x, g + 0.46, z],
      on(k, 9.6, 0.45),
      on(k + 1, 9.6, 0.45),
      on(k + 1, 9.6, 0.45),
      [0, 1, 0],
      '#5f9ba6',
    );
  for (let k = 0; k < 12; k++) {
    const t = (k * Math.PI) / 6 + 0.26,
      dx = Math.sin(t),
      dz = Math.cos(t),
      px = x + dx * 8.9,
      pz = z + dz * 8.9,
      g = ground(px, pz) + 0.14;
    B.box('plain', px, g + 0.3, pz, 1.5, 0.6, 1.5, '#b5b1a8');
    B.box('plain', px, g + 0.9, pz, 1.2, 0.5, 1.2, '#cfccc4');
    B.box('plain', px, g + 1.4, pz, 1.7, 0.3, 1.7, '#d8d0bc');
    // they stand along the rim, so that from outside each shows its profile; heads turned a little out
    const fx = dz + dx * 0.25,
      fz = -dx + dz * 0.25,
      l = Math.hypot(fx, fz);
    animal(B, px, g + 1.7, pz, fx / l, fz / l, k);
    // sprays from between the animals, arching inwards, high and low by turns
    spray(B, x, ground(x, z) + 0.14, z, t + Math.PI / 12, k % 2 ? 4.6 : 6.2, k);
  }
  B.box('plain', x, g, z, 1.8, 1, 1.8, MARBLE);
  B.box('plain', x, g + 1, z, 0.75, 6.4, 0.75, '#e2d9c2');
  sun(B, x, g + 8.3, z);
}

function grounds(B, ground) {
  // the paved forecourt, laid on the ground in small squares
  const at = (x, z) => [x, ground(x, z) + 0.18, z];
  for (let x = -18; x < 18; x += 3)
    for (let z = 4.8; z < 27; z += 3.7)
      B.quad(
        'plain',
        at(x, z),
        at(x + 3, z),
        at(x + 3, z + 3.7),
        at(x, z + 3.7),
        [0, 1, 0],
        (Math.round(x / 3) + Math.round(z / 3.7)) % 2 ? '#a7a39c' : '#b1ada5',
      );
  if (YEAR >= 2008) {
    letters(B, ground, 19, 10, 'ҒЫЛЫМ ОРДАСЫ');
    B.box('plain', 27, ground(27, 10) - 0.5, 10, 17.4, 0.95, 0.8, GRANITE);
    for (let i = 0; i < 7; i++) {
      const x = 20 + i * 2.4,
        z = 7.5,
        g = ground(x, z);
      B.cyl('plain', x, g, z, 0.07, 8.5, '#c9ccc9', 5, 0.05);
      for (const s of [1, -1])
        B.quad(
          'plain',
          [x, g + 6.2, z],
          [x + 1, g + 6.2, z],
          [x + 1, g + 8.4, z],
          [x, g + 8.4, z],
          [0, 0, s],
          '#6fc0cf',
        );
    }
  }
  fountain(B, ground);
  // plain memorials in the gardens (their real look is not known)
  for (const [x, z] of [
    [87, -36],
    [83, -63],
    [-97.5, -56],
  ]) {
    const g = ground(x, z);
    B.box('plain', x, g - 0.5, z, 2.6, 0.9, 2.6, '#8d8985');
    B.box('plain', x, g + 0.4, z, 1.2, 1.9, 1.2, RED_GRANITE);
    B.box('plain', x, g + 2.3, z, 0.8, 0.9, 0.55, '#57534e');
    B.lathe(
      'plain',
      x,
      z,
      [
        [0.02, g + 3.2],
        [0.26, g + 3.4],
        [0.02, g + 3.75],
      ],
      8,
      '#57534e',
    );
  }
}

/* ---------- building it ---------- */
/* ground height at (x, z) of the front's frame, above the ground in front of the steps */
const rise = (x, z) => H(FX + x * COS + z * SIN, FZ - x * SIN + z * COS) - H(FX, FZ);
function frame(B) {
  const base = H(FX, FZ);
  B.at(FX, FZ, YAW);
  B.lift = () => base;
}
function build(B) {
  frame(B);
  front(B);
  south(B);
  for (const r of RANGES) range(B, r);
  grounds(B, rise);
}
/* from a long way off: the volumes, the arch, the columns */
function far(B) {
  frame(B);
  for (const [x0, x1, z0, z1, , top, lift, attic] of RANGES) {
    const y = lift ?? -3;
    slab(B, x0, x1, z0, z1, y, top - 1 - y, '#dcbd86');
    slab(B, x0 - 0.6, x1 + 0.6, z0 - 0.6, z1 + 0.6, top - 1, 1 + (attic || 0), WHITE);
    hip(B, x0, x1, z0, z1, top + (attic || 0) + 0.02, 2.2);
  }
  for (const [c, z, s, t] of [
    [0, 0, 1, T],
    [-1, -151.2, -1, TS],
  ]) {
    const inner = z - s * 36,
      [z0, z1] = s > 0 ? [inner, z - 1.7] : [z + 1.7, inner];
    slab(B, c - 15.1, c + 15.1, z0, z1, -3, t + 24.8, '#dcbd86');
    const m = s > 0 ? z - R : z; // the north middle stands back
    for (const e of [-1, 1]) {
      slab(
        B,
        c + e * 11 - 4.1,
        c + e * 11 + 4.1,
        Math.min(z, z - s * 2),
        Math.max(z, z - s * 2),
        -3,
        t + 24.8,
        '#dcbd86',
      );
      slab(
        B,
        c + e * 11 - 4.8,
        c + e * 11 + 4.8,
        Math.min(z + s * 0.7, z - s * 2),
        Math.max(z + s * 0.7, z - s * 2),
        t + 21.8,
        1.5,
        WHITE,
      );
    }
    slab(B, c - 6.9, c + 6.9, Math.min(m, m - s * 2), Math.max(m, m - s * 2), -3, t + 21.4, s > 0 ? '#dcbd86' : WHITE);
    const q = m + s * 0.1;
    archBand(B, c, q, s, t, 4.4, 6.6, 5.5, 7.8, t + 9, WHITE);
    face(B, 'plain', c - s * 4.4, q, c + s * 4.4, q, t, t + 11.5, s > 0 ? '#9c8258' : '#5d6e74');
    for (let i = 0; i < 8; i++) B.box('plain', c - 6.3 + i * 1.8, t + 19.4, m - s * 0.3, 0.5, 3.4, 0.5, WHITE);
    face(B, 'plain', c - s * 6.9, m - s * 1.6, c + s * 6.9, m - s * 1.6, t + 19.4, t + 22.8, '#7a6648');
    slab(B, c - 10.6, c + 10.6, Math.min(m, m - s * 9), Math.max(m, m - s * 9), t + 22.8, 4, WHITE);
  }
  B.cyl('plain', 0, T + 26.8, -2, 0.15, 7.5, '#dfe2df', 4);
  B.box('plain', 2, T + 32.4, -2, 3.8, 2, 0.1, '#1fa9bd');
}

/* what you bump into: outlines in the front's frame, moved to the model's own */
const own = ([x0, z0, x1, z1]) => [x0, z0 + MID, x1, z1 + MID];
const box = (x0, x1, z0, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
const [fx, fz] = FOUNTAIN;
const walls = [
  // the central block: two pylons, the middle set back, open at the niche
  [-15.35, 0, -6.9, 0],
  [6.9, 0, 15.35, 0],
  [-6.9, -R, -6.9, 0],
  [6.9, -R, 6.9, 0],
  [-6.9, -R, -4.7, -R],
  [4.7, -R, 6.9, -R],
  [-4.7, -2.3 - R, 4.7, -2.3 - R],
  [-4.8, -2.3 - R, -4.8, -R],
  [4.8, -2.3 - R, 4.8, -R],
  [-15.35, -36.4, -15.35, 0],
  [15.35, -36.4, 15.35, 0],
  // the south front
  ...box(-15.8, 13.9, -151.2, -115),
  ...RANGES.filter((r) => r[6] === undefined).flatMap(([x0, x1, z0, z1]) => box(x0, x1, z0, z1)),
  ...[-1, 1].flatMap((s) => box(s * 11 - 1.4, s * 11 + 1.4, 0.4, 2.6)),
  ...[-1, 1].flatMap((s) => box(s * 11.6 - 0.8, s * 11.6 + 0.8, 5.6, 7.2)),
  [18.6, 10, 35.6, 10],
  ...Array.from({ length: 24 }, (_, k) => {
    const p = (i) => [fx + Math.sin((i * Math.PI) / 12) * 11, fz + Math.cos((i * Math.PI) / 12) * 11];
    return [...p(k), ...p(k + 1)];
  }),
].map(own);
/* heights of floors count from the model's ground, which lies behind and above the front */
const floor = (x0, x1, z0, z1, h0, h1) => {
  const lift = (h) => h + H(FX, FZ) - H(FX - MID * SIN, FZ - MID * COS);
  return {
    x0,
    x1,
    z0: z0 + MID,
    z1: z1 + MID,
    get h0() {
      return lift(h0);
    },
    get h1() {
      return lift(h1);
    },
  };
};

const ids = [222, 223, 224, 225, 226, 227, 228, 235, 236].map((n) => `w1454393${n}`);
export default {
  id: 'academy-sciences',
  from: 1957,
  x: FX - MID * SIN,
  z: FZ - MID * COS,
  yaw: YAW,
  skins: Object.fromEntries(ids.map((k) => [k, null])),
  facades: { asStone: stone, asWing: wing, asSheet: sheet },
  floors: [floor(-6.9, 6.9, -2.2 - R, 0.05, T, T), floor(-9.6, 9.6, 0, 4.8, T, 0)],
  walls,
  build,
  far,
};
