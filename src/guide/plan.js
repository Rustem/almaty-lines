/* Almaty Lines - how to get from here to there the way somebody who lives here would: on foot, by tram, trolleybus, bus
   and metro, up Kok-Tobe by gondola. Rides in up to three rounds; each round scans every line once round its loop. */
import { field, reach, snap, spread } from './graph.js';
import { DOWN, gondola, groupOf, metroTime, next, rideTime, stations, trains, waits } from './times.js';
import { onPad } from '../world.js';
import { METRO } from '../metro/index.js';
import { paths, stops } from '../transport.js';
import { KT } from '../koktobe.js';

export const WALK = 3.6; // metres a second, as in walk() of game.js
const AFOOT = 420, // nobody walks farther than this to change
  BETTER = 45; // seconds one more ride has to save
let a, b, c; // search fields
/* where one gets on: every stop, then every metro station; q: places on the network, with seconds from there */
const nodes = [];
let changes = [];

export function prepare() {
  a = field();
  b = field();
  c = field();
  for (const s of stops) nodes.push({ stop: s, q: [[snap(s.sx, s.sz, 60), 0]] });
  for (const st of stations())
    nodes.push({
      st,
      q: METRO.WAYS.filter((w) => w.st === st).map((w) => {
        const s = snap(...w.out(0, -1.5), 80);
        return [s && Object.assign(s, { way: w }), DOWN];
      }),
    });
  for (const n of nodes) n.q = n.q.filter((q) => q[0]);
}
/* walking times between stops, a few at a time while nobody asks */
export function warm(n = 2) {
  for (; n && changes.length < nodes.length; n--) {
    const i = changes.length,
      best = new Map();
    for (const [q, t] of nodes[i].q) {
      spread(c, [q], AFOOT);
      nodes.forEach((o, j) => {
        if (i === j) return;
        for (const [r, u] of o.q) {
          const d = reach(c, r);
          if (d < AFOOT && d / WALK + t + u < (best.get(j) ?? 1e9)) best.set(j, d / WALK + t + u);
        }
      });
    }
    changes.push([...best]);
  }
  return changes.length === nodes.length;
}

/* The nearest places to get on: metres on foot to every stop and metro entrance from `src`, see starts() of trail.js */
export function around(src, far) {
  if (!src.length) return [];
  spread(a, src, far);
  return nodes.map((n) => {
    let best = null;
    for (const [q, t] of n.q) {
      const d = reach(a, q);
      if (d < (best ? best.d : far)) best = { ...n, d, down: t, to: q };
    }
    return best;
  });
}
/* From { x, z } on foot, { x, z, top } on Kok-Tobe, { ride: vehicle } on board, or { metro: station, dir, left } underground
   (dir 0: not in a train) to { x, z }. src: where one gets onto the network from there, see starts() of
   trail.js, if that is known. Returns { secs, legs, walk: seconds on foot all the way } or null. */
