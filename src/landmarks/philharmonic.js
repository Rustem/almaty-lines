/* The Zhambyl Philharmonic (Kaldayakov 35 / Tole Bi 21, 1933-36) and the State Puppet Theatre (Pushkin 63), two
   buildings about 700 m apart. See docs/sights/philharmonic.md. Footprints are OpenStreetMap's.
   Philharmonic frame: origin in the middle of the loggia front, x east, z south towards Tole Bi.
   Theatre frame: origin in the middle of the wooden front, x north, z east towards Pushkin street.
   ESTIMATED, Philharmonic: that the main front is the south one, every height, the loggia's proportions, all windows,
   the attic and the relief's design, the other faces, the statue's pose, the stele and the fountain. There is no photo
   of the whole building; only the stone, the string course, cornice and lion heads are from a photo.
   Theatre: heights scaled from the door, the back and ends, the cartoon figures (our own), the look before 2013, all night lighting,
   the north end of the steps and their second balustrade (the photo stops before it). */
import { ShapeUtils, Vector2 } from 'three';
import { glass, lit, part } from '../city.js';
import { W } from '../world.js';
import { YEAR } from '../era.js';

/* ---------- painted sheets ---------- */
let seed = 11;
const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

/* pale blocks of about 1 x 0.6 m with thin recessed joints and a speckled face, mw x mh metres on the sheet */
function blocks(g, W, H, mw, mh) {
  g.fillStyle = '#cbbfa5';
  g.fillRect(0, 0, W, H);
  const sw = W / mw,
    rows = Math.round(mh / 0.6),
    sh = H / rows;
  for (let r = 0; r < rows; r++)
    for (let i = -1; i < mw; i++) {
      const x = (i + (r % 2) * 0.5) * sw,
        k = rnd();
      g.fillStyle = k < 0.5 ? `rgba(255,250,235,${k * 0.3})` : `rgba(90,75,55,${(k - 0.5) * 0.24})`;
      g.fillRect(x, r * sh, sw, sh);
      part(g, 'rgba(111,103,90,.55)', 80, x, r * sh, sw, 1.4);
      part(g, 'rgba(111,103,90,.55)', 80, x, r * sh, 1.4, sh);
    }
  for (let i = 0; i < 4200; i++) {
    g.fillStyle = rnd() < 0.55 ? 'rgba(80,68,52,.22)' : 'rgba(255,250,238,.3)';
    g.fillRect(rnd() * W, rnd() * H, 1.4, 1.4);
  }
}
const stoneSheet = (g, e, W, H) => blocks(g, W, H, 8, 6);
/* two bays of 4 m, from the ground to 15 m: three storeys of tall windows above a raised base */
function wallSheet(g, e, W, H) {
  blocks(g, W, H, 8, 15);
  const mx = W / 8,
    my = H / 15;
  for (const c of [2, 6])
    for (const [y0, y1, p] of [
      [1.9, 4.1, 0.35],
      [5.3, 8.6, 0.5],
      [9.4, 11.2, 0.3],
    ]) {
      const x = (c - 0.75) * mx,
        w = 1.5 * mx,
        y = H - y1 * my,
        h = (y1 - y0) * my;
      part(g, '#dbd1bb', 185, x - 6, y - 6, w + 12, h + 10);
      part(g, '#ded4be', 200, x - 9, y + h + 3, w + 18, 5);
      glass(g, x, y, w, h, '#6d5a48', 2);
      part(g, '#6d5a48', 90, x, y + h * 0.62, w, 2);
      lit(e, x, y, w, h, p);
    }
}
/* the back wall of the loggia, 14 x 10 m: three tall doors with windows above, warm light at night */
function loggiaSheet(g, e, W, H) {
  blocks(g, W, H, 14, 10);
  const mx = W / 14,
    my = H / 10;
  const q = e.createLinearGradient(0, H, 0, 0);
  q.addColorStop(0, '#2a1c0c');
  q.addColorStop(0.7, '#5c4022');
  q.addColorStop(1, '#3a2814');
  e.fillStyle = q;
  e.fillRect(0, 0, W, H);
  for (const c of [1.9, 7, 12.1]) {
    const x = (c - 1.25) * mx,
      w = 2.5 * mx;
    part(g, '#ded4be', 200, x - 9, H - 4.7 * my, w + 18, 4.7 * my);
    part(g, '#ded4be', 215, x - 16, H - 5 * my, w + 32, 0.3 * my);
    glass(g, x, H - 4.4 * my, w, 4.4 * my, '#5a3a24', 4);
    part(g, '#5a3a24', 120, x, H - 3.2 * my, w, 5);
    part(g, '#6b4830', 120, x, H - 1.1 * my, w, 1.1 * my);
    lit(e, x, H - 4.4 * my, w, 4.4 * my, 1);
    glass(g, x + 6, H - 8.6 * my, w - 12, 2.6 * my, '#6d5a48', 3);
    lit(e, x + 6, H - 8.6 * my, w - 12, 2.6 * my, 0.8);
  }
}
/* a plain figure in low relief: no face, a long coat, sometimes a tall hat or a dombra */
function figure(g, x, y, s, hat, dombra, lean) {
  const blob = (c, v, pts) => {
    g.fillStyle = c;
    g.beginPath();
    pts.forEach(([a, b], i) =>
      i ? g.lineTo(x + (a + lean * b) * s, y - b * s) : g.moveTo(x + (a + lean * b) * s, y - b * s),
    );
    g.fill();
    part(g, c, v, x + (lean * 40 - 6) * s, y - 46 * s, 12 * s, 36 * s);
  };
  blob('#c6ba9e', 190, [
    [-22, 0],
    [-10, 52],
    [10, 52],
    [22, 0],
  ]);
  g.fillStyle = '#cbbfa3';
  g.beginPath();
  g.arc(x + lean * 61 * s, y - 61 * s, 8.5 * s, 0, 7);
  g.fill();
  if (hat) {
    g.beginPath();
    g.moveTo(x + (lean * 68 - 10) * s, y - 67 * s);
    g.lineTo(x + lean * 84 * s, y - 86 * s);
    g.lineTo(x + (lean * 68 + 10) * s, y - 67 * s);
    g.fill();
  }
  g.strokeStyle = '#8f836a';
  g.lineWidth = 2.5 * s;
  g.stroke();
  if (dombra) {
    g.fillStyle = '#a8997a';
    g.beginPath();
    g.ellipse(x - 2 * s, y - 24 * s, 11 * s, 9 * s, -0.5, 0, 7);
    g.fill();
    g.strokeStyle = '#8b7c5f';
    g.lineWidth = 4 * s;
    g.beginPath();
    g.moveTo(x, y - 27 * s);
    g.lineTo(x + 30 * s, y - 50 * s);
    g.stroke();
  }
}
/* the panel over the loggia, 13 x 2.6 m: a row of musicians and listeners */
function reliefSheet(g, e, W, H) {
  g.fillStyle = '#b0a489';
  g.fillRect(0, 0, W, H);
  // the sheet is stretched five times more along than up: draw in metres-square units
  g.save();
  g.scale(1 / 5, 1);
  const L = W * 5,
    s = H / 98;
  for (let i = 0; i < 11; i++) {
    const x = (L * (i + 0.7)) / 11.4,
      mid = Math.abs(i - 5),
      k = s * (i === 5 ? 1.08 : mid % 2 ? 0.84 : 0.95);
    figure(g, x, H * 0.95, k, i % 3 === 0, i % 2 === 1, (i < 5 ? 1 : i > 5 ? -1 : 0) * 0.09);
  }
  g.restore();
  part(g, '#d5cab1', 210, 0, 0, W, H * 0.05);
  part(g, '#d5cab1', 210, 0, H * 0.95, W, H * 0.05);
}
/* half-round brown logs, 2 x 2 m: ten courses */
function logSheet(g, e, W, H) {
  const n = 10,
    h = H / n;
  for (let i = 0; i < n; i++) {
    const q = g.createLinearGradient(0, i * h, 0, (i + 1) * h);
    q.addColorStop(0, '#76675f');
    q.addColorStop(0.3, '#917f75');
    q.addColorStop(0.6, '#7d6d65');
    q.addColorStop(0.9, '#5d504a');
    q.addColorStop(1, '#3c332f');
    g.fillStyle = q;
    g.fillRect(0, i * h, W, h);
    for (let k = 0; k < 8; k++) part(g, q, [60, 140, 185, 210, 220, 200, 150, 70][k], 0, i * h + (k * h) / 8, W, h / 8);
    g.fillStyle = q;
    g.fillRect(0, i * h, W, h);
  }
}
/* the five windows of the wooden house side by side: three upstairs (the middle one of three lights), two below.
   Each has its own brown glazing bars and its own warm light at night: [lights across, transom, brightness, curtain] */
