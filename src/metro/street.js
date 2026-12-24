/* Almaty Lines - metro entrances in the street, on their real places (data/facts/metro-entrances.json).
   Each is a well cut out of the ground (see ground() in chunks.js) with a stair down to glass doors.
   Looks: 'glass' is the big tilted green roof on reference/metro-auezov-theatre/entrance-butler-2014.jpg; 'pavilion' is
   Zhibek Zholy, entrance-butler-2014.jpg. 'roof' and 'open' are ESTIMATED: nobody has shown us a photo. */
import * as THREE from 'three';
import facts from '../../data/facts/metro-entrances.json';
import { Batch, canvasTex } from '../city.js';
import { H, KERB, map } from '../map.js';
import { NIGHT } from '../light.js';
import { W, solid } from '../world.js';
import { bar } from './kit.js';
import { LINE, OPEN } from './line.js';

const STEP = 0.15,
  TREAD = 0.33,
  FLIGHT = 17,
  DROP = STEP * FLIGHT * 2;
/* roofs that OpenStreetMap has as buildings: the game draws its own, or none before the metro existed */
export const REPLACED = facts.entrances.map((d) => d.roof).filter(Boolean);
export const WAYS = []; // the entrances of the stations that are open

/* depth of the stair b metres in from the mouth */
const drop = (b) => {
  const f = FLIGHT * TREAD,
    t = b - 1;
  if (t < 0) return 0;
  if (t < f) return (t / f) * (DROP / 2);
  if (t < f + 1.3) return DROP / 2;
  if (t < f * 2 + 1.3) return DROP / 2 + ((t - f - 1.3) / f) * (DROP / 2);
  return DROP;
};
export function buildWays() {
  if (!OPEN) return;
  for (const st of LINE.stations)
    for (const d of st.doors) {
      const [x, z] = d.mouth,
        dx = d.back[0] - x,
        dz = d.back[1] - z,
        L = Math.hypot(dx, dz),
        w = { d, st, x, z, L, yaw: Math.atan2(dx, dz), pav: d.kind === 'pavilion' };
      w.c = Math.cos(w.yaw);
      w.s = Math.sin(w.yaw);
      w.base = H(x, z);
      w.hw = w.pav ? 2 : Math.min(2.6, d.roof_w / 2 - 0.9);
      w.back = w.pav ? 1.2 : Math.min(L - 0.4, 17.6); // where the doors are
      w.R = L + 8;
      const out = (a, b) => [x + a * w.c + b * w.s, z - a * w.s + b * w.c];
      w.out = out;
      if (!w.pav) {
        const e = w.back + 0.25;
        w.hole = [out(-w.hw, 0.9), out(w.hw, 0.9), out(w.hw, e), out(-w.hw, e)];
        W.wells.push(w);
        // parapets
        for (let b = 0.3; b < w.back + 0.7; b += 0.35)
          for (const s of [-1, 1]) {
            const [X, Z] = out(s * (w.hw + 0.24), b);
            solid(X - 0.16, Z - 0.16, X + 0.16, Z + 0.16);
          }
        for (let a = -w.hw; a <= w.hw; a += 0.35) {
          const [X, Z] = out(a, w.back + 0.6);
          solid(X - 0.16, Z - 0.16, X + 0.16, Z + 0.16);
        }
      } else {
        // the block it stands in: a wall with the doorway left open
        for (let a = -10.2; a <= 7.2; a += 0.4)
          if (Math.abs(a) > 1.3) {
            const [X, Z] = out(-a, 0.35);
            solid(X - 0.2, Z - 0.2, X + 0.2, Z + 0.2);
          }
        for (const [a, b0, b1] of [
          [10.2, 0, 11],
          [-7.2, 0, 20],
        ])
          for (let b = b0; b < b1; b += 0.4) {
            const [X, Z] = out(a, b);
            solid(X - 0.2, Z - 0.2, X + 0.2, Z + 0.2);
          }
        W.wells.push(w);
      }
      WAYS.push(w);
    }
}
export const local = (w, x, z) => {
  const dx = x - w.x,
    dz = z - w.z;
  return [dx * w.c - dz * w.s, dx * w.s + dz * w.c];
};
/* height of the stair above the ground at x, z, or null outside every entrance; called through world.js */
W.wellAt = (x, z) => {
  for (const w of W.wells) {
    if (Math.abs(x - w.x) > w.R || Math.abs(z - w.z) > w.R) continue;
    const [a, b] = local(w, x, z);
    if (w.pav) {
      if (Math.abs(a) < 4.6 && b > -3.9 && b < 1.4)
        return w.base + KERB + Math.min(1.05, Math.max(0, (b + 3.7) * 0.5)) - H(x, z);
      continue;
    }
    if (Math.abs(a) <= w.hw + 0.02 && b > 0 && b < w.back + 0.25) return w.base + KERB - drop(b) - H(x, z);
  }
  return null;
};
/* the walker near an entrance: keeps them between the walls of the stair; returns the entrance once they reach the doors */
export function stairWalk(p) {
  for (const w of W.wells) {
    if (Math.abs(p.x - w.x) > w.R || Math.abs(p.z - w.z) > w.R) continue;
    let [a, b] = local(w, p.x, p.z);
    if (w.pav) {
      if (Math.abs(a) < 1.4 && b > 0.15 && b < 2) return w;
      continue;
    }
    if (Math.abs(a) > w.hw + 0.1 || b < 0 || b > w.back + 0.6) continue;
    if (b > w.back - 0.55) return w;
    if (p.y < -0.6) {
      const m = w.hw - 0.4,
        q = Math.max(-m, Math.min(m, a));
      if (q !== a) [p.x, p.z] = w.out(q, b);
    }
  }
  return null;
}

