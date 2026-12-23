/* Palace of the Republic (Dostyk 56), Abay Square and the Abay monument. The roof is the OpenStreetMap outline
   w53280121 (88.3 x 119.5 m); heights and the parts below it are measured from reference/palace-republic/palace-2022.jpg
   and abay-2017.jpg, so they are estimates. See docs/sights/palace-republic.md. The front faces west: local x runs
   south along it, z out towards the square and Abay Avenue.
   Estimated, no photo: the back, most of the two long sides, the roof top, and everything shown before 2010. */
import { lit, part } from '../city.js';
import { YEAR } from '../era.js';

const NEW = YEAR >= 2010, // rebuilt 2010-2011: mirror glass and a screen in place of fins and gold plates
  PADS = YEAR >= 2018, // the square repaved in grey, with fountains flush in the ground
  T = 3, // terrace
  RX = 44.15, // half the roof
  RZ = -119.5, // back edge of the roof
  TOP = 20.5,
  LIP = 14, // where the sloping face ends and the soffit starts
  IN = 3, // how far the face slopes inwards
  GX = 37, // half the glass box
  GZ = -13, // its front
  GB = -109.5, // its back
  EAVE = 13.7, // where the soffit meets the glass
  CANOPY = T + 2.65,
  DX = 46, // half the terrace
  DZ = -60, // how far the side decks go back
  S0 = 1.5, // steps: from the terrace edge
  S1 = 8, // to the square
  NS = 18,
  PIERS = [22.75, 27.25], // middles of the two piers of a pair
  PW = 2.7,
  PF = -7.5, // front of the piers
  MX = 0, // the monument is a model of its own, with its own middle and ground
  MZ = 0,
  MY = 0.05;
const STONE = '#e6e2da',
  WHITE = '#ece9e0',
  STEP = ['#dba587', '#d29a7c', '#e2b093', '#c98f73'],
  RISER = ['#c79c82', '#bf9279', '#cfa68b'],
  RAIL = '#b3937a',
  DARK = '#96796a',
  FRAME = '#2f5057',
  BRONZE = '#5b6358';
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- painted sheets ---------- */
/* top 330 px: the roof face, 8 columns of white blocks across; 340-396: soffit, lip to glass; 408-512: pier cladding */
const FACE = [2 / 512, 328 / 512],
  SOFFIT = [342 / 512, 394 / 512],
  CLAD = [410 / 512, 510 / 512];
function roofSheet(g, e, W) {
  const px = 330 / 6.6;
  part(g, NEW ? '#7d5c2a' : '#a87722', 70, 0, 0, W, 336);
  // five white ribs over dark gaps
  part(g, '#4a4238', 40, 0, 0, W, 2.12 * px);
  for (let i = 0; i < 5; i++) {
    const y = (0.1 + i * 0.42) * px;
    part(g, i ? '#dedad0' : '#f0ede4', 220, 0, y, W, 0.22 * px);
    e.fillStyle = `rgb(${70 - i * 6},${98 - i * 8},${150 - i * 10})`;
    if (NEW) e.fillRect(0, y, W, 0.22 * px);
  }
  // eleven rows of slats with a white block in every column
  for (let r = 0; r < 11; r++) {
    const y = (2.2 + r * 0.385) * px,
      h = 0.385 * px;
    part(g, NEW ? '#b48a44' : '#dca63c', 150, 0, y, W, h * 0.55);
    part(g, NEW ? '#6b4e26' : '#8a601c', 40, 0, y + h * 0.62, W, h * 0.38);
    for (let c = 0; c < 8; c++) {
      const x = c * 64 + 20;
      part(g, '#4a3820', 60, x - 2, y, 29, h);
      part(g, '#fffaf0', 230, x, y + 1, 25, h * 0.66);
      if (NEW) {
        e.fillStyle = `rgb(${50 - r * 2},${74 - r * 2},${120 - r * 2})`;
        e.fillRect(x, y + 1, 25, h * 0.6);
      }
    }
  }
  part(g, '#e4e0d6', 220, 0, 322, W, 14);
  // soffit: pale metal strips, brighter at night next to the glass
  part(g, '#c9ccce', 128, 0, 337, W, 66);
  for (let x = 0; x < W; x += 32) part(g, 'rgba(70,70,70,.25)', 100, x, 337, 1.5, 66);
  if (NEW) {
    const q = e.createLinearGradient(0, 340, 0, 398);
    q.addColorStop(0, '#0c1524');
    q.addColorStop(1, '#3f6f90');
    e.fillStyle = q;
    e.fillRect(0, 337, W, 66);
  }
  // white cladding in low courses
  part(g, STONE, 150, 0, 404, W, 108);
  for (let y = 410; y < 512; y += 5.6) part(g, 'rgba(110,105,95,.38)', 100, 0, y, W, 0.9);
  for (let x = 0; x < W; x += 64) part(g, 'rgba(110,105,95,.3)', 100, x, 404, 1, 108);
  const q = e.createLinearGradient(0, 404, 0, 512);
  q.addColorStop(0, NEW ? '#40536a' : '#2c2820');
  q.addColorStop(1, '#141618');
  e.fillStyle = q;
  e.fillRect(0, 404, W, 108);
}
/* left 384 px: the whole middle wall between the piers; right 128 px: four bays of plain glass.
   Both run from the terrace to the soffit; the bars are real, see bars() */
const WALLH = EAVE - T,
  MID = 0.75;
