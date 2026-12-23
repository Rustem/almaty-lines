/* Memorial of Glory and the Eternal Flame, Panfilov Park, opened 8 May 1975.
   Plan: OpenStreetMap (aisle, square, flame, monument) and reference/panfilov-park/photo1.jpg, whose camera was solved
   from the 22.6 m aisle: it stood on the Army House stairs, about 143 m from the plinth. That gives the plinth 7.4 x 1.9 m,
   the bronze 14.6 m wide and 9.8 m high, the granite merlons 10.2 m, a black platform 25 x 5.2 m, and side walls that turn
   outwards by 45 degrees near the square. Checked on photo2-4 and on other Wikimedia Commons views of the same place.
   The cameras of photo2 and photo4 were solved from plinth and merlons too: places and sizes of the figures come from them.
   The figures are plain massive bronzes with nobody's face, not copies of the sculptors' work. See docs/sights/panfilov-park.md.
   ESTIMATED: the back of the monument, how deep the figures stand (+-0.5 m), all light at night, the first word on the north wall, the steles in the
   alley (only their positions are known), the whole southern relief except the horse's head seen at the edge of photo1,
   how snow lies on the bronze, and the kind and place of each single tree (that they stand tall and close is photo1).
   Frame: origin at the monument, x north (right, for somebody who looks at it), z east towards the Army House. */
import * as THREE from 'three';
import { dress, glass, part as patch } from '../city.js';
import { H, KERB } from '../map.js';
import { W } from '../world.js';
const { PI, sin, cos, abs, min, max, hypot, sqrt, floor, exp, sign } = Math;

const YAW = 1.677,
  OX = 982.6,
  OZ = -352.3,
  PINK = '#9b6b5d',
  RIM = '#a2685a',
  BLACK = '#242424';

/* ---------- one painted sheet for everything: 1024 x 1024 units (half that for the game), name -> [x, y, w, h] ---------- */
const A = {
  ru0: [0, 0, 1024, 130],
  ru1: [0, 130, 1024, 130],
  kz0: [0, 260, 1024, 130],
  kz1: [0, 390, 1024, 130],
  plinth: [0, 520, 512, 128],
  y17: [512, 520, 256, 64],
  y41: [512, 584, 256, 64],
  grille: [772, 522, 124, 124],
  leaf: [900, 522, 56, 56],
  gold: [964, 522, 56, 56],
  fire: [900, 586, 56, 60],
  marigold: [964, 586, 56, 60],
  flags: [0, 652, 256, 256],
  brick: [256, 652, 256, 256],
  coat: [512, 652, 256, 256],
  bronze: [772, 652, 124, 124],
  slab: [900, 652, 120, 120],
  text: [772, 780, 124, 124],
  dark: [900, 780, 56, 56],
  bed: [0, 912, 512, 108],
  needles: [520, 914, 106, 106],
  leaves: [636, 914, 106, 106],
  cone: [752, 914, 106, 106],
  face: [866, 914, 106, 106],
};
// colour under the half scale set in sheet(), height straight on its own layer
const part = (g, c, v, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  patch(g.spare, c, v, x / 2, y / 2, w / 2, h / 2);
};
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const shade = (c, k) => {
  const n = parseInt(c.slice(1), 16);
  return `rgb(${[16, 8, 0].map((s) => min(255, max(0, Math.round(((n >> s) & 255) * k)))).join()})`;
};
/* polished red granite in courses; m = units per metre */
function granite(g, x, y, w, h, m) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const c = 0.46 * m;
  for (let j = 0; j * c < h; j++)
    for (let i = -1, s = 1.15 * m; i * s < w; i++) {
      const X = x + (i + (j % 2) * 0.5) * s,
        k = 0.93 + rnd() * 0.14;
      part(g, '#7c5347', 119, max(x, X), y + j * c, s, c);
      part(g, shade(PINK, k), 128, max(x, X + 0.8), y + j * c + 0.8, s - 0.8, c - 0.8);
    }
  for (let i = 0; i < w * h * 0.02; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(40,14,10,.16)' : 'rgba(255,206,190,.12)';
    g.fillRect(x + rnd() * w, y + rnd() * h, 1.4, 1.4);
  }
  g.restore();
}
/* square metal letters standing off the wall */
function letters(g, s, x, y, size, width, color = '#b89a5a', align = 'center') {
  g.font = `600 ${size}px "Golos Text",Arial,sans-serif`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  for (const [d, c] of [
    [size * 0.07, 'rgba(20,6,4,.65)'],
    [-size * 0.03, '#d8bd80'],
    [0, color],
  ]) {
    g.fillStyle = c;
    g.fillText(s, x + d, y + d, width);
  }
}
const PLINTH = [
  ['„ВЕЛИКА РОССИЯ, А ОТСТУПАТЬ НЕКУДА.', 256, 546, 25, 480],
  ['ПОЗАДИ МОСКВА!“', 256, 575, 25, 250],
  ['политрук В. Клочков', 420, 601, 11, 120],
];
function sheet(g, e) {
  seed = 28;
  g.scale(0.5, 0.5);
  e.scale(0.5, 0.5);
  g.spare = document.createElement('canvas').getContext('2d');
  // `glass` is the only way to the layer that says what reflects; slivers k wide in every column make a half polish
  const sheen = ([x, y, w, h], k) => {
    for (let i = 0; i < w / 2; i++) glass(g.spare, x / 2 + i + 0.5 - k / 2, y / 2, k, h / 2, '#000', 1);
  };
  const glow = (r, a, b) => {
    const q = e.createLinearGradient(0, r[1], 0, r[1] + r[3]);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    e.fillStyle = q;
    e.fillRect(...r);
  };
  g.fillStyle = PINK;
  g.fillRect(0, 0, 1024, 1024);
  sheen(A.slab, 0.06);
  sheen(A.dark, 0.06);
  // walls: 25 m of lettering on each side, in two halves
  for (const [r, half, a, b] of [
    [A.ru0, 0, 'ВЕЧНАЯ СЛАВА ПАВШИМ СМЕРТЬЮ ХРАБРЫХ', 'В БОРЬБЕ ЗА СВОБОДУ И НЕЗАВИСИМОСТЬ РОДИНЫ'],
    [A.ru1, 1, 'ВЕЧНАЯ СЛАВА ПАВШИМ СМЕРТЬЮ ХРАБРЫХ', 'В БОРЬБЕ ЗА СВОБОДУ И НЕЗАВИСИМОСТЬ РОДИНЫ'],
    [
      A.kz0,
      0,
      'ОТАНЫМЫЗДЫҢ БОСТАНДЫҒЫ МЕН ТӘУЕЛСІЗДІГІ ҮШІН ШАЙҚАСТА',
      'ЕРЛІКПЕН ҚАЗА БОЛҒАНДАРДЫҢ ДАҢҚЫ МӘҢГІ АРТА БЕРСІН!',
    ],
    [
      A.kz1,
      1,
      'ОТАНЫМЫЗДЫҢ БОСТАНДЫҒЫ МЕН ТӘУЕЛСІЗДІГІ ҮШІН ШАЙҚАСТА',
      'ЕРЛІКПЕН ҚАЗА БОЛҒАНДАРДЫҢ ДАҢҚЫ МӘҢГІ АРТА БЕРСІН!',
    ],
  ]) {
    granite(g, ...r, 82);
    g.save();
    g.beginPath();
    g.rect(...r);
    g.clip();
    letters(g, a, 990 - half * 1024, r[1] + 34, 46, 1840);
    letters(g, b, 1050 - half * 1024, r[1] + 95, 46, 1900);
    g.restore();
  }
  granite(g, ...A.plinth, 69);
  for (const l of PLINTH) letters(g, ...l);
  for (const [r, s] of [
    [A.y17, '1917-1920'],
    [A.y41, '1941-1945'],
  ]) {
    granite(g, ...r, 57);
    g.lineJoin = 'miter';
    g.font = '700 58px "Golos Text",Arial,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const [w, c, d] of [
      [7, 'rgba(24,8,6,.7)', 3],
      [6, '#6b5636', 0],
      [2, '#cdb077', -1],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.strokeText(s, r[0] + 128 + d, r[1] + 35 + d, 236);
    }
    g.fillStyle = '#8d7446';
    g.fillText(s, r[0] + 128, r[1] + 35, 236);
  }
  // irregular flagstones, five metres, seamless
  {
    const [x, y, w] = A.flags,
      P = [];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++)
        P.push([(i + 0.1 + rnd() * 0.8) / 6, (j + 0.1 + rnd() * 0.8) / 6, 0.86 + rnd() * 0.24]);
    // each stone: its square cut back by the middle lines to its neighbours
    part(g, '#77736e', 128, x, y, w, w);
    g.save();
    g.beginPath();
    g.rect(x, y, w, w);
    g.clip();
    const near = P.flatMap(([a, b, t]) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [a + i, b + j, t])));
    for (const [a, b, t] of near) {
      if (a < -0.2 || a > 1.2 || b < -0.2 || b > 1.2) continue;
      let c = [
        [a - 0.4, b - 0.4],
        [a + 0.4, b - 0.4],
        [a + 0.4, b + 0.4],
        [a - 0.4, b + 0.4],
      ];
      for (const [p, q] of near) {
        const dx = p - a,
          dy = q - b,
          l = hypot(dx, dy);
        if (l < 1e-6 || l > 0.8) continue;
        const d = ([X, Y]) => ((X - a) * dx + (Y - b) * dy) / l - l / 2 + 0.0055;
        c = c.flatMap((v, i) => {
          const n = c[(i + 1) % c.length],
            e = d(v),
            h = d(n),
            m = e / (e - h);
          return [...(e <= 0 ? [v] : []), ...(e * h < 0 ? [[v[0] + (n[0] - v[0]) * m, v[1] + (n[1] - v[1]) * m]] : [])];
        });
      }
      g.fillStyle = shade('#a5a19c', t);
      g.beginPath();
      for (const [X, Y] of c) g.lineTo(x + X * w, y + Y * w);
      g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(60,56,52,.1)' : 'rgba(255,252,245,.1)';
      g.fillRect(x + rnd() * w, y + rnd() * w, 2 + rnd() * 4, 2 + rnd() * 3);
    }
    g.restore();
    // small pink pavers of the square, two shades in broad stripes
    const [X, Y] = A.brick;
    part(g, '#a08a82', 120, X, Y, w, w);
    for (let j = 0; j < 32; j++)
      for (let i = 0; i < 16; i++) {
        const c = shade('#c6a9a0', 0.92 + rnd() * 0.13),
          q = X + i * 16;
        if (j % 2 === 0) part(g, c, 128, q + 0.5, Y + j * 8 + 0.5, 15, 7);
        else if (i < 15) part(g, c, 128, q + 8.5, Y + j * 8 + 0.5, 15, 7);
        else for (const p of [X, X + 248.5]) part(g, c, 128, p, Y + j * 8 + 0.5, 7.5, 7);
      }
  }
  granite(g, ...A.coat, 61);
  // hammered copper sheet
  {
    const [x, y, w, h] = A.bronze;
    // almost plain: dents and shine are made in settle(), where they cannot stretch
    part(g, '#3b332e', 128, x, y, w, h);
    part(g, BLACK, 128, ...A.slab);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(128,126,122,.15)' : 'rgba(0,0,0,.3)';
      g.fillRect(A.slab[0] + rnd() * 118, A.slab[1] + rnd() * 118, 1.6, 1.6);
    }
    for (const k of [0, 60]) {
      part(g, '#08080a', 100, A.slab[0] + k, A.slab[1], 1, 120);
      part(g, '#08080a', 100, A.slab[0], A.slab[1] + k, 120, 1);
    }
    part(g, '#1d1d1d', 128, ...A.dark);
    granite(g, ...A.text, 60);
    g.fillStyle = 'rgba(40,16,12,.55)';
    for (let j = 0; j < 14; j++)
      for (let i = 0; i < 10; i++)
        if (j !== 6 && rnd() > 0.16) g.fillRect(A.text[0] + 22 + i * 7.6, A.text[1] + 14 + j * 6.6, 4 + rnd() * 3, 1.8);
  }
  // cast grille round the flame
  {
    const [x, y, w] = A.grille;
    part(g, '#0d0d0f', 90, x, y, w, w);
    g.save();
    g.beginPath();
    g.rect(x, y, w, w);
    g.clip();
    g.strokeStyle = '#4c4a48';
    g.lineWidth = 2.6;
    for (let i = 0; i < 8; i++)
      for (let k = -1; k < 9; k++) {
        const X = x + i * 15,
          Y = y + k * 15;
        g.beginPath();
        g.moveTo(X, Y + (i % 2 ? 0 : 12));
        g.lineTo(X + 15, Y + (i % 2 ? 12 : 0));
        g.moveTo(X, Y);
        g.lineTo(X, Y + 15);
        g.stroke();
      }
    g.lineWidth = 9;
    g.strokeRect(x, y, w, w);
    g.restore();
  }
  for (const [r, c] of [
    [A.leaf, '#806d57'],
    [A.gold, '#a57c45'],
  ]) {
    part(g, c, 128, ...r);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(50,34,20,.16)' : 'rgba(255,232,190,.14)';
      g.fillRect(r[0] + rnd() * 50, r[1] + rnd() * 50, 6, 3);
    }
  }
  part(g, '#ffb03a', 128, ...A.fire);
  // a bed of flowers: white in front (low), red behind, leaves between
  {
    const [x, y, w, h] = A.bed;
    part(g, '#33502a', 128, x, y, w, h);
    for (let i = 0; i < 1500; i++) {
      const t = rnd(),
        c = t > 0.84 ? ['#ecebe4', '#dadccf', '#f6f4ee'] : ['#b8261f', '#cf3327', '#8d1c18'],
        s = 3 + rnd() * 4;
      if (rnd() < 0.16) part(g, i % 2 ? '#446a34' : '#25401f', 118, x + rnd() * (w - 8), y + t * (h - 8), s, s);
      else part(g, c[i % 3], 150, x + rnd() * (w - 8), y + t * (h - 8), s, s * 0.8);
    }
  }
  {
    const [x, y, w, h] = A.marigold;
    part(g, '#3c5a2b', 128, x, y, w, h);
    for (let i = 0; i < 330; i++) {
      const s = 2.5 + rnd() * 3;
      part(
        g,
        i % 4 ? ['#e2b32a', '#f0c63c', '#c98f1c'][i % 3] : '#54773a',
        140,
        x + rnd() * (w - s),
        y + rnd() * (h - s),
        s,
        s,
      );
    }
  }
  // two sprays for the tall trees, on nothing: needles and leaves
  g.clearRect(514, 910, 510, 114);
  for (const [[x, y, w], needle] of [
    [A.needles, true],
    [A.leaves, false],
  ])
    for (let i = 0; i < (needle ? 620 : 420); i++) {
      const a = rnd() * 2 * PI,
        // boughs like the spokes of a wheel, so that the edge is ragged
        k = needle ? Math.round(a / 0.785) * 0.785 + (rnd() - 0.5) * 0.5 : a,
        r = sqrt(rnd()) * (0.36 + 0.13 * sin(k * 5 + 1)) * w,
        v = 95 + (i / 620) * 100 + rnd() * 40;
      g.save();
      g.translate(x + w / 2 + cos(k) * r, y + w / 2 + sin(k) * r);
      g.rotate(needle ? k + (rnd() < 0.5 ? 0.6 : -0.6) : rnd() * 6.28);
      g.fillStyle = `rgb(${v | 0},${v | 0},${(v * 0.92) | 0})`;
      g.beginPath();
      g.ellipse(0, 0, needle ? 6 : 4.2, needle ? 0.95 : 2.3, 0, 0, 6.29);
      g.fill();
      g.restore();
    }
  // a whole conifer from the side, dark: the heart of the crown behind the sprays, closed to a point
  {
    const [x, y, w, h] = A.cone;
    for (let j = 0; j < 15; j++) {
      const t = j / 14,
        r = 7 + 43 * t ** 0.9,
        v = 128 + rnd() * 50;
      g.fillStyle = `rgb(${v | 0},${v | 0},${(v * 0.92) | 0})`;
      g.beginPath();
      g.moveTo(x + w / 2, y + 1 + (h - 22) * t * 0.93);
      for (const s of [1, -1]) {
        const k = r * (0.82 + rnd() * 0.18);
        if (s > 0) g.lineTo(x + w / 2 + k, y + 9 + (h - 14) * t + rnd() * 3);
        g.lineTo(x + w / 2 + s * r * 0.45, y + 6 + (h - 14) * t);
        if (s < 0) g.lineTo(x + w / 2 - k, y + 9 + (h - 14) * t + rnd() * 3);
      }
      g.fill();
    }
  }
  paintFace(g);
  // night, estimated: the granite glows evenly, the plinth is lit, the years are lit letters; the bronze: settle()
  glow(A.plinth, '#54301f', '#331b12');
  for (const [s, x, y, size, w] of PLINTH) letters(e, s, x, y, size, w, '#b98c48');
  for (const r of [A.ru0, A.ru1, A.kz0, A.kz1, A.coat, A.text, A.y17, A.y41]) glow(r, '#1a0e0a', '#1a0e0a');
  e.font = '700 58px "Golos Text",Arial,sans-serif';
  e.textAlign = 'center';
  e.textBaseline = 'middle';
  e.lineWidth = 5;
  e.strokeStyle = e.fillStyle = '#6a4d26';
  for (const [r, s] of [
    [A.y17, '1917-1920'],
    [A.y41, '1941-1945'],
  ]) {
    e.strokeText(s, r[0] + 128, r[1] + 35, 236);
    e.fillText(s, r[0] + 128, r[1] + 35, 236);
  }
  glow(A.leaf, '#3a2a18', '#3a2a18');
  glow(A.gold, '#7a4e1e', '#7a4e1e');
  glow(A.fire, '#ffa638', '#ff6a14');
}
/* what a chaser would sharpen last, seen straight from the front: lids, the edges of the nose, a closed mouth. It keeps the
   two eyes apart and the face readable in shade; x -0.85 to 0.85 and y -1.15 to 0.75 of a head, see skull() */
