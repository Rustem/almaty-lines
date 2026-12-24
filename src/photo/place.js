/* Almaty Lines - what a picture is called. Names come from data/facts/names.json, in the year and language of the game. */
import { YEAR } from '../era.js';
import { tr } from '../lang.js';
import { streetAt } from '../map.js';
import { METRO } from '../metro/index.js';
import { nameOf } from '../names.js';
import { nearWalls } from '../places.js';
import { W, onPad } from '../world.js';
import { KT } from '../koktobe.js';

/* { place, year } for where the player is now. sights: the places of the year, see places.js; eye: the camera { x, z, yaw } */
export function placeAndYear(G, sights, eye) {
  const p = G.p,
    year = String(YEAR);
  if (METRO.inside) {
    const t = METRO.ride && METRO.states[METRO.ride.i],
      s = METRO.LINE.stations[METRO.k];
    return { place: t && !t.stop ? tr('metro') : `${nameOf(s.key)} · ${tr('metro')}`, year };
  }
  if (G.gon) return { place: tr(KT.old ? 'gondola.old' : 'gondola'), year };
  if (p.top || onPad(p.x, p.z)) return { place: nameOf('koktobe'), year };
  const seen = !G.ride && (faced(eye, sights) || sightIn(eye, sights));
  return { place: seen?.n || nameOf(streetAt(p.x, p.z) || 'city', 'full'), year };
}
/* the sight whose walls fill the middle of the picture, also where only a corner of it is seen */
function faced(eye, sights) {
  const near = sights.filter((l) => !l.top && Math.hypot(l.x - eye.x, l.z - eye.z) < 420);
  for (const a of [0, 0.12, -0.12, 0.24, -0.24]) {
    const dx = -Math.sin(eye.yaw + a),
      dz = -Math.cos(eye.yaw + a);
    // a tree or a lamp in front does not count, a wall three metres thick ends the look
    for (let d = 3, wall = 0; d < 320 && wall < 3; d += 1.5) {
      const x = (q.x = eye.x + dx * d),
        z = (q.z = eye.z + dz * d);
      const l = near.find((l) => Math.hypot(l.x - x, l.z - z) < 150 && nearWalls(l, x, z) < 1);
      if (l) return l;
      wall = W.city?.pushOut(q, 0.1) ? wall + 1.5 : 0;
    }
  }
  return null;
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
