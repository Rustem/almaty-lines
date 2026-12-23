/* Almaty Lines - the real city, streamed around the player in 256 m chunks.
   Near chunks get painted facades, kerbs, trees and collision; far ones are a single coloured mesh each. */
import * as THREE from 'three';
import { H, KERB, map } from './map.js';
import { col } from './city.js';
import { farOut, skins } from './landmarks/index.js';
import { covered, streetscape } from './streetscape.js';
import { house, squareOf } from './facades.js';
import { buildingsThen } from './era.js';
import { W } from './world.js';

const SURF = {
  // material, colour, height above the carriageway, colour from afar
  road: ['asph', '#fff', 0, '#6f7378'],
  water: ['water', '#cfe3ea', 0.03, '#6f9fb8'],
  service: ['asph', '#d9d6d0', KERB, '#8d8f8f'],
  plaza: ['pave', '#fff', KERB, '#c9bba6'],
  path: ['pave', '#f4efe6', KERB, '#bfb5a4'],
  walk: ['pave', '#f2ece2', KERB, '#c3b9a8'], // pavements put there by rule, see tools/osm/streetscape.py
  worn: ['asph', '#c9c3b8', KERB, '#a29f98'],
  aryk: [null, null, KERB, '#7d8a68'], // holes near by: streetscape.js builds the channels
  river: [null, null, KERB, '#8b9694'],
  pitch: ['yard', '#d8c4a4', KERB, '#b9a27f'],
  grass: ['grass', '#fff', KERB, '#7f9a55'],
  yard: ['yard', '#fff', KERB, '#a8a395'],
};
const HC = 16;
export const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};

class Mesher {
  constructor() {
    this.m = new Map();
  }
  buf(mat) {
    let b = this.m.get(mat);
    if (!b) this.m.set(mat, (b = { p: [], n: [], u: [], c: [], g: [], i: [], s: [], k: 0 }));
    return b;
  }
  v(b, x, y, z, nx, ny, nz, u, v, c, g, sty) {
    b.p.push(x, y, z);
    b.n.push(nx, ny, nz);
    b.u.push(u, v);
    b.c.push(c[0], c[1], c[2]);
    b.g.push(g);
    if (sty) b.s.push(sty[0], sty[1], sty[2], sty[3]);
    return b.k++;
  }
  build(mats, parent, near) {
    const out = [];
    for (const [k, b] of this.m) {
      const g = new THREE.BufferGeometry(),
        A = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
      A('position', b.p, 3);
      A('normal', b.n, 3);
      A('color', b.c, 3);
      if (b.s.length) A('sty', b.s, 4);
      if (near || b.s.length) {
        A('uv', b.u, 2);
        A('gy', b.g, 1); // ground height, so dirt and stains start at the foot of the wall
      }
      g.setIndex(b.i);
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats[k]);
      m.castShadow = near && !mats[k].userData.noCast;
      m.receiveShadow = near;
      m.matrixAutoUpdate = false;
      parent.add(m);
      out.push(m);
    }
    return out;
  }
}

