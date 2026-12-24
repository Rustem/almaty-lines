/* Almaty Lines - the city map that fills the screen: look around, find a place, go there.
   Nothing here runs while the map is closed, and nothing is drawn while it is open and nobody touches it.
   Two layers: the city (streets, lines, names) is painted into `base`, a little larger than the screen, and only again
   when the view leaves it or has come to rest at another zoom; the points and the player are drawn over it each time.
   Sizes are CSS pixels, places metres; v.k is pixels per metre. */
import { KINDS, inkOf } from './kinds.js';
import { bare, map, nameOf } from './map.js';
import { clamp } from './math.js';
import { fleet, paths } from './transport.js';
import { METRO } from './metro/index.js';
import { KT } from './koktobe.js';
import { arriveAt } from './arrive.js';
import { points as allPoints, shown, what } from './points.js';
import { $, el, metres } from './ui.js';

const SAVE = 'almaty-lines-map',
  TOUCH = 44, // a finger; closer points are one until the map is zoomed in
  KMAX = 5,
  EDGE = 110, // how much larger than the screen the painted city is, on each side
  OPENING = 0.36; // about 1.1 km across a phone
const v = { x: 0, z: 0, k: OPENING }, // the middle of the view and its scale
  base = document.createElement('canvas'),
  bv = { x: 0, z: 0, k: 0, w: 0, h: 0 }, // the view the city was painted for
  on = new Set(['sight', 'metro', 'tram', 'gondola']);
let K, // what game.js lends: { G, sights, toast, still }
  W = 0,
  H = 0,
  dpr = 1,
  open = false,
  groups = [], // points as shown at this zoom: { p, all } each at p.x, p.z
  groupsAt = 0,
  chosen = null,
  street = null, // picked in the search: drawn in yellow
  frame = 0,
  rest = 0;
export const points = () => allPoints(K.sights);
const visible = () => points().filter((p) => shown(p, K.G) && p.kinds.some((k) => on.has(k)));

