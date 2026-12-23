/* TsUM, the central department store (1961, second block 1969), on the corner of Abylai Khan and the Zhibek Zholy
   walking street (the Arbat). See docs/sights/tsum.md and reference/tsum/. The frame: x runs east along the Arbat
   front, z south, out of it; 0,0 is the middle of that front.
   Seen in a photo (2018): the west-to-east order of the Arbat front, the big screen, teal tiles under louvres, the dark
   open grid, white tile and brown slat parapet, red roof sign, lanterns, carts, tents, bowls, low benches.
   From text only (archcode): the 1961 west front. Estimated: every size, the zone widths, the west end of the Arbat
   front, the east and north sides, the cinema block, everything before 2014, night lighting. */
import { canvasTex, glass, lit, part } from '../city.js';
import { W as WORLD } from '../world.js';
import { YEAR } from '../era.js';

const W = 48.4, // half the Arbat front
  D = 74.7, // depth of the footprint
  EAST = 63.4, // the strip w1321757601 past the east wall
  H = 18, // parapet
  GF = 4.5, // ground floor
  NEW = YEAR >= 2014,
  STREET = YEAR >= 2017,
  WING = YEAR >= 1998;

const WHITE = '#d9d6cf',
  BROWN = '#8c6b4a',
  GREY = '#76716a',
  TEAL = '#7fa6aa',
  CANOPY = '#2a2826',
  BEIGE = '#a89c8a',
  CREAM = '#d9ccb0',
  TRIM = '#ece7da',
  RED = '#d0261c',
  POST = '#e6e4dc',
  WOOD = '#7a4e30';

/* ---------- painted surfaces ---------- */
/* draw in metres, y up from the bottom of a sheet w by h metres */
const metres = (g, W0, H0, w, h) => {
  const sx = W0 / w,
    sy = H0 / h;
  return (x, y, a, b) => [x * sx, H0 - (y + b) * sy, a * sx, b * sy];
};
/* 1961: rusticated render, flat pilasters, medallions, tall shop windows. Two bays of 4.5 m, 18 m high */
function westSheet(g, e, Wp, Hp) {
  const R = metres(g, Wp, Hp, 9, H),
    p = (c, v, x, y, a, b) => part(g, c, v, ...R(x, y, a, b));
  p(CREAM, 128, 0, 0, 9, H);
  for (let y = 0.6; y < H - 1.2; y += 0.55) p('#b3a488', 80, 0, y, 9, 0.06);
  p('#8f857a', 150, 0, 0, 9, 0.7);
  for (let i = 0; i < 2; i++) {
    const x = i * 4.5;
    // shop window with a wrought grille
    p(TRIM, 170, x + 0.75, 0.6, 3.0, 3.5);
    const sw = R(x + 0.95, 0.75, 2.6, 3.15);
    glass(g, ...sw, '#3b342c', 3);
    lit(e, ...sw, 0.85);
    for (let k = 1; k < 9; k++) p('#1c1b1a', 90, x + 0.95 + k * 0.29, 0.75, 0.045, 1.1);
    p('#1c1b1a', 90, x + 0.95, 1.8, 2.6, 0.08);
    for (const [y, h] of [
      [5.3, 2.5],
      [9.9, 2.3],
      [13.6, 2.0],
    ]) {
      p(TRIM, 190, x + 1.15, y - 0.2, 2.2, h + 0.45);
      const r = R(x + 1.35, y, 1.8, h);
      glass(g, ...r, '#e8e2d2', 2);
      lit(e, ...r, 0.28);
      p(TRIM, 210, x + 1.0, y - 0.35, 2.5, 0.2);
    }
    // the small ornamented band at the fourth floor
    for (let k = 0; k < 15; k++) p(k % 2 ? TRIM : '#b59f7a', 180, x + k * 0.3, 12.65, 0.22, 0.45);
  }
  p(TRIM, 200, 0, 4.35, 9, 0.45);
  p(TRIM, 200, 0, 12.35, 9, 0.2);
  p(TRIM, 200, 0, 13.15, 9, 0.2);
  p('#c9bb9c', 150, 0, 16.3, 9, 0.6);
  p(TRIM, 220, 0, 16.9, 9, 1.1);
  p('#b3a488', 120, 0, 17.3, 9, 0.12);
  // a round medallion reading ЦУМ between the second and third floors
  const [mx, my, mw, mh] = R(1.45, 8.0, 1.6, 1.6);
  g.save();
  g.translate(mx + mw / 2, my + mh / 2);
  g.scale(mw / 100, mh / 100);
  g.fillStyle = TRIM;
  g.beginPath();
  g.arc(0, 0, 50, 0, 7);
  g.fill();
  g.strokeStyle = '#8d7650';
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, 40, 0, 7);
  g.stroke();
  g.fillStyle = '#6d5530';
  g.font = 'bold 31px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('ЦУМ', 0, 2);
  g.restore();
  // pilasters without capitals
  for (const x of [-0.3, 4.2, 8.7]) p('#e2d7bd', 190, x, 0.7, 0.6, 15.6);
}
/* dark glazing in thin frames: 6 m by one floor */
function glassSheet(g, e, Wp, Hp) {
  const R = metres(g, Wp, Hp, 6, 3.83);
  const q = g.createLinearGradient(0, 0, 0, Hp);
  q.addColorStop(0, '#566a76');
  q.addColorStop(0.55, '#2d3439');
  q.addColorStop(1, '#232a30');
  g.fillStyle = q;
  g.fillRect(0, 0, Wp, Hp);
  for (let i = 0; i < 4; i++) {
    const r = R(i * 1.5 + 0.05, 0.6, 1.4, 3.1);
    g.fillStyle = `rgba(190,215,230,${[0.1, 0.02, 0.16, 0.05][i]})`;
    g.fillRect(...r);
    if (i !== 2) {
      e.fillStyle = `rgba(255,214,160,${[0.45, 0.25, 0, 0.6][i]})`;
      e.fillRect(...r);
    }
    part(g, '#8b9092', 190, ...R(i * 1.5, 0, 0.07, 3.83));
  }
  part(g, '#4a5054', 170, ...R(0, 0, 6, 0.45));
  part(g, '#9a9d9c', 190, ...R(0, 0.45, 6, 0.07));
  part(g, '#6f7577', 160, ...R(0, 2.9, 6, 0.04));
}
/* shopfronts, the screen and the street-name sign, on one sheet */
function atlas(g, e, Wp) {
  // shops: four kinds of 3 m bay, 3.6 m high, side by side in the top 160 px (see bays())
  g.fillStyle = '#121314';
  g.fillRect(0, 0, Wp, 160);
  const R = metres(g, Wp, 160, 12, 3.6),
    dab = (c, x, y, a, b, glow) => {
      g.fillStyle = c;
      g.fillRect(...R(x, y, a, b));
      e.fillStyle = glow || '#000';
      e.fillRect(...R(x, y, a, b));
    },
    pane = (x, y, a, b, top, foot, glow) => {
      const r = R(x, y, a, b);
      const q = g.createLinearGradient(0, r[1], 0, r[1] + r[3]);
      q.addColorStop(0, top);
      q.addColorStop(1, foot);
      g.fillStyle = q;
      g.fillRect(...r);
      e.fillStyle = glow;
      e.fillRect(...r);
    },
    blob = (c, x, y, a, glow) => {
      const r = R(x - a, y - a, a * 2, a * 2);
      for (const [k, f] of [
        [g, c],
        [e, glow || '#000'],
      ]) {
        k.fillStyle = f;
        k.beginPath();
        k.ellipse(r[0] + r[2] / 2, r[1] + r[3] / 2, r[2] / 2, r[3] / 2, 0, 0, 7);
        k.fill();
      }
    };
  // 0: a cafe, warm and deep, people at little tables
  pane(0.12, 0.15, 2.76, 2.75, '#24282b', '#5a3f2a', '#8a6436');
  for (const x of [0.55, 1.5, 2.4]) blob('#c99a58', x, 2.45, 0.07, '#ffe0a0');
  for (const x of [0.6, 1.95]) {
    dab('#120f0d', x - 0.3, 0.75, 0.75, 0.07);
    dab('#120f0d', x + 0.04, 0.15, 0.06, 0.6);
    dab('#1b1512', x + 0.45, 0.15, 0.3, 0.95);
    blob('#1b1512', x + 0.6, 1.3, 0.16);
  }
  for (const x of [1.0, 2.0]) dab('#2c2a27', x, 0.15, 0.04, 2.75);
  dab('#2c2a27', 0.12, 2.15, 2.76, 0.05);
  dab('#6f6250', 0.5, 3.12, 2.0, 0.2, '#806c48');
  // 1: plain dark glass with the street in it
  pane(3.08, 0.15, 2.84, 2.75, '#4d5f6a', '#1f2527', '#241e16');
  g.fillStyle = 'rgba(170,195,210,.13)';
  g.beginPath();
  const a = R(3.3, 0.15, 0.7, 0),
    b = R(4.6, 2.9, 0.45, 0);
  g.moveTo(a[0], a[1]);
  g.lineTo(a[0] + a[2], a[1]);
  g.lineTo(b[0] + b[2], b[1]);
  g.lineTo(b[0], b[1]);
  g.fill();
  dab('#3b3d3e', 4.47, 0.15, 0.05, 2.75);
  dab('#3b3d3e', 3.08, 2.3, 2.84, 0.05);
  // 2: a lit display window with two plain dummies
  dab('#4a443c', 6.15, 0.15, 2.7, 0.4, '#3a3020');
  pane(6.15, 0.55, 2.7, 2.2, '#3c3b3c', '#7d705f', '#a08a62');
  for (const [x, c] of [
    [6.85, '#6d3f3a'],
    [8.05, '#46566a'],
  ]) {
    dab(c, x - 0.2, 0.95, 0.4, 0.8, '#4a3428');
    dab('#26231f', x - 0.11, 0.55, 0.22, 0.4);
    blob('#b9b0a2', x, 1.93, 0.13, '#8a7a60');
  }
  for (const x of [6.15, 8.8]) dab('#57524c', x, 0.15, 0.06, 2.75);
  // 3: a pair of glass doors
  dab('#2b2825', 9.55, 0, 1.9, 2.75);
  for (const x of [9.65, 10.55]) pane(x, 0.05, 0.8, 2.3, '#2c363c', '#6a553a', '#b08850');
  pane(9.65, 2.42, 1.7, 0.27, '#262c30', '#262c30', '#806440');
  for (const x of [10.36, 10.6]) dab('#c9c4b8', x, 0.95, 0.05, 0.5);
  // the dark fascia and the shade under it
  for (let i = 0; i < 4; i++) dab('#55504a', i * 3, 0, 0.07, 3.05);
  g.fillStyle = 'rgba(8,8,10,.35)';
  g.fillRect(...R(0, 2.45, 12, 0.6));
  // the screen: an abstract poster, no brand
  const S = metres(g, 512, 220, 20, 8.5),
    put = (fill, x, y, a, b) => {
      const r = S(x, y, a, b);
      r[1] += 170;
      g.fillStyle = fill;
      g.fillRect(...r);
      e.fillStyle = fill;
      e.fillRect(...r);
    };
  put('#e9e7e4', 0, 0, 20, 8.5);
  for (const [x, c, y] of [
    [1.4, '#3b3550', 0.8],
    [3.9, '#7a5a78', 1.1],
    [6.4, '#b9869a', 0.9],
  ]) {
    put('#1d1b22', x, y, 2.3, 6.2);
    put(c, x + 0.15, y + 0.2, 2, 5.8);
    put('rgba(255,255,255,.35)', x + 0.45, y + 3, 1.4, 1.4);
  }
  put('#2b2a30', 10.2, 4.3, 7.4, 1.25);
  put('#8b8790', 10.2, 3.0, 5.6, 0.55);
  put('#c23a55', 10.2, 1.6, 3.2, 0.7);
  // Zhibek Zholy street sign, 512 x 256 px for 3.2 m by 1.1 m, left half of the sheet's foot
  for (const k of [g, e]) {
    k.fillStyle = k === g ? '#17685a' : '#0d3a32';
    k.fillRect(0, 400, 320, 110);
    k.fillStyle = k === g ? '#fff' : '#999';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.font = 'italic bold 50px serif';
    k.fillText('Жібек Жолы', 160, 438);
    k.font = 'bold 30px sans-serif';
    k.fillText('көшесі', 160, 485);
  }
  g.textAlign = e.textAlign = 'left';
}
/* the nine-storey flats east of TsUM: cream, maroon patterned panels, glazed balconies. 4 bays by 3 floors */
function slabSheet(g, e, Wp, Hp) {
  const R = metres(g, Wp, Hp, 14.4, 9.4),
    p = (c, v, x, y, a, b) => part(g, c, v, ...R(x, y, a, b));
  p('#d3c9b4', 128, 0, 0, 14.4, 9.4);
  for (let f = 0; f < 3; f++) {
    const y = (f * 9.4) / 3;
    for (let i = 0; i < 4; i++) {
      const x = i * 3.6,
        loggia = i % 2 === 0;
      if (loggia) {
        p(f === 1 && i === 2 ? '#c4bba6' : '#87505a', 180, x + 0.1, y, 3.4, 1.25);
        for (let k = 0; k < 16; k++) p('#a2717a', 185, x + 0.2 + k * 0.2, y + 0.2 + (k % 2) * 0.4, 0.1, 0.4);
        const r = R(x + 0.15, y + 1.25, 3.3, 1.6);
        glass(g, ...r, '#e4e1d8', 4);
        lit(e, ...r, 0.35);
      } else {
        const r = R(x + 0.9, y + 0.95, 1.8, 1.5);
        glass(g, ...r, '#efede6', 2);
        lit(e, ...r, 0.4);
      }
    }
    p('#a99f8c', 190, 0, y + 2.95, 14.4, 0.12);
  }
}

