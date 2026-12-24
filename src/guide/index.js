/* Almaty Lines - finding one's way: signs over the stops, the nearest stop, "Take me there", the line strip on board.
   game.js calls buildGuide() once, then guide.hud() with the other words on the screen, guide.frame() after the camera has
   moved and guide.draw() for the small map. Everybody else uses G.guide:
     G.guide.to(point)    shows how to get to { x, z, name }, then leads there; to(point, true) starts at once
     G.guide.nearest()    opens the list of the best stops
     G.guide.end()        stops guiding
     G.guide.path         [x, z] points of the way on foot that is being led, empty if there is none */
import { onPad } from '../world.js';
import { streetAt } from '../map.js';
import { onLang, tr } from '../lang.js';
import { label, nameOf } from '../names.js';
import { $, metres, minutes, seconds } from '../ui.js';
import { fleet } from '../transport.js';
import { KT, cabins } from '../koktobe.js';
import { METRO } from '../metro/index.js';
import { field, graph, loadGraph, reach, snap, spread, wayTo } from './graph.js';
import { DOWN, gather, groupOf, groups, lineName, metroEnd, next, stations, trains, waits } from './times.js';
import { WALK, around, between, plan, prepare, warm } from './plan.js';
import * as T from './trail.js';
import { buildMarkers, choose, hide, move, placeMarkers } from './markers.js';
import { below, toDoor } from './under.js';
import { banner, buildScreen, near, point, rows, sheet, strip, ui } from './screen.js';

const RUN = 7.2,
  HERE = 2.5, // metres from the place to wait at that count as being there
  AWAY = 8; // and how far one may walk about while waiting
let G,
  cam,
  toast,
  haste = 0.7, // how much of the time on foot the player runs; a guess to begin with
  mode = '', // '', 'stop' or 'trip'
  open = '', // the sheet: '', 'near' or 'trip'
  list = [], // the nearest stops, best first
  listed = { x: 1e9, z: 0, t: -99 },
  pick = null, // the stop the player is led to
  trip = null, // { to, legs, i, ... }
  draft = null, // a way that is only looked at: it becomes the trip with Start
  aim = null, // what the banner's arrow points at, [x, z] on the map or, underground, in the station
  tick = 0,
  ready = false,
  f; // a search of our own
const cap = (s) => s[0].toUpperCase() + s.slice(1),
  mins = (s) => (s < 50 ? seconds(s) : minutes(s)),
  OLD = KT.old ? '.old' : ''; // the cable car before the gondola has other words

export function buildGuide(o) {
  ({ G, cam, toast } = o);
  buildScreen({ nearest, end, start, close });
  buildMarkers(ui.hud);
  T.buildArrows(o.world);
  // what is written once and not again by hud()
  onLang(() => {
    if (open === 'near') nearest();
    else if (open === 'trip') close();
    if (trip) trip.said = '';
  });
  const more = $('more');
  more.onclick = () => {
    const on = $('tl').classList.toggle('open');
    more.setAttribute('aria-expanded', on);
    if (!on && !$('eras').hidden) $('era').click(); // the choice of years closes with it
  };
  addEventListener('keydown', (e) => {
    if (!G.started || e.repeat || !$('map').hidden) return;
    if (e.code === 'KeyN') open === 'near' ? close() : nearest();
    else if (e.code === 'Escape' && open) close();
    else if (open && /^Digit[1-3]$/.test(e.code)) ui.rows.children[e.code[5] - 1]?.click();
    else if (open === 'trip' && e.code === 'Enter') start(false);
  });
  const depart = G.depart;
  G.depart = (v) => {
    depart(v);
    if (G.ride?.v === v) G.sound('ding'); // the next stop is announced with the chime, as arriving is
  };
  G.guide = guide;
  // it comes after the city, so that nobody waits for it
  loadGraph()
    .then(() => {
      gather();
      prepare();
      placeMarkers();
      f = field();
      ready = guide.ready = true;
    })
    .catch((e) => console.error(e));
  return guide;
}

