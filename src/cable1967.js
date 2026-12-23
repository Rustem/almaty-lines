/* Almaty Lines - the first Kok-Tobe cable car, 1967 to 2014: two big cabins that swap ends, on three lattice towers.
   Verified: opened November 1967, two cabins of 25 people, three towers, one span of almost 1 km, 6.2 m/s, 6 minutes.
   From photos of 2007 to 2012: a round-cornered cabin, one red and one blue, on a curved arm; green lattice towers;
   the top station a pale portal between red granite walls. Estimated: where the towers stood, sizes, and that the
   cabins had these colours in the 1990s. Facts and sources: data/facts/eras.json. */
import * as THREE from 'three';
import { Batch, solid } from './city.js';
import { H as ground } from './map.js';
import { clamp, lerp } from './math.js';
import { W as here } from './world.js';

export const OLD = { HANG: 5.6, R: 3.3, N: 2, speed: 6.2, wait: 24, room: [0.8, 1.05], exit: 3.4, name: 'cable car' };
const PLACE = [0.11, 0.365, 0.949], // the three towers along the line (estimated: the last span is 950 m, up to the brink)
  RISE = [32, 38, 13];
/* supports of the rope: distance along, height */
export function supports1967(L, g, y0, y1) {
  const S = [[-30, y0], [8, y0], ...PLACE.map((p, i) => [L * p, g(L * p) + RISE[i]]), [L - 36, y1], [L + 30, y1]];
  // clear of the ground by 7 m, less where the cabins come in to land
  const need = (w) => clamp(Math.min(w, L - 36 - w) * 0.07, 0.3, 7);
  for (let t = 0; t < 120; t++) {
    let low = false;
    for (let i = 1; i < S.length - 2; i++)
      for (let w = S[i][0] + 6; w < S[i + 1][0] - 6; w += 6)
        if (sag(S[i], S[i + 1], w) - OLD.HANG - g(w) < need(w)) {
          if (i > 1) S[i][1] += 0.5;
          if (i + 1 < S.length - 2) S[i + 1][1] += 0.5;
          low = true;
          break;
        }
    if (!low) break;
  }
  return S;
}
const sag = ([a, p], [b, q], w) => {
  const t = (w - a) / (b - a);
  return lerp(p, q, t) - ((b - a) ** 2 / 950) * 0.108 * t * (1 - t);
};
export function ropeY(S, w) {
  let i = 0;
  while (i < S.length - 2 && w > S[i + 1][0]) i++;
  return i && i < S.length - 2 ? sag(S[i], S[i + 1], w) : S[i][1];
}
/* where cabin 0 or 1 is: they wait, then both cross; soft start and stop */
export function shuttle(time, i, KT, cableY, o) {
  const soft = 14,
    run = KT.L / OLD.speed + soft,
    T = 2 * (run + OLD.wait),
    t = (((time + (i ? T / 2 : 0) + 6) % T) + T) % T,
    go = (s) => {
      const u = clamp(s, 0, run),
        v = OLD.speed / soft,
        end = run - soft;
      return u < soft ? (v * u * u) / 2 : u < end ? OLD.speed * (u - soft / 2) : KT.L - (v * (run - u) ** 2) / 2;
    },
    h = T / 2,
    up = t < h;
  o.w = up ? go(t - OLD.wait) : KT.L - go(t - h - OLD.wait);
  o.up = up;
  const side = i ? -1 : 1;
  o.x = KT.A[0] + KT.d[0] * o.w + KT.r[0] * side * KT.R;
  o.z = KT.A[1] + KT.d[1] * o.w + KT.r[1] * side * KT.R;
  o.y = cableY(o.w);
  // the door side looks away from the other rope
  o.yaw = side > 0 ? KT.yaw : KT.yaw + Math.PI;
  o.end = o.w < 0.4 ? 'A' : o.w > KT.L - 0.4 ? 'B' : '';
  return o;
}

const GREEN = '#3f8f78',
  OCHRE = '#d9b65f',
  STONE = '#9a4a3c';
