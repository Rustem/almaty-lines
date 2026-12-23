/* Almaty Lines - the real map: ground height, streets and sights, from public/data/city.json.
   Heights in game logic are measured from the ground: 0 is the carriageway, KERB the pavement.
   Add H(x, z) only where something is drawn. */
import { clamp } from './math.js';

export const KERB = 0.14;
export const map = { ready: false, sights: [], roads: [], names: [] };
const CELL = 64; // street lookup

export async function loadMap() {
  const r = await fetch('data/city.json');
  if (!r.ok) throw new Error(`The city map did not load (${r.status})`);
  Object.assign(map, await r.json());
  map.x0 = map.i0 * map.chunk;
  map.z0 = map.j0 * map.chunk;
  map.x1 = map.i1 * map.chunk;
  map.z1 = map.j1 * map.chunk;
  map.h = Float32Array.from(map.heights, (v) => v / 10);
  map.heights = null;
  map.grid = new Map();
  for (const s of map.roads) {
    s.p = Float32Array.from(s.p, (v) => v / 10);
    for (let i = 0; i + 3 < s.p.length; i += 2) {
      const [ax, az, bx, bz] = [s.p[i], s.p[i + 1], s.p[i + 2], s.p[i + 3]];
      for (let a = Math.floor(Math.min(ax, bx) / CELL); a <= Math.floor(Math.max(ax, bx) / CELL); a++)
        for (let b = Math.floor(Math.min(az, bz) / CELL); b <= Math.floor(Math.max(az, bz) / CELL); b++) {
          const k = a + ',' + b;
          (map.grid.get(k) || map.grid.set(k, []).get(k)).push([s, i]);
        }
    }
  }
  map.ready = true;
  return map;
}

/* Ground height in metres above the origin (the KBTU portico). Flat inside each terrain triangle, exactly as the
   ground was cut by tools/osm/bake.py, so anything placed with it sits on the surface. */
export function H(x, z) {
  const u = clamp((x - map.x0) / map.cell, 0, map.nx - 1.001),
    v = clamp((z - map.z0) / map.cell, 0, map.nz - 1.001),
    i = Math.floor(u),
    j = Math.floor(v),
    a = u - i,
    b = v - j,
    k = j * map.nx + i,
    h = map.h;
  return a + b <= 1
    ? h[k] + (h[k + 1] - h[k]) * a + (h[k + map.nx] - h[k]) * b
    : h[k + map.nx + 1] + (h[k + map.nx] - h[k + map.nx + 1]) * (1 - a) + (h[k + 1] - h[k + map.nx + 1]) * (1 - b);
}

/* The nearest street within `max` metres: { road, d, x, z, dx, dz }, with the closest point and the street's direction. */
export function nearestRoad(x, z, max = 60, want = () => true) {
  let best = null,
    m = max;
  const r = Math.ceil(max / CELL),
    a = Math.floor(x / CELL),
    b = Math.floor(z / CELL);
  for (let i = a - r; i <= a + r; i++)
    for (let j = b - r; j <= b + r; j++)
      for (const [s, k] of map.grid.get(i + ',' + j) || []) {
        if (!want(s)) continue;
        const ax = s.p[k],
          az = s.p[k + 1],
          ex = s.p[k + 2] - ax,
          ez = s.p[k + 3] - az,
          l = ex * ex + ez * ez || 1,
          t = clamp(((x - ax) * ex + (z - az) * ez) / l, 0, 1),
          qx = ax + ex * t,
          qz = az + ez * t,
          d = Math.hypot(x - qx, z - qz);
        if (d < m) {
          m = d;
          const n = Math.sqrt(l);
          best = { road: s, d, x: qx, z: qz, dx: ex / n, dz: ez / n };
        }
      }
  return best;
}
const named = (s) => s.s >= 0;
/* { kk, ru, en, old } of the street you are on or beside */
export function streetName(x, z) {
  const q = nearestRoad(x, z, 90, named) || nearestRoad(x, z, 300, named); // far only on squares and in parks
  if (!q) return null;
  return nameOf(q.road.s);
}
/* "Kaldayakov Street" and "Kaldayakov" are the same place to people */
export const bare = (t) => (t || '').replace(/улица|проспект|бульвар| (Street|Avenue|Boulevard)$/gi, '').trim();
/* the same for a street by its number, `s` of a road: the sign and the city map both read this */
export function nameOf(s) {
  const [kk, ru, en, old, now] = map.names[s]; // now: today's name, when an earlier year is shown
  // tags list every former name; numbered ones ("16th Kalinina") mean nothing to a walker today
  const once = (old || '').split(';').find((n) => n && !/\d/.test(n)) || '';
  return { kk, ru, en, old: once.trim(), now };
}

/* ---------- the network: streets as a graph, signals, transit lines, metro (public/data/net.json) ---------- */
export const net = {};
export async function loadNet() {
  const r = await fetch('data/net.json');
  if (!r.ok) throw new Error(`The street network did not load (${r.status})`);
  Object.assign(net, await r.json());
  const m = (a) => a.map((v) => v / 10);
  net.nodes = net.nodes.map(([x, z, j]) => ({ x: x / 10, z: z / 10, j, out: [], w: 0 }));
  net.junctions = net.junctions.map(([x, z, r, lit]) => ({ x: x / 10, z: z / 10, r, lit }));
  net.edges.forEach((e, i) => {
    e.i = i;
    e.p = m(e.p);
    e.len = 0;
    for (let k = 0; k + 3 < e.p.length; k += 2) e.len += Math.hypot(e.p[k + 2] - e.p[k], e.p[k + 3] - e.p[k + 1]);
    const a = net.nodes[e.a],
      b = net.nodes[e.b];
    a.out.push([i, 1]);
    if (!e.one) b.out.push([i, 0]);
    a.w = Math.max(a.w, e.w);
    b.w = Math.max(b.w, e.w);
  });
  for (const l of net.lines) l.p = m(l.p);
  return net;
}
/* Kok-Tobe's summit is levelled where the park stands. The grid is coarse (64 m), so whole corners move. */
export function level(x0, z0, x1, z1, h) {
  for (let j = 0; j < map.nz; j++)
    for (let i = 0; i < map.nx; i++) {
      const x = map.x0 + i * map.cell,
        z = map.z0 + j * map.cell;
      if (x > x0 - map.cell && x < x1 + map.cell && z > z0 - map.cell && z < z1 + map.cell) map.h[j * map.nx + i] = h;
    }
}