/* ---------- pavers, 20 by 40 cm, long side across the street. The game's plain material with a picture, so that it
   still turns white with snow (so not a facade). One tile is 6.4 m: 32 courses of 16 ---------- */
const TILE = 6.4;
function pavers(g, S, mix) {
  let n = 4211;
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296,
    w = S / 32,
    h = S / 16,
    pale = new Set();
  // small stepped clusters of the paler stone, course by course
  if (mix)
    for (let k = 0; k < 66; k++) {
      let i = Math.floor(r() * 32),
        j = Math.floor(r() * 16);
      const d = r() < 0.5 ? 1 : 15;
      for (let l = 2 + Math.floor(r() * 5); l > 0; l--) {
        pale.add(i + ',' + j);
        if (r() < 0.3) pale.add(i + ',' + ((j + 1) % 16));
        i = (i + 1) % 32;
        if (r() < 0.6) j = (j + d) % 16;
      }
    }
  g.fillStyle = mix ? '#5e5d61' : '#76757a';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 32; i++)
    for (let j = -1; j < 16; j++) {
      const v = Math.floor(r() * 9) - 4,
        t = !mix ? 154 : pale.has(i + ',' + ((j + 16) % 16)) ? 146 : 106;
      g.fillStyle = `rgb(${t + v},${t + v - 1},${t + v + (t < 120 ? 4 : -2)})`;
      g.fillRect(i * w + 0.6, j * h + (i % 2) * (h / 2) + 0.6, w - 1.2, h - 1.2);
    }
}
function like(plain, draw) {
  const m = plain.clone();
  m.onBeforeCompile = plain.onBeforeCompile;
  m.customProgramCacheKey = plain.customProgramCacheKey;
  m.map = canvasTex(512, 512, draw);
  m.map.anisotropy = 8;
  return m;
}

/* ---------- trees: the game's own street trees (crowns, trunks, near and far detail), added to the chunk's list and
   then grown to the size wanted ---------- */