/* ---------- pictures for the points ---------- */
const sprites = new Map();
/* little drawings in a box of 20 x 20 around 0, 0, white on the colour of the kind */
const GLYPH = {
  sight(g) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 3.7 : 8.8,
        a = (i * Math.PI) / 5 - Math.PI / 2;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 0.6);
    }
    g.fill();
  },
  bike(g) {
    g.lineWidth = 1.7;
    for (const x of [-5.3, 5.3]) {
      g.beginPath();
      g.arc(x, 2.6, 3.7, 0, 7);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(-5.3, 2.6);
    g.lineTo(-2.4, -3);
    g.lineTo(3.6, -3);
    g.lineTo(-0.6, 2.6);
    g.lineTo(-5.3, 2.6);
    g.moveTo(-0.6, 2.6);
    g.lineTo(-3, -5);
    g.moveTo(-4.8, -5.2);
    g.lineTo(-1.4, -5.2);
    g.moveTo(5.3, 2.6);
    g.lineTo(3, -5.8);
    g.lineTo(5.8, -5.8);
    g.stroke();
  },
  scooter(g) {
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0.4, -7.4);
    g.lineTo(4, -7.4);
    g.lineTo(6, 4);
    g.moveTo(5.4, 2.4);
    g.lineTo(2.6, 4.6);
    g.lineTo(-4, 4.6);
    g.stroke();
    for (const x of [-6, 6.4]) {
      g.beginPath();
      g.arc(x, 5.4, 2.3, 0, 7);
      g.fill();
    }
  },
  gondola(g) {
    g.lineWidth = 1.7;
    g.beginPath();
    g.moveTo(-8, -5.4);
    g.lineTo(8, -8.4);
    g.moveTo(0, -6.9);
    g.lineTo(0, -2.6);
    g.stroke();
    g.beginPath();
    g.roundRect(-6.4, -2.8, 12.8, 10.4, 3);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.fillRect(-4.6, -0.6, 3.9, 3.9);
    g.fillRect(0.7, -0.6, 3.9, 3.9);
    g.globalCompositeOperation = 'source-over';
  },
  metro(g) {
    g.font = '800 17px Unbounded,Arial';
    g.fillText('M', 0, 1);
  },
  // the three kinds of stop differ by shape as well as by colour: what they have on the roof
  tram(g, t = 'T') {
    GLYPH.bus(g, t);
  },
  trolley(g, t = 'T') {
    GLYPH.bus(g, t);
  },
  bus(g, t = 'B') {
    g.font = `800 ${t.length > 2 ? 12.5 : 15}px "Golos Text",Arial`;
    g.fillText(t, 0, 0.8);
  },
};
/* the picture of one kind, with a line number, for a visited sight, or a count; drawn once each */
function sprite(kind, text = '', got = false) {
  const key = [kind, text, got, dpr].join('|');
  let s = sprites.get(key);
  if (s) return s;
  const stop = ['tram', 'trolley', 'bus'].includes(kind),
    wide = stop && text ? Math.max(30, 12 + text.length * 8.6) : 30,
    w = wide + 8,
    h = 46;
  s = document.createElement('canvas');
  s.width = w * dpr;
  s.height = h * dpr;
  s.w = w;
  s.h = h;
  const g = s.getContext('2d'),
    c = kind === 'group' ? '#3a474e' : got ? '#2f7d5b' : KINDS[kind].color;
  g.scale(dpr, dpr);
  g.translate(w / 2, h / 2);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = g.lineCap = 'round';
  g.shadowColor = '#0006';
  g.shadowBlur = 4 * dpr;
  g.shadowOffsetY = dpr;
  g.fillStyle = '#fff';
  g.beginPath();
  if (kind === 'trolley' || kind === 'tram') {
    g.strokeStyle = c;
    g.lineWidth = 2.4;
    if (kind === 'trolley') {
      g.moveTo(-3, -14);
      g.lineTo(-8, -21);
      g.moveTo(4, -14);
      g.lineTo(-1, -21);
    } else {
      g.moveTo(-5, -14);
      g.lineTo(0, -21);
      g.lineTo(5, -14);
    }
    g.stroke();
    g.beginPath();
  }
  stop ? g.roundRect(-wide / 2, -15, wide, 30, 8) : g.arc(0, 0, 16, 0, 7);
  g.fill();
  g.shadowColor = 'transparent';
  g.fillStyle = c;
  g.beginPath();
  if (kind === 'metro') {
    g.arc(0, 0, 15, 0, 7);
    g.arc(0, 0, 12.4, 0, 7, true);
  } else stop ? g.roundRect(-wide / 2 + 2, -13, wide - 4, 26, 6.5) : g.arc(0, 0, 14, 0, 7);
  g.fill();
  g.fillStyle = g.strokeStyle = kind === 'metro' ? c : kind === 'group' ? '#fff' : inkOf(kind);
  if (kind === 'group') {
    g.font = '700 14px "Golos Text",Arial';
    g.fillText(text, 0, 1);
  } else {
    // on a sheet of its own, so that a glyph can cut holes into itself
    const q = document.createElement('canvas');
    q.width = s.width;
    q.height = s.height;
    const f = q.getContext('2d');
    f.scale(dpr, dpr);
    f.translate(w / 2, h / 2);
    f.fillStyle = f.strokeStyle = g.fillStyle;
    f.textAlign = 'center';
    f.textBaseline = 'middle';
    f.lineCap = f.lineJoin = 'round';
    GLYPH[kind](f, text || undefined);
    g.drawImage(q, -w / 2, -h / 2, w, h);
  }
  sprites.set(key, s);
  return s;
}
const lineText = (p) => {
  const k = p.kinds.find((q) => on.has(q)) || p.kind,
    n = p.lines.filter((l) => l.kind === k).map((l) => l.no);
  return [k, n.length > 2 ? n[0] + '+' : n.join(' ')];
};
const face = (p) => (p.lines ? sprite(...lineText(p)) : sprite(p.kind, '', !!K.G.stamps[p.id]));

/* ---------- points that a finger could not tell apart ---------- */
const FIRST = ['sight', 'gondola', 'metro', 'tram', 'trolley', 'bus', 'bike', 'scooter'];
/* each point joins the most important one within a finger of it, so what is shown is never closer than that */
function group(list, k) {
  const r = TOUCH / k,
    cells = new Map(),
    out = [],
    cell = (x, z) => Math.floor(x / r) + ',' + Math.floor(z / r);
  for (const p of [...list].sort((a, b) => FIRST.indexOf(a.kind) - FIRST.indexOf(b.kind))) {
    let near = null,
      m = r;
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const q of cells.get(cell(p.x + i * r, p.z + j * r)) || []) {
          const d = Math.hypot(q.p.x - p.x, q.p.z - p.z);
          if (d < m) {
            m = d;
            near = q;
          }
        }
    if (near) near.all.push(p);
    else {
      const q = { p, all: [p] },
        c = cell(p.x, p.z);
      out.push(q);
      (cells.get(c) || cells.set(c, []).get(c)).push(q);
    }
  }
  // the entrances of one station are one M, and the stops across the street from each other one stop, until there is
  // room for all of them
  for (const q of out) {
    q.one = q.all.every((p) => p === q.p || (p.st && p.st === q.p.st) || (p.stop && q.p.stop && p.name === q.p.name));
    q.as = q.one && q.p.stop && q.all.length > 1 ? both(q.all) : q.p;
  }
  return out;
}
/* several stops as one, for its picture */
function both(all) {
  const lines = new Map(all.flatMap((p) => p.lines).map((l) => [l.kind + l.no, l]));
  return { ...all[0], kinds: [...new Set(all.flatMap((p) => p.kinds))], lines: [...lines.values()] };
}
function regroup(force) {
  if (!force && Math.abs(Math.log(v.k / groupsAt)) < 0.06) return;
  groups = group(visible(), v.k);
  groupsAt = v.k;
}

