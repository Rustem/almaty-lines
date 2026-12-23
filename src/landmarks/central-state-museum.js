/* Central State Museum of Kazakhstan (1985), Samal-1, on Nazarbayev Avenue. Footprint from OpenStreetMap; the front,
   the dome, the towers and the doors from the photos in reference/central-state-museum/; 39 m to the top of the dome
   from archcode.kz and vlast.kz. See docs/sights/central-state-museum.md. The front faces west: local x runs south
   along it, z out towards the avenue. Heights are from the ground at the middle of the building; the ground climbs
   about 5 m from the north end to the south end.
   Estimated: all heights below the 39 m, the dome's profile (fitted to two photos; the 39 m is taken to the foot of the flagpole from the lowest ground) and the earth bank round the north end, the bays of the wings, the north, south and east sides
   (no photo seen: built like the wings), the number of steps, the lamps and planting beds, the night look, and the
   forecourt before 2021 (after one photo of 2009). */
import { part } from '../city.js';
import { YEAR } from '../era.js';
import { H, KERB } from '../map.js';
import { W } from '../world.js';

const T = 2.2, // the entrance terrace
  LOW = -6, // below the ground everywhere round the building
  CORNICE = 14, // underside of the attic, above the terrace
  EDGE = 18.5,
  TOWER_X = [-54.3, -17.8, 17.8, 54.3],
  TOWER_Z = [18.4, -19.8],
  RT = 3.4; // towers: middle to flat face
const STONE = '#ffffff', // tint of the painted stone
  SHADE = '#ddd5c6',
  DEEP = '#bcb3a2',
  GRANITE = '#b88f82',
  STEP = ['#ffe3d6', '#e8c6b8'],
  BLUE = '#1c86dc',
  RIB = '#1570c0',
  BLUEDARK = '#176bb0',
  IRON = '#8d9296',
  BEDSTONE = '#d3cfc4';

/* ---------- painted sheets ---------- */
/* cream shell stone in courses, 4 m square; turned a quarter round it is the upright slabs of the piers */
const rand = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function stone(g, e, W, H) {
  const R = rand(1985);
  part(g, '#e2d8c4', 140, 0, 0, W, H);
  for (let row = 0, y = 0; row < 9; row++, y += H / 9) {
    let x = -R() * 90;
    while (x < W) {
      const w = 90 + R() * 90,
        t = R();
      const c = t < 0.33 ? '#e6dcc8' : t < 0.66 ? '#ddd2bd' : t < 0.9 ? '#e1d9c8' : '#d5c9b2';
      // blocks that run over the edge are painted on both sides, so that the sheet repeats
      for (const o of [0, W]) part(g, c, 135 + R() * 14, x + o, y, w, H / 9);
      for (const o of [0, W]) part(g, 'rgba(110,95,72,.35)', 90, x + o, y, 1.6, H / 9);
      x += w;
    }
    part(g, 'rgba(110,95,72,.34)', 90, 0, y, W, 1.6);
  }
  for (let i = 0; i < 3800; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(90,70,45,.09)' : 'rgba(255,252,240,.12)';
    g.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2);
  }
}
/* the roof: blue sheet metal with standing seams, white so that the vertex colour paints it */
function seams(g, e, W, H) {
  part(g, '#ececec', 128, 0, 0, W, H);
  for (let x = 0; x < W; x += W / 8) {
    part(g, '#ffffff', 215, x, 0, 6, H);
    part(g, '#7d7d7d', 90, x + 6, 0, 7, H);
  }
  for (const y of [H * 0.3, H * 0.8]) part(g, 'rgba(0,0,0,.12)', 110, 0, y, W, 2);
}
/* glass, doors and the name above them: [x, y, w, h] on a sheet 512 units square */
const WIN = { foot: 4.9, spring: 5.85, top: 7.15 }; // the window over the doors: its foot, then heights above it
const P = {
  window: [4, 4, 200, 340],
  head: [212, 4, 128, 92],
  slit: [352, 4, 40, 440],
  doors: [4, 352, 204, 138],
  sign: [212, 110, 128, 26],
  name: [4, 494, 504, 16],
};
const SIGN = [212, 140, 132, 40],
  SIGN2 = [212, 188, 132, 40];
