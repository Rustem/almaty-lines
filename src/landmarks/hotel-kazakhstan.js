/* Hotel Kazakhstan, Dostyk Avenue 52 (1977). Plan from OpenStreetMap; the faces, the end walls and the crown measured
   on reference/hotel-kazakhstan/ (front-2025, tower-2018, view-2018). See docs/sights/hotel-kazakhstan.md.
   Local x runs south along the tower, z out of the west face towards Dostyk.
   Estimated: the podium walls, the forecourt steps, the lowest three tower floors, the night colours. */
import { glass, lit, part } from '../city.js';
import { YEAR } from '../era.js';

const STONE = '#fffaf0',
  PALE = '#f4f0e0',
  LEDGE = '#f1eed8',
  UNDER = '#6a6452',
  ROOF = '#a9a496',
  GRANITE = ['#dcb6a0', '#d8b19b', '#dfb9a4', '#dab49e'], // pale pink slabs, after the copings in panoramio.jpg
  GILT = '#f8f2de', // the tint of the podium's roof edge, the same pale champagne as the crown
  FLOOR = 3.05, // one storey
  GRID = 84, // the top ledge of the honeycomb
  ROWS = 21,
  LOW = GRID - ROWS * FLOOR, // under it: three floors with balconies
  BAR = 87, // the dark glazed floor
  BAND = 89.5, // the folded parapet
  RIM = 92.7,
  EDGE = 97.7, // the crown between its points
  TIP = 100.7,
  SLAB = 8, // the podium roof is 8 to 10
  floodlit = YEAR >= 2018; // the facade lighting came in October 2018

