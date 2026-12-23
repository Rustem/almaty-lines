/* Almaty Lines - the city past the edge of the map. ESTIMATED, every block of it: houses, gardens and a few taller blocks,
   placed on the real slope so that the mapped part does not end in an empty field. Nobody can walk here.
   Each 640 m tile is one mesh and one set of trees, shown only when somebody stands near that edge. */
import * as THREE from 'three';
import { H, map } from './map.js';
import { hash } from './chunks.js';
import { hill } from './range.js';

const TILE = 640,
  DEEP = 1920, // how far out the houses go
  CELL = 40;
const WALLS = ['#c9bda6', '#e2dccd', '#b8a78f', '#a4735a', '#a9bcc0', '#cdb27c'].map((c) => new THREE.Color(c)),
  ROOFS = ['#7a4a3a', '#6d5548', '#5f6668', '#7b5a4a', '#4f6470', '#81786c'].map((c) => new THREE.Color(c)),
  FENCE = ['#6b5a48', '#5c6b62', '#8a8478', '#7a4f3c', '#59646c'].map((c) => new THREE.Color(c)),
  FLAT = new THREE.Color('#77736b'),
  ROAD = new THREE.Color('#6b6d70'),
  PAVE = new THREE.Color('#b3aa9b');

/* heights of the land just outside, read off the mountain mesh, so that houses stand on what is drawn */
function heights(geo) {
  const x0 = map.x0 - DEEP - CELL,
    z0 = map.z0 - DEEP - CELL,
    nx = Math.ceil((map.x1 - map.x0 + 2 * DEEP) / CELL) + 3,
    nz = Math.ceil((map.z1 - map.z0 + 2 * DEEP) / CELL) + 3,
    h = new Float32Array(nx * nz).fill(NaN),
    p = geo.attributes.position.array,
    ix = geo.index.array;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3],
      ax = (p[a] - x0) / CELL,
      az = (p[a + 2] - z0) / CELL,
      bx = (p[b] - x0) / CELL - ax,
      bz = (p[b + 2] - z0) / CELL - az,
      cx = (p[c] - x0) / CELL - ax,
      cz = (p[c + 2] - z0) / CELL - az,
      D = bx * cz - cx * bz;
    if (!D) continue;
    const i0 = Math.max(0, Math.ceil(ax + Math.min(0, bx, cx))),
      i1 = Math.min(nx - 1, Math.floor(ax + Math.max(0, bx, cx))),
      j0 = Math.max(0, Math.ceil(az + Math.min(0, bz, cz))),
      j1 = Math.min(nz - 1, Math.floor(az + Math.max(0, bz, cz)));
    for (let j = j0; j <= j1; j++)
      for (let k = i0; k <= i1; k++) {
        const u = ((k - ax) * cz - (j - az) * cx) / D,
          v = ((j - az) * bx - (k - ax) * bz) / D;
        if (u > -1e-4 && v > -1e-4 && u + v < 1.0001)
          h[j * nx + k] = p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v;
      }
  }
  // under the city the land steps down out of sight: use the city's own ground there
  for (let j = 0; j < nz; j++)
    for (let k = 0; k < nx; k++) {
      const x = x0 + k * CELL,
        z = z0 + j * CELL;
      if (x > map.x0 && x < map.x1 && z > map.z0 && z < map.z1) h[j * nx + k] = H(x, z);
    }
  return (x, z) => {
    const u = (x - x0) / CELL,
      v = (z - z0) / CELL,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j,
      k = j * nx + i;
    return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + nx] * (1 - a) + h[k + nx + 1] * a) * b;
  };
}

const outOf = (x, z) => Math.max(map.x0 - x, x - map.x1, map.z0 - z, z - map.z1);
/* Streets that leave the map, cut into pieces of 40 m at most: [ax, az, bx, bz, half width]. As far as the map has their
   line it is the real one; from its last point they run straight on (ESTIMATED), avenues to the end of the houses. */