function sheet(g, e) {
  const R = rand(1986);
  part(g, '#777c80', 128, 0, 0, 512, 512);
  const pane = (x, y, w, h, p, tone = R()) => {
    // glass gives back a pale sky; about one pane in seven looks into the dark rooms
    const [top, low] =
      tone < 0.14 ? ['#67798a', '#4f606f'] : tone < 0.55 ? ['#c2d5e3', '#9db7cb'] : ['#afc7da', '#8eabc3'];
    const q = g.createLinearGradient(0, y, 0, y + h);
    q.addColorStop(0, top);
    q.addColorStop(1, low);
    part(g, '#222', 60, x, y, w, h);
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
    // most of a tall window is lit together: each pane only a little brighter or dimmer than the next
    const a = R() < p ? 0.5 + R() * 0.15 : 0.2;
    e.fillStyle = `rgba(255,${(196 + R() * 16) | 0},132,${a})`;
    e.fillRect(x + 1, y + 1, w - 2, h - 2);
  };
  // the tall window over the doors, drawn in metres from the middle of its foot: seven columns with a narrow one in the
  // middle, uneven rows, and in the pointed head a half hexagon with bars running out to the corners
  {
    const [X, Y, W, H] = P.window,
      px = (x) => X + W * (0.5 + x / 4.5),
      py = (y) => Y + H * (1 - y / WIN.top),
      s = WIN.spring;
    const cols = [-2.25, -1.76, -1, -0.23, 0.23, 1, 1.76, 2.25],
      rows = [
        [0, 0.55, 1.6, 2.6, 3.25, s - 1, s + 0.3],
        [0, 0.55, 1.6, 2.6, 3.25, s - 1, s + 0.6],
        [0, 0.55, 1.6, 2.6, 3.25, 3.9, s + 0.9],
        [0, 0.55, 1.15, 2.6, 3.9, WIN.top],
      ];
    const line = (...pts) => {
      for (const [q, c, w] of [
        [g, '#70777c', 5],
        [g, '#d3d6d4', 3],
        [e, '#1a140c', 4],
      ]) {
        q.strokeStyle = c;
        q.lineWidth = w;
        q.beginPath();
        pts.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](px(x), py(y)));
        q.stroke();
      }
    };
    for (const q of [g, e]) {
      q.save();
      q.beginPath();
      q.rect(X, Y, W, H);
      q.clip();
    }
    part(g, '#b4cbdd', 60, X, Y, W, H);
    const bars = [];
    for (let i = 0; i < 7; i++) {
      const r = rows[Math.min(i, 6 - i)];
      for (let j = 0; j + 1 < r.length; j++) {
        const [a, b, y0, y1] = [px(cols[i]), px(cols[i + 1]), py(r[j + 1]), py(r[j])];
        pane(a, y0, b - a, y1 - y0, 1, i === 5 && j === 1 ? 0.3 : 0.2 + R() * 0.8);
        if (j) bars.push([cols[i], cols[i + 1], r[j]]);
      }
    }
    // the bars that run from the corners of the head to the little peak in the middle, and the two chevrons
    const drop = (x) => s - (2.25 - Math.abs(x)) * 0.5,
      up = (WIN.top - s) / 2.25;
    const head = (pts, c, a) => {
      for (const [q, k] of [
        [g, c],
        [e, `rgba(255,204,132,${a})`],
      ]) {
        q.fillStyle = k;
        q.beginPath();
        pts.forEach(([x, y], i) => q[i ? 'lineTo' : 'moveTo'](px(x), py(y)));
        q.fill();
      }
    };
    const chev = (x) => drop(x) + x * up;
    for (const k of [-1, 1]) {
      head(
        [
          [k * 2.25, s],
          [0, WIN.top],
          [0, chev(1.76)],
          [k * 1.76, drop(1.76)],
        ],
        '#8398a9',
        0.42,
      );
      head(
        [
          [k * 1.76, drop(1.76)],
          [0, chev(1.76)],
          [0, chev(1)],
          [k, drop(1)],
        ],
        k < 0 ? '#c6d8e5' : '#b2c9db',
        0.55,
      );
      head(
        [
          [k, drop(1)],
          [0, chev(1)],
          [0, drop(0.23) + 0.12],
          [k * 0.23, drop(0.23)],
        ],
        k < 0 ? '#a9c2d6' : '#c0d3e2',
        0.6,
      );
    }
    for (const [a, b, y] of bars) line([a, y], [b, y]);
    for (const x of cols) line([x, 0], [x, drop(x)]);
    for (const k of [-1, 1]) {
      line([k * 2.25, s], [k * 0.23, drop(0.23)], [0, drop(0.23) + 0.12]);
      line([k * 1.76, drop(1.76)], [0, chev(1.76)]);
      line([k, drop(1)], [0, chev(1)]);
      line([k * 1.12, s + 1.13 * up], [k * 0.95, chev(1.76) - 0.95 * up]);
      line([k * 2.25, s], [0, WIN.top]);
    }
    line([0, drop(0.23) + 0.12], [0, WIN.top]);
    line([-2.25, 0], [2.25, 0]);
    for (const q of [g, e]) q.restore();
  }
  // the glazed tip of a pointed arch
  {
    const [X, Y, W, H] = P.head;
    // a few upright bars and one cross bar, a stout post in the middle
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) pane(X + (i * W) / 6, Y + (j * H) / 2, W / 6, H / 2, 1);
    for (let i = 0; i <= 6; i++) part(g, '#c9cbc8', 160, X + (i * W) / 6 - (i === 3 ? 3 : 1), Y, i === 3 ? 6 : 2.5, H);
    part(g, '#c9cbc8', 160, X, Y + H / 2, W, 2.5);
  }
  // a narrow upright strip of panes
  {
    const [X, Y, W, H] = P.slit;
    for (let y = 0; y < H; y += 40) {
      pane(X, Y + y, W, 40, 0.7);
      part(g, '#b9bcb8', 160, X, Y + y, W, 3);
    }
    part(g, '#b9bcb8', 160, X, Y, 3, H);
    part(g, '#b9bcb8', 160, X + W - 3, Y, 3, H);
  }
  // two pairs of gilded openwork doors with a narrow pale panel between
  {
    const [X, Y, W, H] = P.doors;
    part(g, '#4a2f1c', 100, X, Y, W, H);
    part(g, '#d8cfae', 130, X + 90, Y + 3, 24, H - 6);
    part(g, '#f2f0e8', 140, X + 95, Y + 52, 14, 30);
    for (const x0 of [4, 45, 118, 159]) {
      const x = X + x0,
        w = 40;
      part(g, '#8a6420', 150, x, Y + 4, w, H - 6);
      part(g, '#2a1c0c', 70, x + 5, Y + 10, w - 10, H - 18);
      e.fillStyle = 'rgba(255,180,90,.35)';
      e.fillRect(x + 5, Y + 10, w - 10, H - 18);
      g.strokeStyle = '#e8bc4c';
      g.lineWidth = 2;
      e.strokeStyle = '#000';
      e.lineWidth = 2;
      for (let y = Y + 16; y < Y + H - 12; y += 15)
        for (const cx of [x + 12, x + 28]) {
          g.beginPath();
          g.arc(cx, y, 7, 0, 7);
          g.moveTo(cx - 8, y - 8);
          g.lineTo(cx + 8, y + 8);
          g.moveTo(cx + 8, y - 8);
          g.lineTo(cx - 8, y + 8);
          g.stroke();
        }
      part(g, '#f0cc66', 170, x + (x0 === 4 || x0 === 118 ? w - 4 : 1), Y + 68, 3, 16);
    }
  }
  // the museum's name, gold on black: Kazakh on the left, Russian on the right
  for (const [box, lines] of [
    [SIGN, ['ҚАЗАҚСТАН', 'МЕМЛЕКЕТТІК ОРТАЛЫҚ', 'МУЗЕЙІ']],
    [SIGN2, ['ЦЕНТРАЛЬНЫЙ', 'ГОСУДАРСТВЕННЫЙ МУЗЕЙ', 'КАЗАХСТАНА']],
  ]) {
    const [X, Y, W, H] = box;
    part(g, '#15110e', 120, X, Y, W, H);
    g.fillStyle = '#e4bc58';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 11px "Golos Text",Arial,sans-serif';
    lines.forEach((t, i) => g.fillText(t, X + W / 2, Y + 8 + i * 12, W - 6));
  }
}
const uvBox = ([x, y, w, h]) => {
  const a = (x + 1) / 512,
    b = (x + w - 1) / 512,
    t = 1 - (y + 1) / 512,
    d = 1 - (y + h - 1) / 512;
  return [a, d, b, d, b, t, a, t];
};
/* the point (u, v) of a picture, both 0..1 from its lower left corner */
const uvAt = ([x, y, w, h], u, v) => [(x + 1 + (w - 2) * u) / 512, 1 - (y + h - 1 - (h - 2) * v) / 512];

/* ---------- helpers ---------- */
/* a straight piece of wall from a to b: s runs along it, d out of it (towards n), y up from the terrace */
function frame(ax, az, bx, bz) {
  const l = Math.hypot(bx - ax, bz - az),
    u = [(bx - ax) / l, (bz - az) / l];
  // walls are given clockwise seen from above (x south, z west), so outwards is to the left of a to b
  const n = [-u[1], u[0]];
  return {
    l,
    n: [n[0], 0, n[1]],
    u: [u[0], 0, u[1]],
    at: (s, d, y) => [ax + u[0] * s + n[0] * d, T + y, az + u[1] * s + n[1] * d],
  };
}
const metres = (s0, y0, s1, y1, up) =>
  up
    ? [y0 / 4, s0 / 4, y0 / 4, s1 / 4, y1 / 4, s1 / 4, y1 / 4, s0 / 4]
    : [s0 / 4, y0 / 4, s1 / 4, y0 / 4, s1 / 4, y1 / 4, s0 / 4, y1 / 4];
/* a flat piece of a wall */
function face(B, f, s0, s1, d, y0, y1, color = STONE, up = false) {
  B.quad(
    'csmStone',
    f.at(s0, d, y0),
    f.at(s1, d, y0),
    f.at(s1, d, y1),
    f.at(s0, d, y1),
    f.n,
    color,
    metres(s0, y0, s1, y1, up),
  );
}
/* four points [s, d, y] of one wall, textured by length along and height */
function patch(B, f, pts, hint, color = STONE, up = false) {
  const q = pts.map((p) => f.at(...p)),
    uv = pts.flatMap(([s, d, y]) => (up ? [(y + d) / 4, s / 4] : [s / 4, (y + d) / 4]));
  B.quad('csmStone', ...q, hint, color, uv);
}
const towards = (f, s, y, d = 0) => [f.u[0] * s + f.n[0] * d, y, f.u[2] * s + f.n[2] * d];
/* a picture from the glass sheet on a wall; y from y0 to y1, kept inside the sheet */
function pane(B, f, s0, s1, d, y0, y1, box) {
  B.quad('csmGlass', f.at(s0, d, y0), f.at(s1, d, y0), f.at(s1, d, y1), f.at(s0, d, y1), f.n, '#fff', uvBox(box));
}
/* a polygon [[s, y]] on a wall, fanned from its first corner, the sheet mapped by the box [s0, y0, s1, y1] */
function shape(B, f, d, pts, box, [s0, y0, s1, y1]) {
  const uv = ([s, y]) => uvAt(box, (s - s0) / (s1 - s0), (y - y0) / (y1 - y0));
  for (let i = 1; i + 1 < pts.length; i++) {
    const t = [pts[0], pts[i], pts[i + 1], pts[i + 1]];
    B.quad('csmGlass', ...t.map(([s, y]) => f.at(s, d, y)), f.n, '#fff', t.flatMap(uv));
  }
}
const LEDGE = 1.7, // where the glass begins, above the sloping granite
  CAP = 11.3, // the capitals of the piers
  PEAK = 13.65, // the point of the glazed arch heads
  STEPS = 4,
  RISE = 0.35, // each step of the arch opens this much higher than the one behind it
  LEAN = 0.6, // slope of the arch heads
  NOSE = 0.15; // half the narrow front edge of a pier
