/* Almaty Lines - the real footpaths, park alleys and crossings (public/data/walk.json, made by tools/osm/walk.py).
   They arrive a little after the game starts; until then people keep to the pavements beside the streets. */
import { map } from '../map.js';

const CELL = 64;
let nodes = null,
  grid;
export async function loadPaths() {
  const r = await fetch('data/walk.json');
  if (!r.ok) throw new Error(`The footpaths did not load (${r.status})`);
  const d = await r.json();
  grid = new Map();
  const N = d.nodes.map(([x, z]) => ({ x: x / 10, z: z / 10, out: [] }));
  for (const [a, b, w, share, road, ...q] of d.edges) {
    let [x, z] = d.nodes[a],
      len = 0;
    const p = [x / 10, z / 10];
    for (let i = 0; i < q.length; i += 2) p.push((x += q[i]) / 10, (z += q[i + 1]) / 10);
    p.push(N[b].x, N[b].z);
    for (let i = 0; i + 3 < p.length; i += 2) len += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
    const foot = { p, w: w / 10, share, road, a: N[a], b: N[b], len },
      o = { foot };
    N[a].out.push(o);
    if (a !== b) N[b].out.push(o);
    const seen = new Set();
    for (let i = 0; i + 1 < p.length; i += 2) seen.add(Math.floor(p[i] / CELL) + ',' + Math.floor(p[i + 1] / CELL));
    for (const k of seen) (grid.get(k) || grid.set(k, []).get(k)).push(o);
  }
  nodes = N;
}
/* paths with a corner within about r metres; before the file is here, the named pedestrian streets */
export function pathsNear(x, z, r) {
  const out = new Set();
  if (!nodes)
    return map.roads
      .filter((s) => s.k === 'pedestrian')
      .map((s) => (s.item ||= { foot: Object.assign(s, { share: 5, road: -1, len: 50 }) }));
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++)
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++)
      for (const o of grid.get(i + ',' + j) || []) out.add(o);
  return [...out];
}