const CASES = [
  [2, 0.36, 0.5, 0.3],
  [3, 0.36, 0.62, 0.2],
  [2, 0.36, 0.3, 0.36],
  [2, 0.27, 0.42, 0.26],
  [2, 0.27, 0.56, 0.2],
];
function caseSheet(g, e, W, H) {
  const cw = W / CASES.length;
  // one call for the reflective mask (its upright bars fall between the windows), our own light instead of lit()
  glass(g, 4, 4, W - 8, H - 8, '#584840', CASES.length);
  CASES.forEach(([n, transom, bright, cloth], k) => {
    const x = k * cw + 5,
      w = cw - 10,
      day = g.createLinearGradient(x, 0, x + w * 0.5, H);
    day.addColorStop(0, '#5d6870');
    day.addColorStop(0.5, '#333c42');
    day.addColorStop(1, '#20262a');
    g.fillStyle = day;
    g.fillRect(x, 5, w, H - 10);
    // a lamp somewhere in the room, brightest at the upper middle, and curtains drawn to the sides
    const cx = x + w * (0.35 + 0.3 * rnd()),
      room = e.createRadialGradient(cx, H * 0.3, 4, cx, H * 0.4, H * 0.75);
    room.addColorStop(0, `rgba(255,190,112,${bright})`);
    room.addColorStop(0.45, `rgba(236,150,74,${bright * 0.72})`);
    room.addColorStop(1, `rgba(150,78,34,${bright * 0.5})`);
    e.fillStyle = room;
    e.fillRect(x, 5, w, H - 10);
    for (const a of [x, x + w * (1 - cloth)]) {
      g.fillStyle = 'rgba(205,190,165,.3)';
      g.fillRect(a, 5, w * cloth, H - 10);
      e.fillStyle = 'rgba(60,20,4,.42)';
      e.fillRect(a, 5, w * cloth, H - 10);
    }
    const bar = (a, b, c, d) => {
      part(g, '#584840', 110, a, b, c, d);
      e.fillStyle = '#000';
      e.fillRect(a, b, c, d);
    };
    for (let i = 1; i < n; i++) bar(x + (w * i) / n - 2.5, 5, 5, H - 10);
    bar(x, H * transom - 7, w, 14);
    bar(k * cw, 0, 5, H);
    bar(x + w, 0, 5, H);
    bar(k * cw, 0, cw, 12);
    bar(k * cw, H - 12, cw, 12);
  });
}
/* the glass wing: nine panes of 2 m by eleven rows. Curtains, red columns, orange panels with figures of our own */
const PANES = 9,
  ROWS = 11;
function wingSheet(g, e, W, H) {
  const pw = W / PANES,
    ph = H / ROWS;
  const night = e.createLinearGradient(0, H, 0, 0);
  // the foyer behind the glass: dim and warm below, nearly dark in the upper rows (night lighting is estimated)
  night.addColorStop(0, '#4a3018');
  night.addColorStop(0.55, '#2c1f16');
  night.addColorStop(0.8, '#14151a');
  night.addColorStop(1, '#0d1016');
  e.fillStyle = night;
  e.fillRect(0, 0, W, H);
  // one call for the reflective mask (its one bar falls on a mullion), then our own paint over it
  glass(g, 3, 0, W - 6, ph * 10, '#3c4248', 1);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#c3d3de');
  sky.addColorStop(0.35, '#92a9b6');
  sky.addColorStop(0.7, '#596a72');
  sky.addColorStop(1, '#46525a');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // every pane catches the light a little differently; bare trees mirrored in them
  for (let i = 0; i < PANES; i++)
    for (let j = 0; j < ROWS; j++) {
      const k = rnd() - 0.5;
      g.fillStyle = k > 0 ? `rgba(235,244,250,${k * 0.3})` : `rgba(20,30,40,${-k * 0.25})`;
      g.fillRect(i * pw, j * ph, pw, ph);
    }
  g.strokeStyle = 'rgba(60,55,50,.28)';
  for (let i = 0; i < 9; i++) {
    const tree = (x, y, a, l, w) => {
      const x1 = x + Math.sin(a) * l,
        y1 = y - Math.cos(a) * l;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x1, y1);
      g.stroke();
      if (w > 0.7) for (const d of [-0.5, 0.1, 0.6]) tree(x1, y1, a + d + rnd() * 0.3, l * 0.68, w * 0.55);
    };
    tree((i + rnd()) * pw, H * 0.6, 0, H * 0.13, 4);
  }
  // at night a part of the sheet glows in its own colours, dimmed by `tint`
  const glow = (x, y, w, h, tint) => {
    const k = g.canvas.width / W;
    e.drawImage(g.canvas, x * k, y * k, w * k, h * k, x, y, w, h);
    e.globalCompositeOperation = 'multiply';
    e.fillStyle = tint;
    e.fillRect(x, y, w, h);
    e.globalCompositeOperation = 'source-over';
  };
  // teal festoon curtains behind the lower rows: deep soft swags gathered on upright cords, three to a pane.
  // A texel is about 2.4 times as wide on the wall as it is high, so they are drawn in square units and stretched
  const tall = (ph / 0.65 / pw) * 1.94;
  const drape = (x0, x1, y0, y1) => {
    g.save();
    g.beginPath();
    g.rect(x0, y0, x1 - x0, y1 - y0);
    g.clip();
    g.fillStyle = '#2b7a69';
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.scale(1, tall);
    const col = pw / 3,
      tier = col * 0.5,
      top = y0 / tall,
      bottom = y1 / tall;
    g.lineCap = 'round';
    for (let x = x0, i = 0; x < x1 - 1; x += col, i++) {
      for (let y = top - col + ((i * 7) % 5) * 0.9; y < bottom + col; y += tier) {
        const sag = col * (0.62 + rnd() * 0.3),
          dip = y + (rnd() - 0.5) * 3.5,
          lean = (rnd() - 0.5) * col * 0.3;
        g.globalAlpha = 0.45 + rnd() * 0.55;
        // a soft fold: a wide faint shadow under a narrow lit edge, running up into the cords at both ends
        for (const [c, dy, w] of [
          ['rgba(8,50,44,.5)', 2.4, 3.6],
          ['rgba(96,176,154,.45)', 0, 2.4],
          ['rgba(182,228,212,.35)', -0.5, 0.9],
        ]) {
          g.strokeStyle = c;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(x, dip + dy - sag * 0.5);
          g.bezierCurveTo(
            x + col * 0.2 + lean,
            dip + dy + sag * 0.55,
            x + col * 0.8 + lean,
            dip + dy + sag * 0.55,
            x + col,
            dip + dy - sag * 0.5,
          );
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      // the hanging length catches the light unevenly, column by column
      g.fillStyle = i % 2 ? `rgba(190,235,220,${rnd() * 0.14})` : `rgba(4,34,30,${rnd() * 0.22})`;
      g.fillRect(x, top, col, bottom - top);
      const q = g.createLinearGradient(x - col * 0.2, 0, x + col * 0.2, 0);
      q.addColorStop(0, 'rgba(8,48,42,0)');
      q.addColorStop(0.5, 'rgba(8,48,42,.6)');
      q.addColorStop(1, 'rgba(8,48,42,0)');
      g.fillStyle = q;
      g.fillRect(x - col * 0.2, top, col * 0.4, bottom - top);
    }
    g.restore();
  };
  drape(0, pw * 6, ph * 6, ph * 10);
  // lamps behind the cloth: brighter low down
  const behind = e.createLinearGradient(0, ph * 6, 0, ph * 10);
  behind.addColorStop(0, '#6c8c84');
  behind.addColorStop(1, '#d8fff2');
  glow(0, ph * 6, pw * 6, ph * 4, behind);
  // red-pink columns near the house
  for (const i of [6.3, 8.1]) {
    g.fillStyle = 'rgba(216,57,74,.85)';
    g.fillRect(i * pw, ph * 3, pw * 0.42, ph * 8);
    const red = e.createLinearGradient(0, ph * 3, 0, H);
    red.addColorStop(0, '#6a141f');
    red.addColorStop(1, '#d0283c');
    e.fillStyle = red;
    e.fillRect(i * pw, ph * 3, pw * 0.42, ph * 8);
  }
  // orange panels, one pane wide and two high
  const panel = (i, j, kind) => {
    const x = i * pw,
      y = j * ph,
      w = pw,
      h = ph * 2;
    g.fillStyle = 'rgba(200,98,47,.95)';
    g.fillRect(x, y, w, h);
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.scale(w / 100, h / 66);
    const dot = (c, a, b, rx, ry = rx, t = 0) => {
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(a, b, rx, ry, t, 0, 7);
      g.fill();
    };
    const tri = (c, p) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(p[2], p[3]);
      g.lineTo(p[4], p[5]);
      g.fill();
    };
    if (kind === 0) {
      // a child on a flying carpet
      tri('#2d4f9e', [-30, 12, 32, 8, 18, 24]);
      tri('#2d4f9e', [-30, 12, 18, 24, -18, 24]);
      tri('#2f8a78', [-10, 14, 0, -8, 12, 14]);
      dot('#f0c9a0', 1, -13, 8);
      dot('#2a1a14', 1, -19, 9, 4);
    } else if (kind === 1) {
      // a hare running
      dot('#f2ead8', 0, 6, 18, 11, -0.3);
      dot('#f2ead8', 16, -8, 9);
      dot('#f2ead8', 14, -22, 3, 10, -0.3);
      dot('#f2ead8', 22, -21, 3, 10, 0.3);
      dot('#222', 19, -9, 1.8);
      dot('#e0c060', -17, 18, 9, 3, 0.4);
    } else if (kind === 2) {
      // a girl with a tall white hat and a wide skirt
      tri('#f4f0e4', [-24, 22, 0, -6, 24, 22]);
      tri('#b7424c', [-9, 6, 0, -10, 9, 6]);
      dot('#f0c9a0', 0, -13, 7);
      tri('#f4f0e4', [-8, -18, 0, -32, 8, -18]);
    } else {
      // a round yellow bird
      dot('#f0c23c', 0, 4, 19, 16);
      dot('#f0c23c', 12, -12, 10);
      tri('#c8441f', [20, -14, 34, -10, 20, -7]);
      dot('#222', 15, -14, 2);
      dot('#d99a20', -6, 6, 11, 7, 0.5);
    }
    g.restore();
    glow(x, y, w, h, '#b4a496');
    g.fillStyle = '#262a2e';
    g.fillRect(x, y + h / 2, w, 2);
  };
  panel(1, 3, 3);
  panel(2, 6, 1);
  panel(4, 4, 2);
  panel(6, 6, 0);
  panel(7, 3, 0);
  panel(0, 7, 2);
  panel(8, 8, 1);
}

