/* Almaty Lines - Kok-Tobe: the hill, the gondola from Lenina, and the park on top.
   Own simplified models. Heights are in the same flat local space as the city. */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import { BX0, BX1, BZ0, BZ1, col, Batch, canvasTex, dress, solid } from './city.js';
import { CLOTH, SKIN, HAIR } from './transport.js';

const KT = { H: 205, cx: 968, cz: 1036, hx: 62, hz: 52, A: [556, 560], B: [932, 1008], R: 2.9, N: 17, HANG: 4.35 };
{
  const dx = KT.B[0] - KT.A[0],
    dz = KT.B[1] - KT.A[1];
  KT.L = Math.hypot(dx, dz);
  KT.d = [dx / KT.L, dz / KT.L];
  KT.r = [-KT.d[1], KT.d[0]];
  KT.yaw = Math.atan2(dx, dz);
  KT.TOP = KT.H + 0.06;
}
const _hh = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  },
  _vn = (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      u = x - i,
      v = y - j,
      a = u * u * (3 - 2 * u),
      b = v * v * (3 - 2 * v);
    return lerp(lerp(_hh(i, j), _hh(i + 1, j), a), lerp(_hh(i, j + 1), _hh(i + 1, j + 1), a), b);
  };
function hillH(x, z) {
  const ex = Math.max(Math.abs(x - KT.cx) - KT.hx, 0) * Math.sign(x - KT.cx),
    ez = Math.max(Math.abs(z - KT.cz) - KT.hz, 0) * Math.sign(z - KT.cz),
    d = Math.hypot(ex, ez);
  if (d < 0.01) return KT.H;
  const t = clamp(((ex * 0.55 + ez * 0.83) / d) * 0.5 + 0.5, 0, 1),
    R = lerp(335, 900, t * t * (3 - 2 * t)),
    q = Math.pow(clamp(d / R, 0, 1), lerp(0.6, 1, t));
  if (q >= 1) return 0;
  const f = 1 - q * q * (3 - 2 * q),
    n = _vn(x * 0.017, z * 0.017) * 0.65 + _vn(x * 0.05, z * 0.05) * 0.35;
  return Math.max(0, KT.H * f + (n - 0.5) * 46 * f * (1 - f) * 4 * clamp(d / 40, 0, 1));
}
/* the cable: supports (distance along, height) with a gentle sag between them */
const cableSup = (() => {
  const y0 = 0.2 + KT.HANG,
    y1 = KT.TOP + 0.06 + KT.HANG,
    S = [
      [-30, y0],
      [11, y0],
    ],
    L = KT.L;
  for (const [w, c] of [
    [52, 19],
    [190, 24],
    [330, 20],
    [448, 17],
    [514, 15],
  ])
    S.push([w, hillH(KT.A[0] + KT.d[0] * w, KT.A[1] + KT.d[1] * w) + c]);
  S.push([L - 38, y1], [L + 30, y1]);
  return S;
})();
function cableY(w) {
  let i = 0;
  while (i < cableSup.length - 2 && w > cableSup[i + 1][0]) i++;
  const [a, p] = cableSup[i],
    [b, q] = cableSup[i + 1],
    t = clamp((w - a) / (b - a), 0, 1);
  return lerp(p, q, t) - (i && i < cableSup.length - 2 ? (b - a) * 0.07 * t * (1 - t) : 0);
}
/* one closed loop: up on the right, round the wheel, down on the left */
const LOOP = 2 * KT.L + 2 * Math.PI * KT.R;
function gondolaAt(s, o = {}) {
  const { L, R, A, B, d, r, yaw } = KT,
    arc = Math.PI * R;
  s = ((s % LOOP) + LOOP) % LOOP;
  let w,
    side,
    a = 0;
  if (s < L) {
    w = s;
    side = 1;
  } else if (s < L + arc) {
    a = (s - L) / R;
    w = L + Math.sin(a) * R;
    side = Math.cos(a);
  } else if (s < 2 * L + arc) {
    w = 2 * L + arc - s;
    side = -1;
    a = Math.PI;
  } else {
    a = Math.PI + (s - 2 * L - arc) / R;
    w = Math.sin(a) * R;
    side = Math.cos(a);
  }
  o.w = w;
  o.x = A[0] + d[0] * w + r[0] * side * R;
  o.z = A[1] + d[1] * w + r[1] * side * R;
  o.y = cableY(w);
  o.yaw = yaw + a;
  o.end = w < 13 ? 'A' : w > L - 13 ? 'B' : '';
  return o;
}
/* slow through the stations, quick on the line */
const GT = (() => {
  const t = [0],
    ds = 0.5,
    o = {};
  for (let s = 0; s < LOOP; s += ds) {
    gondolaAt(s, o);
    const e = Math.min(Math.max(o.w, 0), Math.max(KT.L - o.w, 0)),
      k = clamp((e - 9) / 26, 0, 1);
    t.push(t[t.length - 1] + ds / lerp(0.95, 8, k * k * (3 - 2 * k)));
  }
  return { t, ds, T: t[t.length - 1] };
})();
function gondolaS(time) {
  time = ((time % GT.T) + GT.T) % GT.T;
  let a = 0,
    b = GT.t.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    GT.t[m] <= time ? (a = m) : (b = m);
  }
  return (a + (time - GT.t[a]) / (GT.t[b] - GT.t[a])) * GT.ds;
}
const cabins = [];