let mats;
function material() {
  if (mats) return mats;
  const names = LINE.stations.map((s) => s.n);
  mats = {
    // our own round sign: a red M on white with a blue and gold foot
    msign: new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      map: canvasTex(
        256,
        256,
        (g) => {
          g.clearRect(0, 0, 256, 256);
          g.fillStyle = '#d9a83a';
          g.beginPath();
          g.arc(128, 128, 126, 0.32, Math.PI - 0.32);
          g.fill();
          g.fillStyle = '#1f5cb0';
          g.beginPath();
          g.arc(128, 124, 122, 0.3, Math.PI - 0.3);
          g.fill();
          g.fillStyle = '#c8232c';
          g.beginPath();
          g.arc(128, 116, 112, 0, 7);
          g.fill();
          g.fillStyle = '#fff';
          g.beginPath();
          g.arc(128, 116, 101, 0, 7);
          g.fill();
          g.fillStyle = '#c8232c';
          g.font = '800 138px Unbounded,Arial';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText('M', 128, 122);
        },
        false,
      ),
    }),
    mnames: new THREE.MeshBasicMaterial({
      map: canvasTex(
        1024,
        128 * names.length,
        (g, w) =>
          names.forEach((n, i) => {
            g.fillStyle = '#1c4f97';
            g.fillRect(0, i * 128, w, 128);
            g.fillStyle = '#fff';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = '700 62px "Golos Text",Arial';
            g.fillText(n.kk.toUpperCase() + ' БЕКЕТІ', w / 2, i * 128 + 46, w - 60);
            g.font = '500 32px "Golos Text",Arial';
            g.fillText(`${n.ru}   ·   ${n.en}`, w / 2, i * 128 + 102, w - 60);
          }),
        false,
      ),
    }),
    // raised gold letters over the doors of Zhibek Zholy
    mgold: new THREE.MeshLambertMaterial({
      transparent: true,
      alphaTest: 0.4,
      map: canvasTex(
        1024,
        256,
        (g, w) => {
          g.clearRect(0, 0, w, 256);
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const t = (s, x, y, px, m) => {
            g.font = `800 ${px}px "Golos Text",Arial`;
            g.fillStyle = '#5d4a22';
            g.fillText(s, x + 3, y + 3, m);
            g.fillStyle = '#c9ac68';
            g.fillText(s, x, y, m);
          };
          t('Алматы метрополитені', 512, 36, 44, 700);
          t('ЖІБЕК ЖОЛЫ', 512, 106, 88, 760);
          t('БЕКЕТІ', 512, 170, 44, 300);
          t('ЖИБЕК ЖОЛЫ', 210, 218, 46, 380);
          t('ZHIBEK ZHOLY', 814, 218, 46, 380);
        },
        false,
      ),
    }),
    mglass: new THREE.MeshLambertMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    mlight: new THREE.MeshBasicMaterial({ vertexColors: true }),
    mwarm: warm(),
  };
  return mats;
}
/* light from inside, painted: a soft round spot added over what is there, nothing by day. No real lamps */
function warm() {
  const m = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    map: canvasTex(
      64,
      64,
      (g) => {
        const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        for (const [t, c] of [
          [0, '#fff'],
          [0.45, '#999'],
          [0.75, '#333'],
          [1, '#000'],
        ])
          q.addColorStop(t, c);
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 64);
      },
      false,
    ),
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = NIGHT; // the same number that lights the windows of the city
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a*=uNight;');
  };
  return m;
}
/* a patch of that light on any flat piece: `at` says where a corner falls in the spot, 0 its middle, 1 its rim */
function glow(B, pts, n, c, at) {
  B.quad(
    'mwarm',
    ...pts,
    n,
    c,
    pts.flatMap((q) => at(q).map((v) => 0.5 + v / 2)),
  );
}
/* draws the entrances that stand in this chunk */
export function plantWays(c, g, M) {
  for (const w of WAYS) {
    if (Math.floor(w.x / map.chunk) !== c.i || Math.floor(w.z / map.chunk) !== c.j) continue;
    const B = new Batch(false).at(w.x, w.z, w.yaw);
    B.lift = () => w.base;
    w.pav ? pavilion(B, w) : stair(B, w);
    for (const m of B.build({ ...M, ...material() }, g)) {
      m.matrixAutoUpdate = false;
      if (m.material.transparent) m.castShadow = false;
    }
  }
}
const row = (w) => {
  const n = LINE.stations.length,
    i = w.st.k;
  return [0, 1 - (i + 1) / n, 1, 1 - i / n];
};
/* picture on an upright plate; f -1 faces the street (out of the mouth), 1 faces in */
const plate = (B, m, x, y, z, w, h, f, uv = [0, 0, 1, 1], c = '#fff') => {
  const d = (f * w) / 2,
    [a, b, e, g] = uv;
  B.quad(m, [x - d, y, z], [x + d, y, z], [x + d, y + h, z], [x - d, y + h, z], [0, 0, f], c, [a, b, e, b, e, g, a, g]);
};
function roundel(B, x, y, z, s = 1.25) {
  plate(B, 'msign', x, y, z, s, s, -1);
  plate(B, 'msign', x, y, z + 0.02, s, s, 1);
}
const GRANITE = '#8a6a58',
  TUBE = '#c4cabb',
  STEELC = '#c6cbcd';
