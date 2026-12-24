/* Almaty Lines - places to find. x, z: the place; sx, sz: where you arrive, looking at it (or along yaw).
   The place to arrive is chosen by eye, off the road; arrive.js moves it only if something is in the way.
   Positions are OpenStreetMap's. Texts are in src/lang/ (sight.*), checked
   against docs/sights/ as those are finished; names come from data/facts/names.json, by the id or by the keys in `is`. */
import { placesThen } from './era.js';
import { clamp } from './math.js';
import { tr } from './lang.js';
import { labels, sightKey } from './names.js';

const P = (id, x, z, sx, sz, more) => ({ id, x, z, sx, sz, yaw: Math.atan2(x - sx, z - sz), ...more });
export const PLACES = [
  P('kbtu', 6, 60, -7, 101),
  P('opera', 214, 765, 231, 679, { yaw: -0.15 }),
  P('cathedral', 820, -338, 750, -330),
  P('arasan', 450, -370, 462, -290),
  P('mosque', 805, -1396, 768, -1352, { yaw: 2.45 }),
  P('academy', 808, 1085, 798.9, 961),
  P('lermontov', 82, 1375, 100, 1465, { yaw: -2.5 }),
  P('library', -9, 1603, -2, 1533),
  P('hotel', 1184, 1204, 1130, 1330),
  P('palace', 1290, 1330, 1154, 1413, { yaw: 2 }),
  P('arman', 1170, 1525, 1163, 1475.5, { yaw: 0.15 }),
  P('schoolchildren', 1305, 1995, 1240, 2014, { yaw: 1.92 }),
  P('museum', 617, 2206, 520, 2215),
  P('akimat', 210, 2150, 222, 2062, { yaw: -0.12, is: ['republic-square', 'city-hall'] }),
  P('auezov', -2050, 1545, -2050, 1650),
  P('spire', 200, 50, 148.3, 86.9, { yaw: 2.3 }),
  P('tsum', -120, -700, -84, -672, { yaw: -1.8 }),
  P('bazaar', 978, -812, 940.6, -775.4, { yaw: 2.75 }),
  P('glory', 983, -353, 1062, -354, { from: 1975 }),
  P('officers', 1140, -390, 1092, -372, { is: ['house-of-officers', 'folk-instruments-museum'] }),
  P('kasteev', -1920, 2230, -1949, 2143, { yaw: 0.1, from: 1976 }),
  P('station', -315, -2002, -322, -1925),
  P('circus', -2098, 1839, -2070, 1740, { from: 1972 }),
  P('gondola', 1291, 1488, 1278, 1474),
  P('koktobe', 2678, 2425, 2646, 2440, { top: true }),
];
const walls = {}; // id: outlines, in metres
export async function loadWalls() {
  const r = await fetch('data/sights.json');
  if (!r.ok) throw new Error(`The sights did not load (${r.status})`);
  for (const [id, l] of Object.entries(await r.json())) walls[id] = l.map((p) => Float32Array.from(p, (v) => v / 10));
}
/* metres from x, z to a sight: to the spot in front of it, where one sees it whole (steps and hedges may keep one from
   coming closer), or to its walls */
export const nearSight = (l, x, z) => Math.min(Math.hypot(l.sx - x, l.sz - z), nearWalls(l, x, z));
/* 0 inside; to a square of 20 m around its point if it is not a building */
export function nearWalls(l, x, z) {
  const far = Math.hypot(Math.max(0, Math.abs(l.x - x) - 10), Math.max(0, Math.abs(l.z - z) - 10));
  if (!walls[l.id] || far > 300) return far;
  let m = 1e9;
  for (const p of walls[l.id]) {
    let inside = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const ex = p[i] - p[j],
        ez = p[i + 1] - p[j + 1],
        t = clamp(((x - p[j]) * ex + (z - p[j + 1]) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      m = Math.min(m, Math.hypot(x - p[j] - ex * t, z - p[j + 1] - ez * t));
      if (p[i + 1] > z !== p[j + 1] > z && x < (-ex * (z - p[i + 1])) / -ez + p[i]) inside = !inside;
    }
    if (inside) return 0;
  }
  return m;
}
/* the sights of the year shown: n the name, o the second name in small letters, t the text, all as the language is */
export const sightsNow = () =>
  placesThen(PLACES).map((l) => {
    const keys = l.is || [sightKey(l.id)];
    return Object.defineProperties(
      { ...l, keys },
      {
        n: { enumerable: true, get: () => labels(keys).name },
        o: { enumerable: true, get: () => labels(keys).other },
        t: { enumerable: true, get: () => tr(`sight.${l.id}${l.then ? '.then' : ''}`) },
      },
    );
  });
