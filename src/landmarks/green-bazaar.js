/* Green Bazaar (Көк базар), Zhibek Zholy 53: the 1975 market hall under nine metal pyramids. Plan from OpenStreetMap;
   the front (sign, fascia, ribbon windows, slab) measured by fitting a camera to reference/green-bazaar/
   south-facade-2019.jpg. See docs/sights/green-bazaar.md. The frame's origin is the middle of the south front at
   pavement level, local x east along it, z out to the street. Estimated: every side but the south one, the ground
   floor doors and steps, the west wing's height, the Makatayev Street entrance (that there is one is
   known, its place and look are not), the stalls, the scaffolding, the night look, 1992 and 2000. */
import { glass, lit, part } from '../city.js';
import { YEAR } from '../era.js';

const MINT = '#b3cbbd',
  MINT_D = '#9db5a8',
  PALE = '#d9dbd2',
  FRAME = '#97938b',
  ROOF = '#727574',
  METAL = '#66625e',
  RIDGE = '#aaa7a3',
  SIGN = '#226b46',
  DEEP = -9, // walls go down this far: the ground falls about 6 m to the north
  TOP = 9.3, // the roof edge of the hall
  EAVE = 11.3,
  APEX = 16;
const HALL = [-42.8, 42.1, -85.8, 0]; // west, east, north, south
const PYRAMIDS = [-69.6, -43.9, -17.7].flatMap((z) => [-24.8, -0.7, 23.4].map((x) => [x, z]));

/* ---------- one painted sheet, 512 units square ---------- */
const SHEET = 'gbSheet';
const PANE = 1.4, // one window is this wide; the strip holds eight
  Y0 = 2.6, // the strip runs from here
  Y1 = 7.3; // to the foot of the fascia
const ROWS = { low: [2.9, 4.5], high: [5.25, 7.15] };
/* a plain pane. glass() marks it as reflecting; its curtains and pot plants, right for flats, are painted over */
function pane(g, x, y, w, h, color) {
  glass(g, x, y, w, h, FRAME, 1);
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
}
const DARK = ['#2b2c31', '#2e3035', '#292a2f', '#2c2e34'];
function sheet(g, e) {
  const px = (h) => ((Y1 - h) / (Y1 - Y0)) * 200;
  // two rows of dark ribbon windows with pale panels between them
  part(g, PALE, 128, 0, 0, 512, 200);
  part(g, '#77736c', 100, 0, 0, 512, px(ROWS.high[1]));
  for (const [r, [a, b]] of [ROWS.low, ROWS.high].entries()) {
    const y = px(b),
      h = px(a) - y;
    part(g, FRAME, 140, 0, y - 3, 512, h + 6);
    for (let i = 0; i < 8; i++) {
      const x = i * 64;
      pane(g, x + 3, y, 58, h, DARK[(i * 3 + r) % 4]);
      part(g, FRAME, 150, x + 3, y + h * 0.27, 58, 3);
      if ((i * 5 + r * 3) % 7 < 4) {
        // an evenly lit hall behind, not rooms with curtains
        e.fillStyle = ['#8a6c45', '#9a7a50', '#7c6240'][(i + r) % 3];
        e.fillRect(x + 3, y, 58, h);
        e.fillStyle = '#000';
        e.fillRect(x + 3, y + h * 0.27, 58, 3);
      }
    }
  }
  for (let i = 0; i < 8; i++)
    part(g, '#c4c6bd', 150, i * 64 - 1, px(ROWS.high[0]), 2, px(ROWS.low[1]) - px(ROWS.high[0]));
  // small square metal tiles laid on the diagonal. A face is 14 m by 8.4 m on 512 by 180 units, so a square
  // tile is a flattened diamond here
  part(g, METAL, 128, 0, 204, 512, 180);
  g.save();
  g.beginPath();
  g.rect(0, 204, 512, 180);
  g.clip();
  const S = 20,
    R = 12; // across and down
  g.lineWidth = 1.6;
  g.strokeStyle = 'rgba(226,224,220,.7)';
  for (let j = 0; j <= 31; j++)
    for (let i = 0; i <= 26; i++) {
      const x = i * S + (j % 2) * (S / 2),
        y = 204 + j * (R / 2);
      g.fillStyle = ['#68645f', '#65615d', '#6a6662'][(i * 37 + j * 91) % 3];
      g.beginPath();
      g.moveTo(x, y - R / 2);
      g.lineTo(x + S / 2, y);
      g.lineTo(x, y + R / 2);
      g.lineTo(x - S / 2, y);
      g.closePath();
      g.fill();
      g.stroke();
    }
  g.restore();
  // a lamp strip, for under the north canopy: pale by day, warm at night
  part(g, '#e9e6da', 128, 0, 195, 512, 7);
  e.fillStyle = '#e8b878';
  e.fillRect(0, 195, 512, 7);
  // the low band of windows under each pyramid
  part(g, '#8f9592', 128, 0, 388, 512, 60);
  for (let i = 0; i < 16; i++) {
    pane(g, i * 32 + 3, 395, 26, 46, '#3a4046');
    if (i % 3) lit(e, i * 32 + 3, 395, 26, 46, 1);
  }
  // ground floor: ribbed cream shutters ...
  part(g, '#d8d0ba', 128, 0, 452, 256, 60);
  for (let y = 455; y < 512; y += 6) part(g, '#b7ae97', 100, 0, y, 256, 2);
  for (let x = 0; x < 256; x += 64) part(g, '#8d877a', 160, x, 452, 4, 60);
  // ... and little shop fronts, red and pale blue, with goods behind glass
  for (let i = 0; i < 4; i++) {
    const x = 256 + i * 64,
      c = ['#b23c34', '#a9c9da', '#b23c34', '#e8e4da'][i];
    part(g, c, 140, x, 452, 64, 60);
    pane(g, x + 6, 468, 52, 40, '#34353a');
    for (let k = 0; k < 14; k++) {
      g.fillStyle = ['#d8a23c', '#c4533a', '#6f9a4c', '#e4ddc8', '#4d74a8'][(k + i) % 5];
      g.fillRect(x + 9 + (k % 7) * 7, 488 + Math.floor(k / 7) * 9, 5, 7);
    }
    lit(e, x + 6, 468, 52, 40, 1);
  }
}
const V = (y) => 1 - y / 512;
const box4 = (u0, u1, y0, y1) => [u0, V(y1), u1, V(y1), u1, V(y0), u0, V(y0)];
const rowUV = (len, a, b) => {
  const u = len / (PANE * 8),
    v = (h) => V(((Y1 - h) / (Y1 - Y0)) * 200);
  return [0, v(a), u, v(a), u, v(b), 0, v(b)];
};
/* an upright strip of the sheet between two points on the plan, seen from the side `n` points to */
function strip(B, [x0, z0], [x1, z1], y0, y1, n, uv, color = '#fff') {
  B.quad(SHEET, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, color, uv);
}
/* both rows of windows with the panels between, lowered or raised by dy */
function ribbons(B, a, b, n, dy = 0) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  strip(B, a, b, 2.75 + dy, Y1 + dy, n, rowUV(len, 2.75, Y1));
}
function wall(B, x0, z0, x1, z1, y0, y1, color = MINT, mat = 'plain') {
  B.box(mat, (x0 + x1) / 2, y0, (z0 + z1) / 2, Math.abs(x1 - x0), y1 - y0, Math.abs(z1 - z0), color);
}