/* ---------- the nearest stops ---------- */
/* the best three places to get on, by the time until one sits in something: the way there and the wait together */
function best() {
  const src = T.starts(G.p.x, G.p.z),
    by = new Map();
  for (const far of [900, 2600, 1e9]) {
    by.clear();
    for (const n of around(src, far)) {
      if (!n) continue;
      const k = n.st || groupOf(n.stop),
        o = by.get(k) || by.set(k, { place: k, d: n.d, to: n.to, on: [] }).get(k);
      if (n.d < o.d) Object.assign(o, { d: n.d, to: n.to });
      o.on.push(n);
    }
    if (by.size > 2) break;
  }
  const out = [...by.values()].map((o) => time(o));
  return out.sort((a, b) => a.score - b.score).slice(0, 3);
}
/* when does something leave a place that is d metres away: walking, running, and what it is */
function time(o) {
  let score = 1e9;
  for (const n of o.on) {
    const c = n.st
      ? [1, -1]
          .filter((d) => stations()[n.st.k + d])
          .map((d) => [trains(n.st.k, d, o.d / RUN + DOWN / 1.6), trains(n.st.k, d, o.d / WALK + DOWN), d])
      : [[n.stop]].map(([s]) => {
          const w = waits(s);
          return [next(s, o.d / RUN, w), next(s, o.d / WALK, w), 0];
        });
    for (const [fast, slow, dir] of c) {
      const q = haste * fast + (1 - haste) * slow;
      if (q < score) {
        score = q;
        Object.assign(o, { score, fast, slow, dir, stop: n.stop });
      }
    }
  }
  return o;
}
const what = (o) => (o.stop ? lineName(o.stop.path) : tr('metro')),
  title = (o) => (o.stop ? o.place.stop.name : tr('near.metro', { n: nameOf(o.place.key) })),
  toward = (o) => (o.stop ? nameOf(o.stop.path.bound(o.stop.s)) : metroEnd(o.dir)),
  hurry = (o) => o.slow - o.fast > 40; // only somebody who runs catches the next one
function line(o) {
  const run = hurry(o);
  return [
    tr(run ? 'near.run' : 'near.walk', { t: mins(o.d / (run ? RUN : WALK)), to: tr('to', { n: toward(o) }) }),
    (o.stop && o.place.stops.length > 1 ? o.stop.path.S.no + ' ' : '') + tr('in', { n: mins(run ? o.fast : o.slow) }),
  ];
}
const badges = (o) =>
  o.stop
    ? [...new Map(o.place.stops.map((s) => [s.path.line + s.path.S.no, [s.path.line, s.path.S.no]])).values()]
    : [['metro', 'M']];
function nearest() {
  if (!G.started || G.ride || G.gon || METRO.inside) return;
  if (!ready) return toast(tr('wait.map'), tr('wait.map.text'));
  if (G.p.top) return to({ id: 'thecity', x: KT.A[0], z: KT.A[1] });
  document.exitPointerLock?.();
  draft = null;
  list = best();
  listed = { x: G.p.x, z: G.p.z, t: G.time };
  open = 'near';
  if (!list.length) return toast(tr('near.none'), '');
  rows(
    (list.rows = list.map((o) => {
      const [sub, right] = line(o);
      return { badges: badges(o), title: title(o), sub, right, pick: () => go(o) };
    })),
  );
  sheet(true, tr('near.title'), tr('near.sub'), false, false);
}
/* be led to one of them */
function go(o) {
  stopTrip();
  close();
  pick = o;
  pick.at = goalOf(o.stop || o.place);
  pick.due = G.time + (haste > 0.6 || hurry(o) ? o.fast : o.slow);
  mode = 'stop';
  if (!T.lead(G.p.x, G.p.z, pick.at)) toast(tr('noway'), tr('noway.text'));
  tick = 0;
  hud();
}
/* where the way to a stop, a station, or a place ends */
function goalOf(q) {
  if (q.path) return { x: q.sx, z: q.sz, group: groupOf(q) };
  if (q.f) {
    const src = T.starts(G.p.x, G.p.z);
    spread(f, src.length ? src : [snap(G.p.x, G.p.z, 1e4)]);
    let w = null,
      m = 1e9;
    for (const o of METRO.WAYS) {
      if (o.st !== q) continue;
      const e = snap(...o.out(0, -1.5), 80),
        d = e ? reach(f, e) : Infinity;
      if (d < m || !w) {
        m = d;
        w = o;
      }
    }
    const [x, z] = w.out(0, w.pav ? -4.5 : -1.5);
    return { x, z, way: w, then: w.out(0, w.pav ? 0.2 : 3), group: q };
  }
  return { x: q.x, z: q.z };
}