/* local x, z, the game's kind (0 broad leaf), scale */
const TALL = Array.from({ length: 17 }, (_, i) => [
  -45 + i * 6.3,
  i % 2 ? 32.4 : 28.4 + (i % 3) * 0.3,
  0,
  [1.55, 1.42, 1.66, 1.5][i % 4],
]);
const YOUNG = [...[-28.5, -24, -19, -1, 4, 50.2, 53.8].map((x) => [x, 15.3, 0, x > -16 && x < 6 ? 0.36 : 0.46])];
/* the dense dark firs in the lawn beds (photos of 2022 and 2023); places and heights estimated: x, z, height */
const FIRS = [
  [-33.4, 15.3, 4.6],
  [46.8, 15.7, 4.1],
  [57.1, 15.6, 4.7],
];
const TREES = STREET ? [...TALL, ...YOUNG] : TALL;
const ADDED = new WeakSet();
const spot = (x, z) => Math.round(x * 10) + ',' + Math.round(z * 10);
/* called from build() and far(): plant() reads the chunk's list straight after, and has made its meshes by the time
   the microtask runs */
function trees(B, out) {
  const c = WORLD.city?.at(...out(0, 0)),
    d = c?.d;
  if (!d) return;
  const size = new Map(),
    list = [];
  for (const [x, z, kind, s] of TREES) {
    const [X, Z] = out(x, z),
      t = [Math.round((X - c.x) * 10), Math.round((Z - c.z) * 10), kind];
    size.set(spot(c.x + t[0] / 10, c.z + t[1] / 10), s);
    list.push(t);
  }
  if (!ADDED.has(d)) {
    ADDED.add(d);
    d.trees = d.trees.concat(list);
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
    for (let o = 0; o < a.length; o += 16) {
      const s = size.get(spot(a[o + 12], a[o + 14]));
      if (!s) continue;
      const k = s / Math.hypot(a[o], a[o + 1], a[o + 2]);
      for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) a[o + i] *= k;
      changed = true;
    }
    if (!changed) continue;
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }
}

/* a bough of fir seen from above, 256 px, its foot at the bottom: side twigs thick with needles */
function bough(g, S) {
  let n = 977;
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296,
    line = (x0, y0, x1, y1, w, c) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    },
    twig = (x, y, a, l) => {
      const X = Math.cos(a),
        Y = Math.sin(a);
      for (let d = 0; d < l; d += 2.6)
        for (const s of [-1, 1]) {
          const t = a + s * (0.75 + r() * 0.35),
            q = (9 + r() * 6) * (1 - (d / l) * 0.45);
          line(
            x + X * d,
            y + Y * d,
            x + X * d + Math.cos(t) * q,
            y + Y * d + Math.sin(t) * q,
            2.6,
            ['#46694b', '#547a57', '#3a5a41', '#648a62'][Math.floor(r() * 4)],
          );
        }
      line(x, y, x + X * l, y + Y * l, 2.5, '#3a3a28');
    };
  g.clearRect(0, 0, S, S);
  const up = -Math.PI / 2;
  for (let k = 0; k < 11; k++) {
    const y = S * (0.97 - k * 0.075),
      l = S * 0.47 * (1 - k * 0.062);
    for (const s of [-1, 1]) twig(S / 2, y, up + s * (1.12 - k * 0.03 + r() * 0.12), l * (0.88 + r() * 0.12));
  }
  twig(S / 2, S * 0.98, up, S * 0.88);
}
/* whorls of drooping boughs, wide just above the grass and closing to a point */
function fir(B, x, z, g, h) {
  let n = (Math.round(x * 53 + z * 11) >>> 0) + 3;
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296,
    R = h * 0.34,
    rings = 11;
  B.cyl('plain', x, g, z, 0.1, h * 0.93, '#4a3b2e', 6, 0.02);
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1),
      y = g + 0.42 + (h - 0.95) * t ** 0.92,
      l = R * (1 - t) ** 0.85 + 0.24,
      count = Math.round(9 - t * 5);
    for (let k = 0; k < count; k++) {
      const a = ((k + (i % 2) / 2 + r() * 0.35) / count) * 6.2832,
        L = l * (0.88 + r() * 0.22),
        w = L * 0.44 + 0.08,
        c = Math.cos(a),
        s = Math.sin(a),
        drop = L * (0.3 - t * 0.55),
        P = (d, u, v) => [x + c * d - s * u, y + v, z + s * d + c * u],
        shade = ['#fff', '#e4ece4', '#cfdccf'][Math.floor(r() * 3)];
      B.quad('tsumFir', P(0, -w, 0.12), P(0, w, 0.12), P(L, w, -drop), P(L, -w, -drop), [c * 0.6, 1, s * 0.6], shade);
      // the twigs that hang below it close the gap to the next whorl
      if (i < rings - 1)
        B.quad(
          'tsumFir',
          P(L * 0.55, -w, -drop * 0.55 - 0.42 * (1 - t * 0.5)),
          P(L * 0.55, w, -drop * 0.55 - 0.42 * (1 - t * 0.5)),
          P(L * 0.72, w, -drop * 0.6 + 0.16),
          P(L * 0.72, -w, -drop * 0.6 + 0.16),
          [c, 0.5, s],
          '#b9c8ba',
        );
    }
  }
  for (const a of [0, 1.57])
    B.quad(
      'tsumFir',
      [x - Math.cos(a) * 0.2, g + h - 0.7, z - Math.sin(a) * 0.2],
      [x + Math.cos(a) * 0.2, g + h - 0.7, z + Math.sin(a) * 0.2],
      [x + Math.cos(a) * 0.2, g + h, z + Math.sin(a) * 0.2],
      [x - Math.cos(a) * 0.2, g + h, z - Math.sin(a) * 0.2],
      [Math.sin(a), 0.6, Math.cos(a)],
    );
}

/* ---------- shapes ---------- */
/* a textured wall from (x0,z0) to (x1,z1); u runs `du` metres per repeat, v from v0 to v1 over y0..y1 */
function skin(B, mat, x0, z0, x1, z1, y0, y1, n, du, v0, v1, color = '#fff', u0 = 0, u1) {
  u1 ??= u0 + Math.hypot(x1 - x0, z1 - z0) / du;
  B.quad(mat, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, color, [u0, v0, u1, v0, u1, v1, u0, v1]);
}
const plate = (B, x0, z0, x1, z1, y0, y1, n, color, mat = 'plain') =>
  B.quad(mat, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, color);
/* a flat bar from (x0,y0) to (x1,y1), facing south, d deep: letters, lantern arms */
function stroke(B, mat, x0, y0, x1, y1, w, z, d, color) {
  const l = Math.hypot(x1 - x0, y1 - y0),
    a = (-(y1 - y0) / l) * (w / 2),
    b = ((x1 - x0) / l) * (w / 2);
  const P = (z) => [
    [x0 + a, y0 + b, z],
    [x1 + a, y1 + b, z],
    [x1 - a, y1 - b, z],
    [x0 - a, y0 - b, z],
  ];
  const f = P(z + d / 2),
    k = P(z - d / 2);
  B.quad(mat, ...f, [0, 0, 1], color);
  B.quad(mat, ...k, [0, 0, -1], color);
  for (const [i, j, s] of [
    [0, 1, 1],
    [3, 2, -1],
  ])
    B.quad(mat, f[i], f[j], k[j], k[i], [a * s, b * s, 0], color);
}
/* ЦУМ on a steel frame above the parapet */
function roofSign(B, x, z) {
  const y = H + 1.1,
    h = 2.7,
    w = 0.42;
  const S = (a, b, c, d) => stroke(B, 'lamp', x + a, y + b, x + c, y + d, w, z, 0.25, RED);
  // Ц
  S(-3.6, 0.3, -3.6, h);
  S(-2.1, 0.3, -2.1, h);
  S(-3.81, 0.3, -1.6, 0.3);
  S(-1.75, -0.35, -1.75, 0.3);
  // У
  S(-0.9, h, 0.15, 1.05);
  S(1.05, h, -0.35, 0);
  // М
  S(2.0, 0.09, 2.0, h);
  S(4.1, 0.09, 4.1, h);
  S(2.0, h - 0.1, 3.05, 1.1);
  S(4.1, h - 0.1, 3.05, 1.1);
  for (const a of [-3.6, -1.2, 1.2, 3.8]) B.box('plain', x + a, H, z - 0.3, 0.12, y - H + 1.6, 0.12, '#3a3c3e');
  for (const b of [0.15, 1.5]) B.box('plain', x + 0.1, y + b, z - 0.3, 7.8, 0.1, 0.1, '#3a3c3e');
}

