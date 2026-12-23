/* House of Officers (1978, north wing 1985) on Zenkov St, closing the Park of the 28 Panfilov Guardsmen, and beside
   it Zenkov's wooden house of 1908, now the Museum of Folk Musical Instruments. See docs/sights/house-of-officers.md.
   Heights measured on reference/house-of-officers/front-2019-01.jpg against the 22 m wide passage of OpenStreetMap.
   Frame: origin in the middle of the passage on the park face; local x south along that face, z west into the park.
   The spruces are the game's own map trees (near and far detail come with them), grown and tinted here, each round a
   solid cone of boughs that runs up to one point.
   ESTIMATED: every height, the depth of the columns (four rows of four), the relief's exact shape, the end walls, the
   extent and colour of the brick paving, the east face (as the west; the 2025 relief "Courage" is left out, its look is unknown), the stair and forecourt sizes,
   the spruces and the bank they stand on right of the steps, the kerbs, lamps, the Afghan war memorial (a plain block on
   its mapped footprint; its look is unknown) and everything behind the museum's front. */
import { Color, ShapeUtils, Vector2 } from 'three';
import { glass, lit, part } from '../city.js';
import { KERB } from '../map.js';
import { W } from '../world.js';

const OX = 1139.7,
  OZ = -373,
  YAW = -1.4774;

const STONE = '#d6d0c2',
  PALE = '#c6c0b4',
  BAND = '#cfc9bb',
  DARK = '#4a4845',
  BRONZE = '#2e3437',
  BRONZE2 = '#353b3d',
  GOLD = '#d8ac4c',
  GRANITE = '#6a5e5c',
  WOOD = '#7a3f26',
  SHADE = '#4a2618',
  CARVE = '#9a5a38',
  ROOF = '#2f5a4c',
  PLINTH = '#6e625a';

const T = 4, // the passage floor above the ground in front of it
  A0 = T + 15.8, // under the overhanging attic
  A1 = T + 22.3, // its parapet
  MID = 2.1; // the landing between the two flights

/* ---------- painted sheets ---------- */
let seed = 5;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
function stone(g, W, H, base, sw, sh) {
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  for (let y = 0, r = 0; y < H; y += sh, r++)
    for (let x = (r % 2) * (sw / 2) - sw; x < W; x += sw) {
      const k = rnd();
      g.fillStyle = k < 0.5 ? `rgba(255,252,240,${k * 0.22})` : `rgba(70,60,45,${(k - 0.5) * 0.2})`;
      g.fillRect(x + 1, y + 1, sw - 2, sh - 2);
      g.fillStyle = 'rgba(60,50,35,.2)';
      g.fillRect(x, y, sw, 1);
      g.fillRect(x, y, 1, sh);
    }
}
/* eight bays of 2.2 m, 6.5 m high: one narrow window each, a little below the middle */
function attic(g, e, W, H) {
  stone(g, W, H, STONE, 24, 22);
  const b = W / 8,
    m = H / 6.5;
  for (let i = 0; i < 8; i++) {
    const x = i * b + b * 0.3,
      w = b * 0.4,
      y = H - 4.3 * m;
    part(g, '#e4dfd2', 170, x - 4, y - 5, w + 8, 2.8 * m + 10);
    glass(g, x, y, w, 2.8 * m, '#8b8f90', 1);
    lit(e, x, y, w, 2.8 * m, 0.3);
  }
}
/* the same slabs without windows: over the passage */
function blank(g, e, W, H) {
  stone(g, W, H, STONE, 24, 22);
}
/* dark gabbro: eight bays of 2.2 m, three floors of 3.4 m */
function base(g, e, W, H) {
  stone(g, W, H, '#55524e', 30, 20);
  const b = W / 8,
    f = H / 3;
  for (let j = 0; j < 3; j++) {
    part(g, '#6d6963', 150, 0, j * f, W, 6);
    for (let i = 0; i < 8; i++) {
      const x = i * b + b * 0.2,
        y = j * f + f * 0.24;
      glass(g, x, y, b * 0.6, f * 0.58, '#9a9a94', 2);
      lit(e, x, y, b * 0.6, f * 0.58, 0.22);
    }
  }
}
/* the floor in the deep shadow of the attic: dark stone with a few dull windows, 13.2 m to a sheet. Painted without
   glass(), so that it does not mirror the sky */
function glazed(g, e, W, H) {
  stone(g, W, H, '#262422', 32, 24);
  const m = W / 13.2;
  for (const [x, w, tone] of [
    [1.2, 2.6, '#2c3336'],
    [5.6, 2.6, '#343a3b'],
    [9.7, 1.7, '#282e31'],
  ]) {
    const y = H * 0.16,
      h = H * 0.68;
    part(g, '#4e4b46', 120, x * m - 4, y - 4, w * m + 8, h + 8);
    part(g, tone, 90, x * m, y, w * m, h);
    part(g, '#4e4b46', 120, (x + w * 0.62) * m, y, 4, h);
    lit(e, x * m, y, w * m, h, 0.4);
  }
}
/* upright boards of the wooden house, 2 m square */
function boards(g, e, W, H) {
  g.fillStyle = WOOD;
  g.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 16) {
    const k = rnd();
    g.fillStyle = k < 0.5 ? `rgba(0,0,0,${k * 0.3})` : `rgba(255,170,90,${(k - 0.5) * 0.22})`;
    g.fillRect(x, 0, 16, H);
    part(g, '#4a2414', 70, x, 0, 2, H);
    g.fillStyle = 'rgba(255,190,130,.25)';
    g.fillRect(x + 2, 0, 1, H);
  }
}
/* two tall windows in carved frames: the left half of the sheet is lit at night, the right half is not */
function casement(g, e, W, H) {
  for (let i = 0; i < 2; i++) {
    const x = (i * W) / 2,
      w = W / 2;
    g.fillStyle = CARVE;
    g.fillRect(x, 0, w, H);
    part(g, SHADE, 80, x + 6, H * 0.04, w - 12, H * 0.92);
    glass(g, x + 18, H * 0.11, w - 36, H * 0.79, '#8a4a2c', 2);
    for (const y of [0.45, 0.68]) part(g, '#8a4a2c', 100, x + 18, H * y, w - 36, 5);
    for (let k = 10; k < w - 8; k += 14) part(g, '#b87048', 160, x + k, H * 0.015, 7, 7);
    if (!i) lit(e, x + 18, H * 0.11, w - 36, H * 0.79, 1);
  }
}

