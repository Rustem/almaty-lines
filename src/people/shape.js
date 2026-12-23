/* Almaty Lines - the mesher people are made with: smooth tubes and small flat pieces that carry a joint and weights.
   A person stands at the origin facing +z, feet at y 0, left hand on +x. Colours are sRGB bytes. */
const P2 = Math.PI * 2;
export const JOINT = { torso: 0, legL: 1, legR: 2, armL: 3, armR: 4, head: 5, skirt: 6, ground: 7 };
export const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class Shape {
  /* fine: the figure seen from near by; otherwise fewer sides and no small parts */
  constructor(fine) {
    this.fine = fine;
    this.p = [];
    this.n = [];
    this.c = [];
    this.s = [];
    this.i = [];
    this.on(JOINT.torso, 1);
  }
  /* what follows hangs on this joint; the weights say how much of each of its angles it takes */
  on(joint, w1 = 1, w2 = 0, w3 = 0) {
    this.k = [joint, w1, w2, w3];
    return this;
  }
  v(x, y, z, c, w = this.k) {
    this.p.push(x, y, z);
    this.n.push(0, 0, 0);
    this.c.push(c[0], c[1], c[2]);
    this.s.push(w[0], w[1] * 255, w[2] * 255, w[3] * 255);
    return this.p.length / 3 - 1;
  }
  /* smooth normals for everything added since vertex a, index i */
  smooth(a, i) {
    const { p, n, i: I } = this;
    for (; i < I.length; i += 3) {
      const [q, r, s] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
        ux = p[r] - p[q],
        uy = p[r + 1] - p[q + 1],
        uz = p[r + 2] - p[q + 2],
        vx = p[s] - p[q],
        vy = p[s + 1] - p[q + 1],
        vz = p[s + 2] - p[q + 2],
        x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      for (const k of [q, r, s]) {
        n[k] += x;
        n[k + 1] += y;
        n[k + 2] += z;
      }
    }
    for (a *= 3; a < n.length; a += 3) {
      const l = Math.hypot(n[a], n[a + 1], n[a + 2]) || 1;
      n[a] /= l;
      n[a + 1] /= l;
      n[a + 2] /= l;
    }
  }
  /* A tube through rings listed from the bottom up: { y, x, z half widths, cx, cz centre, c colour, w weights, e: 1 only
     when fine }. pow 2 is an ellipse, more is boxier. `at(a, ring)` may move a vertex: returns [x, y, z] or null. */
  tube(rings, sides, { pow = 2.3, lid = '', color, at, tint } = {}) {
    const R = this.fine ? rings : rings.filter((r) => !r.e),
      a0 = this.p.length / 3,
      i0 = this.i.length,
      row = (r, col) => {
        const o = this.p.length / 3;
        for (let j = 0; j < sides; j++) {
          const a = (j / sides) * P2,
            s = Math.sin(a),
            c = Math.cos(a),
            q = 2 / pow,
            m = at?.(a, r),
            x = (r.cx || 0) + Math.sign(s) * Math.abs(s) ** q * r.x,
            z = (r.cz || 0) + Math.sign(c) * Math.abs(c) ** q * r.z,
            C = tint ? tint(a, r, col) : col;
          m ? this.v(m[0], m[1], m[2], C, r.w || this.k) : this.v(x, r.y, z, C, r.w || this.k);
        }
        return o;
      },
      join = (a, b) => {
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides;
          this.i.push(a + j, a + k, b + k, a + j, b + k, b + j);
        }
      },
      cap = (o, r, col, up) => {
        const M = [0, 0, 0];
        for (let j = 0; j < sides * 3; j++) M[j % 3] += this.p[o * 3 + j] / sides;
        const m = this.v(M[0], M[1] + (up ? 1 : -1) * (r.dome || 0), M[2], col, r.w || this.k);
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides;
          up ? this.i.push(o + j, o + k, m) : this.i.push(o + k, o + j, m);
        }
      };
    let col = R[0].c || color,
      last = row(R[0], col);
    if (lid.includes('b')) cap(last, R[0], col, false);
    for (let i = 1; i < R.length; i++) {
      const o = row(R[i], col);
      join(last, o);
      last = o;
      // a new colour starts with a ring of its own, so that the edge stays sharp
      if (R[i].c && R[i].c !== col && i < R.length - 1) last = row(R[i], (col = R[i].c));
    }
    if (lid.includes('t')) cap(last, R.at(-1), col, true);
    this.smooth(a0, i0);
    return this;
  }
  /* smooth ribbon through rows of points; every row runs the same way across, from left to right seen from outside */
  sheet(rows, c, weigh) {
    const a = this.p.length / 3,
      i = this.i.length,
      n = rows[0].length;
    for (const r of rows) for (const q of r) this.v(q[0], q[1], q[2], c, weigh(q[1]));
    for (let j = 0; j < rows.length - 1; j++)
      for (let k = 0; k < n - 1; k++) {
        const q = a + j * n + k;
        this.i.push(q, q + 1, q + n + 1, q, q + n + 1, q + n);
      }
    this.smooth(a, i);
    return this;
  }
  /* how far from o in direction d the triangles in these stretches of the index list reach; 0 if they are missed */
  reach(o, d, parts) {
    const { p, i: I } = this;
    let far = 0;
    for (const [from, to] of parts)
      for (let i = from; i < to; i += 3) {
        const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3],
          e = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]],
          f = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]],
          q = cross(d, f),
          det = dot(e, q);
        if (Math.abs(det) < 1e-12) continue;
        const s = [o[0] - p[a], o[1] - p[a + 1], o[2] - p[a + 2]],
          u = dot(s, q) / det,
          r = cross(s, e),
          v = dot(d, r) / det;
        if (u > -1e-6 && v > -1e-6 && u + v < 1 + 1e-6) far = Math.max(far, dot(f, r) / det);
      }
    return far;
  }
  /* flat polygon, a fan; it is seen from the side `to` points at, or where its corners run counter-clockwise */
  flat(pts, c, to, ws) {
    if (to) {
      const [a, b, d] = pts,
        u = b.map((v, i) => v - a[i]),
        w = d.map((v, i) => v - a[i]);
      if (
        (u[1] * w[2] - u[2] * w[1]) * to[0] +
          (u[2] * w[0] - u[0] * w[2]) * to[1] +
          (u[0] * w[1] - u[1] * w[0]) * to[2] <
        0
      ) {
        pts = pts.slice().reverse();
        ws = ws?.slice().reverse();
      }
    }
    const a = this.p.length / 3,
      i = this.i.length;
    pts.forEach((q, j) => this.v(q[0], q[1], q[2], c, ws?.[j]));
    for (let j = 1; j < pts.length - 1; j++) this.i.push(a, a + j, a + j + 1);
    this.smooth(a, i);
    return this;
  }
  /* box with its middle at x, y, z; r turns it around y, lean tips its top forward */
  box(x, y, z, sx, sy, sz, c, r = 0, lean = 0) {
    const C = Math.cos(r),
      S = Math.sin(r),
      q = (a, b, d) => {
        const u = (a * sx) / 2,
          v = (b * sy) / 2,
          w = (d * sz) / 2 + v * lean;
        return [x + u * C + w * S, y + v, z - u * S + w * C];
      },
      f = (...k) => this.flat(k, c);
    f(q(-1, -1, 1), q(1, -1, 1), q(1, 1, 1), q(-1, 1, 1));
    f(q(1, -1, -1), q(-1, -1, -1), q(-1, 1, -1), q(1, 1, -1));
    f(q(1, -1, 1), q(1, -1, -1), q(1, 1, -1), q(1, 1, 1));
    f(q(-1, -1, -1), q(-1, -1, 1), q(-1, 1, 1), q(-1, 1, -1));
    f(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1));
    f(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1));
    return this;
  }
}
/* front (or back) surface of a tube at x, y, so that zips, straps and faces can lie on it; with `sides` it is the flat
   face between two corners of a tube of that many sides instead of the round shape it stands for */
export function skinZ(rings, x, y, pow = 2.3, back = false, sides = 0) {
  let i = 1;
  while (i < rings.length - 1 && rings[i].y < y) i++;
  const a = rings[i - 1],
    b = rings[i],
    t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y || 1))),
    m = (k) => (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t,
    u = Math.min(1, Math.abs(x - m('cx')) / m('x'));
  let k = (1 - u ** pow) ** (1 / pow);
  for (let j = 1, u0 = 0, k0 = 1; j <= sides / 4; j++) {
    const v = (j / sides) * P2,
      u1 = Math.sin(v) ** (2 / pow),
      k1 = Math.max(0, Math.cos(v)) ** (2 / pow);
    if (u <= u1) {
      k = k0 + ((k1 - k0) * (u - u0)) / (u1 - u0);
      break;
    }
    [u0, k0] = [u1, k1];
  }
  const z = m('z') * k;
  return m('cz') + (back ? -z : z);
}