/* what is left of a triangle outside the wells of the metro entrances: a list of convex [x, z] polygons */
function carve(tri, wells) {
  let left = [tri];
  for (const { hole } of wells) {
    const next = [];
    for (const whole of left) {
      const keep = [];
      let p = whole;
      for (let e = 0; e < 4 && p.length > 2; e++) {
        const [ax, az] = hole[e],
          [bx, bz] = hole[(e + 1) % 4],
          side = (q) => (bx - ax) * (q[1] - az) - (bz - az) * (q[0] - ax),
          s = Math.sign(side(hole[(e + 2) % 4])),
          inn = [],
          out = [];
        p.forEach((a, i) => {
          const b = p[(i + 1) % p.length],
            u = side(a) * s,
            v = side(b) * s;
          (u > 0 ? inn : out).push(a);
          if (u * v < 0) {
            const t = u / (u - v),
              c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
            inn.push(c);
            out.push(c);
          }
        });
        if (out.length > 2) keep.push(out);
        p = inn;
      }
      p.length > 2 ? next.push(...keep) : next.push(whole);
    }
    left = next;
  }
  return left;
}
function ground(d, ox, oz, near, out) {
  const S = map.chunk,
    wells = near
      ? W.wells.filter((w) =>
          w.hole?.some(([x, z]) => x > ox - 30 && x < ox + S + 30 && z > oz - 30 && z < oz + S + 30),
        )
      : [];
  for (const n in d.ground) {
    const [mat, color, up, farC] = SURF[n];
    if (near && !mat) continue;
    const f = d.ground[n],
      b = out.buf(near ? mat : 'far'),
      c = col(near ? color : farC);
    for (let i = 0; i < f.length; i += 6) {
      const id = [];
      if (wells.length) {
        const t = [0, 2, 4].map((k) => [ox + f[i + k] / 10, oz + f[i + k + 1] / 10]),
          hit = wells.filter(
            (w) =>
              Math.max(...t.map((q) => q[0])) > w.x - w.R &&
              Math.min(...t.map((q) => q[0])) < w.x + w.R &&
              Math.max(...t.map((q) => q[1])) > w.z - w.R &&
              Math.min(...t.map((q) => q[1])) < w.z + w.R,
          );
        if (hit.length) {
          for (const p of carve(t, hit)) {
            const v = p.map(([x, z]) => {
                const h = H(x, z);
                return out.v(b, x, h + up, z, 0, 1, 0, x / 4, z / 4, c, h);
              }),
              turn = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);
            for (let k = 1; k + 1 < v.length; k++)
              turn < 0 ? b.i.push(v[0], v[k], v[k + 1]) : b.i.push(v[0], v[k + 1], v[k]);
          }
          continue;
        }
      }
      for (let k = 0; k < 6; k += 2) {
        const x = ox + f[i + k] / 10,
          z = oz + f[i + k + 1] / 10,
          h = H(x, z);
        id.push(out.v(b, x, h + up, z, 0, 1, 0, x / 4, z / 4, c, h));
      }
      // face up whichever way the triangle was wound
      const w = (f[i + 2] - f[i]) * (f[i + 5] - f[i + 1]) - (f[i + 3] - f[i + 1]) * (f[i + 4] - f[i]);
      w < 0 ? b.i.push(id[0], id[1], id[2]) : b.i.push(id[0], id[2], id[1]);
    }
  }
  if (!near) return;
  const b = out.buf('conc'),
    c = col('#d8d4ca');
  for (const list of [d.kerb, d.bank])
    for (const line of list) {
      const q = overGround(line, ox, oz, wells.length > 0);
      for (let i = 0; i + 3 < q.length; i += 2) {
        const x0 = ox + q[i] / 10,
          z0 = oz + q[i + 1] / 10,
          x1 = ox + q[i + 2] / 10,
          z1 = oz + q[i + 3] / 10,
          l = Math.hypot(x1 - x0, z1 - z0) || 1,
          nx = (z1 - z0) / l,
          nz = (x0 - x1) / l,
          h0 = H(x0, z0),
          h1 = H(x1, z1);
        if (wells.length && W.wellAt((x0 + x1) / 2, (z0 + z1) / 2) !== null) continue;
        // a kerbstone: two faces and a top, a little proud of the pavement
        const S = 0.08,
          T = KERB + 0.015,
          V = (k, s, y, X, Y, Z, u) =>
            out.v(b, (k ? x1 : x0) + nx * s, (k ? h1 : h0) + y, (k ? z1 : z0) + nz * s, X, Y, Z, u, y, c, k ? h1 : h0);
        for (const s of [1, -1]) {
          const o = V(0, S * s, -0.05, nx * s, 0, nz * s, 0);
          V(1, S * s, -0.05, nx * s, 0, nz * s, l / 4);
          V(1, S * s, T, nx * s, 0, nz * s, l / 4);
          V(0, S * s, T, nx * s, 0, nz * s, 0);
          // wound to look away from the stone: the face on the road side is what one sees
          s < 0 ? b.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : b.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
        }
        const o = V(0, S, T, 0, 1, 0, 0);
        V(1, S, T, 0, 1, 0, l / 4);
        V(1, -S, T, 0, 1, 0, l / 4);
        V(0, -S, T, 0, 1, 0, 0);
        b.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
      }
    }
}

