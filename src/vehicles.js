/* Almaty Lines - the bodies and interiors of trams, trolleybuses and buses, by type and year.
   Local axes: +z forward, -x is the kerb (door) side, y from the rail or road. An articulated car is built unbent:
   everything with z < 0 belongs to its second half, which swings about z = 0.
   Sizes of the yellow tram and the low-floor bus: docs/research/tram-history.md, trolleybus-bus.md.
   The older types are built from general knowledge of the type; their colours are estimated. */
import * as THREE from 'three';
import { clamp } from './math.js';
import { Batch, canvasTex } from './city.js';
import { YEAR } from './era.js';

export const VMat = {}; // shared materials, filled in by game.js

const YELLOW = '#dfc202',
  GREEN = '#1fa238',
  WINE = '#8c1d35',
  BLACK = '#17191b',
  RAIL = '#e0b51e';

/* hw half width, floor, sill and head of the windows, top of the wall, ceil, y0 lowest edge, e and nw: how the ends taper,
   rake: how far the windscreen leans back, bend: where it starts to; axles; doors from the tail forward */
const MODELS = {
  // ex-Berlin articulated tram, 18.1 x 2.2 m, floor 0.9 m, four double doors
  kt4: {
    L: 18.1,
    hw: 1.1,
    joint: 0.42,
    floor: 0.9,
    y0: 0.86,
    skirt: ['#1e2935', 0.36, 0.88],
    tint: true, // darker side windows
    sill: 1.6,
    head: 2.62,
    ceil: 2.78,
    top: 2.84,
    e: 0.95,
    nw: 0.74,
    rake: 0.34,
    rakeR: 0.12,
    bend: 1.45,
    axles: [4.45, -4.45],
    bogie: 0.95,
    r: 0.35,
    doors: [
      [-8.05, -6.75],
      [-2.2, -0.9],
      [0.9, 2.2],
      [5.35, 6.65],
    ],
    leaf: YELLOW,
    bands: [[0.86, 1.6, YELLOW]],
    post: YELLOW,
    above: [[2.62, 2.84, '#eceae2']],
    roof: '#d9d8d2',
    inn: '#dcdcd4',
    deck: '#565a5e',
    seat: '#3d5a86',
    pitch: 0.82,
    cab: 7.05,
    eye: [0.2, 2.36, 7.75],
  },
  // the older single red-and-cream tram, 14.1 m, three doors
  rvz: {
    L: 14.1,
    hw: 1.28,
    floor: 0.86,
    y0: 0.62,
    skirt: ['#3a3532', 0.34, 0.64],
    sill: 1.62,
    head: 2.5,
    ceil: 2.72,
    top: 2.86,
    e: 0.85,
    nw: 0.8,
    rake: 0.2,
    rakeR: 0.2,
    bend: 1.5,
    axles: [3.9, -3.9],
    bogie: 0.95,
    r: 0.36,
    doors: [
      [-5.95, -4.7],
      [-0.65, 0.65],
      [4.6, 5.8],
    ],
    leaf: '#a92b25',
    bands: [
      [0.62, 1.4, '#a92b25'],
      [1.4, 1.62, '#efe3c6'],
    ],
    post: '#efe3c6',
    above: [[2.5, 2.86, '#efe3c6']],
    roof: '#b9b2a2',
    inn: '#d9cfb4',
    deck: '#7c5e46',
    seat: '#9c6a3c',
    wood: true,
    pitch: 0.86,
    cab: 5.2,
    half: true,
    eye: [0.45, 2.3, 5.95],
  },
  // boxy high-floor trolleybus of the Soviet years, 11.8 m, three doors
  ziu: {
    L: 11.8,
    hw: 1.25,
    floor: 0.84,
    y0: 0.36,
    sill: 1.6,
    head: 2.48,
    ceil: 2.7,
    top: 2.82,
    e: 0.34,
    nw: 1.06,
    rake: 0.14,
    rakeR: 0.1,
    bend: 1.45,
    axles: [3.55, -2.5],
    r: 0.49,
    doors: [
      [-5.3, -4.0],
      [-1.1, 0.2],
      [4.2, 5.35],
    ],
    leaf: '#2f6ea8',
    bands: [
      [0.36, 1.32, '#2f6ea8'],
      [1.32, 1.6, '#e9eef0'],
    ],
    ribs: '#27608f',
    post: '#e9eef0',
    above: [[2.48, 2.82, '#e9eef0']],
    roof: '#cfd3d2',
    inn: '#d8d6c8',
    deck: '#4a4c4c',
    seat: '#6b3a30',
    pitch: 0.84,
    half: true,
    eye: [0.6, 2.24, 4.55],
  },
  // round-shouldered city bus of the Soviet years, 10.5 m, two doors
  liaz: {
    L: 10.5,
    hw: 1.25,
    floor: 0.8,
    y0: 0.36,
    sill: 1.55,
    head: 2.42,
    ceil: 2.66,
    top: 2.74,
    e: 0.42,
    nw: 1.0,
    rake: 0.2,
    rakeR: 0.14,
    bend: 1.4,
    axles: [2.65, -2.5],
    r: 0.5,
    doors: [
      [-4.6, -3.35],
      [3.3, 4.5],
    ],
    leaf: '#dca12c',
    bands: [
      [0.36, 0.98, '#dca12c'],
      [0.98, 1.1, '#a4382b'],
      [1.1, 1.55, '#dca12c'],
    ],
    post: '#f1e8d2',
    above: [[2.42, 2.74, '#f1e8d2']],
    roof: '#e4dcc8',
    inn: '#d8d2c2',
    deck: '#5a4a3e',
    seat: '#7d3f34',
    pitch: 0.84,
    half: true,
    eye: [0.6, 2.2, 3.85],
  },
  // today's 12 m low-floor bus and trolleybus, three doors, black window band
  low: {
    L: 12,
    tint: true,
    hw: 1.275,
    floor: 0.36,
    y0: 0.27,
    sill: 1.12,
    head: 2.38,
    ceil: 2.46,
    top: 2.92,
    e: 0.32,
    nw: 1.1,
    rake: 0.16,
    rakeR: 0.06,
    bend: 0.95,
    axles: [3.35, -2.65],
    r: 0.48,
    doors: [
      [-4.75, -3.5],
      [-0.1, 1.2],
      [4.2, 5.4],
    ],
    leaf: BLACK,
    bands: [
      [0.27, 0.9, 'paint'],
      [0.9, 1.12, BLACK],
    ],
    post: BLACK,
    above: [
      [2.38, 2.6, BLACK],
      [2.6, 2.92, 'paint'],
    ],
    front: [
      [0.27, 0.8, 'paint'],
      [0.8, 0.95, BLACK],
    ],
    frontSill: 0.95,
    frontAbove: [[2.38, 2.92, BLACK]],
    roof: '#2c3033',
    inn: '#d5d9d8',
    deck: '#6d7174',
    seat: '#2c62a0',
    pitch: 0.8,
    bay: [-0.35, 1.45], // room to stand opposite the middle door
    half: true,
    eye: [0.6, 1.98, 4.75],
  },
};

/* what ran when; `i` counts the vehicles of a line */
function typeFor(kind, i) {
  if (kind === 'tram') return YEAR >= 2005 || (YEAR >= 1999 && i % 2 === 0) ? 'kt4' : 'rvz';
  if (YEAR >= 2010) return 'low';
  return kind === 'trolley' ? 'ziu' : 'liaz';
}

const CLOTH = ['#b8433a', '#2f5f8a', '#e2d7bd', '#4d6b4f', '#d39b3c', '#6a4a72', '#37424c', '#7aa3b5', '#8b5a3a'],
  SKIN = ['#e0b08c', '#cf9a74', '#e9c3a4', '#b98560'],
  HAIR = ['#1d1713', '#2e2019', '#4b3323', '#8d8a86', '#1a1a1c'];
const MAXPAX = 11;

