/* Kazakh State Circus, Abay 50 (1972), its mast and the two fountains in front. Plans from OpenStreetMap; heights and
   the count of 24 bays measured on reference/circus/exterior-2018-flickr.jpg after finding where it was taken from
   (the drum's edges and the towers behind it fix the camera), checked on exterior-2019-02.jpg. See docs/sights/circus.md.
   The front faces north to Abay: local x runs west along it, z out towards the avenue. Angles run from the front to
   the west. The canopies on the two sides, the wings, the poster, the exact places of the statues, benches and lamps,
   the night look and everything about 1992 and 2000 are estimated. */
import { col, glass, lit, part, plaster } from '../city.js';

const F = -0.9, // the forecourt at the foot of the drum, below the ground at its middle
  N = 24, // bays
  BAY = (Math.PI * 2) / N,
  SLAB = [F + 3.75, F + 6],
  HEAD = F + 12.45, // top of the windows
  EDGE = F + 15.3, // top of the white band
  GLASS = 31,
  WALL = 30.3;
const WHITE = '#e9e8e3',
  SOFT = '#d6d5cf',
  SHADE = '#a9aaa8',
  GREY = '#8b8d8c',
  IRON = '#303437',
  STONE = '#c99c8c',
  RUST = '#9a5a32',
  MOSAIC = [
    '#c0583f',
    '#d99a3a',
    '#5f8f5a',
    '#4f78a8',
    '#8a5a8f',
    '#c8742f',
    '#7d9a45',
    '#a8433a',
    '#3f6f74',
    '#d2b04a',
  ];
/* the roof from its edge to the neck: radius, height above the forecourt */
const ROOF = [
  [29.9, 16.1],
  [26, 18.7],
  [22, 21.2],
  [18, 23.4],
  [14, 25.45],
  [10, 27.5],
  [8, 28.6],
  [6.9, 29.2],
  [6.5, 29.4],
];
/* the ringed neck, a little wider at its foot than the dish on top, and the dish: both read off the 2018 photo */
const NECK = [
  [6.95, 29.2],
  [6.45, 29.95],
  [5.9, 30.7],
  [5.4, 31.45],
  [4.95, 32.2],
  [4.6, 32.95],
  [4.3, 33.7],
];
const DISH = [
  [4.2, 33.7],
  [4.2, 34.5],
  [4.45, 34.85],
  [5.1, 35.2],
  [5.5, 35.55],
  [5.6, 35.9],
  [5.55, 36.05],
];
const roofY = (r) => {
  let i = 0;
  while (i < ROOF.length - 2 && r < ROOF[i + 1][0]) i++;
  const [a, b] = [ROOF[i], ROOF[i + 1]];
  return F + a[1] + ((b[1] - a[1]) * (r - a[0])) / (b[0] - a[0]);
};
const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
const up = (list) => list.map(([r, y]) => [r, y + F]);

/* ---------- one painted sheet, 512 units square: [x, y, w, h] of each picture on it ---------- */
const P = {
  bayA: [0, 0, 256, 200],
  bayB: [256, 0, 256, 200],
  foot: [0, 204, 254, 96],
  mosaic: [258, 204, 254, 96],
  poster: [0, 304, 172, 204],
  strip: [178, 304, 334, 56],
  led: [178, 364, 334, 18],
  disc: [178, 388, 120, 120],
};
const uv = ([x, y, w, h], u0 = 0, u1 = 1) => {
  const a = (x + 1 + (w - 2) * u0) / 512,
    b = (x + 1 + (w - 2) * u1) / 512,
    t = 1 - (y + 1) / 512,
    d = 1 - (y + h - 1) / 512;
  return [a, d, b, d, b, t, a, t];
};
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      q = i % 2 ? r * 0.42 : r;
    g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q);
  }
  g.fill();
}
function sheet(g, e) {
  const R = seeded(1972);
  part(g, '#dcdcd8', 128, 0, 0, 512, 512);
  // the foyer behind the drum's windows: four tall panes in a white grid, white looped curtains, doors to the balcony
  for (const [k, [X, Y, W, H]] of [P.bayA, P.bayB].entries()) {
    part(g, '#c9cac8', 128, X, Y, W, H);
    for (let i = 0; i < 4; i++) {
      const x = X + 4 + i * 62.5;
      for (const [y, h] of [
        [Y + 5, 55],
        [Y + 63, 62],
        [Y + 128, 68],
      ]) {
        glass(g, x, y, 60, h, '#c9cac8', 1);
        const q = e.createLinearGradient(0, Y, 0, Y + H);
        q.addColorStop(0, 'rgba(255,196,120,.5)');
        q.addColorStop(1, 'rgba(255,214,150,.85)');
        e.fillStyle = q;
        e.globalAlpha = k ? 0.75 : 0.95;
        e.fillRect(x, y, 60, h);
        e.globalAlpha = 1;
      }
      g.strokeStyle = 'rgba(235,235,230,.75)';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x + 30, Y + 136, 29, 17, 0, 0.1, Math.PI - 0.1);
      g.stroke();
    }
    const d = k ? 62 : 190;
    for (let i = 0; i < 2; i++) {
      part(g, '#e4e4e0', 170, X + d + i * 28, Y + 146, 26, 54);
      part(g, '#30383d', 90, X + d + 5 + i * 28, Y + 152, 16, 40);
    }
  }
  // the recessed ground floor: dark brown panels and glass doors
  {
    const [X, Y, W, H] = P.foot;
    part(g, '#4a2f28', 120, X, Y, W, H);
    for (let i = 0; i < 8; i++) {
      part(g, i % 2 ? '#523630' : '#422a24', 128, X + i * 32, Y + 4, 30, H - 4);
      if (i > 1 && i < 6) {
        glass(g, X + i * 32 + 4, Y + 16, 23, H - 20, '#3a2621', 1);
        lit(e, X + i * 32 + 4, Y + 16, 23, H - 20, 1);
      }
    }
  }
  // the ticket hall's patchwork of little coloured plates, 2:1 upright, some doubled
  {
    const [X, Y, W, H] = P.mosaic;
    part(g, '#6d5a48', 100, X, Y, W, H);
    for (let y = 0; y < H; y += 16)
      for (let x = 0; x < W; x += 13) {
        const c = MOSAIC[(R() * MOSAIC.length) | 0],
          big = R() < 0.25;
        part(
          g,
          c,
          110 + R() * 60,
          X + x,
          Y + y,
          Math.min(big ? 25.4 : 12.4, W - x),
          Math.min(R() < 0.3 ? 31.4 : 15.4, H - y),
        );
      }
    g.fillStyle = 'rgba(120,100,82,.24)';
    g.fillRect(X, Y, W, H);
    e.fillStyle = 'rgba(255,190,110,.12)';
    e.fillRect(X, Y, W, H);
  }
  // an invented poster: a tent in crossing beams of light
  {
    const [X, Y, W, H] = P.poster,
      q = g.createLinearGradient(0, Y, 0, Y + H);
    part(g, '#241a4a', 128, X, Y, W, H);
    q.addColorStop(0, '#1b1440');
    q.addColorStop(0.6, '#4a2a86');
    q.addColorStop(1, '#1f5a9c');
    g.fillStyle = q;
    g.fillRect(X, Y, W, H);
    g.save();
    g.beginPath();
    g.rect(X, Y, W, H);
    g.clip();
    for (const [a, c] of [
      [20, 'rgba(255,240,190,.25)'],
      [86, 'rgba(255,200,240,.22)'],
      [150, 'rgba(190,230,255,.25)'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(X + a, Y + H);
      g.lineTo(X + 172 - a - 26, Y);
      g.lineTo(X + 172 - a + 26, Y);
      g.fill();
    }
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? '#f2ead8' : '#c8342c';
      g.beginPath();
      g.moveTo(X + 86, Y + 74);
      g.lineTo(X + 20 + i * 11, Y + 128);
      g.lineTo(X + 31 + i * 11, Y + 128);
      g.fill();
      g.fillRect(X + 26 + i * 10, Y + 128, 10, 24);
    }
    g.fillStyle = '#ffd23c';
    star(g, X + 86, Y + 64, 11);
    for (let i = 0; i < 16; i++) star(g, X + 8 + R() * 156, Y + 46 + R() * 90, 2 + R() * 4);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = MOSAIC[i];
      g.beginPath();
      g.arc(X + 22 + i * 21, Y + 166 - Math.sin((i / 6) * Math.PI) * 12, 6, 0, 7);
      g.fill();
    }
    g.fillStyle = '#ffd93a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 50px "Golos Text",Arial,sans-serif';
    g.fillText('ЦИРК', X + 86, Y + 29, 156);
    g.font = '800 22px "Golos Text",Arial,sans-serif';
    g.fillText('ҮЛКЕН ШОУ', X + 86, Y + 189, 156);
    g.restore();
  }
  {
    const [X, Y, W, H] = P.strip;
    part(g, '#2c1c58', 128, X, Y, W, H);
    for (const [x, c] of [
      [0, '#d9822b'],
      [270, '#b03a6e'],
    ])
      part(g, c, 128, X + x, Y, 64, H);
    g.fillStyle = '#ffe14a';
    for (const x of [16, 46, 288, 318]) star(g, X + x, Y + 28, 13);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 32px "Golos Text",Arial,sans-serif';
    g.fillText('ЦИРК · ШОУ', X + 167, Y + 30, 196);
  }
  {
    const [X, Y, W, H] = P.led;
    for (const q of [g, e]) {
      q.fillStyle = q === g ? '#e8401c' : '#ff4a1c';
      q.fillRect(X, Y, W, H);
      q.fillStyle = q === g ? '#ff9a50' : '#ffc080';
      q.fillRect(X + 4, Y + 5, W - 8, H - 10);
    }
  }
  // the round relief: only its colours, what it shows is not known
  {
    const [X, Y, W, H] = P.disc;
    plaster(g, 0, 0, '#cbb9a8');
    part(g, '#cbb9a8', 128, X, Y, W, H);
    for (let i = 0; i < 46; i++)
      part(
        g,
        ['#c9aca1', '#d0c0b1', '#c6a59b', '#c9b5a2'][(R() * 4) | 0],
        90 + R() * 120,
        X + R() * 96,
        Y + R() * 96,
        8 + R() * 16,
        6 + R() * 18,
      );
  }
}
/* wings and hotel behind, unseen in any photo: plain white plaster, a window in every bay */
function wing(g, e, W, H) {
  plaster(g, W, H, '#d9d7cf');
  for (let r = 0; r < 4; r++) {
    part(g, '#c6c4bc', 160, 0, r * 128 + 122, W, 6);
    for (let b = 0; b < 4; b++) {
      glass(g, b * 128 + 26, r * 128 + 26, 76, 66, '#e2e1dc', 2);
      lit(e, b * 128 + 26, r * 128 + 26, 76, 66, 0.3);
    }
  }
}

