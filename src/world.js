/* Almaty Lines - questions about the place you stand on: what you walk into, what you walk on. */
import { H, KERB } from './map.js';
import { pushOut as pushBoxes, solid } from './city.js';

export const W = {
  city: null, // the City of chunks.js, once it exists
  floors: [], // steps and terraces of the landmarks, see landmarks/index.js
  seats: [], // [x, z, yaw, seat height above the ground] places to sit outdoors; people/index.js fills some
  wells: [], // metro entrances: stairs below the ground, see metro/street.js
  wellAt: () => null,
  blocked: () => false, // nothing is planted or parked on an entrance
  pad: null, // [x0, z0, x1, z1, height] a built platform above the ground: the park on Kok-Tobe
};
export { solid };
const local = (f, x, z) => {
  const c = Math.cos(f.m.yaw),
    s = Math.sin(f.m.yaw),
    dx = x - f.m.x,
    dz = z - f.m.z;
  return [dx * c - dz * s, dx * s + dz * c];
};
/* keep a circle out of buildings and street furniture; true if it touched something */
export function pushOut(p, r) {
  const a = W.city?.pushOut(p, r),
    b = pushBoxes(p, r);
  return a || b;
}
export const onPad = (x, z) => W.pad && x > W.pad[0] && x < W.pad[2] && z > W.pad[1] && z < W.pad[3];
/* height of the surface above the terrain: 0 on the carriageway, KERB on pavements and lawns */
export function groundAt(x, z, y) {
  // only the player goes down: they pass their own height
  const w = y === undefined || !W.wells.length ? null : W.wellAt(x, z);
  if (w !== null) return w;
  if (onPad(x, z)) return W.pad[4];
  for (const f of W.floors) {
    if (Math.abs(x - f.m.x) > f.R || Math.abs(z - f.m.z) > f.R) continue;
    const [a, b] = local(f, x, z);
    if (a > f.x0 && a < f.x1 && b > f.z0 && b < f.z1)
      return Math.max(KERB, f.m.base + f.h0 + ((f.h1 - f.h0) * (b - f.z0)) / (f.z1 - f.z0) - H(x, z));
  }
  return W.city?.at(x, z)?.low ? W.city.groundAt(x, z) : KERB;
}
export const on = (n, x, z) =>
  (!!W.city?.on(n, x, z) || (n === 'water' && !!W.city?.on('river', x, z))) &&
  !(W.wells.length && W.wellAt(x, z) !== null);
/* Keep `p` inside the map; true if it was outside. */
export function hold(p, map, m = 30) {
  const x = Math.min(map.x1 - m, Math.max(map.x0 + m, p.x)),
    z = Math.min(map.z1 - m, Math.max(map.z0 + m, p.z)),
    out = x !== p.x || z !== p.z;
  p.x = x;
  p.z = z;
  return out;
}