/* ---------- take me there ---------- */
/* a place of places.js, a point of the city map, or just { x, z, name }: where one walks to, and what to call it */
function whole(p) {
  const [x, z] = p.way ? p.way.out(0, p.way.pav ? -4.5 : -1.5) : p.sx === undefined ? [p.x, p.z] : [p.sx, p.sz];
  return {
    x,
    z,
    // in the language of the moment: it may change on the way
    get name() {
      if (p.stop) return tr('thestop', { n: p.name });
      if (p.id === 'thecity' || !(p.name || p.n)) return tr(p.id === 'thecity' ? 'thecity' : 'theplace');
      return (p.name || p.n).split(' · ')[0];
    },
    top: onPad(x, z),
  };
}
/* where is the player, as plan() wants to know it */
function from() {
  const p = G.p,
    v = G.ride?.v,
    r = METRO.ride,
    t = r && METRO.states[r.i];
  if (METRO.inside) return { metro: METRO.k, dir: t && !t.stop ? t.dir : 0 };
  if (v && !v.free) return { ride: v };
  return { x: p.x, z: p.z, top: !!p.top };
}
const planned = (q) => plan(from(), q, METRO.inside || G.ride || G.p.top ? null : T.starts(G.p.x, G.p.z));
function to(place, now) {
  if (!ready) return toast(tr('wait.map'), tr('wait.map.text'));
  const q = whole(place),
    r = planned(q);
  if (!r) return toast(tr('noway.to', { n: q.name }), tr('noway.to.text'));
  draft = { to: q, ...r };
  if (now) return start(false);
  document.exitPointerLock?.();
  open = 'trip';
  rows(steps(draft));
  const ride = r.legs.some((l) => l.k !== 'walk');
  sheet(
    true,
    tr('trip', { n: q.name, t: mins(r.secs) }),
    ride && isFinite(r.walk) ? tr('trip.walk', { t: mins(r.walk) }) : '',
    true,
    ride && isFinite(r.walk),
  );
}
/* the name of the street one walks along most of the way */
function street(a, b) {
  const s = snap(a.x, a.z, 250),
    e = snap(b.x, b.z, 250);
  if (!s || !e) return '';
  spread(f, [s], 2600);
  if (!isFinite(reach(f, e))) return '';
  const w = wayTo(f, e),
    by = new Map();
  let far = 0;
  for (let i = 1; i < w.length; i++) {
    const l = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
    far += l;
    if (l < 8) continue;
    const n = streetAt((w[i][0] + w[i - 1][0]) / 2, (w[i][1] + w[i - 1][1]) / 2);
    if (n) by.set(n, (by.get(n) || 0) + l);
  }
  const [n, l] = [...by].sort((a, b) => b[1] - a[1])[0] || ['', 0];
  if (!n || l <= far * 0.35) return '';
  const o = label(n);
  return o.known ? o.name : ''; // a street whose name of that time nobody knows leads nobody
}
const spot = (q) => (q.stop ? { x: q.stop.sx, z: q.stop.sz } : q.st ? { x: q.st.x, z: q.st.z } : q),
  /* "Walk to the stop Abay", "Walk to metro Almaly" */
  goTo = (q) => (q.stop ? tr('walk.stop', { n: q.stop.name }) : tr('walk.metro', { n: nameOf(q.st.key) })),
  lines = (l) => [...new Set((l.options || []).map((o) => lineName(o.path)))].join(tr('or')),
  count = (n) => tr(n === 1 ? 'step.count.1' : 'step.count', { n }),
  walkThere = () => tr('walk.to', { n: trip.to.name });
