/* Arasan Baths, 1979-82, Aiteke Bi and Tulebaev. Plan from OpenStreetMap. Heights, windows, the gallery and the dome's
   curve were measured on two photos after solving where they were taken from against that plan (a few pixels of error):
   the CC0 photo on Russian Wikipedia and an aerial of the 1980s. Details from photos of the portal and
   the east side.
   The front faces south: local x runs east along it, z out towards Aiteke Bi, 0 is the axis of the portal.
   Estimated, seen in no photo: how deep the room under the landing is, the north and west backs, the north half of the gallery, night lighting, and the year
   the domes turned from dark metal to green (taken as the 2010-12 rebuilding). The sign is the name only, no logo. */
import { Batch, canvasTex, col, glass, lit, part, plaster } from '../city.js';

const R = 14, // the main roof
  FOOT = R - 12, // where the pale stone ends
  DECK = R - 11, // the landing in front of the door
  GREEN = 2012; // from this year: green domes, sign, half-closed arches
const STONE = '#ffffff',
  PLAIN = '#dedad1',
  MARBLE = '#cdc3b6',
  GRANITE = '#8b8a86',
  DARKGRAN = '#6d6c69',
  ROOF = '#98958e',
  VOID = '#1b1a19';
const deg = Math.PI / 180;
/* The big half-round and the gallery that juts out of it. The map draws one half circle round both; the edge of the roof
   and of the gallery traced on the aerial show two curves, the gallery's centre lying further towards the corner. */
const C = [-22.4, -16.9],
  RW = 16.05, // the wall, a little flatter towards the west
  G = [-25.2, -12.6],
  RG = 13.7; // the gallery
const on = (a, r) => [C[0] - Math.sin(a) * (r - 0.85), C[1] + Math.cos(a) * r]; // angle from the front towards the west
const rim = (a, r) => [G[0] - Math.sin(a) * (r + 0.8), G[1] + Math.cos(a) * r];
const arc = (cx, cz, r, a0, a1, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
  });

/* ---------- outlines, all running the same way round (west along the front, then north) ---------- */
const WEST = [[-6.6, -0.85], ...Array.from({ length: 33 }, (_, i) => on((i * Math.PI) / 32, RW)), [-6.6, -32.95]];
const EAST = [
  [69.7, -0.8],
  [43.4, -0.8],
  [43.4, -25.2],
  [19.7, -25.2],
  [19.7, -8],
  [26.9, -8],
  ...arc(23.3, -4.35, 3.6, 90 * deg, 0, 8),
  [6.6, -0.75],
  [6.6, -32.7],
  [69.7, -32.7],
  ...arc(69.7, -24.2, 2.8, Math.PI, 0, 10),
  ...arc(69.7, -9.8, 2.8, Math.PI, 0, 10),
];
const rect = (x0, z0, x1, z1) => [
  [x1, z1],
  [x0, z1],
  [x0, z0],
  [x1, z0],
];
const NORTH = rect(-21.6, -77.6, 22.2, -39.4),
  ARM = rect(56, -78.5, 69.7, -40.7),
  BLOCK = [[5.9, -2.4], ...arc(3.9, -1.6, 2, 90 * deg, 0, 7), ...arc(-3.9, -1.6, 2, 0, -90 * deg, 7), [-5.9, -2.4]];

/* the domes: centre, radius of the shell, its foot and the top of its collar, seams, ring of openings under it */
const DOMES = [
  { x: -21.3, z: -17.1, r: 10.2, y0: R + 2.78, y1: R + 11.05, roof: R - 0.25, n: 16, big: true },
  { x: 60.4, z: -11.5, r: 5.95, y0: R + 1.1, y1: R + 6, roof: R - 0.25, n: 12 },
  { x: 60.2, z: -23.3, r: 5.95, y0: R + 1.1, y1: R + 6, roof: R - 0.25, n: 12 },
  { x: 34.8, z: -16.8, r: 8, y0: R - 6.2, y1: R + 0.3, roof: R - 7.2, n: 14 },
  { x: -12.4, z: -88.3, r: 7.8, y0: R + 2.3, y1: R + 8, roof: R + 0.95, n: 14 },
  { x: 13.2, z: -87.9, r: 7.8, y0: R + 2.3, y1: R + 8, roof: R + 0.95, n: 14 },
];
/* Two-centred, so nearly straight towards the top. Fitted to the outline of the big dome on the photo and on the aerial
   together: share of the radius, share of the height from the foot of the shell to the foot of the collar. Between LIP
   and INN every bay is one sheet at full height beside a notch cut into the shell, with an upright opening at its end. */
const CURVE = [
    [1, 0],
    [0.98, 0.055],
    [0.941, 0.145],
    [0.882, 0.267],
    [0.784, 0.457],
    [0.686, 0.6],
    [0.588, 0.708],
    [0.392, 0.88],
    [0.255, 0.965],
    [0.134, 1],
  ],
  LIP = 6,
  INN = 8;

/* ---------- painted surfaces ---------- */
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
/* 6 m of wall, 12 m high: shell limestone in courses, split by thin projecting marble fillets with a dark line under
   each, two grey bands, upright joints. Never repeats upwards, so its top is always the top of a wall. */
