/* Kasteev State Museum of Arts (1976), Satpayev 30A. Outline, pyramids, canopy and pools from OpenStreetMap; the
   pleated travertine walls, slot windows, grey boxes and the north door from reference/kasteev-museum/darafsh-a.jpg.
   The north door and the path to it follow OpenStreetMap ways 1455980456 and, at the west
   entrance, 1455980458. See docs/sights/kasteev-museum.md. yaw is 0, so local x, z are metres east and south of the anchor (the middle of
   the north front) and heights are from the ground there.
   Estimated: all heights (read off the one photo), the fold shape, the west, east and south sides (no photo seen: built
   like the north), the west entrance with its columns, the courtyard, pool rims, the west doors, steps, lamps, the statue and
   the horseman (their poses too), the blinds, the night look, and the older darker facing before 2011. */
import * as THREE from 'three';
import { part } from '../city.js';
import { H, KERB } from '../map.js';
import { YEAR } from '../era.js';

const X0 = -1919,
  Z0 = 2180,
  F = 1.4, // the ground floor, six steps (about 0.95 m) above the north path
  S = F + 3.4, // where the stone walls begin to overhang
  R = S + 10.6, // the roof
  APEX = R + 9.5;
const P = ([x, z]) => [x - X0, z - Z0];

/* the valley line of the folds, clockwise on the map; each edge: how far its folds stand out (0: a plain wall) */
const BASE = [
  [-1955.3, 2177.9],
  [-1894.8, 2173.3],
  [-1893, 2198.9],
  [-1891, 2219.5],
  [-1883.6, 2289.6],
  [-1944.8, 2295.8],
  [-1945.6, 2277],
  [-1951.2, 2227],
  [-1954, 2205],
].map(P);
const DEPTH = [1.6, 0.9, 0, 0.9, 1, 0, 0.9, 0, 0.9];

const PYRAMID = [
  [-1934.6, 2202.2],
  [-1912.2, 2200],
  [-1909.9, 2222.8],
  [-1932.4, 2225],
].map(P);
const COURT = [
  [-1932.8, 2237.2],
  [-1906.2, 2234.8],
  [-1902.5, 2274.1],
  [-1929.1, 2276.6],
].map(P);
const COURT_IN = [
  [-1930.8, 2238.7],
  [-1907.7, 2236.6],
  [-1904.3, 2273],
  [-1927.4, 2275.2],
].map(P);
/* the small roof pyramids as mapped */
const SMALL = `1937.9,2204.4 1935.3,2228.7 1936.2,2220.5 1937,2212.6 1938.7,2196.9 1939.3,2190.8 1944.2,2197.4
  1949.3,2198 1944.7,2191.4 1949.9,2192 1911.2,2226.5 1929,2228.2 1922.6,2227.5 1917,2227 1947,2230 1940.9,2229.3
  1946.4,2235.9 1940.3,2235.3 1945.9,2241.9 1939.8,2241.3 1945.3,2248.2 1939.3,2247.6 1944.6,2254.6 1938.7,2254
  1943.8,2260.9 1937.9,2260.5 1943.2,2266.6 1937.4,2266.1 1942.4,2272.8 1936.6,2272.5 1934.8,2290 1935.6,2283.8
  1941.1,2284.4 1940.2,2290.6 1929.6,2283.3 1923.7,2282.6 1917.8,2282 1911.6,2281.4 1905.8,2280.8 1899.9,2280.2
  1894.1,2279.8 1887.9,2279.2 1928.8,2289.5 1923,2288.7 1917.2,2288.1 1911.1,2287.6 1905.2,2286.9 1899.3,2286.3
  1893.5,2285.8 1887.2,2285.1 1889.4,2267.2 1895.1,2267.9 1890.1,2260.9 1895.9,2261.5 1890.8,2255 1896.4,2255.7
  1891.4,2249.3 1897.1,2249.9 1892.1,2243.1 1897.7,2243.7 1892.6,2237 1898.4,2237.6 1893.2,2230.4 1898.9,2231
  1893.7,2223.8 1899.5,2224.2 1894.2,2217.5 1895.9,2201.2 1895.3,2206.7 1894.7,2212.2 1907.7,2202.5 1901.6,2201.7
  1901,2207.2 1907.1,2207.9 1900.5,2212.8 1906.6,2213.5 1900,2218.1 1906.2,2218.9`
  .trim()
  .split(/\s+/)
  .map((s) => s.split(',').map(Number))
  .map(([x, z]) => P([-x, z]));
const POOLS = [
  [
    [-1977.2, 2204],
    [-1966.2, 2202.9],
    [-1965.3, 2211.3],
    [-1976.4, 2212.3],
  ],
  [
    [-1979, 2226.6],
    [-1964.5, 2225],
    [-1960.5, 2268.5],
    [-1974.8, 2269.8],
  ],
  [
    [-1974.6, 2272.2],
    [-1960.5, 2271],
    [-1958.4, 2296.5],
    [-1972, 2297.7],
  ],
].map((p) => p.map(P));

/* ---------- painted sheets ---------- */
const rand = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
/* travertine: narrow upright slabs, nearly even in tone, with fine veins; 4 m square */
function stone(g, e, W, H) {
  const rnd = rand(1976),
    n = 10,
    w = W / n;
  part(g, '#d9d6cc', 140, 0, 0, W, H);
  for (let c = 0; c < n; c++)
    for (let r = 0; r < 3; r++) {
      const x = c * w,
        y = (r * H) / 3 + ((c * 3) % n) * (H / 30);
      for (const o of [0, -H]) {
        part(g, ['#dbd8ce', '#d7d4ca', '#d9d5ca', '#d8d6cd'][(rnd() * 4) | 0], 140, x, y + o, w, H / 3);
        part(g, 'rgba(95,90,80,.14)', 110, x, y + o, w, 1);
      }
      part(g, 'rgba(95,90,80,.18)', 105, x, 0, 1, H);
    }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = rnd() < 0.6 ? 'rgba(120,112,94,.09)' : 'rgba(255,253,244,.14)';
    g.fillRect(rnd() * W, rnd() * H, 1 + rnd(), 8 + rnd() * 40);
  }
}
/* regions of the glass sheet, [x, y, w, h] on 512 units */
const WIN = [0, 0, 80, 320],
  GLAZE = [96, 0, 416, 288], // ten lights, of which a bay shows four: see bay()
  LIGHTS = 10,
  DOOR = [0, 336, 144, 176],
  BASESTONE = [160, 304, 224, 96],
  MARBLE = [400, 304, 112, 112];
