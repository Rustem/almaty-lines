/* Almaty Lines - questions about the place you stand on: what you walk into, what you walk on. */
import { KERB } from './map.js';
import { pushOut as pushBoxes, solid } from './city.js';

export const W = {
  city: null, // the City of chunks.js, once it exists
  pad: null, // [x0, z0, x1, z1, height] a built platform above the ground: the park on Kok-Tobe
};
export { solid };
/* keep a circle out of buildings and street furniture; true if it touched something */
export function pushOut(p, r) {
  const a = W.city?.pushOut(p, r),
    b = pushBoxes(p, r);
  return a || b;
}
export const onPad = (x, z) => W.pad && x > W.pad[0] && x < W.pad[2] && z > W.pad[1] && z < W.pad[3];
/* height of the surface above the terrain: 0 on the carriageway, KERB on pavements and lawns */
export function groundAt(x, z) {
  if (onPad(x, z)) return W.pad[4];
  return W.city?.at(x, z)?.low ? W.city.groundAt(x, z) : KERB;
}
export const on = (n, x, z) => !!W.city?.on(n, x, z);
/* Keep `p` inside the map; true if it was outside. */
export function hold(p, map, m = 30) {
  const x = Math.min(map.x1 - m, Math.max(map.x0 + m, p.x)),
    z = Math.min(map.z1 - m, Math.max(map.z0 + m, p.z)),
    out = x !== p.x || z !== p.z;
  p.x = x;
  p.z = z;
  return out;
}