/* ---------- two painted sheets for the whole building: columns side by side, four storeys high ---------- */
const S = {
  winA: [2, 90],
  winB: [94, 182],
  winC: [186, 274],
  panel: [282, 362],
  slot: [374, 424],
  bar: [438, 506],
  windows: [6, 232],
  stone: [244, 320],
  crown: [334, 426],
  rings: [440, 468],
};
const sheetOf = (k) => (['windows', 'stone', 'crown', 'rings'].includes(k) ? 'hkStone' : 'hkGlass');
const wash = (e, H, c, [a, b]) => {
  if (!floodlit) return;
  e.fillStyle = c;
  e.fillRect(a - 4, 0, b - a + 8, H);
};
function glassSheet(g, e, W, H) {
  const F = H / 4;
  g.fillStyle = '#d6d0b8';
  g.fillRect(0, 0, W, H);
  wash(e, H, '#1d1912', S.panel);
  for (let f = 0; f < 4; f++) {
    const y = f * F;
    // the glazed side of a fold: blue-grey panels round a tall window, a low panel under it, the floor edge
    for (const [a, b] of [S.winA, S.winB, S.winC]) {
      const w = b - a;
      part(g, '#728a93', 110, a - 2, y, w + 4, F);
      part(g, '#839aa2', 120, a + 1, y + 88, w - 2, 28);
      part(g, '#3c4a50', 90, a, y + 84, w, 3);
      for (const x of [a + 15, b - 17]) part(g, '#3c4a50', 90, x, y + 8, 2, 108);
      glass(g, a + 20, y + 14, w - 40, 68, '#dfe0d8', 2);
      lit(e, a + 20, y + 14, w - 40, 68, 0.42);
      part(g, '#e9e5cf', 170, a - 2, y + F - 9, w + 4, 9);
      part(g, '#4c4a3e', 100, a - 2, y, w + 4, 6);
    }
    // the blank side: ribbed cladding, streaked by rain
    const [p, q] = S.panel;
    part(g, '#e0dbc6', 150, p - 6, y, q - p + 12, F);
    for (let x = p - 6; x < q + 6; x += 6) {
      g.fillStyle = `rgba(${x % 4 ? '90,82,56' : '255,252,232'},${0.03 + ((x * 7 + f * 13) % 10) * 0.008})`;
      g.fillRect(x, y, 5, F);
    }
    part(g, '#7d765f', 100, p - 6, y + F - 3, q - p + 12, 3);
  }
  for (let f = 0; f < 4; f++) {
    const y = f * F;
    // the slot beside the rounded pier: a small window, then a cream panel with a cast ring
    const [a, b] = S.slot,
      m = (a + b) / 2;
    part(g, '#2b2b2b', 60, a - 4, y, b - a + 8, F);
    glass(g, a + 6, y + 8, b - a - 12, 48, '#4a463e', 1);
    lit(e, a + 6, y + 8, b - a - 12, 48, 0.5);
    part(g, '#dccfa6', 200, a - 4, y + 62, b - a + 8, 58);
    g.strokeStyle = '#a99a6c';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(m, y + 91, 17, 0, 7);
    g.stroke();
    if (floodlit) {
      e.fillStyle = '#4a3a1c';
      e.fillRect(a - 4, y + 62, b - a + 8, 58);
    }
  }
  // the glazed top floor, also the podium windows
  const [u, v] = S.bar;
  for (let f = 0; f < 4; f++) {
    const y = f * F;
    part(g, '#c9c7bc', 130, u - 4, y, 74, F);
    glass(g, u + 3, y + 5, v - u - 6, F - 10, '#d8d6cc', 1);
    lit(e, u + 3, y + 5, v - u - 6, F - 10, 0.8);
    if (f < 3) continue;
    // the lowest one is also the front doors: always lit, a warm lobby behind them
    const q = e.createLinearGradient(0, y + 5, 0, y + F - 5);
    q.addColorStop(0, '#ffcf88');
    q.addColorStop(1, '#c98a45');
    e.fillStyle = q;
    e.fillRect(u + 3, y + 5, v - u - 6, F - 10);
    e.fillStyle = 'rgba(0,0,0,.65)';
    e.fillRect((u + v) / 2 - 1, y + 5, 2.5, F - 10);
    e.fillRect(u + 3, y + 5 + (F - 10) * 0.3, v - u - 6, 2);
  }
}
function stoneSheet(g, e, W, H) {
  const F = H / 4;
  g.fillStyle = '#e2d8c4';
  g.fillRect(0, 0, W, H);
  wash(e, H, '#2e271a', S.windows);
  wash(e, H, '#2e271a', S.stone);
  // white shell rock in square slabs
  const slabs = (a, b) => {
    part(g, '#ebe1d0', 150, a - 4, 0, b - a + 8, H);
    for (let y = 0, r = 0; y < H; y += F / 4, r++)
      for (let x = a - 4, k = 0; x < b + 4; x += 25, k++) {
        g.fillStyle = ['#efe6d6', '#e6dac8', '#ebe2d3', '#e9decb', '#f0e8da'][(r * 3 + k * 7 + ((r * k) % 3)) % 5];
        g.fillRect(x, y, Math.min(24, b + 4 - x), F / 4 - 1);
      }
    g.fillStyle = 'rgba(120,105,85,.22)';
    for (let y = 0; y < H; y += F / 4) g.fillRect(a - 4, y + F / 4 - 1, b - a + 8, 1);
  };
  slabs(...S.windows);
  slabs(...S.stone);
  for (let f = 0; f < 4; f++) {
    const y = f * F;
    for (const x of [66, 138]) {
      part(g, '#8d8474', 90, x - 3, y + 38, 38, 42);
      glass(g, x, y + 41, 32, 36, '#4b4a46', 2);
      lit(e, x, y + 41, 32, 36, 0.35);
    }
    part(g, '#8c8576', 90, 114, y + 46, 8, 8);
  }
  // the crown: gold-anodised tubes side by side, pale champagne by day; the strong gold is only in the night light
  const [c, d] = S.crown;
  part(g, '#a0977a', 80, c - 6, 0, d - c + 12, H);
  if (floodlit) {
    e.fillStyle = '#5a3a0c';
    e.fillRect(c - 6, 0, d - c + 12, H);
  }
  for (let i = 0; i < 6; i++) {
    const x = c + (i * (d - c)) / 6,
      w = (d - c) / 6;
    for (const [o, k, v, col, glow] of [
      [0.08, 0.84, 150, '#ddd3ae', '#a87222'],
      [0.24, 0.46, 205, '#eee6c6', '#d69a38'],
      [0.36, 0.18, 235, '#fcf7e2', '#f0ba58'],
    ]) {
      part(g, col, v, x + w * o, 0, w * k, H);
      if (floodlit) {
        e.fillStyle = glow;
        e.fillRect(x + w * o, 0, w * k, H);
      }
    }
    for (let y = 20 + ((i * 37) % 50); y < H; y += 170) part(g, '#a0977c', 120, x + w * 0.4, y, w * 0.2, 4);
  }
  // the narrow strip between two blades, pierced with rings
  const [r, t] = S.rings;
  part(g, '#e6e0ca', 170, r - 5, 0, t - r + 10, H);
  if (floodlit) {
    e.fillStyle = '#8a6426';
    e.fillRect(r - 5, 0, t - r + 10, H);
  }
  for (let y = 11; y < H; y += H / 24) {
    for (const [R, col] of [
      [9, '#b8ae90'],
      [5.5, '#7d7050'],
    ]) {
      for (const [ctx, c2] of floodlit
        ? [
            [g, col],
            [e, R > 6 ? '#5a3c10' : '#120c04'],
          ]
        : [[g, col]]) {
        ctx.fillStyle = c2;
        ctx.beginPath();
        ctx.arc((r + t) / 2, y, R, 0, 7);
        ctx.fill();
      }
    }
  }
}

/* ---------- drawing with the sheet ---------- */
const vAt = (y) => (y - GRID) / (FLOOR * 4);
/* an upright wall from p to q; `out` says which way it looks (default: away from the middle of the tower) */
function wall(B, p, q, y0, y1, part, o = {}) {
  let n = [q[1] - p[1], 0, p[0] - q[0]];
  const f = o.from || [0, 0];
  if (n[0] * ((p[0] + q[0]) / 2 - f[0]) + n[2] * ((p[1] + q[1]) / 2 - f[1]) < 0) n = [-n[0], 0, -n[2]];
  if (o.back) n = [-n[0], 0, -n[2]];
  const [a, b] = S[part],
    k = o.span || [0, 1],
    u0 = (a + (b - a) * k[0]) / 512,
    u1 = (a + (b - a) * k[1]) / 512,
    s = (o.shift || 0) / 4,
    y2 = o.y2 ?? y1,
    v = o.fit ? (y) => 0.01 + ((y - y0) / (y1 - y0)) * 0.23 : (y) => vAt(y) + s; // fit: one storey of paint, no joints
  B.quad(sheetOf(part), [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y2, q[1]], [p[0], y1, p[1]], n, o.color || '#fff', [
    u0,
    v(y0),
    u1,
    v(y0),
    u1,
    v(y2),
    u0,
    v(y1),
  ]);
}
const ringOf = (n, x, z, r) =>
  Array.from({ length: n }, (_, i) => [
    x + Math.sin((i / n) * Math.PI * 2) * r,
    z + Math.cos((i / n) * Math.PI * 2) * r,
  ]);
