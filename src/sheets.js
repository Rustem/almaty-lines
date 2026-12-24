/* Almaty Lines - the painted walls of ordinary buildings: one square sheet for each building type, all in one texture.
   A sheet has 4 by 4 cells; a cell is one window bay wide and one floor high and is painted in metres from its lower left
   corner. Which cell a wall shows for each bay and floor is decided in facades.js.

             column 0        1               2                 3
   row 0     top floor       its small one   its balcony       bare wall
   row 1     window          small window    open balcony      glazed balcony
   row 2     second floor    lobby door      glazed balcony    bare wall
   row 3     ground floor    its small one   door or archway   bare wall

   Types without balconies (offices, public buildings, shops) have the glass beside a lobby door in place of the open one.

   Two layers are painted together: colour, and a second one with red: glass (reflects by day, may be lit at night),
   green: the wall's own paint (multiplied by the building's colour), blue: relief (128 is the wall's surface).
   Looks follow docs/research/facades.md. Where a type was not seen in a photo it is ESTIMATED. */

/* metres per bay and per floor each sheet is drawn for; the order is the one in tools/osm/styles.py */
export const SHEETS = [
  { n: 'house', w: 3.2, h: 3 },
  { n: 'stalin', w: 3.1, h: 3.6 },
  { n: 'plain', w: 3.1, h: 3.4 },
  { n: 'merchant', w: 4.8, h: 3.7 },
  { n: 'panel', w: 3.1, h: 2.85 },
  { n: 'brick', w: 3.1, h: 2.85 },
  { n: 'loggia', w: 3.4, h: 3 },
  { n: 'lattice', w: 3.6, h: 3.1 },
  { n: 'ribbon', w: 3.2, h: 3.5 },
  { n: 'infill', w: 3.2, h: 3.1 },
  { n: 'glass', w: 3, h: 3.8 },
  { n: 'clad', w: 3.3, h: 3.3 },
  { n: 'public', w: 3.2, h: 3.6 },
  { n: 'shed', w: 4, h: 3.2 },
  { n: 'retail', w: 3.6, h: 4 },
  { n: 'shops', w: 3.2, h: 3.4 },
];
export const SHOPS = 15;

let seed = 7;
const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const TRIM = '#f4f1e8',
  PVC = '#f3f3f0',
  WOOD = '#6a4a38',
  WALL = '#f6f6f6';