function sheet(g, e) {
  const rnd = rand(2012);
  part(g, '#8d9496', 128, 0, 0, 512, 512);
  const warm = (x, y, w, h, a) => {
    e.fillStyle = `rgba(255,196,120,${a})`;
    e.fillRect(x, y, w, h);
  };
  {
    // a slot window: dark, with thin level bars
    const [x, y, w, h] = WIN;
    part(g, '#35423f', 60, x + 7, y + 4, w - 14, h - 8);
    g.fillStyle = 'rgba(150,170,160,.14)';
    g.fillRect(x + 7, y + 4, (w - 14) / 3, h - 8);
    warm(x + 7, y + 4, w - 14, h - 8, 0.16);
    for (let k = 1; k < 6; k++) {
      part(g, '#6f7775', 100, x, y + (h * k) / 6, w, 4);
      e.fillStyle = '#000';
      e.fillRect(x, y + (h * k) / 6, w, 4);
    }
  }
  {
    // the ground floor: ten different lights with transoms in slim grey frames. Neutral dark glass, pale upright blinds
    // behind some, and soft pale and dark shapes where the trees opposite are mirrored
    const [x, y, w, h] = GLAZE,
      p = w / LIGHTS;
    for (let i = 0; i < LIGHTS; i++) {
      const a = x + i * p + 2,
        b = p - 4,
        blind = [0, 1, 1, 0, 0, 1, 0, 1, 1, 0][i];
      for (const [t, k] of [
        [y + 5, h * 0.24],
        [y + 5 + h * 0.26, h * 0.72 - 6],
      ]) {
        part(g, ['#4b504d', '#535754', '#474c4a'][(rnd() * 3) | 0], 40, a, t, b, k);
        g.save();
        g.beginPath();
        g.rect(a, t, b, k);
        g.clip();
        if (blind)
          for (let s = a + 1 + rnd() * 3; s < a + b; s += 5) {
            g.fillStyle = `rgba(196,196,186,${0.3 + rnd() * 0.25})`;
            g.fillRect(s, t, 3.2, k);
          }
        for (let n = 0; n < 26; n++) {
          g.fillStyle = rnd() < 0.55 ? 'rgba(30,35,32,.13)' : 'rgba(158,166,156,.1)';
          g.beginPath();
          g.ellipse(a + rnd() * b, t + rnd() * k, 4 + rnd() * 9, 5 + rnd() * 16, rnd() * 3, 0, 7);
          g.fill();
        }
        g.restore();
        warm(a, t, b, k, blind ? 0.75 : 0.45 + rnd() * 0.25);
      }
    }
  }
  {
    // the tall brown double door with two round brass handles
    const [x, y, w, h] = DOOR;
    part(g, '#7a4526', 130, x, y, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(50,22,8,.28)' : 'rgba(190,120,70,.2)';
      g.fillRect(x + rnd() * w, y, 1 + rnd() * 2, h);
    }
    part(g, '#3c200f', 70, x + w / 2 - 1.5, y, 3, h);
    part(g, '#4d2a15', 90, x, y, w, 5);
    for (const s of [-1, 1]) {
      g.strokeStyle = '#d8b060';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(x + w / 2 + s * 14, y + h * 0.55, 10, 0, 7);
      g.stroke();
    }
  }
  for (const [box, c, cols, rows, tones] of [
    [BASESTONE, '#b3a39a', 4, 2, ['#b3a39a', '#b6a69d', '#b0a097']],
    [MARBLE, '#a4abb2', 1, 1, ['#a4abb2']],
  ]) {
    const [x, y, w, h] = box;
    part(g, c, 140, x, y, w, h);
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        part(g, tones[(rnd() * tones.length) | 0], 140, x + (i * w) / cols, y + (j * h) / rows, w / cols, h / rows);
        part(g, 'rgba(60,48,42,.38)', 115, x + (i * w) / cols, y + (j * h) / rows, w / cols, 1);
        part(g, 'rgba(60,48,42,.38)', 115, x + (i * w) / cols, y + (j * h) / rows, 1, h / rows);
      }
    for (let i = 0; i < 120; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(30,30,35,.06)';
      g.fillRect(x + rnd() * (w - 14), y + rnd() * (h - 3), 2 + rnd() * 12, 1 + rnd() * 2);
    }
  }
}
/* the glass of the pyramids: panes in an aluminium grid, faintly lit from the halls below at night */
function panes(g, e, W, H) {
  part(g, '#7da3b8', 90, 0, 0, W, H);
  const rnd = rand(72);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      part(
        g,
        ['#6f97ad', '#7fa6bb', '#668da4', '#8ab0c2'][(rnd() * 4) | 0],
        80,
        (i * W) / 4,
        (j * H) / 4,
        W / 4,
        H / 4,
      );
    }
  e.fillStyle = 'rgba(190,215,235,.45)';
  e.fillRect(0, 0, W, H);
  for (let k = 0; k < 4; k++)
    for (const [x, y, w, h] of [
      [(k * W) / 4, 0, 9, H],
      [0, (k * H) / 4, W, 9],
    ]) {
      part(g, '#e3e8ea', 170, x, y, w, h);
      e.fillStyle = '#000';
      e.fillRect(x, y, w, h);
    }
}