export function plan(from, to, src) {
  warm(1e9);
  const up = onPad(to.x, to.z) || to.top,
    top = from.top,
    G = gondola(),
    foot = { x: KT.A[0], z: KT.A[1] };
  if (up && top) return { secs: 60, walk: 60, legs: [{ k: 'walk', to, secs: 60, what: 'goal' }] };
  const goal = up ? foot : to,
    start = top ? foot : from,
    e = snap(goal.x, goal.z, 250),
    n = nodes.length,
    egress = new Float64Array(n),
    seed = new Array(n).fill(null);
  let cur = new Float64Array(n).fill(Infinity),
    best = null,
    direct = Infinity;
  if (!e) return null;
  spread(b, [e], 2600);
  nodes.forEach((q, i) => {
    egress[i] = Math.min(...q.q.map(([r, t]) => reach(b, r) / WALK + t));
  });
  if (from.ride) {
    // on board: every stop ahead of this vehicle can be reached by staying on it
    const v = from.ride,
      p = v.path,
      now = p.T(v.s);
    nodes.forEach((q, i) => {
      if (q.stop?.path !== p) return;
      const here = q.stop === v.next && v.dwell > 2,
        n = (p.row.indexOf(q.stop) - p.row.indexOf(v.next) + p.row.length) % p.row.length;
      cur[i] = here ? 0 : (((q.stop.T - now) % p.round) + p.round) % p.round;
      // a vehicle that has just shut its doors stands a little before the stop still: that one comes a whole round later
      if (n > p.row.length / 2 && cur[i] < p.round / 4) cur[i] += p.round;
      seed[i] = {
        k: 'ride',
        on: v,
        b: q.stop,
        n,
        secs: cur[i],
        options: [{ path: p, b: q.stop }],
      };
    });
  } else if (from.metro !== undefined) {
    nodes.forEach((q, i) => {
      if (!q.st) return;
      const d = q.st.k - from.metro;
      if (from.dir ? Math.sign(d) !== -from.dir : !d) cur[i] = Math.abs(d) ? metroTime(from.metro, q.st.k) : 0;
      if (from.dir && isFinite(cur[i]))
        seed[i] = { k: 'metro', on: true, a: from.metro, b: q.st.k, dir: from.dir, secs: cur[i] };
    });
  } else {
    const s = (!top && src) || [snap(start.x, start.z, 250)].filter(Boolean);
    if (!s.length) return null;
    spread(a, s, 2600);
    nodes.forEach((q, i) => {
      cur[i] = Math.min(...q.q.map(([r, t]) => reach(a, r) / WALK + t));
    });
    direct = Math.min(...s.map((q) => reach(b, q)));
    if (!isFinite(direct)) direct = reach(spread(a, s), e);
    direct /= WALK;
    best = { t: direct, end: -1, round: 0 };
  }
  const access = cur,
    back = [{ ride: seed, walk: [] }],
    arrive = [cur],
    known = new Map(),
    due = (s) => known.get(s) || known.set(s, waits(s)).get(s),
    index = new Map(nodes.map((q, i) => [q.stop || q.st, i]));
  if (!best) best = { t: Infinity, end: -1, round: 0 };
  // staying on, or already at the right station
  if (from.ride || from.metro !== undefined)
    for (let i = 0; i < n; i++) if (cur[i] + egress[i] < best.t) best = { t: cur[i] + egress[i], end: i, round: 0 };
  if (from.ride || from.metro !== undefined) cur = onFoot(cur, back[0]);
  for (let r = 1; r <= 3; r++) {
    const nx = new Float64Array(n).fill(Infinity),
      ride = new Array(n).fill(null);
    for (const p of paths) {
      const m = p.row.length;
      let on = null; // the best place to have got on so far, going twice round the loop
      for (let j = 0; j < 2 * m; j++) {
        const s = p.row[j % m],
          t = s.T + (j >= m ? p.round : 0),
          i = index.get(s);
        if (on && t - on.t < p.round - 1 && on.z + t < nx[i]) {
          nx[i] = on.z + t;
          ride[i] = { k: 'ride', a: on.s, b: s, from: on.i, dep: on.dep, secs: t - on.t };
        }
        if (j >= m || !isFinite(cur[i])) continue;
        const dep = next(s, cur[i] + (r > 1 ? 4 : 0), due(s));
        if (!on || dep - t < on.z - 0.01) on = { z: dep - t, t, s, i, dep };
      }
    }
    for (const dir of [1, -1]) {
      const S = dir > 0 ? stations() : stations().slice().reverse();
      let on = null;
      for (const s of S) {
        const i = index.get(s);
        if (on) {
          const t = on.dep + metroTime(on.k, s.k);
          if (t < nx[i]) {
            nx[i] = t;
            ride[i] = { k: 'metro', a: on.k, b: s.k, dir, from: on.i, dep: on.dep, secs: t - on.dep };
          }
        }
        if (!isFinite(cur[i])) continue;
        const dep = trains(s.k, dir, cur[i]);
        if (!on || dep < on.dep + metroTime(on.k, s.k)) on = { k: s.k, i, dep };
      }
    }
    for (let i = 0; i < n; i++)
      if (nx[i] + egress[i] < best.t - (r > 1 || best.end < 0 ? BETTER : 0))
        best = { t: nx[i] + egress[i], end: i, round: r };
    back.push({ ride, walk: [] });
    cur = onFoot(nx, back[r]);
  }
  function onFoot(at, o) {
    const out = Float64Array.from(at);
    o.at = at;
    for (let i = 0; i < n; i++)
      if (isFinite(at[i]))
        for (const [j, t] of changes[i])
          if (at[i] + t < out[j]) {
            out[j] = at[i] + t;
            o.walk[j] = i;
          }
    arrive.push(out);
    return out;
  }
  if (!isFinite(best.t)) return null;

  // read the way backwards
  const legs = [];
  if (best.end < 0) legs.push({ k: 'walk', to: goal, secs: direct, what: up ? 'gondola' : 'goal' });
  else {
    let i = best.end;
    legs.push({ k: 'walk', to: goal, secs: egress[i], what: up ? 'gondola' : 'goal', after: nodes[i] });
    for (let r = best.round; r >= 0; r--) {
      const q = back[r].ride[i];
      if (r === 0) {
        if (q) legs.unshift(q);
        break;
      }
      legs.unshift(q);
      i = q.from;
      const w = back[r - 1].walk[i],
        first = r === 1 && !from.ride && from.metro === undefined;
      if (first) legs.unshift({ k: 'walk', to: nodes[i], secs: access[i], what: 'stop' });
      else if (w !== undefined) {
        legs.unshift({ k: 'walk', to: nodes[i], secs: cost(w, i), what: 'change' });
        i = w;
      }
    }
  }
  function cost(w, i) {
    return changes[w].find((q) => q[0] === i)[1];
  }
  for (const l of legs) if (l.k === 'ride' && l.a) l.options = same(l);
  let secs = best.t;
  if (top) {
    legs.unshift({ k: 'gondola', up: false, secs: G.ride });
    secs += G.ride + G.wait;
    direct = Infinity;
  }
  if (up) {
    legs.push({ k: 'gondola', up: true, secs: G.ride });
    legs.push({ k: 'walk', to, secs: 40, what: 'goal', top: true });
    secs += G.ride + G.wait + 40;
    direct = Infinity;
  }
  return { secs, walk: direct, legs };
}
/* other lines that go from the same place to the same place: whichever comes first will do */
function same(l) {
  const A = groupOf(l.a),
    B = groupOf(l.b),
    out = [{ path: l.a.path, a: l.a, b: l.b }];
  for (const s of A.stops) {
    if (s.path === l.a.path) continue;
    const t = B.stops.find((t) => t.path === s.path);
    if (t && rideTime(s.path, s, t) < l.secs * 1.3 + 40) out.push({ path: s.path, a: s, b: t });
  }
  return out;
}
/* stops from a to b, b counted */
export const between = (path, a, b) => {
  const r = path.row,
    n = r.length;
  return (r.indexOf(b) - r.indexOf(a) + n) % n || n;
};