/* ---------- helpers ---------- */
/* a smooth band round the middle, from [r0, y0] to [r1, y1] */
const band = (B, r0, y0, r1, y1, color, seg = 72) =>
  B.lathe(
    'plain',
    0,
    0,
    [
      [r0, y0],
      [r1, y1],
    ],
    seg,
    color,
  );
/* a tapering round bar between two points */
function limb(B, a, b, r0, r1 = r0, color = IRON, n = 5) {
  const d = b.map((v, i) => v - a[i]),
    l = Math.hypot(...d) || 1,
    u = d.map((v) => v / l),
    s = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
    cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let v = cross(u, s);
  const k = Math.hypot(...v);
  v = v.map((q) => q / k);
  const w = cross(u, v),
    dir = (t) => v.map((q, i) => q * Math.cos(t) + w[i] * Math.sin(t)),
    on = (c, t, r) => dir(t).map((q, i) => c[i] + q * r);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2,
      e = ((i + 1) / n) * Math.PI * 2;
    B.quad('plain', on(a, t, r0), on(a, e, r0), on(b, e, r1), on(b, t, r1), dir((t + e) / 2), color);
  }
}
/* limbs through a list of [x, y, z, r] */
const chain = (B, list, color, n) => {
  for (let i = 0; i + 1 < list.length; i++)
    limb(B, list[i].slice(0, 3), list[i + 1].slice(0, 3), list[i][3], list[i + 1][3], color, n);
};
/* one smooth closed skin round a list of [x, y, z, r]: no gaps where it bends */
function skinned(B, list, color, n = 7) {
  const [X, Z, k, s] = B.tf,
    pts = list.map(([x, y, z, r]) => [X + x * k + z * s, y, Z - x * s + z * k, r]),
    unit = (v) => {
      const l = Math.hypot(...v) || 1;
      return v.map((q) => q / l);
    },
    cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
    m = B.buf('plain', pts[0][0], pts[0][2]),
    tint = col(color),
    last = pts.length - 1,
    rows = [];
  let side = null;
  const row = (c, r, u, lean) => {
    // carry the same side along the bends so the skin does not twist
    const d = side ? side[0] * u[0] + side[1] * u[1] + side[2] * u[2] : 0,
      v = side ? unit(side.map((q, i) => q - u[i] * d)) : unit(cross(u, Math.abs(u[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])),
      w = cross(u, v);
    side = v;
    rows.push(m.p.length / 3);
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2,
        o = v.map((q, j) => q * Math.cos(t) + w[j] * Math.sin(t));
      m.p.push(...o.map((q, j) => c[j] + q * r));
      m.n.push(...unit(o.map((q, j) => q + u[j] * lean)));
      m.c.push(...tint);
      m.u.push(0, 0);
    }
  };
  pts.forEach((c, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(last, i + 1)],
      d = [0, 1, 2].map((j) => b[j] - a[j]),
      u = unit(d),
      lean = (a[3] - b[3]) / (Math.hypot(...d) || 1),
      cap = (e, r, q) =>
        row(
          u.map((v, j) => c[j] + v * e * c[3]),
          c[3] * r,
          u,
          q,
        );
    if (i === 0) {
      cap(-0.8, 0.02, -40);
      cap(-0.55, 0.75, -1);
    }
    row(c, c[3], u, lean);
    if (i === last) {
      cap(0.55, 0.75, 1);
      cap(0.8, 0.02, 40);
    }
  });
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < n; i++) {
      const a = rows[j] + i,
        b = rows[j + 1] + i;
      m.i.push(a, a + 1, b + 1, a, b + 1, b);
    }
}
const blob = (B, x, y, z, rx, ry, color, n = 9) =>
  B.lathe(
    'plain',
    x,
    z,
    [-0.98, -0.8, -0.4, 0.1, 0.55, 0.85, 0.99].map((t) => [rx * Math.sqrt(1 - t * t), y + ry * t]),
    n,
    color,
  );

