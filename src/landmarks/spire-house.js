/* The house with the spire, former Kazpotrebsoyuz building, Tole Bi 55, north-east corner of Panfilov and Tole Bi.
   Measured on reference/spire-house/corner-2024-blume.jpg against the OpenStreetMap outline; details from the same
   photo and panfilov-promenade-2024-blume.jpg. See docs/sights/spire-house.md. Estimated: every height (the wings half a metre above
   the dossier's 12 m, which the photo fits better), the place and
   size of the yard archway, the east and yard fronts, the number of bays along Tole Bi, all of the night lighting. */
const YELLOW = '#f4cf8b',
  WHITE = '#f1ece6',
  WHITE2 = '#ddd6cf',
  GREEN = '#3a7862',
  GREEN2 = '#2f6852',
  GREEN3 = '#468a70',
  GRANITE = '#928a82',
  GRANITE2 = '#a39b92',
  ROOF = '#6b7276',
  IRON = '#23292b',
  CLAD = '#47282a';
const YAW = 0.0577, // the Tole Bi front
  T8 = Math.PI / 4,
  TX = 168.985,
  TZ = 62.009, // axis of the tower, 7 m in from both street lines
  Y0 = 1.2, // top of the plinth
  Y1 = 4.95,
  Y2 = 8.35,
  Y3 = 11.05, // under the white moulding
  EAVE = 12.5,
  PF = 0.85; // the platform at the door
/* the outline, in metres of the map */
const C = [162.4, 69.4],
  NW = [158.3, 18.3],
  SE = [269.8, 63.2],
  NE = [265, 3.6];
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
  along = (a, b, s) => lerp(a, b, s / dist(a, b));
const PW = along(C, NW, 8), // the wings stop 8 m short of the corner
  PS = along(C, SE, 8),
  IN = [PW[0] + PS[0] - C[0], PW[1] + PS[1] - C[1]];
/* the yard side, each pair left to right as seen from the yard */
const YARD = [
  [[174.3, 14.9], NW],
  [
    [177.2, 50.9],
    [174.3, 14.9],
  ],
  [
    [195.8, 49.5],
    [177.2, 50.9],
  ],
  [
    [192.8, 11.7],
    [195.8, 49.5],
  ],
  [
    [211.6, 10.2],
    [192.8, 11.7],
  ],
  [
    [214.6, 48],
    [211.6, 10.2],
  ],
  [
    [249.8, 45.3],
    [214.6, 48],
  ],
  [
    [246.6, 5.1],
    [249.8, 45.3],
  ],
  [NE, [246.6, 5.1]],
];
const END = 9.8, // an end block: corner pier, two windows, a plain yellow strip
  GATE = { bay: 10, w: 3, spring: 4.4, top: 6.3 };
const southLen = dist(PS, SE),
  southBay = (southLen - END * 2) / 22,
  gateS = END + (GATE.bay + 0.5) * southBay,
  gateOut = along(PS, SE, gateS),
  gateIn = [gateOut[0] - Math.sin(YAW) * 18.45, gateOut[1] - Math.cos(YAW) * 18.45];

/* ---------- painted walls ---------- */
/* a pointed arch: x is the middle, y the foot, w wide, up to the springing s and the tip t (canvas y runs down) */
function ogive(g, x, y, w, s, t) {
  g.beginPath();
  g.moveTo(x - w / 2, y);
  g.lineTo(x - w / 2, s);
  g.quadraticCurveTo(x - w / 2, s + (t - s) * 0.68, x, t);
  g.quadraticCurveTo(x + w / 2, s + (t - s) * 0.68, x + w / 2, s);
  g.lineTo(x + w / 2, y);
  g.closePath();
}
const dice = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/* a window: glass, white frame, one upright and one crossbar; pointed when tip is given. Lit on layer e by chance */
function win(g, e, x, y0, y1, w, seed, p, tip) {
  const shape = (c) =>
      tip === undefined ? (c.beginPath(), c.rect(x - w / 2, y1, w, y0 - y1)) : ogive(c, x, y0, w, y1, tip),
    top = tip ?? y1;
  const q = g.createLinearGradient(0, top, 0, y0);
  q.addColorStop(0, '#59656d');
  q.addColorStop(0.35, '#39444b');
  q.addColorStop(1, '#4b5356');
  g.save();
  shape(g);
  g.fillStyle = q;
  g.fill();
  g.clip();
  if (dice(seed) < 0.5) {
    g.fillStyle = 'rgba(232,226,212,.5)';
    g.fillRect(x - w / 2, top, w * 0.22, y0 - top);
    g.fillRect(x + w * 0.28, top, w * 0.22, y0 - top);
  }
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.fillRect(x - w / 2, top, w, 4);
  g.fillRect(x - w / 2, top, 2.5, y0 - top);
  g.restore();
  const lit = dice(seed + 50) < p,
    bar = tip === undefined ? y1 + (y0 - y1) * 0.32 : y1;
  if (lit) {
    e.save();
    shape(e);
    e.clip();
    const l = e.createLinearGradient(0, top, 0, y0),
      c = ['255,196,112', '255,214,156', '255,180,96'][(dice(seed + 9) * 3) | 0];
    l.addColorStop(0, `rgba(${c},.95)`);
    l.addColorStop(1, `rgba(${c},.55)`);
    e.fillStyle = l;
    e.fillRect(x - w / 2, top, w, y0 - top);
    e.fillStyle = 'rgba(0,0,0,.7)';
    e.fillRect(x - 1, bar, 2, y0 - bar);
    e.fillRect(x - w / 2, bar - 1, w, 2.5);
    e.restore();
  }
  g.fillStyle = '#f4f1ec';
  g.fillRect(x - 1.2, bar, 2.4, y0 - bar);
  g.fillRect(x - w / 2, bar - 1.5, w, 3);
  g.strokeStyle = '#f4f1ec';
  g.lineWidth = 2.4;
  shape(g);
  g.stroke();
}
function plaster(g, W, H) {
  g.fillStyle = YELLOW;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = i % 2 ? 'rgba(90,60,20,.05)' : 'rgba(255,255,255,.07)';
    g.fillRect(dice(i) * W, dice(i + 0.5) * H, 1.4, 1.4);
  }
}
/* yellow panel with a raised rectangle */
function panel(g, x, y, w, h, k) {
  g.fillStyle = YELLOW;
  g.fillRect(x - w / 2, y, w, h);
  g.fillStyle = 'rgba(110,75,30,.4)';
  g.fillRect(x - w / 2, y, w, 2);
  const a = w * 0.58,
    b = h * 0.56;
  g.lineWidth = k;
  g.strokeStyle = 'rgba(110,75,30,.45)';
  g.strokeRect(x - a / 2 + 1, y + (h - b) / 2 + 1.4, a, b);
  g.strokeStyle = '#f7e9c8';
  g.strokeRect(x - a / 2, y + (h - b) / 2, a, b);
}
function sill(g, x, y, w) {
  g.fillStyle = '#fbf8f3';
  g.fillRect(x - w / 2, y, w, 4);
  g.fillStyle = 'rgba(70,50,30,.42)';
  g.fillRect(x - w / 2, y + 4, w, 3);
}
/* four window bays of the wings, from the plinth to the moulding: Y0 to Y3. The pilasters are real boxes on top */
function wings(g, e, W, H) {
  plaster(g, W, H);
  const v = (y) => H - ((y - Y0) / (Y3 - Y0)) * H,
    m = W / 4 / 3.65;
  for (let b = 0; b < 4; b++) {
    const x = (b + 0.5) * (W / 4),
      w = 1.3 * m,
      f = 1.9 * m;
    // the white surround runs up through all floors, with yellow showing at either side
    g.fillStyle = WHITE;
    g.fillRect(x - f / 2, 0, f, H);
    g.fillStyle = 'rgba(80,60,40,.28)';
    g.fillRect(x + f / 2, 0, 1.5, H);
    g.fillRect(x - f / 2 - 1.5, 0, 1.5, H);
    // ground floor: tall pointed window, yellow above it under a white hood
    g.fillStyle = YELLOW;
    g.fillRect(x - f / 2 + 4, v(4.75), f - 8, v(3.35) - v(4.75));
    ogive(g, x, v(1.2), f - 6, v(3.2), v(4.42));
    g.fillStyle = 'rgba(80,60,40,.4)';
    g.fill();
    ogive(g, x, v(1.2), f - 8, v(3.2), v(4.36));
    g.fillStyle = WHITE;
    g.fill();
    win(g, e, x, v(1.5), v(3.1), w, b + 1, 0.4, v(4.05));
    g.fillStyle = WHITE;
    g.fillRect(x - f / 2 - 3, v(5.02), f + 6, 6);
    g.fillStyle = 'rgba(80,60,40,.35)';
    g.fillRect(x - f / 2 - 3, v(5.02) + 6, f + 6, 2);
    win(g, e, x, v(5.3), v(7.15), w, b + 11, 0.45);
    sill(g, x, v(5.3) + 1, w + 12);
    panel(g, x, v(8.3), w + 3, v(7.4) - v(8.3), 2);
    win(g, e, x, v(8.75), v(10.65), w, b + 21, 0.4);
    sill(g, x, v(8.75) + 1, w + 12);
  }
}
/* everything of the tower that needs drawing, 40 px to the metre; where each piece lies in the picture: */
const U = 40,
  AT = {
    shaft: [2, 2, 2.2, 10.2], // x, y in px, width and height in m; three side by side with other windows lit
    door: [280, 2, 2.5, 3.5],
    side: [392, 2, 2.5, 3.5],
    tier: [280, 150, 1.5, 2.8],
    drum: [420, 150, 0.8, 1.5],
    scale: [280, 280, 4, 0.5], // two rows of small stalactites, tiled by whole quads
    plain: [300, 330, 3, 3],
  };