/* ---------- the roof sign: free-standing letters made of strokes in a 1 by 1 cell ---------- */
const O_ = '0,.15,0,.85 1,.15,1,.85 .2,1,.8,1 .2,0,.8,0 0,.85,.2,1 .8,1,1,.85 1,.15,.8,0 .2,0,0,.15';
const FONT = {
  К: '0,0,0,1 0,.45,1,1 .3,.62,1,0',
  Ө: O_ + ' 0,.5,1,.5',
  Б: '0,0,0,1 0,1,.9,1 0,.55,.8,.55 .8,.55,1,.38 1,.38,1,.17 1,.17,.8,0 .8,0,0,0',
  А: '0,0,.5,1 .5,1,1,0 .2,.33,.8,.33',
  З: '0,.85,.2,1 .2,1,.8,1 .8,1,1,.82 1,.82,1,.66 1,.66,.75,.52 .75,.52,.3,.52 .75,.52,1,.36 1,.36,1,.18 1,.18,.8,0 .8,0,.2,0 .2,0,0,.15',
  Р: '0,0,0,1 0,1,.8,1 .8,1,1,.82 1,.82,1,.65 1,.65,.8,.47 .8,.47,0,.47',
  Е: '0,0,0,1 0,1,1,1 0,.52,.8,.52 0,0,1,0',
  Л: '0,0,.3,1 .3,1,1,1 1,1,1,0',
  Н: '0,0,0,1 1,0,1,1 0,.5,1,.5',
  Ы: '0,0,0,1 0,.52,.4,.52 .4,.52,.55,.38 .55,.38,.55,.14 .55,.14,.4,0 .4,0,0,0 1,0,1,1',
  Й: '0,0,0,1 1,0,1,1 0,0,1,1 .25,1.24,.75,1.24',
};
function sign(B) {
  const W = 0.72,
    GAP = 0.44,
    SPACE = 0.62,
    MARK = 1.15,
    H = 1.3,
    T = 0.16,
    y = 9.85;
  const words = ['КӨК БАЗАР', '*', 'ЗЕЛЕНЫЙ БАЗАР'];
  const wide = (c) => (c === 'Ы' || c === 'Й' ? W * 1.25 : W),
    step = (a, c) => a + (c === ' ' ? SPACE : wide(c) + GAP);
  const width = (s) => (s === '*' ? MARK : [...s].reduce(step, -GAP));
  const total = words.reduce((a, s) => a + width(s), 1.1);
  const k = 21 / total;
  let x = -3.9 - 10.5;
  const stroke = (ax, ay, bx, by) => {
    const l = Math.hypot(bx - ax, by - ay),
      dx = ((bx - ax) / l) * (T / 2),
      dy = ((by - ay) / l) * (T / 2);
    const q = [
      [ax - dx + dy, ay - dy - dx],
      [bx + dx + dy, by + dy - dx],
      [bx + dx - dy, by + dy + dx],
      [ax - dx - dy, ay - dy + dx],
    ];
    for (const [z, n] of [
      [0.06, 1],
      [-0.02, -1],
    ])
      B.quad('plain', ...q.map(([a, b]) => [a, b, z]), [0, 0, n], n > 0 ? SIGN : '#27543d');
  };
  for (const s of words) {
    if (s === '*') {
      // the small blue square between the two names
      B.box('plain', x + (MARK * k) / 2, y, 0, MARK * k, H, 0.1, '#2f63a6');
      B.box('plain', x + (MARK * k) / 2, y + 0.28, 0.04, 0.5 * k, 0.56, 0.1, '#8fb6dc');
    } else
      [...s].forEach((c, i) => {
        const before = [...s].slice(0, i).reduce(step, 0),
          w = wide(c);
        for (const seg of FONT[c]?.split(' ') || []) {
          const [a, b, d, e] = seg.split(',').map(Number);
          stroke(x + (before + a * w) * k, y + b * H, x + (before + d * w) * k, y + e * H);
        }
      });
    x += (width(s) + 0.55) * k;
  }
  // the frame that holds it on the roof edge
  for (let u = -14; u <= 6.3; u += 2.9) B.box('plain', u, TOP, -0.12, 0.08, 1.5, 0.08, '#5b625f');
  B.box('plain', -3.9, 9.76, -0.1, 20.6, 0.08, 0.08, '#5b625f');
}

