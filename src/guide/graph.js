/* Almaty Lines - the walking network the guide leads along: pavements, corners, crossings and footpaths in one graph
   (public/data/guide.json, made by tools/osm/guide.py). Lengths are metres; a crossing costs CROSS metres more, for
   the wait at the kerb. */
const CELL = 32,
  CROSS = 21.6; // six seconds at walking pace, estimated
export const graph = { ready: false };

let X, // nodes
  Z,
  at, // where the pieces of a node begin in `to`, `by`
  to,
  by;
const E = [], // pieces: { a, b, cross, p: [x, z, x, z, ...], len, cost }
  cells = new Map(),
  key = (i, j) => (i + 2048) * 4096 + j + 2048,
  pause = () => new Promise((r) => setTimeout(r, 0));

/* in slices, so that a phone does not stop over it */
export async function loadGraph() {
  const r = await fetch('data/guide.json');
  if (!r.ok) throw new Error(`The walking network did not load (${r.status})`);
  const d = await r.json(),
    n = d.nodes.length / 2;
  X = new Float32Array(n);
  Z = new Float32Array(n);
  let x = 0,
    z = 0;
  for (let i = 0; i < n; i++) {
    X[i] = (x += d.nodes[i * 2]) / 10;
    Z[i] = (z += d.nodes[i * 2 + 1]) / 10;
  }
  at = new Int32Array(n + 1);
  for (let k = 0; k < d.edges.length; k++) {
    if (k % 6000 === 5999) await pause();
    const [a, b, cross, ...q] = d.edges[k],
      p = new Float32Array(q.length + 4);
    let u = X[a],
      v = Z[a],
      len = 0;
    p[0] = u;
    p[1] = v;
    for (let i = 0; i < q.length; i += 2) {
      p[i + 2] = u += q[i] / 10;
      p[i + 3] = v += q[i + 1] / 10;
    }
    p[p.length - 2] = X[b];
    p[p.length - 1] = Z[b];
    for (let i = 0; i + 3 < p.length; i += 2) {
      len += Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]);
      if (cross) continue; // nobody starts or ends on a crossing
      for (let c = cellOf(p[i], p[i + 2], 0); c <= cellOf(p[i], p[i + 2], 1); c++)
        for (let e = cellOf(p[i + 1], p[i + 3], 0); e <= cellOf(p[i + 1], p[i + 3], 1); e++) {
          const h = key(c, e);
          (cells.get(h) || cells.set(h, []).get(h)).push(k, i);
        }
    }
    E.push({ a, b, cross, p, len, cost: len + cross * CROSS });
    at[a + 1]++;
    at[b + 1]++;
  }
  await pause();
  for (let i = 0; i < n; i++) at[i + 1] += at[i];
  to = new Int32Array(at[n]);
  by = new Int32Array(at[n]);
  const fill = at.slice();
  E.forEach((e, k) => {
    to[fill[e.a]] = e.b;
    by[fill[e.a]++] = k;
    to[fill[e.b]] = e.a;
    by[fill[e.b]++] = k;
  });
  graph.ready = true;
}
const cellOf = (a, b, hi) => Math.floor((hi ? Math.max(a, b) : Math.min(a, b)) / CELL);

/* the nearest place on the network: { x, z, d: metres to it, e: piece, s: metres along it }; one that `free(x, z)` can be
   walked to in a straight line goes before nearer ones behind a wall (trail.js finds the way when there is none) */
export function snap(x, z, max = 160, free = null) {
  const seen = new Map();
  let m = max;
  for (let r = 0; r <= Math.ceil(max / CELL) && (r - 1) * CELL < m + 12; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const l = cells.get(key(Math.floor(x / CELL) + i, Math.floor(z / CELL) + j));
        for (let c = 0; l && c < l.length; c += 2) {
          const e = E[l[c]],
            k = l[c + 1],
            ax = e.p[k],
            az = e.p[k + 1],
            ex = e.p[k + 2] - ax,
            ez = e.p[k + 3] - az,
            t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))),
            d = Math.hypot(x - ax - ex * t, z - az - ez * t);
          if (d >= m + (free ? 12 : 0) || d >= max || !isFinite(e.cost)) continue;
          m = Math.min(m, d);
          const o = seen.get(e);
          if (!o || d < o.d) seen.set(e, { x: ax + ex * t, z: az + ez * t, d, e, k, t });
        }
      }
  const l = [...seen.values()].sort((a, b) => a.d - b.d),
    q = (free && l.slice(0, 8).find((o) => free(o.x, o.z))) || l[0];
  return q ? along(q) : null;
}
/* how many metres along its piece a place is */
function along(q) {
  q.s = Math.hypot(q.x - q.e.p[q.k], q.z - q.e.p[q.k + 1]);
  for (let i = 0; i < q.k; i += 2) q.s += Math.hypot(q.e.p[i + 2] - q.e.p[i], q.e.p[i + 3] - q.e.p[i + 1]);
  return q;
}
/* the network in a square of r metres each way around x, z, every half metre: fn(x, z, place), place(d) as from snap() */
export function pieces(x, z, r, fn) {
  const c = (v) => Math.floor(v / CELL);
  for (let i = c(x - r); i <= c(x + r); i++)
    for (let j = c(z - r); j <= c(z + r); j++) {
      const l = cells.get(key(i, j));
      for (let n = 0; l && n < l.length; n += 2) {
        const e = E[l[n]],
          k = l[n + 1];
        if (!isFinite(e.cost)) continue;
        const [ax, az, bx, bz] = [e.p[k], e.p[k + 1], e.p[k + 2], e.p[k + 3]],
          m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) * 2));
        for (let h = 0; h <= m; h++) {
          const u = ax + ((bx - ax) * h) / m,
            v = az + ((bz - az) * h) / m;
          // each square of the map tells its own part of a long piece
          if (c(u) === i && c(v) === j) fn(u, v, e, (d) => along({ x: u, z: v, d, e, k }));
        }
      }
    }
}