function stone(g, e, W, H) {
  const q = seeded(82),
    m = H / 12;
  plaster(g, W, H, '#dcd8cf');
  let y = 0,
    i = 0;
  while (y < H) {
    const tall = (i % 2 ? 0.5 : 0.88) * m,
      n = i % 2 ? 6 : 4;
    for (let k = 0; k < n; k++) {
      g.fillStyle = [
        'rgba(255,252,244,.22)',
        'rgba(130,120,104,.12)',
        'rgba(190,172,146,.14)',
        'rgba(255,255,255,.08)',
      ][(q() * 4) | 0];
      g.fillRect((k * W) / n, y, W / n, tall);
      part(g, 'rgba(96,90,80,.32)', 104, (k * W) / n, y, 1.2, tall);
    }
    // the fillet and its shadow
    part(g, '#f1eee6', 200, 0, y + tall - 8, W, 4);
    part(g, '#46423b', 50, 0, y + tall - 4, W, 4.2);
    y += tall;
    i++;
  }
  for (const b of [6.3, 10.25]) {
    part(g, '#a3a19b', 120, 0, b * m, W, 0.17 * m);
    part(g, '#5d5951', 70, 0, (b + 0.17) * m, W, 2);
  }
  // rain streaks under the roof edge
  for (let k = 0; k < 60; k++) {
    const x = q() * W,
      l = (0.5 + q() * 2.4) * m,
      s = g.createLinearGradient(0, 0, 0, l);
    s.addColorStop(0, 'rgba(82,76,66,.17)');
    s.addColorStop(1, 'rgba(82,76,66,0)');
    g.fillStyle = s;
    g.fillRect(x, 0, 1.5 + q() * 6, l);
  }
  // lamps on the roof edge wash the wall at night
  const w = e.createLinearGradient(0, 0, 0, H);
  w.addColorStop(0, 'rgba(255,205,145,.36)');
  w.addColorStop(0.5, 'rgba(255,195,130,.17)');
  w.addColorStop(1, 'rgba(255,190,120,.09)');
  e.fillStyle = w;
  e.fillRect(0, 0, W, H);
}
/* 6 by 3 m of rough grey blocks */
function rock(g, e, W, H) {
  const q = seeded(7);
  part(g, '#6f6d68', 60, 0, 0, W, H);
  for (let r = 0; r < 7; r++) {
    let x = 0;
    const h = H / 7;
    while (x < W) {
      const w = Math.min(34 + q() * 46, W - x),
        v = 128 + q() * 34;
      part(g, `rgb(${v | 0},${(v - 2) | 0},${(v - 8) | 0})`, 150 + q() * 60, x + 1, r * h + 1, w - 2, h - 2);
      for (let k = 0; k < 7; k++)
        part(
          g,
          q() < 0.5 ? 'rgba(50,48,44,.2)' : 'rgba(255,255,250,.17)',
          90 + q() * 150,
          x + 3 + q() * (w - 14),
          r * h + 3 + q() * (h - 14),
          5 + q() * 8,
          4 + q() * 7,
        );
      x += w;
    }
  }
}
/* three sheets of the dome's metal, thin dark seams between them; the colour comes from the mesh */
function metal(g, e, W, H) {
  const q = seeded(11);
  part(g, '#f0f0f0', 128, 0, 0, W, H);
  for (let k = 0; k < 3; k++) {
    const x = (k * W) / 3;
    part(g, ['#f4f4f4', '#e9e9e9', '#f0f0f0'][k], 128, x, 0, W / 3, H);
    for (let y = q() * 80; y < H; y += 60 + q() * 40) part(g, 'rgba(0,0,0,.07)', 118, x, y, W / 3, 1.5);
  }
  for (let k = 0; k < 60; k++) {
    g.fillStyle = q() < 0.6 ? 'rgba(20,40,30,.07)' : 'rgba(255,255,255,.1)';
    g.fillRect(q() * W, q() * H, 3 + q() * 14, 30 + q() * 120);
  }
  for (let k = 0; k <= 3; k++) part(g, 'rgba(14,30,24,.5)', 104, (k * W) / 3 - 4, 0, 8, H);
}
/* 4 by 4 m of grey granite: 2 m of upright slabs with rain marks, 1.6 m of paving, 0.4 m of step with a worn edge */
function granite(g, e, W, H) {
  const q = seeded(29),
    m = W / 4,
    slab = (x, y, w, h, v) => {
      part(g, `rgb(${v},${v},${v - 4})`, 128, x, y, w, h);
      part(g, 'rgba(38,37,35,.75)', 84, x, y, 2, h);
      part(g, 'rgba(38,37,35,.75)', 84, x, y, w, 2);
      part(g, 'rgba(235,235,230,.16)', 134, x + 2, y + 2, w - 2, 1);
    };
  for (let i = 0; i < 7; i++) slab((i * W) / 7, 0, W / 7 + 1, 1.3 * m, 150 + ((q() * 26) | 0));
  for (let i = 0; i < 5; i++) slab((i * W) / 5, 1.3 * m, W / 5 + 1, 0.7 * m, 146 + ((q() * 26) | 0));
  for (let r = 0; r < 4; r++)
    for (let i = -1; i < 6; i++)
      slab(((i + (r % 2) / 2) * W) / 6, (2 + r * 0.4) * m, W / 6 + 1, 0.4 * m, 150 + ((q() * 24) | 0));
  for (let i = 0; i < 3; i++) slab((i * W) / 3, 3.6 * m, W / 3 + 1, 0.4 * m, 156 + ((q() * 18) | 0));
  part(g, 'rgba(236,235,228,.4)', 128, 0, 3.93 * m, W, 0.07 * m);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = ['rgba(20,20,20,.16)', 'rgba(255,255,250,.15)', 'rgba(60,58,54,.16)'][(q() * 3) | 0];
    g.fillRect(q() * W, q() * H, 1 + q() * 1.6, 1 + q() * 1.6);
  }
  for (let i = 0; i < 46; i++) {
    const x = q() * W,
      l = (0.3 + q() * 1.1) * m,
      s = g.createLinearGradient(0, 0, 0, l);
    s.addColorStop(0, 'rgba(34,33,30,.26)');
    s.addColorStop(1, 'rgba(34,33,30,0)');
    g.fillStyle = s;
    g.fillRect(x, 0, 3 + q() * 12, l);
  }
}
/* one sheet, 512 units square, of everything with glass or light in it: [x, y, w, h] */
const P = {
  arch: [0, 0, 110, 150],
  arch0: [114, 0, 110, 150],
  door: [228, 0, 200, 250],
  small: [434, 0, 40, 44],
  slot: [480, 0, 24, 80],
  strip: [0, 256, 330, 50],
  base: [0, 312, 330, 44],
  gallery: [0, 362, 512, 70],
  red: [440, 60, 16, 16],
  white: [440, 100, 40, 100],
  glow: [440, 210, 40, 30],
  lamp: [440, 80, 16, 16],
  dark: [340, 256, 80, 90],
};
const uvr = ([x, y, w, h], a = 0, b = 1, c = 0, d = 1) => {
  const u = (t) => (x + 1 + (w - 2) * t) / 512,
    v = (t) => 1 - (y + h - 1 - (h - 2) * t) / 512;
  return [u(a), v(c), u(b), v(c), u(b), v(d), u(a), v(d)];
};
function sheet(g, e) {
  part(g, '#dcd8cf', 128, 0, 0, 512, 512);
  for (const [k, [X, Y, W, H]] of [P.arch, P.arch0].entries()) {
    part(g, '#e4e0d6', 160, X, Y, W, H);
    part(g, '#77716a', 90, X + 10, Y + 9, W - 20, H - 9);
    const top = k ? 12 : 66;
    if (!k) part(g, '#c3a493', 110, X + 13, Y + 12, W - 26, 58); // the head of the arch, closed with pinkish slabs
    glass(g, X + 15, Y + top + 6, W - 30, H - top - 12, '#3d3833', 2);
    lit(e, X + 15, Y + top + 6, W - 30, H - top - 12, 1);
  }
  {
    // the entrance: a fan of glass over the doors, dark bars, blue-green stained panes
    const [X, Y, W, H] = P.door,
      cx = X + W / 2,
      cy = Y + W / 2;
    part(g, '#20262b', 90, X, Y, W, H);
    const wedge = (r0, r1, a0, a1, c, ec) => {
      for (const [ctx, f] of [
        [g, c],
        [e, ec],
      ]) {
        ctx.fillStyle = f;
        ctx.beginPath();
        ctx.arc(cx, cy, r1, a0, a1);
        ctx.arc(cx, cy, r0, a1, a0, true);
        ctx.fill();
      }
    };
    for (let ring = 0; ring < 3; ring++)
      for (let i = 0; i < 16; i++) {
        const a = Math.PI + (i * Math.PI) / 16;
        wedge(
          [22, 48, 74][ring],
          [45, 71, 97][ring],
          a + 0.02,
          a + Math.PI / 16 - 0.02,
          ['#2f5364', '#3b6f80', '#28424f', '#4a8190'][(i * 3 + ring) % 4],
          ['#4f8f9c', '#8a9a7a', '#c09a60', '#5aa0b0'][(i * 5 + ring) % 4],
        );
      }
    wedge(0, 24, Math.PI, Math.PI * 2, '#4a6a74', '#d8b070');
    for (let i = 0; i < 6; i++) {
      glass(g, X + 5 + i * 32.5, cy + 8, 27, H - W / 2 - 12, '#2a2826', 1);
      e.fillStyle = i === 2 || i === 3 ? 'rgba(255,212,150,1)' : 'rgba(255,196,125,.8)';
      e.fillRect(X + 5 + i * 32.5, cy + 8, 27, H - W / 2 - 12);
    }
  }
  {
    const [X, Y, W, H] = P.small;
    part(g, '#8a857c', 70, X, Y, W, H);
    glass(g, X + 5, Y + 7, W - 10, H - 10, '#4a453f', 1);
  }
  {
    const [X, Y, W, H] = P.slot;
    glass(g, X + 4, Y + 4, W - 8, H - 8, '#d8d6d0', 1);
    lit(e, X + 4, Y + 4, W - 8, H - 8, 1);
  }
  for (const [k, [X, Y, W, H]] of [P.strip, P.base].entries()) {
    // set back in the wall: the head and one cheek of the opening lie in shadow, light catches the sill
    part(g, '#26221e', 60, X, Y, W, H);
    for (let i = 0; i < 6; i++) {
      glass(g, X + 7 + i * 54.4, Y + 14, 44, H - 22, '#2b2723', 1);
      lit(e, X + 7 + i * 54.4, Y + 14, 44, H - 22, k ? 0.35 : 0.75);
      part(g, 'rgba(10,9,8,.55)', 60, X + 4 + i * 54.4, Y + 11, 50, 7);
    }
    part(g, '#24201c', 40, X, Y, W, 11);
    part(g, '#a29c91', 90, X, Y + H - 4, W, 4);
  }
  {
    // the wall at the back of the open gallery: bare, brown and in deep shade, nothing in it shines
    const [X, Y, W, H] = P.gallery;
    part(g, '#443d36', 128, X, Y, W, H);
    for (let i = 0; i < 8; i++) part(g, ['#4a433b', '#403932', '#4f473e'][i % 3], 128, X + i * 64 + 1, Y, 62, H);
    const s = g.createLinearGradient(0, Y, 0, Y + H * 0.7);
    s.addColorStop(0, 'rgba(8,7,6,.7)');
    s.addColorStop(1, 'rgba(8,7,6,0)');
    g.fillStyle = s;
    g.fillRect(X, Y, W, H);
    e.fillStyle = 'rgba(255,178,98,.05)';
    e.fillRect(X, Y, W, H);
  }
  {
    const [X, Y, W, H] = P.dark;
    glass(g, X + 3, Y + 3, W - 6, H - 6, '#15181a', 1);
    lit(e, X + 3, Y + 3, W - 6, H - 6, 1);
  }
  const fill = ([X, Y, W, H], c, l) => {
    part(g, c, 128, X, Y, W, H);
    e.fillStyle = l;
    e.fillRect(X, Y, W, H);
  };
  fill(P.red, '#b3202c', '#e0202c');
  fill(P.lamp, '#efc676', '#ffd890');
  fill(P.glow, '#332b25', '#a8743c');
  fill(P.white, '#ebe9e4', '#000');
  const [X, Y, W, H] = P.white,
    q = e.createLinearGradient(0, Y, 0, Y + H);
  q.addColorStop(0, 'rgba(255,214,160,.4)');
  q.addColorStop(1, 'rgba(255,205,140,.75)');
  e.fillStyle = q;
  e.fillRect(X, Y, W, H);
}