/* One material for everything solid on a vehicle, so that each is drawn in a handful of calls. The number `kind` at each
   corner says what a surface is: 0 body, 1 inside (glows a little in its own colour, so that a cabin is not a cave, and
   more at night), 2 headlamp, 3 tail lamp, 4 cabin lamp, 5 a board that shines by itself. */
const KIND = { v: 0, cabin: 1, head: 2, tail: 3, inlamp: 4, g: 0, b: 5 };
function kinds(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      kBody: { value: VMat.v.emissive },
      kHead: { value: VMat.head.color },
      kTail: { value: VMat.tail.color },
      kLamp: { value: VMat.inlamp.color },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kind;\nvarying float vKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = kind;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vKind;\nuniform vec3 kBody, kHead, kTail, kLamp;')
      .replace(
        '#include <emissivemap_fragment>',
        `if (vKind < .5) totalEmissiveRadiance = kBody;
        else if (vKind < 1.5) totalEmissiveRadiance *= vColor.rgb;
        else {
          totalEmissiveRadiance = vKind < 2.5 ? kHead : vKind < 3.5 ? kTail : vKind < 4.5 ? kLamp : diffuseColor.rgb;
          diffuseColor.rgb = vec3(0.);
        }`,
      )
      // the body takes shadows, the inside does not
      .replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin.replaceAll('&& receiveShadow', '&& receiveShadow && vKind < .5'),
      );
  };
  return m;
}
const hullMat = (more) =>
  kinds(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffe9c4, emissiveIntensity: 0.1, ...more }));