function streets() {
  const out = [],
    ends = new Map(),
    key = (x, z) => Math.round(x) + ',' + Math.round(z);
  const line = (ax, az, bx, bz, w) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 40)),
      P = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
    for (let i = 0; i < n; i++) {
      let a = i / n,
        b = (i + 1) / n;
      const p = outOf(...P(a)),
        q = outOf(...P(b));
      if ((p <= 0 && q <= 0) || Math.max(p, q) > DEEP - 80) continue;
      // cut at the edge of the map
      if (p < 0) a += ((b - a) * -p) / (q - p);
      else if (q < 0) b -= ((b - a) * -q) / (p - q);
      out.push([...P(a), ...P(b), w / 2]);
    }
  };
  const walk = map.roads.filter((r) => r.k !== 'pedestrian');
  for (const { p } of walk)
    for (let i = 0; i < p.length; i += 2) ends.set(key(p[i], p[i + 1]), (ends.get(key(p[i], p[i + 1])) || 0) + 1);
  for (const { p, w } of walk) {
    const n = p.length;
    for (let i = 0; i + 3 < n; i += 2) line(p[i], p[i + 1], p[i + 2], p[i + 3], w);
    for (const [x, z, u, v] of [
      [p[0], p[1], p[2], p[3]],
      [p[n - 2], p[n - 1], p[n - 4], p[n - 3]],
    ]) {
      if (outOf(x, z) < 0 || ends.get(key(x, z)) > 1) continue;
      const l = Math.hypot(x - u, z - v) || 1,
        far = w > 10 ? DEEP : 800;
      line(x, z, x + ((x - u) / l) * far, z + ((z - v) / l) * far, w);
    }
  }
  return out;
}

/* trees(list) returns the drawn trees of a tile, from a list of [x, z, scale, turn, height, shade]. A tile is made the first time
   somebody comes near it. */