/* ---------- shapes ---------- */
const UP = [0, 1, 0];
/* a wall from a to b ([x, z]) facing n; u and v in metres over the sheet's size */
function sheet(B, mat, a, b, n, y0, y1, color = '#fff', tw = 8, th = 6, u0 = 0, v0 = y0 / th, v1 = y1 / th) {
  const u1 = u0 + Math.hypot(b[0] - a[0], b[1] - a[1]) / tw;
  B.quad(mat, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [n[0], 0, n[1]], color, [
    u0,
    v0,
    u1,
    v0,
    u1,
    v1,
    u0,
    v1,
  ]);
}
function cap(B, ring, y, color) {
  const pts = ring.map((p) => new Vector2(p[0], p[1]));
  for (const f of ShapeUtils.triangulateShape(pts, [])) {
    const [a, b, c] = f.map((i) => [ring[i][0], y, ring[i][1]]);
    B.quad('plain', a, b, c, c, UP, color);
  }
}
/* the edges of a ring with their outward directions */
function edges(ring) {
  let area = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  });
  const s = area > 0 ? 1 : -1;
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return { a, b, l, t, n: [t[1] * s, -t[0] * s] };
  });
}
/* a prism standing d proud of an edge, from s0 to s1 metres along it */
function band(B, E, s0, s1, d, y0, y1, color) {
  const p = (s, o) => [E.a[0] + E.t[0] * s + E.n[0] * o, E.a[1] + E.t[1] * s + E.n[1] * o];
  const q = (a, b, c, d2, h) => B.quad('plain', a, b, c, d2, h, color);
  const at = (s, o, y) => {
    const [x, z] = p(s, o);
    return [x, y, z];
  };
  q(at(s0, d, y0), at(s1, d, y0), at(s1, d, y1), at(s0, d, y1), [E.n[0], 0, E.n[1]]);
  q(at(s0, 0, y1), at(s1, 0, y1), at(s1, d, y1), at(s0, d, y1), UP);
  q(at(s0, 0, y0), at(s1, 0, y0), at(s1, d, y0), at(s0, d, y0), [0, -1, 0]);
  q(at(s0, 0, y0), at(s0, d, y0), at(s0, d, y1), at(s0, 0, y1), [-E.t[0], 0, -E.t[1]]);
  q(at(s1, 0, y0), at(s1, d, y0), at(s1, d, y1), at(s1, 0, y1), [E.t[0], 0, E.t[1]]);
}

/* ====================== the Philharmonic ====================== */
const PX = 1210.35,
  PZ = -39.4,
  PYAW = 0.0652,
  PC = Math.cos(PYAW),
  PS = Math.sin(PYAW);
const loc = ([x, z]) => [(x - PX) * PC - (z - PZ) * PS, (x - PX) * PS + (z - PZ) * PC];
/* OpenStreetMap way 50648311, cut into the east block and the lower west arm */
const EAST = [
  [1186.8, -59.6],
  [1185.3, -82.2],
  [1182.8, -82],
  [1182.5, -86.4],
  [1178, -86.1],
  [1177.3, -96.7],
  [1184.3, -97.2],
  [1182.7, -120.5],
  [1225.9, -123.3],
  [1227.3, -102.4],
  [1231.8, -102.6],
  [1232.4, -93.8],
  [1236.3, -94.1],
  [1238.3, -65.5],
  [1235.3, -65.3],
  [1236.3, -50.6],
  [1231.4, -50.3],
  [1231.7, -45.2],
  [1222.3, -44.6],
  [1222.6, -40.2], // 19: the east corner of the projection
  [1198.1, -38.6],
  [1197.8, -42.7],
  [1189.9, -42.2],
  [1189.8, -44.2],
  [1186.4, -44],
].map(loc);
const WEST = [
  [1130.6, -70.1],
  [1148.8, -71],
  [1149.2, -65.8],
  [1171.4, -67.3],
  [1172, -58.6],
  [1186.8, -59.6],
  [1186.4, -44], // 6: the edge to here lies inside the east block
  [1186.3, -46.6],
  [1168.4, -45.4],
  [1168.6, -41.3],
  [1152.3, -40.2],
  [1152.1, -43.3],
  [1132.5, -41.7],
].map(loc);
const FRONT = 19, // the edge of EAST that is the loggia front
  INNER = 5; // the edge of WEST that is not drawn

const T = 1.2, // the top of the stylobate
  HALF = 12.27, // half the projection
  LOG = 7, // half the loggia
  DEEP = -6,
  CEIL = T + 10,
  TOPE = 15,
  TOPW = 13,
  PILLARS = [-2.6, 2.6];

