/* Almaty Lines - Metro Line 1 as a timetable. Underground is its own straight world: z runs along the line from
   Raiymbek batyr (0) towards the west, x across, y from the platform floor. real() turns it back into map metres.
   Where every train is depends only on the clock, so arrival times are exact. */
import facts from '../../data/facts/metro-line.json';
import doors from '../../data/facts/metro-entrances.json';
import { clamp, lerp } from '../math.js';
import { YEAR } from '../era.js';
import { net } from '../map.js';
import { metroKey, signOf } from '../names.js';

export const DWELL = 20, // seconds at a platform (real about 30, estimated)
  VMAX = 16.7, // 60 km/h
  ACC = 1,
  EVERY = 204, // the shortest weekday gap in the official timetable
  TAIL = 190, // how far a train runs on behind the last platform before it turns back
  HALF = 52; // half a platform: 104 m
/* The game opens a station in the first full year of its life; "now" shows everything that is open today. */
const openIn = (s) => s.opened <= (YEAR >= 2026 ? YEAR + '-12-31' : YEAR + '-06-30');
export const ALL = facts.stations.filter(openIn);
export const OPEN = ALL.length > 0;
/* platform centres from the dossiers in docs/research/: OSM's own station points are off for some */
const CENTRE = {
  'Raiymbek batyr': [121, -1752],
  'Zhibek Zholy': [238, -529],
  Almaly: [321, 380],
  Abay: [432, 1458],
  Baikonur: [-1162, 1606],
  'Auezov Theatre': [-2255, 1722],
};
export const LINE = { stations: [], len: 0 };
let P = [], // the real track, [x, z, metres from the first station]
  segs = [],
  T = 0,
  N = 0;

function near(x, z) {
  let m = 1e9,
    s = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az, as] = P[i],
      ex = P[i + 1][0] - ax,
      ez = P[i + 1][1] - az,
      l = Math.hypot(ex, ez) || 1,
      t = clamp(((x - ax) * ex + (z - az) * ez) / l / l, 0, 1),
      d = Math.hypot(x - ax - ex * t, z - az - ez * t);
    if (d < m) {
      m = d;
      s = as + t * l;
    }
  }
  return [s, m];
}
/* map position and heading of a point z metres along the line */
export function real(z, x = 0, o = {}) {
  const s = z + LINE.at0;
  let i = 0;
  while (i < P.length - 2 && P[i + 1][2] < s) i++;
  const a = P[i],
    b = P[i + 1],
    l = b[2] - a[2] || 1,
    t = (s - a[2]) / l,
    dx = (b[0] - a[0]) / l,
    dz = (b[1] - a[1]) / l;
  o.x = a[0] + (b[0] - a[0]) * t + x * dz;
  o.z = a[1] + (b[1] - a[1]) * t - x * dx;
  o.yaw = Math.atan2(dx, dz);
  return o;
}
export const track = () => P;
/* distance from the middle of the line to a track; the two run apart at stations with wide platforms */
export function half(z) {
  const S = LINE.stations;
  if (z <= S[0].s) return S[0].tc;
  for (let k = 0; k + 1 < S.length; k++)
    if (z < S[k + 1].s) {
      const t = clamp((z - S[k].s - 160) / (S[k + 1].s - S[k].s - 320), 0, 1);
      return lerp(S[k].tc, S[k + 1].tc, t * t * (3 - 2 * t));
    }
  return S[S.length - 1].tc;
}
export const trackX = (dir, z) => -dir * half(z); // trains keep to the right

const runTime = (d) => (d > (VMAX * VMAX) / ACC ? d / VMAX + VMAX / ACC : 2 * Math.sqrt(d / ACC));
function runAt(d, t) {
  const all = runTime(d),
    v = Math.min(VMAX, Math.sqrt(d * ACC)),
    ta = v / ACC;
  if (t < ta) return [(ACC * t * t) / 2, ACC * t];
  if (t > all - ta) return [d - (ACC * (all - t) ** 2) / 2, ACC * (all - t)];
  return [(ACC * ta * ta) / 2 + v * (t - ta), v];
}

