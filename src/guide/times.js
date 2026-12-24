/* Almaty Lines - what the guide knows about vehicles: which stops belong together, when something leaves there, how long
   a ride takes, and which end of the line lies ahead. All questions about times are asked here and nowhere else. */
import { RATE, callsAt, fleet, paths, stops } from '../transport.js';
import { cabins, KT } from '../koktobe.js';
import { METRO } from '../metro/index.js';
import { nameOf } from '../names.js';
import { standing } from '../bikes.js';

export const BOARD = 5; // seconds a vehicle surely stands with open doors (it halts for 9.5)

/* ---------- places where one waits ---------- */
/* one for each shelter, as on the stop card: { x, z, stop: the one the shelter belongs to, stops } */
export const groups = [];
const home = new Map();
export function gather() {
  for (const s of stops) {
    if (s.group[0] !== s) continue;
    const g = {
      x: s.sx,
      z: s.sz,
      stop: s,
      stops: s.group,
      get name() {
        return s.name;
      },
    };
    groups.push(g);
    for (const q of s.group) home.set(q, g);
  }
  for (const p of paths) {
    const r = RATE[p.line];
    // seconds from the line's first metre to each stop, with the halts and junctions on the way
    p.T = (m) =>
      m * r[0] +
      p.stops.reduce((n, q) => n + (q.s < m - 2), 0) * r[1] +
      p.gates.reduce((n, q) => n + (q.s < m), 0) * r[2];
    p.round = p.T(p.len);
    for (const s of p.stops) s.T = p.T(s.s);
    p.row = p.stops.slice().sort((a, b) => a.s - b.s);
  }
}
export const groupOf = (s) => home.get(s);

/* seconds on board from one stop of a line to another */
export const rideTime = (path, a, b) => (((b.T - a.T) % path.round) + path.round) % path.round;
export const lineName = (path) => path.low;

/* ---------- when does it leave? ---------- */
/* seconds until each vehicle stops here, soonest first: from the list behind departures(), so that guide and stop card say the same */
export const waits = (stop) => callsAt(stop).lines.find((l) => l.stop === stop).waits;
/* seconds until the first vehicle that can still be caught by somebody who is here in `ready` seconds */
export function next(stop, ready = 0, known) {
  const w = known || waits(stop),
    round = stop.path.round;
  for (let k = 0; k < 4; k++)
    for (const t of w) {
      const a = t + k * round;
      if (ready <= (a < 1 ? (fleet.find((v) => v.next === stop && v.dwell > 1.3)?.dwell || 0) - 3 : a + BOARD))
        return Math.max(a, ready);
    }
  return Infinity;
}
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
export const metroEnd = (dir) => nameOf(METRO.LINE.ends[dir].key);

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