/* ---------- helpers ---------- */
const uvBox = ([x, y, w, h], k = 1) => {
  const a = (x + 1) / 512,
    b = (x + 1 + (w - 2) * k) / 512,
    t = 1 - (y + 1) / 512,
    d = 1 - (y + h - 1) / 512;
  return [a, d, b, d, b, t, a, t];
};
/* four of the ten painted lights, a different run for each k and every other one mirrored, so that no pattern repeats */
const bay = (k) => {
  const p = GLAZE[2] / LIGHTS,
    [a, d, b, , , t] = uvBox([GLAZE[0] + ((k * 5) % 7) * p, GLAZE[1], p * 4, GLAZE[3]]);
  return k % 2 ? [b, d, a, d, a, t, b, t] : [a, d, b, d, b, t, a, t];
};
/* an upright quad from p to q (local [x, z]) */
function wall(B, mat, p, q, y0, y1, n, color = '#fff', uv) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  B.quad(
    mat,
    [p[0], y0, p[1]],
    [q[0], y0, q[1]],
    [q[0], y1, q[1]],
    [p[0], y1, p[1]],
    [n[0], 0, n[1]],
    color,
    uv || [0, y0 / 4, l / 4, y0 / 4, l / 4, y1 / 4, 0, y1 / 4],
  );
}
/* a frame along an edge: s runs from a to b, d out of the building */
function frame(a, b) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
    n = [u[1], -u[0]];
  return { l, u, n, at: (s, d) => [a[0] + u[0] * s + n[0] * d, a[1] + u[1] * s + n[1] * d] };
}
/* blank: how many folds from the start have no slot (the plain corner right of the north door, darafsh-a) */
const edges = () => BASE.map((a, i) => ({ f: frame(a, BASE[(i + 1) % BASE.length]), D: DEPTH[i], blank: i ? 0 : 2 }));
/* the folds of one edge: a narrow slot on the valley line, then a broad stone face standing out and slanting back */
function folds({ f, D, blank }) {
  if (!D) return [];
  const n = Math.max(1, Math.round(f.l / 3.15)),
    p = f.l / n;
  return Array.from({ length: n }, (_, i) => {
    const s = i * p,
      plain = i < blank,
      mid = plain ? [f.at(s, D * 0.2), f.at(s + p * 0.55, D * 0.6)] : [f.at(s + 0.95, 0), f.at(s + 1.1, D)];
    return { s, p, plain, pts: [f.at(s, 0), ...mid, f.at(s + p, D * 0.3), f.at(s + p, 0)] };
  });
}
/* the whole pleated outline */
const OUTLINE = edges().flatMap((e) => {
  const list = folds(e);
  return list.length ? list.flatMap((k) => k.pts.slice(0, 4)) : [e.f.at(0, 0)];
});
/* a flat level surface inside a ring */
function level(B, mat, ring, holes, y, color, up = 1) {
  const v = [ring, ...holes].map((r) => r.map(([x, z]) => new THREE.Vector2(x, z))),
    all = [ring, ...holes].flat();
  for (const t of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const [a, b, c] = t.map((i) => [all[i][0], y, all[i][1]]);
    B.quad(mat, a, b, c, c, [0, up, 0], color);
  }
}
/* a ring pulled in by d metres */
function inset(ring, d) {
  return ring.map((p, i) => {
    const a = frame(ring[(i + ring.length - 1) % ring.length], p).n,
      b = frame(p, ring[(i + 1) % ring.length]).n,
      k = d / Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] - (a[0] + b[0]) * k, p[1] - (a[1] + b[1]) * k];
  });
}
const GROUND = inset(BASE, 0.5);
/* a sloped glass face: two corners at y0 and one or two points above */
function slope(B, a, b, c, d, hint) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) / 6,
    h = Math.hypot(Math.hypot(c[0] - (a[0] + b[0]) / 2, c[2] - (a[2] + b[2]) / 2), c[1] - a[1]) / 6;
  B.quad('kstPyr', a, b, c, d, hint, '#fff', c === d ? [0, 0, l, 0, l / 2, h, l / 2, h] : [0, 0, l, 0, l, h, 0, h]);
}
/* a thin white strut from a to b */
function strut(B, a, b, r, color = '#d9dee0') {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    l = Math.hypot(dx, dz) || 1,
    s = [(-dz / l) * r, 0, (dx / l) * r],
    at = (p, k, y) => [p[0] + s[0] * k, p[1] + y, p[2] + s[2] * k];
  for (const k of [-1, 1])
    B.quad('plain', at(a, k, 0), at(b, k, 0), at(b, 0, r), at(a, 0, r), [s[0] * k, r, s[2] * k], color);
}
function bigPyramid(B, far) {
  const y = R + 0.9,
    mid = [PYRAMID.reduce((s, p) => s + p[0], 0) / 4, PYRAMID.reduce((s, p) => s + p[1], 0) / 4],
    top = [mid[0], APEX, mid[1]];
  PYRAMID.forEach((p, i) => {
    const q = PYRAMID[(i + 1) % 4],
      n = frame(p, q).n;
    wall(B, 'plain', p, q, R, y, n, '#b9bcb8');
    slope(B, [p[0], y, p[1]], [q[0], y, q[1]], top, top, [n[0], 0.6, n[1]]);
    if (!far) strut(B, [p[0], y, p[1]], top, 0.28);
  });
}
/* a little pyramid on the roof, turned like the building */
function smallPyramid(B, [x, z], far) {
  const c = 1.8 * 0.995,
    s = 1.8 * 0.1,
    k = [
      [x - c - s, z - c + s],
      [x + c - s, z - c - s],
      [x + c + s, z + c - s],
      [x - c + s, z + c + s],
    ],
    y = R + (far ? 0 : 0.35),
    top = [x, R + 1.8, z];
  k.forEach((p, i) => {
    const q = k[(i + 1) % 4],
      n = frame(p, q).n;
    if (!far) wall(B, 'plain', p, q, R, y, n, '#aeb4b4');
    slope(B, [p[0], y, p[1]], [q[0], y, q[1]], top, top, [n[0], 1, n[1]]);
    if (!far) strut(B, [p[0], y, p[1]], top, 0.07);
  });
}
function roof(B) {
  level(B, 'plain', OUTLINE, [PYRAMID, COURT], R, '#7b7b78');
  OUTLINE.forEach((p, i) => {
    // the parapet and its thin metal coping, following the folds
    const q = OUTLINE[(i + 1) % OUTLINE.length],
      f = frame(p, q),
      a = f.at(0, -0.25),
      b = f.at(f.l, -0.25);
    wall(B, 'plain', a, b, R, R + 0.45, [-f.n[0], -f.n[1]], '#8d8a80');
    B.quad(
      'plain',
      [p[0], R + 0.46, p[1]],
      [q[0], R + 0.46, q[1]],
      [b[0], R + 0.46, b[1]],
      [a[0], R + 0.46, a[1]],
      [0, 1, 0],
      '#9ea6aa',
    );
    const c = f.at(0, 0.06),
      d = f.at(f.l, 0.06);
    wall(B, 'plain', c, d, R + 0.3, R + 0.47, f.n, '#8d9496');
  });
}

