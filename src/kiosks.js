/* Almaty Lines - the street kiosks of the 1990s: painted sheet-metal boxes near corners and stops.
   That there were hundreds of alike ones is documented; where each stood and its look are estimated (data/facts/eras.json). */
import * as THREE from 'three';
import { Batch, canvasTex, solid } from './city.js';
import { H, KERB, map, net } from './map.js';
import { hash } from './chunks.js';
import { on } from './world.js';
import { measure, point } from './streets.js';
import { paintWhite } from './cars-then.js';
import { THEN } from './era.js';

const L = 2.6, // along the street
  D = 2.1,
  PAINT = ['#9c6a50', '#9c6a50', '#6d8fae', '#b9bdb6', '#7f9c7a', '#a3a7a2', '#c48250', '#dcd8ca'];
let kit = null;
const spots = new Map(); // chunk -> [x, z, yaw, colour]

/* once, when the network is there; `keep` are points that must stay free, such as stops */
export function planKiosks(keep) {
  if (!THEN.kiosks) return;
  const placed = [];
  for (const e of net.edges) {
    if (e.k < 2 || e.k > 6 || e.len < 60 || Math.hypot(e.p[0] - 200, e.p[1] - 600) > 2600) continue;
    const l = measure(Array.from({ length: e.p.length / 2 }, (_, i) => [e.p[i * 2], e.p[i * 2 + 1]]));
    for (const end of [0, 1])
      for (const side of [-1, 1]) {
        const r = hash(`kiosk${e.i}:${end}${side}`);
        if (r > THEN.kiosks) continue;
        const cut = net.nodes[end ? e.b : e.a].w / 2 + 9,
          row = r < THEN.kiosks * 0.35 ? 3 : 1; // now and then a short row of them
        for (let k = 0; k < row; k++) {
          const s = cut + k * (L + 0.5),
            q = point(l, end ? e.len - s : s),
            off = side * (e.w / 2 + 3.6),
            x = q[0] - Math.cos(q[2]) * off,
            z = q[1] + Math.sin(q[2]) * off,
            yaw = q[2] + (side > 0 ? Math.PI / 2 : -Math.PI / 2); // the window looks at the kerb
          if (keep.some((p) => Math.hypot(p.sx - x, p.sz - z) < 9)) continue;
          if (placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < L + 0.3)) continue;
          placed.push([x, z]);
          const key = Math.floor(x / map.chunk) + '_' + Math.floor(z / map.chunk),
            c = PAINT[(hash(`paint${e.i}${end}${side}`) * PAINT.length) | 0];
          (spots.get(key) || spots.set(key, []).get(key)).push([x, z, yaw, c]);
        }
      }
  }
}
/* well spread numbers for a texture */
const mix = (n) => Math.abs((Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1);
function make(M) {
  const goods = canvasTex(256, 128, (g, w, h) => {
      // shelves of nameless packets and bottles behind bars
      g.fillStyle = '#2b241c';
      g.fillRect(0, 0, w, h);
      const c = ['#c8402e', '#e6c14a', '#e9e4d4', '#3f7d54', '#3c5f94', '#b9793c'];
      for (let y = 0; y < 3; y++)
        for (let x = 4, i = 0; x < w - 10; i++) {
          const r = mix(y * 31 + i),
            s = 7 + r * 11,
            t = 16 + mix(y * 57 + i + 400) * 18;
          g.fillStyle = c[(r * 6) | 0];
          g.fillRect(x, y * 42 + 40 - t, s, t);
          x += s + 2;
        }
      g.fillStyle = '#d9d6cc';
      for (let x = 0; x <= w; x += 32) g.fillRect(x - 1, 0, 2, h);
      for (const y of [40, 82]) g.fillRect(0, y, w, 2);
    }),
    win = new THREE.MeshLambertMaterial({ map: goods, emissive: 0xffffff, emissiveMap: goods, emissiveIntensity: 0 }),
    part = (f) => {
      const B = new Batch(false);
      f(B);
      return B.build(M, new THREE.Group())[0].geometry;
    },
    y = 0.12,
    paintM = paintWhite(new THREE.MeshLambertMaterial({ vertexColors: true })),
    body = part((B) => {
      B.box('plain', 0, 0, 0, L - 0.1, y, D - 0.1, '#8b8781');
      B.box('plain', 0, y, 0, L, 2.2, D, '#fff', 'b');
      for (let x = -L / 2 + 0.2; x < L / 2; x += 0.32)
        for (const s of [-1, 1])
          if (s < 0 || Math.abs(x) > 1.05) B.box('plain', x, y, s * (D / 2), 0.05, 2.2, 0.05, '#fff');
      for (let z = -D / 2 + 0.2; z < D / 2; z += 0.32)
        for (const s of [-1, 1]) B.box('plain', s * (L / 2), y, z, 0.05, 2.2, 0.05, '#fff');
      B.box('plain', 0, y + 2.2, 0.2, L + 0.25, 0.1, D + 0.7, '#9a9a98'); // roof reaching over the counter
      B.box('plain', 0, y + 0.88, D / 2 + 0.12, 1.9, 0.05, 0.26, '#c9c6bd'); // counter
      B.box('plain', 0, y + 1.93, D / 2 + 0.03, 2, 0.2, 0.05, '#efe9d8'); // sign board, left blank
    });
  kit = { body, paintM, win, pane: new THREE.PlaneGeometry(1.9, 0.92).translate(0, y + 1.44, D / 2 + 0.03) };
}
const done = new Set();
/* the kiosks of a near chunk; `put` is the instancing helper of game.js, `city` knows the walls */
export function placeKiosks(c, put, M, city) {
  const list = spots.get(c.k);
  if (!list) return;
  if (!kit) make(M);
  c.kiosks ||= list.filter(([x, z, yaw]) => {
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) {
        const u = (a * L) / 2,
          v = b * (D / 2 + 0.2),
          p = { x: x + Math.cos(yaw) * u + Math.sin(yaw) * v, z: z - Math.sin(yaw) * u + Math.cos(yaw) * v };
        if (on('road', p.x, p.z) || on('water', p.x, p.z) || city.pushOut(p, 0.5)) return false;
      }
    return c.d.trees.every(([a, b]) => Math.hypot(c.x + a / 10 - x, c.z + b / 10 - z) > 1.9);
  });
  put(
    c.kiosks.map(([x, z, yaw, k]) => [x, z, 1, yaw, KERB, k]),
    kit.body,
    kit.paintM,
    -999,
    200,
    true,
  );
  put(
    c.kiosks.map(([x, z, yaw]) => [x, z, yaw]),
    kit.pane,
    kit.win,
    -999,
    130,
  );
  if (done.has(c.k)) return;
  done.add(c.k);
  for (const [x, z, yaw] of c.kiosks) {
    const s = Math.abs(Math.sin(yaw)),
      k = Math.abs(Math.cos(yaw)),
      a = (L * k + D * s) / 2,
      b = (L * s + D * k) / 2;
    solid(x - a, z - b, x + a, z + b);
  }
}
/* n: 0 by day, 1 at night */
export const kioskLight = (n) => kit && (kit.win.emissiveIntensity = n * 0.75);
export const kiosks = () => [...spots.values()].flat();