/* ---------- the Arbat front ---------- */
/* 3 m bays from (x0, z0) to (x1, z1), looking along n: the kinds of atlas() in no steady order, a doorway set back
   now and then */
const ORDER = '01130210310121031';
function bays(B, x0, z0, x1, z1, n) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    count = Math.round(l / 3),
    at = (t, back = 0) => [x0 + ((x1 - x0) * t) / count - n[0] * back, z0 + ((z1 - z0) * t) / count - n[2] * back];
  for (let i = 0; i < count; i++) {
    const kind = +ORDER[i % ORDER.length],
      back = kind === 3 ? 0.9 : 0,
      u = kind * 0.25;
    skin(B, 'tsumAtlas', ...at(i, back), ...at(i + 1, back), 0, 3.6, n, 1, 1 - 160 / 512, 1, '#fff', u, u + 0.25);
    if (!back) continue;
    const along = [(x1 - x0) / l, 0, (z1 - z0) / l];
    for (const [t, s] of [
      [i, 1],
      [i + 1, -1],
    ])
      plate(B, ...at(t), ...at(t, back), 0, 3.6, [along[0] * s, 0, along[2] * s], '#3b3732');
  }
  plate(B, x0, z0, x1, z1, -3, 0.02, n, '#55514c');
}
const shopfront = (B, x0, x1, z) => bays(B, x0, z, x1, z, [0, 0, 1]);
function canopy(B, x0, x1, z) {
  B.box('plain', (x0 + x1) / 2, 3.6, z + 1, x1 - x0, 0.45, 2.1, CANOPY);
  B.box('plain', (x0 + x1) / 2, 4.05, z + 0.12, x1 - x0, 0.95, 0.24, BEIGE);
  for (let x = x0 + 3; x < x1; x += 6) B.box('lamp', x, 3.55, z + 1.6, 0.7, 0.05, 0.25, '#fff');
}
/* grey louvres over teal tile */
function louvres(B, x0, x1) {
  plate(B, x0, 0, x1, 0, 4.9, 14.6, [0, 0, 1], TEAL);
  for (let x = x0 + 1.2; x < x1; x += 1.2) B.box('plain', x, 4.9, 0.02, 0.04, 9.7, 0.03, '#68898d');
  for (let y = 5.3; y < 14.4; y += 0.62) B.box('plain', (x0 + x1) / 2, y, 0.22, x1 - x0, 0.17, 0.3, '#8f8b84');
  for (const x of [x0 + 0.1, (x0 + x1) / 2, x1 - 0.1]) B.box('plain', x, 4.9, 0.3, 0.2, 9.7, 0.2, GREY);
}
/* a projecting frame */
function frame(B, x0, x1, y0, y1, d, t, color) {
  B.box('plain', (x0 + x1) / 2, y0, d / 2, x1 - x0, t, d, color);
  B.box('plain', (x0 + x1) / 2, y1 - t, d / 2, x1 - x0, t, d, color);
  for (const x of [x0 + t / 2, x1 - t / 2]) B.box('plain', x, y0 + t, d / 2, t, y1 - y0 - t * 2, d, color);
}
function parapet(B) {
  // blocks of white square tiles and of brown horizontal slats, by turns
  let x = -36,
    i = 0;
  for (const w of [9, 7, 11, 6, 10, 8.5, 12, 8, 7, 5.9]) {
    const m = x + w / 2,
      tile = i++ % 2 === 0;
    plate(B, x, 0.3, x + w, 0.3, 14.6, H, [0, 0, 1], tile ? WHITE : '#5d4532');
    plate(B, x, 0, x, 0.3, 14.6, H, [-1, 0, 0], GREY);
    plate(B, x + w, 0, x + w, 0.3, 14.6, H, [1, 0, 0], GREY);
    if (tile) {
      for (let y = 15.45; y < H - 0.3; y += 0.85) B.box('plain', m, y, 0.31, w, 0.05, 0.02, '#aaa69d');
      for (let u = x + 1.1; u < x + w - 0.4; u += 1.1) B.box('plain', u, 14.6, 0.31, 0.05, H - 14.6, 0.02, '#aaa69d');
    } else for (let y = 14.75; y < H - 0.15; y += 0.36) B.box('plain', m, y, 0.34, w, 0.22, 0.09, BROWN);
    x += w;
  }
  B.box('plain', 6.2, H, 0, 84.4, 0.2, 0.75, GREY);
  B.box('plain', 6.2, 14.45, 0.15, 84.4, 0.2, 0.45, GREY);
}
function arbatNew(B) {
  shopfront(B, -36, W, 0);
  canopy(B, -36, W, 0);
  // full-height dark glazing
  skin(B, 'tsumGlass', -36, 0, -17, 0, 5, 14.6, [0, 0, 1], 6, 0, 2.5);
  // the big screen in its raised grey frame
  plate(B, -17, 0, 7, 0, 4.9, 14.6, [0, 0, 1], '#8d8981');
  frame(B, -16, 6, 5.3, 14.3, 0.55, 0.6, '#77736c');
  skin(B, 'tsumAtlas', -15.4, 0.3, 5.4, 0.3, 5.9, 13.7, [0, 0, 1], 1, 1 - 390 / 512, 1 - 170 / 512, '#fff', 0, 1);
  louvres(B, 7, 18);
  // the dark open grid in a projecting grey box
  plate(B, 18, 0.05, 30, 0.05, 4.9, 14.6, [0, 0, 1], '#181b1e');
  frame(B, 18.2, 29.8, 5.4, 14.2, 1.1, 0.55, '#8a867e');
  for (let x = 19.9; x < 29; x += 1.55) B.box('plain', x, 5.9, 0.75, 0.13, 7.8, 0.13, '#45484a');
  for (let y = 7.1; y < 13.5; y += 1.55) B.box('plain', 24, y, 0.75, 10.6, 0.13, 0.13, '#45484a');
  louvres(B, 30, W);
  parapet(B);
}
/* 1969 to 2013: ribbon glazing over an overhang, a low blind fourth floor. Estimated */
function arbatOld(B, x0) {
  shopfront(B, x0, W, -1.2);
  B.quad('plain', [x0, GF, -1.2], [W, GF, -1.2], [W, GF, 0.2], [x0, GF, 0.2], [0, -1, 0], '#bcb4a4');
  plate(B, x0, -1.2, W, -1.2, 3.6, GF, [0, 0, 1], '#8d877b');
  plate(B, x0, -1.2, x0, 0, -3, GF, [1, 0, 0], '#8d877b');
  for (let x = x0 + 3; x < W; x += 6) B.box('plain', x, -0.2, -0.3, 0.45, GF + 0.2, 0.45, '#d8d2c2');
  skin(B, 'tsumGlass', x0, 0, W, 0, GF + 0.5, 14, [0, 0, 1], 6, 0, 2.5, '#dfe6e2');
  B.box('plain', (x0 + W) / 2, GF, 0.1, W - x0, 0.6, 0.3, '#d8d2c2');
  for (const y of [9.2, 14]) B.box('plain', (x0 + W) / 2, y - 0.15, 0.1, W - x0, 0.45, 0.35, '#d8d2c2');
  for (let x = x0; x <= W; x += 3) B.box('plain', x, GF + 0.5, 0.12, 0.18, 9.5, 0.25, '#cfc9ba');
  plate(B, x0, 0, W, 0, 14.3, H, [0, 0, 1], '#d3cab5');
  for (let x = x0 + 1.5; x < W - 1; x += 3) plate(B, x, 0.02, x + 1.6, 0.02, 15.3, 16.6, [0, 0, 1], '#2f373d');
  B.box('plain', (x0 + W) / 2, H - 0.3, 0.1, W - x0, 0.5, 0.6, '#e3ddcd');
}

