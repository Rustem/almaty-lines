/* Almaty Lines - the park on Kok-Tobe since the new gondola: Ferris wheel, upside-down house, apple fountain, bronze group,
   round restaurant, dark tents, white domes. Places come from OpenStreetMap and the drone photo of June 2023, looks from
   the photos in reference/koktobe/. World coordinates; y = 0 is the paving. Facts: docs/sights/koktobe.md.
   Estimated: backs and insides of everything, the restaurant's walls, the apple's colours and basin, railings, planting,
   where exactly the four bronze figures stand and how. The figures are plain on purpose: no likenesses. */
import * as THREE from 'three';
import { Batch, solid } from './city.js';
import { H as ground } from './map.js';
import { W as here } from './world.js';
import { stands } from './era.js';
import { glowing, sparks, tube } from './koktobe-tower.js';

export const APPLE_AT = [2681, 2435];
/* mapped buildings that are modelled here instead */
export const PARK_PARTS = [
  'w125728941',
  'w451608121',
  'w184780980',
  'w1569484163',
  'w1569484164',
  'w1569484165',
  'w1569484166',
  'w1569484167',
];
/* edge of the paving (drone photo). In truth it goes on for 15 m to the north; here it ends where the slope begins, because the
   coarse ground cannot be level there and fall away behind it, and the view over the city matters more. */
const PLAZA = [
  [2622, 2368.8],
  [2687, 2368.8],
  [2691, 2385],
  [2697, 2405],
  [2702, 2430],
  [2706, 2455],
  [2706, 2480],
  [2703, 2500],
  [2692, 2508],
  [2682, 2512],
  [2678, 2527],
  [2656, 2527],
  [2655, 2508],
  [2668, 2501],
  [2671, 2488],
  [2667, 2474],
  [2659, 2461],
  [2650, 2452],
  [2630.4, 2452],
  [2630.6, 2442.6],
  [2642.6, 2412.2],
  [2616.6, 2403],
  [2616.6, 2371.5],
];
const RESTAURANT = [
  [2614.1, 2402],
  [2642.6, 2412.2],
  [2630.6, 2442.6],
  [2630, 2460.9],
  [2612.1, 2468.3],
  [2600.5, 2466.4],
  [2591.9, 2457.1],
  [2586.2, 2439.8],
  [2600.4, 2433.3],
];
const STEEL = '#f1f3f2',
  BRONZE = '#75623f',
  CREAM = '#cdbfa2',
  SLATE = '#1d211f',
  BROWN = '#5a3226';

const WHEEL = { x: 2677.7, z: 2407.5, yaw: -1.309, hub: 16.2, R: 12.7, rim: 14, n: 20 };

/* blocks in a row, so that a slanting wall or fence can be walked along */
function row(a, b, r = 0.3) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r * 2)));
  for (let i = 0; i <= n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / n,
      z = a[1] + ((b[1] - a[1]) * i) / n;
    solid(x - r, z - r, x + r, z + r);
  }
}
/* local x, z of a thing turned by yaw to the world, as Batch.at() does */
const turned = (x, z, yaw) => (a, b) => [
  x + a * Math.cos(yaw) + b * Math.sin(yaw),
  z - a * Math.sin(yaw) + b * Math.cos(yaw),
];