/* ---------- geometry ---------- */
/* a smooth sheet: f(i, j) gives [place, normal, uv] on a grid of nu by nv cells */
function mesh(B, mat, nu, nv, f, color) {
  const b = B.buf(mat, 0, 0),
    o = b.p.length / 3,
    [X, Z, k, s] = B.tf,
    c = col(color),
    V = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [p, n, t] = f(i, j);
      V.push([p, n]);
      b.p.push(X + p[0] * k + p[2] * s, p[1], Z - p[0] * s + p[2] * k);
      b.n.push(n[0] * k + n[2] * s, n[1], n[2] * k - n[0] * s);
      b.u.push(t[0], t[1]);
      b.c.push(c[0], c[1], c[2]);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        q = [a, a + 1, a + nu + 2, a + nu + 1],
        [A, N] = V[a],
        D = V[a + nu + 2][0],
        E = V[a + 1][0],
        F = V[a + nu + 1][0],
        u = [D[0] - A[0], D[1] - A[1], D[2] - A[2]],
        w = [F[0] - E[0], F[1] - E[1], F[2] - E[2]],
        d =
          (u[1] * w[2] - u[2] * w[1]) * N[0] + (u[2] * w[0] - u[0] * w[2]) * N[1] + (u[0] * w[1] - u[1] * w[0]) * N[2],
        [p, r, t, v] = q.map((x) => x + o);
      d > 0 ? b.i.push(p, r, t, p, t, v) : b.i.push(p, t, r, p, v, t);
    }
}
/* an outline with, for every side, its two normals: shared where the wall bends gently, sharp at corners */
function sides(pts, closed) {
  const n = pts.length,
    m = closed ? n : n - 1,
    out = [];
  let s = 0;
  for (let i = 0; i < m; i++) {
    const a = pts[i],
      b = pts[(i + 1) % n],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-3) continue;
    out.push({ a, b, l, s, n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l].map((v) => -v) });
    s += l;
  }
  out.forEach((q, i) => {
    const near = (p) => p && p.n[0] * q.n[0] + p.n[1] * q.n[1] > 0.8,
      mix = (p) => {
        const v = [p.n[0] + q.n[0], p.n[1] + q.n[1]],
          l = Math.hypot(...v);
        return v.map((t) => t / l);
      },
      p = out[i - 1] || (closed && out[out.length - 1]),
      r = out[i + 1] || (closed && out[0]);
    q.na = near(p) ? mix(p) : q.n;
    q.nb = near(r) ? mix(r) : q.n;
  });
  return out;
}
/* outline moved outwards by d */
const grow = (pts, d, closed) => {
  const S = sides(pts, closed),
    out = [];
  S.forEach((q, i) => {
    const p = S[i - 1] || (closed && S[S.length - 1]);
    if (!p) return out.push([q.a[0] + q.n[0] * d, q.a[1] + q.n[1] * d]);
    const k = d / Math.max(0.3, 1 + p.n[0] * q.n[0] + p.n[1] * q.n[1]);
    out.push([q.a[0] + (p.n[0] + q.n[0]) * k, q.a[1] + (p.n[1] + q.n[1]) * k]);
  });
  if (!closed) {
    const q = S[S.length - 1];
    out.push([q.b[0] + q.n[0] * d, q.b[1] + q.n[1] * d]);
  }
  return out;
};
/* a wall along an outline; for the stone, `top` is where the painted courses begin */
function wall(B, mat, pts, y0, y1, { closed = true, color = STONE, top = R, w = 6, h = 12, lean = 0 } = {}) {
  for (const q of sides(pts, closed))
    mesh(
      B,
      mat,
      1,
      1,
      (i, j) => {
        const p = i ? q.b : q.a,
          n = i ? q.nb : q.na,
          y = j ? y1 : y0,
          d = j ? 0 : lean;
        return [
          [p[0] + n[0] * d, y, p[1] + n[1] * d],
          [n[0], 0, n[1]],
          [(q.s + i * q.l) / w, 1 - (top - y) / h],
        ];
      },
      color,
    );
}
/* a flat ring between two outlines of the same length */
function shelf(B, a, b, y, up, color, closed = true, mat = 'plain') {
  const n = a.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n,
      f = ([x, z]) => [x, y, z];
    B.quad(mat, f(a[i]), f(a[j]), f(b[j]), f(b[i]), [0, up, 0], color);
  }
}
const flat = (B, pts, y, color, up = 1) => {
  for (let i = 1; i + 1 < pts.length; i += 2) {
    const p = [pts[0], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]].map(([x, z]) => [x, y, z]);
    B.quad('plain', ...p, [0, up, 0], color);
  }
};
/* the metal edge that sticks out a hand's width over every wall */
function coping(B, pts, y, color, closed = true) {
  const o = grow(pts, 0.16, closed),
    i = grow(pts, -0.4, closed);
  wall(B, 'plain', o, y - 0.12, y + 0.1, { color, closed });
  shelf(B, o, i, y + 0.1, 1, color, closed);
  shelf(B, o, pts, y - 0.12, -1, color, closed);
  wall(B, 'plain', i.slice().reverse(), y - 0.4, y + 0.1, { color: ROOF, closed });
}
const box = (B, x0, z0, x1, z1, y0, y1, color, mat = 'plain') =>
  B.box(mat, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, color, 'b');
/* a straight square bar */
function bar(B, a, b, t, color) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = Math.hypot(...d),
    side =
      Math.hypot(d[0], d[2]) < l * 0.05
        ? [1, 0, 0]
        : [-d[2] / Math.hypot(d[0], d[2]), 0, d[0] / Math.hypot(d[0], d[2])],
    up = [
      (d[1] * side[2] - d[2] * side[1]) / l,
      (d[2] * side[0] - d[0] * side[2]) / l,
      (d[0] * side[1] - d[1] * side[0]) / l,
    ],
    at = (p, s, u) => p.map((v, i) => v + ((side[i] * s + up[i] * u) * t) / 2);
  for (const [s0, u0, s1, u1, n, k] of [
    [-1, 1, 1, 1, up, 1],
    [-1, -1, 1, -1, up, -1],
    [1, -1, 1, 1, side, 1],
    [-1, -1, -1, 1, side, -1],
  ])
    B.quad(
      'plain',
      at(a, s0, u0),
      at(b, s0, u0),
      at(b, s1, u1),
      at(a, s1, u1),
      n.map((v) => v * k),
      color,
    );
}

/* ---------- parts ---------- */
const shellAt = (D, j) => {
  const h = D.y1 - (D.big ? 0.65 : 0.85) - D.y0;
  return [CURVE[j][0] * D.r, D.y0 + CURVE[j][1] * h];
};
const TURN = 12 * deg; // one notch looks this way: read off the photo and the aerial
function dome(B, D, green, fine) {
  const S = D.big ? 4 : 3, // sheets to a bay, one of them the rib between two notches
    seg = fine ? D.n * S : 20,
    n = CURVE.length - 1,
    skin = green ? '#6f9087' : '#5f6766',
    dim = green ? '#5c786f' : '#4a5150',
    edge = green ? '#566f68' : '#7b8483',
    neck = D.big ? 1.36 : 0.86,
    step = (Math.PI * 2) / seg,
    from = TURN - ((S + 1) / 2) * step, // where the rib of the first bay starts
    at = (t, r, y) => [D.x + Math.sin(t) * r, y, D.z + Math.cos(t) * r];
  const turn = (mat, r0, y0, r1, y1, color, s = 1, uv = null, seg_ = seg) => {
    const l = Math.hypot(y1 - y0, r1 - r0),
      a = ((y1 - y0) / l) * s,
      b = ((r0 - r1) / l) * s;
    mesh(
      B,
      mat,
      seg_,
      1,
      (i, j) => {
        const t = (i / seg_) * Math.PI * 2;
        return [
          at(t, j ? r1 : r0, j ? y1 : y0),
          [Math.sin(t) * a, b, Math.cos(t) * a],
          uv ? [uv[0] + ((i % 2) * (uv[2] - uv[0]) || 0), j ? uv[5] : uv[1]] : [i / 4, j],
        ];
      },
      color,
    );
  };
  /* sheets i0..i1 of the shell between two rows of the curve; every sheet is a third of the picture wide */
  const shell = (i0, i1, j0, j1) =>
    mesh(
      B,
      fine ? 'araDome' : 'plain',
      i1 - i0,
      j1 - j0,
      (a, b) => {
        const j = j0 + b,
          i = i0 + a,
          t = from + i * step,
          [r0, y0] = shellAt(D, Math.max(0, j - 1)),
          [r1, y1] = shellAt(D, Math.min(n, j + 1)),
          l = Math.hypot(y1 - y0, r0 - r1),
          u = (y1 - y0) / l;
        return [at(t, ...shellAt(D, j)), [Math.sin(t) * u, (r0 - r1) / l, Math.cos(t) * u], [i / 3, CURVE[j][1]]];
      },
      skin,
    );
  if (!fine) shell(0, seg, 0, n);
  else {
    shell(0, seg, 0, LIP);
    shell(0, seg, INN, n);
    const k = D.r / 10.2,
      [rl, yl] = shellAt(D, LIP),
      [ri, yi] = shellAt(D, INN),
      rise = 0.45 * k,
      bed = (j) => {
        const r = shellAt(D, j)[0];
        return [r, yl + (rise * (rl - r)) / (rl - ri)];
      };
    for (let b = 0; b < D.n; b++) {
      const i = b * S;
      shell(i, i + 1, LIP, INN);
      const t0 = from + (i + 1) * step,
        t1 = from + (i + S) * step,
        m = (t0 + t1) / 2,
        N = [Math.sin(m), 0, Math.cos(m)];
      // the floor of the notch, its two cheeks, the upright wall at the end and the opening in it
      mesh(
        B,
        'araDome',
        S - 1,
        1,
        (a, j) => {
          const t = t0 + a * step;
          return [at(t, ...bed(j ? INN : LIP)), [N[0] * 0.1, 1, N[2] * 0.1], [(i + 1 + a) / 3, j / 5]];
        },
        dim,
      );
      for (const [t, s] of [
        [t0, 1],
        [t1, -1],
      ])
        for (let j = LIP; j < INN; j++)
          B.quad(
            'plain',
            at(t, ...bed(j)),
            at(t, ...bed(j + 1)),
            at(t, ...shellAt(D, j + 1)),
            at(t, ...shellAt(D, j)),
            [Math.cos(t) * s, 0, -Math.sin(t) * s],
            dim,
          );
      const y0 = yl + rise,
        face = (a0, a1, r, h0, h1, c) =>
          B.quad('plain', at(a0, r, h0), at(a1, r, h0), at(a1, r, h1), at(a0, r, h1), N, c);
      face(t0, t1, ri, y0, yi, dim);
      const w = (t1 - t0) * 0.36;
      face(m - w, m + w, ri + 0.04, y0 + 0.08 * k, yi - 0.1 * k, VOID);
    }
  }
  // the collar stands clear of the shell, under a flat lid with a thin dark edge
  const top = shellAt(D, n)[1],
    round = fine ? 24 : 10;
  turn('plain', neck, top - 0.3, neck, D.y1 - 0.1, skin, 1, null, round);
  turn('plain', neck + 0.1, D.y1 - 0.1, neck, D.y1 - 0.1, dim, -1, null, round);
  turn('plain', neck + 0.1, D.y1 - 0.1, neck + 0.1, D.y1, edge, 1, null, round);
  turn('plain', neck + 0.1, D.y1, 0, D.y1 + 0.08, skin, 1, null, round);
  if (D.big) {
    // a ribbon of openings all round, the band under it, struts down to the roof
    turn('plain', D.r, D.y0, D.r - 0.45, D.y0 - 0.02, VOID, -1);
    if (fine) turn('araGlass', D.r - 0.55, R + 1.9, D.r - 0.55, D.y0 + 0.1, STONE, 1, uvr(P.glow));
    else turn('plain', D.r - 0.55, R + 1.9, D.r - 0.55, D.y0 + 0.1, VOID);
    turn('plain', D.r - 0.05, R + 0.8, D.r - 0.05, R + 2.1, skin);
    turn('plain', D.r - 0.05, R + 2.1, D.r - 0.6, R + 2.12, edge);
    turn('plain', D.r - 0.7, R - 0.3, D.r - 0.7, R + 0.85, '#3a3c3a');
  } else {
    turn('plain', D.r - 0.25, D.roof - 0.1, D.r - 0.25, D.y0 + 0.02, PLAIN);
    turn('plain', D.r, D.y0, D.r - 0.3, D.y0 - 0.02, skin, -1);
  }
  if (!fine) return;
  // the bare metal of the first years had raised fins along both edges of every rib; the green sheets lie flat
  if (!green)
    for (let i = 0; i < D.n * 2; i++) {
      const a = from + ((i >> 1) * S + (i % 2)) * step,
        w = 0.05;
      for (let j = 2; j < INN; j += 2) {
        const [r0, y0] = shellAt(D, j),
          [r1, y1] = shellAt(D, j + 2),
          up = (y1 - y0) / Math.hypot(y1 - y0, r0 - r1),
          T = (r, y) => at(a, r + 0.13 * up, y + 0.13 * (1 - up)),
          L = (r, y, s) => at(a + (w * s) / r, r, y);
        for (const s of [-1, 1])
          B.quad(
            'plain',
            L(r0, y0, s),
            T(r0, y0),
            T(r1, y1),
            L(r1, y1, s),
            [Math.cos(a) * s + Math.sin(a), 0.6, -Math.sin(a) * s + Math.cos(a)],
            edge,
          );
      }
    }
  const M = D.big ? 24 : D.n * 2;
  for (let i = 0; i < M; i++) {
    const a = ((i + 0.5) / M) * Math.PI * 2;
    if (D.big) {
      const p = at(a, D.r - 0.2, 0);
      B.box('plain', p[0], R + 2.1, p[2], 0.18, D.y0 - R - 2, 0.18, skin, 'b');
      bar(B, at(a, D.r - 0.1, R + 0.9), at(a, D.r + 0.5, R - 0.25), 0.16, '#4c504e');
    } else {
      // the little row of dark openings in the pale ring
      const r = D.r - 0.21,
        w = 0.24 / r,
        y = D.y0 - 0.85;
      B.quad(
        'plain',
        at(a - w, r, y),
        at(a + w, r, y),
        at(a + w, r, y + 0.6),
        at(a - w, r, y + 0.6),
        [Math.sin(a), 0, Math.cos(a)],
        VOID,
      );
    }
  }
}