/* ---------- the rest of the building ---------- */
function building(B) {
  const north = WING ? -60 : -62;
  // west front of 1961, along Abylai Khan, and its return onto the Arbat
  skin(B, 'tsumWest', -W, north, -W, 0, -0.02, H, [-1, 0, 0], 9, 0, 1);
  const end = NEW ? -36 : -23.4;
  skin(B, 'tsumWest', -W, 0, end, 0, -0.02, H, [0, 0, 1], 9, 0, 1, '#fff', 0, NEW ? 1.5 : 3);
  plate(B, -W, north, -W, 0, -3, 0, [-1, 0, 0], '#8f857a');
  plate(B, -W, 0, end, 0, -3, 0, [0, 0, 1], '#8f857a');
  B.box('plain', -W - 0.1, H - 0.35, north / 2, 0.8, 0.4, -north + 0.6, TRIM);
  B.box('plain', (-W + end) / 2, H - 0.35, 0.1, end + W + 0.4, 0.4, 0.8, TRIM);
  // two tall entrances in the west front
  for (const z of [-18, -40.5]) {
    B.box('plain', -W - 0.2, 0, z, 0.4, 7.4, 5.4, TRIM);
    B.box('plain', -W - 0.42, 0, z, 0.1, 6.8, 4.6, '#27313a');
    for (const a of [-2.3, -0.77, 0.77, 2.3]) B.box('plain', -W - 0.48, 0, z + a, 0.1, 6.8, 0.14, '#6b5a3c');
    for (const y of [3, 5]) B.box('plain', -W - 0.48, y, z, 0.1, 0.14, 4.6, '#6b5a3c');
    B.box('lamp', -W - 0.49, 0.3, z, 0.02, 2.5, 3.6, '#c9b78e');
    B.box('plain', -W - 0.9, 3.55, z, 1.4, 0.3, 6, CANOPY);
  }
  if (NEW) arbatNew(B);
  else arbatOld(B, end);
  if (NEW || YEAR < 1994) roofSign(B, 9, -0.6);

  // east: coloured panels over half-columns, a screen
  bays(B, EAST, -0.5, EAST, -61.3, [1, 0, 0]);
  const tone = NEW ? [WHITE, TEAL, WHITE, BROWN, WHITE, GREY] : ['#d3cab5', '#cfc6b0'];
  for (let i = 0; i < 12; i++) {
    const a = -0.5 - (i * 60.8) / 12,
      b = -0.5 - ((i + 1) * 60.8) / 12;
    plate(B, EAST, a, EAST, b, 3.6, 16.1, [1, 0, 0], tone[i % tone.length]);
    if (!NEW)
      for (const y of [6, 10.5]) plate(B, EAST + 0.03, a - 0.7, EAST + 0.03, b + 0.7, y, y + 2.4, [1, 0, 0], '#2f373d');
    B.cyl('plain', EAST, 0, a - 2.5, 0.42, 4.4, '#d9d3c4', 8);
  }
  B.box('plain', EAST + 0.1, 4.4, -30.9, 0.8, 0.6, 61, BEIGE);
  if (NEW) {
    B.box('plain', EAST + 0.15, 7, -25, 0.3, 7, 13, '#4a4d50');
    skin(
      B,
      'tsumAtlas',
      EAST + 0.32,
      -19,
      EAST + 0.32,
      -31,
      7.4,
      13.6,
      [1, 0, 0],
      1,
      1 - 390 / 512,
      1 - 170 / 512,
      '#fff',
      0,
      1,
    );
  }
  // the annex's Arbat end
  shopfront(B, W, EAST, -0.5);
  canopy(B, W, EAST, -0.5);
  plate(B, W, -0.5, EAST, -0.5, 3.6, 16.1, [0, 0, 1], NEW ? '#b9b5ac' : '#d3cab5');
  skin(B, 'tsumGlass', W + 1.5, -0.45, EAST - 1.5, -0.45, 5.6, 13.3, [0, 0, 1], 6, 0, 2);
  B.box('plain', (W + EAST) / 2, 16.1, -0.6, EAST - W + 0.2, 0.35, 0.5, GREY);
  plate(B, EAST, -61.3, W, -61.3, -3, 16.1, [0, 0, -1], '#b9b2a4');
  plate(B, W, 0, W, -0.5, -3, H, [1, 0, 0], GREY);
  // east wall above the annex, and behind it
  plate(B, W, 0, W, -61.3, 16.1, H, [1, 0, 0], '#b9b2a4');
  plate(B, W, -61.3, W, north, -3, H, [1, 0, 0], '#b9b2a4');

  // north end: the 1998 office wing in blue glass, or before it a plain back wall
  if (WING) {
    const y = 19;
    for (const [x0, z0, x1, z1, n] of [
      [-W, -D, W, -D, [0, 0, -1]],
      [-W, -D, -W, north, [-1, 0, 0]],
      [W, north, W, -D, [1, 0, 0]],
    ]) {
      plate(B, x0, z0, x1, z1, 0, y, n, '#a9c6ff', 'tint');
      plate(B, x0, z0, x1, z1, -3, 0, n, '#55606a');
      const l = Math.hypot(x1 - x0, z1 - z0),
        m = Math.round(l / 2.4),
        along = z0 === z1;
      for (let i = 0; i <= m; i++) {
        const x = x0 + ((x1 - x0) * i) / m + n[0] * 0.05,
          z = z0 + ((z1 - z0) * i) / m + n[2] * 0.05;
        B.box('plain', x, 0, z, 0.1, y, 0.1, '#9fb2c2');
      }
      for (let h = 3.8; h < y; h += 3.8)
        B.box(
          'plain',
          (x0 + x1) / 2 + n[0] * 0.05,
          h,
          (z0 + z1) / 2 + n[2] * 0.05,
          along ? l : 0.08,
          0.3,
          along ? 0.08 : l,
          '#c4d2dc',
        );
    }
    plate(B, W, north, -W, north, H - 0.1, y, [0, 0, 1], '#5d7894');
    plate(B, -W, -D, W, -D, y, y + 0.4, [0, 0, -1], '#c9d2d8');
    B.quad('plain', [-W, y, -D], [W, y, -D], [W, y, north], [-W, y, north], [0, 1, 0], '#6c6c6a');
  } else {
    plate(B, -W, north, W, north, -3, H, [0, 0, -1], '#bdb5a3');
  }
  // roofs: flat, behind the parapets
  const roof = (x0, z0, x1, z1, y) =>
    B.quad('plain', [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], '#77746e');
  roof(-W, north, W, 0, H - 0.6);
  roof(W, -61.3, EAST, -0.5, 16.1);
  // backs of the parapets
  plate(B, -W + 0.35, north, -W + 0.35, 0, H - 0.6, H, [1, 0, 0], '#a8a294');
  plate(B, -W, -0.35, W, -0.35, H - 0.6, H, [0, 0, -1], '#a8a294');
  plate(B, W - 0.35, north, W - 0.35, 0, H - 0.6, H, [-1, 0, 0], '#a8a294');
  // the cinema block in the old courtyard
  if (NEW) {
    B.box('plain', -5, H - 0.6, -35, 34, 6.6, 36, '#aaa59a', 'b');
    B.box('plain', -5, 23.8, -35, 34.6, 0.5, 36.6, GREY);
    for (let x = -20; x <= 10; x += 3) B.box('plain', x, H, -16.9, 1.5, 5.4, 0.1, x % 2 ? BROWN : '#8b867c');
  }
  // plant boxes and thin antennae
  for (const [x, z, a, b] of [
    [-34, -20, 5, 3],
    [29, -28, 7, 4],
    [35, -46, 4, 4],
    [-30, -48, 3, 6],
  ])
    B.box('plain', x, H - 0.6, z, a, 1.9, b, '#8f938f');
  for (const x of [-27, 33]) B.box('plain', x, H - 0.6, -8, 0.07, 5.5, 0.07, '#44484a');
}

/* ---------- the walking street ---------- */
/* lawn beds and the fountain strip of the map, which the paving leaves alone */
const HOLES = [
  [-36.3, -13.2, 12.9, 17.7],
  [-2.6, 7.2, 13.7, 17.1],
  [44.5, 59.1, 13.9, 17.4],
  [20.1, 49.3, 20.3, 23.5],
];
const PX0 = -48.4,
  PX1 = 63.4,
  PZ0 = 0.1,
  PZ1 = 34;
