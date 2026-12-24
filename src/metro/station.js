/* Almaty Lines - one platform builder for every station. A look (looks.js) gives the cross-section, the materials and
   what makes the station itself; everything here is shared: tracks, platform edges, stairs, escalators, ticket hall.
   Local axes: x across, z along the line, y 0 the platform floor.
   What nobody has photographed (ticket halls, most escalator tunnels) is plain on purpose and marked ESTIMATED. */
import * as THREE from 'three';
import { Batch, canvasTex } from '../city.js';
import { streetAt } from '../map.js';
import { signOf } from '../names.js';
import { ALL, HALF, LINE, named } from './line.js';
import { arcade, arch, gable, isShared, lit, mats, panel, roofAt, stone, sweep } from './kit.js';

const TAN = Math.tan(Math.PI / 6); // all escalators here climb at 30 degrees
const BED = -1.1;

/* names and arrows: one picture per station, cut up by uv */
function signs(st) {
  const kk = st.n.kk.toUpperCase(),
    row = 128;
  return canvasTex(
    1024,
    1024,
    (g, W) => {
      const line = (i, bg, f) => {
        g.save();
        g.translate(0, i * row);
        g.fillStyle = bg;
        g.fillRect(0, 0, W, row);
        g.textBaseline = 'middle';
        f();
        g.restore();
      };
      const m = (x) => {
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(x, 64, 46, 0, 7);
        g.fill();
        g.fillStyle = '#c8232c';
        g.font = '800 62px Unbounded,Arial';
        g.textAlign = 'center';
        g.fillText('M', x, 68);
      };
      const to = (d) => LINE.ends[d].n;
      // 0, 1: signs across the hall, read facing +z and facing -z
      [1, -1].forEach((d, i) =>
        line(i, '#14181d', () => {
          m(W / 2);
          g.fillStyle = '#fff';
          for (const [side, q] of [
            ['left', to(-d)],
            ['right', to(d)],
          ]) {
            const l = side === 'left';
            g.textAlign = l ? 'left' : 'right';
            g.font = '700 60px "Golos Text",Arial';
            g.fillText(l ? '←' : '→', l ? 14 : W - 14, 62);
            g.font = '700 40px "Golos Text",Arial';
            g.fillText(q.kk, l ? 90 : W - 90, 44, 340);
            g.font = '500 28px "Golos Text",Arial';
            g.fillText(q.en, l ? 90 : W - 90, 92, 340);
          }
        }),
      );
      // 2: the stations of the line as raised blocks on a blue strip, this one lifted (photo metro-004-2012, Abay)
      line(2, '#1d4f9c', () => {
        const n = ALL.length,
          w = (W - 16) / n;
        ALL.slice()
          .reverse()
          .forEach((s, i) => {
            const here = s === st.f,
              y = here ? 16 : 32;
            g.fillStyle = '#9b1f28';
            g.fillRect(12 + i * w, y + 48, w - 6, 26);
            g.fillStyle = here ? '#e8e9ea' : '#aeb2b6';
            g.fillRect(12 + i * w, y, w - 6, 50);
            g.fillStyle = here ? '#9b1f28' : '#7d6320';
            g.font = '700 19px "Golos Text",Arial';
            g.textAlign = 'center';
            const p = named(s).n.kk.toUpperCase().split(' '),
              a = p.length > 1 ? [p.slice(0, -1).join(' '), p.at(-1)] : p;
            a.forEach((t, j) => g.fillText(t, 9 + (i + 0.5) * w, y + (a.length > 1 ? 15 + j * 21 : 26), w - 12));
          });
      });
      // 3: way out
      line(3, '#1c5fb4', () => {
        m(70);
        g.fillStyle = '#fff';
        g.textAlign = 'left';
        g.font = '700 46px "Golos Text",Arial';
        g.fillText('Қалаға шығу', 150, 44);
        g.font = '500 32px "Golos Text",Arial';
        g.fillText('Выход в город   ·   Way out', 150, 94);
        g.font = '700 80px "Golos Text",Arial';
        g.textAlign = 'right';
        g.fillText('↑', W - 30, 64);
      });
      // 4: to the trains
      line(4, '#1c5fb4', () => {
        m(70);
        g.fillStyle = '#fff';
        g.textAlign = 'left';
        g.font = '700 50px "Golos Text",Arial';
        g.fillText(kk, 150, 44, 760);
        g.font = '500 32px "Golos Text",Arial';
        g.fillText('Пойыздарға   ·   К поездам   ·   To the trains', 150, 94);
      });
      // 5: ticket office
      line(5, '#f1ead8', () => {
        g.fillStyle = '#23303a';
        g.textAlign = 'center';
        g.font = '700 54px "Golos Text",Arial';
        g.fillText('Билет кассасы  ·  Касса  ·  Tickets', W / 2, 66);
      });
      line(6, '#14181d', () => {});
      line(7, '#14181d', () => {});
    },
    false,
  );
}
const UV = (row, a = 0, b = 1) => [a, 1 - (row + 1) / 8, b, 1 - row / 8];

