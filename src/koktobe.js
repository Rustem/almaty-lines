/* Almaty Lines - Kok-Tobe: the hill, the gondola from Lenina, and the park on top.
   Own simplified models. The line runs where the real one does (net.json), over the real ground, up to the levelled
   summit. The tower is in koktobe-tower.js, the park of today in koktobe-park.js, the cable car of 1967 in cable1967.js. */
import * as THREE from 'three';
import { clamp, lerp } from './math.js';
import { Batch, canvasTex, dress, solid } from './city.js';
import { H as ground, KERB, level, map, net } from './map.js';
import { W as here } from './world.js';
import { YEAR } from './era.js';
import { CLOCK, buildTower, glowing, tube } from './koktobe-tower.js';
import { APPLE_AT, PARK_PARTS, PARK_TREES, buildPark, parkMats, turnWheel } from './koktobe-park.js';
import { OLD, build1967, ropeY, shuttle, supports1967, top1967 } from './cable1967.js';

/* KT is where everything is in the city; cx, cz, hx, hz: the levelled summit you can walk on */
const line = net.gondola[0].map((v) => v / 10),
  KT = {
    hx: 62,
    hz: 52,
    A: line.slice(0, 2),
    B: line.slice(-2),
    R: 2.9,
    N: 34,
    HANG: 4.35,
    room: [0.55, 0.42],
    exit: 2.5,
    speed: 8,
    name: 'gondola',
  };