/* ---------- the painted city ---------- */
let names; // of the streets, longest first: { s, t, wide, len, dir, roads }
function prepare() {
  if (names) return;
  const by = new Map();
  for (const r of map.roads) {
    r.box = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < r.p.length; i += 2) {
      r.box[0] = Math.min(r.box[0], r.p[i]);
      r.box[1] = Math.min(r.box[1], r.p[i + 1]);
      r.box[2] = Math.max(r.box[2], r.p[i]);
      r.box[3] = Math.max(r.box[3], r.p[i + 1]);
    }
    if (r.s < 0) continue;
    const q = by.get(r.s) || by.set(r.s, { s: r.s, len: 0, wide: 0, ux: 0, uz: 0, roads: [] }).get(r.s);
    q.roads.push(r);
    for (let i = 0; i + 3 < r.p.length; i += 2) {
      let dx = r.p[i + 2] - r.p[i],
        dz = r.p[i + 3] - r.p[i + 1];
      const l = Math.hypot(dx, dz);
      q.len += l;
      q.wide += l * r.w;
      if (dx * q.ux + dz * q.uz < 0) [dx, dz] = [-dx, -dz];
      q.ux += dx;
      q.uz += dz;
    }
  }
  names = [...by.values()].sort((a, b) => b.len - a.len);
  for (const q of names) {
    q.t = bare(nameOf(q.s).en);
    q.wide /= q.len || 1;
    const l = Math.hypot(q.ux, q.uz) || 1;
    q.ux /= l;
    q.uz /= l;
  }
}
/* the length of a street that lies within r of x, z keeps to this name */
function along(q, x, z, r) {
  for (const o of q.roads) {
    if (x < o.box[0] - r || z < o.box[1] - r || x > o.box[2] + r || z > o.box[3] + r) continue;
    for (let i = 0; i + 3 < o.p.length; i += 2) {
      const ex = o.p[i + 2] - o.p[i],
        ez = o.p[i + 3] - o.p[i + 1],
        t = clamp(((x - o.p[i]) * ex + (z - o.p[i + 1]) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      if (Math.hypot(x - o.p[i] - ex * t, z - o.p[i + 1] - ez * t) < r) return true;
    }
  }
  return false;
}
function paint() {
  prepare();
  const w = W + EDGE * 2,
    h = H + EDGE * 2,
    q = Math.min(dpr, 2),
    { k } = v;
  if (base.width !== Math.round(w * q) || base.height !== Math.round(h * q)) {
    base.width = Math.round(w * q);
    base.height = Math.round(h * q);
  }
  Object.assign(bv, v, { w, h });
  const g = base.getContext('2d', { alpha: false }),
    X = (x) => (x - v.x) * k + w / 2,
    Z = (z) => (z - v.z) * k + h / 2,
    x0 = v.x - w / 2 / k - 20,
    x1 = v.x + w / 2 / k + 20,
    z0 = v.z - h / 2 / k - 20,
    z1 = v.z + h / 2 / k + 20,
    trace = (p, m = 1) => {
      for (let i = 0; i < p.length; i += 2)
        i ? g.lineTo(X(p[i] * m), Z(p[i + 1] * m)) : g.moveTo(X(p[0] * m), Z(p[1] * m));
    };
  g.setTransform(q, 0, 0, q, 0, 0);
  g.fillStyle = '#ddd3bd'; // past the edge of the map
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#efe6d2';
  g.fillRect(X(map.x0), Z(map.z0), (map.x1 - map.x0) * k, (map.z1 - map.z0) * k);
  for (const [n, c] of [
    ['green', '#b5d295'],
    ['water', '#6fbad3'],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    for (const p of map[n] || []) {
      trace(p, 0.1);
      g.closePath();
    }
    g.fill('evenodd'); // a ring inside another is a hole
  }
  /* streets, all of one width at a time */
  g.lineCap = g.lineJoin = 'round';
  const wide = new Map();
  for (const r of map.roads) {
    if (r.box[0] > x1 || r.box[2] < x0 || r.box[1] > z1 || r.box[3] < z0) continue;
    const b = Math.max(3, Math.round(r.w / 2) * 2);
    (wide.get(b) || wide.set(b, []).get(b)).push(r);
  }
  const by = [...wide].sort((a, b) => a[0] - b[0]);
  for (const edge of [true, false])
    for (const [b, l] of by) {
      const px = Math.max(b > 12 ? 2 : b > 7 ? 1.2 : 0.8, b * k);
      if (edge && px < 1.5) continue;
      g.lineWidth = px + (edge ? Math.min(2.4, 0.8 + px * 0.12) : 0);
      g.strokeStyle = edge ? '#c9bb9b' : b > 12 ? '#fff' : '#fffdf6';
      g.beginPath();
      for (const r of l) trace(r.p);
      g.stroke();
    }
  if (street) {
    g.strokeStyle = '#f2b632';
    g.lineWidth = Math.max(5, street.wide * k);
    g.beginPath();
    for (const r of street.roads) trace(r.p);
    g.stroke();
  }
  /* lines of the kinds that are switched on */
  const step = clamp(Math.round(4 / k), 4, 24);
  for (const p of paths) {
    if (!on.has(p.line)) continue;
    g.strokeStyle = p.S.color;
    g.lineWidth = clamp(3 * k + 1.4, 2, 5);
    g.beginPath();
    let pen = false;
    for (let i = 0; i <= p.len; i += step) {
      const [x, z] = p.p[Math.min(i, p.len) % p.len],
        far = 40 + step;
      if (x < x0 - far || x > x1 + far || z < z0 - far || z > z1 + far) {
        pen = false;
        continue;
      }
      pen ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z));
      pen = true;
    }
    g.stroke();
  }
  if (on.has('metro')) METRO.drawMap(g, X, Z);
  if (on.has('gondola')) {
    g.strokeStyle = KINDS.gondola.color;
    g.lineWidth = 2.5;
    g.setLineDash([8, 6]);
    g.beginPath();
    trace([...KT.A, ...KT.B]);
    g.stroke();
    g.setLineDash([]);
  }
  label(g, X, Z, { x0, x1, z0, z1, k });
}
/* Names lie along their streets, at places fixed on the ground so that they stay put while the map moves: every
   `far` metres along the main direction of the street, wherever no other name is and the street runs on under it. */
function label(g, X, Z, { x0, x1, z0, z1, k }) {
  const taken = groups
      .map((q) => [X(q.p.x), Z(q.p.z), 24])
      .filter(([x, z]) => x > -30 && z > -30 && x < bv.w + 30 && z < bv.h + 30),
    far = 2 ** Math.round(Math.log2(440 / k));
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (const q of names) {
    if (q.len * k < 90) break;
    const F = q === street ? 15 : q.wide > 12 ? 13.5 : 12;
    if (q.wide * k < 0.5 && q !== street) continue; // the whole city on the screen: only the avenues
    g.font = `600 ${F}px "Golos Text",Arial`;
    const w = (q.w ??= g.measureText(q.t).width / F) * F * 0.5 + 3,
      phase = ((q.s * 7) % 10) / 10;
    for (const r of q.roads) {
      if (r.box[0] > x1 || r.box[2] < x0 || r.box[1] > z1 || r.box[3] < z0) continue;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const [ax, az, bx, bz] = [r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]],
          ta = (ax * q.ux + az * q.uz) / far - phase,
          tb = (bx * q.ux + bz * q.uz) / far - phase;
        for (let n = Math.ceil(Math.min(ta, tb)); n < Math.max(ta, tb); n++) {
          const f = (n - ta) / (tb - ta),
            x = ax + (bx - ax) * f,
            z = az + (bz - az) * f;
          if (x < x0 || x > x1 || z < z0 || z > z1) continue;
          let a = Math.atan2(bz - az, bx - ax);
          if (a > Math.PI / 2 - 0.2) a -= Math.PI;
          if (a < -Math.PI / 2 - 0.2) a += Math.PI;
          const c = Math.cos(a),
            s = Math.sin(a);
          if (![-0.9, 0.9].every((u) => along(q, x + (c * w * u) / k, z + (s * w * u) / k, Math.max(12, 7 / k))))
            continue;
          const m = Math.ceil(w / 11),
            spots = Array.from({ length: m * 2 + 1 }, (_, j) => [
              X(x) + (c * w * (j - m)) / m,
              Z(z) + (s * w * (j - m)) / m,
              F * 0.75,
            ]);
          if (spots.some((o) => taken.some((t) => Math.hypot(t[0] - o[0], t[1] - o[1]) < t[2] + o[2]))) continue;
          taken.push(...spots);
          g.save();
          g.translate(X(x), Z(z));
          g.rotate(a);
          g.lineWidth = 3.5;
          g.strokeStyle = '#fbf7ec';
          g.strokeText(q.t, 0, 0);
          g.fillStyle = '#2b3338';
          g.fillText(q.t, 0, 0);
          g.restore();
        }
      }
    }
  }
}