export function buildPark({ put, H: mats, pad, base }) {
  const g = new THREE.Group(),
    B = new Batch(false),
    lights = [];
  g.position.y = base;
  const [x0, z0, x1, z1] = pad;
  let q = 23;
  const rnd = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;

  /* lawn over the whole pad, paving on it */
  B.flat('grass', x0, z0, x1, z1, -0.05, '#fff', 4);
  {
    const v = PLAZA.map(([x, z]) => new THREE.Vector2(x, z));
    for (const t of THREE.ShapeUtils.triangulateShape(v, [])) {
      const [a, b, c] = t.map((i) => PLAZA[i]),
        p = (k) => [k[0], 0, k[1]],
        // the darker stripes of the paving run across the ridge
        uv = [a, b, c, c].flatMap(([x, z]) => [x / 4, z / 4]);
      B.quad('pave', p(a), p(b), p(c), p(c), [0, 1, 0], '#d3d5d8', uv);
    }
    for (let i = 0; i < PLAZA.length; i++) {
      const a = PLAZA[i],
        b = PLAZA[(i + 1) % PLAZA.length];
      B.quad(
        'plain',
        [a[0], -0.05, a[1]],
        [b[0], -0.05, b[1]],
        [b[0], 0, b[1]],
        [a[0], 0, a[1]],
        [b[1] - a[1], 0, a[0] - b[0]],
        '#a9a196',
      );
    }
  }
  for (const [a, b, c, d, n] of [
    [x0, z0, x1, z0, [0, 0, -1]],
    [x0, z1, x1, z1, [0, 0, 1]],
    [x0, z0, x0, z1, [-1, 0, 0]],
    [x1, z0, x1, z1, [1, 0, 0]],
  ])
    B.quad('plain', [a, -5, b], [c, -5, d], [c, -0.05, d], [a, -0.05, b], n, '#7f8a5c');

  /* railings towards the view: posts, a handrail and thin bars */
  const fence = (pts, h = 1.1, c = '#5d6568') => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 2.2)),
        at = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
      for (const y of [h, h * 0.66, h * 0.36]) tube(B, 'plain', at(0, y), at(1, y), y === h ? 0.045 : 0.02, 0.03, c, 4);
      for (let k = 0; k <= n; k++) tube(B, 'plain', at(k / n, 0), at(k / n, h), 0.04, 0.04, c, 4);
      row(a, b, 0.2);
    }
  };
  // open at the west corner, where the cabins come in
  fence([
    [2627, 2369.3],
    [2686.6, 2369.3],
    [2690.5, 2385],
    [2696.5, 2405],
    [2701.5, 2430],
    [2705.5, 2455],
    [2705.5, 2480],
    [2702.6, 2499.6],
    [2692, 2507.5],
  ]);
  fence([
    [2677.6, 2526.6],
    [2656.4, 2526.6],
    [2655.4, 2510],
  ]);

  /* clipped hedges along the lawns, and lawns behind them nobody walks on */
  const hedge = (pts, w = 0.9, h = 0.85) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      B.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]));
      B.box('plain', 0, -0.05, 0, w, h, l + w * 0.5, i % 2 ? '#4c6433' : '#506a37', 'b');
      B.at();
      row(a, b, w / 2);
    }
  };
  hedge([
    [2632.5, 2453.2],
    [2650, 2453],
    [2658.2, 2461.8],
    [2666, 2474.5],
    [2670, 2488],
    [2667, 2500.2],
    [2655.5, 2507],
  ]);
  hedge([
    [2692.5, 2509],
    [2683, 2513],
    [2679, 2526],
  ]);

  const block = (x, z, yaw, w, d) => {
    const at = turned(x, z, yaw),
      c = [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)];
    for (let i = 0; i < 4; i++) row(c[i], c[(i + 1) % 4], 0.35);
    solid(x - Math.min(w, d) / 3, z - Math.min(w, d) / 3, x + Math.min(w, d) / 3, z + Math.min(w, d) / 3);
  };

  if (stands({ from: 2016 })) house(B, block);
  apple(B, lights);
  if (stands({ from: 2007 })) bronze(B);
  tents(B);
  restaurant(B, lights);
  domes(B, base, lights);

  /* pavilions along the eastern edge, on their mapped footprints; plain, no signs */
  for (const [x, z, w, d, c] of [
    [2687.4, 2429.4, 7, 14.6, '#e8e4da'],
    [2688.1, 2443.6, 11, 11, '#d9d3c4'],
    [2693.7, 2455.4, 6.2, 9, '#e8e4da'],
  ]) {
    B.at(x, z, 0.13);
    B.box('plain', 0, 0, 0, w - 0.6, 3, d - 0.6, c, 'b');
    B.box('plain', 0, 3, 0, w + 0.4, 0.35, d + 0.4, '#5f6b6e');
    for (let k = -1; k <= 1; k++) B.box('tint', -w / 2 + 0.28, 0.9, (k * d) / 3.4, 0.08, 1.7, d / 4.2, '#fff');
    B.box('plain', -w / 2 - 0.5, 2.55, 0, 1.6, 0.1, d - 1, '#39764f');
    B.box('bulb', -w / 2 + 0.1, 2.85, 0, 0.08, 0.1, d - 2, '#fff');
    B.at();
    block(x, z, 0.13, w - 0.6, d - 0.6);
    lights.push([x - w / 2 - 0.6, 2.6, z, 3, 1, 0.62, 0.3]);
  }

  /* lamps, benches, telescopes */
  for (const [x, z] of [
    [2640, 2371],
    [2670, 2371],
    [2685, 2372],
    [2657, 2376],
    [2660, 2396],
    [2694, 2402],
    [2651, 2416],
    [2647, 2446],
    [2668, 2425],
    [2699, 2424],
    [2702, 2448],
    [2703, 2474],
    [2672.6, 2482],
    [2700, 2497],
    [2676, 2503],
    [2659, 2510],
    [2674.6, 2524],
  ]) {
    tube(B, 'plain', [x, 0, z], [x, 4.4, z], 0.08, 0.05, '#3f484b', 6);
    B.box('bulb', x, 4.4, z, 0.42, 0.34, 0.42, '#fff');
    B.box('plain', x, 4.74, z, 0.6, 0.07, 0.6, '#3f484b');
    solid(x - 0.12, z - 0.12, x + 0.12, z + 0.12);
    lights.push([x, 4.6, z, 3.2, 1, 0.66, 0.34]);
  }
  for (const [x, z, yaw] of [
    [2648, 2371.6, Math.PI],
    [2659, 2371.6, Math.PI],
    [2688.4, 2392, 1.27],
    [2699, 2430, 1.36],
    [2703.4, 2462, 1.57],
    [2672.7, 2494, 1.6],
    [2647, 2450.8, Math.PI],
  ]) {
    B.at(x, z, yaw);
    B.box('plain', 0, 0.42, 0, 1.9, 0.07, 0.46, '#9a6a3c');
    B.box('plain', 0, 0.62, -0.25, 1.9, 0.36, 0.06, '#9a6a3c');
    for (const s of [-0.75, 0.75]) B.box('plain', s, 0, 0, 0.09, 0.42, 0.42, '#3c4644');
    B.at();
    const at = turned(x, z, yaw);
    for (const s of [-0.5, 0.5]) here.seats.push([...at(s, 0.02), yaw, 0.49]);
    row(at(-0.8, -0.1), at(0.8, -0.1), 0.2);
  }
  for (const [x, z, yaw] of [
    [2653.5, 2370.5, Math.PI],
    [2669, 2370.5, 2.9],
    [2634, 2370.6, -2.7],
    [2687, 2378.5, 1.9],
  ]) {
    tube(B, 'plain', [x, 0, z], [x, 1.2, z], 0.09, 0.06, '#54707a', 6);
    B.at(x, z, yaw);
    B.box('plain', 0, 1.2, 0, 0.26, 0.28, 0.6, '#c9a23a');
    B.at();
    solid(x - 0.15, z - 0.15, x + 0.15, z + 0.15);
  }
  /* beds of low flowers in the paving */
  for (const [x, z, r] of [
    [2657, 2384, 2.1],
    [2694.5, 2482, 2.4],
  ]) {
    B.cyl('plain', x, 0, z, r, 0.4, '#b5aa9b', 14);
    B.cyl('plain', x, 0.4, z, r - 0.25, 0.08, '#58432f', 14);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        d = (r - 0.5) * Math.sqrt((i + 0.5) / 46);
      B.box(
        'plain',
        x + Math.sin(a) * d,
        0.45,
        z + Math.cos(a) * d,
        0.34,
        0.14 + rnd() * 0.16,
        0.34,
        ['#c83a34', '#c83a34', '#5f7f3a', '#e8e2d8', '#6f8f44'][(rnd() * 5) | 0],
        'b',
      );
    }
    solid(x - r * 0.72, z - r * 0.72, x + r * 0.72, z + r * 0.72);
    solid(x - r, z - r * 0.35, x + r, z + r * 0.35);
    solid(x - r * 0.35, z - r, x + r * 0.35, z + r);
  }

  const wheel = stands({ from: 2016 }) ? ferris(B, g, put, mats) : null;
  for (const m of put(B, g))
    if (m.material === mats.grass) {
      // the lawns take the colours of the hill, which go by height
      const n = m.geometry.attributes.position.count;
      m.geometry.setAttribute('gy', new THREE.Float32BufferAttribute(new Array(n).fill(base), 1));
    }
  g.add(sparks(lights));
  return { g, wheel };
}
/* young trees: [x, z, kind (0 leafy, 2 conifer), size] */
export const PARK_TREES = [
  [2622, 2478, 0, 0.8],
  [2634, 2486, 0, 0.95],
  [2645, 2472, 0, 0.8],
  [2652, 2482, 2, 0.8],
  [2660, 2492, 0, 0.75],
  [2640, 2502, 0, 0.9],
  [2626, 2510, 2, 1],
  [2648, 2518, 0, 0.8],
  [2636, 2522, 0, 0.9],
  [2690, 2521, 0, 0.8],
  [2700, 2512, 2, 0.9],
  [2708, 2524, 0, 0.9],
  [2711, 2492, 0, 0.8],
  [2712, 2466, 2, 0.9],
  [2711, 2440, 0, 0.8],
  [2708, 2414, 0, 0.75],
  [2702, 2392, 2, 0.8],
  [2697, 2372, 0, 0.8],
  [2638, 2461, 0, 0.7],
  [2659, 2471, 0, 0.7],
];