/* windows on a wall that looks along +z at depth z */
const pane = (B, x0, x1, y0, y1, z, pic, a = 0, b = 1) =>
  B.quad('araGlass', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], STONE, uvr(pic, a, b));
function archWindow(B, x, z, w, green) {
  const y0 = R - 6.05,
    y1 = R - 3.6,
    r = w / 2,
    ys = y1 - r,
    n = 8,
    pic = green ? P.arch : P.arch0;
  const y = (t) => ys + Math.sqrt(Math.max(0, r * r - t * t));
  for (let i = 0; i < n; i++) {
    const a = -r * Math.cos((i * Math.PI) / n),
      b = -r * Math.cos(((i + 1) * Math.PI) / n),
      u = (t) => (t + r) / w,
      v = (h) => (h - y0) / (y1 - y0),
      p = uvr(pic, u(a), u(b), 0, 1),
      q = uvr(pic, 0, 1, v(y(b)), v(y(a)));
    B.quad('araGlass', [x + a, y0, z], [x + b, y0, z], [x + b, y(b), z], [x + a, y(a), z], [0, 0, 1], STONE, [
      p[0],
      p[1],
      p[2],
      p[1],
      p[2],
      q[1],
      p[0],
      q[5],
    ]);
    // a raised rim over the head
    const o = (t, k) => [x + t * k, ys + (y(t) - ys) * k, z + 0.1];
    B.quad('plain', o(a, 1), o(b, 1), o(b, 1.16), o(a, 1.16), [0, 0, 1], PLAIN);
    const s = (p) => [p[0], p[1], z - 0.02];
    B.quad('plain', o(a, 1.16), o(b, 1.16), s(o(b, 1.16)), s(o(a, 1.16)), [a + b, 2 * r, 0], PLAIN);
  }
  B.box('plain', x, y0 - 0.42, z + 0.06, w * 0.92, 0.44, 0.24, MARBLE);
}
function stripWindow(B, x0, x1, z, y = R - 9.7, parts = 1) {
  // a smooth slab over the opening, all but level with the wall
  B.box('plain', (x0 + x1) / 2, y + 0.9, z - 0.02, x1 - x0 + 0.1, 0.76, 0.12, MARBLE);
  const w = (x1 - x0) / parts;
  for (let k = 0; k < parts; k++) {
    const a = x0 + k * w + (k ? 0.22 : 0),
      b = x0 + (k + 1) * w - (k < parts - 1 ? 0.22 : 0),
      n = Math.min(6, Math.max(1, Math.round((b - a) / 0.85)));
    pane(B, a, b, y, y + 0.9, z + 0.025, P.strip, k ? 1 - n / 6 : 0, k ? 1 : n / 6);
  }
}

function facadeSouth(B, green) {
  const W = -0.85 + 0.02,
    E = -0.8 + 0.03;
  for (const x of [-17.55, -14.65]) archWindow(B, x, W, 1.7, green);
  for (const x of [-21.4, -20.35]) pane(B, x - 0.27, x + 0.27, R - 5.15, R - 4.55, W + 0.02, P.small);
  pane(B, -11.5, -10.6, R - 5.05, R - 4.6, W + 0.02, P.small);
  stripWindow(B, -18.5, -13.5, W, R - 9.7, 2);
  stripWindow(B, -12.5, -10.5, W);
  for (const x of [11.5, 14.6, 17.7]) archWindow(B, x, E + 0.03, 1.9, green);
  stripWindow(B, 10.4, 12.4, E + 0.03);
  stripWindow(B, 13.6, 18.7, E + 0.03, R - 9.75, 2);
  for (const [a, b] of [
    [26.5, 31.4],
    [32.4, 37.4],
    [38.3, 43.2],
  ])
    stripWindow(B, a, b, E, R - 9.7, 2);
  for (const x of [57.8, 60.75]) archWindow(B, x, E, 1.55, green);
  for (const [x, w, y, h] of [
    [46.6, 1.2, 4.95, 0.45],
    [48.6, 1.2, 4.95, 0.45],
    [63.8, 0.9, 5.7, 1],
    [66.3, 0.6, 5.2, 0.5],
    [67.6, 0.6, 5.2, 0.5],
    [50.6, 0.5, 9.4, 0.8],
    [54.7, 0.5, 9.5, 0.8],
    [63.9, 0.7, 9.7, 0.9],
  ])
    pane(B, x - w / 2, x + w / 2, R - y, R - y + h, E + 0.02, P.small);
  stripWindow(B, 56.8, 61.4, E, R - 9.75, 2);
  // the row under the stone, in the grey band
  for (const [a, b] of [
    [-19.5, -15],
    [-13.5, -9.5],
    [10, 12.3],
    [13.8, 18.2],
    [26.3, 31],
    [32.2, 37.2],
    [38.3, 42.9],
    [55.3, 56.6],
    [59.5, 61],
  ])
    pane(B, a, b, FOOT - 0.8, FOOT - 0.08, -1 + 0.04, P.base, 0, Math.min(1, (b - a) / 5));
}

/* the band that juts out of the half-round: a rounded nose at the front, a cut end in the west. k = -1: its mirror */
function gallery(B, k) {
  const z = (p) => (k > 0 ? p : [p[0], 2 * C[1] - p[1]]),
    a0 = 5 * deg,
    a1 = 104 * deg,
    t = 2, // radius of the nose
    c = rim(a0, RG - t),
    n = 18,
    main = Array.from({ length: n + 1 }, (_, i) => rim(a0 + ((a1 - a0) * i) / n, RG)),
    nose = Array.from({ length: 7 }, (_, i) => {
      const a = -a0 + ((6 - i) / 6) * 90 * deg;
      return [c[0] + Math.sin(a) * t, c[1] + Math.cos(a) * t];
    }),
    outer = [...nose.slice(0, 6), ...main],
    // on the way in to the middle of the half-round, a little behind the face of its wall
    inner = outer.map((p) => {
      const x = Math.max(0, C[0] - p[0]);
      return on(Math.atan2(x, p[1] - C[1]), RW - 0.2).map((v, i) => (x || i ? v : p[0]));
    }),
    order = (q) => (k > 0 ? q : q.map(z).reverse()),
    O = order(outer),
    I = order(inner),
    stoneBand = (y0, y1) => {
      wall(B, 'araStone', O, y0, y1, { closed: false });
      shelf(B, O, I, y0, -1, y0 > R - 9 ? '#5d5750' : '#6a665f', false);
      const e = k > 0 ? O.length - 1 : 0; // the cut end
      const [p, q] = [O[e], I[e]],
        s = Math.hypot(p[0] - q[0], p[1] - q[1]) / 6,
        v = (y) => 1 - (R - y) / 12;
      B.quad('araStone', [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [0, 0, -k], STONE, [
        0,
        v(y0),
        s,
        v(y0),
        s,
        v(y1),
        0,
        v(y1),
      ]);
    };
  stoneBand(R - 8.2, R - 2);
  shelf(B, O, I, R - 2, 1, ROOF, false);
  wall(B, 'plain', grow(O, 0.1, false), R - 2.1, R - 1.95, { closed: false, color: '#6f716e' });
  stoneBand(R - 12.1, R - 9.8);
  shelf(B, O, I, R - 9.8, 1, '#57534d', false);
  wall(B, 'plain', grow(O, 0.07, false), R - 12.15, R - 11.95, { closed: false, color: GRANITE });
  // the open storey: a bare wall in deep shade behind posts
  for (let i = 0; i < 16; i++) {
    const ang = (j) => (2 + 6 * j) * deg,
      p = [on(ang(i), RW + 0.05), on(ang(i + 1), RW + 0.05)].map(z),
      m = ang(i + 0.5);
    B.quad(
      'araGlass',
      [p[0][0], R - 9.8, p[0][1]],
      [p[1][0], R - 9.8, p[1][1]],
      [p[1][0], R - 8.2, p[1][1]],
      [p[0][0], R - 8.2, p[0][1]],
      [-Math.sin(m), 0, Math.cos(m) * k],
      STONE,
      uvr(P.gallery, (i % 8) / 8, ((i % 8) + 1) / 8),
    );
  }
  for (const a of [16.5, 37.5, 57, 78, 99]) {
    const q = z(rim(a * deg, RG - 0.45));
    B.box('plain', q[0], R - 9.85, q[1], 0.5, 1.7, 0.5, '#8d877d', 'b');
  }
  // the only glass in it: a white-framed pair of panes between the nose and the front wall
  if (k > 0)
    for (const [a, b] of [
      [-25.5, -24.3],
      [-24.3, -23.1],
    ]) {
      const at = (t, y, o = 0) => [a + (b - a) * t, y, -0.78 + o];
      for (const [x0, x1, y0, y1, o, m, col, uv] of [
        [0, 1, R - 9.8, R - 8.2, 0, 'plain', '#c9c6be'],
        [0.06, 0.94, R - 9.72, R - 9.02, 0.02, 'araGlass', STONE, uvr(P.dark, 0, 1, 0, 0.45)],
        [0.06, 0.94, R - 8.94, R - 8.28, 0.02, 'araGlass', STONE, uvr(P.dark, 0, 1, 0.5, 1)],
      ])
        B.quad(m, at(x0, y0, o), at(x1, y0, o), at(x1, y1, o), at(x0, y1, o), [0, 0, 1], col, uv);
    }
  // the long slit under its own lip, and the narrow upright window at the end of it
  const s0 = 27.6 * deg,
    s1 = 57.5 * deg,
    m = 8;
  for (let i = 0; i < m; i++) {
    const [a, b] = [s0 + ((s1 - s0) * i) / m, s0 + ((s1 - s0) * (i + 1)) / m],
      n0 = [-Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2) * k],
      q = (t, r, y) => {
        const p = z(rim(t, r));
        return [p[0], y, p[1]];
      };
    B.quad(
      'araGlass',
      q(a, RG + 0.03, R - 5.45),
      q(b, RG + 0.03, R - 5.45),
      q(b, RG + 0.03, R - 4.8),
      q(a, RG + 0.03, R - 4.8),
      n0,
      STONE,
      uvr(P.strip, (i % 3) / 3, ((i % 3) + 1) / 3),
    );
    B.quad(
      'plain',
      q(a, RG + 0.16, R - 4.82),
      q(b, RG + 0.16, R - 4.82),
      q(b, RG + 0.16, R - 4.6),
      q(a, RG + 0.16, R - 4.6),
      n0,
      MARBLE,
    );
    B.quad(
      'plain',
      q(a, RG + 0.16, R - 4.6),
      q(b, RG + 0.16, R - 4.6),
      q(b, RG - 0.05, R - 4.6),
      q(a, RG - 0.05, R - 4.6),
      [0, 1, 0],
      MARBLE,
    );
    B.quad(
      'plain',
      q(a, RG + 0.16, R - 4.82),
      q(b, RG + 0.16, R - 4.82),
      q(b, RG - 0.05, R - 4.82),
      q(a, RG - 0.05, R - 4.82),
      [0, -1, 0],
      '#6a665f',
    );
  }
  const p = [24.4 * deg, 26.6 * deg].map((a) => z(rim(a, RG + 0.05)));
  B.quad(
    'araGlass',
    [p[1][0], R - 7.2, p[1][1]],
    [p[0][0], R - 7.2, p[0][1]],
    [p[0][0], R - 4.75, p[0][1]],
    [p[1][0], R - 4.75, p[1][1]],
    [-0.47, 0, 0.88 * k],
    STONE,
    uvr(P.slot),
  );
}