/* ---------- putting it on the screen ---------- */
const px = (x) => (x - v.x) * v.k + W / 2,
  pz = (z) => (z - v.z) * v.k + H / 2;
function draw() {
  frame = 0;
  if (!open || !W) return;
  const s = v.k / bv.k,
    left = (bv.x - v.x) * v.k + W / 2 - (bv.w / 2) * s,
    top = (bv.z - v.z) * v.k + H / 2 - (bv.h / 2) * s,
    gap = left > 0 || top > 0 || left + bv.w * s < W || top + bv.h * s < H;
  regroup();
  if (!bv.k || (gap && !(s < 1 && fingers.size > 1)) || s > 2.6 || s < 0.45) {
    paint();
    return draw();
  }
  const g = $('mapc').getContext('2d', { alpha: false });
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (gap) {
    g.fillStyle = '#e6dcc6';
    g.fillRect(0, 0, W, H);
  }
  g.drawImage(base, left, top, bv.w * s, bv.h * s);
  if (v.k > 0.2)
    for (const c of fleet) {
      const x = px(c.x),
        z = pz(c.z);
      if (!on.has(c.kind) || x < -9 || z < -9 || x > W + 9 || z > H + 9) continue;
      g.fillStyle = c.S.color;
      g.strokeStyle = '#fff';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, z, 5, 0, 7);
      g.fill();
      g.stroke();
    }
  K.G.guide?.draw(g, px, pz, 0, 0, 1); // the way the player is being led
  for (const q of groups) if (q !== chosen?.g) mark(g, q);
  me(g);
  if (chosen?.p) {
    const x = px(chosen.p.x),
      z = pz(chosen.p.z);
    g.strokeStyle = '#f2b632';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x, z, 21, 0, 7);
    g.stroke();
    put(g, face(chosen.p), x, z);
  }
}
function put(g, s, x, z) {
  g.drawImage(s, x - s.w / 2, z - s.h / 2, s.w, s.h);
}
function mark(g, q) {
  const x = px(q.p.x),
    z = pz(q.p.z);
  if (x < -30 || z < -30 || x > W + 30 || z > H + 30) return;
  put(g, q.one ? face(q.as) : sprite('group', String(q.all.length)), x, z);
}
function me(g) {
  const p = K.G.p,
    x = px(p.x),
    z = pz(p.z);
  g.save();
  g.translate(x, z);
  g.fillStyle = '#1a73ff2e';
  g.beginPath();
  g.arc(0, 0, 24, 0, 7);
  g.fill();
  g.rotate(Math.PI - K.facing());
  g.fillStyle = '#1a73ff';
  g.beginPath();
  g.moveTo(0, -20);
  g.lineTo(8, -8);
  g.lineTo(-8, -8);
  g.fill();
  g.strokeStyle = '#fff';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 9, 0, 7);
  g.fill();
  g.stroke();
  g.restore();
}
/* the smallest scale: the whole city on the screen */
const least = () => Math.min(W / (map.x1 - map.x0), H / (map.z1 - map.z0)) * 0.95 || 0.05;
/* the middle of the view stays in the city: anywhere in it from close by, and ever nearer to its middle as the scale gets
   smaller, until the whole city stands in the middle of the screen. size: of the screen, in pixels */