/* string course, deep stepped cornice and low parapet along one edge; top is the cornice line */
function crown(B, E, top, C) {
  band(B, E, -0.3, E.l + 0.3, 0.3, top - 3.1, top - 2.65, C.trim);
  band(B, E, -0.35, E.l + 0.35, 0.35, top - 1, top - 0.65, C.shade);
  band(B, E, -0.65, E.l + 0.65, 0.65, top - 0.65, top - 0.3, C.trim);
  band(B, E, -0.95, E.l + 0.95, 0.95, top - 0.3, top + 0.2, C.pale);
  band(B, E, 0, E.l, 0.04, top + 0.2, top + 0.7, C.trim);
}
function wing(B, ring, top, C, skip) {
  edges(ring).forEach((E, i) => {
    if (i === skip) return;
    const front = ring === EAST && i === FRONT;
    if (!front) {
      const bays = Math.round(E.l / 4);
      if (bays >= 1) {
        // the window sheet reaches from the ground to the cornice, whatever the height
        sheet(B, 'phWall', E.a, E.b, E.n, 0, top, C.wall, (E.l / bays) * 2, top, 0, 0, 1);
        for (let k = 0; k <= bays; k++) {
          const s = Math.min(E.l - 0.3, Math.max(0.3, (E.l * k) / bays));
          band(B, E, s - 0.28, s + 0.28, 0.16, T, top - 3.1, C.pale);
        }
      } else sheet(B, 'phStone', E.a, E.b, E.n, 0, top, C.wall);
      band(B, E, -0.18, E.l + 0.18, 0.18, -1, T, C.base);
      band(B, E, -0.22, E.l + 0.22, 0.22, T - 0.12, T + 0.05, C.trim);
      crown(B, E, top, C);
    }
    // the parapet's back face, seen from above
    sheet(B, 'phStone', E.a, E.b, [-E.n[0], -E.n[1]], top, top + 0.7, C.wall);
  });
  cap(B, ring, top + 0.05, C.roof);
}
/* a square relief of a lion's head, built out in facets: mane, brow, muzzle */
function lion(B, x, y, z) {
  const c = '#b3a283',
    d = '#8d7e63',
    l = '#c4b496';
  B.box('plain', x, y - 0.62, z + 0.05, 1.24, 1.24, 0.1, l);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2,
      p = (r, t, o) => [x + Math.sin(a + t) * r, y + Math.cos(a + t) * r, z + o];
    B.quad(
      'plain',
      p(0.25, -0.35, 0.24),
      p(0.55, -0.1, 0.13),
      p(0.55, 0.18, 0.13),
      p(0.25, 0.35, 0.24),
      [0, 0, 1],
      k % 2 ? c : d,
    );
  }
  B.box('plain', x, y - 0.3, z + 0.18, 0.5, 0.6, 0.14, c);
  B.box('plain', x, y + 0.14, z + 0.3, 0.52, 0.12, 0.14, l);
  for (const s of [-1, 1]) {
    B.box('plain', x + s * 0.13, y + 0.05, z + 0.32, 0.1, 0.07, 0.04, '#4d4334');
    B.box('plain', x + s * 0.23, y + 0.3, z + 0.18, 0.14, 0.16, 0.16, c);
  }
  B.box('plain', x, y - 0.13, z + 0.34, 0.16, 0.26, 0.12, l);
  B.box('plain', x, y - 0.27, z + 0.33, 0.36, 0.14, 0.16, c);
  B.box('plain', x, y - 0.3, z + 0.42, 0.24, 0.05, 0.02, '#4d4334');
}

function portico(B, C) {
  // the two solid ends of the projection, a column of windows in each
  for (const s of [-1, 1]) {
    const a = s < 0 ? -HALF : LOG,
      b = a + (HALF - LOG);
    sheet(B, 'phWall', [a, 0], [b, 0], [0, 1], 0, TOPE, C.wall, (HALF - LOG) * 2, TOPE, 0, 0, 1);
    for (const x of [a + 0.3, b - 0.3]) B.box('plain', x, T, 0.06, 0.6, TOPE - 3.1 - T, 0.18, C.pale);
    B.box('plain', (a + b) / 2, -1, 0.04, HALF - LOG, 1 + T, 0.3, C.base);
    lion(B, s * (LOG + HALF) * 0.5, TOPE - 1.83, 0);
    // the inner side of the loggia
    sheet(B, 'phStone', [s * LOG, DEEP], [s * LOG, 0], [-s, 0], T, CEIL + 0.4, C.wall);
    for (const z of [-4.4, -2.6]) B.box('plain', s * (LOG - 0.08), T, z, 0.16, CEIL - T - 0.8, 0.45, C.pale);
    B.box('plain', s * (LOG - 0.13), CEIL - 0.8, DEEP / 2, 0.26, 0.3, -DEEP, C.trim);
  }
  sheet(B, 'phLoggia', [-LOG, DEEP], [LOG, DEEP], [0, 1], T, CEIL + 0.4, C.wall, LOG * 2, CEIL + 0.4 - T, 0, 0, 1);
  B.quad(
    'plain',
    [-LOG, T + 0.01, DEEP],
    [LOG, T + 0.01, DEEP],
    [LOG, T + 0.01, 0],
    [-LOG, T + 0.01, 0],
    UP,
    '#8e7b70',
  );
  // the pillars: two square shafts of big blocks, with a plain foot and a thin neck
  for (const x of PILLARS) {
    const h = 0.65;
    sheet(B, 'phStone', [x - h, 0], [x + h, 0], [0, 1], T, CEIL, C.wall, 2.6, 6, 0.1);
    sheet(B, 'phStone', [x - h, -2 * h], [x + h, -2 * h], [0, -1], T, CEIL, C.wall, 2.6, 6, 0.3);
    sheet(B, 'phStone', [x - h, -2 * h], [x - h, 0], [-1, 0], T, CEIL, C.wall, 2.6, 6, 0.5);
    sheet(B, 'phStone', [x + h, -2 * h], [x + h, 0], [1, 0], T, CEIL, C.wall, 2.6, 6, 0.7);
    B.box('plain', x, T, -h, 1.55, 0.4, 1.55, C.trim);
    B.box('plain', x, CEIL - 0.5, -h, 1.5, 0.18, 1.5, C.trim);
  }
  // the lintel they carry, with its recessed underside panels
  B.quad('plain', [-LOG, CEIL, -1.3], [LOG, CEIL, -1.3], [LOG, CEIL, 0], [-LOG, CEIL, 0], [0, -1, 0], C.shade);
  for (const x of [-4.6, 0, 4.6]) B.box('plain', x, CEIL - 0.03, -0.65, x ? 2.6 : 3, 0.04, 0.8, '#8f8470');
  sheet(B, 'phStone', [-LOG, 0], [LOG, 0], [0, 1], CEIL, TOPE, C.wall);
  sheet(B, 'phStone', [-LOG, -1.3], [LOG, -1.3], [0, -1], CEIL, CEIL + 0.4, C.shade);
  // smooth plaster ceiling in moulded frames
  B.quad(
    'plain',
    [-LOG, CEIL + 0.4, DEEP],
    [LOG, CEIL + 0.4, DEEP],
    [LOG, CEIL + 0.4, -1.3],
    [-LOG, CEIL + 0.4, -1.3],
    [0, -1, 0],
    '#b9a98c',
  );
  for (let i = 0; i <= 3; i++)
    B.box('plain', -LOG + 0.2 + (i * (LOG * 2 - 0.4)) / 3, CEIL + 0.15, -3.65, 0.4, 0.25, 4.7, '#c8b99b');
  for (const z of [DEEP + 0.2, -1.5]) B.box('plain', 0, CEIL + 0.15, z, LOG * 2, 0.25, 0.4, '#c8b99b');
  // lamps hanging in the three openings
  for (const x of [-4.6, 0, 4.6]) {
    B.box('plain', x, CEIL - 0.6, -3.6, 0.04, 1, 0.04, '#3a342c');
    B.box('lamp', x, CEIL - 1.15, -3.6, 0.42, 0.55, 0.42, '#ffe2ac');
  }
  // string course and cornice across the front
  const E = { a: [-HALF, 0], t: [1, 0], n: [0, 1], l: HALF * 2 };
  crown(B, E, TOPE, C);
  B.quad(
    'plain',
    [-HALF, TOPE + 0.05, -4.6],
    [HALF, TOPE + 0.05, -4.6],
    [HALF, TOPE + 0.05, 0],
    [-HALF, TOPE + 0.05, 0],
    UP,
    C.roof,
  );

  // the flat-topped attic with the relief of musicians, and a lower shoulder at each side of it
  const A = 7.6,
    y0 = TOPE + 0.2,
    y1 = TOPE + 3.6,
    z = -0.15;
  sheet(B, 'phStone', [-A, z], [A, z], [0, 1], y0, y1, C.wall);
  sheet(B, 'phStone', [-A, -3], [A, -3], [0, -1], y0, y1, C.wall);
  for (const s of [-1, 1]) {
    sheet(B, 'phStone', [s * A, -3], [s * A, z], [s, 0], y0, y1, C.wall);
    B.box('plain', s * (A + 1.5), y0, -1.3, 3, 1.1, 2.2, C.pale);
    B.box('plain', s * (A + 1.5), y0 + 1.1, -1.3, 3.2, 0.18, 2.4, C.trim);
  }
  B.quad(
    'phRelief',
    [-6.5, y0 + 0.5, z + 0.06],
    [6.5, y0 + 0.5, z + 0.06],
    [6.5, y0 + 3, z + 0.06],
    [-6.5, y0 + 3, z + 0.06],
    [0, 0, 1],
    C.wall,
  );
  B.box('plain', 0, y0 + 0.3, z + 0.1, 13.4, 0.2, 0.3, C.trim);
  B.box('plain', 0, y0 + 3, z + 0.1, 13.4, 0.2, 0.3, C.trim);
  for (const x of [-6.6, 6.6]) B.box('plain', x, y0 + 0.5, z + 0.08, 0.2, 2.5, 0.22, C.trim);
  B.box('plain', 0, y1, -1.55, A * 2 + 0.5, 0.25, 3.3, C.trim);
  B.box('plain', 0, y1 + 0.25, -1.55, A * 2 + 0.9, 0.3, 3.7, C.pale);

  // eight granite steps up to the loggia, with a block at each end
  for (let i = 0; i < 8; i++)
    B.box('plain', 0, -1, 0.175 + i * 0.35, 15, 1 + T - (T * (i + 1)) / 9, 0.35, i % 2 ? '#8f7a70' : '#a48d80', 'b');
  for (const s of [-1, 1]) {
    B.box('plain', s * 8.1, -1, 1.45, 1.2, 1 + T, 2.9, C.base);
    B.box('plain', s * 8.1, T, 1.45, 1.4, 0.15, 3.05, C.trim);
  }
}