function paintFace(g) {
  const [x, y, w, h] = A.face,
    X = (v) => x + ((v + 0.85) / 1.7) * w,
    Y = (v) => y + h - ((v + 1.15) / 1.9) * h,
    k = w / 1.7;
  part(g, '#3b332e', 128, x, y, w, h);
  const blot = (cx, cy, rx, ry, c) => {
      g.save();
      g.translate(X(cx), Y(cy));
      g.scale(rx * k, ry * k);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      q.addColorStop(0, `rgba(${c})`);
      q.addColorStop(1, `rgba(${c.replace(/[^,]+$/, '0')})`);
      g.fillStyle = q;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    },
    line = (c, width, ...p) => {
      g.strokeStyle = c;
      g.lineWidth = width * k;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      p.forEach(([a, b], i) => (i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))));
      g.stroke();
    },
    LIGHT = '112,99,88',
    DARK = '10,8,7';
  // calm and evenly dark: soft shade under the brow, beside the nose, under the lip; hardly any light and no hard lines
  blot(0, -0.86, 0.36, 0.2, LIGHT + ',.22');
  blot(0, 0.1, 0.14, 0.3, LIGHT + ',.2');
  for (const s of [-1, 1]) {
    blot(s * 0.5, -0.14, 0.26, 0.18, LIGHT + ',.2');
    blot(s * 0.36, 0.16, 0.3, 0.17, DARK + ',.62');
    blot(s * 0.17, -0.02, 0.09, 0.24, DARK + ',.3');
    // lids half shut over a dark slit
    line('rgba(84,74,66,.45)', 0.07, [s * 0.24, 0.1], [s * 0.36, 0.115], [s * 0.48, 0.09]);
    line('rgba(10,8,7,.75)', 0.045, [s * 0.22, 0.045], [s * 0.36, 0.05], [s * 0.5, 0.03]);
  }
  blot(0, -0.235, 0.2, 0.05, DARK + ',.5');
  line('rgba(10,8,7,.7)', 0.045, [-0.19, -0.585], [0, -0.54], [0.19, -0.585]);
  blot(0, -0.68, 0.24, 0.06, DARK + ',.4');
}
const M = 'memorial',
  uvOf = ([x, y, w, h], p = 1) => [
    (x + p) / 1024,
    1 - (y + h - p) / 1024,
    (x + w - p) / 1024,
    1 - (y + h - p) / 1024,
    (x + w - p) / 1024,
    1 - (y + p) / 1024,
    (x + p) / 1024,
    1 - (y + p) / 1024,
  ],
  at = ([x, y, w, h], u, v) => [(x + 1.5 + u * (w - 3)) / 1024, 1 - (y + h - 1.5 - v * (h - 3)) / 1024],
  // there and back again, so that a pattern can run on inside its own patch of the sheet
  fold = (t) => {
    t = t - 2 * floor(t / 2);
    return t > 1 ? 2 - t : t;
  };

/* ---------- the material of the sheet, finished once the game has made it ----------
   It is this file's own, so what the shared weathering cannot know is added here: which part of the sheet takes snow and
   how much, and for the bronze dents, a dull shine from sun and sky, and floodlights from below at night. */
const LEAF = 'memorialLeaf',
  inside = ([x, y, w, h]) => `(sh.x>${x}.&&sh.x<${x + w}.&&sh.y>${y}.&&sh.y<${y + h}.)`,
  after = (s, k, code) => (s.fragmentShader = s.fragmentShader.replace(k, k + '\n' + code)),
  before = (s, k, code) => (s.fragmentShader = s.fragmentShader.replace(k, code + '\n' + k)),
  extend = (m, key, f) => {
    const base = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => (base(s, r), f(s));
    m.customProgramCacheKey = () => key;
    m.needsUpdate = true;
  };
function settle() {
  const mats = W.city?.mats,
    m = mats?.[M];
  if (!m || mats[LEAF]) return;
  extend(dress(m, 'wall', 1), 'panfilov-sheet', (s) => {
    after(
      s,
      '#include <map_fragment>',
      `vec2 sh=vec2(vMapUv.x,1.-vMapUv.y)*1024.;bool fc=${inside(A.face)},cu=fc||${inside(A.bronze)};
vec3 fa=abs(cross(dFdx(vW),dFdy(vW)));int ax=fa.y>max(fa.x,fa.z)?1:(fa.x>fa.z?0:2);
vec2 hp=ax==1?vW.xz:(ax==0?vW.zy:vW.xy);float sn=smoothstep(.35,.75,vUp),nA=texture2D(uN,hp*.31).r;
if(cu)sn=smoothstep(.72,.95,vUp)*smoothstep(.42,.6,nA)*.85;
else if(${inside(A.bed)})sn=1.;
else if(${inside(A.grille)}||${inside(A.leaf)}||${inside(A.gold)}||${inside(A.fire)})sn=0.;
else if(${inside(A.flags)}||${inside(A.brick)}||${inside(A.slab)})sn*=.55+.45*smoothstep(.3,.6,nA);`,
    );
    s.fragmentShader = s.fragmentShader.replace('smoothstep(.35,.75,vUp)*uSnow', 'sn*uSnow');
    after(
      s,
      '#include <normal_fragment_maps>',
      `if(cu){float hard=fc?.05:clamp(((sh.x-${A.bronze[0]}.)/${A.bronze[2]}.-.12)/.7,0.,1.);
vec3 t1=ax==0?vec3(0.,0.,1.):vec3(1.,0.,0.),t2=ax==1?vec3(0.,0.,1.):vec3(0.,1.,0.);
#define DENT(p) texture2D(uN,p).r
float n0=DENT(hp*1.15);
// long sharp folds from the wings down to the feet, the same over figures and mass
float lx=abs(dot(vW.xz-vec2(${OX},${OZ}),vec2(${cos(YAW).toFixed(4)},-${sin(YAW).toFixed(4)}))),fa_=vW.y*4.2-lx*3.1+1.5*sin(lx*.9+vW.y*.7)+1.2*sin(vW.y*1.7+lx*2.1+vW.x*.8),
fh=(sqrt(pow(sin(fa_),2.)+.04)+.3*sqrt(pow(sin(vW.y*3.1+lx*2.3+1.7*sin(fa_*.5+lx)+vW.z*.7),2.)+.05))*.04*hard;
vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float de=dot(dx,r1);
normal=normalize(abs(de)*normal-sign(de)*(dFdx(fh)*r1+dFdy(fh)*r2));
vec2 g=vec2(DENT(hp*1.15+vec2(.022,0.))-n0,DENT(hp*1.15+vec2(0.,.022))-n0)*(.2+hard*1.3)*1.7;
normal=normalize(normal-(viewMatrix*vec4(t1*g.x+t2*g.y,0.)).xyz/(1.+length(vViewPosition)*.03));}`,
    );
    const [fx, fz] = world(0, 72);
    after(
      s,
      '#include <emissivemap_fragment>',
      `if(cu){vec3 fl=normalize(vec3(normalize(vec2(${fx.toFixed(1)},${fz.toFixed(1)})-vW.xz)*.8,-.7).xzy);
float fw=max(dot(normal,(viewMatrix*vec4(fl,0.)).xyz),0.);
// dark metal: only what is turned down to the lamps glows, and nothing in the hollows
totalEmissiveRadiance=emissive*vec3(.17,.092,.042)*vColor.g*vColor.g*(fc?clamp(sampledDiffuseColor.g/.033,.4,1.3):1.)*(.035+.6*pow(fw,3.)*mix(1.,.3,smoothstep(2.,10.,vW.y)));}`,
    );
    before(
      s,
      '#include <opaque_fragment>',
      `#if NUM_DIR_LIGHTS>0&&NUM_HEMI_LIGHTS>0
if(cu){vec3 ve=normalize(vViewPosition),up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
float on_=smoothstep(.0,.2,reflectedLight.directDiffuse.g/(diffuseColor.g*directionalLights[0].color.g*.318+1e-4));
// faces are duller than the cloth, or every ridge glints
float dry=(1.-sn*uSnow)*(fc?.45*clamp(sampledDiffuseColor.g/.033,.1,1.1):1.)*min(1.,vColor.g);
outgoingLight+=dry*(directionalLights[0].color*on_*pow(max(dot(normal,normalize(ve+directionalLights[0].direction)),0.),22.)*.1
+hemisphereLights[0].skyColor*pow(max(dot(reflect(-ve,normal),up)*.5+.5,0.),5.)*.085);}
#endif`,
    );
  });
  const l = new THREE.MeshLambertMaterial({ map: m.map, alphaTest: 0.35, side: THREE.DoubleSide, vertexColors: true });
  extend(dress(l, 'plain', 0.2), 'panfilov-leaf', (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      'smoothstep(.35,.75,vUp)*uSnow',
      '(.4+.6*smoothstep(.35,.75,vUp))*uSnow',
    );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      // a card seen from its edge is only a stray line
      'if(abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition)))<.2)discard;float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    );
  });
  mats[LEAF] = l;
}

/* ---------- a small sculptor's kit: every piece is a grid of points P[row][col] ---------- */
const nz = (() => {
  const h = (x, y, z) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y, z = 0) => {
    const X = floor(x),
      Y = floor(y),
      Z = floor(z),
      s = (t) => t * t * (3 - 2 * t),
      u = s(x - X),
      v = s(y - Y),
      w = s(z - Z),
      m = (a, b, t) => a + (b - a) * t,
      f = (k) => m(m(h(X, Y, k), h(X + 1, Y, k), u), m(h(X, Y + 1, k), h(X + 1, Y + 1, k), u), v);
    return m(f(Z), f(Z + 1), w) * 2 - 1;
  };
})();
/* smooth grid with shared points; `out` a point inside the piece, tint(i, j) a grey */
function skin(B, P, out, tint, region = A.bronze, scale = 0.4) {
  const [X, Z, k, s] = B.tf,
    b = B.buf(M, X, Z),
    o = b.p.length / 3,
    R = P.length,
    C = P[0].length,
    N = [];
  let turn = 0;
  for (let i = 0; i < R; i++)
    for (let j = 0; j < C; j++) {
      const loop = hypot(...[0, 1, 2].map((q) => P[i][0][q] - P[i][C - 1][q])) < 1e-6,
        a = P[max(0, i - 1)][j],
        c = P[min(R - 1, i + 1)][j],
        d = P[i][j ? j - 1 : loop ? C - 2 : 0],
        e = P[i][j < C - 1 ? j + 1 : loop ? 1 : C - 1],
        u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        v = [e[0] - d[0], e[1] - d[1], e[2] - d[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const l = hypot(...n);
      n = l > 1e-9 ? n.map((q) => q / l) : null;
      N.push(n);
      if (n) turn += n[0] * (P[i][j][0] - out[0]) + n[1] * (P[i][j][1] - out[1]) + n[2] * (P[i][j][2] - out[2]);
    }
  const f = turn < 0 ? -1 : 1;
  for (let i = 0; i < R; i++)
    for (let j = 0; j < C; j++) {
      const p = P[i][j],
        q = N[i * C + j] || [0, f * (p[1] > out[1] ? 1 : -1), 0],
        n = [q[0] * f, q[1] * f, q[2] * f],
        t = tint ? tint(i, j, p) : 1;
      b.p.push(X + p[0] * k + p[2] * s, p[1], Z - p[0] * s + p[2] * k);
      b.n.push(n[0] * k + n[2] * s, n[1], n[2] * k - n[0] * s);
      b.c.push(t, t, t);
      // the flowers are a long strip of the sheet, laid on from above
      const [u, v] =
        region === A.bed ? [p[0] * 0.27, p[2] * 1.3] : [(p[0] + p[2] * 0.7) * scale, (p[1] + p[2] * 0.4) * scale];
      // on bronze the sheet is plain, and u says how sharply it is folded: see settle()
      b.u.push(...(region === A.bronze ? at(region, 0.12 + scale * 0.7, 0.5) : at(region, fold(u), fold(v))));
    }
  for (let i = 0; i < R - 1; i++)
    for (let j = 0; j < C - 1; j++) {
      const a = o + i * C + j,
        c = a + C;
      f > 0 ? b.i.push(a, c, c + 1, a, c + 1, a + 1) : b.i.push(a, c + 1, c, a, a + 1, c + 1);
    }
}
/* a limb or a fold of cloth: points [x, y, z, radius, radius in depth], with creases */
function limb(B, pts, seg = 8, crease = 0.06, tint = 1) {
  seg = min(seg, 9);
  const P = [],
    L = [];
  // two rings to a joint, so that sleeves bend instead of breaking; not worth it on fingers
  const fine = max(...pts.map((p) => p[3])) > 0.45;
  for (let i = 0; i < pts.length; i++) {
    L.push(pts[i]);
    if (fine && i < pts.length - 1) L.push(pts[i].map((v, k) => (v + (pts[i + 1][k] ?? v)) / 2));
  }
  L.forEach((p, i) => {
    const a = L[max(0, i - 1)],
      b = L[min(L.length - 1, i + 1)];
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hypot(...d) || 1;
    d = d.map((v) => v / l);
    // side: across the limb, seen from the front; dep: towards the viewer
    let u = [d[1], -d[0], 0];
    l = hypot(...u);
    u = l < 0.2 ? [1, 0, 0] : u.map((v) => v / l);
    const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]],
      row = [];
    for (let j = 0; j <= seg; j++) {
      const t = ((j % seg) / seg) * 2 * PI,
        r = 1 + crease * 2.6 * nz(p[0] * 1.9 + cos(t), p[1] * 1.9 + sin(t), p[2] * 1.9),
        c = cos(t) * p[3] * r,
        s = sin(t) * (p[4] ?? p[3]) * r;
      row.push([0, 1, 2].map((k) => p[k] + u[k] * c + w[k] * s));
    }
    P.push(row);
  });
  // close both ends
  for (const [i, f] of [
    [0, 'unshift'],
    [P.length - 1, 'push'],
  ]) {
    const c = L[i === 0 ? 0 : L.length - 1];
    P[f](P[i === 0 ? 0 : P.length - 1].map(() => [c[0], c[1], c[2]]));
  }
  const mid = L[floor(L.length / 2)];
  skin(B, P, mid, () => tint);
}
/* a turned frame: yaw to the viewer's right, pitch up, roll clockwise */
const pose = (p, s, yaw = 0, pitch = 0, roll = 0) => {
  const [a, b, c] = [cos(yaw), cos(pitch), cos(roll)],
    [d, e, f] = [sin(yaw), sin(pitch), sin(roll)];
  return ([x, y, z]) => {
    [x, y] = [x * c + y * f, y * c - x * f];
    [y, z] = [y * b + z * e, z * b - y * e];
    [x, z] = [x * a + z * d, z * a - x * d];
    return [p[0] + x * s, p[1] + y * s, p[2] + z * s];
  };
};
/* a fist round something, or an open hand */
function hand(B, T, open = false) {
  if (open) {
    limb(
      B,
      [
        [0, -0.3, 0, 0.3, 0.2],
        [0, 0.5, 0, 0.42, 0.17],
      ].map((p) => [...T(p), p[3] * T.s, p[4] * T.s]),
      8,
      0.02,
    );
    for (let i = 0; i < 4; i++) {
      const x = -0.32 + i * 0.21;
      limb(
        B,
        [
          [x, 0.5, 0, 0.14],
          [x * 1.2, 0.92, 0.12, 0.13],
          [x * 1.35, 1.22 - abs(i - 1.4) * 0.1, 0.36, 0.1],
        ].map((p) => [...T(p), p[3] * T.s]),
        5,
        0,
      );
    }
    limb(
      B,
      [
        [-0.36, 0, 0.05, 0.13],
        [-0.66, 0.42, 0.18, 0.11],
        [-0.7, 0.8, 0.26, 0.07],
      ].map((p) => [...T(p), p[3] * T.s]),
      5,
      0,
    );
    return;
  }
  limb(
    B,
    [
      [0, -0.42, 0, 0.36, 0.3],
      [0, 0.42, 0, 0.34, 0.3],
    ].map((p) => [...T(p), p[3] * T.s, p[4] * T.s]),
    8,
    0.02,
    0.9,
  );
  for (let i = 0; i < 4; i++)
    limb(
      B,
      [
        [-0.38, -0.36 + i * 0.25, 0.14, 0.13],
        [0, -0.36 + i * 0.25, 0.36, 0.14],
        [0.36, -0.36 + i * 0.25, 0.1, 0.12],
      ].map((p) => [...T(p), p[3] * T.s]),
      5,
      0,
    );
}
/* a plain round shaft with flat ends, rows of points [x, y, z, radius] */
function can(B, pts, seg = 9) {
  const n = pts.length,
    [a, b] = [pts[0], pts[n - 1]];
  let d = [0, 1, 2].map((i) => b[i] - a[i]),
    l = hypot(...d);
  d = d.map((v) => v / l);
  let u = abs(d[1]) > 0.9 ? [1, 0, 0] : [d[2], 0, -d[0]];
  const t = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
  u = u.map((v, i) => v - t * d[i]);
  l = hypot(...u);
  u = u.map((v) => v / l);
  const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]],
    ring = (p, r) =>
      Array.from({ length: seg + 1 }, (_, k) => {
        const q = ((k % seg) / seg) * 2 * PI;
        return [0, 1, 2].map((i) => p[i] + (u[i] * cos(q) + w[i] * sin(q)) * r);
      });
  // every ring twice, so that edges stay sharp
  const P = [ring(a, 0.001), ...pts.flatMap((p) => [ring(p, p[3]), ring(p, p[3])]), ring(b, 0.001)];
  skin(
    B,
    P,
    [0, 1, 2].map((i) => (a[i] + b[i]) / 2),
    null,
    A.bronze,
    0.1,
  );
}
/* a flat-sided bar from a to b, w wide as seen from the front, d deep */
function bar(B, a, b, w, d, tint = '#fff') {
  const l = hypot(b[0] - a[0], b[1] - a[1]),
    [ux, uy] = [((b[1] - a[1]) / l) * (w / 2), ((a[0] - b[0]) / l) * (w / 2)],
    p = (q, s, e) => [q[0] + ux * s, q[1] + uy * s, q[2] + (e * d) / 2],
    uv = Array.from({ length: 4 }, () => at(A.bronze, 0.15, 0.5)).flat();
  B.quad(M, p(a, -1, 1), p(a, 1, 1), p(b, 1, 1), p(b, -1, 1), [0, 0, 1], tint, uv);
  for (const s of [-1, 1]) B.quad(M, p(a, s, -1), p(a, s, 1), p(b, s, 1), p(b, s, -1), [ux * s, uy * s, 0], tint, uv);
  B.quad(M, p(b, -1, 1), p(b, 1, 1), p(b, 1, -1), p(b, -1, -1), [b[0] - a[0], b[1] - a[1], 0], tint, uv);
  B.quad(M, p(a, -1, 1), p(a, 1, 1), p(a, 1, -1), p(a, -1, -1), [a[0] - b[0], a[1] - b[1], 0], tint, uv);
}
const posed = (p, s, ...r) => Object.assign(pose(p, s, ...r), { s });