function buildKokTobe(C) {
  const { world, M, hazy, leaf, crown, trunk, scatter, spray, barkM, touch, FAR } = C,
    g = new THREE.Group();
  world.add(g);
  let q = 11;
  const rk = () => (q = (q * 1664525 + 1013904223) >>> 0) / 4294967296,
    rkr = (a, b) => a + (b - a) * rk();
  const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o }),
    H = {
      plain: hazy(dress(L({}), 'plain', 1)),
      pave: hazy(dress(L({ map: M.pave.map, normalMap: M.pave.normalMap }), 'ground', 0.7)),
      grass: hazy(dress(L({ map: M.grass.map }), 'grass', 1)),
      white: hazy(L({ side: THREE.DoubleSide })),
      tint: hazy(
        new THREE.MeshPhongMaterial({
          vertexColors: true,
          color: 0x4d7377,
          specular: 0xffffff,
          shininess: 90,
          combine: THREE.MixOperation,
          reflectivity: 0.55,
          envMap: C.env,
        }),
      ),
      gold: hazy(
        new THREE.MeshPhongMaterial({ vertexColors: true, color: 0xd9ad55, specular: 0xffe0a0, shininess: 50 }),
      ),
      bulb: new THREE.MeshBasicMaterial({ color: 0xdddddd, fog: false }),
      cglass: hazy(
        new THREE.MeshPhongMaterial({
          color: 0x2c3a40,
          specular: 0xffffff,
          shininess: 90,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          side: THREE.DoubleSide,
          combine: THREE.MixOperation,
          reflectivity: 0.3,
          envMap: C.env,
        }),
      ),
      water: hazy(new THREE.MeshPhongMaterial({ vertexColors: true, color: 0x8fb0b4, shininess: 80 })),
    };
  C.H = H;
  const put = (B, parent = g, opt) => B.build(H, parent, opt),
    T = KT.TOP;

  /* ---- the hill ---- */
  {
    const x0 = 560,
      z0 = 640,
      n = 118,
      st = 11,
      p = [],
      uv = [],
      c = [],
      ix = [],
      a = col('#8f9a72'),
      b = col('#b3a878'),
      e = col('#6f8350');
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = x0 + i * st,
          z = z0 + j * st,
          inP = Math.abs(x - KT.cx) <= KT.hx && Math.abs(z - KT.cz) <= KT.hz,
          h = hillH(x, z);
        p.push(x, inP ? h - 0.8 : h - (h <= 0 ? 0.6 : 0), z);
        uv.push(x / 7, z / 7);
        const k = _vn(x * 0.03, z * 0.03),
          m = k < 0.5 ? a : k < 0.72 ? e : b;
        c.push(m[0] * 1.5, m[1] * 1.5, m[2] * 1.4);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i,
          b = a + n + 1;
        ix.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    G.setIndex(ix);
    G.computeVertexNormals();
    const m = new THREE.Mesh(G, H.grass);
    m.receiveShadow = true;
    g.add(m);
  }

  /* ---- woods and orchards on the slopes, clear under the cable ---- */
  const lists = [[], [], []],
    corridor = (x, z) => {
      const dx = x - KT.A[0],
        dz = z - KT.A[1],
        w = dx * KT.d[0] + dz * KT.d[1];
      return w > -5 && w < KT.L && Math.abs(dx * KT.r[0] + dz * KT.r[1]) < 9;
    };
  for (let i = 0, k = 0; k < (touch ? 1300 : 2100) && i < 9000; i++) {
    const x = rkr(610, 1420),
      z = rkr(660, 1500),
      h = hillH(x, z);
    if (
      h < 5 ||
      (h > 128 && (x < KT.cx - KT.hx || z < KT.cz - KT.hz)) ||
      corridor(x, z) ||
      _vn(x * 0.021 + 9, z * 0.021) < 0.4 ||
      (Math.abs(x - KT.cx) < KT.hx + 3 && Math.abs(z - KT.cz) < KT.hz + 3) ||
      Math.hypot(x - 952, z - 1168) < 16
    )
      continue;
    const v = rkr(0.72, 1.12),
      t = rk() < 0.2 ? 2 : 0;
    lists[t].push([
      x,
      z,
      rkr(0.55, 1.1),
      rk() * 6.28,
      h - 0.3,
      new THREE.Color(v * (1 + rk() * 0.2), v, v * 0.85).getHex(),
    ]);
    k++;
  }
  const deco = [[], [], []];
  for (const [x, z, k, s] of [
    [912, 1082, 2, 0.8],
    [922, 1084, 2, 1],
    [936, 1083, 2, 0.75],
    [1024, 990, 2, 1],
    [1026, 1003, 2, 0.8],
    [1024, 1082, 0, 0.8],
    [1010, 1084, 0, 0.75],
    [992, 1084, 0, 0.8],
    [975, 1084, 2, 0.9],
    [956, 1083, 0, 0.8],
    [1025, 1045, 0, 0.8],
    [1025, 1062, 2, 0.9],
    [910, 1040, 0, 0.7],
    [962, 1022, 0, 0.7],
    [1006, 1034, 0, 0.7],
    [957, 990, 0, 0.7],
  ])
    deco[k].push([x, z, s, x, T, 0xffffff]);
  const hl = [hazy(leaf('#7d9448', spray[0], '.010')), null, hazy(leaf('#4f7560', spray[1], '.004'))];
  C.hillLeaf = hl;
  for (const k of [0, 2]) {
    const all = [...lists[k], ...deco[k]];
    scatter(all, [
      [crown(k, touch ? 26 : 36), hl[k], -999, 60, 1],
      [crown(k, 12), hl[k], 60, 5000, 0],
    ]);
    scatter(
      all.map((t) => t.slice(0, 5)),
      [[trunk(k), barkM, -999, 120, 1]],
    );
  }

  /* ---- houses and gardens around the centre, seen from above ---- */
  const wallC = ['#e8dfcc', '#d9c8a8', '#cfd4d2', '#e9d3b5', '#c9b8a2', '#f0ece2'],
    roofC = ['#9a4a3a', '#7d3f34', '#5f7a6a', '#8a7a68', '#a85c40', '#5a6a7a'],
    W = [],
    R = [],
    Tw = [],
    tr = [];
  const homes = (x0, z0, x1, z1, n) => {
    for (let i = 0; i < n; i++) {
      const x = rkr(x0, x1),
        z = rkr(z0, z1);
      if (
        hillH(x, z) > 26 ||
        (x > BX0 - 12 && x < BX1 + 12 && z > BZ0 - 12 && z < BZ1 + 12) ||
        Math.hypot(x - 604, z - 617) < 22
      )
        continue;
      const y = Math.max(-0.02, hillH(x, z) - 0.5),
        s = rkr(0.8, 1.35),
        a = (((rk() * 4) | 0) * Math.PI) / 2 + rkr(-0.1, 0.1);
      if (rk() < 0.07 && x < 620) {
        Tw.push([x, z, s, a, y, wallC[(rk() * 6) | 0]]);
        continue;
      }
      W.push([x, z, s, a, y, wallC[(rk() * 6) | 0]]);
      R.push([x, z, s, a, y, roofC[(rk() * 6) | 0]]);
      tr.push(
        [x + rkr(-10, 10), z + rkr(-10, 10), rkr(0.6, 1), rk() * 6, y, 0xe8eed0],
        [x + rkr(-14, 14), z + rkr(-14, 14), rkr(0.5, 0.9), rk() * 6, y, 0xffffff],
      );
    }
  };
  homes(612, 250, 1150, 1000, touch ? 300 : 420);
  homes(-1500, -1400, 1300, -712, touch ? 380 : 620);
  homes(-1600, -700, -952, 900, touch ? 220 : 360);
  homes(612, -700, 1300, 250, touch ? 160 : 260);
  homes(-950, 762, 620, 1050, touch ? 180 : 280);
  const hb = new Batch(false),
    hr = new Batch(false),
    ht = new Batch(false),
    tg = new THREE.Group(),
    MM = { a: barkM };
  hb.box('a', 0, 0, 0, 10, 3.6, 8, '#fff', 'b');
  for (const [x, z] of [
    [-3, 4.02],
    [0, 4.02],
    [3, 4.02],
    [-3, -4.02],
    [3, -4.02],
  ])
    hb.box('a', x, 1.2, z, 1.3, 1.3, 0.06, '#46545c');
  const e = [
      [-5.6, 3.5, 4.6],
      [5.6, 3.5, 4.6],
      [5.6, 3.5, -4.6],
      [-5.6, 3.5, -4.6],
    ],
    a = [-2, 6.1, 0],
    b = [2, 6.1, 0];
  hr.quad('a', e[0], e[1], b, a, [0, 1, 1]);
  hr.quad('a', e[3], e[2], b, a, [0, 1, -1]);
  hr.quad('a', e[0], e[3], a, a, [-1, 1, 0]);
  hr.quad('a', e[1], e[2], b, b, [1, 1, 0]);
  ht.box('a', 0, 0, 0, 16, 34, 14, '#fff', 'b');
  for (let y = 2; y < 33; y += 3)
    for (const s of [-1, 1]) {
      ht.box('a', 0, y, s * 7.03, 14, 1.4, 0.06, '#55646c', 'b');
      ht.box('a', s * 8.03, y, 0, 0.06, 1.4, 12, '#55646c', 'b');
    }
  const G1 = hb.build(MM, tg)[0].geometry,
    G2 = hr.build(MM, tg)[0].geometry,
    G3 = ht.build(MM, tg)[0].geometry,
    F = FAR * 0.95;
  scatter(W, [[G1, barkM, -999, F, 0]]);
  scatter(R, [[G2, barkM, -999, F, 0]]);
  scatter(Tw, [[G3, barkM, -999, F, 0]]);
  scatter(tr, [[crown(0, 12), C.leafM[0], -999, F, 0]]);

  /* ---- TV tower on the far slope ---- */
  {
    const B = new Batch(false),
      x = 952,
      z = 1168,
      y = hillH(x, z) - 3,
      gr = '#a9afb1',
      dk = '#7f878a';
    B.lathe(
      'plain',
      x,
      z,
      [
        [13, y],
        [12, y + 5],
        [5.4, y + 9],
        [4.3, y + 20],
        [3.9, y + 62],
      ],
      16,
      gr,
      (i) => (i % 2 ? '#a3aaad' : '#b4b9ba'),
    );
    B.lathe(
      'plain',
      x,
      z,
      [
        [3.9, y + 60],
        [6.6, y + 63.5],
        [6.9, y + 67],
        [6.2, y + 68],
        [6.2, y + 70],
        [3.4, y + 72],
        [3.2, y + 88],
        [5, y + 90.5],
        [5.2, y + 94],
        [2.6, y + 96],
        [2.2, y + 104],
      ],
      16,
      dk,
      (i, j) => (j === 2 || j === 7 ? '#4e585c' : i % 2 ? '#8f9699' : '#9ea5a7'),
    );
    for (let i = 0; i < 6; i++)
      B.cyl('plain', x, y + 104 + i * 9, z, 1.15 - i * 0.15, 9, i % 2 ? '#f0ece4' : '#c0463a', 6, 1.02 - i * 0.15);
    for (const [dy, r] of [
      [158, 0.7],
      [96, 5],
      [72, 6.2],
      [130, 0.9],
    ])
      for (let i = 0; i < (r > 2 ? 6 : 1); i++)
        B.box('bulb', x + Math.sin(i * 1.047) * r, y + dy, z + Math.cos(i * 1.047) * r, 0.8, 0.8, 0.8, '#fff');
    B.box('plain', x, y, z - 17, 30, 7, 10, '#c9c4b8');
    put(B);
  }

  /* ---- a station: white vault over the wheel; built along local z (uphill) ---- */
  function station(cx, cz, y, flip, wallCol) {
    const B = new Batch(false),
      S = new THREE.Group(),
      W = 8.6,
      z0 = -11,
      z1 = 9,
      n = 12,
      P = (t) => {
        const a = Math.PI * t;
        return [Math.cos(a) * W, Math.sin(a) * 7.4];
      };
    for (let i = 0; i < n; i++) {
      const p = P(i / n),
        k = P((i + 1) / n),
        nx = p[0] + k[0],
        ny = p[1] + k[1];
      B.quad('white', [p[0], p[1], z0], [k[0], k[1], z0], [k[0], k[1], z1], [p[0], p[1], z1], [nx, ny, 0], wallCol);
      B.quad(
        'white',
        [p[0] * 0.96, p[1] * 0.96, z0],
        [k[0] * 0.96, k[1] * 0.96, z0],
        [k[0] * 0.96, k[1] * 0.96, z1],
        [p[0] * 0.96, p[1] * 0.96, z1],
        [-nx, -ny, 0],
        '#cfd6d8',
      );
      for (const z of [z0, z1])
        B.quad(
          'plain',
          [p[0], p[1], z],
          [k[0], k[1], z],
          [k[0] * 0.95, k[1] * 0.95, z],
          [p[0] * 0.95, p[1] * 0.95, z],
          [0, 0, z < 0 ? -1 : 1],
          '#f6f7f6',
        );
      if (i && i < n) B.box('plain', p[0] * 0.955, p[1] * 0.955 - 0.1, (z0 + z1) / 2, 0.12, 0.12, z1 - z0, '#9fa9ac');
    }
    for (let i = 0; i < n; i++)
      if (i > 2 && i < 9) {
        const p = P(i / n),
          k = P((i + 1) / n);
        B.quad(
          'tint',
          [p[0] * 0.95, 5.6, z1 - 0.1],
          [k[0] * 0.95, 5.6, z1 - 0.1],
          [k[0] * 0.95, Math.max(5.6, k[1] * 0.95), z1 - 0.1],
          [p[0] * 0.95, Math.max(5.6, p[1] * 0.95), z1 - 0.1],
          [0, 0, 1],
          '#fff',
        );
      }
    const cy = KT.HANG + 0.1;
    B.box('plain', 0, cy + 0.25, -2.5, 3.2, 0.75, 15, '#8d9699');
    B.box('plain', 0, cy + 1, -2.5, 2.4, 0.4, 13, '#6f787b');
    B.cyl('plain', 0, 0, 0, 0.55, cy + 0.3, '#8d9699', 10);
    B.cyl('plain', 0, 0, -8, 0.4, cy + 0.3, '#8d9699', 10);
    B.lathe(
      'plain',
      0,
      0,
      [
        [0, cy - 0.05],
        [KT.R, cy - 0.05],
        [KT.R, cy + 0.15],
        [0, cy + 0.16],
      ],
      28,
      '#d8a534',
    );
    for (const s of [-1, 1])
      for (let z = -9; z < 0; z += 1) B.cyl('plain', s * KT.R, cy + 0.1, z, 0.12, 0.14, '#333', 6);
    for (const s of [-1, 1]) for (let z = -8; z < 8; z += 3.4) B.box('bulb', s * 4.4, 6, z, 0.25, 0.1, 1.5, '#fff');
    for (const s of [-1, 1]) {
      B.box('plain', s * 6.6, 0, 2, 0.5, 0.45, 5, '#a8743f');
      B.box('gold', s * (KT.R + 1.7), 0.01, -2, 0.12, 0.02, 13, '#ffcf3a', 'b');
    }
    put(B, S);
    S.position.set(cx, y, cz);
    S.rotation.y = KT.yaw + (flip ? Math.PI : 0);
    g.add(S);
    const c = Math.cos(S.rotation.y),
      sn = Math.sin(S.rotation.y),
      w = (lx, lz) => [cx + lx * c + lz * sn, cz - lx * sn + lz * c];
    for (const s of [-1, 1])
      for (let z = z0; z <= z1; z += 0.8) {
        const [x, zz] = w(s * (W - 0.1), z);
        solid(x - 0.35, zz - 0.35, x + 0.35, zz + 0.35);
      }
    {
      const [x, zz] = w(0, 0);
      solid(x - 0.6, zz - 0.6, x + 0.6, zz + 0.6);
    }
    return w;
  }
  station(KT.A[0], KT.A[1], 0.15, true, '#eef1f1');
  station(KT.B[0], KT.B[1], T, false, '#f4f6f6');
  /* ticket hall in dark glass beside the lower station */
  {
    const B = new Batch(false),
      x = 532,
      z = 590;
    B.box('tint', x, 0.15, z, 22, 9, 26, '#fff');
    solid(x - 11, z - 13, x + 11, z + 13);
    B.box('plain', x, 9.1, z, 24, 0.7, 28, '#e6e9e8');
    for (let i = -12; i <= 12; i += 4) B.box('plain', x - 11.1, 0.15, z + i, 0.25, 9, 0.25, '#dfe5e5');
    for (let i = -10; i <= 10; i += 4) B.box('plain', x + i, 0.15, z - 13.1, 0.25, 9, 0.25, '#dfe5e5');
    put(B);
    const t = canvasTex(
        1024,
        192,
        (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = '#fff';
          c.font = '800 130px Unbounded,Arial';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('КӨК-ТӨБЕ', w / 2, h / 2 + 6, 980);
        },
        false,
      ),
      m = new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, fog: false });
    for (const [px, pz, ry] of [
      [x, z - 13.2, Math.PI],
      [x - 11.3, z, -Math.PI / 2],
    ]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(13, 2.45), m);
      s.position.set(px, 11.1, pz);
      s.rotation.y = ry;
      g.add(s);
    }
  }

  /* ---- pylons and ropes ---- */
  {
    const B = new Batch(false),
      at = (w, side = 0) => [KT.A[0] + KT.d[0] * w + KT.r[0] * side, KT.A[1] + KT.d[1] * w + KT.r[1] * side];
    for (const [w, y] of cableSup.slice(2, -2)) {
      const [x, z] = at(w),
        b = hillH(x, z) - 1;
      B.lathe(
        'plain',
        x,
        z,
        [
          [1.15, b],
          [0.95, b + (y - b) * 0.5],
          [0.7, y + 1.1],
        ],
        12,
        '#9aa5a8',
      );
      const N = new Batch(false),
        S = new THREE.Group();
      N.box('plain', 0, 0.75, 0, KT.R * 2 + 2.6, 0.5, 0.6, '#8b9598');
      for (const s of [-1, 1]) {
        N.box('plain', s * KT.R, 0.08, 0, 0.22, 0.2, 4.4, '#6d777a');
        N.box('plain', s * (KT.R + 0.8), 0.85, 0, 0.8, 0.06, 5, '#a7afb1');
        for (let i = -2; i <= 2; i += 0.8) N.box('plain', s * KT.R, -0.02, i, 0.14, 0.3, 0.3, '#2e3335');
      }
      N.box('bulb', 0, 1.5, 0, 0.4, 0.4, 0.4, '#fff');
      put(N, S);
      S.position.set(x, y, z);
      S.rotation.y = KT.yaw;
      g.add(S);
    }
    const pts = [];
    for (const s of [-1, 1])
      for (let w = -2; w < KT.L; w += 6) {
        const a = at(w, s * KT.R),
          b = at(Math.min(KT.L + 2, w + 6), s * KT.R),
          ya = cableY(w),
          yb = cableY(w + 6),
          t = 0.035,
          r = KT.r;
        pts.push(a[0], ya, a[1], b[0], yb, b[1]);
        B.quad(
          'plain',
          [a[0] - r[0] * t, ya, a[1] - r[1] * t],
          [a[0] + r[0] * t, ya, a[1] + r[1] * t],
          [b[0] + r[0] * t, yb, b[1] + r[1] * t],
          [b[0] - r[0] * t, yb, b[1] - r[1] * t],
          [0, -1, 0],
          '#25292b',
        );
        B.quad(
          'plain',
          [a[0], ya - t, a[1]],
          [a[0], ya + t, a[1]],
          [b[0], yb + t, b[1]],
          [b[0], yb - t, b[1]],
          [r[0], 0, r[1]],
          '#25292b',
        );
      }
    put(B);
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(G, new THREE.LineBasicMaterial({ color: 0x2b3033, fog: false })));
  }

  /* ---- the cabins. y = 0 is the rope ---- */
  const cols = ['#1f62b8', '#2c8a4d', '#c4302c', '#eceeec', '#e0b92e'],
    parts = cols.map((c) => {
      const B = new Batch(false),
        D = new Batch(false),
        f = -KT.HANG,
        y = [f, f + 0.75, f + 1.1, f + 2.2],
        X = [0.78, 1.02, 1.05, 0.8],
        Z = [0.85, 1.06, 1.08, 0.88],
        dk = '#20272a';
      const lv = (i, sx, sz) => [sx * X[i], y[i], sz * Z[i]],
        cq = (m, a, b, c2, d, n, k) => B.quad(m, a, b, c2, d, n, k);
      B.box('plain', 0, f - 0.06, 0, 1.6, 0.1, 1.74, '#3a4043');
      B.box('plain', 0, y[3], 0, 1.7, 0.09, 1.86, c);
      B.box('plain', 0, y[3] + 0.09, 0.1, 0.95, 0.05, 0.8, '#1f3350');
      B.box('plain', 0, y[3] - 0.03, 0, 1.4, 0.03, 1.5, '#d9dcda', '');
      for (let i = 0; i < 2; i++) {
        const lo = i,
          hi = i + 1;
        for (const s of [-1, 1]) {
          cq('white', lv(lo, -1, s), lv(lo, 1, s), lv(hi, 1, s), lv(hi, -1, s), [0, 0, s], i ? dk : c);
          if (s > 0) cq('white', lv(lo, s, -1), lv(lo, s, 1), lv(hi, s, 1), lv(hi, s, -1), [s, 0, 0], i ? dk : c);
          else
            for (const e of [-1, 1])
              cq(
                'white',
                [-X[lo], y[lo], e * Z[lo]],
                [-X[lo], y[lo], e * 0.5],
                [-X[hi], y[hi], e * 0.5],
                [-X[hi], y[hi], e * Z[hi]],
                [-1, 0, 0],
                i ? dk : c,
              );
        }
      }
      for (let k = 0; k < 3; k++)
        for (const s of [-1, 1])
          B.box('plain', 0, f + 0.16 + k * 0.19, s * (0.9 + k * 0.045), 1.45 + k * 0.1, 0.035, 0.05, dk);
      for (const s of [-1, 1]) {
        cq('cglass', lv(2, -1, s), lv(2, 1, s), lv(3, 1, s), lv(3, -1, s), [0, 0, s]);
        if (s > 0) cq('cglass', lv(2, s, -1), lv(2, s, 1), lv(3, s, 1), lv(3, s, -1), [s, 0, 0]);
        else
          for (const e of [-1, 1])
            cq(
              'cglass',
              [-X[2], y[2], e * Z[2]],
              [-X[2], y[2], e * 0.5],
              [-X[3], y[3], e * 0.5],
              [-X[3], y[3], e * Z[3]],
              [-1, 0, 0],
            );
      }
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const a = lv(i, sx, sz),
              b = lv(i + 1, sx, sz),
              t = 0.07;
            for (const [u, v, n] of [
              [t, 0, [0, 0, sz]],
              [0, t, [sx, 0, 0]],
            ])
              cq(
                'white',
                [a[0] - u * sx - 0, a[1], a[2] - v * sz],
                [a[0] + 0.012 * sx, a[1], a[2] + 0.012 * sz],
                [b[0] + 0.012 * sx, b[1], b[2] + 0.012 * sz],
                [b[0] - u * sx, b[1], b[2] - v * sz],
                n,
                c,
              );
          }
      for (const e of [-0.5, 0.5])
        cq(
          'white',
          [-X[2] - 0.01, y[1], e - 0.04],
          [-X[2] - 0.01, y[1], e + 0.04],
          [-X[3] - 0.01, y[3], e + 0.04],
          [-X[3] - 0.01, y[3], e - 0.04],
          [-1, 0, 0],
          c,
        );
      for (const s of [-1, 1]) {
        B.box('plain', 0, f + 0.38, s * 0.68, 1.45, 0.07, 0.42, '#6b4a30');
        B.box('plain', 0, f + 0.02, s * 0.68, 1.3, 0.36, 0.08, '#4a5053');
      }
      // curved arm and grip
      const arm = [
        [0, y[3] + 0.1, 0],
        [0, y[3] + 0.42, -0.18],
        [0.02, -1.35, -0.42],
        [0.02, -0.75, -0.36],
        [0, -0.25, -0.12],
        [0, 0, 0],
      ];
      for (let i = 0; i < 5; i++) {
        const a = arm[i],
          b = arm[i + 1],
          t = 0.065;
        for (const [u, v] of [
          [t, 0],
          [0, t],
        ])
          for (const s of [-1, 1])
            cq(
              'white',
              [a[0] - u, a[1], a[2] - v],
              [a[0] + u, a[1], a[2] + v],
              [b[0] + u, b[1], b[2] + v],
              [b[0] - u, b[1], b[2] - v],
              [v * s, 0, u * s],
              '#5f696c',
            );
      }
      B.box('plain', 0, -0.1, 0, 0.2, 0.22, 0.75, '#4a5356');
      B.box('bulb', 0, y[3] - 0.06, 0, 0.5, 0.03, 0.12, '#fff');
      D.quad('white', [-X[0], y[0], -0.5], [-X[0], y[0], 0.5], [-X[1], y[1], 0.5], [-X[1], y[1], -0.5], [-1, 0, 0], c);
      D.quad('white', [-X[1], y[1], -0.5], [-X[1], y[1], 0.5], [-X[2], y[2], 0.5], [-X[2], y[2], -0.5], [-1, 0, 0], dk);
      D.quad('cglass', [-X[2], y[2], -0.5], [-X[2], y[2], 0.5], [-X[3], y[3], 0.5], [-X[3], y[3], -0.5], [-1, 0, 0]);
      const a = new THREE.Group(),
        d = new THREE.Group();
      put(B, a);
      put(D, d);
      return [a, d];
    });
  for (let i = 0; i < KT.N; i++) {
    const [a, d] = parts[i % 5],
      G = a.clone(),
      D = d.clone();
    G.add(D);
    g.add(G);
    cabins.push({ g: G, door: D, i, o: {} });
  }

  /* ---- the park on top ---- */
  {
    const B = new Batch(false),
      x0 = KT.cx - KT.hx,
      x1 = KT.cx + KT.hx,
      z0 = KT.cz - KT.hz,
      z1 = KT.cz + KT.hz;
    B.flat('pave', x0, z0, x1, z1, T, '#f3e6d2', 4);
    for (const [a, b, c, d, n] of [
      [x0, z0, x1, z0, [0, 0, -1]],
      [x0, z1, x1, z1, [0, 0, 1]],
      [x0, z0, x0, z1, [-1, 0, 0]],
      [x1, z0, x1, z1, [1, 0, 0]],
    ])
      B.quad('plain', [a, T - 5, b], [c, T - 5, d], [c, T, d], [a, T, b], n, '#b7ad9b');
    const rail = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az),
        h = Math.abs(bx - ax) > Math.abs(bz - az);
      for (const y of [0.55, 1.05])
        B.box('plain', (ax + bx) / 2, T + y, (az + bz) / 2, h ? L : 0.07, 0.07, h ? 0.07 : L, '#e9ecea');
      for (let u = 0; u <= L; u += 2.4)
        B.box('plain', ax + ((bx - ax) * u) / L, T, az + ((bz - az) * u) / L, 0.08, 1.05, 0.08, '#e9ecea');
      solid(Math.min(ax, bx) - 0.1, Math.min(az, bz) - 0.1, Math.max(ax, bx) + 0.1, Math.max(az, bz) + 0.1);
    };
    rail(x0 + 0.6, z0 + 7, x0 + 0.6, z1 - 0.6);
    rail(x0 + 11.5, z0 + 0.6, x1 - 0.6, z0 + 0.6);
    rail(x1 - 0.6, z0 + 0.6, x1 - 0.6, z1 - 0.6);
    rail(x0 + 0.6, z1 - 0.6, x1 - 0.6, z1 - 0.6);
    // sails on leaning masts
    const mast = (x, z, h, lx, lz) => {
      const w = 0.16;
      for (const [u, v] of [
        [w, 0],
        [0, w],
      ])
        for (const s of [-1, 1])
          B.quad(
            'white',
            [x - u, T, z - v],
            [x + u, T, z + v],
            [x + lx + u * 0.7, T + h, z + lz + v * 0.7],
            [x + lx - u * 0.7, T + h, z + lz - v * 0.7],
            [v * s, 0, u * s],
            '#f1f3f2',
          );
      return [x + lx, T + h, z + lz];
    };
    const m = [
        mast(966, 1034, 6.5, -1, -1),
        mast(984, 1030, 9, 1, -1.5),
        mast(1001, 1040, 6, 1.4, 0),
        mast(996, 1056, 8.6, 1.2, 1.4),
        mast(978, 1060, 6, 0, 1.4),
        mast(963, 1050, 8.4, -1.5, 0.8),
      ],
      cc = [981, T + 5, 1045];
    for (let i = 0; i < 6; i++) {
      const a = m[i],
        b = m[(i + 1) % 6],
        mid = [
          ((a[0] + b[0]) / 2) * 0.86 + cc[0] * 0.14,
          Math.min(a[1], b[1]) - 0.8,
          ((a[2] + b[2]) / 2) * 0.86 + cc[2] * 0.14,
        ];
      for (const s of [-1, 1]) {
        B.quad('plain', a, mid, cc, cc, [0, s, 0], '#5b4a42');
        B.quad('plain', mid, b, cc, cc, [0, s, 0], '#4f403a');
      }
    }
    // wishing apple
    const ax = 948,
      az = 1046;
    B.lathe(
      'plain',
      ax,
      az,
      [
        [4.4, T],
        [4.4, T + 0.55],
        [4, T + 0.55],
        [4, T + 0.3],
      ],
      24,
      '#b9aea0',
    );
    B.lathe(
      'water',
      ax,
      az,
      [
        [4, T + 0.42],
        [0, T + 0.43],
      ],
      24,
      '#fff',
    );
    B.lathe(
      'plain',
      ax,
      az,
      [
        [0.5, T + 0.4],
        [1.05, T + 0.75],
        [1.5, T + 1.5],
        [1.6, T + 2.2],
        [1.3, T + 2.8],
        [0.75, T + 3],
        [0.2, T + 2.75],
        [0, T + 2.72],
      ],
      20,
      '#8f3b34',
      (i) => (i % 5 ? '#94403a' : '#a14c42'),
    );
    B.cyl('plain', ax, T + 2.7, az, 0.09, 0.8, '#5a4433', 6, 0.05);
    solid(ax - 4.1, az - 4.1, ax + 4.1, az + 4.1);
    // round glass restaurant and the arcade
    B.lathe(
      'plain',
      922,
      1066,
      [
        [8.4, T],
        [8.4, T + 3.2],
        [11, T + 3.8],
        [11, T + 4.4],
      ],
      26,
      '#efe7d6',
    );
    B.lathe(
      'tint',
      922,
      1066,
      [
        [9.4, T + 4.4],
        [11, T + 8],
      ],
      26,
      '#fff',
    );
    B.lathe(
      'plain',
      922,
      1066,
      [
        [11.7, T + 8],
        [11.7, T + 8.7],
        [0, T + 8.9],
      ],
      26,
      '#f2f3f1',
    );
    for (let i = 0; i < 26; i++) {
      const t = (i / 26) * 6.283;
      B.box('plain', 922 + Math.sin(t) * 8.5, T, 1066 + Math.cos(t) * 8.5, 0.35, 3.3, 0.35, '#d8cdb6');
    }
    solid(914, 1060, 930, 1072);
    solid(917, 1057.6, 927, 1074.4);
    B.box('plain', 950, T, 1077, 32, 4.6, 8, '#e9cf8e');
    solid(934, 1073, 966, 1081);
    B.box('plain', 950, T + 4.6, 1077, 33, 0.5, 9, '#f4ecd8');
    for (let i = 0; i < 8; i++) {
      const x = 936 + i * 4;
      B.box('tint', x, T + 0.3, 1072.95, 2.3, 2.7, 0.12, '#cfe');
      B.lathe(
        'plain',
        x,
        1072.95,
        [
          [1.2, T + 3],
          [0, T + 3.01],
        ],
        10,
        '#8a6a3a',
      );
      B.box('plain', x + 2, T, 1072.8, 0.5, 4.4, 0.5, '#f4ecd8');
    }
    // café terrace
    for (let i = 0; i < 8; i++) {
      const x = 936 + (i % 4) * 8,
        z = 1062 + (i >> 2) * 5.5,
        c = ['#c4392c', '#efe6d2', '#2f7d62', '#e0a838'][i % 4];
      B.cyl('plain', x, T, z, 0.05, 2.6, '#e8e6df', 6);
      B.lathe(
        'plain',
        x,
        z,
        [
          [1.9, T + 2.25],
          [0, T + 2.95],
        ],
        8,
        c,
      );
      B.lathe(
        'plain',
        x,
        z,
        [
          [0, T + 2.9],
          [1.88, T + 2.22],
        ],
        8,
        c,
      );
      B.cyl('plain', x, T, z, 0.06, 0.74, '#555', 6);
      B.lathe(
        'plain',
        x,
        z,
        [
          [0.55, T + 0.72],
          [0.55, T + 0.76],
          [0, T + 0.77],
        ],
        14,
        '#a8743f',
      );
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1 + i,
          px = x + Math.sin(a) * 1,
          pz = z + Math.cos(a) * 1;
        B.box('plain', px, T + 0.42, pz, 0.42, 0.05, 0.42, '#4a5a58');
        B.box('plain', px + Math.sin(a) * 0.2, T + 0.44, pz + Math.cos(a) * 0.2, 0.4, 0.46, 0.4 * 0.15, '#4a5a58');
        for (const s of [-0.17, 0.17]) B.box('plain', px + s, T, pz, 0.04, 0.42, 0.3, '#333');
        if ((i * 3 + k) % 4 < 2) {
          const cl = CLOTH[(i + k * 3) % CLOTH.length];
          B.lathe(
            'plain',
            px,
            pz,
            [
              [0.19, T + 0.47],
              [0.22, T + 0.85],
              [0.08, T + 1.05],
            ],
            8,
            cl,
          );
          B.lathe(
            'plain',
            px,
            pz,
            [
              [0.06, T + 1.03],
              [0.12, T + 1.17],
              [0.11, T + 1.28],
              [0, T + 1.34],
            ],
            8,
            SKIN[(i + k) % 4],
          );
          B.lathe(
            'plain',
            px + Math.sin(a) * 0.03,
            pz + Math.cos(a) * 0.03,
            [
              [0.13, T + 1.2],
              [0.11, T + 1.33],
              [0, T + 1.37],
            ],
            8,
            HAIR[(i + k) % 5],
          );
        }
      }
      solid(x - 0.4, z - 0.4, x + 0.4, z + 0.4);
    }
    // coin telescopes, benches, lamps, flower beds
    for (const [x, z] of [
      [x0 + 1.8, z0 + 44],
      [x0 + 1.8, z0 + 52],
      [x0 + 46, z0 + 1.8],
      [x0 + 54, z0 + 1.8],
    ]) {
      B.cyl('plain', x, T, z, 0.07, 1.25, '#54707a', 8);
      B.box('plain', x, T + 1.25, z, 0.3, 0.3, 0.55, '#c9a23a');
    }
    for (const [x, z, r] of [
      [908.5, 1052, 1],
      [958, 987, 0],
      [972, 987, 0],
      [1027, 1020, 1],
      [1027, 1034, 1],
      [966, 1070, 0],
    ]) {
      B.box('plain', x, T + 0.42, z, r ? 0.5 : 1.8, 0.07, r ? 1.8 : 0.5, '#a8743f');
      for (const s of [-0.7, 0.7]) B.box('plain', x + (r ? 0 : s), T, z + (r ? s : 0), 0.08, 0.42, 0.08, '#3c4644');
    }
    for (const [x, z] of [
      [950, 1010],
      [950, 1028],
      [968, 1012],
      [1012, 1012],
      [1012, 1030],
      [1012, 1052],
      [1006, 1072],
      [930, 1040],
      [972, 1072],
    ]) {
      B.cyl('plain', x, T, z, 0.07, 4.6, '#e3e6e4', 6);
      B.box('bulb', x, T + 4.6, z, 0.5, 0.3, 0.5, '#fff');
    }
    for (const [x, z, w, d] of [
      [985, 1070, 14, 3],
      [1018, 1040, 3, 14],
      [962, 1004, 10, 3],
    ]) {
      B.box('plain', x, T, z, w + 0.5, 0.45, d + 0.5, '#d8cdb8');
      for (let i = 0; i < w * d * 1.6; i++)
        B.box(
          'plain',
          x + rkr(-w / 2, w / 2),
          T + 0.45,
          z + rkr(-d / 2, d / 2),
          0.32,
          rkr(0.12, 0.3),
          0.32,
          ['#c83a34', '#e9b832', '#5f7f3a', '#e8e2d8', '#6f8f44', '#b8487a'][(rk() * 6) | 0],
          'b',
        );
      solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2);
    }
    // wheel supports
    const wx = 992,
      wz = 1002;
    for (const s of [-1, 1])
      for (const f of [-1, 1]) {
        const a = [wx + f * 7, T, wz + s * 2.6],
          b = [wx, T + 16.4, wz + s * 1.1];
        for (const [u, v] of [
          [0.22, 0],
          [0, 0.22],
        ])
          for (const k of [-1, 1])
            B.quad(
              'white',
              [a[0] - u, a[1], a[2] - v],
              [a[0] + u, a[1], a[2] + v],
              [b[0] + u, b[1], b[2] + v],
              [b[0] - u, b[1], b[2] - v],
              [v * k, 0, u * k],
              '#f3f4f2',
            );
        solid(a[0] - 0.4, a[2] - 0.4, a[0] + 0.4, a[2] + 0.4);
      }
    B.box('plain', wx, T, wz, 9, 0.8, 4.6, '#cfd5d4');
    solid(wx - 4.5, wz - 2.3, wx + 4.5, wz + 2.3);
    put(B);
    const Wh = new THREE.Group(),
      N = new Batch(false),
      Rr = 14.4;
    for (const s of [-1, 1]) {
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.283,
          b = ((i + 1) / 40) * 6.283;
        for (const [r0, r1] of [
          [Rr - 0.25, Rr],
          [Rr - 1.7, Rr - 1.5],
        ])
          N.quad(
            'white',
            [Math.cos(a) * r0, Math.sin(a) * r0, s * 0.8],
            [Math.cos(b) * r0, Math.sin(b) * r0, s * 0.8],
            [Math.cos(b) * r1, Math.sin(b) * r1, s * 0.8],
            [Math.cos(a) * r1, Math.sin(a) * r1, s * 0.8],
            [0, 0, s],
            '#f7f7f5',
          );
      }
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * 6.283,
          c = Math.cos(a),
          n = Math.sin(a),
          t = 0.07;
        N.quad(
          'white',
          [n * t, -c * t, s * 0.9],
          [-n * t, c * t, s * 0.9],
          [c * Rr - n * t, n * Rr + c * t, s * 0.8],
          [c * Rr + n * t, n * Rr - c * t, s * 0.8],
          [0, 0, s],
          '#eef0ee',
        );
        N.box('bulb', c * Rr, n * Rr - 0.1, s * 0.85, 0.22, 0.22, 0.1, '#fff');
      }
    }
    N.box('plain', 0, -0.6, 0, 1.4, 1.2, 2.6, '#e9d9a8');
    put(N, Wh);
    Wh.position.set(wx, T + 16.4, wz);
    g.add(Wh);
    const pc = ['#c4302c', '#2c8a4d', '#1f62b8', '#eceeec', '#3a4043'].map((c) => {
      const K = new Batch(false),
        P = new THREE.Group();
      K.box('plain', 0, -2.3, 0, 1.5, 0.8, 1.5, c);
      K.box('cglass', 0, -1.5, 0, 1.45, 0.85, 1.45, '#fff');
      K.box('plain', 0, -0.65, 0, 1.6, 0.16, 1.6, c);
      K.box('plain', 0, -0.5, 0, 0.1, 0.5, 1.6, '#dfe3e2');
      for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) K.box('plain', a, -1.5, b, 0.08, 0.9, 0.08, c);
      put(K, P);
      return P;
    });
    C.wheel = {
      g: Wh,
      R: Rr,
      pods: Array.from({ length: 20 }, (_, i) => {
        const p = pc[i % 5].clone();
        g.add(p);
        return p;
      }),
      x: wx,
      y: T + 16.4,
      z: wz,
    };
  }
  g.traverse((o) => {
    if (o.isMesh && o.geometry.boundingSphere?.radius > 200) o.castShadow = false;
  });
  return g;
}
/* where the park's own walkers stroll: [x0, z0, x1, z1, height] */
const TOPWALK = [KT.cx - KT.hx + 48, KT.cz - KT.hz + 14, KT.cx + KT.hx - 4, KT.cz + KT.hz - 14, KT.TOP];
function moveKokTobe(time, C) {
  for (const c of cabins) {
    const o = gondolaAt(gondolaS(time + (c.i * GT.T) / KT.N), c.o),
      f = G.gon || G.p.top ? 1 : clamp(Math.hypot(o.x - G.p.x, o.z - G.p.z) / 130, 1, 2.3);
    c.g.scale.setScalar(f);
    /* a little larger from far away, so they read against the hill */ c.g.position.set(o.x, o.y, o.z);
    c.g.rotation.y = o.yaw;
    const open = o.end ? 1 : 0;
    c.open = lerp(c.open ?? open, open, 0.06);
    c.door.position.set(-0.07 * Math.min(1, c.open * 6), 0, c.open * 0.92);
  }
  const w = C.wheel;
  if (w) {
    const a = time * 0.055;
    w.g.rotation.z = a;
    w.pods.forEach((p, i) => {
      const t = a + (i / 20) * 6.283;
      p.position.set(w.x + Math.cos(t) * w.R, w.y + Math.sin(t) * w.R, w.z);
    });
  }
}

export { KT, hillH, cableY, cabins, buildKokTobe, TOPWALK, moveKokTobe };