/* a triangle: Batch knows only quads */
const tri = (B, m, a, b, c, n, k) => B.quad(m, a, b, c, c, n, k);

/* ---------- the cottage standing on its roof (photo of 2019); local +z is the front, facing north-north-west ---------- */
function house(B, block) {
  const X = 2672.6,
    Z = 2385.7,
    yaw = -2.847,
    hx = 6.7,
    hz = 6.2;
  B.at(X, Z, yaw);
  /* window in a brown frame, on a wall facing +z or, with side, facing +-x */
  const win = (x, y, z, w, h, side = 0, pane = '#5a6470') => {
    const p = (u, v, d) => (side ? [z + d * side, v, x + u] : [x + u, v, z + d]),
      n = side ? [side, 0, 0] : [0, 0, 1],
      face = (m, u0, v0, u1, v1, d, c) => B.quad(m, p(u0, v0, d), p(u1, v0, d), p(u1, v1, d), p(u0, v1, d), n, c);
    face('plain', -w / 2 - 0.18, y - 0.18, w / 2 + 0.18, y + h + 0.18, 0.05, '#dccfb4');
    face('plain', -w / 2, y, w / 2, y + h, 0.07, BROWN);
    const k = Math.max(2, Math.round(w / 0.9));
    for (let i = 0; i < k; i++) {
      const u = -w / 2 + (w * i) / k;
      face('tint', u + 0.06, y + 0.07, u + w / k - 0.06, y + h * 0.3, 0.09, pane);
      face('tint', u + 0.06, y + h * 0.3 + 0.08, u + w / k - 0.06, y + h - 0.07, 0.09, pane);
    }
  };
  /* the storey under the lawn: cream walls, a terrace at the western end */
  B.box('plain', -1.1, 4, 0, 11.2, 3, hz * 2, CREAM);
  B.box('plain', 5.6, 4, -3.2, 2.2, 3, hz * 2 - 6.4, CREAM);
  B.box('plain', 5.6, 4, 3, 2.2, 0.15, 6.4, '#b9ab8f');
  for (const [x, z] of [
    [-6.6, hz],
    [-2, hz],
    [4.4, hz],
    [6.5, hz - 0.2],
    [6.5, 0],
  ])
    B.box('plain', x, 4, z, 0.45, 3, 0.45, '#d9ccb0');
  for (let i = 0; i < 6; i++) B.box('plain', 4.8 + i * 0.3, 4.15, hz - 0.1, 0.09, 0.75, 0.09, '#e2d6bd');
  for (let i = 0; i < 18; i++) B.box('plain', 6.6, 4.15, 0.3 + i * 0.32, 0.09, 0.75, 0.09, '#e2d6bd');
  B.box('plain', 5.6, 4.9, hz - 0.1, 2.2, 0.12, 0.2, '#e2d6bd');
  B.box('plain', 6.6, 4.9, 3, 0.2, 0.12, 6.2, '#e2d6bd');
  win(-4.3, 4.35, hz, 2.5, 2.3);
  win(3.4, 4.35, hz, 1.5, 2.2);
  for (const z of [-3.5, 0, 3.5]) win(z, 4.4, -6.7, 1.5, 2.1, -1);
  win(-3.4, 4.4, 6.7, 1.5, 2.1, 1);
  /* the roof, upside down: dark slopes front and back drawn in towards the ground, cream gables at the ends */
  const b = 2.9,
    lx = 5.7;
  for (const s of [-1, 1]) {
    B.quad(
      'plain',
      [-hx, 4.1, s * hz],
      [hx, 4.1, s * hz],
      [lx, 0, s * (hz - 1.5)],
      [-lx, 0, s * (hz - 1.5)],
      [0, -0.4, s],
      SLATE,
    );
    for (let i = 1; i < 11; i++) {
      // courses of the roofing, barely lighter
      const t = i / 11,
        y = 4.1 * t,
        z = hz - 1.5 * (1 - t) + 0.015,
        w = lx + (hx - lx) * t;
      B.quad(
        'plain',
        [-w, y, s * z],
        [w, y, s * z],
        [w, y + 0.05, s * (z + 0.02)],
        [-w, y + 0.05, s * (z + 0.02)],
        [0, 0, s],
        '#2c322f',
      );
    }
    B.quad(
      'plain',
      [s * hx, 4.1, -hz],
      [s * hx, 4.1, hz],
      [s * lx, 0, hz - 1.5],
      [s * lx, 0, -(hz - 1.5)],
      [s, -0.3, 0],
      CREAM,
    );
    win(1.9, 1.7, 6.35, 1.5, 1.4, s);
    win(-1.9, 1.7, 6.35, 1.5, 1.4, s);
    B.quad(
      'plain',
      [s * hx, 4.3, -hz],
      [s * hx, 4.3, hz],
      [s * (hx + 0.1), 3.95, hz],
      [s * (hx + 0.1), 3.95, -hz],
      [s, 0, 0],
      '#b9ab8f',
    );
  }
  /* the bay in the middle with its balcony, and the gable pointing at the ground */
  const f = hz + 1.3,
    cx = 0.9;
  B.box('plain', cx, 4, hz + 0.4, 4.4, 3, 1.8, CREAM);
  win(cx, 4.55, f, 3.2, 2.1, 0, '#8b979c');
  for (const s of [-1, 1]) B.box('plain', cx + s * 2, 4, f, 0.4, 3, 0.3, '#d9ccb0');
  tri(B, 'plain', [cx - 2.2, 4, f], [cx + 2.2, 4, f], [cx, 0, f - 0.7], [0, 0, 1], CREAM);
  for (const s of [-1, 1]) {
    // its dark roof, running back into the slope
    B.quad(
      'plain',
      [cx + s * 2.25, 4.15, f + 0.12],
      [cx, 0, f - 0.55],
      [cx, 0, hz - 1.6],
      [cx + s * 2.9, 4.15, hz - 0.2],
      [s, -0.5, 0.2],
      SLATE,
    );
    B.quad(
      'plain',
      [cx + s * 2.25, 4.15, f + 0.12],
      [cx + s * 2.6, 4.15, f + 0.12],
      [cx + s * 0.2, 0, f - 0.55],
      [cx, 0, f - 0.55],
      [0, 0, 1],
      '#262b29',
    );
  }
  win(cx, 2.35, f - 0.18, 2, 1.1);
  B.box('plain', cx, 3.4, f + 0.3, 3.4, 0.14, 0.8, '#d9ccb0');
  B.box('plain', cx, 4.2, f + 0.6, 3.4, 0.14, 0.2, '#e2d6bd');
  for (let i = 0; i < 12; i++) B.box('plain', cx - 1.55 + i * 0.282, 3.54, f + 0.6, 0.12, 0.66, 0.12, '#e2d6bd');
  /* dormers, their little gables pointing down */
  for (const x of [-4.1, 3.7, 5.6]) {
    const z = hz + 0.05;
    B.box('plain', x, 2.3, z - 0.9, 1.6, 1.25, 1.8, '#d9ccb0');
    win(x, 2.48, z, 1.15, 0.85, 0, '#97a3a4');
    tri(B, 'plain', [x - 0.85, 2.3, z], [x + 0.85, 2.3, z], [x, 1.2, z - 0.25], [0, 0, 1], CREAM);
    for (const s of [-1, 1])
      tri(B, 'plain', [x + s * 0.85, 2.3, z], [x, 1.2, z - 0.25], [x + s * 0.4, 2, z - 1.4], [s, -0.6, 0], '#b9ab8f');
  }
  /* the lawn on top: a thick green slab with a soft edge, hanging over */
  const edge = [
      [-7.9, 5],
      [-7.2, 7],
      [-3, 7.6],
      [-1.8, 8.6],
      [3.6, 8.6],
      [4.6, 7.4],
      [7.4, 7.1],
      [7.8, 5],
      [7.7, -6],
      [6.6, -7.2],
      [-6.6, -7.2],
      [-7.9, -6],
    ],
    n = edge.length;
  for (let i = 0; i < n; i++) {
    const a = edge[i],
      c = edge[(i + 1) % n],
      out = [c[1] - a[1], 0, a[0] - c[0]],
      sgn = out[0] * a[0] + out[2] * a[1] > 0 ? 1 : -1,
      nn = [out[0] * sgn, 0.3, out[2] * sgn];
    B.quad('plain', [a[0], 7, a[1]], [c[0], 7, c[1]], [c[0], 7.55, c[1]], [a[0], 7.55, a[1]], nn, '#24402f');
    tri(B, 'plain', [a[0], 7.55, a[1]], [c[0], 7.55, c[1]], [0, 7.8, 0], [0, 1, 0], '#2f5139');
    tri(B, 'plain', [a[0], 7, a[1]], [c[0], 7, c[1]], [0, 7, 0], [0, -1, 0], '#1b3024');
  }
  B.at();
  block(X, Z, yaw, 13.2, 12.4);
}

