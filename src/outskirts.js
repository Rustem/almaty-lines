/* Almaty Lines - the city past the edge of the map. ESTIMATED, every block of it: houses, gardens and a few taller blocks,
   placed on the real slope so that the mapped part does not end in an empty field. Nobody can walk here.
   Each 640 m tile is one mesh and one set of trees, shown only when somebody stands near that edge. */
import * as THREE from 'three';
import { map } from './map.js';
import { hash } from './chunks.js';
import { hill } from './range.js';

const TILE = 640,
  DEEP = 1920, // how far out the houses go
  CELL = 40;
const WALLS = ['#c9bda6', '#d8cdb8', '#b8a78f', '#a9836a', '#cfc6b8', '#bfb39c'].map((c) => new THREE.Color(c)),
  ROOFS = ['#7a4a3a', '#6d5548', '#5f6668', '#7b5a4a', '#4f6470', '#81786c'].map((c) => new THREE.Color(c)),
  FLAT = new THREE.Color('#77736b');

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

/* trees(list) returns the drawn trees of a tile, from a list of [x, z, scale, turn, height, shade]. A tile is made the first time
   somebody comes near it. */
export function buildOutskirts(land, mat, parent, trees) {
  const Y = heights(land),
    tiles = [];
  const make = (o) => {
    const X = o.x,
      Z = o.z;
    const g = { p: [], n: [], c: [], i: [] },
      wood = [];
    const face = (pts, n, c) => {
      const o = g.p.length / 3;
      for (const q of pts) {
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
        [a, b] = [w / 2, d / 2];
      face([P(-a, b, -5), P(a, b, -5), P(a, b, h), P(-a, b, h)], N(0, 1, 0), wall);
      face([P(a, -b, -5), P(-a, -b, -5), P(-a, -b, h), P(a, -b, h)], N(0, -1, 0), wall);
      face([P(a, b, -5), P(a, -b, -5), P(a, -b, h), P(a, b, h)], N(1, 0, 0), wall);
      face([P(-a, -b, -5), P(-a, b, -5), P(-a, b, h), P(-a, -b, h)], N(-1, 0, 0), wall);
      if (!pitched) return face([P(-a, b, h), P(a, b, h), P(a, -b, h), P(-a, -b, h)], [0, 1, 0], roof);
      const r = a * 0.35,
        t = h + b * 0.62,
        [A, B, C, D] = [P(-a, b, h), P(a, b, h), P(a, -b, h), P(-a, -b, h)];
      face([A, B, P(r, 0, t), P(-r, 0, t)], N(0, 0.53, 0.85), roof);
      face([C, D, P(-r, 0, t), P(r, 0, t)], N(0, -0.53, 0.85), roof);
      face([B, C, P(r, 0, t)], N(0.6, 0, 0.8), roof);
      face([D, A, P(-r, 0, t)], N(-0.6, 0, 0.8), roof);
    };
    // plots along streets of the same grid as the centre, thinner the farther out
    for (let x = X + 18; x < X + TILE; x += 36)
      for (let z = Z + 15; z < Z + TILE; z += 30) {
        const out = Math.max(map.x0 - x, x - map.x1, map.z0 - z, z - map.z1);
        if (out < 24 || out > DEEP - 60) continue;
        const k = Math.round(x) + ':' + Math.round(z),
          r = (n) => hash(n + k),
          px = x + (r('x') - 0.5) * 12,
          pz = z + (r('z') - 0.5) * 9,
          y = Y(px, pz),
          steep = Math.hypot(Y(px + 25, pz) - Y(px - 25, pz), Y(px, pz + 25) - Y(px, pz - 25)) / 50;
        if (!Number.isFinite(y + steep)) continue;
        const street = Math.abs(((x + 1e4) % 180) - 90) < 17 || Math.abs(((z + 1e4) % 150) - 75) < 13,
          wild = hill(px, pz, y),
          thin = 1 - out / DEEP;
        const plant = (n, a, b) =>
          wood.push([px + (a - 0.5) * 34, pz + (b - 0.5) * 26, 0.8 + r('s' + n) * 0.6, a * 6.28, null, r('t' + n)]);
        if (wild > 0.5 || steep > 0.2) {
          if (r('w') < 0.16 + thin * 0.2) plant(0, r('a'), r('b'));
          continue;
        }
        if (r('g') < 0.3 + thin * 0.5) plant(1, r('c'), r('d'));
        if (street) continue;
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