function glassSheet(g, e, W, H, mask) {
  const m = H / WALLH,
    q = g.createLinearGradient(0, 0, 0, H);
  if (NEW) {
    q.addColorStop(0, '#74bcc6');
    q.addColorStop(0.35, '#b4ecef');
    q.addColorStop(0.62, '#a0dfe4');
    q.addColorStop(0.74, '#569ba1');
    q.addColorStop(1, '#336a70');
  } else {
    q.addColorStop(0, '#39423f');
    q.addColorStop(0.4, '#66746f');
    q.addColorStop(1, '#2d3532');
  }
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  const r = seeded(41);
  // soft clouds and the dark treetops of the square mirrored low down
  for (let i = 0; i < 46; i++) {
    const x = r() * W,
      y = (0.12 + r() * 0.4) * H,
      a = 20 + r() * 46,
      c = g.createRadialGradient(x, y, 0, x, y, a);
    c.addColorStop(0, 'rgba(235,248,248,.16)');
    c.addColorStop(1, 'rgba(235,248,248,0)');
    g.fillStyle = c;
    g.fillRect(x - a, y - a, a * 2, a * 2);
  }
  g.fillStyle = 'rgba(22,50,50,.5)';
  for (let x = 0; x < W; x += 6) {
    const h = (0.7 + 0.8 * Math.abs(Math.sin(x * 0.021) * Math.sin(x * 0.057 + 1)) + r() * 0.35) * m;
    g.fillRect(x, H - 2.6 * m - h, 6, h);
  }
  part(g, NEW ? '#1d3a40' : '#242b29', 128, 0, 0, W, 1 * m);
  part(g, '#1b2e31', 60, 0, H - 2.6 * m, W, 2.6 * m);
  if (mask) mask();
  // night: the foyer behind the doors; above it the screen in the middle wall, warm rooms elsewhere
  const f = e.createLinearGradient(0, H - 2.6 * m, 0, H);
  f.addColorStop(0, '#d8b070');
  f.addColorStop(1, '#6b4a28');
  e.fillStyle = f;
  e.fillRect(0, H - 2.6 * m, W, 2.6 * m);
  if (NEW) {
    e.fillStyle = '#2b62a8';
    e.fillRect(0, m, W * MID, H - 3.7 * m);
    for (let i = 0; i < 60; i++) {
      const x = r() * W * MID,
        y = (0.1 + r() * 0.62) * H,
        a = 14 + r() * 50,
        c = e.createRadialGradient(x, y, 0, x, y, a),
        k = ['205,235,255', '90,190,240', '40,80,190', '150,130,230'][(r() * 4) | 0];
      c.addColorStop(0, `rgba(${k},.75)`);
      c.addColorStop(1, `rgba(${k},0)`);
      e.fillStyle = c;
      e.fillRect(Math.max(0, x - a), Math.max(m, y - a), Math.min(a * 2, W * MID - x + a), a * 2);
    }
    e.fillStyle = '#000';
    e.fillRect(0, H - 2.7 * m, W, 0.15 * m);
    e.fillRect(0, 0, W, m);
    e.fillRect(W * MID, 0, W, H - 2.7 * m);
    e.fillStyle = '#1c3038';
    e.fillRect(W * MID, m, W, H - 3.8 * m);
  } else for (let i = 0; i < 22; i++) lit(e, (i * W) / 22 + 2, 1.5 * m, W / 22 - 4, 6 * m, 0.6);
}