/* ---------- shapes ---------- */
/* a wall from a to b ([x, z]), facing out to the left of that direction */
function wall(B, mat, a, b, y0, y1, color = '#fff', tw = 0, th = 1, vy = y0) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dx, dz);
  if (l < 0.02) return;
  const u = tw ? l / tw : 1,
    v0 = (y0 - vy) / th,
    v1 = (y1 - vy) / th;
  B.quad(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [-dz / l, 0, dx / l], color, [
    0,
    v0,
    u,
    v0,
    u,
    v1,
    0,
    v1,
  ]);
}
const tri = (B, a, b, c, hint, color) => {
  B.quad('plain', a, b, c, c, hint, color);
  B.buf('plain', 0, 0).i.length -= 3; // the empty second half of the quad
};
function cap(B, ring, y, up, color) {
  const pts = ring.map((p) => new Vector2(p[0], p[1]));
  for (const f of ShapeUtils.triangulateShape(pts, [])) {
    const [a, b, c] = f.map((i) => [ring[i][0], y, ring[i][1]]);
    tri(B, a, b, c, [0, up, 0], color);
  }
}
/* move every edge of an anticlockwise-seen ring inwards by d */
function inset(ring, d) {
  const n = ring.length,
    norm = ring.map((a, i) => {
      const b = ring[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
  return ring.map((p, i) => {
    const a = norm[(i + n - 1) % n],
      b = norm[i],
      k = d / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
  });
}
const around = (B, mat, ring, y0, y1, color, tw, th, vy) =>
  ring.forEach((a, i) => wall(B, mat, a, ring[(i + 1) % ring.length], y0, y1, color, tw, th, vy));
function slab(B, ring, y0, y1, color, under = color) {
  around(B, 'plain', ring, y0, y1, color);
  cap(B, ring, y1, 1, color);
  cap(B, ring, y0, -1, under);
}
/* points every `step` metres along the edges of a ring, with the outward direction; short edges are skipped */
function along(ring, step, f) {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      l = Math.hypot(dx, dz),
      n = Math.round(l / step);
    if (l < 6) return;
    for (let k = 0; k <= n; k++) f(a[0] + (dx * k) / n, a[1] + (dz * k) / n, -dz / l, dx / l, dx / l, dz / l);
  });
}
/* an upright strip standing d proud of a wall, w wide; wedge: comes to an edge in the middle */
function fin(B, x, z, nx, nz, tx, tz, w, d, y0, y1, color, wedge) {
  const p = (s, o) => [x + tx * s + nx * o, z + tz * s + nz * o],
    pts = wedge
      ? [p(-w / 2, -0.05), p(0, d), p(w / 2, -0.05)]
      : [p(-w / 2, -0.05), p(-w / 2, d), p(w / 2, d), p(w / 2, -0.05)];
  for (let i = 0; i < pts.length - 1; i++) wall(B, 'plain', pts[i], pts[i + 1], y0, y1, color);
  if (!wedge)
    tri(B, [pts[0][0], y0, pts[0][1]], [pts[1][0], y0, pts[1][1]], [pts[2][0], y0, pts[2][1]], [0, -1, 0], color);
}

/* ---------- the House ---------- */
/* seen from above with z towards you these run anticlockwise, so that wall() faces outwards */
const SOUTH = [
  [34, 0],
  [38.9, 0.3],
  [41.8, 1.2],
  [104.3, 36.5],
  [104.7, 16.1],
  [50.7, -14.7],
  [46.9, -16.5],
  [43.3, -17.5],
  [36.6, -18.6],
];
const MAIN = [[-42.6, -18.1], [-42.6, 0], ...SOUTH],
  LOWN = [
    [-42.6, -18.1],
    [-42.6, 0],
    [-11, 0],
    [-11, -18.1],
  ],
  LOWS = [[11, -18.2], [11, 0], ...SOUTH],
  LINK = [
    [-75.5, -17.5],
    [-75.5, -0.6],
    [-42.6, -0.6],
    [-42.6, -17.5],
  ],
  NORTH = [
    [-122.5, -18.3],
    [-122.5, 0],
    [-75.5, 0],
    [-75.5, -18.3],
  ];
const COLX = [-9.9, -3.3, 3.3, 9.9],
  COLZ = [-1, -6.3, -11.7, -17];

/* dark stone, the balcony band and the glazed floor under an attic; `drop` lowers the newer north wing */
const BASE = T + 10.2, // the top of the dark stone
  SILL = BASE + 2.7; // the top of the balcony band: under 3 m of glazing shows above it
function lower(B, ring, drop) {
  const d = inset(ring, 1.2),
    g = inset(ring, 3.6),
    top = BASE - drop;
  around(B, 'hoBase', d, -7, top, '#fff', 17.6, 10.2, top - 10.2);
  along(d, 2.2, (x, z, nx, nz, tx, tz) => fin(B, x, z, nx, nz, tx, tz, 0.6, 0.5, -7, top, DARK, true));
  slab(B, inset(ring, 0.25), top, SILL - drop, BAND, '#8d877b');
  around(B, 'hoGlass', g, SILL - drop, A0 - drop, '#fff', 13.2, A0 - SILL, SILL - drop);
}
/* the walls of an attic: a window in every bay, but plain slabs over the passage, under the relief */
const BLANK = [-14, 14.6];
function atticWalls(B, ring, y0, y1) {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if (Math.min(a[0], b[0]) > BLANK[0] || Math.max(a[0], b[0]) < BLANK[1])
      return wall(B, 'hoAttic', a, b, y0, y1, '#fff', 17.6, 6.5, y0);
    const [p, q] = (a[0] < b[0] ? BLANK : [BLANK[1], BLANK[0]]).map((x) => [
      x,
      a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]),
    ]);
    wall(B, 'hoAttic', a, p, y0, y1, '#fff', 17.6, 6.5, y0);
    wall(B, 'hoStone', p, q, y0, y1, '#fff', 17.6, 6.5, y0);
    wall(B, 'hoAttic', q, b, y0, y1, '#fff', 17.6, 6.5, y0);
  });
}
function atticRing(B, ring, drop) {
  const y0 = A0 - drop,
    y1 = A1 - drop;
  atticWalls(B, ring, y0, y1);
  along(ring, 2.2, (x, z, nx, nz, tx, tz) => {
    if (!(x > BLANK[0] + 0.3 && x < BLANK[1] - 0.3 && Math.abs(nz) > 0.9))
      fin(B, x, z, nx, nz, tx, tz, 0.24, 0.14, y0, y1, '#ddd8ca');
  });
  slab(B, inset(ring, -0.16), y1, y1 + 0.25, '#c4beb0', '#948e82');
  cap(B, ring, y1 + 0.27, 1, '#77736b');
  cap(B, ring, y0, -1, '#4f4b45');
}

/* The relief: two broad cloths of banners, near black. Outline and folds after front-2019-01 and officers-2007. */
const CREST = [
  [0, 6.85],
  [1.2, 6.75],
  [2.1, 6.0],
  [3.2, 5.5],
  [4.4, 5.75],
  [5.6, 6.55],
  [6.3, 6.95],
  [6.9, 6.55],
  [7.4, 6.8],
  [8, 6.4],
];
/* the upright folds: from here outwards, wider towards the south (right) end, each with its own top and depth */
const UPRIGHT = { 1: [4.7, 5.45, 6.25, 6.85, 7.5, 8], [-1]: [6.2, 6.95, 7.5, 8] },
  TOPS = [0.1, 0.55, -0.15, 0.3, -0.35],
  DEEP = [1.25, 1.5, 1.1, 1.35, 0.95];
const pleat = (u) => {
  const e = UPRIGHT[u < 0 ? -1 : 1],
    a = Math.abs(u);
  if (a < e[0]) return null;
  const k = Math.min(
    e.length - 2,
    e.findLastIndex((v) => v <= a),
  );
  return [k, (a - e[k]) / (e[k + 1] - e[k])];
};
const crest = (u) => {
  const a = Math.abs(u),
    i = Math.max(
      1,
      CREST.findIndex((p) => p[0] >= a),
    ),
    [p, q] = [CREST[i - 1], CREST[i]],
    f = pleat(u);
  return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]) + (f ? TOPS[f[0]] : 0);
};
const hem = (a) => 0.5 * (a / 8) ** 2; // the gently curved lower edge
const HUB = 3.55, // the middle of the wreath above the lower edge
  RING = 2.05; // the cloth lies flat behind it
/* how far the cloth stands out: heavy folds of unequal width that fall away from the wreath, and upright ones outside */
function fold(u, h) {
  const f = pleat(u);
  if (f) return 0.3 + (DEEP[f[0]] - 0.3) * Math.sin(Math.PI * Math.min(1, 0.08 + f[1] * 0.92)) ** 0.7;
  if (Math.hypot(u, h - HUB) < RING) return 0.22;
  const a = Math.abs(u),
    s = Math.sign(u),
    p = h * 1.75 + 0.55 * a + 0.75 * Math.sin(h * 1.1 + u * 0.8) + 0.35 * Math.sin(a * 1.9 + s) + s * 0.5,
    big = 0.5 + 0.3 * Math.sin(u * 1.3 + h * 0.9);
  return 0.3 + big * Math.abs(Math.sin(p)) ** 0.7 + 0.12 * Math.sin(p * 2.3 + a);
}

