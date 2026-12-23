/* KBTU, former Government House, Tole Bi 59. Measured on reference/kbtu/columns-2013.jpg against the 60 m
   OpenStreetMap front; details from p1180218.jpg (2024). See docs/sights/kbtu.md. The front faces south. */
const STONE = '#dcc3a0',
  PALE = '#eee6dc',
  TRIM = '#c4ae8c',
  SHADOW = '#a08a6c',
  GRANITE = '#a87a6c',
  RED = '#7a4a42',
  WOOD = '#5a3a28',
  BAY = 5.72,
  T = 2, // the terrace above the ground in front
  HW = 30, // half the width between the outer faces of the end blocks
  BACK = -7.2, // the wall behind the columns
  TOP = T + 20.9; // where the columns end
const COLS = [-4.5, -3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5].map((i) => i * BAY);

/* a square shaft with cut corners */
function shaft(B, x, z, y0, r0, y1, r1, color) {
  const ring = (r, y) => {
    const c = r * 0.72;
    return [
      [-c, r],
      [c, r],
      [r, c],
      [r, -c],
      [c, -r],
      [-c, -r],
      [-r, -c],
      [-r, c],
    ].map(([a, b]) => [x + a, y, z + b]);
  };
  const a = ring(r0, y0),
    b = ring(r1, y1);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8,
      t = (i * Math.PI) / 4;
    B.quad('plain', a[i], a[j], b[j], b[i], [Math.sin(t), 0, Math.cos(t)], color);
  }
}
function column(B, x, z, half) {
  B.box('plain', x, T, z, 2.75, 0.3, 2.75, PALE);
  B.box('plain', x, T + 0.3, z, 2.35, 0.35, 2.35, PALE);
  shaft(B, x, z, T + 0.65, 1.08, T + 1.1, 0.95, PALE);
  shaft(B, x, z, T + 1.1, 0.95, T + 17.4, 0.88, PALE);
  // beige capital: collar, a bell with scrolls at the corners and a star, a square slab
  B.box('plain', x, T + 17.4, z, 1.95, 0.22, 1.95, SHADOW);
  shaft(B, x, z, T + 17.62, 0.88, T + 18.7, 0.94, TRIM);
  shaft(B, x, z, T + 18.7, 0.94, T + 19.9, 1.3, TRIM);
  if (!half)
    for (const s of [-1, 1])
      for (const e of [-1, 1]) {
        B.box('plain', x + s * 1.06, T + 18.85, z + e * 1.06, 0.62, 0.72, 0.62, SHADOW);
        B.box('plain', x + s * 1.1, T + 18.99, z + e * 1.1, 0.64, 0.42, 0.64, TRIM);
      }
  B.box('plain', x, T + 18.95, z + 1.12, 0.42, 0.42, 0.18, PALE);
  B.box('plain', x, T + 19.9, z, 2.75, 0.35, 2.75, TRIM);
  B.box('plain', x, T + 20.25, z, 3.05, 0.65, 3.05, TRIM);
}
/* the deep toothed cornice round a block, with the white railing on the roof edge */
function cornice(B, x0, x1, z0, z1, y) {
  const slab = (d, y, h, c) => B.box('plain', (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 + d * 2, h, z1 - z0 + d * 2, c);
  slab(0.25, y, 0.4, TRIM);
  slab(0.35, y + 0.4, 0.75, SHADOW);
  slab(1.25, y + 1.15, 0.5, TRIM);
  slab(1.5, y + 1.65, 0.4, STONE);
  slab(1.42, y + 2.05, 0.14, '#743434');
  const d = 0.75,
    tooth = (x, z, w, l) => B.box('plain', x, y + 0.55, z, w, 0.6, l, TRIM);
  for (let x = x0 - 0.3; x <= x1 + 0.31; x += 1) for (const z of [z0 - d, z1 + d]) tooth(x, z, 0.5, 0.8);
  for (let z = z0; z <= z1; z += 1) for (const x of [x0 - d, x1 + d]) tooth(x, z, 0.8, 0.5);
  const r = y + 2.19,
    bar = (x, h, z, w, l) => B.box('plain', x, r + h, z, w, 0.06, l, '#e6e6e4');
  for (const h of [0.5, 1.5]) {
    for (const z of [z0 - 0.9, z1 + 0.9]) bar((x0 + x1) / 2, h, z, x1 - x0 + 1.8, 0.05);
    for (const x of [x0 - 0.9, x1 + 0.9]) bar(x, h, (z0 + z1) / 2, 0.05, z1 - z0 + 1.8);
  }
  for (let x = x0 - 0.9; x <= x1 + 0.9; x += 2)
    for (const z of [z0 - 0.9, z1 + 0.9]) B.box('plain', x, r, z, 0.06, 1.55, 0.06, '#e6e6e4');
}
function pane(B, x, y, z, w, h) {
  B.box('plain', x, y - 0.22, z + 0.1, w + 0.5, 0.2, 0.35, TRIM);
  B.box('plain', x, y, z + 0.03, w + 0.24, h + 0.12, 0.08, WOOD);
  for (const s of [-1, 1])
    for (const [b, k] of [
      [0.08, 0.56],
      [0.66, 0.3],
    ]) {
      const a = x + (s * w) / 4,
        q = w / 4 - 0.05;
      B.quad(
        'tint',
        [a - q, y + h * b, z + 0.08],
        [a + q, y + h * b, z + 0.08],
        [a + q, y + h * (b + k), z + 0.08],
        [a - q, y + h * (b + k), z + 0.08],
        [0, 0, 1],
        '#8a96a0',
      );
    }
}
/* a tall opening with a flat pointed head */
function arch(B, x, y, z, w, h, color) {
  const k = h - w * 0.32;
  B.quad('plain', [x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + k, z], [x - w / 2, y + k, z], [0, 0, 1], color);
  B.quad('plain', [x - w / 2, y + k, z], [x + w / 2, y + k, z], [x, y + h, z], [x, y + h, z], [0, 0, 1], color);
}

function build(B, { ground }) {
  // the block behind the portico, wider than it, with narrow windows looking sideways
  const wall = (x0, z0, x1, z1, n, h, y0 = -5, color = STONE) => {
    const l = Math.hypot(x1 - x0, z1 - z0);
    B.quad('plain', [x0, y0, z0], [x1, y0, z1], [x1, h, z1], [x0, h, z0], n, color, [
      0,
      0,
      l / 4,
      0,
      l / 4,
      h / 4,
      0,
      h / 4,
    ]);
  };
  const X = 36.8,
    ZB = -24.3,
    side = T + 24.6;
  wall(-X, -7.8, -HW, -7.8, [0, 0, 1], side);
  wall(HW, -7.8, X, -7.8, [0, 0, 1], side);
  for (const s of [-1, 1]) wall(s * X, ZB, s * X, -7.8, [s, 0, 0], side);
  wall(-X, ZB, X, ZB, [0, 0, -1], side);
  for (const s of [-1, 1]) {
    B.box('plain', s * 33.4, -4, -7.5, 7.2, 4 + T, 1, RED);
    for (let i = 0; i < 5; i++)
      pane(B, s * 33.4, T + [1.1, 4.8, 8.6, 12.5, 17.3][i], -7.78, 1.5, [2, 2.2, 2.3, 2.7, 1.5][i]);
    B.box('plain', s * 33.4, T + 15.6, -7.6, 7.2, 0.35, 0.7, TRIM);
  }
  cornice(B, -X, X, ZB, -7.8, side);
  B.box('plain', 0, side + 1.9, -16, X * 2, 0.2, 16, '#6c6862');

  // terrace, steps and the dark red benches on either side of them
  B.box('plain', 0, -4, -2.2, 76, 4 + T, 11.4, GRANITE);
  for (let i = 0; i < 6; i++)
    B.box('plain', 0, -4, 3.5 + 0.6 * (i + 1) - 0.3, 46, 4 + T * (1 - (i + 1) / 7), 0.6, i % 2 ? '#a87a6c' : '#b98d7e');
  for (const s of [-1, 1]) {
    B.box('plain', s * 30.5, -4, 5.5, 15, 5.1, 4, '#b98d7e');
    for (const [z, y] of [
      [4.2, 1.1],
      [6.2, 1.1],
    ])
      for (const x of [26.5, 30.5, 34.5]) B.box('plain', s * x, y, z, 3.2, 0.5, 0.7, '#5e2326');
  }

  // wall behind the columns: a window in every bay, thin ribs, an arched passage at each end, the door in the middle
  wall(-HW, BACK, HW, BACK, [0, 0, 1], TOP + 1, 0, '#a58f70');
  for (let i = -4; i <= 4; i++) {
    const x = i * BAY,
      end = Math.abs(i) === 4;
    for (const [r, [y, h]] of [
      [1.05, 2],
      [4.75, 2.2],
      [8.55, 2.3],
      [12.45, 2.7],
      [17.4, 1.5],
    ].entries())
      if (!(end && r < 3) && !(i === 0 && r < 2)) pane(B, x, T + y, BACK, 1.6, h);
    if (end) {
      arch(B, x, T, BACK + 0.05, 4, 11.3, TRIM);
      arch(B, x, T, BACK + 0.1, 3.2, 10.4, '#1d1a18');
      for (let k = -1.4; k <= 1.41; k += 0.35) B.box('plain', x + k, T, BACK + 0.2, 0.05, 3.4, 0.05, '#17191a');
    }
    for (const s of [-1, 1])
      for (const o of [1.75, 2.1]) if (!end) B.box('plain', x + s * o, T, BACK + 0.06, 0.12, 20.4, 0.14, SHADOW);
  }
  B.box('plain', 0, T, BACK + 0.2, 3.7, 6.3, 0.5, PALE);
  arch(B, 0, T, BACK + 0.47, 3.1, 6.6, '#dcd2c4');
  arch(B, 0, T + 4.5, BACK + 0.5, 1.8, 1.5, '#2a2c33');
  B.box('plain', 0, T, BACK + 0.5, 1.75, 3.7, 0.12, '#8a5a2c');
  for (const s of [-1, 1])
    for (let k = 0; k < 4; k++) B.box('plain', s * 0.42, T + 0.25 + k * 0.85, BACK + 0.58, 0.6, 0.65, 0.05, '#74481f');

  // columns, end blocks, beam, attic with nine pointed panels and the gold emblem
  COLS.forEach((x, i) => column(B, x, -1.75, i === 0 || i === 9));
  for (const s of [-1, 1]) {
    B.box('plain', s * (HW - 2), 0, -3.9, 4, TOP + 4.6, 7.8, STONE);
    for (let y = T + 1.3; y < TOP; y += 1.3) B.box('plain', s * (HW - 2), y, -3.9, 4.03, 0.05, 7.83, '#c2a985');
    B.box('plain', s * (HW - 2), 0, -3.9, 4.4, T + 0.7, 8.2, RED);
  }
  B.box('plain', 0, TOP, -3.7, HW * 2 - 0.3, 4.6, 7.2, STONE);
  B.box('plain', 0, TOP + 1.35, -3.9, HW * 2 + 0.7, 0.28, 8.5, SHADOW);
  for (let i = -4; i <= 4; i++) {
    arch(B, i * BAY, TOP + 1.95, -0.08, 4.1, 2.1, SHADOW);
    arch(B, i * BAY, TOP + 1.95, -0.05, 3.7, 1.9, '#d0b894');
  }
  // the emblem: a plain gold disc with a rim, no drawing on it
  const disc = (r, z, mat, color) => {
    const at = (k) => [Math.sin((k * Math.PI) / 12) * r, TOP + 2.95 + Math.cos((k * Math.PI) / 12) * r, z];
    for (let k = 0; k < 24; k++) B.quad(mat, [0, TOP + 2.95, z], at(k), at(k + 1), at(k + 1), [0, 0, 1], color);
  };
  disc(1.25, 0.12, 'plain', '#a87a14');
  disc(1.1, 0.16, 'plain', '#e0ac2a');
  disc(0.5, 0.2, 'plain', '#c08c1a');
  cornice(B, -HW, HW, -8, 0, TOP + 4.6);
  B.box('plain', 0, TOP + 6.5, -4, HW * 2, 0.2, 9, '#6c6862');
  B.cyl('plain', 0, TOP + 6.6, -5, 0.1, 11, '#e4e6e4', 6, 0.05);
  B.box('plain', 1.9, TOP + 15, -5, 3.6, 1.8, 0.05, '#22a6c2');

  // forecourt: conifers by the west block, white planters with dry grasses, granite bollards along the road
  for (const [x, z, h] of [
    [-24.5, 11, 6.5],
    [-22.6, 12, 7.4],
    [-20.8, 11, 6],
    [-22.8, 10, 6.8],
  ]) {
    const g = ground(x, z);
    for (let k = 0; k < 7; k++) {
      const y = g + 0.7 + (h * k) / 8,
        r = 1.5 * (1 - k / 8.5) + 0.2,
        dx = Math.sin(k * 2.4 + x) * 0.16,
        dz = Math.cos(k * 2.4 + x) * 0.16;
      B.lathe(
        'plain',
        x + dx,
        z + dz,
        [
          [r * 0.5, y - 0.25],
          [r, y],
          [r * 0.8, y + h * 0.12],
          [0.05, y + h * 0.27],
        ],
        9,
        '#35502e',
        (i, q) => ['#2f4a2a', '#3f5e35', '#4a6b3c'][(i * 2 + q + k) % 3],
      );
    }
  }
  B.box('conc', -22.7, ground(-22.7, 11) - 1, 11, 6.4, 1.9, 4, GRANITE);
  for (const x of [-40, -33, 33, 40]) {
    const g = ground(x, 14);
    B.box('conc', x, g - 0.3, 14, 5.4, 0.95, 1.3, '#f0ede6');
    for (let k = 0; k < 44; k++) {
      const u = x - 2.4 + (k % 22) * 0.23,
        v = 13.75 + (k > 21 ? 0.5 : 0) + Math.sin(k * 5.1) * 0.12,
        q = Math.sin(k * 2.7) * 0.3,
        t = 1.35 + Math.sin(k * 7.3) * 0.25;
      B.quad(
        'plain',
        [u - 0.1, g + 0.6, v],
        [u + 0.1, g + 0.6, v],
        [u + q + 0.03, g + t, v + 0.05],
        [u + q - 0.03, g + t, v + 0.05],
        [0, 0.3, 1],
        ['#b99f68', '#a78d58', '#c9b27c'][k % 3],
      );
    }
  }
  for (let x = -45; x <= 45; x += 5) B.box('conc', x, ground(x, 40) - 0.2, 40, 0.75, 0.8, 0.75, '#b07f6c');
  for (const x of [-42, -28, 28, 42]) {
    const z = 31,
      g = ground(x, z);
    B.cyl('plain', x, g, z, 0.32, 0.9, '#1c1f20', 8, 0.16);
    B.cyl('plain', x, g + 0.9, z, 0.11, 7.4, '#1c1f20', 7, 0.07);
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.6,
        lx = x + Math.sin(a) * 1.1,
        lz = z + Math.cos(a) * 1.1;
      B.box(
        'plain',
        (x + lx) / 2,
        g + 8.1,
        (z + lz) / 2,
        Math.abs(lx - x) + 0.07,
        0.07,
        Math.abs(lz - z) + 0.07,
        '#1c1f20',
      );
      B.lathe(
        'plain',
        lx,
        lz,
        [
          [0.1, g + 7.2],
          [0.3, g + 7.35],
          [0.32, g + 7.6],
          [0.05, g + 8.05],
        ],
        7,
        '#1c1f20',
      );
      B.box('lamp', lx, g + 7.12, lz, 0.3, 0.2, 0.3, '#fff');
    }
  }
}