/* half of a pier (k: -1 or 1): in plan a blunt wedge with a narrow front edge at d1. It stands on the sloping granite,
   which gives it its pointed foot */
function halfPier(B, f, s, k, h, d0, d1, y1) {
  const cut = d1 - 0.4 * (d1 - d0),
    y0 = 0.6,
    p = [
      [0, d1],
      [NOSE, d1],
      [h, cut],
      [h, d0],
    ],
    hints = [f.n, towards(f, k * (d1 - cut), 0, h - NOSE), towards(f, k, 0)];
  let run = 0;
  for (let i = 0; i < 3; i++) {
    const [a, b] = [p[i], p[i + 1]],
      end = run + Math.hypot(b[0] - a[0], b[1] - a[1]),
      at = (q, y, o = 0) => f.at(s + k * q[0], q[1] + o, y);
    // slabs stand upright
    const uv = [y0 / 4, run / 4, y0 / 4, end / 4, y1 / 4, end / 4, y1 / 4, run / 4];
    B.quad(
      'csmStone',
      at(a, y0),
      at(b, y0),
      at(b, y1),
      at(a, y1),
      hints[i],
      i === 2 ? SHADE : k < 0 ? STONE : '#f0e9dc',
      uv,
    );
    if (i < 2)
      for (const y of [4.6, 8.2])
        B.quad(
          'plain',
          at(a, y, 0.012),
          at(b, y, 0.012),
          at(b, y + 0.06, 0.012),
          at(a, y + 0.06, 0.012),
          hints[i],
          DEEP,
        );
    run = end;
  }
  return { cut };
}
/* the pier in the middle of an arch: its top slopes up and back to the glass */
function middlePier(B, f, s, h, d0, d1) {
  const y = CAP + 0.2,
    tip = f.at(s, d0 + 0.02, y + 1);
  for (const k of [-1, 1]) {
    const { cut } = halfPier(B, f, s, k, h, d0, d1, y),
      p = [f.at(s, d1, y), f.at(s + k * NOSE, d1, y), f.at(s + k * h, cut, y), f.at(s + k * h, d0, y)];
    for (let i = 0; i < 3; i++) B.quad('plain', p[i], p[i + 1], tip, tip, towards(f, k * 0.3, 1, 0.5), '#cdc3af');
  }
}
/* half of a pier that carries an arch head, on the side k: two thin bands round it for a capital, and above them the
   stone steps forward layer by layer from the glass to the front edge of the pier and opens out up to the attic */
function carryingPier(B, f, s, k, half, h, d0, d1) {
  const { cut } = halfPier(B, f, s, k, h, d0, d1, CAP),
    at = (x, d, y) => f.at(s + k * x, d, y);
  B.quad('plain', at(0, d1, CAP), at(h, cut, CAP), at(h, d0, CAP), at(0, d0, CAP), [0, 1, 0], '#d5cab4');
  for (const [y, o] of [
    [CAP - 0.55, 0.08],
    [CAP - 0.15, 0.16],
  ]) {
    const hint = towards(f, k * (d1 - cut), 0, h);
    B.quad(
      'plain',
      at(0, d1 + o, y),
      at(h + o, cut + o, y),
      at(h + o, cut + o, y + 0.24),
      at(0, d1 + o, y + 0.24),
      hint,
      '#e0d6c1',
    );
    B.quad('plain', at(0, d1, y), at(h, cut, y), at(h + o, cut + o, y), at(0, d1 + o, y), [0, -1, 0], '#8f8573');
    B.quad(
      'plain',
      at(0, d1, y + 0.24),
      at(h, cut, y + 0.24),
      at(h + o, cut + o, y + 0.24),
      at(0, d1 + o, y + 0.24),
      [0, 1, 0],
      '#e0d6c1',
    );
    B.quad(
      'plain',
      at(h + o, cut + o, y),
      at(h + o, d0, y),
      at(h + o, d0, y + 0.24),
      at(h + o, cut + o, y + 0.24),
      towards(f, k, 0),
      '#b5ab98',
    );
  }
  // x is measured from the pier here; the arch's middle is at x = half
  const layer = (i) => {
    const x = h - ((h - NOSE) * i) / (STEPS - 1),
      peak = PEAK + i * RISE,
      over = Math.max(0, (peak - CORNICE) / LEAN);
    return {
      x,
      y: peak - LEAN * (half - x),
      tx: half - over,
      ty: Math.min(peak, CORNICE),
      d: d0 + ((d1 - d0) * (i + 1.4)) / (STEPS + 0.4),
    };
  };
  const q = (x, d, y) => [s + k * x, d, y];
  let back = d0;
  for (let i = 0; i < STEPS; i++) {
    const a = layer(i),
      b = i + 1 < STEPS ? layer(i + 1) : { x: 0, y: CORNICE, tx: 0, ty: CORNICE },
      tone = i % 2 ? '#f1eadc' : STONE;
    patch(B, f, [q(a.x, a.d, CAP), q(b.x, a.d, CAP), q(b.x, a.d, b.y), q(a.x, a.d, a.y)], f.n, tone, true);
    patch(B, f, [q(a.x, a.d, a.y), q(b.x, a.d, b.y), q(b.tx, a.d, b.ty), q(a.tx, a.d, a.ty)], f.n, tone);
    // the depth of the step: upright beside the pier, then leaning over to the arch's point or the attic
    patch(B, f, [q(a.x, back, CAP), q(a.x, a.d, CAP), q(a.x, a.d, a.y), q(a.x, back, a.y)], towards(f, k, 0), SHADE);
    patch(
      B,
      f,
      [q(a.x, back, a.y), q(a.x, a.d, a.y), q(a.tx, a.d, a.ty), q(a.tx, back, a.ty)],
      towards(f, k * 0.5, -1),
      i % 2 ? '#c9bfac' : '#b8ad99',
    );
    back = a.d;
  }
}
/* the glass of a pointed arch head, round the point c; w: half its width */
function archGlass(B, f, c, w, d, end = 0) {
  const y = PEAK - LEAN * w;
  // end: only the half on that side, the rest being behind the portal
  const pts = [
    [c - w, CAP],
    [c + w, CAP],
    [c + w, y],
    [c, PEAK],
    [c - w, y],
  ].filter(([s]) => !end || (s - c) * end >= 0);
  if (end) pts.push([c, CAP]);
  shape(B, f, d + 0.04, pts, P.head, [c - w, CAP, c + w, PEAK]);
}
/* the attic over a wall: tall plain stone, a row of small triangular teeth, a thin blue edge and a railing */
function attic(B, f, depth) {
  face(B, f, 0, f.l, 0, CORNICE, EDGE);
  // its underside
  patch(
    B,
    f,
    [
      [0, -depth, CORNICE],
      [f.l, -depth, CORNICE],
      [f.l, 0, CORNICE],
      [0, 0, CORNICE],
    ],
    [0, -1, 0],
    SHADE,
  );
  const bar = (d, y0, y1, color, mat = 'csmStone') => {
    B.quad(mat, f.at(0, d, y0), f.at(f.l, d, y0), f.at(f.l, d, y1), f.at(0, d, y1), f.n, color, metres(0, y0, f.l, y1));
    for (const [y, k] of [
      [y0, -1],
      [y1, 1],
    ])
      B.quad(mat, f.at(0, 0, y), f.at(f.l, 0, y), f.at(f.l, d, y), f.at(0, d, y), [0, k, 0], color);
  };
  bar(0.18, CORNICE, CORNICE + 0.35, SHADE);
  bar(0.3, 15.75, 16.05, STONE);
  const n = Math.floor(f.l / 0.75),
    step = f.l / n;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.06) * step,
      b = (i + 0.94) * step,
      m = (a + b) / 2,
      tip = f.at(m, 0.04, 15.25);
    B.quad('plain', f.at(a, 0.26, 15.75), f.at(b, 0.26, 15.75), tip, tip, f.n, '#e3d9c4');
    B.quad('plain', f.at(a, 0, 15.75), f.at(a, 0.26, 15.75), tip, tip, towards(f, -1, -0.5), '#968c7a');
    B.quad('plain', f.at(b, 0, 15.75), f.at(b, 0.26, 15.75), tip, tip, towards(f, 1, -0.5), '#968c7a');
  }
  bar(0.12, EDGE - 0.12, EDGE + 0.14, BLUEDARK, 'plain');
  const rail = (s0, s1, y0, y1) =>
    B.quad('plain', f.at(s0, -0.1, y0), f.at(s1, -0.1, y0), f.at(s1, -0.1, y1), f.at(s0, -0.1, y1), f.n, IRON);
  rail(0, f.l, EDGE + 1, EDGE + 1.07);
  for (let s = 0.2; s < f.l; s += 1.8) rail(s, s + 0.07, EDGE + 0.1, EDGE + 1);
}
/* the rough dark red granite under a wall, with a sloped ledge back to the wall for the piers to stand on */
function plinth(B, f, s0, s1, wall) {
  const [lo, hi] = [0.65, LEDGE];
  face(B, f, s0, s1, 0.1, LOW - T, lo, GRANITE);
  const top = [
    [s0, 0.1, lo],
    [s1, 0.1, lo],
    [s1, wall, hi],
    [s0, wall, hi],
  ];
  patch(B, f, top, towards(f, 0, 1, 1), '#bd9284');
  for (const [s, k] of [
    [s0, -1],
    [s1, 1],
  ])
    patch(
      B,
      f,
      [
        [s, wall, -0.2],
        [s, 0.1, -0.2],
        [s, 0.1, lo],
        [s, wall, hi],
      ],
      towards(f, k, 0),
      GRANITE,
    );
  face(B, f, s0, s1, 0.16, 0.05, 0.11, '#70544a');
}
/* a run of bays between two towers, as on the wings: the attic face at d = 0, the glass wall 1.6 behind it.
   Heavy piers, two to a bay, with narrow slits between them */