/* ---------- the drum ---------- */
function drum(B, far, year) {
  const seg = far ? 24 : 72;
  if (!far) {
    // ground floor, set back and dark, with piers in front
    for (let k = 0; k < N; k++) {
      const a = k * BAY,
        l = a - BAY / 2,
        r = a + BAY / 2;
      B.quad(
        'cirSheet',
        at(l, WALL, F),
        at(r, WALL, F),
        at(r, WALL, SLAB[0]),
        at(l, WALL, SLAB[0]),
        at(a, 1, 0),
        '#fff',
        uv(P.foot),
      );
      fin(B, r, 0.35, WALL - 0.3, 32.6, 32.75, -3, SLAB[0], SOFT);
    }
    band(B, WALL, -4, WALL, F, '#4a2f28', N * 2);
    band(B, WALL - 0.3, SLAB[0], 33.2, SLAB[0], SHADE, seg);
  } else band(B, WALL, -4, WALL, SLAB[0], '#4a3a34', seg);
  band(B, 33.2, SLAB[0], 33.4, SLAB[1], WHITE, seg);
  band(B, 33.4, SLAB[1], GLASS - 0.4, SLAB[1], SOFT, seg);
  // the glazed band: flat panes between leaning fins, three rails across
  if (far) band(B, 32, SLAB[1], 32, HEAD, '#5b6266', seg);
  for (let k = 0; k < N; k++) {
    const a = k * BAY,
      l = a - BAY / 2,
      r = a + BAY / 2;
    fin(B, r, 0.33, GLASS - 0.5, 33.35, 33.9, SLAB[1], HEAD, WHITE);
    if (far) continue;
    B.quad(
      'cirSheet',
      at(l, GLASS, SLAB[1]),
      at(r, GLASS, SLAB[1]),
      at(r, GLASS, HEAD),
      at(l, GLASS, HEAD),
      at(a, 1, 0),
      '#b9c0c5',
      uv(k % 3 ? P.bayA : P.bayB),
    );
    for (const h of [9.05, 9.9, 10.75])
      for (const [p, q] of [
        [l, a],
        [a, r],
      ]) {
        const o = 33.3 + (h - 6) * 0.085,
          i = o - 0.14,
          y = F + h,
          t = y + 0.17,
          m = (p + q) / 2;
        B.quad('plain', at(p, o, y), at(q, o, y), at(q, o, t), at(p, o, t), at(m, 1, 0), WHITE);
        B.quad('plain', at(p, i, t), at(q, i, t), at(q, o, t), at(p, o, t), [0, 1, 0], WHITE);
        B.quad('plain', at(p, i, y), at(q, i, y), at(q, o, y), at(p, o, y), [0, -1, 0], SHADE);
      }
  }
  if (!far) band(B, GLASS - 0.5, HEAD, 33.95, HEAD, SOFT, seg);
  // the plain white band, a grey gutter behind its edge with a small floodlight at every second pier
  band(B, 33.95, HEAD, 34.25, EDGE, WHITE, seg);
  band(B, 34.25, EDGE, 33.6, EDGE, SOFT, seg);
  band(B, 33.6, EDGE, 33.5, EDGE + 0.6, '#b4b5b3', seg);
  band(B, 33.5, EDGE + 0.6, 29.5, F + 16, '#cfcecb', seg);
  if (far) return;
  for (let k = 0; k < N; k += 2) {
    const [x, , z] = at((k + 0.5) * BAY, 34, 0);
    B.box('plain', x, EDGE, z, 0.12, 0.75, 0.12, GREY);
    B.box('plain', x, EDGE + 0.7, z, 0.34, 0.28, 0.34, '#5d6062');
  }
  // the show poster hangs over the middle bay, a long strip on the balcony below it
  const z0 = 34.45,
    p = [F + 7.7, F + 15.7];
  B.quad(
    'cirSheet',
    [3.4, p[0], z0],
    [-3.4, p[0], z0],
    [-3.4, p[1], z0],
    [3.4, p[1], z0],
    [0, 0, 1],
    '#fff',
    uv(P.poster, 1, 0),
  );
  B.quad(
    'plain',
    [3.4, p[0], z0 - 0.06],
    [-3.4, p[0], z0 - 0.06],
    [-3.4, p[1], z0 - 0.06],
    [3.4, p[1], z0 - 0.06],
    [0, 0, -1],
    SHADE,
  );
  if (year >= 2010)
    for (let i = 0; i < 8; i++) {
      const a = 0.3 - i * 0.075,
        b = a - 0.075;
      B.quad(
        'cirSheet',
        at(a, 33.45, SLAB[0] + 0.12),
        at(b, 33.45, SLAB[0] + 0.12),
        at(b, 33.6, SLAB[1] - 0.1),
        at(a, 33.6, SLAB[1] - 0.1),
        at(a, 1, 0),
        '#fff',
        uv(P.strip, 1 - i / 8, 1 - (i + 1) / 8),
      );
    }
}
/* an upright blade standing out from the wall at angle a, half as wide as w */
function fin(B, a, w, r0, r1, r2, y0, y1, color) {
  const c = Math.cos(a),
    s = Math.sin(a),
    p = (r, o, y) => [s * r + c * o, y, c * r - s * o];
  B.quad('plain', p(r1, -w, y0), p(r1, w, y0), p(r2, w, y1), p(r2, -w, y1), [s, 0, c], color);
  for (const o of [-w, w])
    B.quad('plain', p(r0, o, y0), p(r1, o, y0), p(r2, o, y1), p(r0, o, y1), [c * o, 0, -s * o], SOFT);
}
/* a flat triangle or four-cornered facet with one normal, corners counted anticlockwise from outside */
function facet(B, corners, color, mat = 'plain') {
  const [X, Z, k, s] = B.tf,
    q = corners.map((v) => [X + v[0] * k + v[2] * s, v[1], Z - v[0] * s + v[2] * k]),
    n = [0, 0, 0],
    m = B.buf(mat, q[0][0], q[0][2]),
    o = m.p.length / 3,
    tint = col(color);
  for (let i = 1; i + 1 < q.length; i++) {
    const u = q[i].map((v, j) => v - q[0][j]),
      w = q[i + 1].map((v, j) => v - q[0][j]);
    for (let j = 0; j < 3; j++) n[j] += u[(j + 1) % 3] * w[(j + 2) % 3] - u[(j + 2) % 3] * w[(j + 1) % 3];
    m.i.push(o, o + i, o + i + 1);
  }
  const l = Math.hypot(...n);
  for (const v of q) {
    m.p.push(...v);
    m.n.push(n[0] / l, n[1] / l, n[2] / l);
    m.c.push(...tint);
    m.u.push(0, 0);
  }
}
/* ---------- the roof: raised white diamonds, shrinking towards the neck. As in the 2018 photo each one is white but
   for a small grey notch at its lower corner on the west side ---------- */