const area = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0);
/* a flat polygon at height y, looking up or down */
function flat(B, poly, y, up, color, mat = 'plain') {
  const P = area(poly) < 0 ? [...poly].reverse() : [...poly],
    turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    n = [0, up ? 1 : -1, 0];
  let guard = 500;
  while (P.length > 2 && guard--)
    for (let i = 0; i < P.length; i++) {
      const a = P[(i + P.length - 1) % P.length],
        b = P[i],
        c = P[(i + 1) % P.length],
        t = turn(a, b, c);
      if (t < 0) continue;
      if (
        t > 1e-6 &&
        P.some((p) => p !== a && p !== b && p !== c && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0)
      )
        continue;
      if (t > 1e-6) {
        const v = [a, b, c, c].map((p) => [p[0], y, p[1]]);
        B.quad(
          mat,
          ...v,
          n,
          color,
          [a, b, c, c].flatMap((p) => [p[0] / 4, p[1] / 4]),
        );
      }
      P.splice(i, 1);
      break;
    }
}
/* walls round a polygon, whichever way it was listed; look(i, length) gives [part, options] */
function around(B, P, y0, y1, look) {
  const s = Math.sign(area(P));
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
      w = look(i, l);
    if (!w) return;
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      nx = ((q[1] - p[1]) / l) * s,
      nz = ((p[0] - q[0]) / l) * s,
      n = w[2] || 1;
    for (let k = 0; k < n; k++) {
      const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      wall(B, at(k / n), at((k + 1) / n), y0, y1, w[0], { from: [m[0] - nx, m[1] - nz], shift: k * 3 + i, ...w[1] });
    }
  });
}
/* the strip between two loops with the same number of points */
function shelf(B, P, Q, y, up, color) {
  P.forEach((p, i) => {
    const j = (i + 1) % P.length;
    B.quad(
      'plain',
      ...[p, P[j], Q[j], Q[i]].map(([x, z]) => [x, y, z]),
      [0, up ? 1 : -1, 0],
      typeof color === 'function' ? color(i) : color,
    );
  });
}

/* ---------- the plan ---------- */
const RIB = Array.from({ length: 10 }, (_, i) => -16.5 + i * (33 / 9)), // ten ribs, nine bays between them
  bow = (x) => 14.2 - 2.7 * (x / 16.5) ** 2,
  FOLD = 2.15;
/* half the outline, from the south end wall to the north one, for the west side; `d` is how far it stands out.
   Between the points: stone return, end wall with windows, then in turn glass (all of it looks south, to the
   mountains) and blank panel, end wall, return. */
function half(d) {
  const c = d > 0 ? d : d * 0.5,
    P = [
      [21.5 + c * 0.5, 2.3],
      [22.6 + c * 0.8, 3.4 + d * 0.15],
      [24 + d, 6.9 + d * 0.8],
      [17.9 + d * 0.6, 9 + d],
    ];
  for (let i = 9; i >= 0; i--) {
    P.push([RIB[i], bow(RIB[i]) + d]);
    if (i) {
      const x = (RIB[i] + RIB[i - 1]) / 2;
      P.push([x, bow(x) + d - FOLD]);
    }
  }
  P.push([-17.9 - d * 0.6, 9 + d], [-24 - d, 6.9 + d * 0.8], [-22.6 - c * 0.8, 3.4 + d * 0.15], [-21.5 - c * 0.5, 2.3]);
  return P;
}
const kind = (i) => {
  if (i === 26) return 'slot';
  if (i === 2 || i === 23) return 'windows';
  if (i < 2 || i > 23) return 'stone';
  return i % 2 ? 'glass' : 'panel';
};
/* a point inside the tower to look away from: the folds look out to the side, the ends away from the middle */
const inside = (s, p, q) => (s > 2 && s < 23 ? [(p[0] + q[0]) / 2, 0] : [0, 0]);
const mirror = (P) => P.map(([x, z]) => [x, -z]).reverse();
const loop = (d) => [...half(d), ...mirror(half(d))];
/* which segment of the half outline a segment of the whole loop is (the east side runs backwards) */
const seg = (i, n) => {
  const h = n / 2;
  return i === h - 1 || i === n - 1 ? 26 : i < h ? i : n - 2 - i;
};

