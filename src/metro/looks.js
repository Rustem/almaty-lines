/* Almaty Lines - what makes each station itself. Shapes, colours and art follow docs/research/metro-<station>.md and
   the photos in reference/metro-<station>/. Published: platform length and width, number and rise of the escalators.
   Sizes read off photos are estimates. The art is our own simple version of the subject: no likenesses, no copies. */
import { canvasTex } from '../city.js';
import { arcade, arch, bar, gable, lit, panel, polished, roofAt, seeded, stone, sweep } from './kit.js';

const tex = (w, h, f, rep = true) => canvasTex(w, h, f, rep);
const fill = (g, c, w, h) => {
  g.fillStyle = c;
  g.fillRect(0, 0, w, h);
};
/* mottled stone */
function mottle(g, w, h, n, r, colors, a = 0.12, size = 26) {
  g.save();
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(r() * colors.length) | 0];
    g.beginPath();
    g.ellipse(r() * w, r() * h, size * (0.2 + r()), size * (0.1 + r() * 0.5), r() * 3, 0, 7);
    g.fill();
  }
  g.restore();
}
/* a ram's-horn curl, the commonest shape in Kazakh ornament */
function horn(g, x, y, s, a, flip = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.scale(s * flip, s);
  g.beginPath();
  for (let i = 0; i <= 30; i++) {
    const t = i / 30,
      q = t * Math.PI * 3.1,
      r = 1 - t * 0.82;
    const px = 1 - r * Math.cos(q),
      py = -r * Math.sin(q) * 0.95;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.stroke();
  g.restore();
}
/* four large volutes back to back, as in the mosaics; the line is o wide in units of s */
function horns(g, x, y, s) {
  g.save();
  g.translate(x, y);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      g.save();
      g.scale(s * a, s * b);
      g.beginPath();
      g.moveTo(0.12, 0);
      for (let i = 0; i <= 44; i++) {
        const t = i / 44,
          q = Math.PI * (1.15 + t * 3.6),
          r = 1.05 * (1 - t * 0.86);
        g.lineTo(1.2 + r * Math.cos(q), 1.25 + r * Math.sin(q) * 1.05);
      }
      g.stroke();
      g.restore();
    }
  g.restore();
}
const line = (g, pts, close) => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
};
/* The light on a vault, painted: u runs along the hall (one repeat is the look's lightEvery metres), v from one side
   over the crown to the other. stops: [0 at the cornice .. 1 at the crown, colour]; paint(g, w, h) adds lamps' pools */
const washed = (stops, paint) =>
  lit(
    tex(512, 256, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      for (const [t, c] of stops) for (const v of [t / 2, 1 - t / 2]) q.addColorStop(v, c);
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      paint?.(g, w, h);
    }),
  );
/* a soft round pool of light; it also runs over the seam of a repeating picture */
function pool(g, x, y, rx, ry, rgb, a) {
  for (const o of [-512, 0, 512]) {
    g.save();
    g.translate(x + o, y);
    g.scale(rx, ry);
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, `rgba(${rgb},${a})`);
    q.addColorStop(0.5, `rgba(${rgb},${a * 0.55})`);
    q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
}
/* a closed smooth outline through the middles of the points' sides */
function blob(g, pts) {
  const n = pts.length,
    m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  g.beginPath();
  g.moveTo(...m(0));
  for (let i = 1; i <= n; i++) g.quadraticCurveTo(...pts[i % n], ...m(i));
  g.closePath();
  g.fill();
}
const EDGE = {
  // from the platform edge inwards: material, metres, colour (photos of 2026)
  now: (grey) => [
    ['plain', 0.5, grey],
    ['plain', 0.09, '#e9e9e4'],
    ['tactile', 0.6, '#e3ad35'],
    ['plain', 0.42, grey],
    ['tactile', 0.3, '#e8c437'],
  ],
};
/* medallions and carpets lie just above the floor */
const decal = (map) => {
  const m = polished(map, 0.9, 0.5);
  m.polygonOffset = true;
  m.polygonOffsetFactor = -2;
  m.polygonOffsetUnits = -4;
  m.userData.order = 2;
  return m;
};
const floorMat = (map, a, k) => {
  const m = polished(map, a, k);
  m.userData.order = 1;
  return m;
};
const flat = (B, m, x, z, w, l, y = 0.004) =>
  B.quad(
    m,
    [x - w / 2, y, z - l / 2],
    [x + w / 2, y, z - l / 2],
    [x + w / 2, y, z + l / 2],
    [x - w / 2, y, z + l / 2],
    [0, 1, 0],
    '#fff',
  );
const every = (n, step, from = -((n - 1) / 2) * step) => Array.from({ length: n }, (_, i) => from + i * step);
const plainRoom = (wall, floor) => ({
  vwall: () =>
    stone(
      tex(256, 256, (g, w, h) => {
        fill(g, wall, w, h);
        const r = seeded(3);
        mottle(g, w, h, 60, r, ['#fff', '#000'], 0.05, 40);
        g.strokeStyle = 'rgba(0,0,0,.22)';
        g.lineWidth = 2;
        for (const y of [0, 128]) for (const x of [0, 128]) g.strokeRect(x, y, 128, 128);
      }),
    ),
  vfloor: () =>
    stone(
      tex(128, 128, (g, w, h) => {
        fill(g, floor, w, h);
        mottle(g, w, h, 80, seeded(4), ['#fff', '#000'], 0.08, 8);
        g.strokeStyle = 'rgba(0,0,0,.25)';
        for (const y of [0, 64]) for (const x of [0, 64]) g.strokeRect(x, y, 64, 64);
      }),
    ),
});