/* ---------- the wishing apple: about 2 m high, in a basin 4 m across ---------- */
function apple(B, lights) {
  const [x, z] = APPLE_AT,
    y = 0.75;
  B.lathe(
    'plain',
    x,
    z,
    [
      [2.35, 0],
      [2.35, 0.5],
      [2, 0.5],
      [2, 0.25],
    ],
    20,
    '#b5aa9b',
  );
  B.lathe(
    'water',
    x,
    z,
    [
      [2, 0.36],
      [0, 0.37],
    ],
    20,
    '#fff',
  );
  B.cyl('plain', x, 0.2, z, 0.75, 0.6, '#8f8d88', 12, 0.55);
  const prof = [
    [0.02, 0.1],
    [0.38, 0],
    [0.72, 0.28],
    [0.98, 0.75],
    [1.08, 1.2],
    [1, 1.6],
    [0.74, 1.87],
    [0.42, 1.94],
    [0.16, 1.82],
    [0, 1.72],
  ].map(([r, h]) => [r, y + h]);
  // one cheek yellow, the rest red
  B.lathe('gloss', x, z, prof, 22, '#b3261f', (i, j) => {
    const k = Math.max(0, Math.cos(((i - 5) / 22) * Math.PI * 2)) * (1 - Math.abs(j - 4) / 7);
    return k > 0.62 ? '#e2a532' : k > 0.42 ? '#d2702a' : i % 3 ? '#b3261f' : '#a8221d';
  });
  tube(B, 'plain', [x, y + 1.7, z], [x + 0.12, y + 2.3, z], 0.06, 0.04, '#5a4433', 5);
  B.quad(
    'plain',
    [x + 0.08, y + 2, z],
    [x + 0.5, y + 2.25, z - 0.18],
    [x + 0.95, y + 2.15, z],
    [x + 0.5, y + 2.1, z + 0.2],
    [0, 1, 0],
    '#4d7a35',
  );
  for (let i = 0; i < 10; i++) {
    // thin jets falling inwards
    const a = (i / 10) * Math.PI * 2,
      p = (r, h) => [x + Math.sin(a) * r, h, z + Math.cos(a) * r];
    tube(B, 'water', p(1.85, 0.35), p(1.62, 0.95), 0.025, 0.035, '#fff', 3);
    tube(B, 'water', p(1.62, 0.95), p(1.25, 0.4), 0.035, 0.02, '#fff', 3);
  }
  solid(x - 2.2, z - 1.4, x + 2.2, z + 1.4);
  solid(x - 1.4, z - 2.2, x + 1.4, z + 2.2);
  lights.push([x, 1.6, z + 1.4, 3, 1, 0.5, 0.25]);
}