/* the steps in words, as somebody from here would say them */
function steps({ legs, to }) {
  let at = G.p;
  return legs.flatMap((l) => {
    const S = stations();
    if (l.k === 'walk') {
      const a = at;
      at = spot(l.to);
      if (l.secs < 12 && l.what !== 'goal') return [];
      const s = l.top ? '' : street(a, at),
        name = l.what === 'goal' ? tr('walk.to', { n: to.name }) : l.what === 'gondola' ? tr('walk.lower') : goTo(l.to);
      return { badges: [['walk', '•']], title: name, sub: s ? tr('along', { n: s }) : '', right: mins(l.secs) };
    }
    if (l.k === 'gondola') {
      at = l.up ? to : { x: KT.A[0], z: KT.A[1] };
      return {
        badges: [['gondola', l.up ? '↑' : '↓']],
        title: tr((l.up ? 'step.up' : 'step.down') + OLD),
        sub: tr('step.cabins'),
        right: mins(l.secs),
      };
    }
    if (l.k === 'metro') {
      at = S[l.b];
      const n = Math.abs(l.b - l.a);
      return {
        badges: [['metro', 'M']],
        title: l.on ? tr('step.train') : tr('step.metro', { n: metroEnd(l.dir) }),
        sub: `${count(n)}, ${tr('step.off', { n: nameOf(S[l.b].key) })}`,
        right: mins(l.secs),
      };
    }
    at = spot({ stop: l.b });
    const o = l.options[0];
    return {
      badges: l.options.map((o) => [o.path.line, o.path.S.no]),
      title: l.on
        ? tr('step.stay', { n: lineName(o.path) })
        : tr('step.take', { n: cap(lines(l)), to: nameOf(o.path.bound(l.a.s)) }),
      sub: `${l.on ? '' : count(between(o.path, l.a, l.b)) + ', '}${tr('step.off', { n: l.b.name })}`,
      right: mins(l.secs),
    };
  });
}
function start(walk) {
  if (!draft) return;
  trip = draft;
  close();
  if (walk) trip.legs = [{ k: 'walk', to: trip.to, secs: trip.walk, what: 'goal' }];
  trip.foot = walk;
  pick = null;
  mode = 'trip';
  enter(0);
  tick = 0;
  hud();
}
function enter(i) {
  const l = trip.legs[i];
  T.drop();
  aim = null;
  Object.assign(trip, { i, said: '', left: l?.n ?? 1e9, due: 0, since: G.time });
  if (!l) return arrived();
  if (G.p.top && !G.gon) {
    trip.goal = l.k === 'gondola' ? board(true) : { x: trip.to.x, z: trip.to.z, floor: KT.TOP };
    return T.lead(G.p.x, G.p.z, trip.goal);
  }
  if (l.k !== 'walk' || METRO.inside || G.ride || G.gon) return;
  const q = l.to.stop || l.to.st || (l.what === 'gondola' ? board() : l.to);
  trip.goal = goalOf(q);
  if (!T.lead(G.p.x, G.p.z, trip.goal)) lose();
}
/* in front of the cabins at the lower station, or at the upper one */
function board(up) {
  const c = cabins.length > 4 ? 0 : 1,
    out = 9 + c * 2,
    [x, z] = up ? KT.B : KT.A,
    k = up ? out : -out;
  return { x: x + KT.d[0] * k, z: z + KT.d[1] * k, floor: up && KT.TOP };
}
/* where one gets in: the cabin that stands open there, once the player is on the platform; null while none does */
function toCabin() {
  let m = 9,
    c = null;
  for (const q of cabins) {
    const d = q.o.end && q.open > 0.7 ? Math.hypot(q.o.x - G.p.x, q.o.z - G.p.z) : 99;
    if (d < m) {
      m = d;
      c = q;
    }
  }
  return c && [c.o.x, c.o.z];
}
function lose() {
  toast(tr('noway'), tr('noway.text'));
  end();
}
/* something went another way than planned: think again from where the player is */
function again(why) {
  if (G.time - (trip.asked ?? -9) < 2.5) return;
  trip.asked = G.time;
  const r = trip.foot ? { legs: [{ k: 'walk', to: trip.to, secs: 0, what: 'goal' }] } : planned(trip.to);
  if (!r) return lose();
  Object.assign(trip, r);
  trip.count = (trip.count || 0) + 1; // for the tests
  const l = r.legs[0];
  if (why) toast(why, l.on && l.n === 0 ? tr('off.again') : steps(trip)[0]?.title || '');
  enter(0);
}
function arrived() {
  const n = trip.to.name;
  stopTrip();
  toast(tr('there'), n);
  G.sound('stamp');
}
function stopTrip() {
  mode = '';
  trip = pick = aim = null;
  T.drop();
  banner(false);
}
function end() {
  stopTrip();
  close();
}
function close() {
  draft = null;
  open = '';
  sheet(false);
}

/* ---------- a few times a second ---------- */
/* Both ways of a line are one loop, and the stop across the street belongs to the same line. Is somebody who gets on at metre
   s of it carried where option o goes, and not round the far end first? o: { path, a, b }, from stop a to stop b; without b
   any way on from a will do. more: metres that a and s may be apart */
function goes(o, s, more = 40) {
  const p = o.path;
  if (!o.b) return Math.min(p.ahead(s, o.a.s), p.ahead(o.a.s, s)) < more;
  return p.ahead(s, o.b.s) <= (o.a ? p.ahead(o.a.s, o.b.s) + more : p.len / 2);
}
/* for one who gets on before reaching the stop: as far as it is from here */
const early = (o) => 60 + (o.a ? Math.hypot(o.a.sx - G.p.x, o.a.sz - G.p.z) * 1.6 : 0);
/* what stands at a stop with open doors, of these lines and going the right way */
const standing = (opts) =>
  fleet.find(
    (v) =>
      v.door > 0.5 &&
      !v.driver &&
      Math.hypot(v.x - G.p.x, v.z - G.p.z) < 26 &&
      opts.some((o) => v.path === o.path && goes(o, v.s)),
  );
/* the first of several lines to come: [seconds, option] */
function soonest(opts, ready) {
  let m = [Infinity, opts[0]];
  for (const o of opts) {
    const t = next(o.a, ready);
    if (t < m[0]) m = [t, o];
  }
  return m;
}
const pace = () => (haste > 0.6 ? RUN : WALK);