/* ================= Raiymbek batyr: one wide white vault on carved ribs, no columns ================= */
const raiymbek = () => {
  const hw = 5,
    tc = 6.45,
    tw = 8.7,
    SPR = 2.9,
    vault = arch(tw, SPR, -tw, SPR, 6.3, 28, 0.86),
    ribs = every(12, 8.7),
    TAN_ = '#b49a68';
  return {
    single: true,
    hw,
    tc,
    trackSide: tw - tc,
    trackTop: SPR,
    vault,
    vaultC: '#fff',
    vaultN: 1,
    lightEvery: 8.7,
    exits: [-1, 1],
    rise: 0,
    letterC: '#4a3b25',
    lettering: ['РАЙЫМБЕК БАТЫР', ''],
    nameZ: [-26.1, 26.1],
    nameY: 0.9,
    mapZ: [-17.4, 17.4],
    mapW: 5.8,
    signZ: [-17.4, 17.4],
    signY: 3.5,
    floorSize: [2.4, 2.4],
    trackTile: [1.6, 1.55],
    edge: [
      ['plain', 0.55, '#a39c90'],
      ['plain', 0.35, '#dcd9d4'],
      ['plain', 0.16, '#626164'],
      ['plain', 0.42, '#935a4c'],
    ],
    vest: { wall: '#c2a675', trim: '#a88f62', floor: '#b79e7c', step: '#8d564c', riser: '#7a463e', tunnel: '#ddd' },
    materials: () => ({
      ...run(plainRoom('#c2a675', '#b6a48a')),
      // grey plaster, lightest beside the glowing panels, which hang in the middle of each repeat
      vault: washed(
        [
          [0, '#77777a'],
          [0.35, '#939396'],
          [0.75, '#a9aaad'],
          [1, '#b0b1b4'],
        ],
        (g) => pool(g, 256, 128, 150, 105, '236,240,246', 0.75),
      ),
      floor: floorMat(
        tex(256, 256, (g, w) => {
          fill(g, '#dcd9d4', w, w);
          const r = seeded(11);
          g.fillStyle = '#a96e64';
          g.fillRect(16, 16, 224, 224);
          g.fillStyle = '#cfccc4';
          g.fillRect(74, 74, 108, 108);
          mottle(g, w, w, 1500, r, ['#fff', '#3a2a28', '#7a4a42'], 0.18, 3);
        }),
        0.62,
        0.7,
      ),
      track: stone(
        tex(128, 256, (g, w, h) => {
          // stone laid as a diagonal lattice, a carved frieze on top
          fill(g, '#b09a78', w, h);
          mottle(g, w, h, 90, seeded(12), ['#8d7450', '#d6c39c'], 0.16, 22);
          for (const [o, c] of [
            [0, 'rgba(80,62,36,.6)'],
            [3, 'rgba(235,218,180,.4)'],
          ]) {
            g.strokeStyle = c;
            g.lineWidth = 4;
            for (const d of [-1, 1])
              for (let i = -2; i < 4; i++) {
                line(g, [
                  [i * 64 + o, 0],
                  [i * 64 + d * 128 + o, 256],
                ]);
                g.stroke();
              }
          }
        }),
      ),
      rib: stone(
        tex(128, 256, (g, w, h) => {
          fill(g, '#a88f62', w, h);
          g.strokeStyle = '#6f5a35';
          g.lineWidth = 0.1;
          for (let y = 32; y < 256; y += 64) {
            g.lineWidth = 0.22;
            horn(g, 64, y, 26, Math.PI / 2);
            horn(g, 64, y, 26, -Math.PI / 2);
            horn(g, 64, y, 26, Math.PI / 2, -1);
            horn(g, 64, y, 26, -Math.PI / 2, -1);
          }
          g.fillStyle = '#c7b080';
          g.fillRect(0, 0, 14, h);
          g.fillRect(w - 14, 0, 14, h);
          g.fillStyle = 'rgba(50,36,16,.6)';
          g.fillRect(14, 0, 4, h);
          g.fillRect(w - 18, 0, 4, h);
        }),
      ),
      frieze: stone(
        tex(256, 64, (g, w, h) => {
          fill(g, '#a88f62', w, h);
          g.strokeStyle = '#6f5a35';
          g.lineWidth = 0.2;
          for (let x = 32; x < w; x += 64) {
            horn(g, x, 40, 15, 0);
            horn(g, x, 40, 15, 0, -1);
          }
          g.fillStyle = '#cdb888';
          g.fillRect(0, 0, w, 7);
          g.fillRect(0, h - 7, w, 7);
        }),
      ),
      lattice: stone(
        tex(128, 128, (g, w, h) => {
          fill(g, '#ded3b5', w, h);
          g.strokeStyle = '#f6f1e2';
          g.lineWidth = 9;
          for (const d of [-1, 1])
            for (const i of [-1, 0, 1, 2]) {
              line(g, [
                [i * 128, 0],
                [i * 128 + d * 128, 128],
              ]);
              g.stroke();
            }
          g.fillStyle = '#b89d62';
          for (const [x, y] of [
            [64, 0],
            [64, 128],
            [0, 64],
            [128, 64],
          ]) {
            g.beginPath();
            g.arc(x, y, 9, 0, 7);
            g.fill();
          }
        }),
      ),
      art: lit(tex(1024, 512, rider, false)),
      cats: stone(tex(512, 192, cats, false), { transparent: true, alphaTest: 0.3 }),
      pylon: stone(
        tex(128, 128, (g, w, h) => {
          fill(g, '#c2a675', w, h);
          mottle(g, w, h, 140, seeded(14), ['#9b7c4c', '#dcc79a', '#8a6b40'], 0.18, 16);
          g.strokeStyle = 'rgba(70,50,25,.4)';
          g.strokeRect(0, 0, 64, 128);
          g.strokeRect(64, 0, 64, 128);
        }),
      ),
    }),
    exitArch({ B }, e, { za, zb, sw, up }) {
      /* The end of the hall. South: a round arch over the stair, under the winged cats. North: photo 011 shows no arch
         but a level opening, and the rider fills the whole field above it. */
      const south = e > 0,
        LOW = 3.05,
        zc = south ? za + 1.6 : za - 0.02, // from here the ceiling climbs with the stair
        h0 = south ? 5.1 : LOW,
        round = (x) => LOW + (5.1 - LOW) * Math.sqrt(Math.max(0, 1 - (x / sw) ** 2)),
        open = (x) => (south ? round(x) : LOW),
        steps = every(25, 1).map((i) => sw * Math.sin((Math.PI * i) / 24)),
        mouth = (x) => {
          const d = Math.abs(x) - tc;
          return Math.abs(d) < 1.85 ? 0.9 + 1.75 * Math.sqrt(1 - (d / 1.95) ** 2) : Math.abs(x) > hw ? -1.1 : 0;
        };
      gable(B, 'plain', -tw, tw, () => LOW, za - 0.02, -1, {
        floor: (x) => (Math.abs(x) < sw ? LOW : mouth(x)),
        cuts: [-tc - 1.85, -tc + 1.85, tc - 1.85, tc + 1.85, -sw, sw, -hw, hw],
        c: '#c2a675',
        n: 40,
      });
      gable(B, 'lattice', -tw, tw, (x) => roofAt(vault, x), za - 0.02, -1, {
        floor: (x) => (Math.abs(x) < sw ? open(x) : LOW),
        over: 0.5,
        cuts: steps,
        s: 0.75,
        n: 48,
      });
      if (south)
        for (const s of [-1, 1])
          B.box('plain', s * (sw + (tw - sw) / 2), LOW - 0.02, za - 0.12, tw - sw, 0.32, 0.26, '#c9b98f');
      else B.box('plain', 0, LOW - 0.02, za - 0.12, tw * 2, 0.32, 0.26, '#c9b98f');
      for (const s of [-1, 1]) {
        const a = south ? 4.0 : 3.02,
          b = south ? 4.75 : 3.62;
        B.quad(
          'rib',
          [s * a, 3.3, za - 0.05],
          [s * b, 3.3, za - 0.05],
          [s * b, roofAt(vault, b) + 0.1, za - 0.05],
          [s * a, roofAt(vault, a) + 0.1, za - 0.05],
          [0, 0, -1],
          '#fff',
          [0, 0, 1, 0, 1, 1, 0, 1],
        );
        // the walls of the stair, up to the arch and then up to the ceiling
        const cheek = (z0, z1, y0, y1) =>
          B.quad('vwall', [s * sw, 0, z0], [s * sw, 0, z1], [s * sw, y1, z1], [s * sw, y0, z0], [-s, 0, 0], '#fff', [
            z0 / 1.8,
            0,
            z1 / 1.8,
            0,
            z1 / 1.8,
            y1 / 1.8,
            z0 / 1.8,
            y0 / 1.8,
          ]);
        if (south) cheek(za - 0.02, zc, LOW + 0.05, LOW + 0.05);
        cheek(zc, zb, h0, up + 2.6);
        for (const y of [0.35, 0.7, 1.05]) B.box('steel', s * 4.1, y, za - 0.9, 1.5, 0.045, 0.045, '#d5d9dc');
        for (const x of [3.4, 4.1, 4.8]) B.box('steel', s * x, 0, za - 0.9, 0.05, 1.08, 0.05, '#d5d9dc');
        B.box('plain', s * 3.6, 0.1, za - 0.35, 0.24, 0.62, 0.24, '#c0261d');
      }
      if (south) {
        // the arch runs back over the stair; then the wall above it, seen on the way down
        const a = [];
        for (let i = 0; i <= 24; i++) {
          const x = sw * Math.cos((Math.PI * i) / 24);
          a.push([x, round(x)]);
        }
        sweep(B, 'plain', a, za - 0.02, zc, { inside: [0, LOW], c: '#dcdad4' });
        // the moulding round the arch
        for (let i = 0; i < 24; i++) {
          const k = (p) => [p[0] * 1.06, LOW + (p[1] - LOW) * 1.08];
          B.quad(
            'plain',
            [...a[i], za - 0.05],
            [...a[i + 1], za - 0.05],
            [...k(a[i + 1]), za - 0.05],
            [...k(a[i]), za - 0.05],
            [0, 0, -1],
            '#c9b98f',
          );
        }
        gable(B, 'plain', -sw, sw, () => h0, zc, 1, { floor: round, cuts: steps, n: 1, over: 0.02, c: '#c2a675' });
        panel(B, 'cats', 0, 5.26, za - 0.07, 2.9, 0.98, [0, -1]);
      } else
        // the rider: which end is estimated (docs/research/metro-raiymbek-batyr.md)
        gable(B, 'art', -3.02, 3.02, (x) => roofAt(vault, x), za - 0.04, -1, {
          floor: () => 3.28,
          over: 0.3,
          n: 24,
          uv: (x, y) => [0.5 - x / 6.04, (y - 3.28) / 3.02],
        });
      B.quad('plain', [-sw, h0, zc], [sw, h0, zc], [sw, up + 2.6, zb], [-sw, up + 2.6, zb], [0, -1, 0], '#d8d6cf');
      for (let i = 1; i < 4; i++)
        B.box('glow', 0, h0 + ((up + 2.6 - h0) * i) / 4 - 0.12, zc + ((zb - zc) * i) / 4, 1.6, 0.04, 0.25, '#fff8ea');
    },
    decor({ B, hall, blocks }) {
      const inner = (d) =>
        vault.map(([x, y], i) => {
          const p = vault[Math.max(0, i - 1)],
            q = vault[Math.min(vault.length - 1, i + 1)],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [
            x - (Math.abs(q[1] - p[1]) / l) * d * Math.sign(x || 1) * (Math.abs(x) < 0.01 ? 0 : 1),
            y - (Math.abs(q[0] - p[0]) / l) * d,
          ];
        });
      /* Not in `hall`: the photos show only the panels in the floor. Each rib is three carved bands side by side. It climbs the wall and stops at the glowing panel that takes up the
         crown (photos 011 and 013). */
      const half = (d, s) => [
          [s * (tw - d), -0.2],
          ...inner(d).filter((_, i) => Math.abs(vault[i][0]) > 2.8 && Math.sign(vault[i][0]) === s),
        ],
        crown = inner(0.06).filter((_, i) => Math.abs(vault[i][0]) < 2.9),
        order = (p, s) => (s > 0 ? p : [p[0], ...p.slice(1).reverse()]);
      for (const z of ribs) {
        for (const s of [-1, 1]) {
          const base = order(half(0, s), s);
          for (const [c, w, d, m] of [
            [0, 1.3, 0.1, 'plain'],
            [-0.86, 0.36, 0.28, 'rib'],
            [0, 0.36, 0.28, 'rib'],
            [0.86, 0.36, 0.28, 'rib'],
          ]) {
            const p = order(half(d, s), s),
              q = z + c;
            sweep(B, m, p, q - w, q + w, {
              inside: [0, 1],
              c: m === 'rib' ? '#fff' : '#8f7a4e',
              u0: q - w,
              us: w * 2,
              vs: w * 4,
            });
            for (const f of [-1, 1])
              for (let i = 0; i + 1 < p.length; i++)
                B.quad(
                  'plain',
                  [...base[i], q + f * w],
                  [...base[i + 1], q + f * w],
                  [...p[i + 1], q + f * w],
                  [...p[i], q + f * w],
                  [0, 0, f],
                  '#8a7447',
                );
            const [a, b] = [base.at(-1), p.at(-1)];
            B.quad('plain', [...a, q - w], [...a, q + w], [...b, q + w], [...b, q - w], [-s, 0, 0], '#98804f');
          }
        }
        sweep(hall, 'glow', crown, z - 1.3, z + 1.3, { inside: [0, 0], c: '#fff' });
      }
      for (const s of [-1, 1]) {
        sweep(
          B,
          'frieze',
          [
            [s * (tw - 0.06), SPR - 0.42],
            [s * (tw - 0.06), SPR],
          ],
          -52,
          52,
          { inside: [0, 2], us: 1.7, vs: 0.42 },
        );
        B.quad(
          'plain',
          [s * tw, SPR, -52],
          [s * (tw - 0.06), SPR, -52],
          [s * (tw - 0.06), SPR, 52],
          [s * tw, SPR, 52],
          [0, 1, 0],
          TAN_,
        );
      }
      // seats round square shafts on the middle line, by turns a stone cube and a blue screen box
      every(6, 16.5).forEach((z, i) => {
        hall.box('plain', 0, 0.28, z, 2.3, 0.17, 2.3, '#7d4f47');
        hall.box('plain', 0, 0, z, 1.7, 0.28, 1.7, '#5f3a34');
        hall.box('pylon', 0, 0.45, z, 0.92, 1.85, 0.92, '#fff');
        blocks.push([-1.15, z - 1.15, 1.15, z + 1.15]);
        if (i % 2) {
          hall.box('plain', 0, 2.3, z, 1.9, 1.1, 1.9, '#0d7cda');
          for (const [x, y] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            panel(hall, 'plain', x * 0.96, 2.45, z + y * 0.96, 1.3, 0.8, [x, y], '#10141a');
            panel(hall, 'glow', x * 0.965, 2.52, z + y * 0.965, 1.16, 0.66, [x, y], '#2a5fa8');
          }
        } else {
          hall.box('pylon', 0, 2.3, z, 2, 1.1, 2, '#fff');
          for (const s of [-1, 1])
            for (const q of [-0.5, 0.5]) hall.box('glow', s * 1.06, 2.75, z + q, 0.1, 0.24, 0.2, '#fff4da');
        }
        panel(hall, 'plain', 0, 0.95, z - 0.47, 0.6, 1.1, [0, -1], '#e9ecee');
        panel(hall, 'plain', 0, 0.95, z + 0.47, 0.6, 1.1, [0, 1], '#e9ecee');
      });
    },
  };
};
const run = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, f()]));
function rider(g, w, h) {
  // our own plain picture: a mounted warrior, no face, after what photo 011 shows from afar; 170 pixels are one metre
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#9fbcb8');
  q.addColorStop(0.62, '#8fb0ac');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const r = seeded(21);
  mottle(g, w, 330, 90, r, ['#c4d6cf', '#7fa09d'], 0.3, 60);
  g.fillStyle = '#6f93b4';
  blob(g, [
    [-60, 520],
    [-60, 372],
    [240, 356],
    [520, 372],
    [800, 350],
    [1090, 366],
    [1090, 520],
  ]);
  g.fillStyle = '#5279a0';
  for (let i = 0; i < 26; i++) g.fillRect(r() * w, 378 + r() * 40, 50 + r() * 90, 4);
  g.fillStyle = '#7f8a55';
  blob(g, [
    [-60, 560],
    [-60, 448],
    [300, 430],
    [640, 442],
    [1090, 420],
    [1090, 560],
  ]);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = ['#a4553a', '#8f9a5e', '#b08a4a'][(r() * 3) | 0];
    g.fillRect(r() * w, 446 + r() * 60, 12, 6);
  }
  const horse = '#75604e',
    dark = '#4a3b30';
  // the cloak streams back behind the horse
  g.fillStyle = '#9c3f2e';
  blob(g, [
    [500, 118],
    [560, 122],
    [650, 170],
    [742, 196],
    [700, 250],
    [716, 304],
    [610, 300],
    [520, 270],
  ]);
  g.fillStyle = '#7b2e23';
  blob(g, [
    [560, 160],
    [650, 214],
    [690, 286],
    [610, 290],
    [548, 230],
  ]);
  // tail, far legs, body, near legs, neck and head
  g.fillStyle = dark;
  blob(g, [
    [640, 262],
    [712, 280],
    [736, 380],
    [704, 440],
    [690, 350],
    [650, 310],
  ]);
  const leg = (c, pts) => {
    g.strokeStyle = c;
    g.lineJoin = g.lineCap = 'round';
    for (let i = 0; i + 1 < pts.length; i++) {
      g.lineWidth = [30, 18, 15][i];
      line(g, [pts[i], pts[i + 1]]);
      g.stroke();
    }
  };
  leg('#5a493c', [
    [440, 330],
    [420, 392],
    [446, 446],
  ]);
  leg('#5a493c', [
    [610, 330],
    [640, 388],
    [612, 462],
    [596, 468],
  ]);
  g.fillStyle = horse;
  blob(g, [
    [392, 268],
    [470, 240],
    [560, 254],
    [640, 236],
    [684, 280],
    [664, 344],
    [590, 356],
    [500, 368],
    [410, 350],
  ]);
  leg(horse, [
    [430, 330],
    [362, 372],
    [376, 432],
    [362, 438],
  ]);
  leg(horse, [
    [640, 320],
    [668, 390],
    [650, 474],
    [634, 480],
  ]);
  blob(g, [
    [470, 250],
    [430, 330],
    [386, 310],
    [372, 230],
    [366, 160],
    [396, 128],
    [430, 160],
    [470, 210],
  ]);
  blob(g, [
    [412, 126],
    [418, 168],
    [380, 200],
    [330, 246],
    [306, 240],
    [306, 216],
    [350, 160],
    [380, 126],
  ]);
  g.beginPath();
  for (const x of [386, 404]) {
    g.moveTo(x - 8, 140);
    g.lineTo(x + 4, 98);
    g.lineTo(x + 14, 138);
  }
  g.fill();
  g.fillStyle = dark;
  blob(g, [
    [398, 112],
    [430, 140],
    [476, 200],
    [492, 250],
    [462, 252],
    [430, 200],
    [404, 160],
  ]);
  // saddle cloth, leg and boot, coat of mail, arms, head and helmet
  g.fillStyle = '#c69a45';
  blob(g, [
    [456, 238],
    [580, 240],
    [592, 318],
    [520, 336],
    [462, 312],
  ]);
  leg('#2f4a63', [
    [530, 250],
    [478, 306],
    [492, 366],
  ]);
  leg('#3a2a20', [
    [488, 350],
    [492, 372],
    [466, 380],
  ]);
  g.fillStyle = '#b08d55';
  blob(g, [
    [476, 118],
    [552, 112],
    [572, 180],
    [570, 262],
    [470, 264],
    [474, 180],
  ]);
  g.fillStyle = 'rgba(70,50,25,.45)';
  for (let y = 134; y < 250; y += 12) for (let x = 484 + (y % 24 ? 6 : 0); x < 560; x += 12) g.fillRect(x, y, 7, 5);
  g.fillStyle = '#5b3a22';
  g.fillRect(474, 212, 94, 12);
  leg('#9c3f2e', [
    [494, 140],
    [462, 194],
    [420, 206],
  ]);
  g.strokeStyle = dark;
  g.lineWidth = 5;
  line(g, [
    [420, 206],
    [364, 222],
    [338, 214],
  ]);
  g.stroke();
  g.fillStyle = '#a77a58';
  g.beginPath();
  g.ellipse(510, 92, 20, 25, 0, 0, 7);
  g.fill();
  g.fillStyle = '#4a3b30';
  blob(g, [
    [492, 100],
    [528, 100],
    [520, 130],
    [500, 130],
  ]);
  g.fillStyle = '#6d7880';
  blob(g, [
    [478, 96],
    [482, 52],
    [512, 24],
    [542, 52],
    [548, 118],
    [532, 118],
    [530, 86],
    [490, 86],
  ]);
  g.fillRect(509, 14, 6, 24);
  g.fillStyle = '#d0ab5c';
  g.fillRect(480, 82, 66, 8);
  // round shield on the back
  g.fillStyle = '#7d5a2c';
  g.beginPath();
  g.arc(588, 196, 42, 0, 7);
  g.fill();
  g.strokeStyle = '#d0ab5c';
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = '#d0ab5c';
  g.beginPath();
  g.arc(588, 196, 11, 0, 7);
  g.fill();
  // small stones
  for (let y = 0; y < h; y += 6)
    for (let x = 0; x < w; x += 6) {
      const v = r();
      g.fillStyle = v < 0.5 ? `rgba(0,0,0,${v * 0.2})` : `rgba(255,255,255,${(v - 0.5) * 0.2})`;
      g.fillRect(x, y, 5, 5);
    }
}
function cats(g, w, h) {
  g.clearRect(0, 0, w, h);
  const gold = '#b5924f';
  g.fillStyle = gold;
  line(
    g,
    [
      [196, 185],
      [222, 70],
      [236, 100],
      [256, 20],
      [276, 100],
      [290, 70],
      [316, 185],
    ],
    true,
  );
  g.fill();
  g.strokeStyle = '#7d6230';
  g.lineWidth = 4;
  line(g, [
    [210, 180],
    [228, 95],
    [240, 130],
    [256, 50],
    [272, 130],
    [284, 95],
    [302, 180],
  ]);
  g.stroke();
  for (const s of [-1, 1]) {
    g.save();
    g.translate(256, 0);
    g.scale(s, 1);
    g.fillStyle = gold;
    // body rising towards the peak, head turned to it
    line(
      g,
      [
        [70, 60],
        [92, 48],
        [112, 62],
        [128, 90],
        [185, 130],
        [220, 128],
        [236, 100],
        [226, 78],
        [240, 72],
        [252, 100],
        [240, 148],
        [205, 158],
        [212, 186],
        [186, 186],
        [176, 160],
        [130, 146],
        [104, 120],
        [84, 128],
        [70, 118],
        [92, 100],
        [90, 84],
        [72, 80],
      ],
      true,
    );
    g.fill();
    line(
      g,
      [
        [122, 92],
        [140, 30],
        [152, 60],
        [170, 34],
        [174, 70],
        [194, 60],
        [182, 122],
      ],
      true,
    );
    g.fill();
    g.stroke();
    g.restore();
  }
}