/* ---------- the tower ---------- */
function shaft(B, near, stone) {
  const P = loop(0),
    n = P.length,
    WIN = ['winA', 'winB', 'winC'];
  P.forEach((p, i) => {
    const q = P[(i + 1) % n],
      s = seg(i, n),
      k = kind(s),
      east = i >= n / 2;
    if (k === 'slot') return;
    if (k === 'stone' || k === 'windows') wall(B, p, q, -5, BAR, k, { color: stone, shift: s + (east ? 2 : 0) });
    else {
      const from = inside(s, p, q),
        j = (s >> 1) + (east ? 4 : 0);
      if (k === 'glass') wall(B, p, q, LOW, GRID, WIN[j % 3], { from, shift: (j * 2 + (j >> 1)) % 4 });
      else wall(B, p, q, LOW, GRID, k, { from, shift: j % 4, color: PALE });
      wall(B, p, q, GRID, BAR, 'panel', { from, color: '#fff8e4' });
    }
  });
  // the ends: a recessed slot on either side of a rounded pier that rises into the crown
  for (const e of [-1, 1]) {
    for (const s of [-1, 1]) {
      wall(B, [e * 21, s * 1.1], [e * 21, s * 2.35], -5, BAR, 'slot', { shift: s + 1 });
      wall(B, [e * 21, s * 2.32], [e * 21.55, s * 2.32], -5, BAR, 'stone', { from: [e * 21.3, s * 9], span: [0, 0.2] });
    }
    const R = [[e * 20.6, -1.2]];
    for (let k = 0; k <= 8; k++)
      R.push([e * (22.2 + Math.sin((k / 8) * Math.PI) * 1.2), -Math.cos((k / 8) * Math.PI) * 1.2]);
    R.push([e * 20.6, 1.2]);
    for (let k = 0; k < R.length - 1; k++)
      wall(B, R[k], R[k + 1], -5, 95.4, 'stone', {
        from: [e * 21.6, 0],
        span: [k * 0.08, k * 0.08 + 0.1],
        color: stone,
      });
    flat(B, R, 95.4, true, '#d8cfbd');
    wall(B, R[0], R[R.length - 1], RIM - 0.2, 95.4, 'stone', { from: [e * 30, 0], color: stone });
  }

  // the glazed floor, the folded parapet and its dark underside
  const G = loop(-0.45),
    O = loop(1.15);
  shelf(B, P, G, BAR, true, '#cfc9b4');
  shelf(B, O, G, BAND, false, '#7b6c56');
  for (let i = 0; i < n; i++) {
    const s = seg(i, n),
      j = (i + 1) % n;
    wall(B, G[i], G[j], BAR, BAND, 'bar', { shift: i % 4, from: inside(s, G[i], G[j]) });
    wall(B, O[i], O[j], BAND, RIM, 'panel', {
      from: inside(s, O[i], O[j]),
      color: s % 2 ? '#fffbea' : '#f3ecd4',
      fit: true,
    });
  }
  flat(B, O, RIM, true, ROOF);
  if (!near) return;

  for (const e of [1, -1]) {
    // posts of the glazed floor, thin ribs down the whole face
    for (const x of RIB) {
      const z = e * bow(x);
      B.box('plain', x, BAR, z - e * 0.4, 0.28, BAND - BAR, 0.28, '#c4c4bc', 'b');
      B.box('plain', x, LOW - 0.2, z + e * 0.02, 0.17, BAR - LOW + 0.2, 0.26, LEDGE, 'b');
    }
    for (const s of [-1, 1])
      for (const [x, z] of [
        [23.3, 6.5],
        [20.6, 7.5],
      ])
        B.box('plain', s * x, BAR, e * z, 0.4, BAND - BAR, 0.4, '#b99a6e', 'b');
    // a ledge in every fold on every floor, and the odd air conditioner standing on it
    for (let k = 0; k <= ROWS; k++) {
      const y = GRID - k * FLOOR;
      for (let i = 0; i < 9; i++) {
        const a = RIB[i],
          b = RIB[i + 1],
          m = (a + b) / 2,
          za = e * (bow(a) + 0.1),
          zb = e * (bow(b) + 0.1),
          zm = e * (bow(m) - FOLD);
        B.quad('plain', [a, y, za], [b, y, zb], [m, y, zm], [m, y, zm], [0, 1, 0], LEDGE);
        B.quad('plain', [a, y - 0.24, za], [b, y - 0.24, zb], [m, y - 0.24, zm], [m, y - 0.24, zm], [0, -1, 0], UNDER);
        B.quad('plain', [a, y - 0.24, za], [b, y - 0.24, zb], [b, y, zb], [a, y, za], [0, 0, e], LEDGE);
        if (k && (i * 5 + k * 7 + ((i * k) % 4) + (e > 0 ? 0 : 3)) % 6 === 0)
          B.box('plain', m - 0.35 + (k % 3) * 0.3, y, zm + e * 1.35, 0.8, 0.5, 0.32, '#f4f4ee', 'b');
      }
    }
  }
}
/* three floors with continuous balconies under the honeycomb, the lowest the deepest */
function balconies(B) {
  const xs = [-17.6, ...RIB.slice(1, 9), 17.6];
  for (const e of [1, -1]) {
    const line = (d) => xs.map((x) => [x, e * (bow(x) + d)]),
      strip = (P, Q, y, up, c) => {
        for (let i = 0; i < P.length - 1; i++)
          B.quad('plain', ...[P[i], P[i + 1], Q[i + 1], Q[i]].map(([x, z]) => [x, y, z]), [0, up ? 1 : -1, 0], c);
      },
      back = line(-2.4);
    strip(line(0.1), back, LOW - 0.25, false, UNDER);
    for (let i = 0; i < 9; i++)
      wall(B, back[i], back[i + 1], 7, LOW, 'bar', {
        shift: i * 3,
        from: [(xs[i] + xs[i + 1]) / 2, 0],
        color: '#e6e6e6',
      });
    [1.8, 1.2, 0.6].forEach((d, k) => {
      const y = LOW - (3 - k) * FLOOR,
        P = line(d);
      strip(P, back, y, true, '#b7b09c');
      strip(P, back, y - 0.35, false, UNDER);
      strip(P, line(d - 0.2), y + 1, true, LEDGE);
      for (let i = 0; i < 9; i++) {
        wall(B, P[i], P[i + 1], y - 0.35, y + 1, 'panel', { from: [(xs[i] + xs[i + 1]) / 2, 0], color: '#fff8e4' });
        const Q = line(d - 0.2);
        wall(B, Q[i], Q[i + 1], y, y + 1, 'panel', { from: [(xs[i] + xs[i + 1]) / 2, e * 40], color: PALE });
      }
      for (const i of [0, 9]) wall(B, P[i], back[i], y - 0.35, y + 1, 'panel', { color: '#fff8e4' });
    });
  }
}