function roof(B, far) {
  B.lathe(
    'plain',
    0,
    0,
    ROOF.map(([r, y]) => [r, y + F]),
    far ? 32 : 42,
    far ? '#e6e5e0' : '#d6d5d0',
  );
  if (!far) {
    const M = 84,
      Q = 0.9585,
      step = (Math.PI * 2) / M;
    let r = 29.6;
    for (let k = 0; r * Q * Q > 6.3; k++, r *= Q) {
      const top = r * Q * Q,
        mid = r * Q,
        nose = r * (1 - (1 - Q) * 0.7),
        lift = r * 0.014;
      for (let i = 0; i < M; i++) {
        const a = (i + (k % 2) / 2) * step,
          t = at(a, top, roofY(top) + 0.02),
          b = at(a, r, roofY(r) + 0.02),
          l = at(a - step / 2, mid, roofY(mid) + 0.02),
          e = at(a + step / 2, mid, roofY(mid) + 0.02),
          n = at(a + step * 0.12, nose + lift * 0.5, roofY(nose) + lift);
        facet(B, [n, e, t, l], (i * 3 + k) % 7 ? '#f7f6f1' : '#eceae4');
        facet(B, [n, l, b], '#f7f6f1');
        facet(B, [n, b, e], '#a9acac');
      }
    }
  }
  // the neck: white rings over dark gaps, then the stem and the dish
  const step = far ? 2 : 1;
  for (let i = 0; i + step < NECK.length; i += step) {
    const [r, y] = NECK[i],
      [q, t] = NECK[i + step],
      seg = far ? 16 : 36;
    band(B, r - 0.35, y + F, q - 0.35, t + F, '#33373a', seg);
    band(B, r - 0.12, y + 0.34 * step + F, q + 0.12, t + F, WHITE, seg);
    band(B, q + 0.12, t + F, q - 0.4, t + F, WHITE, seg);
  }
  B.lathe('plain', 0, 0, up(DISH), far ? 16 : 36, '#efeee9');
  B.lathe(
    'plain',
    0,
    0,
    up([
      [5.55, 36.05],
      [5.25, 36],
      [3, 35.65],
      [0, 35.55],
    ]),
    far ? 16 : 36,
    '#d4d3cd',
  );
}

/* ---------- the ticket hall, w1456279293 ---------- */
const HALL = [
  [22.3, 26.5],
  [25.8, 29.4],
  [27.3, 30.9],
  [27.8, 32.2],
  [28, 33.5],
  [27.4, 36],
  [25.7, 37.5],
  [24.7, 37.8],
  [14.9, 37.3],
  [13.1, 36.9],
  [10.7, 34.7],
  [9.6, 33],
  [9.4, 28.6],
];
function hall(B, year) {
  const top = F + 4.5,
    c = [18.6, 32.5];
  let s = 0;
  for (let i = 0; i + 1 < HALL.length; i++) {
    const [a, b] = [HALL[i], HALL[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 12;
    if (s + l > 1) s = 0;
    const out = [b[1] - a[1], 0, a[0] - b[0]],
      side = out[0] * (a[0] - c[0]) + out[2] * (a[1] - c[1]) > 0 ? 1 : -1;
    B.quad(
      'cirSheet',
      [a[0], F - 0.4, a[1]],
      [b[0], F - 0.4, b[1]],
      [b[0], top, b[1]],
      [a[0], top, a[1]],
      [out[0] * side, 0, out[2] * side],
      '#fff',
      uv(P.mosaic, s, s + l),
    );
    s += l;
    B.quad('plain', [c[0], top, c[1]], [a[0], top, a[1]], [b[0], top, b[1]], [b[0], top, b[1]], [0, 1, 0], GREY);
  }
  // white doors and a ticket window
  for (const [x, w] of [
    [21.2, 1.9],
    [17.4, 1.2],
  ]) {
    B.box('plain', x, F - 0.4, 37.6, w, 2.7, 0.25, WHITE);
    B.box('tint', x, F + 0.5, 37.7, w - 0.5, 1.6, 0.12, '#7d8a90');
  }
  if (year >= 2010) {
    B.box('plain', 18.2, F + 4.75, 37, 7.2, 0.6, 0.2, '#3a2622');
    B.quad(
      'cirSheet',
      [21.7, F + 4.83, 37.12],
      [14.7, F + 4.83, 37.12],
      [14.7, F + 5.27, 37.12],
      [21.7, F + 5.27, 37.12],
      [0, 0, 1],
      '#fff',
      uv(P.led),
    );
    for (const x of [15.4, 21]) B.box('plain', x, top - 0.1, 37, 0.1, 0.5, 0.1, IRON);
  }
}
/* the canopies over the doors on the east and west sides */
function canopies(B, ground) {
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const a = s * (Math.PI / 2) - 0.24 + i * 0.08,
        b = a + 0.08,
        y0 = SLAB[0] + 1.5,
        y1 = SLAB[1] + 0.35,
        r = 37.4;
      B.quad('plain', at(a, r, y0), at(b, r, y0), at(b, r, y1), at(a, r, y1), at(a, 1, 0), WHITE);
      B.quad('plain', at(a, 33, y1), at(b, 33, y1), at(b, r, y1), at(a, r, y1), [0, 1, 0], SOFT);
      B.quad('plain', at(a, 33, y0), at(b, 33, y0), at(b, r, y0), at(a, r, y0), [0, -1, 0], SHADE);
      if (i === 0 || i === 5) {
        const e = i ? b : a,
          o = i ? 1 : -1;
        B.quad(
          'plain',
          at(e, 33, y0),
          at(e, r, y0),
          at(e, r, y1),
          at(e, 33, y1),
          [Math.cos(e) * o, 0, -Math.sin(e) * o],
          WHITE,
        );
        const [x, , z] = at(e - o * 0.03, 36.8, 0),
          g = ground(x, z);
        B.box('plain', x, g - 0.5, z, 0.4, y0 - g + 0.5, 0.4, SOFT);
      }
    }
}

/* ---------- the mast, w1456279305 ---------- */
const MAST = [29, 42.6];
function mast(B, far, ground) {
  const g = far ? F - 0.3 : ground(...MAST),
    ends = [27.2, 28, 26.2];
  // each blade: distance from the middle, how thick it is across and along, by height
  const rows = [
    [-0.6, 2.3, 0.6, 0.7],
    [2.2, 1.6, 0.56, 0.7],
    [4, 1.2, 0.52, 0.7],
    [9, 1.05, 0.5, 0.7],
    [16, 1.2, 0.45, 0.6],
    [21, 1.5, 0.4, 0.5],
    [28, 2.05, 0.27, 0.3],
  ];
  for (let k = 0; k < 3; k++) {
    const a = 0.72 + (k * Math.PI * 2) / 3 + Math.PI / 3,
      c = Math.cos(a),
      s = Math.sin(a),
      p = ([h, r, w, d], u, v) => [
        MAST[0] + s * (r + d * v) + c * w * u,
        g + (h * ends[k]) / 28,
        MAST[1] + c * (r + d * v) - s * w * u,
      ];
    for (let i = 0; i + 1 < rows.length; i++)
      for (const [u0, v0, u1, v1] of [
        [-1, 1, 1, 1],
        [1, 1, 1, -1],
        [1, -1, -1, -1],
        [-1, -1, -1, 1],
      ]) {
        const u = (u0 + u1) / 2,
          v = (v0 + v1) / 2;
        B.quad(
          'plain',
          p(rows[i], u0, v0),
          p(rows[i], u1, v1),
          p(rows[i + 1], u1, v1),
          p(rows[i + 1], u0, v0),
          [s * v + c * u, 0, c * v - s * u],
          v ? '#e2e1dc' : '#cfcec9',
        );
      }
    const e = rows.at(-1);
    B.quad('plain', p(e, -1, -1), p(e, 1, -1), p(e, 1, 1), p(e, -1, 1), [0, 1, 0], WHITE);
  }
  // the round relief facing the avenue
  const y = g + 15.4,
    n = far ? 10 : 20,
    t = -0.05,
    q = (k, r, d) => {
      const f = (k / n) * Math.PI * 2,
        o = Math.cos(f) * r;
      return [
        MAST[0] + Math.cos(t) * o + Math.sin(t) * d,
        y + Math.sin(f) * r,
        MAST[1] - Math.sin(t) * o + Math.cos(t) * d,
      ];
    },
    face = [Math.sin(t), 0, Math.cos(t)];
  for (let k = 0; k < n; k++) {
    const f = ((k + 0.5) / n) * Math.PI * 2;
    for (const [d, o] of [
      [2.35, 1],
      [1.95, -1],
    ]) {
      const w = (j) => [
          (P.disc[0] + 60 + Math.cos((j / n) * Math.PI * 2) * 58) / 512,
          1 - (P.disc[1] + 60 - Math.sin((j / n) * Math.PI * 2) * 58) / 512,
        ],
        m = [(P.disc[0] + 60) / 512, 1 - (P.disc[1] + 60) / 512];
      B.quad(
        far ? 'plain' : 'cirSheet',
        q(0, 0, d),
        q(k, 1.9, d),
        q(k + 1, 1.9, d),
        q(k + 1, 1.9, d),
        face.map((v) => v * o),
        far ? '#c9b3a6' : '#fff',
        [...m, ...w(k), ...w(k + 1), ...w(k + 1)],
      );
    }
    B.quad(
      'plain',
      q(k, 1.9, 1.95),
      q(k + 1, 1.9, 1.95),
      q(k + 1, 1.9, 2.35),
      q(k, 1.9, 2.35),
      [Math.cos(f), Math.sin(f), 0],
      '#b9a497',
    );
  }
  if (!far)
    for (const [u, v, w, h, r] of [
      [-0.85, 0.35, 0.9, 0.6, 0.3],
      [0.75, 0.75, 0.75, 1.1, -0.2],
      [0.1, -0.15, 0.3, 1.8, 0.1],
      [-0.5, -0.7, 1.5, 0.3, 0.2],
      [0.8, -0.3, 1.2, 0.35, -0.1],
    ])
      limb(
        B,
        [MAST[0] + u - w / 2, y + v - (h / 2) * r, MAST[1] + 2.36],
        [MAST[0] + u + w / 2, y + v + (h / 2) * r, MAST[1] + 2.36],
        h * 0.22,
        h * 0.15,
        '#c39a90',
        6,
      );
  // the ring platform with its railing and floodlights
  const Y = g + 19.3,
    m = far ? 10 : 20,
    ring = (r, y0, h, d, color) => {
      for (let k = 0; k < m; k++) {
        const a = (k / m) * Math.PI * 2,
          b = ((k + 1) / m) * Math.PI * 2,
          v = (e, R, yy) => [MAST[0] + Math.sin(e) * R, yy, MAST[1] + Math.cos(e) * R],
          o = [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)];
        B.quad('plain', v(a, r, y0), v(b, r, y0), v(b, r, y0 + h), v(a, r, y0 + h), o, color);
        B.quad(
          'plain',
          v(a, r - d, y0),
          v(b, r - d, y0),
          v(b, r - d, y0 + h),
          v(a, r - d, y0 + h),
          [-o[0], 0, -o[2]],
          color,
        );
        B.quad('plain', v(a, r - d, y0), v(b, r - d, y0), v(b, r, y0), v(a, r, y0), [0, -1, 0], color);
        B.quad('plain', v(a, r - d, y0 + h), v(b, r - d, y0 + h), v(b, r, y0 + h), v(a, r, y0 + h), [0, 1, 0], color);
      }
    };
  ring(2.75, Y, 0.16, 0.9, '#6d7073');
  ring(2.8, Y + 1.5, far ? 0.4 : 0.1, 0.1, '#6d7073');
  if (far) return;
  ring(2.8, Y + 0.85, 0.07, 0.07, '#6d7073');
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2 + 0.1,
      x = MAST[0] + Math.sin(a) * 2.95,
      z = MAST[1] + Math.cos(a) * 2.95;
    B.box('plain', MAST[0] + Math.sin(a) * 2.75, Y, MAST[1] + Math.cos(a) * 2.75, 0.07, 1.6, 0.07, '#5a5d60');
    if (k % 7 !== 3)
      B.box('plain', x, Y + (k % 2 ? 0.3 : -0.35), z, 0.42, k % 3 ? 1.7 : 1.1, 0.42, k % 2 ? '#75787b' : '#8d9093');
  }
}

