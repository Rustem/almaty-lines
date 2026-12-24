/* Almaty Lines - the way underground: from the ticket hall to the right edge of the platform, and from a train up to the
   exit nearest to where the player is going. A search over the floors of the station as walkUnder() of metro/index.js
   knows them, once when it is asked and again when the player strays. */
import { METRO } from '../metro/index.js';

const C = 0.3, // metres between two squares
  BODY = 0.2; // thinner than the walker, who slides along a pier: the lanes between the gates are narrow
let key = '',
  st = null, // the station that was sorted into slabs
  slabs = [];
const way = []; // [x, z, y]
const slab = (z) => Math.floor(z / 2);

function sort(b) {
  st = b;
  slabs = new Map();
  const put = (list, r, pad) => {
    for (let k = slab(r[1] - pad); k <= slab(r[3] + pad); k++) {
      if (!slabs.has(k)) slabs.set(k, { walk: [], blocks: [] });
      slabs.get(k)[list].push(r);
    }
  };
  for (const r of b.walk) put('walk', r, 0);
  for (const r of b.blocks) put('blocks', r, 1);
}
/* the floor at x, z (z from the middle of the station) near height y: sets `belt` to the speed of a moving stair */
let belt = 0;
function floor(x, z, y) {
  const s = slabs.get(slab(z));
  if (!s) return null;
  let best = null,
    m = 0.75;
  for (const r of s.walk) {
    if (x < r[0] || x > r[2] || z < r[1] || z > r[3]) continue;
    const h = r[4] + ((r[5] - r[4]) * (z - r[1])) / (r[3] - r[1] || 1),
      d = Math.abs(h - y);
    if (d < m) {
      m = d;
      best = h;
      belt = r[6] || 0;
    }
  }
  if (best === null) return null;
  for (const w of s.blocks) {
    const ux = x - Math.min(w[2], Math.max(w[0], x)),
      uz = z - Math.min(w[3], Math.max(w[1], z));
    if (ux * ux + uz * uz < BODY * BODY) return null;
  }
  return best;
}
/* the shortest way from x, z, y to the first square for which done(x, z, y) holds; into `way`, false if there is none */
function search(x0, z0, y0, done) {
  way.length = 0;
  const X = [x0],
    Z = [z0],
    Y = [y0],
    D = [0],
    from = [-1],
    seen = new Map(),
    heap = [[0, 0]],
    id = (i, j, y) => `${i},${j},${Math.round(y / 2)}`,
    push = (e) => {
      let k = heap.push(e) - 1;
      while (k && heap[(k - 1) >> 1][0] > e[0]) {
        heap[k] = heap[(k - 1) >> 1];
        k = (k - 1) >> 1;
      }
      heap[k] = e;
    },
    pop = () => {
      const t = heap[0],
        e = heap.pop();
      if (heap.length) {
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[c][0] >= e[0]) break;
          heap[k] = heap[c];
          k = c;
        }
        heap[k] = e;
      }
      return t;
    };
  while (heap.length) {
    const [d, u] = pop();
    if (d > D[u] + 1e-6) continue;
    if (done(X[u], Z[u], Y[u])) {
      for (let k = u; k >= 0; k = from[k]) way.push([X[k], Z[k], Y[k]]);
      way.reverse();
      return true;
    }
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++) {
        if (!i && !j) continue;
        const x = X[u] + i * C,
          z = Z[u] + j * C,
          y = floor(x, z, Y[u]);
        if (y === null || belt * j < 0 || (i && j && (floor(x, Z[u], Y[u]) === null || floor(X[u], z, Y[u]) === null)))
          continue;
        const e = D[u] + Math.hypot(i, j) * C * (belt ? 0.7 : 1),
          k = id(Math.round((x - x0) / C), Math.round((z - z0) / C), y),
          v = seen.get(k);
        if (v !== undefined) {
          if (e < D[v] - 1e-6) {
            D[v] = e;
            from[v] = u;
            X[v] = x;
            Z[v] = z;
            Y[v] = y;
            push([e, v]);
          }
          continue;
        }
        seen.set(k, X.length);
        push([e, X.length]);
        X.push(x);
        Z.push(z);
        Y.push(y);
        D.push(e);
        from.push(u);
      }
  }
  return false;
}
function straight(a, b) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3);
  let y = a[2];
  for (let i = 1; i <= n; i++) {
    y = floor(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, y);
    if (y === null) return false;
  }
  return true;
}

/* where to walk next, [x, z] in the metro's own metres; null when there. what: an exit of the station, or the direction
   of a train (0: either) */
const at = [0, 0],
  me = [0, 0, 0];
export function below(what, door) {
  const b = METRO.station(),
    q = METRO.q;
  if (!b) return null;
  if (st !== b) sort(b);
  const s = b.st.s,
    exit = typeof what === 'object',
    hw = b.L.hw,
    done = exit
      ? (x, z, y) => Math.abs(x - what.x) < 1.1 && (z - what.out) * what.e > -0.8 && Math.abs(y - what.y) < 0.5
      : (x, z, y) =>
          y < 0.05 && Math.abs(door === undefined ? z / 68 : z - door) < 0.5 && (!what || -x * what > hw - 1.3),
    k = `${METRO.k} ${exit ? what.d.ref : what} ${door?.toFixed(0)}`;
  me[0] = q.x;
  me[1] = q.z - s;
  me[2] = q.y;
  if (done(...me)) {
    key = '';
    if (!exit) return null;
    at[0] = what.x;
    at[1] = s + what.out + what.e * 2;
    return at;
  }
  let near = 1e9,
    i = 0;
  if (k === key)
    way.forEach((p, j) => {
      const d = Math.hypot(p[0] - me[0], p[1] - me[1]) + Math.abs(p[2] - me[2]);
      if (d < near) {
        near = d;
        i = j;
      }
    });
  if (near > 2.5) {
    key = k;
    i = 0;
    if (!search(me[0], me[1], me[2], done)) return null;
  }
  // as far along as one can see the floor
  let j = Math.min(way.length - 1, i + 16);
  while (j > i + 1 && !straight(me, way[j])) j -= 2;
  j = Math.max(j, Math.min(way.length - 1, i + 1));
  at[0] = way[j][0];
  at[1] = s + way[j][1];
  // at the foot of the stairs the arrow points on up them, not at the player's own feet
  if (exit && j === way.length - 1 && Math.hypot(at[0] - q.x, at[1] - q.z) < 0.7) {
    at[0] = what.x;
    at[1] = s + what.out + what.e * 2;
  }
  return at;
}
/* the nearest door of a train that stands at the platform, for one who waits on the right side */
export function toDoor(dir) {
  const t = METRO.states.find((t) => t.stop && t.k === METRO.k && t.dir === dir && t.door > 0.6),
    b = METRO.station();
  if (!t || !b) return null;
  let m = 1e9;
  for (const l of METRO.DOORS) {
    const z = t.z + l * dir;
    if (Math.abs(z - METRO.q.z) < m) {
      m = Math.abs(z - METRO.q.z);
      at[1] = z;
    }
  }
  if (m > 14) return null;
  const z = at[1],
    way = below(dir, z - b.st.s); // round the pillars, along the edge, then in
  if (way) return way;
  if (-dir * METRO.q.x < b.L.hw - 2) return null;
  at[0] = -dir * (b.L.hw + 1);
  at[1] = z;
  return at;
}