/* ---------- the crown: 28 folded blades on a ring set back from the parapet ---------- */
const POINTS = (() => {
  const long = Array.from({ length: 10 }, (_, i) => {
      const x = 16.2 - i * 3.6;
      return [x, 13.5 - 2.3 * (x / 16.2) ** 2];
    }),
    west = [[21.3, 2.45], [19.9, 7.6], ...long, [-19.9, 7.6], [-21.3, 2.45]];
  return [...west, ...mirror(west)];
})();
function crown(B, near) {
  const n = POINTS.length,
    slats = near ? 6 : 3,
    Y0 = RIM - 0.1;
  POINTS.forEach((p, i) => {
    const l = Math.hypot(p[0] / 1.6, p[1]) || 1,
      out = [p[0] / 1.6 / l, p[1] / l];
    // towards a neighbour: halfway, less half the gap, and folded back
    const side = (q) => {
      const dx = q[0] - p[0],
        dz = q[1] - p[1],
        d = Math.hypot(dx, dz),
        t = 0.5 - 0.27 / d,
        m = Math.hypot((p[0] + q[0]) / 3.2, (p[1] + q[1]) / 2);
      return [p[0] + dx * t - ((p[0] + q[0]) / 3.2 / m) * 0.75, p[1] + dz * t - ((p[1] + q[1]) / 2 / m) * 0.75];
    };
    const sides = [side(POINTS[(i + n - 1) % n]), side(POINTS[(i + 1) % n])];
    sides.forEach((q, h) => {
      const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
        top = (t) => EDGE + (TIP - EDGE) * (1 - t) ** 1.7;
      for (let k = 0; k < slats; k++) {
        const a = k / slats,
          b = (k + 1) / slats,
          y = top(near ? a + 0.35 / slats : a),
          y2 = near ? y : top(b),
          o = { from: [p[0] - out[0] * 9, p[1] - out[1] * 9], span: [a, b], shift: i % 4, y2 };
        wall(B, at(a), at(b), Y0, y, 'crown', {
          ...o,
          color: near ? (h ? '#fffaea' : '#f8f1da') : h ? '#fff0c2' : '#f2dfa8' /* deeper, against the haze */,
        });
        wall(B, at(a), at(b), Y0, y, 'crown', { ...o, back: true, color: near ? '#cfc6a6' : '#ccb87e' });
      }
    });
    // the strip of rings between this blade and the next
    const next = POINTS[(i + 1) % n],
      a = sides[1],
      dx = next[0] - p[0],
      dz = next[1] - p[1],
      d = Math.hypot(dx, dz),
      f = (k) => [a[0] + (dx / d) * k - out[0] * 0.12, a[1] + (dz / d) * k - out[1] * 0.12],
      o = { from: [p[0] - out[0] * 9, p[1] - out[1] * 9], shift: i % 4 };
    wall(B, f(0.05), f(0.49), Y0, EDGE - 0.15, 'rings', o);
    wall(B, f(0.05), f(0.49), Y0, EDGE - 0.15, 'rings', { ...o, back: true, color: '#bdb396' });
    // a post up the fold of the blade, ending in a small knob
    const x = p[0] + out[0] * 0.08,
      z = p[1] + out[1] * 0.08;
    B.lathe(
      'plain',
      x,
      z,
      [
        [near ? 0.13 : 0.2, Y0],
        [near ? 0.11 : 0.17, TIP + 0.55],
        [0.27, TIP + 0.75],
        [0.25, TIP + 1.05],
        [0, 102],
      ],
      near ? 6 : 4,
      near ? '#ece6d0' : '#ecdba8',
    );
  });
  // what the crown was put up to hide: the lift machinery
  const core = ringOf(16, 0, 0, 1).map(([x, z]) => [x * 15.5, z * 8]);
  around(B, core, Y0, 96.9, () => ['panel', { color: '#b9b09a' }]);
  flat(B, core, 96.9, true, '#8f8a7e');
}