/* ---------- shapes ---------- */
/* a flat wall between two points on the ground, split so that a sheet does not shear */
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function sheet(B, mat, a, b, c, d, n, uv, k = 1, color = '#fff') {
  const [u0, u1, v0, v1] = uv; // v from the top of the sheet: v0 at the upper edge d-c, v1 at the lower edge a-b
  for (let i = 0; i < k; i++) {
    const s = i / k,
      t = (i + 1) / k,
      p = u0 + (u1 - u0) * s,
      q = u0 + (u1 - u0) * t;
    B.quad(mat, mix(a, b, s), mix(a, b, t), mix(d, c, t), mix(d, c, s), n, color, [
      p,
      1 - v1,
      q,
      1 - v1,
      q,
      1 - v0,
      p,
      1 - v0,
    ]);
  }
}
/* the four sides of a rectangle: [from, to, outward normal, inset direction] */
const ring = (x, z0, z1) => [
  [
    [-x, z1],
    [x, z1],
    [0, 0, 1],
  ],
  [
    [x, z1],
    [x, z0],
    [1, 0, 0],
  ],
  [
    [x, z0],
    [-x, z0],
    [0, 0, -1],
  ],
  [
    [-x, z0],
    [-x, z1],
    [-1, 0, 0],
  ],
];
/* a band round the building from rectangle P at height y0 up to rectangle Q at height y1 */
function band(B, mat, P, y0, Q, y1, up, uv, seg, color) {
  const p = ring(...P),
    q = ring(...Q);
  for (let i = 0; i < 4; i++) {
    const [a, b, n] = p[i],
      [d, c] = q[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      cols = i % 2 ? 78 : 58;
    sheet(
      B,
      mat,
      [a[0], y0, a[1]],
      [b[0], y0, b[1]],
      [c[0], y1, c[1]],
      [d[0], y1, d[1]],
      [n[0], up, n[2]],
      uv ? [0, cols / 8, ...uv] : [0, l / 4, 1, 0],
      seg ? (i % 2 ? 20 : 15) : 1,
      color,
    );
  }
}
const inset = (d) => [RX - d, RZ + d, -d];

function roof(B, near) {
  band(B, 'prRoof', inset(IN), LIP, inset(0.05), TOP - 0.25, -0.4, FACE, true);
  // the ribs stand proud of the face
  if (near)
    for (let i = 0; i < 5; i++) {
      const at = (y) => (IN * (TOP - y)) / (TOP - LIP),
        y = TOP - 0.25 - ((0.1 + i * 0.42) * (TOP - 0.25 - LIP)) / 6.56, // over the painted ones
        o = 0.2;
      band(B, 'prRoof', inset(at(y - 0.2) - o), y - 0.2, inset(at(y) - o), y, -0.2, [7 / 512, 15 / 512], false);
      band(B, 'plain', inset(at(y) - o), y, inset(at(y) + 0.1), y, 1, null, false, WHITE);
      band(B, 'plain', inset(at(y - 0.2) + 0.1), y - 0.2, inset(at(y - 0.2) - o), y - 0.2, -1, null, false, '#8d8a82');
    }
  // rim, parapet and the flat top a little below it
  band(B, 'plain', inset(-0.05), TOP - 0.25, inset(-0.05), TOP, 0, null, false, WHITE);
  band(B, 'plain', inset(0.1), TOP - 0.25, inset(-0.05), TOP - 0.25, -1, null, false, WHITE);
  band(B, 'plain', inset(-0.05), TOP, inset(0.6), TOP, 1, null, false, WHITE);
  const p = ring(...inset(0.6));
  for (const [a, b, n] of p)
    B.quad(
      'plain',
      [a[0], TOP - 0.9, a[1]],
      [b[0], TOP - 0.9, b[1]],
      [b[0], TOP, b[1]],
      [a[0], TOP, a[1]],
      [-n[0], 0, -n[2]],
      '#b9bbbd',
    );
  B.flat('plain', -RX + 0.6, RZ + 0.6, RX - 0.6, -0.6, TOP - 0.9, '#979daa');
  // soffit, sinking a little towards the glass
  band(B, 'prRoof', [GX, GB, GZ], EAVE, inset(IN), LIP, -1, [...SOFFIT], true);
}
/* the glass box: front and the first bays of the sides glazed, stone further back (estimated) */
const SIDE = GZ - 28;
function box(B) {
  const mid = PIERS[0] - PW / 2,
    g = (x0, z0, x1, z1, n, u) =>
      sheet(B, 'prGlass', [x0, T, z0], [x1, T, z1], [x1, EAVE + 0.02, z1], [x0, EAVE + 0.02, z0], n, [...u, 0, 1]);
  g(-mid, GZ, mid, GZ, [0, 0, 1], [0.002, MID - 0.004]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const a = mid + ((GX - mid) * i) / 2;
      g(s * a, GZ, s * (a + (GX - mid) / 2), GZ, [0, 0, 1], [MID + 0.004, 0.998]);
    }
    for (let i = 0; i < 4; i++) g(s * GX, GZ - i * 7, s * GX, GZ - i * 7 - 7, [s, 0, 0], [MID + 0.004, 0.998]);
    sheet(
      B,
      'prRoof',
      [s * GX, T, SIDE],
      [s * GX, T, GB],
      [s * GX, EAVE, GB],
      [s * GX, EAVE, SIDE],
      [s, 0, 0],
      [0, 8, ...CLAD],
      8,
    );
  }
  sheet(B, 'prRoof', [-GX, T, GB], [GX, T, GB], [GX, EAVE, GB], [-GX, EAVE, GB], [0, 0, -1], [0, 8, ...CLAD], 8);
}
/* window bars, the white canopy line, doors */
function bars(B) {
  const rows = [1.05, 1.45, 4, 4.8, 7.4].map((y) => EAVE - y),
    mid = PIERS[0] - PW / 2,
    z = GZ + 0.06;
  for (const y of rows) {
    B.box('plain', 0, y, z, GX * 2 + 0.2, 0.07, 0.12, FRAME);
    for (const s of [-1, 1]) B.box('plain', s * (GX + 0.06), y, (GZ + SIDE) / 2, 0.12, 0.07, GZ - SIDE, FRAME);
  }
  const up = (x) => {
    B.box('plain', x, CANOPY, z, 0.07, EAVE - CANOPY, 0.12, FRAME);
    if (!NEW) B.box('plain', x, CANOPY + 0.1, GZ + 0.55, 0.12, EAVE - CANOPY - 1.3, 0.9, WHITE); // sun-shading fins
  };
  for (let i = 0; i <= 22; i++) up(-mid + (i * mid * 2) / 22);
  for (const s of [-1, 1]) for (let i = 1; i <= 8; i++) up(s * (mid + ((GX - mid) * i) / 8));
  for (const s of [-1, 1])
    for (let i = 1; i <= 15; i++)
      B.box('plain', s * (GX + 0.06), CANOPY, GZ - (i * 28) / 15, 0.12, EAVE - CANOPY, 0.07, FRAME);
  B.box('plain', 0, CANOPY, GZ + 0.35, GX * 2 + 1, 0.16, 1, WHITE);
  for (const s of [-1, 1]) B.box('plain', s * (GX + 0.3), CANOPY, (GZ + SIDE) / 2, 0.6, 0.16, GZ - SIDE, WHITE);
  // ground floor: posts between the panes, six white double doors
  for (let i = 0; i <= 14; i++) B.box('plain', -mid + (i * mid * 2) / 14, T, z, 0.09, CANOPY - T, 0.14, '#7d9a98');
  for (const s of [-1, 1])
    for (let i = 1; i < 5; i++) B.box('plain', s * (mid + (i * 16) / 5), T, z, 0.09, CANOPY - T, 0.14, '#7d9a98');
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 5.7,
      f = (dx, y, w, h) => B.box('plain', x + dx, T + y, z + 0.1, w, h, 0.16, '#f4f4f0');
    f(0, 2.2, 2.3, 0.16);
    for (const s of [-1, 1]) {
      f(s * 1.08, 0, 0.14, 2.2);
      f(s * 0.09, 0, 0.12, 2.2);
      f(s * 0.58, 0, 0.9, 0.14);
      B.box('plain', x + s * 0.24, T + 0.85, z + 0.22, 0.05, 0.6, 0.06, '#8a9294');
    }
  }
}
function pier(B, x, near) {
  const top = 13.4,
    cap = 1.15,
    y1 = top - cap,
    h = PW / 2,
    b = GZ + 0.02,
    fl = 0.75; // how far the head flares
  const side = (p, q, n, k) =>
    sheet(B, 'prRoof', [p[0], T, p[1]], [q[0], T, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], n, [
      0.01,
      0.01 + k / 5,
      ...CLAD,
    ]);
  side([x - h, PF], [x + h, PF], [0, 0, 1], PW / 2);
  for (const s of [-1, 1]) side([x + s * h, PF], [x + s * h, b], [s, 0, 0], 2.7);
  // the head: sloping out to a thin slab
  const lo = [x - h, x + h, PF],
    hi = [x - h - fl, x + h + fl, PF + fl],
    y2 = top - 0.18;
  B.quad(
    'plain',
    [lo[0], y1, lo[2]],
    [lo[1], y1, lo[2]],
    [hi[1], y2, hi[2]],
    [hi[0], y2, hi[2]],
    [0, -0.5, 1],
    '#d6d2c8',
  );
  for (const [a, c, s] of [
    [lo[0], hi[0], -1],
    [lo[1], hi[1], 1],
  ])
    B.quad('plain', [a, y1, lo[2]], [a, y1, b], [c, y2, b], [c, y2, hi[2]], [s, -0.5, 0], '#cbc7bd');
  B.box('plain', x, y2, (hi[2] + b) / 2, hi[1] - hi[0], 0.18, hi[2] - b, WHITE);
  if (!near) return;
  // a shallow groove down the front
  B.box('plain', x + (x > 0 ? 1 : -1) * 0.95, T, PF, 0.05, y1 - T, 0.03, '#b9b5ab');
}
function pair(B, s, near) {
  for (const p of PIERS) pier(B, s * p, near);
  const m = (s * (PIERS[0] + PIERS[1])) / 2,
    w = PIERS[1] - PIERS[0] - PW;
  // between the piers: a dark slot crossed by white blocks
  B.box('plain', m, T, -11.8, w, 10.6, 2.2, '#22262a');
  if (near) for (const y of [2.5, 5.7, 8.6]) B.box('plain', m, T + y, -10.6, w, 0.75, 1.8, '#dcd8ce');
  // the thin shadow line between the heads and the soffit
  B.box('plain', m, 13.36, (GZ + PF) / 2 - 0.2, 7.6, 0.6, PF - GZ - 0.4, '#1b2528');
}