/* one cell being painted; x to the right and y up, in metres */
class Cell {
  constructor(g, a, S) {
    Object.assign(this, { g, a, W: S.w, H: S.h });
  }
  /* colour, share of wall paint, relief, glass */
  box(c, paint, up, x, y, w, h, glass = 0) {
    this.g.fillStyle = c;
    this.g.fillRect(x, this.H - y - h, w, h);
    this.a.fillStyle = `rgb(${glass},${paint},${up})`;
    this.a.fillRect(x, this.H - y - h, w, h);
  }
  wall(c = WALL) {
    this.box(c, 255, 128, 0, 0, this.W, this.H);
  }
  trim(x, y, w, h, up = 170, c = TRIM) {
    this.box(c, 0, up, x, y, w, h);
    this.dark(0.22, x, y - 0.07, w, 0.07);
  }
  /* a shadow or a stain: colour only */
  dark(k, x, y, w, h) {
    this.g.fillStyle = `rgba(30,24,20,${k})`;
    this.g.fillRect(x, this.H - y - h, w, h);
  }
  shape(c, paint, up, path, glass = 0) {
    for (const [q, s] of [
      [this.g, c],
      [this.a, `rgb(${glass},${paint},${up})`],
    ]) {
      q.fillStyle = s;
      q.beginPath();
      path(q, (y) => this.H - y);
      q.fill();
    }
  }
  /* panes, with a frame and bars */
  glass(x, y, w, h, frame = PVC, split = 2, o = {}) {
    const t = o.t ?? 0.07;
    this.box(frame, 0, 105, x, y, w, h);
    const q = this.g.createLinearGradient(0, this.H - y - h, 0, this.H - y);
    q.addColorStop(0, o.top || '#1c262d');
    q.addColorStop(1, o.low || '#465560');
    const n = split,
      k = (w - t) / n;
    for (let i = 0; i < n; i++) {
      const top = o.bar ? h * o.bar : 0;
      this.box(q, o.paint || 0, 70, x + t + i * k, y + t, k - t, h - 2 * t - top, 255);
      if (top) this.box(q, o.paint || 0, 70, x + t + i * k, y + h - top, k - t, top - t, 255);
    }
    this.dark(0.4, x + t, y + h - t - 0.09, w - 2 * t, 0.09);
    return this;
  }
  /* a plain window: reveal, panes, sill */
  win(x, y, w, h, frame = PVC, split = 2, o = {}) {
    this.dark(0.3, x - 0.05, y - 0.02, w + 0.1, h + 0.08);
    this.glass(x, y, w, h, frame, split, o);
    this.box(o.sill || '#b9b7b0', 0, 175, x - 0.06, y - 0.07, w + 0.12, 0.07);
    this.dark(0.25, x - 0.04, y - 0.16, w + 0.08, 0.09);
  }
  joints(x = true, y = true, k = 0.4) {
    if (y) (this.box('#a5a198', 90, 80, 0, 0, this.W, 0.035), this.dark(k * 0.3, 0, 0, this.W, 0.035));
    if (x) (this.box('#a5a198', 90, 80, 0, 0, 0.035, this.H), this.dark(k * 0.3, 0, 0, 0.035, this.H));
  }
  /* a shadow that fades out downwards */
  shade(k, x, y, w, h) {
    const q = this.g.createLinearGradient(0, this.H - y - h, 0, this.H - y);
    q.addColorStop(0, `rgba(30,24,20,${k})`);
    q.addColorStop(1, 'rgba(30,24,20,0)');
    this.g.fillStyle = q;
    this.g.fillRect(x, this.H - y - h, w, h);
  }
  /* courses of about 9 cm: 32 to a floor, so that each is a whole number of pixels */
  bricks(k = 0.1) {
    const { g, W, H } = this,
      h = H / 32,
      w = W / Math.round(W / 0.26);
    g.fillStyle = `rgba(60,40,25,${k})`;
    for (let i = 0; i < 32; i++) {
      g.fillRect(0, i * h, W, h * 0.2);
      for (let x = i % 2 ? 0 : w / 2; x < W; x += w) g.fillRect(x, i * h, 0.016, h);
    }
    for (let i = 0; i < 130; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(50,30,15,.10)' : 'rgba(255,250,240,.16)';
      const y = (r() * 32) | 0;
      g.fillRect((Math.floor((r() * W) / w) + (y % 2 ? 0 : 0.5)) * w, y * h, w, h);
    }
  }
  /* concrete panel with pebbles */
  pebbles(n = 260) {
    for (let i = 0; i < n; i++) {
      this.g.fillStyle = r() < 0.5 ? 'rgba(20,18,15,.12)' : 'rgba(255,255,250,.16)';
      this.g.fillRect(r() * this.W, r() * this.H, 0.04, 0.04);
    }
  }
}
/* a balcony one bay wide: dark recess with door and window, and either open or closed with its own glazing */
function balcony(c, kind, o = {}) {
  const { W, H } = c,
    x = 0.22,
    w = W - 0.44;
  if (kind === 'open') {
    // the house wall in the shade of the balcony above, with its door and window
    const day = { top: '#33414a', low: '#6b7b84' };
    c.box('#cbc7be', 225, 60, x, 0.02, w, H - 0.2);
    c.glass(x + 0.25, 0.15, 0.8, 2.1, PVC, 1, day);
    c.glass(x + 1.15, 0.9, Math.min(1.25, w - 1.35), 1.35, PVC, 2, day);
    c.dark(0.12, x, 0.02, w, H - 0.2);
    c.shade(0.45, x, H - 0.85, w, 0.67);
    c.dark(0.18, x, 0.02, 0.12, H - 0.2);
    c.box(o.front || '#efece4', o.paint || 0, 200, x, 0, w, 1.02);
    if (o.rails) {
      c.box('#77736b', 0, 90, x, 0.1, w, 0.82);
      for (let i = 0; i <= 14; i++) c.box('#e6e4de', 0, 205, x + (i * (w - 0.05)) / 14, 0.1, 0.05, 0.82);
    } else for (let i = 1; i < 12; i++) c.dark(0.1, x + (i * w) / 12, 0.05, 0.03, 0.92);
    c.box('#d9d6ce', 0, 215, x - 0.03, 1, w + 0.06, 0.07);
  } else {
    const low = kind === 'french' ? 0.1 : 0.95;
    c.box(o.front || '#efece4', o.paint || 0, 200, x, 0, w, H - 0.22);
    c.glass(x + 0.02, low, w - 0.04, H - 0.4 - low, kind === 'wood' ? WOOD : PVC, kind === 'wood' ? 5 : 4, {
      top: '#38474f',
      low: '#6d7b80',
      t: kind === 'wood' ? 0.07 : 0.055,
      bar: kind === 'wood' ? 0.28 : 0,
    });
    if (low > 0.5) for (let i = 1; i < 12; i++) c.dark(0.09, x + (i * w) / 12, 0.05, 0.03, low - 0.1);
  }
  c.box('#cfcbc1', 0, 195, x - 0.04, 0, w + 0.08, 0.1);
  c.dark(0.22, x, 0, w, 0.03);
}
function door(c, x, w, h, color = '#5b5f62', y = 0) {
  c.dark(0.35, x - 0.08, y, w + 0.16, h + 0.08);
  c.box(color, 0, 100, x, y, w, h);
  c.dark(0.35, x + w / 2 - 0.015, y, 0.03, h);
  c.box('#c9c6bd', 0, 150, x + w * 0.62, y + 1, 0.05, 0.22);
}
/* the way into an office, a hotel or a school: glass from the floor up, in the middle bay with a pair of doors */
function lobby(c, doors, frame) {
  const { W } = c,
    lit = { top: '#3b423f', low: '#8d8672' };
  c.box(frame, 0, 120, 0, 0, W, 3);
  c.glass(0, 0.06, W, 2.84, frame, doors ? 4 : 2, { ...lit, bar: 0.2 });
  // a desk and a lamp or two far inside
  c.g.fillStyle = 'rgba(226,196,140,.4)';
  for (const x of [W * 0.2, W * 0.7]) c.g.fillRect(x, c.H - 2.1, 0.4, 0.08);
  c.dark(0.25, 0.1, 0.1, W - 0.2, 0.7);
  if (!doors) return;
  const x = W / 2 - 0.95;
  c.box(frame, 0, 150, x, 0, 1.9, 2.42);
  for (const s of [x + 0.08, x + 0.98]) {
    c.glass(s, 0.08, 0.84, 2.26, frame, 1, lit);
    c.box('#d9d7cf', 0, 190, s < W / 2 - 0.5 ? s + 0.68 : s + 0.1, 0.85, 0.05, 0.75);
  }
}
const LOBBY = { ribbon: '#42484c', glass: '#3a3f43', public: '#5b4a3c', retail: '#4a4f53' };
/* dark opening with a round head */
const archway = (x, w, h) => (q, y) => {
  q.moveTo(x, y(0));
  q.lineTo(x, y(h - w / 2));
  q.arc(x + w / 2, y(h - w / 2), w / 2, Math.PI, 0);
  q.lineTo(x + w, y(0));
};