/* ---------- the building ---------- */
function upperWalls(B, tint) {
  for (const e of edges()) {
    const { f } = e,
      list = folds(e);
    if (!list.length) {
      wall(B, 'kstStone', f.at(0, 0), f.at(f.l, 0), S, R + 0.45, f.n, tint);
      continue;
    }
    for (const [i, { s, pts, plain }] of list.entries()) {
      const [a, b, c, d, end] = pts;
      if (plain) {
        for (let k = 0; k < 4; k++)
          if (Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]) > 0.01)
            wall(B, 'kstStone', pts[k], pts[k + 1], S, R + 0.45, k === 3 ? f.u : frame(pts[k], pts[k + 1]).n, tint);
        continue;
      }
      wall(B, 'kstStone', a, b, S, R + 0.45, f.n, tint); // the back of the slot
      wall(B, 'kstStone', b, c, S, R + 0.45, [-f.u[0], -f.u[1]], tint);
      wall(B, 'kstStone', c, d, S, R + 0.45, f.n, tint);
      wall(B, 'kstStone', d, end, S, R + 0.45, f.u, tint);
      // in the slot: box, tall window, box, window, box
      const u0 = s + 0.06,
        u1 = s + 0.92,
        out = Math.min(0.55, e.D * 0.45);
      for (const [y0, h] of [
        [0.02, 1.25],
        [4.45, 1.35],
        [8.1, 1.95],
      ]) {
        const [p0, p1, q0, q1] = [f.at(u0, 0), f.at(u1, 0), f.at(u0, out), f.at(u1, out)],
          y = S + y0,
          uv = uvBox(MARBLE);
        wall(B, 'kstSheet', q0, q1, y, y + h, f.n, tint, uv);
        wall(B, 'kstSheet', p0, q0, y, y + h, [-f.u[0], -f.u[1]], '#d8d8d8', uv);
        wall(B, 'kstSheet', q1, p1, y, y + h, f.u, '#d8d8d8', uv);
        for (const [yy, up] of [
          [y, -1],
          [y + h, 1],
        ])
          B.quad(
            'plain',
            [p0[0], yy, p0[1]],
            [p1[0], yy, p1[1]],
            [q1[0], yy, q1[1]],
            [q0[0], yy, q0[1]],
            [0, up, 0],
            up > 0 ? '#c3c7ca' : '#5d6166',
          );
      }
      for (const [y0, h] of [
        [1.27, 3.18],
        [5.8, 2.3],
      ])
        wall(
          B,
          'kstSheet',
          f.at(u0 + 0.04, 0.03),
          f.at(u1 - 0.04, 0.03),
          S + y0,
          S + y0 + h,
          f.n,
          '#b4bab2',
          uvBox(WIN),
        );
      // a small dark camera or lamp under the overhang
      if (e.D > 1.2 || i % 3 === 0) {
        const [x, z] = f.at(s + 1.3, e.D * 0.55);
        B.box('plain', x, S - 0.22, z, 0.26, 0.22, 0.26, '#25282a');
      }
    }
  }
  // the underside of the overhang
  level(B, 'plain', OUTLINE, [], S, '#8f887a', -1);
}
const DOORX = -1946 - X0, // the middle of the north door, where the mapped footway reaches the wall
  LIFT = 0.2; // the path stands this much above the lawn, so that grass does not grow through it
// the north wall of the ground floor where the door is
const ZDOOR = GROUND[0][1] + ((DOORX - GROUND[0][0]) / (GROUND[1][0] - GROUND[0][0])) * (GROUND[1][1] - GROUND[0][1]);
/* the path to the door along OSM way 1455980456, from the Satpayev footway to the foot of the steps */
const PATH = [P([-1950.1, 2138.6]), P([-1946.8, 2168.2]), [DOORX, ZDOOR - 3.4]],
  HALF = 3, // the gap between the mapped lawns is about 6 m
  CROSS = [2165.8 - Z0, 2170.4 - Z0]; // the mapped footway that crosses it: no kerb there
const pathX = (z) => {
  const i = z < PATH[1][1] ? 0 : 1,
    [a, b] = [PATH[i], PATH[i + 1]];
  return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]);
};
/* the path meets the pavement flush and rises over the first two metres */
const pathLift = (z) => 0.02 + (LIFT - 0.02) * Math.min(1, (z - PATH[0][1]) / 2);
/* where the path is cut into pieces: every 3 m or less, and at each bend and break */
const CUTS = [PATH[0][1], PATH[0][1] + 2, ...CROSS, PATH[1][1], PATH[2][1]]
  .sort((a, b) => a - b)
  .flatMap((a, i, all) => {
    if (i === all.length - 1) return [a];
    const n = Math.max(1, Math.ceil((all[i + 1] - a) / 3));
    return Array.from({ length: n }, (_, k) => a + ((all[i + 1] - a) * k) / n);
  });