/* ================= Zhibek Zholy: a pale tube under interlacing brown arches ================= */
const zhibek = () => {
  const X = (y) => 4.85 - 1.3 * Math.pow(Math.max(0, y - 1) / 3.3, 1.8),
    zs = every(8, 12.4),
    vault = arch(3.5, 4.5, -3.5, 4.5, 6.05, 16);
  return {
    hw: 9.9,
    tc: 11.35,
    ch: 4.85,
    X,
    back: 6.9,
    top: 4.3,
    backTop: 3.6,
    trackTop: 3.2,
    sideCrown: 4.9,
    margin: 0.55,
    exits: [1],
    rise: 28.5,
    vault,
    vaultC: '#fff',
    vaultN: 1,
    lightEvery: 12.4,
    sideC: '#d9cfb4',
    letterC: '#4a3b27',
    arcade: {
      zs,
      w: 2.75,
      shape: (u) => 2.35 + 1.33 * Math.sqrt(Math.max(0, 1 - u * u)),
      wall: 'wall',
      outer: 'track',
      outerC: '#fff',
      trim: 'marble',
      trimC: '#d0bfa0',
      reveal: '#b3a184',
      inner: { from: 5.6, mat: 'track', c: '#fff', plinth: 0.45, plinthMat: 'marble', plinthC: '#b3a184' },
      c: '#e4dfd6',
      frame: 0.42,
      us: 3.1,
      vs: 4.3,
      rows: 8,
    },
    floorSize: [1.6, 1.6],
    edge: EDGE.now('#8f8b84'),
    signZ: [-24.8, 24.8],
    signY: 3.6,
    trackTile: [1.6, 1.6],
    vest: { wall: '#cbbf9f', trim: '#6b563c', floor: '#a59c8b', step: '#7b5140', riser: '#6a4435', tunnel: '#d8d0b9' },
    materials: () => ({
      ...run(plainRoom('#cbbf9f', '#a9a397')),
      // cool light from behind the cornice in patches, and a ring over each bowl
      vault: washed(
        [
          [0, '#f7ffff'],
          [0.18, '#d3e4e6'],
          [0.5, '#a9bfc3'],
          [1, '#a3b7bb'],
        ],
        (g) => {
          for (let i = 0; i < 4; i++) for (const y of [0, 256]) pool(g, 64 + i * 128, y, 62, 74, '255,255,255', 0.95);
          pool(g, 0, 128, 70, 110, '255,255,255', 0.75);
        },
      ),
      side: stone(null),
      wall: stone(
        tex(512, 512, (g, w, h) => {
          fill(g, '#d8ccab', w, h);
          mosaic(g, w, h, 5, 15);
          // stripes: upright at the foot, then bending into arcs that cross
          g.strokeStyle = '#4a3b27';
          g.lineWidth = 11;
          for (let i = -4; i < 9; i++)
            for (const d of [-1, 1]) {
              g.beginPath();
              for (let t = 0; t <= 24; t++) {
                const v = t / 24,
                  x = i * 128 + 64 + d * 230 * Math.pow(Math.max(0, v - 0.28) / 0.72, 1.7),
                  y = h - v * h;
                t ? g.lineTo(x, y) : g.moveTo(x, y);
              }
              g.stroke();
            }
          g.fillStyle = '#3a3122';
          g.fillRect(0, h - 62, w, 62);
          g.fillStyle = '#5c4c34';
          g.fillRect(0, h - 64, w, 5);
        }),
      ),
      marble: stone(marble('#6a6254', ['#3b352a', '#a39880', '#26211a'])),
      track: stone(
        tex(256, 256, (g, w, h) => {
          fill(g, '#cbbf9f', w, h);
          mosaic(g, w, h, 6, 16);
        }),
      ),
      floor: floorMat(
        tex(256, 256, (g, w) => {
          fill(g, '#b9b7ad', w, w);
          mottle(g, w, w, 1100, seeded(17), ['#fff', '#6b6a62', '#8d8b80'], 0.25, 3);
          g.strokeStyle = 'rgba(70,68,60,.35)';
          for (const a of [0, 128]) (g.strokeRect(a, 0, 128, 256), g.strokeRect(0, a, 256, 128));
          g.fillStyle = '#24241f';
          for (const [x, y] of [
            [0, 0],
            [256, 0],
            [0, 256],
            [256, 256],
            [128, 128],
            [128, 0],
            [128, 256],
            [0, 128],
            [256, 128],
          ]) {
            line(
              g,
              [
                [x - 15, y],
                [x, y - 15],
                [x + 15, y],
                [x, y + 15],
              ],
              true,
            );
            g.fill();
          }
        }),
        0.84,
        0.65,
      ),
      band: decal(
        tex(256, 128, (g, w, h) => {
          // the ornamented border and the red-brown strip by the wall
          fill(g, '#6e4436', w, h);
          mottle(g, w, h, 300, seeded(18), ['#8f5c4a', '#4a2c22'], 0.3, 4);
          g.fillStyle = '#9c8a68';
          g.fillRect(0, 74, w, 54);
          g.fillStyle = '#3c3124';
          for (let x = 0; x < w; x += 32) {
            line(
              g,
              [
                [x, 124],
                [x + 16, 80],
                [x + 32, 124],
              ],
              true,
            );
            g.fill();
          }
          g.fillRect(0, 72, w, 4);
        }),
      ),
      medal: decal(
        tex(
          512,
          512,
          (g, w) => {
            g.clearRect(0, 0, w, w);
            g.translate(256, 256);
            for (const [r, c] of [
              [254, '#3c3124'],
              [246, '#a8966f'],
              [176, '#3c3124'],
              [168, '#c3bfb2'],
            ]) {
              g.fillStyle = c;
              g.beginPath();
              g.arc(0, 0, r, 0, 7);
              g.fill();
            }
            g.strokeStyle = '#4a3a26';
            for (let i = 0; i < 16; i++) {
              g.save();
              g.rotate((i / 16) * Math.PI * 2);
              g.lineWidth = 0.3;
              horn(g, 0, -190, 22, 0);
              horn(g, 0, -190, 22, 0, -1);
              g.restore();
            }
            g.lineWidth = 0.17;
            horns(g, 0, 0, 58);
          },
          false,
        ),
      ),
      art: lit(tex(1024, 1024, silkRoad, false)),
    }),
    cornice: zhCornice,
    closed({ B }) {
      // the round panel of the Silk Road at the end of the hall
      const top = (x) => Math.max(roofAt(vault, x), Math.abs(x) > 3.5 ? 4.6 : 0);
      gable(B, 'art', -4.85, 4.85, top, 52, -1, {
        n: 24,
        over: 0.4,
        c: '#fff',
        uv: (x, y) => [0.5 - x / 9.7, y / 6.1],
      });
    },
    decor({ B, hall, blocks }) {
      zhCornice(hall, -52, 52);
      for (const s of [-1, 1]) {
        // hidden light over the cornice
        hall.quad(
          'glow',
          [s * 3.32, 4.52, -52],
          [s * 3.32, 4.52, 52],
          [s * 3.5, 4.6, 52],
          [s * 3.5, 4.6, -52],
          [-s, 0.6, 0],
          '#f4ffff',
        );
        B.quad(
          'band',
          [s * 4.95, 0.004, -52],
          [s * 4.95, 0.004, 52],
          [s * 3.75, 0.004, 52],
          [s * 3.75, 0.004, -52],
          [0, 1, 0],
          '#fff',
          [0, 0, 87, 0, 87, 1, 0, 1],
        );
      }
      for (const z of every(9, 12.4)) {
        // white glass bowls on chrome rods
        hall.lathe(
          'glow',
          0,
          z,
          [
            [0, 4.42],
            [0.3, 4.46],
            [0.52, 4.58],
            [0.62, 4.74],
          ],
          14,
          '#f3f6f2',
        );
        hall.lathe(
          'steel',
          0,
          z,
          [
            [0.64, 4.7],
            [0.66, 4.78],
            [0.6, 4.8],
          ],
          14,
          '#d6dadc',
        );
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.4;
          bar(hall, 'steel', [Math.cos(a) * 0.6, 4.78, z + Math.sin(a) * 0.6], [0, 5.5, z], 0.018, '#e3e6e8');
        }
        hall.box('steel', 0, 5.5, z, 0.03, 0.55, 0.03, '#e3e6e8');
      }
      for (const z of [-37.2, -12.4, 12.4, 37.2]) flat(B, 'medal', 0, z, 3.4, 3.4);
      for (const z of [-31, -6.2, 18.6, 43.4]) {
        hall.box('plain', 0, 0, z, 0.62, 0.52, 1.8, '#d9d8d2');
        hall.box('plain', 0, 0.52, z, 0.66, 0.05, 1.86, '#a7a9aa');
        blocks.push([-0.33, z - 0.93, 0.33, z + 0.93]);
      }
      // screens high on some piers, dark
      for (const s of [-1, 1])
        for (const z of [-24.8, 0, 24.8]) {
          const f = (x, y, q) => [s * x, y, z + q];
          hall.quad(
            'glow',
            f(4.32, 2.55, -0.75),
            f(4.32, 2.55, 0.75),
            f(3.98, 3.4, 0.75),
            f(3.98, 3.4, -0.75),
            [-s, -0.5, 0],
            '#8fb0c4',
          );
          hall.quad(
            'plain',
            f(4.36, 2.5, -0.8),
            f(4.36, 2.5, 0.8),
            f(4.0, 3.45, 0.8),
            f(4.0, 3.45, -0.8),
            [-s, -0.5, 0],
            '#17191b',
          );
        }
      sideLamps(hall, 9.1, 4.8, '#fff3dc');
    },
  };
};
function zhCornice(B, a, b) {
  for (const s of [-1, 1])
    sweep(
      B,
      'plain',
      [
        [s * 3.72, 4.18],
        [s * 3.42, 4.12],
        [s * 3.2, 4.24],
        [s * 3.12, 4.42],
        [s * 3.24, 4.52],
        [s * 3.5, 4.5],
      ],
      a,
      b,
      { inside: [0, 3.4], c: '#5a5750' },
    );
}
const mosaic = (g, w, h, s, seed) => {
  const r = seeded(seed);
  for (let y = 0; y < h; y += s)
    for (let x = 0; x < w; x += s) {
      const v = r();
      g.fillStyle = v < 0.5 ? `rgba(70,50,20,${v * 0.24})` : `rgba(255,250,235,${(v - 0.5) * 0.4})`;
      g.fillRect(x, y, s - 1, s - 1);
    }
};
const marble = (base, veins) =>
  tex(256, 256, (g, w, h) => {
    fill(g, base, w, h);
    const r = seeded(41);
    mottle(g, w, h, 260, r, veins, 0.28, 20);
    g.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = veins[1];
      g.globalAlpha = 0.5;
      let x = r() * w,
        y = r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) g.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.3) * 40));
      g.stroke();
    }
  });
const sideLamps = (B, x, y, c, len = 1.5, gap = 1.9) => {
  for (const s of [-1, 1])
    for (let z = -51; z < 51; z += gap) B.box('glow', s * x, y - 0.12, z + len / 2, 0.16, 0.07, len, c);
};
function silkRoad(g, w, h) {
  // pale tiled wall, a segmented ring, and small plain buildings of the lands along the road in a circle
  fill(g, '#c9bd9f', w, h);
  mosaic(g, w, h, 8, 51);
  const r = seeded(52);
  g.fillStyle = '#8d7a58';
  g.fillRect(0, h - 120, w, 120);
  for (let x = 6; x < w; x += 64) {
    g.fillStyle = x % 128 < 64 ? '#b7a57c' : '#a18c62';
    g.fillRect(x, h - 108, 54, 92);
    g.strokeStyle = '#6a5838';
    g.lineWidth = 0.22;
    horn(g, x + 27, h - 54, 13, 0);
    horn(g, x + 27, h - 54, 13, 0, -1);
  }
  g.save();
  g.translate(w / 2, 500);
  const ring = (r1, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(0, 0, r1, 0, 7);
    g.fill();
  };
  ring(262, '#4a3b27');
  for (let i = 0; i < 32; i++) {
    g.fillStyle = ['#8a6a42', '#b89f6e', '#75552f', '#a58a58'][i % 4];
    g.beginPath();
    g.arc(0, 0, 254, (i / 32) * 6.2832, ((i + 0.92) / 32) * 6.2832);
    g.arc(0, 0, 198, ((i + 0.92) / 32) * 6.2832, (i / 32) * 6.2832, true);
    g.fill();
  }
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * Math.PI) / 2);
    g.fillStyle = '#e2d5ae';
    g.fillRect(-24, -250, 48, 48);
    g.fillStyle = '#7a4a2c';
    g.fillRect(-14, -240, 28, 28);
    g.restore();
  }
  ring(194, '#cdbb8b');
  ring(186, '#34504e');
  g.fillStyle = 'rgba(120,160,150,.25)';
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.28,
      d = r() * 180;
    g.beginPath();
    g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 18 * r(), 5 * r() + 2, a, 0, 7);
    g.fill();
  }
  const P = '#e0d6b8',
    D = '#a8987a',
    shapes = [
      // dome with towers
      () => {
        g.fillRect(-22, -20, 44, 20);
        g.beginPath();
        g.arc(0, -22, 13, Math.PI, 0);
        g.fill();
        for (const x of [-32, 32]) g.fillRect(x - 3, -40, 6, 40);
      },
      // pyramids
      () => {
        line(
          g,
          [
            [-36, 0],
            [-8, -40],
            [20, 0],
          ],
          true,
        );
        g.fill();
        g.fillStyle = D;
        line(
          g,
          [
            [4, 0],
            [22, -26],
            [40, 0],
          ],
          true,
        );
        g.fill();
      },
      // a round arena
      () => {
        for (let y = 0; y < 3; y++) for (let x = -4; x <= 4; x++) g.fillRect(x * 8 - 3, -12 - y * 13, 6, 10);
        g.fillRect(-38, -2, 76, 3);
      },
      // columns under a pediment
      () => {
        for (let x = -3; x <= 3; x++) g.fillRect(x * 10 - 3, -26, 6, 26);
        line(
          g,
          [
            [-38, -27],
            [0, -44],
            [38, -27],
          ],
          true,
        );
        g.fill();
      },
      // a wall over the hills
      () => {
        line(
          g,
          [
            [-42, 0],
            [-42, -18],
            [-14, -34],
            [10, -18],
            [40, -36],
            [40, -20],
            [10, 0],
            [-14, -16],
          ],
          true,
        );
        g.fill();
        for (const [x, y] of [
          [-16, -46],
          [36, -48],
        ])
          g.fillRect(x, y, 14, 18);
      },
      // stepped pyramid
      () => {
        for (let i = 0; i < 5; i++) g.fillRect(-36 + i * 6, -9 * (i + 1), 72 - i * 12, 8);
      },
      // portal with a dome behind: the Yasawi mausoleum
      () => {
        g.fillStyle = '#7fb0b0';
        g.beginPath();
        g.arc(10, -38, 14, Math.PI, 0);
        g.fill();
        g.fillStyle = P;
        g.fillRect(-26, -40, 52, 40);
        g.fillStyle = '#34504e';
        line(
          g,
          [
            [-11, 0],
            [-11, -20],
            [0, -32],
            [11, -20],
            [11, 0],
          ],
          true,
        );
        g.fill();
      },
      // a front cut in the rock
      () => {
        g.fillRect(-30, -20, 60, 20);
        g.fillRect(-24, -38, 14, 16);
        g.fillRect(10, -38, 14, 16);
        g.beginPath();
        g.arc(0, -30, 8, 0, 7);
        g.fill();
      },
    ];
  shapes.forEach((f, i) => {
    const a = (i / 8) * 6.2832;
    g.save();
    g.translate(Math.sin(a) * 128, -Math.cos(a) * 128 + 18);
    g.fillStyle = P;
    f();
    g.restore();
  });
  g.strokeStyle = '#cdbb8b';
  g.lineWidth = 0.14;
  horns(g, 0, 0, 34);
  g.restore();
}