/* ---------- the podium and the low wings, on their OpenStreetMap outlines ---------- */
const ROOFLINE = [
    [52.5, 9.7],
    [55.8, 34.5],
    [16.4, 35.2],
    [17.5, 40.8],
    [16.6, 40.9],
    [16.2, 39.4],
    [15.5, 39.1],
    [12.2, 39.7],
    [11.4, 40.5],
    [11.7, 42.1],
    [10.8, 42.4],
    [10.2, 40.4],
    [6.7, 40.6],
    [5.9, 41.4],
    [6.1, 42.9],
    [5.3, 43.2],
    [5, 41.4],
    [4.4, 41],
    [0.7, 41.1],
    [0, 41.8],
    [-0.1, 43.5],
    [-0.8, 43.6],
    [-1.3, 41.4],
    [-4.5, 41],
    [-5.4, 41.6],
    [-5.8, 43.6],
    [-6.6, 43.4],
    [-6.5, 41.5],
    [-6.9, 40.7],
    [-10, 40.4],
    [-11.1, 41.1],
    [-11.3, 42.8],
    [-12, 42.7],
    [-11.9, 40.8],
    [-12.5, 40],
    [-15.6, 39.4],
    [-16.8, 39.9],
    [-17.2, 41.5],
    [-17.8, 41.4],
    [-16.9, 36.1],
    [-19.3, 35.3],
    [-18.2, 9.2],
    [-18.2, -9.2],
    [-18.1, -20],
    [-34.4, -29.1],
    [-34.4, -34.3],
    [55.6, -33.7],
    [52.6, -6.9],
  ],
  HALLS = [
    [50.5, 32.5],
    [22.1, 32.8],
    [22.1, 29.8],
    [9.8, 33.5],
    [1.3, 34.9],
    [-9.7, 34.5],
    [-15.9, 33.2],
    [-17.6, 33.6],
    [-18.1, 31.9],
    [-17.9, 9.2],
    [-17.9, -9.2],
    [-16.4, -12.6],
    [-16.2, -24.5],
    [-25.3, -24.6],
    [-33.8, -29.4],
    [-33.7, -33.6],
    [30.9, -33.2],
    [51.3, -32.6],
    [51.2, -28.8],
    [47.1, 0.2],
    [50.4, 28.6],
  ],
  CANOPY = [
    [-19.7, -33.6],
    [-25.1, -33.6],
    [-25.3, -24.6],
    [-16.2, -24.5],
    [-16.4, -12.6],
    [-19.1, -15],
    [-19.5, -16],
    [-21.2, -16.8],
    [-25, -16.6],
    [-26, -15.6],
    [-26.4, -14.2],
    [-26.7, 8.9],
    [-25.8, 12.1],
    [-24.4, 13.1],
    [-19.9, 13.2],
    [-17.9, 10.7],
    [-18.5, 31.9],
    [-17.6, 33.6],
    [-18.8, 34.4],
    [-23.7, 33.6],
    [-26.7, 31.7],
    [-30.9, 27.7],
    [-32, 25.4],
    [-32.4, 23.6],
    [-32.5, -41.8],
    [-12, -41.6],
    [-11.9, -33.4],
  ],
  LOBBY = [
    [-17.8, 33.3],
    [-19.6, 33.7],
    [-22.7, 33.2],
    [-28.1, 29.7],
    [-29, 28.5],
    [-29.4, 26.8],
    [-29.2, 24.8],
    [-28.6, 23.5],
    [-26.7, 22.4],
    [-18.2, 22.4],
  ],
  WEST_WING = [
    [22.1, 33],
    [94.1, 32],
    [94.1, 41.9],
    [36.2, 42.8],
    [36, 34.9],
    [22.1, 35.1],
  ],
  POOL_WALL = [
    [94.1, 32],
    [50.6, 32.4],
    [50.6, 4.7],
    [57.2, 4.5],
    [57.5, 25.5],
    [94.2, 25.2],
  ],
  EAST_WING = [
    [31, -33.8],
    [31.1, -42.3],
    [92.6, -42.4],
    [92.8, -32.6],
  ],
  KITCHEN = [
    [31, -33.8],
    [-11.9, -33.8],
    [-12, -41.6],
    [31.2, -41],
  ],
  NORTH_ROOM = [
    [-32.6, -25.4],
    [-44.4, -25.4],
    [-45.5, -47.1],
    [-34.5, -47.1],
    [-31.8, -46.7],
    [-29.8, -45.6],
    [-28.1, -43.9],
    [-26.9, -41.8],
    [-32.5, -41.8],
  ],
  // dark low boxes beside the wings: outline, height above the ground
  BOXES = [
    [
      [
        [55.9, 51.8],
        [55.8, 42.6],
        [75.9, 42.2],
        [76.1, 51.6],
      ],
      5.4,
    ],
    [
      [
        [-5.8, -41.7],
        [-5.7, -47.4],
        [13.9, -47.2],
        [13.8, -41.4],
      ],
      3.2,
    ],
    [
      [
        [39.4, -42.4],
        [22.3, -41.3],
        [22.4, -47.2],
        [39.5, -47.1],
      ],
      4,
    ],
  ],
  POOL_BAR = [
    [84.3, -6.4],
    [84.5, -25],
    [91.3, -25],
    [91.1, -6.4],
  ],
  DRUMS = [
    [24.3, -21.2],
    [39.3, -29.2],
    [39.7, 29],
    [26, 22.5],
    [-3.8, -24.2],
    [-14, 29.8],
    [8.3, -29.3],
  ];