/* ---------- terrace and steps ---------- */
const TIERS = [0, 1, 2].map((k) => ({
  a: 26.6 + k * 1.1, // from the middle flight
  b: 39.6 + k * 1.2, // to the outer one
  z0: S0 + (k * (S1 - S0)) / 3,
  z1: S0 + ((k + 1) * (S1 - S0)) / 3,
  y: T - 0.5 - k,
}));
function rail(B, x0, z0, x1, z1) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.max(1, Math.round(l / 1.7)),
    e = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  B.box('plain', (x0 + x1) / 2, T + 0.42, (z0 + z1) / 2, e ? l + 0.4 : 0.5, 0.24, e ? 0.5 : l + 0.4, RAIL);
  for (let i = 0; i <= n; i++)
    B.box('plain', x0 + ((x1 - x0) * i) / n, T, z0 + ((z1 - z0) * i) / n, 0.42, 0.42, 0.42, RAIL);
}
function terrace(B, near) {
  // the base under the building goes down to the lower ground behind
  B.box('conc', 0, -7, (GZ + GB) / 2, GX * 2 + 1.2, T + 6.98, GZ - GB + 1.2, '#e2cdb9');
  B.box('conc', 0, -4, (S0 - 20) / 2, DX * 2, T + 4, S0 + 20, '#ecd2bd');
  B.flat('pave', -DX, -20, DX, S0, T + 0.01, '#c9b8a6');
  for (const s of [-1, 1]) {
    // side decks; under the north one an open gallery on round columns (seen in 2012; which end is estimated)
    const x = (s * (GX + 0.6 + DX)) / 2,
      w = DX - GX - 0.6,
      z = (DZ - 20) / 2,
      l = -20 - DZ;
    if (s > 0) B.box('conc', x, -5, z, w, T + 5, l, '#ecd2bd');
    else {
      B.box('conc', x, T - 0.7, z, w, 0.7, l, '#c3b19c');
      B.box('plain', -GX - 1.2, -6, z, 0.4, T + 5.3, l, '#4a4540');
      for (let q = DZ + 1; q < -20; q += 6.4) B.cyl('plain', -DX + 0.8, -6, q, 0.42, T + 5.35, '#cbb9a4', 10);
    }
    B.flat('pave', Math.min(s * (GX + 0.6), s * DX), DZ, Math.max(s * (GX + 0.6), s * DX), -20, T + 0.01, '#c9b8a6');
    if (!near) continue;
    rail(B, s * (DX - 0.3), DZ + 0.3, s * (DX - 0.3), 1);
    rail(B, s * (GX + 1), DZ + 0.3, s * (DX - 0.3), DZ + 0.3);
    rail(B, s * 26.9, 1.1, s * 39.3, 1.1);
  }
  const r = seeded(7),
    d = (S1 - S0) / NS;
  for (let i = 0; i < NS; i++) {
    const y = T * (1 - (i + 1) / NS),
      y1 = y + T / NS,
      z = S0 + d * i,
      k = Math.min(2, Math.floor((i * 3) / NS)),
      t = TIERS[k];
    for (const [a, b] of [
      [-DX, -t.b],
      [-t.a, t.a],
      [t.b, DX],
    ]) {
      const n = near ? Math.max(1, Math.round((b - a) / 7)) : 1;
      for (let j = 0; j < n; j++) {
        const p = a + ((b - a) * j) / n,
          q = a + ((b - a) * (j + 1)) / n,
          c = STEP[(r() * 4) | 0];
        B.quad(
          'plain',
          [p, y - (i === NS - 1 ? 1.5 : 0), z],
          [q, y - (i === NS - 1 ? 1.5 : 0), z],
          [q, y1, z],
          [p, y1, z],
          [0, 0, 1],
          RISER[(r() * 3) | 0],
        );
        B.quad('conc', [p, y, z + d], [q, y, z + d], [q, y, z], [p, y, z], [0, 1, 0], c);
      }
    }
  }
  for (const s of [-1, 1]) {
    B.quad('conc', [s * DX, -2, S0], [s * DX, -2, S1], [s * DX, 0, S1], [s * DX, T, S0], [s, 0, 0], '#ecd2bd');
    // stepped stone tiers between the flights, darker blocks at both ends of each
    for (const { a, b, z0, z1, y } of TIERS) {
      const m = (s * (a + b)) / 2;
      B.box('plain', m, -2, (z0 + z1) / 2, b - a, y + 2, z1 - z0, '#b39a88');
      if (near) for (const x of [a + 2.4, b - 2.4]) B.box('plain', s * x, y, z1 - 0.65, 4.8, 0.5, 1.2, DARK);
    }
  }
}