function tower(g, e, W, H) {
  plaster(g, W, H);
  const cell = ([x, y, w, h], draw, shift = 0) => {
    for (const c of [g, e]) {
      c.save();
      c.beginPath();
      c.rect(x + shift - 1.5, y - 1.5, w * U + 3, h * U + 3);
      c.clip();
    }
    draw(x + shift + (w * U) / 2, (m) => y + (h - m) * U, w * U);
    for (const c of [g, e]) c.restore();
  };
  // from the band over the ground floor (5 m) up to the big cornice (15.2 m)
  for (let k = 0; k < 3; k++)
    cell(
      AT.shaft,
      (x, v, w) => {
        g.fillStyle = WHITE;
        g.fillRect(x - w / 2 - 2, v(10.4), w + 4, 11 * U);
        win(g, e, x, v(0.15), v(2.1), 1.24 * U, k + 31, 0.5);
        panel(g, x, v(3.35), 1.46 * U, 0.98 * U, 2);
        sill(g, x, v(2.33), 1.5 * U);
        win(g, e, x, v(3.65), v(5.65), 1.24 * U, k + 41, 0.5);
        sill(g, x, v(3.64), 1.5 * U);
        panel(g, x, v(7.05), 1.46 * U, 0.92 * U, 2);
        // the fourth floor window stands in yellow
        g.fillStyle = YELLOW;
        g.fillRect(x - 0.73 * U, v(9.95), 1.46 * U, 1.7 * U);
        ogive(g, x, v(7.3), 1.46 * U, v(8.75), v(9.78));
        g.fillStyle = 'rgba(80,60,40,.35)';
        g.fill();
        ogive(g, x, v(7.3), 1.4 * U, v(8.75), v(9.74));
        g.fillStyle = WHITE;
        g.fill();
        win(g, e, x, v(7.4), v(8.75), 1.14 * U, k + 53, 0.6, v(9.55));
        sill(g, x, v(7.38), 1.5 * U);
      },
      k * 92,
    );
  // ground floor, from the platform up: white square frame, yellow inside, the arch in it
  const framed = (x, v, w) => {
    g.fillStyle = WHITE;
    g.fillRect(x - w, v(9), w * 2, 10 * U);
    g.fillStyle = 'rgba(80,60,40,.35)';
    g.fillRect(x - w / 2 + 0.3 * U, v(3.16), w - 0.6 * U, 2);
    g.fillStyle = YELLOW;
    g.fillRect(x - w / 2 + 0.32 * U, v(3.12), w - 0.64 * U, 1.7 * U);
  };
  cell(AT.door, (x, v, w) => {
    framed(x, v, w);
    ogive(g, x, v(-0.1), 1.86 * U, v(2.05), v(2.92));
    g.fillStyle = 'rgba(80,60,40,.4)';
    g.fill();
    ogive(g, x, v(-0.1), 1.8 * U, v(2.05), v(2.88));
    g.fillStyle = '#f7f4ef';
    g.fill();
    ogive(g, x, v(2.05), 1.4 * U, v(2.06), v(2.72));
    g.fillStyle = '#2b3338';
    g.fill();
    ogive(e, x, v(2.05), 1.4 * U, v(2.06), v(2.72));
    e.fillStyle = 'rgba(255,205,130,.9)';
    e.fill();
    for (const s of [-1, 1]) {
      g.fillStyle = '#262d31';
      g.fillRect(x + s * 0.34 * U - 0.23 * U, v(1.9), 0.46 * U, 1.15 * U);
      e.fillStyle = 'rgba(255,205,130,.7)';
      e.fillRect(x + s * 0.34 * U - 0.23 * U, v(1.9), 0.46 * U, 1.15 * U);
      g.strokeStyle = 'rgba(90,85,80,.5)';
      g.lineWidth = 1;
      g.strokeRect(x + s * 0.34 * U - 0.31 * U, v(1.98), 0.62 * U, 1.96 * U);
    }
  });
  cell(AT.side, (x, v, w) => {
    framed(x, v, w);
    ogive(g, x, v(-0.1), 1.6 * U, v(1.8), v(2.98));
    g.fillStyle = 'rgba(80,60,40,.45)';
    g.fill();
    ogive(g, x, v(-0.1), 1.52 * U, v(1.8), v(2.93));
    g.fillStyle = '#e4ddd6';
    g.fill();
    win(g, e, x, v(0.55), v(1.75), 0.96 * U, 63, 1, v(2.6));
  });
  cell(AT.tier, (x, v) => {
    ogive(g, x, v(0.7), 1.2 * U, v(1.75), v(2.55));
    g.fillStyle = WHITE;
    g.fill();
    win(g, e, x, v(0.75), v(1.72), 0.94 * U, 71, 1, v(2.4));
  });
  cell(AT.drum, (x, v) => {
    ogive(g, x, v(0.2), 0.36 * U, v(0.85), v(1.2));
    g.fillStyle = '#3a3a34';
    g.fill();
  });
  cell(AT.scale, (x, v, w) => {
    g.fillStyle = WHITE;
    g.fillRect(x - w / 2 - 2, v(0.6), w + 4, 30);
    for (let r = 0; r < 2; r++)
      for (let i = -1; i < 16; i++) {
        const a = x - w / 2 + (i + (r ? 0.5 : 0)) * 10,
          y = v(0.5) + 1 + r * 9;
        g.fillStyle = 'rgba(95,80,70,.62)';
        g.beginPath();
        g.moveTo(a + 1, y + 1);
        g.quadraticCurveTo(a + 1.5, y + 7, a + 5, y + 9);
        g.quadraticCurveTo(a + 8.5, y + 7, a + 9, y + 1);
        g.fill();
        g.fillStyle = '#fffdf9';
        g.fillRect(a + 3, y, 4, 5);
      }
  });
}
const uvOf = ([x, y, w, h], shift = 0, h0 = 0, h1 = h) => {
  const a = (x + shift) / 512,
    b = (x + shift + w * U) / 512,
    c = 1 - (y + (h - h0) * U) / 512,
    d = 1 - (y + (h - h1) * U) / 512;
  return [a, c, b, c, b, d, a, d];
};