function stair(B, w) {
  const { hw, back, d } = w,
    gy = (a, b) => {
      const [x, z] = w.out(a, b);
      return H(x, z) - w.base + KERB;
    },
    k = KERB,
    glass = d.kind === 'glass',
    wallC = glass ? '#9aa79a' : '#b09a8c', // grey-green on the photo; pinkish-brown slabs on the Raiymbek one
    deep = k - DROP;
  // treads
  for (let i = 0; i < FLIGHT * 2; i++) {
    const second = i >= FLIGHT ? 1.3 : 0,
      z = 1 + i * TREAD + second,
      y = k - i * STEP;
    B.quad('plain', [-hw, y - STEP, z], [hw, y - STEP, z], [hw, y, z], [-hw, y, z], [0, 0, 1], '#5d5753');
    B.quad(
      'plain',
      [-hw, y - STEP, z],
      [hw, y - STEP, z],
      [hw, y - STEP, z + TREAD],
      [-hw, y - STEP, z + TREAD],
      [0, 1, 0],
      '#77706a',
    );
    B.quad(
      'plain',
      [-hw, y - STEP + 0.004, z + TREAD - 0.05],
      [hw, y - STEP + 0.004, z + TREAD - 0.05],
      [hw, y - STEP + 0.004, z + TREAD],
      [-hw, y - STEP + 0.004, z + TREAD],
      [0, 1, 0],
      '#aaa59c',
    );
  }
  const mid = 1 + FLIGHT * TREAD,
    foot = 1 + FLIGHT * 2 * TREAD + 1.3;
  B.quad(
    'plain',
    [-hw, k - DROP / 2, mid],
    [hw, k - DROP / 2, mid],
    [hw, k - DROP / 2, mid + 1.3],
    [-hw, k - DROP / 2, mid + 1.3],
    [0, 1, 0],
    '#8d8780',
  );
  B.quad(
    'plain',
    [-hw, deep, foot],
    [hw, deep, foot],
    [hw, deep, back + 0.3],
    [-hw, deep, back + 0.3],
    [0, 1, 0],
    '#8d8780',
  );
  B.quad('plain', [-hw, k, 0], [hw, k, 0], [hw, k, 1], [-hw, k, 1], [0, 1, 0], '#a39c93');
  // the granite starts half a metre below the ground, on one straight line along each side and across the back
  const z0 = 0.1,
    z1 = back + 0.8,
    PARAPET = 1.45,
    side = (s) => s * (hw + 0.34),
    foot0 = (s, z) => {
      const p = gy(side(s), z0),
        q = gy(side(s), z1);
      return p + ((q - p) * (z - z0)) / (z1 - z0) - 0.5;
    };
  for (const s of [-1, 1]) {
    const x = s * hw,
      o = side(s);
    // the wall of the well, in slabs with dark joints, up behind the foot of the granite
    const j = x + s * 0.03,
      f = x - s * 0.03;
    B.quad(
      'plain',
      [j, deep, 0.9],
      [j, deep, back + 0.3],
      [j, foot0(s, back + 0.3) + 0.1, back + 0.3],
      [j, foot0(s, 0.9) + 0.1, 0.9],
      [-s, 0, 0],
      '#4c4a46',
    );
    for (let q = 0.9; q < back + 0.25; q += 1.6) {
      const e = Math.min(back + 0.25, q + 1.58);
      B.quad(
        'plain',
        [x, deep, q],
        [x, deep, e],
        [x, foot0(s, e) + 0.1, e],
        [x, foot0(s, q) + 0.1, q],
        [-s, 0, 0],
        wallC,
      );
    }
    // granite parapet: its inner face stands 3 cm in front of the slabs, so the two never share a plane
    const a0 = foot0(s, z0),
      a1 = foot0(s, z1),
      t0 = a0 + PARAPET,
      t1 = a1 + PARAPET;
    B.quad('plain', [o, a0, z0], [o, a1, z1], [o, t1, z1], [o, t0, z0], [s, 0, 0], GRANITE);
    B.quad('plain', [f, a0, z0], [f, a1, z1], [f, t1, z1], [f, t0, z0], [-s, 0, 0], GRANITE);
    B.quad(
      'plain',
      [f - s * 0.04, t0, z0],
      [f - s * 0.04, t1, z1],
      [o + s * 0.04, t1, z1],
      [o + s * 0.04, t0, z0],
      [0, 1, 0],
      '#a08070',
    );
    B.quad('plain', [f, a0, z0], [o, a0, z0], [o, t0, z0], [f, t0, z0], [0, 0, -1], GRANITE);
    // lamps along the wall
    for (const b of [4.6, 8, 12.6])
      B.box('mlight', x - s * 0.05, Math.min(k - drop(b) + 2.05, foot0(s, b) - 0.2), b, 0.08, 0.12, 1.1, '#ffe9c0');
    // handrails down the stair
    const h = (b) => k - drop(b) + 0.95;
    const pts = [1, mid, mid + 1.3, foot, back - 0.6];
    for (let i = 0; i + 1 < pts.length; i++)
      bar(B, 'plain', [x - s * 0.12, h(pts[i]), pts[i]], [x - s * 0.12, h(pts[i + 1]), pts[i + 1]], 0.055, STEELC);
  }
  // behind the head of the well
  const zf = back + 0.17,
    across = (z, up, x) => [-1, 1].map((s) => [s * x, foot0(s, z) + up, z]),
    head = (z, x, n) => {
      const [p, q] = across(z, 0, x),
        [u, v] = across(z, PARAPET, x);
      B.quad('plain', p, q, v, u, [0, 0, n], GRANITE);
    };
  head(zf, hw, -1);
  head(z1, hw + 0.34, 1);
  const [ca, cb] = across(zf - 0.04, PARAPET, hw - 0.07),
    [cc, cd] = across(z1, PARAPET, hw - 0.07);
  B.quad('plain', ca, cb, cd, cc, [0, 1, 0], '#a08070');
  // the doors: lit glass in steel frames under the station's name
  const dh = 2.35;
  B.quad(
    'plain',
    [-hw, deep + dh, back + 0.2],
    [hw, deep + dh, back + 0.2],
    [hw, foot0(1, back + 0.2) + 0.1, back + 0.2],
    [-hw, foot0(-1, back + 0.2) + 0.1, back + 0.2],
    [0, 0, -1],
    wallC,
  );
  B.quad(
    'mlight',
    [-hw, deep, back + 0.24],
    [hw, deep, back + 0.24],
    [hw, deep + dh, back + 0.24],
    [-hw, deep + dh, back + 0.24],
    [0, 0, -1],
    '#e6d3a6',
  );
  B.quad(
    'mlight',
    [-hw, deep, back + 0.235],
    [hw, deep, back + 0.235],
    [hw, deep + 0.7, back + 0.235],
    [-hw, deep + 0.7, back + 0.235],
    [0, 0, -1],
    '#8f8468',
  );
  const n = Math.round((hw * 2) / 1.05);
  for (let i = 0; i <= n; i++) B.box('plain', -hw + ((hw * 2) / n) * i, deep, back + 0.16, 0.09, dh, 0.1, '#5a6063');
  for (const y of [0, 1.0, dh - 0.09]) B.box('plain', 0, deep + y, back + 0.17, hw * 2, 0.09, 0.08, '#5a6063');
  plate(B, 'mnames', 0, deep + dh + 0.14, back + 0.14, Math.min(4.6, hw * 2 - 0.3), 0.575, -1, row(w));
  spillStair(B, w, gy, foot0);
  if (glass) tilted(B, w, gy);
  else if (d.kind === 'roof') canopy(B, w, gy);
  else {
    // Almaly: only a railing on the parapet and the sign on a post, until somebody has a photo
    for (const s of [-1, 1])
      for (const y of [0.25, 0.5])
        bar(
          B,
          'plain',
          [s * (hw + 0.17), gy(0, 0.2) + 0.95 + y, 0.3],
          [s * (hw + 0.17), gy(0, back + 0.7) + 0.95 + y, back + 0.6],
          0.045,
          STEELC,
        );
    for (const s of [-1, 1])
      for (let b = 0.3; b < back + 0.7; b += 1.7)
        B.box('plain', s * (hw + 0.17), gy(0, b) + 0.9, b, 0.05, 0.56, 0.05, STEELC);
    B.cyl('plain', hw + 0.9, gy(hw, 0), 0.2, 0.06, 3.1, '#8d9598', 8);
    roundel(B, hw + 0.9, gy(hw, 0) + 3.1, 0.2, 1.1);
    plate(B, 'mnames', hw + 0.9, gy(hw, 0) + 2.5, 0.12, 1.8, 0.225, -1, row(w));
  }
}
/* at night the light of the doors comes up the stair: brightest at the bottom, on the treads, the walls and the paving
   at the mouth, so that from the street the entrance looks open */