/* ---------- the forecourt ---------- */
const POOLS = [
    [5.2, 41, 58.2, 73.3],
    [-38.9, -3.2, 58.2, 73.3],
  ],
  RIM = -1, // top of the granite edge
  LEVEL = -1.28; // the water
/* a broken arc of water from (x, y, z), going out by dx, dz and up to h: short drops, thinner and further apart with
   height, never one solid blade. fall: how far it comes down again */
function jet(B, x, y, z, dx, dz, h, w, fall, R) {
  const l = Math.hypot(dx, dz) || 1,
    n = 6,
    on = (t) => [x + dx * t, y + h * (1 - (1 - t * (1 + fall)) ** 2), z + dz * t];
  for (let i = 0; i < n; i++) {
    const t = (i + R() * 0.5) / n,
      p = on(t),
      q = on(Math.min(1, t + (0.95 - 0.5 * t) / n)),
      e = w * (1 - 0.45 * t) * (0.7 + R() * 0.6),
      a = (-dz / l) * e,
      b = (dx / l) * e;
    facet(B, [p, [q[0] + a, q[1], q[2] + b], [q[0] - a, q[1], q[2] - b]], '#fff', 'foam');
  }
}
function pools(B) {
  const R = seeded(1905);
  for (const [x0, x1, z0, z1] of POOLS) {
    const X = (x0 + x1) / 2,
      Z = (z0 + z1) / 2;
    for (const z of [z0 + 0.3, z1 - 0.3]) B.box('plain', X, -3, z, x1 - x0, RIM + 3, 0.6, STONE);
    for (const x of [x0 + 0.3, x1 - 0.3]) B.box('plain', x, -3, Z, 0.6, RIM + 3, z1 - z0 - 1.16, STONE);
    B.flat('water', x0 + 0.6, z0 + 0.6, x1 - 0.6, z1 - 0.6, LEVEL, '#cfe3ea');
    // sheaves of thin jets in two rows
    for (let i = 0; i < 9; i++)
      for (const z of [Z - 3, Z + 3]) {
        const x = x0 + 4 + (i * (x1 - x0 - 8)) / 8;
        if (Math.hypot(x - RIDER[0], z - RIDER[1]) < 3 || Math.hypot(x - RUNNER[0], z - RUNNER[1]) < 3) continue;
        for (let k = 0; k < 11; k++) {
          const a = k * 2.4 + i,
            r = 0.2 + 0.17 * (k % 5) + R() * 0.14;
          jet(B, x, LEVEL, z, Math.sin(a) * r, Math.cos(a) * r, 1.9 - 0.26 * (k % 5) + R() * 0.2, 0.02, 0.4, R);
        }
        B.cyl('plain', x, LEVEL - 0.1, z, 0.06, 0.13, '#4b5154', 6);
        B.box('lamp', x + 0.14, LEVEL - 0.08, z, 0.07, 0.1, 0.07, '#fff');
      }
  }
}
const RIDER = [-35.6, 70],
  RUNNER = [36, 69];
