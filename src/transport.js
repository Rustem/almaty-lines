/* Almaty Lines - rails, wires, stops, vehicles and cars */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import { H, KERB, map, nearestRoad, net } from './map.js';
import { groundAt, hold, on, pushOut } from './world.js';
import { buildCars as carsOn, carMesh, cars, crossing, updateCars as moveCars } from './streets.js';
import { rnd, rr, pick, Batch, canvasTex, solid } from './city.js';
import { stands } from './era.js';
import { tr } from './lang.js';
import { label, nameOf, signOf } from './names.js';
import { KINDS, inkOf } from './kinds.js';
import { CLOTH, HAIR, MAXPAX, SKIN, showCrowd, slideDoors, vehicleMesh, VMat } from './vehicles.js';
import { YEAR } from './era.js';
import { carNow } from './cars-now.js';
import { carThen, paintWhite } from './cars-then.js';

// colours are for the map, signs and shelters; the vehicles themselves are in vehicles.js
const LINES = {
  tram: { color: KINDS.tram.color, vmax: 11.5, acc: 1.0 },
  trolley: { color: KINDS.trolley.color, vmax: 11.5, acc: 1.3 },
  bus: { color: KINDS.bus.color, vmax: 12, acc: 1.15 },
};

/* Places for a stop's sign, in metres along the kerb. Where the usual spot hits a car park, a side road or an aryk,
   net.stand says where shelter and sign go instead: tools/osm/shelters.py. */
const POSTS = [4, 5.4, 6.8, 8.2, 9.6, 11];

const APART = 1050, // metres of line per vehicle: one about every two and a half minutes, ESTIMATED for the sake of play
  BESIDE = 16; // metres along the line: somebody this near to a stop is served by the halt there

/* A closed line from net.json, resampled every metre, with speed limits, stops and signal lines */
class Path {
  constructor(L) {
    const S = LINES[L.mode],
      pts = L.p;
    this.line = L.mode;
    this.poles = L.poles || [];
    this.no = L.no;
    this.p = [];
    let carry = 0;
    for (let i = 0; i < pts.length; i += 2) {
      const x = pts[i],
        z = pts[i + 1],
        X = pts[(i + 2) % pts.length],
        Z = pts[(i + 3) % pts.length],
        l = Math.hypot(X - x, Z - z);
      let s = carry;
      while (s < l) {
        this.p.push([x + ((X - x) * s) / l, z + ((Z - z) * s) / l]);
        s += 1;
      }
      carry = s - l;
    }
    const N = (this.len = this.p.length),
      k = N / L.len;
    this.v = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const h0 = this.dir(i - 4),
        h1 = this.dir(i + 4);
      let d = Math.abs(h1 - h0);
      if (d > Math.PI) d = 2 * Math.PI - d;
      this.v[i] = d < 0.03 ? 99 : clamp(1.75 / Math.sqrt(d / 8), 3.2, 99);
    }
    // rails that leave the carriageway (the Zhetysu loop) lie as high as the ground beside it, each rail by itself
    this.rail = [-0.76, 0.76].map((o) => {
      const h = new Float32Array(N);
      if (L.mode !== 'tram') return h;
      const off = this.p.map(([x, z], i) => {
        const d = this.dir(i),
          q = nearestRoad(x - Math.cos(d) * o, z + Math.sin(d) * o, 14, (r) => r.k !== 'pedestrian');
        return !q || q.d > q.road.w / 2 - 0.25 ? KERB : 0;
      });
      // up before the edge and down after it, never under the ground
      for (let i = 0; i < N; i++)
        for (let k = -3; k <= 3; k++)
          h[i] += Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((j) => off[(i + k + j + N) % N])) / 7;
      return h;
    });
    this.up = this.rail[0].map((h, i) => (h + this.rail[1][i]) / 2);
    this.heads = L.heads.map(([n, s]) => [n, Math.round(s * k) % N]);
    this.gates = L.gates.map(([s, phase]) => ({ s: Math.round(s * k) % N, ns: phase === 0 }));
    this.stops = L.stops.map(([n, s]) => {
      const i0 = Math.round(s * k) % N,
        [ds, out, posts] = net.stand[this.p[i0].map(Math.round).join()] || [0, 0, POSTS],
        i = (i0 + ds + N) % N; // vehicles halt where the shelter is
      return {
        out,
        posts,
        key: n, // in data/facts/names.json
        get name() {
          return nameOf(n);
        },
        /* the second name: "once Lenin", "today Dostyk" */
        get other() {
          return label(n, 'short').other;
        },
        s: i,
        x: this.p[i][0],
        z: this.p[i][1],
        yaw: this.dir(i),
        end: this.bound(i),
        get to() {
          return nameOf(this.end);
        },
        wait: 2 + ((rnd() * 5) | 0),
        path: this,
      };
    });
    // the board over the windscreen: Kazakh today, Russian in the earlier years (ESTIMATED), as far as the name is known
    const ends = this.heads.map(([k]) =>
      ((YEAR >= 2026 && signOf(k, 'kk', 'short')) || signOf(k, 'ru', 'short')).toUpperCase(),
    );
    this.S = {
      ...S,
      look: L.look,
      no: L.no,
      head: `${L.no} · ${ends.join(' – ')}`,
      n: Math.max(3, Math.round(N / (L.headway_min ? 2 * APART : APART))), // not more often than a source allows
    };
  }
  /* "Tram 4", and inside a sentence "tram 4" */
  get name() {
    return tr('line.' + this.line, { n: this.no });
  }
  get low() {
    return tr('low.' + this.line, { n: this.no });
  }
  /* the end of the line that a vehicle at metre `s` is bound for, as the key of its name */
  bound(s) {
    return this.heads.reduce((a, b) => (this.ahead(s, b[1]) < this.ahead(s, a[1]) ? b : a))[0];
  }
  /* metre `s` of the line as somebody standing at x, z sees it: how far to the right of it they are (left: negative) */
  aside(s, x, z) {
    const d = this.dir(s),
      [a, b] = this.p[s];
    return (z - b) * Math.sin(d) - (x - a) * Math.cos(d);
  }
  /* the metre nearest to x, z, looking only `w` metres up and down the line from metre `s` */
  close(s, x, z, w) {
    let m = 1e9,
      k = 0;
    for (let i = -w; i <= w; i++) {
      const j = (((s + i) % this.len) + this.len) % this.len,
        d = (this.p[j][0] - x) ** 2 + (this.p[j][1] - z) ** 2;
      if (d < m) {
        m = d;
        k = j;
      }
    }
    return k;
  }
  /* every time the line comes by within `r` metres of x, z (there and back, say): the nearest metre of each */
  passes(x, z, r) {
    const N = this.len,
      STEP = 6,
      out = [],
      d = (i) => Math.hypot(this.p[i % N][0] - x, this.p[i % N][1] - z);
    let i0 = 0,
      m = r + STEP,
      k = -1;
    while (i0 < N && d(i0) < m) i0 += STEP; // begin outside, so that no pass is cut in two
    for (let i = i0; i < i0 + N + STEP; i += STEP) {
      const q = d(i);
      if (q < m) {
        m = q;
        k = i;
      } else if (k >= 0 && q >= r + STEP) {
        const s = this.close(k % N, x, z, STEP);
        if (d(s) < r) out.push(s);
        m = r + STEP;
        k = -1;
      }
    }
    return out;
  }
  /* metres from the line to the right-hand kerb */
  kerb(i) {
    const [x, z] = this.p[((i % this.len) + this.len) % this.len],
      d = this.dir(i),
      q = nearestRoad(x, z, 16, (s) => s.k !== 'pedestrian');
    if (!q) return 2;
    return clamp(q.road.w / 2 - ((q.x - x) * Math.cos(d) - (q.z - z) * Math.sin(d)), 1.6, 14);
  }
  dir(i) {
    const N = this.p.length,
      a = this.p[(((i | 0) % N) + N) % N],
      b = this.p[((i | 0) + 1 + N * 2) % N];
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  at(s, o = {}) {
    const N = this.len;
    s = ((s % N) + N) % N;
    const i = s | 0,
      f = s - i,
      a = this.p[i],
      b = this.p[(i + 1) % N];
    o.x = a[0] + (b[0] - a[0]) * f;
    o.z = a[1] + (b[1] - a[1]) * f;
    return o;
  }
  ahead(from, to) {
    return (((to - from) % this.len) + this.len) % this.len;
  }
  nearest(x, z) {
    let m = 1e9,
      k = 0;
    for (let i = 0; i < this.len; i++) {
      const d = (this.p[i][0] - x) ** 2 + (this.p[i][1] - z) ** 2;
      if (d < m) {
        m = d;
        k = i;
      }
    }
    return k;
  }
}
const paths = [],
  stops = [];