function bays(B, ax, az, bx, bz, n) {
  const f = frame(ax, az, bx, bz),
    w = f.l / n,
    D = -1.6,
    GAP = 0.56,
    pw = w / 2 - GAP;
  face(B, f, 0, f.l, D, 0, CORNICE);
  plinth(B, f, 0, f.l, D);
  for (let i = 0; i <= n; i++) for (const k of [-1, 1]) carryingPier(B, f, i * w, k, w / 2, pw / 2, D, -0.55);
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) * w;
    middlePier(B, f, c, pw / 2, D, -0.65);
    for (const s of [-1, 1]) {
      const m = c + (s * w) / 4;
      pane(B, f, m - 0.25, m + 0.25, D + 0.04, LEDGE, CAP - 0.2, P.slit);
    }
    archGlass(B, f, c, w / 2 - pw / 2, D);
  }
  attic(B, f, 1.6);
}
/* The block of the entrance runs on into the slanted faces of the towers either side, or daylight shows through the
   joint: at the depth of its glass wall those faces are at x = 15, at the ends of its attic at 14.95 */
const JOIN = 15.5, // where the recessed wall and the granite end, inside the tower
  ATTIC_END = [15.1, 20.23];
/* the middle of the west front */
function entrance(B) {
  const D = -2.6, // the glass wall behind the attic face, z = 20.4
    f = frame(-14.5, 23, 14.5, 23),
    C = 14.5, // s of the middle
    IN = JOIN - C; // how far the wall runs on past the ends of f
  face(B, f, -IN, C - 4.3, D, 0, CORNICE);
  face(B, f, C + 4.3, 29 + IN, D, 0, CORNICE);
  face(B, f, C - 4.3, C + 4.3, D, 12, CORNICE);
  plinth(B, f, -IN, C - 4.3, D);
  plinth(B, f, C + 4.3, 29 + IN, D);
  for (const s of [-1, 1]) {
    // first pier, middle pier, last pier; towards the tower the last one runs straight up to the attic
    const E = -1.9, // the slit by the portal sits further forward, or the deep portal would hide it from the steps
      at = (x) => C + s * x,
      span = (a, b) => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
    carryingPier(B, f, at(6.15), s, 2.9, 1.1, D, -1.2);
    carryingPier(B, f, at(6.15), -s, 2.9, 1.1, E, -1.2);
    middlePier(B, f, at(9.05), 1.1, D, -1.3);
    carryingPier(B, f, at(11.95), -s, 2.9, 1.1, D, -1.2);
    halfPier(B, f, at(11.95), s, 1.15, D, -1.2, CORNICE);
    for (const [x, w, top] of [
      [7.6, 0.52, CAP - 0.2],
      [10.5, 0.52, CAP - 0.2],
      [14.3, 1, CORNICE - 0.3], // the dark slit right beside the tower
    ])
      pane(B, f, at(x) - w / 2, at(x) + w / 2, D + 0.04, LEDGE, top, P.slit);
    archGlass(B, f, at(9.05), 1.8, D);
    // half an arch leans from the first pier in behind the portal's head
    face(B, f, ...span(2.6, 5.1), E, 0, CORNICE);
    pane(B, f, at(4.7) - 0.29, at(4.7) + 0.29, E + 0.04, LEDGE, CAP - 0.2, P.slit);
    archGlass(B, f, at(3.25), 1.8, E, s);
  }
  // the portal: the frame's face, its reveals stepping in to the window, and its outer sides
  const front = -0.7,
    O = [
      [-4.3, 0],
      [-4.3, 12.35],
      [-2, 13.98],
      [2, 13.98],
      [4.3, 12.35],
      [4.3, 0],
    ],
    M = [
      [-3.3, 0],
      [-3.3, 11.45],
      [-0.8, 13.1],
      [0.8, 13.1],
      [3.3, 11.45],
      [3.3, 0],
    ],
    I = [
      [-2.25, 0],
      [-2.25, WIN.foot + WIN.spring],
      [-0.02, 12.05],
      [0.02, 12.05],
      [2.25, WIN.foot + WIN.spring],
      [2.25, 0],
    ];
  const p = ([x, y], d) => [C + x, d, y];
  for (let i = 0; i < 5; i++) {
    const inward = towards(f, i < 2 ? 1 : i > 2 ? -1 : 0, i === 2 ? -1 : i === 1 || i === 3 ? -0.8 : 0, 0.6),
      upright = i === 0 || i === 4;
    patch(B, f, [p(O[i], front), p(O[i + 1], front), p(M[i + 1], front), p(M[i], front)], f.n, STONE, upright);
    patch(B, f, [p(M[i], front), p(M[i + 1], front), p(I[i + 1], -2.1), p(I[i], -2.1)], inward, SHADE, upright);
    patch(B, f, [p(I[i], -2.1), p(I[i + 1], -2.1), p(I[i + 1], D), p(I[i], D)], inward, DEEP);
    patch(
      B,
      f,
      [p(O[i], D), p(O[i + 1], D), p(O[i + 1], front), p(O[i], front)],
      towards(f, i < 2 ? -1 : i > 2 ? 1 : 0, i === 2 ? 1 : 0),
      SHADE,
    );
    // the thin shadow line that makes the two steps of the head read
    const k = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    patch(
      B,
      f,
      [
        p(k(O[i], M[i], 0.45), front + 0.02),
        p(k(O[i + 1], M[i + 1], 0.45), front + 0.02),
        p(k(O[i + 1], M[i + 1], 0.55), front + 0.02),
        p(k(O[i], M[i], 0.55), front + 0.02),
      ],
      f.n,
      DEEP,
    );
  }
  // the tall window
  shape(
    B,
    f,
    D + 0.05,
    [
      [C - 2.25, 4.9],
      [C + 2.25, 4.9],
      [C + 2.25, WIN.foot + WIN.spring],
      [C, 12.05],
      [C - 2.25, WIN.foot + WIN.spring],
    ],
    P.window,
    [C - 2.25, 4.9, C + 2.25, 12.05],
  );
  // the flat stone lintel, the black band with the name, the doors
  face(B, f, C - 2.5, C + 2.5, -1.55, 4.15, 4.95, STONE, true);
  patch(B, f, [p([-2.5, 4.95], D), p([2.5, 4.95], D), p([2.5, 4.95], -1.55), p([-2.5, 4.95], -1.55)], [0, 1, 0], SHADE);
  patch(B, f, [p([-2.5, 4.15], D), p([2.5, 4.15], D), p([2.5, 4.15], -1.55), p([-2.5, 4.15], -1.55)], [0, -1, 0], DEEP);
  B.quad(
    'plain',
    f.at(C - 2.25, -1.8, 3.15),
    f.at(C + 2.25, -1.8, 3.15),
    f.at(C + 2.25, -1.8, 4.15),
    f.at(C - 2.25, -1.8, 4.15),
    f.n,
    '#17120f',
  );
  pane(B, f, C - 2.15, C - 0.2, -1.77, 3.25, 4.1, SIGN);
  pane(B, f, C + 0.2, C + 2.15, -1.77, 3.25, 4.1, SIGN2);
  pane(B, f, C - 2.25, C + 2.25, -1.85, 0, 3.15, P.doors);
  face(B, f, C - 4.3, C + 4.3, D - 0.02, 0, 5, DEEP);
  // the chamfered ends of the attic and its front
  attic(B, frame(-ATTIC_END[0], ATTIC_END[1], -12.2, 23), 2);
  attic(B, frame(-12.2, 23, 12.2, 23), 2.6);
  attic(B, frame(12.2, 23, ...ATTIC_END), 2);
}