function portal(B, green, api) {
  const F = 0.4, // its face
    TOP = R - 2,
    BOT = R - 10.3,
    r = 2.8,
    spring = DECK + 3.6;
  // the block with its big rounded corners; the flat middle has the opening cut out of it
  const ring = BLOCK,
    half = ring.length / 2;
  for (const P2 of [ring.slice(0, half), ring.slice(half)])
    wall(B, 'araStone', P2, BOT, TOP, { closed: false, top: TOP + 2 });
  const xs = [-3.9, ...Array.from({ length: 17 }, (_, i) => -r * Math.cos((i * Math.PI) / 16)), 3.9],
    edge = (x) => (Math.abs(x) >= r - 1e-6 ? spring : spring + Math.sqrt(r * r - x * x));
  for (let i = 0; i + 1 < xs.length; i++) {
    const [a, b] = [xs[i], xs[i + 1]],
      out = i === 0 || i === xs.length - 2,
      y = out ? [BOT, BOT] : [edge(a), edge(b)],
      v = (h) => 1 - (TOP + 2 - h) / 12;
    B.quad('araStone', [a, y[0], F], [b, y[1], F], [b, TOP, F], [a, TOP, F], [0, 0, 1], STONE, [
      a / 6,
      v(y[0]),
      b / 6,
      v(y[1]),
      b / 6,
      v(TOP),
      a / 6,
      v(TOP),
    ]);
  }
  coping(B, ring, TOP, green ? '#475a51' : '#77756f', false);
  // the moulded foot, swelling outwards, over a recessed dark plinth
  for (const s of [-1, 1]) {
    const part1 = s > 0 ? [...ring.slice(0, half), [3.3, F]] : [[-3.3, F], ...ring.slice(half)];
    for (const [d, y0, y1] of [
      [0.42, BOT, BOT + 0.45],
      [0.2, BOT + 0.45, BOT + 0.85],
    ]) {
      const o = grow(part1, d, false);
      wall(B, 'plain', o, y0, y1, { closed: false, color: PLAIN });
      shelf(B, o, part1, y1, 1, PLAIN, false);
      shelf(B, o, part1, y0, -1, '#77736b', false);
      const e = s > 0 ? o.length - 1 : 0; // closes the end beside the opening
      B.quad(
        'plain',
        [o[e][0], y0, o[e][1]],
        [o[e][0], y0, F - 0.1],
        [o[e][0], y1, F - 0.1],
        [o[e][0], y1, o[e][1]],
        [-s, 0, 0],
        PLAIN,
      );
    }
    wall(B, 'plain', grow(part1, -0.35, false), DECK - 0.1, BOT, { closed: false, color: DARKGRAN });
    box(B, s > 0 ? 2.85 : -3.35, -1.2, s > 0 ? 3.35 : -2.85, F + 0.1, DECK - 0.1, BOT, DARKGRAN);
  }
  // two rings round the arch, then the white niche stepping back to the glass
  const path = [];
  for (let i = 0; i <= 28; i++) path.push(i === 0 || i === 28 ? null : ((i - 1) / 26) * Math.PI);
  const at = (i, q, z) => {
    if (i === 0) return [q, BOT, z];
    if (i === 28) return [-q, BOT, z];
    return [Math.cos(path[i]) * q, spring + Math.sin(path[i]) * q, z];
  };
  const sweep = (r0, z0, r1, z1, mat, color) => {
    for (let i = 0; i < 28; i++) {
      const mid = i === 0 ? 0 : i === 27 ? Math.PI : (path[i] + path[i + 1]) / 2,
        inward = r0 === r1 ? (z0 > z1 ? -1 : 1) : 0,
        hint = inward ? [Math.cos(mid) * inward, Math.sin(mid) * inward, 0] : [0, 0, 1],
        c = [at(i, r0, z0), at(i + 1, r0, z0), at(i + 1, r1, z1), at(i, r1, z1)],
        w = P.white,
        v = (p) => 1 - (w[1] + 2 + (w[3] - 4) * (1 - (p[1] - BOT) / 7)) / 512,
        u = (w[0] + 20) / 512;
      B.quad(
        mat,
        ...c,
        hint,
        color,
        c.flatMap((p) => [u, mat === 'araGlass' ? v(p) : p[1] / 4]),
      );
    }
  };
  sweep(4.12, F + 0.26, 4.12, F + 0.3, 'plain', PLAIN); // outer edge, seen from the side
  for (let i = 0; i < 28; i++) {
    const m = i === 0 ? 0 : i === 27 ? Math.PI : (path[i] + path[i + 1]) / 2;
    B.quad(
      'plain',
      at(i, 4.12, F - 0.35),
      at(i + 1, 4.12, F - 0.35),
      at(i + 1, 4.12, F + 0.3),
      at(i, 4.12, F + 0.3),
      [Math.cos(m), Math.sin(m), 0],
      PLAIN,
    );
    // slabs of the outer ring, every other one a shade darker
    B.quad(
      'plain',
      at(i, 3.4, F + 0.3),
      at(i + 1, 3.4, F + 0.3),
      at(i + 1, 4.12, F + 0.3),
      at(i, 4.12, F + 0.3),
      [0, 0, 1],
      i % 2 ? '#e2ded5' : '#d6d1c7',
    );
  }
  sweep(3.4, F + 0.3, 3.4, F + 0.14, 'plain', '#b9b4aa');
  sweep(2.8, F + 0.14, 3.4, F + 0.14, 'plain', '#d0cbc1');
  sweep(2.8, F + 0.14, 2.8, -1.1, 'araGlass', STONE);
  sweep(2.62, -1.1, 2.8, -1.1, 'araGlass', '#e6e4df');
  sweep(2.62, -1.1, 2.62, -2.5, 'araGlass', STONE);
  sweep(2.44, -2.5, 2.62, -2.5, 'araGlass', '#e6e4df');
  sweep(2.44, -2.5, 2.44, -4, 'araGlass', STONE);
  for (const s of [-1, 1])
    box(B, s > 0 ? 2.42 : -2.95, -4, s > 0 ? 2.95 : -2.42, -0.9, DECK - 0.1, BOT + 0.02, DARKGRAN);
  B.quad(
    'araGlass',
    [-2.5, DECK, -4],
    [2.5, DECK, -4],
    [2.5, spring + 2.46, -4],
    [-2.5, spring + 2.46, -4],
    [0, 0, 1],
    STONE,
    uvr(P.door),
  );
  box(B, -0.06, -4.05, 0.06, -3.9, DECK, DECK + 2.6, '#1c1a18');
  for (const s of [-1, 1]) {
    // the dark gaps between the portal and the wings
    B.quad(
      'plain',
      [s * 5.9, DECK - 1, -2.4],
      [s * 6.65, DECK - 1, -2.4],
      [s * 6.65, TOP, -2.4],
      [s * 5.9, TOP, -2.4],
      [0, 0, 1],
      '#8f8b83',
    );
    if (green) pane(B, s * 3.65 - 0.27, s * 3.65 + 0.27, DECK + 0.06, DECK + 0.62, F + 0.2, P.lamp);
  }
  flat(B, ring, TOP - 0.05, ROOF);
  box(B, -6.6, -32.7, 6.6, -2.4, R - 6, TOP - 0.06, ROOF);
  // the glass lantern on its roof and the rows of round rooflights over the hall
  B.cyl('plain', 0, TOP - 0.1, -6.6, 2.5, 0.35, PLAIN, 10);
  B.cyl('tint', 0, TOP + 0.25, -6.6, 2.1, 0.8, '#7f95a0', 10, 1.85);
  B.cyl('plain', 0, TOP + 1.05, -6.6, 2.35, 0.14, green ? '#6fae8b' : '#77756f', 10, 1.2);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) B.cyl('plain', -4.2 + i * 2.8, TOP - 0.1, -13 - j * 4.6, 0.75, 0.75, '#c9c6bd', 6, 0.5);
  if (green) sign(B, TOP + 0.35);

  // the landing: a bridge from the wall to the stair, open underneath
  const E = 13.9,
    T = 7.6, // first step
    foot = api.ground(0, E) + 0.12,
    N = 16,
    rise = (DECK - foot) / N,
    G = (E - T - 0.9) / (N - 1);
  const slab = (a, b, c, d, n, color, u0, u1, v0, v1) =>
    // corners from below left; metres along and down the picture
    B.quad(
      'araGran',
      a,
      b,
      c,
      d,
      n,
      color,
      [u0, v0, u1, v0, u1, v1, u0, v1].map((v, i) => (i % 2 ? 1 - v / 4 : v / 4)),
    );
  for (let z = -2.4; z < T - 0.01; z += 1.6) {
    const e = Math.min(T, z + 1.6);
    slab([-6.3, DECK, e], [6.3, DECK, e], [6.3, DECK, z], [-6.3, DECK, z], [0, 1, 0], '#cfcecb', 0, 12.6, 2 + e - z, 2);
  }
  let z = T;
  for (let i = 0; i < N; i++) {
    const y = DECK - rise * i,
      d = i ? G + (i === 8 ? 0.9 : 0) : 0;
    if (i)
      slab(
        [-6.3, y, z + d],
        [6.3, y, z + d],
        [6.3, y, z],
        [-6.3, y, z],
        [0, 1, 0],
        '#d4d3d0',
        i * 1.7,
        i * 1.7 + 12.6,
        4,
        3.62,
      );
    z += d;
    slab(
      [-6.3, y - rise, z],
      [6.3, y - rise, z],
      [6.3, y, z],
      [-6.3, y, z],
      [0, 0, 1],
      '#bfc0c0',
      i,
      i + 12.6,
      3.85,
      3.65,
    );
  }
  for (const s of [-1, 1]) {
    const x0 = s * 6.3,
      x1 = s * 7.05,
      y = (q) => (q <= 7.1 ? DECK + 0.5 : DECK + 0.5 - ((q - 7.1) / (E + 0.3 - 7.1)) * (DECK - foot - 0.35)),
      BAND = 1.3;
    for (const [a, b] of [
      [-0.8, 7.1],
      [7.1, E + 0.3],
    ]) {
      for (const [x, n] of [
        [x0, -s],
        [x1, s],
      ]) {
        // a band of upright slabs that follows the slope, and under the flight the wall that carries it
        slab([x, y(a) - BAND, a], [x, y(b) - BAND, b], [x, y(b), b], [x, y(a), a], [n, 0, 0], STONE, a, b, 1.3, 0);
        if (a > 0)
          for (const [p, q] of [
            [a, (a + b) / 2],
            [(a + b) / 2, b],
          ])
            B.quad('araGran', [x, -2, p], [x, -2, q], [x, y(q) - BAND, q], [x, y(p) - BAND, p], [n, 0, 0], '#d2d0cb', [
              p / 4,
              1 - (y(p) + 2) / 4,
              q / 4,
              1 - (y(q) + 2) / 4,
              q / 4,
              1 - BAND / 4,
              p / 4,
              1 - BAND / 4,
            ]);
      }
      // top slabs, a hand wider than the wall
      const o = x1 + s * 0.06,
        i = x0 - s * 0.06;
      slab(
        [i, y(a) + 0.07, a],
        [i, y(b) + 0.07, b],
        [o, y(b) + 0.07, b],
        [o, y(a) + 0.07, a],
        [0, 1, 0.3],
        '#e6e4df',
        a,
        b,
        2.8,
        2.02,
      );
      for (const [x, n] of [
        [i, -s],
        [o, s],
      ])
        B.quad('plain', [x, y(a), a], [x, y(b), b], [x, y(b) + 0.07, b], [x, y(a) + 0.07, a], [n, 0, 0], '#5c5b58');
    }
    slab(
      [x0, y(7) - BAND, -0.8],
      [x0, y(7) - BAND, 7.1],
      [x1, y(7) - BAND, 7.1],
      [x1, y(7) - BAND, -0.8],
      [0, -1, 0],
      '#8b8985',
      0,
      7.9,
      2.8,
      2,
    );
    const e = E + 0.3;
    slab(
      [x0, y(e) - BAND, e],
      [x1, y(e) - BAND, e],
      [x1, y(e) + 0.07, e],
      [x0, y(e) + 0.07, e],
      [0, 0, 1],
      STONE,
      0,
      0.57,
      1.3,
      0,
    );
    // The room under the landing, 5 m deep: the wall of the house on one side, the flight on the other, darker inwards
    const M = 4,
      DEEP = 5,
      up = DECK - 0.8;
    for (let k = 0; k < M; k++) {
      const a = s * (k ? 6.3 - (DEEP * k) / M : 7.05),
        b = s * (6.3 - (DEEP * (k + 1)) / M),
        lo = (x, q) => [x, api.ground(x, q) + 0.05, q],
        shade = (c) => {
          const v = Math.round(c * [1, 0.86, 0.72, 0.6][k]);
          return `rgb(${v},${v},${v - 3})`;
        };
      // the house side is pale and smooth, and the daylight reaches it first
      B.quad(
        'plain',
        [a, -1, -0.9],
        [b, -1, -0.9],
        [b, up, -0.9],
        [a, up, -0.9],
        [0, 0, 1],
        ['#c4c1b9', '#aeaba4', '#928f89', '#787570'][k],
      );
      slab([a, -1, 7.1], [b, -1, 7.1], [b, up, 7.1], [a, up, 7.1], [0, 0, -1], shade(255), a, b, 3.2, 0);
      slab([a, up, -0.9], [b, up, -0.9], [b, up, 7.1], [a, up, 7.1], [0, -1, 0], shade(235), a, b, 3.5, 2);
      slab(lo(a, -0.9), lo(b, -0.9), lo(b, 7.1), lo(a, 7.1), [0, 1, 0], shade(190), a, b, 3.5, 2);
    }
    const x2 = s * (6.3 - DEEP);
    slab([x2, -1, -0.9], [x2, -1, 7.1], [x2, up, 7.1], [x2, up, -0.9], [s, 0, 0], '#a5a39e', 0, 8, 3.2, 0);
    // handrails
    const h = 0.55,
      x = s * 6.45;
    bar(B, [x, y(7.1) + h, 5.2], [x, y(7.1) + h, 7.1], 0.06, '#b9bcbc');
    bar(B, [x, y(7.1) + h, 7.1], [x, y(E) + h, E], 0.06, '#b9bcbc');
    for (const q of [5.2, 7.1, 9.4, 11.7, E]) bar(B, [x, y(q), q], [x, y(q) + h, q], 0.05, '#b9bcbc');
  }
}
/* the name in plain red letters on a light frame */
function sign(B, y) {
  const S = 0.26,
    H = 1.5,
    z = -0.6,
    red = uvr(P.red);
  const quad = (a, b, c, d) => {
    for (const [o, n] of [
      [0.09, 1],
      [-0.09, -1],
    ])
      B.quad('araGlass', ...[a, b, c, d].map(([p, q]) => [p, q, z + o]), [0, 0, n], STONE, red);
  };
  const st = (x, u0, v0, u1, v1) => {
    quad([x + u0, y + 0.7 + v0], [x + u1, y + 0.7 + v0], [x + u1, y + 0.7 + v1], [x + u0, y + 0.7 + v1]);
  };
  const L = {
    A: [1.05, [0, 0, S, H], [0.79, 0, 1.05, H], [0, H - S, 1.05, H], [0, 0.55, 1.05, 0.55 + S]],
    R: [1.05, [0, 0, S, H], [0, H - S, 1.05, H], [0, 0.55, 1.05, 0.55 + S], [0.79, 0.55, 1.05, H], [0.62, 0, 0.9, 0.6]],
    S: [1, [0, 0, 1, S], [0, 0.62, 1, 0.62 + S], [0, H - S, 1, H], [0.74, 0, 1, 0.8], [0, 0.7, S, H]],
    N: [1.1, [0, 0, S, H], [0.84, 0, 1.1, H]],
  };
  let x = -3.9;
  for (const c of 'ARASAN') {
    const [w, ...q] = L[c];
    for (const [a, b, d, e] of q) st(x, a, b, d, e);
    if (c === 'N') {
      const b = y + 0.7;
      quad([x + 0.1, b + H], [x + 0.72, b], [x + 1, b], [x + 0.38, b + H]);
    }
    x += w + 0.28;
  }
  for (let i = 0; i < 5; i++) {
    const p = -3.9 + i * 1.95;
    bar(B, [p, y - 0.3, z - 0.15], [p, y + 1.6, z - 0.15], 0.05, '#8e9292');
    bar(B, [p, y - 0.3, z - 1.5], [p, y + 1.5, z - 0.15], 0.05, '#8e9292');
  }
  for (const h of [0.6, 1.5]) bar(B, [-3.95, y + h, z - 0.15], [3.95, y + h, z - 0.15], 0.05, '#8e9292');
}