function pyramid(B, x, z, mat = SHEET) {
  const D = 6.2,
    R = 7;
  const side = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  const textured = mat === SHEET;
  for (const [nx, nz] of side) {
    const tx = nz,
      tz = -nx;
    const p = (s, r, y) => [x + nx * r + tx * s * r, y, z + nz * r + tz * s * r];
    if (textured) {
      strip(
        B,
        [x + nx * D - tx * D, z + nz * D - tz * D],
        [x + nx * D + tx * D, z + nz * D + tz * D],
        TOP - 0.1,
        EAVE,
        [nx, 0, nz],
        box4(0, 1, 388, 448),
      );
      B.quad(mat, p(-1, R, EAVE), p(1, R, EAVE), [x, APEX, z], [x, APEX, z], [nx, 1.4, nz], '#fff', [
        0,
        V(384),
        1,
        V(384),
        0.5,
        V(204),
        0.5,
        V(204),
      ]);
      // the eaves' edge and its underside
      B.quad('plain', p(-1, R, EAVE - 0.28), p(1, R, EAVE - 0.28), p(1, R, EAVE), p(-1, R, EAVE), [nx, 0, nz], RIDGE);
      B.quad(
        'plain',
        p(-1, D, EAVE - 0.28),
        p(1, D, EAVE - 0.28),
        p(1, R, EAVE - 0.28),
        p(-1, R, EAVE - 0.28),
        [0, -1, 0],
        '#6f7270',
      );
      // the plain ridge down to the corner on this side's right
      const c = p(1, R, EAVE);
      B.quad(
        'plain',
        [c[0] - tx * 0.22, c[1] + 0.04, c[2] - tz * 0.22],
        [c[0] + nx * 0.02, c[1] + 0.09, c[2] + nz * 0.02],
        [x, APEX + 0.06, z],
        [x, APEX + 0.06, z],
        [nx, 1.4, nz],
        RIDGE,
      );
      B.quad(
        'plain',
        [c[0] - nx * 0.22, c[1] + 0.04, c[2] - nz * 0.22],
        [c[0] + tx * 0.02, c[1] + 0.09, c[2] + tz * 0.02],
        [x, APEX + 0.06, z],
        [x, APEX + 0.06, z],
        [tx, 1.4, tz],
        RIDGE,
      );
    } else {
      B.quad('plain', p(-1, D, TOP - 0.1), p(1, D, TOP - 0.1), p(1, D, EAVE), p(-1, D, EAVE), [nx, 0, nz], '#6d7371');
      B.quad('plain', p(-1, R, EAVE), p(1, R, EAVE), [x, APEX, z], [x, APEX, z], [nx, 1.4, nz], METAL);
    }
  }
}