function spillStair(B, w, gy, foot0) {
  const { hw, back } = w,
    k = KERB,
    up = (b) => k - drop(b) + 0.012;
  const floor = (p) => [p[0] / (hw * 1.5), (p[2] - back) / (back * 1.15)];
  for (let b = 0.1; b < back + 0.2;) {
    // one patch for each tread, so that none hangs in the air
    const t = b - 1,
      f = FLIGHT * TREAD,
      step = (t >= 0 && t < f) || (t >= f + 1.3 && t < f * 2 + 1.3 - 0.01),
      e = Math.min(back + 0.2, step ? b + TREAD : b < 1 ? 1 : t < f + 1.3 ? 1 + f + 1.3 : back + 0.2),
      y = step ? k - (Math.floor((t - (t > f ? 1.3 : 0)) / TREAD + 0.01) + 1) * STEP + 0.012 : up((b + e) / 2);
    glow(
      B,
      [
        [-hw, y, b],
        [hw, y, b],
        [hw, y, e],
        [-hw, y, e],
      ],
      [0, 1, 0],
      '#8a6430',
      floor,
    );
    b = e + 1e-4;
  }
  for (const s of [-1, 1]) {
    const x = s * (hw - 0.012),
      o = s * (hw - 0.042),
      wall = (p) => [(p[2] - back) / (back * 0.95), (p[1] - (k - DROP + 1)) / 4.6];
    // the slabs below the granite, and the granite's inner face above them
    glow(
      B,
      [
        [x, k - DROP, 0.9],
        [x, k - DROP, back + 0.2],
        [x, foot0(s, back + 0.2), back + 0.2],
        [x, foot0(s, 0.9), 0.9],
      ],
      [-s, 0, 0],
      '#b07c3c',
      wall,
    );
    glow(
      B,
      [
        [o, foot0(s, 0.1), 0.1],
        [o, foot0(s, back + 0.2), back + 0.2],
        [o, foot0(s, back + 0.2) + 1.45, back + 0.2],
        [o, foot0(s, 0.1) + 1.45, 0.1],
      ],
      [-s, 0, 0],
      '#80592e',
      wall,
    );
    for (const b of [4.6, 8, 12.6]) {
      // a halo round each lamp
      const y = Math.min(k - drop(b) + 2.11, foot0(s, b) - 0.14);
      glow(
        B,
        [
          [s * (hw - 0.05), y - 0.75, b - 1.1],
          [s * (hw - 0.05), y - 0.75, b + 1.1],
          [s * (hw - 0.05), y + 0.75, b + 1.1],
          [s * (hw - 0.05), y + 0.75, b - 1.1],
        ],
        [-s, 0, 0],
        '#a07840',
        (p) => [(p[2] - b) / 1.1, (p[1] - y) / 0.75],
      );
    }
  }
  const z0 = -2.6,
    x = hw + 0.5;
  glow(
    B,
    [
      [-x, gy(-x, z0) + 0.02, z0],
      [x, gy(x, z0) + 0.02, z0],
      [hw, k + 0.02, 0.98],
      [-hw, k + 0.02, 0.98],
    ],
    [0, 1, 0],
    '#7a5a30',
    (p) => [p[0] / x, (p[2] - 1) / 3.6],
  );
}
/* one big tilted plane of green glass on a frame of thin tubes */
function tilted(B, w, gy) {
  const { hw, back } = w,
    W2 = hw + 0.75,
    z0 = -2.3,
    z1 = back + 0.9,
    t0 = gy(0, 0) + 4.7,
    t1 = gy(0, z1) + 1.35,
    top = (z) => t0 + ((t1 - t0) * (z - z0)) / (z1 - z0),
    G = '#5fb498';
  const nx = 4,
    nz = 9;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = -W2 + (i * 2 * W2) / nx,
        b = a + (2 * W2) / nx - 0.04,
        p = z0 + ((z1 - z0) * j) / nz,
        q = p + (z1 - z0) / nz - 0.04;
      B.quad('mglass', [a, top(p), p], [b, top(p), p], [b, top(q), q], [a, top(q), q], [0, 1, 0], G);
    }
  // side screens from the parapet up
  for (const s of [-1, 1])
    for (let j = 1; j < nz; j++) {
      const p = z0 + ((z1 - z0) * (j + 0.4)) / nz,
        q = Math.min(z1, p + (z1 - z0) / nz - 0.05),
        x = s * (hw + 0.3);
      B.quad(
        'mglass',
        [x, gy(x, p) + 0.95, p],
        [x, gy(x, q) + 0.95, q],
        [x, Math.max(gy(x, q) + 0.96, top(q) - 0.25), q],
        [x, top(p) - 0.25, p],
        [s, 0, 0],
        G,
      );
    }
  // the frame: two layers of tubes with diagonals between them
  const zs = Array.from({ length: 7 }, (_, i) => z0 + 0.7 + (i * (z1 - z0 - 1.2)) / 6),
    lo = (z) => top(z) - 0.16 - 0.75 * Math.min(1, (z1 - z) / 6);
  for (const x of [-W2 + 0.4, 0, W2 - 0.4]) {
    bar(B, 'plain', [x, top(z0) - 0.1, z0 + 0.1], [x, top(z1) - 0.1, z1 - 0.1], 0.07, TUBE);
    bar(B, 'plain', [x, lo(zs[0]), zs[0]], [x, lo(zs[6]), zs[6]], 0.06, TUBE);
    for (let i = 0; i < 6; i++) {
      bar(B, 'plain', [x, lo(zs[i]), zs[i]], [x, top(zs[i + 1]) - 0.1, zs[i + 1]], 0.04, TUBE);
      bar(B, 'plain', [x, lo(zs[i]), zs[i]], [x, top(zs[i]) - 0.1, zs[i]], 0.04, TUBE);
    }
  }
  for (const z of zs) {
    bar(B, 'plain', [-W2 + 0.3, top(z) - 0.1, z], [W2 - 0.3, top(z) - 0.1, z], 0.055, TUBE);
    bar(B, 'plain', [-W2 + 0.4, lo(z), z], [W2 - 0.4, lo(z), z], 0.045, TUBE);
    for (const s of [-1, 1]) bar(B, 'plain', [0, lo(z), z], [s * (W2 - 0.4), top(z) - 0.1, z], 0.035, TUBE);
  }
  // legs standing on the parapets, leaning out to the mouth
  for (const s of [-1, 1])
    for (const [a, b] of [
      [2.6, 0.2],
      [6.4, 4.4],
      [10.4, 9],
      [z1 - 1.4, z1 - 1.8],
    ])
      bar(B, 'plain', [s * (hw + 0.17), gy(0, a) + 0.9, a], [s * (hw + 0.2), top(b) - 0.12, b], 0.11, TUBE);
  roundel(B, W2 * 0.45, t0 - 0.05, z0 + 0.6, 1.3);
}
/* a low flat glass roof on posts, the size of the roof on the map. ESTIMATED look */
function canopy(B, w, gy) {
  const { hw, back, d, L } = w,
    W2 = d.roof_w / 2,
    y = Math.max(gy(0, 0), gy(0, L)) + 3,
    n = Math.max(3, Math.round(L / 3.4));
  for (let j = 0; j < n; j++)
    for (const s of [-1, 1]) {
      const p = (L * j) / n + 0.04,
        q = (L * (j + 1)) / n - 0.04;
      B.quad(
        'mglass',
        [0, y + 0.42, p],
        [s * W2, y + 0.08, p],
        [s * W2, y + 0.08, q],
        [0, y + 0.42, q],
        [0, 1, 0],
        '#9fb9b4',
      );
    }
  const F = '#7f888b';
  for (const s of [-1, 1]) {
    B.box('plain', s * W2, y - 0.1, L / 2, 0.14, 0.2, L, F);
    for (let j = 0; j <= n; j += 1) {
      const z = Math.min(L - 0.1, Math.max(0.1, (L * j) / n)),
        x = s * (hw + 0.17);
      B.box(
        'plain',
        x,
        gy(x, z) + (z < back + 0.8 ? 0.9 : 0),
        z,
        0.12,
        y - gy(x, z) - (z < back + 0.8 ? 0.9 : 0),
        0.12,
        F,
      );
      bar(B, 'plain', [0, y + 0.36, z], [s * W2, y + 0.03, z], 0.09, F);
    }
  }
  for (const z of [0, L]) B.box('plain', 0, y - 0.1, z, W2 * 2 + 0.14, 0.2, 0.14, F);
  B.box('plain', 0, y - 0.62, -0.02, Math.min(6, W2 * 2 - 0.6), 0.62, 0.1, '#1c4f97');
  plate(B, 'mnames', 0, y - 0.6, -0.08, Math.min(4.6, W2 * 2 - 1), 0.575, -1, row(w));
  roundel(B, 0, y + 0.36, 0.1, 1.2);
}
/* Zhibek Zholy: a glazed front under a bulging stone band between slanted granite walls, steps up from the street.
   Local x runs to the west here, because the front faces north. */