/* ---------- four bronze musicians, plain figures; one sits on the bench, there is room beside him ---------- */
function bronze(B) {
  const X = 2667,
    Z = 2517,
    yaw = Math.PI; // they look back to the park (estimated)
  B.at(X, Z, yaw);
  B.box('plain', 0, 0, 0, 6.2, 0.12, 3.4, '#7d7a75');
  const y = 0.12,
    limb = (a, b, r0, r1) => tube(B, 'bronze', a, b, r0, r1, BRONZE, 6),
    head = (x, h, z) => {
      B.lathe(
        'bronze',
        x,
        z,
        [
          [0.05, h - 0.03],
          [0.085, h + 0.05],
          [0.115, h + 0.14],
          [0.12, h + 0.2],
          [0.08, h + 0.28],
          [0, h + 0.3],
        ],
        8,
        BRONZE,
      );
      // hair as one plain cap
      B.lathe(
        'bronze',
        x,
        z - 0.02,
        [
          [0.135, h + 0.1],
          [0.15, h + 0.2],
          [0.1, h + 0.3],
          [0, h + 0.33],
        ],
        8,
        '#5f5036',
      );
    },
    body = (x, z, hip, neck) => {
      // jacket: two limbs side by side and shoulders
      for (const s of [-0.09, 0.09]) limb([x + s, hip - 0.12, z], [x + s * 1.35, neck - 0.1, z], 0.14, 0.13);
      limb([x - 0.2, neck - 0.1, z], [x + 0.2, neck - 0.1, z], 0.09, 0.09);
      limb([x, neck - 0.1, z], [x, neck + 0.06, z], 0.07, 0.055);
      head(x, neck + 0.03, z);
    };
  // the bench
  B.box('bronze', -0.2, y + 0.42, -0.1, 2.4, 0.07, 0.5, '#85704b');
  B.box('bronze', -0.2, y + 0.62, -0.38, 2.4, 0.4, 0.06, '#85704b');
  for (const s of [-1.25, 0.85]) B.box('bronze', s, y, -0.12, 0.08, 0.95, 0.5, BRONZE);
  // sitting, with a guitar across the knees
  {
    const x = -0.75,
      z = -0.12;
    body(x, z, y + 0.56, y + 1.12);
    for (const s of [-0.11, 0.11]) {
      limb([x + s, y + 0.55, z], [x + s * 1.3, y + 0.54, z + 0.45], 0.095, 0.075);
      limb([x + s * 1.3, y + 0.54, z + 0.45], [x + s * 1.3, y + 0.05, z + 0.5], 0.07, 0.055);
      B.box('bronze', x + s * 1.3, y, z + 0.57, 0.11, 0.09, 0.28, BRONZE);
    }
    const G = z + 0.26;
    limb([x - 0.24, y + 0.76, G - 0.05], [x - 0.24, y + 0.76, G + 0.06], 0.21, 0.21);
    limb([x + 0.02, y + 0.82, G - 0.05], [x + 0.02, y + 0.82, G + 0.06], 0.16, 0.16);
    for (const [a, r] of [
      [-0.24, 0.21],
      [0.02, 0.16],
    ])
      B.box('bronze', x + a, y + (a ? 0.76 : 0.82) - r * 0.7, G + 0.01, r * 1.4, r * 1.4, 0.11, '#85704b');
    limb([x + 0.1, y + 0.84, G], [x + 0.78, y + 1.02, G], 0.03, 0.025);
    limb([x - 0.24, y + 1, z], [x - 0.4, y + 0.76, z + 0.14], 0.06, 0.05);
    limb([x - 0.4, y + 0.76, z + 0.14], [x - 0.14, y + 0.78, G + 0.09], 0.05, 0.04);
    limb([x + 0.24, y + 1, z], [x + 0.42, y + 0.78, z + 0.14], 0.06, 0.05);
    limb([x + 0.42, y + 0.78, z + 0.14], [x + 0.55, y + 0.95, G + 0.04], 0.05, 0.04);
  }
  // three standing around: behind, and at each end
  for (const [x, z, lean] of [
    [-1.75, -0.35, 0.1],
    [0.35, -0.85, 0],
    [1.55, -0.2, -0.12],
  ]) {
    body(x, z, y + 0.92, y + 1.5);
    for (const s of [-0.1, 0.1]) {
      limb([x + s, y + 0.9, z], [x + s * 1.3, y + 0.05, z + s * 0.4], 0.1, 0.065);
      B.box('bronze', x + s * 1.3, y, z + s * 0.4 + 0.07, 0.11, 0.09, 0.28, BRONZE);
      const e = [x + s * 3.2, y + 1.12, z + 0.02];
      limb([x + s * 2.3, y + 1.39, z], e, 0.065, 0.05);
      limb(e, [x + s * 2.6 + lean, y + 0.9 + Math.abs(lean), z + 0.14], 0.05, 0.04);
    }
    const [a, b] = turned(X, Z, yaw)(x, z);
    solid(a - 0.25, b - 0.25, a + 0.25, b + 0.25);
  }
  B.at();
  const at = turned(X, Z, yaw);
  here.seats.push([...at(0.1, -0.05), yaw, 0.62], [...at(0.65, -0.05), yaw, 0.62]);
  row(at(-1.2, -0.25), at(0.8, -0.25), 0.2);
}