function within(c, lo, hi, size) {
  const edge = Math.min((hi - lo) / 2, (size / 2 / v.k) * (least() / v.k) ** 2);
  return clamp(c, lo + edge, hi - edge);
}
/* the view has changed: draw at the next frame, and paint the city sharp once it comes to rest */
function changed(now) {
  v.k = clamp(v.k, least(), KMAX);
  v.x = within(v.x, map.x0, map.x1, W);
  v.z = within(v.z, map.z0, map.z1, H);
  clearTimeout(rest);
  rest = setTimeout(settled, 140);
  if (now) draw();
  else frame ||= requestAnimationFrame(draw);
}
function settled() {
  if (!open || fingers.size) return;
  if (bv.k !== v.k || Math.abs(bv.x - v.x) * v.k > EDGE / 2 || Math.abs(bv.z - v.z) * v.k > EDGE / 2) {
    regroup(true);
    paint();
    draw();
  }
  nearby();
}
function repaint() {
  regroup(true);
  paint();
  draw();
  nearby();
}
/* v moves so that the point under x, z of the screen stays there */
function zoom(f, x = W / 2, z = H / 2) {
  const k = clamp(v.k * f, least(), KMAX), // here already, or the view would move for a scale it does not get
    a = (x - W / 2) / v.k - (x - W / 2) / k,
    b = (z - H / 2) / v.k - (z - H / 2) / k;
  v.x += a;
  v.z += b;
  v.k = k;
  changed();
}

/* ---------- fingers and mouse ---------- */
const fingers = new Map();
let still = false, // nothing has moved since the finger came down
  spread = 0;