/* the way through a house to its yard, seen from the front: side walls, vault, ground, a gate and daylight at the end */
function passage(c, x, w, top) {
  const m = x + w / 2,
    spring = top - w / 2,
    k = 0.52, // how much smaller the far end looks
    eye = 1.5,
    far = (y) => eye + (y - eye) * k,
    fw = w * k,
    fx = m - fw / 2,
    ring = (q, y, a, b) => {
      // the shell of the vault between two depths, 0 near and 1 far
      const e = (t) => [1 + (k - 1) * t, eye + (0 - eye) * (1 + (k - 1) * t), eye + (spring - eye) * (1 + (k - 1) * t)];
      const [s, y0, y1] = e(a),
        [s2, , y2] = e(b);
      q.moveTo(m - (w / 2) * s, y(y0));
      q.lineTo(m - (w / 2) * s, y(y1));
      q.arc(m, y(y1), (w / 2) * s, Math.PI, 0);
      q.lineTo(m + (w / 2) * s, y(y0));
      q.lineTo(m + (w / 2) * s2, y(eye - eye * s2));
      q.lineTo(m + (w / 2) * s2, y(y2));
      q.arc(m, y(y2), (w / 2) * s2, 0, Math.PI, true);
      q.lineTo(m - (w / 2) * s2, y(eye - eye * s2));
      q.closePath();
    };
  // paving, then plaster that darkens towards the middle of the passage and catches light again at its end
  c.shape('#8b857b', 0, 60, archway(x, w, top));
  ['#b9b1a1', '#a39b8c', '#8f887b', '#857e72', '#8d8678', '#9f9787'].forEach((s, i) =>
    c.shape(s, 70, 60, (q, y) => ring(q, y, i / 6, (i + 1) / 6)),
  );
  // one side turns away from the light
  c.g.fillStyle = 'rgba(30,24,20,.2)';
  c.g.beginPath();
  c.g.moveTo(x, c.H);
  c.g.lineTo(x, c.H - spring);
  c.g.lineTo(fx, c.H - far(spring));
  c.g.lineTo(fx, c.H - far(0));
  c.g.fill();
  // the vault is darkest at the crown
  const q = c.g.createLinearGradient(0, c.H - top, 0, c.H - spring);
  q.addColorStop(0, 'rgba(30,24,20,.3)');
  q.addColorStop(1, 'rgba(30,24,20,0)');
  c.g.fillStyle = q;
  c.g.beginPath();
  archway(x, w, top)(c.g, (y) => c.H - y);
  c.g.fill();
  // the yard: sky, trees, ground; a little of it glows at night like a lamp at the far door
  const base = far(0),
    head = far(spring);
  c.shape('#c3cdcb', 0, 60, (q, y) => {
    q.moveTo(fx, y(base));
    q.lineTo(fx, y(head));
    q.arc(m, y(head), fw / 2, Math.PI, 0);
    q.lineTo(fx + fw, y(base));
  }, 60); // prettier-ignore
  c.box('#8d9c7c', 0, 60, fx, base + 0.3, fw, 0.5, 60);
  c.box('#a8a294', 0, 60, fx, base, fw, 0.32, 60);
  for (let i = 0; i <= 8; i++) c.box('#4c5250', 0, 66, fx + (i * (fw - 0.03)) / 8, base, 0.03, 1.15);
  for (const y of [base + 0.12, base + 1.08]) c.box('#4c5250', 0, 66, fx, y, fw, 0.04);
}