/* ---------- eight bays of dark cloth in a curve, high at the outer edge (drone photo; heights estimated) ---------- */
function tents(B) {
  const mid = [
      [2657.5, 2433],
      [2664, 2440.5],
      [2670.6, 2447.8],
      [2676.8, 2455.4],
      [2682.4, 2463.4],
      [2687, 2472],
      [2690, 2481.2],
      [2691.4, 2490.8],
      [2691.2, 2500],
    ],
    n = mid.length,
    ends = mid.map(([x, z], i) => {
      const a = mid[Math.max(0, i - 1)],
        b = mid[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        nx = -(b[1] - a[1]) / l,
        nz = (b[0] - a[0]) / l,
        w = i === n - 1 ? 5.6 : 6.4;
      // inner side (south-west) low, outer side high
      return [
        [x + nx * w, 3.7, z + nz * w],
        [x - nx * w, 5.4, z - nz * w],
      ];
    });
  const S = 4; // each bay is a sail: its edges are drawn in, its middle hangs
  for (let i = 0; i < n - 1; i++) {
    const [a, b] = ends[i],
      [d, c] = ends[i + 1],
      at = (u, v) => {
        const bow = Math.sin(Math.PI * v) * 0.1,
          e = 0.5 + (u - 0.5) * (1 - bow * 2.2),
          w = 0.5 + (v - 0.5) * (1 - Math.sin(Math.PI * u) * 0.12);
        return [0, 1, 2].map((k) => {
          const p = a[k] + (b[k] - a[k]) * w,
            r = d[k] + (c[k] - d[k]) * w;
          return p + (r - p) * e + (k === 1 ? 0.55 * (4 * (u - 0.5) ** 2) - 0.25 * Math.sin(Math.PI * v) : 0);
        });
      };
    for (let u = 0; u < S; u++)
      for (let v = 0; v < S; v++)
        for (const s of [1, -1])
          B.quad(
            'white',
            at(u / S, v / S),
            at((u + 1) / S, v / S),
            at((u + 1) / S, (v + 1) / S),
            at(u / S, (v + 1) / S),
            [0, s, 0],
            s > 0 ? ((u + v) % 2 ? '#565a60' : '#5b5f65') : '#6d7178',
          );
  }
  for (const [i, e] of ends.entries())
    for (const [k, p] of e.entries()) {
      const h = p[1] + 0.75,
        o = e[1 - k],
        l = Math.hypot(p[0] - o[0], p[2] - o[2]),
        f = [p[0] + ((p[0] - o[0]) / l) * 0.5, p[2] + ((p[2] - o[2]) / l) * 0.5];
      tube(B, 'plain', [f[0], 0, f[1]], [p[0], h, p[2]], 0.11, 0.08, '#dfe2e1', 6);
      solid(f[0] - 0.18, f[1] - 0.18, f[0] + 0.18, f[1] + 0.18);
      if (k && i < n - 1 && i % 2) B.box('bulb', p[0], p[1] - 0.5, p[2], 0.2, 0.2, 0.2, '#fff');
    }
}

/* ---------- the restaurant: glazed walls on the mapped outline, a drum 28 m across with a round roof light ---------- */
function restaurant(B, lights) {
  const h = 5.2,
    P = RESTAURANT,
    n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[i],
      b = P[(i + 1) % n],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    row(a, b, 0.35);
    // local x along the wall, local -z outwards (the outline runs clockwise seen from above)
    B.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, yaw);
    B.box('plain', 0, -1.2, 0.15, l, 1.75, 0.3, '#9c8f7c');
    B.box('plain', 0, 4.3, 0.1, l + 0.3, 1.5, 0.5, '#e6dcc6');
    B.box('plain', 0, 5.8, 0.1, l + 0.5, 0.18, 0.8, '#8a7f70');
    const k = Math.max(2, Math.round(l / 3.6));
    for (let j = 0; j <= k; j++) {
      B.box('plain', -l / 2 + (l * j) / k, 0.5, 0, 0.5, 3.9, 0.5, '#d9c9a4');
      if (j < k)
        for (const t of [0.33, 0.67]) B.box('plain', -l / 2 + (l * (j + t)) / k, 0.5, 0, 0.08, 3.8, 0.14, '#6b5a48');
    }
    B.box('plain', 0, 3.1, 0, l, 0.1, 0.14, '#6b5a48');
    B.quad(
      'diner',
      [-l / 2, 0.5, 0.05],
      [l / 2, 0.5, 0.05],
      [l / 2, 4.3, 0.05],
      [-l / 2, 4.3, 0.05],
      [0, 0, -1],
      '#fff',
    );
    B.at();
  }
  const v = P.map(([x, z]) => new THREE.Vector2(x, z));
  for (const t of THREE.ShapeUtils.triangulateShape(v, [])) {
    const [a, b, c] = t.map((i) => [P[i][0], h, P[i][1]]);
    tri(B, 'plain', a, b, c, [0, 1, 0], '#b7ac9c');
  }
  solid(2602, 2436, 2629, 2458);
  solid(2618, 2408, 2636, 2430);
  const x = 2607.5,
    z = 2441;
  B.lathe(
    'plain',
    x,
    z,
    [
      [13.6, h - 0.6],
      [13.6, h + 0.5],
    ],
    32,
    '#e6dcc6',
  );
  B.lathe(
    'diner',
    x,
    z,
    [
      [13.2, h + 0.5],
      [13.2, h + 2.9],
    ],
    32,
    '#fff',
  );
  for (let i = 0; i < 32; i += 2) {
    const a = (i / 32) * Math.PI * 2;
    B.box('plain', x + Math.sin(a) * 13.3, h + 0.5, z + Math.cos(a) * 13.3, 0.4, 2.4, 0.4, '#d9c9a4');
  }
  B.lathe(
    'plain',
    x,
    z,
    [
      [14.4, h + 2.9],
      [14.4, h + 3.7],
    ],
    32,
    '#efe8d8',
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [14.4, h + 3.7],
      [5, h + 4.5],
    ],
    32,
    '#a89d8e',
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [13.2, h + 2.92],
      [14.4, h + 2.9],
    ],
    32,
    '#cfc5b2',
  );
  B.lathe(
    'plain',
    x,
    z,
    [
      [5, h + 4.4],
      [5, h + 5],
    ],
    20,
    '#e6dcc6',
  );
  B.lathe(
    'tint',
    x,
    z,
    [
      [5, h + 5],
      [3, h + 5.7],
      [0, h + 6],
    ],
    20,
    '#fff',
  );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    lights.push([x + Math.sin(a) * 14.6, h + 1.6, z + Math.cos(a) * 14.6, 4, 1, 0.55, 0.22]);
  }
}