/* ================= Almaly: horn mosaic, pointed marble arches, globe chandeliers, turquoise glass ================= */
const almaly = () => {
  const X = (y) => 4.6 - 1.05 * Math.pow(Math.max(0, y - 0.8) / 3, 1.8),
    zs = every(7, 13),
    vault = arch(3.55, 3.95, -3.55, 3.95, 6, 16);
  return {
    hw: 9.9,
    tc: 11.35,
    ch: 4.6,
    X,
    back: 7,
    top: 3.75,
    backTop: 3.5,
    trackTop: 3,
    sideCrown: 4.7,
    margin: 0.5,
    exits: [1],
    rise: 29,
    vault,
    vaultC: '#fff',
    vaultN: 1,
    lightEvery: 13,
    sideC: '#d8cda9',
    letterC: '#33261a',
    arcade: {
      zs,
      w: 3.3,
      shape: (u) => 1.75 + 1.45 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.1)), 0.62) + 0.1 * (1 - Math.abs(u)),
      wall: 'wall',
      outer: 'track',
      outerC: '#fff',
      trim: 'marble',
      trimC: '#cdc3b6',
      reveal: '#b5aa9c',
      // photos of 2011 and 2012: the marble is only the front of the passage, behind it the wall is a warm cream mosaic
      inner: { from: 5.05, mat: 'track', c: '#fff', plinth: 0.45, plinthMat: 'marble', plinthC: '#b5aa9c' },
      c: '#ebe5dc',
      frame: 0.42,
      us: 1.5,
      vs: 3.75,
      rows: 8,
    },
    floorSize: [2.4, 2.4],
    edge: EDGE.now('#8e8e86'),
    signZ: [-19.5, 19.5],
    signY: 3.45,
    trackTile: [1.6, 1.6],
    vest: { wall: '#cfc3a5', trim: '#4a3828', floor: '#9b9a92', step: '#6e3f2c', riser: '#5a2c1c', tunnel: '#e4e0d4' },
    materials: () => ({
      ...run(plainRoom('#cfc3a5', '#98978f')),
      // a scalloped strip of light along both cornices, a pale blue vault, a warm ring over each chandelier
      vault: washed(
        [
          [0, '#ffffff'],
          [0.1, '#e4f2ff'],
          [0.3, '#b7cae2'],
          [0.6, '#a3b3cb'],
          [1, '#b2b8c6'],
        ],
        (g) => {
          for (let i = 0; i < 8; i++) for (const y of [0, 256]) pool(g, 32 + i * 64, y, 40, 50, '255,255,255', 1);
          for (const x of [206, 306]) pool(g, x, 128, 26, 96, '255,240,218', 0.6);
          pool(g, 256, 128, 110, 80, '255,242,224', 0.4);
        },
      ),
      side: stone(null),
      wall: stone(
        tex(512, 1024, (g, W, H) => {
          // tan mosaic; large diamonds in bold double bands, each filled by four ram's-horn spirals in cream
          const w = 256,
            h = 640,
            cream = '#f0e8d4';
          g.save();
          g.scale(W / w, H / h);
          fill(g, '#c6ae84', w, h);
          mosaic(g, w, h, 5, 25);
          g.strokeStyle = g.fillStyle = cream;
          g.lineCap = 'round';
          const spiral = (x, y, rx, ry, sx, sy, turns = 5.1, end = 0.9) => {
            // from the axis of the diamond outwards and round to the middle
            g.beginPath();
            for (let i = 0; i <= 60; i++) {
              const t = i / 60,
                a = -Math.PI * 0.75 + t * Math.PI * turns,
                k = 1 - t * end;
              g[i ? 'lineTo' : 'moveTo'](x - sx * Math.cos(a) * rx * k, y + sy * Math.sin(a) * ry * k);
            }
            g.stroke();
          };
          for (const [x, y] of [
            [0, 0],
            [w, 0],
            [128, 160],
            [0, 320],
            [w, 320],
            [128, 480],
            [0, 640],
            [w, 640],
          ])
            for (const a of [-1, 1])
              for (const b of [-1, 1]) {
                g.lineWidth = 5.6;
                spiral(x + a * 32, y + b * 47, 30, 42, a, b);
                g.lineWidth = 3.4;
                spiral(x + a * 77, y + b * 13, 11, 11, a, b, 2.9, 0.75);
                spiral(x + a * 10, y + b * 104, 9, 13, a, b, 2.9, 0.75);
              }
          // the bands: cream, dark, cream, dark, cream
          for (const [l, c] of [
            [35, cream],
            [26, '#7d6d56'],
            [7, cream],
          ]) {
            g.strokeStyle = c;
            g.lineWidth = l;
            for (const d of [-1, 1])
              for (let i = -3; i <= 4; i++) {
                line(g, [
                  [i * w, -160],
                  [i * w + d * 768, 800],
                ]);
                g.stroke();
              }
          }
          // a fine grey strip under the cornice, dark marble at the foot, less light towards the floor
          g.fillStyle = '#858986';
          g.fillRect(0, 0, w, 62);
          g.fillStyle = 'rgba(40,44,44,.35)';
          for (let y = 4; y < 62; y += 6) g.fillRect(0, y, w, 1.5);
          const q = g.createLinearGradient(0, 120, 0, h);
          q.addColorStop(0, 'rgba(50,35,15,0)');
          q.addColorStop(1, 'rgba(50,35,15,.22)');
          g.fillStyle = q;
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#3a2d20';
          g.fillRect(0, h - 76, w, 76);
          g.fillStyle = '#75624a';
          const r = seeded(26);
          for (let i = 0; i < 90; i++) g.fillRect(r() * w, h - r() * 74, 1 + r() * 4, 1.6);
          g.restore();
        }),
      ),
      marble: stone(marble('#5a5047', ['#312b26', '#a59882', '#2a2420'])),
      track: stone(
        tex(256, 256, (g, w, h) => {
          fill(g, '#dcc48a', w, h);
          mosaic(g, w, h, 6, 27);
        }),
        { emissive: 0x4a3c20 }, // lamps of the side halls
      ),
      floor: floorMat(
        tex(256, 256, (g, w) => {
          fill(g, '#9a9a92', w, w);
          mottle(g, w, w, 1600, seeded(28), ['#dcdcd4', '#55554f', '#77776f'], 0.3, 3);
          g.strokeStyle = 'rgba(40,40,36,.45)';
          g.lineWidth = 1.5;
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.strokeRect(i * 64, j * 64, 64, 64);
        }),
        0.82,
        0.68,
      ),
      band: decal(
        tex(256, 128, (g, w, h) => {
          fill(g, '#7d4630', w, h);
          mottle(g, w, h, 300, seeded(29), ['#94573d', '#54291b'], 0.3, 4);
          g.fillStyle = '#5a2c1c';
          g.fillRect(0, 50, w, 78);
          g.strokeStyle = '#c5b592';
          g.lineWidth = 0.22;
          for (let x = 32; x < w; x += 64) {
            horn(g, x, 104, 17, 0);
            horn(g, x, 104, 17, 0, -1);
            horn(g, x + 32, 74, 13, Math.PI);
            horn(g, x + 32, 74, 13, Math.PI, -1);
          }
          g.fillStyle = '#c5b592';
          g.fillRect(0, 50, w, 5);
          g.fillRect(0, 122, w, 5);
        }),
      ),
      carpet: decal(tex(512, 660, carpet, false)),
      art: lit(tex(1024, 660, orchard, false)),
    }),
    cornice: alCornice,
    closed({ B }) {
      const top = (x) => Math.max(roofAt(vault, x), Math.abs(x) > 3.5 ? 4 : 0);
      gable(B, 'art', -4.6, 4.6, top, 52, -1, { n: 24, over: 0.4, uv: (x, y) => [0.5 - x / 9.2, y / 6.05] });
      // the silver frame in relief
      for (let i = -4; i <= 4; i++) B.box('steel', i * 0.95, 0.6, 51.95, 0.05, top(i * 0.95) - 0.6, 0.07, '#d5dadd');
      for (const y of [0.6, 1.55, 2.5, 3.45, 4.4, 5.3]) {
        const w = y < 3.9 ? 4.3 : 3.55 * Math.sqrt(Math.max(0, 1 - ((y - 3.95) / 2.05) ** 2));
        B.box('steel', 0, y, 51.95, w * 2, 0.05, 0.07, '#d5dadd');
      }
    },
    decor({ B, hall }) {
      alCornice(hall, -52, 52);
      for (const s of [-1, 1]) {
        hall.quad(
          'glow',
          [s * 3.3, 4.12, -52],
          [s * 3.3, 4.12, 52],
          [s * 3.55, 4.18, 52],
          [s * 3.55, 4.18, -52],
          [-s, 0.6, 0],
          '#f6fbff',
        );
        B.quad(
          'band',
          [s * 4.65, 0.004, -52],
          [s * 4.65, 0.004, 52],
          [s * 3.4, 0.004, 52],
          [s * 3.4, 0.004, -52],
          [0, 1, 0],
          '#fff',
          [0, 0, 65, 0, 65, 1, 0, 1],
        );
      }
      for (const z of every(11, 9.2)) flat(B, 'carpet', 0, z, 3.5, 4.5);
      for (const z of every(8, 13)) globes(hall, z);
      sideLamps(hall, 9.2, 4.6, '#fff0d2');
    },
  };
};
function alCornice(B, a, b) {
  for (const s of [-1, 1]) {
    const p = [];
    for (let i = 0; i <= 8; i++) {
      const t = -0.35 + (i / 8) * (Math.PI + 0.5);
      p.push([s * (3.42 - 0.42 * Math.sin(t) * 0.95), 3.74 - 0.42 * Math.cos(t)]);
    }
    sweep(B, 'steel', p, a, b, { inside: [s * 3.42, 3.74].map((v, i) => (i ? 3 : s * 2)), c: '#8d8984' });
    for (let z = Math.ceil(a); z < b; z += 1.3)
      for (let i = 1; i < 7; i++) {
        const k = (q) => [s * 3.42 + (q[0] - s * 3.42) * 1.05, 3.74 + (q[1] - 3.74) * 1.05];
        B.quad(
          'plain',
          [...k(p[i]), z],
          [...k(p[i + 1]), z],
          [...k(p[i + 1]), z + 0.05],
          [...k(p[i]), z + 0.05],
          [-s, -0.2, 0],
          '#4e4b47',
        );
      }
  }
}
function globes(B, z, y = 4.45) {
  const ball = (x, h, q, r) =>
    B.lathe(
      'glow',
      x,
      q,
      [
        [0, h - r],
        [r * 0.8, h - r * 0.55],
        [r, h],
        [r * 0.75, h + r * 0.6],
        [0, h + r],
      ],
      7,
      '#fff6e0',
    );
  for (const [n, r, h, s] of [
    [8, 0.62, y + 0.36, 0.135],
    [5, 0.34, y + 0.62, 0.12],
  ])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ball(Math.cos(a) * r, h, z + Math.sin(a) * r, s);
      bar(B, 'steel', [0, h - 0.2, z], [Math.cos(a) * r, h - s, z + Math.sin(a) * r], 0.028, '#d6a83c');
    }
  ball(0, y + 0.12, z, 0.2);
  B.cyl('steel', 0, y + 0.3, z, 0.07, 0.6, '#d6a83c', 6);
  B.box('steel', 0, y + 0.9, z, 0.02, 0.7, 0.02, '#c79a35');
}
function carpet(g, w, h) {
  fill(g, '#6e3f2c', w, h);
  mottle(g, w, h, 900, seeded(61), ['#8a5440', '#4c2719'], 0.3, 4);
  g.strokeStyle = g.fillStyle = '#b9ab92';
  g.lineWidth = 8;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.strokeRect(74, 74, w - 148, h - 148);
  g.lineWidth = 0.24;
  for (let x = 60; x < w - 40; x += 49) for (const y of [48, h - 40]) (horn(g, x, y, 13, 0), horn(g, x, y, 13, 0, -1));
  for (let y = 100; y < h - 80; y += 51)
    for (const x of [44, w - 44]) (horn(g, x, y, 13, Math.PI / 2), horn(g, x, y, 13, Math.PI / 2, -1));
  g.fillStyle = '#b9ab92';
  g.fillRect(82, 82, w - 164, h - 164);
  mottle(g, w, h, 300, seeded(62), ['#fff', '#6e5f48'], 0.12, 4);
  g.strokeStyle = '#6e3f2c';
  for (const [x, y] of [
    [w / 2, h * 0.32],
    [w / 2, h * 0.68],
  ]) {
    g.lineWidth = 12;
    line(
      g,
      [
        [x - 160, y],
        [x, y - 115],
        [x + 160, y],
        [x, y + 115],
      ],
      true,
    );
    g.stroke();
    g.lineWidth = 0.22;
    horns(g, x, y, 36);
  }
}
function orchard(g, w, h) {
  // our own backlit glass: a tree of life, blossom and the old town to the right, fruit and a caravan to the left
  const r = seeded(71),
    P = ['#638179', '#7aa69e', '#7f9697', '#a1b9b8', '#4f8f93', '#8fc0b4', '#5a9aa8', '#b5d2c4', '#437a7d'];
  for (let i = 0; i < 1100; i++) {
    const x = r() * w,
      y = r() * h,
      s = 24 + r() * 60;
    g.fillStyle = P[(r() * P.length) | 0];
    line(
      g,
      Array.from({ length: 5 }, (_, k) => [x + Math.cos(k * 1.257 + r()) * s, y + Math.sin(k * 1.257 + r()) * s * 0.8]),
      true,
    );
    g.fill();
  }
  // mountains, then the town (right) and the caravan (left)
  g.fillStyle = 'rgba(225,240,238,.7)';
  line(
    g,
    [
      [0, 330],
      [120, 210],
      [220, 290],
      [360, 170],
      [500, 280],
      [640, 180],
      [800, 290],
      [920, 200],
      [1024, 280],
      [1024, 360],
      [0, 360],
    ],
    true,
  );
  g.fill();
  g.fillStyle = '#36646a';
  for (const [x, a, b] of [
    [650, 60, 70],
    [716, 50, 110],
    [772, 70, 60],
    [850, 40, 130],
    [896, 80, 76],
  ]) {
    g.fillRect(x, 470 - b, a, b);
    g.beginPath();
    g.arc(x + a / 2, 470 - b, a / 2.3, Math.PI, 0);
    g.fill();
  }
  for (let i = 0; i < 4; i++) {
    const x = 60 + i * 88,
      y = 460;
    g.beginPath();
    g.ellipse(x, y - 34, 30, 14, 0, 0, 7);
    g.fill();
    for (const k of [-9, 9]) {
      g.beginPath();
      g.arc(x + k, y - 48, 10, 0, 7);
      g.fill();
    }
    for (const k of [-22, -12, 12, 22]) g.fillRect(x + k, y - 28, 5, 34);
    line(
      g,
      [
        [x + 26, y - 38],
        [x + 44, y - 70],
        [x + 58, y - 68],
        [x + 48, y - 58],
        [x + 34, y - 26],
      ],
      true,
    );
    g.fill();
  }
  // the tree
  g.strokeStyle = '#3d4b3d';
  g.lineCap = 'round';
  const grow = (x, y, a, l, d) => {
    if (!d) return;
    const X = x + Math.cos(a) * l,
      Y = y + Math.sin(a) * l;
    g.lineWidth = d * 4;
    line(g, [
      [x, y],
      [X, Y],
    ]);
    g.stroke();
    for (const s of [-1, 1]) grow(X, Y, a + s * (0.3 + r() * 0.35), l * 0.76, d - 1);
    if (d < 3)
      for (let i = 0; i < 5; i++) {
        const px = X + (r() - 0.5) * 60,
          py = Y + (r() - 0.5) * 50,
          right = px > w / 2;
        g.fillStyle = ['#8fbf6a', '#a8d08a', '#6fa85a'][(r() * 3) | 0];
        g.beginPath();
        g.ellipse(px, py, 15, 9, r() * 3, 0, 7);
        g.fill();
        g.fillStyle = right ? ['#f3dfe3', '#eab8c4'][(r() * 2) | 0] : ['#b4472f', '#d8892f'][(r() * 2) | 0];
        g.beginPath();
        g.arc(px + 8, py + 6, right ? 6 : 8, 0, 7);
        g.fill();
      }
  };
  grow(w / 2, 560, -Math.PI / 2, 130, 6);
  // dark panels along the foot, leading between the pieces
  g.fillStyle = '#2c4a4e';
  g.fillRect(0, h - 66, w, 66);
  g.strokeStyle = 'rgba(30,50,52,.4)';
  g.lineWidth = 2;
  for (let i = 0; i < 260; i++) {
    const x = r() * w,
      y = r() * h;
    line(g, [
      [x, y],
      [x + (r() - 0.5) * 110, y + (r() - 0.5) * 110],
    ]);
    g.stroke();
  }
}