/* the recognised face, on Zhibek Zholy */
function front(B) {
  const [W, E] = HALL;
  // behind the windows and the ground floor
  wall(B, W, -1.2, E, -0.55, DEEP, TOP - 0.1, MINT_D);
  ribbons(B, [W + 2.3, -0.5], [E - 0.5, -0.5], [0, 0, 1]);
  // one wider pale pier, east of the slab, as in the 2019 photo; the rows run on unbroken everywhere else
  wall(B, 29.7, -0.6, 30.4, -0.47, 2.9, Y1, '#c6c9c0');
  // the mint frame: end walls, the deep fascia, the thin coping and the railing
  wall(B, W, -0.7, W + 2.3, 0.05, DEEP, Y1);
  wall(B, E - 0.5, -0.7, E, 0.05, DEEP, Y1);
  wall(B, W, -0.8, E, 0.15, Y1, TOP);
  wall(B, W - 0.1, -0.9, E + 0.1, 0.27, TOP, TOP + 0.16, '#e4e6de');
  for (const h of [0.55, 0.95]) B.box('plain', 0, TOP + h, -0.55, E - W - 0.4, 0.05, 0.05, '#7d8582');
  for (let x = W + 0.3; x < E; x += 2.1) B.box('plain', x, TOP, -0.55, 0.05, 0.97, 0.05, '#7d8582');
  // the projecting slab, off centre to the east
  wall(B, 8.9, -0.5, 13.4, 1, DEEP, 8.35, '#a7c8b7');
  wall(B, 8.85, -0.5, 13.45, 1.05, 8.35, 8.5, '#e4e6de');
  // the ground floor: shutters and kiosk fronts under a mint canopy
  for (let x = W + 2.3, i = 0; x < E - 0.6; i++) {
    const w = Math.min(4.2, E - 0.5 - x),
      shut = i % 3 !== 1;
    if (!(x + w > -5 && x < 5) && !(x + w > 9 && x < 13.4))
      strip(
        B,
        [x, -0.45],
        [x + w, -0.45],
        -0.9,
        2.45,
        [0, 0, 1],
        shut ? box4(0, w / 8, 452, 512) : box4(0.5, 0.5 + w / 8.4, 452, 512),
      );
    x += w;
  }
  wall(B, W + 2.3, -0.6, 8.9, 1.1, 2.45, 2.9, MINT);
  wall(B, 13.4, -0.6, E, 1.1, 2.45, 2.9, MINT);
  wall(B, W + 2.3, 1.05, 8.9, 1.14, 2.45, 2.62, '#e4e6de');
  wall(B, 13.4, 1.05, E, 1.14, 2.45, 2.62, '#e4e6de');
  // the doors in the middle, with three low steps (their place is not known)
  wall(B, -5, -0.55, 5, -0.46, -0.5, 2.45, '#5f6663');
  for (let x = -4.5; x < 4; x += 1.55)
    strip(B, [x, -0.44], [x + 1.4, -0.44], 0.45, 2.3, [0, 0, 1], box4(0.01, 0.05, 392, 444));
  for (const [z, d, h] of [
    [0.5, 2.1, 0.45],
    [1.8, 0.5, 0.3],
    [2.3, 0.5, 0.16],
  ])
    B.box('conc', 0, -1.5, z, 11, 1.5 + h, d, '#b9b5ac');
  sign(B);
}

/* the other faces of the hall: the same two rows, as nothing is known of them */
function hall(B) {
  const [W, E, N] = HALL;
  wall(B, W + 0.15, N + 0.15, E - 0.15, -1.1, DEEP, TOP - 0.1, MINT_D);
  for (const [a, b, n] of [
    [
      [W + 0.13, N + 1.5],
      [W + 0.13, -1.5],
      [-1, 0, 0],
    ],
    [
      [E - 0.13, -1.5],
      [E - 0.13, N + 1.5],
      [1, 0, 0],
    ],
    [
      [E - 1.5, N + 0.13],
      [W + 1.5, N + 0.13],
      [0, 0, -1],
    ],
  ])
    ribbons(B, a, b, n);
  // fascia on the three sides, roof, and what stands on it
  wall(B, W - 0.05, N, W + 0.6, -0.8, Y1, TOP);
  wall(B, E - 0.6, N, E + 0.05, -0.8, Y1, TOP);
  wall(B, W + 0.6, N, E - 0.6, N + 0.65, Y1, TOP);
  wall(B, W + 0.6, N + 0.65, E - 0.6, -0.8, TOP - 0.2, TOP - 0.05, ROOF);
  for (const [x, z] of PYRAMIDS) pyramid(B, x, z);
}

/* shutters (cream, ribbed) or a dark door on a wall, from a to b on the plan */
function opening(B, a, b, y0, y1, n, door) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  strip(B, a, b, y0, y1, n, door ? box4(0.01, 0.05, 392, 444) : box4(0, len / 8, 452, 512));
}
/* The ground falls northwards along Zenkov Street. Estimated, as no photo shows this side: a plinth and simple
   ground-floor openings that follow it, high windows over the lean-to, and the lean-to stepping down, 3 m high. */
const LEAN = [42.1, 55.8, -87.8, -45.8];
function eastSide(B, ground) {
  const E = HALL[1];
  const [x0, x1, z0, z1] = LEAN;
  for (let z = -1.5, i = 0; z - 5 > HALL[2]; z -= 6, i++) {
    const a = z - 6 > HALL[2] ? z - 6 : HALL[2] + 0.5,
      zm = (a + z) / 2,
      g = ground(E, zm);
    if (zm > z1) {
      wall(B, E - 0.2, a, E + 0.1, z, DEEP, g + 0.45, '#8f958f');
      const door = i % 3 === 1,
        w = door ? 0.9 : 2.1;
      opening(
        B,
        [E - 0.1, zm + w],
        [E - 0.1, zm - w],
        g + (door ? 0.15 : 0.45),
        Math.min(g + 2.5, 2.6),
        [1, 0, 0],
        door,
      );
    } else {
      const foot = ground(x1, zm) + 3.5;
      if (2.6 - foot > 0.9)
        for (const s of [-1.5, 1.5])
          opening(B, [E - 0.1, zm + s + 1], [E - 0.1, zm + s - 1], foot, 2.55, [1, 0, 0], true);
    }
  }
  const step = (z1 - z0) / 6;
  for (let i = 0; i < 6; i++) {
    const a = z0 + i * step,
      b = a + step,
      zm = (a + b) / 2,
      g = ground(x1, zm),
      top = g + 3;
    wall(B, x0, a, x1, b, DEEP, top - 0.25, '#cfd1c9');
    wall(B, x0, a - 0.02, x1 + 0.2, b, top - 0.25, top, ROOF);
    wall(B, x1 - 0.1, a, x1 + 0.06, b, DEEP, g + 0.3, '#8f958f');
    const door = i % 3 === 1,
      w = door ? 0.7 : 2.3;
    opening(B, [x1 + 0.03, zm + w], [x1 + 0.03, zm - w], g + (door ? 0.1 : 0.3), g + 2.4, [1, 0, 0], door);
  }
  for (const [z, n, zg] of [
    [z1 + 0.03, 1, z1 - 3],
    [z0 - 0.03, -1, z0 + 3],
  ]) {
    const g = ground(x1, zg);
    for (const [u, w, door] of [
      [x0 + 3.5, 2.2, false],
      [x0 + 9.5, 0.7, true],
    ])
      opening(B, [u - w * n, z], [u + w * n, z], g + 0.2, g + 2.4, [0, 0, n], door);
  }
}