/* everything big, for near and far */
function masses(B, fine, green) {
  const mat = fine ? 'araStone' : 'plain',
    edge = green ? '#475a51' : '#77756f',
    c = fine ? STONE : '#d3cfc6',
    body = (pts, top, y0 = FOOT, anchor = top) => {
      wall(B, mat, pts, y0, top, { top: anchor, color: c });
      if (fine) coping(B, pts, top, edge);
    },
    foot = (pts) => {
      if (!fine) return wall(B, 'plain', pts, -6, FOOT, { color: GRANITE });
      const i = grow(pts, -0.2, true);
      wall(B, 'plain', i, FOOT - 0.9, FOOT, { color: '#a5a29b' });
      shelf(B, pts, i, FOOT, -1, '#6a665f');
      wall(B, 'araRock', pts, -7, FOOT - 0.9, { top: 0, h: 3 });
      shelf(B, pts, i, FOOT - 0.9, 1, GRANITE);
    };
  const r = fine ? -0.25 : 0;
  body(WEST, R);
  foot(WEST);
  flat(B, WEST, R + r, ROOF);
  body(EAST, R);
  // the low front between the hall and the east block, and the sunken terrace behind it
  const front = [
    [43.4, -0.8],
    [23.3, -0.8],
  ];
  wall(B, mat, front, FOOT, R - 6.2, { closed: false, color: c });
  if (fine) coping(B, front, R - 6.2, '#8f8b83', false);
  flat(B, rect(19.7, -25.2, 43.4, -0.85), R - 7.2, '#a39f97');
  foot([...EAST.slice(0, 1), [6.6, -0.8], ...EAST.slice(EAST.findIndex((p) => p[0] === 6.6 && p[1] < -30))]);
  flat(B, rect(6.6, -32.7, 19.7, -0.75), R + r, ROOF);
  flat(B, [[19.7, -8], [26.9, -8], ...arc(23.3, -4.35, 3.6, 90 * deg, 0, 8), [19.7, -0.75]], R + r, ROOF);
  flat(B, rect(19.7, -32.7, 43.4, -25.2), R + r, ROOF);
  flat(B, rect(43.4, -32.7, 69.7, -0.8), R + r, ROOF);
  for (const z of [-24.2, -9.8]) flat(B, arc(69.7, z, 2.8, Math.PI, 0, 10), R + r, ROOF);
  // the north block, its two round pavilions, the arm along Kunaev Street
  body(NORTH, R + 1.2, FOOT, R + 1.2);
  foot(NORTH);
  flat(B, NORTH, R + 1.2 + r, ROOF);
  for (const D of DOMES.slice(4)) {
    const o = arc(D.x, D.z, 9.1, 0, -Math.PI * 2, fine ? 36 : 18).slice(0, -1);
    body(o, R + 1.2, FOOT, R + 1.2);
    foot(o);
    flat(B, [...o, o[0]], R + 1.2 + r, ROOF);
  }
  body(ARM, R);
  foot(ARM);
  flat(B, ARM, R + r, ROOF);
  for (const [x0, z0, x1, z1, top] of [
    [-16.2, -39.4, 16.7, -32.7, R - 2],
    [56, -40.7, 69.7, -32.7, R - 2],
    [-2.8, -92, 3.7, -77.6, R + 2.4],
    [-9.1, -68.4, 9.7, -49.2, R + 3.1],
    [22.2, -75.8, 26.3, -68.4, R + 2.6],
    [-25.5, -75.9, -21.6, -68.4, R + 2.6],
  ]) {
    const o = rect(x0, z0, x1, z1);
    wall(B, mat, o, x0 > -10 && x1 < 10 && z1 < -45 && z1 > -60 ? R : -5, top, { top, color: c });
    flat(B, o, top, ROOF);
    if (fine) coping(B, o, top, edge);
  }
}