/* the raised letters on the wall behind the tracks */
function nameTex(st, L) {
  const [a, b] = L.lettering || [st.n.kk.toUpperCase(), 'БЕКЕТІ'];
  return canvasTex(
    1024,
    192,
    (g, w) => {
      g.clearRect(0, 0, w, 192);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const put = (t, y, px, sp) => {
        g.font = `700 ${px}px "Golos Text",Arial`;
        try {
          g.letterSpacing = sp + 'px';
        } catch (e) {}
        g.fillStyle = 'rgba(0,0,0,.45)';
        g.fillText(t, w / 2 + 4, y + 4, w - 20);
        g.fillStyle = L.letterC || '#5d4b32';
        g.fillText(t, w / 2, y, w - 20);
      };
      put(a, 70, 100, L.spacing ?? 6);
      if (b) put(b, 154, 50, L.spacing ?? 6);
    },
    false,
  );
}

const oval = (hw, h) => (x) => h * Math.sqrt(Math.max(0, 1 - (x / hw) ** 2));

/* st: a station of LINE; L: its look. sky: the material of the daylight seen up the street stairs.
   Returns { g, mirror, walk, blocks, exits, belts, dispose } */
export function buildStation(st, L, sky, clock) {
  const M = { ...mats(), ...L.materials(), sky, clock },
    g = new THREE.Group(),
    hall = new Batch(false), // mirrored in the floor
    B = new Batch(false),
    walk = [], // [x0, z0, x1, z1, y at z0, y at z1, belt speed]
    blocks = [], // [x0, z0, x1, z1]
    exits = [],
    belts = [],
    { hw, tc } = L,
    tw = tc + (L.trackSide || 1.85);
  M.sign = lit(signs(st));
  M.name = stone(nameTex(st, L), { transparent: true, alphaTest: 0.25 });
  const ctx = { B, hall, M, st, L, walk, blocks, tw, HALF, belts };

  /* ---------- the halls ---------- */
  const side = L.single ? null : arch(L.back, L.backTop, tw, L.trackTop, L.sideCrown, 14, 0.9),
    main = L.vault; // [x, y] from one side to the other
  if (!L.single) {
    for (const s of [-1, 1]) {
      const wall = { s, z0: -HALF, z1: HALF, X: L.X, back: L.back, top: L.top, backTop: L.backTop, ...L.arcade };
      if (L.portals) L.portals(ctx, s);
      else arcade(hall, wall);
      // side hall: its vault, the end walls with the tunnel mouths
      sweep(
        hall,
        'side',
        side.map(([x, y]) => [x * s, y]),
        -HALF,
        HALF,
        {
          inside: [s * tc, 1],
          us: L.sideTile || 4,
          vs: L.sideTile || 4,
          c: L.sideC,
          tint: (u) => 0.72 + 0.28 * Math.sin(Math.PI * u),
        },
      );
      for (const e of [-1, 1])
        gable(
          B,
          'side',
          ...(s > 0 ? [L.back, tw] : [-tw, -L.back]),
          (x) => roofAt(side, Math.abs(x)),
          e * (HALF - 0.02),
          -e,
          {
            over: 0.3,
            floor: (x) => {
              const d = Math.abs(x) - tc;
              return Math.abs(d) < 1.9 ? 0.9 + oval(1.9, 1.95)(d) : Math.abs(x) > hw ? BED : 0;
            },
            cuts: [s * (tc - 1.9), s * (tc + 1.9), s * hw],
            s: L.sideTile || 4,
            c: L.sideC,
            n: 30,
          },
        );
      // passages through the wall
      const h = L.arcade.w / 2 - 0.34,
        x0 = L.ch - 0.6,
        x1 = L.back + 0.6;
      for (const z of L.arcade.zs) walk.push(s > 0 ? [x0, z - h, x1, z + h, 0, 0] : [-x1, z - h, -x0, z + h, 0, 0]);
      walk.push(
        s > 0
          ? [L.back + 0.32, -HALF + 0.4, hw - 0.3, HALF - 0.4, 0, 0]
          : [-hw + 0.3, -HALF + 0.4, -L.back - 0.32, HALF - 0.4, 0, 0],
      );
    }
    walk.push([-L.ch + (L.margin || 0.4), -HALF + 0.5, L.ch - (L.margin || 0.4), HALF - 0.5, 0, 0]);
  } else walk.push([-hw + 0.3, -HALF + 0.4, hw - 0.3, HALF - 0.4, 0, 0]);
  // a vault with light painted on it (looks.js, washed) has one picture from side to side, L.lightEvery long
  const over = main.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - main[i - 1][0], p[1] - main[i - 1][1]) : 0), 0),
    tile = L.lightEvery ? { us: L.lightEvery, vs: over } : { us: L.vaultTile || 6, vs: L.vaultTile || 6 };
  ctx.tile = tile;
  sweep(hall, 'vault', main, -HALF, HALF, {
    inside: [0, 1],
    ...tile,
    c: L.vaultC,
    n: L.vaultN || 26,
    tint: L.glow,
  });

  /* ---------- floor, platform edges, tracks ---------- */
  const xi = hw - L.edge.reduce((a, q) => a + q[1], 0),
    [fw, fl] = L.floorSize;
  B.quad('floor', [-xi, 0, -HALF], [xi, 0, -HALF], [xi, 0, HALF], [-xi, 0, HALF], [0, 1, 0], '#fff', [
    -xi / fw + 0.5,
    -HALF / fl,
    xi / fw + 0.5,
    -HALF / fl,
    xi / fw + 0.5,
    HALF / fl,
    -xi / fw + 0.5,
    HALF / fl,
  ]);
  for (const s of [-1, 1]) {
    let x = hw;
    for (const [m, w, c] of L.edge) {
      B.quad(
        m,
        [s * x, 0, -HALF],
        [s * (x - w), 0, -HALF],
        [s * (x - w), 0, HALF],
        [s * x, 0, HALF],
        [0, 1, 0],
        c,
        m === 'tactile' ? [0, 0, w / 0.3, 0, w / 0.3, 346, 0, 346] : [0, 0, w / 1.2, 0, w / 1.2, 87, 0, 87],
      );
      x -= w;
    }
    B.quad(
      'plain',
      [s * hw, BED, -HALF],
      [s * hw, BED, HALF],
      [s * hw, 0, HALF],
      [s * hw, 0, -HALF],
      [s, 0, 0],
      '#4d4b48',
    );
    B.quad(
      'plain',
      [s * hw, -0.2, -HALF],
      [s * hw, -0.2, HALF],
      [s * (hw + 0.06), 0, HALF],
      [s * (hw + 0.06), 0, -HALF],
      [s, -0.2, 0],
      '#8d8b87',
    );
    // wall behind the track
    if (!L.trackWall)
      sweep(
        B,
        'track',
        [
          [s * tw, -0.2],
          [s * tw, L.trackTop],
        ],
        -HALF,
        HALF,
        {
          inside: [0, 1],
          us: L.trackTile?.[0] || 4,
          vs: L.trackTile?.[1] || 4,
          v0: -0.2,
          c: L.trackC,
        },
      );
    else L.trackWall(ctx, s);
    B.quad(
      'plain',
      [s * tw, BED, -HALF],
      [s * tw, BED, HALF],
      [s * tw, -0.2, HALF],
      [s * tw, -0.2, -HALF],
      [-s, 0, 0],
      '#3b3835',
    );
    for (const z of L.nameZ || [-30, 0, 30]) panel(B, 'name', s * (tw - 0.05), L.nameY || 1.5, z, 5.4, 1.01, [-s, 0]);
    for (const z of L.mapZ || [-15, 15])
      panel(B, 'sign', s * (tw - 0.06), L.mapY || 1.55, z, L.mapW || 7.5, (L.mapW || 7.5) / 8, [-s, 0], '#fff', UV(2));
  }

  /* ---------- furniture shared by all: hanging signs and clocks ---------- */
  for (const z of L.signZ || [-22, 22]) {
    const y = L.signY || 3.1;
    B.box('plain', 0, y, z, 3.4, 0.44, 0.1, '#14181d');
    panel(B, 'sign', 0, y + 0.01, z - 0.06, 3.36, 0.42, [0, -1], '#fff', UV(0));
    panel(B, 'sign', 0, y + 0.01, z + 0.06, 3.36, 0.42, [0, 1], '#fff', UV(1));
    for (const x of [-1.5, 1.5])
      B.box('plain', x, y + 0.44, z, 0.03, Math.max(0.1, roofAt(main, x) - y - 0.44), 0.03, '#777c80');
  }
  for (const s of [-1, 1])
    for (const z of [-34, 0, 34]) {
      const x = s * (hw - 1.4),
        y = 2.55,
        r = s < 0 ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5]; // trains keep right: the track at -x goes on along +z
      B.box('plain', x, y, z, 1.7, 0.42, 0.12, '#1b1f24');
      panel(B, 'clock', x, y + 0.01, z - 0.07, 1.66, 0.4, [0, -1], '#fff', r);
      panel(B, 'clock', x, y + 0.01, z + 0.07, 1.66, 0.4, [0, 1], '#fff', r);
      const top = roofAt(side || main, side ? Math.abs(x) : x);
      B.box('plain', x, y + 0.42, z, 0.05, Math.max(0.05, top - y - 0.42), 0.05, '#777c80');
    }

  /* ---------- ways out ---------- */
  for (const e of [-1, 1])
    if (L.exits.includes(e)) {
      wayOut(ctx, e, main, exits);
      // what the floor reflects instead of the stair
      const x = L.single ? tw : L.X(0);
      B.quad(
        'plain',
        [-x, -7, e * HALF],
        [x, -7, e * HALF],
        [x, -0.01, e * HALF],
        [-x, -0.01, e * HALF],
        [0, 0, -e],
        L.vest.wall,
      );
    } else {
      hall.at(0, 0, e > 0 ? 0 : Math.PI);
      L.closed({ ...ctx, B: hall }, e); // seen in the floor as well
      hall.at();
    }
  L.decor(ctx);

  /* ---------- meshes ---------- */
  const hg = new THREE.Group();
  hall.build(M, hg, { shadow: false });
  B.build(M, g, { shadow: false });
  g.traverse((m) => m.material?.userData.order && (m.renderOrder = m.material.userData.order));
  const mirror = hg.clone();
  mirror.scale.y = -1;
  g.add(hg, mirror);
  for (const b of belts) g.add(b.m);
  g.position.z = st.s;
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!belts.some((b) => b.m === m)) m.matrixAutoUpdate = false;
  });
  return {
    g,
    mirror,
    floors: Object.values(M).filter((m) => m.userData.a),
    walk,
    blocks,
    exits,
    belts,
    st,
    L,
    dispose() {
      g.traverse((m) => m.geometry?.dispose());
      for (const m of Object.values(M))
        if (!isShared(m) && m !== sky && m !== clock) {
          m.map?.dispose();
          m.dispose();
        }
    },
  };
}