function listen(c) {
  const at = (e) => {
      const b = c.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    },
    span = () => {
      const [a, b] = [...fingers.values()];
      return b ? [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [0, ...a];
    };
  c.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    still = !fingers.size;
    if (fingers.size > 1) return;
    fingers.set(e.pointerId, at(e));
    spread = span()[0];
    $('mapq').blur();
    try {
      c.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  c.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const q = at(e);
    if (still && Math.hypot(q[0] - f[0], q[1] - f[1]) < 8) return;
    still = false;
    const [d0, x0, z0] = span();
    fingers.set(e.pointerId, q);
    const [d1, x1, z1] = span();
    v.x -= (x1 - x0) / v.k;
    v.z -= (z1 - z0) / v.k;
    if (spread && d0 && d1) zoom(d1 / d0, x1, z1);
    else changed();
  });
  const up = (e) => {
    if (!fingers.delete(e.pointerId)) return;
    spread = 0;
    if (still && e.type === 'pointerup') tap(...at(e));
    else changed();
    still = false;
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.01 : 0.0028)), ...at(e));
    },
    { passive: false },
  );
}
function tap(x, z) {
  let m = TOUCH / 2,
    hit = null;
  for (const q of groups) {
    const d = Math.max(Math.abs(px(q.p.x) - x), Math.abs(pz(q.p.z) - z));
    if (d <= m) {
      m = d;
      hit = q;
    }
  }
  if (!hit) return pick(null);
  if (hit.one) return hit.all.length > 1 ? pick(null, hit.all) : pick(hit.p);
  // zoom in until they come apart; what never does is offered as a list
  const all = hit.all,
    X = all.map((p) => p.x),
    Z = all.map((p) => p.z),
    size = Math.max(Math.max(...X) - Math.min(...X), Math.max(...Z) - Math.min(...Z));
  if (group(all, KMAX).length < 2 || v.k > KMAX * 0.9) return pick(null, all);
  let k = Math.max(v.k * 2, (Math.min(W, H) * 0.55) / size);
  while (k < KMAX && group(all, k).length < 2) k *= 1.3;
  pick(null);
  look((Math.max(...X) + Math.min(...X)) / 2, (Math.max(...Z) + Math.min(...Z)) / 2, Math.min(k, KMAX));
}
/* go to a view, gliding unless the player asked for less motion */
let glide = 0;
function look(x, z, k) {
  cancelAnimationFrame(glide);
  const from = { ...v },
    t0 = performance.now(),
    to = { x, z, k: clamp(k, least(), KMAX) };
  if (K.G.stop || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    Object.assign(v, to);
    return changed(true);
  }
  const go = (t) => {
    if (!open || fingers.size) return;
    const f = clamp((t - t0) / 260, 0, 1),
      e = 1 - (1 - f) ** 3;
    v.k = from.k * (to.k / from.k) ** e;
    v.x = from.x + (to.x - from.x) * e;
    v.z = from.z + (to.z - from.z) * e;
    changed(true);
    if (f < 1) glide = requestAnimationFrame(go);
  };
  glide = requestAnimationFrame(go);
}

/* ---------- the card ---------- */
const far = (p) => `${metres(Math.hypot(p.x - K.G.p.x, p.z - K.G.p.z))} away`.replaceAll(' ', '\u00a0');
function icon(p) {
  const s = face(p),
    c = el('canvas');
  c.width = s.width;
  c.height = s.height;
  c.style.width = s.w + 'px';
  c.style.height = s.h + 'px';
  c.getContext('2d').drawImage(s, 0, 0);
  return c;
}
/* one point as a line to press: in the search, the list beside the map, and for points on one spot */
function entry(p) {
  const b = el('button', '.pt'),
    t = el('span');
  t.append(el('b', '', p.name), el('small', '', `${what(p, K.G)} · ${far(p)}`));
  b.append(icon(p), t);
  b.onclick = () => {
    find('');
    show(p);
  };
  return b;
}
const LEAVING = { tram: 'tram', trolley: 'trolleybus', bus: 'bus' };
function pick(p, several) {
  const c = $('mapcard'),
    { G } = K;
  chosen = p ? { p, g: groups.find((q) => q.all.includes(p)) } : null;
  street = null;
  c.hidden = !p && !several;
  if (several) {
    const [a, ...more] = several,
      same = a.st ? `${a.st.n.en} metro` : more.every((p) => p.name === a.name) ? a.name : '';
    c.replaceChildren(el('h3', '', same || `${several.length} places here`), ...several.map(entry));
  }
  if (p) {
    const go = el('button', '.pri', 'Go here'),
      way = el('button', '', 'Take me there'),
      two = el('div', '.two', go, way),
      head = el('div', '.head'),
      t = el('div');
    t.append(el('h3', '', p.name), el('p', '', `${what(p, G)} · ${far(p)}`));
    head.append(icon(p), t);
    go.id = 'mapgo';
    way.id = 'mapway';
    way.hidden = !G.guide?.knows(p);
    c.replaceChildren(head);
    if (p.text) c.append(el('p', '.about', p.text));
    const riding = G.ride ? LEAVING[G.ride.v.kind] : G.gon ? 'gondola' : METRO.ride ? 'train' : G.bike ? 'bicycle' : '';
    if (riding) c.append(el('p', '.about', G.bike ? 'What you ride stays here.' : `You will leave the ${riding}.`));
    c.append(two);
    go.onclick = () => {
      close();
      arriveAt(p);
    };
    way.onclick = () => {
      close();
      G.guide.to(p);
    };
  }
  $('map').classList.toggle('carded', !c.hidden);
  $('map').style.setProperty('--card', c.offsetHeight + 'px'); // the Me button stands above it
  if (open) draw();
}
/* bring a point into view, switch its kind on, and open its card */
function show(p) {
  if (!p.kinds.some((k) => on.has(k))) {
    on.add(p.kinds[0]);
    buttons();
  }
  // above the card, and close enough to stand alone if it can
  const k = Math.max(v.k, 1.1);
  look(p.x, p.z + (W < 700 ? 70 / k : 0), k);
  regroup(true);
  pick(p);
  repaint();
}