/* ---------- the square ---------- */
/* its edges, from the map: [distance in front of the palace, north edge, south edge], clear of the lawns */
const EDGE = [
  [S1 - 0.1, -46.5, 49],
  [15.4, -45.8, 49],
  [15.6, -45.8, 37.6],
  [18, -45.3, 37.6],
  [27, -41.7, 37.2],
  [38, -43.7, 36.8],
  [50.5, -41, 36.4],
  [60.5, -41.9, 36.2],
  [67, -38.3, 36.2],
  [72, -30, 36],
  [81, -21.7, 25.2],
  [88, -18.2, 15.5],
  [90, -18.2, 12.7],
  [111, -18.2, 12.7],
];
const edge = (z) => {
  let i = 1;
  while (i < EDGE.length - 1 && EDGE[i][0] < z) i++;
  const [a, b] = [EDGE[i - 1], EDGE[i]],
    t = (z - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
function square(B, ground) {
  const P = (x, z, h) => [x, ground(x, z) + 0.14 + h, z],
    s = 4;
  const lay = (mat, a, b, c, d, h, color) =>
    B.quad(mat, P(...a, h), P(...b, h), P(...c, h), P(...d, h), [0, 1, 0], color, [
      a[0] / s,
      a[1] / s,
      b[0] / s,
      b[1] / s,
      c[0] / s,
      c[1] / s,
      d[0] / s,
      d[1] / s,
    ]);
  const zs = [...new Set([...EDGE.map((q) => q[0]), ...Array.from({ length: 26 }, (_, i) => 12 + i * 4)])].sort(
    (a, b) => a - b,
  );
  if (!PADS) {
    for (let i = 0; i + 1 < zs.length; i++) {
      const [z0, z1] = [zs[i], zs[i + 1]],
        [a0, b0] = edge(z0),
        [a1, b1] = edge(z1),
        n = 20,
        x = (a, b, t) => a + ((b - a) * t) / n;
      for (let k = 0; k < n; k++)
        lay(
          'pave',
          [x(a1, b1, k), z1],
          [x(a1, b1, k + 1), z1],
          [x(a0, b0, k + 1), z0],
          [x(a0, b0, k), z0],
          0.05,
          '#b3a098',
        );
    }
    return;
  }
  /* grey slabs in long rows that run from the viewer to the doors. The shared paving sheet has 16 rows with a brown
     one in every 8, so it is turned a quarter and laid in strips of the 7 grey rows between two brown ones */
  const ROW = 0.62,
    LANE = ROW * 7;
  const slabs = (zs, sides, h, color) => {
    for (let i = 0; i + 1 < zs.length; i++) {
      const [z0, z1] = [zs[i], zs[i + 1]],
        [a0, b0] = sides(z0),
        [a1, b1] = sides(z1);
      for (let k = Math.floor(Math.min(a0, a1) / LANE); k * LANE < Math.max(b0, b1); k++) {
        const cut = (x, a, b) => Math.min(b, Math.max(a, x)),
          l = k * LANE,
          q = [
            [cut(l, a1, b1), z1],
            [cut(l + LANE, a1, b1), z1],
            [cut(l + LANE, a0, b0), z0],
            [cut(l, a0, b0), z0],
          ];
        if (q[1][0] - q[0][0] + q[2][0] - q[3][0] < 0.01) continue;
        const o = q[1][0] - q[0][0] < 0.01 ? [q[2], q[3], q[0], q[1]] : q; // cut to a corner: start on the long side
        const v = k & 1 ? 0.498 : -0.002,
          u = ((k * 5) % 8) / 8 + 1 / 16;
        B.quad(
          'pave',
          ...o.map(([x, z]) => P(x, z, h)),
          [0, 1, 0],
          color,
          o.flatMap(([x, z]) => [z / (ROW * 1.5 * 8) + u, v + ((x - l) / LANE) * 0.4415]),
        );
      }
    }
  };
  slabs(zs, edge, 0.05, '#a9b3c6');
  // fountains flush with the paving, dry: a square one in the middle, a long one with a round end on either side
  const DK = '#646a76',
    steps = (a, b, d) => {
      const n = Math.ceil((b - a) / d);
      return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    };
  slabs(steps(32.7, 49.7, 4), () => [-9.95, 6.05], 0.1, DK);
  for (const { c, arm } of SIDES) {
    const half = (z) => Math.sqrt(Math.max(0, 4.9 * 4.9 - (z - c[1]) ** 2));
    slabs(steps(c[1] - 4.9, 26, 0.8), (z) => [c[0] - half(z), c[0] + half(z)], 0.1, DK);
    for (let i = 0; i + 1 < arm.length; i++) {
      const [p, q] = [arm[i], arm[i + 1]];
      slabs(
        steps(p[1], q[1], 4),
        (z) => {
          const [x, , w] = mix(p, q, (z - p[1]) / (q[1] - p[1]));
          return [x - w, x + w];
        },
        0.1,
        DK,
      );
    }
  }
  // nozzles
  const dot = (x, z) => {
    const y = ground(x, z) + 0.255;
    B.quad(
      'plain',
      [x - 0.08, y, z + 0.08],
      [x + 0.08, y, z + 0.08],
      [x + 0.08, y, z - 0.08],
      [x - 0.08, y, z - 0.08],
      [0, 1, 0],
      '#90959a',
    );
  };
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) dot(-8.35 + i * 3.2, 34.2 + j * 3.5);
  for (const f of SIDES) for (let z = 28; z < 48; z += 3) dot(f.arm[0][0], z);
}
/* [x, z, half width] along the two long fountains, and the middle of the round end; from OpenStreetMap */
const SIDES = [
  {
    c: [-33.9, 22.2],
    arm: [
      [-34.2, 26, 3.2],
      [-34.2, 48, 3.2],
      [-33.9, 53, 2],
      [-32.9, 58.5, 2],
      [-30.6, 63.5, 2],
      [-27.6, 67.4, 1.9],
      [-24, 70.5, 1.7],
    ],
  },
  {
    c: [28.9, 23.3],
    arm: [
      [28.4, 26, 3.4],
      [28.4, 48, 3.4],
      [28.6, 53, 2],
      [27.6, 58.5, 2],
      [25, 63.8, 2],
      [21.4, 68, 1.9],
      [16.7, 71, 1.7],
    ],
  },
];

/* a conifer: ragged tiers, like the firs beside the monument */
function fir(B, x, z, g, h) {
  B.cyl('plain', x, g - 0.3, z, 0.22, 1.8, '#4a3a2c', 6);
  for (let k = 0; k < 9; k++) {
    const y = g + 0.9 + (h * k) / 9.6,
      r = h * 0.21 * (1 - k / 9.6) + 0.15;
    B.lathe(
      'plain',
      x + Math.sin(k * 2.4 + x) * 0.14,
      z + Math.cos(k * 2.4 + x) * 0.14,
      [
        [r * 0.35, y - 0.1],
        [r, y - 0.35],
        [r * 0.62, y + h * 0.07],
        [0.04, y + h * 0.2],
      ],
      10,
      '#3c5648',
      (i, q) => ['#2f4a3c', '#42604f', '#52705e'][(i * 2 + q + k) % 3],
    );
  }
}

/* ---------- the monument ---------- */
/* a smooth skin through rings of points, front side out */
function skin(B, rows, color, flip = 1, mat = 'plain') {
  const [X, Z, c, s] = B.tf,
    b = B.buf(mat, X, Z),
    n = rows.length,
    m = rows[0].length,
    o = b.p.length / 3,
    t = '#' + color.slice(1),
    k = [1, 3, 5].map((i) => Math.pow(parseInt(t.slice(i, i + 2), 16) / 255, 2.2));
  for (let j = 0; j < n; j++)
    for (let i = 0; i < m; i++) {
      const p = rows[j][i],
        closed = Math.hypot(...mix(rows[j][0], rows[j][m - 1], 0.5).map((v, q) => v - rows[j][0][q])) < 1e-6,
        l = i ? rows[j][i - 1] : closed ? rows[j][m - 2] : p,
        r = i < m - 1 ? rows[j][i + 1] : closed ? rows[j][1] : p,
        d = rows[Math.max(0, j - 1)][i],
        u = rows[Math.min(n - 1, j + 1)][i],
        e = r.map((v, q) => v - l[q]),
        f = u.map((v, q) => v - d[q]);
      let N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const L = (Math.hypot(...N) || 1) * flip;
      N = N.map((v) => v / L);
      b.p.push(X + p[0] * c + p[2] * s, p[1], Z - p[0] * s + p[2] * c);
      b.n.push(N[0] * c + N[2] * s, N[1], -N[0] * s + N[2] * c);
      b.u.push(i / m, j / n);
      b.c.push(...k);
    }
  for (let j = 0; j + 1 < n; j++)
    for (let i = 0; i + 1 < m; i++) {
      const a = o + j * m + i;
      flip > 0
        ? b.i.push(a, a + 1, a + m + 1, a, a + m + 1, a + m)
        : b.i.push(a, a + m + 1, a + 1, a, a + m, a + m + 1);
    }
}
/* ellipses [x, y, z, half width, half depth], from a0 to a1 (0 = front), with folds */
const oval = (list, seg, a0 = 0, a1 = Math.PI * 2, fold = 0) =>
  list.map(([x, y, z, w, d, open]) =>
    Array.from({ length: seg + 1 }, (_, i) => {
      const p = a0 + (open || 0),
        a = p + ((a1 - (open || 0) - p) * i) / seg,
        k = 1 + (fold ? Math.sin(a * 11) * fold * Math.max(0, 1 - (y - 1) / 3.6) : 0);
      return [x + Math.sin(a) * w * k, y, z + Math.cos(a) * d * k];
    }),
  );
/* a sleeve along points [x, y, z, radius] */
function tube(B, pts, color, seg = 10) {
  skin(
    B,
    pts.map(([x, y, z, r], i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)];
      let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(...d);
      d = d.map((v) => v / l);
      // two directions across it
      const q = Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
      let u = [q[1] * d[2] - q[2] * d[1], q[2] * d[0] - q[0] * d[2], q[0] * d[1] - q[1] * d[0]];
      const m = Math.hypot(...u);
      u = u.map((v) => v / m);
      const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      return Array.from({ length: seg + 1 }, (_, k) => {
        const t = (k / seg) * Math.PI * 2;
        return [0, 1, 2].map((e) => [x, y, z][e] + (u[e] * Math.cos(t) + v[e] * Math.sin(t)) * r);
      });
    }),
    color,
  );
}
/* a plain standing figure in a long open coat, a book held to the chest: no portrait */
function figure(B, near) {
  const y0 = MY + 7.85,
    at = (l) => l.map((q) => [q[0] + MX, q[1] + y0, q[2] + MZ + 1, ...q.slice(3)]),
    COAT = BRONZE,
    BODY = '#686e60',
    SKIN = '#6c7467';
  B.box('plain', MX, y0 - 0.2, MZ + 0.95, 2.9, 0.2, 2.9, '#33382f');
  const seg = near ? 26 : 8;
  if (near) {
    for (const s of [-1, 1]) {
      skin(
        B,
        oval(
          at([
            [s * 0.44, 0, 0.12, 0.4, 0.5],
            [s * 0.43, 0.35, 0.02, 0.36, 0.44],
            [s * 0.4, 1.5, 0, 0.35, 0.4],
            [s * 0.34, 3.4, 0, 0.42, 0.5],
          ]),
          12,
        ),
        BODY,
      );
      skin(
        B,
        oval(
          at([
            [s * 0.48, 0, 0.42, 0.27, 0.6],
            [s * 0.48, 0.16, 0.4, 0.26, 0.56],
            [s * 0.48, 0.3, 0.25, 0.12, 0.3],
          ]),
          10,
        ),
        COAT,
      );
    }
    skin(
      B,
      oval(
        at([
          [0, 2.95, 0.04, 0.8, 0.62],
          [0, 3.5, 0.06, 0.8, 0.64],
          [0, 4.4, 0.06, 0.84, 0.62],
          [0, 5, 0, 0.72, 0.5],
          [0, 5.25, -0.02, 0.36, 0.33],
        ]),
        18,
      ),
      BODY,
    );
    const coat = [
      [0, 0.95, -0.08, 1.12, 0.82, 0.12],
      [0, 1.7, -0.08, 1.08, 0.8, 0.08],
      [0, 2.7, -0.06, 1.02, 0.76, 0.02],
      [0, 3.6, -0.04, 1.01, 0.74, -0.04],
      [0, 4.4, -0.03, 1.06, 0.72, -0.06],
      [0, 4.85, -0.04, 1.02, 0.64, -0.08],
      [0, 5.12, -0.06, 0.76, 0.5, -0.1],
      [0, 5.32, -0.08, 0.34, 0.34, -0.1],
    ];
    const f = (d) =>
      oval(at(coat.map(([x, y, z, w, q, o]) => [x, y, z, w - d, q - d, o])), seg, 0.55, Math.PI * 2 - 0.55, 0.045);
    const a = f(0),
      b = f(0.09);
    skin(B, a, COAT);
    skin(B, b, '#50564c', -1);
    // the edges of the open front and the hem
    skin(
      B,
      a.map((r, j) => [b[j][0], r[0]]),
      COAT,
    );
    skin(
      B,
      a.map((r, j) => [r[seg], b[j][seg]]),
      COAT,
    );
    skin(B, [b[0], a[0]], COAT);
  } else
    skin(
      B,
      oval(
        at([
          [0, 0, 0, 0.95, 0.7],
          [0, 3.4, 0, 1.05, 0.75],
          [0, 4.85, 0, 1.02, 0.64],
          [0, 5.3, 0, 0.34, 0.34],
        ]),
        seg,
      ),
      COAT,
    );
  // arms: the right one hangs, the left one is bent round the book
  tube(
    B,
    at([
      [-0.55, 5.02, -0.05, 0.18],
      [-0.86, 4.78, -0.05, 0.29],
      [-1.03, 4.4, -0.03, 0.31],
      [-1.12, 3.8, 0, 0.3],
      [-1.13, 3.1, 0.1, 0.27],
      [-1.12, 2.75, 0.13, 0.28],
    ]),
    COAT,
  );
  tube(
    B,
    at([
      [-1.12, 2.8, 0.13, 0.15],
      [-1.1, 2.6, 0.16, 0.17],
      [-1.07, 2.35, 0.2, 0.1],
    ]),
    SKIN,
    8,
  );
  tube(
    B,
    at([
      [0.55, 5.02, -0.05, 0.18],
      [0.86, 4.78, -0.05, 0.3],
      [1.06, 4.45, -0.02, 0.33],
      [1.24, 4.05, 0.05, 0.35],
      [1.16, 3.72, 0.32, 0.34],
      [0.8, 3.72, 0.68, 0.29],
      [0.42, 3.82, 0.86, 0.26],
    ]),
    COAT,
  );
  tube(
    B,
    at([
      [0.46, 3.82, 0.84, 0.13],
      [0.22, 3.88, 0.92, 0.17],
      [0.05, 3.98, 0.9, 0.1],
    ]),
    SKIN,
    8,
  );
  const p = at([
      [0.05, 3.98, 0.78],
      [0.95, 3.86, 0.66],
      [1, 4.36, 0.62],
      [0.1, 4.48, 0.74],
    ]),
    k = p.map((q) => [q[0] + 0.03, q[1], q[2] + 0.2]);
  B.quad('plain', ...k, [0, 0, 1], '#4d534a');
  B.quad('plain', p[2], p[3], k[3], k[2], [0, 1, 0], '#6a7064');
  B.quad('plain', p[0], p[3], k[3], k[0], [-1, 0, 0], '#6a7064');
  // neck, head and a short beard; the face stays plain
  skin(
    B,
    oval(
      at([
        [0, 5.1, 0, 0.28, 0.28],
        [0, 5.45, 0.03, 0.24, 0.26],
      ]),
      10,
    ),
    SKIN,
  );
  skin(
    B,
    oval(
      at([
        [0, 5.33, 0.12, 0.1, 0.12],
        [0, 5.42, 0.1, 0.27, 0.3],
        [0, 5.62, 0.07, 0.34, 0.39],
        [0, 5.88, 0.05, 0.37, 0.42],
        [0, 6.1, 0.02, 0.35, 0.4],
        [0, 6.26, 0, 0.24, 0.28],
        [0, 6.33, 0, 0.02, 0.02],
      ]),
      near ? 16 : 8,
    ),
    SKIN,
  );
  if (near) {
    skin(
      B,
      oval(
        at([
          [0, 5.1, 0.42, 0.06, 0.05],
          [0, 5.25, 0.4, 0.2, 0.11],
          [0, 5.45, 0.31, 0.27, 0.17],
          [0, 5.62, 0.24, 0.3, 0.2],
        ]),
        10,
      ),
      COAT,
    );
    for (const s of [-1, 1])
      skin(
        B,
        oval(
          at([
            [s * 0.36, 5.58, 0.02, 0.03, 0.06],
            [s * 0.38, 5.72, 0, 0.05, 0.1],
            [s * 0.38, 5.82, 0, 0.02, 0.05],
          ]),
          6,
        ),
        SKIN,
      );
  }
}
/* the rock: eight courses of big rough granite blocks, upright in front, running out like a crag at the back.
   CRAG is how far back the foot of each course reaches, from the ground up, read off the 2017 photo */