const ahead = [0, 0];
let held = null; // a vehicle that stands across the way
const blind = { x: 0, z: 0 }; // where the arrow last had a wall in front of it
/* does the straight line from here to a, b lead through a tram or bus? To step off one side and be sent in at the other
   door again would be a poor joke: the player waits until it has gone. */
function through(a, b) {
  const p = G.p;
  for (const v of fleet) {
    if (Math.abs(v.x - p.x) > 30 || Math.abs(v.z - p.z) > 30) continue;
    const [ax, az] = v.toLocal(p.x, p.z),
      [bx, bz] = v.toLocal(a, b);
    for (let t = 0; t <= 1; t += 0.1)
      if (Math.abs(ax + (bx - ax) * t) < v.S.hw + 0.3 && Math.abs(az + (bz - az) * t) < v.S.L / 2 + 0.5) return v;
  }
  return null;
}
const walkTo = (title, sub) => banner(true, title, held ? tr('letgo.' + held.kind) : sub);
/* on foot along the trail; true once the player is where it leads */
function walking(goal) {
  held = null;
  const p = G.p,
    d = Math.hypot(goal.x - p.x, goal.z - p.z);
  // a shelter may stand between: only the end of the trail is there, not the back of the wall
  goal.there = goal.there ? d < AWAY + (goal.way ? 24 : 0) : d < HERE || (T.trail.on && T.trail.left < HERE);
  if (goal.there) {
    if (goal.way) aim = goal.way.out(0, goal.way.back + 0.3); // down the stairs
    return true;
  }
  if (!T.trail.on || !T.follow(p.x, p.z)) {
    if (G.time - (T.trail.asked ?? -9) > 1) {
      T.trail.asked = G.time;
      T.lead(p.x, p.z, goal);
    }
  }
  if (T.trail.on) {
    // the arrow points along the trail, as far as one can walk straight on
    let see = false;
    for (let m = 7; m > 0.4 && !see; m -= m > 1.5 ? 1.5 : 0.5) {
      const q = T.point(Math.min(T.trail.at + m, T.trail.at + T.trail.left));
      ahead[0] = q[0];
      ahead[1] = q[1];
      see = T.free(p.x, p.z, q[0], q[1], 0.38);
    }
    // the player has come behind something, near the trail but not on it: led anew from there
    if (!see && G.time - (blind.t ?? -9) > (Math.hypot(p.x - blind.x, p.z - blind.z) > 1 ? 1 : 5)) {
      Object.assign(blind, { x: p.x, z: p.z, t: G.time });
      T.lead(p.x, p.z, goal);
    }
    held = through(ahead[0], ahead[1]);
    aim = held ? null : ahead;
  }
  return false;
}
function toStop() {
  if (G.ride || G.gon) {
    const v = G.ride?.v;
    stopTrip();
    if (v) toast(tr('youareon', { n: lineName(v.path) }), tr('nextstop.is', { n: v.next.name }));
    return;
  }
  if (METRO.inside) {
    if (METRO.ride || pick.stop) return stopTrip();
    return platform(0);
  }
  const there = walking(pick.at),
    left = there ? 0 : T.trail.left;
  if (!pick.stop)
    return walkTo(goTo({ st: pick.place }), there ? tr('stairs') : tr('stairs.then', { d: metres(left) }));
  const opts = pick.place.stops.map((s) => ({ path: s.path, a: s })),
    v = there && standing(opts);
  if (there) {
    aim = null;
    T.show(false);
  }
  if (v) {
    pick.due = 0;
    doorOf(v);
    return banner(true, tr('ishere', { n: v.path.name }), tr('walkin'));
  }
  const [w, o] = soonest(opts, left / pace());
  // it left without the player: perhaps another stop is quicker now
  if (pick.due && G.time > pick.due + 12) {
    pick.due = 0;
    if (w > 60) {
      const b = best()[0],
        now = Math.min(...opts.map((o) => next(o.a, left / pace())));
      if (b && b.place !== pick.place && b.score < now - 45) {
        go(b);
        return toast(tr('left'), tr('left.text', { n: cap(what(b)), stop: title(b) }));
      }
    }
  }
  pick.due ||= G.time + w;
  if (there)
    return banner(
      true,
      tr('line.in', { n: o.path.name, t: mins(w) }),
      tr('wait.here', { n: nameOf(o.path.bound(o.a.s)) }),
    );
  onTheWay(opts, left);
}
/* the banner on the way to a stop: what leaves there, and whether it takes running to catch it */
function onTheWay(opts, left) {
  const slow = soonest(opts, left / WALK),
    fast = soonest(opts, left / RUN),
    run = slow[0] - fast[0] > 40,
    [w, o] = run ? fast : slow;
  walkTo(tr(run ? 'run.line' : 'walk.line', { n: lineName(o.path) }), tr('leaves', { d: metres(left), t: mins(w) }));
}
/* the arrow points at the nearest open door */
const door = [0, 0];
function doorOf(v) {
  const o = v.doorTo(G.p.x, G.p.z);
  door[0] = o.x;
  door[1] = o.z;
  aim = door;
}
/* underground: to the platform of trains going dir (0: either), or up to the street near `goal` */
function platform(dir, goal) {
  const b = METRO.station(),
    q = METRO.q;
  if (!b) return;
  if (goal) {
    let x = null,
      m = 1e9;
    for (const e of b.exits) {
      const w = METRO.WAYS.find((w) => w.d === e.d),
        d = Math.hypot(w.x - goal.x, w.z - goal.z);
      if (d < m) {
        m = d;
        x = e;
      }
    }
    aim = below(x);
    return banner(true, tr('goup', { n: x.d.ref }), tr('goup.text'));
  }
  const down = q.y < 0.3;
  aim = (down && (dir ? toDoor(dir) : toDoor(1) || toDoor(-1))) || below(dir);
  if (!dir) return banner(true, tr('bothsides'), tr(down ? 'walkin.train' : 'godown'));
  banner(
    true,
    tr(down ? 'train.to' : 'train.down', { n: metroEnd(dir) }),
    tr(aim ? 'train.follow' : 'train.wait', { t: mins(trains(b.st.k, dir, down ? 0 : DOWN / 2)) }),
  );
}
function toPlace() {
  const l = trip.legs[trip.i],
    p = G.p,
    v = G.ride?.v,
    S = stations(),
    after = trip.legs[trip.i + 1];
  aim = null;
  if (l.k === 'walk') {
    if (v || G.gon) {
      if (after && ((v && after.options?.some((o) => o.path === v.path)) || (G.gon && after.k === 'gondola')))
        return enter(trip.i + 1);
      if (v && !v.free) return again(tr('other.ride'));
      return banner(true, tr('trip.to', { n: trip.to.name }), tr('other.off'));
    }
    if (METRO.inside) {
      if (l.to.st && METRO.k === l.to.st.k) return enter(trip.i + 1);
      return METRO.ride ? again('') : platform(0, trip.goal || spot(l.to));
    }
    if (p.top) {
      const d = Math.hypot(trip.to.x - p.x, trip.to.z - p.z);
      if (d < 9 || walking(trip.goal)) return enter(trip.i + 1);
      aim ||= [trip.to.x, trip.to.z];
      return banner(true, walkThere(), metres(d));
    }
    if (!trip.goal || !T.trail.on) return enter(trip.i);
    if (Math.hypot(trip.goal.x - p.x, trip.goal.z - p.z) > l.secs * WALK * 1.6 + 260) return again(tr('other.way'));
    const there = walking(trip.goal);
    if (there && !trip.goal.way) return enter(trip.i + 1);
    const m = metres(T.trail.left);
    if (l.what === 'goal') return walkTo(walkThere(), m);
    if (l.what === 'gondola') return walkTo(tr('walk.gondola' + OLD), m);
    if (l.to.st) return walkTo(goTo(l.to), there ? tr('stairs') : tr('stairs.then', { d: m }));
    return onTheWay(after.options, T.trail.left);
  }
  if (l.k === 'gondola') {
    if (G.gon) {
      trip.flew = true;
      return banner(true, tr(l.up ? 'flying.up' : 'flying.down'), tr('flying.text'));
    }
    if (!!p.top === l.up) return enter(trip.i + 1);
    if (trip.flew) return ((trip.flew = false), again(''));
    if (l.up && Math.hypot(p.x - KT.A[0], p.z - KT.A[1]) > 60) return again(tr('other.way'));
    if (!l.up && !walking(trip.goal)) return banner(true, tr('walk.gondola' + OLD), metres(T.trail.left));
    aim = toCabin();
    return banner(true, tr('cabin' + OLD), tr('walkin.open'));
  }
  if (l.k === 'metro') {
    const r = METRO.ride,
      t = r && METRO.states[r.i];
    if (!METRO.inside) return G.time - trip.since > 1 ? again(tr('other.way')) : undefined;
    if (!r) {
      if (METRO.k === l.b) return enter(trip.i + 1);
      if (METRO.k !== l.a) return again(tr('wrong.station'));
      return platform(l.dir);
    }
    if (t.stop ? t.dir !== l.dir : t.dir !== l.dir || (l.b - t.k) * l.dir < 0)
      return again(tr(t.dir !== l.dir ? 'wrong.train' : 'past.station'));
    const n = (l.b - t.k) * l.dir;
    if (n < 0) return again(tr('past.station'));
    if (t.stop && !n) return banner(true, tr('offhere', { n: nameOf(S[l.b].key) }), tr('offhere.text'), '!');
    return leaving(n + (t.stop ? 0 : 1), nameOf(S[l.b].key));
  }
  // a ride on the surface
  if (!v) {
    if (METRO.inside) return again('');
    if (trip.on) {
      const o = trip.on;
      trip.on = null;
      return Math.hypot(o.b.sx - p.x, o.b.sz - p.z) < 70 ? enter(trip.i + 1) : again(tr('other.here'));
    }
    if (!l.a) return again('');
    if (Math.hypot(l.a.sx - p.x, l.a.sz - p.z) > 45) return again(tr('other.way'));
    const s = standing(l.options);
    if (s) {
      trip.due = 0;
      doorOf(s);
      return banner(true, tr('ishere', { n: s.path.name }), tr('walkin'));
    }
    const [w, o] = soonest(l.options, 0);
    if (trip.due && G.time > trip.due + 12) {
      trip.due = 0;
      if (w > 60) return again(tr('left'));
    }
    trip.due ||= G.time + w;
    return banner(
      true,
      tr('line.in', { n: o.path.name, t: mins(w) }),
      tr('wait.here', { n: nameOf(o.path.bound(o.a.s)) }),
    );
  }
  const o = l.options.find((o) => o.path === v.path);
  if (!o || v.free)
    return v.free ? banner(true, tr('trip.to', { n: trip.to.name }), tr('youdrive')) : again(tr('other.ride'));
  if (!trip.on && l.a && !goes(o, v.s, early(o))) return again(tr('other.side'));
  trip.on = o;
  const row = v.path.row,
    n = (row.indexOf(o.b) - row.indexOf(v.next) + row.length) % row.length;
  if (n > trip.left + 1) {
    trip.on = null;
    return again(tr('past.stop'));
  }
  trip.left = n;
  if (!n && v.dwell > 0 && !v.extra) return banner(true, tr('offhere', { n: o.b.name }), tr('offhere.text'), '!');
  leaving(n + (v.dwell > 0 && !v.extra ? 0 : 1), o.b.name);
}
/* n: how many times it still stops until the player gets off, that stop counted */
function leaving(n, name) {
  if (n > 1) return banner(true, tr('offin', { n }), tr('offin.at', { n: name }), String(n));
  banner(true, tr('offnext'), name, '1');
  if (trip.said !== name) {
    trip.said = name;
    toast(tr('yournext'), name);
    G.sound('ding');
  }
}