function buildPaths() {
  for (const l of net.lines) if (stands({ from: l.since, to: l.until })) paths.push(new Path(l));
  for (const p of paths) stops.push(...p.stops);
}

/* ---------- overhead wires ---------- */
const WIRE = 5.75, // height above the ground
  AIRY = [70, 300], // a wire is a hair: it thins out from here and is gone there, metres from the eye
  SQUARE = 256;
/* collects pieces of wire by map square; a square out of sight costs nothing (LOD, checked by three.js itself) */
function overhead(world) {
  const squares = new Map();
  return {
    laid: { tram: new Map(), trolley: new Map() }, // metres that have a contact wire, see contactWire()
    add(a, b) {
      const [X, Z] = [0, 2].map((k) => (Math.floor((a[k] + b[k]) / 2 / SQUARE) + 0.5) * SQUARE),
        k = X + ',' + Z;
      let s = squares.get(k);
      if (!s) squares.set(k, (s = { X, Z, Y: H(X, Z), p: [] }));
      for (const q of [a, b]) s.p.push(q[0] - X, q[1] + H(q[0], q[2]) - s.Y, q[2] - Z);
    },
    build() {
      const m = new THREE.LineBasicMaterial({ color: 0x23282a, transparent: true, depthWrite: false });
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying float vAway;')
          .replace('#include <project_vertex>', '#include <project_vertex>\nvAway=length(mvPosition.xyz);');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vAway;')
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>\ndiffuseColor.a*=1.-smoothstep(${AIRY[0].toFixed(1)},${AIRY[1].toFixed(1)},vAway);`,
          );
      };
      m.customProgramCacheKey = () => 'wire';
      for (const s of squares.values()) {
        const g = new THREE.BufferGeometry(),
          l = new THREE.LOD();
        g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3));
        g.computeBoundingSphere();
        const o = g.boundingSphere;
        l.addLevel(new THREE.LineSegments(g, m), 0);
        l.addLevel(new THREE.Object3D(), AIRY[1] + o.radius + o.center.length());
        l.position.set(s.X, s.Y, s.Z);
        l.name = 'wires';
        world.add(l);
        l.updateMatrixWorld(true);
        l.traverse((q) => (q.matrixAutoUpdate = false));
      }
    },
  };
}
/* One unbroken contact wire (two for a trolleybus) above the whole of a line. Where another line's wire, or the line's
   own on its way back, already hangs over the same track nothing is added; where the tracks part the new wire leaves the
   old one as gently as the rails do. Returns (metre, offset) => the place of the wire there. */
function contactWire(p, sky) {
  const N = p.len,
    SAME = 0.7, // tracks nearer than this share a wire: both stay within reach of the pantograph
    SLIP = 30, // metres over which a new wire may leave an old one
    laid = sky.laid[p.line],
    id = (i) => ((i % N) + N) % N,
    dir = (i) => Math.atan2(p.p[id(i + 1)][0] - p.p[id(i - 1)][0], p.p[id(i + 1)][1] - p.p[id(i - 1)][1]),
    // the wire that already runs along this metre: [how far aside, x, z]
    beside = (i) => {
      const [x, z] = p.p[i],
        d = dir(i),
        sx = Math.cos(d),
        sz = -Math.sin(d);
      let best = null;
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (const q of laid.get(Math.round(x) + a + ',' + (Math.round(z) + b)) || []) {
            if (Math.abs(Math.cos(q[2] - d)) < 0.9 || (q[3] === p && p.ahead(q[4], i) < 2 * SLIP)) continue;
            const o = (q[0] - x) * sx + (q[1] - z) * sz,
              along = Math.hypot(q[0] - x - sx * o, q[1] - z - sz * o);
            if (along < 0.75 && Math.abs(o) < (best ? Math.abs(best[0]) : SAME)) best = [o, x + sx * o, z + sz * o];
          }
      return best;
    },
    old = [],
    own = new Uint8Array(N),
    take = (i) => {
      own[i] = 1;
      const [x, z] = p.p[i],
        k = Math.round(x) + ',' + Math.round(z);
      (laid.get(k) || laid.set(k, []).get(k)).push([x, z, dir(i), p, i]);
    };
  for (let i = 0; i < N; i++) {
    old.push(beside(i));
    if (!old[i]) take(i);
  }
  // stretches of one value as [first metre, length], around the closed line
  const runs = (v) => {
    const out = [];
    for (let i = 0; i < N; i++)
      if (own[i] === v && own[id(i - 1)] !== v) {
        let n = 1;
        while (own[id(i + n)] === v) n++;
        out.push([i, n]);
      }
    return out;
  };
  // no hopping to another wire and back for a few metres, nor off it
  for (const [v, short] of [
    [0, 12],
    [1, 4],
  ])
    for (const [i, n] of runs(v))
      if (n < short)
        for (let k = 0; k < n; k++)
          if (!v) take(id(i + k));
          else if (old[id(i - 1)]) own[id(i + k)] = 0;
  const spot = (i, o) => {
      const [x, z] = own[id(i)] || !old[id(i)] ? p.p[id(i)] : old[id(i)].slice(1),
        d = dir(i);
      return [x - Math.cos(d) * o, z + Math.sin(d) * o];
    },
    hang = (from, n) => {
      const at = (k, o) => spot(from + k, o);
      for (let k = 0; k < n;) {
        // straight pieces, shorter in curves; none long, as some graphics chips drop a line that begins behind the eye
        let e = Math.min(n, k + 1);
        for (let t = e + 1; t <= Math.min(n, k + 5); t++) {
          const a = at(k, 0),
            b = at(t, 0),
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          let off = 0;
          for (let j = k + 1; j < t; j++) {
            const q = at(j, 0);
            off = Math.max(off, Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / l);
          }
          if (off > 0.012) break;
          e = t;
        }
        for (const o of p.line === 'tram' ? [0] : [-0.3, 0.3]) {
          const a = at(k, o),
            b = at(e, o);
          sky.add([a[0], WIRE, a[1]], [b[0], WIRE, b[1]]);
        }
        k = e;
      }
    };
  const mine = runs(1);
  if (!mine.length && own[0]) hang(0, N);
  // each end is drawn on beside the old wire until the two meet
  const ends = mine.map(([i, n]) => {
    let a = 1,
      b = 0;
    while (a < SLIP && old[id(i - a)] && Math.abs(old[id(i - a)][0]) > 0.04) a++;
    while (b < SLIP && old[id(i + n + b)] && Math.abs(old[id(i + n + b)][0]) > 0.04) b++;
    return [i - a, n + a + b, a, b];
  });
  for (const [i, n, a, b] of ends) {
    for (let k = 1; k < a; k++) own[id(i + k)] = 1;
    for (let k = 0; k < b; k++) own[id(i + n - 1 - k)] = 1;
  }
  for (const [i, n] of ends) hang(i, n);
  return spot;
}

/* rails, overhead wires, poles and shelters */
function buildLineside(world, M) {
  const B = new Batch(),
    sky = overhead(world),
    w = sky.add,
    wired = new Set(), // lines that share a street share its wires and poles
    fresh = (q, r) => {
      const k = Math.round(q[0] / r) + ',' + Math.round(q[1] / r);
      return !wired.has(k + '|' + r) && wired.add(k + '|' + r);
    },
    track = new Map(), // metres of tram track already drawn
    laid = (...q) =>
      q.every(([x, z]) => {
        const a = Math.round(x),
          b = Math.round(z);
        for (let i = -1; i < 2; i++)
          for (let j = -1; j < 2; j++) {
            const o = track.get(a + i + ',' + (b + j));
            if (o && Math.hypot(o[0] - x, o[1] - z) < 0.6) return true;
          }
        return false;
      });
  B.lift = H;
  for (const p of paths) {
    const N = p.len,
      tram = p.line === 'tram';
    if (p.line === 'bus') continue;
    const side = (i, o) => {
      const d = p.dir(i),
        q = p.p[((i % N) + N) % N];
      return [q[0] - Math.cos(d) * o, q[1] + Math.sin(d) * o];
    };
    if (tram)
      for (let i = 0; i < N; i += 2) {
        const j = Math.min(N, i + 2);
        if (laid(p.p[i], p.p[j % N])) continue; // another line's track
        // worn paving between and beside the rails, flush with the road
        for (const o of [-0.62, 0.62]) {
          const q = [side(i, o - 0.62), side(i, o + 0.62), side(j, o + 0.62), side(j, o - 0.62)];
          B.quad(
            'track',
            ...q.map((q) => [q[0], 0.012, q[1]]),
            [0, 1, 0],
            ['#6d6963', '#67635e', '#726e67'][(i >> 2) % 3],
          );
        }
        for (const o of [-0.76, 0.76])
          for (const [h, y, c] of [
            [0.05, 0.03, '#b9bcc0'],
            [0.16, 0.02, '#4a4643'],
          ]) {
            const q = [side(i, o - h), side(i, o + h), side(j, o + h), side(j, o - h)].map((q, k) => [
              q[0],
              y + p.rail[o < 0 ? 0 : 1][k < 2 ? i : j % N],
              q[1],
            ]);
            B.quad('track', ...q, [0, 1, 0], c);
          }
      }
    if (tram) for (const q of p.p) track.set(Math.round(q[0]) + ',' + Math.round(q[1]), q);
    const above = contactWire(p, sky);
    // poles stand at the real kerb, beyond car parks and side roads: found by tools/osm/verge.py
    for (let k = 0; k < p.poles.length; k += 2) {
      const i = p.poles[k],
        bend = Math.abs(Math.sin(p.dir(i + 6) - p.dir(i - 6)));
      if (bend > 0.06 || p.gates.some((g) => p.ahead(g.s, i) < 34 || p.ahead(i, g.s) < 6)) continue;
      const a = side(i, p.poles[k + 1] / 10);
      if (!fresh(a, 16)) continue;
      B.cyl('plain', a[0], 0, a[1], 0.12, 7, '#6f7b78', 7, 0.08);
      linePoles.push(a);
      const e = above(i, tram ? 0 : -0.3);
      w([a[0], 6.7, a[1]], [e[0], WIRE + 0.03, e[1]]);
    }
  }
  zhetysuPlatform(B);
  const signs = new Map(); // one picture for every sign that reads the same
  for (const s of stops) {
    const d = s.yaw,
      rx = -Math.cos(d),
      rz = Math.sin(d),
      fx = Math.sin(d),
      fz = Math.cos(d),
      hw = s.path.kerb(s.s) + s.out, // from the line to the edge of the place to wait
      o = hw + 2.6;
    s.sx = s.x + rx * (hw + 0.9);
    s.sz = s.z + rz * (hw + 0.9);
    s.rx = rx;
    s.rz = rz;
    s.hw = hw;
    const cx = s.x + rx * o,
      cz = s.z + rz * o,
      c = s.path.S.color;
    // another line already put a shelter here, on this side of the street: signs that share a shelter are one stop
    const host = stops.find(
      (q) => q.quiet === false && Math.cos(q.yaw - d) > 0.5 && Math.hypot(q.cx - cx, q.cz - cz) < 20,
    );
    s.quiet = !!host;
    s.group = host ? host.group : [];
    s.group.push(s);
    s.cx = cx;
    s.cz = cz;
    const bx = (f, y, r, sf, sy, sr, col, m = 'plain') => B.box(m, -r, y, f, sr, sy, sf, col);
    if (!s.quiet) {
      B.at(cx, cz, d);
      bx(0, 0.14, 0.9, 4.6, 0.75, 0.06, '#6f8a88');
      bx(0, 0.95, 0.9, 4.4, 1.35, 0.03, '#a9bcbd');
      for (const f of [-2.2, -0.75, 0.75, 2.2]) bx(f, 0.14, 0.92, 0.07, 2.35, 0.08, '#55625f');
      bx(0, 1.25, 0.86, 1.1, 0.8, 0.03, '#f1ead8');
      bx(0, 1.8, 0.845, 1.1, 0.2, 0.03, c);
      bx(0, 2.45, 0.1, 5, 0.14, 2, c);
      for (const f of [-2.2, 2.2]) bx(f, 0.14, -0.6, 0.09, 2.35, 0.09, '#7c8583');
      bx(0, 0.55, 0.55, 3.4, 0.1, 0.45, '#9b6b3e');
      for (const f of [-1.4, 1.4]) bx(f, 0.14, 0.55, 0.1, 0.42, 0.4, '#5b5b58');
      B.at();
      for (const f of [-2, -1, 0, 1, 2]) {
        const X = cx + rx * 0.9 + fx * f,
          Z = cz + rz * 0.9 + fz * f;
        solid(X - 0.5, Z - 0.1, X + 0.5, Z + 0.1);
      }
    }
    let px, pz;
    for (const f of s.posts) {
      px = s.x + rx * (hw + 0.6) + fx * f;
      pz = s.z + rz * (hw + 0.6) + fz * f;
      if (!poles.some((q) => Math.hypot(q[0] - px, q[1] - pz) < 1.2)) break; // signs of other lines
    }
    poles.push([px, pz]);
    linePoles.push([px, pz]);
    B.cyl('plain', px, 0, pz, 0.045, 3, '#d8dbdc', 6);
    s.signX = px;
    s.signZ = pz;
    const key = s.path.line + s.path.S.no + s.key,
      // in the languages of the street, one line where both are spelled alike
      words = [...new Set([signOf(s.key, 'kk', 'short'), signOf(s.key, 'ru', 'short')])].filter(Boolean),
      paint = () =>
        canvasTex(
          256,
          160,
          (g, W, H) => {
            g.fillStyle = '#fffdf5';
            g.fillRect(0, 0, W, H);
            g.fillStyle = c;
            g.fillRect(0, 0, W, 92);
            g.fillStyle = inkOf(s.path.line);
            g.font = '800 80px Unbounded,Arial';
            g.textAlign = 'center';
            g.fillText({ tram: 'T', trolley: 'Ш', bus: 'A' }[s.path.line] + s.path.S.no, W / 2, 76);
            g.fillStyle = '#1c1c1c';
            g.font = `700 ${words.length > 1 ? 24 : 27}px "Golos Text",Arial`;
            words.forEach((t, i) => g.fillText(t, W / 2, words.length > 1 ? 118 + i * 29 : 135, 244));
          },
          false,
        );
    const m = new THREE.Mesh(signGeo, blank);
    // two hundred signs: each is painted the first time it comes into view
    m.onBeforeRender = () => {
      m.material = signs.get(key) || signs.set(key, new THREE.MeshLambertMaterial({ map: paint() })).get(key);
      m.onBeforeRender = () => {};
    };
    m.position.set(px, H(px, pz) + 2.75, pz);
    m.rotation.y = d + Math.PI;
    world.add(m);
    s.sign = m;
    {
      const h = new THREE.Group();
      s.led = h;
      h.position.set(cx - rx * 0.75, H(cx, cz) + 2.02, cz - rz * 0.75);
      h.rotation.y = Math.atan2(-rx, -rz);
      world.add(h);
      h.visible = false;
    }
  }
  B.build(M, world);
  sky.build();
}
/* Zhetysu terminus: a low platform of cracked slabs beside the loop, as in the photo of 2008-09. Which side it stood on
   and its length are estimated. */
function zhetysuPlatform(B) {
  const s = stops.find((q) => q.path.line === 'tram' && q.key === 'zhetysu-terminus');
  if (!s) return;
  const p = s.path;
  for (let i = -8; i < 9; i++) {
    const [x, z] = p.p[(s.s + i * 2 + p.len) % p.len],
      d = p.dir(s.s + i * 2);
    B.at(x - Math.cos(d) * 2.75, z + Math.sin(d) * 2.75, d);
    B.box('plain', 0, 0.1, 0, 2.5, 0.16, 1.94, ['#a5a198', '#989489', '#aca79c'][Math.abs(i * 7) % 3]);
  }
  B.at();
}
const poles = [],
  linePoles = [], // every post beside the lines, wire poles and signs: [x, z]
  blank = new THREE.MeshLambertMaterial({ color: 0xfffdf5 }),
  // a stop sign: a flat box around its pole, so that the pole never shows through; the rim has the colour of the line
  signGeo = (() => {
    const g = new THREE.BoxGeometry(1.1, 0.69, 0.1),
      uv = g.attributes.uv;
    for (let i = 0; i < 16; i++) uv.setXY(i, 0.03, 0.95);
    g.clearGroups();
    return g;
  })();
/* arrivals: seconds until each vehicle reaches a stop, from its distance, the stops on the way and
   the junctions. The three rates per line were fitted to the game's own traffic (about 9 s off on average). */
const RATE = { tram: [0.114, 11.54, 4.32], trolley: [0.101, 12.18, 5.83], bus: [0.106, 12.77, 2.46] };
function arrivals(q) {
  const p = q.path,
    r = RATE[p.line],
    out = [];
  for (const v of fleet) {
    if (v.path !== p || v.free || v.driver) continue;
    const at = v.next === q && !v.extra,
      gone = p.ahead(q.s, v.s);
    // open doors at the stop, or beside it for somebody who waved
    if (v.dwell > 1.3 && (at || Math.min(gone, p.len - gone) < BESIDE + 4)) {
      out.push(0);
      continue;
    }
    let d = p.ahead(v.s, q.s);
    if (at && v.dwell > 0 && d < 3) d += p.len; // it is leaving: next time round
    let n = 0,
      g = 0;
    for (const s of p.stops) if (p.ahead(v.s, s.s) < d - 2) n++;
    for (const s of p.gates) if (p.ahead(v.s, s.s) < d) g++;
    out.push(Math.max(3, d * r[0] + n * r[1] + g * r[2] + Math.max(0, v.dwell)));
  }
  return out.sort((a, b) => a - b);
}
/* seconds until a vehicle comes by metre `s` of its line. Good for the next half minute: it knows how fast the vehicle
   is now and when each signal on the way turns green, where arrivals() counts with the usual delay. */
const _way = [];
function comingIn(v, s, time) {
  const p = v.path,
    d = p.ahead(v.s, s),
    V = v.S.vmax * 0.92,
    H = v.S.L / 2;
  let t = Math.max(0, v.dwell) + (V - Math.min(V, v.v)) ** 2 / (2 * v.S.acc * V);
  _way.length = 0;
  for (const q of p.stops) {
    const e = p.ahead(v.s, q.s);
    if (e < d - BESIDE && !(v.dwell > 0 && !v.extra && q === v.next)) _way.push([e, null]);
  }
  for (const g of p.gates) {
    const e = p.ahead(v.s, g.s) - H;
    if (e < d && e > 0) _way.push([e, g]);
  }
  _way.sort((a, b) => a[0] - b[0]);
  for (const [e, g] of _way) {
    if (!g) t += RATE[p.line][1];
    else {
      let w = 0;
      while (!signalGreen(time + t + e / V + w, g.ns)) w += 0.5;
      if (w) t += w + 2.5;
    }
  }
  return t + d / V;
}
const waitText = (t, l) =>
  t < 1
    ? tr('here.now', 0, l)
    : t < 55
      ? tr('s', { n: Math.max(5, Math.round(t / 5) * 5) }, l)
      : tr('min', { n: Math.round(t / 60) || 1 }, l);
/* The stop within `r` metres of x, z with every line that calls there, the soonest first; null if there is none.
   { name, x, z, yaw, stops, lines: [{ mode, no, name, to, waits: [seconds, 0 for open doors], stop }] }
   Signs that share a shelter are one stop, for the card, the lit board, the guide and the map alike. */
function departures(x, z, r = 18) {
  let q = null,
    m = r;
  for (const s of stops) {
    const d = Math.hypot(s.sx - x, s.sz - z);
    if (d < m) {
      m = d;
      q = s;
    }
  }
  return q && callsAt(q);
}
function callsAt(q) {
  const h = q.group[0];
  return {
    name: h.name,
    other: h.other,
    x: h.sx,
    z: h.sz,
    yaw: h.yaw,
    stops: h.group,
    lines: h.group
      .map((s) => ({
        mode: s.path.line,
        no: s.path.S.no,
        name: s.path.name,
        to: s.to,
        waits: arrivals(s),
        stop: s,
      }))
      .sort((a, b) => (a.waits[0] ?? 1e9) - (b.waits[0] ?? 1e9)),
  };
}

const fleet = [],
  FLEET = { tram: 1001, trolley: 7000, bus: 5101 }; // fleet numbers start here
const signalGreen = (t, ns) => {
  const p = t % 26;
  return ns ? p < 10.5 : p >= 13 && p < 23.5;
};
const _a = {},
  _b = {};
class Vehicle {
  constructor(path, s, world) {
    this.path = path;
    this.kind = path.line;
    const n = fleet.filter((o) => o.path === path).length; // its number on the line
    this.g = vehicleMesh(this.kind, path.S, n, FLEET[this.kind] + fleet.filter((o) => o.kind === this.kind).length);
    this.S = { ...path.S, ...this.g.userData.size };
    this.s = s;
    this.v = 0;
    this.x = this.z = this.yaw = 0;
    this.door = 0;
    this.doorT = 0;
    this.dwell = 0;
    this.rest = 0; // seconds it has been standing
    this.stuck = 0; // of these, because the player is in its way
    this.driver = null;
    this.free = false;
    this.blend = 0;
    this.pax = 3 + ((rnd() * 6) | 0);
    this.secs = this.g.userData.secs;
    this.yaws = [0, 0]; // heading and slope of each half; the same twice for a car without a joint
    this.grades = [0, 0];
    world.add(this.g);
    this.place();
    // lines that share a track must not start on top of one another
    for (
      let k = 0;
      k < 40 && fleet.some((o) => o.kind === this.kind && Math.hypot(o.x - this.x, o.z - this.z) < 26);
      k++
    ) {
      this.s = (this.s - 14 + path.len) % path.len;
      this.place();
    }
    this.pickNext();
    this.beam = new THREE.Mesh(beamGeo, VMat.beam);
    this.beam.position.set(0, 0.06, this.S.L / 2 + 7);
    this.secs[0].add(this.beam);
    this.showPax();
  }
  pickNext(skip = 0) {
    const p = this.path;
    let m = 1e9;
    for (const q of p.stops) {
      const d = p.ahead(this.s, q.s);
      if (d > skip && d < m) {
        m = d;
        this.next = q;
      }
    }
  }
  showPax() {
    const U = this.g.userData,
      h = this.hide;
    const skip = h ? U.seats.findIndex((q) => Math.hypot(q[0] - h[0], q[1] - h[1]) < 0.1) : -1;
    // near the player real figures from people/index.js sit in the marked seats instead (`peopled`)
    U.marks ||= U.seats.slice(0, MAXPAX).map((seat) => ({ userData: { seat }, visible: false }));
    U.marks.forEach((m, i) => (m.visible = i < this.pax && i !== skip));
    showCrowd(U, this.peopled ? 0 : this.pax, skip, !this.driver);
  }
  place(dt = 0) {
    const J = this.S.joint;
    if (J) this.bend();
    else if (!this.free) {
      const k = this.S.L * 0.27;
      this.path.at(this.s + k, _a);
      this.path.at(this.s - k, _b);
      let x = (_a.x + _b.x) / 2,
        z = (_a.z + _b.z) / 2,
        y = Math.atan2(_a.x - _b.x, _a.z - _b.z);
      if (this.blend > 0) {
        this.blend = Math.max(0, this.blend - dt / 3);
        const q = this.blend * this.blend * (3 - 2 * this.blend);
        x = lerp(x, this.from.x, q);
        z = lerp(z, this.from.z, q);
        let d = this.from.yaw - y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        y += d * q;
      }
      this.x = x;
      this.z = z;
      this.yaw = y;
    }
    if (!J) {
      const l = this.S.L * 0.36,
        sn = Math.sin(this.yaw) * l,
        cs = Math.cos(this.yaw) * l,
        f = H(this.x + sn, this.z + cs),
        b = H(this.x - sn, this.z - cs);
      this.y = (f + b) / 2 + (this.free ? 0 : this.path.up[this.s | 0]); // ground height under the middle
      this.grade = (f - b) / (2 * l);
      this.yaws[0] = this.yaws[1] = this.yaw;
      this.grades[0] = this.grades[1] = this.grade;
    }
    this.g.position.set(this.x, this.y, this.z);
    for (let i = 0; i < this.secs.length; i++) this.secs[i].rotation.set(-Math.atan(this.grades[i]), this.yaws[i], 0);
    slideDoors(this.g.userData, this.S.hw, this.door);
    if (this.kind === 'trolley') {
      const by = this.g.userData.poleY,
        bz = -0.9,
        down = this.free;
      this.path.at(this.s - this.S.L * 0.27 - 4.2, _a);
      const h = this.path.dir(this.s - 7.4),
        c = Math.cos(this.yaw),
        n = Math.sin(this.yaw);
      for (let i = 0; i < 2; i++) {
        const o = i ? 0.3 : -0.3,
          wx = _a.x + Math.cos(h) * o - this.x,
          wz = _a.z - Math.sin(h) * o - this.z,
          dx = down ? 0 : wx * c - wz * n - o,
          dy = 5.75 - by,
          dz = down ? -6 : wx * n + wz * c - bz,
          l = Math.hypot(dx, dy, dz),
          m = this.g.userData.poles[i];
        m.position.set(o * c + bz * n, by + bz * this.grade, -o * n + bz * c);
        m.scale.z = l;
        m.rotation.set(-Math.asin(dy / l), this.yaw + Math.atan2(dx, dz), 0);
      }
    }
  }
  /* an articulated car: x, z is the joint, each half points along the track on its own side of it */
  bend() {
    const r = this.S.L * 0.36;
    this.path.at(this.s, _b);
    this.x = _b.x;
    this.z = _b.z;
    this.y = H(this.x, this.z) + this.path.up[this.s | 0];
    for (const i of [0, 1]) {
      const s = i ? -1 : 1;
      this.path.at(this.s + r * s, _a);
      this.yaws[i] = Math.atan2((_a.x - this.x) * s, (_a.z - this.z) * s);
      this.grades[i] =
        ((H(_a.x, _a.z) + this.path.up[((this.s + r * s + this.path.len) % this.path.len) | 0] - this.y) * s) / r;
    }
    this.yaw = this.yaws[0];
    this.grade = this.grades[0];
  }
  /* heading at a place along the vehicle: it turns gradually across the joint */
  yawAt(lz) {
    const [a, b] = this.yaws;
    if (!this.S.joint || lz > 0.7) return a;
    if (lz < -0.7) return b;
    return b + Math.atan2(Math.sin(a - b), Math.cos(a - b)) * (lz / 1.4 + 0.5);
  }
  gradeAt(lz) {
    return this.grades[lz < 0 ? 1 : 0];
  }
  local(lx, lz, o = {}) {
    const y = this.yaws[lz < 0 ? 1 : 0],
      t = this.S.joint ? this.yawAt(lz) : y;
    o.x = this.x + lx * Math.cos(t) + lz * Math.sin(y);
    o.z = this.z - lx * Math.sin(t) + lz * Math.cos(y);
    return o;
  }
  toLocal(x, z) {
    const dx = x - this.x,
      dz = z - this.z,
      y = this.yaws[this.S.joint && dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw) < 0 ? 1 : 0],
      c = Math.cos(y),
      s = Math.sin(y);
    return [dx * c - dz * s, dx * s + dz * c];
  }
  /* the door nearest to x, z: { v, d metres, x, z just outside it } */
  doorTo(x, z) {
    let best = null;
    for (const s of this.g.userData.doorZ) {
      const q = this.local(-this.S.hw - 0.4, s),
        d = Math.hypot(q.x - x, q.z - z);
      if (!best || d < best.d) best = { v: this, d, x: q.x, z: q.z };
    }
    return best;
  }
  /* open the doors here, between stops */
  letIn(G) {
    this.v = 0;
    this.waved = this.req === 'wave';
    this.req = null;
    this.extra = true;
    this.dwell = 11;
    this.hold = 9;
    G.halt?.(this);
  }
  /* somebody at metre `s` of the line waves. The wave is kept until the doors are open for them. */
  wave(s) {
    this.req = 'wave';
    this.call = s;
  }
  /* metres still to go to whoever waved, less than 0 once they are passed; the wave ends when they leave */
  toCaller(G) {
    const p = this.path;
    this.call = p.close(this.call, G.p.x, G.p.z, 12);
    if (G.ride || G.gon || G.bike || Math.abs(p.aside(this.call, G.p.x, G.p.z)) > 20) this.req = null;
    const d = p.ahead(this.s, this.call);
    return d > p.len / 2 ? d - p.len : d;
  }
  update(dt, G) {
    const p = this.path,
      H = this.S.L / 2;
    if (this.driver) this.drive(dt, G);
    else {
      let lim = this.S.vmax;
      const brake = (d) => Math.sqrt(Math.max(0, 2 * 0.95 * d));
      for (let i = 0; i < 26; i += 3)
        ((lim = Math.min(lim, Math.hypot(p.v[((this.s + H * 0.6 + i) | 0) % p.len], brake(i)))),
          (lim = i ? lim : Math.min(lim, p.v[this.s | 0] + 0.5, p.v[((this.s - H * 0.6 + p.len) | 0) % p.len] + 1)));
      const ds = p.ahead(this.s, this.next.s),
        call = this.req === 'wave' ? this.toCaller(G) : 0,
        // stands already, close to whoever waved: they are on the road in front, or a car is
        near = this.rest > 1.5 && call - H < (this.rest > 6 && !this.red ? 30 : 10);
      if (this.dwell > 0) {
        lim = 0;
        if (this.hold > 0 && this.dwell < 2.2 && G.atDoor?.(this)) this.hold -= dt;
        else this.dwell -= dt;
        if (this.dwell > 1.3) this.doorT = 1;
        else this.doorT = 0;
        if (this.dwell <= 0) {
          if (!this.extra) {
            this.last = this.next;
            this.pickNext(6);
          }
          this.extra = this.waved = false;
          G.depart?.(this);
        }
      } else if (this.req === 'wave' && (near || Math.abs(ds - call) > BESIDE)) {
        lim = Math.min(lim, brake(Math.max(0, call - 0.2)));
        if (this.v < 0.12 && (call < 0.8 || near)) this.letIn(G);
      } else if (this.req === 'ask' && (ds > 14 || this.v < 0.1)) {
        const wait = p.gates.some((g) => p.ahead(g.s, this.s + H) < 34 || p.ahead(this.s + H, g.s) < 1);
        lim = Math.min(lim, brake(wait ? 99 : 0));
        if (!wait && this.v < 0.12) this.letIn(G);
      } else if (ds < 60) {
        lim = Math.min(lim, brake(Math.max(0, ds - 0.25)));
        if (ds < 0.5 || ds > p.len - 1.5) {
          this.v = 0;
          this.dwell = 9.5;
          this.hold = 9;
          this.waved = this.req === 'wave';
          this.req = null;
          const n = this.next,
            off = Math.min(this.pax, (rnd() * 4) | 0),
            on = Math.min(n.wait, MAXPAX - this.pax + off);
          this.pax += on - off;
          n.wait += ((rnd() * 4) | 0) - on;
          n.wait = Math.max(0, n.wait);
          setTimeout(() => this.showPax(), 1500);
          G.arrive?.(this, n);
        }
      }
      this.red = false;
      for (const g of p.gates) {
        const d = p.ahead(this.s + H, g.s);
        if (d < 45 && !signalGreen(G.time, g.ns) && brake(d) > this.v * 0.75) {
          lim = Math.min(lim, brake(Math.max(0, d - 0.8)));
          this.red = true;
        }
      }
      for (const o of fleet)
        if (o !== this && o.path === p && !o.free) {
          const d = p.ahead(this.s, o.s) - o.S.L / 2 - H;
          if (d < 45 && d > -H) lim = Math.min(lim, brake(Math.max(0, d - 3)));
        }
      const chk = (x, z, r, far = 16) => {
        const [a, b] = this.toLocal(x, z);
        if (Math.abs(a) < this.S.hw + 0.25 + r && b > H - 0.5 && b < H + far) {
          lim = Math.min(lim, brake(Math.max(0, b - H - 1.6 - r)));
          return b - H < 9;
        }
      };
      if (!G.ride && chk(G.p.x, G.p.z, 0.3)) {
        if (G.time - (this.bell || 0) > 3) {
          this.bell = G.time;
          G.sound?.(this.kind === 'tram' ? 'bell' : 'horn', this);
        }
        // shut doors and no way on: somebody who stays in front is asked to go, then walked aside
        this.stuck = this.v < 0.3 && this.dwell <= 0 ? this.stuck + dt : 0;
        if (this.stuck > 12) G.aside?.(this, dt);
      } else this.stuck = 0;
      for (const o of fleet) {
        if (o === this || Math.abs(o.x - this.x) + Math.abs(o.z - this.z) > 60) continue;
        if (o.free) chk(o.x, o.z, 2.6);
        else if (o.path !== p && Math.cos(o.yaw - this.yaw) > 0.7) {
          o.local(0, -o.S.L / 2, _a);
          chk(_a.x, _a.z, 0.8, o.kind === 'tram' && this.kind === 'tram' ? 45 : 16);
        }
      }
      for (const o of cars)
        if (Math.abs(o.x - this.x) + Math.abs(o.z - this.z) < 45 && Math.cos(o.yaw - this.yaw) > 0.6)
          chk(o.x, o.z, 1.2);
      for (const w of crossing) if (G.time - w.t < 0.3 && Math.abs(w.x - this.x) < 40) chk(w.x, w.z, 0.3);
      if (this.door > 0.02) lim = 0;
      this.v = this.v < lim ? Math.min(lim, this.v + this.S.acc * dt) : Math.max(lim, this.v - 3.2 * dt);
      this.s = (this.s + this.v * dt) % p.len;
      this.rest = this.v < 0.12 ? this.rest + dt : 0;
    }
    this.door += clamp(this.doorT - this.door, -dt * 1.3, dt * 1.3);
    this.place(dt);
  }
  drive(dt, G) {
    const c = G.input,
      H = this.S.L / 2;
    if (c.gas && this.door < 0.05) this.v += this.S.acc * 1.25 * dt * (c.rev ? -1 : 1);
    if (c.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 3.4 * dt);
    if (!c.gas) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), 0.22 * dt);
    this.v = clamp(this.v, this.free ? -3 : 0, this.S.vmax * 1.25);
    if (!this.free) {
      const q = this.path.v[((this.s + 2) | 0) % this.path.len];
      if (this.v > q * 1.5) {
        this.v = q * 1.5;
      }
      for (const o of fleet)
        if (o !== this && o.path === this.path && !o.free) {
          const d = this.path.ahead(this.s, o.s) - o.S.L / 2 - H;
          if (d < 1.2 && d > -H) this.v = 0;
        }
      this.s = (this.s + this.v * dt) % this.path.len;
    } else {
      this.steer = lerp(this.steer || 0, c.steer, Math.min(1, dt * 4));
      const x0 = this.x,
        z0 = this.z,
        y0 = this.yaw,
        wb = 5.8,
        st = this.steer * lerp(0.62, 0.22, clamp(Math.abs(this.v) / 13, 0, 1));
      this.yaw -= ((this.v * Math.tan(st)) / wb) * dt;
      this.x += Math.sin(this.yaw) * this.v * dt;
      this.z += Math.cos(this.yaw) * this.v * dt;
      let bad = false;
      for (const q of [-H + 1.3, 0, H - 1.3]) {
        const p = this.local(0, q);
        if (pushOut(p, 1.25) || hold(p, map) || on('water', p.x, p.z)) bad = true;
      }
      if (bad) {
        this.x = x0;
        this.z = z0;
        this.yaw = y0;
        if (Math.abs(this.v) > 2) G.sound?.('thud', this);
        this.v *= -0.2;
      }
    }
  }
  takeOver() {
    this.driver = 'player';
    this.dwell = 0;
    this.doorT = 0;
    this.req = null;
    this.extra = this.waved = false;
    if (this.kind === 'bus') {
      this.free = true;
      this.steer = 0;
    }
    this.showPax(); // the driver gets up
  }
  release() {
    this.driver = null;
    if (this.free) {
      this.free = false;
      this.from = { x: this.x, z: this.z, yaw: this.yaw };
      this.blend = 1;
      this.s = this.path.nearest(this.x, this.z);
    }
    this.v = Math.max(0, this.v);
    this.doorT = 0;
    this.pickNext(3);
    this.showPax();
  }
}
const beamGeo = new THREE.PlaneGeometry(7, 14).rotateX(-Math.PI / 2).rotateY(Math.PI);

/* ---------- cars ---------- */
let carGeo, carGeo2; // the second model stands beside the first in earlier years
function buildCars(world, n) {
  carGeo = YEAR < 2010 ? carThen(VMat) : carNow(VMat);
  carGeo2 = YEAR < 1997 ? carThen(VMat, true) : carNow(VMat, YEAR >= 2010);
  paintWhite(VMat.car);
  carsOn(world, carGeo, VMat.car, n, carGeo2);
}
const updateCars = (dt, G) => moveCars(dt, G, fleet, signalGreen);

export {
  LINES,
  RATE,
  linePoles,
  paths,
  stops,
  buildPaths,
  buildLineside,
  BESIDE,
  arrivals,
  callsAt,
  comingIn,
  departures,
  waitText,
  VMat,
  fleet,
  signalGreen,
  Vehicle,
  carGeo,
  carGeo2,
  cars,
  carMesh,
  buildCars,
  updateCars,
};