function relief(B) {
  const y = T + 18.6,
    z = 0.12,
    NU = 96,
    NV = 26;
  const at = (i, j) => {
    const u = -8 + (16 * i) / NU,
      a = Math.abs(u),
      h = hem(a) + ((crest(u) - hem(a)) * j) / NV;
    return [u, y + h, z + fold(u, h)];
  };
  const flat = (p) => [p[0], p[1], z];
  for (let i = 0; i < NU; i++) {
    for (let j = 0; j < NV; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
        // ridges catch the light and the grooves are black
        m = (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4 - z,
        c = m < 0.4 ? '#1c2022' : m < 0.6 ? '#2b3133' : m < 0.85 ? '#3b4346' : m < 1.1 ? '#495256' : '#566064';
      B.quad('plain', ...q, [0, 0, 1], c);
      // never facing up, so that winter snow does not stripe it
      const N = B.buf('plain', 0, 0).n;
      for (let v = N.length - 12; v < N.length; v += 3) {
        const y1 = Math.max(-0.28, Math.min(0.28, N[v + 1] * 0.5)),
          k = Math.sqrt((1 - y1 * y1) / Math.max(1e-6, N[v] ** 2 + N[v + 2] ** 2));
        N[v] *= k;
        N[v + 1] = y1;
        N[v + 2] *= k;
      }
    }
    for (const [j, up] of [
      [0, -1],
      [NV, 1],
    ])
      B.quad('plain', at(i, j), at(i + 1, j), flat(at(i + 1, j)), flat(at(i, j)), [0, up, 0], BRONZE);
  }
  for (let j = 0; j < NV; j++)
    for (const [i, side] of [
      [0, -1],
      [NU, 1],
    ])
      B.quad('plain', at(i, j), at(i, j + 1), flat(at(i, j + 1)), flat(at(i, j)), [side, 0, 0], BRONZE);
  // the three stacked bars at each side, a little above the lower edge
  for (const s of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const d = [0.95, 0.8, 0.9][k];
      B.box('plain', s * (9.75 - k * 0.08), y + 0.6 + k * 0.7, z + d / 2, 3.9, 0.56, d, k === 1 ? '#252a2c' : BRONZE);
    }
  // the wreath: a thick round garland of leaves, its edges a little lighter than the cloth
  const cy = y + HUB,
    N = 36;
  const ring = (k, r, f) => {
    const t = (k / N) * Math.PI * 2;
    return [Math.sin(t) * r, cy + Math.cos(t) * r, z + f];
  };
  for (let k = 0; k < N; k++) {
    const t = ((k + 0.5) / N) * Math.PI * 2,
      out = [Math.sin(t), Math.cos(t), 0],
      back = out.map((v) => -v),
      // leaf tips: every other point of both edges stands out
      o = (i) => (i % 2 ? 2.36 : 2.02),
      n = (i) => (i % 2 ? 1.5 : 1.62),
      band = (r0, f0, r1, f1, hint, c) =>
        B.quad(
          'plain',
          ring(k, r0(k), f0),
          ring(k + 1, r0(k + 1), f0),
          ring(k + 1, r1(k + 1), f1),
          ring(k, r1(k), f1),
          hint,
          c,
        );
    band(n, 1.3, () => 1.82, 1.62, [0, 0, 1], k % 2 ? '#59646a' : '#3c4548');
    band(() => 1.82, 1.62, o, 1.3, [0, 0, 1], k % 2 ? '#48535a' : '#727f84');
    band(o, 1.3, o, 0.2, out, '#262b2d');
    band(n, 1.3, n, 0.2, back, '#262b2d');
  }
  // the ribbon below it
  B.box('plain', 0, y - 0.1, z + 0.55, 0.9, 1.8, 1.0, '#252a2c');
  // the gold star
  const c = [0, cy, z + 1.6],
    pt = (k, f) => {
      const a = (k * Math.PI) / 5,
        r = k % 2 ? 0.49 : 1.25;
      return [Math.sin(a) * r, cy + Math.cos(a) * r, f];
    };
  for (let k = 0; k < 10; k++) {
    tri(B, c, pt(k, z + 1.35), pt(k + 1, z + 1.35), [0, 0, 1], k % 2 ? GOLD : '#b98f34');
    B.quad(
      'plain',
      pt(k, z + 0.7),
      pt(k + 1, z + 0.7),
      pt(k + 1, z + 1.35),
      pt(k, z + 1.35),
      [pt(k, 0)[0], pt(k, 0)[1] - cy, 0],
      '#8a6a28',
    );
  }
  // two thin rods and the flag
  for (const s of [-1, 1]) B.cyl('plain', s * 2.9, y + 5.2, z + 0.3, 0.05, 3.2, '#2a2c2e', 4);
  B.cyl('plain', 0, y + 6.5, -0.4, 0.11, 6.2, '#6f7476', 6, 0.05);
  B.box('plain', 0, y + 12.6, -0.4, 0.3, 0.3, 0.3, GOLD);
  B.box('plain', 1.2, y + 10.9, -0.4, 2.3, 1.4, 0.05, '#2fb3c4');
}

function passage(B) {
  // columns, four rows of four
  for (const z of COLZ)
    for (const x of COLX) {
      B.box('plain', x, T, z, 0.9, A0 - T, 0.9, PALE);
      B.box('plain', x, T, z, 1.1, 0.3, 1.1, '#8d877b');
    }
  // the bridge: stone band, a strip of small windows, a ribbed dark ceiling
  const x = 11,
    y = T + 11.2;
  for (const [z, s] of [
    [-2.1, 1],
    [-16.1, -1],
  ]) {
    B.box('plain', 0, y, z, 2 * x, 2.2, 0.3, BAND);
    B.box('plain', 0, y + 2.2, z - s * 0.2, 2 * x, A0 - y - 2.2, 0.1, '#1d252b');
    for (let u = -x; u <= x; u += 0.92) B.box('plain', u, y + 2.2, z - s * 0.05, 0.12, 1.6, 0.15, '#b9b4a8');
    B.box('plain', 0, y + 3.8, z, 2 * x, A0 - y - 3.8, 0.3, BAND);
    B.box('plain', 0, y + 3, z - s * 0.08, 2 * x, 0.08, 0.1, '#b9b4a8');
  }
  B.box('plain', 0, y + 0.45, -9.1, 2 * x, 0.2, 13.8, '#3d3a35');
  for (let u = -x + 0.5; u <= x; u += 1.5) B.box('plain', u, y, -9.1, 0.3, 0.5, 13.8, '#6c675e', 't');
  for (let z = -13.5; z <= -4; z += 3) B.box('plain', 0, y + 0.05, z, 2 * x, 0.4, 0.3, '#6c675e', 't');
  // the plain beam under the relief
  B.box('plain', 0, A0, 0.05, 22.4, 3, 0.2, '#bdb7a9');
  for (const z of [-9]) B.box('plain', 0, A1, z, 22.4, 1.9, 18.4, STONE);
}

/* a flight of steps between x0 and x1, from z0 at height y0 down to z1 at height y1 */
function flight(B, x0, x1, z0, y0, z1, y1, n) {
  const d = (z1 - z0) / n,
    x = (x0 + x1) / 2,
    w = x1 - x0;
  for (let i = 0; i < n; i++) {
    const h = y0 + ((y1 - y0) * (i + 1)) / n + 0.02;
    B.box('plain', x, -5, z0 + d * (i + 0.5), w, h + 5, Math.abs(d), i % 2 ? GRANITE : '#8a7a76', 'b');
    B.box('plain', x, h - 0.07, z0 + d * (i + 1) - Math.sign(d) * 0.05, w, 0.1, 0.12, '#c2b6b0', 'b');
  }
}
/* the planted bank right of the upper flight, sloping down with it: in the photo its spruces close the passage's edge */
const BANK = [12.5, 19.6],
  bankY = (z) => (z < 5 ? T : T + ((MID - T) * (z - 5)) / 7.5) + 0.3;
function bank(B) {
  const [x0, x1] = BANK;
  for (const [z0, z1] of [
    [-1.1, 5],
    [5, 12.4],
  ]) {
    const [a, b] = [bankY(z0), bankY(z1)],
      top = (u, v, up, color, mat = 'plain') =>
        B.quad(mat, [u, a + up, z0], [v, a + up, z0], [v, b + up, z1], [u, b + up, z1], [0, 1, 0], color, [
          u / 4,
          z0 / 4,
          v / 4,
          z0 / 4,
          v / 4,
          z1 / 4,
          u / 4,
          z1 / 4,
        ]);
    top(x0 + 0.4, x1, -0.12, '#7d7a5e', 'grass');
    top(x0, x0 + 0.4, 0, '#8a7a76');
    for (const [x, s] of [
      [x0, -1],
      [x0 + 0.4, 1],
      [x1, 1],
    ])
      B.quad('plain', [x, -4, z0], [x, -4, z1], [x, b, z1], [x, a, z0], [s, 0, 0], '#57504e');
  }
  B.box('plain', (x0 + x1) / 2, -4, 12.35, x1 - x0, 4 + bankY(12.4), 0.3, '#57504e');
}

/* The spruces: x, z, height, silver-blue. They are map trees of the game's conifer kind, grown to size. */
/* The fifth value lifts a tree onto the bank. */
const FIRS = [
  // left of the steps: one big dark tree and smaller ones by the wall
  [-18.3, 9.4, 20],
  [-18, 2.4, 13],
  [-22.6, 4, 15],
  [-27.5, 3.6, 13],
  // right: a dense group, nearly black, up to the attic
  [13.7, 3.4, 19.5, false, T - 0.4],
  [16.8, 9, 18.5, false, 2],
  [21.8, 2.8, 20.5],
  [22.6, 10.5, 22],
  [22.4, 17.5, 17],
  [26.4, 6.2, 20],
  [-80, 8, 13],
  [-90, 10, 11, true],
  [-36.2, 35.6, 9], // by the museum's porch
];
/* the dense rows before the south wing: dark ones behind, blue ones in front, following the bend */
const faceZ = (x) => (x < 34 ? 0 : x < 41.8 ? (x - 34) * 0.15 : 1.2 + (x - 41.8) * 0.565);
for (const [z, x0, step, h, blue] of [
  [6, 31, 4.6, 17, false],
  [13.5, 28, 5, 15, false],
  [22, 26.5, 4.2, 10.5, true],
  [29, 23.5, 4.6, 8.5, true],
])
  for (let i = 0, x = x0; x < 86; i++, x += step)
    FIRS.push([x, faceZ(x) + z + ((i * 5) % 3) * 0.5, h + ((i * 7) % 5) * 0.7, blue]);

/* the solid heart of a spruce: overlapping skirts of boughs, narrowing to one point. The leaves of the map tree stand
   out of it all round. */
function heart(B, x, z, g, h, blue, tiers = 10, n = 12) {
  const R = 0.165 * h,
    tones = blue ? ['#3a4f4e', '#506665', '#637a78'] : ['#12221b', '#1b3025', '#263d30'];
  B.cyl('plain', x, g - 0.3, z, 0.022 * h, 0.14 * h, '#33261d', 5);
  for (let k = 0; k < tiers; k++) {
    const f = k / tiers,
      y = g + h * (0.07 + 0.87 * f),
      r = R * (1 - f) ** 0.92 * (k ? 1 : 0.7),
      top = k === tiers - 1 ? g + h : y + h * (0.87 / tiers) * 1.9,
      turn = k * 1.1 + x,
      rim = (i) => {
        const a = turn + (i / n) * Math.PI * 2,
          q = i % 2 ? 0.52 : 0.9 + 0.22 * Math.sin(i * 2.7 + k * 1.9 + z);
        return [x + Math.sin(a) * r * q, y + (i % 2 ? 0.03 * h : -0.012 * h), z + Math.cos(a) * r * q];
      };
    for (let i = 0; i < n; i++) {
      const a = turn + ((i + 0.5) / n) * Math.PI * 2,
        [p, q] = [rim(i), rim(i + 1)];
      tri(B, p, q, [x, top, z], [Math.sin(a), 0.4, Math.cos(a)], tones[(i + k) % 3]);
      if (k < 5) tri(B, p, q, [x, y + 0.03 * h, z], [0, -1, 0], tones[0]);
    }
  }
}
const hearts = (B, ground, tiers, n) => {
  for (const [x, z, h, blue, up = 0] of FIRS) heart(B, x, z, ground(x, z) + KERB + up, h, blue, tiers, n);
};

function lamp(B, g, x, z) {
  B.cyl('plain', x, g, z, 0.13, 3.6, '#1c1f20', 6, 0.07);
  B.box('lamp', x, g + 3.6, z, 0.34, 0.42, 0.34, '#fff');
  B.box('plain', x, g + 4.02, z, 0.5, 0.1, 0.5, '#1c1f20');
}

/* The park's trees come from the map: some would grow out of the steps, the paving and the floors built here, or hide
   the front behind a row that is not in the photos. */
const court = (x, z) =>
  (x > -21.5 && x < 100 && z > -20 && z < faceZ(x) + 38) ||
  (Math.abs(x) < 21.5 && z > -20 && z < 62) ||
  (x > -26 && x < 50 && z > 30 && z < 90) ||
  (x > -68 && x < -18 && z > 6 && z < 40);
const PLANTED = new WeakSet(),
  PAVED = new WeakSet();
const spot = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
const TINT = { dark: new Color(0.5, 0.58, 0.56), blue: new Color(2.15, 1.72, 2.25) };
const toLocal = (m, X, Z) => {
  const c = Math.cos(m.yaw),
    s = Math.sin(m.yaw);
  return [(X - m.x) * c - (Z - m.z) * s, (X - m.x) * s + (Z - m.z) * c];
};
/* called from build() and far(): plant() reads the square's list of trees straight after, and has made its meshes by
   the time the microtask runs */
function planting(m, B, out) {
  const c = W.city?.at(m.x, m.z),
    d = c?.d;
  if (!d) return;
  const size = new Map(),
    // two crowns in one another, each turned its own way
    list = FIRS.flatMap(([x, z, h, blue, up = 0]) =>
      [
        [0.99, 1.12, 0],
        [0.76, 1.3, 0.2],
      ].map(([tall, wide, shift]) => {
        const [X, Z] = out(x + shift, z),
          t = [Math.round((X - c.x) * 10), Math.round((Z - c.z) * 10), 2];
        size.set(spot(c.x + t[0] / 10, c.z + t[1] / 10), [h * tall, (wide * h) / 11.5, blue, up]);
        return t;
      }),
    );
  if (!PLANTED.has(d)) {
    PLANTED.add(d);
    d.trees = d.trees.filter(([a, b]) => !court(...toLocal(m, c.x + a / 10, c.z + b / 10))).concat(list);
  }
  const make = B.build;
  B.build = function (mats, parent, opt) {
    queueMicrotask(() => grow(parent, size));
    return make.call(this, mats, parent, opt);
  };
}
function grow(group, size) {
  for (const m of group.children) {
    if (!m.isInstancedMesh) continue;
    const a = m.instanceMatrix.array;
    let changed = false;
    for (let i = 0; i < m.count; i++) {
      const o = i * 16,
        f = size.get(spot(a[o + 12], a[o + 14]));
      if (!f) continue;
      // the game's conifer is about 11.5 m; sunk a little, so that the lowest boughs reach the ground
      const k = f[0] / 11.5,
        was = Math.hypot(a[o], a[o + 1], a[o + 2]);
      // (the trunks, which have no tint, stop short inside the solid heart)
      const trim = m.instanceColor ? 1 : 0.6;
      for (const q of [0, 1, 2, 8, 9, 10]) a[o + q] *= (f[1] * trim) / was;
      for (const q of [4, 5, 6]) a[o + q] *= (k * trim) / was;
      a[o + 13] += f[3] - 0.7 * k;
      if (m.instanceColor) m.setColorAt(i, f[2] ? TINT.blue : TINT.dark);
      changed = true;
    }
    if (!changed) continue;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }
}

/* ---------- red-brown brick paving ---------- */
const APRON = [-23.6, 21, 20.8, 34.4], // from the foot of the steps to the map's plaza
  FRONT = 70, // how far into the park the brick runs
  LIFT = KERB + 0.09; // above the paving of the park's memorial model, which reaches to within 36 m of the House
/* the part of a flat polygon on one side of a line: axis i, at v, s = 1 keeps what is above */
function cut(p, i, v, s) {
  const r = [];
  p.forEach((a, k) => {
    const b = p[(k + 1) % p.length],
      h = s * (a[i] - v),
      l = s * (b[i] - v);
    if (h >= 0) r.push(a);
    if (h * l < 0) r.push([a[0] + ((b[0] - a[0]) * h) / (h - l), a[1] + ((b[1] - a[1]) * h) / (h - l)]);
  });
  return r;
}
const sides = ([x0, x1, z0, z1]) => [
  [0, x0, 1],
  [0, x1, -1],
  [1, z0, 1],
  [1, z1, -1],
];
const tris = (f, i, c, m) => [0, 2, 4].map((k) => toLocal(m, c.x + f[i + k] / 10, c.z + f[i + k + 1] / 10));
function paving(m, B, { ground, out }) {
  const c = W.city?.at(m.x, m.z),
    d = c?.d;
  if (!d) return;
  const BR = '#8b7372';
  const lay = (p, color = BR, up = LIFT) => {
    const q = p.map(([x, z]) => [x, ground(x, z) + up, z]),
      uv = (a) => [a[0] / 4, a[1] / 4];
    for (let k = 2; k < p.length; k++)
      B.quad('pave', q[0], q[k - 1], q[k], q[k], [0, 1, 0], color, [
        ...uv(p[0]),
        ...uv(p[k - 1]),
        ...uv(p[k]),
        ...uv(p[k]),
      ]);
  };
  // the map's own plaza, edge for edge
  const plaza = d.ground.plaza || [];
  for (let i = 0; i < plaza.length; i += 6) {
    let p = tris(plaza, i, c, m);
    for (const [a, v, s] of sides([-60, 60, APRON[3], FRONT])) p = cut(p, a, v, s);
    if (p.length > 2) lay(p);
  }
  // a granite band where it ends, so that the change of paving reads as meant
  for (let x = -23.6; x < 46; x += 3.5)
    lay(
      [
        [x, FRONT],
        [Math.min(46.9, x + 3.5), FRONT],
        [Math.min(46.9, x + 3.5), FRONT + 0.7],
        [x, FRONT + 0.7],
      ],
      '#6e6462',
    );
  for (let x = APRON[0]; x < APRON[1]; x += 3)
    for (let z = APRON[2]; z < APRON[3]; z += 2.8) {
      const a = Math.min(APRON[1], x + 3),
        b = Math.min(APRON[3], z + 2.8);
      lay([
        [x, z],
        [a, z],
        [a, b],
        [x, b],
      ]);
    }
  // a low stone kerb along the planted bed, on the edge of the map's plaza
  const EDGE = [
    [20.9, 21],
    [20.9, 34.3],
    [33.5, 34.3],
    [47.5, 41.5],
    [47.5, 47],
  ];
  for (let i = 1; i < EDGE.length; i++) {
    const [a, b] = [EDGE[i - 1], EDGE[i]],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4),
      at = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(k), at(k + 1)],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        w = [((q[1] - p[1]) / l) * 0.2, (-(q[0] - p[0]) / l) * 0.2],
        P = (e, s, up) => [e[0] + w[0] * s, ground(...e) + up, e[1] + w[1] * s];
      const hi = LIFT + 0.24;
      B.quad('plain', P(p, -1, hi), P(q, -1, hi), P(q, 1, hi), P(p, 1, hi), [0, 1, 0], '#9a8f8a');
      for (const s of [-1, 1])
        B.quad('plain', P(p, s, -0.1), P(q, s, -0.1), P(q, s, hi), P(p, s, hi), [w[0] * s, 0, w[1] * s], '#7b706c');
    }
  }
  // the map's lawn runs on under the new paving: cut it out, or grass blades grow up through the bricks
  if (!c.low?.grass || PAVED.has(c.low)) return;
  PAVED.add(c.low);
  const old = d.ground.grass || [],
    f = [];
  for (let i = 0; i < old.length; i += 6) {
    let p = tris(old, i, c, m);
    const keep = [];
    for (const [a, v, s] of sides(APRON)) {
      keep.push(cut(p, a, v, -s));
      p = cut(p, a, v, s);
    }
    if (p.length < 3) f.push(...old.slice(i, i + 6));
    else
      for (const k of keep) {
        const w = k.map(([x, z]) => {
          const [X, Z] = out(x, z);
          return [(X - c.x) * 10, (Z - c.z) * 10];
        });
        for (let j = 2; j < w.length; j++) f.push(...w[0], ...w[j - 1], ...w[j]);
      }
  }
  d.ground.grass = f;
  // the index by 8 m squares that chunks.js made before the cut
  c.low.grass.clear();
  for (let i = 0; i < f.length; i += 6) {
    const X = [f[i], f[i + 2], f[i + 4]],
      Z = [f[i + 1], f[i + 3], f[i + 5]];
    for (let a = Math.floor(Math.min(...X) / 80); a <= Math.floor(Math.max(...X) / 80); a++)
      for (let b = Math.floor(Math.min(...Z) / 80); b <= Math.floor(Math.max(...Z) / 80); b++) {
        const k = a * 100 + b;
        (c.low.grass.get(k) || c.low.grass.set(k, []).get(k)).push(i);
      }
  }
}