/* ---------- four white domes and a long blue-grey roof, on the ridge south of the park (use unknown) ---------- */
function domes(B, base, lights) {
  const low = (x, z) => ground(x, z) - base,
    rimmed = (x, z, r) => Math.max(...[0, 1, 2, 3, 4, 5].map((k) => low(x + Math.sin(k) * r, z + Math.cos(k) * r))),
    top = low(2689, 2594) + 0.4;
  for (const [x, z, r] of [
    [2663, 2588.6, 9.1],
    [2674.6, 2572.2, 6.6],
    [2675.4, 2609.4, 6.7],
    [2652.4, 2604.3, 4.1],
  ]) {
    const y = rimmed(x, z, r) + 0.5,
      p = [
        [r, low(x, z) - 4],
        [r, y],
      ];
    B.lathe('plain', x, z, p, 20, '#c9cac6');
    B.lathe(
      'plain',
      x,
      z,
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6) * (Math.PI / 2);
        return [r * Math.cos(a), y + r * 0.82 * Math.sin(a)];
      }),
      20,
      '#eef0ef',
      (i) => (i % 2 ? '#e2e6e6' : '#f3f4f2'),
    );
    solid(x - r * 0.75, z - r * 0.75, x + r * 0.75, z + r * 0.75);
    lights.push([x, y + 1.5, z - r, 4, 1, 0.7, 0.42]);
  }
  const x = 2694.1,
    z = 2594.3;
  B.at(x, z, 0.12);
  B.box('plain', 0, low(x, z) - 8, 0, 17, top - low(x, z) + 11, 41, '#d6d2c6');
  for (let k = -4; k <= 4; k++) B.box('tint', -8.54, top + 0.8, k * 4.4, 0.1, 1.8, 3, '#fff');
  for (const s of [-1, 1])
    B.quad(
      'plain',
      [s * 9.6, top + 2.9, -21.4],
      [s * 9.6, top + 2.9, 21.4],
      [0, top + 5.4, 21.4],
      [0, top + 5.4, -21.4],
      [s * 0.3, 1, 0],
      s < 0 ? '#6d8794' : '#7b95a1',
    );
  for (const s of [-1, 1])
    tri(B, 'plain', [-9.6, top + 2.9, s * 21], [9.6, top + 2.9, s * 21], [0, top + 5.4, s * 21], [0, 0, s], '#d6d2c6');
  B.at();
  solid(x - 9, z - 20, x + 9, z + 20);
}