/* ---------- search ---------- */
/* Any script, any spelling, down to the sound: "Абылай хан", "Abylai Khan" and "Abylay-khan" are the same */
const CYR = Object.fromEntries(
  'а:a ә:a б:b в:v г:g ғ:g д:d е:e ё:e ж:j з:z и:i й:i к:k қ:k л:l м:m н:n ң:n о:o ө:o п:p р:r с:s т:t у:u ұ:u ү:u ф:f х:h һ:h ц:ts ч:ch ш:sh щ:sh ъ: ы:i і:i ь: э:e ю:iu я:ia'
    .split(' ')
    .map((q) => q.split(':')),
);
export const fold = (t) =>
  [...t.toLowerCase()]
    .map((c) => CYR[c] ?? c)
    .join('')
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’ʼ"«».]/g, '')
    .replace(/ı/g, 'i')
    .replace(/zh|dzh/g, 'j')
    .replace(/kh/g, 'h')
    .replace(/q/g, 'k')
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/ie/g, 'e')
    .replace(/(.)\1+/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
let index,
  former = null; // { today's Russian name: [last year of the old one, its Russian and English] } from the facts about years
async function loadFormer() {
  former = {};
  try {
    const r = await fetch('data/eras.json');
    if (r.ok) former = (await r.json()).s;
  } catch (e) {} // the search then knows a few old names less
  index = null;
  if (open && $('mapq').value.trim()) find($('mapq').value);
}
const onceBy = (ru) => (former?.[(ru || '').toLowerCase()] || []).slice(1);
function results(text) {
  prepare();
  const q = fold(text);
  if (!q) return [];
  index ||= [
    ...points()
      .filter((p) => !p.row)
      .map((p) => ({
        p,
        w: [p.name, ...p.aka, ...onceBy(p.ru), ...(p.lines || []).map((l) => `${KINDS[l.kind].label} ${l.no}`)],
      })),
    ...names.map((s) => {
      const n = nameOf(s.s),
        old = onceBy(n.ru);
      return { s, n, old: old[1], w: [n.en, n.ru, n.kk, map.names[s.s][3], n.now, ...old].filter(Boolean) };
    }),
  ].map((o) => ({ ...o, w: o.w.map(fold) }));
  const out = [];
  for (const o of index) {
    let m = 9;
    for (const w of o.w)
      m = Math.min(
        m,
        w === q ? 0 : w.startsWith(q) ? 1 : w.includes(' ' + q) ? 2 : w.includes(q) && q.length > 2 ? 3 : 9,
      );
    if (m > 3) continue;
    // sights and streets first, then what is near
    const at = o.p || nearest(o.s);
    out.push({
      ...o,
      at,
      c:
        m * 10 +
        (o.p ? FIRST.indexOf(o.p.kind) * 2 : 1) +
        Math.min(9, Math.hypot(at.x - K.G.p.x, at.z - K.G.p.z) / 700),
    });
  }
  // the map has some streets twice, spelled alike
  return out
    .sort((a, b) => a.c - b.c)
    .filter((o, i, l) => o.p || l.findIndex((q) => q.n?.en === o.n.en) === i)
    .slice(0, 12);
}
/* the corner of a street closest to the player */
function nearest(s) {
  let m = 1e9,
    o = null;
  for (const r of s.roads)
    for (let i = 0; i < r.p.length; i += 2) {
      const d = Math.hypot(r.p[i] - K.G.p.x, r.p[i + 1] - K.G.p.z);
      if (d < m) {
        m = d;
        o = { x: r.p[i], z: r.p[i + 1] };
      }
    }
  return o;
}
function find(text) {
  const box = $('mapr'),
    q = $('mapq');
  if (q.value !== text) q.value = text;
  const l = results(text);
  $('map').classList.toggle('finding', !!text.trim());
  if (!text.trim()) return nearby();
  box.replaceChildren(
    ...l.map((o) => {
      if (o.p) return entry(o.p);
      const b = el('button', '.pt'),
        t = el('span'),
        n = o.n;
      t.append(
        el('b', '', n.en),
        el(
          'small',
          '',
          `Street${n.now ? ` · today ${n.now}` : o.old || n.old ? ` · once ${o.old || n.old}` : ''} · ${far(o.at)}`,
        ),
      );
      b.append(el('i', '.st'), t);
      b.onclick = () => {
        find('');
        pick(null);
        street = o.s;
        look(o.at.x, o.at.z, Math.max(v.k, 0.5));
        repaint();
      };
      return b;
    }),
  );
  if (!l.length)
    box.replaceChildren(el('p', '', 'Nothing by that name. Try a street, a sight or a line, such as “tram 4”.'));
}
/* on a wide screen the panel lists what is on the map just now, nearest to the middle first */
function nearby() {
  if ($('mapq').value.trim()) return;
  const wide = W && innerWidth >= 820;
  $('mapr').replaceChildren(
    ...(wide
      ? visible()
          .filter((p) => Math.abs(px(p.x) - W / 2) < W / 2 && Math.abs(pz(p.z) - H / 2) < H / 2)
          .sort((a, b) => Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z))
          .slice(0, 30)
          .map(entry)
      : []),
  );
}