/* The memorial to those who fell in Afghanistan (way 1458041582): only its place and outline are known, so it is a plain
   low block of stone on two steps. ESTIMATED: shape, height, colour, and the year from which it is shown. */
const MEMO = [68.6, 55.24],
  AFGHAN = 1989;
function memorial(B, ground) {
  const [x, z] = MEMO,
    g = ground(x, z);
  B.box('plain', x, g - 0.8, z, 5.2, 1.1, 4.4, '#8b807a', 'b');
  B.box('plain', x, g + 0.3, z, 4.2, 0.18, 3.4, '#7d716e', 'b');
  B.box('plain', x, g + 0.48, z, 3.2, 1.3, 1.5, '#5b5553', 'b');
}

function house(B, api) {
  const { ground, year, out } = api;
  planting(this, B, out);
  paving(this, B, api);
  const north = year >= 1985;
  lower(B, LOWN, 0);
  lower(B, LOWS, 0);
  atticRing(B, MAIN, 0);
  if (north) {
    lower(B, NORTH, 1.6);
    atticRing(B, NORTH, 1.6);
    // the low link behind the museum
    around(B, 'hoBase', inset(LINK, 0.6), -7, T + 6.5, '#fff', 17.6, 10.2, T - 3.9);
    slab(B, LINK, T + 6.5, T + 8.4, BAND, '#8d877b');
  }
  passage(B);
  relief(B);
  hearts(B, ground);
  if (year >= AFGHAN) memorial(B, ground);
  // plant boxes and aerials on the roof
  for (const [x, z, w, h] of [
    [-34, -5, 8, 2.2],
    [27, -10, 6, 1.6],
    [92, 19, 6, 2.8],
    ...(north
      ? [
          [-92, -8, 7, 1.2],
          [-115, -9, 5, 1.6],
        ]
      : []),
  ]) {
    const y = x < -75 ? A1 - 1.6 : A1;
    B.box('plain', x, y, z, w, h, 5, '#cbc5b7');
    B.box('plain', x, y + h, z, w + 0.3, 0.15, 5.3, '#948e82');
    B.cyl('plain', x + w * 0.3, y + h, z, 0.04, 2.5, '#55585a', 4);
  }
  // the floor of the passage, the two flights into the park and the steps down behind
  B.box('plain', 0, -5, -8.5, 22, 5 + T, 19.6, '#8b807a', 'b');
  B.box('plain', (BANK[0] - 16.5) / 2, -5, 1.9, BANK[0] + 16.5, 5 + T, 6.2, '#8b807a', 'b');
  flight(B, -16.5, BANK[0], 5, T, 12.5, MID, 14);
  bank(B);
  B.box('plain', 0, -5, 14.25, 39, 5 + MID, 3.5, '#85756f', 'b');
  flight(B, -19.5, 19.5, 16, MID, 21, 0.55, 8);
  flight(B, -11, 11, -18.3, T, -27, -0.2, 24);
  for (const s of [-1, 1]) {
    // low granite kerbs at the sides of the flights, and lamps
    if (s < 0) B.box('plain', s * 16.75, -3, 8.75, 0.5, 3 + MID + 0.5, 7.5, '#57504e');
    B.box('plain', s * 19.75, -3, 16.75, 0.5, 3 + MID + 0.3, 8.5, '#57504e');
    lamp(B, MID, s * 18.3, 14);
    lamp(B, ground(s * 20.6, 23) + 0.14, s * 20.6, 23);
  }
}