/* dark metal figures, plain: their subjects are not known, the outlines follow the two photos */
function statues(B) {
  const BRONZE = '#5b5d5f',
    put = (o, y) => (list, n) =>
      skinned(
        B,
        list.map(([a, b, c, r]) => [o[0] + a, y + b, o[1] + c, r]),
        BRONZE,
        n,
      );
  {
    // a tall figure, arms up round its head, on a small rounded animal; what carries it is mostly behind falling water
    const [x, z] = RIDER,
      f = put(RIDER, RIM),
      R = seeded(77);
    B.cyl('conc', x, LEVEL - 0.2, z, 0.56, 0.73, '#efe6d8', 16, 0.5);
    f(
      [
        [-0.5, 2.15, 0.02, 0.3],
        [-0.3, 2.3, 0, 0.47],
        [0, 2.38, 0, 0.47],
        [0.27, 2.28, 0, 0.38],
        [0.5, 2.08, 0.02, 0.26],
        [0.68, 1.9, 0.04, 0.16],
      ],
      14,
    );
    f(
      [
        [-0.62, 2.42, 0, 0.08],
        [-0.76, 2.62, 0, 0.06],
        [-0.72, 2.86, 0, 0.05],
        [-0.6, 2.96, 0, 0.04],
      ],
      6,
    );
    for (const s of [-1, 1]) {
      f([
        [s * 0.16 - 0.02, 2.05, s * 0.08, 0.2],
        [s * 0.1, 1.55, s * 0.09, 0.09],
        [s * 0.13, 0.95, s * 0.1, 0.07],
        [s * 0.1, 0.2, s * 0.12, 0.09],
      ]);
      // the figure's legs along the flanks, then its arms, bent over the head
      f([
        [0.02, 2.82, s * 0.14, 0.18],
        [0.22, 2.62, s * 0.42, 0.13],
        [0.2, 2.2, s * 0.5, 0.09],
        [0.1, 1.8, s * 0.46, 0.06],
      ]);
      f([
        [s * 0.12, 3.92, s * 0.06, 0.12],
        [s * 0.22, 4.1, s * 0.14, 0.1],
        [s * 0.2, 4.4, s * 0.13, 0.09],
        [s * 0.09, 4.6, s * 0.05, 0.08],
        [0, 4.6, 0, 0.05],
      ]);
    }
    f(
      [
        [-0.04, 2.72, 0, 0.36],
        [-0.03, 3, 0, 0.29],
        [-0.02, 3.3, 0, 0.2],
        [0, 3.62, 0, 0.22],
        [0.01, 3.88, 0, 0.21],
        [0.02, 4.04, 0, 0.1],
        [0.03, 4.16, 0, 0.1],
      ],
      10,
    );
    f(
      [
        [0.03, 4.18, 0, 0.14],
        [0.04, 4.31, 0, 0.17],
        [0.02, 4.43, 0, 0.12],
      ],
      10,
    );
    // the curtain of water, from under the body out to the pool: broken threads, denser towards the middle
    for (let k = 0; k < 120; k++) {
      const a = k * 2.39996,
        r0 = 0.3 + 0.36 * R(),
        r1 = r0 + 0.2 + 0.3 * R(),
        top = RIM + 1.75 + 0.15 * R(),
        t0 = R() * 0.3;
      for (let i = 0; i < 4; i++) {
        const t = Math.min(0.9, t0 + (i + 0.6 * R()) / 4),
          e = Math.min(1, t + 0.09 + 0.12 * R()),
          on = (v, o) => {
            const r = r0 + (r1 - r0) * v;
            return [x + Math.sin(a + o / r) * r, top + (LEVEL - top) * v ** 1.5, z + Math.cos(a + o / r) * r];
          };
        facet(B, [on(t, 0), on(e, 0.016), on(e, -0.016)], '#fff', 'foam');
      }
    }
  }
  {
    // a running performer over a white ball
    const [x, z] = RUNNER,
      y = RIM + 0.3,
      f = put(RUNNER, y);
    B.cyl('conc', x, LEVEL - 0.2, z, 0.75, 0.6, '#efe6d8', 14, 0.7);
    blob(B, x, y + 0.15, z, 0.62, 0.42, '#f1f0ec', 14);
    f([
      [0.42, 0.55, 0, 0.05],
      [0.22, 0.56, 0, 0.07],
      [0.12, 0.9, 0, 0.1],
      [0.05, 1.28, 0, 0.11],
      [-0.06, 1.7, 0, 0.15],
      [-0.1, 2.08, 0, 0.18],
    ]);
    f([
      [-0.1, 2.08, 0.04, 0.17],
      [-0.55, 1.98, 0.08, 0.14],
      [-0.95, 1.9, 0.12, 0.1],
      [-0.68, 1.62, 0.2, 0.09],
      [-0.36, 1.42, 0.25, 0.06],
      [-0.24, 1.26, 0.25, 0.045],
    ]);
    f(
      [
        [-0.1, 1.98, 0, 0.18],
        [-0.07, 2.2, 0, 0.18],
        [0, 2.45, 0, 0.14],
        [0.07, 2.8, 0, 0.2],
        [0.11, 3.02, 0, 0.18],
        [0.14, 3.16, 0, 0.08],
        [0.18, 3.3, 0, 0.08],
      ],
      10,
    );
    f([
      [0.12, 2.98, 0.12, 0.11],
      [0.42, 2.86, 0.18, 0.08],
      [0.7, 2.75, 0.16, 0.07],
      [0.66, 2.48, 0.18, 0.06],
      [0.6, 2.25, 0.18, 0.045],
    ]);
    f([
      [0.05, 3, -0.12, 0.11],
      [-0.25, 3, -0.18, 0.08],
      [-0.55, 3.02, -0.14, 0.07],
      [-0.68, 3.28, -0.12, 0.06],
      [-0.75, 3.5, -0.1, 0.045],
    ]);
    f(
      [
        [0.2, 3.3, 0, 0.12],
        [0.24, 3.42, 0, 0.16],
        [0.25, 3.53, 0, 0.11],
      ],
      10,
    );
  }
}
/* a bench under a curved rusty canopy on black hoops, its back to the pool */
function shelter(B, x, z, y) {
  const arc = [
    [-1.15, 2.05],
    [-0.4, 2.45],
    [0.45, 2.5],
    [1.35, 2.2],
  ];
  for (let i = 0; i < 3; i++) {
    const [a, b] = [arc[i], arc[i + 1]];
    for (const s of [1, -1])
      B.quad(
        'plain',
        [x - 1.8, y + a[1] + s * 0.02, z + a[0]],
        [x + 1.8, y + a[1] + s * 0.02, z + a[0]],
        [x + 1.8, y + b[1] + s * 0.02, z + b[0]],
        [x - 1.8, y + b[1] + s * 0.02, z + b[0]],
        [0, s, 0],
        s > 0 ? RUST : '#6e3f24',
      );
  }
  for (const s of [-1.45, 1.45]) {
    chain(
      B,
      [
        [x + s, y, z - 0.75, 0.05],
        [x + s, y + 1.2, z - 0.7, 0.05],
        [x + s, y + 2, z - 0.2, 0.05],
        [x + s, y + 2.42, z + 0.6, 0.05],
      ],
      IRON,
      4,
    );
    chain(
      B,
      [
        [x + s, y + 2, z - 0.2, 0.05],
        [x + s, y + 1.2, z + 0.45, 0.05],
        [x + s, y, z + 0.6, 0.05],
      ],
      IRON,
      4,
    );
  }
  for (const d of [-0.3, 0, 0.3]) B.box('plain', x, y + 0.45, z + d, 2.9, 0.07, 0.24, '#7a5a3c');
}
function lampPost(B, x, y, z) {
  B.cyl('plain', x, y - 0.1, z, 0.1, 4.7, IRON, 6, 0.06);
  B.box('lamp', x, y + 4.6, z, 0.26, 0.3, 0.26, '#fff');
  B.cyl('plain', x, y + 4.9, z, 0.27, 0.12, IRON, 8, 0.2);
}
const SHELTERS = [10, 16.5, 23, 29.5].map((x) => [x, 75.3]),
  LAMPS = [
    [3, 75.2],
    [-1.4, 57],
    [20, 56.6],
    [38, 56.6],
    [-20, 56.6],
    [-37, 56.6],
    [42.6, 74.6],
    [-20, 75.6],
  ];