/* ---------- the bronzes: one skin over everything ----------
   Figures, cloth and rough mass are solids given by their distance function and melted together; the skin is then found on
   a grid (surface nets), so nothing can float, gape or lie in front of the mass like a separate thing. Part:
   { f(x, y, z) -> metres to the surface, c + R a ball round it, k how softly it joins, cut: taken away }. */
const soft = (a, b, k) => {
  const h = max(0, k - abs(a - b));
  return min(a, b) - (h * h) / (4 * k);
};
/* sharp folds: thin ridges and broad hollows, about -0.5 to 0.5 */
const crease = (x, y, z = 0) => 0.55 - 1.9 * abs(nz(x, y, z));
const folded = (f, fold) =>
  fold
    ? (x, y, z) => {
        const d = f(x, y, z);
        return abs(d) < 0.7 ? d - fold(x, y, z) : d;
      }
    : f;
/* a limb: points [x, y, z, radius, radius in depth], creased across its length where `rough` says */
function tube(S, pts, { k = 0.12, rough = 0.05, freq = 1.9, fold = null, cut = false, hard = 0.7 } = {}) {
  const Q = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hypot(...d) || 1e-6;
    let u = [d[1], -d[0], 0],
      m = hypot(...u);
    u = m < 0.2 * l ? [1, 0, 0] : u.map((v) => v / m);
    const e = d.map((v) => v / l),
      w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]];
    Q.push({ a, e, l, u, w, r: a[3], R: b[3], s: a[4] ?? a[3], T: b[4] ?? b[3] });
  }
  const f = (x, y, z) => {
    let best = 1e9;
    for (const q of Q) {
      const X = x - q.a[0],
        Y = y - q.a[1],
        Z = z - q.a[2],
        h = X * q.e[0] + Y * q.e[1] + Z * q.e[2],
        t = max(0, min(1, h / q.l)),
        r = q.r + (q.R - q.r) * t,
        s = q.s + (q.T - q.s) * t,
        o = h - t * q.l,
        n = min(r, s),
        d =
          (sqrt(
            ((X * q.u[0] + Y * q.u[1] + Z * q.u[2]) / r) ** 2 +
              ((X * q.w[0] + Y * q.w[1] + Z * q.w[2]) / s) ** 2 +
              (o / n) ** 2,
          ) -
            1) *
          n;
      best = best > 1e8 ? d : soft(best, d, 0.1);
    }
    return best;
  };
  const c = [0, 1, 2].map((i) => pts.reduce((a, p) => a + p[i], 0) / pts.length),
    R = max(...pts.map((p) => hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) + max(p[3], p[4] ?? 0)));
  S.push({
    f: folded(f, fold || (rough && ((x, y, z) => rough * crease(x * freq + z, y * freq - x * 0.6, z * freq)))),
    c,
    R,
    k,
    cut,
    hard,
  });
}
/* a frame: origin o, `up` along the body, `side` roughly to the viewer's right */
const frame = (o, up, side = [1, 0, 0]) => {
  let l = hypot(...up);
  const Y = up.map((v) => v / l),
    t = side[0] * Y[0] + side[1] * Y[1] + side[2] * Y[2];
  let X = side.map((v, i) => v - t * Y[i]);
  l = hypot(...X);
  X = X.map((v) => v / l);
  const Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
  return (x, y, z) => {
    const p = [x - o[0], y - o[1], z - o[2]];
    return [X, Y, Z].map((e) => e[0] * p[0] + e[1] * p[1] + e[2] * p[2]);
  };
};
/* a body: rounded rectangles stacked along the frame, prof [height, half width, half depth, forward], r the corner */
function trunk(S, o, up, prof, { r = 0.3, k = 0.12, fold = null, side, hard = 0.7 } = {}) {
  const T = frame(o, up, side),
    n = prof.length,
    y0 = prof[0][0],
    y1 = prof[n - 1][0],
    f = (x, y, z) => {
      const [X, Y, Z] = T(x, y, z);
      let i = 1;
      while (i < n - 1 && prof[i][0] < Y) i++;
      const a = prof[i - 1],
        b = prof[i],
        t = max(0, min(1, (Y - a[0]) / (b[0] - a[0]))),
        m = (q) => (a[q] ?? 0) + ((b[q] ?? 0) - (a[q] ?? 0)) * t,
        w = abs(X) - m(1) + r,
        d = abs(Z - m(3)) - m(2) + r,
        e = max(y0 - Y, Y - y1) + 0.1,
        flat = min(max(w, d), 0) + hypot(max(w, 0), max(d, 0)) - r;
      return min(max(flat + 0.1, e), 0) + hypot(max(flat + 0.1, 0), max(e, 0)) - 0.1;
    },
    h = (y0 + y1) / 2,
    l = hypot(...up);
  S.push({
    f: folded(f, fold && ((x, y, z) => fold(...T(x, y, z)))),
    c: o.map((v, i) => v + (up[i] / l) * h),
    R: hypot((y1 - y0) / 2, max(...prof.map((p) => hypot(p[1], p[2] + abs(p[3] ?? 0))))),
    k,
    hard,
  });
}
/* distance to a drawn outline, negative inside */
const outline = (P) => (x, y) => {
  let d = 1e9,
    s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[i],
      [bx, by] = P[j],
      ex = bx - ax,
      ey = by - ay,
      wx = x - ax,
      wy = y - ay,
      t = max(0, min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))),
      u = wx - ex * t,
      v = wy - ey * t;
    d = min(d, u * u + v * v);
    const a = y >= ay,
      b = y < by,
      c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * sqrt(d);
};
/* a plate with a drawn outline from depth z0 to z1, its front swelling by `swell` towards the middle */
function plate(S, P, z0, z1, { swell = 0, r = 0.08, k = 0.08, fold = null, hard = 0.5 } = {}) {
  const o = outline(P),
    f = (x, y, z) => {
      const a = o(x, y) + r,
        front = z1 + swell * (1 - exp(min(0, a) * 2.2)),
        b = max(z - front, z0 - z) + r;
      return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r;
    },
    X = P.map((p) => p[0]),
    Y = P.map((p) => p[1]),
    lo = [min(...X), min(...Y), z0],
    hi = [max(...X), max(...Y), z1 + swell];
  S.push({
    f: folded(f, fold),
    c: lo.map((v, i) => (v + hi[i]) / 2),
    R: hypot(...lo.map((v, i) => (hi[i] - v) / 2)),
    k,
    hard,
  });
}
/* fewer triangles where the skin is flat, all of them kept for the folds: edges are drawn together, cheapest first, by the
   squared distance to the planes they stood for (Garland and Heckbert). P points, T corners; returns the corners left */
function* thin(P, T, goal) {
  const n = P.length,
    A_ = new Float64Array(n * 10),
    on = Array.from({ length: n }, () => []),
    m = T.length / 3,
    gone = new Uint8Array(m),
    rim = new Uint8Array(n),
    normal = (a, b, c) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    },
    E = new Set();
  for (let t = 0; t < m; t++) {
    const [a, b, c] = [T[t * 3], T[t * 3 + 1], T[t * 3 + 2]],
      q = normal(P[a], P[b], P[c]),
      l = hypot(...q) || 1e-9,
      [x, y, z] = q.map((v) => v / l),
      d = -(x * P[a][0] + y * P[a][1] + z * P[a][2]),
      K = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d];
    for (const v of [a, b, c]) {
      on[v].push(t);
      for (let i = 0; i < 10; i++) A_[v * 10 + i] += (K[i] * l) / 2;
    }
    for (const [p, r] of [
      [a, b],
      [b, c],
      [c, a],
    ])
      E.has(r * n + p) ? E.delete(r * n + p) : E.add(p * n + r);
  }
  for (const e of E) rim[floor(e / n)] = rim[e % n] = 1;
  const cost = (a, b, [x, y, z]) => {
    const q = (i) => A_[a * 10 + i] + A_[b * 10 + i];
    return (
      q(0) * x * x +
      2 * q(1) * x * y +
      2 * q(2) * x * z +
      2 * q(3) * x +
      q(4) * y * y +
      2 * q(5) * y * z +
      2 * q(6) * y +
      q(7) * z * z +
      2 * q(8) * z +
      q(9)
    );
  };
  let left = m;
  const still = new Uint32Array(n);
  for (let pass = 1, limit = 2e-6; pass < 40 && left > goal; pass++, limit *= 1.9) {
    yield;
    for (let t = 0; t < m && left > goal; t++)
      for (let e = 0; e < 3 && !gone[t]; e++) {
        const a = T[t * 3 + e],
          b = T[t * 3 + ((e + 1) % 3)];
        if (still[a] === pass || still[b] === pass || rim[a] || rim[b]) continue;
        const M_ = [0, 1, 2].map((i) => (P[a][i] + P[b][i]) / 2);
        let to = M_,
          c = cost(a, b, M_);
        for (const p of [P[a], P[b]]) {
          const d = cost(a, b, p);
          if (d < c) [to, c] = [p, d];
        }
        // short edges go first even in a fold, long ones must be worth it
        if (c > limit) continue;
        // nothing may turn over
        const turns = (v, w) =>
          on[v].some((f) => {
            const k = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]];
            if (gone[f] || k.includes(w)) return false;
            const o = normal(...k.map((i) => P[i])),
              q = normal(...k.map((i) => (i === v ? to : P[i])));
            return o[0] * q[0] + o[1] * q[1] + o[2] * q[2] < 0.35 * hypot(...o) * hypot(...q);
          });
        if (turns(a, b) || turns(b, a)) continue;
        P[a] = to;
        for (let i = 0; i < 10; i++) A_[a * 10 + i] += A_[b * 10 + i];
        for (const f of on[b]) {
          if (gone[f]) continue;
          const k = [T[f * 3], T[f * 3 + 1], T[f * 3 + 2]];
          if (k.includes(a)) {
            gone[f] = 1;
            left--;
          } else {
            T[f * 3 + k.indexOf(b)] = a;
            on[a].push(f);
          }
        }
        on[a] = on[a].filter((f) => !gone[f]);
        still[a] = pass;
        for (const f of on[a]) for (let i = 0; i < 3; i++) still[T[f * 3 + i]] = pass;
      }
  }
  return T.filter((_, i) => !gone[floor(i / 3)]);
}
/* Every shape is worked out once and kept: squares of the map are built again whenever somebody comes back. FORMS says how,
   name -> [parts, box, cell of the grid in metres, triangles to keep, { all: what throws shade into the hollows,
   hidden(x, y, z): places nobody can see }] */
const KEPT = new Map(),
  FORMS = {},
  keep = (name) => {
    let G = KEPT.get(name);
    if (!G) {
      const work = shaping(...FORMS[name]());
      let r;
      while (!(r = work.next()).done);
      KEPT.set(name, (G = r.value));
    }
    return G;
  };