/* The ground floor of a long wall, estimated: a plinth that follows the slope, then every 6 m or so shutters, a door or
   shop fronts under a small hood, and joints in the wall up to `y1`. It runs from a to b as seen from outside, along x
   or along z; `kinds` is repeated: s shutters, g a wide gate, d a door, f shop fronts, w a service window, - bare */
const OPEN = { s: [4.2, 0.45, 2.6], g: [4.6, 0, 3], d: [1.5, 0, 2.5], f: [3.6, 0.3, 2.6], w: [1.8, 1.1, 2.4] };
function street(B, ground, a, b, n, y1, kinds) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / len,
    uz = (b[1] - a[1]) / len,
    count = Math.round(len / 6),
    step = len / count;
  const P = (s, d) => [a[0] + ux * s + n[0] * d, a[1] + uz * s + n[2] * d],
    g = (s) => ground(...P(s, 0.3));
  // a box on the wall from s0 to s1, standing d proud of it
  const bar = (s0, s1, d, y0, y1, color) => {
    const p = P(s0, -0.05),
      q = P(s1, d);
    wall(B, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), y0, y1, color);
  };
  const plinth = (s0, s1) => {
    if (s1 - s0 < 0.05) return;
    const p = P(s0, 0.1),
      q = P(s1, 0.1),
      i = P(s0, 0),
      j = P(s1, 0),
      h = g(s0) + 0.45,
      k = g(s1) + 0.45;
    B.quad('plain', [p[0], h - 1.2, p[1]], [q[0], k - 1.2, q[1]], [q[0], k, q[1]], [p[0], h, p[1]], n, '#8f958f');
    B.quad('plain', [p[0], h, p[1]], [q[0], k, q[1]], [j[0], k, j[1]], [i[0], h, i[1]], [0, 1, 0], '#a3a8a1');
    for (const [e, o, y, t] of [
      [p, i, h, -1],
      [q, j, k, 1],
    ])
      B.quad(
        'plain',
        [o[0], y - 1.2, o[1]],
        [e[0], y - 1.2, e[1]],
        [e[0], y, e[1]],
        [o[0], y, o[1]],
        [ux * t, 0, uz * t],
        '#8f958f',
      );
  };
  for (let i = 0; i < count; i++) {
    const s0 = i * step,
      kind = kinds[i % kinds.length],
      o = OPEN[kind],
      c = s0 + step / 2,
      y = g(c),
      top = o && Math.min(y + o[2], y1 - 0.16); // lower where the ground rises towards the windows
    if (i) bar(s0 - 0.06, s0 + 0.06, 0.05, y - 0.3, y1, MINT_D);
    if (!o || top - y < 2.1) {
      plinth(s0, s0 + step);
      continue;
    }
    const l = c - o[0] / 2,
      m = c + o[0] / 2,
      low = kind === 'g' || kind === 'd';
    if (low) {
      plinth(s0, l);
      plinth(m, s0 + step);
    } else plinth(s0, s0 + step);
    const uv = {
      s: box4(0, 0.5, 452, 512),
      g: box4(0, 0.5, 452, 512),
      d: box4(0.0665, 0.1205, 393, 443),
      f: i % 2 ? box4(0.625, 0.875, 452, 512) : box4(0.75, 1, 452, 512),
      w: box4(0.129, 0.183, 397, 440),
    }[kind];
    bar(l - 0.14, m + 0.14, 0.03, y + (low ? -0.3 : o[1] - 0.1), top + 0.12, '#7f8984');
    strip(B, P(l, 0.05), P(m, 0.05), y + (low ? -0.1 : o[1]), top, n, uv);
    bar(l - 0.25, m + 0.25, kind === 'w' ? 0.12 : 0.55, top + 0.02, top + 0.14, '#e4e6de');
  }
}

/* The Makatayev Street entrance. That the main entrance is on this side is known; where along it, and what it looks
   like, are estimated: a mint frame, five glass doors, a canopy on two posts with lamps under it. */
const NORTH = -151,
  DOOR = -17.3, // its middle, on the axis of the north block
  POSTS = [DOOR - 6.2, DOOR + 6.2];