/* A kerb line (decimetres, from the corner of its square) with a corner added wherever the ground bends more than 2 cm away
   from the straight stone, or every 3 m where the stairs of the metro may cut it: most of the city needs none. */
function overGround(q, ox, oz, fine) {
  const r = [q[0], q[1]],
    h = (x, z) => H(ox + x / 10, oz + z / 10),
    go = (x0, z0, h0, x1, z1, h1) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        off = (t) => Math.abs(h(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) - h0 - (h1 - h0) * t);
      if (l > 20 && ((fine && l > 30) || off(0.5) > 0.02 || off(0.25) > 0.02 || off(0.75) > 0.02)) {
        const x = (x0 + x1) / 2,
          z = (z0 + z1) / 2,
          y = h(x, z);
        go(x0, z0, h0, x, z, y);
        go(x, z, y, x1, z1, h1);
      } else r.push(x1, z1);
    };
  for (let i = 0; i + 3 < q.length; i += 2)
    go(q[i], q[i + 1], h(q[i], q[i + 1]), q[i + 2], q[i + 3], h(q[i + 2], q[i + 3]));
  return r;
}

/* a projecting cornice with teeth along one wall */
function ledge(out, a, e, nx, nz, l, top, gy, skin) {
  const b = out.buf('plain'),
    ux = (e[0] - a[0]) / l,
    uz = (e[1] - a[1]) / l,
    P = (s, d, y) => [a[0] + ux * s + nx * d, y, a[1] + uz * s + nz * d];
  const face = (p, n, c) => {
    const o = b.k,
      u = p[1].map((v, i) => v - p[0][i]),
      w = p[2].map((v, i) => v - p[0][i]);
    for (const q of p) out.v(b, ...q, ...n, 0, 0, c, gy);
    // wind each face to look along n, whichever way the wall runs
    const d =
      (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
    d > 0 ? b.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : b.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
  };
  const bar = (s0, s1, d, y0, y1, color) => {
    const c = col(color);
    face([P(s0, d, y0), P(s1, d, y0), P(s1, d, y1), P(s0, d, y1)], [nx, 0, nz], c);
    face([P(s0, 0, y1), P(s1, 0, y1), P(s1, d, y1), P(s0, d, y1)], [0, 1, 0], c);
    face([P(s0, 0, y0), P(s1, 0, y0), P(s1, d, y0), P(s0, d, y0)], [0, -1, 0], c);
    face([P(s0, 0, y0), P(s0, d, y0), P(s0, d, y1), P(s0, 0, y1)], [-ux, 0, -uz], c);
    face([P(s1, 0, y0), P(s1, d, y0), P(s1, d, y1), P(s1, 0, y1)], [ux, 0, uz], c);
  };
  bar(-0.3, l + 0.3, 0.3, top - 1.7, top - 1.35, skin.teeth);
  for (let s = 0.4; s < l; s += 1) bar(s, s + 0.45, 0.7, top - 1.1, top - 0.6, skin.teeth);
  bar(-0.9, l + 0.9, 0.95, top - 0.6, top + 0.1, skin.cornice);
}
/* a footprint in a landmark's dress; ordinary ones are drawn by house() in facades.js */
function building(q, ox, oz, near, out, solids, fine) {
  const skin = q.was ? undefined : skins.get(q.id); // a landmark's own dress; null: modelled by hand
  if (skin === null && (near || farOut.has(q.id))) return;
  if (!skin) return house(q, ox, oz, near, out, solids, fine, hash);
  const rings = [q.p, ...(q.o || [])].map((r) => {
    const a = [];
    for (let i = 0; i < r.length; i += 2) a.push([ox + r[i] / 10, oz + r[i + 1] / 10]);
    return a;
  });
  let lo = 1e9,
    sum = 0;
  for (const p of rings[0]) {
    const h = H(p[0], p[1]);
    lo = Math.min(lo, h);
    sum += h;
  }
  const mid = sum / rings[0].length,
    base = q.b ? mid + q.b : lo - 0.4,
    tall = (near && skin.h) || q.h,
    top = mid + tall,
    { bay, tile } = skin,
    wall = out.buf(near ? skin.mat : 'far'),
    wc = col(near ? skin.color : skin.far);
  rings.forEach((r, ri) => {
    for (let i = 0; i < r.length; i++) {
      const a = r[i],
        e = r[(i + 1) % r.length],
        l = Math.hypot(e[0] - a[0], e[1] - a[1]);
      if (l < 0.05) continue;
      const s = ri ? -1 : 1, // courtyards face inwards
        nx = ((e[1] - a[1]) / l) * s,
        nz = ((a[0] - e[0]) / l) * s,
        u = l < 2 ? l / bay / 4 : Math.max(1, Math.round(l / bay)) / 4,
        v0 = (base - mid) / tile,
        v1 = tall / tile,
        shade = near ? 1 : 0.82 + 0.18 * Math.abs(nz),
        c = shade === 1 ? wc : wc.map((v) => v * shade);
      const o = out.v(wall, a[0], base, a[1], nx, 0, nz, 0, v0, c, mid);
      out.v(wall, e[0], base, e[1], nx, 0, nz, u, v0, c, mid);
      out.v(wall, e[0], top, e[1], nx, 0, nz, u, v1, c, mid);
      out.v(wall, a[0], top, a[1], nx, 0, nz, 0, v1, c, mid);
      ri ? wall.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : wall.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
      if (solids && !(q.b > 2.2)) solids.push([a[0], a[1], e[0], e[1], nx, nz]);
      if (near && skin.cornice && !ri) ledge(out, a, e, nx, nz, l, top, mid, skin);
    }
  });
  const V = rings.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1]))),
    rb = out.buf(near ? 'plain' : 'far'),
    rc = col('#75716a'),
    o = rb.k;
  for (const p of rings.flat()) out.v(rb, p[0], top, p[1], 0, 1, 0, p[0] / 4, p[1] / 4, rc, mid);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
    const P = rings.flat(),
      w = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
    w < 0 ? rb.i.push(o + a, o + b, o + c) : rb.i.push(o + a, o + c, o + b);
  }
}