const PANES = { glass: [new THREE.Color(0x9db8c2), 0.24], tint: [new THREE.Color(0x3c484d), 0.4] };
/* Joins batches into one geometry. Each comes with the number of the bone it hangs on (see vehicleMesh). */
function fuse(list, { panes = false, uv = false } = {}) {
  const P = [],
    N = [],
    C = [],
    K = [],
    U = [],
    B = [],
    I = [];
  for (const [batch, bone] of list)
    for (const b of batch.m.values()) {
      const pane = PANES[b.mat];
      if (!!pane !== panes) continue;
      const o = P.length / 3,
        n = b.p.length / 3;
      for (const v of b.p) P.push(v);
      for (const v of b.n) N.push(v);
      for (const v of b.i) I.push(v + o);
      if (uv) for (const v of b.u) U.push(v);
      for (let i = 0; i < n; i++) {
        B.push(bone, 0, 0, 0);
        if (pane) C.push(pane[0].r, pane[0].g, pane[0].b, pane[1]);
        else {
          C.push(b.c[i * 3], b.c[i * 3 + 1], b.c[i * 3 + 2]);
          K.push(KIND[b.mat]);
        }
      }
    }
  const g = new THREE.BufferGeometry(),
    n = B.length / 4;
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, panes ? 4 : 3));
  if (!panes) g.setAttribute('kind', new THREE.Uint8BufferAttribute(K, 1));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(B, 4));
  g.setAttribute(
    'skinWeight',
    new THREE.Uint8BufferAttribute(
      new Uint8Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)),
      4,
    ),
  );
  g.setIndex(I);
  return g;
}
const cache = new Map();
/* geometry shared by every vehicle of one type and colour */
function body(kind, type, look) {
  const key = kind + type + (look || '');
  if (cache.has(key)) return cache.get(key);
  VMat.hull ||= hullMat();
  VMat.pane ||= Object.assign(VMat.glass.clone(), { color: new THREE.Color(1, 1, 1), opacity: 1, vertexColors: true });
  const m = MODELS[type],
    { hw, floor: F, L } = m,
    H = L / 2,
    paint = look === 'red' ? WINE : GREEN,
    col = (c) => (c === 'paint' ? paint : c),
    parts = m.joint ? 2 : 1,
    mk = () => Array.from({ length: parts }, () => new Batch(false)),
    X = mk(), // outside, floor and lining: always drawn
    I = mk(), // seats, rails, cab: drawn when close
    of = (S, z) => S[parts > 1 && z < 0 ? 1 : 0],
    quad = (S, mat, a, b, c, d, hint, k) => of(S, (a[2] + b[2] + c[2] + d[2]) / 4).quad(mat, a, b, c, d, hint, k),
    box = (S, mat, x, y, z, sx, sy, sz, k) => of(S, z).box(mat, x, y, z, sx, sy, sz, k),
    cyl = (S, x, y, z, r, h, k, n = 6) => of(S, z).cyl(S === I ? 'cabin' : 'v', x, y, z, r, h, k, n);
  /* a ceiling, lit as if from above: lamps and light walls brighten it, not the road below */
  const ceiling = (a, b, c, d) => {
    quad(X, 'cabin', a, b, c, d, [0, -1, 0], '#d9d6cb');
    const n = of(X, (a[2] + c[2]) / 2).buf('cabin', 0, 0).n;
    for (let i = n.length - 12; i < n.length; i += 3) n[i + 1] = 1;
  };
  /* a thin square bar between two points */
  const bar = (S, a, b, w, k) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      flat = Math.abs(d[0]) > Math.hypot(d[1], d[2]),
      u = flat ? [0, 0, w / 2] : [w / 2, 0, 0],
      l = Math.hypot(d[1], d[2]) || 1,
      v = flat ? [0, w / 2, 0] : [0, (-d[2] / l) * (w / 2), (d[1] / l) * (w / 2)],
      p = (q, s, t) => [0, 1, 2].map((i) => q[i] + u[i] * s + v[i] * t);
    for (const s of [-1, 1]) {
      quad(
        S,
        S === I ? 'cabin' : 'v',
        p(a, s, -1),
        p(b, s, -1),
        p(b, s, 1),
        p(a, s, 1),
        [u[0] * s, u[1] * s, u[2] * s],
        k,
      );
      quad(
        S,
        S === I ? 'cabin' : 'v',
        p(a, -1, s),
        p(b, -1, s),
        p(b, 1, s),
        p(a, 1, s),
        [v[0] * s, v[1] * s, v[2] * s],
        k,
      );
    }
  };

  /* ---- walls. A corner of the plan is [x, z, how far it leans back above the belt] ---- */
  const at = (p, y, k = 0) => [
      p[0] - Math.sign(p[0]) * k,
      y,
      p[1] - Math.sign(p[1]) * (p[2] || 0) * clamp((y - m.bend) / (m.head - m.bend), 0, 1.25),
    ],
    out = (a, b) => {
      let x = b[1] - a[1],
        z = a[0] - b[0];
      const end = Math.abs(a[1] + b[1]) / 2 > H - m.e,
        s = x * (a[0] + b[0]) + (end ? z * (a[1] + b[1]) : 0) < 0 ? -1 : 1,
        l = Math.hypot(x, z) || 1;
      return [(x / l) * s, 0, (z / l) * s];
    },
    skin = (a, b, y0, y1, c, inner = false) => {
      const n = out(a, b),
        k = inner ? 0.045 : 0,
        f = (p, y) => {
          const q = at(p, y);
          return [q[0] - n[0] * k, y, q[2] - n[2] * k];
        };
      quad(X, inner ? 'cabin' : 'v', f(a, y0), f(b, y0), f(b, y1), f(a, y1), inner ? [-n[0], 0, -n[2]] : n, col(c));
    },
    mix = (a, b, t) => [0, 1, 2].map((i) => (a[i] || 0) + ((b[i] || 0) - (a[i] || 0)) * t);
  /* one bay of wall between two corners, with or without a window */
  const wall = (
    a,
    b,
    { win = true, pillar = 0.05, bands = m.bands, above = m.above, sill = m.sill, post = m.post },
  ) => {
    for (const [y0, y1, c] of bands) skin(a, b, y0, y1, c);
    for (const [y0, y1, c] of above) skin(a, b, y0, y1, c);
    skin(a, b, F, sill, m.inn, true);
    skin(a, b, m.head, m.ceil, m.inn, true);
    if (!win) {
      skin(a, b, sill, m.head, post);
      skin(a, b, sill, m.head, m.inn, true);
      return;
    }
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = pillar / l,
      p = mix(a, b, t),
      q = mix(a, b, 1 - t);
    for (const [u, v] of [
      [a, p],
      [q, b],
    ]) {
      skin(u, v, sill, m.head, post);
      skin(u, v, sill, m.head, m.inn, true);
    }
    const n = out(a, b);
    quad(
      X,
      m.tint && Math.abs(n[0]) > 0.98 ? 'tint' : 'glass',
      at(p, sill),
      at(q, sill),
      at(q, m.head),
      at(p, m.head),
      n,
      '#fff',
    );
    // rubber round the glass, and rounded corners
    const o = (r, y) => at(r, y).map((v, i) => v + n[i] * 0.004),
      w = 0.028 / l;
    if (post !== BLACK) {
      for (const [u, v] of [
        [p, mix(p, q, w)],
        [mix(p, q, 1 - w), q],
      ])
        quad(X, 'v', o(u, sill), o(v, sill), o(v, m.head), o(u, m.head), n, BLACK);
      for (const [y0, y1] of [
        [sill, sill + 0.028],
        [m.head - 0.028, m.head],
      ])
        quad(X, 'v', o(p, y0), o(q, y0), o(q, y1), o(p, y1), n, BLACK);
      const c = 0.11 / l;
      for (const [r, s] of [
        [p, mix(p, q, c)],
        [q, mix(q, p, c)],
      ])
        for (const [y, z] of [
          [sill, sill + 0.11],
          [m.head, m.head - 0.11],
        ])
          quad(X, 'v', o(r, y), o(s, y), o(r, z), o(r, z), n, col(post));
    }
  };
  const end = H - m.e,
    j = m.joint || 0,
    runs = parts > 1 ? [[-end, -j], [j, end]] : [[-end, end]]; // prettier-ignore
  for (const s of [-1, 1])
    for (const [z0, z1] of runs) {
      let z = z0;
      const gaps = s < 0 ? m.doors.filter((d) => d[0] > z0 && d[1] < z1) : [];
      for (const [a, b] of [...gaps, [z1, z1]]) {
        const w = a - z,
          n = Math.max(1, Math.round(w / 1.5));
        if (w > 0.03)
          for (let i = 0; i < n; i++)
            wall([s * hw, z + (w * i) / n], [s * hw, z + (w * (i + 1)) / n], { win: w / n > 0.45 });
        if (b > a) {
          for (const [y0, y1, c] of m.above) skin([-hw, a], [-hw, b], y0, y1, c);
          skin([-hw, a], [-hw, b], m.head, m.ceil, m.inn, true);
        }
        z = b;
      }
    }
  // both ends: a slanted corner on each side and the windscreen
  const fr = {
    bands: m.front || m.bands,
    above: m.frontAbove || m.above,
    sill: m.frontSill || (m === MODELS.kt4 ? 1.5 : m.sill),
  };
  if (m === MODELS.kt4) fr.bands = [[0.72, 1.5, YELLOW]];
  for (const f of [1, -1]) {
    const lean = f > 0 ? m.rake : m.rakeR,
      o = f > 0 ? fr : {};
    for (const s of [-1, 1]) wall([s * hw, f * end], [s * m.nw, f * H, lean], { ...o, pillar: 0.06 });
    if (f > 0 && (type === 'rvz' || type === 'ziu' || type === 'liaz')) {
      wall([-m.nw, H, lean], [0, H, lean], { ...o, pillar: 0.04 });
      wall([0, H, lean], [m.nw, H, lean], { ...o, pillar: 0.04 });
    } else wall([-m.nw, f * H, lean], [m.nw, f * H, lean], { ...o, pillar: 0.06 });
  }
  if (m.ribs)
    for (const s of [-1, 1])
      for (let y = 0.5; y < 1.25; y += 0.16)
        for (const [a, b] of s < 0
          ? [
              [-4, -1.1],
              [0.2, 4.2],
            ]
          : [[-end, end]])
          // prettier-ignore
          box(X, 'v', s * (hw + 0.006), y, (a + b) / 2, 0.02, 0.03, b - a, m.ribs);

  /* ---- roof, ceiling, floor ---- */
  const dome = [
    [hw, m.top],
    [hw - 0.09, m.top + 0.1],
    [hw * 0.68, m.top + 0.19],
    [0, m.top + 0.23],
  ];
  const E = end - 0.25;
  for (const [z0, z1] of parts > 1
    ? [
        [-E, -j],
        [j, E],
      ]
    : [[-E, E]])
    // prettier-ignore
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1]) {
        const a = dome[i],
          b = dome[i + 1];
        quad(X, 'v', [s * a[0], a[1], z0], [s * a[0], a[1], z1], [s * b[0], b[1], z1], [s * b[0], b[1], z0],
          [s * (2 - i), 1 + i, 0], i ? m.roof : col(m.above.at(-1)[2])); // prettier-ignore
      }
  for (const f of [-1, 1])
    for (const s of [-1, 1]) {
      const n = at([s * m.nw, f * H, f > 0 ? m.rake : m.rakeR], m.top),
        c = col((f > 0 ? fr.above : m.above).at(-1)[2]);
      quad(
        X,
        'v',
        [s * hw, m.top, f * E],
        [s * hw, m.top, f * end],
        n,
        [s * dome[1][0], dome[1][1], f * E],
        [s, 1.5, f],
        c,
      );
      for (let i = 1; i < 3; i++) {
        const a = dome[i],
          b = dome[i + 1],
          k = m.nw / dome[1][0];
        quad(X, 'v', [s * a[0], a[1], f * E], [s * a[0] * k, m.top, n[2]], [s * b[0] * k, m.top, n[2]], [s * b[0], b[1], f * E],
          [0, 1, f * 0.4], i > 1 && !m.frontAbove ? m.roof : c); // prettier-ignore
      }
    }
  const well = 0.36; // depth of the steps behind a door
  for (const [z0, z1] of runs) {
    ceiling([-hw, m.ceil, z0], [hw, m.ceil, z0], [hw, m.ceil, z1], [-hw, m.ceil, z1]);
    const low = F < 0.5;
    quad(
      X,
      'cabin',
      [low ? -hw : -hw + well, F, z0],
      [hw, F, z0],
      [hw, F, z1],
      [low ? -hw : -hw + well, F, z1],
      [0, 1, 0],
      m.deck,
    );
    if (!low) {
      let z = z0;
      for (const [a, b] of [...m.doors.filter((d) => d[0] > z0 && d[1] < z1), [z1, z1]]) {
        if (a > z)
          quad(X, 'cabin', [-hw, F, z], [-hw + well, F, z], [-hw + well, F, a], [-hw, F, a], [0, 1, 0], m.deck);
        z = b;
      }
    }
    box(X, 'v', 0, 0.24, (z0 + z1) / 2, 2 * (hw - well - 0.02), F - 0.28, z1 - z0, '#232528');
  }
  for (const f of [-1, 1]) {
    const n = (y) => at([m.nw, f * H, f > 0 ? m.rake : m.rakeR], y)[2];
    const e = (y) => [[-hw, y, f * end], [hw, y, f * end], [m.nw, y, n(y)], [-m.nw, y, n(y)]]; // prettier-ignore
    quad(X, 'cabin', ...e(F), [0, 1, 0], m.deck);
    ceiling(...e(m.ceil));
  }
  for (const [a, b] of m.doors) {
    const z = (a + b) / 2,
      w = b - a;
    if (F > 0.5) {
      box(X, 'v', -hw + 0.09, F * 0.36, z, 0.2, 0.05, w, '#7b8082');
      box(X, 'v', -hw + 0.27, F * 0.68, z, 0.2, 0.05, w, '#7b8082');
      box(X, 'v', -hw + well + 0.01, 0.3, z, 0.03, F - 0.305, w, '#44484a');
      for (const q of [a + 0.01, b - 0.01]) box(X, 'v', -hw + well / 2, 0.3, q, well, F - 0.3, 0.02, '#5b5f60');
    }
    box(X, 'v', F > 0.5 ? -hw + well + 0.03 : -hw + 0.05, F + 0.002, z, 0.07, 0.008, w, RAIL);
  }

  /* ---- running gear ---- */
  const wheel = (x, z, r, hub) => {
    const s = Math.sign(x),
      B = of(X, z);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.2832,
        b = ((i + 1) / 14) * 6.2832,
        P = (t, k, dx = 0) => [x + dx, r + Math.sin(t) * r * k, z + Math.cos(t) * r * k];
      B.quad('v', P(a, 0.6), P(a, 1), P(b, 1), P(b, 0.6), [s, 0, 0], '#232324');
      B.quad(
        'v',
        P(a, 0, s * 0.012),
        P(a, 0.62, s * 0.012),
        P(b, 0.62, s * 0.012),
        P(b, 0, s * 0.012),
        [s, 0, 0],
        i % 2 ? hub : '#85898b',
      );
      B.quad('v', P(a, 1), P(a, 1, -s * 0.28), P(b, 1, -s * 0.28), P(b, 1), [0, Math.sin(a), Math.cos(a)], '#1a1a1b');
    }
  };
  /* a tram's: a plain steel disc, its rim worn a little brighter, no tyre (reference/tram-history/tolebi-2009.jpg) */
  const disc = (x, z, r) => {
    const s = Math.sign(x),
      B = of(X, z),
      ring = (k0, k1, d0, d1, c) => {
        for (let i = 0; i < 16; i++) {
          const P = (t, k, d) => [x - s * d, r + Math.sin(t) * r * k, z + Math.cos(t) * r * k],
            a = (i / 16) * 6.2832,
            b = a + 0.3927;
          B.quad('v', P(a, k0, d0), P(a, k1, d1), P(b, k1, d1), P(b, k0, d0), [s, 0, 0], c);
        }
      };
    ring(0.86, 1, 0, 0, '#77706a');
    ring(0.8, 0.86, 0.035, 0, '#453f3a');
    ring(0, 0.8, 0.02, 0.035, '#5f5750');
    for (let i = 0; i < 16; i++) {
      const P = (t, d) => [x - s * d, r + Math.sin(t) * r, z + Math.cos(t) * r],
        a = (i / 16) * 6.2832,
        b = a + 0.3927;
      B.quad('v', P(a, 0), P(a, 0.12), P(b, 0.12), P(b, 0), [0, Math.sin(a), Math.cos(a)], '#6a635d');
    }
  };
  for (const z of m.axles)
    for (const s of [-1, 1]) {
      if (m.bogie) {
        const x = s * (hw - 0.17),
          part = (y, q, h, l, c, w = 0.1) => box(X, 'v', x, y, z + q, w, h, l, c);
        for (const q of [-m.bogie, m.bogie]) {
          disc(s * (hw - 0.24), z + q, m.r);
          part(m.r - 0.12, q, 0.27, 0.24, '#2b2a29', 0.13); // axle box
        }
        part(m.r + 0.06, 0, 0.13, m.bogie * 2 + 0.3, '#302f2e'); // side beam of the bogie, across the wheels
        part(0.2, 0, 0.42, 0.42, '#262524'); // springs
        part(0.13, 0, 0.09, 0.9, '#3a3735', 0.07); // track brake
        continue;
      }
      const r = m.r + 0.09,
        x = s * (hw + 0.008),
        P = (t) => [x, m.r + Math.sin(t) * r, z + Math.cos(t) * r];
      for (let i = 0; i < 10; i++)
        quad(X, 'v', [x, m.r, z], P(-0.35 + i * 0.384), P(-0.35 + (i + 1) * 0.384), [x, m.r, z], [s, 0, 0], '#0f1011');
      wheel(s * (hw + 0.022), z, m.r, '#b4b8ba');
      if (F < 0.5) box(I, 'cabin', s * (hw - 0.24), F, z, 0.44, 0.44, 1.15, '#9a9ea0');
    }
  if (m.skirt) {
    const [c, y0, y1] = m.skirt;
    for (const s of [-1, 1])
      for (const [z0, z1] of runs)
        for (const ax of m.axles) {
          if (ax < z0 || ax > z1) continue;
          const w = 1.5,
            cut = s < 0 ? m.doors.filter((d) => d[0] > z0 && d[1] < z1) : [];
          // the skirt stops at the wheels and at the doors
          let z = z0;
          for (const [a, b, up] of [...cut.map((d) => [...d]), [ax - w, ax + w, 1], [z1, z1]].sort(
            (p, q) => p[0] - q[0],
          )) {
            if (a > z + 0.02) skin([s * hw, z], [s * hw, a], y0, y1, c);
            if (up) skin([s * hw, a], [s * hw, b], y1 - 0.16, y1, c);
            z = Math.max(z, b);
          }
        }
    for (const f of [-1, 1]) {
      for (const s of [-1, 1])
        skin([s * hw, f * end], [s * m.nw, f * H], y0 + 0.04, f > 0 && type === 'kt4' ? 0.73 : y1, c);
      skin([-m.nw, f * H], [m.nw, f * H], y0 + 0.04, f > 0 && type === 'kt4' ? 0.73 : y1, c);
      box(X, 'v', 0, 0.42, f * (H + 0.2), 0.16, 0.14, 0.45, '#2a2c2e'); // coupler
      box(X, 'v', 0, 0.36, f * (H + 0.42), 0.26, 0.26, 0.12, '#33363a');
    }
  } else for (const f of [-1, 1]) if (F > 0.5) box(X, 'v', 0, 0.4, f * (H + 0.05), 2.1, 0.2, 0.12, '#a5aaab');

  /* ---- lamps ---- */
  const face = (mat, x, y, w, h, f, c = '#fff', lift = 0.012) =>
      quad(
        X,
        mat,
        [x - w / 2, y, f * (H + lift)],
        [x + w / 2, y, f * (H + lift)],
        [x + w / 2, y + h, f * (H + lift)],
        [x - w / 2, y + h, f * (H + lift)],
        [0, 0, f],
        c,
      ),
    round = (x, y, r) => {
      const B = of(X, H);
      for (let i = 0; i < 12; i++) {
        const P = (t) => [x + Math.cos(t) * r, y + Math.sin(t) * r, H + 0.02],
          a = (i / 12) * 6.2832;
        B.quad('head', [x, y, H + 0.02], P(a), P(a + 0.5236), [x, y, H + 0.02], [0, 0, 1]);
      }
    };
  if (type === 'kt4')
    for (const s of [-1, 1]) {
      face('v', s * 0.5, 0.95, 0.32, 0.24, 1, '#c9ad04', 0.008);
      face('head', s * 0.5, 0.98, 0.24, 0.17, 1, '#fff', 0.014);
      box(X, 'v', s * (hw + 0.005), 1.0, end - 0.05, 0.03, 0.24, 0.07, '#d8541e');
      face('v', s * 0.66, 0.78, 0.1, 0.07, 1, '#e08a1c');
    }
  else if (type === 'low')
    for (const s of [-1, 1]) {
      const z = H + 0.012;
      quad(
        X,
        'head',
        [s * 0.66, 0.6, z],
        [s * 1.06, 0.66, z],
        [s * 1.08, 0.78, z],
        [s * 0.7, 0.68, z],
        [0, 0, 1],
        '#fff',
      );
      face('v', s * 0.85, 0.4, 0.3, 0.06, 1, '#e9eef0');
    }
  else
    for (const s of [-1, 1])
      round(s * (type === 'rvz' ? 0.45 : 0.78), type === 'rvz' ? 1.05 : 0.86, type === 'rvz' ? 0.13 : 0.12);
  for (const s of [-1, 1])
    box(
      X,
      'tail',
      s * (m.nw - 0.14),
      type === 'low' ? 1.0 : 0.98,
      -H - 0.005,
      0.16,
      type === 'low' ? 0.34 : 0.15,
      0.04,
      '#fff',
    );
  const lights = runs.map(([a, b]) => [a + 0.7, b - 0.7]);
  for (const [a, b] of lights)
    for (let z = a; z < b - 0.5; z += 1.9)
      for (const x of F < 0.5 ? [-0.62, 0.62] : [0])
        box(X, 'inlamp', x, m.ceil - 0.035, z + 0.6, 0.2, 0.034, 1.25, '#fff');

  /* ---- roof gear, wipers, mirrors ---- */
  const T = m.top + 0.2;
  if (type === 'kt4') {
    // white fairing over the cab with a dark box behind it, more boxes along the roof
    const fz = [8.6, 8.42, 5.2, 4.9];
    for (const s of [-1, 1])
      quad(
        X,
        'v',
        [s * 0.86, m.top - 0.03, fz[0]],
        [s * 0.98, m.top - 0.03, fz[3]],
        [s * 0.86, m.top + 0.32, fz[2]],
        [s * 0.72, m.top + 0.34, fz[1]],
        [s, 0.6, 0],
        '#e9e8e2',
      );
    quad(
      X,
      'v',
      [-0.86, m.top - 0.03, fz[0]],
      [0.86, m.top - 0.03, fz[0]],
      [0.72, m.top + 0.34, fz[1]],
      [-0.72, m.top + 0.34, fz[1]],
      [0, 0.5, 1],
      '#f1f0ea',
    );
    quad(
      X,
      'v',
      [-0.72, m.top + 0.34, fz[1]],
      [0.72, m.top + 0.34, fz[1]],
      [0.86, m.top + 0.32, fz[2]],
      [-0.86, m.top + 0.32, fz[2]],
      [0, 1, 0],
      '#e2e1da',
    );
    quad(
      X,
      'v',
      [-0.86, m.top + 0.32, fz[2]],
      [0.86, m.top + 0.32, fz[2]],
      [0.98, m.top - 0.03, fz[3]],
      [-0.98, m.top - 0.03, fz[3]],
      [0, 0.6, -1],
      '#e2e1da',
    );
    box(X, 'v', 0, m.top + 0.32, 7.3, 1.15, 0.24, 1.7, '#5b626a');
    for (const z of [1.75, -3.2, -6.6]) box(X, 'v', 0, T, z, 1.05, 0.24, z < 0 ? 1.7 : 1.3, '#4d545c');
    // single-arm pantograph: up and forward to the knee, then back to the wire
    box(X, 'v', 0, T, 4.1, 0.9, 0.12, 0.7, '#33373b');
    bar(X, [0, T + 0.1, 4.0], [0, 4.55, 5.15], 0.09, '#2d3135');
    for (const s of [-1, 1]) bar(X, [s * 0.05, 4.55, 5.15], [s * 0.4, 5.62, 3.2], 0.045, '#2d3135');
    for (const z of [3.08, 3.36]) bar(X, [-0.62, 5.7, z], [0.62, 5.7, z], 0.05, '#2d3135');
    for (const s of [-1, 1]) bar(X, [s * 0.62, 5.7, 3.22], [s * 0.85, 5.56, 3.22], 0.05, '#2d3135');
  }
  if (type === 'rvz') {
    box(X, 'v', 0, T, 4.2, 1.1, 0.22, 1.6, '#8d8778');
    for (const s of [-1, 1]) box(X, 'v', s * 0.6, T, 0, 0.06, 0.1, 1.7, '#444');
    for (const f of [-1, 1])
      for (const s of [-0.55, 0.55]) {
        bar(X, [s, T + 0.1, 0], [s, 4.5, f * 1.05], 0.045, '#3b3b3b');
        bar(X, [s, 4.5, f * 1.05], [s * 0.8, 5.66, f * 0.1], 0.04, '#3b3b3b');
      }
    bar(X, [-0.75, 5.71, 0], [0.75, 5.71, 0], 0.07, '#333');
  }
  if (type === 'low') {
    const k = kind === 'trolley' ? '#d9dcda' : paint;
    if (kind === 'trolley') {
      box(X, 'v', 0, T, 2.9, 1.7, 0.24, 2.6, k);
      box(X, 'v', 0, T, -1.1, 1.0, 0.2, 1.1, '#5d6468');
      box(X, 'v', 0, T, -3.9, 1.7, 0.24, 2.4, k);
    } else {
      box(X, 'v', 0, T - 0.03, 2.2, 1.9, 0.26, 3.4, k);
      box(X, 'v', 0, T - 0.03, -2.8, 1.9, 0.26, 3.8, k);
    }
  }
  if (type === 'ziu') {
    box(X, 'v', 0, T, 2.7, 1.2, 0.2, 2.2, '#aeb3b0');
    box(X, 'v', 0, T, -1, 0.9, 0.16, 1.1, '#6d7271');
    for (const s of [-1, 1]) box(X, 'v', s * 0.95, m.top + 0.12, -3.4, 0.05, 0.05, 3.4, '#7e8482'); // poles' ladder rail
  }
  if (type === 'liaz') for (const z of [-2.4, 1.2]) box(X, 'v', 0, T, z, 0.8, 0.1, 0.9, '#c9c4b4');
  for (const s of type === 'kt4' ? [-0.12] : [-0.5, 0.5]) {
    const y = fr.sill,
      a = at([s, H, m.rake], y + 0.02),
      b = at([s + 0.32, H, m.rake], y + 0.62);
    bar(X, [a[0], a[1], a[2] + 0.03], [b[0], b[1], b[2] + 0.03], 0.025, BLACK);
  }
  for (const s of [-1, 1]) {
    const y = F < 0.5 ? 1.75 : 2.05;
    bar(X, [s * (hw - 0.05), y + 0.38, end + 0.1], [s * (hw + 0.17), y + 0.34, end + 0.26], 0.03, BLACK);
    box(X, 'v', s * (hw + 0.17), y, end + 0.27, 0.14, 0.34, 0.07, '#22262a');
  }

  /* ---- the joint: a dark concertina in two overlapping halves, and a turntable in the floor ---- */
  if (parts > 1)
    for (const f of [1, -1]) {
      const B = X[f > 0 ? 0 : 1],
        n = 7,
        reach = 0.3, // past the pivot, so that no gap opens in a curve
        w = (i) => hw - (f > 0 ? 0.05 : 0.11) - (i % 2 ? 0.07 : 0),
        z = (i) => f * (j - ((j + reach) * i) / n),
        c = '#24272b';
      for (let i = 0; i < n; i++) {
        for (const s of [-1, 1])
          for (const d of [1, -1])
            B.quad(
              'v',
              [s * w(i), 0.62, z(i)],
              [s * w(i + 1), 0.62, z(i + 1)],
              [s * w(i + 1), m.top, z(i + 1)],
              [s * w(i), m.top, z(i)],
              [s * d, 0, 0],
              i % 2 ? c : '#31353a',
            );
        for (const d of [1, -1])
          B.quad(
            'v',
            [-w(i), m.top - (i % 2) * 0.07, z(i)],
            [w(i), m.top - (i % 2) * 0.07, z(i)],
            [w(i + 1), m.top - ((i + 1) % 2) * 0.07, z(i + 1)],
            [-w(i + 1), m.top - ((i + 1) % 2) * 0.07, z(i + 1)],
            [0, d, 0],
            c,
          );
      }
      B.quad(
        'v',
        [-hw + 0.1, F - 0.012 * (f < 0), f * j],
        [hw - 0.1, F - 0.012 * (f < 0), f * j],
        [hw - 0.12, F - 0.012 * (f < 0), -f * reach],
        [-hw + 0.12, F - 0.012 * (f < 0), -f * reach],
        [0, 1, 0],
        '#4a4e52',
      );
      if (f > 0)
        B.lathe('v', 0, 0, [[0.86, F + 0.004], [0.8, F + 0.01], [0, F + 0.011]], 20, '#7c8184'); // prettier-ignore
    }

  /* ---- inside ---- */
  const seats = [],
    walls = [],
    cabZ = m.cab || H - 2.6,
    clear = (z, list, a = 0.5, b = 0.42) => list.some((d) => z > d[0] - a && z < d[1] + b);
  const chair = (x, z) => {
    if (m.wood) {
      for (let i = 0; i < 4; i++) box(I, 'cabin', x, F + 0.42, z - 0.16 + i * 0.115, 0.4, 0.035, 0.09, m.seat);
      for (let i = 0; i < 4; i++) box(I, 'cabin', x, F + 0.52 + i * 0.12, z - 0.24, 0.4, 0.09, 0.03, m.seat);
    } else {
      box(I, 'cabin', x, F + 0.4, z, 0.4, 0.08, 0.42, m.seat);
      box(I, 'cabin', x, F + 0.46, z - 0.22, 0.4, 0.5, 0.055, m.seat);
      box(I, 'cabin', x, F + 0.93, z - 0.23, 0.3, 0.07, 0.05, m.seat);
    }
    seats.push([x, z]);
  };
  const back = -H + 1.05,
    stopZ = cabZ - 0.5;
  for (let z = back; z < stopZ; z += m.pitch) {
    if (j && Math.abs(z) < j + 0.32) continue;
    if (!(m.bay && z > m.bay[0] && z < m.bay[1])) {
      const near = hw - 0.3,
        inner = near - 0.43;
      chair(near, z);
      chair(inner, z);
      box(I, 'cabin', (near + inner) / 2, F, z, 0.12, 0.42, 0.26, '#4c5052');
      walls.push([inner - 0.21, z - 0.26, hw, z + 0.24]);
      bar(I, [inner - 0.2, F + 0.55, z - 0.24], [inner - 0.2, F + 0.98, z - 0.24], 0.028, RAIL);
      bar(I, [inner - 0.2, F + 0.98, z - 0.24], [inner + 0.14, F + 1.02, z - 0.24], 0.028, RAIL);
    }
    if (!clear(z, m.doors)) {
      const x = -hw + 0.3;
      chair(x, z);
      box(I, 'cabin', x, F, z, 0.12, 0.42, 0.26, '#4c5052');
      walls.push([-hw, z - 0.26, x + 0.21, z + 0.24]);
      bar(I, [x + 0.2, F + 0.55, z - 0.24], [x + 0.2, F + 0.98, z - 0.24], 0.028, RAIL);
    }
  }
  // rails under the ceiling with straps, poles, and glass screens beside the doors
  const RX = hw * 0.44,
    railY = m.ceil - 0.2;
  for (const [a, b] of runs) {
    const z1 = Math.min(b - 0.1, cabZ - 0.15),
      z0 = a + 0.4;
    for (const s of [-1, 1]) {
      bar(I, [s * RX, railY, z0], [s * RX, railY, z1], 0.034, RAIL);
      for (let z = z0 + 0.1; z < z1; z += 1.62) box(I, 'cabin', s * RX, railY, z, 0.03, 0.2, 0.03, RAIL);
      for (let z = z0 + 0.45; z < z1; z += 0.68) {
        box(I, 'cabin', s * RX, railY - 0.2, z, 0.012, 0.2, 0.035, '#2e2b28');
        quad(
          I,
          'cabin',
          [s * RX, railY - 0.31, z - 0.06],
          [s * RX, railY - 0.31, z + 0.06],
          [s * RX, railY - 0.2, z + 0.02],
          [s * RX, railY - 0.2, z - 0.02],
          [s, 0, 0],
          '#efe6d0',
        );
        quad(
          I,
          'cabin',
          [s * RX, railY - 0.31, z - 0.06],
          [s * RX, railY - 0.31, z + 0.06],
          [s * RX, railY - 0.2, z + 0.02],
          [s * RX, railY - 0.2, z - 0.02],
          [-s, 0, 0],
          '#efe6d0',
        );
      }
    }
    for (let z = z0 + 1.1; z < z1; z += 2.46) cyl(I, RX, F, z, 0.018, m.ceil - F, RAIL);
  }
  for (const [a, b] of m.doors) {
    for (const z of [a - 0.1, b + 0.1]) {
      if (z > cabZ + 0.1 && !m.half) continue;
      cyl(I, -hw + 0.46, F, z, 0.02, m.ceil - F, RAIL);
      box(I, 'cabin', -hw + 0.25, F + 0.86, z, 0.4, 0.03, 0.03, RAIL);
      if (Math.abs(z) < H - 0.9) box(X, 'glass', -hw + 0.25, F + 0.12, z, 0.38, 0.72, 0.015, '#fff');
    }
    // a small box to pay at, on the pole behind each door
    box(I, 'cabin', -hw + 0.46, F + 1.12, a - 0.1, 0.11, 0.19, 0.09, YEAR > 2010 ? '#3b4046' : '#b8382c');
    box(I, 'cabin', -hw + 0.46, F + 1.2, a - 0.05, 0.08, 0.08, 0.012, YEAR > 2010 ? '#7fd3a0' : '#e9dfc8');
    box(I, 'cabin', -hw + 0.07, m.head - 0.02, (a + b) / 2, 0.1, 0.12, b - a, '#b9bdbb'); // door gear
  }
  // an information strip over the windows, and a line map
  for (let i = 0; i < 2; i++)
    box(I, 'cabin', hw - 0.06, m.head + 0.02, i ? -2.5 : 2.4, 0.015, 0.13, 1.1, i ? '#e7ecee' : '#d9e6ef');

  /* ---- the driver's place ---- */
  const ex = m.eye[0],
    ez = m.eye[2],
    dz = H - 0.62;
  box(I, 'cabin', ex, F, ez - 0.3, 0.34, 0.42, 0.34, '#33373a');
  box(I, 'cabin', ex, F + 0.42, ez - 0.22, 0.48, 0.1, 0.46, '#2b3a4c');
  box(I, 'cabin', ex, F + 0.5, ez - 0.46, 0.46, 0.68, 0.1, '#2b3a4c');
  const edge = m.nw + ((hw - m.nw) * 0.3) / m.e - 0.06, // half width where the dashboard is
    dash = m.half ? [(0.06 + edge) / 2, edge - 0.06] : [0, 2 * edge],
    dy = m.eye[1] - 0.62 - F; // its near edge: far enough under the eye to see over, near enough to be seen
  box(I, 'cabin', dash[0], F, dz + 0.12, dash[1], dy, 0.4, '#4c5355');
  if (m.half) box(I, 'cabin', 0.03 - m.nw / 2, F, H - 0.3, m.nw, dy - 0.12, 0.3, '#5c6365');
  quad(
    I,
    'cabin',
    [dash[0] - dash[1] / 2, F + dy, dz - 0.14],
    [dash[0] + dash[1] / 2, F + dy, dz - 0.14],
    [dash[0] + dash[1] / 2, F + dy + 0.15, dz + 0.24],
    [dash[0] - dash[1] / 2, F + dy + 0.15, dz + 0.24],
    [0, 1, -0.4],
    '#4b5255',
  );
  for (let i = 0; i < 3; i++)
    box(I, 'cabin', ex - 0.2 + i * 0.2, F + dy + 0.05, dz + 0.02, 0.13, 0.045, 0.1, '#c9d2cc');
  for (let i = 0; i < 6; i++)
    box(
      I,
      'cabin',
      ex - 0.3 + i * 0.11,
      F + dy + 0.02,
      dz - 0.09,
      0.045,
      0.035,
      0.045,
      ['#d33', '#3b5', '#fc3', '#eee', '#48c', '#eee'][i],
    );
  if (kind === 'tram') {
    const x = ex + (m.half ? 0.3 : 0.42), // the controller, a drum with a lever, stands on the dashboard
      y = F + dy;
    cyl(I, x, y, dz - 0.04, 0.1, 0.09, '#7d8488', 10);
    bar(I, [x, y + 0.09, dz - 0.04], [x - 0.13, y + 0.13, dz - 0.12], 0.03, '#20242a');
    box(I, 'cabin', x - 0.14, y + 0.1, dz - 0.13, 0.045, 0.1, 0.045, '#b8382c');
  } else {
    const c = [ex, F + dy + 0.12, dz - 0.26];
    let p = null;
    for (let i = 0; i <= 14; i++) {
      const t = (i / 14) * 6.2832,
        q = [c[0] + Math.cos(t) * 0.23, c[1] + Math.sin(t) * 0.13, c[2] + Math.sin(t) * 0.19];
      if (p) bar(I, p, q, 0.028, '#1c1f21');
      p = q;
    }
    bar(I, [c[0] - 0.22, c[1], c[2]], [c[0] + 0.22, c[1], c[2]], 0.03, '#1c1f21');
    bar(I, c, [c[0], F + dy - 0.1, dz], 0.05, '#1c1f21');
  }
  const pw = m.half ? [hw - 0.62, 1.24] : [0, 2 * hw - 0.1]; // partition behind the driver
  box(I, 'cabin', pw[0], F, cabZ, pw[1], 1.0, 0.04, '#b9b5a6');
  box(X, 'glass', pw[0], F + 1, cabZ, pw[1], m.ceil - F - 1.12, 0.015, '#fff');
  box(I, 'cabin', pw[0], m.ceil - 0.12, cabZ, pw[1], 0.12, 0.05, '#b9b5a6');
  if (!m.half) for (const x of [-0.1, 0.52]) box(I, 'cabin', x, F, cabZ - 0.02, 0.04, m.ceil - F, 0.05, '#7d8184');
  else cyl(I, hw - 1.24, F, cabZ, 0.02, m.ceil - F, RAIL);
  if (m.half) walls.push([0, cabZ - 0.05, hw, H], [-hw, H - 0.55, hw, H]);
  else walls.push([-hw, cabZ - 0.05, hw, H]);
  walls.push([-hw, -H, hw, -H + 0.35]);
  if (type === 'kt4') {
    // a ticket machine stood on the floor in 2012 (its look is estimated)
    box(I, 'cabin', hw - 0.26, F, 0.68, 0.34, 1.15, 0.26, '#8f979b');
    box(I, 'cabin', hw - 0.435, F + 0.7, 0.68, 0.012, 0.24, 0.18, '#e6c93a');
    walls.push([hw - 0.44, 0.5, hw, 0.84]);
  }

  /* ---- door leaves: one shape, stretched to fit ---- */
  const D = new Batch(false),
    low = F < 0.5,
    dy0 = low ? F + 0.02 : 0.42,
    dy1 = m.head - 0.01,
    g0 = low ? dy0 + 0.12 : type === 'kt4' ? 1.0 : 1.2,
    leaf = (y0, y1, z0, z1) => {
      D.quad('v', [0, y0, z0], [0, y0, z1], [0, y1, z1], [0, y1, z0], [-1, 0, 0], col(m.leaf));
      D.quad(
        'v',
        [0.035, y0, z0],
        [0.035, y0, z1],
        [0.035, y1, z1],
        [0.035, y1, z0],
        [1, 0, 0],
        low ? '#33383b' : m.inn,
      );
    };
  leaf(dy0, g0, 0.02, 0.98);
  leaf(dy1 - 0.1, dy1, 0.02, 0.98);
  const posts = low ? [[0.02, 0.1], [0.9, 0.98]] : [[0.02, 0.14], [0.44, 0.56], [0.86, 0.98]]; // prettier-ignore
  for (const [a, b] of posts) leaf(g0, dy1 - 0.1, a, b);
  D.quad('glass', [0.015, g0, 0.1], [0.015, g0, 0.9], [0.015, dy1 - 0.1, 0.9], [0.015, dy1 - 0.1, 0.1], [-1, 0, 0]);
  const leaves = [];
  for (const [a, b] of m.doors)
    for (const s of [0, 1])
      leaves.push({
        part: parts > 1 && a < 0 ? 1 : 0,
        z: s ? (a + b) / 2 : a,
        w: (b - a) / 2,
        dz: (s ? 1 : -1) * ((b - a) / 2 - 0.06),
      });
  const solid = [...X.map((b, i) => [b, i]), ...leaves.map((_, i) => [D, parts + i])];
  // the two booms of a trolleybus: a metre long, stretched and aimed by Vehicle.place()
  if (kind === 'trolley')
    for (const i of [0, 1]) {
      const B = new Batch(false),
        k = type === 'low' ? '#d8a21c' : '#33383a',
        P = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
      for (let q = 0; q < 5; q++) {
        const a = q * 1.2566,
          b = a + 1.2566;
        B.quad('v', P(a, 0.035, 0), P(b, 0.035, 0), P(b, 0.022, 1), P(a, 0.022, 1), P(a + 0.63, 1, 0), k);
      }
      solid.push([B, parts + leaves.length + i]);
    }

  /* ---- people: the driver first, then riders in seat order, so that a range of the mesh is "the first n" ---- */
  let sd = 11 + L * 10;
  const rnd = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296,
    pick = (a) => a[(rnd() * a.length) | 0];
  for (let i = seats.length - 1; i > 0; i--) {
    const k = (rnd() * (i + 1)) | 0;
    [seats[i], seats[k]] = [seats[k], seats[i]];
  }
  const person = (B, x, z, y, c) => {
    const sk = pick(SKIN),
      leg = pick(['#3a3f4a', '#2c2e33', '#5a5348']);
    B.box('cabin', x, y - 0.06, z + 0.17, 0.33, 0.14, 0.42, leg);
    for (const s of [-1, 1]) {
      B.box('cabin', x + s * 0.09, y - 0.46, z + 0.34, 0.12, 0.42, 0.13, leg);
      B.box('cabin', x + s * 0.21, y + 0.14, z + 0.08, 0.09, 0.32, 0.17, c);
    }
    B.lathe('cabin', x, z - 0.02, [[0.19, y], [0.18, y + 0.2], [0.21, y + 0.42], [0.13, y + 0.5], [0.06, y + 0.52]], 8, c); // prettier-ignore
    B.lathe('cabin', x, z + 0.01, [[0.05, y + 0.5], [0.1, y + 0.58], [0.11, y + 0.68], [0.08, y + 0.77], [0, y + 0.79]], 8, sk); // prettier-ignore
    B.lathe('cabin', x, z - 0.015, [[0.12, y + 0.67], [0.105, y + 0.77], [0, y + 0.83]], 8, pick(HAIR)); // prettier-ignore
  };
  const crowds = [0, 1, 2].map(() => {
    const sets = [],
      ends = []; // [seat number, first index, count]
    let o = 0;
    const put = (n, x, z, y, c) => {
      const B = new Batch(false);
      person(B, x, z, y, c);
      const l = B.buf('cabin', 0, 0).i.length;
      sets.push([B, parts > 1 && z < 0 ? 1 : 0]);
      ends.push([n, o, l]);
      o += l;
    };
    put(-1, ex, ez - 0.2, F + 0.54, '#3c4654');
    seats.slice(0, MAXPAX).forEach(([x, z], i) => put(i, x, z, F + 0.5, pick(CLOTH)));
    return { geo: fuse(sets), ends };
  });

  const r = {
    m,
    parts,
    hull: fuse(solid),
    pane: fuse(solid, { panes: true }),
    near: fuse(I.map((b, i) => [b, i])),
    leaves,
    crowds,
    seats,
    walls,
    doorR: m.doors,
    at,
  };
  cache.set(key, r);
  return r;
}