function houseFar(B, { year, out, ground }) {
  planting(this, B, out);
  hearts(B, ground, 4, 6);
  if (year >= AFGHAN) memorial(B, ground);
  for (const [ring, drop] of [[MAIN, 0], ...(year >= 1985 ? [[NORTH, 1.6]] : [])]) {
    atticWalls(B, ring, A0 - drop, A1 - drop);
    cap(B, ring, A1 - drop, 1, '#8a867c');
  }
  for (const ring of [LOWN, LOWS, ...(year >= 1985 ? [NORTH] : [])]) {
    const drop = ring === NORTH ? 1.6 : 0;
    around(B, 'plain', inset(ring, 1.2), -7, BASE - drop, DARK);
    around(B, 'plain', inset(ring, 0.25), BASE - drop, SILL - drop, BAND);
    around(B, 'hoGlass', inset(ring, 3.6), SILL - drop, A0 - drop, '#fff', 13.2, A0 - SILL, SILL - drop);
  }
  if (year >= 1985) slab(B, LINK, -7, T + 8.4, '#77726a');
  for (const x of COLX) B.box('plain', x, T, -1, 0.9, A0 - T, 0.9, PALE);
  B.box('plain', 0, T + 11.2, -2.1, 22, 2.2, 0.3, BAND);
  B.box('plain', 0, A1, -9, 22.4, 1.9, 18.4, STONE);
  B.box('plain', 0, -5, -6, 24, 5 + T, 18, '#7d716e');
  B.box('plain', 0, T + 19.1, 0.5, 15.4, 6.4, 0.8, BRONZE);
  B.box('plain', 0, T + 19.2, 0.5, 23.4, 2, 0.8, BRONZE);
  const s = 1.7,
    y = T + 22.2;
  for (let k = 0; k < 5; k++) {
    const p = (i, r) => [Math.sin((i * Math.PI) / 5) * r, y + Math.cos((i * Math.PI) / 5) * r, 0.95];
    B.quad('plain', [0, y, 0.95], p(2 * k - 1, s * 0.4), p(2 * k, s), p(2 * k + 1, s * 0.4), [0, 0, 1], GOLD);
  }
}