/* ---------- the wings ---------- */
/* stand in front of the wall from a (left) to b (right): x runs along it, z out of it */
function face(B, a, b) {
  B.at(a[0], a[1], Math.atan2(a[1] - b[1], b[0] - a[0]));
  return dist(a, b);
}
const wallUv = (k, y0, y1) => {
  const a = (y0 - Y0) / (Y3 - Y0),
    b = (y1 - Y0) / (Y3 - Y0);
  return [k / 4, a, (k + 1) / 4, a, (k + 1) / 4, b, k / 4, b];
};
const YUV = [0, 0, 0.004, 0, 0.004, 1, 0, 1]; // a sliver of plain yellow between two bays
function flat(B, x0, x1, y0, y1, uv, z = 0, mat = 'spireWall') {
  B.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], '#fff', uv);
}
/* a moulding along the wall: profile of [out, height]; e0, e1 = 1 mitres that end round an outer corner */
function mould(B, l, prof, e0, e1, color, uv) {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [d, y, own] = prof[i],
      [q, w] = prof[i + 1];
    B.quad(
      'plain',
      [-e0 * d, y, d],
      [l + e1 * d, y, d],
      [l + e1 * q, w, q],
      [-e0 * q, w, q],
      [0, d - q, w - y + 0.01],
      own || color,
      uv,
    );
  }
}
function pilaster(B, x, w = 1.2, d = 0.2, sides = 'lr') {
  const v = (y0, y1, a, c) => {
    B.quad(
      'plain',
      [x - w / 2 - a, y0, d + a],
      [x + w / 2 + a, y0, d + a],
      [x + w / 2 + a, y1, d + a],
      [x - w / 2 - a, y1, d + a],
      [0, 0, 1],
      c,
    );
    for (const [s, n] of [
      ['l', -1],
      ['r', 1],
    ])
      if (sides.includes(s)) {
        const q = x + n * (w / 2 + a);
        B.quad('plain', [q, y0, 0], [q, y0, d + a], [q, y1, d + a], [q, y1, 0], [n, 0, 0], c);
      }
  };
  v(Y0, Y0 + 0.55, 0.06, WHITE);
  v(Y0 + 0.55, Y3, 0, WHITE);
  // the capital: two rows of small scallops between two fillets
  const z = d + 0.07;
  B.box('plain', x, 9.88, z / 2, w + 0.14, 0.1, z + 0.05, WHITE);
  B.box('plain', x, 9.98, z / 2, w + 0.1, 0.72, z, WHITE2);
  for (const y of [10, 10.34])
    B.quad(
      'spireTower',
      [x - w / 2 - 0.05, y, z + 0.02],
      [x + w / 2 + 0.05, y, z + 0.02],
      [x + w / 2 + 0.05, y + 0.34, z + 0.02],
      [x - w / 2 - 0.05, y + 0.34, z + 0.02],
      [0, 0, 1],
      '#fff',
      uvOf([AT.scale[0], AT.scale[1], w, 0.5]),
    );
  B.box('plain', x, 10.7, z / 2, w + 0.2, 0.14, z + 0.08, WHITE);
}
const conditioner = (B, x, y) => {
  B.box('plain', x, y, 0.42, 0.8, 0.56, 0.32, '#e3e1dc');
  B.quad(
    'plain',
    [x - 0.32, y + 0.07, 0.59],
    [x + 0.12, y + 0.07, 0.59],
    [x + 0.12, y + 0.49, 0.59],
    [x - 0.32, y + 0.49, 0.59],
    [0, 0, 1],
    '#6f7274',
  );
};
/* a street front: pier, two bays, plain strip, n even bays, and the same back again unless it ends plainly */
function street(B, a, b, n, { left, right, seed, e0, e1, gate }) {
  const l = face(B, a, b),
    s0 = left ? END : 0.65,
    s1 = right ? END : 0.65,
    bay = (l - s0 - s1) / n;
  const strip = (x0, x1) => flat(B, x0, x1, Y0, Y3, YUV);
  const window = (x, w, k) => {
    [
      [Y0, Y1],
      [Y1, Y2],
      [Y2, Y3],
    ].forEach(([y0, y1], f) => {
      const r = seed + k * 3.7 + f;
      flat(B, x - w / 2, x + w / 2, y0, y1, wallUv((dice(r) * 4) | 0, y0, y1));
      if (dice(r + 0.3) < 0.13) conditioner(B, x + 0.95, f ? y0 + 0.5 : 3.2);
    });
  };
  for (const [on, dir, o] of [
    [left, 1, 0],
    [right, -1, l],
  ]) {
    const x = (s) => o + dir * s,
      st = (p, q) => strip(Math.min(x(p), x(q)), Math.max(x(p), x(q)));
    if (!on) {
      st(0, 0.65);
      continue;
    }
    st(0, 1.6);
    pilaster(B, x(0.85), 1.7, 0.24);
    window(x(3.35), 3.5, dir * 2);
    pilaster(B, x(5.1));
    window(x(6.85), 3.5, dir * 3);
    st(8.6, END);
    pilaster(B, x(8.45), 0.9);
  }
  for (let i = 0; i <= n; i++) {
    pilaster(B, s0 + i * bay + (i ? 0 : 0.1) - (i === n ? 0.1 : 0), i && i < n ? 1.2 : 1.1);
    if (i === n) break;
    const x = s0 + (i + 0.5) * bay;
    if (i === gate) {
      archway(B, x, bay, Y2);
      flat(B, x - bay / 2, x + bay / 2, Y2, Y3, wallUv(1, Y2, Y3));
    } else window(x, bay, i + 7);
  }
  // plinth, broken at the archway
  const plinth = (x0, x1, p, q) => {
    B.quad(
      'conc',
      [x0 - p * 0.3, -5, 0.3],
      [x1 + q * 0.3, -5, 0.3],
      [x1 + q * 0.3, Y0 - 0.16, 0.3],
      [x0 - p * 0.3, Y0 - 0.16, 0.3],
      [0, 0, 1],
      '#d9dbdc',
      [0, 0, (x1 - x0) / 2, 0, (x1 - x0) / 2, 3, 0, 3],
    );
    B.at(...along(a, b, x0), Math.atan2(a[1] - b[1], b[0] - a[0]));
    mould(
      B,
      x1 - x0,
      [
        [0.3, Y0 - 0.16, WHITE2],
        [0.36, Y0 - 0.16],
        [0.36, Y0 - 0.04],
        [0, Y0 + 0.03],
      ],
      p,
      q,
      WHITE,
    );
    face(B, a, b);
  };
  if (gate === undefined) plinth(0, l, e0, e1);
  else {
    const x = s0 + (gate + 0.5) * bay;
    plinth(0, x - GATE.w / 2 - 0.1, e0, 0);
    plinth(x + GATE.w / 2 + 0.1, l, 0, e1);
  }
  crown(B, l, e0, e1);
  // where a front ends at a plain yard wall the cornice returns as one block
  for (const [e, x] of [
    [e0, -0.18],
    [e1, l + 0.18],
  ])
    if (!e) {
      B.box('plain', x, Y3, 0.3, 0.36, EAVE + 0.03 - Y3, 1.14, WHITE);
      B.box('conc', x * 0.5 + (x > 0 ? l / 2 : 0), -5, 0.28, 0.2, 5 + Y0, 0.58, '#d9dbdc');
    }
  // the parapet: white posts, dark openwork between them
  const posts = [];
  if (left) posts.push([0.35, 1.5], [5.1, 0.9], [8.7, 0.9]);
  for (let i = left ? 1 : 0; i <= n - (right ? 1 : 0); i++) posts.push([s0 + i * bay, 0.9]);
  if (right) posts.push([l - 8.7, 0.9], [l - 5.1, 0.9], [l - 0.35, 1.5]);
  posts.forEach(([x, w], i) => {
    const h = w > 1 ? 1.15 : 0.92;
    B.box('plain', x, EAVE, -0.1, w, h, w > 1 ? 1.2 : 0.7, WHITE, 'b');
    B.box('plain', x, EAVE + h, -0.1, w + 0.18, 0.1, (w > 1 ? 1.2 : 0.7) + 0.18, '#8b9092');
    const nx = posts[i + 1];
    if (!nx) return;
    const x0 = x + w / 2,
      x1 = nx[0] - nx[1] / 2,
      z = 0.1;
    for (const y of [0.16, 0.74]) B.box('plain', (x0 + x1) / 2, EAVE + y, z, x1 - x0, 0.05, 0.05, IRON, 'b');
    const k = Math.max(2, Math.round((x1 - x0) / 0.45));
    for (let j = 0; j < k; j++) {
      const p = x0 + ((x1 - x0) * j) / k,
        q = x0 + ((x1 - x0) * (j + 1)) / k;
      for (const [u, v] of [
        [p, q],
        [q, p],
      ])
        for (const n of [1, -1])
          B.quad(
            'plain',
            [u - 0.02, EAVE + 0.18, z],
            [u + 0.02, EAVE + 0.18, z],
            [v + 0.02, EAVE + 0.76, z],
            [v - 0.02, EAVE + 0.76, z],
            [0, 0, n],
            IRON,
          );
    }
  });
}
/* white moulding, yellow band, stalactites, deep white cornice */
function crown(B, l, e0, e1) {
  mould(
    B,
    l,
    [
      [0, Y3, WHITE2],
      [0.3, Y3],
      [0.3, Y3 + 0.18],
      [0.36, Y3 + 0.18],
      [0.36, Y3 + 0.34],
      [0.08, Y3 + 0.36, YELLOW],
      [0.08, 11.7, WHITE2],
      [0.16, 11.7],
    ],
    e0,
    e1,
    WHITE,
  );
  const n = Math.max(1, Math.round(l / 3)),
    x0 = -e0 * 0.18,
    w = (l + (e0 + e1) * 0.18) / n;
  for (let i = 0; i < n; i++)
    B.quad(
      'spireTower',
      [x0 + i * w, 11.7, 0.16],
      [x0 + (i + 1) * w, 11.7, 0.16],
      [x0 + (i + 1) * w, 12.02, 0.3],
      [x0 + i * w, 12.02, 0.3],
      [0, 0, 1],
      '#fff',
      uvOf([AT.scale[0], AT.scale[1], Math.min(4, Math.max(1, Math.round(w * 4) / 4)), 0.5]),
    );
  mould(
    B,
    l,
    [
      [0.3, 12.02, WHITE2],
      [0.6, 12.02],
      [0.6, 12.18],
      [0.72, 12.28],
      [0.8, 12.45, '#7d8486'],
      [0.86, 12.45, '#7d8486'],
      [0.86, 12.52, ROOF],
      [-0.6, 12.58],
    ],
    e0,
    e1,
    WHITE,
  );
}
/* the passage to the yard: the wall round a pointed opening */
const gateLine = () => {
  const p = [
    [-GATE.w / 2, -4],
    [-GATE.w / 2, GATE.spring],
  ];
  for (let i = 1; i <= 5; i++) {
    const t = i / 5;
    p.push([(-GATE.w / 2) * (1 - t * t), GATE.spring + (GATE.top - GATE.spring) * (2 * t * (1 - t) * 0.68 + t * t)]);
  }
  return [
    ...p,
    ...p
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
};
function archway(B, x, w, top) {
  const p = gateLine();
  for (const s of [-1, 1])
    flat(
      B,
      Math.min(x + (s * w) / 2, x + (s * GATE.w) / 2),
      Math.max(x + (s * w) / 2, x + (s * GATE.w) / 2),
      -4,
      top,
      YUV,
    );
  for (let i = 1; i + 2 < p.length; i++) {
    const [a, y] = p[i],
      [b, q] = p[i + 1];
    B.quad('spireWall', [x + a, y, 0], [x + b, q, 0], [x + b, top, 0], [x + a, top, 0], [0, 0, 1], '#fff', YUV);
  }
  // white surround
  for (let i = 0; i + 1 < p.length; i++) {
    const o = ([a, y]) => [x + a * 1.16, y < GATE.spring + 0.01 ? y : y + 0.3, 0.12],
      f = ([a, y]) => [x + a, y, 0.12],
      mid = (p[i][0] + p[i + 1][0]) / 2;
    B.quad('plain', f(p[i]), f(p[i + 1]), o(p[i + 1]), o(p[i]), [0, 0, 1], WHITE);
    const g = ([a, y]) => [x + a, y, 0],
      up = p[i][1] === p[i + 1][1] ? 1 : 0;
    B.quad('plain', f(p[i]), f(p[i + 1]), g(p[i + 1]), g(p[i]), [-Math.sign(mid), -0.5 - up, 0], WHITE2);
  }
}
function passage(B) {
  const l = 18.45,
    p = gateLine();
  B.at(gateOut[0], gateOut[1], YAW);
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, y] = p[i],
      [b, q] = p[i + 1];
    for (let k = 0; k < 3; k++)
      B.quad(
        'plain',
        [a, y, (-l * k) / 3],
        [b, q, (-l * k) / 3],
        [b, q, (-l * (k + 1)) / 3],
        [a, y, (-l * (k + 1)) / 3],
        [-(a + b), -0.6, 0],
        ['#d9bd84', '#b79d6c', '#d2b680'][k],
      );
  }
}
/* plain yellow walls to the yard, with plain windows */
function yard(B, a, b, seed) {
  const l = face(B, a, b),
    at = b[0] === 214.6 ? l - (dist(gateIn, b) || 0) : -99,
    ranges =
      at > 0
        ? [
            [0, at - 1.82],
            [at + 1.82, l],
          ]
        : [[0, l]];
  ranges.forEach(([s, e], r) => {
    const n = Math.max(0, Math.round((e - s) / 3.7)),
      w = (e - s) / (n || 1);
    if (e - s < 2) flat(B, s, e, Y0, Y3, YUV);
    else
      for (let i = 0; i < n; i++)
        for (let f = 0; f < 3; f++)
          flat(
            B,
            s + i * w,
            s + (i + 1) * w,
            [Y0, 4.4, 7.5][f],
            [4.4, 7.5, Y3][f],
            wallUv((dice(seed + i * 3 + f + r * 40) * 4) | 0, Y2 + 0.02, Y3),
          );
    B.quad('conc', [s, -5, 0.08], [e, -5, 0.08], [e, Y0, 0.08], [s, Y0, 0.08], [0, 0, 1], '#c4bcb2', [
      0,
      0,
      (e - s) / 2,
      0,
      (e - s) / 2,
      3,
      0,
      3,
    ]);
    B.quad('plain', [s, Y0, 0.08], [e, Y0, 0.08], [e, Y0, 0], [s, Y0, 0], [0, 1, 0], GRANITE);
  });
  if (at > 0) {
    archway(B, at, 3.64, Y3);
  }
  flat(B, 0, l, Y3, 12, YUV);
  B.box('plain', l / 2, 12, 0.05, l + 0.7, 0.5, 0.8, WHITE);
}
/* a low hipped roof on four corners, the ridge along p0-p1 */
function hip(B, p, h, mat = 'roof', e0 = 1, e1 = 1) {
  B.at();
  const y = EAVE + 0.06,
    w = dist(p[0], p[3]) / 2,
    m0 = lerp(p[0], p[3], 0.5),
    m1 = lerp(p[1], p[2], 0.5),
    r0 = along(m0, m1, w * e0),
    r1 = along(m1, m0, w * e1),
    P = (q, t) => [q[0], t, q[1]],
    l = dist(p[0], p[1]) / 5;
  const side = (a, b, c, d) => {
    const ox = (a[0] + b[0]) / 2 - (c[0] + d[0]) / 2,
      oz = (a[1] + b[1]) / 2 - (c[1] + d[1]) / 2;
    B.quad(mat, P(a, y), P(b, y), P(c, y + h), P(d, y + h), [ox * 0.05, 5, oz * 0.05], ROOF, [0, 0, l, 0, l, 1, 0, 1]);
  };
  side(p[0], p[1], r1, r0);
  side(p[3], p[2], r1, r0);
  side(p[0], p[3], r0, r0);
  side(p[1], p[2], r1, r1);
}
const RANGES = () => {
  const inward = (a, d) => [a[0] - Math.sin(YAW) * d, a[1] - Math.cos(YAW) * d];
  return [
    [NW, PW, [IN[0] + 8.6, IN[1]], [174.3, 14.9]],
    [PS, SE, inward(SE, 18.5), inward(PS, 18.5)],
    [
      [192.8, 11.7],
      [196.6, 58],
      [215.4, 57],
      [211.6, 10.2],
    ],
    [[246.6, 5.1], [250.6, 55], SE, NE],
  ];
};