function podium(B, near) {
  const bays = (w, o) => (i, l) => [w, o, Math.max(1, Math.round(l / 2.4))];
  // glazed halls between stone piers
  const TOWER = 9, // the tower stands along this side
    DOORS = 4; // and the entrance is in this one
  around(B, HALLS, -6, SLAB, (i, l) => (i === TOWER ? null : bays('bar', { color: '#d9d2c4' })(i, l)));
  if (near) {
    const s = Math.sign(area(HALLS));
    HALLS.forEach((p, i) => {
      if (i === TOWER) return;
      const q = HALLS[(i + 1) % HALLS.length],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = i === DOORS ? 3 : Math.max(1, Math.round(l / 5.6)), // a door stands clear in each bay of that side
        nx = ((q[1] - p[1]) / l) * s * 0.15,
        nz = ((p[0] - q[0]) / l) * s * 0.15;
      for (let k = 0; k < n; k++)
        B.box(
          'plain',
          p[0] + ((q[0] - p[0]) * k) / n + nx,
          -6,
          p[1] + ((q[1] - p[1]) * k) / n + nz,
          0.9,
          SLAB + 6,
          0.9,
          '#e6dcc8',
          'b',
        );
      // the floor between the two storeys
      const a = [p[0] + nx, p[1] + nz],
        b = [q[0] + nx, q[1] + nz];
      wall(B, a, b, 3.9, 4.7, 'panel', { from: [a[0] - nx * 9, a[1] - nz * 9], color: '#fff8e4' });
    });
  }
  // the roof slab with its gold frieze and the tongues over the entrance side
  around(B, ROOFLINE, SLAB, 10, (i, l) =>
    i === 41 ? null : ['crown', { color: GILT, span: [0, Math.min(1, l / 1.8)] }, Math.max(1, Math.round(l / 1.8))],
  );
  flat(B, ROOFLINE, 10, true, ROOF);
  flat(B, ROOFLINE, SLAB, false, '#b3ab98');
  for (const [x, z] of DRUMS) {
    const P = ringOf(near ? 14 : 8, x, z, 2.5);
    around(B, P, 10, 13, () => ['crown', { color: GILT, span: [0, 0.6] }]);
    flat(B, P, 13, true, '#b3ad9e');
  }
  const big = ringOf(near ? 24 : 12, 35.4, 0.2, 8);
  around(B, big, 10, 13, () => ['crown', { color: GILT }]);
  flat(B, big, 13, true, '#b3ad9e');

  // low wings either side of the fountains, and the service rooms
  const low = (P, top, color, w = 'stone', o = {}) => {
    around(B, P, -7, top, (i, l) => [w, { color: o.wall || '#f6eee0' }, Math.max(1, Math.round(l / 2.6))]);
    flat(B, P, top, true, color);
  };
  low(WEST_WING, 5.4, '#b9b2a2');
  low(EAST_WING, 4.9, '#b9b2a2');
  low(POOL_WALL, 5.1, '#b0a99a');
  low(KITCHEN, 7.6, ROOF, 'stone', { wall: '#d6cdbd' });
  low(NORTH_ROOM, -1.5, '#b0a99a');
  for (const [P, h] of BOXES) low(P, h, '#77736b', 'bar', { wall: '#8d8a84' });
  if (YEAR >= 2024) low(POOL_BAR, 4.7, '#d8d4c8', 'bar');

  // the canopy round the north end and the glazed lobby under it
  around(B, CANOPY, 1.9, 2.9, (i, l) => ['panel', { color: '#fff8e4' }, Math.max(1, Math.round(l / 3))]);
  flat(B, CANOPY, 2.9, true, '#b7b1a2');
  flat(B, CANOPY, 1.9, false, '#cfc6ae');
  around(B, LOBBY, -5, 1.9, bays('bar', { color: '#e8e6e0' }));
}

/* ---------- what stands around it ---------- */
const STONE_SIGN = [
    [-8.9, 44.2],
    [-8.5, 41.6],
    [-7.6, 41.7],
    [-6.8, 46.2],
    [-5.7, 48.3],
    [-4, 50],
    [-4.8, 51],
    [-6.7, 49.6],
    [-8.5, 49.1],
    [-10.2, 49.1],
    [-12.6, 50],
    [-13.1, 49],
    [-10, 46.6],
  ],
  TERRACE = 0.5; // in front of the west doors