/* stations, towers, ropes and the two cabins; `put` turns a Batch into meshes */
export function build1967({ KT, put, g, S, cableY, cabins, T }) {
  const at = (w, side = 0) => [KT.A[0] + KT.d[0] * w + KT.r[0] * side, KT.A[1] + KT.d[1] * w + KT.r[1] * side];
  const B = new Batch(false);
  const beam = (a, b, r, c) => {
    const d = b.map((v, i) => v - a[i]),
      f = Math.hypot(d[0], d[2]) || 1,
      n = Math.abs(d[1]) > f * 4 ? [1, 0, 0] : [-d[2] / f, 0, d[0] / f],
      l = Math.hypot(...d),
      m = [(d[1] * n[2] - d[2] * n[1]) / l, (d[2] * n[0] - d[0] * n[2]) / l, (d[0] * n[1] - d[1] * n[0]) / l];
    for (const [u, v] of [
      [n, m],
      [m, n],
    ])
      for (const s of [-1, 1]) {
        const p = (o, k) => o.map((q, i) => q + u[i] * r * s + v[i] * r * k);
        B.quad(
          'plain',
          p(a, -1),
          p(a, 1),
          p(b, 1),
          p(b, -1),
          u.map((q) => q * s),
          c,
        );
      }
  };
  /* lattice towers: four legs drawn in to a waist, a wide cross-head for the two ropes */
  for (const [w, y] of S.slice(2, -2)) {
    const [x, z] = at(w),
      b = ground(x, z) - 0.6,
      h = y - b,
      leg = (i, t) => {
        const a = [
            [1, 1],
            [1, -1],
            [-1, -1],
            [-1, 1],
          ][i],
          r = lerp(3.4, 1.25, Math.min(1, t * 1.25));
        return [x + KT.r[0] * a[0] * r + KT.d[0] * a[1] * r, b + h * t, z + KT.r[1] * a[0] * r + KT.d[1] * a[1] * r];
      },
      n = Math.max(4, Math.round(h / 6));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      for (let k = 0; k < n; k++) {
        beam(leg(i, k / n), leg(i, (k + 1) / n), 0.16, GREEN);
        beam(leg(i, k / n), leg(j, (k + 1) / n), 0.08, GREEN);
        beam(leg(i, (k + 1) / n), leg(j, (k + 1) / n), 0.08, GREEN);
      }
    }
    const P = (side, along, dy) => [x + KT.r[0] * side + KT.d[0] * along, y + dy, z + KT.r[1] * side + KT.d[1] * along];
    for (const e of [-1.2, 1.2]) {
      beam(P(-KT.R - 1, e, 0.9), P(KT.R + 1, e, 0.9), 0.14, GREEN);
      beam(P(-KT.R - 1, e, 2.1), P(KT.R + 1, e, 2.1), 0.1, GREEN);
      for (let k = -4; k < 4; k++) beam(P(k, e, k % 2 ? 0.9 : 2.1), P(k + 1, e, k % 2 ? 2.1 : 0.9), 0.07, GREEN);
    }
    for (const s of [-1, 1]) beam(P(s * KT.R, -2.4, 0.12), P(s * KT.R, 2.4, 0.12), 0.14, '#4b5552');
  }
  /* ropes: two carrying ropes a side and a thinner hauling rope */
  const pts = [];
  for (const s of [-1, 1])
    for (const [o, dy] of [
      [0.16, 0],
      [-0.16, 0],
      [0, -0.35],
    ])
      for (let w = -4; w < KT.L + 4; w += 9) {
        const a = at(w, s * KT.R + o),
          b = at(w + 9, s * KT.R + o);
        pts.push(a[0], cableY(w) + dy, a[1], b[0], cableY(w + 9) + dy, b[1]);
      }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(G, new THREE.LineBasicMaterial({ color: 0x23282a, fog: false })));
  put(B);

  /* stations, along local z towards the line; the floor is where cabins stop */
  const station = (p, floor, away, top) => {
    const Q = new Batch(false),
      M = new THREE.Group(),
      W = 8.2,
      h = 8.6,
      wall = (x, y, z, sx, sy, sz, c) => Q.box('plain', x, y, z, sx, sy, sz, c);
    wall(0, -2.4, -5, W * 2, 2.4, 17, '#8f8a84');
    wall(0, 0, -5, W * 2 - 0.4, 0.03, 17, '#a59c90');
    // walls of close upright fins on a granite foot, a heavy flat roof
    for (const s of [-1, 1]) {
      wall(s * (W - 0.25), 0, -5.2, 0.5, 1.1, 16.6, STONE);
      wall(s * (W - 0.2), 1.1, -5.2, 0.3, h - 1.1, 16.6, '#b99a50');
      for (let z = -13; z < 3; z += 0.9) wall(s * (W + 0.05), 1.1, z, 0.34, h - 1.1, 0.42, OCHRE);
      wall(s * (W - 1.1), 0, 3.2, 1.5, h, 0.7, OCHRE); // pillars of the portal
    }
    wall(0, 0, -13.3, W * 2 - 4.6, 3.1, 0.3, '#2f3a3e');
    for (let x = -5.4; x <= 5.5; x += 1.2) wall(x, 0, -13.47, 0.1, 3.1, 0.08, '#b9b6ac'); // glazing bars
    wall(0, 3.1, -13.3, W * 2, h - 3.1, 0.4, '#b99a50');
    wall(0, h, -5, W * 2 + 1.6, 1.1, 18.6, '#cfc9bb');
    wall(0, h - 0.7, 3.6, W * 2, 0.7, 0.4, '#8c8f8a');
    wall(0, OLD.HANG + 0.55, -5, 7.6, 0.4, 13, '#59615f'); // the rope machinery
    for (const s of [-1, 1]) wall(s * KT.R, OLD.HANG + 0.12, -2.5, 0.3, 0.42, 9, '#3d4442');
    wall(0, 0, -7.4, 0.9, OLD.HANG + 0.6, 0.9, '#6b7370');
    for (const s of [-1, 1]) Q.box('bulb', s * 5.6, h - 0.35, -4, 0.3, 0.1, 3, '#fff');
    if (top) for (const s of [-1, 1]) wall(s * (W + 7), -3, 2, 13, 4.1, 0.8, STONE); // retaining walls of red granite
    put(Q, M);
    M.position.set(p[0], floor, p[1]);
    M.rotation.y = KT.yaw + (away ? Math.PI : 0);
    g.add(M);
    const c = Math.cos(M.rotation.y),
      n = Math.sin(M.rotation.y),
      block = (lx, lz, r) => {
        const x = p[0] + lx * c + lz * n,
          z = p[1] - lx * n + lz * c;
        solid(x - r, z - r, x + r, z + r);
      };
    for (const s of [-1, 1]) for (let z = -13; z <= 3.4; z += 0.8) block(s * W, z, 0.4);
    for (const s of [-1, 1]) for (let x = 2.6; x <= W; x += 0.8) if (x > 5.9) block(s * x, -13.3, 0.4);
    block(0, -7.4, 0.6);
    if (top) for (const s of [-1, 1]) for (let x = W + 0.8; x < W + 13.5; x += 0.8) block(s * x, 2, 0.4);
  };
  const low = cableY(0) - OLD.HANG - 0.02;
  station(KT.A, low, false, false);
  // the lower floor lies above the slope: a flight of steps leads up on each side of the hall
  const steps = new Batch(false),
    m = { x: KT.A[0], z: KT.A[1], yaw: KT.yaw, base: low },
    floor = (x0, x1, z0, z1, h0, h1) => here.floors.push({ m, x0, x1, z0, z1, h0, h1, R: 40 });
  floor(-8.2, 8.2, -13.5, 3.5, 0.03, 0.03);
  for (const s of [-1, 1]) {
    const x = s * 7;
    floor(x - 1.4, x + 1.4, -18.5, -13.5, -1.65, 0.03);
    for (let i = 0; i < 11; i++)
      steps.box('plain', x, -2.6, -18.25 + i * 0.455, 2.5, 1.1 + i * 0.15, 0.46, i % 2 ? '#a8a29a' : '#b4aea6');
    for (const e of [-1.35, 1.35]) steps.box('plain', x + e, -2.6, -16, 0.25, 3, 5, STONE);
  }
  const M = new THREE.Group();
  put(steps, M);
  M.position.set(m.x, low, m.z);
  M.rotation.y = m.yaw;
  g.add(M);
  station(KT.B, KT.BASE + T, true, true);

  /* the cabins, y = 0 at the rope; the door is on -x */
  for (const [i, color] of ['#c0281f', '#1f6fc0'].entries()) {
    const C = new Batch(false),
      D = new Batch(false),
      f = -OLD.HANG,
      X = 1.22,
      Z = 1.62,
      cut = 0.62;
    // the plan: a box with well rounded ends
    const plan = [];
    for (const [sx, sz, a0] of [
      [1, 1, 0],
      [-1, 1, 90],
      [-1, -1, 180],
      [1, -1, 270],
    ])
      for (let j = 0; j <= 3; j++) {
        const a = ((a0 + j * 30) * Math.PI) / 180;
        plan.push([sx * (X - cut) + Math.cos(a) * cut, sz * (Z - cut) + Math.sin(a) * cut]);
      }
    const levels = [
      [f - 0.1, 0.86, '#3a3f41'],
      [f + 0.12, 0.97, color],
      [f + 0.95, 1, color],
      [f + 1.02, 1.01, '#e8e6de'],
      [f + 1.1, 1, 'glass'],
      [f + 1.92, 0.97, color],
      [f + 2.04, 0.95, 'glass'],
      [f + 2.26, 0.8, '#d6d8d4'],
      [f + 2.36, 0.45, '#d6d8d4'],
    ];
    for (let k = 0; k < levels.length - 1; k++) {
      const [y0, r0, c] = levels[k],
        [y1, r1] = levels[k + 1];
      for (let j = 0; j < plan.length; j++) {
        const p = plan[j],
          q = plan[(j + 1) % plan.length],
          door = p[0] < -X + 0.01 && q[0] < -X + 0.01 && k > 0 && k < 5,
          n = [p[0] / X + q[0] / X, 0, p[1] / Z + q[1] / Z],
          face = (a, b) =>
            C.quad(
              c === 'glass' ? 'cglass' : 'plain',
              [a[0] * r0, y0, a[1] * r0],
              [b[0] * r0, y0, b[1] * r0],
              [b[0] * r1, y1, b[1] * r1],
              [a[0] * r1, y1, a[1] * r1],
              n,
              c === 'glass' ? '#fff' : c,
            );
        if (!door) face(p, q);
        else {
          // leave the doorway open: the leaf slides across it
          const m = Math.sign(q[1] - p[1]) * 0.55;
          face(p, [p[0], -m]);
          face([q[0], m], q);
        }
        if (c === 'glass' && k === 4 && !door)
          C.box('plain', p[0] * 0.985, y0, p[1] * 0.985, 0.07, y1 - y0, 0.07, color);
      }
    }
    C.box('plain', 0, f - 0.04, 0, 1.9, 0.06, 2.6, '#4a4f50');
    C.box('plain', 0, f + 2.2, 0, 1.6, 0.04, 2.2, '#c9ccc6');
    for (const y of [0.42, 0.6, 0.78])
      for (const s of [-1, 1]) C.box('plain', 0, f + y, s * 1.61, 1.1, 0.03, 0.03, '#e8e6de');
    C.box('plain', X * 0.72, f + 0.42, 0, 0.36, 0.07, 1.7, '#6b4a30'); // bench opposite the door
    C.box('plain', X * 0.72, f, 0, 0.3, 0.42, 1.6, '#50585a');
    C.box('bulb', 0, f + 2.17, 0, 0.7, 0.03, 0.18, '#fff');
    // the curved arm with its ladder, and the carriage of eight wheels on the rope
    const arm = [
      [f + 2.3, 0.05, 0.62],
      [f + 2.7, 0.3, 0.42],
      [f + 3.5, 0.62, 0.24],
      [f + 4.4, 0.55, 0.2],
      [f + 5.1, 0.2, 0.2],
      [-0.1, 0, 0.2],
    ];
    for (let k = 0; k < arm.length - 1; k++) {
      const [y0, z0, w0] = arm[k],
        [y1, z1, w1] = arm[k + 1];
      for (const s of [-1, 1]) {
        C.quad(
          'plain',
          [s * 0.14, y0, z0 - w0],
          [s * 0.14, y0, z0 + w0],
          [s * 0.14, y1, z1 + w1],
          [s * 0.14, y1, z1 - w1],
          [s, 0, 0],
          color,
        );
        C.quad(
          'plain',
          [-0.14, y0, z0 + s * w0],
          [0.14, y0, z0 + s * w0],
          [0.14, y1, z1 + s * w1],
          [-0.14, y1, z1 + s * w1],
          [0, 0, s],
          color,
        );
      }
    }
    for (let y = f + 2.6; y < -0.6; y += 0.36) C.box('plain', 0, y, 1.18, 0.4, 0.03, 0.03, color);
    for (const s of [-1, 1]) C.box('plain', s * 0.2, f + 2.4, 1.18, 0.03, OLD.HANG - 2.9, 0.03, color);
    C.box('plain', 0, 0.12, 0, 0.16, 0.16, 3.1, '#d9d9d2');
    for (let z = -1.4; z <= 1.41; z += 0.4) C.box('plain', 0, 0.02, z, 0.3, 0.26, 0.26, '#eceae2');
    // the sliding leaf: pale metal with narrow windows
    D.box('plain', -X - 0.03, f + 0.1, 0, 0.05, 1.9, 1.12, '#cfd0ca');
    for (const z of [-0.36, -0.12, 0.12, 0.36]) D.box('plain', -X - 0.045, f + 1, z, 0.05, 0.85, 0.14, '#27323a');
    const a = new THREE.Group(),
      d = new THREE.Group();
    put(C, a);
    put(D, d);
    a.add(d);
    g.add(a);
    cabins.push({ g: a, door: d, i, o: {} });
  }
}
/* the hill before the park of 2006: a paved lookout with benches and a tea kiosk. Its layout is estimated. */
export function top1967({ KT, put, T }) {
  const B = new Batch(false),
    x0 = KT.cx - KT.hx,
    x1 = KT.cx + KT.hx,
    z0 = KT.cz - KT.hz,
    z1 = KT.cz + KT.hz,
    y = KT.BASE + T,
    gate = KT.B[1] + (KT.d[1] / KT.d[0]) * (x0 - KT.B[0]);
  B.flat('grass', x0, z0, x1, z1, y - 0.04, '#fff', 4);
  B.flat('pave', x0, z0 + 3, x0 + 13, z1 - 3, y, '#d9d2c4', 4);
  B.flat('pave', x0 + 13, KT.cz - 5, x1 - 10, KT.cz + 5, y, '#d9d2c4', 4);
  B.flat('pave', KT.cx - 12, KT.cz - 14, KT.cx + 12, KT.cz + 14, y + 0.01, '#d2c8b6', 4);
  for (const [a, b, c, d, n] of [
    [x0, z0, x1, z0, [0, 0, -1]],
    [x0, z1, x1, z1, [0, 0, 1]],
    [x0, z0, x0, z1, [-1, 0, 0]],
    [x1, z0, x1, z1, [1, 0, 0]],
  ])
    B.quad('plain', [a, y - 5, b], [c, y - 5, d], [c, y, d], [a, y, b], n, '#8d9a62');
  // the railing over the city, open where the cabins come in
  for (let z = z0 + 0.6; z < z1 - 1; z += 2.4) {
    if (Math.abs(z + 1.2 - gate) < 9) continue;
    for (const h of [0.55, 1.05]) B.box('plain', x0 + 0.6, y + h, z + 1.2, 0.06, 0.06, 2.4, GREEN);
    B.box('plain', x0 + 0.6, y, z, 0.07, 1.05, 0.07, GREEN);
    solid(x0 + 0.5, z, x0 + 0.7, z + 2.4);
  }
  for (let i = 0; i < 7; i++) {
    const x = KT.cx - 9 + (i % 4) * 6,
      z = KT.cz + (i < 4 ? -12.6 : 12.6);
    for (const s of [-0.7, 0.7]) B.box('plain', x + s, y, z, 0.1, 0.42, 0.4, '#5c6462');
    B.box('plain', x, y + 0.42, z, 1.9, 0.07, 0.44, '#8a5c38');
    B.box('plain', x, y + 0.6, z + (i < 4 ? -0.24 : 0.24), 1.9, 0.34, 0.05, '#8a5c38');
    solid(x - 0.95, z - 0.25, x + 0.95, z + 0.25);
  }
  const kx = KT.cx + 26,
    kz = KT.cz - 11;
  B.box('plain', kx, y, kz, 7, 2.8, 4.4, '#d8cfae');
  B.box('plain', kx, y + 1, kz + 2.23, 4.6, 1.2, 0.05, '#2f3b40');
  B.box('plain', kx, y + 2.8, kz + 0.7, 7.8, 0.2, 6.2, '#7a4a3a');
  solid(kx - 3.5, kz - 2.2, kx + 3.5, kz + 2.2);
  put(B);
}