const BENCHES = [
  [-32, 12.3],
  [-25, 12.3],
  [-17.5, 12.3],
  [2.3, 13.1],
  [52, 13.2],
  [-30, 33],
  [-12, 33],
  [8, 33],
  [27, 33],
];
const BOWLS = [
  [-40, 19],
  [-22, 24],
  [-6, 19],
  [6, 24],
  [15, 19],
  [53, 24],
];
const LAMPS = [-42, -21, 0, 21, 42, 61].flatMap((x) => [
  [x, 9.5],
  [x + 6, 30],
]);
const holed = (x, z) => HOLES.some((h) => x > h[0] && x < h[1] && z > h[2] && z < h[3]);

/* a few large quads of the paver textures; cut about every 4 m to follow the ground */
function paving(B, ground) {
  const q = (mat, x0, z0, x1, z1, color) => {
    const y = (x, z) => ground(x, z) + 0.158,
      u = (v) => v / TILE;
    B.quad(mat, [x0, y(x0, z0), z0], [x1, y(x1, z0), z0], [x1, y(x1, z1), z1], [x0, y(x0, z1), z1], [0, 1, 0], color, [
      u(x0),
      u(z0),
      u(x1),
      u(z0),
      u(x1),
      u(z1),
      u(x0),
      u(z1),
    ]);
  };
  const cuts = (a, b, extra) => {
    const s = [...new Set([a, b, ...extra])].sort((m, n) => m - n),
      r = [];
    for (let i = 0; i < s.length - 1; i++) {
      const n = Math.ceil((s[i + 1] - s[i]) / 4);
      for (let k = 0; k < n; k++)
        r.push([s[i] + ((s[i + 1] - s[i]) * k) / n, s[i] + ((s[i + 1] - s[i]) * (k + 1)) / n]);
    }
    return r;
  };
  const xs = cuts(
      PX0,
      PX1,
      HOLES.flatMap((h) => [h[0], h[1]]),
    ),
    zs = cuts(PZ0, PZ1, [...HOLES.flatMap((h) => [h[2], h[3]]), 18.6, 19.1, 22.9, 23.4]);
  for (const [x0, x1] of xs)
    for (const [z0, z1] of zs) {
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2;
      if (holed(x, z)) continue;
      const band = z > 19.1 && z < 22.9,
        edge = !band && z > 18.6 && z < 23.4;
      q(band || edge ? 'tsumBand' : 'tsumMix', x0, z0, x1, z1, edge ? '#a4a4ac' : '#fff');
    }
}
/* a white post with two scrolled arms and a bell lamp on each */
function lantern(B, x, z, g) {
  B.cyl('plain', x, g, z, 0.2, 0.7, POST, 7, 0.13);
  B.cyl('plain', x, g + 0.7, z, 0.1, 5.1, POST, 6, 0.07);
  B.cyl('plain', x, g + 5.8, z, 0.12, 0.3, POST, 6, 0.02);
  for (const s of [-1, 1]) {
    const pts = [
      [0, 4.7],
      [0.28, 5.35],
      [0.66, 5.66],
      [1.0, 5.55],
      [1.08, 5.18],
    ];
    for (let i = 0; i < 4; i++)
      stroke(
        B,
        'plain',
        x + s * pts[i][0],
        g + pts[i][1],
        x + s * pts[i + 1][0],
        g + pts[i + 1][1],
        0.09,
        z,
        0.07,
        POST,
      );
    stroke(B, 'plain', x + s * 0.1, g + 5.35, x + s * 0.55, g + 5.3, 0.06, z, 0.05, POST);
    B.lathe(
      'plain',
      x + s * 1.08,
      z,
      [
        [0.34, g + 4.72],
        [0.24, g + 4.95],
        [0.13, g + 5.15],
        [0.04, g + 5.22],
      ],
      8,
      POST,
    );
    B.lathe(
      'lamp',
      x + s * 1.08,
      z,
      [
        [0, g + 4.5],
        [0.19, g + 4.57],
        [0.22, g + 4.74],
      ],
      8,
      '#fff6dc',
    );
  }
}
/* loose leaves in a bowl, with small red, yellow and violet flowers standing above them */
function flowers(B, x, z, g) {
  let n = (Math.round(x * 31 + z * 7) >>> 0) + 5;
  const r = () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
  B.cyl('plain', x, g + 0.72, z, 0.45, 0.07, '#3b3128', 9);
  const card = (cx, cy, cz, s, t, tip, color) => {
    const a = [Math.cos(t) * s, Math.sin(t) * s],
      b = [-a[1] * 0.55, a[0] * 0.55];
    B.quad(
      'plain',
      [cx - a[0], cy - tip, cz - a[1]],
      [cx + b[0], cy, cz + b[1]],
      [cx + a[0], cy + tip, cz + a[1]],
      [cx - b[0], cy, cz - b[1]],
      [0, 1, 0],
      color,
    );
  };
  for (let k = 0; k < 64; k++) {
    const a = r() * 6.283,
      d = Math.sqrt(r()) * 0.48;
    card(
      x + Math.cos(a) * d,
      g + 0.8 + r() * 0.17,
      z + Math.sin(a) * d,
      0.065 + r() * 0.045,
      a + r() - 0.5,
      r() * 0.05,
      ['#3f6130', '#517a38', '#35522a', '#68893f'][k % 4],
    );
  }
  for (let k = 0; k < 20; k++) {
    const a = r() * 6.283,
      d = Math.sqrt(r()) * 0.44,
      X = x + Math.cos(a) * d,
      Z = z + Math.sin(a) * d,
      y = g + 0.96 + r() * 0.14,
      c = ['#c92f36', '#e8c02c', '#7a4fb0', '#d0485a'][k % 4];
    B.box('plain', X, g + 0.82, Z, 0.012, y - g - 0.82, 0.012, '#4d6b35', 'b');
    for (const t of [0, 1.57]) card(X, y, Z, 0.035, a + t, 0.008, c);
  }
}
/* white peaked tent */
function tent(B, x, z, g) {
  for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) B.box('plain', x + a, g, z + b, 0.07, 2.3, 0.07, '#b9bcbe');
  const c = [
    [-1.65, 1.65],
    [1.65, 1.65],
    [1.65, -1.65],
    [-1.65, -1.65],
  ].map(([a, b]) => [x + a, g + 2.3, z + b]);
  for (let i = 0; i < 4; i++) {
    const a = c[i],
      b = c[(i + 1) % 4],
      top = [x, g + 3.6, z],
      n = [(a[0] + b[0]) / 2 - x, 1, (a[2] + b[2]) / 2 - z];
    B.quad('plain', a, b, top, top, n, '#f4f3ee');
    B.quad('plain', [a[0], g + 2.05, a[2]], [b[0], g + 2.05, b[2]], b, a, [n[0], 0, n[2]], '#eceae4');
  }
}
/* souvenir cart with a striped barrel roof and cart wheels */
function cart(B, x, z, g, a, b) {
  B.box('plain', x, g + 0.65, z, 2.9, 0.5, 1.4, WOOD);
  for (let k = -1.2; k <= 1.2; k += 0.4)
    B.box(
      'plain',
      x + k,
      g + 1.15,
      z,
      0.26,
      0.22,
      1.1,
      ['#b9523a', '#d8c27a', '#4f7a86', '#e4dccb'][Math.round(k * 2.5 + 3) % 4],
    );
  for (const s of [-1, 1])
    for (const t of [-1.35, 1.35]) B.box('plain', x + t, g + 1.1, z + s * 0.65, 0.07, 1.1, 0.07, '#4a3524');
  const arc = (i, u) => {
    const t = (i / 8) * Math.PI;
    return [x + u, g + 2.1 + Math.sin(t) * 0.75, z + Math.cos(t) * 0.95];
  };
  for (let i = 0; i < 8; i++)
    for (let k = 0; k < 8; k++) {
      const u = -1.55 + k * 0.3875,
        t = ((i + 0.5) / 8) * Math.PI;
      B.quad(
        'plain',
        arc(i, u),
        arc(i + 1, u),
        arc(i + 1, u + 0.3875),
        arc(i, u + 0.3875),
        [0, Math.sin(t), Math.cos(t)],
        k % 2 ? a : b,
      );
    }
  for (const s of [-1, 1]) {
    const Z = z + s * 0.8;
    for (let i = 0; i < 6; i++) {
      const t = (i * Math.PI) / 6;
      stroke(
        B,
        'plain',
        x - 0.95 - Math.cos(t) * 0.6,
        g + 0.62 - Math.sin(t) * 0.6,
        x - 0.95 + Math.cos(t) * 0.6,
        g + 0.62 + Math.sin(t) * 0.6,
        0.07,
        Z,
        0.07,
        '#6b4a2c',
      );
    }
    for (let i = 0; i < 12; i++) {
      const t = (i * Math.PI) / 6,
        u = ((i + 1) * Math.PI) / 6;
      stroke(
        B,
        'plain',
        x - 0.95 + Math.cos(t) * 0.6,
        g + 0.62 + Math.sin(t) * 0.6,
        x - 0.95 + Math.cos(u) * 0.6,
        g + 0.62 + Math.sin(u) * 0.6,
        0.1,
        Z,
        0.1,
        '#5a3c22',
      );
    }
    B.box('plain', x + 1.15, g, Z - s * 0.15, 0.1, 0.65, 0.1, '#4a3524');
  }
}
function umbrella(B, x, z, g) {
  B.box('plain', x, g, z, 0.06, 2.4, 0.06, '#b9bcbe');
  B.lathe(
    'plain',
    x,
    z,
    [
      [1.35, g + 2.1],
      [0.04, g + 2.65],
    ],
    8,
    '#e6dcc4',
  );
  B.cyl('plain', x, g + 0.72, z, 0.42, 0.05, '#4a4643', 8);
  B.box('plain', x, g, z, 0.1, 0.72, 0.1, '#4a4643');
  for (const s of [-1, 1]) {
    B.box('plain', x + s * 0.8, g + 0.4, z, 0.42, 0.07, 0.42, '#3b3835');
    B.box('plain', x + s * 1.0, g + 0.4, z, 0.06, 0.5, 0.42, '#3b3835');
    B.box('plain', x + s * 0.8, g, z, 0.3, 0.4, 0.3, '#2a2826');
  }
}
/* until 2017: painters' canvases set out in rows, and a round advertising pillar (photo of 2010) */
function oldStreet(B, ground) {
  for (const z of [17.8, 24.4])
    for (let x = -30; x < 14; x += 1.15) {
      if (x > -9 && x < -5) continue;
      const g = ground(x, z) + 0.14,
        h = 0.7 + ((Math.round(x * 13) + 400) % 5) * 0.08,
        s = z < 20 ? 1 : -1; // the pictures face the walkway between the rows
      const P = (u, v, o = 0) => [x + u, g + v, z + s * (0.3 - v * 0.4 + o)];
      B.quad('plain', P(-0.5, 0), P(0.5, 0), P(0.5, h), P(-0.5, h), [0, 0.4, s], '#a5782c');
      B.quad(
        'plain',
        P(-0.41, 0.09, 0.01),
        P(0.41, 0.09, 0.01),
        P(0.41, h * 0.55, 0.01),
        P(-0.41, h * 0.55, 0.01),
        [0, 0.4, s],
        ['#3f5a44', '#6d5a3c', '#38596a'][((Math.round(x * 7) % 3) + 3) % 3],
      );
      B.quad(
        'plain',
        P(-0.41, h * 0.55, 0.01),
        P(0.41, h * 0.55, 0.01),
        P(0.41, h - 0.09, 0.01),
        P(-0.41, h - 0.09, 0.01),
        [0, 0.4, s],
        '#9dc0da',
      );
      // the bare back of the canvas, its stretcher and a prop
      B.quad('plain', P(-0.5, 0, -0.03), P(0.5, 0, -0.03), P(0.5, h, -0.03), P(-0.5, h, -0.03), [0, 0, -s], '#7d6238');
      B.quad(
        'plain',
        P(-0.41, 0.09, -0.04),
        P(0.41, 0.09, -0.04),
        P(0.41, h - 0.09, -0.04),
        P(-0.41, h - 0.09, -0.04),
        [0, 0, -s],
        '#b8a988',
      );
      for (const n of [-s, s])
        B.quad(
          'plain',
          P(-0.03, h * 0.8, -0.04),
          P(0.03, h * 0.8, -0.04),
          P(0.03, 0, -0.75),
          P(-0.03, 0, -0.75),
          [0, 0.1, n],
          '#6b5232',
        );
    }
  const g = ground(16, 21) + 0.14;
  B.cyl('plain', 16, g, 21, 1.0, 0.3, '#55585a', 12);
  B.cyl('plain', 16, g + 0.3, 21, 0.85, 3.4, '#3f7a4c', 12);
  B.cyl('plain', 16, g + 3.7, 21, 1.1, 0.25, '#e4e2dc', 12);
  B.lathe(
    'plain',
    16,
    21,
    [
      [1.0, g + 3.95],
      [0.75, g + 4.45],
      [0.3, g + 4.75],
      [0, g + 5.2],
    ],
    12,
    '#5a6468',
  );
}
function street(B, ground) {
  if (!STREET) return oldStreet(B, ground);
  paving(B, ground);
  const at = (x, z) => ground(x, z) + 0.15;
  for (const [x, z] of LAMPS) lantern(B, x, z, at(x, z));
  for (const [x, z, h] of FIRS) fir(B, x, z, at(x, z), h);
  // long low benches of brown timber, without backs
  for (const [x, z] of BENCHES) {
    const g = at(x, z);
    B.box('plain', x, g, z, 5.4, 0.42, 0.8, '#3a2a1e');
    for (let u = -2.5; u <= 2.51; u += 0.5) B.box('plain', x + u, g + 0.04, z, 0.28, 0.38, 0.86, WOOD);
    B.box('plain', x, g + 0.42, z, 5.5, 0.08, 0.9, '#8d5c38');
  }
  // round white flower bowls
  for (const [x, z] of BOWLS) {
    const g = at(x, z);
    B.lathe(
      'plain',
      x,
      z,
      [
        [0.36, g],
        [0.62, g + 0.25],
        [0.62, g + 0.55],
        [0.47, g + 0.8],
        [0.4, g + 0.78],
      ],
      9,
      '#e3e0d8',
    );
    flowers(B, x, z, g);
  }
  for (const [x, a, b] of [
    [-30, '#5d4a78', '#cfc7d6'],
    [-21, '#4f4f86', '#d8d3c8'],
    [-10, '#2f5c8c', '#e8e4da'],
  ])
    cart(B, x, 9, at(x, 9), a, b);
  for (const [x, z] of [
    [13, 27],
    [25, 27],
    [38, 28],
  ])
    tent(B, x, z, at(x, z));
  for (const x of [-1, 3, 7, 11]) umbrella(B, x, 4.6, at(x, 4.6));
  // the street's name: a green board on both sides of an orange loop that narrows to its foot (photo of 2022)
  const x = 57,
    z = 26,
    g = at(x, z);
  for (let i = 0; i < 20; i++) {
    const p = (k, r, d) => {
        const t = (k / 20) * Math.PI * 2;
        return [x + Math.cos(t) * r, g + 2.5 + Math.sin(t) * r, z + d];
      },
      t = ((i + 0.5) / 20) * Math.PI * 2,
      n = [Math.cos(t), Math.sin(t), 0];
    for (const d of [-0.11, 0.11])
      B.quad('plain', p(i, 0.65, d), p(i + 1, 0.65, d), p(i + 1, 1, d), p(i, 1, d), [0, 0, d], '#e26a3c');
    B.quad('plain', p(i, 1, 0.11), p(i + 1, 1, 0.11), p(i + 1, 1, -0.11), p(i, 1, -0.11), n, '#e26a3c');
    B.quad(
      'plain',
      p(i, 0.65, 0.11),
      p(i + 1, 0.65, 0.11),
      p(i + 1, 0.65, -0.11),
      p(i, 0.65, -0.11),
      n.map((v) => -v),
      '#e26a3c',
    );
  }
  for (const s of [-1, 1]) stroke(B, 'plain', x + s * 0.74, g + 2.2, x + s * 0.13, g, 0.32, z, 0.2, '#e26a3c');
  B.box('plain', x, g + 1.35, z, 3.4, 1.25, 0.3, '#17685a');
  for (const s of [-1, 1]) {
    const Z = z + s * 0.12;
    skin(
      B,
      'tsumAtlas',
      x - 1.6 * s,
      Z + 0.045 * s,
      x + 1.6 * s,
      Z + 0.045 * s,
      g + 1.42,
      g + 2.52,
      [0, 0, s],
      1,
      2 / 512,
      112 / 512,
      '#fff',
      0,
      320 / 512,
    );
  }
}