/* ---------- numbers and destination boards ---------- */
/* One picture per line: its destination board above, the ten digits below, and a white patch for plain plates */
const boards = new Map();
function signMat(S, led) {
  const k = S.head + led;
  if (!boards.has(k))
    boards.set(
      k,
      hullMat({
        alphaTest: 0.35,
        map: canvasTex(
          1024,
          256,
          (c, w) => {
            c.clearRect(0, 0, w, 256);
            c.fillStyle = led ? '#0d0e0f' : '#f2ecd9';
            c.fillRect(0, 0, w, 128);
            c.fillStyle = led ? '#ffab2e' : '#1d1f22';
            c.font = '700 80px "Golos Text",Arial';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText(S.head, w / 2, 68, 985);
            c.fillStyle = '#fff';
            c.fillRect(768, 144, 256, 112);
            c.font = '800 92px Arial,Helvetica,sans-serif';
            for (let i = 0; i < 10; i++) c.fillText(i, i * 64 + 32, 197, 58);
          },
          false,
        ),
      }),
    );
  return boards.get(k);
}
const PLATE = [0.88, 0.2, 0.9, 0.2, 0.9, 0.25, 0.88, 0.25],
  BOARD = [0, 0.51, 1, 0.51, 1, 0.99, 0, 0.99];