/* stairs from the platform, a landing, the escalators and the ticket hall, built looking out along +z */
function wayOut(ctx, e, main, exits) {
  const { B, M, L, st, walk, blocks, belts } = ctx,
    W = L.vest,
    deep = L.rise > 0,
    up = deep ? 3 : 3.4, // the fixed stair
    n = deep ? 20 : 23,
    run = n * 0.31,
    za = HALF,
    zb = za + run + 0.6,
    put = (x0, z0, x1, z1, y0, y1, v) =>
      walk.push(e > 0 ? [x0, z0, x1, z1, y0, y1, v] : [-x1, -z1, -x0, -z0, y1, y0, v && -v]),
    wall = (x0, z0, x1, z1) => blocks.push(e > 0 ? [x0, z0, x1, z1] : [-x1, -z1, -x0, -z0]);
  B.at(0, 0, e > 0 ? 0 : Math.PI);

  /* the stair */
  const sw = L.single ? 3.05 : Math.min(L.X(0), L.X(3)) - 0.05,
    ow = L.single ? sw : Math.min(sw, 2.7), // half the opening at the head of the stair
    vw = L.single ? sw : Math.max(L.X(0), L.X(3)) + 0.1; // the steps run on into walls that lean
  for (let i = 0; i < n; i++) {
    const y = (i * up) / n,
      z = za + i * 0.31;
    B.quad('plain', [-vw, y, z], [vw, y, z], [vw, y + up / n, z], [-vw, y + up / n, z], [0, 0, -1], W.riser);
    B.quad(
      'plain',
      [-vw, y + up / n, z],
      [vw, y + up / n, z],
      [vw, y + up / n, z + 0.31],
      [-vw, y + up / n, z + 0.31],
      [0, 1, 0],
      W.step,
    );
    B.quad(
      'plain',
      [-vw, y + up / n + 0.002, z],
      [vw, y + up / n + 0.002, z],
      [vw, y + up / n + 0.002, z + 0.05],
      [-vw, y + up / n + 0.002, z + 0.05],
      [0, 1, 0],
      '#d8d2c4',
    );
  }
  put(-sw + 0.4, za - 0.9, sw - 0.4, za, 0, 0);
  put(-sw + 0.4, za, sw - 0.4, za + run, 0, up);
  for (const s of [-1, 1]) {
    const x = s * (sw - 0.22);
    for (const y of [0.75, 1.0])
      B.quad(
        'steel',
        [x - 0.03, y, za],
        [x + 0.03, y, za],
        [x + 0.03, y + up, za + run],
        [x - 0.03, y + up, za + run],
        [0, 1, -0.4],
        '#d3d7da',
      );
    for (let i = 0; i <= 4; i++) B.box('steel', x, (i * up) / 4, za + (run * i) / 4, 0.05, 1, 0.05, '#c5cacd');
  }
  if (L.single) L.exitArch(ctx, e, { za, zb, sw, ow, up, run });
  else {
    // the hall goes on over the stair, without openings
    const gw = Math.max(L.X(0), L.X(3), L.X(L.top), ...main.map((p) => Math.abs(p[0]))) + 0.3;
    for (const s of [-1, 1])
      arcade(B, { ...L.arcade, s, z0: za, z1: zb, X: L.X, back: L.X(0) + 0.3, top: L.top, zs: [], outer: undefined });
    sweep(B, 'vault', main, za, zb, {
      inside: [0, 1],
      ...ctx.tile,
      c: L.vaultC,
      tint: () => 0.85,
    });
    L.cornice?.(B, za, zb);
    gable(B, 'plain', -gw, gw, (x) => Math.max(L.top + 0.1, roofAt(main, x)), zb, -1, {
      over: 0.4,
      floor: (x) => (Math.abs(x) < ow ? up + 2.35 : 0),
      cuts: [-ow, ow],
      c: W.wall,
    });
    B.box('plain', 0, up + 2.2, zb, ow * 2, 0.15, 0.3, W.trim);
    panel(B, 'sign', 0, up + 2.36, zb - 0.02, 3.2, 0.4, [0, -1], '#fff', UV(3));
  }
  B.quad('plain', [-vw, up, za + run], [vw, up, za + run], [vw, up, zb], [-vw, up, zb], [0, 1, 0], W.floor);

  /* a plain box of a room: ESTIMATED finishes */
  const room = (z0, z1, hw, y, h, near, far) => {
    B.quad('vfloor', [-hw, y, z0], [hw, y, z0], [hw, y, z1], [-hw, y, z1], [0, 1, 0], '#fff', [
      -hw / 2.4,
      z0 / 2.4,
      hw / 2.4,
      z0 / 2.4,
      hw / 2.4,
      z1 / 2.4,
      -hw / 2.4,
      z1 / 2.4,
    ]);
    B.quad('plain', [-hw, y + h, z0], [hw, y + h, z0], [hw, y + h, z1], [-hw, y + h, z1], [0, -1, 0], '#e4e3de');
    for (const s of [-1, 1])
      B.quad('vwall', [s * hw, y, z0], [s * hw, y, z1], [s * hw, y + h, z1], [s * hw, y + h, z0], [-s, 0, 0], '#fff', [
        z0 / 1.8,
        0,
        z1 / 1.8,
        0,
        z1 / 1.8,
        h / 1.8,
        z0 / 1.8,
        h / 1.8,
      ]);
    // end walls with openings [x, half width, height]
    for (const [z, to, holes] of [
      [z0, 1, near],
      [z1, -1, far],
    ])
      gable(B, 'vwall', -hw, hw, () => y + h, z, to, {
        n: 1,
        cuts: holes.flatMap(([x, w]) => [x - w, x + w]),
        floor: (x) => {
          const q = holes.find((o) => Math.abs(x - o[0]) < o[1]);
          return q ? y + q[2] : y;
        },
        s: 1.8,
      });
    for (let z = z0 + 1.2; z < z1 - 0.5; z += 2.4)
      for (let x = -Math.floor(hw / 2.4) * 2.4 + (Math.floor((hw * 2) / 2.4) % 2 ? 0 : 0); x < hw - 0.4; x += 2.4)
        B.box('glow', x, y + h - 0.03, z, 0.62, 0.04, 0.62, '#fff7e6');
  };
  let z = zb,
    y = up;
  if (deep) {
    const EH = 4.35, // half width of the escalator tunnel
      zc = zb + 5,
      run2 = L.rise / TAN,
      zd = zc + run2;
    room(zb, zc, EH, up, 3.5, [[0, ow, 2.35]], [[0, EH, 3.4]]);
    put(-sw + 0.5, za + run, sw - 0.5, zb + 0.1, up, up);
    put(-ow + 0.4, zb - 0.5, ow - 0.4, zb + 0.6, up, up);
    put(-EH + 0.4, zb + 0.4, EH - 0.4, zc - 0.6, up, up);
    // the sloping tunnel and four belts: two up on the right, two down
    const rise = (q) => (q - zc) * TAN,
      tube = arch(EH, up + 0.6, -EH, up + 0.6, up + 4.1, 14);
    sweep(B, 'plain', [[EH, up - 1], ...tube, [-EH, up - 1]], zc, zd, {
      inside: [0, up + 1],
      c: W.tunnel,
      rise,
      n: 8,
      tint: (u) => 0.66 + 0.34 * Math.sin(Math.PI * u),
    });
    gable(B, 'plain', -EH, EH, (x) => up + L.rise + 4.6, zd, -1, {
      floor: (x) => up + L.rise + Math.min(3.1, 0.6 + oval(EH, 3.5)(x)),
      c: '#4b4640',
    });
    // the walls round both mouths of the tunnel: cut where the vault is cut and 5 cm smaller, so they hide its edge
    const lip = tube.map(([x, v]) => [(x * (EH - 0.05)) / EH, v - up - 0.05]).reverse(),
      mouth = (q, h, to) =>
        gable(B, 'plain', -EH, EH, () => h + 3.5, q, to, {
          n: 1,
          cuts: lip.map((p) => p[0]),
          floor: (x) => h + Math.min(3.5, Math.max(0, roofAt(lip, x))),
          c: W.wall,
        });
    mouth(zc - 0.02, up, -1);
    mouth(zd + 0.02, up + L.rise, 1);
    const STEP = 0.4,
      zig = new Batch(false),
      X = [-2.7, -0.95, 0.95, 2.7];
    const count = Math.ceil(run2 / (STEP * Math.cos(Math.PI / 6)));
    const dz = STEP * Math.cos(Math.PI / 6),
      dy = dz * TAN;
    for (let i = 0; i <= count; i++) {
      const a = i * dz,
        b = i * dy;
      zig.quad('plain', [-0.5, b, a], [0.5, b, a], [0.5, b + dy, a], [-0.5, b + dy, a], [0, 0, -1], '#2b2c2e');
      zig.quad(
        'plain',
        [-0.5, b + dy, a],
        [0.5, b + dy, a],
        [0.5, b + dy, a + dz],
        [-0.5, b + dy, a + dz],
        [0, 1, 0],
        '#4b4d50',
      );
      zig.quad(
        'plain',
        [-0.5, b + dy + 0.003, a],
        [0.5, b + dy + 0.003, a],
        [0.5, b + dy + 0.003, a + 0.03],
        [-0.5, b + dy + 0.003, a + 0.03],
        [0, 1, 0],
        '#d6b01e',
      );
    }
    const zg = new THREE.Group();
    const [zm] = zig.build(M, zg, { shadow: false });
    for (const x of X) {
      const dir = x < 0 ? 1 : -1,
        m = new THREE.Mesh(zm.geometry, M.plain);
      m.rotation.y = e > 0 ? 0 : Math.PI;
      belts.push({ m, x: x * e, z: zc * e, y: up, dir, e, dz, dy });
      put(x - 0.24, zc - 0.7, x + 0.24, zc + 0.01, up, up);
      put(x - 0.24, zc, x + 0.24, zd, up, up + L.rise, dir * 0.75);
      put(x - 0.24, zd - 0.01, x + 0.24, zd + 0.7, up + L.rise, up + L.rise);
    }
    // balustrades between the belts, with their lamps
    for (const [x, w] of [
      [-3.85, 1.0],
      [-1.825, 0.62],
      [0, 0.78],
      [1.825, 0.62],
      [3.85, 1.0],
    ]) {
      const c = [
        [x - w / 2, up - 0.3],
        [x - w / 2 + 0.05, up + 0.9],
        [x + w / 2 - 0.05, up + 0.9],
        [x + w / 2, up - 0.3],
      ];
      sweep(B, 'steel', c.slice(0, 2), zc - 0.6, zd + 0.6, {
        inside: [x - 9, up],
        c: '#8f9296',
        rise: (q) => Math.max(0, Math.min(L.rise, rise(q))),
        n: 60,
      });
      sweep(B, 'steel', c.slice(2, 4), zc - 0.6, zd + 0.6, {
        inside: [x + 9, up],
        c: '#8f9296',
        rise: (q) => Math.max(0, Math.min(L.rise, rise(q))),
        n: 60,
      });
      sweep(B, 'plain', [c[1], c[2]], zc - 0.6, zd + 0.6, {
        inside: [x, up + 9],
        c: '#a59b86',
        rise: (q) => Math.max(0, Math.min(L.rise, rise(q))),
        n: 60,
      });
      for (const s of [-1, 1])
        sweep(
          B,
          'plain',
          [
            [x + s * (w / 2) - 0.045, up + 0.9],
            [x + s * (w / 2) - 0.045, up + 0.97],
            [x + s * (w / 2) + 0.045, up + 0.97],
            [x + s * (w / 2) + 0.045, up + 0.9],
          ],
          zc - 0.6,
          zd + 0.6,
          {
            inside: [x + s * (w / 2), up - 9].map((v, i) => (i ? up + 0.9 : v)),
            c: '#17181a',
            rise: (q) => Math.max(0, Math.min(L.rise, rise(q))),
            n: 60,
          },
        );
      for (const s of [zc - 0.6, zd + 0.6]) B.box('steel', x, up + (s > zd ? L.rise : 0), s, w, 0.95, 0.06, '#8f9296');
      if (Math.abs(x) > 1 && Math.abs(x) < 3)
        for (let q = zc + 2; q < zd - 1; q += 3) {
          const h = up + 0.9 + rise(q);
          if (L.panels) {
            // Abay: lit panels on posts (abay-escalator.jpg); left blank, no adverts
            B.box('plain', x, h, q, 0.08, 0.35, 0.08, '#6b6f73');
            B.box('plain', x, h + 0.33, q, 0.1, 0.84, 0.54, '#d8dadc');
            for (const f of [-1, 1]) B.box('glow', x + f * 0.055, h + 0.38, q, 0.01, 0.74, 0.44, '#f6e9d2');
          } else {
            B.cyl('plain', x, h, q, 0.13, 0.22, '#26231f', 8);
            B.lathe(
              'glow',
              x,
              q,
              [
                [0.11, h + 0.22],
                [0.11, h + 1],
                [0, h + 1.05],
              ],
              8,
              '#fff3d8',
            );
          }
        }
    }
    y = up + L.rise;
    z = zd;
    const ze = zd + 3.4;
    B.at(0, 0, e > 0 ? 0 : Math.PI);
    put(-EH + 0.4, zd + 0.6, EH - 0.4, ze + 0.6, y, y);
    for (const s of [-1, 1])
      B.quad(
        'plain',
        [s * EH, y, zd],
        [s * EH, y, ze],
        [s * EH, y + 3.4, ze],
        [s * EH, y + 3.4, zd],
        [-s, 0, 0],
        W.wall,
      );
    B.quad('plain', [-EH, y, zd], [EH, y, zd], [EH, y, ze], [-EH, y, ze], [0, 1, 0], W.floor);
    B.quad(
      'plain',
      [-EH, y + 3.4, zd],
      [EH, y + 3.4, zd],
      [EH, y + 3.4, ze + 0.05], // on into the ticket hall: no pinholes between the two ceilings
      [-EH, y + 3.4, ze + 0.05],
      [0, -1, 0],
      '#e4e3de',
    );
    z = ze;
  } else {
    put(-sw + 0.4, za + run - 0.01, sw - 0.4, zb + 1.2, up, up);
  }

  /* the ticket hall. ESTIMATED: that there are gates, a detector frame and a bag scanner is reported; not the plan */
  const VW = 10,
    VL = 19,
    zf = z + VL,
    list = st.doors.filter((d) => st.doors.length < 5 || (d.end === 'north') === e < 0),
    xs = list.map((_, i) => (i - (list.length - 1) / 2) * (list.length > 3 ? 4.8 : 5.6));
  room(
    z,
    zf,
    VW,
    y,
    3.4,
    [[0, deep ? 4.35 : ow, deep ? 3.4 : 2.6]],
    xs.map((x) => [x, 1.7, 2.55]),
  );
  put(-VW + 0.4, z + 0.35, VW - 0.4, zf - 0.4, y, y);
  panel(B, 'sign', 0, y + (deep ? 2.72 : 2.75), z + 0.06, 4.6, 0.58, [0, 1], '#fff', UV(4));
  const zg = z + 7.5;
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.1;
    B.box('steel', x, y, zg, 0.26, 0.98, 1.3, '#c3c8cc');
    B.box('plain', x, y + 0.98, zg, 0.28, 0.04, 1.32, '#2a2f35');
    B.box('glow', x, y + 1.021, zg + 0.4, 0.13, 0.006, 0.2, i % 2 ? '#38d06a' : '#3a9be8');
    if (i < 5)
      for (const s of [-1, 1])
        B.quad(
          'glass',
          [x + 0.55 - s * 0.42, y + 0.3, zg],
          [x + 0.55 - s * 0.2, y + 0.3, zg - 0.36],
          [x + 0.55 - s * 0.2, y + 0.92, zg - 0.36],
          [x + 0.55 - s * 0.42, y + 0.92, zg],
          [0, 0, 1],
          '#9fd0e0',
        );
    wall(x - 0.13, zg - 0.65, x + 0.13, zg + 0.65);
  }
  for (const s of [-1, 1]) {
    B.quad(
      'glass',
      [s * 5.6, y, zg],
      [s * VW, y, zg],
      [s * VW, y + 1.5, zg],
      [s * 5.6, y + 1.5, zg],
      [0, 0, 1],
      '#a9c4c9',
    );
    B.box('steel', s * 7.8, y + 1.5, zg, 4.4, 0.05, 0.05, '#c3c8cc');
    wall(Math.min(s * 5.6, s * VW), zg - 0.1, Math.max(s * 5.6, s * VW), zg + 0.1);
  }
  // ticket office on one side, the detector frame and the scanner by the way in on the other
  B.box('plain', VW - 0.5, y, zg + 5, 1, 1.05, 6, W.trim);
  B.box('glass', VW - 0.9, y + 1.05, zg + 5, 0.05, 1.25, 6, '#bcd6da');
  B.box('plain', VW - 0.5, y + 2.3, zg + 5, 1.1, 0.12, 6.1, W.trim);
  panel(B, 'sign', VW - 1.08, y + 2.44, zg + 5, 4.4, 0.55, [-1, 0], '#fff', UV(5));
  wall(VW - 1.05, zg + 2, VW, zg + 8);
  for (const x of [-7.4, -6.3]) {
    B.box('plain', x, y, zg + 6, 0.16, 2.15, 0.5, '#9aa3aa');
    wall(x - 0.08, zg + 5.75, x + 0.08, zg + 6.25);
  }
  B.box('plain', -6.85, y + 2.15, zg + 6, 1.26, 0.22, 0.5, '#9aa3aa');
  B.box('plain', -8.9, y, zg + 5.4, 1, 0.75, 3.4, '#6a7178');
  B.box('plain', -8.9, y + 0.75, zg + 5.4, 1.1, 0.75, 1.5, '#cfd4d7');
  wall(-9.45, zg + 3.7, -8.35, zg + 7.1);
  for (const x of [-VW + 0.7, VW - 0.7]) {
    // benches along the wall inside the gates
    B.box('plain', x, y + 0.42, z + 3.6, 0.5, 0.07, 3, '#7a4f33');
    for (const q of [-1.2, 1.2]) B.box('plain', x, y, z + 3.6 + q, 0.4, 0.42, 0.1, '#34383c');
    wall(x - 0.3, z + 2.1, x + 0.3, z + 5.1);
  }

  /* one stair to the street for each real entrance */
  M['way' + e] = lit(
    canvasTex(
      1024,
      128 * list.length,
      (c, w) =>
        list.forEach((d, i) => {
          const s = streetAt(d.mouth[0], d.mouth[1]);
          c.fillStyle = '#1c5fb4';
          c.fillRect(0, i * 128, w, 128);
          c.fillStyle = '#ffd23a';
          c.fillRect(0, i * 128, 128, 128);
          c.fillStyle = '#10233c';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = '800 88px "Golos Text",Arial';
          c.fillText(d.ref, 64, i * 128 + 70);
          c.fillStyle = '#fff';
          c.textAlign = 'left';
          c.font = '700 48px "Golos Text",Arial';
          c.fillText((s && signOf(s, 'kk')) || 'Көшеге', 156, i * 128 + 44, 850);
          c.font = '500 36px "Golos Text",Arial';
          c.fillText((s && signOf(s, 'en')) || 'Street', 156, i * 128 + 96, 850);
        }),
      false,
    ),
  );
  list.forEach((d, i) => {
    const x = xs[i],
      z1 = zf + 3.2,
      k = 12;
    panel(B, 'way' + e, x, y + 2.62, zf - 0.05, 4.2, 0.52, [0, -1], '#fff', [
      0,
      1 - (i + 1) / list.length,
      1,
      1 - i / list.length,
    ]);
    for (const s of [-1, 1])
      B.quad(
        'vwall',
        [x + s * 1.7, y, zf],
        [x + s * 1.7, y, z1 + 4],
        [x + s * 1.7, y + 4.6, z1 + 4],
        [x + s * 1.7, y + 4.6, zf],
        [-s, 0, 0],
        '#fff',
        [0, 0, 4, 0, 4, 2.5, 0, 2.5],
      );
    B.quad('plain', [x - 1.7, y, zf], [x + 1.7, y, zf], [x + 1.7, y, z1], [x - 1.7, y, z1], [0, 1, 0], W.floor);
    B.quad(
      'plain',
      [x - 1.7, y + 2.55, zf],
      [x + 1.7, y + 2.55, zf],
      [x + 1.7, y + 2.55, z1],
      [x - 1.7, y + 2.55, z1],
      [0, -1, 0],
      '#dcdad4',
    );
    for (let q = 0; q < k; q++) {
      B.quad(
        'plain',
        [x - 1.7, y + q * 0.155, z1 + q * 0.32],
        [x + 1.7, y + q * 0.155, z1 + q * 0.32],
        [x + 1.7, y + q * 0.155 + 0.155, z1 + q * 0.32],
        [x - 1.7, y + q * 0.155 + 0.155, z1 + q * 0.32],
        [0, 0, -1],
        W.riser,
      );
      B.quad(
        'plain',
        [x - 1.7, y + q * 0.155 + 0.155, z1 + q * 0.32],
        [x + 1.7, y + q * 0.155 + 0.155, z1 + q * 0.32],
        [x + 1.7, y + q * 0.155 + 0.155, z1 + q * 0.32 + 0.32],
        [x - 1.7, y + q * 0.155 + 0.155, z1 + q * 0.32 + 0.32],
        [0, 1, 0],
        W.step,
      );
    }
    B.quad(
      'sky',
      [x - 1.7, y + 1.8, z1 + k * 0.32],
      [x + 1.7, y + 1.8, z1 + k * 0.32],
      [x + 1.7, y + 4.6, z1 + k * 0.32],
      [x - 1.7, y + 4.6, z1 + k * 0.32],
      [0, 0, -1],
      '#fff',
    );
    B.quad(
      'sky',
      [x - 1.7, y + 4.6, z1],
      [x + 1.7, y + 4.6, z1],
      [x + 1.7, y + 4.6, z1 + k * 0.32],
      [x - 1.7, y + 4.6, z1 + k * 0.32],
      [0, -1, 0],
      '#fff',
    );
    B.box('glow', x, y + 2.5, zf + 1.6, 1.2, 0.04, 0.3, '#fff7e6');
    put(x - 1.35, zf - 0.6, x + 1.35, z1 + 1.6, y, y);
    exits.push({ d, e, x: x * e, z: (zf + 1.2) * e, y, out: (z1 + 0.2) * e, yaw: e > 0 ? Math.PI : 0 });
  });
  B.at();
  ctx.L.top0 = 0;
  exits.depth = Math.max(exits.depth || 0, y);
  exits['z' + e] = z;
}