/* ---------- the tower: eight sides, face 0 looks at the crossing ---------- */
const R8 = 1 / Math.cos(T8 / 2);
function octa(B, prof, mat = 'plain', uv) {
  for (let i = 0; i < 8; i++) {
    B.at(TX, TZ, YAW - T8 + i * T8);
    for (let k = 0; k + 1 < prof.length; k++) {
      const [a, y, c] = prof[k],
        [b, w] = prof[k + 1],
        t = Math.tan(T8 / 2);
      if (a < 0.001 && b < 0.001) continue;
      B.quad(
        mat,
        [-a * t, y, a],
        [a * t, y, a],
        [b * t, w, b],
        [-b * t, w, b],
        [0, a - b, w - y + 0.001],
        c || WHITE,
        uv,
      );
    }
  }
}
function balustrade(B, a, y, h, n, post) {
  const t = Math.tan(T8 / 2);
  octa(
    B,
    [
      [a - 0.24, y + 0.2, WHITE2],
      [a - 0.24, y],
      [a, y, WHITE],
      [a, y + 0.2, WHITE],
      [a - 0.24, y + 0.2],
    ].slice(1),
  );
  octa(B, [
    [a - 0.27, y + h - 0.2, WHITE2],
    [a + 0.06, y + h - 0.2, WHITE],
    [a + 0.06, y + h, WHITE],
    [a - 0.27, y + h, WHITE2],
    [a - 0.27, y + h - 0.2],
  ]);
  for (let i = 0; i < 8; i++) {
    B.at(TX, TZ, YAW - T8 + i * T8);
    const e = a * t;
    for (const s of [-1, 1]) {
      const x0 = s * (e + 0.012),
        x1 = s * (e - post);
      B.quad(
        'plain',
        [x0, y, a + 0.03],
        [x1, y, a + 0.03],
        [x1, y + h, a + 0.03],
        [x0, y + h, a + 0.03],
        [0, 0, 1],
        WHITE,
      );
      B.quad(
        'plain',
        [x0, y, a - 0.24],
        [x1, y, a - 0.24],
        [x1, y + h, a - 0.24],
        [x0, y + h, a - 0.24],
        [0, 0, -1],
        WHITE2,
      );
      B.quad(
        'plain',
        [x1, y, a - 0.24],
        [x1, y, a + 0.03],
        [x1, y + h, a + 0.03],
        [x1, y + h, a - 0.24],
        [-s, 0, 0],
        WHITE2,
      );
    }
    const w = 2 * (e - post);
    for (let k = 0; k < n; k++)
      B.lathe(
        'plain',
        -w / 2 + ((k + 0.5) * w) / n,
        a - 0.12,
        [
          [0.06, y + 0.2],
          [0.115, y + 0.2 + (h - 0.4) * 0.3],
          [0.05, y + 0.2 + (h - 0.4) * 0.75],
          [0.09, y + h - 0.2],
        ],
        5,
        WHITE,
      );
  }
}
function tower3d(B) {
  const t = Math.tan(T8 / 2),
    A = 4.65,
    on = (i) => B.at(TX, TZ, YAW - T8 + i * T8),
    yel = uvOf(AT.plain);
  for (let i = 0; i < 8; i++) {
    on(i);
    const seen = i < 2 || i === 7,
      e = A * t,
      q = (x0, x1, y0, y1, z, uv, mat = 'spireTower') =>
        B.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], '#fff', uv);
    q(-e, e, seen ? 1.2 : 11, 5, A, yel);
    q(-e, e, seen ? 5 : 11, 15.25, A, yel);
    // the window strip stands a little proud of the yellow wall
    const y0 = seen ? 5 : 11.95;
    q(-1.1, 1.1, y0, 15.2, A + 0.1, uvOf(AT.shaft, (i % 3) * 92, y0 - 5));
    for (const s of [-1, 1]) {
      B.quad(
        'plain',
        [s * 1.1, y0, A],
        [s * 1.1, y0, A + 0.18],
        [s * 1.1, 15.2, A + 0.18],
        [s * 1.1, 15.2, A],
        [s, 0, 0],
        WHITE2,
      );
      B.quad(
        'plain',
        [s * 0.78, y0, A + 0.1],
        [s * 0.78, y0, A + 0.18],
        [s * 0.78, 15.2, A + 0.18],
        [s * 0.78, 15.2, A + 0.1],
        [-s, 0, 0],
        WHITE2,
      );
      B.quad(
        'plain',
        [s * 0.78, y0, A + 0.18],
        [s * 1.1, y0, A + 0.18],
        [s * 1.1, 15.2, A + 0.18],
        [s * 0.78, 15.2, A + 0.18],
        [0, 0, 1],
        WHITE,
      );
    }
    B.box('plain', 0, 12.12, A + 0.16, 1.56, 0.12, 0.22, WHITE);
    if (seen) {
      for (const y of [4.98, 8.52]) B.box('plain', 0, y, A + 0.16, 1.56, 0.12, 0.22, WHITE);
      q(-1.25, 1.25, i ? Y0 : PF, PF + 3.5, A + 0.08, uvOf(i ? AT.side : AT.door, 0, i ? Y0 - PF : 0));
      for (const s of [-1, 1])
        B.box('plain', s * 1.14, i ? Y0 : PF, A + 0.09, 0.26, PF + 3.55 - (i ? Y0 : PF), 0.18, WHITE);
      B.box('plain', 0, PF + 3.4, A + 0.09, 2.66, 0.2, 0.24, WHITE);
      // plinth, open at the door
      const bits = i
        ? [[-e, e]]
        : [
            [-e, -1.27],
            [1.27, e],
          ];
      for (const [x0, x1] of bits) {
        B.quad(
          'conc',
          [x0, -3, A + 0.16],
          [x1, -3, A + 0.16],
          [x1, Y0 - 0.16, A + 0.16],
          [x0, Y0 - 0.16, A + 0.16],
          [0, 0, 1],
          '#d9dbdc',
          [0, 0, (x1 - x0) / 2, 0, (x1 - x0) / 2, 2, 0, 2],
        );
        B.box('plain', (x0 + x1) / 2, Y0 - 0.16, A + 0.1, x1 - x0 + 0.1, 0.18, 0.26, WHITE);
      }
      // small floodlights on brackets (seen in the photo, what they look like at night is not known)
      for (const s of [-1, 1])
        if (!i) {
          B.box('plain', s * 1.6, 8.55, A + 0.4, 0.04, 0.04, 0.8, IRON);
          B.box('plain', s * 1.6, 8.5, A + 0.8, 0.22, 0.26, 0.14, '#55585a');
        }
    }
  }
  on(7);
  B.box('plain', 0.2, 7.4, A + 0.38, 0.8, 0.56, 0.36, '#e3e1dc');
  on(1);
  B.box('plain', 0.2, 7.4, A + 0.38, 0.8, 0.56, 0.36, '#e3e1dc');
  B.box('plain', -1.5, 5.6, A + 0.26, 0.8, 0.6, 0.36, '#e3e1dc');
  // white band over the ground floor; big cornice with its two rows of stalactites
  octa(B, [
    [A, 4.72, WHITE2],
    [A + 0.2, 4.76],
    [A + 0.24, 4.95],
    [A, 5],
  ]);
  octa(B, [
    [A, 15.18],
    [A + 0.14, 15.2],
  ]);
  octa(
    B,
    [
      [A + 0.14, 15.2, '#fff'],
      [A + 0.2, 15.72],
    ],
    'spireTower',
    uvOf(AT.scale),
  );
  octa(B, [
    [A + 0.2, 15.72, WHITE2],
    [A + 0.34, 15.74],
    [A + 0.36, 15.95],
    [A + 0.6, 16.16],
    [A + 0.6, 16.26, '#8b9092'],
    [A + 0.64, 16.32, '#8b9092'],
    [3, 16.42],
  ]);
  balustrade(B, 4.5, 16.4, 1.55, 7, 0.62);
  // second tier
  const D = 3.35;
  octa(
    B,
    [
      [D, 16.4, '#fff'],
      [D, 20.55],
    ],
    'spireTower',
    yel,
  );
  for (let i = 0; i < 8; i++) {
    on(i);
    const e = D * t;
    B.quad(
      'spireTower',
      [-0.75, 17.1, D + 0.02],
      [0.75, 17.1, D + 0.02],
      [0.75, 19.9, D + 0.02],
      [-0.75, 19.9, D + 0.02],
      [0, 0, 1],
      '#fff',
      uvOf(AT.tier),
    );
    for (const s of [-1, 1]) {
      const x0 = s * (e + 0.03),
        x1 = s * (e - 0.5);
      B.quad(
        'plain',
        [x0, 16.4, D + 0.09],
        [x1, 16.4, D + 0.09],
        [x1, 20.1, D + 0.09],
        [x0, 20.1, D + 0.09],
        [0, 0, 1],
        WHITE,
      );
      B.quad('plain', [x1, 16.4, D], [x1, 16.4, D + 0.09], [x1, 20.1, D + 0.09], [x1, 20.1, D], [-s, 0, 0], WHITE2);
    }
  }
  octa(B, [
    [D, 19.98, WHITE2],
    [D + 0.12, 19.98],
    [D + 0.14, 20.16],
    [D, 20.18],
  ]);
  octa(B, [
    [D, 20.5, WHITE2],
    [D + 0.1, 20.52],
    [D + 0.14, 20.7],
    [D + 0.32, 20.92],
    [D + 0.34, 21, '#8b9092'],
    [D + 0.36, 21.05, '#8b9092'],
    [0.8, 21.12],
  ]);
  balustrade(B, 3.28, 21.05, 1.42, 6, 0.5);
  // green obelisks on the eight angles
  B.at(TX, TZ, YAW - T8);
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * T8,
      r = 3.12 * R8,
      y = 22.47;
    B.lathe(
      'plain',
      Math.sin(a) * r,
      Math.cos(a) * r,
      [
        [0.25, y],
        [0.25, y + 0.1],
        [0.12, y + 0.24],
        [0.17, y + 0.34],
        [0.15, y + 1.2],
        [0.08, y + 1.34],
        [0, y + 1.38],
      ],
      8,
      GREEN,
      (k) => (k % 2 ? GREEN : GREEN2),
    );
  }
  // lantern
  octa(
    B,
    [
      [1.05, 21.1, '#fff'],
      [1.05, 24.3],
    ],
    'spireTower',
    yel,
  );
  for (let i = 0; i < 8; i++) {
    on(i);
    B.quad(
      'spireTower',
      [-0.4, 22.85, 1.07],
      [0.4, 22.85, 1.07],
      [0.4, 24.3, 1.07],
      [-0.4, 24.3, 1.07],
      [0, 0, 1],
      '#fff',
      uvOf(AT.drum, 0, 0, 1.45),
    );
  }
  octa(B, [
    [1.05, 24.16, '#e8c787'],
    [1.3, 24.28, '#e8c787'],
    [1.32, 24.45, ROOF],
    [0.3, 24.52],
  ]);
  // light railing round a green drum
  for (let i = 0; i < 8; i++) {
    on(i);
    const a = 1.12,
      e = a * t;
    for (const y of [24.62, 25.2]) B.box('plain', 0, y, a, e * 2, 0.05, 0.05, GREEN3);
    B.box('plain', e, 24.45, a, 0.06, 0.95, 0.06, GREEN3);
    for (const s of [-1, 1])
      for (const n of [1, -1])
        B.quad(
          'plain',
          [-s * e - 0.02, 24.66, a],
          [-s * e + 0.02, 24.66, a],
          [s * e + 0.02, 25.2, a],
          [s * e - 0.02, 25.2, a],
          [0, 0, n],
          GREEN3,
        );
  }
  spire(B);
  // the dish on the first balcony, turned to the south
  B.at(TX, TZ, YAW);
  B.cyl('plain', 3.9, 16.4, 2.2, 0.05, 1.9, IRON, 5);
  B.lathe(
    'plain',
    3.95,
    2.35,
    [
      [0.02, 18.2],
      [0.5, 18.34],
      [0.68, 18.52],
    ],
    10,
    '#e9e8e4',
  );
  B.lathe(
    'plain',
    3.95,
    2.35,
    [
      [0.68, 18.52],
      [0.48, 18.36],
      [0, 18.23],
    ],
    10,
    '#d8d7d2',
  );
}
function spire(B) {
  // sharp facets, light and dark, so the needle reads as eight-sided
  const g = (r0, y0, r1, y1) => {
    for (let i = 0; i < 8; i++) {
      B.at(TX, TZ, YAW - T8 + i * T8);
      const t = Math.tan(T8 / 2);
      B.quad(
        'plain',
        [-r0 * t, y0, r0],
        [r0 * t, y0, r0],
        [r1 * t, y1, r1],
        [-r1 * t, y1, r1],
        [0, r0 - r1, y1 - y0 + 0.001],
        i % 2 ? GREEN2 : GREEN,
      );
    }
  };
  g(0.5, 24.45, 0.5, 25.6);
  g(0.5, 25.6, 0.64, 25.64);
  g(0.64, 25.64, 0.64, 25.78);
  g(0.64, 25.78, 0.43, 25.86);
  g(0.43, 25.86, 0.05, 32.85);
  B.at(TX, TZ);
  B.lathe(
    'plain',
    0,
    0,
    [
      [0, 32.75],
      [0.12, 32.88],
      [0, 33.02],
    ],
    6,
    IRON,
  );
}