if (YEAR < 2015) Object.assign(KT, OLD, { old: true }); // the first cable car, 1967 to 2014
if (ground(...KT.A) > ground(...KT.B)) [KT.A, KT.B] = [KT.B, KT.A];
if (KT.old) Object.assign(KT, { cx: KT.B[0] + 36, cz: KT.B[1] + 28 });
else Object.assign(KT, { cx: 2666.3, cz: 2449.1, hx: 50, hz: 80.9 }); // from the north lookout to the bronze group
{
  const dx = KT.B[0] - KT.A[0],
    dz = KT.B[1] - KT.A[1];
  KT.L = Math.hypot(dx, dz);
  KT.d = [dx / KT.L, dz / KT.L];
  KT.r = [-KT.d[1], KT.d[0]];
  KT.yaw = Math.atan2(dx, dz);
  KT.TOP = 0.3; // the paving, above the ground
  KT.BASE = ground(...KT.B);
  const pad = [KT.cx - KT.hx, KT.cz - KT.hz, KT.cx + KT.hx, KT.cz + KT.hz];
  level(...pad, KT.BASE);
  here.pad = [...pad, KT.TOP];
}
/* the cable: supports (distance along, height) with a gentle sag between them */
const cableSup = (() => {
  const L = KT.L,
    g = (w) => ground(KT.A[0] + KT.d[0] * w, KT.A[1] + KT.d[1] * w),
    // the boarding floor is level, at the highest ground under it
    floor = Math.max(
      ...[-6, 0, 6, 12, 16].flatMap((w) =>
        [-3.8, 0, 3.8].map((e) => ground(KT.A[0] + KT.d[0] * w + KT.r[0] * e, KT.A[1] + KT.d[1] * w + KT.r[1] * e)),
      ),
    ),
    y0 = floor + KERB + 0.1 + KT.HANG,
    y1 = KT.BASE + KT.TOP + 0.06 + KT.HANG,
    old = KT.old && supports1967(L, g, y0, y1),
    n = Math.round((L - 100) / 165),
    S = [
      [-30, y0],
      [11, y0],
    ];
  if (old) return old;
  for (let i = 0; i <= n; i++) {
    const w = 52 + ((L - 118) * i) / n;
    S.push([w, g(w) + (i && i < n ? 19 : 15)]);
  }
  S.push([L - 38, y1], [L + 30, y1]);
  // estimated pylons: raise them until the cabins clear the ground and the houses under the line
  for (let t = 0; t < 60; t++)
    for (let i = 2; i < S.length - 3; i++) {
      const [a, p] = S[i],
        [b, q] = S[i + 1];
      for (let w = a; w <= b; w += 6) {
        const u = (w - a) / (b - a),
          y = lerp(p, q, u) - (b - a) * 0.07 * u * (1 - u);
        if (y - KT.HANG - g(w) < 9) {
          if (i > 2) S[i][1] += 0.5;
          if (i + 1 < S.length - 3) S[i + 1][1] += 0.5;
          break;
        }
      }
    }
  return S;
})();
/* how far along the line each pylon stands (the ends of cableSup are inside the stations) */
const PYLONS = cableSup.slice(2, -2).map(([w]) => w);
const APPLE = APPLE_AT; // for its sound
function cableY(w) {
  if (KT.old) return ropeY(cableSup, w);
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
let farCabins; // every cabin farther than CLOSE, in one draw call
const CLOSE = 120;
/* a cabin from afar: the same outline with dark windows and no inside. White parts take the cabin's own colour. */
function farCabin(mat) {
  const B = new Batch(false),
    f = -KT.HANG,
    y = [f, f + 0.75, f + 1.1, f + 2.2],
    X = [0.78, 1.02, 1.05, 0.8],
    Z = [0.85, 1.06, 1.08, 0.88],
    at = (i, sx, sz) => [sx * X[i], y[i], sz * Z[i]];
  for (let i = 0; i < 3; i++)
    for (const s of [-1, 1]) {
      const c = i ? '#39424a' : '#fff';
      B.quad('m', at(i, -1, s), at(i, 1, s), at(i + 1, 1, s), at(i + 1, -1, s), [0, 0, s], c);
      B.quad('m', at(i, s, -1), at(i, s, 1), at(i + 1, s, 1), at(i + 1, s, -1), [s, 0, 0], c);
    }
  B.box('m', 0, y[3], 0, 1.7, 0.12, 1.86, '#fff');
  B.box('m', 0, f - 0.06, 0, 1.6, 0.07, 1.74, '#777');
  B.box('m', 0, y[3] + 0.1, -0.25, 0.13, -y[3] - 0.1, 0.13, '#9aa2a4', 'b');
  const m = new THREE.InstancedMesh(B.build({ m: mat }, new THREE.Group())[0].geometry, mat, KT.N);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  return m;
}
/* mapped buildings left out of the streamed city because they are modelled here: the parts of the tower, and today's park */
const TOWER_PARTS = Array.from({ length: 17 }, (_, i) => 'w' + (1369180473 + i)).concat(
  KT.old ? [] : [...PARK_PARTS, 'w51155893'],
);

function buildKokTobe(C) {
  const { world, M, hazy, leaf, crown, trunk, scatter, spray, barkM, touch, FAR } = C,
    g = new THREE.Group();
  world.add(g);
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
  if (!KT.old) {
    const lit = ({ gloss, ...o }) =>
      gloss
        ? hazy(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9a8f80, shininess: 45, ...o }))
        : hazy(dress(L(o), 'plain', 0.6));
    Object.assign(H, parkMats(lit));
    // the mirror glass of the lower station; a third of its panes are lit in the evening (estimated)
    // the paving lies in the light of the park's lamps
    glowing(H.pave, 'lit', 'e=diffuseColor.rgb*vec3(1.,.6,.32)*.3;');
    H.hall = glowing(
      hazy(H.tint.clone()),
      'hall',
      'vec2 k=floor(vec2(dot(vL.xz,vec2(.55,-.83))*.45,vL.y*.36));e=vec3(1.,.62,.32)*.3*step(.66,fract(sin(dot(k,vec2(12.98,78.23)))*43758.5));',
    );
    H.hall.color.set(0x3a4d60);
  }
  C.H = H;
  const put = (B, parent = g, opt) => B.build(H, parent, opt),
    T = KT.TOP;

  const deco = [[], [], []];
  if (!KT.old) for (const [x, z, k, s] of PARK_TREES) deco[k].push([x, z, s, x, T, 0xffffff]);
  else
    for (const [x, z, k, s] of [
      [-56, 46, 2, 0.8],
      [-46, 48, 2, 1],
      [-32, 47, 2, 0.75],
      [56, -46, 2, 1],
      [58, -33, 2, 0.8],
      [56, 46, 0, 0.8],
      [42, 48, 0, 0.75],
      [24, 48, 0, 0.8],
      [7, 48, 2, 0.9],
      [-12, 47, 0, 0.8],
      [57, 9, 0, 0.8],
      [57, 26, 2, 0.9],
      [-58, 4, 0, 0.7],
      [38, -2, 0, 0.7],
      [-11, -46, 0, 0.7],
    ])
      deco[k].push([KT.cx + x, KT.cz + z, s, KT.cx + x, T, 0xffffff]);
  const hl = [hazy(leaf('#7d9448', spray[0], '.010')), null, hazy(leaf('#4f7560', spray[1], '.004'))];
  C.hillLeaf = hl;
  for (const k of [0, 2]) {
    const all = deco[k];
    scatter(all, [
      [crown(k, touch ? 26 : 36), hl[k], -999, 60, 1],
      [crown(k, 12), hl[k], 60, 5000, 0],
    ]);
    scatter(
      all.map((t) => t.slice(0, 5)),
      [[trunk(k), barkM, -999, 120, 1]],
    );
  }

  g.add(buildTower());

  if (KT.old) {
    build1967({ KT, put, g, S: cableSup, cableY, cabins, T });
    top1967({ KT, put, T });
    return g;
  }

  /* ---- both stations: the wheel, its machinery and the lamps; built along local z ---- */
  function works(B, z0) {
    const cy = KT.HANG + 0.1;
    B.box('plain', 0, cy + 0.25, -2.5, 3.2, 0.75, 15, '#8d979b');
    B.box('plain', 0, cy + 1, -2.5, 2.4, 0.4, 13, '#6f787b');
    B.cyl('plain', 0, 0, 0, 0.55, cy + 0.3, '#8d979b', 10);
    B.cyl('plain', 0, 0, -8, 0.4, cy + 0.3, '#8d979b', 10);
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
      '#59626c',
    );
    for (const s of [-1, 1]) {
      for (let z = -9; z < 0; z += 1) B.cyl('plain', s * KT.R, cy + 0.1, z, 0.12, 0.14, '#333', 6);
      for (let z = z0 + 3; z < 8; z += 3.4) B.box('bulb', s * 4.4, 6, z, 0.25, 0.1, 1.5, '#fff');
      B.box('plain', s * 6.6, 0, 2, 0.5, 0.45, 5, '#a8743f');
      B.box('gold', s * (KT.R + 1.7), 0.01, -2, 0.12, 0.02, 13, '#ffcf3a', 'b');
    }
  }
  /* local x, z of a station to the world */
  const placed = (S, cx, cz, y, yaw) => {
      S.position.set(cx, ground(cx, cz) + y, cz);
      S.rotation.y = yaw;
      g.add(S);
      const c = Math.cos(yaw),
        n = Math.sin(yaw);
      solid(cx - 0.6, cz - 0.6, cx + 0.6, cz + 0.6);
      return (x, z) => [cx + x * c + z * n, cz - x * n + z * c];
    },
    barrier = (a, b, r = 0.35) => {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (r * 2)) || 1;
      for (let i = 0; i <= n; i++) {
        const x = lerp(a[0], b[0], i / n),
          z = lerp(a[1], b[1], i / n);
        solid(x - r, z - r, x + r, z + r);
      }
    };
  /* upper station: a wide white barrel roof on grey posts, grey boards along the sides (photos of 2021 and 2023; the ends
     and the inside are estimated) */
  {
    const B = new Batch(false),
      S = new THREE.Group(),
      W = 8.6,
      z0 = -19,
      z1 = 9,
      foot = 4.2,
      rise = 4.4,
      n = 12,
      P = (t, k = 1) => {
        const a = Math.PI * t;
        return [Math.cos(a) * (W + 0.7) * k, foot + Math.sin(a) * rise * k];
      };
    for (let i = 0; i < n; i++) {
      const p = P(i / n),
        k = P((i + 1) / n),
        u = P(i / n, 0.95),
        v = P((i + 1) / n, 0.95),
        out = [p[0] + k[0], p[1] + k[1] - foot * 2, 0];
      B.quad(
        'plain',
        [...p, z0 - 1],
        [...k, z0 - 1],
        [...k, z1 + 1],
        [...p, z1 + 1],
        out,
        i % 2 ? '#f0f3f3' : '#f6f8f8',
      );
      B.quad('plain', [...u, z0 - 1], [...v, z0 - 1], [...v, z1 + 1], [...u, z1 + 1], [-out[0], -out[1], 0], '#cfd6d8');
      for (const z of [z0 - 1, z1 + 1]) {
        const s = [0, 0, z < 0 ? -1 : 1];
        B.quad('plain', [...p, z], [...k, z], [...v, z], [...u, z], s, '#f6f7f6');
        if (z > 0 || i < 3 || i > 8)
          B.quad(
            'tint',
            [u[0], foot + 1.6, z - s[2] * 0.4],
            [v[0], foot + 1.6, z - s[2] * 0.4],
            [v[0], Math.max(foot + 1.6, v[1]), z - s[2] * 0.4],
            [u[0], Math.max(foot + 1.6, u[1]), z - s[2] * 0.4],
            s,
            '#fff',
          );
      }
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 9; k++)
        B.box('plain', s * W, 0.5 + k * 0.42, (z0 + z1) / 2, 0.24, 0.4, z1 - z0, k % 2 ? '#a3a9ac' : '#aeb4b7');
      B.box('plain', s * W, -0.3, (z0 + z1) / 2, 0.3, 0.8, z1 - z0, '#b7b3aa');
      for (let z = z0; z <= z1; z += 4.666) {
        B.box('plain', s * (W + 0.15), 0, z, 0.5, foot + 0.3, 0.5, '#8f999d');
        B.box('plain', s * (W + 0.15), -0.2, z, 0.9, 0.7, 0.9, '#b7b3aa');
      }
    }
    works(B, z0);
    put(B, S);
    const w = placed(S, KT.B[0], KT.B[1], T, KT.yaw);
    for (const s of [-1, 1]) barrier(w(s * W, z0), w(s * W, z1), 0.4);
  }
  /* lower station: a box of dark mirror glass on its mapped outline, 42 by 32 m, 17 m high. The front follows the photo of
     2019; the other sides, the inside and the lights are estimated. The cabins leave through the back. */
  {
    const B = new Batch(false),
      S = new THREE.Group(),
      M = new Batch(false),
      yaw = KT.yaw + Math.PI;
    works(B, -9);
    put(B, S);
    placed(S, KT.A[0], KT.A[1], 0.15, yaw);
    const P = [
        [1267.3, 1479.1],
        [1277.4, 1464.2],
        [1312.1, 1486.9],
        [1299, 1508.1],
        [1287.8, 1509.2],
        [1270.9, 1497],
      ],
      n = P.length,
      low = Math.min(...P.map((p) => ground(...p))) - 0.6,
      y0 = Math.max(...P.map((p) => ground(...p))) + 0.2,
      y1 = y0 + 17,
      // the north corner leans out towards the top
      lean = (i, y) => {
        const k = i === 1 ? (0.09 * (y - y0)) / Math.SQRT2 : 0;
        return [P[i][0] + k, y, P[i][1] - k];
      },
      // each wall: openings as [from, to, height] in metres along it
      holes = { 0: [[9.2, 14.4, 3.4]], 2: [[6.5, 18.5, 9.5]] },
      rows = [0, 3.6, 4.4, 7, 9.4, 10.6, 13.2, 14.4, 17];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = P[i],
        b = P[j],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        out = [b[1] - a[1], 0, a[0] - b[0]].map((v) => v / l),
        at = (u, y, d = 0) => {
          const p = lean(i, y),
            q = lean(j, y);
          return [0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * (u / l) + out[k] * d);
        },
        face = (m, u0, v0, u1, v1, d, c) =>
          M.quad(m, at(u0, v0, d), at(u1, v0, d), at(u1, v1, d), at(u0, v1, d), out, c);
      let from = 0;
      for (const [u0, u1, h] of holes[i] || []) {
        face('hall', from, low, u0, y0 + h, 0, '#fff');
        face('hall', from, y0 + h, u1, y1, 0, '#fff');
        for (const [v0, v1] of [
          [u0 - 0.12, u0 + 0.12],
          [u1 - 0.12, u1 + 0.12],
        ])
          face('plain', v0, low, v1, y0 + h, 0.1, '#3a3f45');
        face('plain', u0, y0 + h - 0.2, u1, y0 + h + 0.2, 0.1, '#3a3f45');
        barrier(
          a,
          at(u0, 0).filter((_, k) => k !== 1),
        );
        from = u1;
        barrier(
          at(u1, 0).filter((_, k) => k !== 1),
          b,
        );
      }
      if (!holes[i]) barrier(a, b);
      face('hall', from, low, l, y1, 0, '#fff');
      const inHole = (u, y) => (holes[i] || []).some(([p, q, h]) => u > p && u < q && y < y0 + h),
        k = Math.round(l / 2.25);
      // the inside of the walls
      for (const [p, q, v] of holes[i]
        ? [
            [0, holes[i][0][0], low],
            [holes[i][0][1], l, low],
            [holes[i][0][0], holes[i][0][1], y0 + holes[i][0][2]],
          ]
        : [[0, l, low]])
        M.quad(
          'cglass',
          at(p, v, -0.1),
          at(q, v, -0.1),
          at(q, y0 + 9.4, -0.1),
          at(p, y0 + 9.4, -0.1),
          out.map((o) => -o),
        );
      for (let e = 0; e <= k; e++) {
        const u = (l * e) / k,
          v = holes[i]?.[0];
        face('plain', u - 0.045, inHole(u, y0) ? y0 + v[2] : low, u + 0.045, y1, 0.05, '#59626c');
      }
      for (const r of rows)
        if (r && r < 17) {
          const v = holes[i]?.[0];
          if (v && r < v[2]) {
            face('plain', 0, y0 + r - 0.04, v[0], y0 + r + 0.04, 0.05, '#59626c');
            face('plain', v[1], y0 + r - 0.04, l, y0 + r + 0.04, 0.05, '#59626c');
          } else face('plain', 0, y0 + r - 0.04, l, y0 + r + 0.04, 0.05, '#59626c');
        }
      face('plain', -0.1, y1 - 0.1, l + 0.1, y1 + 0.35, 0.14, '#4a525a');
      // railing round the roof
      for (const h of [0.75, 1.2]) tube(M, 'plain', at(0, y1 + h, -0.4), at(l, y1 + h, -0.4), 0.03, 0.03, '#aeb4b7', 3);
      for (let u = 0; u < l; u += 3)
        tube(M, 'plain', at(u, y1 + 0.2, -0.4), at(u, y1 + 1.2, -0.4), 0.03, 0.03, '#aeb4b7', 3);
      if (i === 0) {
        // six slanting white rods, a thin canopy over the doors, and the name of the hill on the roof
        for (const u of [1.6, 4, 6.4, 10.4, 12.8, 15.2])
          tube(M, 'plain', at(u, y0 + 4.5, 0.5), at(u - 1, y0 + 9.2, 0.35), 0.06, 0.06, '#e3e6e8', 4);
        M.quad(
          'plain',
          at(-0.5, y0 + 3.9),
          at(l + 0.4, y0 + 3.9),
          at(l + 0.4, y0 + 3.9, 3),
          at(-0.5, y0 + 3.9, 3),
          [0, -1, 0],
          '#6b7278',
        );
        M.quad(
          'plain',
          at(-0.5, y0 + 4.15),
          at(l + 0.4, y0 + 4.15),
          at(l + 0.4, y0 + 4.15, 3),
          at(-0.5, y0 + 4.15, 3),
          [0, 1, 0],
          '#3a3f45',
        );
        face('plain', -0.5, y0 + 3.9, l + 0.4, y0 + 4.15, 3, '#3a3f45');
        const red = '#a85a70',
          o = (u, y) => at(u, y1 + y, -1.2),
          line = (a, b) => tube(M, 'plain', o(...a), o(...b), 0.07, 0.07, red, 4);
        const x = 3.1;
        line([x - 2, 4.6], [x + 5, 2.9]);
        line([x, 4.1], [x, 3]);
        const hex = [
          [x - 0.7, 3],
          [x + 0.7, 3],
          [x + 1.05, 1.9],
          [x + 0.7, 0.7],
          [x - 0.7, 0.7],
          [x - 1.05, 1.9],
        ];
        hex.forEach((h, k) => line(h, hex[(k + 1) % 6]));
        line([x - 1.05, 1.9], [x + 1.05, 1.9]);
        const t = canvasTex(512, 160, (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.fillStyle = '#4f9155';
            c.font = 'italic 800 118px Georgia,serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText('Көк Төбе', w / 2, h / 2 + 6, 490);
          }),
          s = new THREE.Mesh(
            new THREE.PlaneGeometry(9.2, 2.9),
            new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, fog: false }),
          );
        s.position.set(...o(10.6, 2));
        s.rotation.y = Math.atan2(out[0], out[2]);
        g.add(s);
        for (const u of [7, 9.4, 11.8, 14.2]) tube(M, 'plain', o(u, 0.2), o(u, 0.9), 0.04, 0.04, '#8d979b', 3);
      }
    }
    // roof, and a ceiling with lamps over the hall
    for (const t of THREE.ShapeUtils.triangulateShape(
      P.map((p) => new THREE.Vector2(...p)),
      [],
    )) {
      const f = (y) => t.map((i) => lean(i, y)),
        [a, b, c] = f(y1),
        [d, e, h] = f(y0 + 9.4);
      M.quad('plain', a, b, c, c, [0, 1, 0], '#9a9d9b');
      M.quad('plain', d, e, h, h, [0, -1, 0], '#c9cecf');
    }
    M.at(KT.A[0], KT.A[1], yaw);
    for (const x of [-9, 0, 9]) for (const z of [-8, 0, 8, 16]) M.box('bulb', x, y0 + 9.25, z, 0.3, 0.1, 3, '#fff');
    M.at();
    put(M);
  }

  /* ---- pylons and ropes ---- */
  {
    const B = new Batch(false),
      at = (w, side = 0) => [KT.A[0] + KT.d[0] * w + KT.r[0] * side, KT.A[1] + KT.d[1] * w + KT.r[1] * side];
    for (const [w, y] of cableSup.slice(2, -2)) {
      const [x, z] = at(w),
        b = ground(x, z) - 1;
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
      // the head turns with the line; all pylons and ropes are one mesh, plus one for the lamps
      B.at(x, z, KT.yaw);
      B.box('plain', 0, y + 0.75, 0, KT.R * 2 + 2.6, 0.5, 0.6, '#8b9598');
      for (const s of [-1, 1]) {
        B.box('plain', s * KT.R, y + 0.08, 0, 0.22, 0.2, 4.4, '#6d777a');
        B.box('plain', s * (KT.R + 0.8), y + 0.85, 0, 0.8, 0.06, 5, '#a7afb1');
        for (let i = -2; i <= 2; i += 0.8) B.box('plain', s * KT.R, y - 0.02, i, 0.14, 0.3, 0.3, '#2e3335');
      }
      B.box('bulb', 0, y + 1.5, 0, 0.4, 0.4, 0.4, '#fff');
      B.at();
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
    g.add(
      new THREE.LineSegments(
        G,
        new THREE.LineBasicMaterial({ color: 0x2b3033, fog: false, transparent: true, opacity: 0.4 }),
      ),
    );
  }

  /* ---- the cabins. y = 0 is the rope ---- */
  const cols = ['#1b66c4', '#d5d9da', '#1b66c4', '#1b66c4', '#d5d9da'], // blue and silver: the photos of 2021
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
    cabins.push({ g: G, door: D, i, o: {}, tint: new THREE.Color(cols[i % 5]) });
  }
  farCabins = farCabin(H.white);
  for (const c of cabins) farCabins.setColorAt(c.i, c.tint); // makes room for the colours
  farCabins.count = 0;
  g.add(farCabins);

  /* ---- the park on top ---- */
  const top = buildPark({
    put,
    H,
    pad: [KT.cx - KT.hx, KT.cz - KT.hz, KT.cx + KT.hx, KT.cz + KT.hz],
    base: KT.BASE + T,
  });
  C.wheel = top.wheel;
  world.add(top.g);
  for (const q of [g, top.g])
    q.traverse((o) => {
      if (o.isMesh && o.geometry.boundingSphere?.radius > 200) o.castShadow = false;
    });
  return g;
}
/* where the park's own walkers stroll: [x0, z0, x1, z1, height] */
const TOPWALK = KT.old
  ? [KT.cx - KT.hx + 48, KT.cz - KT.hz + 14, KT.cx + KT.hx - 4, KT.cz + KT.hz - 14, KT.TOP]
  : [2652, 2397, 2697, 2462, KT.TOP];