/* a regular many-sided ring at height y, one flat side facing +z */
const ringAt = (x, z, r, y, n, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * Math.PI * 2 + (i % 2 ? turn : -turn);
    return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
  });
/* a flat-faceted dome: profile [[r, y]] from the bottom, ribs along the edges; turn makes every other side narrower */
function dome(B, x, z, prof, n, { far, rib = 0.14, turn = 0, color = BLUE, mat = 'csmRoof' } = {}) {
  const k = 1 / Math.cos(Math.PI / n);
  let run = 0;
  for (let j = 0; j + 1 < prof.length; j++) {
    const [r0, y0] = prof[j],
      [r1, y1] = prof[j + 1],
      a = ringAt(x, z, r0 * k, y0, n, turn),
      b = ringAt(x, z, r1 * k, y1, n, turn),
      slope = Math.hypot(r1 - r0, y1 - y0),
      w0 = 2 * r0 * Math.tan(Math.PI / n),
      w1 = 2 * r1 * Math.tan(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const o = (i + n - 1) % n,
        t = (i / n) * Math.PI * 2,
        hint = [Math.sin(t) * (y1 - y0 || 0.01), r0 - r1 + 0.01, Math.cos(t) * (y1 - y0 || 0.01)];
      if (far) B.quad('plain', a[o], a[i], b[i], b[o], hint, color);
      else
        B.quad(mat, a[o], a[i], b[i], b[o], hint, color, [
          -w0 / 8,
          run / 4,
          w0 / 8,
          run / 4,
          w1 / 8,
          (run + slope) / 4,
          -w1 / 8,
          (run + slope) / 4,
        ]);
    }
    if (!far && rib)
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) / n) * Math.PI * 2 + (i % 2 ? turn : -turn),
          side = [Math.cos(t) * rib, 0, -Math.sin(t) * rib],
          out = [Math.sin(t), 0.8, Math.cos(t)],
          p = (q, s, up) => [q[0] + side[0] * s + out[0] * up, q[1] + out[1] * up, q[2] + side[2] * s + out[2] * up];
        B.quad('plain', p(a[i], -1, 0.02), p(a[i], 0, rib), p(b[i], 0, rib), p(b[i], -1, 0.02), out, RIB);
        B.quad('plain', p(a[i], 0, rib), p(a[i], 1, 0.02), p(b[i], 1, 0.02), p(b[i], 0, rib), out, BLUEDARK);
      }
    run += slope;
  }
}
/* the big dome over the hall, its two-step crown and the flag */
function crown(B, far) {
  const y = (v) => T + v;
  const roof = (list, o) =>
    dome(
      B,
      0,
      0,
      list.map(([r, v]) => [r, y(v)]),
      16,
      { far, turn: 0.04, ...o },
    );
  // Broad and shallow, fitted to the photos of 2009 and 2025: about 30 m across where it shows over the parapet, flatter
  // from the shoulder up. The full 38 m is hidden behind the parapet.
  roof(
    [
      [19.2, 18.3],
      [18.5, 20.2],
      [15.1, 24.2],
      [11.8, 27],
      [7.8, 29.6],
    ],
    { rib: 0.26 },
  );
  // the crown: a blue skirt, then the pale glazed cap and the foot of the flagpole
  roof(
    [
      [6.2, 30.1],
      [5.5, 31.7],
      [4.2, 31.8],
    ],
    { rib: 0.1 },
  );
  roof(
    [
      [7.8, 29.6],
      [5.8, 30.2],
    ],
    { rib: 0 },
  );
  roof(
    [
      [4.4, 31.8],
      [3.5, 32.7],
      [0.4, 33.2],
    ],
    { rib: 0.07, color: '#c3d2d9', mat: 'plain' },
  );
  B.cyl('plain', 0, y(33), 0, 0.5, 0.8, BLUEDARK, 8);
  if (far) {
    B.box('plain', 0, y(34), 0, 0.3, 6.5, 0.3, IRON);
    B.box('plain', 1.9, y(38), 0, 3.6, 2, 0.15, '#2fb4cc');
    return;
  }
  // railings round the two steps of the crown
  for (const [r, v] of [
    [7, 29.75],
    [4.9, 31.85],
  ]) {
    const a = ringAt(0, 0, r, y(v), 16),
      b = ringAt(0, 0, r, y(v + 0.9), 16),
      c = ringAt(0, 0, r, y(v + 0.82), 16);
    a.forEach((p, i) => {
      const o = (i + 15) % 16;
      B.quad('plain', c[o], c[i], b[i], b[o], [p[0], 0, p[2]], IRON);
      B.box('plain', p[0], p[1] - 0.6, p[2], 0.09, 1.5, 0.09, IRON);
    });
  }
  // small black vents in a row just above the parapet
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2,
      [u, v] = [Math.sin(a), Math.cos(a)],
      at = (w, r, h) => [u * r + v * w, y(h), v * r - u * w];
    B.quad(
      'plain',
      at(-0.4, 18.25, 21.1),
      at(0.4, 18.25, 21.1),
      at(0.4, 18.1, 21.6),
      at(-0.4, 18.1, 21.6),
      [u, 0.3, v],
      '#14181c',
    );
    B.quad(
      'plain',
      at(-0.4, 18.1, 21.6),
      at(0.4, 18.1, 21.6),
      at(0.4, 17.4, 21.8),
      at(-0.4, 17.4, 21.8),
      [0, 1, 0],
      BLUEDARK,
    );
  }
  B.cyl('plain', 0, y(33.7), 0, 0.14, 6.4, '#e4e6e4', 6, 0.08);
  // the flag, flying south, the same on both faces: sky blue with a gold sun (no eagle drawn)
  const q = (x0, x1, y0, y1, z, color) =>
    B.quad('plain', [x0, y0, z], [x1, y0 - 0.12, z], [x1, y1 - 0.12, z], [x0, y1, z], [0, 0, Math.sign(z)], color);
  for (const s of [-1, 1]) {
    q(0.1, 3.7, y(38), y(39.9), s * 0.02, '#2fb4cc');
    q(1.55, 2.25, y(38.6), y(39.3), s * 0.04, '#f0c33c');
  }
}
/* an octagonal tower with its little blue dome */
function tower(B, x, z, far) {
  const n = 8,
    k = 1 / Math.cos(Math.PI / n),
    side = 2 * RT * Math.tan(Math.PI / n);
  const wall = (r, v0, v1, color, shift = 0) => {
    const a = ringAt(x, z, r * k, T + v0, n),
      b = ringAt(x, z, r * k, T + v1, n);
    for (let i = 0; i < n; i++) {
      const o = (i + n - 1) % n,
        t = (i / n) * Math.PI * 2;
      B.quad(
        far ? 'plain' : 'csmStone',
        a[o],
        a[i],
        b[i],
        b[o],
        [Math.sin(t), 0, Math.cos(t)],
        far ? '#d8cdb6' : color,
        metres(i * side + shift, v0, (i + 1) * side + shift, v1),
      );
    }
  };
  const cap = (r, v, up, color) => {
    const a = ringAt(x, z, r * k, T + v, n);
    for (let i = 0; i < n; i += 2)
      B.quad('plain', [x, T + v, z], a[i], a[(i + 1) % n], a[(i + 2) % n], [0, up, 0], color);
  };
  wall(RT, LOW - T, 18.6, STONE);
  if (!far) {
    wall(RT + 0.14, LOW - T, 0.65, GRANITE, 1);
    cap(RT + 0.14, 0.65, 1, '#b79285');
    // toothed collar
    wall(RT + 0.3, 18.05, 18.65, STONE, 0.6);
    cap(RT + 0.3, 18.05, -1, '#a79d8a');
    cap(RT + 0.3, 18.65, 1, '#d8cdb6');
    const a = ringAt(x, z, (RT + 0.28) * k, 0, n);
    for (let i = 0; i < n; i++) {
      const p = a[(i + n - 1) % n],
        q = a[i],
        t = (i / n) * Math.PI * 2;
      for (let j = 0; j < 4; j++) {
        const at = (f, y) => [p[0] + (q[0] - p[0]) * f, T + y, p[2] + (q[2] - p[2]) * f],
          tip = at((j + 0.5) / 4, 17.6);
        B.quad(
          'plain',
          at(j / 4 + 0.02, 18.05),
          at((j + 1) / 4 - 0.02, 18.05),
          tip,
          tip,
          [Math.sin(t), 0, Math.cos(t)],
          '#d5cab4',
        );
      }
      // one tall slit on each face that looks away from the building
      const nx = Math.sin(t),
        nz = Math.cos(t);
      if (nz * Math.sign(z) > 0.9 || (Math.abs(x) > 40 && nx * Math.sign(x) > 0.9)) {
        const cx = x + nx * (RT + 0.04),
          cz = z + nz * (RT + 0.04),
          w = 0.28;
        B.quad(
          'csmGlass',
          [cx - nz * w, T + 0.8, cz + nx * w],
          [cx + nz * w, T + 0.8, cz - nx * w],
          [cx + nz * w, T + 16, cz - nx * w],
          [cx - nz * w, T + 16, cz + nx * w],
          [nx, 0, nz],
          '#fff',
          uvBox(P.slit),
        );
      }
    }
  }
  const prof = [
    [3.15, 18.6],
    [3.15, 19.2],
    [3.85, 19.3],
    [3.8, 20.2],
    [2.3, 22],
    [1.2, 22.5],
    [0, 22.7],
  ].map(([r, v]) => [r, T + v]);
  dome(B, x, z, prof, 16, { far, rib: 0.07, turn: -0.1 });
  if (!far) B.box('plain', x, T + 22.7, z, 0.08, 1.1, 0.08, IRON);
}