/* ---------- the ground in front ---------- */
function lampPost(B, x, z, yaw, g) {
  B.at(x, z, yaw);
  B.lathe(
    'plain',
    0,
    0,
    [
      [0.3, g],
      [0.3, g + 0.35],
      [0.17, g + 0.5],
      [0.19, g + 1.1],
      [0.08, g + 1.3],
      [0.07, g + 3.6],
      [0.13, g + 3.7],
      [0.06, g + 3.85],
      [0.05, g + 6],
      [0.1, g + 6.1],
      [0, g + 6.7],
    ],
    7,
    IRON,
  );
  for (const s of [-1, 1]) {
    let p = [0, 5.1];
    for (const q of [
      [0.25, 5.45],
      [0.55, 5.55],
      [0.8, 5.35],
      [0.8, 5.1],
    ]) {
      const w = 0.03;
      for (const n of [1, -1])
        B.quad(
          'plain',
          [s * p[0], g + p[1] - w, 0],
          [s * q[0], g + q[1] - w, 0],
          [s * q[0] + (q[0] === p[0] ? 0.05 : 0), g + q[1] + w, 0],
          [s * p[0] + (q[0] === p[0] ? 0.05 : 0), g + p[1] + w, 0],
          [0, 0, n],
          IRON,
        );
      p = q;
    }
    B.box('plain', s * 0.4, g + 4.95, 0, 0.8, 0.05, 0.05, IRON);
    B.lathe(
      'plain',
      s * 0.8,
      0,
      [
        [0.34, g + 4.62],
        [0.28, g + 4.72],
        [0.12, g + 5],
        [0.04, g + 5.12],
      ],
      8,
      IRON,
    );
    B.lathe(
      'lamp',
      s * 0.8,
      0,
      [
        [0, g + 4.45],
        [0.2, g + 4.52],
        [0.3, g + 4.63],
      ],
      8,
      '#fff',
    );
  }
}
function setting(B, ground) {
  const G = (x, z) => ground(...toLocal(x, z));
  // platform at the door with broad steps in front and steps at both ends
  B.at(TX, TZ, YAW - T8);
  const slab = (x, y, z, w, h, d, c) => B.box('conc', x, y - h, z, w, h, d, c);
  slab(0, PF, 5.3, 9.4, 3.5, 4.6, '#e0e1e0');
  for (const s of [-1, 1]) {
    B.box('conc', s * 3.4, -2, 7.75, 2.6, PF + 2.02, 0.6, '#cdcecd');
    for (let i = 0; i < 4; i++)
      slab(s * (4.7 + (i + 0.5) * 0.4), PF * (1 - (i + 1) / 5), 5.65, 0.4, 2.5, 1.9, i % 2 ? '#cfd0cf' : '#ecedec');
  }
  for (let i = 0; i < 4; i++)
    slab(0, PF * (1 - (i + 1) / 5), 7.6 + (i + 0.5) * 0.42, 4.2, 2.5, 0.42, i % 2 ? '#cfd0cf' : '#ecedec');
  // west front: dark red-brown boards over the base, benches and long planters of the same
  let l = face(B, NW, PW);
  const at = (s, d) => {
      const q = along(NW, PW, s),
        k = dist(NW, PW);
      return [q[0] - ((PW[1] - NW[1]) / k) * d, q[1] + ((PW[0] - NW[0]) / k) * d];
    },
    g0 = (s, d) => G(...at(s, d));
  for (let i = 0; i < 9; i++) {
    const w = (l - 3) / 9,
      s = w * (i + 0.5),
      foot = g0(s, 0.8) - 0.6;
    B.box('plain', s, foot, 0.36, w, Y0 - 0.2 - foot, 0.3, '#2c1718');
    for (let y = Y0 - 0.42; y > foot + 0.3; y -= 0.27) B.box('plain', s, y, 0.44, w, 0.22, 0.2, CLAD, 'b');
  }
  for (const s of [5, 14, 23, 32]) {
    const g = g0(s, 5.6);
    B.box('plain', s, g - 0.4, 5.6, 5.2, 0.95, 1.3, CLAD);
    B.box('plain', s, g + 0.5, 5.6, 4.9, 0.3, 1, ['#5c7341', '#66804a'][s % 2]);
    const b = g0(s + 4.4, 5.4);
    B.box('plain', s + 4.4, b + 0.32, 5.4, 2, 0.1, 0.6, CLAD);
    for (const e of [-0.75, 0.75]) B.box('plain', s + 4.4 + e, b - 0.2, 5.4, 0.1, 0.54, 0.5, IRON);
  }
  for (const s of [9, 27]) lampPost(B, ...at(s, 8), Math.PI / 2, g0(s, 8));
  // south front: a clipped hedge along the wall, broken at the archway
  l = face(B, PS, SE);
  const sg = (s, d) => G(...[0, 1].map((i) => along(PS, SE, s)[i] + [Math.sin(YAW), Math.cos(YAW)][i] * d));
  for (let s = 6; s < l - 3; s += 2.5) {
    if (Math.abs(s - gateS) < 3.6) continue;
    const g = sg(s, 3.2);
    B.box(
      'plain',
      s,
      g - 0.3,
      3.2,
      2.5,
      1.25 + dice(s) * 0.08,
      0.9,
      ['#46603a', '#4d6840', '#405a35'][(dice(s + 1) * 3) | 0],
      'b',
    );
  }
}
const toLocal = (x, z) => {
  const c = Math.cos(YAW),
    s = Math.sin(YAW),
    a = x - TX,
    b = z - TZ;
  return [a * c - b * s, a * s + b * c];
};