/* the strip on board: one stop back, the next one and three more */
const o5 = { stops: [] };
let metroStops;
function strips() {
  const v = G.ride?.v,
    r = METRO.ride,
    t = METRO.inside && r && METRO.states[r.i];
  const l = trip?.legs[trip.i];
  o5.stops.length = 0;
  if (v && !v.free) {
    const row = v.path.row,
      n = row.length,
      i = row.indexOf(v.next);
    metroStops ||= new Set(
      row && METRO.WAYS.length
        ? groups.flatMap((g) => (METRO.WAYS.some((w) => Math.hypot(w.x - g.x, w.z - g.z) < 130) ? g.stops : []))
        : [],
    );
    const off = mode === 'trip' && l?.options?.find((o) => o.path === v.path)?.b;
    for (let k = -1; k < 4; k++) {
      const s = row[(i + k + n) % n];
      o5.stops.push({ name: s.name, other: s.other, metro: metroStops.has(s), off: s === off });
    }
    Object.assign(o5, {
      kind: v.path.line,
      no: v.path.S.no,
      end: nameOf(v.path.bound(v.s)),
      now: 1,
      at: v.dwell > 0 && !v.extra,
    });
    return strip(o5);
  }
  if (t) {
    const S = stations(),
      a = Math.max(0, Math.min(S.length - 5, t.dir > 0 ? t.k - 1 : S.length - 1 - t.k - 1)),
      order = t.dir > 0 ? S : S.slice().reverse();
    for (const s of order.slice(a, a + 5))
      o5.stops.push({ name: nameOf(s.key), off: mode === 'trip' && l?.k === 'metro' && l.b === s.k });
    Object.assign(o5, { kind: 'metro', no: 'M', end: metroEnd(t.dir), now: order.indexOf(S[t.k]) - a, at: t.stop });
    return strip(o5);
  }
  if (G.gon) {
    const o = G.gon.c.o,
      up = o.up ?? o.yaw === KT.yaw;
    if (o.end) o5.was = o.end;
    const heading = o.end ? o.end === 'A' : up;
    const ends = [tr('gondola.lower'), nameOf('koktobe')];
    if (!heading) ends.reverse();
    o5.stops.push({ name: ends[0] }, { name: ends[1] });
    Object.assign(o5, {
      kind: 'gondola',
      no: heading ? '↑' : '↓',
      end: heading ? nameOf('koktobe') : tr('city'),
      now: o.end ? 0 : 1,
      at: !!o.end,
    });
    return strip(o5);
  }
  strip(null);
}