/* ---------- the wooden house ---------- */
const MX = -43, // its middle
  PORCH = 35; // the front of the porch, well before the two pavilions
/* [x0, x1, z0, z1, wall height] */
const BLOCKS = [
  [-31, -19.6, 22.9, 32.6, 4.7], // south pavilion
  [-28.6, -19.6, 9.4, 22.9, 4.4],
  [-66.4, -55, 22.9, 32.6, 4.7], // north pavilion
  [-66.4, -57.4, 9.4, 22.9, 4.4],
  [-55, -50, 22.9, 29.6, 4.5],
  [-36, -31, 22.9, 29.6, 4.5],
  [-57.4, -28.6, 8.1, 22.9, 4.6],
  [-50, -36, 16, 29.6, 6.6], // the tall middle
];
const ground0 = -0.8, // the ground by the porch
  P = ground0 + 0.9; // the floor inside

const rect = (x0, x1, z0, z1) => [
  [x0, z0],
  [x0, z1],
  [x1, z1],
  [x1, z0],
];
/* a hipped roof from the eaves rectangle up to a smaller one */
function hip(B, e, y0, t, y1, color = ROOF) {
  const a = rect(...e),
    b = rect(...t),
    N = [
      [-1, 0.8, 0],
      [0, 0.8, 1],
      [1, 0.8, 0],
      [0, 0.8, -1],
    ];
  a.forEach((p, i) => {
    const j = (i + 1) % 4;
    B.quad(
      'plain',
      [p[0], y0, p[1]],
      [a[j][0], y0, a[j][1]],
      [b[j][0], y1, b[j][1]],
      [b[i][0], y1, b[i][1]],
      N[i],
      i % 2 ? color : '#356455',
    );
    // standing seams of the metal sheets
    const n = Math.round(Math.hypot(a[j][0] - p[0], a[j][1] - p[1]) / 1.1);
    for (let k = 1; k < n; k++) {
      const f = k / n,
        q = [p[0] + (a[j][0] - p[0]) * f, y0 + 0.04, p[1] + (a[j][1] - p[1]) * f],
        r = [b[i][0] + (b[j][0] - b[i][0]) * f, y1 + 0.04, b[i][1] + (b[j][1] - b[i][1]) * f],
        w = [(a[j][0] - p[0]) / n / 14, (a[j][1] - p[1]) / n / 14];
      B.quad(
        'plain',
        [q[0] - w[0], q[1], q[2] - w[1]],
        [q[0] + w[0], q[1], q[2] + w[1]],
        [r[0] + w[0], r[1], r[2] + w[1]],
        [r[0] - w[0], r[1], r[2] - w[1]],
        N[i],
        '#43735f',
      );
    }
  });
  cap(B, b, y1, 1, color);
}
/* a steep gable facing the park, running back into the roof: boards, carved edges, a needle on top */
function gable(B, x, z, y, w, h, back, needle) {
  const l = [x - w / 2, y, z],
    r = [x + w / 2, y, z],
    top = [x, y + h, z];
  B.quad('hoBoard', l, r, top, top, [0, 0, 1], '#fff', [0, 0, w / 2, 0, w / 4, h / 2, w / 4, h / 2]);
  for (const s of [-1, 1]) {
    const e = [x + s * (w / 2 + 0.45), y - 0.15, z + 0.3],
      t = [x, y + h + 0.35, z + 0.3],
      eb = [e[0], e[1], z - back],
      tb = [x, t[1], z - back];
    B.quad('plain', e, t, tb, eb, [s, 0.8, 0], ROOF);
    // and its underside, or the sky shows between the gable and the carved edge
    const low = (p, x1) => [x1, p[1] - 0.04, p[2]];
    B.quad('plain', low(e, e[0]), low(t, t[0]), low(tb, tb[0]), low(eb, eb[0]), [-s, -0.8, 0], SHADE);
    B.quad(
      'plain',
      [e[0] - s * 0.45, e[1], z + 0.29],
      [t[0], t[1] - 0.5, z + 0.29],
      [t[0], t[1] - 0.04, z - 0.02],
      [e[0] - s * 0.02, e[1], z - 0.02],
      [0, -1, 0.2],
      SHADE,
    );
    B.quad('plain', e, t, [t[0], t[1] - 0.5, t[2]], [e[0] - s * 0.45, e[1], e[2]], [0, 0, 1], CARVE);
    B.quad('plain', [e[0], e[1] + 0.12, z + 0.31], [t[0], t[1] + 0.12, z + 0.31], t, e, [0, 0, 1], ROOF);
    // carved teeth under the barge boards
    for (let k = 1; k < 9; k++) {
      const f = k / 9;
      B.box(
        'plain',
        e[0] - s * 0.45 + (x - e[0] + s * 0.45) * f,
        e[1] + (t[1] - 0.5 - e[1]) * f - 0.22,
        z + 0.25,
        0.16,
        0.26,
        0.08,
        CARVE,
      );
    }
  }
  B.box('plain', x, y + 0.05, z + 0.08, w, 0.18, 0.16, CARVE);
  if (needle) {
    B.cyl('plain', x, y + h + 0.3, z + 0.1, 0.14, 0.7, SHADE, 6, 0.08);
    B.cyl('plain', x, y + h + 1, z + 0.1, 0.06, needle, '#8a7a5a', 5, 0.015);
    B.box('plain', x, y + h + 1.6, z + 0.1, 0.24, 0.24, 0.24, '#8a7a5a');
  }
}
/* a window facing (nx, nz) */
function win(B, x, z, nx, nz, y, w, h, on) {
  const tx = nz,
    tz = -nx,
    p = (s, o = 0.07) => [x + tx * s + nx * o, z + tz * s + nz * o],
    [a, b] = [p(-w / 2), p(w / 2)],
    u = on ? 0 : 0.5;
  B.quad('hoWin', [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + h, b[1]], [a[0], y + h, a[1]], [nx, 0, nz], '#fff', [
    u,
    0,
    u + 0.5,
    0,
    u + 0.5,
    1,
    u,
    1,
  ]);
  const sill = p(0, 0.14);
  for (const [dy, t] of [
    [-0.14, 0.14],
    [h, 0.2],
  ])
    B.box(
      'plain',
      sill[0],
      y + dy,
      sill[1],
      Math.abs(tx) * (w + 0.2) + Math.abs(nx) * 0.24,
      t,
      Math.abs(tz) * (w + 0.2) + Math.abs(nz) * 0.24,
      CARVE,
    );
}
const triple = (B, x, z, nx, nz, on) => {
  for (const s of [-1, 0, 1]) win(B, x + nz * s * 1.15, z - nx * s * 1.15, nx, nz, P + 1, 1.02, 2.35, on);
};