function build(B, { ground, year }) {
  drum(B, false, year);
  roof(B, false);
  hall(B, year);
  canopies(B, ground);
  mast(B, false, ground);
  pools(B);
  statues(B);
  const K = 0.14;
  if (year >= 2010) for (const [x, z] of SHELTERS) shelter(B, x, z, ground(x, z) + K);
  for (const [x, z] of LAMPS) lampPost(B, x, ground(x, z) + K, z);
}
function far(B) {
  drum(B, true);
  roof(B, true);
  mast(B, true);
}

/* ---------- the neighbours that belong to the picture ---------- */
/* Almaty Towers: OSM w1455776128 and w1455776129, their dark crowns w1455776130 and w1455776131. OSM and building lists
   say 100 m, but with the 2018 photo laid over the game both tops stand 116 m above the ground the game has there (the
   smoothed terrain may be too low). The skyline people know is what counts, so 116 it is: estimated. The crown's depth and
   the strips of blue glass are read off the same photo; finished 2008 according to building lists. */
const TOWER = 116,
  CROWN = 5.2,
  STOREY = 3.7;
function towerGlass(g, e, W, H) {
  const R = seeded(2008);
  part(g, '#245a78', 128, 0, 0, W, H);
  // one side of the tower across, eight storeys up
  for (let r = 0; r < 8; r++) {
    const y = r * 64;
    part(g, '#1f4d68', 118, 0, y + 44, W, 20);
    for (const [x, w] of [
      [26, 200],
      [284, 200],
    ])
      for (let i = 0; i < 4; i++) {
        const X = x + (i * w) / 4;
        glass(g, X + 1, y + 10, w / 4 - 2, 31, '#2f5e74', 1);
        g.fillStyle = ['rgba(46,112,140,.88)', 'rgba(40,98,124,.88)', 'rgba(58,126,154,.88)'][(R() * 3) | 0];
        g.fillRect(X + 1, y + 10, w / 4 - 2, 31);
        if (R() < 0.12) part(g, '#1c2f3a', 100, X + 4, y + 12, 12, 27);
        if (R() < 0.3) lit(e, X + 1, y + 10, w / 4 - 2, 31, 1);
      }
    part(g, '#3a6a80', 128, 250, y + 12, 10, 26);
  }
  for (const x of [0, 240, 266, 502]) part(g, '#173c52', 150, x, 0, 10, H);
}
function prism(B, ring, y0, y1, mat, color, cap) {
  const n = ring.length,
    turn = ring.reduce((a, p, i) => a + p[0] * ring[(i + 1) % n][1] - p[1] * ring[(i + 1) % n][0], 0) > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % n]],
      out = [(b[1] - a[1]) * turn, 0, (a[0] - b[0]) * turn],
      u = Math.hypot(out[0], out[2]) < 6 ? 0.02 : 1, // the short sides are plain
      v = (y) => y / STOREY / 8;
    B.quad(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], out, color, [
      0,
      v(y0),
      u,
      v(y0),
      u,
      v(y1),
      0,
      v(y1),
    ]);
    for (const [y, o] of cap)
      B.quad(
        'plain',
        [0, y, 0],
        [a[0], y, a[1]],
        [b[0], y, b[1]],
        [b[0], y, b[1]],
        [0, o, 0],
        o > 0 ? '#5b5f62' : color,
      );
  }
}
function highrise(B, ring, crown) {
  const top = TOWER - CROWN;
  prism(B, ring, -4, top, 'cirTower', '#fff', []);
  prism(B, crown, top, TOWER, 'plain', '#17191c', [
    [top, -1],
    [TOWER, 1],
  ]);
}
/* The roofs over the stairs of Auezov Theatre metro, exits 2 and 3 (OSM building=roof, not houses). As in
   reference/metro-auezov-theatre/entrance-butler-2014.jpg: one sheet of green glass on a frame of thin tubes, high at
   the mouth and falling to the granite parapet at the back. The mouth is at local +z. Heights are estimated. */