function northDoor(B, ground) {
  const zw = ZDOOR,
    g = ground(DOORX, zw - 4) + KERB + LIFT,
    rise = (F - g) / 6,
    base = g - 0.6;
  // the double door, about 2.2 by 2.6 m, in its frame
  B.box('plain', DOORX, F, zw - 0.12, 2.4, 2.72, 0.2, '#5a3620');
  wall(B, 'kstSheet', [DOORX - 1.1, zw - 0.24], [DOORX + 1.1, zw - 0.24], F, F + 2.6, [0, -1], '#fff', uvBox(DOOR));
  B.box('plain', DOORX + 0.4, F + 1.4, zw - 0.27, 0.32, 0.42, 0.04, '#e9ecec');
  // the landing and five steps below it, between low stone cheeks that step down with them
  B.box('conc', DOORX, base, zw - 0.75, 6.4, F - base, 1.5, '#c9c2b6');
  for (let k = 1; k < 6; k++)
    B.box(
      'conc',
      DOORX,
      base,
      zw - 1.5 - 0.36 * (k - 0.5),
      6.4,
      F - base - rise * k,
      0.36,
      k % 2 ? '#d6d0c4' : '#aaa397',
    );
  for (const s of [-1, 1]) {
    const x = DOORX + s * 3.5;
    B.box('conc', x, base, zw - 0.75, 0.6, F + 0.12 - base, 1.5, '#d2c5b8');
    B.box('conc', x, base, zw - 2.45, 0.6, g + 0.62 - base, 1.9, '#d2c5b8');
    // small square stone urns: one by the door, one at the foot of the steps
    for (const [ux, y, z] of [
      [DOORX + s * 1.75, F, zw - 0.55],
      [x, g + 0.62, zw - 3.05],
    ]) {
      B.box('conc', ux, y, z, 0.42, 0.42, 0.42, '#c9bdb0');
      B.box('conc', ux, y + 0.42, z, 0.54, 0.1, 0.54, '#d6cbbf');
    }
  }
}
/* the main entrance under the canopy, where OSM way 1455980458 reaches the west wall: estimated, no photo seen */
const WDOOR = (() => {
  const f = frame(GROUND[7], GROUND[8]);
  return { f, s: ((2216 - Z0 - GROUND[7][1]) / (GROUND[8][1] - GROUND[7][1])) * f.l };
})();
function westDoors(B, ground) {
  const { f, s } = WDOOR,
    at = (a, d) => f.at(s + a, d),
    y = ground(...at(0, 0.6)) + KERB + 0.12,
    top = y + 2.7,
    bar = (a, b, y0, y1, d, color) => {
      // a member of the frame from a to b along the wall, standing d out of it
      const [p, q, r, t] = [at(a, d), at(b, d), at(a, 0), at(b, 0)];
      wall(B, 'plain', p, q, y0, y1, f.n, color);
      wall(B, 'plain', r, p, y0, y1, [-f.u[0], -f.u[1]], color);
      wall(B, 'plain', q, t, y0, y1, f.u, color);
      for (const [h, up] of [
        [y0, -1],
        [y1, 1],
      ])
        B.quad('plain', [r[0], h, r[1]], [t[0], h, t[1]], [q[0], h, q[1]], [p[0], h, p[1]], [0, up, 0], color);
    };
  // two brown double doors with glass, a stone surround and a dark lintel
  for (let i = 0; i < 4; i++) {
    const a = -2.4 + i * 1.2;
    wall(
      B,
      'kstSheet',
      at(a, 0.16),
      at(a + 1.2, 0.16),
      y,
      top,
      f.n,
      '#fff',
      uvBox([GLAZE[0] + GLAZE[2] * 0.3 + 2, 82, GLAZE[2] / LIGHTS - 4, 200]),
    );
    for (const [u, v] of [
      [a, a + 0.14],
      [a + 1.06, a + 1.2],
    ])
      bar(u, v, y, top, 0.24, '#6a3d22');
    bar(a + 0.14, a + 1.06, y, y + 0.35, 0.22, '#6a3d22');
    bar(a + (i % 2 ? 0.2 : 0.9), a + (i % 2 ? 0.3 : 1), y + 0.95, y + 1.55, 0.32, '#d8b060');
  }
  for (const a of [-2.85, 2.4]) bar(a, a + 0.45, y - 0.6, top + 0.4, 0.42, '#e4e0d5');
  bar(-2.85, 2.85, top, top + 0.4, 0.44, '#5d6166');
  bar(-3.1, 3.1, y - 0.8, y, 0.9, '#b9b2a6'); // the threshold
}
function groundFloor(B, ground, tint) {
  for (let i = 0; i < GROUND.length; i++) {
    const f = frame(GROUND[i], GROUND[(i + 1) % GROUND.length]),
      n = Math.max(1, Math.round(f.l / 3)),
      p = f.l / n;
    for (let j = 0; j < n; j++) {
      const a = f.at(j * p, 0),
        b = f.at((j + 1) * p, 0),
        mx = (a[0] + b[0]) / 2,
        mz = (a[1] + b[1]) / 2,
        o = f.at((j + 0.5) * p, 1),
        g = ground(o[0], o[1]),
        door = i === 0 && Math.abs(mx - DOORX) < 3.6,
        west = f.n[0] < -0.8 && mz + Z0 > 2207 && mz + Z0 < 2228,
        low = door ? F : west ? g + 0.15 : Math.min(S, Math.max(F + 0.9, g + 0.35));
      // the pink-brown base, the band of glass above it, grey posts between the bays
      for (let k = 0, y = -5; y < low - 0.01; k++) {
        const top = k ? Math.min(low, y + 1.3) : Math.min(low, F - 0.4);
        wall(B, 'kstSheet', a, b, y, top, f.n, tint, uvBox(BASESTONE, Math.min(1, p / 3)));
        y = top;
      }
      if (low < S - 0.15) {
        wall(B, 'kstSheet', a, b, low, S, f.n, '#fff', bay(i * 3 + j));
        const post = f.at(j * p, 0.08);
        B.box('plain', post[0], low, post[1], 0.14, S - low, 0.14, '#8d9496');
      }
    }
  }
}
/* the west entrance: a flat canopy on square marble columns, reaching out between the pools */
const CANOPY = [
  [-1982.2, 2212.4],
  [-1951.6, 2209.7],
  [-1950.4, 2221.8],
  [-1981, 2224.6],
].map(P);
const CY = 5.5;
const COLUMNS = [0.04, 0.22, 0.4, 0.58, 0.76].flatMap((t) =>
  [0.08, 0.92].map((v) => {
    const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    return mix(mix(CANOPY[0], CANOPY[1], t), mix(CANOPY[3], CANOPY[2], t), v);
  }),
);
function canopy(B, ground) {
  level(B, 'plain', CANOPY, [], CY + 0.95, '#8d8d88');
  level(B, 'plain', CANOPY, [], CY, '#c4c6c2', -1);
  CANOPY.forEach((p, i) => {
    const q = CANOPY[(i + 1) % 4],
      n = frame(p, q).n;
    wall(B, 'kstStone', p, q, CY, CY + 0.95, n);
    const f = frame(p, q);
    wall(B, 'plain', f.at(0, 0.05), f.at(f.l, 0.05), CY + 0.82, CY + 0.96, n, '#8d9496');
  });
  for (const [x, z] of COLUMNS) {
    const g = ground(x, z);
    B.box('plain', x, g - 0.4, z, 0.7, CY - g + 0.4, 0.7, '#d9d5cc', 'b');
    B.box('plain', x, g - 0.1, z, 0.95, 0.35, 0.95, '#a89488');
  }
}
/* the courtyard on the roof side of the second floor: glass walls, beds, little trees and pools */
function court(B) {
  level(B, 'conc', COURT, [], S + 0.05, '#c4bcae');
  level(B, 'plain', COURT, [COURT_IN], R + 0.02, '#7b7b78');
  COURT_IN.forEach((p, i) => {
    const f = frame(p, COURT_IN[(i + 1) % 4]),
      n = Math.round(f.l / 3.3);
    for (let j = 0; j < n; j++)
      for (const y of [S + 0.05, S + 5.3])
        wall(
          B,
          'kstSheet',
          f.at((j * f.l) / n, 0),
          f.at(((j + 1) * f.l) / n, 0),
          y,
          y + 5.3,
          [-f.n[0], -f.n[1]],
          '#fff',
          bay(i * 5 + j + (y > S + 1 ? 3 : 0)),
        );
    wall(B, 'plain', f.at(0, 0), f.at(f.l, 0), R, R + 0.45, [-f.n[0], -f.n[1]], '#9ea6aa');
    wall(B, 'plain', f.at(0, 0), f.at(f.l, 0), R, R + 0.45, f.n, '#9ea6aa');
  });
  for (const [x, z] of [
    [-1924, 2243],
    [-1912, 2247],
    [-1922, 2266],
    [-1910, 2263],
    [-1918, 2255],
  ].map(P)) {
    B.box('plain', x, S + 0.05, z, 4, 0.4, 4, '#a89488');
    B.box('plain', x, S + 0.45, z, 3.6, 0.06, 3.6, '#4f6b35');
    spruce(B, x, z, S + 0.3, 3.6, '#3d5c33');
  }
  B.box('plain', -1917 - X0, S + 0.06, 2269 - Z0, 8, 0.3, 4, '#c9c2b6');
  B.box('tint', -1917 - X0, S + 0.36, 2269 - Z0, 7.4, 0.02, 3.4, '#9fc4cc');
}
function spruce(B, x, z, y, h, color) {
  B.cyl('plain', x, y, z, h * 0.03, h * 0.2, '#4a382a', 5);
  for (let k = 0; k < 6; k++) {
    const a = y + h * (0.1 + k * 0.14),
      r = h * 0.23 * (1 - k / 7);
    B.lathe(
      'plain',
      x + Math.sin(k * 2.4 + x) * 0.12,
      z + Math.cos(k * 2.4 + x) * 0.12,
      [
        [r * 0.35, a + h * 0.02],
        [r, a],
        [r * 0.45, a + h * 0.12],
        [0.03, a + h * 0.24],
      ],
      9,
      color,
      (i, q) => (q === 1 && i % 2 ? '#1f3522' : color),
    );
  }
}
/* long pools with stone rims and a row of nozzles; no water jets, as nobody knows whether they play today */
function pools(B, ground) {
  for (const q of POOLS) {
    q.forEach((p, i) => {
      const f = frame(p, q[(i + 1) % 4]),
        n = Math.ceil(f.l / 4);
      for (let j = 0; j < n; j++) {
        const a = f.at((j * f.l) / n, 0),
          b = f.at(((j + 1) * f.l) / n, 0),
          c = f.at((j * f.l) / n, -0.55),
          d = f.at(((j + 1) * f.l) / n, -0.55),
          [ga, gb] = [ground(...a) + 0.5, ground(...b) + 0.5],
          v = (s, y) => [s[0], y, s[1]];
        B.quad('conc', v(a, ga - 1), v(b, gb - 1), v(b, gb), v(a, ga), [f.n[0], 0, f.n[1]], '#cbc3b5');
        B.quad('conc', v(c, ga - 1), v(d, gb - 1), v(d, gb), v(c, ga), [-f.n[0], 0, -f.n[1]], '#b4ac9e');
        B.quad('conc', v(a, ga), v(b, gb), v(d, gb), v(c, ga), [0, 1, 0], '#e2dccf');
      }
    });
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      a = mid(q[0], q[1]),
      b = mid(q[3], q[2]),
      n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.5);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t,
        g = ground(x, z);
      B.cyl('plain', x, g, z, 0.14, 0.12, '#6d7274', 6);
    }
  }
}
/* a rounded limb from a to b, thinning from ra to rb; w: how much wider than deep it is */
function limb(B, a, b, ra, rb, color, w = 1, seg = 8) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = Math.hypot(...d),
    t = d.map((v) => v / l),
    // u: level and across the limb (east for an upright one), v: square to both
    k = Math.hypot(t[0], t[2]),
    u = k < 0.5 ? [1, 0, 0] : [-t[2] / k, 0, t[0] / k],
    v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]],
    dir = (i) => {
      const q = (i / seg) * Math.PI * 2;
      return u.map((c, j) => c * Math.cos(q) * w + v[j] * Math.sin(q));
    },
    at = (p, r, n) => p.map((c, j) => c + n[j] * r);
  for (let i = 0; i < seg; i++) {
    const [m, n, h] = [dir(i), dir(i + 1), dir(i + 0.5)];
    B.quad('plain', at(a, ra, m), at(a, ra, n), at(b, rb, n), at(b, rb, m), h, color);
    B.quad('plain', a, at(a, ra, m), at(a, ra, n), at(a, ra, n), [-t[0], -t[1], -t[2]], color);
    B.quad('plain', b, at(b, rb, m), at(b, rb, n), at(b, rb, n), t, color);
  }
}
/* limbs end to end through [x, y, z, r] */
const chain = (B, pts, color, w, seg) => {
  for (let i = 1; i < pts.length; i++) limb(B, pts[i - 1], pts[i], pts[i - 1][3], pts[i][3], color, w, seg);
};
/* a block of veined red-brown marble */
function marble(B, x, y, z, sx, sy, sz, color) {
  const c = [
    [x - sx / 2, z - sz / 2],
    [x + sx / 2, z - sz / 2],
    [x + sx / 2, z + sz / 2],
    [x - sx / 2, z + sz / 2],
  ];
  c.forEach((p, i) =>
    wall(B, 'kstSheet', p, c[(i + 1) % 4], y, y + sy, frame(p, c[(i + 1) % 4]).n, color, uvBox(MARBLE)),
  );
  level(B, 'plain', c, [], y + sy, color);
  level(B, 'plain', c, [], y, color, -1);
}
/* a plain seated bronze figure on red-brown marble, and a rider on a low plinth: no likeness. Poses are estimated */
function statues(B, ground, year) {
  const bronze = '#968468',
    dark = '#7d6d55';
  if (year >= 2004) {
    // it faces north, towards the street
    const [x, z] = P([-1979, 2183]),
      g = ground(x, z);
    B.box('conc', x, g - 0.3, z, 3.2, 0.65, 3.2, '#c4bbae');
    marble(B, x, g + 0.35, z, 1.9, 0.25, 2.1, '#c4a08f');
    marble(B, x, g + 0.6, z, 1.6, 1.6, 1.8, '#b8907e');
    marble(B, x, g + 2.2, z, 1.8, 0.14, 2, '#c4a08f');
    const y = g + 2.34,
      at = (a, b, c, r) => [x + a, y + b, z + c, r];
    // the seat, a plain block with a low back
    B.box('plain', x, y, z + 0.42, 1.06, 0.72, 0.8, dark);
    B.box('plain', x, y + 0.72, z + 0.76, 1.06, 0.42, 0.12, dark);
    // hips, chest, sloping shoulders
    chain(
      B,
      [
        at(0, 0.66, 0.4, 0.29),
        at(0, 1.05, 0.44, 0.25),
        at(0, 1.5, 0.4, 0.27),
        at(0, 1.7, 0.39, 0.2),
        at(0, 1.8, 0.38, 0.09),
      ],
      bronze,
      1.45,
      10,
    );
    // neck and head
    chain(B, [at(0, 1.72, 0.37, 0.1), at(0, 1.92, 0.34, 0.1)], bronze);
    chain(
      B,
      [
        at(0, 1.86, 0.32, 0.1),
        at(0, 1.96, 0.31, 0.17),
        at(0, 2.12, 0.32, 0.19),
        at(0, 2.25, 0.34, 0.14),
        at(0, 2.31, 0.35, 0.04),
      ],
      bronze,
      0.9,
    );
    // the lap between the thighs, as the cloth of a long coat hangs there
    B.quad(
      'plain',
      at(-0.24, 0.9, 0.3).slice(0, 3),
      at(0.24, 0.9, 0.3).slice(0, 3),
      at(0.27, 0.8, -0.42).slice(0, 3),
      at(-0.27, 0.8, -0.42).slice(0, 3),
      [0, 1, 0],
      dark,
    );
    B.quad(
      'plain',
      at(-0.27, 0.8, -0.42).slice(0, 3),
      at(0.27, 0.8, -0.42).slice(0, 3),
      at(0.3, 0.3, -0.36).slice(0, 3),
      at(-0.3, 0.3, -0.36).slice(0, 3),
      [0, 0, -1],
      dark,
    );
    for (const s of [-1, 1]) {
      // thigh, knee, shin and shoe
      chain(B, [at(s * 0.2, 0.8, 0.34, 0.2), at(s * 0.29, 0.8, -0.38, 0.17), at(s * 0.29, 0.72, -0.5, 0.13)], bronze);
      chain(
        B,
        [at(s * 0.29, 0.84, -0.4, 0.16), at(s * 0.29, 0.45, -0.42, 0.15), at(s * 0.3, 0.08, -0.4, 0.11)],
        bronze,
      );
      chain(B, [at(s * 0.3, 0.09, -0.32, 0.1), at(s * 0.33, 0.07, -0.72, 0.07)], dark, 1.2);
      // shoulder, elbow, and a hand resting on the knee
      chain(
        B,
        [
          at(s * 0.36, 1.62, 0.39, 0.13),
          at(s * 0.47, 1.4, 0.38, 0.14),
          at(s * 0.52, 1.05, 0.28, 0.11),
          at(s * 0.36, 0.99, -0.22, 0.08),
          at(s * 0.31, 0.96, -0.42, 0.07),
        ],
        bronze,
      );
    }
  }
  if (year >= 2013) {
    // the horse looks west
    const [x, z] = P([-1984, 2151]),
      g = ground(x, z);
    B.box('conc', x, g - 0.3, z, 3.4, 1.0, 1.8, '#c4bbae');
    const at = (a, b, c, r) => [x + a, g + 0.7 + b, z + c, r];
    chain(
      B,
      [
        at(1.12, 1.45, 0, 0.2),
        at(0.85, 1.42, 0, 0.38),
        at(0, 1.35, 0, 0.36),
        at(-0.75, 1.42, 0, 0.36),
        at(-1.02, 1.5, 0, 0.22),
      ],
      bronze,
      0.9,
      10,
    );
    chain(B, [at(-0.75, 1.5, 0, 0.32), at(-1.2, 2.1, 0, 0.18), at(-1.3, 2.3, 0, 0.13)], bronze, 0.75);
    chain(B, [at(-1.18, 2.3, 0, 0.16), at(-1.42, 2.12, 0, 0.14), at(-1.78, 1.86, 0, 0.09)], bronze, 0.8);
    chain(B, [at(1.12, 1.55, 0, 0.09), at(1.38, 1.2, 0, 0.11), at(1.42, 0.6, 0, 0.04)], dark);
    for (const s of [-1, 1]) {
      limb(B, at(-1.2, 2.36, s * 0.08), at(-1.18, 2.54, s * 0.09), 0.05, 0.01, bronze, 1, 5);
      chain(
        B,
        [
          at(-0.8, 1.3, s * 0.2, 0.17),
          at(-0.82, 0.65, s * 0.2, 0.09),
          at(-0.8, 0.12, s * 0.2, 0.06),
          at(-0.82, 0, s * 0.2, 0.09),
        ],
        bronze,
      );
      chain(
        B,
        [
          at(0.9, 1.35, s * 0.2, 0.22),
          at(1.05, 0.68, s * 0.2, 0.1),
          at(0.95, 0.12, s * 0.2, 0.06),
          at(0.93, 0, s * 0.2, 0.09),
        ],
        bronze,
      );
      // the rider's leg and arm
      chain(
        B,
        [
          at(0.08, 1.78, s * 0.2, 0.15),
          at(-0.28, 1.5, s * 0.42, 0.12),
          at(-0.12, 0.92, s * 0.44, 0.08),
          at(-0.32, 0.88, s * 0.44, 0.06),
        ],
        dark,
      );
      chain(B, [at(0.05, 2.42, s * 0.24, 0.1), at(0.02, 2.1, s * 0.34, 0.09), at(-0.42, 1.98, s * 0.12, 0.06)], dark);
    }
    chain(
      B,
      [
        at(0.1, 1.65, 0, 0.24),
        at(0.08, 2.1, 0, 0.2),
        at(0.05, 2.45, 0, 0.23),
        at(0.04, 2.6, 0, 0.09),
        at(0.02, 2.68, 0, 0.08),
      ],
      dark,
    );
    chain(B, [at(0.02, 2.66, 0, 0.09), at(0, 2.78, 0, 0.15), at(0.01, 2.94, 0, 0.14), at(0.02, 3.03, 0, 0.04)], dark);
  }
}
/* the path to the door with its low kerbs, dark benches, bins, black square lamp posts and spruces */
function approach(B, ground) {
  const top = (x, z) => ground(x, z) + KERB + pathLift(z),
    v = (x, z, up = 0) => [x, top(x, z) + up, z];
  for (let i = 0; i < CUTS.length - 1; i++) {
    const a = CUTS[i],
      b = CUTS[i + 1],
      xa = pathX(a),
      xb = pathX(b);
    B.quad('pave', v(xa - HALF, a), v(xa + HALF, a), v(xb + HALF, b), v(xb - HALF, b), [0, 1, 0], '#e6e0d6', [
      0,
      a / 4,
      1.5,
      a / 4,
      1.5,
      b / 4,
      0,
      b / 4,
    ]);
    // one continuous kerb on each side that lies on the slope with the paving
    const mid = (a + b) / 2;
    if (a < PATH[0][1] + 1.9 || (mid > CROSS[0] && mid < CROSS[1])) continue;
    for (const s of [-1, 1]) {
      const oa = xa + s * HALF,
        ob = xb + s * HALF,
        ia = oa - s * 0.18,
        ib = ob - s * 0.18;
      B.quad('conc', v(ia, a, 0.09), v(oa, a, 0.09), v(ob, b, 0.09), v(ib, b, 0.09), [0, 1, 0], '#a29e95');
      for (const [p, q, n] of [
        [oa, ob, s],
        [ia, ib, -s],
      ])
        B.quad('conc', v(p, a, -0.45), v(q, b, -0.45), v(q, b, 0.09), v(p, a, 0.09), [n, 0, 0], '#8b877f');
      // close the ends of each run of kerb
      for (const [z, o, inner, dir] of [
        [a, oa, ia, -1],
        [b, ob, ib, 1],
      ])
        if (z === CROSS[0] || z === CROSS[1] || z === PATH[2][1] || (dir < 0 && z <= PATH[0][1] + 2))
          B.quad('conc', v(inner, z, -0.45), v(o, z, -0.45), v(o, z, 0.09), v(inner, z, 0.09), [0, 0, dir], '#8b877f');
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [2150, 2160].map((v) => v - Z0)) {
      const x = pathX(z) + s * 3.1,
        g = ground(x, z) + pathLift(z),
        c = '#2b2624';
      for (const k of [-0.7, 0.7]) B.box('plain', x, g, z + k, 0.6, 0.55, 0.09, '#1c1d1e');
      for (const k of [-0.18, 0, 0.18]) B.box('plain', x + k, g + 0.55, z, 0.14, 0.06, 1.8, c);
      for (const k of [0.72, 0.92]) B.box('plain', x + s * (0.2 + k * 0.1), g + k, z, 0.07, 0.15, 1.8, c);
      B.box('plain', x, g, z + 1.35, 0.4, 0.85, 0.4, '#232526');
    }
    for (const z of [2144, 2156, 2172].map((v) => v - Z0)) {
      const x = pathX(z) + s * 3.7,
        g = ground(x, z);
      B.box('plain', x, g, z, 0.16, 4.1, 0.16, '#17191b');
      B.box('plain', x - s * 0.3, g + 4.05, z, 0.75, 0.14, 0.24, '#17191b');
      B.box('lamp', x - s * 0.45, g + 3.98, z, 0.38, 0.07, 0.2, '#fff');
    }
  }
  for (const [x, z, h, c] of [
    [-9.5, -16, 14, '#2f4a32'],
    [-11, -22, 11, '#3a5540'],
    [-15, -13, 12, '#2f4a32'],
    [9, -15, 8.5, '#4d6a60'],
    [18, -5, 9, '#35503a'],
    [27, -13, 12, '#2f4a32'],
    [40, -12, 10, '#35503a'],
  ])
    spruce(B, DOORX + x, ZDOOR + z, ground(DOORX + x, ZDOOR + z), h, c);
  // the fence along the east and south
  for (const [a, b] of [
    [P([-1874, 2160]), P([-1872, 2303])],
    [P([-1872, 2303]), P([-1956, 2311])],
  ]) {
    const f = frame(a, b),
      n = Math.ceil(f.l / 2.5);
    for (let i = 0; i < n; i++) {
      const p = f.at((i * f.l) / n, 0),
        q = f.at(((i + 1) * f.l) / n, 0),
        [gp, gq] = [ground(...p), ground(...q)];
      B.box('plain', p[0], gp, p[1], 0.1, 1.45, 0.1, '#25282a');
      for (const y of [0.35, 1.25]) wall2(B, p, q, gp + y, gq + y, f.n);
    }
  }
}
function wall2(B, p, q, a, b, n) {
  for (const s of [1, -1])
    B.quad(
      'plain',
      [p[0], a, p[1]],
      [q[0], b, q[1]],
      [q[0], b + 0.08, q[1]],
      [p[0], a + 0.08, p[1]],
      [n[0] * s, 0, n[1] * s],
      '#25282a',
    );
}