function northDoors(B, ground) {
  const g = ground(DOOR, NORTH - 0.5),
    y1 = -2.4,
    n = [0, 0, -1];
  wall(B, DOOR - 5.6, NORTH - 0.08, DOOR + 5.6, NORTH + 0.1, g - 0.6, y1, '#59605d');
  for (const s of [-1, 1]) wall(B, DOOR + s * 5.6, NORTH - 0.6, DOOR + s * 6.6, NORTH + 0.1, g - 0.6, y1, '#a7c8b7');
  for (let i = 0; i < 5; i++) {
    const x = DOOR + 5.35 - i * 2.16; // from the left as you face them
    strip(B, [x, NORTH - 0.12], [x - 1.0, NORTH - 0.12], g + 0.02, g + 2.3, n, box4(0.0665, 0.1205, 393, 443));
    strip(B, [x - 1.06, NORTH - 0.12], [x - 2.06, NORTH - 0.12], g + 0.02, g + 2.3, n, box4(0.129, 0.183, 393, 443));
    strip(B, [x, NORTH - 0.12], [x - 2.06, NORTH - 0.12], g + 2.45, y1 - 0.15, n, box4(0.254, 0.308, 397, 440));
    B.box('plain', x - 0.95, g + 0.95, NORTH - 0.17, 0.05, 0.5, 0.06, '#c9ccc6');
    B.box('plain', x - 1.11, g + 0.95, NORTH - 0.17, 0.05, 0.5, 0.06, '#c9ccc6');
  }
  // canopy, its pale edge, the lamps and the posts
  wall(B, DOOR - 7, NORTH - 3, DOOR + 7, NORTH + 0.05, y1, y1 + 0.4, '#a7c8b7');
  wall(B, DOOR - 7.08, NORTH - 3.08, DOOR + 7.08, NORTH - 0.02, y1 + 0.4, y1 + 0.52, '#e4e6de');
  for (const z of [NORTH - 0.9, NORTH - 2.2])
    B.quad(
      SHEET,
      [DOOR - 5.5, y1 - 0.02, z],
      [DOOR + 5.5, y1 - 0.02, z],
      [DOOR + 5.5, y1 - 0.02, z + 0.22],
      [DOOR - 5.5, y1 - 0.02, z + 0.22],
      [0, -1, 0],
      '#fff',
      box4(0.1, 0.9, 198, 199),
    );
  for (const x of POSTS) B.box('plain', x, g - 0.6, NORTH - 2.7, 0.24, y1 - g + 0.6, 0.24, '#d9dbd2');
}
/* The ground floors of the north and west parts and of the gap on Zenkov Street, all estimated */
const LOW_N = -4.3; // how far the north block's windows stand below the hall's
function groundFloors(B, ground) {
  const y = 2.75 + LOW_N - 0.15;
  street(B, ground, [53.2, NORTH], [DOOR + 6.7, NORTH], [0, 0, -1], y, 'sfsdsf');
  street(B, ground, [DOOR - 6.7, NORTH], [-87.9, NORTH], [0, 0, -1], y, 'fsdsfs');
  street(B, ground, [53.2, -113.5], [53.2, NORTH], [1, 0, 0], y, 'sdsfsd');
  street(B, ground, [-87.9, NORTH], [-87.9, -113.5], [-1, 0, 0], y, 'wsdwsw');
  street(B, ground, [41.8, -113.5], [53.2, -113.5], [0, 0, 1], y, 'sd');
  northDoors(B, ground);
  // the west wing, on the side passage: where the ground is low there is room for one more row of windows
  street(B, ground, [-87.6, -111], [-87.6, 10.8], [-1, 0, 0], 0.7, 'wsdwgw-');
  strip(B, [-87.63, -110], [-87.63, -46], 1.05, 2.95, [-1, 0, 0], rowUV(64, 5.18, 7.22));
  // the piece of its south end beside the low rows, on the way to the hall
  street(B, ground, [-58.1, 10.8], [-48.2, 10.8], [0, 0, 1], 3.9, 'sd');
  // the east end of the low middle part: a gate, shutters and an upper row of windows
  street(B, ground, [41.7, -88], [41.7, -110.6], [1, 0, 0], 0.1, 'dgsd');
  strip(B, [41.73, -88.6], [41.73, -109.8], 0.45, 2.35, [1, 0, 0], rowUV(21.2, 5.18, 7.22));
  wall(B, 41.6, -110.6, 41.78, -87.9, 0.1, 0.3, '#e4e6de');
  wall(B, 41.2, -110.72, 41.88, -85.9, 2.72, 3.22, '#dfe1d9');
}

/* a flat block with two window bands on every side: the north and west parts */
function block(B, x0, x1, z0, z1, top, dy, strips) {
  wall(B, x0, z0, x1, z1, DEEP, top, strips ? '#c3cbc2' : MINT);
  wall(B, x0 - 0.15, z0 - 0.15, x1 + 0.15, z1 + 0.15, top, top + 0.22, strips ? '#cfd1c9' : '#e4e6de');
  wall(B, x0 + 0.4, z0 + 0.4, x1 - 0.4, z1 - 0.4, top + 0.22, top + 0.26, ROOF);
  const faces = [
    [
      [x0 + 1, z1 + 0.03],
      [x1 - 1, z1 + 0.03],
      [0, 0, 1],
    ],
    [
      [x1 - 1, z0 - 0.03],
      [x0 + 1, z0 - 0.03],
      [0, 0, -1],
    ],
    [
      [x0 - 0.03, z0 + 1],
      [x0 - 0.03, z1 - 1],
      [-1, 0, 0],
    ],
    [
      [x1 + 0.03, z1 - 1],
      [x1 + 0.03, z0 + 1],
      [1, 0, 0],
    ],
  ];
  for (const [a, b, n] of faces) {
    ribbons(B, a, b, n, dy);
    if (strips)
      // the dark green strips over each band
      for (const h of [4.55, Y1 - 0.05]) {
        const p = ([x, z], y) => [x + n[0] * 0.12, y + dy, z + n[2] * 0.12];
        B.quad('plain', p(a, h), p(b, h), p(b, h + 0.55), p(a, h + 0.55), n, '#3f6252');
      }
  }
}