export function buildOutskirts(land, mat, parent, trees) {
  const Y = heights(land),
    ways = streets(),
    tiles = [];
  const make = (o) => {
    const X = o.x,
      Z = o.z;
    const g = { p: [], n: [], c: [], u: [], i: [] },
      wood = [],
      mine = ways.filter(
        ([a, b, c, d]) =>
          Math.max(a, c) > X - 40 &&
          Math.min(a, c) < X + TILE + 40 &&
          Math.max(b, d) > Z - 40 &&
          Math.min(b, d) < Z + TILE + 40,
      ),
      // metres from the nearest kerb of a street that comes out of the map
      kerb = (x, z) =>
        mine.reduce((m, [a, b, c, d, w]) => {
          const ex = c - a,
            ez = d - b,
            t = Math.min(1, Math.max(0, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1)));
          return Math.min(m, Math.hypot(x - a - ex * t, z - b - ez * t) - w);
        }, 1e9);
    // cells and floors: windows along a wall and storeys up, for the window grid of the shader; none on anything else
    const face = (pts, n, c, cells = 0, y0 = 0, y1 = 0) => {
      const o = g.p.length / 3;
      for (const [k, q] of pts.entries()) {
        g.u.push(k % 3 ? cells : 0, cells ? (k < 2 ? y0 : y1) : -1);
        g.p.push(...q);
        g.n.push(...n);
        g.c.push(c.r, c.g, c.b);
      }
      for (let k = 2; k < pts.length; k++) g.i.push(o, o + k - 1, o + k);
    };
    const block = (x, z, y, w, d, h, turn, wall, roof, pitched) => {
      const c = Math.cos(turn),
        s = Math.sin(turn),
        P = (a, b, e) => [x + a * c + b * s, y + e, z - a * s + b * c],
        N = (a, b, e) => [a * c + b * s, e, -a * s + b * c],
        [a, b] = [w / 2, d / 2],
        up = Math.round(h / 3),
        W = [Math.round(w / 3.1), (-5 / h) * up, up],
        D = [Math.round(d / 3.1), W[1], up];
      face([P(-a, b, -5), P(a, b, -5), P(a, b, h), P(-a, b, h)], N(0, 1, 0), wall, ...W);
      face([P(a, -b, -5), P(-a, -b, -5), P(-a, -b, h), P(a, -b, h)], N(0, -1, 0), wall, ...W);
      face([P(a, b, -5), P(a, -b, -5), P(a, -b, h), P(a, b, h)], N(1, 0, 0), wall, ...D);
      face([P(-a, -b, -5), P(-a, b, -5), P(-a, b, h), P(-a, -b, h)], N(-1, 0, 0), wall, ...D);
      if (!pitched) return face([P(-a, b, h), P(a, b, h), P(a, -b, h), P(-a, -b, h)], [0, 1, 0], roof);
      const r = a * 0.35,
        t = h + b * 0.62,
        [A, B, C, E] = [P(-a, b, h), P(a, b, h), P(a, -b, h), P(-a, -b, h)];
      face([A, B, P(r, 0, t), P(-r, 0, t)], N(0, 0.53, 0.85), roof);
      face([C, E, P(-r, 0, t), P(r, 0, t)], N(0, -0.53, 0.85), roof);
      face([B, C, P(r, 0, t)], N(0.6, 0, 0.8), roof);
      face([E, A, P(-r, 0, t)], N(-0.6, 0, 0.8), roof);
    };
    // the streets out of the map, with a pavement on both sides
    for (const [ax, az, bx, bz, w] of mine) {
      const mx = (ax + bx) / 2,
        mz = (az + bz) / 2;
      if (mx < X || mx >= X + TILE || mz < Z || mz >= Z + TILE) continue;
      const l = Math.hypot(bx - ax, bz - az) || 1,
        nx = -(bz - az) / l,
        nz = (bx - ax) / l,
        // starts level with the carriageway at the edge of the map and lies on the land from there on
        P = (x, z, o, up) => {
          const e = Math.max(0, outOf(x, z)),
            k = Math.max(0, 1 - e / 60),
            y = Y(x + nx * o, z + nz * o);
          return [
            x + nx * o,
            k ? Math.max(y, y * (1 - k) + H(x, z) * k) + up + 0.02 : y + up + 0.12 + e * 7e-4,
            z + nz * o,
          ];
        },
        strip = (a, b, up, c) => {
          const q = [P(ax, az, a, up), P(ax, az, b, up), P(bx, bz, b, up), P(bx, bz, a, up)];
          if (q.every((v) => Number.isFinite(v[1]))) face(q, [0, 1, 0], c);
        };
      strip(-w, w, 0, ROAD);
      strip(-w - 2.5, -w, 0.12, PAVE);
      strip(w, w + 2.5, 0.12, PAVE);
    }
    const lane = (x, z) => Math.abs(((x + 1e4) % 180) - 90) < 17 || Math.abs(((z + 1e4) % 150) - 75) < 13;
    // a fence on two sides of every plot, and towards the street
    const fence = (x, z, r) => {
      const c = FENCE[(r('v') * FENCE.length) | 0],
        side = (a, b, d, e, n) => {
          const y = Y(a, b),
            q = Y(d, e);
          if (!Number.isFinite(y + q) || Math.min(kerb(a, b), kerb(d, e), kerb((a + d) / 2, (b + e) / 2)) < 3) return;
          const F = [[a, y - 0.6, b], [d, q - 0.6, e], [d, q + 1.7, e], [a, y + 1.7, b]]; // prettier-ignore
          face(F, n, c);
          face([F[1], F[0], F[3], F[2]], [-n[0], 0, -n[2]], c);
        },
        [x0, x1, z0, z1] = [x - 17.6, x + 17.6, z - 14.6, z + 14.6];
      side(x0, z1, x1, z1, [0, 0, 1]);
      side(x1, z1, x1, z0, [1, 0, 0]);
      if (lane(x, z - 30)) side(x1, z0, x0, z0, [0, 0, -1]);
      if (lane(x - 36, z)) side(x0, z0, x0, z1, [-1, 0, 0]);
    };
    // plots along streets of the same grid as the centre, thinner the farther out
    for (let x = X + 18; x < X + TILE; x += 36)
      for (let z = Z + 15; z < Z + TILE; z += 30) {
        const out = outOf(x, z);
        if (out < 16 || out > DEEP - 60) continue;
        const k = Math.round(x) + ':' + Math.round(z),
          r = (n) => hash(n + k),
          px = x + (r('x') - 0.5) * 12,
          pz = z + (r('z') - 0.5) * 9,
          y = Y(px, pz),
          steep = Math.hypot(Y(px + 25, pz) - Y(px - 25, pz), Y(px, pz + 25) - Y(px, pz - 25)) / 50;
        if (!Number.isFinite(y + steep)) continue;
        const street = lane(x, z),
          road = kerb(px, pz),
          wild = hill(px, pz, y),
          thin = 1 - out / DEEP;
        const plant = (n, a, b, x = px + (a - 0.5) * 34, z = pz + (b - 0.5) * 26) =>
          kerb(x, z) > 2 && wood.push([x, z, 0.8 + r('s' + n) * 0.6, a * 6.28, null, r('t' + n)]);
        if (wild > 0.5 || steep > 0.2) {
          if (r('w') < 0.16 + thin * 0.2) plant(0, r('a'), r('b'));
          continue;
        }
        if (r('g') < 0.3 + thin * 0.5) plant(1, r('c'), r('d'));
        if (street) continue;
        if (out < 260) fence(x, z, r);
        if (road < 11) continue;
        const big = hash('b' + Math.floor(x / 180) + ':' + Math.floor(z / 150)); // a few quarters of taller blocks
        if (big < 0.13) {
            if (r('h') < 0.16 && steep < 0.12) {
              const long = r('l') < 0.6,
                turn = r('q') < 0.5 ? 0 : Math.PI / 2;
              block(px, pz, y, long ? 54 : 22, long ? 12 : 20, long ? 15 : 27 + 9 * Math.floor(r('f') * 2), turn, WALLS[(r('m') * 6) | 0], FLAT); // prettier-ignore
            }
          } else if (r('h') < 0.24 + thin * 0.56)
            block(px, pz, y, 10 + r('l') * 6, 8 + r('d2') * 4, r('f') < 0.3 ? 6.4 : 3.6, r('q') < 0.5 ? 0 : Math.PI / 2, WALLS[(r('m') * 6) | 0], ROOFS[(r('o') * 6) | 0], true); // prettier-ignore
      }
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
    b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3));
    b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
    b.setAttribute('wu', new THREE.Float32BufferAttribute(g.u, 2));
    b.setIndex(g.i);
    b.computeBoundingSphere();
    const m = new THREE.Mesh(b, mat);
    m.matrixAutoUpdate = false;
    for (const t of wood) t[4] = Y(t[0], t[1]);
    const real = wood.filter((t) => Number.isFinite(t[4]));
    o.m = m;
    parent.add(m);
    if (real.length) parent.add((o.wood = trees(real)));
  };
  for (let x = map.x0 - DEEP; x < map.x1 + DEEP; x += TILE)
    for (let z = map.z0 - DEEP; z < map.z1 + DEEP; z += TILE)
      if (x + TILE <= map.x0 || x >= map.x1 || z + TILE <= map.z0 || z >= map.z1)
        tiles.push({ x, z, m: null, wood: null });
  /* houses to `far` metres, trees to `green` */
  return (x, z, far, green) => {
    for (const t of tiles) {
      const d = Math.hypot(Math.max(t.x - x, 0, x - t.x - TILE), Math.max(t.z - z, 0, z - t.z - TILE));
      if (!t.m) {
        if (d >= far) continue;
        make(t);
      }
      t.m.visible = d < far;
      if (t.wood) t.wood.visible = d < green;
    }
  };
}
