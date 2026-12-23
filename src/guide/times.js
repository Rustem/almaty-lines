/* Almaty Lines - what the guide knows about vehicles: which stops belong together, when something leaves there, how long
   a ride takes, and which end of the line lies ahead. All questions about times are asked here and nowhere else. */
import * as T from '../transport.js';
import { cabins, KT } from '../koktobe.js';
import { METRO } from '../metro/index.js';
import { net } from '../map.js';
import { stands } from '../era.js';
import { standing } from '../bikes.js';
import { graph } from './graph.js';

export const LOOK = {
  // colours of the signs over the roofs, the lists and the strip on board
  tram: { c: '#c8372d', w: 'Tram' },
  trolley: { c: '#2467b8', w: 'Trolleybus' },
  bus: { c: '#e6a91f', w: 'Bus', ink: '#241a04' },
  metro: { c: '#7647a8', w: 'Metro' },
  bike: { c: '#2f7d5b', w: 'Bicycles' },
  scooter: { c: '#2f7d5b', w: 'Scooters' },
  gondola: { c: '#1f6f78', w: 'Gondola' },
  walk: { c: '#5c666b', w: 'On foot' },
};
export const BOARD = 5; // seconds a vehicle surely stands with open doors (it halts for 9.5)
/* "Kaldayakov Street" and "Kaldayakov" are the same stop */
export const bare = (n) => n.replace(/ (Street|Avenue|Boulevard)$/i, '');

/* ---------- places where one waits ---------- */
/* signs within 25 m on the same side of the street are one place: { x, z, name, stops, kinds } */
export const groups = [];
const home = new Map();
export function gather() {
  for (const s of T.stops) {
    const g = groups.find((g) => Math.hypot(g.x - s.sx, g.z - s.sz) < 25 && Math.cos(g.yaw - s.yaw) > 0.5);
    if (g) g.stops.push(s);
    else groups.push({ x: s.sx, z: s.sz, yaw: s.yaw, name: bare(s.name), stops: [s] });
    home.set(s, g || groups[groups.length - 1]);
  }
  for (const p of T.paths) {
    const r = T.RATE[p.line];
    // seconds from the line's first metre to each stop, with the halts and junctions on the way
    p.T = (m) =>
      m * r[0] +
      p.stops.reduce((n, q) => n + (q.s < m - 2), 0) * r[1] +
      p.gates.reduce((n, q) => n + (q.s < m), 0) * r[2];
    p.round = p.T(p.len);
    for (const s of p.stops) s.T = p.T(s.s);
    p.row = p.stops.slice().sort((a, b) => a.s - b.s);
  }
  // buildPaths() makes a path of every line that runs in the year shown, in this order
  let i = 0;
  net.lines.forEach((l, k) => {
    if (!stands({ from: l.since, to: l.until })) return;
    const p = T.paths[i++];
    p.ends = graph.ends[k].map(([n, s]) => [n, (s * p.len) / l.len]);
  });
}
export const groupOf = (s) => home.get(s);

/* the end of the line that lies ahead of metre s */
export function headed(path, s) {
  const e = path.ends;
  if (!e) return '';
  return path.ahead(s, e[0][1]) < path.ahead(s, e[1][1]) ? e[0][0] : e[1][0];
}
/* seconds on board from one stop of a line to another */
export const rideTime = (path, a, b) => (((b.T - a.T) % path.round) + path.round) % path.round;
export const lineName = (path) => `${path.S.kind.toLowerCase()} ${path.S.no}`;

/* ---------- when does it leave? ---------- */
/* Seconds until each vehicle stops here, soonest first. departures() of transport.js, once it is there, knows best;
   until then arrivals() is asked. */
const later = { ...T }.departures;
function waits(stop) {
  if (later) {
    const d = later(stop.sx, stop.sz)?.find?.((d) => d.stop === stop || d.path === stop.path);
    const w = d && (d.waits || d.times);
    if (w) return w;
  }
  return T.arrivals(stop);
}
/* seconds until the first vehicle that can still be caught by somebody who is here in `ready` seconds */
export function next(stop, ready = 0, known) {
  const w = known || waits(stop),
    round = stop.path.round;
  for (let k = 0; k < 4; k++)
    for (const t of w) {
      const a = t + k * round;
      if (ready <= (a < 1 ? (T.fleet.find((v) => v.next === stop && v.dwell > 1.3)?.dwell || 0) - 3 : a + BOARD))
        return Math.max(a, ready);
    }
  return Infinity;
}
export { waits };

/* ---------- metro: an exact timetable ---------- */
export const DOWN = 48; // seconds from the street to the platform, 33 to 61 by the size of the stations: ESTIMATED
const STOP = 20,
  EVERY = 204;
const run = (d) => (d > 278.89 ? d / 16.7 + 16.7 : 2 * Math.sqrt(d));
export const stations = () => (METRO.open ? METRO.LINE.stations : []);
export function trains(k, dir, ready) {
  let a = METRO.arrivals(k, dir)[0];
  while (a + STOP - 8 < ready) a += EVERY;
  return Math.max(a, ready);
}
export function metroTime(a, b) {
  const S = stations(),
    d = Math.sign(b - a);
  let t = 0;
  for (let k = a; k !== b; k += d) t += run(Math.abs(S[k + d].s - S[k].s)) + STOP;
  return t;
}
export const metroEnd = (dir) => METRO.LINE.ends[dir].name.en;

/* ---------- gondola, bicycles ---------- */
export const gondola = () => ({
  ride: KT.L / KT.speed + 25,
  wait: cabins.length > 4 ? 12 : KT.L / KT.speed + 40, // two big cabins go to and fro
});
/* where bicycles and scooters stand, one point for each row */
export function cyclePoints() {
  const out = [];
  for (const l of standing.values())
    for (const o of l) {
      const kind = o.k === 'terminal' ? 'bike' : o.k === 'bay' ? 'scooter' : '';
      if (kind && !out.some((q) => q.kind === kind && Math.hypot(q.x - o.x, q.z - o.z) < 14))
        out.push({ kind, x: o.x, z: o.z });
    }
  return out;
}