/* It takes a second on a slow phone, so it is done beforehand, a few milliseconds at a time, while the player is elsewhere */
setTimeout(() => {
  const names = Object.keys(FORMS).sort((a, b) => b.endsWith('Far') - a.endsWith('Far'));
  let name, work;
  const slice = () => {
    const end = performance.now() + 4;
    while (performance.now() < end) {
      if (!work) {
        do name = names.shift();
        while (name && KEPT.has(name));
        if (!name) return;
        work = shaping(...FORMS[name]());
      }
      const r = work.next();
      if (r.done) {
        KEPT.set(name, r.value);
        work = null;
      }
    }
    setTimeout(slice, 30);
  };
  slice();
}, 5000);
function sculpt(B, name, dy = 0) {
  const G = keep(name),
    [X, Z, k, s] = B.tf,
    b = B.buf(M, X, Z),
    o = b.p.length / 3;
  for (let i = 0; i < G.length; i += 8) {
    const [x, y, z, nx, ny, nz_, t, hard] = G.subarray(i, i + 8);
    b.p.push(X + x * k + z * s, y + dy, Z - x * s + z * k);
    b.n.push(nx * k + nz_ * s, ny, nz_ * k - nx * s);
    b.c.push(t, t, t);
    b.u.push(...at(A.bronze, 0.12 + hard * 0.7, 0.5));
    b.i.push(o + i / 8);
  }
}
function* shaping(S, [x0, x1, y0, y1, z0, z1], cell, goal, { all = S, hidden = () => false } = {}) {
  const nx = Math.ceil((x1 - x0) / cell) + 1,
    ny = Math.ceil((y1 - y0) / cell) + 1,
    nz_ = Math.ceil((z1 - z0) / cell) + 1,
    V = new Float32Array(nx * ny * nz_).fill(1),
    K = 5,
    rad = (K * cell * sqrt(3)) / 2,
    at_ = (i, j, k) => (i * ny + j) * nz_ + k,
    of = (L, x, y, z) => {
      let d = 1e3;
      for (const p of L) {
        const v = p.f(x, y, z);
        d = p.cut ? -soft(-d, v, p.k) : soft(d, v, p.k);
      }
      return d;
    },
    reach = (L, [x, y, z], r) => L.filter((p) => hypot(x - p.c[0], y - p.c[1], z - p.c[2]) < p.R + r);
  for (let I = 0; I < nx; I += K)
    for (let J = 0; J < ny; J += K)
      for (let Q = 0; Q < nz_; Q += K) {
        const c = [x0 + (I + K / 2) * cell, y0 + (J + K / 2) * cell, z0 + (Q + K / 2) * cell];
        let L = reach(S, c, rad + 0.3);
        if (!L.length) continue;
        const m = of(L, ...c);
        if (m > rad + 0.5) continue;
        if (m < -rad - 0.6) L = null;
        yield;
        for (let i = I; i < min(nx, I + K); i++)
          for (let j = J; j < min(ny, J + K); j++)
            for (let k = Q; k < min(nz_, Q + K); k++)
              V[at_(i, j, k)] = L ? of(L, x0 + i * cell, y0 + j * cell, z0 + k * cell) : -1;
      }
  // one point in every cell the surface runs through
  const id = new Int32Array(nx * ny * nz_).fill(-1),
    P = [],
    T = [],
    v = new Float32Array(8);
  for (let i = 0; i < nx - 1; i++, yield)
    for (let j = 0; j < ny - 1; j++)
      for (let k = 0; k < nz_ - 1; k++) {
        let mask = 0;
        for (let q = 0; q < 8; q++) {
          v[q] = V[at_(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
          if (v[q] < 0) mask |= 1 << q;
        }
        if (!mask || mask === 255) continue;
        const p = [0, 0, 0];
        let n = 0;
        for (let q = 0; q < 8; q++)
          for (let e = 0; e < 3; e++) {
            const w = q | (1 << e);
            if (w === q || v[q] < 0 === v[w] < 0) continue;
            n++;
            for (let a = 0; a < 3; a++) p[a] += (q >> a) & 1;
            p[e] += v[q] / (v[q] - v[w]);
          }
        id[at_(i, j, k)] = P.length;
        P.push([x0 + (i + p[0] / n) * cell, y0 + (j + p[1] / n) * cell, z0 + (k + p[2] / n) * cell]);
      }
  const quad = (q, flip) => {
    if (min(...q) < 0 || q.every((a) => hidden(...P[a]))) return;
    if (flip) q.reverse();
    const [a, b, c, d] = q,
      far_ = (p, r) => hypot(P[p][0] - P[r][0], P[p][1] - P[r][1], P[p][2] - P[r][2]);
    T.push(...(far_(a, c) < far_(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d]));
  };
  for (let i = 1; i < nx - 1; i++, yield)
    for (let j = 1; j < ny - 1; j++)
      for (let k = 1; k < nz_ - 1; k++) {
        const w = V[at_(i, j, k)] < 0,
          g = (a, c, d) => id[at_(i - a, j - c, k - d)];
        if (w !== V[at_(i + 1, j, k)] < 0) quad([g(0, 1, 1), g(0, 0, 1), g(0, 0, 0), g(0, 1, 0)], !w);
        if (w !== V[at_(i, j + 1, k)] < 0) quad([g(1, 0, 1), g(1, 0, 0), g(0, 0, 0), g(0, 0, 1)], !w);
        if (w !== V[at_(i, j, k + 1)] < 0) quad([g(1, 1, 0), g(0, 1, 0), g(0, 0, 0), g(1, 0, 0)], !w);
      }
  // crumbs that hang in the air beside a sharp fold go
  const up = P.map((_, i) => i),
    root = (i) => {
      while (up[i] !== i) i = up[i] = up[up[i]];
      return i;
    },
    size = new Map();
  for (let i = 0; i < T.length; i += 3) for (const j of [1, 2]) up[root(T[i + j])] = root(T[i]);
  for (let i = 0; i < T.length; i += 3) size.set(root(T[i]), (size.get(root(T[i])) || 0) + 1);
  const whole = T.filter((_, i) => size.get(root(T[i - (i % 3)])) > 60);
  yield;
  const C = yield* thin(P, whole, goal),
    seen = new Map(),
    out = new Float32Array(C.length * 8);
  /* at each point left: the slope, how shut in it is (hollows are dark), and how sharp its part is */
  const look = (a) => {
    if (seen.has(a)) return seen.get(a);
    const p = P[a],
      L = reach(S, p, 0.35),
      N = all === S ? reach(S, p, 0.9) : reach(all, p, 0.9),
      e = 0.05,
      g = [0, 0, 0];
    for (const [x, y, z] of [
      [1, -1, -1],
      [-1, -1, 1],
      [-1, 1, -1],
      [1, 1, 1],
    ]) {
      const d = of(L, p[0] + x * e, p[1] + y * e, p[2] + z * e);
      g[0] += x * d;
      g[1] += y * d;
      g[2] += z * d;
    }
    const l = hypot(...g) || 1,
      n = g.map((q) => q / l);
    let shut = 0,
      hard = 0.5,
      close = 1e9;
    for (const [r, w] of [
      [0.2, 1.5],
      [0.6, 1.4],
    ])
      shut += w * max(0, 1 - max(0, of(N, p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r)) / r);
    for (const q of L) {
      const d = q.f(...p);
      if (d < close && !q.cut) [close, hard] = [d, q.hard];
    }
    const r = [n, max(p[1] < 4 ? 0.5 : 0.34, 1.2 - 0.56 * shut), hard];
    seen.set(a, r);
    return r;
  };
  for (let i = 0; i < C.length; i += 3) {
    if (i % 60 === 0) yield;
    const [a, b, c] = [P[C[i]], P[C[i + 1]], P[C[i + 2]]],
      u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      l = hypot(...f) || 1;
    for (let e = 0; e < 3; e++) {
      const [n, t, hard] = look(C[i + e]),
        // hammered sheet: partly the plane of the facet, partly the round form under it
        q = n.map((v_, j) => v_ * (1 - min(0.95, hard)) + (f[j] / l) * min(0.95, hard)),
        m = hypot(...q) || 1;
      out.set([...P[C[i + e]], q[0] / m, q[1] / m, q[2] / m, t, hard], (i + e) * 8);
    }
  }
  return out;
}

/* heads: nobody in particular, broad and plain, one skull worked out once and set up wherever it is needed.
   Chin at -1, crown at 1.1, z is forward */
function skull(ears) {
  const S = [],
    t = (pts, o = {}) => tube(S, pts, { k: 0.08, rough: 0, hard: 0.3, ...o }),
    both = (pts, o) =>
      [-1, 1].forEach((s) =>
        t(
          pts.map(([x, ...p]) => [x * s, ...p]),
          o,
        ),
      );
  t([
    [0, 0.42, -0.12, 0.76, 0.86],
    [0, 0.3, -0.05, 0.76, 0.86],
  ]);
  // broad cheeks, a square jaw
  trunk(
    S,
    [0, 0, 0.02],
    [0, 1, 0],
    [
      [-1.0, 0.58, 0.34, 0.34],
      [-0.78, 0.74, 0.54, 0.18],
      [-0.4, 0.78, 0.62, 0.12],
      [0.1, 0.78, 0.7, 0.05],
      [0.6, 0.76, 0.74, 0.02],
    ],
    { r: 0.3, k: 0.1, hard: 0.3 },
  );
  // the neck stands well back from the chin
  t([
    [0, -0.5, -0.32, 0.5, 0.46],
    [0, -1.7, -0.45, 0.54, 0.5],
  ]);
  // brow, cheekbones, chin
  t(
    [
      [-0.56, 0.3, 0.6, 0.12],
      [-0.2, 0.34, 0.73, 0.13],
      [0.2, 0.34, 0.73, 0.13],
      [0.56, 0.3, 0.6, 0.12],
    ],
    { k: 0.12 },
  );
  both(
    [
      [0.52, -0.12, 0.46, 0.24],
      [0.42, -0.2, 0.52, 0.18],
    ],
    { k: 0.25 },
  );
  t(
    [
      [-0.22, -0.84, 0.6, 0.17],
      [0.22, -0.84, 0.6, 0.17],
    ],
    { k: 0.12 },
  );
  // shallow sockets under the brow, the closed curve of the lids in them
  both(
    [
      [0.22, 0.13, 0.93, 0.11],
      [0.46, 0.11, 0.81, 0.11],
    ],
    { cut: true, k: 0.14 },
  );
  both(
    [
      [0.23, 0.08, 0.68, 0.09],
      [0.33, 0.09, 0.67, 0.1],
      [0.44, 0.07, 0.6, 0.08],
    ],
    { k: 0.03 },
  );
  t(
    [
      [0, 0.36, 0.8, 0.1],
      [0, -0.12, 0.99, 0.12],
    ],
    { k: 0.08 },
  );
  t([
    [-0.11, -0.17, 0.84, 0.1],
    [0.11, -0.17, 0.84, 0.1],
  ]);
  // the mouth is a low swelling: its line is painted, see paintFace()
  t(
    [
      [-0.11, -0.54, 0.64, 0.1],
      [0.11, -0.54, 0.64, 0.1],
    ],
    { k: 0.12 },
  );
  if (ears)
    both([
      [0.72, 0.2, -0.08, 0.1, 0.17],
      [0.7, -0.18, -0.02, 0.07, 0.1],
    ]);
  return S;
}
const ROWS = [
    -1.5, -1.16, -1.03, -0.9, -0.7, -0.61, -0.53, -0.45, -0.32, -0.2, -0.1, 0.02, 0.1, 0.2, 0.32, 0.48, 0.8, 1.12,
  ],
  COLS = [0, 0.1, 0.2, 0.32, 0.48, 0.7, 1.0, 1.5, 2.2],
  ROWS_ = [0, 1, 2, 3, 5, 6, 7, 9, 10, 12, 14, 16, 17],
  COLS_ = [0, 2, 4, 6, 8];
/* points of the face where rays from the axis meet the skull, close together round eyes, nose and mouth; the slopes come
   from the shape itself, so that few triangles are enough */
function mask(fine, ears) {
  const S = skull(ears),
    of = (x, y, z) => {
      let d = 1e3;
      for (const p of S) d = p.cut ? -soft(-d, p.f(x, y, z), p.k) : soft(d, p.f(x, y, z), p.k);
      return d;
    },
    half = fine ? COLS : COLS_.map((i) => COLS[i]),
    turns = [
      -PI,
      ...half
        .slice(1)
        .reverse()
        .map((v) => -v),
      ...half,
      PI,
    ];
  return (fine ? ROWS : ROWS_.map((i) => ROWS[i])).map((y) =>
    turns.map((a) => {
      const [s, c] = [sin(a), cos(a)];
      let r = 1.6;
      for (let i = 0; i < 40; i++) r = max(0.02, r - of(s * r, y, c * r) * 0.8);
      const p = [s * r, y, c * r],
        e = 0.03,
        g = [0, 1, 2].map((q) => {
          const a = [...p],
            b = [...p];
          a[q] += e;
          b[q] -= e;
          return of(...a) - of(...b);
        }),
        l = hypot(...g) || 1,
        n = g.map((v) => v / l),
        far_ = (h) => max(0, 1 - max(0, of(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h);
      // hollows darken a little, never to black holes; under the jaw it is dark, so that the chin stands clear of the neck
      const t = y < -1.1 ? 0.6 : max(0.8, 1.12 - 0.25 * far_(0.12) - 0.4 * far_(0.3));
      // under the nose the shade of a real head would read as a moustache from below: kept light, the slope softened
      if (y < -0.15 && y > -0.48 && abs(p[0]) < 0.3) {
        const m = hypot(n[0], n[1] * 0.35, n[2]);
        return [p, [n[0] / m, (n[1] * 0.35) / m, n[2] / m], 1.02];
      }
      return [p, n, t];
    }),
  );
}
const HATS = {
  helmet: [
    [0.74, 0.5],
    [1.12, 0.34, 0.06],
    [1.15, 0.4, 0.06],
    [0.99, 0.62, 0.02],
    [0.96, 0.82],
    [0.8, 1.16],
    [0.46, 1.4],
    [0.02, 1.46],
  ],
  cap: [
    [0.74, 0.42],
    [0.84, 0.44],
    [0.85, 0.72],
    [0.95, 0.98],
    [0.72, 1.2],
    [0.02, 1.28],
  ],
  // a soft cloth cap, low, with a turned-up edge
  soft: [
    [0.72, 0.44],
    [0.86, 0.42, 0.05],
    [0.88, 0.66, 0.05],
    [0.8, 0.72],
    [0.82, 0.95],
    [0.55, 1.2, -0.06],
    [0.02, 1.3, -0.1],
  ],
  dome: [
    [0.7, 0.42],
    [0.92, 0.36],
    [0.93, 0.44],
    [0.86, 0.82],
    [0.56, 1.14],
    [0.02, 1.26],
  ],
  hair: [
    [0.7, 0.46, 0.24],
    [0.75, 0.5, 0.28],
    [0.775, 0.76, 0.14],
    [0.58, 1.08],
    [0.02, 1.18],
  ],
  band: [
    [0.7, 0.3, 0.06],
    [0.83, 0.3, 0.06],
    [0.88, 0.56, 0.06],
    [0.8, 0.78, 0.04],
    [0.84, 0.86],
    [0.66, 1.12],
    [0.02, 1.22],
  ],
};
function head(B, T, hat = 'helmet', tint = 1, fine = false) {
  const ears = hat !== 'helmet' && hat !== 'dome',
    name = 'head' + fine + ears;
  let G = KEPT.get(name);
  if (!G) KEPT.set(name, (G = mask(fine, ears)));
  const [X, Z, k, s] = B.tf,
    b = B.buf(M, X, Z),
    o = b.p.length / 3,
    O = T([0, 0, 0]),
    C = G[0].length,
    put = (x, y, z) => [x * k + z * s, y, z * k - x * s];
  for (const row of G)
    for (const [p, n, t] of row) {
      const [x, y, z] = put(...T(p)),
        m = T(n).map((v, j) => v - O[j]),
        l = hypot(...m),
        // under the brim it is dark
        d = t * tint * (hat === 'helmet' && p[1] > 0.42 ? 0.75 : 1);
      b.p.push(X + x, y, Z + z);
      b.n.push(...put(m[0] / l, m[1] / l, m[2] / l));
      b.c.push(d, d, d);
      // the painted face lies on the front only
      b.u.push(...at(A.face, max(0.01, min(0.99, 0.5 + p[0] / 1.7)), max(0.01, min(0.99, (p[1] + 1.15) / 1.9))));
    }
  for (let i = 0; i < G.length - 1; i++)
    for (let j = 0; j < C - 1; j++) {
      const a = o + i * C + j,
        c = a + C;
      b.i.push(a, a + 1, c + 1, a, c + 1, c);
    }
  const P = HATS[hat],
    seg = fine ? 14 : 9,
    rough = hat === 'hair' || hat === 'band' ? 0.07 : 0;
  if (P)
    skin(
      B,
      P.map(([r, y, tip = 0], i) =>
        Array.from({ length: seg + 1 }, (_, k) => {
          const t = ((k % seg) / seg) * 2 * PI,
            q = r * (1 + (i > 1 ? rough * 2 * nz((k % seg) * 1.3, i * 1.7, 4) : 0));
          return T([sin(t) * q, y + tip * cos(t), cos(t) * q * 1.14 - 0.02]);
        }),
      ),
      T([0, 0.5, 0]),
      (i) => tint * (i === 0 ? 0.4 : 1.05),
      A.bronze,
      rough ? 0.6 : 0.15,
    );
  // a short peak
  if (hat === 'cap')
    limb(
      B,
      [
        [-0.5, 0.42, 0.72, 0.05, 0.12],
        [0, 0.36, 0.98, 0.05, 0.22],
        [0.5, 0.42, 0.72, 0.05, 0.12],
      ].map(([x, y, z, r, d]) => [...T([x, y, z]), r * T.s, d * T.s]),
      5,
      0,
    );
}

/* ---------- "Feat": the bronze ----------
   Sizes and places: the cameras of photo2 and photo4 were solved from plinth and merlons, and what both show was measured
   between them; width and height of the whole from photo1. The wings sweep back beside the pylon. */
const MASS = [
  [-7.3, 5.3],
  [-7.6, 6.4],
  [-7.3, 7.2],
  [-7.95, 8.75],
  [-7.2, 8.45],
  [-6.5, 8.2],
  [-6.2, 8.8],
  [-5.35, 8.6],
  [-5.0, 9.0],
  [-4.3, 8.35],
  [-3.8, 8.8],
  [-2.5, 8.25],
  [-1.9, 7.6],
  [-1.1, 6.4],
  [1.4, 6.3],
  [1.8, 7.2],
  [2.5, 7.5],
  [3.1, 7.2],
  [3.6, 7.75],
  [4.9, 7.6],
  [5.5, 7.8],
  [6.5, 7.5],
  [7.05, 6.9],
  [6.5, 5.9],
  [6.2, 4.95],
  [5.0, 4.45],
  [3.75, 3.9],
  [3.0, 3.1],
  [3.05, 1.2],
  [-2.6, 1.2],
  [-2.7, 2.6],
  [-3.4, 3.4],
  [-4.05, 3.75],
  [-4.6, 4.35],
  [-6.6, 4.7],
];
const smooth = (a, b, x) => {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/* broken plates: every cell of a loose net has a height and a slope of its own, with a sharp step to the next; -0.5 to 0.5 */
const plates = (u, v, n) => {
  const I = floor(u),
    J = floor(v);
  let best = 1e9,
    h = 0;
  for (let i = I - 1; i <= I + 1; i++)
    for (let j = J - 1; j <= J + 1; j++) {
      const a = u - i - 0.5 - 0.42 * nz(i, j, n),
        b = v - j - 0.5 - 0.42 * nz(i, j, n + 1),
        d = a * a + b * b;
      if (d < best) [best, h] = [d, 0.32 * nz(i, j, n + 2) + 0.55 * a * nz(i, j, n + 3) + 0.55 * b * nz(i, j, n + 4)];
    }
  return max(-0.5, min(0.5, h));
};
/* sheet metal beaten into folds: a long slope and a short steep side, never two alike; -0.5 to 0.5 */
const pleat = (u, n) => {
  const i = floor(u),
    f = u - i,
    e = 0.24 + 0.1 * nz(i * 2.3, n);
  return ((f < 1 - e ? f / (1 - e) : (1 - f) / e) - 0.5) * (0.75 + 0.35 * nz(i * 1.7, n + 3));
};
function mass(S) {
  const o = outline(MASS);
  const f = (x, y, z) => {
    // the edge is broken in straight pieces, not wavy; the top climbs a little towards the back
    const a =
        o(x, y - 0.07 * max(0, min(2, -0.8 - z)) * smooth(6, 7.5, y)) + 0.1 + 0.22 * plates(x * 0.9 + 40, y * 0.9, 50),
      low = 1 - smooth(2.2, 4.8, y),
      front = 0.55 - 0.03 * x * x + low * (0.7 - 0.12 * x * x),
      back = max(-3.1, -1.75 - 0.012 * x * x + 0.25 * low),
      b = max(z - front, back - z) + 0.1;
    return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - 0.1;
  };
  // folds run in long lines from the wings down to the feet; higher up the sheet is crumpled into sharp plates
  const fold = (x, y, z) => {
    const X = x - 0.3,
      Y = y - 0.6,
      r = hypot(X, Y),
      // slanting, not upright: the rays from the feet are bent sideways
      t = Math.atan2(X, Y) + 0.2 * r * sign(X) * min(1, abs(X)) * (1 - smooth(3.5, 5, y)),
      up = smooth(5.8, 7.6, y);
    return (
      (0.62 - 0.3 * up) * pleat(t * 4.4 + 0.55 * nz(r * 0.55, t * 1.2, 5) + 0.5 * plates(t * 2.2, r * 0.5, 9), 7) +
      (0.36 + 0.5 * up) * plates(x * 1.15 + y * 0.5, y * 1.2 - x * 0.35 + z * 0.4, 31)
    );
  };
  S.push({ f: folded(f, fold), c: [-0.2, 5.6, -0.6], R: 9, k: 0.06, hard: 1 });
}
/* the body leans forward in a heavy tunic: blown out over the belt, nearly as wide there as at the chest, a short skirt
   flaring over the thighs. All of it hangs on the frame WAIST */
const WAIST = [
  [0.58, 4.42, 1.5],
  [-0.2, 1.8, 0.85],
  [1, 0.03, 0],
];
const FRONT = [
    [0.85, 4.25, 1.45, 0.58, 0.56],
    [1.02, 3.75, 2.0, 0.61, 0.56],
    [1.1, 3.3, 2.34, 0.55, 0.5],
  ],
  TRAIL = [
    [0.2, 4.2, 1.35, 0.6, 0.57],
    [-0.35, 3.65, 1.45, 0.6, 0.56],
    [-0.8, 3.1, 1.4, 0.51, 0.48],
  ];
function tunic(S, skirt = true) {
  const [o, up, side] = WAIST;
  trunk(
    S,
    o,
    up,
    [
      [-0.4, 1.0, 0.68, 0.02],
      [0.15, 1.12, 0.7],
    ],
    { side, r: 0.4, k: 0.1 },
  );
  trunk(
    S,
    o,
    up,
    [
      [0.1, 1.12, 0.72],
      [0.42, 1.12, 0.72],
      [0.56, 1.22, 0.82, 0.02],
      [0.75, 1.23, 0.82, 0.02],
      [0.95, 1.21, 0.76, 0.02],
      [1.1, 1.3, 0.84, 0.05],
      [1.35, 1.36, 0.82, 0.04],
      [1.75, 1.44, 0.68, 0],
      [2.0, 1.24, 0.52, 0],
      [2.16, 0.55, 0.4, 0.02],
    ],
    {
      side,
      r: 0.36,
      k: 0.05,
      hard: 0.3,
      // folds hang from the shoulders and gather over the belt
      fold: (x, y, z) =>
        0.11 * crease(x * 1.1 + 0.6 * y, y * 1.4 - 0.4 * x, z) +
        0.12 * exp(-(((y - 0.66) / 0.3) ** 2)) * crease(x * 2.4 + y * 0.8, y * 0.9, z * 1.5 + 9),
    },
  );
  if (!skirt) return;
  // the short skirt lies on both thighs and ends in an edge
  const L = [],
    T = frame(o, up, side);
  for (const p of [FRONT, TRAIL]) tube(L, p, { rough: 0 });
  S.push({
    f: (x, y, z) => {
      const [X, Y, Z] = T(x, y, z);
      return max(
        soft(L[0].f(x, y, z), L[1].f(x, y, z), 0.5) - 0.13 - 0.07 * crease(X * 2.3, Y * 0.7, Z * 2),
        -0.24 + 0.08 * sin(X * 2.4 + 1) - Y,
        Y - 0.1,
      );
    },
    c: [0.6, 3.95, 1.7],
    R: 1.9,
    k: 0.02,
    hard: 0.4,
  });
}
/* the belt: a band laid round the tunic at heights y of its frame, [height, how far it stands out, light] */
function band(B, rows, seg = 22) {
  const S = [];
  tunic(S, false);
  const [o, up, side] = WAIST,
    T = frame(o, up, side),
    e = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ].map((v) => T(o[0] + v[0], o[1] + v[1], o[2] + v[2])),
    // the frame is a rotation, so its transpose leads back
    back = (a, b, c) => o.map((v, i) => v + e[i][0] * a + e[i][1] * b + e[i][2] * c),
    P = rows.map(([y, d]) => {
      let R = Array.from({ length: seg }, (_, k) => {
        const t = (k / seg) * 2 * PI;
        let r = 2.2;
        for (let i = 0; i < 24; i++) r -= 0.8 * min(...S.map((q) => q.f(...back(sin(t) * r, y, cos(t) * r))));
        return r;
      });
      // drawn tight over the folds
      R = R.map((r, k) => max(r, (R[(k + 1) % seg] + R[(k + seg - 1) % seg]) / 2));
      return Array.from({ length: seg + 1 }, (_, k) => {
        const t = ((k % seg) / seg) * 2 * PI,
          r = R[k % seg] + d;
        return back(sin(t) * r, y, cos(t) * r);
      });
    });
  skin(B, P, back(0, rows[0][0], 0), (i) => rows[i][2], A.bronze, 0.1);
}
function leader(S, D = S) {
  // a long lunge: one knee bent high and forward over a long shin, the other leg stretched back to the left in one line;
  // wide breeches over boots
  tube(S, FRONT, { rough: 0.08 });
  const leg = (p, o = {}) => tube(S, p, { k: 0.04, rough: 0.05, ...o });
  leg([
    [1.1, 3.34, 2.34, 0.54, 0.5],
    [1.12, 2.95, 2.24, 0.47, 0.43],
    [1.13, 2.68, 2.12, 0.37, 0.36],
  ]);
  leg(
    [
      [1.13, 2.8, 2.14, 0.33, 0.34],
      [1.13, 2.15, 1.9, 0.26, 0.28],
    ],
    { k: 0.03, rough: 0 },
  );
  leg(
    [
      [1.12, 2.08, 1.8, 0.28, 0.22],
      [1.17, 2.04, 2.16, 0.3, 0.18],
    ],
    { rough: 0 },
  );
  tube(S, TRAIL, { rough: 0.09 });
  leg([
    [-0.8, 3.1, 1.4, 0.51, 0.48],
    [-1.08, 2.76, 1.3, 0.43, 0.41],
    [-1.28, 2.5, 1.22, 0.35, 0.34],
  ]);
  leg(
    [
      [-1.22, 2.6, 1.24, 0.32, 0.32],
      [-1.62, 2.16, 1.12, 0.26, 0.27],
    ],
    { k: 0.03, rough: 0 },
  );
  leg(
    [
      [-1.6, 2.1, 1.12, 0.27, 0.21],
      [-2.15, 2.05, 1.38, 0.27, 0.19],
    ],
    { rough: 0 },
  );
  tunic(S);
  // a stand-up collar, a short thick neck well behind the chin
  tube(
    S,
    [
      [0.36, 6.1, 2.25, 0.56, 0.52],
      [0.33, 6.36, 2.5, 0.42, 0.4],
    ],
    { k: 0.04, rough: 0 },
  );
  tube(
    S,
    [
      [0.33, 6.2, 2.4, 0.25, 0.25],
      [0.31, 6.6, 2.82, 0.24, 0.25],
    ],
    { k: 0.02, rough: 0 },
  );
  // arms flung wide in heavy sleeves
  tube(
    S,
    [
      [-0.4, 6.12, 2.15, 0.62, 0.58],
      [-1.0, 6.45, 1.95, 0.56, 0.52],
      [-1.55, 7.0, 1.6, 0.5, 0.46],
      [-1.95, 7.5, 1.3, 0.36, 0.34],
    ],
    { k: 0.16, rough: 0.17, freq: 1.4 },
  );
  tube(
    S,
    [
      [1.15, 6.12, 2.15, 0.62, 0.58],
      [1.85, 6.42, 2.15, 0.52, 0.5],
      [2.45, 6.68, 2.1, 0.44, 0.42],
      [2.98, 6.92, 2.1, 0.3, 0.29],
    ],
    { k: 0.16, rough: 0.17, freq: 1.4 },
  );
  // a coat tail blown to the right, cloth sweeping back from his hips into both wings
  plate(
    D,
    [
      [1.4, 4.5],
      [2.1, 4.55],
      [3.15, 3.5],
      [2.65, 3.35],
      [2.5, 2.75],
      [1.7, 3.2],
    ],
    0.5,
    1.3,
    { k: 0.03, hard: 1, r: 0.05, fold: (x, y) => 0.22 * pleat(Math.atan2(x - 1.3, 5.2 - y) * 5.5, 20) },
  );
  for (const p of [
    [
      [-0.3, 4.35, 1.2, 0.42],
      [-1.6, 4.7, 0.95, 0.4, 0.3],
      [-3.2, 5.0, 0.55, 0.3],
    ],
    [
      [-0.5, 3.75, 1.1, 0.4],
      [-1.9, 3.9, 0.8, 0.4, 0.3],
      [-3.4, 4.3, 0.3, 0.3],
    ],
    [
      [1.7, 4.2, 1.1, 0.4],
      [2.9, 4.35, 0.8, 0.35],
      [4.6, 4.75, 0.2, 0.3],
    ],
  ])
    tube(D, p, { k: 0.2, rough: 0.17, freq: 1.3, hard: 1 });
}
/* a man in the crowd: square shoulders under a head at p, turned by yaw, sunk into the mass */
function bust(S, [x, y, z], s, w = 1, yaw = 0, down = 1.5) {
  tube(
    S,
    [
      [x, y - s * 1.7, z - s * 0.3, s * 0.72],
      [x, y - s * 0.5, z - s * 0.1, s * 0.62],
    ],
    { k: 0.04, rough: 0 },
  );
  trunk(
    S,
    [x, y - s * 1.75, z - s * 0.35],
    [0, 1, 0.12],
    [
      [-down, w * 0.62, 0.3],
      [-0.45, w * 0.8, 0.42],
      [-0.1, w * 0.72, 0.36],
      [0.14, w * 0.3, 0.22],
    ],
    {
      side: [cos(yaw), 0, -sin(yaw)],
      r: 0.22,
      k: 0.16,
      fold: (a, b, c) => 0.15 * crease(a * 1.6, b * 1.1 + a * 0.7, c + x),
    },
  );
}
const CROWD = [
  // x, y, z, size, yaw, pitch, roll, hat, width of the shoulders
  [-6.6, 7.42, -0.95, 0.44, -0.25, 0.05, -0.06, 'helmet', 0.95],
  [-5.2, 6.72, -0.05, 0.46, 0.12, -0.04, 0.05, 'cap', 0.9],
  [-3.6, 7.42, 0.62, 0.5, 0.05, 0.02, 0, 'helmet', 0],
  [-2.95, 8.2, -0.05, 0.42, 0.18, 0, 0.05, 'cap', 0.8],
  [-1.92, 6.72, 0.85, 0.43, 0.3, 0.05, 0, 'hair', 0.75],
  [2.95, 6.3, 0.62, 0.42, 0.75, 0, 0.1, 'band', 0.85],
  [4.35, 6.25, 0.72, 0.45, 0.35, 0, 0.1, 'helmet', 0],
  [5.55, 6.98, -0.3, 0.42, 0.3, 0.06, 0.04, 'cap', 0.85],
  [5.3, 5.55, 0.6, 0.47, 0.7, -0.08, 0.14, 'hair', 0.7, 0.75],
];
function crowd(S) {
  for (const [x, y, z, s, yaw, , , , w, d = 1.4] of CROWD) bust(S, [x, y, z], s, w || 0.8, yaw, w ? d : 0.5);
  // the big man on the left in a cape, one arm before his chest
  trunk(
    S,
    [-3.45, 5.95, 0.3],
    [0.02, 1, 0.12],
    [
      [-1.1, 0.5, 0.4],
      [-0.6, 0.85, 0.62],
      [0.15, 1.05, 0.72],
      [0.6, 0.85, 0.55],
      [0.8, 0.45, 0.35],
    ],
    { r: 0.34, k: 0.1, fold: (a, b, c) => 0.13 * crease(a * 1.1 + b, b * 1.3 - a * 0.5, c) },
  );
  const arm = (p, q = {}) => tube(S, p, { k: 0.08, rough: 0.11, freq: 1.6, ...q });
  arm([
    [-4.45, 6.35, 0.45, 0.42],
    [-4.35, 5.65, 0.85, 0.4],
    [-3.3, 5.3, 1.1, 0.34],
    [-2.75, 5.45, 1.1, 0.26],
  ]);
  // sleeves of the two who hold something up
  arm([
    [-6.75, 6.4, -0.8, 0.4],
    [-6.6, 5.5, -0.45, 0.34],
    [-6.1, 5.45, -0.3, 0.26],
  ]);
  arm([
    [-1.75, 4.6, 0.9, 0.4],
    [-1.85, 5.2, 1.2, 0.3],
  ]);
  arm([
    [-5.4, 5.7, 0.1, 0.45],
    [-4.7, 4.95, 0.35, 0.36],
    [-4.2, 4.7, 0.4, 0.2],
  ]);
  // right: the man in the helmet lies over his arm, which reaches down to the leader; the last one leans on his fist
  arm(
    [
      [5.0, 5.35, 0.35, 0.5, 0.45],
      [4.2, 5.4, 0.7, 0.55, 0.48],
      [3.2, 5.05, 1.15, 0.42, 0.38],
      [2.35, 4.72, 1.45, 0.27, 0.25],
    ],
    { rough: 0.16 },
  );
  arm(
    [
      [3.3, 4.35, 0.8, 0.3],
      [4.4, 4.7, 0.9, 0.36, 0.32],
      [5.1, 4.75, 0.8, 0.26],
    ],
    { rough: 0.14 },
  );
  arm([
    [5.9, 5.2, -0.1, 0.45],
    [6.1, 4.95, 0.3, 0.36],
    [5.7, 4.75, 0.7, 0.24],
  ]);
}
const group = () => {
  const S = [],
    L = [];
  mass(S);
  leader(L, S);
  crowd(S);
  return [
    S,
    L,
    {
      all: [...S, ...L],
      // against the pylon and on the plinth
      hidden: (x, y, z) => y < 1.9 || (abs(x) < 3.6 && z < -1.9 && y < 6.4),
    },
  ];
};
FORMS.feat = () => {
  const [S, , o] = group();
  return [S, [-8.3, 7.8, 1.7, 10.2, -3.4, 2.6], 0.18, 4400, o];
};
FORMS.leader = () => {
  const [, L, o] = group();
  return [L, [-3, 3.7, 1.7, 8, 0, 3.6], 0.12, 2200, o];
};
FORMS.featFar = () => {
  const S = [];
  mass(S);
  leader(S);
  tube(S, [
    [0.35, 6.4, 2.6, 0.4],
    [0.3, 6.9, 3.0, 0.45],
  ]);
  return [S, [-8.4, 7.8, 1.6, 10.2, -3.4, 3.6], 0.4, 1300];
};
function feat(B) {
  sculpt(B, 'feat');
  sculpt(B, 'leader');
  band(B, [
    [0.24, -0.1, 0.3],
    [0.245, 0.05, 0.8],
    [0.27, 0.07, 1.15],
    [0.44, 0.07, 1.1],
    [0.47, 0.04, 0.7],
    [0.48, -0.1, 0.35],
  ]);
  for (const [x, y, z, s, yaw, pitch, roll, hat] of CROWD) {
    // the big man in the helmet: a finer face, his chin clear of the cape
    const big = s === 0.5;
    head(B, posed(big ? [x, y + 0.16, z + 0.14] : [x, y, z], s, yaw, pitch, roll), hat, 1, big);
  }
  head(B, posed([0.3, 6.78, 3.05], 0.44, -0.12, 0.02, 0), 'helmet', 1, true);
  // the stand-up collar, open round a thick neck
  const C = frame([0, 0, 0], [-0.05, 1, 0.42]),
    ex = [1, 0, 0].map((_, i) => C(...[0, 1, 2].map((q) => +(q === i))));
  skin(
    B,
    [
      [0.47, -0.14],
      [0.45, 0.0],
      [0.39, 0.01],
      [0.35, -0.16],
    ].map(([d, h]) =>
      Array.from({ length: 15 }, (_, k) => {
        const t = ((k % 14) / 14) * 2 * PI,
          p = [sin(t) * d, h - 0.05 * cos(t), cos(t) * d];
        return [0.33, 6.3, 2.58].map((v, i) => v + ex[i][0] * p[0] + ex[i][1] * p[1] + ex[i][2] * p[2]);
      }),
    ),
    [0.33, 6.0, 2.6],
    (i) => [0.9, 1.35, 0.9, 0.3][i],
    A.bronze,
    0.1,
  );
  // what they hold: a bundle of grenades, plain shafts
  hand(B, posed([-2.08, 7.85, 1.15], 0.44, 0, 0, -0.15));
  const shaft = (...p) => can(B, p);
  shaft([-2.07, 8.12, 1.12, 0.36], [-2.1, 8.3, 1.1, 0.36], [-2.1, 8.3, 1.1, 0.4], [-2.12, 8.68, 1.05, 0.4]);
  shaft([-1.68, 8.05, 0.8, 0.22], [-1.72, 8.55, 0.75, 0.22]);
  shaft([-2.12, 8.6, 1.05, 0.13], [-2.14, 8.95, 1.02, 0.13]);
  hand(B, posed([3.22, 7.02, 2.1], 0.5, 0, -0.1, 0.85), true);
  hand(B, posed([-5.95, 5.72, -0.1], 0.4, 0.15, 0, 0));
  bar(B, [-5.95, 5.3, -0.12], [-5.93, 6.45, -0.15], 0.26, 0.16);
  hand(B, posed([-1.85, 5.55, 1.3], 0.42, 0.2, 0, 0.1));
  shaft([-1.85, 5.6, 1.28, 0.3], [-1.83, 6.0, 1.28, 0.33], [-1.83, 6.0, 1.28, 0.36], [-1.82, 6.14, 1.28, 0.36]);
  hand(B, posed([1.95, 4.6, 1.6], 0.4, 0, 0, -1.4));
  hand(B, posed([5.4, 4.72, 0.95], 0.38, 0.2, 0, 1.4));
  bar(B, [3.6, 5.7, 0.9], [3.45, 6.75, 0.65], 0.2, 0.12);
  bar(B, [4.95, 6.6, 0.1], [4.95, 7.85, -0.1], 0.15, 0.12);
}

/* ---------- stone ---------- */
/* a granite face from (x0, z0) to (x1, z1), feet y0a, y0b, heads y1a, y1b, in panels that fit the sheet */
function face(B, x0, z0, x1, z1, y0a, y0b, y1a, y1b, n, tint = '#fff', region = A.coat, size = 4.2) {
  const L = hypot(x1 - x0, z1 - z0),
    k = max(1, Math.round(L / size)),
    m = (a, b, t) => a + (b - a) * t;
  for (let i = 0; i < k; i++) {
    const a = i / k,
      b = (i + 1) / k,
      h = min(1, (y1a - y0a) / 4.2),
      P = (t, y0, y1, q) => [m(x0, x1, t), m(y0, y1, q), m(z0, z1, t)];
    B.quad(M, [...P(a, y0a, y0b, a)], [...P(b, y0a, y0b, b)], [...P(b, y1a, y1b, b)], [...P(a, y1a, y1b, a)], n, tint, [
      ...at(region, 0, 0),
      ...at(region, min(1, L / k / size), 0),
      ...at(region, min(1, L / k / size), h),
      ...at(region, 0, h),
    ]);
  }
}
function block(B, x0, x1, z0, z1, y0, y1, tint = '#fff', region = A.coat, size = 4.2) {
  face(B, x0, z1, x1, z1, y0, y0, y1, y1, [0, 0, 1], tint, region, size);
  face(B, x0, z0, x1, z0, y0, y0, y1, y1, [0, 0, -1], tint, region, size);
  face(B, x0, z0, x0, z1, y0, y0, y1, y1, [-1, 0, 0], tint, region, size);
  face(B, x1, z0, x1, z1, y0, y0, y1, y1, [1, 0, 0], tint, region, size);
  B.quad(M, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], tint, uvOf(region, 6));
  B.quad(M, [x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0], tint, uvOf(region, 6));
}
/* a swallow-tailed merlon, as on an old fortress wall */
function merlon(B, x, z0, z1, y0, y1, w) {
  const n = 7,
    top = (t) => y1 - 0.62 * (1 - sqrt(max(0, 1 - t * t)));
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        X = (t) => x + s * (w / 2) * (1 - t),
        u = (t) => 0.5 + s * 0.24 * (1 - t);
      for (const [z, d] of [
        [z1, 1],
        [z0, -1],
      ]) {
        B.quad(M, [X(a), y0, z], [X(b), y0, z], [X(b), top(b), z], [X(a), top(a), z], [0, 0, d], '#fff', [
          ...at(A.coat, u(a), 0),
          ...at(A.coat, u(b), 0),
          ...at(A.coat, u(b), (top(b) - y0) / 4.2),
          ...at(A.coat, u(a), (top(a) - y0) / 4.2),
        ]);
        // the raised rim
        const f = z + d * 0.07;
        B.quad(
          M,
          [X(a), top(a) - 0.16, f],
          [X(b), top(b) - 0.16, f],
          [X(b), top(b), f],
          [X(a), top(a), f],
          [0, 0, d],
          '#ffe6dc',
          uvOf(A.coat, 90),
        );
        B.quad(
          M,
          [X(a), top(a) - 0.16, z],
          [X(b), top(b) - 0.16, z],
          [X(b), top(b) - 0.16, f],
          [X(a), top(a) - 0.16, f],
          [0, -1, 0],
          '#b08a80',
          uvOf(A.coat, 90),
        );
      }
      B.quad(
        M,
        [X(a), top(a), z0 - 0.07],
        [X(b), top(b), z0 - 0.07],
        [X(b), top(b), z1 + 0.07],
        [X(a), top(a), z1 + 0.07],
        [s * a, 1, 0],
        '#ffe6dc',
        uvOf(A.coat, 90),
      );
    }
  for (const s of [-1, 1]) face(B, x + (s * w) / 2, z0, x + (s * w) / 2, z1, y0, y0, y1, y1, [s, 0, 0], '#e0d0ca');
}
const BACK = [-3.3, -1.95];
function stone(B, low) {
  const [z0, z1] = BACK;
  block(B, -3.65, 3.65, z0, z1, -1.5, 6.4, '#eadcd8');
  for (const x of [-2.55, 0, 2.55]) merlon(B, x, z0, z1, 6.4, 10.2, 2.05);
  if (low) return block(B, -3.7, 3.7, -2, 2.4, -1.5, 1.9);
  // the plinth: words in front, courses round it
  B.quad(M, [-3.7, 0.05, 2.4], [3.7, 0.05, 2.4], [3.7, 1.9, 2.4], [-3.7, 1.9, 2.4], [0, 0, 1], '#fff', uvOf(A.plinth));
  B.quad(
    M,
    [-3.7, -1.5, 2.39],
    [3.7, -1.5, 2.39],
    [3.7, 0.06, 2.39],
    [-3.7, 0.06, 2.39],
    [0, 0, 1],
    '#ddd',
    uvOf(A.coat, 40),
  );
  for (const s of [-1, 1]) face(B, s * 3.7, z1, s * 3.7, 2.4, -1.5, -1.5, 1.9, 1.9, [s, 0, 0]);
  B.quad(M, [-3.7, 1.9, 2.4], [3.7, 1.9, 2.4], [3.7, 1.9, z1], [-3.7, 1.9, z1], [0, 1, 0], '#fff', uvOf(A.coat, 6));
}

/* ---------- the ground: height of the pavement above the terrain ---------- */
const lift = (z) => 0.07 + 0.25 * max(0, min(1, (z - 46) / 18));
const world = (x, z) => [OX + x * cos(YAW) + z * sin(YAW), OZ - x * sin(YAW) + z * cos(YAW)];
const here = (X, Z) => [(X - OX) * cos(YAW) - (Z - OZ) * sin(YAW), (X - OX) * sin(YAW) + (Z - OZ) * cos(YAW)];
function paving(B, g, region, x0, x1, z0, z1, up, size) {
  const n = max(1, Math.round((x1 - x0) / size)),
    m = max(1, Math.round((z1 - z0) / size)),
    X = (i) => x0 + ((x1 - x0) * i) / n,
    Z = (j) => z0 + ((z1 - z0) * j) / m,
    p = (i, j) => [X(i), g(X(i), Z(j)) + KERB + up(Z(j)), Z(j)];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      B.quad(M, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [0, 1, 0], '#fff', uvOf(region, 0.6));
}
/* flowers along the foot of a wall: a low bank, red behind and white in front */
function flowers(B, g, x0, z0, x1, z1, nx, nz_) {
  const n = Math.round(hypot(x1 - x0, z1 - z0) / 3.2),
    prof = [
      [1.05, -0.02, 0],
      [0.98, 0.16, 0.16],
      [0.72, 0.46, 0.6],
      [0.1, 0.5, 1],
    ];
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const P = (t, [d, h]) => {
          const x = x0 + (x1 - x0) * t + nx * d,
            z = z0 + (z1 - z0) * t + nz_ * d;
          return [x, g(x, z) + KERB + h, z];
        },
        [a, b] = [prof[k], prof[k + 1]];
      B.quad(M, P(i / n, a), P((i + 1) / n, a), P((i + 1) / n, b), P(i / n, b), [nx, 1.2, nz_], '#fff', [
        ...at(A.bed, 0, a[2]),
        ...at(A.bed, 1, a[2]),
        ...at(A.bed, 1, b[2]),
        ...at(A.bed, 0, b[2]),
      ]);
    }
}
/* foliage: sheets of painted spray. c a point, [a, b] half axes, k the light */
function sprig(B, c, a, b, n, color, region) {
  const p = (e, f) => [0, 1, 2].map((q) => c[q] + a[q] * e + b[q] * f);
  B.quad(LEAF, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), n, color, uvOf(region, 1));
  // lit like the crown it belongs to, not like the flat card it is: cards seen from below came out black
  const [, , k, s] = B.tf,
    N = B.buf(LEAF, B.tf[0], B.tf[1]).n,
    l = hypot(...n);
  for (let i = N.length - 12; i < N.length; i += 3) {
    N[i] = (n[0] * k + n[2] * s) / l;
    N[i + 1] = n[1] / l;
    N[i + 2] = (n[2] * k - n[0] * s) / l;
  }
}
const tone = (c, k) => {
  const n = parseInt(c.slice(1), 16);
  return `rgb(${[16, 8, 0].map((q) => min(255, Math.round(((n >> q) & 255) * k))).join()})`;
};
/* a clipped juniper: a rough egg; or a young spruce */
function bush(B, g, x, z, r, h, spruce) {
  const y = g(x, z) + KERB;
  if (spruce) return tree(B, g, x, z, h * 1.15, 'spruce', 18, r / (h * 1.15 * 0.24));
  const C = ['#40542f', '#485e35', '#394c2a'],
    n = 11,
    R = [0.7, 0.94, 1, 0.93, 0.72, 0.4, 0.02],
    p = (i, j) => {
      const a = (((j % n) + (i % 2) / 2 + (j >= n ? n : 0)) / n) * 2 * PI,
        k = r * 0.84 * R[i] * (1 + 0.16 * nz((j % n) * 2.7 + x, i * 2.3));
      return [x + cos(a) * k, y + (h * i) / 6 - (i ? 0 : 0.1), z + sin(a) * k];
    };
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) / n) * 2 * PI;
      B.quad(
        'plain',
        p(i, j),
        p(i, j + 1),
        p(i + 1, j + 1),
        p(i + 1, j),
        [cos(a), 0.4, sin(a)],
        C[(i * i * 3 + j * j * 7 + i * j) % 3],
      );
    }
  // a fringe breaks the hard outline
  for (let k = 0; k < 22; k++) {
    const a = k * 2.4 + x,
      v = (k + 0.5) / 22,
      q = r * (0.95 - 0.6 * v * v);
    sprig(
      B,
      [x + cos(a) * q, y + h * (0.12 + 0.8 * v), z + sin(a) * q],
      [-sin(a) * r * 0.62, 0, cos(a) * r * 0.62],
      [cos(a) * -r * 0.18, r * 0.5, sin(a) * -r * 0.18],
      [cos(a), 0.6, sin(a)],
      '#6f8d52',
      A.needles,
    );
  }
}
/* the tall trees: `pine` bare to two thirds with a loose crown, `spruce` a cone to the ground, `fir` the dense old
   conifers behind the northern wall, `elm` a high round crown on a forked trunk */