/* the same paving along the rest of the walking street, to its east end (x 201). It is laid on the map's own paths and
   open ground, so lawns, fountains and roads keep their edges. In the frame of TsUM, `shift` metres west of the model */
const REST = { x0: PX1, x1: 338, z0: 1, z1: 41 };
/* what of polygon P lies where k * p[axis] <= k * v */
function clip(P, axis, k, v) {
  const r = [];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length],
      p = (a[axis] - v) * k,
      q = (b[axis] - v) * k;
    if (p <= 0) r.push(a);
    if (p < 0 !== q < 0 && p && q) {
      const t = p / (p - q);
      r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return r;
}
function restOfStreet(B, ground, out, shift) {
  const c = WORLD.city?.at(...out(0, 0));
  if (!c?.d) return;
  const [ox, oz] = out(0, 0),
    [ex, ez] = out(1, 0),
    k = ex - ox,
    s = oz - ez,
    inside = (X, Z) => [(X - ox) * k - (Z - oz) * s + shift, (X - ox) * s + (Z - oz) * k];
  const lay = (mat, P, color) => {
    for (let i = 1; i < P.length - 1; i += 2) {
      const q = [P[0], P[i], P[i + 1], P[i + 2] || P[i + 1]];
      B.quad(
        mat,
        ...q.map(([x, z]) => [x - shift, ground(x - shift, z) + 0.158, z]),
        [0, 1, 0],
        color,
        q.flatMap(([x, z]) => [x / TILE, z / TILE]),
      );
    }
  };
  for (const n of ['plaza', 'path', 'yard']) {
    const f = c.d.ground[n] || [];
    for (let i = 0; i < f.length; i += 6) {
      let P = [0, 2, 4].map((o) => inside(c.x + f[i + o] / 10, c.z + f[i + o + 1] / 10));
      for (const [axis, side, v] of [
        [0, -1, REST.x0],
        [0, 1, REST.x1],
        [1, -1, REST.z0],
        [1, 1, REST.z1],
      ])
        P = clip(P, axis, side, v);
      for (const [z0, z1, mat, color] of [
        [REST.z0, 18.6, 'tsumMix', '#fff'],
        [18.6, 19.1, 'tsumBand', '#a4a4ac'],
        [19.1, 22.9, 'tsumBand', '#fff'],
        [22.9, 23.4, 'tsumBand', '#a4a4ac'],
        [23.4, REST.z1, 'tsumMix', '#fff'],
      ]) {
        const Q = clip(clip(P, 1, -1, z0), 1, 1, z1);
        if (Q.length > 2) lay(mat, Q, color);
      }
    }
  }
}