function build(B, api) {
  foliage(B);
  const green = api.year >= GREEN;
  masses(B, true, green);
  for (const D of DOMES) dome(B, D, green, true);
  gallery(B, 1);
  gallery(B, -1);
  facadeSouth(B, green);
  portal(B, green, api);

  // sides no photo shows: a few of the same slit windows, nothing more
  const side = (x, s, z0, z1, y, pic = P.strip) =>
    B.quad(
      'araGlass',
      [x, y, z0],
      [x, y, z1],
      [x, y + 0.9, z1],
      [x, y + 0.9, z0],
      [s, 0, 0],
      STONE,
      uvr(pic, 0, Math.min(1, Math.abs(z1 - z0) / 5)),
    );
  for (const y of [R - 9.6, R - 4.6]) {
    for (const z of [-45, -53, -61]) {
      side(-21.64, -1, z - 4, z, y);
      side(22.24, 1, z - 4, z, y);
    }
    for (const z of [-46, -54, -62, -70]) {
      side(69.74, 1, z - 4, z, y);
      side(55.96, -1, z - 4, z, y);
    }
    side(69.74, 1, -19, -15, y);
  }
  // the terrace inside the east wing
  for (const [a, b] of [
    [-24, -19],
    [-17, -12],
    [-10, -7],
  ])
    side(43.36, -1, a, b, R - 6.9);
  for (const x of [22, 28, 34, 39]) pane(B, x, x + 3.6, R - 5, R - 4.55, -25.16, P.strip, 0, 0.8);
  // the one-storey kitchen block in the yard
  const g = api.ground(43, -60);
  box(B, 34.4, -76.2, 48.6, -46.7, g - 2, g + 3.8, '#c9c4b8', 'conc');
  box(B, 48.5, -68, 52.6, -46.7, g - 2, g + 3.8, '#c9c4b8', 'conc');

  // small floodlights along the roof edges
  if (green)
    for (const [x, z, y] of [
      ...[16, 36, 56, 76].map((a) => [...rim(a * deg, RG - 0.15), R - 1.95]),
      ...[-18, -10, 9, 15, 21].map((x) => [x, -0.9, R + 0.1]),
      ...[47, 54, 61, 67].map((x) => [x, -0.9, R + 0.1]),
    ]) {
      B.box('plain', x, y, z, 0.07, 0.3, 0.07, '#55585a', 'b');
      B.box('plain', x, y + 0.26, z + 0.22, 0.42, 0.22, 0.34, '#8f9494');
    }
  forecourt(B, api, green);
}

const POTS = [
  [-27.8, 19.6],
  [-16.8, 19.6],
  [23.1, 19.3],
  [35.5, 18.9],
  [47.8, 18.7],
];
const PINES = [
  [-32, 15.6, 3],
  [-22.4, 15.4, 3.6],
  [-12, 15.6, 2.8],
  [12.6, 16.6, 3.8],
  [17.2, 16.2, 3],
  [29.4, 16.4, 3.4],
  [41.8, 16.2, 2.7],
];
function forecourt(B, { ground, year }, green) {
  // the round seats of stone with a flower bed in each: their places are on the map and in the old aerial
  for (const [x, z] of POTS) {
    const g = ground(x, z),
      o = arc(x, z, 3.9, 100 * deg, 260 * deg, 14),
      i = grow(o, -0.45, false),
      y = g + 0.6;
    wall(B, 'plain', o, g - 0.8, y, { closed: false, color: '#a39a8f' });
    wall(B, 'plain', i.slice().reverse(), g - 0.8, y, { closed: false, color: '#a39a8f' });
    shelf(B, o, i, y, 1, '#b8a99d', false, 'plain');
    for (const e of [0, o.length - 1])
      B.quad(
        'plain',
        [o[e][0], g - 0.8, o[e][1]],
        [i[e][0], g - 0.8, i[e][1]],
        [i[e][0], y, i[e][1]],
        [o[e][0], y, o[e][1]],
        [0, 0, 1],
        '#a39a8f',
      );
    flowers(B, x, z, 1.5, g);
  }
  flowers(B, 0.1, 28.4, 1.6, ground(0.1, 28.4));
  if (green) for (const [x, z, h] of PINES) pine(B, x, z, ground(x, z), h);
  // black five-lantern posts of the 1980s
  if (year < GREEN)
    for (const x of [-34, -11.5, 11.5, 34, 58]) {
      const z = 22.5,
        g = ground(x, z),
        iron = '#23211f';
      B.cyl('plain', x, g, z, 0.26, 0.5, iron, 8, 0.14);
      B.cyl('plain', x, g + 0.5, z, 0.09, 3.3, iron, 7, 0.06);
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI) / 2 + 0.4,
          d = k < 4 ? 0.62 : 0,
          lx = x + Math.sin(a) * d,
          lz = z + Math.cos(a) * d,
          y = g + (k < 4 ? 3.1 : 3.85);
        if (d) bar(B, [x, y - 0.35, z], [lx, y, lz], 0.06, iron);
        B.quad('plain', [lx - 0.2, y, lz], [lx, y, lz - 0.2], [lx + 0.2, y, lz], [lx, y, lz + 0.2], [0, -1, 0], iron);
        B.cyl('lamp', lx, y, lz, 0.13, 0.42, '#fff', 4, 0.23);
        B.cyl('plain', lx, y + 0.42, lz, 0.3, 0.22, iron, 4, 0.03);
      }
    }
}
/* Leaves on cards. The game's own sprays are not handed to the landmarks, so this is a small sheet painted the same way:
   on the left a spray of pine needles, on the right the leaves of a rose with a few small blooms. */