/* ---------- the types ---------- */
const PAINT = {
  house(c, i, j) {
    const { W, H } = c;
    c.wall();
    if (i === 3) return;
    if (i === 2 && j === 3) return door(c, W / 2 - 0.5, 1, 2.1, WOOD, 0.45);
    const w = i === 1 ? 0.8 : 1.15,
      x = (W - w) / 2,
      y = j === 3 ? 1.05 : 0.9;
    if (i !== 1 && j !== 1) for (const s of [x - 0.55, x + w + 0.05]) c.trim(s, y, 0.5, 1.35, 165, '#8fa5a8');
    c.trim(x - 0.1, y - 0.1, w + 0.2, 1.55, 160);
    c.win(x, y, w, 1.35, PVC, i === 1 ? 1 : 2, { bar: 0.28 });
  },
  /* yellow plaster, white pilasters and cornice, arched ground floor (Tole Bi 57) */
  stalin(c, i, j) {
    const { W, H } = c;
    c.wall();
    const sur = (x, y, w, h) => c.trim(x - 0.2, y - 0.16, w + 0.4, h + 0.36, 172);
    if (j === 3) {
      for (let y = 0.8, k = 0; y < H - 0.4; y += 0.42, k++) {
        c.box('#e2dfd8', 200, 88, 0, y, W, 0.035);
        for (let x = k % 2 ? 0 : 0.5; x < W; x += 1) c.box('#e2dfd8', 200, 92, x, y, 0.03, 0.42);
      }
      c.trim(0, H - 0.3, W, 0.3, 215);
      if (i === 3) return;
      const w = i === 2 ? 2.2 : 1.35,
        x = (W - w) / 2,
        y = i === 2 ? 0 : 1.05,
        top = i === 2 ? 2.95 : 2.95;
      c.shape(TRIM, 0, 178, (q, Y) => {
        q.moveTo(x - 0.2, Y(y));
        q.lineTo(x - 0.2, Y(top - w / 2));
        q.arc(x + w / 2, Y(top - w / 2), w / 2 + 0.2, Math.PI, 0);
        q.lineTo(x + w + 0.2, Y(y));
      });
      if (i === 2) {
        return passage(c, x, w, top);
      }
      c.shape('#dedbd3', 0, 105, (q, Y) => {
        q.moveTo(x, Y(y));
        q.lineTo(x, Y(top - w / 2));
        q.arc(x + w / 2, Y(top - w / 2), w / 2, Math.PI, 0);
        q.lineTo(x + w, Y(y));
      });
      c.glass(x, y, w, top - w / 2 - y + 0.05, PVC, 2);
      // the round top is glass as well, with bars like a fan
      const cx = x + w / 2,
        cy = top - w / 2 + 0.05,
        R = w / 2 - 0.08;
      c.shape('#2b3a44', 0, 70, (q, Y) => q.arc(cx, Y(cy), R, Math.PI, 0), 255);
      c.shape('#dedbd3', 0, 105, (q, Y) => {
        for (const a of [0.25, 0.5, 0.75]) {
          const s = Math.sin(a * Math.PI),
            k = Math.cos(a * Math.PI),
            t = 0.025;
          q.moveTo(cx - s * t, Y(cy - k * t));
          q.lineTo(cx + k * R - s * t, Y(cy + s * R + k * t));
          q.lineTo(cx + k * R + s * t, Y(cy + s * R - k * t));
          q.lineTo(cx + s * t, Y(cy + k * t));
          q.closePath();
        }
        q.moveTo(cx + R * 0.4, Y(cy));
        q.arc(cx, Y(cy), R * 0.4, 0, Math.PI, true);
      });
      return;
    }
    // pilasters on the bay lines
    c.box('#f7f4ec', 0, 178, -0.01, 0, 0.24, H);
    c.box('#f7f4ec', 0, 178, W - 0.23, 0, 0.24, H);
    c.dark(0.16, 0.23, 0, 0.06, H);
    if (j === 0) {
      c.trim(0, H - 0.75, W, 0.75, 190);
      for (let x = 0.05; x < W; x += 0.31)
        (c.box(TRIM, 0, 235, x, H - 0.42, 0.17, 0.2), c.dark(0.2, x + 0.17, H - 0.42, 0.14, 0.2));
    }
    if (i === 3 && j !== 1) return;
    const nar = i === 1,
      w = nar ? 0.85 : 1.3,
      x = (W - w) / 2,
      y = 0.75,
      h = 1.95;
    if (i === 2 || i === 3) {
      sur(x, 0.15, w, 2.55);
      c.glass(x, 0.15, w, 2.55, PVC, 2, { bar: 0.25 });
      // baluster balcony
      c.box('#8a857b', 0, 95, 0.3, 0.08, W - 0.6, 0.9);
      c.dark(0.25, 0.3, 0.08, W - 0.6, 0.9);
      for (let k = 0; k < 9; k++) c.box(TRIM, 0, 210, 0.36 + (k * (W - 0.72)) / 9, 0.1, 0.15, 0.85);
      c.trim(0.25, 0.95, W - 0.5, 0.12, 225);
      c.trim(0.25, 0, W - 0.5, 0.14, 225);
      return;
    }
    sur(x, y, w, h);
    c.win(x, y, w, h, PVC, nar ? 1 : 2, { bar: 0.27, sill: TRIM });
    if (j === 2)
      c.shape(TRIM, 0, 225, (q, Y) => {
        q.moveTo(x - 0.34, Y(y + h + 0.2));
        q.lineTo(x + w / 2, Y(y + h + 0.58));
        q.lineTo(x + w + 0.34, Y(y + h + 0.2));
      });
    else if (j === 1) c.trim(x - 0.28, y + h + 0.2, w + 0.56, 0.13, 225);
    c.box('#efece2', 90, 145, x - 0.05, 0.16, w + 0.1, 0.36);
  },
  /* the same years, simpler: bare plaster with white frames round the windows */
  plain(c, i, j) {
    const { W, H } = c;
    c.wall();
    if (j === 3) {
      c.trim(0, H - 0.14, W, 0.14, 180);
    }
    if (j === 0) c.trim(0, H - 0.4, W, 0.4, 195);
    if (i === 3 && j !== 1) return;
    if (i === 2 && j === 3) {
      c.trim(W / 2 - 0.85, 0, 1.7, 2.7, 175);
      return door(c, W / 2 - 0.6, 1.2, 2.3, WOOD);
    }
    if (i >= 2) return balcony(c, i === 2 && j === 1 ? 'open' : 'pvc', { rails: true });
    const w = i === 1 ? 0.8 : 1.35,
      x = (W - w) / 2,
      y = j === 3 ? 1.05 : 0.85;
    c.trim(x - 0.16, y - 0.12, w + 0.32, 2, 165);
    c.win(x, y, w, 1.75, PVC, i === 1 ? 1 : 2, { bar: 0.27, sill: TRIM });
  },
  /* carved brown frames in pairs between thin white strips, plain wide windows below (Tulebaev 25) */
  merchant(c, i, j) {
    const { W, H } = c,
      BR = '#6f4c38';
    c.wall();
    for (const x of [0, W - 0.09]) c.box(TRIM, 0, 160, x, 0, 0.09, H);
    if (j === 0) {
      c.box(BR, 0, 190, 0, H - 0.3, W, 0.3);
      for (let x = 0; x < W; x += 0.2) c.dark(0.35, x, H - 0.3, 0.09, 0.13);
    }
    if (j === 3) {
      c.trim(0, H - 0.42, W, 0.42, 175);
      for (let x = 0; x < W; x += 0.2) c.dark(0.2, x, H - 0.36, 0.1, 0.13);
      if (i === 3) return;
      if (i === 2) return door(c, W / 2 - 0.55, 1.1, 2.3, '#3f6b45', 0.1);
      c.trim(W / 2 - 0.82, 0.98, 1.64, 1.72, 160);
      return c.win(W / 2 - 0.7, 1.08, 1.4, 1.5, PVC, 3, { bar: 0.3 });
    }
    if (i === 3) return;
    const w = 0.86,
      y = 0.95,
      h = 1.7;
    for (const m of [W * 0.28, W * 0.72]) {
      const x = m - w / 2;
      c.dark(0.18, x - 0.12, y - 0.5, w + 0.3, 0.1);
      // a wavy head, toothed sides and a panel below
      c.shape(BR, 0, 185, (q, Y) => {
        q.moveTo(x - 0.17, Y(y - 0.42));
        q.lineTo(x - 0.17, Y(y + h + 0.05));
        q.quadraticCurveTo(x + w / 2, Y(y + h + 0.5), x + w + 0.17, Y(y + h + 0.05));
        q.lineTo(x + w + 0.17, Y(y - 0.42));
      });
      for (let k = 0; k < 8; k++)
        for (const s of [x - 0.17, x + w + 0.09]) c.dark(0.35, s, y + 0.1 + k * 0.21, 0.08, 0.09);
      c.dark(0.3, x - 0.17, y - 0.1, w + 0.34, 0.05);
      c.glass(x, y, w, h, PVC, 2, { bar: 0.3 });
    }
  },
  panel(c, i, j) {
    const { W, H } = c;
    c.wall();
    c.pebbles();
    c.dark(r() * 0.05, 0, 0, W, H);
    c.joints();
    if (j === 0) c.box('#c9c6be', 120, 175, 0, H - 0.22, W, 0.22);
    if (i === 3 && j !== 1) return;
    if (i === 2 && j === 3) return door(c, W / 2 - 0.6, 1.2, 2.1, '#59616a');
    if (i >= 2) return balcony(c, j === 0 ? 'pvc' : j === 2 ? 'wood' : i === 2 ? 'open' : 'pvc');
    if (i === 1) return c.win(W / 2 - 0.5, 0.85, 1, 1.4, PVC, 2);
    c.win(W / 2 - 0.75, 0.85, 1.5, 1.4, j === 1 ? '#a08a72' : PVC, j === 1 ? 2 : 3);
  },
  brick(c, i, j) {
    const { W, H } = c;
    c.wall();
    c.bricks(0.13);
    if (j === 0)
      for (const k of [0.1, 0.25])
        (c.box('#ece8e0', 230, 185, 0, H - k, W, 0.08), c.dark(0.2, 0, H - k - 0.05, W, 0.05));
    if (i === 3 && j !== 1) return;
    if (i === 2 && j === 3) return door(c, W / 2 - 0.6, 1.2, 2.1, '#4d5a52');
    if (i >= 2) return balcony(c, j === 0 ? 'open' : j === 2 ? 'wood' : i === 2 ? 'open' : 'pvc');
    const w = i === 1 ? 0.95 : 1.45;
    c.box('#d5d1c8', 0, 150, W / 2 - w / 2 - 0.12, 2.25, w + 0.24, 0.16);
    c.win(W / 2 - w / 2, 0.85, w, 1.4, j === 2 ? '#a08a72' : PVC, i === 1 ? 2 : 3);
  },
  /* nine floors of panels with recessed loggias */
  loggia(c, i, j) {
    const { W, H } = c;
    c.wall();
    c.pebbles(160);
    c.joints();
    if (j === 0) c.box('#d5d2ca', 0, 180, 0, H - 0.35, W, 0.35);
    if (i === 3 && j !== 1) return;
    if (i === 2 && j === 3) return door(c, W / 2 - 0.7, 1.4, 2.2, '#59616a');
    if (i >= 2) {
      balcony(c, j === 0 ? 'open' : j === 2 ? 'wood' : i === 2 ? 'open' : 'pvc', { front: '#f3f1ea', paint: 40 });
      for (const x of [0, W - 0.24]) c.box('#fbfaf6', 120, 215, x, 0, 0.24, H);
      return;
    }
    if (i === 1) return c.win(W / 2 - 0.55, 0.85, 1.1, 1.45, PVC, 2);
    c.win(W / 2 - 0.95, 0.85, 1.9, 1.45, PVC, 3);
  },
  /* the 1970s sun screens: concrete lattice in front of loggias, slabs and fins round the windows */
  lattice(c, i, j) {
    const { W, H } = c;
    c.wall();
    if (j === 0) c.box('#efece4', 120, 205, 0, H - 0.5, W, 0.5);
    if (i === 3 && j !== 1) return c.joints();
    if (i === 2 && j === 3) return door(c, W / 2 - 0.8, 1.6, 2.3, '#4b5054');
    if (i >= 2) {
      c.box('#4a4640', 0, 40, 0.12, 0.1, W - 0.24, H - 0.2);
      c.glass(0.6, 0.5, W - 1.2, 2.1, '#8f8a80', 3);
      const n = 4,
        k = (W - 0.24) / n,
        m = 3,
        q = (H - 0.2) / m;
      for (const [g, s, t, d] of [
        [c.g, 'rgba(20,16,12,.55)', 0.13, 0.05],
        [c.g, '#f3f0e8', 0.12, 0],
        [c.a, 'rgb(0,90,235)', 0.12, 0],
      ]) {
        g.strokeStyle = s;
        g.lineWidth = t;
        for (let a = 0; a < n; a++)
          for (let b = 0; b < m; b++) {
            const x = 0.12 + (a + 0.5) * k + d,
              y = 0.1 + (b + 0.5) * q + d;
            g.beginPath();
            // two facing horns inside a square, a plain take on the ram's horn ornament
            if (i === 2) {
              g.arc(x, y - q * 0.27, q * 0.24, 0.2, Math.PI - 0.2);
              g.moveTo(x + q * 0.24, y + q * 0.27);
              g.arc(x, y + q * 0.27, q * 0.24, -0.2, Math.PI + 0.2, true);
            } else {
              g.moveTo(x, y - q * 0.46);
              g.lineTo(x + k * 0.46, y);
              g.lineTo(x, y + q * 0.46);
              g.lineTo(x - k * 0.46, y);
              g.closePath();
            }
            g.stroke();
          }
        for (let a = 0; a <= n; a++) g.strokeRect(0.12 + a * k + d, 0.1 + d, 0.001, H - 0.2);
        g.strokeRect(0.12 + d, 0.1 + d, W - 0.24, H - 0.2);
      }
      return;
    }
    const w = i === 1 ? 1.2 : 2.3,
      x = (W - w) / 2;
    c.win(x, 0.85, w, 1.55, PVC, i === 1 ? 2 : 3);
    c.box('#f3f0e8', 100, 230, 0, 2.62, W, 0.16);
    c.dark(0.34, 0, 2.3, W, 0.32);
    for (const s of [0, W - 0.16]) (c.box('#f3f0e8', 100, 230, s, 0, 0.16, H), c.dark(0.25, s + 0.16, 0, 0.1, H));
  },
  /* offices of the 1970s: grey pebble panels and window bands (Bogenbai 156) */
  ribbon(c, i, j) {
    const { W, H } = c;
    c.wall('#e9e8e4');
    c.pebbles(420);
    c.joints(true, false);
    if (j === 0) c.box('#6b645c', 0, 60, 0, H - 0.4, W, 0.4);
    if (j === 3) {
      if (i === 3) return;
      if (i === 2) return door(c, W / 2 - 0.9, 1.8, 2.4, '#3a4046');
      return c.glass(0.1, 0.75, W - 0.2, 2.1, '#8d8f90', 2, { low: '#5a6468' });
    }
    if (i === 3 && j !== 1) return;
    c.dark(0.3, 0, 1, W, 1.8);
    c.glass(0, 1.05, W, 1.7, j === 2 ? PVC : '#6f7376', 4, { top: '#1b2a38', low: '#51687a', t: 0.05 });
    c.box('#b5b3ad', 0, 185, 0, 0.98, W, 0.07);
  },
  /* blocks of the 1990s and 2000s: warm plaster, cream strips, stacked blue-green bays (Seifullin) */
  infill(c, i, j) {
    const { W, H } = c;
    c.wall();
    if (j === 0) c.box('#ede6d6', 0, 200, 0, H - 0.45, W, 0.45);
    if (i === 3 && j !== 1) return c.box('#efe8da', 0, 160, 0, 0, 0.3, H);
    if (i === 2 && j === 3) return door(c, W / 2 - 0.7, 1.4, 2.3, '#4a4038');
    if (i >= 2) {
      const T = { top: '#1d5161', low: '#4d93a3', t: 0.06 };
      c.box('#ede6d6', 0, 160, 0, 0, W, H);
      c.box('#2f6475', 0, 215, 0.3, 0, W - 0.6, H);
      if (j === 1 && i === 2) c.glass(0.32, 1, W - 0.64, 1.85, '#e8ecec', 4, { t: 0.06, low: '#6d7b80' });
      else c.glass(0.32, 0.95, W - 0.64, 1.9, '#3c6f7e', 4, T);
      c.box('#cfe0e2', 0, 220, 0.3, 0.86, W - 0.6, 0.07);
      return;
    }
    const w = i === 1 ? 0.85 : 1.7;
    c.win(W / 2 - w / 2, 0.8, w, 1.6, j === 2 ? '#6b4a38' : PVC, i === 1 ? 1 : 3);
  },
  /* curtain wall; the building's colour is the colour of the glass */
  glass(c, i, j) {
    const { W, H } = c,
      p = { top: '#8f9aa2', low: '#dfe8ec', paint: 255, t: 0.06 };
    if (j === 3) {
      c.box('#5c6165', 0, 128, 0, 0, W, H);
      c.glass(0, 0.25, W, H - 0.8, '#565b5f', 2, { ...p, top: '#59636a', low: '#a9b4ba' });
      if (i === 2) door(c, W / 2 - 0.9, 1.8, 2.4, '#2f3437');
      return c.box('#cfd2d3', 0, 200, 0, H - 0.5, W, 0.5);
    }
    c.box('#6b7276', 60, 118, 0, 0, W, H);
    c.glass(0, 0.95, W, H - 0.95, '#5d6468', 2, p);
    c.box(i === 1 ? '#cdd6da' : '#8d989f', 255, 120, 0.06, 0.06, W / 2 - 0.09, 0.86, 190);
    c.box(i === 1 ? '#cdd6da' : '#8d989f', 255, 120, W / 2 + 0.03, 0.06, W / 2 - 0.09, 0.86, 190);
    c.box('#c2c8ca', 0, 210, 0, 0, 0.07, H);
    if (j === 0) c.box('#d5d7d7', 0, 200, 0, H - 0.5, W, 0.5);
  },
  /* new housing and offices faced with stone-like slabs */
  clad(c, i, j) {
    const { W, H } = c;
    c.wall();
    for (let y = 0; y < H; y += 0.55) c.box('#cbc7bf', 200, 108, 0, y, W, 0.018);
    for (let x = 0; x < W; x += 0.825) c.box('#cbc7bf', 200, 108, x, 0, 0.018, H);
    if (j === 0) c.box('#a9a6a0', 0, 190, 0, H - 0.3, W, 0.3);
    if (i === 3 && j !== 1) return;
    if (i === 2 && j === 3) return door(c, W / 2 - 0.9, 1.8, 2.4, '#33383b');
    if (i >= 2) {
      c.box('#6a6e70', 0, 60, 0.2, 0, W - 0.4, H - 0.2);
      c.glass(0.2, 0.12, W - 0.4, H - 0.35, '#4a4f52', 3, { low: '#66757d' });
      if (i === 2) c.box('#bccdd2', 0, 200, 0.18, 0.05, W - 0.36, 1.02, 120);
      return;
    }
    const w = i === 1 ? 0.9 : 1.8;
    c.win(W / 2 - w / 2, 0.45, w, 2.25, '#4a4f52', i === 1 ? 1 : 2);
    if (i === 0) c.box('#8a7360', 0, 118, W / 2 + w / 2 + 0.05, 0.45, 0.42, 2.25);
  },
  /* schools, institutes, hospitals */
  public(c, i, j) {
    const { W, H } = c;
    c.wall();
    if (j === 3) c.trim(0, H - 0.18, W, 0.18, 190);
    if (j === 0) c.trim(0, H - 0.5, W, 0.5, 200);
    if (j !== 3) for (const x of [0, W - 0.2]) (c.box(TRIM, 60, 180, x, 0, 0.2, H), c.dark(0.12, x + 0.2, 0, 0.05, H));
    if (i === 3) return;
    if (i === 2 && j === 3) {
      c.trim(0.35, 0, W - 0.7, 3.1, 175);
      c.glass(0.55, 0.1, W - 1.1, 2.75, WOOD, 3, { bar: 0.22 });
      return;
    }
    const w = i === 1 ? 1.2 : 2,
      x = (W - w) / 2;
    c.trim(x - 0.1, 0.8, w + 0.2, 2.15, 160);
    c.win(x, 0.9, w, 1.95, PVC, i === 1 ? 2 : 3, { bar: 0.27, sill: TRIM });
    c.box('#e9e4d8', 90, 145, x, 0.15, w, 0.5);
  },
  shed(c, i, j) {
    const { W, H } = c;
    c.wall();
    if (j === 1 || j === 0) for (let x = 0; x < W; x += 0.2) c.dark(0.1, x, 0, 0.06, H);
    else c.bricks(0.1);
    if (j === 0) c.box('#9b978e', 0, 180, 0, H - 0.14, W, 0.14);
    if (j === 3) {
      if (i === 0 || i === 2) {
        c.box(i ? '#7d8a86' : '#8a7f74', 0, 100, 0.6, 0, 2.8, 2.5);
        for (let y = 0.1; y < 2.5; y += 0.25) c.dark(0.14, 0.6, y, 2.8, 0.04);
      } else if (i === 1) c.win(1.4, 1.5, 1.2, 0.8, '#8a867d', 2);
    } else if (i < 2) c.win(1.2, 1.5, 1.6, 0.8, '#8a867d', 3);
  },
  /* low shops and halls: metal panels and wide glass */
  retail(c, i, j) {
    const { W, H } = c;
    c.wall();
    for (const y of [0, 1.33, 2.66]) c.box('#c2c0ba', 200, 105, 0, y, W, 0.025);
    for (const x of [0, W / 2]) c.box('#c2c0ba', 200, 105, x, 0, 0.025, H);
    if (j === 0) c.box('#8f9294', 0, 185, 0, H - 0.3, W, 0.3);
    if (i === 3 && j !== 1) return;
    if (j === 3) {
      if (i === 1) return c.win(0.9, 1.1, 1.8, 1.5, '#5d6265', 2);
      c.glass(0.25, 0.3, W - 0.5, 2.6, '#5d6265', i === 2 ? 4 : 3, { low: '#7d888c' });
      if (i === 2) c.box('#c9cccd', 0, 170, W / 2 - 0.02, 0.9, 0.05, 0.6);
      return;
    }
    c.glass(0.3, 0.9, W - 0.6, 1.7, '#5d6265', i === 1 ? 2 : 3, { top: '#223843', low: '#53788a' });
  },
  /* the ground floor of a house with shops: any cell may stand beside any other */
  shops(c, i, j) {
    const { W, H } = c,
      F = ['#4a4d4f', PVC, '#5b4334', '#6f7577'][j],
      stone = ['#c3bfb8', '#cbbfae', '#9a9792', '#ddd7cb'][i];
    c.wall();
    c.box(stone, 0, 140, 0, 0, W, 2.8);
    for (let x = 0; x < W; x += 0.8) c.dark(0.12, x, 0, 0.02, 2.8);
    c.dark(0.2, 0, 0, W, 0.35);
    c.box('#55585a', 0, 175, 0, 2.72, W, 0.12);
    const x = 0.25,
      w = W - 0.5,
      lit = { top: '#3a3a36', low: '#7d7768' };
    if (i === 3) {
      door(c, 0.35, 1.05, 2.2, F);
      c.glass(0.42, 0.9, 0.9, 1.25, F, 1, lit);
      c.glass(1.7, 0.75, W - 2, 1.75, F, 1, lit);
    } else {
      c.glass(x, i === 1 ? 0.75 : 0.35, w, i === 1 ? 1.8 : 2.25, F, i === 2 ? 3 : 2, lit);
      // goods or people behind the glass, too dim to read
      for (let k = 0; k < 9; k++) {
        c.g.fillStyle = ['rgba(214,180,120,.35)', 'rgba(160,70,50,.3)', 'rgba(90,120,100,.35)', 'rgba(235,230,215,.3)'][
          (r() * 4) | 0
        ];
        const h = 0.2 + r() * 0.8;
        c.g.fillRect(x + 0.15 + r() * (w - 0.6), H - 0.85 - h, 0.15 + r() * 0.3, h);
      }
      if (i === 2) c.box('#dfe3e4', 0, 90, x + w / 3 + 0.08, 1, 0.05, 0.5);
    }
  },
};