function stall(B, x, z, y, i) {
  const cloth = ['#f1efe8', '#e9e9e4', '#f4f1e6'][i % 3];
  for (const s of [-1.35, 1.35])
    for (const t of [-0.9, 0.9]) B.box('plain', x + s, y, z + t, 0.07, 1.95, 0.07, '#8a8d8c');
  for (const t of [-1, 1]) {
    const q = [
      [x - 1.55, y + 1.9, z + t * 1.15],
      [x + 1.55, y + 1.9, z + t * 1.15],
      [x + 1.55, y + 2.3, z],
      [x - 1.55, y + 2.3, z],
    ];
    B.quad('plain', ...q, [0, 1, t], cloth);
    B.quad('plain', ...q.map(([a, b, c]) => [a, b - 0.02, c]), [0, -1, -t], '#c9c7bf');
    B.box('plain', x, y + 1.74, z + t * 1.15, 3.1, 0.18, 0.03, cloth);
  }
  B.box('plain', x, y, z + 0.35, 2.6, 0.82, 0.8, ['#2f62a0', '#3b4a5a', '#2f62a0'][i % 3]);
  for (let k = 0; k < 14; k++)
    B.box(
      'plain',
      x - 1.08 + (k % 7) * 0.36,
      y + 0.82,
      z + 0.17 + Math.floor(k / 7) * 0.34,
      0.3,
      0.1 + ((k * 7 + i) % 3) * 0.05,
      0.28,
      ['#d9822b', '#b4342c', '#78a03c', '#e3b83a', '#7b3148', '#c8a26a'][(k * 5 + i) % 6],
    );
}
const STALLS = [-41, -36.6, -15.6, -11.2, 19, 23.4, 40];
const STALL_Z = 25.2;

/* the low rows between the hall and the pavement, footprints from OSM: west, east, north, south edge, and the
   ends that have shop fronts too (-1 west, 1 east): those on the way to the doors, and both of the western row.
   What is sold behind which front is not known */
const KIOSKS = [
  [-51.2, -7.4, 12, 22.4, [1]],
  [13, 54, 16.5, 21.4, []],
  [7.4, 13, 1.8, 21.4, [-1]],
  [-86.5, -58.1, 10.8, 23.6, [-1, 1]], // before the west wing
];
function kiosks(B, ground) {
  for (const [x0, x1, z0, z1, ends] of KIOSKS) {
    const g = ground((x0 + x1) / 2, z1),
      top = g + 2.35;
    wall(B, x0, z0, x1, z1, DEEP, top, '#d5d2c6');
    wall(B, x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.6, top, top + 0.22, MINT);
    wall(B, x0, z0, x1, z1, top + 0.22, top + 0.25, ROOF);
    // shutters and shop fronts along a side, from a to b as seen from outside
    const side = (a, b, n, i) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
        step = len < 8 ? 2.8 : 3.6;
      for (let s = 0; s < len - 0.5; s += step, i++) {
        const w = Math.min(step, len - s),
          p = (t) => [a[0] + ((b[0] - a[0]) * t) / len, a[1] + ((b[1] - a[1]) * t) / len],
          u = [0.5, 0.625, 0.75][i % 3],
          y = ground(...p(s + w / 2));
        strip(
          B,
          p(s),
          p(s + w),
          y - 0.5,
          Math.min(y + 2.25, top),
          n,
          i % 3 !== 1 ? box4(u, u + 0.25, 452, 512) : box4(0, w / 8, 452, 512),
        );
      }
    };
    side([x0, z1 + 0.04], [x1, z1 + 0.04], [0, 0, 1], x0 > 0 ? 1 : 0);
    for (const e of ends) {
      const x = e < 0 ? x0 - 0.04 : x1 + 0.04;
      side([x, e < 0 ? z0 : z1], [x, e < 0 ? z1 : z0], [e, 0, 0], 2);
    }
  }
}