function build(B, { ground }) {
  street(B, NW, PW, 9, { left: false, right: true, seed: 3, e0: 0, e1: 1 });
  street(B, PS, SE, 22, { left: true, right: true, seed: 90, e0: 1, e1: 1, gate: GATE.bay });
  street(B, SE, NE, 11, { left: true, right: true, seed: 200, e0: 1, e1: 0 });
  // the two short walls in the notch, from the pier to the tower
  for (const [a, b, right] of [
    [PW, IN, false],
    [IN, PS, true],
  ]) {
    const l = face(B, a, b),
      x = (s) => (right ? l - s : s);
    flat(B, 0, l, Y0, Y3, YUV);
    pilaster(B, x(0.62), 1.24, 0.24);
    pilaster(B, x(2.35), 0.4, 0.12);
    B.quad(
      'conc',
      [0, -3, 0.3],
      [l, -3, 0.3],
      [l, Y0 - 0.16, 0.3],
      [0, Y0 - 0.16, 0.3],
      [0, 0, 1],
      '#d9dbdc',
      [0, 0, 4, 0, 4, 2, 0, 2],
    );
    mould(
      B,
      l,
      [
        [0.3, Y0 - 0.16, WHITE2],
        [0.36, Y0 - 0.16],
        [0.36, Y0 - 0.04],
        [0, Y0 + 0.03],
      ],
      right ? 0 : 1,
      right ? 1 : 0,
      WHITE,
    );
    crown(B, l, right ? 0 : 1, right ? 1 : 0);
  }
  YARD.forEach(([a, b], i) => yard(B, a, b, 300 + i * 17));
  passage(B);
  RANGES().forEach((p) => hip(B, p, 2.1));
  // small dark dormers behind the parapet, thickest near the tower
  for (const [a, b, list] of [
    [PW, NW, [3, 6.5, 17, 30]],
    [PS, SE, [3.5, 6.5, 12, 24, 40, 56, 72, 88]],
  ])
    for (const s of list) {
      a === PW ? face(B, b, a) : face(B, a, b);
      const x = a === PW ? dist(a, b) - s : s;
      B.box('plain', x, EAVE, -2.3, 1.3, 1.5, 1.7, '#4c5254', 'b');
      B.box('plain', x, EAVE + 1.5, -2.3, 1.7, 0.1, 2.1, '#3b4042');
    }
  tower3d(B);
  setting(B, ground);
}