function build(B, { ground, year }) {
  // before the 2011-12 works: the first, greyer stone
  const tint = year < 2012 ? '#cbcbc5' : '#faf2e2';
  upperWalls(B, tint);
  groundFloor(B, ground, tint);
  northDoor(B, ground);
  westDoors(B, ground);
  canopy(B, ground);
  roof(B);
  court(B);
  bigPyramid(B);
  for (const p of SMALL) smallPyramid(B, p);
  pools(B, ground);
  statues(B, ground, year);
  approach(B, ground);
}
/* from 300 m on: the pleated block, the slots as dark stripes and the pyramids */
function far(B) {
  for (const e of edges()) {
    const { f } = e,
      list = folds(e);
    if (!list.length) wall(B, 'plain', f.at(0, 0), f.at(f.l, 0), S, R + 0.45, f.n, '#c9c6bb');
    for (const { pts, plain } of list) {
      wall(B, 'plain', pts[0], pts[1], S, R + 0.45, f.n, plain ? '#cbc8bd' : '#6d7274');
      wall(B, 'plain', pts[1], pts[3], S, R + 0.45, f.n, '#cbc8bd');
      wall(B, 'plain', pts[3], pts[4], S, R + 0.45, f.n, '#cbc8bd');
    }
    wall(B, 'plain', f.at(0, 0), f.at(f.l, 0), -5, S, f.n, '#59585a');
  }
  level(B, 'plain', OUTLINE, [PYRAMID, COURT], R, '#77777a');
  level(B, 'plain', COURT, [], S, '#8d9a80');
  bigPyramid(B, true);
  for (const p of SMALL) smallPyramid(B, p, true);
}