/* the pavers and the fir boughs, made when a model first needs them */
function dressed(B) {
  const make = B.build;
  B.build = function (mats, parent, opt) {
    mats.tsumMix ||= like(mats.plain, (g, S) => pavers(g, S, true));
    mats.tsumBand ||= like(mats.plain, (g, S) => pavers(g, S, false));
    if (!mats.tsumFir) {
      const m = (mats.tsumFir = like(mats.plain, bough));
      m.alphaTest = 0.4;
      m.side = 2; // both sides
    }
    const meshes = make.call(this, mats, parent, opt);
    for (const q of meshes) if (q.material === mats.tsumMix || q.material === mats.tsumBand) q.castShadow = false;
    return meshes;
  };
}
function build(B, { ground, out }) {
  dressed(B);
  trees(B, out);
  building(B);
  street(B, ground);
  if (STREET) restOfStreet(B, ground, out, 0);
}
/* from far off: the block, the screen, the pale and brown parapet, the red letters */
function far(B, { out }) {
  trees(B, out);
  const north = WING ? -60 : -62;
  B.box('plain', 0, -3, north / 2, W * 2, H + 3, -north, NEW ? '#a9a498' : '#d3cab5', 'b');
  B.box('plain', (W + EAST) / 2, -3, -30.9, EAST - W, 19.1, 60.8, '#b9b5ac', 'b');
  if (WING) B.box('plain', 0, -3, (north - D) / 2, W * 2, 22, D + north, '#5d7894', 'b');
  B.box('plain', -W - 0.05, -0.2, north / 2, 0.1, H + 0.2, -north, CREAM);
  if (NEW) {
    B.box('plain', -5, H, -35, 34, 6.3, 36, '#aaa59a', 'b');
    for (const [x0, x1, y0, y1, c] of [
      [-W, -36, 0, H, CREAM],
      [-36, -17, 5, 14.6, '#3a4650'],
      [-15.4, 5.4, 5.9, 13.7, '#e9e7e4'],
      [7, 18, 5, 14.6, TEAL],
      [18, 30, 5, 14.6, '#23272a'],
      [30, W, 5, 14.6, TEAL],
      [-36, -27, 14.6, H, WHITE],
      [-27, -20, 14.6, H, BROWN],
      [-20, -9, 14.6, H, WHITE],
      [-9, -3, 14.6, H, BROWN],
      [-3, 7, 14.6, H, WHITE],
      [7, 15.5, 14.6, H, BROWN],
      [15.5, 27.5, 14.6, H, WHITE],
      [27.5, 35.5, 14.6, H, BROWN],
      [35.5, W, 14.6, H, WHITE],
      [-36, W, 0, 3.8, CANOPY],
    ])
      plate(B, x0, 0.05, x1, 0.05, y0, y1, [0, 0, 1], c);
  } else plate(B, -23.4, 0.05, W, 0.05, 5, 14, [0, 0, 1], '#3a4650');
  if (NEW || YEAR < 1994) roofSign(B, 9, -0.6);
}

const loop = (P) => P.map((p, i) => [...p, ...P[(i + 1) % P.length]]);
const box = (x, z, w, d) =>
  loop([
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ]);
const AT = { x: -136.55, z: -690.15, yaw: 0.1022 },
  ALONG = 200; // from TsUM to the frame of the street's eastern part, which lies in the next map chunk
const tsum = {
  id: 'tsum',
  ...AT,
  facades: { tsumWest: westSheet, tsumGlass: glassSheet, tsumAtlas: atlas, tsumSlab: slabSheet },
  skins: {
    w112931261: null,
    w1321757601: null,
    w50652678: { mat: 'tsumSlab', bay: 3.6, tile: 9.4, color: '#fff', far: '#c9bba6' },
  },
  walls: [
    ...loop([
      [-W, -D],
      [W, -D],
      [W, -61.3],
      [EAST, -61.3],
      [EAST, -0.5],
      [W, -0.1],
      [-W, -0.1],
    ]),
    ...TALL.map(([x, z]) => [x, z, x, z]),
    ...(STREET ? FIRS.map(([x, z]) => [x, z, x, z]) : []),
    ...(STREET
      ? [
          ...BENCHES.map(([x, z]) => [x - 2.4, z, x + 2.4, z]),
          ...BOWLS.flatMap(([x, z]) => box(x, z, 0.5, 0.5)),
          ...LAMPS.map(([x, z]) => [x, z, x, z]),
          ...[-30, -21, -10].map((x) => [x - 1.2, 9, x + 1.2, 9]),
          [55.8, 26, 58.8, 26],
        ]
      : [[16, 21, 16, 21]]),
  ],
  bare: STREET ? (x, z) => x > PX0 && x < PX1 && z > PZ0 && z < PZ1 && !holed(x, z) : undefined,
  build,
  far,
};
const arbatEast = {
  id: 'arbat-east',
  x: AT.x + ALONG * Math.cos(AT.yaw),
  z: AT.z - ALONG * Math.sin(AT.yaw),
  yaw: AT.yaw,
  from: 2017,
  build(B, { ground, out }) {
    dressed(B);
    restOfStreet(B, ground, out, ALONG);
  },
};
export default [tsum, arbatEast];