/* ================= Abay: leaning stone piers, long lamps, the gold figure of the poet ================= */
const abay = () => {
  const X = (y) => 3.6 + 0.55 * Math.max(0, 1 - y / 2.75),
    zs = every(16, 5.4, -31.5),
    vault = [[4.55, 3.1], [4.55, 4], ...arch(4.55, 4, -4.55, 4, 6.8, 18).slice(1, -1), [-4.55, 4], [-4.55, 3.1]];
  return {
    hw: 7.6,
    tc: 9.05,
    ch: 3.6,
    X,
    back: 4.45,
    top: 2.75,
    backTop: 2.95,
    trackTop: 2.75,
    trackSide: 1.9,
    sideCrown: 4.5,
    exits: [-1],
    rise: 46,
    panels: true,
    vault,
    vaultC: '#fff',
    vaultN: 26,
    lightEvery: 9.3,
    // the hidden light starts beyond the closed stretch by the escalators and is strongest round the poet
    glow: (u, z) => (z < -36 ? 0.8 : z > 47 ? 1 : 0.93),
    sideC: '#f0eadf',
    letterC: '#5b4a30',
    lettering: ['АБАЙ', 'БЕКЕТІ'],
    arcade: {
      zs,
      w: 4.2,
      shape: () => 2.72,
      wall: 'wall',
      outer: 'wall',
      trim: 'wall',
      trimC: '#fff',
      n: 1,
      rows: 3,
      us: 1.2,
      vs: 0.9,
      c: '#e9dcc8',
    },
    floorSize: [7.6, 4.8],
    edge: EDGE.now('#9d9488'),
    signZ: [-26, 30],
    signY: 3.35,
    trackTile: [2.4, 1.8],
    vest: { wall: '#cdb184', trim: '#7a4e36', floor: '#b3a796', step: '#8f8475', riser: '#75685a', tunnel: '#e9e7e2' },
    materials: () => ({
      ...run(plainRoom('#cdb184', '#b3a796')),
      // cool white over the cornice in scallops, warm at the crown under the lamps (hall-2011.jpg)
      vault: washed(
        [
          [0, '#f4fdff'],
          [0.2, '#f1fbff'],
          [0.36, '#d9dedb'],
          [0.62, '#cdbfa6'],
          [1, '#cfb48c'],
        ],
        (g) => {
          for (let i = 0; i < 6; i++) for (const y of [26, 230]) pool(g, 43 + i * 85.3, y, 16, 58, '255,255,255', 0.85);
          pool(g, 0, 128, 120, 62, '255,226,176', 0.8);
        },
      ),
      side: stone(null),
      wall: stone(beige()),
      track: stone(beige()),
      floor: floorMat(
        tex(512, 320, (g, w, h) => {
          fill(g, '#cfc5b6', w, h);
          mottle(g, w, h, 900, seeded(81), ['#fff', '#8d8070'], 0.18, 4);
          g.fillStyle = '#85786a';
          for (const x of [60, 156, 356, 452]) for (const y of [40, 200]) g.fillRect(x - 28, y, 56, 56);
          // the striped band down the middle
          for (let y = 0; y < h; y += 40) {
            g.fillStyle = y % 80 ? '#a89c8b' : '#75685a';
            g.fillRect(222, y, 68, 22);
          }
          g.strokeStyle = 'rgba(80,70,58,.28)';
          for (let x = 0; x < w; x += 32)
            (line(g, [
              [x, 0],
              [x, h],
            ]),
              g.stroke());
          for (let y = 0; y < h; y += 32)
            (line(g, [
              [0, y],
              [w, y],
            ]),
              g.stroke());
        }),
        0.8,
        0.62,
      ),
      band: lit(
        tex(64, 64, (g) => {
          const q = g.createLinearGradient(0, 0, 0, 64);
          q.addColorStop(0, '#dff2f8');
          q.addColorStop(1, '#ffffff');
          g.fillStyle = q;
          g.fillRect(0, 0, 64, 64);
          g.fillStyle = 'rgba(90,140,160,.35)';
          for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 64);
        }),
      ),
      art: lit(tex(1024, 832, poet, false)),
    }),
    cornice: abCornice,
    closed({ B }) {
      const p = arch(3.75, 3.0, -3.75, 3.0, 6.35, 20),
        top = (x) => roofAt(p, x);
      // the glowing edge, then the stone panel set back into it
      gable(B, 'glow', -4.55, 4.55, (x) => roofAt(vault, x), 52, -1, {
        floor: (x) => (Math.abs(x) < 4.1 ? 0 : 3.1),
        over: 0.4,
        cuts: [-4.1, 4.1],
        n: 30,
        c: '#fff',
      });
      gable(B, 'art', -3.75, 3.75, top, 51.9, -1, { n: 30, uv: (x, y) => [0.5 - x / 7.5, y / 6.4] });
      for (const s of [-1, 1]) B.box('wall', s * 3.95, 0, 51.6, 0.7, 2.75, 0.8, '#fff');
      B.box('plain', 0, 0, 51.75, 7.4, 0.32, 0.3, '#5e554b');
      B.quad(
        'tactile',
        [-3.5, 0.006, 50.7],
        [3.5, 0.006, 50.7],
        [3.5, 0.006, 51.1],
        [-3.5, 0.006, 51.1],
        [0, 1, 0],
        '#e8b800',
        [0, 0, 23, 0, 23, 1.3, 0, 1.3],
      );
    },
    decor({ B, hall }) {
      abCornice(hall, -52, 52);
      for (const s of [-1, 1]) {
        // ribbed band washed by the hidden light
        hall.quad(
          'band',
          [s * 4.5, 3.1, -52],
          [s * 4.5, 3.1, 52],
          [s * 4.5, 4.0, 52],
          [s * 4.5, 4.0, -52],
          [-s, 0, 0],
          '#fff',
          [0, 0, 130, 0, 130, 1, 0, 1],
        );
        hall.quad(
          'glow',
          [s * 3.75, 3.14, -52],
          [s * 3.75, 3.14, 52],
          [s * 4.4, 3.14, 52],
          [s * 4.4, 3.14, -52],
          [0, 1, 0],
          '#d9f3fb',
        );
        // brown marble wedges over the piers
        for (const z of [...zs.map((q) => q + 2.7), zs[0] - 2.7]) {
          const a = s * 3.52,
            c = s * 4.3;
          hall.quad(
            'plain',
            [a, 2.3, z - 0.5],
            [a, 2.3, z + 0.5],
            [a, 2.75, z + 0.78],
            [a, 2.75, z - 0.78],
            [-s, 0, 0],
            '#7a4e36',
          );
          for (const e of [-1, 1])
            hall.quad(
              'plain',
              [a, 2.3, z + e * 0.5],
              [c, 2.3, z + e * 0.5],
              [c, 2.75, z + e * 0.78],
              [a, 2.75, z + e * 0.78],
              [0, -0.3, e],
              '#6b432d',
            );
        }
        // the closed stretch by the escalators: green panels, a lamp over each gap
        for (const z of [-49.5, -45.5, -41.5, -37.5]) {
          const f = (y, q) => [s * (X(y) - 0.03), y, z + q];
          hall.quad('plain', f(0.25, -0.42), f(0.25, 0.42), f(2.15, 0.42), f(2.15, -0.42), [-s, -0.1, 0], '#46513c');
          hall.box('plain', s * 3.62, 2.32, z + 2, 0.12, 0.12, 0.2, '#6d6a64');
          for (const y of [2.29, 2.44]) hall.box('glow', s * 3.6, y, z + 2, 0.1, 0.03, 0.18, '#fff0cc');
        }
      }
      for (const z of every(11, 9.3)) {
        // two long warm bars joined by square lights
        for (const q of [-0.32, 0.32]) hall.box('glow', 0, 5.32, z + q, 2.9, 0.09, 0.13, '#fff1cf');
        for (const q of [-0.32, 0.32]) hall.box('plain', 0, 5.41, z + q, 3, 0.07, 0.2, '#c9b48f');
        for (const s of [-1, 1]) {
          hall.box('plain', s * 1.72, 5.32, z, 0.56, 0.12, 0.86, '#d9c7a4');
          hall.box('glow', s * 1.72, 5.29, z, 0.4, 0.03, 0.42, '#fff');
          hall.box('plain', s * 1.4, 5.42, z, 0.02, 1.15, 0.02, '#8a8478');
        }
      }
      sideLamps(hall, 7.4, 4.45, '#f2f8fa');
      B.box('plain', 3.9, 0, 6.5 + 0.1, 0.7, 2.1, 1.0, '#e8eaea');
    },
  };
};
const beige = () =>
  tex(256, 256, (g, w, h) => {
    fill(g, '#d3b98c', w, h);
    const r = seeded(82);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 2; x++) {
        g.fillStyle = r() < 0.5 ? `rgba(120,85,40,${r() * 0.16})` : `rgba(255,240,205,${r() * 0.22})`;
        g.fillRect(x * 128 + (y % 2) * 64, y * 64, 128, 64);
        g.strokeStyle = 'rgba(95,72,42,.45)';
        g.strokeRect(x * 128 + (y % 2) * 64, y * 64, 128, 64);
        if (y % 2) g.strokeRect(-64, y * 64, 128, 64);
      }
    mottle(g, w, h, 160, r, ['#a5844f', '#f0ddb4'], 0.1, 12);
  });
function abCornice(B, a, b) {
  for (const s of [-1, 1]) {
    // a curved metal trough hanging over the hall
    const p = [[s * 4.2, 2.72]];
    for (let i = 0; i <= 7; i++) {
      const t = (i / 7) * (Math.PI / 2);
      p.push([s * (3.75 - 0.75 * Math.sin(t)), 3.12 - 0.42 * Math.cos(t)]);
    }
    p.push([s * 3.0, 3.18]);
    sweep(B, 'steel', p, a, b, { inside: [0, 1.4], c: '#a5a199' });
    B.quad(
      'plain',
      [s * 3.0, 3.18, a],
      [s * 3.0, 3.18, b],
      [s * 4.5, 3.12, b],
      [s * 4.5, 3.12, a],
      [0, 1, 0],
      '#9d9a93',
    );
    for (const z of [a + 0.02, b - 0.02])
      B.quad(
        'plain',
        [s * 4.2, 2.72, z],
        [s * 3.4, 2.78, z],
        [s * 3.0, 3.18, z],
        [s * 4.2, 3.18, z],
        [0, 0, z > 0 ? -1 : 1],
        '#7a4e36',
      );
  }
}
function poet(g, w, h) {
  // veined pale stone in upright slabs
  fill(g, '#c9c4b9', w, h);
  const r = seeded(91);
  for (let x = 0; x < w; x += 73) {
    g.fillStyle = `rgba(${r() < 0.5 ? '90,88,84' : '255,255,250'},${0.05 + r() * 0.12})`;
    g.fillRect(x, 0, 73, h);
  }
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(110,106,98,${0.05 + r() * 0.12})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 4, 40 + r() * 260);
  }
  // lines of writing that cannot be read
  g.strokeStyle = 'rgba(80,76,70,.55)';
  g.lineWidth = 2.4;
  const verse = (x, y, l) => {
    g.beginPath();
    g.moveTo(x, y);
    for (let i = 0; i < l; i += 7) g.lineTo(x + i, y + Math.sin(i * 0.9 + x) * 3.4 + (r() - 0.5) * 4);
    g.stroke();
  };
  for (let i = 0; i < 17; i++) {
    verse(110 + r() * 26 + Math.max(0, 6 - i) * 22, 210 + i * 21, 190 + r() * 40 - Math.max(0, 6 - i) * 10);
    verse(690 + r() * 20, 210 + i * 21, 200 + r() * 40 - Math.max(0, 6 - i) * 22);
  }
  for (let i = 0; i < 5; i++) verse(420 + r() * 20, 40 + i * 15, 170 + r() * 20);
  // the light hidden round the edge falls on the stone
  g.save();
  g.beginPath();
  g.ellipse(512, h - (3 / 6.4) * h, 512, (3.35 / 6.4) * h, 0, Math.PI, 0);
  g.strokeStyle = 'rgba(248,254,255,.13)';
  for (let i = 1; i <= 9; i++) {
    g.lineWidth = i * 26;
    g.stroke();
  }
  g.restore();
  // the poet: a plain gold robed figure with a book, no face
  const gold = g.createLinearGradient(400, 0, 640, 0);
  gold.addColorStop(0, '#e0bd74');
  gold.addColorStop(0.5, '#c9a255');
  gold.addColorStop(1, '#94722f');
  const x = 512,
    y = 610;
  g.fillStyle = gold;
  line(
    g,
    [
      [x - 62, 226],
      [x + 62, 226],
      [x + 92, 300],
      [x + 100, 420],
      [x + 84, 430],
      [x + 104, 584],
      [x - 104, 584],
      [x - 84, 430],
      [x - 108, 420],
      [x - 96, 300],
    ],
    true,
  );
  g.fill();
  for (const s of [-1, 1]) g.fillRect(x + s * 34 - 20, 580, 40, 30);
  g.beginPath();
  g.ellipse(x, 184, 30, 38, 0, 0, 7);
  g.fill();
  g.fillStyle = '#a98238';
  g.beginPath();
  g.ellipse(x, 158, 34, 20, 0, Math.PI, 0);
  g.fill();
  g.strokeStyle = '#7d5f27';
  g.lineWidth = 5;
  line(g, [
    [x - 10, 228],
    [x - 16, 580],
  ]);
  g.stroke();
  line(g, [
    [x + 28, 228],
    [x + 34, 580],
  ]);
  g.stroke();
  g.fillStyle = '#7d5f27';
  g.fillRect(x - 88, 392, 176, 18);
  g.fillStyle = '#e8cd8d';
  g.fillRect(x + 22, 330, 62, 46);
  g.strokeRect(x + 22, 330, 62, 46);
  g.lineWidth = 0.24;
  for (const s of [-1, 1]) (horn(g, x + s * 74, 280, 15, 0, s), horn(g, x + s * 78, 545, 17, 0, s));
  g.strokeStyle = '#b98f42';
  g.lineWidth = 6;
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      line(g, [
        [x + s * 16, 620],
        [x + s * (70 + i * 32), 612 + i * 11],
        [x + s * (100 + i * 34), 600 + i * 16],
      ]);
      g.stroke();
    }
  // ornament plaques in a loose row
  for (let i = 0; i < 12; i++) {
    const a = 34 + r() * 46,
      px = 300 + i * 36 + r() * 8,
      py = 660 + r() * 60;
    g.fillStyle = i % 3 ? '#b98a4c' : '#a8763e';
    g.fillRect(px, py, a, 18 + r() * 24);
    g.strokeStyle = '#6d4d20';
    g.lineWidth = 2;
    g.strokeRect(px, py, a, 18);
  }
  // the city in stone at both sides
  for (const [x0, s] of [
    [30, 1],
    [w - 30, -1],
  ]) {
    g.fillStyle = '#4e5a44';
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      g.arc(x0 + s * i * 26, 742, 14 + r() * 14, Math.PI, 0);
      g.fill();
    }
    g.fillStyle = '#6b5a48';
    for (let i = 0; i < 5; i++) g.fillRect(x0 + s * (i * 46 + (s < 0 ? 34 : 0)), 742 - 30 - r() * 40, 32, 70);
    g.fillStyle = '#f0eee6';
    if (s > 0)
      for (let i = 0; i < 9; i++) {
        line(
          g,
          [
            [60 + i * 17, 742],
            [84 + i * 17, 672],
            [90 + i * 17, 672],
            [70 + i * 17, 742],
          ],
          true,
        );
        g.fill();
      }
    else {
      line(
        g,
        [
          [w - 180, 742],
          [w - 140, 684],
          [w - 100, 742],
        ],
        true,
      );
      g.fill();
    }
    g.fillStyle = '#7b7365';
    g.fillRect(s > 0 ? 0 : w - 300, 742, 300, 14);
  }
  // carved frieze
  g.fillStyle = '#aaa396';
  g.fillRect(0, 768, w, 40);
  g.strokeStyle = '#7b7467';
  g.lineWidth = 0.22;
  for (let i = 20; i < w; i += 40) (horn(g, i, 794, 11, 0), horn(g, i, 794, 11, 0, -1));
  g.fillStyle = '#4a433b';
  g.fillRect(0, 806, w, 26);
}