let hx = 0,
  hz = 0,
  ht = 0,
  top = 0,
  floor = 0;
const corners = [],
  NOWHERE = { left: 0, right: 0, bottom: 0 };
function hud() {
  const p = G.p,
    foot = !G.ride && !G.gon && !METRO.inside;
  // does the player run? the lists are sorted for that
  const dt = G.time - ht,
    v = Math.hypot(p.x - hx, p.z - hz) / (dt || 1);
  if (foot && !G.bike && dt > 0 && v > 2 && v < 9) haste += ((v > 5.2 ? 1 : 0) - haste) * Math.min(1, dt / 4);
  hx = p.x;
  hz = p.z;
  ht = G.time;
  near(foot && !G.bike && !p.top);
  strips();
  if (!ready) return;
  warm(2);
  tick--;
  if (open === 'near') {
    if (!foot) close();
    else if (Math.hypot(p.x - listed.x, p.z - listed.z) > 15) nearest();
    else if (tick % 6 === 0)
      list.forEach((o, i) => {
        list.rows[i].live(...line(time(o)));
      });
  }
  if (mode === 'stop') toStop();
  else if (mode === 'trip') toPlace();
  if (mode !== 'trip' && !pick) T.show(false);
  guide.path = T.trail.line;
  // the signs keep off the buttons
  if (tick % 4 === 0) {
    const b = $('row').getBoundingClientRect(),
      c = $('board').hidden && $('tt').hidden ? b : $('br').getBoundingClientRect();
    top = $('gtop').getBoundingClientRect().bottom;
    floor = Math.min(innerHeight * 0.62, (c.height ? c.top : innerHeight) - 6);
    corners[0] = $('tl').getBoundingClientRect();
    corners[1] = $('tr').getBoundingClientRect();
    corners[2] = $('toast').classList.contains('on') ? $('toast').getBoundingClientRect() : NOWHERE;
  }
  if (foot && !p.top && !open) choose(cam, p, mode === 'trip' ? trip?.goal?.group : pick?.place, top, floor, corners);
  else hide();
}
/* every frame, after the camera has moved */
function frame() {
  if (!ready) return;
  if (METRO.inside || G.ride || G.gon) hide();
  else move(cam, G.p);
  if (!mode) return;
  if (!aim) return point(null);
  const u = METRO.inside ? METRO.q : G.p,
    dx = aim[0] - u.x,
    dz = aim[1] - u.z,
    y = cam.rotation.y - Math.PI,
    s = Math.sin(y),
    c = Math.cos(y);
  point(Math.atan2(dz * s - dx * c, dx * s + dz * c));
}
/* the way on the small map: ox, oz is the player there, k the pixels of its scale */
function draw(g, mx, mz, ox, oz, k) {
  const l = T.trail.line;
  if (!T.trail.on || l.length < 2) return;
  g.beginPath();
  l.forEach((q, i) => (i ? g.lineTo(mx(q[0]) - ox, mz(q[1]) - oz) : g.moveTo(mx(q[0]) - ox, mz(q[1]) - oz)));
  g.lineCap = g.lineJoin = 'round';
  for (const [w, c] of [
    [11, '#1d262b'],
    [6, '#ffc34a'],
  ]) {
    g.lineWidth = w / k;
    g.strokeStyle = c;
    g.stroke();
  }
}
export const guide = {
  ready: false,
  path: [],
  /* is there a way there? A few places at the edge of the map have no path to them */
  knows(p) {
    const q = whole(p);
    return ready && (q.top || !!snap(q.x, q.z, 250));
  },
  /* does the banner say what to do just now? */
  get leads() {
    return !!mode;
  },
  /* may this vehicle be waved down at metre s of its line? On a trip only one that goes where the player is going */
  wants(v, s) {
    if (mode !== 'trip') return true;
    const l = trip.legs.slice(trip.i).find((l) => l.k !== 'walk');
    return !!l?.options?.some((o) => o.path === v.path && goes(o, s, early(o)));
  },
  to,
  nearest,
  end,
  start,
  hud,
  frame,
  draw,
  groups: () => groups,
  // for tools/: what is going on
  state: () => ({ mode, open, haste, list, pick, trip, draft, aim, trail: T.trail }),
  plan: (a, b) => plan(a, whole(b)),
  steps: () => (draft || trip) && steps(draft || trip),
  T,
  under: below,
};