/* which triangles of each surface lie in each 8 m square of a chunk */
export function lookup(d) {
  const low = {};
  for (const n of ['road', 'water', 'grass', 'aryk', 'river']) {
    const f = d.ground[n] || [],
      m = (low[n] = new Map());
    for (let i = 0; i < f.length; i += 6) {
      const X = [f[i], f[i + 2], f[i + 4]],
        Z = [f[i + 1], f[i + 3], f[i + 5]];
      for (let a = Math.floor(Math.min(...X) / 80); a <= Math.floor(Math.max(...X) / 80); a++)
        for (let b = Math.floor(Math.min(...Z) / 80); b <= Math.floor(Math.max(...Z) / 80); b++) {
          const k = a * 100 + b;
          (m.get(k) || m.set(k, []).get(k)).push(i);
        }
    }
  }
  return low;
}
/* c: { x, z, d, low } */
export function onSurface(c, n, x, z) {
  const f = c.d.ground[n],
    px = (x - c.x) * 10,
    pz = (z - c.z) * 10;
  for (const i of c.low[n].get(Math.floor(px / 80) * 100 + Math.floor(pz / 80)) || []) {
    const s = (a, b) => (f[i + b] - f[i + a]) * (pz - f[i + a + 1]) - (f[i + b + 1] - f[i + a + 1]) * (px - f[i + a]),
      p = s(0, 2),
      q = s(2, 4),
      r = s(4, 0);
    if ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)) return true;
  }
  return false;
}

