/* Almaty Lines - signs that float over the stops, seen over the roofs and through the trees. They are page elements
   made once: a few times a second it is decided which places they stand for, every frame they are only moved. */
import { onLang, tr } from '../lang.js';
import { nameOf } from '../names.js';
import * as THREE from 'three';
import { H } from '../map.js';
import { METRO } from '../metro/index.js';
import { KT } from '../koktobe.js';
import { badge, metres } from '../ui.js';
import { cyclePoints, groups } from './times.js';

const FAR = 300,
  MOST = 6,
  W = 62, // the room a sign takes on the screen
  T = 50,
  TALL = 52; // its height
const places = [], // { x, z, y, badges: [[kind, text]], far }
  marks = [],
  _v = new THREE.Vector3();
let box;

export function buildMarkers(parent) {
  box = document.createElement('div');
  box.id = 'marks';
  parent.prepend(box);
  for (let i = 0; i < MOST; i++) {
    const e = document.createElement('div'),
      b = document.createElement('span'),
      m = document.createElement('em');
    e.className = 'mk';
    e.append(b, m);
    e.hidden = true;
    box.append(e);
    marks.push({ e, b, m, at: null, key: '', x: 0, y: 0, dim: -1 });
  }
}
/* once the stops are there */
export function placeMarkers() {
  for (const g of groups)
    places.push({
      x: g.x,
      z: g.z,
      g,
      far: FAR,
      badges: [...new Map(g.stops.map((s) => [s.path.S.no + s.path.line, [s.path.line, s.path.S.no]])).values()],
    });
  for (const w of METRO.WAYS) places.push({ x: w.x, z: w.z, far: FAR, badges: [['metro', 'M']], one: w.st });
  places.push({ x: KT.A[0], z: KT.A[1], far: FAR, kind: 'gondola', word: () => nameOf('koktobe') });
  // bicycles stand at every other corner: only those close by, and only the nearest
  for (const o of cyclePoints())
    places.push({
      x: o.x,
      z: o.z,
      far: 130,
      low: true,
      kind: o.kind,
      word: () => tr('marker.' + o.kind),
      one: 'cycle',
    });
  for (const p of places) p.y = H(p.x, p.z);
  const words = () => {
    for (const p of places) if (p.word) p.badges = [[p.kind, p.word()]];
  };
  words();
  onLang(words);
}
function project(p, d, cam) {
  _v.set(p.x, p.y + 4.4 + d * 0.022, p.z).applyMatrix4(cam.matrixWorldInverse);
  const ahead = _v.z < -1;
  _v.applyMatrix4(cam.projectionMatrix);
  return ahead;
}
const near = [];
let low = 0, // screen metres that belong to other things
  high = 0,
  taken = []; // and what stands at the top corners, as rectangles
/* which places are shown, and as how many signs. chosen: the place the player is led to; floor, top: pixels where the
   buttons begin and the strip at the top ends; corners: rectangles to keep off */
export function choose(cam, at, chosen, top, floor, corners) {
  cam.updateMatrixWorld();
  taken = corners;
  high = top;
  low = Math.max(floor, top + 90);
  near.length = 0;
  const seen = new Set();
  for (const p of places) {
    p.d = Math.hypot(p.x - at.x, p.z - at.z);
    if (p.d < 14 && p.one)
      seen.add(p.one); // standing at it: no sign over the station's other entrance
    else if (p.d < p.far && p.d > 10) near.push(p);
  }
  near.sort((a, b) => (a.low ? 1e3 : 0) + a.d - (b.low ? 1e3 : 0) - b.d);
  let n = 0;
  for (const p of near) {
    if (p.one) {
      if (seen.has(p.one)) continue;
      seen.add(p.one);
    }
    if (!project(p, p.d, cam) || Math.abs(_v.x) > 1.05) continue;
    const x = ((_v.x + 1) / 2) * innerWidth,
      y = Math.min(low, ((1 - _v.y) / 2) * innerHeight);
    let m = null;
    for (let i = 0; i < n; i++) if (Math.abs(marks[i].x - x) < W && Math.abs(marks[i].y - y) < T) m = marks[i];
    if (m) {
      // two that cover one another become one, with the lines of both and the metres of the nearer
      if (p.low) continue;
      for (const b of p.badges)
        if (m.badges.length < 5 && !m.badges.some((c) => c[0] === b[0] && c[1] === b[1])) m.badges.push(b);
      continue;
    }
    if (n === MOST || (p.low && n > 3)) continue;
    m = marks[n++];
    m.at = p;
    m.x = x;
    m.y = y;
    m.badges = p.badges.slice();
  }
  marks.forEach((m, i) => {
    if (i >= n) {
      m.at = null;
      if (!m.e.hidden) m.e.hidden = true;
      return;
    }
    const key = m.badges.join();
    if (key !== m.key) {
      m.key = key;
      m.b.replaceChildren(...m.badges.map(badge));
    }
    const t = metres(m.at.d);
    if (m.m.textContent !== t) m.m.textContent = t;
    m.e.classList.toggle('go', !!chosen && chosen === (m.at.g || m.at.one));
  });
}
/* every frame */
export function move(cam, at) {
  cam.updateMatrixWorld();
  for (const m of marks) {
    const p = m.at;
    if (!p) continue;
    const d = Math.hypot(p.x - at.x, p.z - at.z),
      ahead = project(p, d, cam),
      over = ((1 - _v.y) / 2) * innerHeight,
      half = 18 + m.badges.length * 16;
    let y = Math.min(low, Math.max(high + TALL, over)),
      x = ((_v.x + 1) / 2) * innerWidth,
      dim = Math.min(1, Math.max(0, (d - 12) / 14), Math.max(0, (p.far - d) / 30));
    if (!ahead || over > low + 40) dim = 0; // behind, or down where the buttons are
    if (x > -half && x < innerWidth + half) x = Math.min(innerWidth - half - 4, Math.max(half + 4, x)); // whole at the edge
    // below the street sign and the small map, not over them
    for (const r of taken) if (x + half > r.left && x - half < r.right && y - TALL < r.bottom) y = r.bottom + TALL + 4;
    if (y > low) dim = 0;
    if (Math.abs(x - m.x) > 0.2 || Math.abs(y - m.y) > 0.2 || m.dim < 0) {
      m.x = x;
      m.y = y;
      m.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    }
    if (Math.abs(dim - m.dim) > 0.02) {
      m.dim = dim;
      m.e.style.opacity = dim.toFixed(2);
    }
    const off = dim < 0.02;
    if (m.e.hidden !== off) m.e.hidden = off;
  }
}
export function hide() {
  for (const m of marks) {
    m.at = null;
    if (!m.e.hidden) m.e.hidden = true;
  }
}