function tree(B, g, x, z, h, kind, n = 15, wide = 1, low = 0.14) {
  const y = g(x, z),
    [foot, top, R, c, region, bark] = {
      pine: [0.6, 1, 0.15, '#6f8f58', A.needles, '#9a6c4e'],
      fir: [low, 0.98, 0.19, '#5f8058', A.needles, '#6d5a4d'],
      spruce: [0.04, 0.96, 0.24, '#5d8068', A.needles, '#6d5a4d'],
      elm: [0.3, 0.97, 0.29, '#88a354', A.leaves, '#4a4038'],
    }[kind],
    cone = kind === 'spruce' || kind === 'fir',
    r0 = min(0.33, h * 0.018);
  B.lathe(
    'plain',
    x,
    z,
    [
      [r0 * 1.3, y - 0.3],
      [r0 * 0.85, y + h * 0.3],
      // it ends inside the crown
      [r0 * (cone ? 0.35 : 0.3), y + h * { elm: 0.75, pine: 0.88, fir: 0.62, spruce: 0.62 }[kind]],
    ],
    6,
    bark,
    (i, j) => (kind === 'pine' && !j ? '#6d5a4d' : bark),
  );
  // three upright cards crossed: they close the crown to a point and hide the trunk
  if (cone)
    for (let k = 0; k < 3; k++) {
      const a = (k * PI) / 3 + x + z,
        w = h * R * wide * 0.8,
        b = (h * (1.01 - foot)) / 2;
      sprig(
        B,
        [x, y + h * foot + b, z],
        [cos(a) * w, 0, sin(a) * w],
        [0, b, 0],
        [-sin(a), 0.5, cos(a)],
        tone(c, 0.95),
        A.cone,
      );
    }
  for (let k = 0; k < n; k++) {
    const v = (k + 0.5) / n,
      a = k * 2.39996 + x * 3 + z,
      q =
        h *
        R *
        wide *
        (cone ? (1 - v) ** (kind === 'fir' ? 0.6 : 1) * 0.72 : sin(PI * (0.14 + 0.8 * v)) * (k % 4 ? 0.85 : 0.35)),
      s = h * R * wide * (cone ? 0.72 * (1.12 - v) + 0.1 : 0.62) * (0.9 + 0.2 * nz(k * 1.7, x)) * (n < 19 ? 1.12 : 1),
      o = [cos(a), 0, sin(a)],
      c0 = [x + o[0] * q, y + h * (foot + (top - foot) * v * (cone ? 0.93 : 1)) - (cone ? s * 0.2 : 0), z + o[2] * q],
      tilt = cone ? -0.5 : 0.9 * nz(k * 2.3, z, x);
    sprig(
      B,
      c0,
      [-o[2] * s, cone ? 0 : 0.4 * s * nz(k * 3.1, x), o[0] * s],
      [o[0] * s * 0.75, (cone ? -0.55 : 0.55 + tilt * 0.4) * s, o[2] * s * 0.75],
      [o[0], cone ? 0.75 : 0.55 + v, o[2]],
      tone(c, (0.82 + 0.36 * v) * (kind !== 'spruce' && k % 4 === 0 ? 0.88 : 1) * (0.92 + 0.16 * abs(nz(k * 5.1, z)))),
      region,
    );
  }
}
/* the dark green wall of photo1: two close rows behind each side wall and round the back of the monument, with a gap of sky
   over the slabs. from, to: the stretch of z that belongs to the calling model; oz its own origin */