const HALF = 3.7;
function canopy(B, L, ground, far) {
  const g = Math.max(ground(0, L / 2), ground(0, -L / 2)) + 0.14,
    z1 = L / 2,
    z0 = -L / 2,
    roof = (z) => g + 1.35 + (3.35 * (z - z0)) / L,
    GREEN = '#7fc4ad',
    TUBE = '#c4cabb',
    STONE2 = '#8a6a58',
    W1 = HALF - 1,
    back = z0 + 1,
    mouth = z1 - 2.2;
  B.quad(
    'foam',
    [-HALF, roof(z0), z0],
    [HALF, roof(z0), z0],
    [HALF, roof(z1), z1],
    [-HALF, roof(z1), z1],
    [0, 1, 0],
    GREEN,
  );
  for (const s of [-1, 1]) {
    B.box('plain', s * W1, g - 1, (back + mouth) / 2, 0.45, 2, mouth - back, STONE2);
    B.quad(
      'foam',
      [s * W1, g + 1, back],
      [s * W1, g + 1, mouth],
      [s * (W1 + 0.55), roof(mouth) - 0.1, mouth + 0.7],
      [s * (W1 + 0.05), roof(back) - 0.02, back],
      [s, 0, 0],
      '#a5d6c5',
    );
  }
  B.box('plain', 0, g - 1, back, W1 * 2 + 0.45, 2, 0.45, STONE2);
  if (far) return;
  // steps down into the dark
  const n = 14,
    d = (mouth - back - 0.3) / n;
  for (let i = 0; i < n; i++) {
    const v = Math.round(112 - i * 7)
      .toString(16)
      .padStart(2, '0');
    B.box('plain', 0, g - 0.5, mouth - (i + 0.5) * d, W1 * 2 - 0.45, 0.52, d, '#' + v + v + v, 'b');
  }
  // the frame: beams across, rails along, and slanting struts between them and a lower layer
  const t = 0.045,
    M = Math.round(L / 2.4),
    drop = (z) => Math.min(0.6, (roof(z) - g - 1) * 0.35);
  for (let i = 0; i <= M; i++) {
    const z = z0 + 0.5 + (i * (L - 1)) / M,
      y = roof(z) - 0.1,
      lo = y - drop(z);
    limb(B, [-HALF + 0.2, y, z], [HALF - 0.2, y, z], t, t, TUBE, 4);
    limb(B, [-W1, lo, z], [W1, lo, z], t, t, TUBE, 4);
    for (let k = 0; k < 6; k++) {
      const x = -W1 + (k * W1) / 3;
      limb(B, [x, k % 2 ? y : lo, z], [x + W1 / 3, k % 2 ? lo : y, z], 0.03, 0.03, TUBE, 3);
    }
    if (i % 2 === 0 && z < mouth + 0.3)
      for (const s of [-1, 1]) limb(B, [s * W1, g + 0.95, z], [s * W1, y, z], 0.05, 0.05, TUBE, 4);
  }
  for (const x of [-HALF + 0.4, -W1 / 2, W1 / 2, HALF - 0.4])
    limb(B, [x, roof(z0) - 0.06, z0 + 0.1], [x, roof(z1) - 0.06, z1 - 0.1], t, t, TUBE, 4);
  // the leaning struts either side of the mouth
  for (const s of [-1, 1]) {
    limb(B, [s * W1, g + 0.95, mouth - 0.3], [s * (HALF - 0.3), roof(z1 - 0.6) - 0.1, z1 - 0.6], 0.09, 0.09, TUBE, 5);
    limb(B, [s * W1, g + 0.95, mouth - 0.3], [s * W1, roof(mouth - 2.4) - 0.1, mouth - 2.4], 0.07, 0.07, TUBE, 5);
  }
  // a plain metro letter on a disc over the mouth
  const Y = roof(z1) + 0.55,
    Z = z1 - 0.35;
  for (const o of [1, -1])
    for (let k = 0; k < 16; k++) {
      const p = (j, r) => [Math.sin((j / 8) * Math.PI) * r, Y + Math.cos((j / 8) * Math.PI) * r, Z + o * 0.05];
      B.quad('plain', [0, Y, Z + o * 0.05], p(k, 0.46), p(k + 1, 0.46), p(k + 1, 0.46), [0, 0, o], '#f2f1ec');
      B.quad('plain', p(k, 0.46), p(k + 1, 0.46), p(k + 1, 0.54), p(k, 0.54), [0, 0, o], '#2a5aa0');
    }
  for (const o of [1, -1])
    chain(
      B,
      [
        [-0.27, -0.24],
        [-0.2, 0.24],
        [0, -0.08],
        [0.2, 0.24],
        [0.27, -0.24],
      ].map(([x, y]) => [x, Y + y, Z + o * 0.06, 0.05]),
      '#c5282c',
      4,
    );
  limb(B, [0, roof(z1) - 0.1, Z], [0, Y - 0.5, Z], 0.05, 0.05, IRON, 4);
}
/* a neighbour stands from one year on; before that its mapped outline must not show either */
const since = (from, m) => {
  const nothing = () => {};
  return [
    { ...m, from },
    { id: m.id + '-before', x: m.x, z: m.z, yaw: m.yaw, to: from, skins: m.skins, build: nothing, far: nothing },
  ];
};
const highriseAt = (id, osm, i, j, body, top) => {
  const read = (p) =>
      Array.from({ length: p.length / 2 }, (_, k) => [i * 256 + p[2 * k] / 10, j * 256 + p[2 * k + 1] / 10]),
    pts = read(body),
    mid = [0, 1].map((k) => pts.reduce((a, q) => a + q[k], 0) / pts.length),
    local = (list) => list.map((q) => [q[0] - mid[0], q[1] - mid[1]]),
    ring = local(pts),
    crown = local(read(top)),
    draw = (B) => highrise(B, ring, crown);
  return since(2008, {
    id,
    x: mid[0],
    z: mid[1],
    yaw: 0,
    skins: Object.fromEntries(osm.map((k) => [k, null])),
    walls: ring.map((q, k) => [...q, ...ring[(k + 1) % ring.length]]),
    build: draw,
    far: draw,
  });
};
const exitAt = (id, osm, x, z, yaw, L) => {
  const [w, a, b] = [HALF - 1, 1 - L / 2, L / 2 - 2.2];
  return since(2011, {
    id,
    x,
    z,
    yaw,
    skins: { [osm]: null },
    walls: [
      [-w, a, w, a],
      [-w, a, -w, b],
      [w, a, w, b],
      [-w, b - 0.4, w, b - 0.4], // no way down yet
    ],
    build: (B, { ground }) => canopy(B, L, ground, false),
    far: (B) => canopy(B, L, () => 0, true),
  });
};

const round = (r, n) =>
  Array.from({ length: n }, (_, k) => {
    const [a, , b] = at((k / n) * Math.PI * 2, r, 0),
      [c, , d] = at(((k + 1) / n) * Math.PI * 2, r, 0);
    return [a, b, c, d];
  });
const skin = { mat: 'cirWing', bay: 3.4, tile: 13.2, color: '#fff', far: '#cfcdc5' };
const circus = {
  id: 'circus',
  x: -2098.1,
  z: 1839.1,
  yaw: Math.PI + 0.0853,
  from: 1972,
  skins: {
    r19921495: null, // the drum
    r19921496: null, // the roof
    r19921497: null, // the neck
    w1456279293: null, // the ticket hall
    w1456279294: null, // west canopy
    w1456279295: null, // east canopy
    w1456279305: null, // the mast
    w1456279297: skin,
    w1456279298: skin,
    w1456279299: skin,
    w1456279300: skin,
    w1456279301: skin,
    w1456279302: skin,
    w1456279303: skin,
    w1456279304: skin,
  },
  walls: [
    ...round(WALL - 0.3, 48),
    ...Array.from({ length: N }, (_, k) => {
      const [x, , z] = at((k + 0.5) * BAY, 32, 0);
      return [x, z, x, z];
    }),
    ...HALL.slice(1).map((p, i) => [...HALL[i], ...p]),
    ...[0, 1, 2].map((k) => {
      const a = 0.72 + (k * Math.PI * 2) / 3 + Math.PI / 3;
      return [
        MAST[0] + Math.sin(a) * 1.2,
        MAST[1] + Math.cos(a) * 1.2,
        MAST[0] + Math.sin(a) * 2.8,
        MAST[1] + Math.cos(a) * 2.8,
      ];
    }),
    ...POOLS.flatMap(([a, b, c, d]) => [
      [a + 0.4, c + 0.4, b - 0.4, c + 0.4],
      [a + 0.4, d - 0.4, b - 0.4, d - 0.4],
      [a + 0.4, c + 0.4, a + 0.4, d - 0.4],
      [b - 0.4, c + 0.4, b - 0.4, d - 0.4],
    ]),
    ...LAMPS.map(([x, z]) => [x, z, x, z]),
  ],
  facades: { cirSheet: sheet, cirWing: wing, cirTower: towerGlass },
  build,
  far,
};
export default [
  circus,
  ...exitAt('auezov-exit-2', 'w442490591', -2083.3, 1742.2, 1.663, 19.6),
  ...exitAt('auezov-exit-3', 'w442490597', -2133.1, 1746, -1.507, 23.3),
  ...highriseAt(
    'almaty-tower-north',
    ['w1455776128', 'w1455776130'],
    -9,
    7,
    [409, 2454, 508, 2335, 685, 2320, 800, 2420, 714, 2528, 697, 2528, 670, 2564, 571, 2571, 534, 2541, 515, 2543],
    [402, 2453, 505, 2328, 687, 2314, 809, 2419, 691, 2568, 546, 2578],
  ),
  ...highriseAt(
    'almaty-tower-south',
    ['w1455776129', 'w1455776131'],
    -9,
    8,
    [476, 620, 563, 515, 579, 514, 611, 479, 710, 473, 744, 503, 761, 501, 866, 590, 768, 709, 590, 721],
    [875, 589, 771, 715, 588, 728, 467, 621, 589, 474, 728, 465],
  ),
];