/* ================= Baikonur: a white tube, blue portals, a zigzag of light ================= */
const baikonur = () => {
  const zs = every(12, 5.25),
    X = (y) => 3.8 - (y > 1.9 ? 0.55 * Math.pow((y - 1.9) / 2.3, 1.7) : 0),
    TOP = 4.2,
    vault = arch(X(TOP), TOP, -X(TOP), TOP, 6.05, 18, 0.95);
  const blue = '#3f7fd6',
    PW = 4.15;
  return {
    hw: 7.6,
    tc: 9.05,
    ch: 3.8,
    X,
    back: 4.8,
    top: TOP,
    backTop: 3.3,
    trackTop: 2.7,
    trackSide: 1.9,
    sideCrown: 4.8,
    exits: [1],
    rise: 20,
    vault,
    vaultC: '#fff',
    vaultTile: 1.2,
    glow: (u) => 0.86 + 0.14 * Math.sin(Math.PI * u),
    sideC: '#fff',
    sideTile: 1.2,
    letterC: '#c9ced3',
    spacing: 26,
    nameZ: [-32, 0, 32],
    nameY: 1.35,
    mapY: 1.2,
    arcade: { zs, w: 2.9, rows: 6, shape: (u) => 1.4 + 1.42 * Math.sqrt(Math.max(0, 1 - u * u)) },
    floorSize: [7.5, 5.25],
    edge: EDGE.now('#a3a4a2'),
    signZ: [-15.75, 15.75],
    signY: 3.5,
    trackTile: [2.4, 2.9],
    vest: { wall: '#e2e3df', trim: '#1f4a96', floor: '#8c8e8c', step: '#4a5168', riser: '#3d4354', tunnel: '#e2e3df' },
    materials: () => {
      const panels = (c, j, w, h, soft) =>
        tex(128, 128, (g) => {
          fill(g, c, 128, 128);
          if (soft) mottle(g, 128, 128, 12, seeded(95), ['#fff'], 0.05, 40);
          g.fillStyle = j;
          for (let x = 0; x < 128; x += w) g.fillRect(x, 0, 2, 128);
          for (let y = 0; y < 128; y += h) g.fillRect(0, y, 128, 2);
        });
      return {
        ...run(plainRoom('#e2e3df', '#9b9d9b')),
        vault: lit(panels('#e6e7e3', '#6d7072', 128, 85)),
        side: stone(panels('#e2e3df', '#6d7072', 128, 64)),
        wall: stone(null),
        blue: stone(null),
        track: stone(
          tex(256, 256, (g, w, h) => {
            fill(g, '#1f52d2', w, h);
            const q = g.createLinearGradient(0, 0, 0, h);
            q.addColorStop(0, 'rgba(255,255,255,.12)');
            q.addColorStop(0.5, 'rgba(255,255,255,0)');
            g.fillStyle = q;
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#0c2a70';
            for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h);
            g.fillRect(0, 128, w, 2);
          }),
        ),
        mesh: stone(
          tex(64, 64, (g) => {
            fill(g, '#a9aea8', 64, 64);
            g.fillStyle = 'rgba(40,44,44,.35)';
            for (let x = 3; x < 64; x += 6) for (let y = 3; y < 64; y += 6) g.fillRect(x, y, 2.6, 2.6);
            g.strokeStyle = '#e8e9e5';
            g.lineWidth = 6;
            g.strokeRect(0, 0, 64, 64);
          }),
        ),
        floor: floorMat(
          tex(512, 384, (g, w, h) => {
            fill(g, '#c4c5c2', w, h);
            g.fillStyle = '#5a6179';
            g.fillRect(0, 0, w, 120); // a dark band across, once in every portal
            g.fillStyle = '#6b7186';
            g.fillRect(0, 0, 60, h);
            g.fillRect(w - 60, 0, 60, h);
            mottle(g, w, h, 3000, seeded(96), ['#fff', '#3b4050', '#8c8e8c'], 0.25, 3);
            g.strokeStyle = 'rgba(40,44,56,.32)';
            for (let x = 0; x < w; x += 41)
              (line(g, [
                [x, 0],
                [x, h],
              ]),
                g.stroke());
            for (let y = 0; y < h; y += 43)
              (line(g, [
                [0, y],
                [w, y],
              ]),
                g.stroke());
          }),
          0.78,
          0.72,
        ),
        art: lit(tex(1024, 576, launch, false)),
      };
    },
    portals({ hall }, s) {
      // white between, blue plates with the openings, blue hoods leaning in with the vault
      arcade(hall, {
        s,
        X,
        back: 4.8,
        z0: -52,
        z1: 52,
        top: TOP,
        backTop: 3.3,
        zs,
        w: PW,
        shape: () => 2.95,
        n: 1,
        wall: 'wall',
        outer: 'blue',
        outerC: blue,
        c: '#e2e3df',
        trim: 'wall',
        trimC: '#e2e3df',
        rows: 6,
      });
      for (const z of zs) {
        arcade(hall, {
          s,
          X: (y) => X(y) - 0.07,
          back: 4.83,
          z0: z - PW / 2 - 0.03,
          z1: z + PW / 2 + 0.03,
          top: 2.98,
          zs: [z],
          w: 2.9,
          shape: (u) => 1.4 + 1.42 * Math.sqrt(Math.max(0, 1 - u * u)),
          wall: 'blue',
          c: blue,
          trim: 'blue',
          trimC: '#123f95',
          reveal: '#1a4aa6',
          rows: 3,
          n: 14,
        });
        // the plate stands a little proud of the white pier: close its edges, or the platform shows through beside it
        for (const e of [-1, 1]) {
          const q = z + e * (PW / 2 + 0.03),
            edge = (x0, x1, a, b) =>
              hall.quad(
                'blue',
                [s * x0(a), a, q],
                [s * x1(a), a, q],
                [s * x1(b), b, q],
                [s * x0(b), b, q],
                [0, 0, e],
                '#123f95',
              );
          for (const [a, b] of [
            [0, 1.4],
            [1.4, 2],
            [2, 2.98],
          ])
            edge(
              (y) => X(y) - 0.07,
              (y) => X(y) + 0.05,
              a,
              b,
            );
          edge(
            () => 4.78,
            () => 4.83,
            0,
            2.98,
          );
        }
        const N = 14,
          head = (u) => 3.35 + 1.1 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), 0.55),
          f = (y) => X(Math.min(y, TOP)) - 0.17 - Math.max(0, y - TOP) * 0.5;
        for (let i = 0; i < N; i++) {
          const a = -1 + (2 * i) / N,
            b = a + 2 / N,
            za = z + (a * PW) / 2,
            zb = z + (b * PW) / 2;
          for (const [p, q] of [
            [0, 0.5],
            [0.5, 1],
          ]) {
            const y = (u, t) => 2.92 + (head(u) - 2.92) * t,
              P = (u, zz, t) => [s * f(y(u, t)), y(u, t), zz];
            hall.quad(
              'blue',
              P(a, za, p),
              P(b, zb, p),
              P(b, zb, q),
              P(a, za, q),
              [-s, -0.2, 0],
              i === 4 || i === 9 ? '#3a77cb' : blue,
            );
          }
          // the darker lip
          hall.quad(
            'blue',
            [s * f(head(a)), head(a), za],
            [s * f(head(b)), head(b), zb],
            [s * (f(head(b)) + 0.3), head(b), zb],
            [s * (f(head(a)) + 0.3), head(a), za],
            [0, 1, 0],
            '#123f95',
          );
        }
        hall.quad(
          'blue',
          [s * f(2.92), 2.92, z - PW / 2],
          [s * f(2.92), 2.92, z + PW / 2],
          [s * (f(2.92) + 0.2), 2.92, z + PW / 2],
          [s * (f(2.92) + 0.2), 2.92, z - PW / 2],
          [0, -1, 0],
          '#123f95',
        );
        for (const e of [-1, 1])
          hall.quad(
            'blue',
            [s * f(2.92), 2.92, z + (e * PW) / 2],
            [s * (f(2.92) + 0.3), 2.92, z + (e * PW) / 2],
            [s * (f(3.35) + 0.3), 3.35, z + (e * PW) / 2],
            [s * f(3.35), 3.35, z + (e * PW) / 2],
            [0, 0, e],
            '#123f95',
          );
      }
      // steel rails at the feet of the piers
      for (const z of [...zs.map((q) => q + 2.625), zs[0] - 2.625]) {
        for (const x of [3.52, 5.1]) {
          hall.box('steel', s * x, 0.33, z, 0.05, 0.05, 2.2, '#d5d9dc');
          for (const q of [-0.8, 0.8]) hall.box('steel', s * x, 0, z + q, 0.05, 0.33, 0.05, '#d5d9dc');
        }
      }
    },
    cornice: null,
    closed({ B }, e) {
      gable(B, 'plain', -3.8, 3.8, (x) => Math.max(roofAt(vault, x), Math.abs(x) > 3.2 ? 4.2 : 0), 52, -1, {
        c: '#1f4a96',
        over: 0.4,
        n: 24,
      });
      B.box('plain', 0, 2.0, 51.9, 4.3, 2.5, 0.16, '#101214');
      panel(B, 'art', 0, 2.1, 51.81, 4.1, 2.3, [0, -1]);
      for (let i = 1; i < 4; i++) {
        B.box('plain', -2.05 + i * 1.025, 2.1, 51.8, 0.015, 2.3, 0.01, '#101214');
        B.box('plain', 0, 2.1 + i * 0.575, 51.8, 4.1, 0.015, 0.01, '#101214');
      }
      for (const y of [0.55, 1.0]) B.box('steel', 0, y, 51.2, 7, 0.05, 0.05, '#d5d9dc');
      for (const x of [-3.4, -1.7, 0, 1.7, 3.4]) B.box('steel', x, 0, 51.2, 0.05, 1.02, 0.05, '#d5d9dc');
    },
    decor({ B, hall, blocks }) {
      // round lights sunk in the vault, three lines a side
      for (const x of [0.75, 1.75, 2.6])
        for (const s of [-1, 1])
          for (let z = -50 + x; z < 51; z += 2.5) {
            const y = roofAt(vault, x) - 0.03,
              n = [s * x * 0.35, -1, 0],
              k = x * 0.13;
            for (let i = 0; i < 8; i += 2) {
              const p = (j) => {
                const a = (j / 8) * Math.PI * 2;
                return [s * (x + Math.cos(a) * 0.1), y - Math.cos(a) * k * 0.55, z + Math.sin(a) * 0.1];
              };
              hall.quad('glow', [s * x, y, z], p(i), p(i + 1), p(i + 2), n, '#fff');
            }
          }
      // the zigzag chain of tubes over each side platform, and the row of perforated panels
      for (const s of [-1, 1]) {
        let d = 1;
        for (let z = -51; z < 50; z += 0.95, d = -d) {
          bar(hall, 'glow', [s * (6.6 - d * 0.42), 3.75, z], [s * (6.6 + d * 0.42), 3.75, z + 0.95], 0.085, '#fbfdff');
          if (d > 0) hall.box('steel', s * 6.18, 3.79, z, 0.015, 0.7, 0.015, '#9ba0a4');
        }
        for (let z = -51.4; z < 51; z += 1.2)
          B.quad(
            'mesh',
            [s * 10.72, 3.32, z],
            [s * 10.72, 3.32, z + 1.1],
            [s * 10.3, 3.92, z + 1.1],
            [s * 10.3, 3.92, z],
            [-s, -0.5, 0],
            '#fff',
          );
      }
      // benches: cast loops and brown slats
      for (const z of [-28.9, -7.9, 7.9, 28.9]) {
        for (const e of [-0.75, 0.75]) {
          hall.box('plain', 0, 0.06, z + e, 0.62, 0.06, 0.07, '#1c1a1e');
          hall.box('plain', 0, 0.4, z + e, 0.62, 0.06, 0.07, '#1c1a1e');
          for (const x of [-0.29, 0.29]) hall.box('plain', x, 0.06, z + e, 0.07, 0.4, 0.07, '#1c1a1e');
        }
        for (const x of [-0.22, -0.07, 0.08, 0.23]) hall.box('plain', x, 0.45, z, 0.12, 0.04, 1.7, '#5a4540');
        blocks.push([-0.33, z - 0.87, 0.33, z + 0.87]);
      }
      // screens on some hoods, dark blue
      for (const s of [-1, 1])
        for (const z of [zs[2], zs[6], zs[10]]) {
          const f = (y, q, k) => [s * (X(y) - 0.28 - k), y, z + q];
          hall.quad(
            'plain',
            f(3.05, -0.55, 0),
            f(3.05, 0.55, 0),
            f(3.85, 0.55, 0),
            f(3.85, -0.55, 0),
            [-s, -0.4, 0],
            '#17181c',
          );
          hall.quad(
            'glow',
            f(3.1, -0.49, 0.01),
            f(3.1, 0.49, 0.01),
            f(3.8, 0.49, 0.01),
            f(3.8, -0.49, 0.01),
            [-s, -0.4, 0],
            '#5a4c8c',
          );
        }
    },
  };
};
function launch(g, w, h) {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#0a1a44');
  q.addColorStop(0.6, '#3d6fae');
  q.addColorStop(1, '#e2a46a');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const r = seeded(99);
  g.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) g.fillRect(r() * w, r() * h * 0.45, 2, 2);
  g.fillStyle = '#5d4a3c';
  g.fillRect(0, h - 44, w, 44);
  // smoke, flame, a plain white rocket with four boosters, the opened tower
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(255,${220 + r() * 35},${190 + r() * 60},.35)`;
    g.beginPath();
    g.arc(512 + (r() - 0.5) * 520, h - 40 - r() * 70, 20 + r() * 46, 0, 7);
    g.fill();
  }
  g.fillStyle = '#ffdf8a';
  line(
    g,
    [
      [478, 400],
      [546, 400],
      [512, 560],
    ],
    true,
  );
  g.fill();
  g.fillStyle = '#e9ecee';
  g.fillRect(496, 150, 32, 250);
  line(
    g,
    [
      [496, 150],
      [528, 150],
      [512, 70],
    ],
    true,
  );
  g.fill();
  g.fillStyle = '#c9ced2';
  for (const s of [-1, 1]) {
    line(
      g,
      [
        [512 + s * 16, 230],
        [512 + s * 44, 400],
        [512 + s * 14, 400],
      ],
      true,
    );
    g.fill();
  }
  g.fillStyle = '#e0702a';
  g.fillRect(496, 250, 32, 14);
  g.strokeStyle = '#39465a';
  g.lineWidth = 9;
  for (const s of [-1, 1]) {
    line(g, [
      [512 + s * 110, 532],
      [512 + s * 210, 260],
    ]);
    g.stroke();
    line(g, [
      [512 + s * 140, 532],
      [512 + s * 210, 260],
    ]);
    g.stroke();
  }
}

/* ================= Auezov Theatre: a warm foyer, gilt chandeliers, reliefs, the wedding mosaic ================= */
const auezov = () => {
  const vault = arch(4, 4.4, -4, 4.4, 6.5, 18, 0.9),
    zs = every(24, 3.2, -34.6),
    stoneC = '#d6c3a4';
  return {
    hw: 7.6,
    tc: 9.05,
    ch: 4,
    X: () => 4,
    back: 5.4,
    top: 4.1,
    backTop: 4.0,
    trackTop: 3.2,
    trackSide: 1.9,
    sideCrown: 5.4,
    exits: [-1],
    rise: 27,
    vault,
    vaultC: '#fff',
    vaultN: 1,
    lightEvery: 8,
    sideC: '#d3d2cd',
    letterC: '#a08a55',
    lettering: ['М.ӘУЕЗОВ ТЕАТРЫ', 'БЕКЕТІ'],
    nameY: 1.95,
    mapY: 0.75,
    nameZ: [-34, 0, 34],
    arcade: {
      zs,
      w: 1.8,
      shape: (u) => 2.3 + 0.9 * Math.sqrt(Math.max(0, 1 - u * u)),
      wall: 'wall',
      outer: 'wall',
      outerC: '#e0d2bd',
      trim: 'plain',
      trimC: '#c4ad8b',
      reveal: '#a8906f',
      frame: 0.2,
      us: 3.2,
      vs: 2.05,
      rows: 1,
      n: 10,
    },
    floorSize: [8, 4],
    edge: EDGE.now('#8b8683'),
    signZ: [-20, 28],
    signY: 3.3,
    trackTile: [2.4, 3.4],
    vest: { wall: '#cbb696', trim: '#564733', floor: '#b3a18c', step: '#8d7a64', riser: '#756654', tunnel: '#e2dccd' },
    materials: () => ({
      ...run(plainRoom('#cbb696', '#b3a18c')),
      // lit by the chandeliers only: a bright ring over each, brown dusk between them and above the cornice
      vault: washed(
        [
          [0, '#8f8370'],
          [0.3, '#a89c86'],
          [1, '#b3a894'],
        ],
        (g) => {
          pool(g, 0, 128, 235, 150, '255,248,230', 0.7);
          for (const x of [-64, 64]) pool(g, x, 128, 44, 122, '255,252,242', 0.75);
        },
      ),
      side: stone(null),
      wall: stone(
        tex(512, 256, (g, w, h) => {
          // even horizontal courses
          fill(g, stoneC, w, h);
          const r = seeded(111);
          mottle(g, w, h, 420, r, ['#a58c66', '#efe2c8'], 0.12, 14);
          g.fillStyle = 'rgba(90,68,40,.55)';
          for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3);
          g.fillStyle = 'rgba(255,245,220,.4)';
          for (let y = 3; y < h; y += 64) g.fillRect(0, y, w, 2);
        }),
      ),
      track: stone(
        tex(256, 256, (g, w, h) => {
          fill(g, '#d3d2ce', w, h);
          g.fillStyle = '#8b817b';
          g.fillRect(0, 128, w, 128);
          mottle(g, w, h, 200, seeded(112), ['#fff', '#5e5650'], 0.1, 14);
          g.fillStyle = '#5b5048';
          g.fillRect(0, 122, w, 8);
          g.strokeStyle = 'rgba(50,44,40,.4)';
          for (let x = 0; x < w; x += 64)
            (g.strokeRect(x, 130, 64, 63), g.strokeRect(x + 32, 193, 64, 63), g.strokeRect(x, 0, 64, 122));
        }),
      ),
      orn: stone(
        tex(128, 64, (g, w, h) => {
          fill(g, '#6b5942', w, h);
          g.strokeStyle = '#2f2417';
          g.lineWidth = 0.28;
          for (let x = 16; x < w; x += 32) (horn(g, x, 44, 11, 0), horn(g, x, 44, 11, 0, -1));
          g.fillStyle = '#8d7656';
          g.fillRect(0, 0, w, 7);
          g.fillStyle = '#3c2f20';
          g.fillRect(0, h - 6, w, 6);
        }),
      ),
      floor: floorMat(
        tex(512, 256, (g, w, h) => {
          fill(g, '#c0ae98', w, h);
          mottle(g, w, h, 700, seeded(113), ['#fff', '#7d6b55'], 0.14, 6);
          g.fillStyle = '#7d6d5a';
          g.fillRect(44, 0, 44, h);
          g.fillRect(w - 88, 0, 44, h);
          g.fillStyle = '#2e2518';
          g.fillRect(0, 0, 12, h);
          g.fillRect(w - 12, 0, 12, h);
          g.strokeStyle = 'rgba(80,64,46,.35)';
          for (let x = 0; x < w; x += 64)
            (line(g, [
              [x, 0],
              [x, h],
            ]),
              g.stroke());
          for (let y = 0; y < h; y += 64)
            (line(g, [
              [0, y],
              [w, y],
            ]),
              g.stroke());
        }),
        0.76,
        0.7,
      ),
      medal: stone(tex(512, 512, relief, false), { alphaTest: 0.4 }),
      inlay: decal(
        tex(
          512,
          512,
          (g, w) => {
            fill(g, '#c0ae98', w, w);
            g.strokeStyle = '#5b4c3a';
            g.lineWidth = 16;
            g.strokeRect(16, 16, w - 32, w - 32);
            g.lineWidth = 8;
            g.strokeRect(50, 50, w - 100, w - 100);
            g.lineWidth = 14;
            line(
              g,
              [
                [256, 60],
                [452, 256],
                [256, 452],
                [60, 256],
              ],
              true,
            );
            g.stroke();
            g.lineWidth = 0.2;
            horns(g, 256, 256, 58);
          },
          false,
        ),
      ),
      art: lit(tex(1024, 896, wedding, false)),
    }),
    cornice: auCornice,
    closed({ B }) {
      const p = arch(3.65, 3.1, -3.65, 3.1, 6.0, 20);
      gable(B, 'plain', -4, 4, (x) => Math.max(roofAt(vault, x), Math.abs(x) > 3.9 ? 4.4 : 0), 52, -1, {
        c: '#b9a48c',
        over: 0.4,
        n: 30,
      });
      gable(B, 'art', -3.65, 3.65, (x) => roofAt(p, x), 51.93, -1, {
        floor: () => 0.25,
        n: 30,
        uv: (x, y) => [0.5 - x / 7.3, (y - 0.25) / 5.8],
      });
      // the moulded arch and its two slim columns
      for (let i = 0; i + 1 < p.length; i++) {
        const k = 1.045;
        B.quad(
          'plain',
          [p[i][0], p[i][1], 51.8],
          [p[i + 1][0], p[i + 1][1], 51.8],
          [p[i + 1][0] * k, 3.1 + (p[i + 1][1] - 3.1) * 1.05, 51.8],
          [p[i][0] * k, 3.1 + (p[i][1] - 3.1) * 1.05, 51.8],
          [0, 0, -1],
          '#8f7a5c',
        );
      }
      for (const s of [-1, 1]) {
        B.cyl('plain', s * 3.76, 0.3, 51.78, 0.13, 2.6, '#c4ad8b', 10);
        B.box('plain', s * 3.76, 2.88, 51.75, 0.42, 0.26, 0.4, '#8f7a5c');
        B.box('plain', s * 3.76, 0, 51.75, 0.42, 0.3, 0.4, '#8f7a5c');
      }
      B.box('plain', 0, 5.95, 51.78, 0.5, 0.42, 0.2, '#8f7a5c');
      B.box('plain', 0, 0, 51.8, 7.2, 0.25, 0.3, '#a8906f');
    },
    decor({ B, hall }) {
      auCornice(hall, -52, 52);
      for (const s of [-1, 1]) {
        hall.box('plain', s * 3.96, 0, 0, 0.1, 0.35, 103.9, '#3a2f22');
        for (const z of [42.6, -36.9 - 1.0]) hall.box('wall', s * 3.92, 0, z, 0.24, 4.05, 0.62, '#e6d6ba');
        // the reliefs: two a side by the mosaic are seen on photos, the rest are placed by guess
        for (const z of [49.4, 45.3, -41.5, -46.5]) {
          panel(hall, 'medal', s * 3.9, 1, z, 2.05, 2.05, [-s, 0]);
          for (let i = 0; i < 20; i++) {
            const f = (j, r) => [
              s * (r > 1.02 ? 3.99 : 3.86),
              2.02 + Math.sin((j / 20) * 6.2832) * r,
              z + Math.cos((j / 20) * 6.2832) * r,
            ];
            hall.quad('plain', f(i, 0.98), f(i + 1, 0.98), f(i + 1, 1.1), f(i, 1.1), [-s, 0, 0], '#9a8765');
          }
        }
        for (const z of zs) hall.box('plain', s * 5.43, 3.35, z + 1.6, 0.06, 0.42, 0.42, '#b09a78');
        sweep(
          hall,
          'orn',
          [
            [s * 5.62, 3.62],
            [s * 5.55, 4.0],
          ],
          -52,
          52,
          { inside: [s * 9, 3], us: 0.8, vs: 0.4 },
        );
        sweep(
          B,
          'orn',
          [
            [s * 10.75, 3.2],
            [s * 10.85, 3.5],
          ],
          -52,
          52,
          { inside: [0, 2], us: 0.8, vs: 0.32 },
        );
      }
      for (const z of every(13, 8)) chandelier(hall, z);
      flat(B, 'inlay', 0, 46.8, 5, 5);
      sideLamps(hall, 7.9, 5.3, '#f6faff', 1.7, 1.85);
    },
  };
};
function auCornice(B, a, b) {
  for (const s of [-1, 1])
    sweep(
      B,
      'orn',
      [
        [s * 4.0, 4.02],
        [s * 3.86, 4.08],
        [s * 3.7, 4.32],
        [s * 3.66, 4.44],
        [s * 4.0, 4.46],
      ],
      a,
      b,
      { inside: [0, 3], us: 0.9, vs: 0.55 },
    );
}
function chandelier(B, z, y = 4.75) {
  /* hall-milosevic-2013.jpg: an open gilt ring with red stones, crowded with white egg-shaped lamps, more of them on a
     smaller ring above, and an openwork point below with white drops in it */
  const gold = '#dcb257',
    at = (a, r, h) => [Math.sin(a) * r, h, z + Math.cos(a) * r],
    egg = (a, r, h) => {
      const [x, , q] = at(a, r, h);
      B.lathe(
        'glow',
        x,
        q,
        [
          [0.03, h],
          [0.088, h + 0.1],
          [0.07, h + 0.2],
          [0, h + 0.28],
        ],
        6,
        '#fff',
      );
    },
    hoop = (r, h, t, w) =>
      B.lathe(
        'steel',
        0,
        z,
        [
          [r - w, h],
          [r + w, h],
          [r + w, h + t],
          [r - w, h + t],
          [r - w, h],
        ],
        16,
        gold,
        (i, j) => (r > 0.5 && (j === 1 || j === 2) && i % 4 === 0 ? '#b02a24' : gold),
      );
  hoop(0.74, y + 0.36, 0.13, 0.025);
  hoop(0.38, y + 0.74, 0.07, 0.02);
  hoop(0.36, y + 0.02, 0.03, 0.015);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * Math.PI * 2;
    egg(a, i % 2 ? 0.8 : 0.93, y + 0.46);
    if (i % 2 === 0) bar(B, 'steel', at(a, 0.72, y + 0.38), at(a, 0.93, y + 0.46), 0.03, gold);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      b = a + Math.PI / 8;
    egg(b, 0.42, y + 0.8);
    bar(B, 'steel', at(a, 0.74, y + 0.38), at(a, 0.36, y + 0.02), 0.024, gold);
    bar(B, 'steel', at(a, 0.36, y + 0.02), at(a, 0.02, y - 0.34), 0.024, gold);
    // crossing scrolls between the ribs
    bar(B, 'steel', at(a, 0.74, y + 0.38), at(b, 0.5, y + 0.15), 0.014, gold);
    bar(B, 'steel', at(b, 0.5, y + 0.15), at(a + Math.PI / 4, 0.74, y + 0.38), 0.014, gold);
    if (i % 2 === 0) {
      bar(B, 'steel', at(a, 0.38, y + 0.78), at(a, 0.05, y + 1.35), 0.018, gold);
      bar(B, 'steel', at(b, 0.5, y + 0.15), at(b, 0.3, y - 0.05), 0.075, '#f4efe2');
    }
  }
  B.lathe(
    'steel',
    0,
    z,
    [
      [0, y - 0.46],
      [0.05, y - 0.38],
      [0.03, y - 0.3],
    ],
    6,
    gold,
  );
  B.cyl('steel', 0, y - 0.3, z, 0.028, 1.95, gold, 5);
  B.cyl('steel', 0, y + 1.3, z, 0.06, 0.45, gold, 6);
}
function relief(g, w) {
  g.clearRect(0, 0, w, w);
  g.save();
  g.beginPath();
  g.arc(256, 256, 252, 0, 7);
  g.clip();
  const q = g.createRadialGradient(200, 170, 30, 256, 256, 270);
  q.addColorStop(0, '#a38f6b');
  q.addColorStop(1, '#75644a');
  g.fillStyle = q;
  g.fillRect(0, 0, w, w);
  const r = seeded(121),
    raise = (f) => {
      // lit from above: a dark copy below, a light one above
      for (const [d, c] of [
        [7, '#4d3f2a'],
        [-4, '#c9b58c'],
        [0, '#93805c'],
      ]) {
        g.save();
        g.translate(d * 0.4, d);
        g.fillStyle = g.strokeStyle = c;
        f();
        g.restore();
      }
    };
  raise(() => {
    // a yurt and its smoke ring
    g.beginPath();
    g.arc(256, 190, 100, Math.PI, 0);
    g.fill();
    g.fillRect(156, 190, 200, 60);
  });
  const at = Array.from({ length: 8 }, () => [r() * 40, 100 + r() * 60]);
  at.forEach(([o, h], i) =>
    raise(() => {
      const x = 70 + i * 54 + o * 0.4,
        y = 330 + (i % 2) * 70;
      g.beginPath();
      g.ellipse(x, y - h * 0.8, 17, 21, 0, 0, 7);
      g.fill();
      line(
        g,
        [
          [x - 24, y - h * 0.62],
          [x + 24, y - h * 0.62],
          [x + 42, y + 40],
          [x - 42, y + 40],
        ],
        true,
      );
      g.fill();
    }),
  );
  g.lineWidth = 0.3;
  for (let i = 0; i < 5; i++) raise(() => (horn(g, 100 + i * 78, 470, 22, 0), horn(g, 100 + i * 78, 470, 22, 0, -1)));
  g.restore();
}
/* A guest in Kazakh festive dress, without a face, standing at (x, y), o.h tall with the hat. An open coat (coat, edged
   with trim) over a long dress (dress, under: its front, ruffles: colour of its rows); arms: fold, down, offer, lute */
function guest(g, x, y, o) {
  const skin = '#c1926c',
    f = o.flare || 0.2;
  g.save();
  g.translate(x, y);
  g.scale(o.h, o.h);
  g.lineJoin = g.lineCap = 'round';
  const shape = (c, pts) => {
      g.fillStyle = c;
      line(g, pts, true);
      g.fill();
    },
    stroke = (c, w, pts) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      line(g, pts);
      g.stroke();
    };
  // the dress, wide at the hem
  g.fillStyle = o.dress;
  g.beginPath();
  g.moveTo(-0.08, -0.55);
  g.quadraticCurveTo(-0.11, -0.25, -f, 0);
  g.quadraticCurveTo(0, 0.03, f, 0);
  g.quadraticCurveTo(0.11, -0.25, 0.08, -0.55);
  g.fill();
  g.save();
  g.clip();
  if (o.ruffles)
    for (const [i, v] of [0.02, -0.07, -0.16, -0.25].entries()) {
      g.strokeStyle = o.ruffles;
      g.lineWidth = 0.014;
      g.beginPath();
      for (let k = -8; k <= 8; k++) g.arc(k * 0.045 + (i % 2) * 0.022, v - 0.02, 0.024, 0, Math.PI);
      g.stroke();
    }
  else
    stroke(o.trim, 0.025, [
      [-0.5, -0.035],
      [0.5, -0.035],
    ]);
  g.restore();
  shape(o.under || o.dress, [
    [-0.075, -0.8],
    [0.075, -0.8],
    [0.085, -0.52],
    [-0.085, -0.52],
  ]);
  // the coat: two fronts that part towards the hem
  for (const s of [-1, 1]) {
    shape(o.coat, [
      [s * 0.02, -0.815],
      [s * 0.115, -0.79],
      [s * 0.105, -0.56],
      [s * (f * 0.55 + 0.06), -0.2],
      [s * (f * 0.7 + 0.06), -0.1],
      [s * f * 0.5, -0.08],
      [s * 0.05, -0.52],
    ]);
    stroke(o.trim, 0.016, [
      [s * 0.022, -0.8],
      [s * 0.052, -0.52],
      [s * f * 0.5, -0.085],
      [s * (f * 0.7 + 0.052), -0.105],
    ]);
    g.strokeStyle = o.trim;
    g.lineWidth = 0.16;
    horn(g, s * (f * 0.5 + 0.055), -0.155, 0.032, 0, s);
  }
  // arms with cuffs and hands
  const arm = (pts) => {
      stroke(o.coat, 0.072, pts.slice(0, 3));
      stroke('rgba(30,20,10,.3)', 0.008, [
        [pts[0][0] * 0.78, pts[0][1] + 0.05],
        [pts[1][0] * 0.82, pts[1][1] - 0.03],
      ]);
      const [a, b] = [pts[1], pts[2]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      stroke(o.trim, 0.076, [b, [b[0] + ((a[0] - b[0]) / l) * 0.012, b[1] + ((a[1] - b[1]) / l) * 0.012]]);
      g.fillStyle = skin;
      g.beginPath();
      g.arc(b[0] + ((b[0] - a[0]) / l) * 0.05, b[1] + ((b[1] - a[1]) / l) * 0.05, 0.026, 0, 7);
      g.fill();
    },
    A = o.arms || 'fold';
  if (A === 'lute') {
    g.fillStyle = '#8a5426';
    g.beginPath();
    g.ellipse(-0.1, -0.44, 0.075, 0.1, 0.9, 0, 7);
    g.fill();
    stroke('#8a5426', 0.022, [
      [-0.05, -0.47],
      [0.3, -0.68],
    ]);
    g.fillStyle = '#3a2413';
    g.beginPath();
    g.arc(-0.09, -0.45, 0.018, 0, 7);
    g.fill();
    arm([
      [-0.115, -0.745],
      [-0.19, -0.58],
      [-0.12, -0.5],
    ]);
    arm([
      [0.115, -0.745],
      [0.2, -0.56],
      [0.2, -0.6],
    ]);
  } else if (A === 'offer') {
    arm([
      [-0.115, -0.745],
      [-0.17, -0.58],
      [-0.06, -0.53],
    ]);
    arm([
      [0.115, -0.745],
      [0.2, -0.62],
      [0.31, -0.66],
    ]);
  } else
    for (const s of [-1, 1])
      arm(
        A === 'down'
          ? [
              [s * 0.12, -0.745],
              [s * 0.165, -0.58],
              [s * 0.15, -0.45],
            ]
          : [
              [s * 0.115, -0.745],
              [s * 0.17, -0.59],
              [s * 0.07, -0.53],
            ],
      );
  // head
  const face = () => {
    shape(skin, [
      [-0.024, -0.84],
      [0.024, -0.84],
      [0.03, -0.79],
      [-0.03, -0.79],
    ]);
    g.fillStyle = skin;
    g.beginPath();
    g.ellipse(0, -0.865, 0.042, 0.054, 0, 0, 7);
    g.fill();
  };
  if (o.hat === 'scarf') {
    // a white kerchief round face and shoulders
    g.fillStyle = o.hatC;
    blob(g, [
      [-0.03, -0.98],
      [0.03, -0.98],
      [0.08, -0.93],
      [0.075, -0.82],
      [0.13, -0.74],
      [0.06, -0.68],
      [-0.06, -0.68],
      [-0.13, -0.74],
      [-0.075, -0.82],
      [-0.08, -0.93],
    ]);
    face();
  } else if (o.hat === 'fur') {
    if (o.ruffles)
      for (const s of [-1, 1])
        stroke('#2a1d15', 0.02, [
          [s * 0.045, -0.87],
          [s * 0.07, -0.62],
        ]);
    face();
    g.fillStyle = o.hatC;
    g.beginPath();
    g.ellipse(0, -0.915, 0.052, 0.07, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = '#4a3323';
    g.beginPath();
    g.ellipse(0, -0.912, 0.066, 0.024, 0, 0, 7);
    g.fill();
  } else if (o.hat === 'kalpak') {
    face();
    shape(o.hatC, [
      [-0.056, -0.9],
      [0.056, -0.9],
      [0.036, -1.0],
      [0.0, -1.04],
      [-0.036, -1.0],
    ]);
    shape(o.trim, [
      [-0.066, -0.895],
      [0.066, -0.895],
      [0.058, -0.925],
      [0.012, -0.912],
      [-0.012, -0.912],
      [-0.058, -0.925],
    ]);
  } else {
    // the tall pointed headdress, a kerchief behind it; the bride's is the tallest and hung with silver
    const bride = o.hat === 'bride',
      tip = bride ? -1.21 : -1.08;
    g.fillStyle = bride ? '#fbfaf6' : 'rgba(240,238,230,.85)';
    blob(g, [
      [0, tip + 0.06],
      [0.07, -0.93],
      [0.085, -0.8],
      [0.12, -0.66],
      [-0.12, -0.66],
      [-0.085, -0.8],
      [-0.07, -0.93],
    ]);
    face();
    shape(o.hatC, [
      [-0.054, -0.9],
      [0.054, -0.9],
      [0.03, tip + 0.09],
      [0, tip],
      [-0.03, tip + 0.09],
    ]);
    stroke(o.trim, 0.02, [
      [-0.05, -0.905],
      [0.05, -0.905],
    ]);
    if (bride) {
      stroke('#3f9a98', 0.016, [
        [-0.045, -0.945],
        [0.045, -0.945],
      ]);
      stroke('#c9973e', 0.014, [
        [-0.037, -1.0],
        [0.037, -1.0],
      ]);
      stroke('#c9973e', 0.012, [
        [-0.028, -1.06],
        [0.028, -1.06],
      ]);
      for (const s of [-1, 1])
        stroke('#c9d3d6', 0.014, [
          [s * 0.05, -0.9],
          [s * 0.052, -0.76],
        ]);
      g.fillStyle = '#c9973e';
      for (const [q, v] of [
        [0, -0.74],
        [-0.03, -0.77],
        [0.03, -0.77],
        [0, -0.69],
      ]) {
        g.beginPath();
        g.arc(q, v, 0.013, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = '#f7f5ee';
    g.beginPath();
    g.ellipse(0.012, tip - 0.01, 0.014, 0.035, 0.3, 0, 7);
    g.fill();
  }
  g.restore();
}
function wedding(g, w, h) {
  // our own simplified scene: a couple on the steps under the crown of a yurt, guests and musicians on either side
  fill(g, '#c9a25a', w, h);
  const r = seeded(131);
  for (let i = 0; i < 24; i++) {
    const a = Math.PI + (i / 23) * Math.PI;
    g.fillStyle = i % 2 ? '#e4d3a0' : '#b0853f';
    line(
      g,
      [
        [512 + Math.cos(a) * 70, 110 + Math.sin(a) * -20],
        [512 + Math.cos(a) * 520, 120 - Math.sin(a) * 330],
        [512 + Math.cos(a + 0.07) * 520, 120 - Math.sin(a + 0.07) * 330],
      ],
      true,
    );
    g.fill();
  }
  g.fillStyle = '#dfe6e2';
  g.beginPath();
  g.ellipse(512, 78, 150, 44, 0, 0, 7);
  g.fill();
  g.strokeStyle = '#7a4c2a';
  g.lineWidth = 10;
  g.stroke();
  // curtains
  for (const s of [-1, 1]) {
    g.fillStyle = '#7a2a28';
    line(
      g,
      [
        [512 + s * 512, 0],
        [512 + s * 300, 60],
        [512 + s * 360, 260],
        [512 + s * 450, 430],
        [512 + s * 512, 470],
      ],
      true,
    );
    g.fill();
    g.fillStyle = '#27437a';
    g.fillRect(s < 0 ? 0 : w - 120, 470, 120, 330);
    g.fillStyle = '#c9a25a';
    for (let i = 0; i < 5; i++) {
      const x = s < 0 ? 60 : w - 60,
        y = 510 + i * 62;
      line(
        g,
        [
          [x, y - 24],
          [x + 34, y],
          [x, y + 24],
          [x - 34, y],
        ],
        true,
      );
      g.fill();
    }
  }
  // patterned steps
  for (let i = 0; i < 9; i++) {
    const y = 560 + i * 38,
      a = 130 + i * 20;
    g.fillStyle = i % 2 ? '#cfc9ba' : '#e6e1d4';
    g.fillRect(512 - a, y, a * 2, 38);
    g.fillStyle = i % 2 ? '#b0a58f' : '#a05a48';
    for (let x = -a + 8; x < a - 10; x += 26) g.fillRect(512 + x, y + 12, 13, 13);
  }
  // low walls behind which the attendants stand
  for (const s of [-1, 1]) {
    g.fillStyle = '#8fa0ae';
    g.fillRect(s < 0 ? 130 : 690, 440, 204, 120);
    g.fillStyle = '#c3ccd2';
    g.fillRect(s < 0 ? 124 : 684, 430, 216, 16);
  }
  const back = { h: 330, arms: 'fold' };
  guest(g, 190, 640, { ...back, coat: '#b23a4c', trim: '#e8c56a', dress: '#e4e2dc', hat: 'tall', hatC: '#2f7a78' });
  guest(g, 282, 640, { ...back, coat: '#3f6f9c', trim: '#dfe6ea', dress: '#cfd8de', hat: 'tall', hatC: '#7a2a28' });
  guest(g, 752, 640, { ...back, coat: '#23807c', trim: '#e8c56a', dress: '#27437a', hat: 'fur', hatC: '#b03a30' });
  guest(g, 842, 640, { ...back, coat: '#4a5f94', trim: '#e4e2dc', dress: '#8d5a86', hat: 'fur', hatC: '#27437a' });
  for (const s of [-1, 1]) {
    g.fillStyle = '#9fb0bc';
    g.fillRect(s < 0 ? 130 : 690, 500, 204, 62);
    g.fillStyle = '#d5dce0';
    g.fillRect(s < 0 ? 124 : 684, 488, 216, 14);
  }
  // the couple. Her veil falls from the tip of the headdress and is spread over the steps
  g.fillStyle = '#f3f1ec';
  blob(g, [
    [470, 150],
    [490, 190],
    [500, 330],
    [500, 585],
    [420, 596],
    [300, 588],
    [262, 560],
    [330, 470],
    [400, 370],
    [440, 250],
  ]);
  g.strokeStyle = '#b9c2c6';
  g.lineWidth = 4;
  for (const [a, b, c] of [
    [300, 575, 420],
    [345, 585, 436],
    [395, 590, 450],
    [440, 590, 466],
  ]) {
    g.beginPath();
    g.moveTo(470, 210);
    g.quadraticCurveTo(c, 420, a, b);
    g.stroke();
  }
  guest(g, 598, 578, {
    h: 372,
    arms: 'down',
    coat: '#f2efe6',
    trim: '#3f9a98',
    dress: '#b9652a',
    under: '#c9973e',
    hat: 'kalpak',
    hatC: '#f7f4ec',
    flare: 0.17,
  });
  guest(g, 492, 582, {
    h: 368,
    arms: 'fold',
    coat: '#4fa3a2',
    trim: '#f3f1ec',
    dress: '#fbfaf6',
    under: '#f3efe2',
    hat: 'bride',
    hatC: '#fbfaf6',
    flare: 0.3,
    ruffles: '#c5cdd0',
  });
  // guests on the left, musicians on the right
  guest(g, 120, 818, { h: 330, coat: '#8a2530', trim: '#e8c56a', dress: '#c3483e', hat: 'fur', hatC: '#5a1f28' });
  guest(g, 222, 842, {
    h: 350,
    coat: '#e0b62f',
    trim: '#3a3222',
    dress: '#f1eee5',
    hat: 'tall',
    hatC: '#d9e2e2',
    ruffles: '#bfc6c4',
    flare: 0.26,
  });
  guest(g, 338, 858, {
    h: 350,
    arms: 'offer',
    coat: '#24407c',
    trim: '#c9a25a',
    dress: '#4fb0b2',
    hat: 'scarf',
    hatC: '#f3f1ec',
    ruffles: '#2f8f93',
    flare: 0.27,
  });
  guest(g, 436, 868, {
    h: 200,
    coat: '#cf3f45',
    trim: '#f3e8d8',
    dress: '#ea8fa0',
    hat: 'fur',
    hatC: '#d9822f',
    ruffles: '#c65c74',
    flare: 0.32,
  });
  guest(g, 700, 862, {
    h: 270,
    arms: 'lute',
    coat: '#4b3a31',
    trim: '#c9a25a',
    dress: '#6b4a34',
    hat: 'fur',
    hatC: '#2f7a4c',
    flare: 0.3,
  });
  guest(g, 806, 856, {
    h: 340,
    coat: '#b52b30',
    trim: '#e8c56a',
    dress: '#dfe6e8',
    hat: 'tall',
    hatC: '#9c2a30',
    ruffles: '#a9b7bd',
    flare: 0.25,
  });
  guest(g, 906, 836, {
    h: 350,
    arms: 'lute',
    coat: '#e08a2c',
    trim: '#7a2a28',
    dress: '#d9b04a',
    hat: 'scarf',
    hatC: '#f3f1ec',
    flare: 0.19,
  });
  for (let y = 0; y < h; y += 8)
    for (let x = 0; x < w; x += 8) {
      const v = r();
      g.fillStyle = v < 0.5 ? `rgba(30,15,0,${v * 0.36})` : `rgba(255,250,230,${(v - 0.5) * 0.36})`;
      g.fillRect(x, y, 7, 7);
    }
}

export const LOOKS = {
  'Raiymbek batyr': raiymbek,
  'Zhibek Zholy': zhibek,
  Almaly: almaly,
  Abay: abay,
  Baikonur: baikonur,
  'Auezov Theatre': auezov,
};