function grove(B, g, from, to, oz, n) {
  const put = (x, z, h, kind, low) => z >= from && z < to && tree(B, g, x, z - oz, h, kind, n, 1, low);
  for (const s of [-1, 1])
    for (let i = 0; i < 19; i++)
      for (const row of [0, 1]) {
        const l = i * 4.7 + row * 2.3 + 1.1 * nz(i * 3.3, s, row),
          d = (row ? 7.8 : 3.6) + 0.9 * nz(i * 2.1, s + 4, row),
          turn = TURNZ - WEST,
          q = max(0, l - turn),
          x = (s < 0 ? LEFT : RIGHT) + s * (q * Math.SQRT1_2 + d * (q ? Math.SQRT1_2 : 1)),
          z = min(TURNZ, WEST + l) + q * Math.SQRT1_2 - (q ? d * Math.SQRT1_2 : 0),
          t = nz(i * 1.9, s * 5, row + 2);
        // conifers in the north, more elms in the south
        put(
          x,
          z,
          17 + 4 * abs(nz(i, row, s)) + row * 1.5,
          s > 0 ? (t < -0.25 ? 'pine' : 'fir') : t < 0.1 ? 'elm' : 'fir',
          row ? 0.14 : 0.29,
        );
      }
  for (const [x, z, h, kind] of [
    [-7.2, -8.5, 17, 'fir'],
    [-12.2, -9, 20, 'elm'],
    [-9, -16, 19, 'elm'],
    [7.6, -9, 16, 'fir'],
    [12.4, -11, 19, 'pine'],
    [9.2, -17, 18, 'fir'],
    [-15, -20, 19, 'elm'],
    [15, -21, 20, 'fir'],
    // the tall one on the lawn before the years of the south wall
    [-15.3, 47.5, 19, 'elm'],
  ])
    put(x, z, h, kind);
}
function bowl(B, g, x, z) {
  const y = g(x, z) + KERB,
    ring = (r, h, bump) =>
      Array.from({ length: 15 }, (_, k) => {
        const t = ((k % 14) / 14) * 2 * PI,
          q = r * (1 + bump * nz((k % 14) * 1.7, x));
        return [x + cos(t) * q, y + h + bump * 0.5 * nz((k % 14) * 2.3, z), z + sin(t) * q];
      });
  B.lathe(
    'plain',
    x,
    z,
    [
      [0.38, y - 0.1],
      [0.34, y + 0.12],
      [0.55, y + 0.25],
      [0.82, y + 0.62],
      [0.86, y + 0.72],
      [0.74, y + 0.72],
    ],
    14,
    '#b39079',
  );
  skin(
    B,
    [ring(0.78, 0.68, 0), ring(0.62, 0.92, 0.3), ring(0.3, 1.04, 0.3), ring(0.01, 1.05, 0)],
    [x, y, z],
    null,
    A.bed,
    1.3,
  );
}

/* ---------- side walls ---------- */
const WALL = 2.75,
  GAP = 0.6,
  TH = 0.5,
  WEST = -16,
  TURNZ = 42,
  LEFT = -14.4,
  RIGHT = 12.9,
  WING = 19;
/* along the aisle, on short supports: s = -1 the south one, 1 the north one */
function sideWall(B, g, s, low) {
  const x = s < 0 ? LEFT : RIGHT,
    a = g(x, WEST) + KERB,
    b = g(x, TURNZ) + KERB,
    o = x + s * TH;
  face(B, x, WEST, x, TURNZ, a + GAP, b + GAP, a + WALL, b + WALL, [-s, 0, 0]);
  face(B, o, WEST, o, TURNZ, a + GAP, b + GAP, a + WALL, b + WALL, [s, 0, 0], '#ddd');
  face(B, x, WEST, o, WEST, a + GAP, a + GAP, a + WALL, a + WALL, [0, 0, -1]);
  const flat = (d, n, c) =>
    B.quad(M, [x, a + d, WEST], [o, a + d, WEST], [o, b + d, TURNZ], [x, b + d, TURNZ], n, c, uvOf(A.coat, 90));
  flat(WALL, [0, 1, 0], '#ffeee8');
  flat(GAP, [0, -1, 0], '#776660');
  if (low) return;
  for (let z = WEST + 1; z < TURNZ; z += 6.4) {
    const y = g(x, z) + KERB;
    block(B, min(x, o) + 0.06, max(x, o) - 0.06, z - 0.5, z + 0.5, y - 0.9, y + GAP + 0.05, '#c9b8b2');
  }
  // two lines of raised letters, 24 m, starting five metres from the bend
  const z0 = 10.5,
    z1 = 35.5,
    y = (z) => a + ((b - a) * (z - WEST)) / (TURNZ - WEST),
    f = x - s * 0.02,
    [l, r] = s < 0 ? [z1, z0] : [z0, z1];
  for (const h of [0, 1]) {
    const p = l + ((r - l) * h) / 2,
      q = l + ((r - l) * (h + 1)) / 2;
    B.quad(
      M,
      [f, y(p) + 0.95, p],
      [f, y(q) + 0.95, q],
      [f, y(q) + 2.5, q],
      [f, y(p) + 2.5, p],
      [-s, 0, 0],
      '#fff',
      uvOf((s < 0 ? [A.ru0, A.ru1] : [A.kz0, A.kz1])[h]),
    );
  }
  flowers(B, g, x, WEST + 2, x, TURNZ, -s, 0);
}

/* the wings are drawn in their own frame: q metres from the bend outwards, z towards the viewer.
   X() puts a distance from the bend on the viewer's axis: to the right in the north, to the left in the south */
function wing(B, s, g, low) {
  const G = (q, z = 0) => g(s * q, z),
    lo = min(G(0), G(WING)) - 1.2,
    top = G(0) + KERB + WALL,
    end = G(WING) + KERB + WALL,
    part_ = 5.6,
    at_ = (q) => top + ((end - top) * q) / WING;
  const f = (q0, q1, y0a, y0b, z, n, c) => face(B, s * q0, z, s * q1, z, y0a, y0b, at_(q0), at_(q1), [0, 0, n], c);
  const gap = (q) => at_(q) - WALL + GAP;
  f(0, part_, gap(0), gap(part_), 0, 1);
  f(0, part_, gap(0), gap(part_), -TH, -1, '#ddd');
  f(part_, WING, lo, lo, 0, 1);
  f(part_, WING, lo, lo, -TH, -1, '#ddd');
  face(B, s * WING, -TH, s * WING, 0, lo, lo, end, end, [s, 0, 0]);
  face(B, s * part_, -TH, s * part_, 0, lo, lo, gap(part_), gap(part_), [-s, 0, 0], '#998');
  B.quad(
    M,
    [0, top, 0],
    [s * WING, end, 0],
    [s * WING, end, -TH],
    [0, top, -TH],
    [0, 1, 0],
    '#ffeee8',
    uvOf(A.coat, 90),
  );
  if (low) return;
  B.quad(
    M,
    [0, gap(0), 0],
    [s * part_, gap(part_), 0],
    [s * part_, gap(part_), -TH],
    [0, gap(0), -TH],
    [0, -1, 0],
    '#776660',
    uvOf(A.coat, 90),
  );
  block(B, s * 0.7 - 0.5, s * 0.7 + 0.5, -TH + 0.06, -0.06, lo, gap(0.7) + 0.05, '#c9b8b2');
  const c = 3.1,
    y = at_(c) - 1.75;
  B.quad(
    M,
    [s * c - 2.1, y, 0.03],
    [s * c + 2.1, y, 0.03],
    [s * c + 2.1, y + 1.06, 0.03],
    [s * c - 2.1, y + 1.06, 0.03],
    [0, 0, 1],
    '#fff',
    uvOf(s < 0 ? A.y17 : A.y41),
  );
  flowers(B, (a, b) => g(a, b), 0, 0.1, s * 7, 0.1, 0, 1);
  flowers(B, (a, b) => g(a, b), s * 7, 1.5, s * WING, 1.5, 0, 1);
}
/* north: a horn, a great head in a close helmet, three faces, a banner. Outlines are read off photo3: 1 unit is 4.3 mm */
const q = (x, y) => [7.38 + x * 0.00432, 4.65 - y * 0.00432];
// the profile head towers over the others: drawn a fifth larger from the root of its neck
const big = (x, y) => [1000 + (x - 1000) * 1.2, 330 + (y - 330) * 1.2];
const relief = () => {
  const Q = (s) => s.split(' ').map((p) => q(...p.split(',').map(Number))),
    T = (...pts) => pts.map(([x, y, z, r, d]) => [...q(x, y), z, r, d ?? r]),
    S = [],
    cloth =
      (a, fx, fy, tilt = 0) =>
      (x, y, z) =>
        a * crease(x * fx + 5, (y + tilt * x) * fy + 0.35 * nz(x * 1.3, y * 0.8), z * 0.6);
  // the ground behind all, the chest with its lapels; the cloak of the first man is a form of its own
  plate(S, Q('150,690 260,640 450,600 700,500 700,860 330,860 95,850 100,790'), -0.25, 0.2, {
    fold: cloth(0.14, 1.5, 1.6),
  });
  plate(
    S,
    Q(
      '390,360 620,345 770,340 865,350 1055,400 1190,448 1290,470 1360,640 1300,800 1015,800 1015,1350 878,1350 878,700 700,560',
    ),
    -0.25,
    0.42,
    { swell: 0.42, fold: cloth(0.05, 1.2, 1.2) },
  );
  plate(S, Q('870,350 1060,330 1060,405 940,515 860,395'), 0.2, 0.72, { swell: 0.1, r: 0.04, k: 0.02 });
  plate(S, Q('770,425 865,395 945,515 990,545 1008,592 958,628 870,560'), 0.3, 0.86, { r: 0.03, k: 0.02 });
  plate(S, Q('880,632 962,650 972,712 930,732 890,690'), 0.3, 0.8, { r: 0.03, k: 0.02 });
  // the arm that lifts the horn, and the one with the weapon in a wide sleeve
  tube(S, T([760, 430, 0.35, 0.42], [600, 430, 0.5, 0.4], [545, 330, 0.55, 0.3]), { k: 0.1, rough: 0.09 });
  tube(S, T([1600, 760, 0.35, 0.3], [1450, 700, 0.6, 0.36], [1330, 640, 0.75, 0.27]), { k: 0.06, rough: 0.06 });
  // hair in waves over the bandage
  for (const [a, b, c] of [
    [
      [380, 500, 0.8],
      [450, 400, 1.0],
      [600, 390, 0.95],
    ],
    [
      [470, 420, 1.05],
      [600, 410, 1.15],
      [695, 500, 0.9],
    ],
    [
      [560, 450, 1.15],
      [660, 480, 1.1],
      [690, 560, 0.8],
    ],
  ])
    tube(S, T([...a, 0.12, 0.2], [...b, 0.2, 0.22], [...c, 0.09, 0.16]), { k: 0.05, rough: 0.09, freq: 3 });
  // the banner streams to the right in long waves
  plate(
    S,
    Q(
      '1200,440 1310,382 1480,375 1650,370 1660,333 1890,342 1862,385 1872,445 1825,482 1876,520 1860,605 1800,642 1702,660 1706,740 1655,785 1330,785 1290,600',
    ),
    -0.25,
    0.3,
    {
      r: 0.05,
      fold: (x, y) => {
        const u = y * 7.2 + 0.9 * sin(x * 1.15 + 0.4) + 1.1 * nz(x * 0.7, y * 1.2, 2);
        return 0.17 * (0.9 - abs(sin(u * 0.5)) * 1.5) + 0.05 * crease(x * 1.4, y * 4);
      },
    },
  );
  // cloth flying over the horn
  plate(
    S,
    Q('248,112 400,108 425,62 520,72 640,130 708,185 680,222 620,205 480,195 400,168 345,142 288,168'),
    0.05,
    0.5,
    {
      r: 0.05,
      fold: cloth(0.13, 1.1, 3.4, 0.35),
    },
  );
  const all = [],
    // inside the wall
    hidden = (x, y, z) => z < 0 && y < 2.6;

  // the great head, in profile: helmet cut off straight at the back, two straps, a neck; the face is a head turned aside
  const K = [],
    Q_ = (s) => s.split(' ').map((p) => q(...big(...p.split(',').map(Number))));
  plate(K, Q_('870,330 1062,300 1058,420 940,520 866,400'), -0.05, 0.5, { swell: 0.12, r: 0.05, hard: 0.06 });
  plate(
    K,
    Q_('846,158 852,112 885,68 950,38 1040,26 1142,24 1150,62 1122,96 1118,182 1000,210 942,216 936,176 905,166'),
    -0.12,
    0.7,
    {
      swell: 0.26,
      r: 0.16,
      k: 0.02,
      hard: 0.06,
    },
  );
  plate(K, Q_('1005,78 1142,24 1152,82 1090,86'), 0, 0.9, { r: 0.03, k: 0.03, hard: 0.06 });
  plate(K, Q_('942,236 1075,205 1172,180 1172,234 1160,282 1086,276 1068,250 968,268'), -0.1, 0.84, {
    r: 0.03,
    k: 0.02,
    hard: 0.06,
  });
  plate(K, Q_('830,312 900,288 1066,250 1078,314 990,324 836,344'), -0.1, 0.9, { r: 0.03, k: 0.02, hard: 0.06 });
  all.push(...S, ...K);
  return [S, K, { all, hidden }];
};
/* the west end: a soft cap whose cloth streams away to the left in torn layers, one over the other */
FORMS.cloak = () => {
  const S = [],
    Q = (s) => s.split(' ').map((p) => q(...p.split(',').map(Number))),
    // long folds along the cloth
    fold = (n) => (x, y) =>
      0.09 * pleat((y - 0.22 * x) * 4.3 + 0.7 * nz(x * 1.1, y * 1.3, n), n) + 0.035 * plates(x * 2.4, y * 3.4, n + 5);
  const o = { swell: 0.1, r: 0.04, k: 0.02, hard: 0.95 };
  plate(S, Q('14,700 30,640 200,610 330,600 330,880 82,880 78,812 14,790 4,765 22,740'), -0.2, 0.48, {
    ...o,
    fold: fold(41),
  });
  plate(
    S,
    Q('0,648 18,628 58,606 110,583 200,578 300,560 440,566 450,628 400,640 270,650 215,672 170,682 22,680'),
    -0.2,
    0.78,
    { ...o, fold: fold(47) },
  );
  plate(S, Q('130,592 260,556 300,552 425,560 432,618 330,628 240,632 180,640'), 0, 1.16, { ...o, fold: fold(53) });
  // cloth falling beside his face
  plate(S, Q('215,650 270,640 262,760 285,880 205,880 232,770'), 0, 0.62, {
    ...o,
    fold: (x) => 0.09 * pleat(x * 5, 3),
  });
  return [S, [7.1, 9.6, 0.7, 2.6, -0.4, 1.7], 0.085, 700, { hidden: (x, y, z) => z < -0.05 }];
};
FORMS.horn = () => {
  const [S, , o] = relief();
  return [S, [7.2, 15.8, -1.4, 4.6, -0.6, 1.6], 0.13, 1500, o];
};
FORMS.profile = () => {
  const [, K, o] = relief();
  return [K, [10.6, 12.9, 2.3, 5.2, -0.3, 1.5], 0.07, 1000, o];
};