/* from afar: striped wings, roofs, the stepped tower and the green needle */
function far(B) {
  const wall = (a, b, n) => {
    const l = face(B, a, b),
      q = (x0, x1, y0, y1, z, c) => B.quad('far', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], c);
    q(0, l, -5, EAVE, 0, n ? '#efe3c8' : '#e6c98f');
    if (!n) return;
    q(0, l, 11.8, EAVE + 0.8, 0.6, '#ece6de');
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * l) / n;
      for (const y of [1.8, 5.3, 8.6]) q(x - 0.65, x + 0.65, y, y + 1.9, 0.15, '#5b646a');
      q(x - 0.65, x + 0.65, 7.2, 8.4, 0.15, YELLOW);
    }
  };
  wall(NW, PW, 11);
  wall(PS, SE, 26);
  wall(SE, NE, 15);
  wall(PW, IN);
  wall(IN, PS);
  YARD.forEach(([a, b]) => wall(a, b));
  RANGES().forEach((p) => hip(B, p, 2.1, 'far'));
  octa(
    B,
    [
      [4.65, 0, YELLOW],
      [4.65, 15.2, WHITE],
      [5.25, 16.2, WHITE],
      [4.5, 16.4, WHITE],
      [4.5, 17.95, WHITE2],
      [3.35, 17.95, YELLOW],
      [3.35, 20.5, WHITE],
      [3.7, 21, WHITE],
      [3.28, 21.05, WHITE],
      [3.28, 22.45, WHITE2],
      [1.05, 22.45, YELLOW],
      [1.05, 24.2, WHITE],
      [1.3, 24.4, GREEN],
      [0.6, 24.5, GREEN],
      [0.6, 25.7, GREEN],
      [0.45, 25.8, GREEN],
      [0.08, 33, GREEN],
      [0, 33],
    ],
    'far',
  );
  for (let i = 0; i < 8; i++) {
    B.at(TX, TZ, YAW - T8 + i * T8);
    const q = (w, y0, y1, z, c) => B.quad('far', [-w, y0, z], [w, y0, z], [w, y1, z], [-w, y1, z], [0, 0, 1], c);
    q(1.05, 5, 15.2, 4.72, WHITE);
    for (const [y0, y1] of [
      [1.2, 3.6],
      [5.1, 7],
      [8.6, 10.6],
      [12.4, 14.5],
    ])
      q(0.62, y0, y1, 4.8, '#5b646a');
    q(0.45, 17.95, 19.5, 3.45, '#5b646a');
  }
}