const CRAG = [-5.05, -4.3, -3.85, -3.4, -3.15, -2.95, -2.35, -1.7],
  CREST = -0.95;
const frontAt = (t) => 3.3 - 0.75 * Math.pow(t, 0.92); // t from 0 at the foot to 1 at the top
function rock(B, near) {
  const r = seeded(1960),
    h = 6.7 / CRAG.length,
    C = ['#d59c80', '#dba68b', '#cb9177', '#dfae93', '#c4886e', '#d29a80'],
    half = (t) => 2.9 - 1.05 * Math.pow(t, 0.92),
    ringAt = (t, b) => [
      [-half(t), frontAt(t)],
      [half(t), frontAt(t)],
      [half(t), b],
      [-half(t), b],
    ];
  CRAG.forEach((back, k) => {
    const n8 = CRAG.length,
      ya = MY + 0.95 + h * k,
      next = k + 1 < n8 ? CRAG[k + 1] : CREST,
      lo = ringAt(k / n8, back),
      hi = ringAt((k + 1) / n8, next - (k + 1 < n8 ? 0.08 : 0));
    for (let s = 0; s < 4; s++) {
      const [a, b, c, d] = [lo[s], lo[(s + 1) % 4], hi[(s + 1) % 4], hi[s]],
        n = [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0],
        ][s],
        at = (t, v, o) => {
          const p = mix(mix(a, b, t), mix(d, c, t), v);
          return [MX + p[0] + n[0] * o, ya + h * v, MZ + p[1] + n[1] * o];
        };
      if (!near) {
        // one bulge per course keeps the broken outline
        const o = s ? 0.2 : 0.05;
        B.quad('conc', at(0, 0, 0), at(1, 0, 0), at(1, 0.5, o), at(0, 0.5, o), [n[0], 0.05, n[1]], C[(k * 5) % 6]);
        B.quad('conc', at(0, 0.5, o), at(1, 0.5, o), at(1, 1, 0), at(0, 1, 0), [n[0], 0.2, n[1]], C[(k * 5) % 6]);
        continue;
      }
      // blocks of uneven length, never a sliver at the end
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        cuts = [0];
      for (let x = 0; ;) {
        x += 0.65 + r() * 0.95;
        if (x > len - 0.6) break;
        cuts.push(x / len);
      }
      cuts.push(1);
      for (let i = 0; i + 1 < cuts.length; i++) {
        const l = (cuts[i + 1] - cuts[i]) * len,
          out = s === 0 ? 0.05 + r() * 0.08 : (s === 2 ? 0.2 : 0.12) + r() * r() * 0.36,
          chip = s === 0 ? 0.03 : 0.12,
          e = Math.min(0.24, (s ? 0.12 : 0.045) / l),
          ev = s ? 0.14 : 0.055,
          us = [0, e, 0.35 + r() * 0.3, 1 - e, 1],
          vs = [0, ev, 0.35 + r() * 0.3, 1 - ev, 1],
          // the rim lies in the joint, the inside bulges
          G = vs.map((v, q) =>
            us.map((u, p) => {
              const rim = !p || !q || p === 4 || q === 4,
                k = (p === 2 ? 1 : 0.78) * (q === 2 ? 1.15 : 0.8);
              return at(
                cuts[i] + (cuts[i + 1] - cuts[i]) * u,
                v,
                rim ? 0 : Math.max(0.03, out * k + (r() - 0.5) * 2 * chip),
              );
            }),
          );
        skin(B, G, C[(r() * C.length) | 0], 1, 'conc'); // smooth, so that a block reads as a boulder and not as cut facets
      }
    }
    B.quad('conc', ...hi.map(([x, z]) => [MX + x, ya + h, MZ + z]), [0, 1, 0], C[(k * 5) % 6]);
  });
}
const PLAT = { x0: MX - 5.6, x1: MX + 5.6, z0: MZ - 6.4, z1: MZ + 6 },
  PH = 0.75;