/* paints every sheet; returns the pixels of both layers for two array textures */
export function paintSheets(size) {
  seed = 7;
  const make = (s) => {
      const c = document.createElement('canvas');
      c.width = c.height = s;
      return c.getContext('2d', { willReadFrequently: true });
    },
    half = size / 2,
    g = make(size),
    a = make(half),
    n = SHEETS.length,
    A = new Uint8Array(size * size * 4 * n),
    B = new Uint8Array(half * half * 4 * n);
  SHEETS.forEach((S, k) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        for (const [q, s] of [
          [g, size / 4],
          [a, half / 4],
        ]) {
          q.save();
          q.setTransform(s / S.w, 0, 0, s / S.h, i * s, j * s);
          q.beginPath();
          q.rect(0, 0, S.w, S.h);
          q.clip();
        }
        const c = new Cell(g, a, S),
          way = LOBBY[S.n] && ((i === 1 && j === 2) || (i === 2 && j === 1));
        PAINT[S.n](c, way ? 3 : i, way ? 3 : j); // round the lobby the bare wall of the ground floor
        if (way) lobby(c, i === 1, LOBBY[S.n]);
        g.restore();
        a.restore();
      }
    A.set(g.getImageData(0, 0, size, size).data, size * size * 4 * k);
    B.set(a.getImageData(0, 0, half, half).data, half * half * 4 * k);
  });
  return [A, B];
}