function trumpeters(B, y0) {
  sculpt(B, 'horn', y0);
  sculpt(B, 'profile', y0);
  sculpt(B, 'cloak', y0);
  const q_ = (x, y) => [7.38 + x * 0.00432, y0 + 4.65 - y * 0.00432];
  head(B, posed([...q_(...big(966, 194)), 0.28], 0.63, -1.42, 0, 0), 'dome', 1, true);
  head(B, posed([...q_(352, 668), 0.72], 0.55, 0.45, -0.3, 0.1), 'soft', 1, true);
  head(B, posed([...q_(568, 592), 0.98], 0.6, 0.2, -0.25, -0.5), 'band', 1, true);
  head(B, posed([...q_(772, 652), 0.98], 0.62, 0.14, -0.2, -0.1), 'hair', 1, true);
  // horn and hand
  const L = (pts, seg, t) =>
    limb(
      B,
      pts.map(([x, y, z, r]) => [...q_(x, y), z, r]),
      seg,
      0,
      t,
    );
  L(
    [
      [762, 258, 0.6, 0.1],
      [640, 256, 0.6, 0.11],
      [500, 250, 0.6, 0.16],
      [430, 248, 0.6, 0.25],
      [385, 248, 0.6, 0.38],
      [356, 248, 0.6, 0.5],
      [346, 248, 0.6, 0.5],
    ],
    9,
    1.05,
  );
  hand(B, posed([...q_(555, 262), 0.68], 0.56, 0, 0, 1.45));
  // a broad flat-sided weapon with a square end in his other fist
  const at3 = (x, y, z) => [...q_(x, y), z];
  bar(B, at3(1288, 590, 0.86), at3(1428, 332, 0.8), 0.27, 0.26, '#f4efe8');
  bar(B, at3(1452, 384, 0.8), at3(1466, 360, 0.8), 0.13, 0.16, '#d8d0c8');
  bar(B, at3(1262, 606, 0.86), at3(1328, 484, 0.84), 0.42, 0.34, '#e4dcd2');
  bar(B, at3(1118, 812, 0.86), at3(1228, 672, 0.86), 0.34, 0.22, '#e4dcd2');
  hand(B, posed([...q_(1268, 622), 1.0], 0.6, 0, 0, 0.55));
  // stepped blocks with a narrow slot
  const b = (x0, x1, h) => block(B, x0, x1, -0.1, 1.55, y0 - 1.6, y0 + h);
  b(7.25, 8.75, 1.0);
  b(8.75, 10.25, 1.4);
  b(10.25, 11.25, 1.02);
  b(11.7, 14.5, 1.3);
  b(14.5, 15.0, 1.02);
  b(15.0, 15.4, 0.74);
}
/* a horse's head and neck; T: x is where it looks, y up */
function horse(B, T, tint = 1) {
  const P = (pts) => pts.map((p) => [...T(p), p[3] * T.s, (p[4] ?? p[3]) * T.s]);
  limb(
    B,
    P([
      [-1.3, -2.3, 0, 1.15, 0.62],
      [-0.85, -1.2, 0.05, 0.86, 0.52],
      [-0.45, -0.2, 0.1, 0.62, 0.42],
      [-0.1, 0.35, 0.12, 0.46, 0.36],
    ]),
    10,
    0.05,
    tint,
  );
  limb(
    B,
    P([
      [-0.35, 0.3, 0.12, 0.42, 0.36],
      [0.25, 0.12, 0.15, 0.46, 0.38],
      [0.8, -0.2, 0.15, 0.32, 0.28],
      [1.25, -0.45, 0.15, 0.27, 0.24],
      [1.45, -0.55, 0.15, 0.16],
    ]),
    10,
    0.03,
    tint,
  );
  limb(
    B,
    P([
      [0.75, -0.42, 0.15, 0.14],
      [1.2, -0.75, 0.15, 0.13, 0.17],
    ]),
    6,
    0,
    tint * 0.8,
  );
  for (const z of [-0.14, 0.36])
    limb(
      B,
      P([
        [-0.25, 0.55, z, 0.13],
        [-0.16, 1.0, z, 0.03],
      ]),
      6,
      0,
      tint,
    );
  // cropped mane: one ragged crest
  limb(
    B,
    P(
      [0, 1, 2, 3, 4, 5].map((i) => {
        const t = i / 5;
        return [-0.4 - 1.35 * t, 0.72 - 1.75 * t, 0.08, 0.3 - 0.08 * (i % 2), 0.12];
      }),
    ),
    6,
    0.16,
    tint * 0.85,
  );
}
/* the cloth behind the horses */
FORMS.cloth = () => {
  const S = [],
    pl = (P) =>
      plate(S, P, -0.22, 0.05, {
        swell: 0.3,
        hard: 1,
        fold: (x, y, z) => 0.22 * crease(x * 1.3 + y * 0.5, y * 0.8, z),
      });
  pl([
    [-15.6, 0.8],
    [-15.6, 2.4],
    [-15.0, 3.6],
    [-14.0, 4.0],
    [-13.2, 3.0],
    [-12.6, 1.8],
    [-12.4, 0.8],
  ]);
  pl([
    [-13.0, 0.8],
    [-12.8, 2.6],
    [-11.8, 3.3],
    [-10.6, 3.3],
    [-9.8, 2.6],
    [-9.2, 1.6],
    [-9.0, 0.8],
  ]);
  return [S, [-16.4, -8.2, -0.1, 4.6, -0.8, 1], 0.2, 450, { hidden: (x, y, z) => z < 0 && y < 2.6 }];
};
/* south: a young soldier who leads the horses of his fallen friends. ESTIMATED: only the end of the last horse is on a photo
   (photo1); the rest follows the name and the description of the work */
function oath(B, y0) {
  const L = (pts, seg, c, t) =>
      limb(
        B,
        pts.map((p) => [p[0], y0 + p[1], ...p.slice(2)]),
        seg,
        c,
        t,
      ),
    H_ = (x, y, z, s, roll = 0) => posed([x, y0 + y, z], s, 0, 0, roll);
  sculpt(B, 'cloth', y0);
  horse(B, H_(-13.0, 3.75, 0.45, 0.95));
  // a young soldier on foot in a greatcoat: shoulders, a low soft cap, his face to the visitor and a little to the axis
  L(
    [
      [-11.05, 0.9, 0.25, 0.86, 0.52],
      [-11.05, 1.9, 0.3, 0.72, 0.5],
      [-11.0, 2.7, 0.32, 0.8, 0.5],
      [-10.95, 3.02, 0.3, 0.6, 0.4],
      [-10.95, 3.2, 0.3, 0.3, 0.3],
    ],
    9,
    0.08,
  );
  head(B, posed([-10.92, y0 + 3.78, 0.42], 0.5, 0.35, -0.08, 0), 'soft', 1, true);
  // a turned-down collar and a belt
  for (const s of [-1, 1])
    L(
      [
        [-10.95 + s * 0.36, 3.2, 0.42, 0.15, 0.13],
        [-10.95 + s * 0.09, 2.9, 0.78, 0.13, 0.08],
      ],
      6,
      0,
      1.1,
    );
  bar(B, [-11.75, y0 + 1.88, 0.62], [-10.35, y0 + 1.88, 0.62], 0.2, 0.42, '#f0e8de');
  // both arms, a fist at each end, and the reins that run from the fists to the bits of the two horses
  L(
    [
      [-11.65, 2.85, 0.3, 0.33],
      [-11.95, 2.2, 0.75, 0.29],
      [-11.55, 2.3, 1.2, 0.2],
    ],
    8,
    0.08,
  );
  L(
    [
      [-10.3, 2.85, 0.3, 0.33],
      [-10.0, 2.15, 0.7, 0.29],
      [-9.85, 2.2, 1.2, 0.2],
    ],
    8,
    0.08,
  );
  hand(B, posed([-11.45, y0 + 2.38, 1.32], 0.36, 0, 0, 0.25));
  hand(B, posed([-9.75, y0 + 2.28, 1.3], 0.36, 0, 0, 0.35));
  const strap = (...p) =>
    L(
      p.map(([x, y, z]) => [x, y, z, 0.055, 0.04]),
      5,
      0,
      1.3,
    );
  strap([-11.42, 2.4, 1.45], [-11.6, 2.9, 1.25], [-11.95, 3.32, 0.9]);
  strap([-11.45, 2.3, 1.45], [-11.5, 1.75, 1.35], [-11.4, 1.2, 1.2]);
  strap([-9.72, 2.3, 1.42], [-8.9, 1.98, 1.15], [-7.78, 1.8, 0.78]);
  strap([-9.75, 2.2, 1.42], [-9.85, 1.6, 1.35], [-9.8, 1.0, 1.2]);
  // bridles: a cheek strap and a band round the nose
  strap([-13.05, 4.45, 0.92], [-12.45, 3.85, 1.0], [-11.98, 3.36, 0.88]);
  strap([-8.6, 2.65, 0.7], [-8.1, 2.15, 0.78], [-7.74, 1.8, 0.7]);
  // the second horse looks over his shoulder from behind, the third stands before the wall further right
  horse(B, H_(-9.75, 3.05, -0.02, 0.66, 0.12), 0.85);
  horse(B, H_(-8.35, 2.15, 0.35, 0.78, 0.15));
  const b = (x0, x1, h, z = 1.45) => block(B, x0, x1, -0.1, z, y0 - 1.6, y0 + h);
  b(-15.8, -12.7, 1.0);
  b(-12.6, -10.1, 1.0);
  b(-9.0, -8.0, 0.75);
  b(-8.0, -7.2, 0.45);
}

/* ---------- the flame ---------- */
const SLAB = [-3.3, 1.9, 12.6, 37.6],
  FIRE = [-0.7, 29];
function platform(B, g, low) {
  const [x0, x1, z0, z1] = SLAB,
    y = (z) => g(-0.7, z) + KERB + 0.36,
    a = y(z0),
    b = y(z1),
    top = (X0, X1, Z0, Z1, up, region, n, m) => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const p = (u, v) => {
            const z = Z0 + ((Z1 - Z0) * v) / m;
            return [X0 + ((X1 - X0) * u) / n, a + ((b - a) * (z - z0)) / (z1 - z0) + up, z];
          };
          B.quad(M, p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j), [0, 1, 0], '#fff', uvOf(region));
        }
    };
  top(x0, x1, z0, z1, 0, A.slab, 2, 9);
  const side = (X0, Z0, X1, Z1, n) =>
    face(
      B,
      X0,
      Z0,
      X1,
      Z1,
      min(a, b) - 1.2,
      min(a, b) - 1.2,
      Z0 === z0 ? a : b,
      Z1 === z0 ? a : b,
      n,
      '#ccc',
      A.slab,
      2.6,
    );
  side(x0, z0, x0, z1, [-1, 0, 0]);
  side(x1, z0, x1, z1, [1, 0, 0]);
  side(x0, z1, x1, z1, [0, 0, 1]);
  side(x0, z0, x1, z0, [0, 0, -1]);
  if (low) return;
  // the leaning red stone with the names, floating on a dark foot
  const Y = y(17);
  block(B, -1.25, -0.15, 15.6, 18.6, Y - 0.1, Y + 0.12, '#444', A.dark, 9);
  const h0 = Y + 0.85,
    h1 = Y + 0.5,
    X0 = -1.45,
    X1 = 0.05,
    Z0 = 15.3,
    Z1 = 18.9,
    c = Y + 0.1;
  B.quad(M, [X0, h1, Z1], [X1, h1, Z1], [X1, h0, Z0], [X0, h0, Z0], [0, 1, 0], '#fff', uvOf(A.text));
  B.quad(M, [X0, c, Z1], [X1, c, Z1], [X1, h1, Z1], [X0, h1, Z1], [0, 0, 1], '#fff', uvOf(A.coat, 90));
  B.quad(M, [X0, c, Z0], [X1, c, Z0], [X1, h0, Z0], [X0, h0, Z0], [0, 0, -1], '#fff', uvOf(A.coat, 90));
  for (const x of [X0, X1])
    B.quad(M, [x, c, Z1], [x, c, Z0], [x, h0, Z0], [x, h1, Z1], [x - (X0 + X1) / 2, 0, 0], '#fff', uvOf(A.coat, 70));
  B.quad(M, [X0, c, Z1], [X1, c, Z1], [X1, c, Z0], [X0, c, Z0], [0, -1, 0], '#555', uvOf(A.dark));
  // grille, wreath, star, fire
  const [fx, fz] = FIRE,
    fy = y(fz);
  top(fx - 1.7, fx + 1.7, fz - 1.7, fz + 1.7, 0.03, A.grille, 1, 1);
  // a laurel wreath: a dark ring under three rows of overlapping leaves
  const round = (t, r, h) => [fx + sin(t) * r, fy + h, fz + cos(t) * r];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 2 * PI,
      b = ((i + 1) / 20) * 2 * PI;
    for (const [r0, h0, r1, h1] of [
      [1.62, 0.02, 1.52, 0.17],
      [1.52, 0.17, 1.14, 0.17],
      [1.14, 0.17, 1.04, 0.02],
    ])
      B.quad(
        M,
        round(a, r0, h0),
        round(b, r0, h0),
        round(b, r1, h1),
        round(a, r1, h1),
        [(r0 - 1.33) * sin(a), 0.4, (r0 - 1.33) * cos(a)],
        '#77695c',
        uvOf(A.leaf),
      );
  }
  for (const [r, h, side, d] of [
    [1.54, 0.13, 0.17, 0],
    [1.12, 0.13, -0.17, 0.4],
    [1.33, 0.22, 0.02, 0.7],
  ])
    for (let i = 0; i < 18; i++) {
      const t = ((i + d) / 18) * 2 * PI,
        l = 0.42 / r,
        tip = round(t + l, r + side, h + 0.1),
        foot = round(t, r - side * 0.3, h),
        mid = round(t + l * 0.45, r + side * 0.4, h + 0.13);
      for (const e of [-1, 1]) {
        const edge = round(t + l * 0.5, r + side * 0.4 + e * 0.12, h);
        B.quad(
          M,
          foot,
          edge,
          tip,
          mid,
          [0, 1, 0],
          ['#fff', '#e4d8cc', '#cdbfae'][(i + (e > 0 ? 1 : 0)) % 3],
          uvOf(A.leaf),
        );
      }
    }
  for (let i = 0; i < 10; i++) {
    const p = (k) => {
        const r = k % 2 ? 0.48 : 1.02,
          t = (k * PI) / 5;
        return [fx + sin(t) * r, fz + cos(t) * r];
      },
      [ax, az] = p(i),
      [bx, bz] = p(i + 1);
    B.quad(
      M,
      [ax, fy + 0.2, az],
      [bx, fy + 0.2, bz],
      [fx, fy + 0.42, fz],
      [fx, fy + 0.42, fz],
      [0, 1, 0],
      i % 2 ? '#fff' : '#cfcfcf',
      uvOf(A.gold),
    );
    B.quad(
      M,
      [ax, fy, az],
      [bx, fy, bz],
      [bx, fy + 0.2, bz],
      [ax, fy + 0.2, az],
      [ax + bx - 2 * fx, 0, az + bz - 2 * fz],
      '#999',
      uvOf(A.gold),
    );
  }
  B.cyl(M, fx, fy + 0.36, fz, 0.17, 0.1, '#222', 10, 0.2);
  // tongues of fire
  for (const [dx, dz, r, h] of [
    [0, 0, 0.17, 0.95],
    [0.07, 0.04, 0.11, 0.7],
    [-0.08, 0.03, 0.1, 0.55],
    [0, 0.05, 0.08, 0.45],
  ])
    skin(
      B,
      [0, 0.18, 0.42, 0.7, 1].map((t, i) =>
        Array.from({ length: 8 }, (_, k) => {
          const q = ((k % 7) / 7) * 2 * PI,
            R = r * [0.7, 1, 0.75, 0.4, 0.02][i],
            sway = 0.16 * sin(t * 5 + dx * 40) * t;
          return [
            fx + dx * (1 + t) + sway + cos(q) * R,
            fy + 0.44 + h * t,
            fz + dz + 0.1 * sin(t * 4 + dx * 9) * t + sin(q) * R,
          ];
        }),
      ),
      [fx, fy + 0.7, fz],
      () => 1,
      A.fire,
    );
}
/* the second black slab, to those who first opened the air routes of the country */
function airmen(B, g) {
  const y = g(7, 22.5) + KERB;
  block(B, 5.5, 8.4, 18.5, 26.5, y - 0.6, y + 0.3, '#fff', A.slab, 2.6);
  for (const [x0, x1, z0, z1, h0, h1] of [
    [5.9, 7.2, 19.2, 23, 0.75, 0.42],
    [6.7, 8.0, 22.2, 26, 0.7, 0.4],
  ]) {
    const a = y + h0,
      b = y + h1,
      c = y + 0.28;
    B.quad(M, [x0, b, z1], [x1, b, z1], [x1, a, z0], [x0, a, z0], [0, 1, 0], '#ddd', uvOf(A.dark));
    B.quad(M, [x0, c, z1], [x1, c, z1], [x1, b, z1], [x0, b, z1], [0, 0, 1], '#bbb', uvOf(A.dark));
    B.quad(M, [x0, c, z0], [x1, c, z0], [x1, a, z0], [x0, a, z0], [0, 0, -1], '#bbb', uvOf(A.dark));
    for (const x of [x0, x1])
      B.quad(M, [x, c, z1], [x, c, z0], [x, a, z0], [x, b, z1], [x - (x0 + x1) / 2, 0, 0], '#bbb', uvOf(A.dark));
  }
}