/* where the solid things of the forecourt stand (map x, z); build() draws them, `walls` stops you there */
const FOUNTAIN = [1211.3, -23.7],
  STATUE = [1214, -13],
  STELE = [1161, -30],
  BENCHES = [
    [1199.5, -20],
    [1223.5, -21],
  ];
function forecourtWalls() {
  const at = (p, dx, dz) => {
    const [a, b] = loc(p);
    return [a + dx, b + dz];
  };
  const seg = (p, x0, z0, x1, z1) => [...at(p, x0, z0), ...at(p, x1, z1)];
  // lines are padded by 0.4 m on each side, so they run 0.4 m inside the faces they guard
  const box = (p, hx, hz) => {
    const a = hx - 0.4,
      b = Math.max(0, hz - 0.4);
    return b
      ? [seg(p, -a, -b, a, -b), seg(p, a, -b, a, b), seg(p, a, b, -a, b), seg(p, -a, b, -a, -b)]
      : [seg(p, -a, 0, a, 0)];
  };
  const ring = Array.from({ length: 24 }, (_, k) => {
    const c = (k / 24) * Math.PI * 2,
      d = ((k + 1) / 24) * Math.PI * 2,
      r = 5.85;
    return seg(FOUNTAIN, Math.sin(c) * r, Math.cos(c) * r, Math.sin(d) * r, Math.cos(d) * r);
  });
  return [
    ...ring,
    ...(YEAR >= 2022 ? box(STATUE, 1.2, 1.2) : []),
    ...box(STELE, 1.3, 0.8),
    ...BENCHES.flatMap(([x, z]) => [seg([x, z], 0, -0.75, 0, 0.75)]),
  ];
}

/* rings of [height, half width, half depth, z offset] joined into one body; `fold` pleats the cloth */
function loft(B, x, z, rings, color, fold = 0, seg = 20) {
  const p = (k, [y, rx, rz, o = 0], f) => {
    const a = (k / seg) * Math.PI * 2,
      m = 1 + (k % 2 ? -f : f);
    return [x + Math.sin(a) * rx * m, y, z + o + Math.cos(a) * rz * m];
  };
  for (let j = 0; j + 1 < rings.length; j++) {
    const r0 = rings[j],
      r1 = rings[j + 1],
      f0 = fold * Math.max(0, 1 - j / (rings.length - 2)),
      f1 = fold * Math.max(0, 1 - (j + 1) / (rings.length - 2));
    for (let k = 0; k < seg; k++) {
      const a = ((k + 0.5) / seg) * Math.PI * 2;
      B.quad(
        'plain',
        p(k, r0, f0),
        p(k + 1, r0, f0),
        p(k + 1, r1, f1),
        p(k, r1, f1),
        [Math.sin(a), 0, Math.cos(a)],
        color,
      );
    }
  }
}
/* a solid round arm through points [x, y, z, radius] */
function limb(B, pts, color) {
  const N = 8;
  for (let j = 0; j + 1 < pts.length; j++) {
    const ring = ([x, y, z, r], k) => {
      const a = (k / N) * Math.PI * 2;
      return [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    };
    for (let k = 0; k < N; k++) {
      const a = ((k + 0.5) / N) * Math.PI * 2;
      B.quad(
        'plain',
        ring(pts[j], k),
        ring(pts[j], k + 1),
        ring(pts[j + 1], k + 1),
        ring(pts[j + 1], k),
        [Math.sin(a), 0, Math.cos(a)],
        color,
      );
    }
  }
}
/* a plain standing woman in a long dress, about 2.45 m from h, facing +z. No likeness. */
function woman(B, x, h, z) {
  const br = '#554c3b',
    skin = '#706550',
    sleeve = '#625845',
    hair = '#332d22';
  // the dress: a soft flare in pleats, a waist, then the chest and rounded shoulders
  loft(
    B,
    x,
    z,
    [
      [h, 0.6, 0.52, -0.03],
      [h + 0.12, 0.55, 0.47, -0.03],
      [h + 0.55, 0.39, 0.34],
      [h + 1.0, 0.31, 0.26],
      [h + 1.38, 0.22, 0.18],
    ],
    br,
    0.09,
  );
  loft(
    B,
    x,
    z,
    [
      [h + 1.38, 0.22, 0.18],
      [h + 1.5, 0.23, 0.19],
      [h + 1.72, 0.29, 0.22, 0.02],
      [h + 1.88, 0.34, 0.18],
      [h + 1.97, 0.27, 0.15],
      [h + 2.03, 0.09, 0.09],
    ],
    br,
  );
  B.cyl('plain', x, h + 2.0, z, 0.075, 0.12, br, 8);
  // a rounded head, the hair over its back and gathered low at the nape
  const ball = (cz, y, r, tall, color) =>
    B.lathe(
      'plain',
      x,
      cz,
      [-1, -0.9, -0.65, -0.3, 0, 0.3, 0.65, 0.9, 1].map((t) => [
        Math.max(0.005, r * Math.sqrt(1 - t * t)),
        y + t * tall,
      ]),
      14,
      color,
    );
  ball(z + 0.025, h + 2.24, 0.14, 0.17, skin);
  ball(z - 0.025, h + 2.29, 0.165, 0.15, hair);
  ball(z - 0.15, h + 2.18, 0.095, 0.1, hair);
  // arms from the shoulders, bent so that the hands meet in front of the waist
  for (const s of [-1, 1]) {
    limb(
      B,
      [
        [x + s * 0.24, h + 1.95, z, 0.05],
        [x + s * 0.33, h + 1.84, z, 0.095],
        [x + s * 0.39, h + 1.48, z + 0.01, 0.075],
        [x + s * 0.24, h + 1.27, z + 0.22, 0.058],
        [x + s * 0.05, h + 1.15, z + 0.31, 0.045],
      ],
      sleeve,
    );
  }
  B.box('plain', x, h + 1.09, z + 0.32, 0.12, 0.11, 0.08, skin);
}

/* the fountain's rim round the water the map draws, the statue (2022), a memorial stele and benches */
function forecourt(B, { ground, year }) {
  const at = (p) => {
    const [x, z] = loc(p);
    return [x, ground(x, z), z];
  };
  {
    const [x, y, z] = at(FOUNTAIN);
    const N = 16,
      p = (k, r, h) => [x + Math.sin((k / N) * Math.PI * 2) * r, y + h, z + Math.cos((k / N) * Math.PI * 2) * r];
    for (let k = 0; k < N; k++) {
      const n = p(k + 0.5, 1, 0),
        d = [n[0] - x, 0, n[2] - z];
      B.quad('plain', p(k, 6.15, -0.2), p(k + 1, 6.15, -0.2), p(k + 1, 6.15, 0.55), p(k, 6.15, 0.55), d, '#a9968c');
      B.quad(
        'plain',
        p(k, 5.55, -0.2),
        p(k + 1, 5.55, -0.2),
        p(k + 1, 5.55, 0.55),
        p(k, 5.55, 0.55),
        [-d[0], 0, -d[2]],
        '#93827a',
      );
      B.quad('plain', p(k, 5.55, 0.55), p(k + 1, 5.55, 0.55), p(k + 1, 6.15, 0.55), p(k, 6.15, 0.55), UP, '#c4b4a8');
    }
    B.cyl('plain', x, y - 0.1, z, 0.8, 0.9, '#a9968c', 10, 0.45);
    B.lathe(
      'plain',
      x,
      z,
      [
        [0.3, y + 0.8],
        [1.5, y + 1.05],
        [1.65, y + 1.2],
        [0.2, y + 1.15],
      ],
      14,
      '#c4b4a8',
    );
    for (let k = 0; k < 9; k++) {
      const a = (k * Math.PI) / 4,
        r = k < 8 ? 3.4 : 0,
        h = k < 8 ? 1.3 : 2.4,
        jx = x + Math.sin(a) * r,
        jz = z + Math.cos(a) * r,
        base = y + (k < 8 ? 0.1 : 1.15);
      B.lathe(
        'plain',
        jx,
        jz,
        [
          [0.05, base],
          [0.09, base + h * 0.7],
          [0.22, base + h],
          [0.02, base + h + 0.15],
        ],
        6,
        '#dfeaf0',
      );
    }
  }
  if (year >= 2022) {
    // Roza Baglanova: a plain standing woman in a long dress on granite, 4.8 m in all. No likeness.
    const [x, y, z] = at(STATUE);
    B.box('plain', x, y - 0.3, z, 2.4, 0.6, 2.4, '#6d625f');
    B.box('plain', x, y + 0.3, z, 1.4, 1.9, 1.4, '#8a6e66');
    B.box('plain', x, y + 2.2, z, 1.6, 0.15, 1.6, '#6d625f');
    woman(B, x, y + 2.35, z);
  }
  {
    // the memorial to Suyunbai Aronuly: its shape is not known, a plain granite stele stands for it
    const [x, y, z] = at(STELE);
    B.box('plain', x, y - 0.3, z, 2.6, 0.55, 1.6, '#75696a');
    B.box('plain', x, y + 0.25, z, 1.5, 2.6, 0.55, '#8c6d66');
    B.box('plain', x, y + 2.85, z, 1.1, 0.3, 0.55, '#8c6d66');
  }
  for (const [px, pz] of BENCHES) {
    const [x, y, z] = at([px, pz]);
    B.box('plain', x, y + 0.42, z, 0.55, 0.1, 2.1, '#7a4a30');
    B.box('plain', x + (px < 1210 ? -0.28 : 0.28), y + 0.52, z, 0.08, 0.5, 2.1, '#7a4a30');
    for (const s of [-1, 1]) B.box('plain', x, y - 0.1, z + s * 0.8, 0.45, 0.52, 0.1, '#2a2c2e');
  }
}
const NEW = { wall: '#fff', trim: '#c9bb9e', pale: '#d6cbb1', shade: '#a2947a', base: '#8b807a', roof: '#828282' },
  // before the 2024 repainting: greyer stone
  OLD = { wall: '#d8d8d4', trim: '#aca491', pale: '#b9b2a0', shade: '#8b887e', base: '#7c746f', roof: '#77777a' };

function hall(B, api) {
  const C = api.year >= 2024 ? NEW : OLD;
  wing(B, EAST, TOPE, C);
  wing(B, WEST, TOPW, C, INNER);
  portico(B, C);
  forecourt(B, api);
}
/* from a few hundred metres: the two blocks, the dark mouth of the loggia between its pillars, the attic */
function hallFar(B) {
  for (const [ring, top] of [
    [EAST, TOPE + 0.5],
    [WEST, TOPW + 0.5],
  ]) {
    for (const E of edges(ring)) sheet(B, 'plain', E.a, E.b, E.n, -1, top, '#c4b79d');
    cap(B, ring, top, '#828282');
  }
  B.box('plain', 0, T, 0.1, LOG * 2, CEIL - T, 0.05, '#4c4438');
  for (const x of PILLARS) B.box('plain', x, T, 0.2, 1.4, CEIL - T, 0.1, '#cbbfa5');
  B.box('plain', 0, TOPE - 0.6, 0, HALF * 2 + 1.6, 0.9, 1.6, '#d6cbb1');
  B.box('plain', 0, TOPE, -1.55, 15.2, 4.1, 3, '#cbbfa5');
  B.box('plain', 0, TOPE + 0.8, -0.02, 13, 2.4, 0.1, '#a5987e');
}

const lines = (ring, skip) =>
  ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length];
    return i === skip ? [] : [[a[0], a[1], b[0], b[1]]];
  });
