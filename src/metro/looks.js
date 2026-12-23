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
/* a robed figure without a face */
function robed(g, x, y, h, c, trim, hat, o = {}) {
  const w = h * (o.w || 0.2);
  g.fillStyle = c;
  line(
    g,
    [
      [x - w * 0.55, y - h * 0.8],
      [x + w * 0.55, y - h * 0.8],
      [x + w * 0.8, y - h * 0.35],
      [x + w * (o.flare || 1.1), y],
      [x - w * (o.flare || 1.1), y],
      [x - w * 0.8, y - h * 0.35],
    ],
    true,
  );
  g.fill();
  g.strokeStyle = g.fillStyle = trim;
  g.lineWidth = Math.max(1, h * 0.018);
  line(g, [
    [x, y - h * 0.8],
    [x, y],
  ]);
  g.stroke();
  g.fillRect(x - w * 0.7, y - h * 0.48, w * 1.4, h * 0.035);
  g.fillStyle = o.skin || '#b98a63';
  g.beginPath();
  g.ellipse(x, y - h * 0.87, h * 0.05, h * 0.065, 0, 0, 7);
  g.fill();
  g.fillStyle = hat;
  if (o.tall)
    line(
      g,
      [
        [x - h * 0.06, y - h * 0.9],
        [x + h * 0.06, y - h * 0.9],
        [x, y - h * 1.18],
      ],
      true,
    );
  else {
    g.beginPath();
    g.ellipse(x, y - h * 0.925, h * 0.065, h * 0.04, 0, 0, 7);
  }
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
    vaultC: '#e6e5e1',
    glow: (u) => 0.62 + 0.38 * Math.sin(Math.PI * u) ** 1.5,
    exits: [-1, 1],
    rise: 0,
    letterC: '#4a3b25',
    lettering: ['РАЙЫМБЕК БАТЫР', ''],
    nameZ: [-26.1, 26.1],
    nameY: 0.9,
    signZ: [-30, 13],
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
      vault: lit(null),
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
        0.86,
        0.6,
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
      // the end of the hall: a round arch over the stair, track mouths on either side
      const open = (x) => {
        const a = Math.abs(x);
        if (a < 3.25) return 3.1 + 2.0 * Math.sqrt(1 - (a / 3.25) ** 2);
        return Math.abs(a - tc) < 1.85 ? 0.9 + 1.75 * Math.sqrt(Math.max(0, 1 - ((a - tc) / 1.95) ** 2)) : 0;
      };
      gable(B, 'plain', -tw, tw, (x) => Math.min(3.05, roofAt(vault, x)), za, -1, {
        floor: (x) => (Math.abs(x) < 3.25 ? 3.05 : Math.max(Math.abs(x) > hw ? -1.1 : 0, open(x))),
        cuts: [-tc - 1.85, -tc + 1.85, tc - 1.85, tc + 1.85, -3.25, 3.25, -hw, hw],
        c: '#c2a675',
        n: 40,
      });
      gable(B, 'lattice', -tw, tw, (x) => roofAt(vault, x), za - 0.01, -1, {
        floor: (x) => (Math.abs(x) < 3.25 ? open(x) : 3.05),
        cuts: [-3.25, 3.25],
        s: 0.75,
        n: 40,
      });
      for (const s of [-1, 1]) {
        B.box('plain', s * (3.25 + (tw - 3.25) / 2), 3.0, za - 0.12, tw - 3.25, 0.32, 0.26, '#c9b98f');
        B.quad(
          'rib',
          [s * 4.0, 3.32, za - 0.03],
          [s * 4.75, 3.32, za - 0.03],
          [s * 4.75, 5.1, za - 0.03],
          [s * 4.0, 5.55, za - 0.03],
          [0, 0, -1],
          '#fff',
          [0, 0, 1, 0, 1, 1, 0, 1],
        );
        // stair cheeks and the railings at the mouths
        B.quad(
          'vwall',
          [s * sw, 0, za],
          [s * sw, 0, zb],
          [s * sw, up + 2.6, zb],
          [s * sw, up + 2.6, za],
          [-s, 0, 0],
          '#fff',
          [0, 0, 4, 0, 4, 3.3, 0, 3.3],
        );
        for (const y of [0.35, 0.7, 1.05]) B.box('steel', s * 4.1, y, za - 0.9, 1.5, 0.045, 0.045, '#d5d9dc');
        for (const x of [3.4, 4.1, 4.8]) B.box('steel', s * x, 0, za - 0.9, 0.05, 1.08, 0.05, '#d5d9dc');
        B.box('plain', s * 3.6, 0.1, za - 0.35, 0.24, 0.62, 0.24, '#c0261d');
      }
      // the arch runs back over the stair
      const a = [];
      for (let i = 0; i <= 12; i++) {
        const x = 3.25 * Math.cos((Math.PI * i) / 12);
        a.push([x, open(x * 0.9999)]);
      }
      sweep(B, 'vault', [[3.25, 3.05], ...a, [-3.25, 3.05]], za, za + 1.6, { inside: [0, 0], c: '#e6e5e1' });
      B.quad(
        'plain',
        [-sw, 5.1, za + 1.6],
        [sw, 5.1, za + 1.6],
        [sw, up + 2.6, zb],
        [-sw, up + 2.6, zb],
        [0, -1, 0],
        '#d8d6cf',
      );
      gable(B, 'plain', -3.25, 3.25, (x) => open(x), za + 1.6, -1, { floor: () => 5.1, c: '#c2a675' });
      for (let i = 1; i < 4; i++)
        B.box(
          'glow',
          0,
          5.1 + ((up + 2.6 - 5.1) * i) / 4 - 0.06,
          za + 1.6 + ((zb - za - 1.6) * i) / 4,
          1.6,
          0.04,
          0.25,
          '#fff8ea',
        );
      if (e > 0) panel(B, 'cats', 0, 5.12, za - 0.06, 3.3, 1.12, [0, -1]);
      else {
        // the rider: north end (estimated which end, docs/research/metro-raiymbek-batyr.md)
        gable(B, 'art', -3.6, 3.6, (x) => roofAt(vault, x) - 0.12, za - 0.05, -1, {
          floor: (x) => Math.max(open(x) + 0.05, 3.1),
          n: 30,
          uv: (x, y) => [0.5 - x / 7.2, (y - 3.05) / 3.2],
        });
      }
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
      const full = (d) => [[tw - d, -0.2], ...inner(d), [-tw + d, -0.2]],
        base = full(0);
      for (const z of ribs)
        for (const [w, d, m] of [
          [0.62, 0.14, 'plain'],
          [0.4, 0.3, 'rib'],
        ]) {
          const p = full(d);
          sweep(hall, m, p, z - w, z + w, {
            inside: [0, 1],
            c: m === 'rib' ? '#fff' : TAN_,
            us: w * 2,
            vs: w * 4,
            v0: 0,
            tint: () => 1,
          });
          for (const s of [-1, 1])
            for (let i = 0; i + 1 < p.length; i++)
              hall.quad(
                'plain',
                [...base[i], z + s * w],
                [...base[i + 1], z + s * w],
                [...p[i + 1], z + s * w],
                [...p[i], z + s * w],
                [0, 0, s],
                '#98804f',
              );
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
      // glowing panels at the crown, one in each bay
      const c = inner(0.05).filter(([x]) => Math.abs(x) < 2.7);
      for (let i = 0; i + 1 < ribs.length; i++)
        sweep(hall, 'glow', c, ribs[i] + 2.1, ribs[i + 1] - 2.1, { inside: [0, 0], c: '#fbfdff' });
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
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#9db6b0');
  q.addColorStop(0.7, '#86a3a2');
  q.addColorStop(1, '#5d8593');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  const r = seeded(21);
  g.fillStyle = '#7f93a0';
  line(
    g,
    [
      [0, 350],
      [140, 270],
      [260, 330],
      [420, 230],
      [560, 320],
      [760, 220],
      [900, 300],
      [1024, 250],
      [1024, 512],
      [0, 512],
    ],
    true,
  );
  g.fill();
  g.fillStyle = '#8d8a5c';
  g.fillRect(0, 400, w, 112);
  // horse
  g.fillStyle = '#6f6257';
  g.beginPath();
  g.ellipse(520, 330, 120, 56, -0.08, 0, 7);
  g.fill();
  for (const p of [
    [
      [610, 310],
      [690, 190],
      [735, 170],
      [770, 225],
      [745, 240],
      [715, 230],
      [650, 350],
    ],
    [
      [430, 350],
      [400, 440],
      [420, 480],
      [440, 440],
      [470, 370],
    ],
    [
      [480, 370],
      [500, 480],
      [520, 480],
      [520, 370],
    ],
    [
      [590, 360],
      [660, 410],
      [640, 460],
      [660, 465],
      [690, 400],
      [630, 340],
    ],
    [
      [560, 370],
      [580, 480],
      [600, 480],
      [600, 360],
    ],
    [
      [410, 310],
      [350, 350],
      [340, 430],
      [375, 360],
      [420, 340],
    ],
  ]) {
    line(g, p, true);
    g.fill();
  }
  g.fillStyle = '#3f362f';
  line(
    g,
    [
      [640, 290],
      [690, 180],
      [715, 165],
      [670, 290],
    ],
    true,
  );
  g.fill();
  // the warrior, a plain figure
  g.fillStyle = '#93402f';
  line(
    g,
    [
      [490, 150],
      [550, 150],
      [570, 300],
      [430, 350],
      [380, 330],
      [450, 230],
    ],
    true,
  );
  g.fill();
  g.fillStyle = '#b08d55';
  g.fillRect(494, 170, 52, 90);
  g.fillStyle = '#a77a58';
  g.beginPath();
  g.arc(522, 126, 20, 0, 7);
  g.fill();
  g.fillStyle = '#8f9aa0';
  line(
    g,
    [
      [498, 122],
      [546, 122],
      [522, 70],
    ],
    true,
  );
  g.fill();
  g.strokeStyle = '#4a3b2a';
  g.lineWidth = 7;
  line(g, [
    [600, 60],
    [545, 300],
  ]);
  g.stroke();
  // small stones
  for (let y = 0; y < h; y += 8)
    for (let x = 0; x < w; x += 8) {
      const v = r();
      g.fillStyle = v < 0.5 ? `rgba(0,0,0,${v * 0.22})` : `rgba(255,255,255,${(v - 0.5) * 0.22})`;
      g.fillRect(x, y, 7, 7);
    }
  g.strokeStyle = '#a88f62';
  g.lineWidth = 24;
  g.strokeRect(0, 0, w, h);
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
    vaultC: '#eef8fa',
    vaultN: 52,
    glow: (u, z) => (0.7 + 0.3 * Math.abs(2 * u - 1)) * (0.88 + 0.12 * Math.cos((z * Math.PI * 2) / 4)),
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
      vault: lit(null),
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
      marble: stone(marble('#6f6348', ['#3a301c', '#a8956b', '#221c10'])),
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
      gable(B, 'art', -4.85, 4.85, top, 52, -1, { n: 24, c: '#fff', uv: (x, y) => [0.5 - x / 9.7, y / 6.1] });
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
    vaultC: '#eef3fb',
    vaultN: 52,
    glow: (u, z) => 0.7 + 0.3 * Math.abs(2 * u - 1) ** 1.4 * (0.88 + 0.12 * Math.cos((z * Math.PI * 2) / 3)),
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
      trimC: '#d6b996',
      reveal: '#b89a78',
      frame: 0.42,
      us: 3,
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
      vault: lit(null),
      side: stone(null),
      wall: stone(
        tex(512, 640, (g, w, h) => {
          fill(g, '#d6caab', w, h);
          mosaic(g, w, h, 5, 25);
          g.strokeStyle = '#8f7748';
          // large diamonds in double lines, four pairs of horns in each
          const cw = 256,
            chh = 320;
          for (const [o, l] of [
            [0, 7],
            [15, 4],
          ]) {
            g.lineWidth = l;
            for (let i = -1; i <= 2; i++)
              for (let j = -1; j <= 2; j++) {
                const x = i * cw,
                  y = j * chh;
                line(
                  g,
                  [
                    [x + cw / 2, y + o * 1.2],
                    [x + cw - o, y + chh / 2],
                    [x + cw / 2, y + chh - o * 1.2],
                    [x + o, y + chh / 2],
                  ],
                  true,
                );
                g.stroke();
              }
          }
          g.lineWidth = 0.2;
          for (let i = 0; i <= 2; i++)
            for (let j = 0; j <= 2; j++) {
              horns(g, (i + 0.5) * cw, (j + 0.5) * chh, 27);
              horns(g, i * cw, j * chh, 27);
            }
          g.fillStyle = '#33261a';
          g.fillRect(0, h - 76, w, 76);
          mottle(g, w, 0, 0, seeded(1), ['#000']);
          g.fillStyle = '#6d5a3e';
          const r = seeded(26);
          for (let i = 0; i < 160; i++) g.fillRect(r() * w, h - r() * 74, 2 + r() * 7, 2);
          g.fillStyle = '#9a9d9c';
          g.fillRect(0, 0, w, 26);
        }),
      ),
      marble: stone(marble('#5a4530', ['#241a10', '#8d6f4a', '#1b130b'])),
      track: stone(
        tex(256, 256, (g, w, h) => {
          fill(g, '#d2bc84', w, h);
          mosaic(g, w, h, 6, 27);
        }),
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
      gable(B, 'art', -4.6, 4.6, top, 52, -1, { n: 24, uv: (x, y) => [0.5 - x / 9.2, y / 6.05] });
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
    vaultC: '#f4eee3',
    glow: (u) => 0.78 + 0.22 * Math.sin(Math.PI * u),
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
    },
    floorSize: [7.6, 4.8],
    edge: EDGE.now('#9d9488'),
    signZ: [-26, 30],
    signY: 3.35,
    trackTile: [2.4, 1.8],
    vest: { wall: '#cdb184', trim: '#7a4e36', floor: '#b3a796', step: '#8f8475', riser: '#75685a', tunnel: '#e9e7e2' },
    materials: () => ({
      ...run(plainRoom('#cdb184', '#b3a796')),
      vault: lit(null),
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
      band: stone(
        tex(64, 64, (g) => {
          fill(g, '#eaf7fb', 64, 64);
          g.fillStyle = 'rgba(90,130,145,.4)';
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
        n: 30,
        c: '#f3fbff',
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
          for (const y of [2.29, 2.44]) hall.box('glow', s * 3.6, y, z + 2, 0.1, 0.03, 0.18, '#ffe2ae');
        }
      }
      for (const z of every(11, 9.3)) {
        // two long warm bars joined by square lights
        for (const q of [-0.32, 0.32]) hall.box('glow', 0, 5.32, z + q, 2.9, 0.09, 0.13, '#ffe1ad');
        for (const q of [-0.32, 0.32]) hall.box('plain', 0, 5.41, z + q, 3, 0.07, 0.2, '#c9b48f');
        for (const s of [-1, 1]) {
          hall.box('plain', s * 1.72, 5.32, z, 0.56, 0.12, 0.86, '#d9c7a4');
          hall.box('glow', s * 1.72, 5.29, z, 0.4, 0.03, 0.42, '#fff3d6');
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
    arcade: { zs, w: 2.9, shape: (u) => 1.4 + 1.42 * Math.sqrt(Math.max(0, 1 - u * u)) },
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
          z0: z - PW / 2,
          z1: z + PW / 2,
          top: 2.98,
          zs: [z],
          w: 2.9,
          shape: (u) => 1.4 + 1.42 * Math.sqrt(Math.max(0, 1 - u * u)),
          wall: 'blue',
          c: blue,
          trim: 'blue',
          trimC: '#123f95',
          reveal: '#1a4aa6',
          rows: 2,
          n: 14,
        });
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
    vaultC: '#e6e0d0',
    vaultN: 104,
    glow: (u, z) => 0.66 + 0.34 * (0.5 + 0.5 * Math.cos((z * Math.PI * 2) / 8)) * Math.sin(Math.PI * u) ** 0.4,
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
      vault: lit(null),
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
  const bud = (x, h, q) =>
    B.lathe(
      'glow',
      x,
      q,
      [
        [0.02, h],
        [0.06, h + 0.07],
        [0.045, h + 0.16],
        [0, h + 0.23],
      ],
      5,
      '#fff1cf',
    );
  for (const [n, r, h] of [
    [16, 0.86, y + 0.42],
    [8, 0.46, y + 0.82],
  ]) {
    B.lathe(
      'steel',
      0,
      z,
      [
        [r - 0.05, h - 0.12],
        [r + 0.03, h - 0.08],
        [r + 0.03, h],
        [r - 0.05, h],
      ],
      16,
      '#c79a3c',
      (i, j) => (j === 2 && i % 4 === 0 ? '#a8332a' : '#d2a546'),
    );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      bud(Math.cos(a) * r, h, z + Math.sin(a) * r);
      if (i % 2 === 0)
        bar(B, 'steel', [Math.cos(a) * r, h - 0.06, z + Math.sin(a) * r], [0, y + 1.25, z], 0.02, '#d2a546');
    }
  }
  B.lathe(
    'steel',
    0,
    z,
    [
      [0, y],
      [0.1, y + 0.12],
      [0.3, y + 0.3],
      [0.8, y + 0.36],
    ],
    12,
    '#b98f3a',
  );
  B.cyl('steel', 0, y + 0.3, z, 0.05, 1.45, '#c79a3c', 6);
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
  // the couple: she in white with a tall headdress and a long veil
  g.fillStyle = '#eceae4';
  line(
    g,
    [
      [470, 190],
      [360, 330],
      [250, 520],
      [330, 570],
      [500, 560],
      [500, 230],
    ],
    true,
  );
  g.fill();
  robed(g, 490, 575, 360, '#f1efe9', '#5fa9a8', '#e8ded0', { tall: true, flare: 1.35 });
  robed(g, 592, 575, 340, '#c4702c', '#f0e6cf', '#e9e4d8', { flare: 1.1 });
  g.fillStyle = '#5fa9a8';
  g.fillRect(610, 330, 26, 220);
  // attendants, guests on the left, musicians on the right
  for (const [x, y, s, c, t, hat, tall] of [
    [215, 520, 250, '#6a8fb0', '#e4e2dc', '#7a2a28', 1],
    [285, 505, 230, '#8d5a86', '#e4e2dc', '#c9a25a', 1],
    [760, 505, 245, '#2f7a78', '#e8c56a', '#3a2c20', 0],
    [845, 520, 240, '#4a5f94', '#e4e2dc', '#7a2a28', 0],
    [140, 800, 300, '#d8b43a', '#7a2a28', '#f0ebe0', 1],
    [240, 815, 320, '#27437a', '#e4e2dc', '#efe9dc', 0],
    [345, 830, 280, '#5fa9a8', '#f0e6cf', '#d9d2c2', 1],
    [420, 850, 170, '#d9708a', '#f3e8d8', '#7a2a28', 0],
    [715, 835, 250, '#5a4636', '#c9a25a', '#2d2018', 0],
    [800, 825, 300, '#b03a30', '#e8c56a', '#efe9dc', 1],
    [900, 810, 300, '#c4702c', '#27437a', '#3a2c20', 0],
  ])
    robed(g, x, y, s, c, t, hat, { tall, flare: 1.4, w: 0.22 });
  // two-stringed lutes
  g.strokeStyle = g.fillStyle = '#7d4a22';
  g.lineWidth = 7;
  for (const [x, y] of [
    [700, 730],
    [905, 660],
  ]) {
    g.beginPath();
    g.ellipse(x, y, 20, 30, 0.6, 0, 7);
    g.fill();
    line(g, [
      [x, y],
      [x + 70, y - 90],
    ]);
    g.stroke();
  }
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