/* ---------- opening, closing, buttons, keys ---------- */
function buttons() {
  $('mapf').replaceChildren(
    ...Object.entries(KINDS)
      .filter(([k]) => points().some((p) => p.kinds.includes(k) && shown(p, K.G)))
      .map(([k, o]) => {
        const b = el('button'),
          c = icon({ kind: k, id: '', lines: null });
        b.append(c, o.label);
        b.dataset.kind = k;
        b.setAttribute('aria-pressed', on.has(k));
        b.onclick = () => {
          on.has(k) ? on.delete(k) : on.add(k);
          b.setAttribute('aria-pressed', on.has(k));
          try {
            localStorage.setItem(SAVE, JSON.stringify([...on]));
          } catch (e) {}
          if (chosen && !chosen.p.kinds.some((q) => on.has(q))) pick(null);
          repaint();
        };
        return b;
      }),
  );
}
function size() {
  if (!open) return;
  const c = $('mapc');
  W = c.clientWidth;
  H = c.clientHeight;
  dpr = Math.min(3, devicePixelRatio || 1);
  c.width = W * dpr;
  c.height = H * dpr;
  changed(true);
  repaint();
}
export const TRAVEL = {
  get isOpen() {
    return open;
  },
  /* K: { G, sights, facing: () => which way the player looks, still: () => let go of all keys } */
  init(k) {
    K = k;
    try {
      const l = JSON.parse(localStorage.getItem(SAVE));
      if (Array.isArray(l)) {
        on.clear();
        for (const q of l) if (KINDS[q]) on.add(q);
      }
    } catch (e) {}
    listen($('mapc'));
    $('mapx').onclick = close;
    $('mapme').onclick = () => look(K.G.p.x, K.G.p.z, Math.max(v.k, OPENING));
    $('mapin').onclick = () => zoom(1.6);
    $('mapout').onclick = () => zoom(1 / 1.6);
    $('mapq').oninput = (e) => find(e.target.value);
    addEventListener('resize', size);
    // a font that comes late changes the width of the names
    document.fonts?.addEventListener?.('loadingdone', () => {
      sprites.clear();
      names?.forEach((q) => (q.w = undefined));
      if (open) repaint();
    });
  },
  /* shows the city around the player, or a point with its card */
  open(p) {
    if (open || K.G.arriving) return;
    open = true;
    K.still();
    document.exitPointerLock?.();
    $('map').hidden = false;
    Object.assign(v, { x: K.G.p.x, z: K.G.p.z, k: OPENING });
    street = null;
    $('mapq').value = '';
    $('map').classList.remove('finding');
    if (!former) loadFormer();
    buttons();
    pick(null);
    size();
    if (p) show(p);
  },
  close,
  toggle: () => (open ? close() : TRAVEL.open()),
  /* the only keys that do anything while the map is open */
  key(e) {
    if (e.code === 'Escape') return close();
    if (e.target === $('mapq')) {
      if (e.code === 'Enter') $('mapr').querySelector('button')?.click();
      return;
    }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
    if (step) {
      v.x += (step[0] * 90) / v.k;
      v.z += (step[1] * 90) / v.k;
      changed();
      e.preventDefault();
    } else if (e.key === '+' || e.key === '=') zoom(1.4);
    else if (e.key === '-' || e.key === '_') zoom(1 / 1.4);
    else if (e.code === 'KeyM' && !e.repeat) close();
  },
  /* for tests: where things are on the screen, and what a redraw costs */
  view: v,
  groups: () => groups.map((q) => ({ x: px(q.p.x), z: pz(q.p.z), n: q.all.length, one: q.one, id: q.p.id })),
  look: (x, z, k) => (look(x, z, k), repaint()),
  results: (t) => results(t).map((o) => o.p?.name || o.n.en),
  paint,
  draw,
};
function close() {
  if (!open) return;
  open = false;
  fingers.clear();
  cancelAnimationFrame(glide);
  clearTimeout(rest);
  document.activeElement?.blur?.();
  $('map').hidden = true;
  base.width = base.height = bv.k = 0; // 10 MB that the game may need
}