function pavilion(B, w) {
  const k = KERB,
    F = k + 1.05,
    GR = '#846258',
    ST = '#a8967f',
    FR = '#907f6f';
  // the one-storey block behind and beside it
  for (const [x0, x1, z0, z1] of [
    [-7.2, 10.2, 0.3, 9],
    [-10.6, -1.5, 9, 19.2],
  ])
    B.box('plain', (x0 + x1) / 2, -1, (z0 + z1) / 2 + 0.3, x1 - x0, 5, z1 - z0, '#b7a68e');
  // steps
  for (let i = 0; i < 7; i++)
    B.box(
      'plain',
      0,
      -0.6,
      (-3.7 + i * 0.3 + 0.3) / 2,
      8.6,
      0.6 + k + (i + 1) * 0.15,
      3.7 - i * 0.3 + 0.3,
      i % 2 ? '#8f7467' : '#987c6e',
    );
  // flanking walls, tops cut at a slant
  for (const s of [-1, 1]) {
    const a = s * 5.2,
      b = s * 4.5;
    for (const [x, n] of [
      [a, s],
      [b, -s],
    ])
      B.quad('plain', [x, -1, -2.4], [x, -1, 1.5], [x, 7.6, 1.5], [x, 6.4, -2.4], [n, 0, 0], GR);
    B.quad('plain', [a, -1, -2.4], [b, -1, -2.4], [b, 6.4, -2.4], [a, 6.4, -2.4], [0, 0, -1], GR);
    B.quad('plain', [a, 6.4, -2.4], [b, 6.4, -2.4], [b, 7.6, 1.5], [a, 7.6, 1.5], [0, 1, 0], '#94705f');
    B.quad('plain', [a, -1, 1.5], [b, -1, 1.5], [b, 7.6, 1.5], [a, 7.6, 1.5], [0, 0, 1], GR);
    B.quad('plain', [s * 4.5, -1, 0.3], [s * 7.2, -1, 0.3], [s * 7.2, 4.6, 0.3], [s * 4.5, 4.6, 0.3], [0, 0, -1], GR);
  }
  // glass front in bronze frames, warm light behind
  B.quad('mlight', [-4.5, F, 0.6], [4.5, F, 0.6], [4.5, 4.7, 0.6], [-4.5, 4.7, 0.6], [0, 0, -1], '#5b6468');
  // the middle doorway: dark glass in thin frames, as on the photo; two sliding leaves and a fixed light above them
  B.quad(
    'mlight',
    [-1.25, F, 0.58],
    [1.25, F, 0.58],
    [1.25, F + 2.4, 0.58],
    [-1.25, F + 2.4, 0.58],
    [0, 0, -1],
    '#161c20',
  );
  for (const x of [-0.62, 0, 0.62]) B.box('plain', x, F, 0.21, 0.035, 2.4, 0.04, FR);
  B.box('plain', 0, F + 1.85, 0.21, 2.5, 0.035, 0.04, FR);
  B.quad('mglass', [-4.5, F, 0.25], [4.5, F, 0.25], [4.5, 4.7, 0.25], [-4.5, 4.7, 0.25], [0, 0, -1], '#7c929c');
  for (const x of [-4.45, -3, -1.3, 1.3, 3, 4.45]) B.box('plain', x, F, 0.2, 0.13, 4.7 - F, 0.16, FR);
  for (const y of [F, F + 2.4, 4.55]) B.box('plain', 0, y, 0.2, 9, 0.12, 0.16, FR);
  // at night the hall shines through the doorway and, weaker, the panes beside it, and falls on the steps
  const pane = (x0, x1, y0, y1, z, c, cx, cy, rx, ry) =>
    glow(
      B,
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      [0, 0, -1],
      c,
      (p) => [(p[0] - cx) / rx, (p[1] - cy) / ry],
    );
  pane(-1.25, 1.25, F, F + 2.4, 0.19, '#d09a50', 0, F + 0.9, 1.9, 2.4);
  pane(-4.45, -1.35, F, 4.6, 0.19, '#6a4c28', -0.6, F + 1, 4.6, 3.4);
  pane(1.35, 4.45, F, 4.6, 0.19, '#6a4c28', 0.6, F + 1, 4.6, 3.4);
  const fall = (p) => [p[0] / 4.3, (p[2] - 0.2) / 4.6];
  for (let i = 0; i < 7; i++) {
    const y = k + (i + 1) * 0.15 + 0.008,
      z0 = -3.7 + i * 0.3,
      z1 = i < 6 ? z0 + 0.3 : 0.2;
    glow(
      B,
      [
        [-4.3, y, z0],
        [4.3, y, z0],
        [4.3, y, z1],
        [-4.3, y, z1],
      ],
      [0, 1, 0],
      '#a87a3e',
      fall,
    );
  }
  // the underside of the stone band
  glow(
    B,
    [
      [-3.6, 4.64, -0.9],
      [3.6, 4.64, -0.9],
      [3.6, 4.64, 0.45],
      [-3.6, 4.64, 0.45],
    ],
    [0, -1, 0],
    '#90663a',
    (p) => [p[0] / 3.6, (p[2] - 0.2) / 1.6],
  );

  // the stone band bulges out over the doors
  const N = 14,
    P = (i, y, o = 0) => {
      const t = -1 + (2 * i) / N;
      return [t * 4.5, y, 0.2 - (1.9 + o) * Math.sqrt(Math.max(0, 1 - t * t * 0.86))];
    };
  for (let i = 0; i < N; i++) {
    const t = -1 + (2 * (i + 0.5)) / N,
      n = [t * 0.8, 0, -1];
    B.quad('plain', P(i, 4.65), P(i + 1, 4.65), P(i + 1, 6.75), P(i, 6.75), n, ST);
    B.quad('plain', P(i, 6.75, 0.14), P(i + 1, 6.75, 0.14), P(i + 1, 7.0, 0.14), P(i, 7.0, 0.14), n, '#b9a88f');
    B.quad(
      'plain',
      P(i, 4.65),
      P(i + 1, 4.65),
      [P(i + 1, 0)[0], 4.65, 0.5],
      [P(i, 0)[0], 4.65, 0.5],
      [0, -1, 0],
      '#8f7f6a',
    );
    B.quad(
      'plain',
      P(i, 7, 0.14),
      P(i + 1, 7, 0.14),
      [P(i + 1, 0)[0], 7, 1.5],
      [P(i, 0)[0], 7, 1.5],
      [0, 1, 0],
      '#9d8d77',
    );
    const u0 = 1 - (i - 1) / (N - 2),
      u1 = 1 - i / (N - 2);
    if (i > 0 && i < N - 1)
      B.quad('mgold', P(i, 4.8, 0.04), P(i + 1, 4.8, 0.04), P(i + 1, 6.65, 0.04), P(i, 6.65, 0.04), n, '#fff', [
        u0,
        0,
        u1,
        0,
        u1,
        1,
        u0,
        1,
      ]);
  }
  roundel(B, 0, 7.05, -1.2, 1.3);
  for (const x of [-1.9, 1.9])
    for (let j = 0; j < 5; j++)
      bar(B, 'plain', [x, k + 0.35 + j * 0.16, -3.6], [x, F + 0.35 + j * 0.16, -1.4], 0.035, STEELC);
  for (const x of [-1.9, 1.9])
    for (const [z, y] of [
      [-3.6, k],
      [-2.5, k + 0.55],
      [-1.4, F],
    ])
      B.box('plain', x, y, z, 0.06, 1.05, 0.06, STEELC);
  // entrance 1, the plain door at the corner of the block
  B.box('plain', 8.9, 0, 0.25, 1.9, 2.7, 0.3, FR);
  B.box('mlight', 8.9, 0.15, 0.1, 1.5, 2.3, 0.06, '#8c8468');
  pane(8.15, 9.65, 0.15, 2.45, 0.06, '#8a6436', 8.9, 1, 1.3, 2);
  plate(B, 'mnames', 8.7, 3.0, 0.24, 2.9, 0.36, -1, row(w));
}
export const nearWay = (x, z, r) => {
  let q = null;
  for (const w of WAYS) {
    const d = Math.hypot(w.x - x, w.z - z);
    if (d < r) {
      r = d;
      q = w;
    }
  }
  return q;
};
/* where you stand when you arrive by the map: in front of the mouth, looking at it */
export function before(w) {
  const [sx, sz] = w.out(0, w.pav ? -9 : -6);
  return { sx, sz, yaw: w.yaw, x: w.x, z: w.z, key: w.st.key };
}