/* ---------- signs: what a place is, in Kazakh and Russian; no real or invented brands ---------- */
export const SIGNS = [
  ['КАФЕ', '#3a3532'],
  ['МЕЙРАМХАНА · РЕСТОРАН', '#4a3a2c'],
  ['ДӘРІХАНА · АПТЕКА', '#2f5d49'],
  ['БАНК', '#2f3f52'],
  ['ЕМХАНА · КЛИНИКА', '#dfe3e2'],
  ['ПОШТА · ПОЧТА', '#35506b'],
  ['АЗЫҚ-ТҮЛІК · ПРОДУКТЫ', '#44484a'],
  ['ГҮЛДЕР · ЦВЕТЫ', '#e6e1d6'],
  ['КІТАП · КНИГИ', '#51453a'],
  ['ШАШТАРАЗ · САЛОН', '#3b3b40'],
  ['ТІГІН · АТЕЛЬЕ', '#e2ddd2'],
  ['НАН · ХЛЕБ', '#6a4a35'],
  ['КОФЕ', '#2f3230'],
  ['ФОТО', '#dcdedd'],
  ['АЯҚ КИІМ · ОБУВЬ', '#4c4f52'],
  ['ОПТИКА', '#33505a'],
  ['ҚОНАҚ ҮЙ · ГОСТИНИЦА', '#3a3a44'],
];
export const HOTEL = 16;
export function paintSigns(g, W, H) {
  const rows = Math.ceil(SIGNS.length / 2);
  SIGNS.forEach(([s, c], i) => {
    const x = ((i % 2) * W) / 2,
      y = ((i >> 1) * H) / rows,
      w = W / 2,
      h = H / rows;
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
    g.fillStyle = parseInt(c.slice(1, 3), 16) > 150 ? '#2e3336' : '#f4efe2';
    g.font = `700 ${h * 0.56}px "Golos Text",Arial,sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, x + w / 2, y + h * 0.54, w * 0.92);
  });
}