const _at = new THREE.Matrix4(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _up = new THREE.Vector3(0, 1, 0);
function moveKokTobe(time, C) {
  const eye = C.cam.position;
  let n = 0;
  for (const c of cabins) {
    const o = KT.old ? shuttle(time, c.i, KT, cableY, c.o) : gondolaAt(gondolaS(time + (c.i * GT.T) / KT.N), c.o),
      // a little larger from far away, so they read against the hill
      f = G.gon || G.p.top ? 1 : clamp(Math.hypot(o.x - G.p.x, o.z - G.p.z) / 130, 1, 2.3),
      open = o.end ? 1 : 0;
    c.open = lerp(c.open ?? open, open, 0.06);
    c.g.visible = Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z) < CLOSE || !farCabins || G.gon?.c === c; // the two of 1967 are always whole
    _p.set(o.x, o.y, o.z);
    if (c.g.visible) {
      c.g.scale.setScalar(f);
      c.g.position.copy(_p);
      c.g.rotation.y = o.yaw;
      c.door.position.set(-0.07 * Math.min(1, c.open * 6), 0, c.open * 0.92);
    } else {
      farCabins.setColorAt(n, c.tint);
      farCabins.setMatrixAt(n++, _at.compose(_p, _q.setFromAxisAngle(_up, o.yaw), _s.setScalar(f)));
    }
  }
  if (farCabins) {
    farCabins.count = n;
    farCabins.instanceMatrix.needsUpdate = farCabins.instanceColor.needsUpdate = true;
  }
  CLOCK.value = time;
  if (C.wheel) turnWheel(C.wheel, time);
}

export { KT, TOWER_PARTS, PYLONS, APPLE, cableY, cabins, buildKokTobe, TOPWALK, moveKokTobe };