const FENCE = [
  [-87, -27],
  [-9, 30],
];
/* works since late 2025: scaffolding on the north face and a fence before it */
function works(B, ground) {
  const Z = -151;
  // both leave the way to the doors clear, x -26 to -8
  for (let x = -86; x <= 13; x += 3) {
    if (x > -26 && x < -8) continue;
    const g = ground(x, Z - 1.6);
    for (const z of [Z - 0.35, Z - 1.45]) B.box('plain', x, g - 0.3, z, 0.09, 10.4, 0.09, '#77706a');
    if (x !== -26 && x !== 13)
      for (let h = 2.2; h < 10; h += 2.2) {
        B.box('plain', x + 1.5, g + h, Z - 0.9, 3, 0.08, 1.15, '#8d7a58');
        B.box('plain', x + 1.5, g + h + 1, Z - 1.45, 3, 0.05, 0.05, '#77706a');
      }
  }
  for (let x = -87; x <= 27; x += 3) {
    if (x >= -27 && x < -9) continue;
    const g = ground(x + 1.5, Z - 3);
    B.box('plain', x + 1.5, g - 0.5, Z - 3, 2.9, 2.6, 0.08, (x / 3) & 1 ? '#8e9ca6' : '#98a5ae');
  }
  // it turns in to the wall at its ends and on both sides of the entrance
  for (const x of FENCE.flat()) B.box('plain', x, ground(x, Z - 1.5) - 0.5, Z - 1.5, 0.08, 2.6, 3, '#8e9ca6');
}

function build(B, { ground, year }) {
  front(B);
  hall(B);
  // the north block stands lower, on the lower ground there
  block(B, -87.9, 53.2, NORTH, -113.5, 4, LOW_N);
  wall(B, -87.95, NORTH - 0.06, 53.25, -113.45, 2.75 + LOW_N - 0.15, 2.75 + LOW_N, '#e4e6de');
  // the low parts: the west wing (higher than OpenStreetMap says, as the 2019 photo shows) and the strip to the north
  block(B, -87.6, -48.2, -111, 10.8, 9.2, 1.4, true);
  wall(B, -48.2, -110.6, 41.7, -85.9, DEEP, 3, '#b9bdb6');
  wall(B, -48.2, -85.9, -43, 0, DEEP, 2.4, '#b9bdb6');
  eastSide(B, ground);
  groundFloors(B, ground);
  kiosks(B, ground);
  STALLS.forEach((x, i) => stall(B, x, STALL_Z, ground(x, STALL_Z), i));
  if (year >= 2025) works(B, ground);
}

/* from far off: the flat blocks and the nine pyramids */
function far(B) {
  const [W, E, N] = HALL;
  wall(B, W, N, E, 0, DEEP, TOP, MINT);
  for (const z of [0.05, N - 0.05])
    for (const h of [3.1, 5.4]) wall(B, W + 2.3, z - 0.03, E - 0.5, z + 0.03, h, h + 1.6, '#4a4d50');
  wall(B, W + 0.5, N + 0.5, E - 0.5, -0.5, TOP, TOP + 0.05, ROOF);
  wall(B, -14, -0.1, 6.3, 0.1, 9.8, 10.9, '#4f8568');
  for (const [x, z] of PYRAMIDS) pyramid(B, x, z, 'plain');
  wall(B, -87.9, -151, 53.2, -113.5, DEEP, 4, MINT);
  for (const h of [-1.2, 1.1]) wall(B, -86.9, -151.05, 52.2, -150.9, h, h + 1.6, '#4a4d50');
  wall(B, -87.6, -111, -48.2, 10.8, DEEP, 9.2, '#b9c2b9');
  wall(B, -48.2, -110.6, 41.7, -85.9, DEEP, 3, '#b9bdb6');
}

const ring = (x0, x1, z0, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
const skins = Object.fromEntries(
  [
    ...[10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 26].map((i) => `w14637520${i}`),
    'w801525145',
    'w801525146',
    'w801525148',
  ].map((id) => [id, null]),
);
/* the two malls that touch the market on the west: four pale grey levels (OpenStreetMap), windows estimated */
for (const [id, h] of [
  ['w801525144', 13],
  ['w765716174', 15.2],
])
  skins[id] = { mat: 'md0', bay: 3.7, tile: h, color: '#e0e6f4', far: '#c4c4c5' };

export default {
  id: 'green-bazaar',
  x: 978.65,
  z: -812.2,
  yaw: 0.0828,
  skins,
  facades: { [SHEET]: sheet },
  floors: [
    { x0: -5.5, x1: 5.5, z0: -0.5, z1: 1.55, h0: 0.45, h1: 0.45 },
    { x0: -5.5, x1: 5.5, z0: 1.55, z1: 2.6, h0: 0.45, h1: 0.1 },
  ],
  walls: [
    ...ring(HALL[0], HALL[1], HALL[2], -0.45),
    ...ring(8.9, 13.4, -0.4, 1),
    ...ring(-87.9, 53.2, -151, -113.5),
    ...ring(-87.6, -48.2, -111, 10.8),
    ...ring(-48.2, 41.7, -110.6, -85.9),
    ...ring(-48.2, -43, -85.9, 0),
    ...ring(...LEAN),
    ...KIOSKS.flatMap(([x0, x1, z0, z1]) => ring(x0, x1, z0, z1)),
    ...POSTS.map((x) => [x, NORTH - 2.7, x, NORTH - 2.7]),
    ...(YEAR >= 2025
      ? FENCE.flatMap(([a, b]) => [
          [a, NORTH - 3, b, NORTH - 3],
          [a, NORTH - 3, a, NORTH],
          [b, NORTH - 3, b, NORTH],
        ])
      : []),
    ...STALLS.map((x) => [x - 1.2, STALL_Z + 0.35, x + 1.2, STALL_Z + 0.35]),
  ],
  build,
  far,
};