/* ---------- terrace, steps and the garden in front ---------- */
const HALF = 15.5, // half the width of the steps
  // [z0, z1, h0, h1]: two flights and the landing between them
  FLIGHTS = [
    [28, 31.6, T, 0.25],
    [31.6, 33.2, 0.25, 0.25],
    [33.2, 36.8, 0.25, -1.7],
  ];
function stairs(B) {
  const slab = (z0, z1, top, i) => B.box('conc', 0, LOW, (z0 + z1) / 2, HALF * 2, top - LOW, z1 - z0, STEP[i % 2], 'b');
  slab(20.4, 28, T, 0);
  for (const [z0, z1, h0, h1] of FLIGHTS) {
    if (h0 === h1) {
      slab(z0, z1, h0, 0);
      continue;
    }
    const n = 11,
      d = (z1 - z0) / n;
    for (let i = 0; i < n; i++) slab(z0 + i * d, z0 + (i + 1) * d, h0 + ((h1 - h0) * (i + 1)) / (n + 1), i + 1);
  }
  // cheek walls of dark red granite and metal handrails
  for (const s of [-1, 1]) {
    const x = s * (HALF + 0.55);
    B.box('conc', x, LOW, 25, 1.1, T + 0.35 - LOW, 7, GRANITE, 'b');
    for (const [z0, z1, h0, h1] of FLIGHTS) {
      const q = (dx, z, y) => [x + dx, y, z],
        a = h0 + 0.35,
        b = h1 + 0.35;
      B.quad('conc', q(-0.55, z0, a), q(0.55, z0, a), q(0.55, z1, b), q(-0.55, z1, b), [0, 1, 0], '#b98d7e');
      for (const dx of [-0.55, 0.55])
        B.quad('conc', q(dx, z0, LOW), q(dx, z1, LOW), q(dx, z1, b), q(dx, z0, a), [dx, 0, 0], GRANITE);
    }
    B.quad(
      'conc',
      [x - 0.55, LOW, 36.8],
      [x + 0.55, LOW, 36.8],
      [x + 0.55, -1.35, 36.8],
      [x - 0.55, -1.35, 36.8],
      [0, 0, 1],
      GRANITE,
    );
    // rails: by the walls and at a third of the width
    for (const rx of [s * (HALF - 0.4), s * 5.5])
      for (const [z0, z1, h0, h1] of FLIGHTS) {
        // a square bar: seen from both sides, from above and from below
        const e = 0.035,
          at = (o, u, z, h) => [rx + o * e, h + 1 + u * e, z];
        for (const [a, b] of [
          [
            [-1, -1],
            [-1, 1],
          ],
          [
            [1, -1],
            [1, 1],
          ],
          [
            [-1, 1],
            [1, 1],
          ],
          [
            [-1, -1],
            [1, -1],
          ],
        ])
          B.quad(
            'plain',
            at(...a, z0, h0),
            at(...a, z1, h1),
            at(...b, z1, h1),
            at(...b, z0, h0),
            [a[0] + b[0], a[1] + b[1], 0],
            IRON,
          );
        const posts = h0 === h1 ? [0] : [0, 0.5];
        if (z1 > 36) posts.push(1);
        for (const k of posts) B.box('plain', rx, h0 + (h1 - h0) * k - 0.2, z0 + (z1 - z0) * k, 0.07, 1.2, 0.07, IRON);
      }
  }
}
/* a strip laid on the sloping ground, cut small so that it follows it */
function lay(B, ground, x0, x1, z0, z1, color, lift = 0.17, mat = 'conc') {
  const nx = Math.ceil((x1 - x0) / 3),
    nz = Math.ceil((z1 - z0) / 3),
    p = (i, j) => {
      const x = x0 + ((x1 - x0) * i) / nx,
        z = z0 + ((z1 - z0) * j) / nz;
      return [x, ground(x, z) + lift, z];
    };
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) B.quad(mat, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [0, 1, 0], color);
}
/* planting beds, [x0, x1, z0, z1]; the walls below come from the same list */
const BEDS = [-1, 1].flatMap((s) =>
  [
    [46, 55],
    [59, 68],
    [72, 81],
  ].map(([z0, z1]) => [Math.min(s * 5.6, s * 8.4), Math.max(s * 5.6, s * 8.4), z0, z1]),
);
function garden(B, ground, year) {
  const shrub = (x, y, z, r, color) =>
    B.lathe(
      'plain',
      x,
      z,
      [
        [r * 0.55, y],
        [r, y + r * 0.5],
        [r * 0.75, y + r * 1.1],
        [0.05, y + r * 1.45],
      ],
      7,
      color,
    );
  if (year < 2021) {
    // as in 2009: an asphalt drive round a long flower bed
    lay(B, ground, -18, 18, 38, 47, '#6f7173');
    for (const s of [-1, 1]) lay(B, ground, Math.min(s * 6, s * 13), Math.max(s * 6, s * 13), 47, 86, '#6f7173');
    lay(B, ground, -13, 13, 86, 93, '#6f7173');
    lay(B, ground, -6, 6, 47, 86, '#5c8a3c', 0.18, 'plain');
    for (const x of [-5.6, 5.1]) lay(B, ground, x, x + 0.5, 47, 86, '#efeee6', 0.21, 'plain');
    for (const [z, r] of [
      [54, 3],
      [67, 3.6],
      [79, 3],
    ])
      for (let k = 0; k < 44; k++) {
        const a = k * 2.4,
          q = r * Math.sqrt((k + 0.5) / 44),
          x = Math.sin(a) * q,
          v = z + Math.cos(a) * q * 1.3;
        shrub(x, ground(x, v), v, 0.38, k % 5 ? '#b8281f' : '#4d7a34');
      }
  } else {
    lay(B, ground, -17, 17, 37, 45, '#b6b3ab');
    lay(B, ground, -5, 5, 45, 115, '#b6b3ab');
    // darker joints across the big grey slabs
    for (let z = 47; z < 115; z += 3) lay(B, ground, -5, 5, z, z + 0.07, '#8d8a83', 0.18, 'plain');
    for (const [x0, x1, z0, z1] of BEDS) {
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        lo = Math.min(ground(x, z0), ground(x, z1), ground(x0, z), ground(x1, z)),
        top = Math.max(ground(x, z0), ground(x, z1), ground(x0, z), ground(x1, z)) + 0.6;
      // a low pale stone bed with rounded ends
      B.box('plain', x, lo - 0.2, z, x1 - x0, top - lo + 0.2, z1 - z0 - 1.6, BEDSTONE, 'b');
      for (const e of [z0 + 0.8, z1 - 0.8]) B.cyl('plain', x, lo - 0.2, e, (x1 - x0) / 2, top - lo + 0.2, BEDSTONE, 12);
      B.box('plain', x, top, z, x1 - x0 - 0.5, 0.05, z1 - z0 - 2, '#55683a', 'b');
      for (let k = 0; k < 5; k++)
        shrub(
          x + Math.sin(k * 4.1 + z0) * 0.5,
          top,
          z0 + 1.2 + k * 1.6,
          k % 2 ? 0.5 : 0.8,
          ['#5f7f32', '#7d9140', '#46672c'][(k + (x > 0)) % 3],
        );
    }
  }
  // tall grey lamps with hooked tops (round white globes before the new paving)
  for (const s of [-1, 1])
    for (const z of [44, 57, 70, 83]) {
      const x = s * (year < 2021 ? 14.5 : 9.6),
        g = ground(x, z);
      B.cyl('plain', x, g - 0.2, z, 0.13, year < 2021 ? 4.2 : 6, '#7d8286', 6, 0.09);
      if (year < 2021) {
        B.cyl('lamp', x, g + 4, z, 0.22, 0.4, '#fff', 8, 0.2);
        continue;
      }
      let a = [x, g + 5.8, z];
      for (const [dx, y] of [
        [0.15, 6.6],
        [0.6, 7.15],
        [1.25, 7.25],
        [1.9, 7.05],
      ]) {
        const b = [x - s * dx, g + y, z];
        for (const [o, h] of [
          [
            [0, 0, 0.07],
            [0, 0, 1],
          ],
          [
            [0, 0, -0.07],
            [0, 0, -1],
          ],
        ])
          B.quad(
            'plain',
            [a[0], a[1] - 0.07, a[2] + o[2]],
            [b[0], b[1] - 0.07, b[2] + o[2]],
            [b[0], b[1] + 0.07, b[2] + o[2]],
            [a[0], a[1] + 0.07, a[2] + o[2]],
            h,
            '#7d8286',
          );
        a = b;
      }
      B.box('lamp', a[0], a[1] - 0.14, z, 0.55, 0.1, 0.3, '#fff');
    }
}