function lantern(B, y) {
  const x = MX,
    z = 26;
  B.box('hoBoard', x, y - 0.9, z, 4.2, 1.2, 4.2, '#fff');
  B.box('plain', x, y + 0.3, z, 5, 0.22, 5, CARVE);
  for (const i of [-1, 0, 1])
    for (const j of [-1, 0, 1]) {
      if (!i && !j) continue;
      B.box('plain', x + i * 1.9, y + 0.5, z + j * 1.9, 0.3, 2.2, 0.3, WOOD);
    }
  for (const s of [-1, 1]) {
    for (const h of [0.55, 1.45]) {
      B.box('plain', x, y + h, z + s * 2.25, 4.6, 0.1, 0.1, CARVE);
      B.box('plain', x + s * 2.25, y + h, z, 0.1, 0.1, 4.6, CARVE);
    }
    for (let u = -2; u <= 2.01; u += 0.34) {
      B.box('plain', x + u, y + 0.6, z + s * 2.25, 0.09, 0.85, 0.07, WOOD);
      B.box('plain', x + s * 2.25, y + 0.6, z + u, 0.07, 0.85, 0.09, WOOD);
    }
    // the carved arches between the posts
    B.box('plain', x, y + 2.35, z + s * 1.9, 4.1, 0.5, 0.12, CARVE);
    B.box('plain', x + s * 1.9, y + 2.35, z, 0.12, 0.5, 4.1, CARVE);
  }
  B.box('plain', x, y + 2.7, z, 4.4, 0.2, 4.4, SHADE);
  hip(B, [x - 3.1, x + 3.1, z - 3.1, z + 3.1], y + 2.75, [x - 1.8, x + 1.8, z - 1.8, z + 1.8], y + 3.55);
  hip(B, [x - 1.8, x + 1.8, z - 1.8, z + 1.8], y + 3.55, [x - 0.15, x + 0.15, z - 0.15, z + 0.15], y + 7);
  B.cyl('plain', x, y + 7, z, 0.2, 0.6, '#8a7a5a', 6, 0.1);
  B.cyl('plain', x, y + 7.5, z, 0.07, 2.8, '#8a7a5a', 5, 0.015);
  B.box('plain', x, y + 8.3, z, 0.32, 0.32, 0.32, '#8a7a5a');
}

function museum(B, { ground }) {
  for (const [x0, x1, z0, z1, h] of BLOCKS) {
    const r = rect(x0, x1, z0, z1),
      y = P + h;
    around(B, 'plain', inset(r, -0.1), -5, P, PLINTH);
    around(B, 'hoBoard', r, P, y, '#fff', 2, 2, P);
    around(B, 'plain', inset(r, -0.06), P + 0.75, P + 0.92, CARVE);
    around(B, 'plain', inset(r, -0.12), y - 0.45, y - 0.12, SHADE);
    slab(B, inset(r, -0.55), y - 0.12, y + 0.08, '#c9cfd0', SHADE);
    for (const p of inset(r, -0.02)) B.box('plain', p[0], P, p[1], 0.3, h, 0.3, CARVE);
  }
  // roofs over the wings
  for (const [x0, x1, z0, z1, h] of BLOCKS.slice(0, 7)) {
    const w = x1 - x0,
      d = z1 - z0,
      k = Math.min(w, d) * 0.42;
    hip(B, [x0 - 0.55, x1 + 0.55, z0 - 0.55, z1 + 0.55], P + h + 0.08, [x0 + k, x1 - k, z0 + k, z1 - k], P + h + 1.5);
  }
  // the two steep gables of the end pavilions, over triples of windows
  for (const x of [-27.2, -60.7]) {
    gable(B, x, 32.75, P + 4.75, 5.4, 4, 5, 3.6);
    triple(B, x, 32.6, 0, 1, x < MX);
  }
  triple(B, -22, 32.6, 0, 1, false);
  triple(B, -64, 32.6, 0, 1, true);
  for (const x of [-52.5, -33.5]) triple(B, x, 29.6, 0, 1, x > MX);
  for (const x of [-48.3, -37.7]) win(B, x, 29.6, 0, 1, P + 1, 1, 2.35, true);
  for (const [x, s] of [
    [-19.6, 1],
    [-66.4, -1],
  ])
    for (const z of [13, 18, 27.5]) triple(B, x, z, s, 0, z > 20);
  for (let x = -54; x <= -31; x += 4.6) win(B, x, 8.1, 0, -1, P + 1, 1.02, 2.35, x % 2 < -1);
  // the middle: small upper windows, a two-tier hipped roof, two gabled dormers, the open lantern
  for (const x of [-48.6, -47.2, -38.8, -37.4]) win(B, x, 29.6, 0, 1, P + 5, 0.8, 0.9, true);
  hip(B, [-50.8, -35.2, 15.2, 30.4], P + 6.68, [-48, -38, 20, 28.6], P + 8.9);
  hip(B, [-48, -38, 20, 28.6], P + 8.9, [MX - 2.1, MX + 2.1, 23.9, 28.1], P + 11.1);
  for (const x of [MX - 3.4, MX + 3.4]) {
    B.box('hoBoard', x, P + 7.4, 28.8, 1.7, 1.7, 1.2, '#fff');
    win(B, x, 29.4, 0, 1, P + 7.7, 0.7, 1.2, false);
    gable(B, x, 29.5, P + 9.1, 1.9, 1.5, 3, 0);
  }
  lantern(B, P + 10.8);

  // the porch stands well forward: a tall, steep green gabled roof on carved posts, up four stone steps
  const Z = PORCH,
    half = [
      [-4.2, 3.15],
      [-3.1, 3.65],
      [-1.7, 4.75],
      [-0.6, 5.9],
      [0, 6.7],
    ],
    hood = [
      ...half,
      ...half
        .slice(0, 4)
        .reverse()
        .map(([x, y]) => [-x, y]),
    ].map(([x, y]) => [MX + x, P + y]);
  hood.slice(1).forEach((b, i) => {
    const a = hood[i],
      n = [a[1] - b[1], b[0] - a[0], 0],
      f = Z + 0.45;
    B.quad('plain', [a[0], a[1], f], [b[0], b[1], f], [b[0], b[1], 29.5], [a[0], a[1], 29.5], n, ROOF);
    // its underside
    B.quad(
      'plain',
      [a[0], a[1] - 0.05, f],
      [b[0], b[1] - 0.05, f],
      [b[0], b[1] - 0.05, 29.5],
      [a[0], a[1] - 0.05, 29.5],
      n.map((v) => -v),
      SHADE,
    );
    // standing seams
    for (let z = 30.4; z < f; z += 0.9)
      B.quad(
        'plain',
        [a[0], a[1] + 0.04, z],
        [b[0], b[1] + 0.04, z],
        [b[0], b[1] + 0.04, z + 0.09],
        [a[0], a[1] + 0.04, z + 0.09],
        n,
        '#43735f',
      );
    // a broad green edge and a carved board under it, then the boarded gable
    for (const [y0, y1, z, color] of [
      [0.08, -0.26, f + 0.02, ROOF],
      [-0.26, -0.62, f - 0.02, CARVE],
    ])
      B.quad(
        'plain',
        [a[0], a[1] + y0, z],
        [b[0], b[1] + y0, z],
        [b[0], b[1] + y1, z],
        [a[0], a[1] + y1, z],
        [0, 0, 1],
        color,
      );
    B.quad(
      'plain',
      [a[0], P + 3.1, Z - 0.1],
      [b[0], P + 3.1, Z - 0.1],
      [b[0], Math.max(P + 3.1, b[1] - 0.4), Z - 0.1],
      [a[0], Math.max(P + 3.1, a[1] - 0.4), Z - 0.1],
      [0, 0, 1],
      WOOD,
    );
  });
  B.box('plain', MX, P + 6.6, Z + 0.2, 0.16, 1.1, 0.16, '#8a7a5a');
  B.box('plain', MX, P + 2.85, Z - 0.15, 7.6, 0.35, 0.3, SHADE);
  for (const x of [-3.6, -1.5, 1.5, 3.6])
    for (const z of [Z - 0.2, 32.6]) {
      B.box('plain', MX + x, P, z, 0.28, 3.0, 0.28, CARVE);
      for (const y of [0.8, 2.4]) B.box('plain', MX + x, P + y, z, 0.42, 0.22, 0.42, SHADE);
    }
  for (const x of [-3.6, 3.6]) B.box('plain', MX + x, P + 2.85, (29.6 + Z) / 2, 0.25, 0.35, Z - 29.6, SHADE);
  B.box('plain', MX, P, 29.66, 2, 3, 0.1, '#3a1c10');
  for (const s of [-0.5, 0.5]) B.box('plain', MX + s, P + 0.15, 29.72, 0.85, 2.7, 0.08, '#8a4626');
  for (const s of [-2.4, 2.4]) win(B, MX + s, 29.62, 0, 1, P + 1, 1.1, 2.1, true);
  B.box('plain', MX, -5, (29.5 + Z) / 2, 8, 5 + P, Z - 29.5, PLINTH, 'b');
  for (let i = 0; i < 4; i++)
    B.box('plain', MX, -5, Z + 0.2 + i * 0.4, 4.6, 5 + P - (i + 1) * 0.19, 0.4, i % 2 ? PLINTH : '#7d716a', 'b');
  for (const s of [-3.3, 3.3]) B.box('plain', MX + s, -5, Z + 0.9, 2, 5 + P + 0.1, 1.8, '#83766c', 'b');
  lamp(B, P + 0.1, MX - 3.3, Z + 1.1);

  // downpipes
  for (const [x, z, h] of [
    [-30.7, 32.75, 4.6],
    [-19.8, 32.75, 4.6],
    [-55.3, 32.75, 4.6],
    [-66.2, 32.75, 4.6],
    [-36, 29.75, 4.4],
    [-50, 29.75, 4.4],
  ]) {
    B.box('plain', x, P + 0.1, z, 0.14, h - 0.7, 0.14, ROOF);
    B.box('plain', x, P + h - 0.7, z + 0.05, 0.3, 0.45, 0.3, ROOF);
  }
  // in front: benches and gate posts to the north (the tall spruce by the porch is in FIRS)
  for (const x of [-64, -59, -54]) {
    const g = ground(x, 37) + 0.14;
    B.box('plain', x, g + 0.35, 37, 2.2, 0.12, 0.55, '#4a2e1e');
    B.box('plain', x, g + 0.6, 36.7, 2.2, 0.4, 0.08, '#4a2e1e');
    for (const s of [-0.9, 0.9]) B.box('plain', x + s, g, 37, 0.14, 0.4, 0.55, '#25282a');
    B.cyl('plain', x + 1.7, g, 37, 0.24, 0.6, '#4b4e50', 8, 0.3);
  }
  for (const x of [-68.5, -72]) {
    const g = ground(x, 33) - 0.1;
    B.box('plain', x, g, 33, 0.9, 2.3, 0.9, WOOD);
    B.box('plain', x, g + 2.3, 33, 1.15, 0.2, 1.15, CARVE);
    hip(B, [x - 0.65, x + 0.65, 32.35, 33.65], g + 2.5, [x - 0.05, x + 0.05, 32.95, 33.05], g + 3.2);
  }
}