const ring = (r) => r.map((p, i) => [...p, ...r[(i + 1) % r.length]]);
const door = ZDOOR;
export default {
  id: 'kasteev-museum',
  x: X0,
  z: Z0,
  yaw: 0,
  from: 1976,
  skins: Object.fromEntries(
    [
      'r19917634',
      'r19917636',
      'r19917637',
      'w1455980344',
      'w1455980345',
      ...Array.from({ length: 78 }, (_, i) => 'w' + (1455980347 + i)),
    ].map((id) => [id, null]),
  ),
  facades: { kstStone: stone, kstSheet: sheet, kstPyr: panes },
  // the landing, the steps and the path; a getter, because the path's heights need the loaded map
  get floors() {
    const base = H(X0, Z0),
      top = (z) => H(X0 + pathX(z), Z0 + z) - base + KERB + pathLift(z);
    return [
      { x0: DOORX - 3.2, x1: DOORX + 3.2, z0: door - 1.5, z1: door + 0.1, h0: F, h1: F },
      { x0: DOORX - 3.2, x1: DOORX + 3.2, z0: door - 3.4, z1: door - 1.49, h0: top(door - 3.4), h1: F },
      ...CUTS.slice(1).map((b, i) => {
        const a = CUTS[i],
          x = pathX((a + b) / 2);
        return { x0: x - HALF, x1: x + HALF, z0: a, z1: b + 0.01, h0: top(a), h1: top(b) };
      }),
    ];
  },
  walls: [
    ...ring(GROUND),
    // the stone cheeks of the steps
    ...[-3.6, 3.6].map((x) => [DOORX + x, door - 3, DOORX + x, door - 0.4]),
    ...COLUMNS.map(([x, z]) => [x - 0.1, z, x + 0.1, z]),
    ...POOLS.flatMap(ring),
    // the plinths of the two statues, from the year each was put up
    ...[
      [2004, -1979, 2183, 1.2, 1.2],
      [2013, -1984, 2151, 1.3, 0.5],
    ].flatMap(([y, x, z, a, b]) =>
      YEAR < y
        ? []
        : ring(
            [
              [x - a, z - b],
              [x + a, z - b],
              [x + a, z + b],
              [x - a, z + b],
            ].map(P),
          ),
    ),
  ],
  build,
  far,
};