/* what you bump into: the outline a little inside the wall line, and the front of the tower */
const SHELL = [
  PW,
  ...[
    [8.6, 0],
    [8.6, 0],
  ].map(() => IN),
  PS,
  SE,
  NE,
  [246.6, 5.1],
  [249.8, 45.3],
  [214.6, 48],
  [211.6, 10.2],
  [192.8, 11.7],
  [195.8, 49.5],
  [177.2, 50.9],
  [174.3, 14.9],
  NW,
  PW,
];
const gap = (a, b, p) => {
  const s = dist(a, p);
  return [
    [a, along(a, b, s - GATE.w / 2 - 0.45)],
    [along(a, b, s + GATE.w / 2 + 0.45), b],
  ];
};
const walls = [];
SHELL.slice(1).forEach((b, i) => {
  const a = SHELL[i];
  if (dist(a, b) < 0.1) return;
  const parts = a === PS ? gap(a, b, gateOut) : a[0] === 249.8 ? gap(a, b, gateIn) : [[a, b]];
  for (const [p, q] of parts) walls.push([...toLocal(...p), ...toLocal(...q)]);
});
for (const s of [-1, 1]) {
  const o = (p) => [p[0] + s * (GATE.w / 2 + 0.45) * Math.cos(YAW), p[1] - s * (GATE.w / 2 + 0.45) * Math.sin(YAW)];
  walls.push([...toLocal(...o(gateOut)), ...toLocal(...o(gateIn))]);
}
for (let i = -2; i <= 2; i++) {
  const p = (k) => [Math.sin((k - 0.5) * T8 - T8) * 4.5 * R8, Math.cos((k - 0.5) * T8 - T8) * 4.5 * R8];
  walls.push([...p(i), ...p(i + 1)]);
}
const at = { x: TX, z: TZ };
const flight = { x0: 0, x1: 0, z0: 4.7, z1: 6.7, h0: PF, h1: 0 };
export default [
  {
    id: 'spire-house',
    ...at,
    yaw: YAW,
    skins: { w50568015: null },
    facades: { spireWall: wings, spireTower: tower },
    walls,
    build,
    far,
  },
  {
    // the platform and its front steps, turned to the crossing
    id: 'spire-house-steps',
    ...at,
    yaw: YAW - T8,
    floors: [
      { x0: -4.7, x1: 4.7, z0: 2, z1: 7.62, h0: PF, h1: PF },
      { x0: -2.1, x1: 2.1, z0: 7.62, z1: 9.7, h0: PF, h1: 0 },
    ],
  },
  { id: 'spire-house-steps-w', ...at, yaw: YAW - T8 * 3, floors: [{ ...flight, x0: 4.7, x1: 6.6 }] },
  { id: 'spire-house-steps-s', ...at, yaw: YAW + T8, floors: [{ ...flight, x0: -6.6, x1: -4.7 }] },
];