function museumFar(B) {
  for (const [x0, x1, z0, z1, h] of BLOCKS) {
    around(B, 'plain', rect(x0, x1, z0, z1), -5, P + h, WOOD);
    hip(B, [x0, x1, z0, z1], P + h, [x0 + 3, x1 - 3, z0 + 3, z1 - 3], P + h + 1.5);
  }
  for (const x of [-27.2, -60.7]) gable(B, x, 32.75, P + 4.75, 5.4, 4, 5, 3.6);
  hip(B, [-50.8, -35.2, 15.2, 30.4], P + 6.6, [MX - 2.1, MX + 2.1, 23.9, 28.1], P + 11);
  B.box('plain', MX, P + 11, 26, 3.6, 2.6, 3.6, SHADE);
  hip(B, [MX - 3, MX + 3, 23, 29], P + 13.5, [MX - 0.15, MX + 0.15, 25.9, 26.1], P + 17.8);
  B.cyl('plain', MX, P + 17.8, 26, 0.1, 3.3, '#8a7a5a', 4, 0.03);
}

/* walls you bump into: the edges of rings, as [x0, z0, x1, z1] */
const edges = (ring) => ring.map((a, i) => [...a, ...ring[(i + 1) % ring.length]]);
const step = (x0, x1, z0, z1, h0, h1 = h0) => ({ x0, x1, z0, z1, h0, h1 });

export default [
  {
    id: 'house-of-officers',
    from: 1978,
    x: OX,
    z: OZ,
    yaw: YAW,
    skins: Object.fromEntries(
      ['r19925491', 'w1458041582', ...[49, 50, 51, 52, 54, 55, 56, 57, 58, 59].map((n) => 'w14564705' + n)].map(
        (id) => [id, null],
      ),
    ),
    facades: { hoAttic: attic, hoStone: blank, hoBase: base, hoGlass: glazed },
    floors: [
      step(-11, 11, -18.4, -1.2, T),
      step(-16.5, BANK[0], -1.2, 5, T),
      step(-16.5, BANK[0], 5, 12.5, T, MID),
      step(-19.5, 19.5, 12.5, 16, MID),
      step(-19.5, 19.5, 16, 21, MID, 0.55),
      step(-11, 11, -27, -18.4, -0.2, T),
    ],
    walls: [
      ...[LOWN, LOWS].flatMap((r) => edges(inset(r, 1.2))),
      ...edges(inset(NORTH, 1.2)),
      ...edges(inset(LINK, 0.6)),
      ...COLZ.flatMap((z) => COLX.map((x) => [x - 0.1, z, x + 0.1, z])),
      // the sides of the raised floor and of the flights
      ...[-1, 1].flatMap((s) => [
        [s < 0 ? -16.9 : BANK[0] + 0.4, -0.4, s < 0 ? -16.9 : BANK[0] + 0.4, 12.2],
        [s * 19.9, 12.6, s * 19.9, 20.6],
        [s < 0 ? -17 : BANK[0] + 0.4, 12.2, s * 19.5, 12.2],
        [s * 11.4, -26.6, s * 11.4, -19.2],
      ]),
      ...FIRS.map(([x, z]) => [x, z, x + 0.1, z]),
      ...[-0.8, 0, 0.8].map((d) => [MEMO[0] - 1.8, MEMO[1] + d, MEMO[0] + 1.8, MEMO[1] + d]),
    ],
    build: house,
    far: houseFar,
  },
  {
    id: 'folk-instruments-museum',
    from: 1908,
    x: OX,
    z: OZ,
    yaw: YAW,
    skins: Object.fromEntries(
      ['w50649330', ...[94, 95, 96, 97, 98].map((n) => 'w14580415' + n)].map((id) => [id, null]),
    ),
    facades: { hoBoard: boards, hoWin: casement },
    floors: [step(MX - 2.3, MX + 2.3, PORCH, PORCH + 1.7, P, ground0), step(MX - 4, MX + 4, 29.5, PORCH, P)],
    walls: [
      ...BLOCKS.slice(0, 7).flatMap(([x0, x1, z0, z1]) => edges(rect(x0, x1, z0, z1))),
      [-50, 29.7, -36, 29.7],
      ...[-1, 1].map((s) => [MX + s * 3.3, PORCH + 0.2, MX + s * 3.3, PORCH + 1.7]),
    ],
    build: museum,
    far: museumFar,
  },
];