function monument(B, near) {
  const { x0, x1, z0, z1 } = PLAT,
    c = '#c39777',
    top = MY + PH;
  B.box('plain', (x0 + x1) / 2, MY - 1, (z0 + z1) / 2, x1 - x0, PH + 1, z1 - z0, c);
  B.box('plain', MX, top, MZ - 0.95, 6.8, 0.2, 9.3, '#b9826a');
  for (let i = 0; near && i < 4; i++)
    B.box(
      'plain',
      (x0 + x1) / 2 - 0.5,
      MY - 1,
      z1 + 0.25 + i * 0.5,
      x1 - x0 - 1,
      PH * (1 - (i + 1) / 5) + 1,
      0.5,
      i % 2 ? c : '#cda283',
    );
  rock(B, near);
  figure(B, near);
  if (!near) return;
  // the bronze plaque: a frame with worn lines, no readable copy
  const y = MY + 5,
    zf = MZ + frontAt(0.62) + 0.2;
  B.box('plain', MX, y - 0.8, zf - 0.15, 1.35, 1.75, 0.42, '#4d4a3c');
  B.box('plain', MX, y - 0.72, zf + 0.05, 1.18, 1.58, 0.04, '#635e4b');
  for (const [k, w] of [
    [0.55, 0.62],
    [0.28, 0.85],
    [0.02, 0.95],
    [-0.38, 0.7],
  ])
    B.box('plain', MX, y + k, zf + 0.085, w, 0.12, 0.02, '#a39a78');
}