/* ---------- the Ferris wheel of 2016: about 30 m high, twenty closed cabins between two white lattice rims ---------- */
function ferris(B, g, put, mats) {
  const { x, z, yaw, hub, R, rim, n } = WHEEL,
    root = new THREE.Group(),
    turn = new THREE.Group(),
    N = new Batch(false),
    W = 1.55, // each rim stands this far from the middle
    bar = (b, a, c, r = 0.07, k = STEEL, seg = 4) => tube(b, 'wheel', a, c, r, r, k, seg);
  root.position.set(x, hub, z);
  root.rotation.y = yaw;
  /* what stands still: splayed legs on both sides, platforms at the axle, the deck */
  B.at(x, z, yaw);
  B.box('plain', 0, 0, 0, 22, 0.35, 12, '#b9b4aa');
  B.box('plain', 0, 0.35, 0, 7, 0.3, 4.2, '#8d9599');
  for (const s of [-1, 1]) {
    for (const f of [-1, 1]) {
      const foot = [f * 6.4, 0.3, s * 5.4],
        top = [f * 0.35, hub, s * 2.35];
      tube(B, 'wheel', foot, top, 0.3, 0.24, STEEL, 8);
      B.box('plain', f * 6.4, 0.3, s * 5.4, 1.3, 0.5, 1.3, '#8d9599');
      tube(B, 'wheel', [f * 3.6, 0.3, s * 2.4], [f * 0.2, hub - 1, s * 2.3], 0.16, 0.14, STEEL, 6);
      const p = (t) => foot.map((v, i) => v + (top[i] - v) * t);
      if (f > 0)
        for (const t of [0.35, 0.65]) tube(B, 'wheel', p(t), [-p(t)[0], p(t)[1], p(t)[2]], 0.12, 0.12, STEEL, 5);
    }
    B.box('plain', 0, hub - 1.5, s * 3.1, 2.6, 0.12, 1.4, '#8d9599');
    for (const f of [-1.25, 0, 1.25]) B.box('wheel', f, hub - 1.4, s * 3.75, 0.07, 1.1, 0.07, STEEL);
    B.box('wheel', 0, hub - 0.35, s * 3.75, 2.6, 0.07, 0.07, STEEL);
  }
  tube(B, 'wheel', [0, hub, -2.8], [0, hub, 2.8], 0.5, 0.5, '#d5d9d9', 10);
  B.at();
  const at = turned(x, z, yaw),
    c = [at(-11, -6), at(11, -6), at(11, 6), at(-11, 6)];
  for (let i = 0; i < 4; i++) row(c[i], c[(i + 1) % 4], 0.35);
  for (let i = 0; i < 4; i++) {
    // a low fence round the deck
    const a = c[i],
      b = c[(i + 1) % 4];
    for (const y of [0.85, 1.35]) tube(B, 'plain', [a[0], y, a[1]], [b[0], y, b[1]], 0.035, 0.035, '#e3e6e5', 4);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      k = Math.round(l / 2);
    for (let j = 0; j < k; j++) {
      const X = a[0] + ((b[0] - a[0]) * j) / k,
        Z = a[1] + ((b[1] - a[1]) * j) / k;
      tube(B, 'plain', [X, 0.3, Z], [X, 1.35, Z], 0.04, 0.04, '#e3e6e5', 4);
    }
  }
  /* what turns */
  const seg = n * 2,
    pt = (r, i, w) => [Math.cos((i / seg) * Math.PI * 2) * r, Math.sin((i / seg) * Math.PI * 2) * r, w],
    inner = rim - 2.1,
    glow = [];
  for (const s of [-W, W]) {
    for (let i = 0; i < seg; i++) {
      bar(N, pt(rim, i, s), pt(rim, i + 1, s), 0.12);
      bar(N, pt(inner, i, s), pt(inner, i + 1, s), 0.09);
      bar(N, pt(i % 2 ? rim : inner, i, s), pt(i % 2 ? inner : rim, i + 1, s), 0.05, STEEL, 3);
      glow.push([...pt(rim, i, s * 1.08), 1, 1, 0.84, 0.6]);
      if (i % 2) glow.push([...pt(rim * 0.62, i, s), 0.6, 1, 0.84, 0.6]);
    }
    for (let i = 0; i < n; i++) bar(N, pt(0.6, i * 2, s * 1.35), pt(inner, i * 2, s), 0.06, '#e6e9e8', 4);
  }
  for (let i = 0; i < n; i++) {
    // between two cabins the rims are tied together
    const k = i * 2 + 1;
    for (const r of [rim, inner]) bar(N, pt(r, k, -W), pt(r, k, W), 0.07);
    bar(N, pt(inner, k, -W), pt(rim, k, W), 0.045, STEEL, 3);
    bar(N, pt(R, i * 2, -W), pt(R, i * 2, W), 0.06, '#c9cecd');
  }
  tube(N, 'wheel', [0, 0, -W * 1.4], [0, 0, W * 1.4], 0.95, 0.95, '#dfe3e2', 14);
  for (const s of [-1, 1])
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2,
        b = ((i + 1) / 14) * Math.PI * 2,
        w = s * W * 1.4;
      tri(
        N,
        'wheel',
        [0, 0, w],
        [Math.cos(a) * 0.95, Math.sin(a) * 0.95, w],
        [Math.cos(b) * 0.95, Math.sin(b) * 0.95, w],
        [0, 0, s],
        '#c9cecd',
      );
    }
  put(N, turn);
  turn.add(sparks(glow));
  root.add(turn);
  /* a cabin hangs from y = 0: a pod with bevelled ends, dark glass; white parts take its own colour */
  const C = new Batch(false),
    lv = [
      [-2.55, 0.62, 0.68],
      [-1.75, 0.98, 1.02],
      [-0.75, 0.94, 0.98],
      [-0.15, 0.55, 0.62],
    ],
    plan = (y, a, b) => {
      const k = 0.62;
      return [
        [a, b * k],
        [a * k, b],
        [-a * k, b],
        [-a, b * k],
        [-a, -b * k],
        [-a * k, -b],
        [a * k, -b],
        [a, -b * k],
      ].map(([u, v]) => [u, y, v]);
    };
  for (let k = 0; k < 3; k++) {
    const lo = plan(...lv[k]),
      hi = plan(...lv[k + 1]);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8,
        m = [(lo[i][0] + lo[j][0]) / 2, 0, (lo[i][2] + lo[j][2]) / 2];
      C.quad('pod', lo[i], lo[j], hi[j], hi[i], m, '#fff');
      if (i % 2 || k !== 2) {
        // glass set just outside the shell, leaving a coloured frame
        const mix = (p, r, t) => p.map((v, e) => v + (r[e] - v) * t),
          f = k === 0 ? [0.72, 1] : k === 1 ? [0, 0.94] : [0.2, 0.7],
          e = i % 2 ? 0.13 : 0.24,
          q = [
            mix(mix(lo[i], lo[j], e), mix(hi[i], hi[j], e), f[0]),
            mix(mix(lo[i], lo[j], 1 - e), mix(hi[i], hi[j], 1 - e), f[0]),
            mix(mix(lo[i], lo[j], 1 - e), mix(hi[i], hi[j], 1 - e), f[1]),
            mix(mix(lo[i], lo[j], e), mix(hi[i], hi[j], e), f[1]),
          ].map(([u, y, v]) => [u * 1.015, y, v * 1.015]);
        C.quad('pod', ...q, m, '#2b3138');
      }
    }
  }
  C.quad('pod', ...[0, 2, 4, 6].map((i) => plan(...lv[0])[i]), [0, -1, 0], '#555');
  C.quad('pod', ...[0, 2, 4, 6].map((i) => plan(...lv[3])[i]), [0, 1, 0], '#fff');
  C.box('pod', 0, -0.2, 0, 0.16, 0.28, 1.5, '#888');
  const pods = new THREE.InstancedMesh(C.build({ pod: mats.pod }, new THREE.Group())[0].geometry, mats.pod, n),
    tint = ['#2f55a0', '#d8dade', '#2f6a48', '#7c2622', '#d8dade'].map((k) => new THREE.Color(k));
  for (let i = 0; i < n; i++) pods.setColorAt(i, tint[i % 5]);
  pods.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  pods.boundingSphere = new THREE.Sphere(new THREE.Vector3(), rim + 3);
  pods.castShadow = true;
  root.add(pods);
  g.add(root);
  return { turn, pods, R, n };
}
const place = new THREE.Matrix4();
/* one round in about five minutes (estimated) */
export function turnWheel(w, time) {
  const a = time * 0.021;
  w.turn.rotation.z = a;
  for (let i = 0; i < w.n; i++) {
    const t = a + (i / w.n) * Math.PI * 2;
    w.pods.setMatrixAt(i, place.makeTranslation(Math.cos(t) * w.R, Math.sin(t) * w.R, 0));
  }
  w.pods.instanceMatrix.needsUpdate = true;
}
/* the materials only this park needs */
export function parkMats(make) {
  const m = {
    wheel: glowing(make({}), 'wheel', 'e=diffuseColor.rgb*vec3(1.,.76,.48)*1.1;'),
    pod: glowing(make({}), 'pod', 'e=diffuseColor.rgb*vec3(1.,.8,.55)*.12;'),
    // glass with lamps behind it in the evening
    diner: glowing(make({ color: 0x55666c }), 'diner', 'e=vec3(1.,.5,.16)*.8*smoothstep(0.,1.4,vL.y);'),
    gloss: glowing(make({ gloss: true }), 'gloss', 'e=diffuseColor.rgb*.7;'),
    bronze: make({ gloss: true }),
  };
  return m;
}