/* The map's lawn runs under the steps and the paved approach, and the shared grass blades would grow up through them.
   So, once, the city is taught that these rectangles [x0, x1, z0, z1] are not lawn. */
const PAVED = [
  [-HALF - 1.1, HALF + 1.1, 20, 36.8],
  ...(YEAR < 2021
    ? [
        [-18, 18, 36.8, 47],
        [-13, -6, 47, 86],
        [6, 13, 47, 86],
        [-13, 13, 86, 93],
      ]
    : [[-17, 17, 36.8, 45], [-5, 5, 45, 115], ...BEDS]),
];
const within = (list, x, z, m) => list.some(([x0, x1, z0, z1]) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m);
/* from the world back to the museum's own x and z */
function inward(out) {
  const [ox, oz] = out(0, 0),
    [ax, az] = out(1, 0),
    c = ax - ox,
    s = oz - az;
  return (x, z) => [(x - ox) * c - (z - oz) * s, (x - ox) * s + (z - oz) * c];
}
/* Nor may the map's scattered trees grow out of the building, the terrace, the steps with their side walls or the
   paving. Called near and far, before the square plants its trees (all but the last 10 m of the alley is in one square) */
const BUILT = [[-58, 58, -23.5, 20], ...PAVED];
function clearTrees(out) {
  const [x, z] = out(0, 0),
    c = W.city?.at(x, z),
    here = inward(out);
  if (c?.d) c.d.trees = c.d.trees.filter(([a, b]) => !within(BUILT, ...here(c.x + a / 10, c.z + b / 10), 0.3));
}
const taught = new WeakSet();
function keepPavingBare(out) {
  const city = W.city;
  if (!city || taught.has(city)) return;
  taught.add(city);
  const [ox, oz] = out(0, 0),
    here = inward(out),
    on = city.on;
  city.on = function (n, x, z) {
    if (n === 'grass' && Math.abs(x - ox) < 140 && Math.abs(z - oz) < 140) {
      // half a metre more, for the width of a tuft
      if (within(PAVED, ...here(x, z), 0.4)) return false;
    }
    return on.call(this, n, x, z);
  };
}

/* Where the ground falls away, a lawn bank covers the foot of the plinth, so that only about a metre and a half of
   granite shows. Estimated: no photo of the north end. It runs along the front wings and round the north end; points
   are [x, z] on the wall, the outward direction [nx, nz], and how much of the full height (0 at the loose ends) */
