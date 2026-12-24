/* Almaty Lines - street name plates on a post at the corners, with the name of the year shown and nothing else: in
   Russian for 1990-95, in Kazakh and Russian for 2000. Which languages they were in is ESTIMATED.
   Only for earlier years; today's plates belong to the street furniture of today. Plate colours are estimated. */
import * as THREE from 'three';
import { Batch, canvasTex } from './city.js';
import { H, KERB, map, nearestRoad, net } from './map.js';
import { on } from './world.js';
import { YEAR, ERAS } from './era.js';
import { signOf } from './names.js';

const COLS = 2,
  ROWS = 48;
let mat = null;
const slot = new Map(), // street name -> place in the atlas
  posts = new Map(); // chunk -> [x, z, name along x, name along z]
const words = (key) =>
  [YEAR >= 1996 && signOf(key, 'kk'), signOf(key, 'ru')].filter((n, i, l) => n && l.indexOf(n) === i).join('  ·  ');
export function planPlates() {
  if (YEAR >= ERAS[0].year) return;
  const all = [],
    uses = new Map();
  for (const n of net.nodes) {
    if (n.out.length < 3) continue;
    // the two streets that cross here, found by their direction
    const found = [null, null];
    for (const [i, d] of n.out) {
      const e = net.edges[i],
        k = d ? 0 : e.p.length - 2,
        q = d ? 2 : -2,
        dx = e.p[k + q] - e.p[k],
        dz = e.p[k + q + 1] - e.p[k + 1],
        l = Math.hypot(dx, dz) || 1,
        r = nearestRoad(n.x + (dx / l) * 14, n.z + (dz / l) * 14, 5, (s) => s.s >= 0 && s.k !== 'pedestrian');
      if (r) found[Math.abs(dx) > Math.abs(dz) ? 0 : 1] ??= [words(map.names[r.road.s]), r.road.w];
    }
    if (!found[0]?.[0] || !found[1]?.[0] || found[0][0] === found[1][0]) continue;
    const x = n.x + found[1][1] / 2 + 3,
      z = n.z - found[0][1] / 2 - 3;
    if (all.some((p) => Math.hypot(p[0] - x, p[1] - z) < 30)) continue;
    all.push([x, z, found[0][0], found[1][0]]);
    for (const f of found) uses.set(f[0], (uses.get(f[0]) || 0) + 1);
  }
  [...uses]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, COLS * ROWS)
    .forEach(([n], i) => slot.set(n, i));
  for (const p of all) {
    if (!slot.has(p[2]) || !slot.has(p[3])) continue;
    const k = Math.floor(p[0] / map.chunk) + '_' + Math.floor(p[1] / map.chunk);
    (posts.get(k) || posts.set(k, []).get(k)).push(p);
  }
}
function paint() {
  const map = canvasTex(1024, 1920, (g, w, h) => {
    const W = w / COLS,
      R = h / ROWS;
    g.fillStyle = '#1d4f8f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f3ec';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 25px "Golos Text",Arial';
    for (const [n, i] of slot) {
      const x = (i % COLS) * W,
        y = Math.floor(i / COLS) * R;
      g.fillText(n, x + W / 2, y + R / 2 + 1, W - 34);
      g.strokeStyle = '#f4f3ec';
      g.lineWidth = 2;
      g.strokeRect(x + 5, y + 4, W - 10, R - 8);
    }
  });
  mat = new THREE.MeshLambertMaterial({ map });
}
export function placePlates(c, g, M) {
  const list = posts.get(c.k);
  if (!list) return;
  if (!mat) paint();
  const B = new Batch(false);
  B.lift = H;
  for (const [x, z, a, b] of list) {
    if (on('road', x, z)) continue;
    B.at(x, z);
    B.cyl('plain', 0, KERB, 0, 0.035, 2.75, '#8b9190', 6);
    // one plate along each street, readable from both sides
    for (const [n, y, ux, uz] of [
      [a, 2.42, 1, 0],
      [b, 2.68, 0, 1],
    ]) {
      const i = slot.get(n),
        u0 = (i % COLS) / COLS,
        v1 = 1 - Math.floor(i / COLS) / ROWS,
        v0 = v1 - 1 / ROWS,
        u1 = u0 + 1 / COLS,
        w = 0.82;
      for (const s of [-1, 1]) {
        const o = 0.045 * s,
          P = (t, h) => [ux * t + uz * o, y + h, uz * t + ux * o],
          m = ux ? s : -s; // left to right as seen from this side
        B.quad(
          'plate',
          P(-w * m, -0.075),
          P(w * m, -0.075),
          P(w * m, 0.075),
          P(-w * m, 0.075),
          [uz * s, 0, ux * s],
          '#fff',
          [u0, v0, u1, v0, u1, v1, u0, v1],
        );
      }
    }
  }
  B.at();
  for (const m of B.build({ ...M, plate: mat }, g)) {
    m.matrixAutoUpdate = false;
    m.castShadow = false;
  }
}
export const plates = () => [...posts.values()].flat();