const block = (x0, z0, x1, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
export default {
  id: 'kbtu',
  x: 6.15,
  z: 60.25,
  yaw: 0.0985,
  skins: {
    w1458055607: null, // the portico block, modelled here
    w1458055608: { mat: 'gh', bay: 3.9, tile: 21, color: '#fff', far: '#cdb591', cornice: STONE, teeth: TRIM, h: 21 },
    w1458055747: { mat: 'gh', bay: 3.9, tile: 21, color: '#fff', far: '#cdb591', cornice: STONE, teeth: TRIM },
  },
  // on the dark red benches, facing the square
  seats: [-34.5, -30.5, -26.5, 26.5, 30.5, 34.5].flatMap((x) => [-0.8, 0.7].map((d) => [x + d, 6.38, 0, 0.5])),
  floors: [
    { x0: -38, x1: 38, z0: -8, z1: 3.5, h0: T, h1: T },
    { x0: -23, x1: 23, z0: 3.5, z1: 7.4, h0: T, h1: 0 },
    { x0: -38, x1: -23, z0: 3.5, z1: 7.5, h0: 1.1, h1: 1.1 },
    { x0: 23, x1: 38, z0: 3.5, z1: 7.5, h0: 1.1, h1: 1.1 },
  ],
  walls: [
    ...COLS.map((x) => [x, -2.2, x, -1.3]),
    ...COLS.map((x) => [x - 0.5, -1.75, x + 0.5, -1.75]),
    ...block(-30, -7.4, -26, -0.4),
    ...block(26, -7.4, 30, -0.4),
    [-30, BACK - 0.2, 30, BACK - 0.2],
    ...block(-36.5, -24, 36.5, -8.2),
  ],
  build,
};