const LEAF = 'araLeaf';
function sprays(g, W, H) {
  const q = seeded(53),
    k = H / 128;
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round';
  const line = (c, w, x0, y0, x1, y1) => {
    g.strokeStyle = c;
    g.lineWidth = w * k;
    g.beginPath();
    g.moveTo(x0 * k, y0 * k);
    g.lineTo(x1 * k, y1 * k);
    g.stroke();
  };
  // a shoot from the lower edge with side shoots, needles all along them, the tips lighter
  const shoot = (x, y, a, l) => {
    const X = x + Math.sin(a) * l,
      Y = y - Math.cos(a) * l;
    line('#57483a', 1.6, x, y, X, Y);
    const n = Math.round(l * 2.6);
    for (let i = 0; i < n; i++) {
      const t = (i + q()) / n,
        s = i % 2 ? 1 : -1,
        b = a + s * (0.45 + q() * 0.5),
        d = 9 + q() * 7,
        v = 105 + t * 70 + q() * 55,
        px = x + (X - x) * t,
        py = y + (Y - y) * t;
      line(
        `rgb(${(v * 0.7) | 0},${(v * 0.9) | 0},${(v * 0.58) | 0})`,
        1.5,
        px,
        py,
        px + Math.sin(b) * d,
        py - Math.cos(b) * d,
      );
    }
  };
  shoot(64, 124, 0, 104);
  for (const [y, l] of [
    [104, 46],
    [82, 44],
    [60, 34],
    [42, 22],
  ])
    for (const s of [-1, 1]) shoot(64, y, s * (0.85 + q() * 0.2), l);
  // the rose: thin stems, leaves, then blooms
  for (let i = 0; i < 9; i++) line('#4c4a30', 1.4, 192 + (i - 4) * 3, 127, 192 + (i - 4) * 12, 34 + q() * 30);
  for (let i = 0; i < 520; i++) {
    const y = 14 + Math.pow(q(), 0.8) * 112,
      w = 56 * Math.sqrt(Math.max(0, 1 - ((y - 70) / 60) ** 2)) + 8,
      x = 192 + (q() * 2 - 1) * Math.min(58, w),
      v = 95 + (i / 520) * 85 + q() * 40;
    g.fillStyle = `rgb(${(v * 0.62) | 0},${(v * 0.92) | 0},${(v * 0.45) | 0})`;
    g.beginPath();
    g.ellipse(x * k, y * k, 4.4 * k, 2.4 * k, q() * 3.1, 0, 6.3);
    g.fill();
  }
  for (let i = 0; i < 13; i++) {
    const x = 192 + (q() * 2 - 1) * 42,
      y = 18 + q() * 58;
    for (const [c, r] of [
      ['#b02438', 4],
      ['#e04a58', 2.6],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x * k, (y - (3.6 - r) * 0.5) * k, r * k, 0, 6.3);
      g.fill();
    }
  }
}
/* index.js builds the batch with the game's materials after build(): ours joins them at that moment. It is the plain
   material, so it takes snow like everything else, with the picture cut out along its leaves. */
function foliage(B) {
  B.build = function (mats, parent, opt) {
    if (!mats[LEAF]) {
      const m = (mats[LEAF] = mats.plain.clone());
      m.onBeforeCompile = mats.plain.onBeforeCompile;
      m.customProgramCacheKey = mats.plain.customProgramCacheKey;
      m.map = canvasTex(512, 256, sprays, false);
      m.alphaTest = 0.35;
      m.side = 2; // both
    }
    return Batch.prototype.build.call(this, mats, parent, opt);
  };
}
/* a card standing on a, its middle line running to b, w wide; lit as from the open sky */
function card(B, a, b, w, side, half, color) {
  const [u0, u1] = half ? [0.505, 0.995] : [0.005, 0.495],
    p = (q, s) => [q[0] + side[0] * w * s, q[1] + side[1] * w * s, q[2] + side[2] * w * s];
  B.quad(LEAF, p(a, -0.5), p(a, 0.5), p(b, 0.5), p(b, -0.5), [0.05, 1, 0.12], color, [
    u0,
    0.01,
    u1,
    0.01,
    u1,
    0.99,
    u0,
    0.99,
  ]);
}
/* a young pine: loose whorls of shoots that rise at the tips, daylight between them */
function pine(B, x, z, g, h) {
  const q = seeded(Math.round(900 + x * 31 + z * 7));
  B.cyl('plain', x, g - 0.2, z, 0.07, h * 0.86, '#5a4a3a', 5, 0.02);
  const T = 7;
  for (let k = 0; k < T; k++) {
    const f = k / T,
      n = k < 4 ? 6 : 5,
      l = h * (0.36 * (1 - f * 0.72)) * (0.88 + q() * 0.24);
    for (let i = 0; i < n; i++) {
      const a = ((i + q() * 0.5) / n) * Math.PI * 2 + k * 0.7,
        y = g + h * (0.1 + f * 0.72) + q() * 0.12,
        rise = 0.3 + f * 0.75 + q() * 0.2,
        c = Math.cos(rise) * l,
        roll = (q() - 0.5) * 1.1,
        v = Math.round(168 + f * 70 + q() * 17);
      card(
        B,
        [x + Math.sin(a) * 0.04, y, z + Math.cos(a) * 0.04],
        [x + Math.sin(a) * c, y + Math.sin(rise) * l, z + Math.cos(a) * c],
        l * 0.8,
        [Math.cos(a) * Math.cos(roll), Math.sin(roll), -Math.sin(a) * Math.cos(roll)],
        0,
        `rgb(${v},${v},${v})`,
      );
    }
  }
  for (const a of [0.4, 1.97])
    card(B, [x, g + h * 0.74, z], [x, g + h, z], h * 0.2, [Math.cos(a), 0, Math.sin(a)], 0, '#ffffff');
}
/* a round bed of rose bushes, set by the golden angle so that they never form rows */
function flowers(B, x, z, r, g) {
  const q = seeded(Math.round(700 + x * 13 + z * 5));
  B.cyl('plain', x, g - 0.5, z, r + 0.2, 0.66, '#a39a8f', 16);
  B.cyl('plain', x, g + 0.1, z, r + 0.02, 0.1, '#51463a', 16);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      d = Math.sqrt((i + 0.3) / 11) * (r - 0.25),
      u = x + Math.sin(a) * d,
      v = z + Math.cos(a) * d,
      h = 0.62 + q() * 0.34;
    for (let k = 0; k < 3; k++) {
      const b = i + (k * Math.PI) / 3,
        s = Math.round(190 + q() * 60);
      card(
        B,
        [u, g + 0.14, v],
        [u + Math.sin(b) * 0.08, g + 0.14 + h, v + Math.cos(b) * 0.08],
        h * 1.05,
        [Math.cos(b), 0, -Math.sin(b)],
        1,
        `rgb(${s},${s},${s})`,
      );
    }
  }
}

/* from about 300 m: the same walls in one colour and six smooth domes */
function far(B, api) {
  const green = api.year >= GREEN;
  masses(B, false, green);
  for (const D of DOMES) dome(B, D, green, false);
  for (const k of [1, -1]) {
    const o = Array.from({ length: 9 }, (_, i) => rim((-2 + i * 13) * deg, RG)),
      p = k > 0 ? o : o.map(([x, z]) => [x, 2 * C[1] - z]).reverse(),
      i = grow(p, -3, false);
    for (const [y0, y1] of [
      [R - 12.1, R - 9.8],
      [R - 8.2, R - 2],
    ]) {
      wall(B, 'plain', p, y0, y1, { closed: false, color: '#dcd8cf' });
      shelf(B, p, i, y1, 1, ROOF, false);
    }
  }
  wall(B, 'plain', BLOCK, FOOT, R - 2, { closed: false, color: '#dcd8cf' });
  flat(B, BLOCK, R - 2, ROOF);
  box(B, -6.6, -32.7, 6.6, -2.4, FOOT - 5, R - 2.05, ROOF);
  const arch = arc(0, 0, 2.8, -90 * deg, 90 * deg, 8).map(([x, y]) => [x, DECK + 3.6 + y, 0.45]);
  B.quad('plain', [-2.8, DECK, 0.45], [2.8, DECK, 0.45], arch[8], arch[0], [0, 0, 1], '#6b675f');
  for (let i = 0; i < 8; i += 2)
    B.quad('plain', [0, DECK + 3.6, 0.45], arch[i], arch[i + 1], arch[i + 2], [0, 0, 1], '#6b675f');
  box(B, -7, -1, 7, 8, -3, DECK, GRANITE);
}

const loop = (pts, closed = true) =>
  pts.slice(closed ? 0 : 1).map((p, i) => (closed ? [...p, ...pts[(i + 1) % pts.length]] : [...pts[i], ...p]));
export default {
  id: 'arasan-baths',
  x: 448.3,
  z: -323.6,
  yaw: 0.0892,
  skins: Object.fromEntries(
    ['w50568028', ...Array.from({ length: 26 }, (_, i) => 'w14602079' + (45 + i))].map((k) => [k, null]),
  ),
  floors: [
    { x0: -6.35, x1: 6.35, z0: -4, z1: 7.6, h0: DECK, h1: DECK },
    { x0: -6.35, x1: 6.35, z0: 7.6, z1: 10.12, h0: DECK, h1: DECK - 1.12 },
    { x0: -6.35, x1: 6.35, z0: 10.12, z1: 11.4, h0: DECK - 1.2, h1: DECK - 1.3 },
    { x0: -6.35, x1: 6.35, z0: 11.4, z1: 14.1, h0: DECK - 1.3, h1: 0.45 },
  ],
  walls: [
    ...loop(grow(WEST, -0.3, true)),
    ...loop(
      grow(
        [
          ...rect(6.6, -32.7, 69.7, -0.8),
          ...arc(69.7, -24.2, 2.8, Math.PI, 0, 6),
          ...arc(69.7, -9.8, 2.8, Math.PI, 0, 6),
        ],
        -0.3,
        true,
      ),
    ),
    ...loop(grow(NORTH, -0.3, true)),
    ...loop(grow(ARM, -0.3, true)),
    ...loop(rect(-16, -39.4, 16.5, -32.9)),
    ...loop(rect(56.3, -40.7, 69.4, -32.7)),
    ...loop(rect(22, -75.5, 26, -68.7)),
    ...loop(rect(-25.2, -75.6, -21.6, -68.7)),
    ...loop(rect(34.7, -75.9, 48.3, -47)),
    ...loop(rect(48, -67.7, 52.3, -47)),
    ...DOMES.slice(4).flatMap((D) => loop(arc(D.x, D.z, 8.8, 0, -Math.PI * 2, 20), false)),
    [-2.5, -91.7, 3.4, -91.7],
    // the portal: both piers, the niche, the glass
    ...[-1, 1].flatMap((s) => [
      [s * 3.3, 0.1, s * 5.4, -0.6],
      [s * 5.5, -0.8, s * 6.5, -2],
      [s * 3.1, 0.2, s * 2.95, -4],
      [s * 6.75, -0.4, s * 6.75, 13.9],
    ]),
    [-2.6, -4.3, 2.6, -4.3],
    ...POTS.flatMap(([x, z]) => loop(arc(x, z, 3.65, 100 * deg, 260 * deg, 8), false)),
    ...[...POTS, [0.1, 28.4]].map(([x, z]) => [x - 0.8, z, x + 0.8, z]),
  ],
  facades: { araStone: stone, araRock: rock, araDome: metal, araGran: granite, araGlass: sheet },
  build,
  far,
};