/* ---------- streaming ---------- */
export class City {
  /* o: { mats, parent, near, far, replaced:Set of building ids drawn by hand, stops, plant(chunk, group, near),
     unplant(chunk, near) } */
  constructor(o) {
    Object.assign(this, o);
    this.c = new Map();
    this.jobs = 0;
    this.onload = [];
    this.walls = new Map(); // by 16 m cell: a list for each chunk with walls there, also where a house crosses into the next chunk
  }
  key(x, z) {
    return Math.floor(x / map.chunk) + '_' + Math.floor(z / map.chunk);
  }
  at(x, z) {
    return this.c.get(this.key(x, z));
  }
  dist(c, x, z) {
    const S = map.chunk;
    return Math.hypot(Math.max(c.x - x, 0, x - c.x - S), Math.max(c.z - z, 0, z - c.z - S));
  }
  /* call often: asks for what is missing, builds at most `n` meshes, drops what is far behind */
  update(x, z, n = 1, far = this.far) {
    const S = map.chunk,
      R = Math.ceil(far / S),
      a = Math.floor(x / S),
      b = Math.floor(z / S),
      want = [];
    for (let i = Math.max(map.i0, a - R); i <= Math.min(map.i1 - 1, a + R); i++)
      for (let j = Math.max(map.j0, b - R); j <= Math.min(map.j1 - 1, b + R); j++) {
        const k = i + '_' + j;
        let c = this.c.get(k);
        if (!c) this.c.set(k, (c = { k, i, j, x: i * S, z: j * S, d: null }));
        c.dist = this.dist(c, x, z);
        if (c.dist <= far) want.push(c);
      }
    want.sort((p, q) => p.dist - q.dist);
    let left = n;
    this.pending = 0;
    for (const c of want) {
      if (!c.d) {
        this.pending++;
        if (!c.asked && this.jobs < 6) this.load(c);
        continue;
      }
      const near = c.dist < this.near;
      if (near && !c.nearG) {
        this.pending++;
        if (left-- > 0) this.make(c, true);
      } else if (!near && !c.farG) {
        this.pending++;
        if (left-- > 0) this.make(c, false);
      }
      const showNear = c.nearG && c.dist < this.near + 40;
      if (c.nearG) c.nearG.visible = showNear;
      if (c.farG) c.farG.visible = !showNear;
    }
    for (const c of this.c.values()) {
      const d = this.dist(c, x, z);
      if (c.nearG && d > this.near + 120) this.drop(c, 'nearG');
      if (d > far + 150) {
        if (c.farG) this.drop(c, 'farG');
        if (c.d && d > far + 600) this.c.delete(c.k);
      }
    }
  }
  async load(c) {
    c.asked = true;
    this.jobs++;
    try {
      const r = await fetch(`data/c/${c.k}.json`);
      if (!r.ok) throw new Error(r.status);
      c.d = await r.json();
      buildingsThen(c.d);
      c.d.buildings = c.d.buildings.filter(
        (q) => !this.replaced.has(q.id) && !this.clear?.(c.x + q.p[0] / 10, c.z + q.p[1] / 10),
      );
    } catch (e) {
      setTimeout(() => (c.asked = false), 3000); // offline or a hiccup: try again
    }
    this.jobs--;
  }
  make(c, near) {
    const g = new THREE.Group(),
      out = new Mesher(),
      solids = near ? [] : null;
    ground(c.d, c.x, c.z, near, out);
    const fine = [0, 1, 2, 3].map(() => new Mesher());
    for (const q of c.d.buildings) building(q, c.x, c.z, near, out, solids, fine[squareOf(q)]);
    if (near) c.covers = streetscape(c, out, solids, this.stops || [], hash);
    out.build(this.mats, g, near);
    // balconies, signs and the like, in four squares that show only close by
    const cull = (g.userData.cull = []);
    for (const f of fine)
      for (const m of f.build(this.mats, g, near)) {
        const { center: o, radius: r } = m.geometry.boundingSphere;
        cull.push({ m, n: -999, f: this.fine || 90, x: o.x, z: o.z, r: r * 0.8 });
      }
    if (near) {
      c.solid = new Map();
      for (const s of solids)
        for (let i = Math.floor(Math.min(s[0], s[2]) / HC); i <= Math.floor(Math.max(s[0], s[2]) / HC); i++)
          for (let j = Math.floor(Math.min(s[1], s[3]) / HC); j <= Math.floor(Math.max(s[1], s[3]) / HC); j++) {
            const k = i + ',' + j;
            (c.solid.get(k) || c.solid.set(k, []).get(k)).push(s);
          }
      for (const [k, l] of c.solid) (this.walls.get(k) || this.walls.set(k, new Set()).get(k)).add(l);
      c.low = lookup(c.d);
      for (const f of this.onload) f(c, g);
    }
    this.plant?.(c, g, near);
    this.parent.add(g);
    c[near ? 'nearG' : 'farG'] = g;
  }
  drop(c, k) {
    this.parent.remove(c[k]);
    c[k].traverse((m) => {
      if (m.isInstancedMesh) m.dispose();
      else if (m.isMesh || m.isPoints) m.geometry.dispose();
    });
    c[k] = null;
    this.unplant?.(c, k === 'nearG');
    if (k !== 'nearG') return;
    for (const [q, l] of c.solid) {
      const w = this.walls.get(q);
      w.delete(l);
      if (!w.size) this.walls.delete(q);
    }
    c.solid = c.low = null;
  }
  /* is the point on this kind of surface ('road', 'water', 'grass', 'aryk', 'river')? */
  on(n, x, z) {
    const c = this.at(x, z);
    return !!c?.low && onSurface(c, n, x, z);
  }
  /* height of the walking surface above the terrain */
  groundAt(x, z) {
    if (this.on('road', x, z)) return 0;
    if (this.on('water', x, z)) return 0.03;
    if (this.on('river', x, z)) return -2;
    const c = this.at(x, z),
      up = c?.covers ? covered(c.covers, x, z) : -1;
    if (up >= 0) return KERB + up;
    return this.on('aryk', x, z) ? KERB - 0.3 : KERB; // step into an aryk and you stand in it
  }
  /* keep a circle outside the walls; true if it touched one */
  pushOut(p, r) {
    let hit = false;
    const a = Math.floor(p.x / HC),
      b = Math.floor(p.z / HC);
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        for (const l of this.walls.get(i + ',' + j) || [])
          for (const s of l) {
            const ex = s[2] - s[0],
              ez = s[3] - s[1],
              l = ex * ex + ez * ez,
              t = Math.max(0, Math.min(1, ((p.x - s[0]) * ex + (p.z - s[1]) * ez) / l)),
              dx = p.x - s[0] - ex * t,
              dz = p.z - s[1] - ez * t,
              d = Math.hypot(dx, dz);
            if (d >= r) continue;
            hit = true;
            const side = dx * s[4] + dz * s[5];
            if ((side < 0 && !s[6]) || d < 1e-5) {
              // just crossed the wall: put it back on the outside
              p.x += s[4] * (r - side);
              p.z += s[5] * (r - side);
            } else {
              p.x += (dx / d) * (r - d);
              p.z += (dz / d) * (r - d);
            }
          }
      }
    return hit;
  }
}