function forecourt(B, ground) {
  const g = ground(-8.5, 47);
  around(B, STONE_SIGN, g - 1.5, g + 2, (i, l) => ['stone', { color: '#f3e8cd', span: [0, Math.min(1, l / 3)] }]);
  flat(B, STONE_SIGN, g + 2, true, '#e6dabd');
  // the terrace and eight steps down from it, laid in granite slabs with staggered joints
  const X0 = -17.5,
    X1 = 0.7,
    row = (k, z0, z1, y, drop) => {
      for (let i = 0, a = X0; a < X1 - 0.01; i++) {
        const b = Math.min(X1, X0 + (i + (k % 2 ? 0.5 : 1)) * 1.4),
          c = GRANITE[(i * 5 + k * 3 + ((i * k) % 3)) % 4];
        B.quad('plain', [a, y, z1], [b, y, z1], [b, y, z0], [a, y, z0], [0, 1, 0], c);
        if (drop) B.quad('plain', [a, y - drop, z1], [b, y - drop, z1], [b, y, z1], [a, y, z1], [0, 0, 1], c);
        a = b;
      }
      for (const [x, n] of [
        [X0, -1],
        [X1, 1],
      ])
        B.quad('plain', [x, -4, z0], [x, -4, z1], [x, y, z1], [x, y, z0], [n, 0, 0], GRANITE[1]);
    };
  for (let k = 0; k < 4; k++) row(k, 33.8 + k * 1.05, 34.85 + k * 1.05, TERRACE, k === 3 ? 0.2 : 0);
  for (let k = 0; k < 8; k++) row(k, 38 + k * 0.4, 38.4 + k * 0.4, TERRACE - (k + 1) * 0.2, k < 7 ? 0.2 : 3);
  // a low wall where the terrace stands above the drive
  B.box('plain', -17.7, -4, 35.8, 0.5, 4.95 + TERRACE, 4.4, '#e6dcc8');
  // doors, each in the middle of a bay between two piers
  for (const x of [-7.87, -4.2, -0.53]) {
    B.box('plain', x, TERRACE, 34.75, 2.3, 2.9, 0.5, '#cfc39c');
    for (const s of [-1, 1])
      wall(B, [x + s * 0.53 - 0.47, 35.04], [x + s * 0.53 + 0.47, 35.04], TERRACE + 0.1, TERRACE + 2.7, 'bar', {
        from: [x, 30],
        fit: true,
      });
  }
  // posts under the canopy
  for (let z = -40; z <= 20; z += 7.5) {
    const y = ground(-31.6, z) - 0.5;
    B.box('plain', -31.6, y, z, 0.6, 1.9 - y, 0.6, '#e6dcc8', 'b');
  }
}

function build(B, { ground, year }) {
  const stone = year < 2000 ? '#ffffff' : STONE; // remembered as whiter when new
  shaft(B, true, stone);
  balconies(B);
  crown(B, true);
  podium(B, true);
  forecourt(B, ground);
}
function far(B, { year }) {
  shaft(B, false, year < 2000 ? '#ffffff' : STONE);
  crown(B, false);
  podium(B, false);
}

const edges = (P, skip = []) => P.map((p, i) => [...p, ...P[(i + 1) % P.length]]).filter((_, i) => !skip.includes(i));
const ids = `r19440397 w1420996586 w1420996587 w1420996591 w1420996592 w1420996593 w1420996594 w1420996599 w1420996600
  w1420996601 w1420996602 w1420996603 w1420996604 w1420996605 w1420996606 w1420996629 w1420996630 w1420996633
  w1420996634 w1420996635 w1453073669 w1453073670 w1453073671 w1453073672 w1453073693 w1453073694 w1453073695
  w1453073696 w1453073697 w1453073698 w1453073699 w1453073700 w1453073701 w1453073702 w1453073703 w1453073704
  w1453073705 w1453073706 w1453073707 w1453073708 w1453073709 w1453073710 w1453073716 w1453073717 w1453073718
  w1453073719 w1453073720 w1453073726 w1453073727 w1453073728 w1453073729 w1453073730 w1453073734 w1453073735
  w1453073736 w1453073749 w1453906181 w1272215124`.split(/\s+/);

export default {
  id: 'hotel-kazakhstan',
  x: 1183.4,
  z: 1204,
  yaw: -Math.PI / 2 + 0.091,
  facades: { hkGlass: glassSheet, hkStone: stoneSheet },
  skins: Object.fromEntries(ids.map((k) => [k, null])),
  floors: [
    { x0: -17.5, x1: 0.7, z0: 33.7, z1: 38, h0: TERRACE, h1: TERRACE },
    { x0: -17.5, x1: 0.7, z0: 38, z1: 41.2, h0: TERRACE, h1: TERRACE - 1.6 },
  ],
  walls: [
    ...edges(HALLS),
    ...edges(LOBBY),
    ...edges(half(0).slice(-5)).slice(0, 4),
    ...edges(mirror(half(0)).slice(0, 5)).slice(0, 4),
    [-23.4, -2.4, -23.4, 2.4],
    ...[WEST_WING, POOL_WALL, EAST_WING, KITCHEN, NORTH_ROOM, STONE_SIGN].flatMap((P) => edges(P)),
    ...BOXES.flatMap(([P]) => edges(P)),
    ...(YEAR >= 2024 ? edges(POOL_BAR) : []),
    [-17.7, 33.8, -17.7, 38],
    ...[-40, -32.5, -25, -17.5, -10, -2.5, 5, 12.5, 20].map((z) => [-31.6, z, -31.6, z]),
  ],
  build,
  far,
};