const philharmonic = {
  id: 'philharmonic',
  x: PX,
  z: PZ,
  yaw: PYAW,
  skins: { w50648311: null },
  facades: { phStone: stoneSheet, phWall: wallSheet, phLoggia: loggiaSheet, phRelief: reliefSheet },
  floors: [
    { x0: -LOG, x1: LOG, z0: DEEP, z1: 0, h0: T, h1: T },
    { x0: -7.5, x1: 7.5, z0: 0, z1: 2.8, h0: T, h1: 0 },
  ],
  walls: [
    ...lines(EAST, FRONT),
    ...lines(WEST, INNER),
    [-HALF, -0.4, -LOG - 0.4, -0.4],
    [LOG + 0.4, -0.4, HALF, -0.4],
    [-LOG - 0.4, DEEP, -LOG - 0.4, 0],
    [LOG + 0.4, DEEP, LOG + 0.4, 0],
    [-LOG, DEEP - 0.4, LOG, DEEP - 0.4],
    ...PILLARS.flatMap((x) => [
      [x - 0.3, -0.4, x + 0.3, -0.4],
      [x - 0.3, -0.9, x + 0.3, -0.9],
    ]),
    ...forecourtWalls(),
  ],
  build: hall,
  far: hallFar,
};

/* ====================== the Puppet Theatre ====================== */
const P = 0.75, // the porch above the ground at the door; the ground falls 1 m from the south end to the north
  HW = 4.7, // half the wooden front
  BD = -11.5, // its back
  EAVE = P + 6.2,
  APEX = P + 8.5,
  SOUTH = -22.2, // the far end of the south glass wing
  NORTH = 15.1,
  GZ = -2.3, // the glass fronts stand back from the wooden one
  GTOP = P + 7.25,
  TRIM = '#584840',
  BOARD = '#6d5b52',
  EDGE = '#50423c',
  SILL = P + 0.2, // the glass stands on a low granite plinth, high enough to clear the rising ground
  // the granite porch: from the south corner of the house along the north wing, which came with the rebuilding of 2012-13
  NEWHOUSE = YEAR >= 2013,
  PORCH0 = -HW - 0.1,
  PORCH1 = NEWHOUSE ? NORTH : HW + 0.4,
  FRONTEDGE = 1.8,
  RAIL = 0.25; // the north balustrade runs on from the front of the house, the steps pass before it

