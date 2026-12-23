/* Almaty Lines - places modelled by hand on their real footprints.
   A model: { x, z, yaw } its frame (local x to the right along the front, z out of the front, seen from inside),
   skins: { osm id: how the streamed footprint is dressed near by, or null to leave it out },
   floors: steps and terraces you can stand on, walls: lines you bump into,
   bare: (x, z) => true where its own paving covers a lawn of the map (local metres): no grass grows there,
   seats: [x, z, yaw, height above the floor] where people may sit,
   facades: { name: (g, e, W, H) => paint } extra wall textures, used as skins[].mat or a Batch material,
   build(B, api): the model near by; far(B, api): optional cheap silhouette from about 300 m on (then every skin that is
   null is left out there too), from / to: years it stands (see era.js); api.year is the year shown.
   Heights in build() are from the ground at x, z. Every other .js file in this folder is picked up by itself and must
   `export default` its model, or an array of them. */
import { Batch } from '../city.js';
import { H, map } from '../map.js';
import { W, solid } from '../world.js';
import { YEAR, stands, unbuilt } from '../era.js';

const files = import.meta.glob(['./*.js', '!./index.js'], { eager: true, import: 'default' });
export const MODELS = Object.values(files)
  .flat()
  .filter((m) => {
    const ids = Object.keys(m.skins || {});
    return stands(m) && !(ids.length && ids.every(unbuilt)); // see data/facts/eras.json
  });
export const facades = Object.assign({}, ...MODELS.map((m) => m.facades || {}));
/* footprints left out at a distance as well, because the model has its own silhouette */
export const farOut = new Set(
  MODELS.flatMap((m) => (m.far ? Object.keys(m.skins || {}).filter((k) => m.skins[k] === null) : [])),
);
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
    for (const [x, z, yaw, h] of m.seats || []) W.seats.push([...out(m, x, z), yaw + m.yaw, h]);
    for (const [x0, z0, x1, z1] of m.walls || []) {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.8));
      for (let i = 0; i <= n; i++) {
        const [x, z] = out(m, x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n);
        solid(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
      }
    }
  }
}
/* does a landmark's paving cover this place? */
const paved = MODELS.filter((m) => m.bare);
export function pavedOver(x, z) {
  for (const m of paved) {
    const dx = x - m.x,
      dz = z - m.z;
    if (Math.abs(dx) > 160 || Math.abs(dz) > 160) continue;
    const c = Math.cos(m.yaw),
      s = Math.sin(m.yaw);
    if (m.bare(dx * c - dz * s, dx * s + dz * c)) return true;
  }
  return false;
}
/* called when a chunk is built */
export function placeLandmarks(c, g, mats, near) {
  for (const m of MODELS) {
    if (Math.floor(m.x / map.chunk) !== c.i || Math.floor(m.z / map.chunk) !== c.j) continue;
    const draw = near ? m.build : m.far;
    if (!draw) continue;
    const B = new Batch(false).at(m.x, m.z, m.yaw);
    B.lift = () => m.base;
    draw.call(m, B, {
      year: YEAR,
      out: (x, z) => out(m, x, z),
      ground: (x, z) => H(...out(m, x, z)) - m.base,
    });
    for (const q of B.build(mats, g)) q.matrixAutoUpdate = false;
  }
}