/* The map only says "wood" here, so its trees are scattered. Those that would stand on the lawns in front of the bronzes,
   inside the walls or in the rows of grove() go. The map's lawn also runs on under the paving: cut out, or its grass
   grows through the stones. */
const WOOD = new WeakSet();
const PAVED = [
  [-12.2, 10.6, 2.4, 67.9],
  [-28.2, 25.7, 68, 97.3],
  [-28.2, 18.8, 97.2, 122],
  [18.8, 27, 105.4, 122],
];
function clearing(cx, cz) {
  const c = W.city?.at(cx, cz),
    d = c?.d;
  if (!d || WOOD.has(d)) return;
  WOOD.add(d);
  d.trees = d.trees.filter((t) => {
    const [x, z] = here(c.x + t[0] / 10, c.z + t[1] / 10);
    // nobody sees far into the wood behind the rows of grove(): a quarter of the trees is enough there
    if (
      z > WEST - 9 &&
      z < 98 &&
      (x > RIGHT + 11.5 || x < LEFT - 11.5) &&
      abs(x) < 85 &&
      nz(t[0] * 0.37, t[1] * 0.41, 6) > -0.32
    )
      return false;
    if (z < WEST - 9 || z > 98 || x < -40 || x > 38) return true;
    if (x > LEFT - 2.6 && x < RIGHT + 2.6) return false;
    const q = x > 0 ? x - RIGHT : LEFT - x; // out from the bend
    if (z > 40 && z - TURNZ > q - 14 && z < 69) return false;
    if (z < 60 && q < 11.5) return false;
    if (x > 0 && z < 62) t[2] = 2;
    return true;
  });
  let f = d.ground.grass || [];
  for (const [x0, x1, z0, z1] of PAVED) {
    const e = 0.25,
      Q = [
        [x0 + e, z0 + e],
        [x1 - e, z0 + e],
        [x1 - e, z1 - e],
        [x0 + e, z1 - e],
      ].map(([x, z]) => world(x, z).map((v, i) => (v - (i ? c.z : c.x)) * 10)),
      out = [];
    for (let i = 0; i < f.length; i += 6) {
      let p = [
        [f[i], f[i + 1]],
        [f[i + 2], f[i + 3]],
        [f[i + 4], f[i + 5]],
      ];
      const keep = [];
      for (let k = 0; k < 4 && p.length > 2; k++) {
        const [a, b] = [Q[k], Q[(k + 1) % 4]],
          o = Q[(k + 2) % 4],
          D = ([x, z]) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]),
          w = sign(D(o)),
          half = (m) =>
            p.flatMap((v, j) => {
              const u = p[(j + 1) % p.length],
                h = D(v) * w * m,
                l = D(u) * w * m,
                t = h / (h - l);
              return [
                ...(h >= 0 ? [v] : []),
                ...(h * l < 0 ? [[v[0] + (u[0] - v[0]) * t, v[1] + (u[1] - v[1]) * t]] : []),
              ];
            });
        keep.push(half(-1));
        p = half(1);
      }
      // untouched if nothing of it lies on the paving
      if (p.length < 3) out.push(...f.slice(i, i + 6));
      else for (const k of keep) for (let j = 2; j < k.length; j++) out.push(...k[0], ...k[j - 1], ...k[j]);
    }
    f = out;
  }
  if (d.ground.grass) d.ground.grass = f;
  // the index by 8 m squares that chunks.js made before the cut
  const low = c.low?.grass;
  if (!low) return;
  low.clear();
  for (let i = 0; i < f.length; i += 6) {
    const X = [f[i], f[i + 2], f[i + 4]],
      Z = [f[i + 1], f[i + 3], f[i + 5]];
    for (let a = floor(min(...X) / 80); a <= floor(max(...X) / 80); a++)
      for (let b = floor(min(...Z) / 80); b <= floor(max(...Z) / 80); b++) {
        const k = a * 100 + b;
        (low.get(k) || low.set(k, []).get(k)).push(i);
      }
  }
}

/* ---------- three models: the squares of the map are built one at a time, and the memorial lies across two ---------- */
const E0 = world(0, 60); // origin of the eastern part
const EAST = (x, z) => [x, z - 60];
const monument = {
  id: 'panfilov-memorial',
  x: OX,
  z: OZ,
  yaw: YAW,
  from: 1975,
  skins: { w1458041579: null },
  facades: { [M]: sheet },
  /* level pieces, asked for once the heights are known */
  get floors() {
    const g = (x, z) => H(...world(x, z)) - H(OX, OZ),
      [x0, x1, z0, z1] = SLAB,
      F = [{ x0, x1, z0, z1, h0: g(-0.7, z0) + KERB + 0.36, h1: g(-0.7, z1) + KERB + 0.36 }];
    F.push({ x0: 5.5, x1: 8.4, z0: 18.5, z1: 26.5, h0: g(7, 22.5) + KERB + 0.3, h1: g(7, 22.5) + KERB + 0.3 });
    for (let x = -12.2; x < 10.5; x += 3.8)
      for (const [a, b] of [
        [2.4, 24],
        [24, 46],
        [46, 64],
        [64, 67.2],
      ])
        F.push({
          x0: x,
          x1: x + 3.8,
          z0: a,
          z1: b,
          h0: g(x + 1.9, a) + KERB + lift(a),
          h1: g(x + 1.9, b) + KERB + lift(b),
        });
    return F;
  },
  walls: [
    [-3.4, -3, 3.4, -3],
    [-3.4, 2.1, 3.4, 2.1],
    [-3.4, -3, -3.4, 2.1],
    [3.4, -3, 3.4, 2.1],
    [LEFT - 0.25, WEST, LEFT - 0.25, TURNZ],
    [RIGHT + 0.25, WEST, RIGHT + 0.25, TURNZ],
    ...[-1, 1].flatMap((s) => {
      const x = s < 0 ? LEFT : RIGHT,
        k = Math.SQRT1_2,
        P = (q, o) => [x + s * q * k - s * o * k, TURNZ + q * k + o * k];
      return [
        [...P(0, -0.25), ...P(WING, -0.25)],
        [...P(7.4, 1), ...P(15.4, 1)],
      ];
    }),
    [-1.1, 15.7, -1.1, 18.5],
    [-0.3, 15.7, -0.3, 18.5],
    [-0.7, 28.8, -0.7, 29.2],
    [9, 83, 9, 83.01],
    [13, 66.6, 26, 66.6],
    [-28, 66.6, -14.4, 66.6],
  ],
  build(B, { ground: g }) {
    settle();
    clearing(OX, OZ);
    stone(B);
    feat(B);
    paving(B, g, A.flags, -12.2, 10.6, 2.4, 40.4, lift, 3.8);
    platform(B, g);
    airmen(B, g);
    for (const s of [-1, 1]) sideWall(B, g, s);
    bush(B, g, 5.6, 1.6, 1.35, 2.6);
    bush(B, g, -5.4, 1.4, 1.2, 2.3, true);
    bush(B, g, -6.9, -1.8, 1.3, 3.6, true);
    bush(B, g, 5.6, -2.4, 1.5, 4.6, true);
    bush(B, g, 7.3, -0.6, 1.2, 3.2, true);
    for (const x of [-11, 10.9]) for (const z of [-3, 1]) bush(B, g, x + (z > 0 ? 0 : 0.5), z - 4, 0.9, 1.9, z > 0);
    bowl(B, g, -8, 3.4);
    bowl(B, g, 7.3, 3.4);
    tree(B, g, -8.3, -0.4, 19, 'pine');
    tree(B, g, -9, -1.3, 18, 'pine');
    grove(B, g, -99, 38, 0);
    // the alley of the 28 behind: small granite steles, shape estimated
    for (const x of [-65.3, -55.2, -45.1, -35.2, -24.5, 24.2, 38.5, 53.6, 64.6]) {
      const y = g(x, -30.4) + KERB;
      block(B, x - 0.45, x + 0.45, -30.75, -30.45, y - 0.4, y + 1.35);
      block(B, x - 0.6, x + 0.6, -30.9, -30.1, y - 0.4, y + 0.16, '#bbb');
    }
  },
  far(B, { ground: g }) {
    settle();
    clearing(OX, OZ);
    stone(B, true);
    sculpt(B, 'featFar');
    platform(B, g, true);
    grove(B, g, -99, 38, 0, 9);
    for (const s of [-1, 1]) sideWall(B, g, s, true);
  },
};
FORMS.oathFar = () => {
  const S = [];
  plate(
    S,
    [
      [-15.5, 1],
      [-15, 3.6],
      [-13, 4.4],
      [-10.8, 4.8],
      [-9.5, 2.6],
      [-7.2, 2],
      [-8, 1],
    ],
    -0.4,
    0.6,
  );
  return [S, [-16.5, -6.5, 0.4, 5.4, -0.9, 1.1], 0.4, 120];
};
FORMS.hornFar = () => {
  const [S, K] = relief();
  return [[...S, ...K], [7, 16, 0.4, 4.9, -0.9, 1.5], 0.3, 260];
};
const wings = (B, api, low) => {
  for (const s of [-1, 1]) {
    // corner of the wall, then a frame turned 45 degrees towards the axis
    const [x, z] = EAST(s < 0 ? LEFT : RIGHT, TURNZ),
      [X, Z] = api.out(x, z),
      a = YAW - (s * PI) / 4,
      base = H(...E0),
      g = (p, q) => H(X + p * cos(a) + q * sin(a), Z - p * sin(a) + q * cos(a)) - base;
    B.at(X, Z, a);
    wing(B, s, g, low);
    const y = g(s * 11, 0.7) + KERB;
    if (!low) (s < 0 ? oath : trumpeters)(B, y);
    else sculpt(B, s < 0 ? 'oathFar' : 'hornFar', y);
  }
  B.at(E0[0], E0[1], YAW);
};
const square = {
  id: 'panfilov-square',
  x: E0[0],
  z: E0[1],
  yaw: YAW,
  from: 1975,
  build(B, api) {
    settle();
    clearing(...E0);
    const g = api.ground,
      up = (z) => lift(z + 60);
    paving(B, g, A.flags, -12.2, 10.6, ...[40.4, 67].map((z) => z - 60), up, 3.8);
    // two steps down to the pink square
    for (let i = 0; i < 2; i++)
      for (let x = -12.2; x < 10.5; x += 3.8) {
        const r = x + 3.8,
          z0 = 6.95 + i * 0.45,
          z1 = 7.45 + i * 0.45,
          y = (q, z, h) => [q, g(q, z) + KERB + h, z],
          h = 0.33 - i * 0.16;
        B.quad('conc', y(x, z1, h), y(r, z1, h), y(r, z0, h), y(x, z0, h), [0, 1, 0], '#d2cdc6');
        B.quad('conc', y(x, z1, -0.1), y(r, z1, -0.1), y(r, z1, h), y(x, z1, h), [0, 0, 1], '#cbc6bf');
      }
    const flat = () => 0.05;
    paving(B, g, A.brick, -28.2, 25.7, 8, 37.3, flat, 3.9);
    paving(B, g, A.brick, -28.2, 18.8, 37.3, 62, flat, 3.9);
    paving(B, g, A.brick, 18.8, 27, 45.4, 62, flat, 4);
    // black kerbs with the earth of the hero cities; no names on the blocks
    for (const [a, b, s] of [
      [10.6, 26, 1],
      [-28.4, -12.2, -1],
    ]) {
      const n = 4;
      for (let i = 0; i < n; i++) {
        const x0 = a + ((b - a) * i) / n,
          x1 = a + ((b - a) * (i + 1)) / n,
          y = g((x0 + x1) / 2, 6.6) + KERB;
        block(B, x0, x1, 6.1, 7.2, y - 0.5, y + 0.38, '#fff', A.slab, 3.9);
      }
      for (let i = 0; i < 5; i++) {
        const x = s > 0 ? 13.2 + i * 2.75 : -14.8 - i * 2.75,
          y = g(x, 6.6) + KERB + 0.3;
        block(B, x - 0.4, x + 0.4, 6.25, 7.0, y, y + 0.9, '#fff', A.slab, 2.6);
        B.quad(
          M,
          [x - 0.24, y + 0.56, 7.01],
          [x + 0.24, y + 0.56, 7.01],
          [x + 0.24, y + 0.64, 7.01],
          [x - 0.24, y + 0.64, 7.01],
          [0, 0, 1],
          '#fff',
          uvOf(A.gold),
        );
        B.quad(
          M,
          [x - 0.17, y + 0.4, 7.01],
          [x + 0.17, y + 0.4, 7.01],
          [x + 0.17, y + 0.47, 7.01],
          [x - 0.17, y + 0.47, 7.01],
          [0, 0, 1],
          '#fff',
          uvOf(A.gold),
        );
      }
    }
    // the low red stone at the head of the steps
    {
      const y = g(-0.5, 7) + KERB + 0.3;
      block(B, -1.15, 0.15, 6.2, 6.9, y - 0.2, y + 0.55);
      // yellow flowers and leaves, uneven, spilling over the edge a little
      // small tiles of the painted bed, so that the blooms stay small; the rim hangs over the stone
      const nx = 5,
        nz_ = 3,
        p = (i, j) => {
          const rim = i <= 0 || j <= 0 || i >= nx || j >= nz_,
            low = i < 0 || j < 0 || i > nx || j > nz_,
            I = max(0, min(nx, i)),
            J = max(0, min(nz_, j)),
            n = nz(I * 1.7, J * 2.3, 3);
          return [
            -0.5 + (I / nx - 0.5) * (low ? 1.36 : 1.24) + 0.05 * n,
            y + (low ? 0.5 : rim ? 0.66 : 0.78) + (low ? 0.02 : rim ? 0.05 : 0.12) * n,
            6.55 + (J / nz_ - 0.5) * (low ? 0.76 : 0.64) + 0.04 * n,
          ];
        };
      for (let i = -1; i <= nx; i++)
        for (let j = -1; j <= nz_; j++) {
          const out = [i < 0 ? -1 : i === nx ? 1 : 0, j < 0 ? -1 : j === nz_ ? 1 : 0];
          if (out[0] && out[1]) continue;
          B.quad(
            M,
            p(i, j + 1),
            p(i + 1, j + 1),
            p(i + 1, j),
            p(i, j),
            [out[0], 0.8, out[1]],
            ['#fff', '#e6e6e6', '#f4f4f4'][(i * i + 2 * j * j + 3) % 3],
            uvOf(A.marigold),
          );
        }
    }
    wings(B, api);
    // the pine that was left in the paving
    B.box('grass', 9, g(9, 23) + KERB - 0.2, 23, 1.6, 0.3, 1.6, '#fff', 'b');
    tree(B, g, 9, 23, 18, 'pine', 34);
    grove(B, g, 38, 99, 60);
    if (api.year < 2012)
      for (const [x, z, h] of [
        [-10.5, -22, 19],
        [-9.5, -4, 18],
        [-10.8, 3, 20],
        [9.4, -14, 19],
      ])
        tree(B, g, x, z, h, 'pine');
  },
  far(B, api) {
    settle();
    clearing(...E0);
    wings(B, api, true);
    grove(B, api.ground, 38, 99, 60, 9);
  },
};
export default [monument, square];