/* ---------- searching ---------- */
const hk = [], // a heap: metres, node
  hv = [];
let hn = 0;
function push(k, v) {
  let i = hn++;
  while (i) {
    const p = (i - 1) >> 1;
    if (hk[p] <= k) break;
    hk[i] = hk[p];
    hv[i] = hv[p];
    i = p;
  }
  hk[i] = k;
  hv[i] = v;
}
function pop() {
  const v = hv[0],
    k = hk[--hn],
    w = hv[hn];
  let i = 0;
  for (;;) {
    let c = 2 * i + 1;
    if (c >= hn) break;
    if (c + 1 < hn && hk[c + 1] < hk[c]) c++;
    if (hk[c] >= k) break;
    hk[i] = hk[c];
    hv[i] = hv[c];
    i = c;
  }
  hk[i] = k;
  hv[i] = w;
  return v;
}
/* room for one search; make it once and use it again */
export const field = () => ({ dist: new Float64Array(X.length), from: new Int32Array(X.length), src: [] });
/* metres on foot from the nearest of `src` (places from snap(), each with `more` metres to begin with) to everywhere
   within `far` */
export function spread(f, src, far = 1e9) {
  const { dist, from } = f;
  dist.fill(Infinity);
  from.fill(-1);
  f.src = src;
  hn = 0;
  for (const s of src)
    for (const [v, l] of [
      [s.e.a, s.s],
      [s.e.b, s.e.len - s.s],
    ]) {
      const d = s.d + (s.more || 0) + l;
      if (d < dist[v]) push((dist[v] = d), v);
    }
  while (hn) {
    const k = hk[0],
      u = pop();
    if (k > dist[u]) continue;
    if (k > far) break;
    for (let i = at[u]; i < at[u + 1]; i++) {
      const v = to[i],
        d = k + E[by[i]].cost;
      if (d < dist[v]) {
        from[v] = i;
        push((dist[v] = d), v);
      }
    }
  }
  return f;
}
/* metres from the sources of a search to a place from snap() */
export function reach(f, q) {
  if (!q) return Infinity;
  let d = Math.min(f.dist[q.e.a] + q.s, f.dist[q.e.b] + q.e.len - q.s);
  for (const s of f.src) if (s.e === q.e) d = Math.min(d, s.d + (s.more || 0) + Math.abs(s.s - q.s));
  return d + q.d;
}
/* that way as points [x, z, piece], beginning at the source */
export function wayTo(f, q) {
  const l = [[q.x, q.z, q.e]],
    a = f.dist[q.e.a] + q.s,
    b = f.dist[q.e.b] + q.e.len - q.s,
    near = f.src.find((s) => s.e === q.e && s.d + (s.more || 0) + Math.abs(s.s - q.s) <= Math.min(a, b));
  const part = (e, s0, s1) => {
    // points of piece e from s0 to s1 metres, without the first
    const out = [];
    let s = 0;
    for (let i = 0; i < e.p.length; i += 2) {
      if (i) s += Math.hypot(e.p[i] - e.p[i - 2], e.p[i + 1] - e.p[i - 1]);
      if (s > Math.min(s0, s1) + 0.05 && s < Math.max(s0, s1) - 0.05) out.push([e.p[i], e.p[i + 1], e]);
    }
    return s0 < s1 ? out : out.reverse();
  };
  if (near) {
    l.push(...part(q.e, q.s, near.s), [near.x, near.z, near.e]);
    return l.reverse();
  }
  let v = a < b ? q.e.a : q.e.b;
  l.push(...part(q.e, q.s, a < b ? 0 : q.e.len), [X[v], Z[v], q.e]);
  while (f.from[v] >= 0) {
    const e = E[by[f.from[v]]],
      u = e.a === v ? e.b : e.a;
    l.push(...part(e, e.a === v ? 0 : e.len, e.a === v ? e.len : 0), [X[u], Z[u], e]);
    v = u;
  }
  const s = f.src.find((s) => {
    const l = s.e.a === v ? s.s : s.e.b === v ? s.e.len - s.s : Infinity;
    return Math.abs(s.d + (s.more || 0) + l - f.dist[v]) < 0.01;
  });
  if (s) l.push(...part(s.e, s.e.a === v ? 0 : s.e.len, s.s), [s.x, s.z, s.e]);
  return l.reverse();
}
