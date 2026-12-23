/* Almaty Lines - places modelled by hand on their real footprints.
   A model: { x, z, yaw } its frame (local x to the right along the front, z out of the front, seen from inside),
   skins: { osm id: how the streamed footprint is dressed near by, or null to leave it out },
   floors: steps and terraces you can stand on, build(B, api). Heights in build() are from the ground at x, z. */
import { Batch } from '../city.js';
import { H, map } from '../map.js';
import { W, solid } from '../world.js';
import { kbtu } from './kbtu.js';

export const MODELS = [kbtu];
export const skins = new Map(MODELS.flatMap((m) => Object.entries(m.skins || {})));

const out = (m, x, z) => {
  const c = Math.cos(m.yaw),
    s = Math.sin(m.yaw);
  return [m.x + x * c + z * s, m.z - x * s + z * c];
};
/* once, after the map is loaded: what can be stood on and bumped into */
export function settleLandmarks() {
  for (const m of MODELS) {
    m.base = H(m.x, m.z);
    for (const f of m.floors || []) W.floors.push({ ...f, m, R: Math.hypot(f.x1 - f.x0, f.z1 - f.z0) + 60 });
    for (const [x0, z0, x1, z1] of m.walls || []) {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.8));
      for (let i = 0; i <= n; i++) {
        const [x, z] = out(m, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
        solid(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
      }
    }
  }
}
/* called when a near chunk is built */
export function placeLandmarks(c, g, mats) {
  for (const m of MODELS) {
    if (Math.floor(m.x / map.chunk) !== c.i || Math.floor(m.z / map.chunk) !== c.j) continue;
    const B = new Batch(false).at(m.x, m.z, m.yaw);
    B.lift = () => m.base;
    m.build(B, { out: (x, z) => out(m, x, z), ground: (x, z) => H(...out(m, x, z)) - m.base });
    for (const q of B.build(mats, g)) q.matrixAutoUpdate = false;
  }
}