function around(cx, cz, from, to) {
  return Array.from({ length: 6 }, (_, i) => {
    const t = from + ((to - from) * i) / 5,
      nx = -Math.sin(t),
      nz = Math.cos(t);
    return [cx + nx * 3.7, cz + nz * 3.7, nx, nz, 1];
  });
}
function along(x0, z0, x1, z1, nx, nz, w0 = 1, w1 = 1) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    n = Math.ceil(l / 2.5);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    // a loose end comes down over its last 6 m
    const w = Math.min(1, w0 + (t * l) / 6, w1 + ((1 - t) * l) / 6);
    return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz, w];
  });
}
const BANKS = [
  [
    ...along(-20.4, 19.8, -51, 19.8, 0, 1, 0, 1),
    ...around(-54.3, 18.4, -0.7, Math.PI / 2),
    ...along(-55.6, 15.6, -55.6, -17, -1, 0),
    ...around(-54.3, -19.8, Math.PI / 2, Math.PI + 0.7),
    ...along(-51, -20.9, -20.4, -20.9, 0, -1, 1, 0),
  ],
  along(20.4, 19.8, 51, 19.8, 0, 1, 0, 1),
];
/* the top against the wall and the foot out on the lawn, or null where the ground is high enough by itself */
function slope(ground, [x, z, nx, nz, w]) {
  const g = ground(x, z),
    rise = Math.max(0, T - 1.3 - g - KERB) * w,
    reach = rise * 2.2,
    fx = x + nx * reach,
    fz = z + nz * reach;
  return { rise, top: [x, g + KERB + rise, z], foot: [fx, ground(fx, fz) + KERB - 0.04, fz] };
}
function banks(B, ground, out) {
  const uv = (p) => out(p[0], p[2]).map((v) => v / 4);
  for (const line of BANKS)
    for (let i = 0; i + 1 < line.length; i++) {
      const a = slope(ground, line[i]),
        b = slope(ground, line[i + 1]);
      if (a.rise < 0.02 && b.rise < 0.02) continue;
      // the lawn's own material and colour
      const q = [a.top, b.top, b.foot, a.foot];
      B.quad('grass', ...q, [0, 1, 0], '#fff', q.flatMap(uv));
    }
}
/* ---------- the whole ---------- */
/* the flat roof, over the footprint without its towers */
function flatRoof(B, y, mat) {
  const q = (x0, x1, z0, z1) => B.quad(mat, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], '#8b8c88');
  q(-55.6, 55.6, -20.9, 19.7);
  q(-12.2, 12.2, 19.7, 23);
  for (const s of [-1, 1])
    B.quad(
      mat,
      [s * 12.2, y, 23],
      [s * ATTIC_END[0], y, ATTIC_END[1]],
      [s * ATTIC_END[0], y, 19.7],
      [s * 12.2, y, 19.7],
      [0, 1, 0],
      '#8b8c88',
    );
}
function build(B, { ground, year, out }) {
  keepPavingBare(out);
  clearTrees(out);
  entrance(B);
  // wings, back and ends, going round
  bays(B, -51.4, 19.7, -20.8, 19.7, 5);
  bays(B, 20.8, 19.7, 51.4, 19.7, 5);
  bays(B, 55.6, 15.6, 55.6, -17, 5);
  bays(B, 51.4, -20.9, 20.8, -20.9, 5);
  bays(B, 14.8, -20.9, -14.8, -20.9, 5);
  bays(B, -20.8, -20.9, -51.4, -20.9, 5);
  bays(B, -55.6, -17, -55.6, 15.6, 5);
  for (const x of TOWER_X) for (const z of TOWER_Z) tower(B, x, z);
  flatRoof(B, T + 18.3, 'plain');
  crown(B);
  stairs(B);
  banks(B, ground, out);
  garden(B, ground, year);
}
/* from a distance: the same outline and colours, no detail */
function far(B, { ground, out }) {
  clearTrees(out);
  banks(B, ground, out);
  const walls = [
    [-51, 18.8, -14.5, 18.8],
    [-15.3, 20.3, -14.5, 21.4],
    [-14.5, 21.4, 14.5, 21.4],
    [14.5, 21.4, 15.3, 20.3],
    [14.5, 18.8, 51, 18.8],
    [54.9, 15.6, 54.9, -17],
    [51, -20.2, -51, -20.2],
    [-54.9, -17, -54.9, 15.6],
  ];
  for (const w of walls) {
    const f = frame(...w);
    const q = (s0, s1, d, y0, y1, color) =>
      B.quad('plain', f.at(s0, d, y0), f.at(s1, d, y0), f.at(s1, d, y1), f.at(s0, d, y1), f.n, color);
    q(0, f.l, 0, LOW - T, 0.3, '#8a675c');
    q(0, f.l, 0, 0.3, CORNICE, '#c3b9a5');
    for (let s = 1.5; s < f.l - 1; s += 3) q(s, s + 1.6, 0.1, 0.8, 12.6, '#ded3bc');
  }
  for (const [ax, az, bx, bz] of [
    [-51, 19.7, -14.5, 19.7],
    [-ATTIC_END[0], ATTIC_END[1], -12.2, 23],
    [-12.2, 23, 12.2, 23],
    [12.2, 23, ...ATTIC_END],
    [14.5, 19.7, 51, 19.7],
    [55.6, 15.6, 55.6, -17],
    [51, -20.9, -51, -20.9],
    [-55.6, -17, -55.6, 15.6],
  ]) {
    const f = frame(ax, az, bx, bz);
    B.quad('plain', f.at(0, 0, CORNICE), f.at(f.l, 0, CORNICE), f.at(f.l, 0, EDGE), f.at(0, 0, EDGE), f.n, '#ddd2bb');
  }
  for (const x of TOWER_X) for (const z of TOWER_Z) tower(B, x, z, true);
  flatRoof(B, T + 18.3, 'plain');
  crown(B, true);
  B.box('plain', 0, LOW, 28, HALF * 2, T - LOW - 1.6, 17, '#a98c80', 'b');
}

/* lines you bump into round an octagonal tower */
const octagon = (x, z) => {
  const r = (RT + 0.1) / Math.cos(Math.PI / 8),
    p = Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      return [x + Math.sin(a) * r, z + Math.cos(a) * r];
    });
  return p.map((a, i) => [...a, ...p[(i + 1) % 8]]);
};
const WALLS = [
  // the granite either side of the portal, and the doors between
  [-16, 22.8, -4.7, 22.8],
  [4.7, 22.8, 16, 22.8],
  [-4.8, 21.7, 4.8, 21.7],
  [-51, 19.3, -20.8, 19.3],
  [20.8, 19.3, 51, 19.3],
  // back and ends
  [-51, -20.6, 51, -20.6],
  [55.2, -17, 55.2, 15.6],
  [-55.2, -17, -55.2, 15.6],
  ...TOWER_X.flatMap((x) => TOWER_Z.flatMap((z) => octagon(x, z))),
  // the cheek walls of the terrace and steps
  ...[-1, 1].map((s) => [s * (HALF + 0.5), 21.5, s * (HALF + 0.5), 36.8]),
  // the planting beds of today
  ...(YEAR < 2021 ? [] : BEDS).flatMap(([x0, x1, z0, z1]) => [
    [x0 + 0.4, z0 + 0.6, x0 + 0.4, z1 - 0.6],
    [x1 - 0.4, z0 + 0.6, x1 - 0.4, z1 - 0.6],
  ]),
];
export default {
  id: 'central-state-museum',
  from: 1985,
  x: 617.6,
  z: 2206.6,
  yaw: -1.4835, // the front faces 265 degrees
  skins: Object.fromEntries(
    ['w444574821', ...Array.from({ length: 9 }, (_, i) => 'w' + (1368115110 + i))].map((id) => [id, null]),
  ),
  facades: { csmStone: stone, csmRoof: seams, csmGlass: sheet },
  floors: [
    { x0: -HALF, x1: HALF, z0: 20.4, z1: 28, h0: T, h1: T },
    ...FLIGHTS.map(([z0, z1, h0, h1]) => ({ x0: -HALF, x1: HALF, z0, z1, h0, h1 })),
  ],
  /* asked for once the heights are known: nobody walks into the earth of the bank */
  get walls() {
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw),
      ground = (x, z) => H(this.x + x * c + z * s, this.z - x * s + z * c) - this.base;
    const feet = BANKS.flatMap((line) => {
      const p = line.map((q) => slope(ground, q));
      return p.slice(1).flatMap((b, i) => {
        const a = p[i];
        return Math.max(a.rise, b.rise) < 0.6 ? [] : [[a.foot[0], a.foot[2], b.foot[0], b.foot[2]]];
      });
    });
    return [...WALLS, ...feet];
  },
  build,
  far,
};