/* a small stroke alphabet for the sign, on a 4 x 6 grid */
const GLYPH = {
  Қ: [
    [0, 0, 0, 6],
    [0, 2.6, 3.2, 6],
    [1, 3.4, 3.4, 0],
    [3.4, 0, 4, 0],
    [3.9, 0, 3.9, -1.3],
  ],
  У: [
    [0, 6, 2.1, 2.4],
    [4, 6, 1.3, 0],
    [0.3, 0, 1.5, 0],
  ],
  Ы: [
    [0, 0, 0, 6],
    [0, 3.2, 2, 3.2],
    [2, 3.2, 2, 0.1],
    [0, 0.1, 2, 0.1],
    [4, 0, 4, 6],
  ],
  Р: [
    [0, 0, 0, 6],
    [0, 5.8, 3.4, 5.8],
    [3.4, 5.8, 3.4, 3],
    [0, 3, 3.4, 3],
  ],
  Ш: [
    [0, 0, 0, 6],
    [2, 0, 2, 6],
    [4, 0, 4, 6],
    [0, 0.2, 4, 0.2],
  ],
  А: [
    [0, 0, 2, 6],
    [2, 6, 4, 0],
    [0.9, 1.9, 3.1, 1.9],
  ],
  Т: [
    [0, 5.8, 4, 5.8],
    [2, 0, 2, 6],
  ],
  Е: [
    [0, 0, 0, 6],
    [0, 5.8, 3.5, 5.8],
    [0, 3, 3, 3],
    [0, 0.2, 3.5, 0.2],
  ],
};
/* red letters standing along one slope of the gable, from x0 to x1 */
function word(B, text, x0, x1) {
  const slope = (APEX - EAVE) / HW,
    y = (x) => APEX - Math.abs(x) * slope + 0.28,
    a = Math.atan2(y(x1) - y(x0), x1 - x0),
    pitch = (x1 - x0) / text.length,
    s = 0.13;
  [...text].forEach((ch, i) => {
    const cx = x0 + pitch * i,
      cy = y(cx);
    for (const [u0, v0, u1, v1] of GLYPH[ch]) {
      const at = (u, v, z) => [cx + (u * Math.cos(a) - v * Math.sin(a) * 0.3) * s, cy + u * Math.sin(a) * s + v * s, z],
        l = Math.hypot(u1 - u0, v1 - v0),
        dx = ((u1 - u0) / l) * 0.45,
        dy = ((v1 - v0) / l) * 0.45;
      for (const [z, c] of [
        [0.5, '#8f241c'],
        [0.58, '#f0483a'],
      ])
        B.quad(
          'lamp',
          at(u0 - dx + dy, v0 - dy - dx, z),
          at(u1 + dx + dy, v1 + dy - dx, z),
          at(u1 + dx - dy, v1 + dy + dx, z),
          at(u0 - dx - dy, v0 - dy + dx, z),
          [0, 0, 1],
          c,
        );
    }
  });
}
/* k: which of the windows painted on caseSheet */
function casing(B, k, x, y0, w, h) {
  B.box('plain', x, y0 - 0.14, 0.03, w + 0.3, h + 0.28, 0.08, TRIM);
  B.quad(
    'phCase',
    [x - w / 2, y0, 0.08],
    [x + w / 2, y0, 0.08],
    [x + w / 2, y0 + h, 0.08],
    [x - w / 2, y0 + h, 0.08],
    [0, 0, 1],
    '#fff',
    [k / CASES.length, 0, (k + 1) / CASES.length, 0, (k + 1) / CASES.length, 1, k / CASES.length, 1],
  );
  B.box('plain', x, y0 + h + 0.14, 0.09, w + 0.4, 0.13, 0.18, BOARD);
  B.box('plain', x, y0 + h + 0.27, 0.13, w + 0.62, 0.11, 0.26, TRIM);
  B.box('plain', x, y0 - 0.27, 0.11, w + 0.55, 0.13, 0.22, TRIM);
  for (const s of [-1, 1]) B.box('plain', x + s * w * 0.42, y0 - 0.46, 0.06, 0.16, 0.2, 0.1, TRIM);
}
function timberHouse(B, today) {
  const logs = (a, b, n, y1) => sheet(B, 'phLogs', a, b, n, -0.5, y1, '#fff', 2, 2);
  logs([-HW, 0], [HW, 0], [0, 1], EAVE);
  logs([-HW, BD], [HW, BD], [0, -1], EAVE);
  logs([-HW, BD], [-HW, 0], [-1, 0], EAVE);
  logs([HW, BD], [HW, 0], [1, 0], EAVE);
  for (const [z, n] of [
    [0, 1],
    [BD, -1],
  ])
    B.quad('phLogs', [-HW, EAVE, z], [HW, EAVE, z], [0, APEX, z], [0, APEX, z], [0, 0, n], '#fff', [
      0,
      EAVE / 2,
      HW,
      EAVE / 2,
      HW / 2,
      APEX / 2,
      HW / 2,
      APEX / 2,
    ]);
  // the two roof slopes, their edges and the carved valance hanging from the front one
  const O = 0.55,
    slope = (APEX - EAVE) / HW,
    low = EAVE - O * slope;
  for (const s of [-1, 1]) {
    const x = s * (HW + O),
      f = 0.45,
      b = BD - 0.3;
    B.quad(
      'plain',
      [0, APEX + 0.24, b],
      [0, APEX + 0.24, f],
      [x, low + 0.24, f],
      [x, low + 0.24, b],
      [s * slope, 1, 0],
      '#4a3b36',
    );
    B.quad(
      'plain',
      [0, APEX + 0.02, b],
      [0, APEX + 0.02, f],
      [x, low + 0.02, f],
      [x, low + 0.02, b],
      [-s * slope, -1, 0],
      EDGE,
    );
    B.quad('plain', [x, low + 0.02, b], [x, low + 0.02, f], [x, low + 0.24, f], [x, low + 0.24, b], [s, 0, 0], EDGE);
    for (const z of [f, b])
      B.quad(
        'plain',
        [0, APEX - 0.14, z],
        [x, low - 0.14, z],
        [x, low + 0.24, z],
        [0, APEX + 0.24, z],
        [0, 0, z > 0 ? 1 : -1],
        EDGE,
      );
    const n = 24;
    for (let i = 0; i < n; i++) {
      const u = (k) => ((i + k) / n) * x,
        y = (k) => APEX - 0.14 - ((i + k) / n) * (APEX - low),
        z = f - 0.02;
      B.quad(
        'plain',
        [u(0.1), y(0.1), z],
        [u(0.9), y(0.9), z],
        [u(0.85), y(0.85) - 0.2, z],
        [u(0.15), y(0.15) - 0.2, z],
        [0, 0, 1],
        EDGE,
      );
      B.quad(
        'plain',
        [u(0.3), y(0.3) - 0.2, z],
        [u(0.7), y(0.7) - 0.2, z],
        [u(0.5), y(0.5) - 0.36, z],
        [u(0.5), y(0.5) - 0.36, z],
        [0, 0, 1],
        EDGE,
      );
    }
    // corner boards like flat pilasters
    B.box('plain', s * (HW - 0.2), P, 0.06, 0.48, EAVE - P - 0.35, 0.16, BOARD);
    for (const [y, h] of [
      [P, 0.45],
      [P + 3.55, 0.28],
      [EAVE - 0.55, 0.2],
    ])
      B.box('plain', s * (HW - 0.2), y, 0.08, 0.62, h, 0.22, TRIM);
  }
  // windows, the double door under its glass canopy, plaques, the louvre in the gable
  casing(B, 0, -2.55, P + 4.35, 1.1, 1.6);
  casing(B, 1, 0, P + 4.35, 1.45, 1.6);
  casing(B, 2, 2.55, P + 4.35, 1.1, 1.6);
  casing(B, 3, -2.8, P + 0.8, 1.2, 2);
  casing(B, 4, 2.8, P + 0.8, 1.2, 2);
  B.box('plain', 0, P, 0.05, 2.25, 2.95, 0.12, TRIM);
  for (const s of [-1, 1]) {
    B.box('plain', s * 0.47, P + 0.02, 0.1, 0.9, 2.65, 0.08, '#6a5850');
    for (const [y, h] of [
      [0.2, 0.75],
      [1.15, 1.3],
    ])
      B.box('plain', s * 0.47, P + y, 0.15, 0.6, h, 0.03, '#5b4b45');
    B.box('plain', s * 0.1, P + 1.15, 0.18, 0.04, 0.35, 0.05, '#c9ccd0');
    // blue plaques
    B.box('plain', s * 1.56, P + 1.75, 0.1, 0.76, 0.56, 0.05, '#274a9c');
    B.box('plain', s * 1.56, P + 2.14, 0.13, 0.12, 0.12, 0.02, '#d8b445');
    for (let k = 0; k < 4; k++) B.box('plain', s * 1.56, P + 1.82 + k * 0.075, 0.13, 0.6, 0.025, 0.02, '#c9d4ea');
  }
  B.box('plain', 0, P + 2.95, 0.12, 2.5, 0.14, 0.22, TRIM);
  B.box('plain', 0, P + 3.3, 0.55, 3, 0.05, 1.05, '#8fa6ae');
  B.box('plain', 0, P + 3.3, 1.08, 3.04, 0.08, 0.05, '#c9ccd0');
  B.box('plain', 0, P + 6.55, 0.05, 0.85, 1.05, 0.1, TRIM);
  for (let y = P + 6.66; y < P + 7.5; y += 0.14) B.box('plain', 0, y, 0.11, 0.66, 0.07, 0.04, '#7b6256');
  // the dark turret behind the apex, its pointed roof and the light blue flag
  const tz = -2.2,
    ty = APEX - 0.55,
    r = 0.85;
  B.box('plain', 0, ty, tz, r * 2, 2.3, r * 2, '#3b302d');
  B.box('plain', 0, ty + 2.3, tz, r * 2 + 0.35, 0.15, r * 2 + 0.35, EDGE);
  const tip = [0, ty + 3.9, tz],
    q = [
      [-1.15, tz + 1.15],
      [1.15, tz + 1.15],
      [1.15, tz - 1.15],
      [-1.15, tz - 1.15],
    ];
  q.forEach((a, i) => {
    const b = q[(i + 1) % 4];
    B.quad(
      'plain',
      [a[0], ty + 2.42, a[1]],
      [b[0], ty + 2.42, b[1]],
      tip,
      tip,
      [a[0] + b[0], 1, a[1] + b[1] - 2 * tz],
      '#453c3e',
    );
  });
  B.cyl('plain', 0.3, ty + 3.3, tz, 0.035, 2.2, '#c9ccd0', 5);
  B.box('plain', 0.85, ty + 4.7, tz, 1.05, 0.68, 0.04, '#35b4cc');
  if (today) {
    word(B, 'ҚУЫРШАҚ', -4.6, -0.3);
    word(B, 'ТЕАТРЫ', 0.55, 4.6);
  }
}
/* one glazed wing from x0 to x1; the sheet's left end is the end with the curtains */
function glassWing(B, x0, x1) {
  const l = x1 - x0,
    n = Math.round(l / 2), // whole panes: the painted ones and the glazing bars share this width
    span = (PANES * l) / n,
    south = x1 < 0,
    y0 = SILL,
    g = (a, b, n2, u0) => sheet(B, 'phWing', a, b, n2, y0, GTOP, '#fff', span, 1, u0, 0, 1),
    cx = (x0 + x1) / 2;
  // the south wing shows the sheet from its curtain end, the north wing its other end
  g([x0, GZ], [x1, GZ], [0, 1], south ? 0 : (PANES - n) / PANES);
  g([x0, BD], [x1, BD], [0, -1], 0.1);
  g(south ? [x0, BD] : [x1, BD], south ? [x0, GZ] : [x1, GZ], [south ? -1 : 1, 0], 0.3);
  B.box('plain', cx, GTOP, (GZ + BD) / 2, l + 0.1, 0.22, GZ - BD + 0.1, '#43484e');
  B.box('plain', cx, GTOP + 0.22, (GZ + BD) / 2, l - 0.4, 0.05, GZ - BD - 0.4, '#6c6f73');
  // the mullion grid, standing a little proud
  for (let i = 0; i <= n; i++) B.box('plain', x0 + (l * i) / n, y0, GZ + 0.03, 0.055, GTOP - y0, 0.06, '#24282c');
  for (let j = 0; j <= ROWS; j++)
    B.box('plain', cx, y0 - 0.02 + ((GTOP - y0) * j) / ROWS, GZ + 0.03, l, 0.03, 0.045, '#3a4046');
}
/* a glass-and-steel balustrade through points [x, floor height, z]: a post at each, a rail and a pane between */
function balustrade(B, pts) {
  const steel = '#cdd1d5';
  pts.forEach(([x, y, z], i) => {
    B.box('plain', x, y, z, 0.06, 0.98, 0.06, steel);
    if (!i) return;
    const [a, b, c] = pts[i - 1],
      l = Math.hypot(x - a, z - c),
      nx = (z - c) / l,
      nz = -(x - a) / l;
    const at = (t, h) => [a + (x - a) * t, b + (y - b) * t + h, c + (z - c) * t],
      t = 0.08 / l;
    B.quad('foam', at(t, 0.12), at(1 - t, 0.12), at(1 - t, 0.86), at(t, 0.86), [nx, 0, nz], '#9fc0c6');
    // the handrail: a flat bar, so four sides
    const r = 0.035,
      side = (s, h) => [
        [a + nx * r * s, b + h, c + nz * r * s],
        [x + nx * r * s, y + h, z + nz * r * s],
      ];
    const [p, q] = [side(-1, 0.96), side(1, 0.96)],
      [u, v] = [side(-1, 1.03), side(1, 1.03)];
    B.quad('plain', u[0], u[1], v[1], v[0], [0, 1, 0], steel);
    B.quad('plain', p[0], p[1], q[1], q[0], [0, -1, 0], steel);
    B.quad('plain', q[0], q[1], v[1], v[0], [nx, 0, nz], steel);
    B.quad('plain', p[0], p[1], u[1], u[0], [-nx, 0, -nz], steel);
  });
}
/* the street trees of the map that would stand right before the wooden front */
function clearTrees(m) {
  const c = W.city?.at(784, -621);
  if (!c?.d) return;
  c.d.trees = c.d.trees.filter(([a, b]) => {
    const x = c.x + a / 10,
      z = c.z + b / 10;
    return !(x > 778 && x < 788 && z > -630 && z < -612);
  });
}
function theatre(B, { ground, year }) {
  clearTrees(this);
  const today = year >= 2013;
  timberHouse(B, today);
  if (today) {
    B.box('plain', (SOUTH - HW) / 2, -0.8, (GZ + BD) / 2, -HW - SOUTH + 0.1, 0.8 + SILL, GZ - BD + 0.3, '#a9826f');
    glassWing(B, SOUTH, -HW - 0.05);
    B.box('plain', (NORTH + HW) / 2, P, (GZ + BD) / 2, NORTH - HW + 0.1, SILL - P, GZ - BD + 0.3, '#a9826f');
    glassWing(B, HW + 0.05, NORTH);
  }
  // the granite porch and its steps; the lowest comes out of the ground only where that falls away to the north
  B.box(
    'plain',
    (PORCH0 + PORCH1) / 2,
    -0.8,
    (GZ + FRONTEDGE) / 2,
    PORCH1 - PORCH0,
    0.8 + P,
    FRONTEDGE - GZ,
    '#a9826f',
  );
  for (let i = 0; i < 5; i++)
    B.box(
      'plain',
      (PORCH0 + PORCH1) / 2,
      -0.8,
      1.95 + i * 0.3,
      PORCH1 - PORCH0,
      0.8 + P - (P * (i + 1)) / 4.6,
      0.3,
      i % 2 ? '#a9826f' : '#bd9885',
      'b',
    );
  // glass-and-steel balustrades: from the south corner of the house and down the side of the steps, and from its north
  // corner along the wing. The way to the door stays open. The north end is out of the photo: a mirror of the south one
  if (today) {
    const z = FRONTEDGE - 0.1,
      down = (x) => [
        [x, P, z],
        [x, P * 0.62, 2.35],
        [x, ground(x, 3) + 0.14, 3],
      ],
      a = PORCH0 + 0.08,
      b = PORCH1 - 0.08,
      n = 7;
    balustrade(B, [[a, P, 0.12], [a, P, 0.9], ...down(a)]);
    balustrade(B, [
      ...Array.from({ length: n + 1 }, (_, i) => [HW + 0.1 + ((b - HW - 0.1) * i) / n, P, RAIL]),
      ...down(b),
    ]);
  }
  // the black lantern post
  const g = ground(-5.6, 3);
  B.cyl('plain', -5.6, g, 3, 0.09, 2.9, '#17191a', 6, 0.06);
  B.lathe(
    'plain',
    -5.6,
    3,
    [
      [0.1, g + 2.9],
      [0.3, g + 2.98],
      [0.14, g + 3.02],
    ],
    6,
    '#17191a',
  );
  B.box('lamp', -5.6, g + 3.02, 3, 0.3, 0.38, 0.3, '#fff3d6');
  B.lathe(
    'plain',
    -5.6,
    3,
    [
      [0.27, g + 3.4],
      [0.06, g + 3.62],
      [0.02, g + 3.75],
    ],
    6,
    '#17191a',
  );
}