/* a station's key in data/facts/names.json, and its name as on the signs, which are in three languages */
export function named(f) {
  const key = metroKey(f.name.kk),
    n = (l, form) => signOf(key, l, form);
  return { key, n: { kk: n('kk', 'full'), ru: n('ru', 'full'), en: n('en', 'full') } };
}
/* trackCentre: { station name: metres from the platform's middle to the track } */
export function buildLine(trackCentre) {
  const a = facts.stations[0],
    e = facts.stations[5],
    far = (t, s) => {
      let m = 1e9;
      for (let i = 0; i < t.p.length; i += 2) m = Math.min(m, Math.hypot(t.p[i] / 10 - s.x, t.p[i + 1] / 10 - s.z));
      return m;
    },
    t = net.metro.tracks.find((t) => !t.service && far(t, a) < 90 && far(t, e) < 90);
  P = [];
  for (let i = 0; i < t.p.length; i += 2) P.push([t.p[i] / 10, t.p[i + 1] / 10, 0]);
  if (Math.hypot(P[0][0] - a.x, P[0][1] - a.z) > Math.hypot(P.at(-1)[0] - a.x, P.at(-1)[1] - a.z)) P.reverse();
  for (let i = 1; i < P.length; i++) P[i][2] = P[i - 1][2] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  LINE.stations = ALL.filter((s) => s.in_map_box).map((f, k) => {
    const [x, z] = CENTRE[f.name.en];
    return {
      k,
      ...named(f),
      f,
      x,
      z,
      s: near(x, z)[0],
      tc: trackCentre[f.name.en],
      doors: doors.entrances.filter((d) => d.station === f.name.en),
    };
  });
  const S = LINE.stations;
  LINE.at0 = S[0].s;
  for (const s of S) s.s -= LINE.at0;
  LINE.len = S[S.length - 1].s;
  LINE.ends = { 1: named(ALL[ALL.length - 1]), '-1': named(ALL[0]) };
  // one round trip
  segs = [];
  T = 0;
  const add = (q) => {
      q.t = T;
      T += q.T;
      segs.push(q);
    },
    stop = (k, dir) => add({ stop: true, k, dir, T: DWELL, a: S[k].s, b: S[k].s }),
    run = (k, dir, a, b) => add({ k, dir, T: runTime(Math.abs(b - a)), a, b }),
    n = S.length - 1;
  for (let k = 0; k <= n; k++) {
    stop(k, 1);
    run(Math.min(k + 1, n), 1, S[k].s, k < n ? S[k + 1].s : S[n].s + TAIL);
  }
  const w1 = { turn: true, k: n, dir: 1, T: 14, a: S[n].s + TAIL, b: S[n].s + TAIL };
  add(w1);
  run(n, -1, S[n].s + TAIL, S[n].s);
  for (let k = n; k >= 0; k--) {
    stop(k, -1);
    run(Math.max(k - 1, 0), -1, S[k].s, k ? S[k - 1].s : -TAIL);
  }
  const w2 = { turn: true, k: 0, dir: -1, T: 14, a: -TAIL, b: -TAIL };
  add(w2);
  run(0, 1, -TAIL, 0);
  // stretch the waits behind the terminals until the trains are one official gap apart
  N = Math.ceil(T / EVERY);
  const pad = N * EVERY - T;
  w1.T += pad / 2;
  w2.T += pad / 2;
  T = 0;
  for (const q of segs) {
    q.t = T;
    T += q.T;
  }
  LINE.trains = N;
}

/* the state of train i at a time: { z, v, dir, k: station it stands at or runs to, stop, door 0..1, left: s to departure } */
export function trainAt(i, time, o = {}) {
  let t = (((time + 60 + i * EVERY) % T) + T) % T,
    lo = 0,
    hi = segs.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    segs[m].t <= t ? (lo = m) : (hi = m - 1);
  }
  const q = segs[lo];
  t -= q.t;
  o.i = i;
  o.seg = lo;
  o.k = q.k;
  o.dir = q.turn && t > q.T / 2 ? -q.dir : q.dir;
  o.stop = !!q.stop;
  o.turn = !!q.turn;
  o.v = 0;
  o.z = q.a;
  o.door = 0;
  o.left = q.T - t;
  o.t = t;
  if (q.stop) o.door = clamp(Math.min((t - 0.8) / 1.3, (q.T - 1 - t) / 1.3), 0, 1);
  else if (!q.turn) {
    const [d, v] = runAt(Math.abs(q.b - q.a), t);
    o.z = q.a + Math.sign(q.b - q.a) * d;
    o.v = v;
  }
  // the last stretch into the tunnel behind a terminal
  o.out = !q.stop && !q.turn && (q.b < 0 || q.b > LINE.len);
  o.back = !q.stop && !q.turn && (q.a < 0 || q.a > LINE.len);
  return o;
}
/* seconds until each train stops at station k going dir; 0 while one stands there */
export function arrivals(k, dir, time) {
  const q = segs.find((s) => s.stop && s.k === k && s.dir === dir),
    out = [];
  for (let i = 0; i < N; i++) {
    const t = (((time + 60 + i * EVERY) % T) + T) % T,
      d = (q.t - t + T) % T;
    out.push(T - d < DWELL - 2 ? 0 : d);
  }
  return out.sort((a, b) => a - b);
}