/* digits centred on o, u: the reading direction, both in local metres */
function write(B, text, o, u, h, color, up = [0, 1, 0]) {
  const w = h * 0.6,
    n = [u[2] * up[1], 0, -u[0] * up[1]];
  [...String(text)].forEach((c, i, a) => {
    const d = +c,
      s = (i - a.length / 2) * w,
      p = (k, v) => [0, 1, 2].map((q) => o[q] + u[q] * (s + k * w) + up[q] * (v - 0.5) * h);
    // hints point against the reading direction's right-hand normal, towards the reader
    B.quad('g', p(0, 0), p(1, 0), p(1, 1), p(0, 1), [-n[0], 0, -n[2]], color, [
      d / 16,
      0.0625,
      (d + 1) / 16,
      0.0625,
      (d + 1) / 16,
      0.4375,
      d / 16,
      0.4375,
    ]);
  });
}
/* One vehicle, drawn as a few skinned meshes that share one skeleton. Bones: the sections (one, or two halves), then the
   door leaves, then a trolleybus' booms. `i` is its number on the line, `id` its fleet number. */
function vehicleMesh(kind, S, i, id) {
  const type = typeFor(kind, i),
    b = body(kind, type, S.look),
    { m } = b,
    H = m.L / 2,
    g = new THREE.Group(),
    U = g.userData,
    node = (parent) => {
      const q = new THREE.Object3D();
      q.rotation.order = 'YXZ';
      parent.add(q);
      return q;
    };
  U.secs = Array.from({ length: b.parts }, () => node(g));
  U.leaves = b.leaves.map((l) => Object.assign(node(U.secs[l.part]), { leaf: l }));
  if (kind === 'trolley') U.poles = [node(g), node(g)];
  const bones = [...U.secs, ...U.leaves, ...(U.poles || [])],
    skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), // prettier-ignore
    room = new THREE.Sphere(new THREE.Vector3(0, 2, 0), H + (U.poles ? 7 : 3)),
    mesh = (geo, mat, shadow) => {
      const q = new THREE.SkinnedMesh(geo, mat);
      q.bind(skeleton, new THREE.Matrix4());
      q.boundingSphere = room;
      q.castShadow = q.receiveShadow = !!shadow;
      g.add(q);
      return q;
    };
  mesh(b.hull, VMat.hull, true);
  mesh(b.pane, VMat.pane);
  const c = b.crowds[i % 3],
    geo = new THREE.BufferGeometry(); // shares the buffers, keeps its own ranges
  for (const k in c.geo.attributes) geo.setAttribute(k, c.geo.attributes[k]);
  geo.setIndex(c.geo.index);
  U.crowd = { q: mesh(geo, [VMat.hull]), geo, ends: c.ends };
  U.riders = [mesh(b.near, VMat.hull), U.crowd.q]; // only drawn close by: interiors and people
  // route and fleet numbers
  const T = [new Batch(false), new Batch(false)],
    front = (x, y, d = 0.02) => [x, y, b.at([0, H, m.rake], y)[2] + d],
    fwd = [1, 0, 0];
  if (type === 'kt4') {
    const c = '#111316';
    for (const [x, y, w, h, k] of [
      [0, 2.42, 0.32, 0.27, '#f4f1e6'],
      [-0.52, 1.66, 0.3, 0.2, '#efd21a'],
    ]) {
      // prettier-ignore
      const [a, d] = [front(x, y - h / 2), front(x, y + h / 2)];
      T[0].quad(
        'v',
        [x - w / 2, a[1], a[2]],
        [x + w / 2, a[1], a[2]],
        [x + w / 2, d[1], d[2]],
        [x - w / 2, d[1], d[2]],
        [0, 0, 1],
        k,
        PLATE,
      );
    }
    write(T[0], S.no, front(0, 2.42, 0.035), fwd, 0.23, c);
    write(T[0], S.no, front(-0.52, 1.66, 0.035), fwd, 0.15, c);
    write(T[0], id, front(0, 1.07, 0.02), fwd, 0.26, c);
    write(T[0], id, [-hwOf(m), 1.2, 3.3], [0, 0, 1], 0.18, c);
    write(T[1], id, [hwOf(m), 1.2, -5.4], [0, 0, -1], 0.18, c);
    write(T[1], id, [0, 1.2, -H - 0.02], [-1, 0, 0], 0.2, c);
  } else {
    const c = type === 'low' ? '#f2f4f2' : type === 'rvz' ? '#f1e6cc' : '#f4f4ee',
      y = type === 'low' ? 0.87 : 1.05;
    write(T[0], id, front(type === 'low' ? 0.6 : 0, y), fwd, type === 'low' ? 0.12 : 0.17, c);
    write(T[0], id, [-hwOf(m), y, type === 'low' ? 2.2 : 2.7], [0, 0, 1], 0.14, c);
    write(T[0], id, [hwOf(m), y, 1], [0, 0, -1], 0.16, c);
    write(T[0], id, [0, y, -H - 0.02], [-1, 0, 0], 0.14, c);
    // boards: front, beside the front door, and the number at the back
    const led = type === 'low',
      w = led ? 0.86 : 0.74,
      by = led ? 2.62 : m.head + 0.05,
      a = front(0, by),
      d = front(0, by + 0.24),
      sy = led ? 2.1 : m.sill + 0.04,
      sz = m.doors.at(-1)[0] - 0.75,
      x = -hwOf(m) - 0.012;
    T[0].quad('b', [-w, a[1], a[2]], [w, a[1], a[2]], [w, d[1], d[2]], [-w, d[1], d[2]], [0, 0, 1], '#fff', BOARD);
    T[0].quad(
      'b',
      [x, sy, sz - 0.55],
      [x, sy, sz + 0.55],
      [x, sy + 0.17, sz + 0.55],
      [x, sy + 0.17, sz - 0.55],
      [-1, 0, 0],
      '#fff',
      BOARD,
    );
  }
  mesh(fuse(T.map((B, p) => [B, p]), { uv: true }), signMat(S, type === 'low')); // prettier-ignore
  Object.assign(U, {
    type,
    seats: b.seats,
    walls: b.walls,
    doorR: b.doorR,
    doorZ: b.doorR.map((d) => (d[0] + d[1]) / 2),
    poleY: m.top + 0.42,
    // what the rest of the game asks of a vehicle
    size: { L: m.L, hw: m.hw, floor: m.floor, eye: [m.eye[0], m.eye[1], H - 1.5], joint: !!m.joint, sill: m.sill },
  });
  slideDoors(U, m.hw, 0);
  return g;
}
const hwOf = (m) => m.hw + 0.012;

function slideDoors(U, hw, k) {
  if (U.open === k) return;
  U.open = k;
  for (const q of U.leaves) {
    q.position.set(-hw - 0.03 - Math.min(0.05, k * 0.3), 0, q.leaf.z + q.leaf.dz * k);
    q.scale.z = q.leaf.w;
  }
}
/* the first `n` riders, without the one in seat number `skip`; the driver unless the player drives */
function showCrowd(U, n, skip, driver) {
  for (const r of U.riders) r.visible = true;
  const { q, geo, ends } = U.crowd;
  geo.clearGroups();
  let from = -1,
    to = 0;
  for (const [i, o, c] of ends) {
    const on = i < 0 ? driver : i < n && i !== skip;
    if (on && from < 0) from = o;
    if (on) to = o + c;
    else if (from >= 0) {
      geo.addGroup(from, to - from, 0);
      from = -1;
    }
  }
  if (from >= 0) geo.addGroup(from, to - from, 0);
  q.visible = geo.groups.length > 0;
}
/* the materials that glow more at night */
const vehicleMats = () => (VMat.hull ? [VMat.hull, ...boards.values()] : []);
export { vehicleMats, vehicleMesh, slideDoors, showCrowd, CLOTH, SKIN, HAIR, MAXPAX };