const puppets = {
  id: 'puppet-theatre',
  x: 776.55,
  z: -623.4,
  yaw: 1.6453,
  skins: {
    w1466525081: null,
    w1466525082: null,
    w1466525083: null,
    // the halls behind: not photographed, so plain walls with no windows
    w1466525084: { mat: 'plain', bay: 4, tile: 4, color: '#8f8683', far: '#8f8683' },
    w1466525085: { mat: 'plain', bay: 4, tile: 4, color: '#8f8683', far: '#8f8683' },
  },
  facades: { phLogs: logSheet, phCase: caseSheet, phWing: wingSheet },
  floors: [
    { x0: PORCH0, x1: PORCH1, z0: GZ, z1: FRONTEDGE, h0: P, h1: P },
    { x0: PORCH0, x1: PORCH1, z0: FRONTEDGE, z1: 3.4, h0: P, h1: -0.16 },
  ],
  walls: [
    [-HW, -0.4, HW, -0.4],
    [-HW + 0.4, BD, -HW + 0.4, -0.4],
    [HW - 0.4, BD, HW - 0.4, -0.4],
    ...(NEWHOUSE
      ? [
          [SOUTH, GZ - 0.4, -HW - 0.4, GZ - 0.4],
          [HW + 0.4, GZ - 0.4, NORTH, GZ - 0.4],
          [SOUTH + 0.4, BD, SOUTH + 0.4, GZ],
          [NORTH - 0.4, BD, NORTH - 0.4, GZ],
          // the balustrades beside the steps and along the north wing
          [PORCH0, 0.3, PORCH0, 2.8],
          [HW + 0.4, RAIL - 0.3, PORCH1, RAIL - 0.3],
          [PORCH1, GZ, PORCH1, 2.8],
        ]
      : [
          // the ends of the old porch
          [PORCH0 - 0.4, 0, PORCH0 - 0.4, FRONTEDGE - 0.4],
          [PORCH1 + 0.4, 0, PORCH1 + 0.4, FRONTEDGE - 0.4],
        ]),
    [-5.6, 3, -5.6, 3],
  ],
  build: theatre,
};

export default [philharmonic, puppets];
