/* Almaty Lines - what a picture is called: the one place that knows where names and the year come from.
   When the table of names (data/facts/names.json) is read by the game, only this function changes. */
import { YEAR } from '../era.js';
import { streetName } from '../map.js';
import { METRO } from '../metro/index.js';
import { W, onPad } from '../world.js';
import { T } from './words.js';

/* { place, year } for where the player is now, in the year and the language of the game.
   sights: the places of the year, see places.js; eye: the camera { x, z, yaw } */
export function placeAndYear(G, sights, eye) {
  const p = G.p,
    year = String(YEAR);
  if (METRO.inside) {
    const t = METRO.ride && METRO.states[METRO.ride.i],
      s = METRO.LINE.stations[METRO.k];
    return { place: t && !t.stop ? T.metro : T.station(s.n.en), year };
  }
  if (p.top || G.gon || onPad(p.x, p.z)) return { place: T.hill, year };
  const seen = !G.ride && sightIn(eye, sights);
  return { place: seen?.n || streetName(p.x, p.z)?.en || T.city, year };
}
const box = (l, x, z) => Math.hypot(Math.max(0, Math.abs(x - l.x) - 10), Math.max(0, Math.abs(z - l.z) - 6)),
  q = { x: 0, z: 0 };
/* The sight in the middle of the picture, if it is near and no building stands before it; else the one the player is at,
   by the same distance at which the game says that it has been found. */
function sightIn(eye, sights) {
  let best = null,
    m = 0.4; // radians to either side
  for (const l of sights) {
    const dx = l.x - eye.x,
      dz = l.z - eye.z,
      d = Math.hypot(dx, dz);
    if (d > 180 || d < 1) continue;
    const off = Math.abs(Math.acos(Math.min(1, (-Math.sin(eye.yaw) * dx - Math.cos(eye.yaw) * dz) / d)));
    if (off < m && !hidden(eye, dx / d, dz / d, d - 45)) {
      m = off;
      best = l;
    }
  }
  if (best) return best;
  m = 30;
  for (const l of sights) {
    const d = box(l, eye.x, eye.z);
    if (d < m) {
      m = d;
      best = l;
    }
  }
  return best;
}
/* a wall within the first `far` metres; what comes after is the sight itself */
function hidden(eye, dx, dz, far) {
  for (let d = 3; d < far; d += 2) {
    q.x = eye.x + dx * d;
    q.z = eye.z + dz * d;
    if (W.city?.pushOut(q, 0.1)) return true;
  }
  return false;
}