function build(B, { ground }) {
  roof(B, true);
  box(B);
  bars(B);
  for (const s of [-1, 1]) pair(B, s, true);
  B.box('gold', PIERS[0], T + 3.2, PF + 0.04, 1.2, 0.6, 0.08, '#a8842c'); // the small plaque on the south pair
  terrace(B, true);
  square(B, ground);
  // firs at the edge of the lawns (seen in 2017; exact places estimated)
  for (const [x, z, h] of [
    [-39, 75, 11],
    [-43, 81, 13],
    [-32, 84, 12],
    [-46, 71, 10],
  ])
    fir(B, x, z, ground(x, z), h);
}
function far(B) {
  roof(B, false);
  box(B);
  for (const s of [-1, 1]) pair(B, s, false);
  terrace(B, false);
}

const block = (x0, z0, x1, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
const palace = {
  id: 'palace-republic',
  x: 1261.55,
  z: 1395.8,
  yaw: -1.4653,
  from: 1970,
  skins: { w53280121: null },
  facades: { prRoof: roofSheet, prGlass: glassSheet },
  floors: [
    { x0: -DX, x1: DX, z0: -20, z1: S0, h0: T, h1: T },
    { x0: -DX, x1: -GX, z0: DZ, z1: -20, h0: T, h1: T },
    { x0: GX, x1: DX, z0: DZ, z1: -20, h0: T, h1: T },
    { x0: -DX, x1: DX, z0: S0, z1: S1, h0: T, h1: 0 },
  ],
  walls: [
    ...block(-GX + 0.4, GB + 0.4, GX - 0.4, GZ - 0.2),
    ...[-1, 1].flatMap((s) => [
      ...block(s * 21.8, GZ, s * 28.2, PF - 0.4),
      // the edge of the terrace and its decks
      [s * DX, DZ, s * DX, S1 - 0.6],
      [s * GX, DZ, s * DX, DZ],
      [s * 27, 1.2, s * 39.2, 1.2],
      ...TIERS.flatMap(({ a, b, z0, z1 }) => [
        [s * (a + 0.4), z0, s * (a + 0.4), z1 - 0.4],
        [s * (b - 0.4), z0, s * (b - 0.4), z1 - 0.4],
      ]),
      [s * 29.2, S1 - 0.4, s * 41.6, S1 - 0.4],
    ]),
  ],
  build,
  far,
};
const abay = {
  id: 'abay-monument',
  x: 1166.8,
  z: 1402.8,
  yaw: palace.yaw,
  from: 1960,
  skins: { w1263428387: null },
  floors: [
    { ...PLAT, h0: MY + PH, h1: MY + PH },
    { x0: PLAT.x0, x1: PLAT.x1 - 1, z0: PLAT.z1, z1: PLAT.z1 + 2, h0: MY + PH, h1: MY + 0.1 },
  ],
  walls: [
    ...block(MX - 2.8, MZ - 4.8, MX + 2.8, MZ + 3),
    // the platform is only climbed by its steps
    [PLAT.x0 + 0.4, PLAT.z0 + 0.4, PLAT.x1 - 0.4, PLAT.z0 + 0.4],
    [PLAT.x0 + 0.4, PLAT.z0, PLAT.x0 + 0.4, PLAT.z1 - 0.4],
    [PLAT.x1 - 0.4, PLAT.z0, PLAT.x1 - 0.4, PLAT.z1],
  ],
  build: (B) => monument(B, true),
  far: (B) => monument(B, false),
};
export default [palace, abay];
