/* Republic Square: the Independence Monument (1996), the city hall (1979, rebuilt 2023), the two bent studio buildings,
   the two towers, the triangular fountains and the glass dome of the former mall. Plans and heights from OpenStreetMap;
   faces measured on reference/republic-square/ (city-hall-2015, monument-2024, panorama-2022).
   The widths and levels of the monument come from a camera fitted to monument-2024.jpg with the top held at 29 m.
   See docs/sights/republic-square.md.
   Estimated: which way the warrior faces, the poses and places of the four figures at his feet, what the bronze panels
   show, the backs and courtyards of every building, all night lighting, the forecourt of the city hall. The 2026
   planting of the south half is not known in detail and is left as the map has it. No lettering is drawn. */
import * as THREE from 'three';
import { lit, part } from '../city.js';
import { YEAR } from '../era.js';

const S = 512,
  REBUILT = YEAR >= 2023, // the city hall after the fire
  MALL = YEAR >= 2010,
  STELE = YEAR >= 1997;
const MARBLE = REBUILT ? '#dedcd8' : '#f0e8dc',
  SIDE = REBUILT ? '#dccdb2' : '#e6d8c0',
  CAP = '#d6c9b0',
  CAPDARK = '#a39780',
  GREY = '#b4b5ae',
  GRANITE = '#b39a8d',
  GRANITE2 = '#a28a7e',
  BRONZE = '#46504b',
  WHITE = '#f1f0eb',
  ROOF = '#96969a',
  TEAL = '#3fa9b5';

/* ---------- two painted sheets for the whole square ---------- */
const TALL = 435, // the full-height wall strips are this many pixels high
  HALL = 18.6, // metres of city hall wall in a strip
  WING = 17.6, // metres of studio wall in a strip
  STOREY = 3.05;
const R = {
  hallA: [0, 0, 96, TALL],
  hallB: [98, 0, 194, TALL],
  slim: [196, 0, 226, TALL],
  arch: [228, 0, 338, TALL],
  tall: [340, 0, 450, TALL],
  back: [452, 0, 512, TALL],
  strip: [0, 440, S, 470],
  shop: [0, 476, S, S],
  // the ornament sheet
  carve: [0, 0, 100, 84],
  lattice: [0, 88, 100, 230],
  rosette: [104, 0, 232, 128],
  gold: [236, 0, 300, 64],
  star: [236, 68, 300, 132],
  emblem: [304, 0, 432, 128],
  granite: [436, 0, S, 200],
  ribs: [104, 134, 300, 214],
  fins: [104, 218, 300, 290],
  marble: [304, 134, 432, 290],
  reliefA: [0, 294, 180, 390],
  reliefB: [184, 294, 364, 390],
  slats: [368, 294, S, 390],
  band: [0, 396, S, 476],
};
function windows(g, e, W, H) {
  g.fillStyle = '#e9e8e4';
  g.fillRect(0, 0, W, H);
  const pane = (x, y, w, h, frame, p, tone = '#23272c') => {
    part(g, frame, 90, x - 1.5, y - 1.5, w + 3, h + 3);
    part(g, tone, 40, x, y, w, h);
    const q = g.createLinearGradient(x, y, x + w, y + h);
    q.addColorStop(0, 'rgba(150,175,195,.28)');
    q.addColorStop(0.5, 'rgba(150,175,195,.05)');
    q.addColorStop(1, 'rgba(150,175,195,.2)');
    g.fillStyle = q;
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.fillRect(x, y, w, 3);
    lit(e, x, y, w, h, p);
  };
  const k = TALL / HALL,
    Y = (m) => TALL - m * k;
  // the city hall: five storeys of paired windows, a wide one on top
  for (const r of [R.hallA, R.hallB, R.slim]) {
    const w = r[2] - r[0];
    part(g, '#fbfaf7', 150, r[0], 0, w, TALL);
    for (let f = 0; f < 6; f++) {
      const y = Y(0.9 + f * STOREY + 1.75),
        h = 1.75 * k;
      g.fillStyle = 'rgba(80,80,78,.16)';
      g.fillRect(r[0], y + h + 2, w, 1.2);
      g.fillRect(r[0], y - 3, w, 1);
      if (r === R.slim) pane(r[0] + 5, y - 6, w - 10, h + 9, '#6d5548', 0.35);
      else if (f === 5) {
        pane(r[0] + 18, y, w - 36, h, '#6d5548', 0.4);
        for (const q of [0.34, 0.66]) part(g, '#5b4539', 90, r[0] + 18 + (w - 36) * q, y, 1.5, h);
      } else
        for (const s of [0, 1]) {
          part(g, '#c9c7c2', 110, r[0] + 16 + s * 34, y - 3, 30, h + 5);
          pane(r[0] + 18 + s * 34, y, 26, h, '#6d5548', 0.4);
        }
    }
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(90,90,90,${0.03 + (i % 5) * 0.012})`;
      g.fillRect(r[0] + ((i * 37) % w), (i * 97) % TALL, 2, 6 + (i % 7) * 3);
    }
  }
  // the studio buildings: an arch or a tall glazed bay below, then a small window, then two floors between piers
  const n = TALL / WING,
    V = (m) => TALL - m * n;
  for (const r of [R.arch, R.tall, R.back]) {
    const [x, , x1] = r,
      w = x1 - x,
      cells = r === R.back ? 1 : 2,
      c = w / cells;
    part(g, '#f7f6f2', 170, x, 0, w, TALL);
    for (let i = 0; i < cells; i++) {
      const a = x + i * c + 11,
        b = c - 22;
      part(g, '#3aa79f', 60, a, V(17.2), b, 7 * n);
      pane(a, V(17.2), b, 2.7 * n, '#d9dedc', 0.4, '#3f4a50');
      pane(a, V(12.7), b, 2.4 * n, '#d9dedc', 0.4, '#3f4a50');
      for (const y of [17.2, 12.7]) part(g, '#dfe3e0', 90, a + b / 2 - 0.7, V(y), 1.4, 2.4 * n);
      g.fillStyle = 'rgba(20,40,40,.28)';
      g.fillRect(a, V(17.2), 4, 7 * n);
      if (r !== R.tall) pane(a, V(8.7), b, 1.7 * n, '#d9dedc', 0.35, '#30383c');
      else {
        part(g, '#3aa79f', 60, a, V(9), b, 8.7 * n);
        pane(a, V(9), b, 2 * n, '#d9dedc', 0.4, '#30383c');
        pane(a, V(5.6), b, 2.6 * n, '#d9dedc', 0.5, '#30383c');
      }
    }
    for (const y of [9.7, 9.3]) part(g, 'rgba(90,95,95,.4)', 80, x, V(y), w, 2);
    if (r === R.arch) {
      const m = x + w / 2,
        q = w * 0.39;
      const dome = (rad, col) => {
        g.fillStyle = col;
        g.beginPath();
        g.moveTo(m - rad, V(0));
        g.lineTo(m - rad, V(3.4));
        g.arc(m, V(3.4), rad, Math.PI, 0);
        g.lineTo(m + rad, V(0));
        g.fill();
      };
      dome(q + 4, '#cfd0cc');
      dome(q, '#2f8f8b');
      g.save();
      g.beginPath();
      g.rect(m - q, V(3.3), 2 * q, 1.7 * n);
      g.clip();
      pane(m - q + 3, V(3.2), 2 * q - 6, 1.5 * n, '#d9dedc', 1, '#27353a');
      g.restore();
      g.fillStyle = '#e6ebe8';
      for (let i = -2; i <= 2; i++)
        g.fillRect(m + i * q * 0.4 - 0.8, V(3.4) - Math.sqrt(1 - (i * 0.4) ** 2) * q, 1.6, 80);
      g.fillRect(m - q, V(3.4), 2 * q, 2);
    }
  }
  // glazed balconies of the towers, 30 m wide, and shop windows
  const [, a0, , a1] = R.strip;
  part(g, '#4a4640', 60, 0, a0 - 2, W, a1 - a0 + 4);
  for (let i = 0; i < 40; i++)
    pane(i * 12.8 + 1.2, a0 + 3, 10.4, 19, i % 5 ? '#e4e2da' : '#8a6a4c', 0.22, i % 3 ? '#39424a' : '#5b6469');
  part(g, '#77716a', 90, 0, a0 + 24, W, 8);
  const [, b0, , b1] = R.shop;
  part(g, '#d8d6cf', 120, 0, b0, W, b1 - b0);
  for (let i = 0; i < 16; i++)
    pane(i * 32 + 1.5, b0 + 3, 29, b1 - b0 - 6, i % 4 ? '#e8e8e4' : '#3fa9a5', 0.6, '#2f3a40');
}
/* a pair of ram's-horn scrolls, the root of every Kazakh border, mirrored about x = 0 */
function horns(g, s) {
  for (const m of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, s);
    g.bezierCurveTo(m * s * 0.1, 0, m * s * 0.9, s * 0.5, m * s * 0.85, -s * 0.25);
    g.bezierCurveTo(m * s * 0.8, -s * 0.85, m * s * 0.2, -s * 0.7, m * s * 0.38, -s * 0.22);
    g.stroke();
  }
}
function ornament(g, e, W, H) {
  const grain = ([x, y, x1, y1], c, v = 128) => {
    part(g, c, v, x, y, x1 - x, y1 - y);
    const n = ((x1 - x) * (y1 - y)) / 14;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? 'rgba(40,30,25,.10)' : 'rgba(255,250,240,.12)';
      g.fillRect(x + ((i * 73.7) % (x1 - x)), y + ((i * 41.3 + (i >> 4) * 7.7) % (y1 - y)), 1.3, 1.3);
    }
  };
  const glow = ([x, y, x1, y1], c) => {
    e.fillStyle = c;
    e.fillRect(x, y, x1 - x, y1 - y);
  };
  const at = (r, f) => {
    g.save();
    g.beginPath();
    g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    g.clip();
    g.translate((r[0] + r[2]) / 2, (r[1] + r[3]) / 2);
    f((r[2] - r[0]) / 2, (r[3] - r[1]) / 2);
    g.restore();
  };
  // carved granite: pale lines on the sawn face
  for (const r of [R.carve, R.lattice, R.rosette, R.granite]) {
    grain(r, '#b69e92');
    glow(r, '#4a3826');
  }
  g.lineCap = 'round';
  g.strokeStyle = '#e3d5c8';
  at(R.carve, (w, h) => {
    g.lineWidth = 2.6;
    g.strokeRect(-w + 5, -h - 4, 2 * w - 10, 2 * h + 8);
    g.lineWidth = 4;
    g.save();
    g.translate(0, h * 0.42);
    horns(g, h * 0.5);
    g.restore();
    g.save();
    g.translate(0, -h * 0.42);
    g.scale(1, -1);
    horns(g, h * 0.5);
    g.restore();
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * w * 0.62, -h * 0.25);
      g.quadraticCurveTo(s * w * 0.2, 0, s * w * 0.62, h * 0.25);
      g.stroke();
    }
    g.fillStyle = 'rgba(60,40,30,.35)';
    g.fillRect(-w, h - 1.5, 2 * w, 1.5);
  });
  at(R.lattice, (w, h) => {
    g.lineWidth = 3.4;
    g.strokeRect(-w + 6, -h + 6, 2 * w - 12, 2 * h - 12);
    for (let i = -2; i <= 2; i++) {
      const y = i * h * 0.36;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, y - h * 0.13);
        g.lineTo(s * w * 0.3, y - h * 0.13);
        g.lineTo(s * w * 0.3, y);
        g.lineTo(s * w * 0.68, y);
        g.moveTo(s * w * 0.68, y - h * 0.14);
        g.lineTo(s * w * 0.68, y + h * 0.14);
        g.lineTo(s * w * 0.42, y + h * 0.14);
        g.stroke();
      }
    }
    g.beginPath();
    g.moveTo(0, -h + 14);
    g.lineTo(0, h - 14);
    g.stroke();
  });
  at(R.rosette, (w) => {
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, 0, w * 0.93, 0, 7);
    g.stroke();
    g.lineWidth = 5;
    for (let i = 0; i < 16; i++) {
      g.save();
      g.rotate((i * Math.PI) / 8);
      g.beginPath();
      g.moveTo(0, w * 0.2);
      g.quadraticCurveTo(w * 0.4, w * 0.4, w * 0.1, w * 0.85);
      g.stroke();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, w * 0.13, 0, 7);
    g.stroke();
  });
  // panels between the city hall columns: a gold shanyrak now, a pointed star before the fire
  const shanyrak = (r) => {
    g.lineWidth = r * 0.16;
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.stroke();
    g.lineWidth = r * 0.09;
    for (const t of [0, Math.PI / 2])
      for (const o of [-0.22, 0, 0.22]) {
        g.save();
        g.rotate(t);
        g.beginPath();
        g.moveTo(o * r, -r * 0.95);
        g.quadraticCurveTo(o * r * 2.4, 0, o * r, r * 0.95);
        g.stroke();
        g.restore();
      }
  };
  for (const r of [R.gold, R.star, R.marble]) {
    grain(r, '#f4f2ee', 150);
    glow(r, '#1c1812');
  }
  g.strokeStyle = '#c4932e';
  at(R.gold, (w) => {
    shanyrak(w * 0.68);
    e.save();
    e.strokeStyle = '#8a5a14';
    e.lineWidth = 5;
    e.beginPath();
    e.arc((R.gold[0] + R.gold[2]) / 2, 32, w * 0.68, 0, 7);
    e.stroke();
    e.restore();
  });
  at(R.star, (w) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#a9a49a' : '#d9d5cc';
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.sin((i * Math.PI) / 4) * w * 0.75, Math.cos((i * Math.PI) / 4) * w * 0.75);
      g.lineTo(Math.sin(((i + 1) * Math.PI) / 4) * w * 0.32, Math.cos(((i + 1) * Math.PI) / 4) * w * 0.32);
      g.fill();
    }
  });
  g.fillStyle = 'rgba(70,65,60,.2)';
  for (let y = 134; y < 290; y += 26) g.fillRect(304, y, 128, 1.2);
  for (let x = 304; x < 432; x += 32) g.fillRect(x, 134, 1.2, 156);
  g.fillStyle = 'rgba(60,40,30,.4)';
  for (let y = 0; y < 200; y += 40) g.fillRect(436, y, 76, 1.5);
  // the emblem: a plain gold round with a shanyrak, not a copy of the arms
  part(g, '#c89a3a', 170, ...[304, 0, 128, 128]);
  glow(R.emblem, '#5a3a0c');
  g.strokeStyle = '#8a6218';
  at(R.emblem, (w) => {
    shanyrak(w * 0.5);
    g.lineWidth = 4;
    for (let i = 0; i < 40; i++) {
      g.save();
      g.rotate((i * Math.PI) / 20);
      g.beginPath();
      g.moveTo(0, w * 0.64);
      g.lineTo(0, w * 0.9);
      g.stroke();
      g.restore();
    }
  });
  // the attic's ribs, and the slanting fins under it
  grain(R.ribs, '#efe6d4', 150);
  for (let x = R.ribs[0]; x < R.ribs[2]; x += 14) {
    part(g, 'rgba(70,58,40,.62)', 40, x + 8, 134, 4.6, 80);
    part(g, '#fbf4e4', 220, x + 1, 134, 6, 80);
  }
  grain(R.fins, '#54504a', 60);
  for (let x = R.fins[0]; x < R.fins[2]; x += 9.8) {
    const q = g.createLinearGradient(0, 218, 0, 290);
    q.addColorStop(0, '#a39c8f');
    q.addColorStop(1, '#efe9dc');
    part(g, q, 200, x, 218, 4.8, 72);
  }
  glow(R.fins, '#1c160e');
  // bronze: a crowd in low relief, figures only hinted at
  for (const [k, r] of [R.reliefA, R.reliefB].entries()) {
    part(g, '#39403d', 90, r[0], r[1], 180, 96);
    at(r, (w, h) => {
      // three rows of standing and riding figures, the front row lightest
      for (let q = 0; q < 3; q++)
        for (let i = 0; i < 9; i++) {
          const x = -w + 14 + i * 19 + ((i * 7 + q * 11 + k * 5) % 9),
            y = -h + 34 + q * 19 + ((i * 5 + q * 3 + k) % 6),
            lean = (((i * 3 + q + k) % 5) - 2) * 0.12;
          g.save();
          g.translate(x, y);
          g.rotate(lean);
          for (const [o, c] of [
            [1.5, '#262c2a'],
            [0, ['#48514d', '#535d58', '#616b65'][q]],
          ]) {
            g.fillStyle = c;
            if ((i + q + k) % 4 === 1) {
              // a horse and its rider
              g.fillRect(o - 11, o + 4, 21, 9);
              g.fillRect(o - 10, o + 11, 3, 14);
              g.fillRect(o + 6, o + 11, 3, 14);
              g.beginPath();
              g.moveTo(o + 7, o + 6);
              g.lineTo(o + 15, o - 8);
              g.lineTo(o + 20, o - 3);
              g.lineTo(o + 11, o + 10);
              g.fill();
            }
            g.beginPath();
            g.moveTo(o - 3.5, o - 6);
            g.lineTo(o + 3.5, o - 6);
            g.lineTo(o + 6, o + 26);
            g.lineTo(o - 6, o + 26);
            g.fill();
            g.beginPath();
            g.ellipse(o, o - 10, 3, 4, 0, 0, 7);
            g.fill();
          }
          g.restore();
        }
      g.strokeStyle = '#5c6660';
      g.lineWidth = 5;
      g.strokeRect(-w + 2, -h + 2, 2 * w - 4, 2 * h - 4);
    });
  }
  part(g, '#5b2f28', 100, 368, 294, 144, 96);
  for (let x = 368; x < S; x += 9) part(g, '#7a3a30', 200, x, 294, 5, 96);
  // white Kazakh ornament on turquoise, 19 m long
  part(g, '#2fa3bd', 128, 0, 396, W, 80);
  glow(R.band, '#0c2a30');
  g.strokeStyle = '#f6f8f6';
  g.lineWidth = 4.4;
  for (let i = 0; i < 6; i++) {
    g.save();
    g.translate((i + 0.5) * (W / 6), 436);
    for (const s of [-1, 1]) {
      g.save();
      g.rotate((s * Math.PI) / 2);
      g.translate(0, 18);
      horns(g, 24);
      g.restore();
    }
    g.beginPath();
    g.moveTo(-W / 12, -14);
    g.lineTo(-W / 12, 14);
    g.moveTo(-W / 12 - 9, 0);
    g.lineTo(-W / 12 + 9, 0);
    g.stroke();
    g.restore();
  }
}

/* ---------- small tools ---------- */

/* the part of a sheet region between two shares of its height (0 the foot) as texture coordinates */
function uv(r, flip, v0 = 0, v1 = 1) {
  const a = (r[flip ? 2 : 0] + (flip ? -0.8 : 0.8)) / S,
    b = (r[flip ? 0 : 2] + (flip ? 0.8 : -0.8)) / S,
    y = (v) => 1 - (r[3] - 0.8 - v * (r[3] - r[1] - 1.6)) / S;
  return [a, y(v0), b, y(v0), b, y(v1), a, y(v1)];
}
const WIN = 'rsWin',
  ORN = 'rsOrn';
/* an upright rectangle looking along +z */
const rect = (B, mat, x0, x1, y0, y1, z, color, t) =>
  B.quad(mat, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], color, t);
/* and one looking along x */
const flank = (B, mat, x, z0, z1, y0, y1, s, color, t) =>
  B.quad(mat, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [s, 0, 0], color, t);
/* a post or a band standing out of a wall: no back, no foot */
function rib(B, x0, x1, y0, y1, z0, z1, color, under) {
  rect(B, 'plain', x0, x1, y0, y1, z1, color);
  flank(B, 'plain', x0, z0, z1, y0, y1, -1, color);
  flank(B, 'plain', x1, z0, z1, y0, y1, 1, color);
  B.quad('plain', [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], color);
  if (under) B.quad('plain', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], under);
}
/* a ring of map points, turned so that every edge has the outside on its right-hand face */
function ringOf(p) {
  let s = 0;
  p.forEach(([x, z], i) => {
    const [u, v] = p[(i + 1) % p.length];
    s += x * v - u * z;
  });
  return s > 0 ? [...p].reverse() : p;
}
/* draw in the frame of the wall from map point a to b: x along it, z out of it; fn gets half its length */
function face(B, m, a, b, fn) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1];
  B.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-dz, dx));
  fn(Math.hypot(dx, dz) / 2);
  B.at(m.x, m.z, m.yaw);
}
function lid(B, m, ring, y, color, up = 1) {
  B.at(0, 0, 0);
  const V = ring.map((p) => new THREE.Vector2(p[0], p[1]));
  for (const t of THREE.ShapeUtils.triangulateShape(V, [])) {
    const [a, b, c] = t.map((i) => [ring[i][0], y, ring[i][1]]);
    B.quad('plain', a, b, c, c, [0, up, 0], color);
  }
  B.at(m.x, m.z, m.yaw);
}
const inset = (ring, k) => {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length,
    cz = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return ring.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
};
/* map point to a model's own frame */
const loc = (m, [x, z]) => {
  const c = Math.cos(m.yaw),
    s = Math.sin(m.yaw);
  return [(x - m.x) * c - (z - m.z) * s, (x - m.x) * s + (z - m.z) * c];
};
const fence = (m, ring) => ring.map((p, i) => [...loc(m, p), ...loc(m, ring[(i + 1) % ring.length])]);

/* a smooth round limb through points [x, y, z, radius]; flat squashes it sideways */
function limb(B, pts, color, seg = 7, mat = 'plain', flat = 1) {
  const n = pts.length,
    rows = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    unit = (a) => {
      const l = Math.hypot(...a) || 1;
      return a.map((v) => v / l);
    },
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const T = unit(sub(pts[n - 1], pts[0])),
    ref = Math.abs(T[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
  for (let i = 0; i < n; i++) {
    const t = unit(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])),
      side = unit(cross(t, ref)),
      up = cross(side, t),
      r = pts[i][3],
      end = i === 0 ? -1 : i === n - 1 ? 1 : 0;
    const row = (k, off) =>
      rows.push(
        Array.from({ length: seg + 1 }, (_, j) => {
          const a = (j / seg) * Math.PI * 2,
            c = Math.cos(a) * flat,
            s = Math.sin(a),
            q = side.map((v, d) => v * c + up[d] * s);
          return {
            p: q.map((v, d) => pts[i][d] + v * r * k + t[d] * off * r),
            n: unit(q.map((v, d) => v * Math.max(k, 0.05) + t[d] * end * (1.2 - k))),
          };
        }),
      );
    if (end < 0) row(0, -0.7);
    if (end < 0) row(0.7, -0.45);
    row(1, 0);
    if (end > 0) row(0.7, 0.45);
    if (end > 0) row(0, 0.7);
  }
  const [X, Z, c, s] = B.tf,
    b = B.buf(mat, X, Z),
    o = b.p.length / 3,
    C = new THREE.Color(color);
  for (const row of rows)
    for (const { p, n: q } of row) {
      b.p.push(X + p[0] * c + p[2] * s, p[1], Z - p[0] * s + p[2] * c);
      b.n.push(q[0] * c + q[2] * s, q[1], q[2] * c - q[0] * s);
      b.u.push(0, 0);
      b.c.push(C.r, C.g, C.b);
    }
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j < seg; j++) {
      const a = o + i * (seg + 1) + j,
        d = a + seg + 1;
      b.i.push(a, d, d + 1, a, d + 1, a + 1);
    }
}
/* a jet of water: two crossed blades that widen and thin out */
function jet(B, x, y, z, h, w = 0.13) {
  for (const [a, b] of [
    [w, 0],
    [0, w],
  ])
    B.quad(
      'foam',
      [x - a * 0.4, y, z - b * 0.4],
      [x + a * 0.4, y, z + b * 0.4],
      [x + a, y + h, z + b],
      [x - a, y + h, z - b],
      [b, 0, a],
      '#fff',
    );
}
function lampPost(B, x, y, z) {
  B.cyl('plain', x, y, z, 0.2, 0.7, '#25282a', 6, 0.1);
  B.cyl('plain', x, y + 0.7, z, 0.07, 3.2, '#25282a', 5, 0.05);
  B.lathe(
    'lamp',
    x,
    z,
    [
      [0.1, y + 3.9],
      [0.27, y + 4.15],
      [0.24, y + 4.45],
      [0.02, y + 4.6],
    ],
    7,
    '#fff',
  );
}
/* a clipped round shrub */
function shrub(B, x, y, z, r) {
  B.lathe(
    'plain',
    x,
    z,
    [
      [r * 0.75, y - 0.2],
      [r, y + r * 0.6],
      [r * 0.92, y + r * 1.2],
      [r * 0.55, y + r * 1.75],
      [0.02, y + r * 1.95],
    ],
    9,
    '#3f5a33',
    (i, j) => ['#38522d', '#476439', '#3f5a33'][(i * 2 + j) % 3],
  );
}

/* ================= the city hall ================= */
const hall = { id: 'republic-city-hall', x: 206.35, z: 2119.6, yaw: Math.PI + 0.0955 };
const WEST = ringOf([
    [145.8, 2133.1],
    [147.4, 2133],
    [149.1, 2133.8],
    [151.9, 2133.5],
    [153.2, 2134.2],
    [154.7, 2134],
    [155.6, 2143.3],
    [163.7, 2142.6],
    [165.9, 2166.5],
    [172.4, 2165.8],
    [173.1, 2171.9],
    [166.5, 2172.5],
    [169.5, 2204.7],
    [153.2, 2206.3],
  ]),
  EAST = ringOf([
    [259.6, 2196.5],
    [256.6, 2164.5],
    [250.1, 2165.2],
    [249.6, 2159],
    [256.1, 2158.5],
    [253.9, 2134.4],
    [260.2, 2133.8],
    [259.6, 2124.1],
    [261.4, 2123.9],
    [263, 2122.8],
    [265.3, 2122.6],
    [266.7, 2121.6],
    [268.5, 2121.4],
    [275.7, 2195],
  ]),
  FRONT = ringOf([
    [155.4, 2126.9],
    [257.7, 2117.1],
    [259.1, 2133.9],
    [228.8, 2136.7],
    [229.1, 2141.6],
    [223.6, 2142.1],
    [223.1, 2137.2],
    [194.4, 2139.6],
    [194.9, 2144.5],
    [189.3, 2145],
    [188.8, 2140.1],
    [156.9, 2143.2],
  ]),
  MIDDLE = ringOf([
    [189.9, 2157.5],
    [196.4, 2149.9],
    [198.7, 2149.7],
    [197.8, 2139.2],
    [219.8, 2137.5],
    [220.8, 2147.9],
    [223.1, 2147.7],
    [230.8, 2154],
    [234.4, 2194.6],
    [226.3, 2195.6],
    [203.2, 2197.5],
    [193.9, 2197.9],
  ]),
  OCTAGON = ringOf([
    [200.6, 2155.8],
    [219.8, 2154.1],
    [226.1, 2159.2],
    [228, 2179.4],
    [222.1, 2185.8],
    [203.4, 2187.4],
    [197.1, 2181.9],
    [195.2, 2161.9],
  ]),
  BRIDGES = [
    [
      [168.5, 2193.6],
      [193.2, 2191.3],
      [193.8, 2196.5],
      [169, 2199],
    ],
    [
      [233.8, 2187.8],
      [258.6, 2185.8],
      [259.1, 2191],
      [234.3, 2193.1],
    ],
  ].map(ringOf);
const ATTIC = 20.9,
  TOP = 26;
/* a full-height slice of the window sheet between two pixel columns, without the safety margin of uv() */
const strip = (a, b) => {
  const e = 0.8 / S,
    y0 = 1 - TALL / S + e,
    y1 = 1 - e;
  return [a / S, y0, b / S, y0, b / S, y1, a / S, y1];
};
/* one bay of windows on the wall plane z, from the foot to under the fins */
function hallBay(B, x0, x1, z, i, color, dy = 0, top = HALL) {
  rect(B, WIN, x0, x1, dy, dy + top, z, color, uv(i % 2 ? R.hallB : R.hallA, i % 4 > 1, 0, top / HALL));
}
/* the deep cap: slanting fins, a shadow gap, the flat attic with its ribs and teeth */
function attic(B, x0, x1, n, d, dy, teeth) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w,
      b = a + w;
    B.quad(
      ORN,
      [a, 18.5 + dy, -d + 0.03],
      [b, 18.5 + dy, -d + 0.03],
      [b, ATTIC - 0.3 + dy, -0.35],
      [a, ATTIC - 0.3 + dy, -0.35],
      [0, -1, 1],
      '#fff',
      uv(R.fins),
    );
    rect(B, ORN, a, b, 22.5 + dy, 25 + dy, 0, CAP, uv(R.ribs));
    if (teeth)
      for (const q of [0.17, 0.5, 0.83])
        rib(B, a + w * q - 0.13, a + w * q + 0.13, 22.05 + dy, 22.75 + dy, 0, 0.14, CAP, CAPDARK);
  }
  rect(B, 'plain', x0, x1, ATTIC - 0.3 + dy, ATTIC + dy, -0.35, '#4a443c');
  rect(B, 'plain', x0, x1, ATTIC + dy, 22.5 + dy, 0, CAP);
  B.quad(
    'plain',
    [x0, ATTIC + dy, -0.35],
    [x1, ATTIC + dy, -0.35],
    [x1, ATTIC + dy, 0],
    [x0, ATTIC + dy, 0],
    [0, -1, 0],
    CAPDARK,
  );
  rib(B, x0, x1, 25 + dy, TOP + dy, -d - 1, 0.08, CAP, CAPDARK);
  B.quad(
    'plain',
    [x0, TOP + dy, -d - 1],
    [x1, TOP + dy, -d - 1],
    [x1, ATTIC + dy, -d - 1],
    [x0, ATTIC + dy, -d - 1],
    [0, 0, -1],
    CAPDARK,
  );
}
/* colour times k: the front lies in shade most of the day, so the relief of the columns is helped by hand */
const shade = (color, k) => '#' + new THREE.Color(color).multiplyScalar(k).getHexString();
/* a half-round column that bends back into the fins at the top, darker towards its sides */
function pillar(B, x, d, dy, color) {
  const N = 8,
    r = 0.72,
    out = 1.5,
    rows = [
      [-3, out],
      [18.2, out],
      [18.95, out * 0.86],
      [19.5, out * 0.5],
      [19.75, 0.05],
    ];
  const P = (k, [y, o]) => {
    const a = (k / N) * Math.PI;
    return [x - Math.cos(a) * r, y + dy, -d + Math.sin(a) * o];
  };
  for (let j = 0; j + 1 < rows.length; j++)
    for (let k = 0; k < N; k++) {
      const a = ((k + 0.5) / N) * Math.PI;
      B.quad(
        'plain',
        P(k, rows[j]),
        P(k + 1, rows[j]),
        P(k + 1, rows[j + 1]),
        P(k, rows[j + 1]),
        [-Math.cos(a), j * 0.4, Math.sin(a)],
        shade(color, 0.55 + 0.55 * Math.sin(a) ** 1.2),
      );
    }
}
function badge(B, x, d, y, w, color) {
  rib(B, x - w / 2, x + w / 2, y, y + w * 1.06, -d, -d + 0.95, color, '#8f8a80');
  rect(
    B,
    ORN,
    x - w / 2 + 0.05,
    x + w / 2 - 0.05,
    y + 0.05,
    y + w * 1.06 - 0.05,
    -d + 0.97,
    '#fff',
    uv(REBUILT ? R.gold : R.star),
  );
}
function colonnade(B, x0, x1, n, d, dy, color, o = {}) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w;
    // the wall lies back in the shadow of the columns: darkest beside them, soft towards the middle of the bay
    const r = i % 2 ? R.hallB : R.hallA,
      M = o.far ? 1 : 10;
    for (let k = 0; k < M; k++) {
      const u = (q) => r[0] + ((r[2] - r[0]) * q) / M,
        t = Math.abs((k + 0.5) / M - 0.5) * 2;
      rect(
        B,
        WIN,
        a + (w * k) / M,
        a + (w * (k + 1)) / M,
        dy,
        dy + HALL,
        -d,
        shade(color, o.far ? 0.6 : 0.7 - 0.36 * t ** 2),
        strip(u(k), u(k + 1)),
      );
    }
    if (o.far) continue;
    badge(B, a + w / 2, d, 18.05 + dy, 1.3, color);
    if (i || o.first) pillar(B, a, d, dy, color);
  }
  if (o.last && !o.far) pillar(B, x1, d, dy, color);
  if (o.far)
    for (let i = 1; i < n; i++) rect(B, 'plain', x0 + i * w - 0.7, x0 + i * w + 0.7, dy, 19.2 + dy, -d + 1.2, color);
  rect(B, 'plain', x0, x1, -7, dy + 0.02, -d + 0.02, GREY);
}
/* walls round a ring: windows on the long edges, plain stone on the short ones */
function shell(B, m, ring, y0, y1, color, o = {}) {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (o.skip?.(a, b)) return;
    face(B, m, a, b, (h) => {
      if (l < 5) return rect(B, 'plain', -h, h, y0, y1, 0, color);
      const n = Math.round(l / 4.5),
        w = (2 * h) / n,
        f = o.foot ?? 0,
        t = Math.min(HALL, y1 - 0.8 - f);
      for (let k = 0; k < n; k++) hallBay(B, -h + k * w, -h + k * w + w, 0, k + i, color, f, t);
      rect(B, 'plain', -h, h, y0, f, 0, color);
      rect(B, 'plain', -h, h, f + t, y1, 0, color);
    });
  });
  lid(B, m, ring, y1, ROOF);
}
const long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 60;
function cityHall(B, { ground }, far) {
  const D = 2.4,
    P = 4.48,
    X1 = 50,
    C1 = X1 - 9 * P; // the first column from the middle
  // the long north front: nine half-round columns on each side of the entrance bay
  for (const s of [0, 1]) {
    const [a, b] = s ? [C1, X1] : [-X1, -C1];
    colonnade(B, a, b, 9, D, 0, MARBLE, { first: s, last: !s, far });
    attic(B, a, b, 9, D, 0, !far);
    // the half bay beside the entrance
    const q = s ? [7.2, C1] : [-C1, -7.2];
    rect(
      B,
      WIN,
      q[0],
      q[1],
      0,
      HALL,
      -D,
      MARBLE,
      uv([18, 0, 74, TALL].map((v, i) => (i === 0 ? 14 : i === 2 ? 48 : v))),
    );
  }
  attic(B, -C1, C1, 4, D, 0, !far);
  shell(B, hall, FRONT, -7, TOP - 1, SIDE, { skip: long });
  // plain full-height piers close the front
  for (const s of [-1, 1]) B.box('plain', s * 50.7, -7, -9.3, 1.5, 33.3, 18.9, SIDE);

  // the entrance bay: two pylons, narrow windows, three by four deep coffers
  rect(B, 'plain', -7.2, 7.2, -3, 18.6, -D + 0.02, MARBLE);
  for (const s of [-1, 1]) {
    B.box('plain', s * 6.25, -3, -D + 0.75, 1.9, 21.9, 1.5, MARBLE);
    B.box('plain', s * 5.1, -3, -D + 0.45, 0.5, 21.6, 0.9, MARBLE);
    rect(B, WIN, s * 4.15 - 0.65, s * 4.15 + 0.65, 0, HALL, -D + 0.05, MARBLE, uv(R.slim));
    B.box('plain', s * 3.3, 5, -D + 0.4, 0.36, 13.6, 0.8, MARBLE);
  }
  const one = [20, 0, 46, TALL];
  for (let r = 0; r < 4; r++)
    for (const c of [-1, 0, 1]) {
      const x = c * 2.08,
        y = 5.9 + r * STOREY,
        z = -D + 0.75,
        w = 1.04,
        k = r === 3 ? 0.18 : 0.42,
        y1 = y + 2.95,
        g0 = y + (r === 3 ? 0.35 : 0.3),
        g1 = g0 + 1.75,
        zi = z - 0.6,
        O = [
          [x - w, y],
          [x + w, y],
          [x + w, y1],
          [x - w, y1],
        ],
        I = [
          [x - w + k, g0],
          [x + w - k, g0],
          [x + w - k, g1],
          [x - w + k, g1],
        ];
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        B.quad(
          'plain',
          [...O[i], z],
          [...O[j], z],
          [...I[j], zi],
          [...I[i], zi],
          [
            [0, 1, 1],
            [-1, 0, 1],
            [0, -1, 1],
            [1, 0, 1],
          ][i],
          ['#fff', '#d5d3ce', '#aaa8a3', '#e8e6e1'][i],
        );
      }
      rect(B, WIN, I[0][0], I[1][0], g0, g1, zi + 0.01, REBUILT ? '#b9cfe0' : '#fff', uv(one, false, 0.052, 0.138));
      if (r < 3 && !far) rib(B, x - w, x + w, y1, y1 + 0.1, -D, z + 0.06, '#c9c7c2');
      if (r === 3) badge(B, x, D, 18.05, 1.25, MARBLE);
    }
  rect(B, 'plain', -3.3, 3.3, 5, 5.95, -D + 0.75, MARBLE);

  // the portal: a deep bevelled stone frame round wooden doors
  const pz = 0.9,
    dz = -0.6,
    O = [
      [-5.2, 0.3],
      [-5.2, 5.3],
      [5.2, 5.3],
      [5.2, 0.3],
    ],
    I = [
      [-3.3, 0.3],
      [-3.3, 3.5],
      [3.3, 3.5],
      [3.3, 0.3],
    ],
    M = [
      [-4.6, 0.3],
      [-4.6, 4.7],
      [4.6, 4.7],
      [4.6, 0.3],
    ];
  for (let i = 0; i < 3; i++) {
    B.quad('plain', [...O[i], pz], [...O[i + 1], pz], [...M[i + 1], pz], [...M[i], pz], [0, 0, 1], MARBLE);
    B.quad(
      'plain',
      [...M[i], pz],
      [...M[i + 1], pz],
      [...I[i + 1], dz],
      [...I[i], dz],
      [
        [1, 0, 1],
        [0, -1, 1],
        [-1, 0, 1],
      ][i],
      ['#d2d0cb', '#a5a39f', '#e2e0db'][i],
    );
  }
  for (const s of [-1, 1]) flank(B, 'plain', s * 5.2, -D, pz, -3, 5.3, s, MARBLE);
  B.quad('plain', [-5.2, 5.3, -D], [5.2, 5.3, -D], [5.2, 5.3, pz], [-5.2, 5.3, pz], [0, 1, 0], '#c9c7c2');
  rect(B, 'plain', -3.3, 3.3, 0.3, 3.5, dz, '#6b4526');
  rect(B, 'tint', -3.2, 3.2, 2.7, 3.4, dz + 0.02, '#566068');
  if (!far)
    for (let i = -2; i <= 2; i++) {
      rect(B, 'plain', i * 1.25 - 0.55, i * 1.25 + 0.55, 0.4, 2.6, dz + 0.03, i % 2 ? '#8f5d31' : '#a06a39');
      rect(B, 'tint', i * 1.25 - 0.33, i * 1.25 + 0.33, 1.1, 2.4, dz + 0.05, '#4a535a');
    }

  // emblem, the stepped blocks on the roof, the flag
  for (let k = 0; k < 24; k++) {
    const P = (i, z) => [Math.sin((i * Math.PI) / 12) * 1.55, 23.75 + Math.cos((i * Math.PI) / 12) * 1.55, z],
      T = (i) => [(368 + Math.sin((i * Math.PI) / 12) * 63) / S, 1 - (64 - Math.cos((i * Math.PI) / 12) * 63) / S],
      t = ((k + 0.5) * Math.PI) / 12;
    B.quad(ORN, [0, 23.75, 0.4], P(k, 0.32), P(k + 1, 0.32), P(k + 1, 0.32), [0, 0, 1], '#fff', [
      368 / S,
      1 - 64 / S,
      ...T(k),
      ...T(k + 1),
      ...T(k + 1),
    ]);
    B.quad('plain', P(k, 0), P(k + 1, 0), P(k + 1, 0.32), P(k, 0.32), [Math.sin(t), Math.cos(t), 0], '#a87a24');
  }
  B.box('plain', 0, TOP, -3.2, 23, 1.6, 4.4, CAP);
  B.box('plain', 0, TOP + 1.6, -3.4, 12.4, 1.3, 4, CAP);
  B.box('plain', 0, TOP + 2.9, -3.4, 12.8, 0.2, 4.4, CAPDARK);
  B.cyl('plain', 0, TOP + 3, -3.4, 0.13, 11, '#dfe2e4', 6, 0.06);
  B.box('plain', 1.95, TOP + 11.8, -3.4, 3.8, 1.9, 0.05, '#22a6c2');

  // the two wings: the same columns and cap between plain stone ends
  for (const [ring, a, b] of [
    [WEST, [145.8, 2133.1], [153.2, 2206.3]],
    [EAST, [275.7, 2195], [268.5, 2121.4]],
  ]) {
    shell(B, hall, ring, -7, TOP - 1.6, SIDE, { skip: long, foot: 2 });
    face(B, hall, a, b, (h) => {
      const q = h - 4;
      colonnade(B, -q, q, 15, 1.7, -0.6, SIDE, { far });
      attic(B, -q, q, 15, 1.7, -0.6, false);
      for (const s of [-1, 1]) {
        B.box('plain', s * (h - 1.1), -7, -1.2, 2.2, 32.6, 2.6, SIDE);
        B.box('plain', s * (h - 3.1), -7, -1.5, 1.8, 32.6, 2.2, '#cdbd9f');
      }
    });
  }
  // the pleated stone where the wings meet the front
  if (!far)
    for (const [ring, u] of [
      [WEST, 1],
      [EAST, -1],
    ])
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l > 1.4 && l < 3 && a[1] < 2136)
          face(B, hall, a, b, (h) =>
            rib(B, -h + (u > 0 ? 0 : h * 1.4), u > 0 ? -h * 0.4 : h, 3, TOP - 1.4, 0, 0.5, '#cdbd9f', '#8f846e'),
          );
      });
  shell(B, hall, MIDDLE, -7, 18.5, SIDE, { foot: 3.5 });
  shell(B, hall, OCTAGON, 14, 23, SIDE, { foot: 18 });
  for (const r of BRIDGES) {
    shell(B, hall, r, 12, 18.5, SIDE, { foot: 12.4 });
    lid(B, hall, r, 12, '#8f846e', -1);
  }
  if (far) return;

  // the terrace in front: grey granite, low steps in the middle, clipped shrubs, globe lamps (estimated from 2015)
  B.box('plain', 0, -7, 3.3, 104, 7.3, 11.4, GREY);
  B.box('plain', 0, 0.3, 8.8, 104, 0.05, 0.6, '#dadbd5');
  const g0 = ground(0, STEP);
  for (let i = 0; i < 9; i++)
    B.box('plain', 0, -7, 9.2 + i * 0.5, 17, 7.3 + ((g0 - 0.3) * (i + 1)) / 10, 0.52, i % 2 ? '#d0d1cb' : '#bcbdb6');
  for (const s of [-1, 1]) {
    B.box('plain', s * 9.4, -7, 11.3, 1.6, 7.9, 4.8, GREY);
    B.box('plain', s * 28, -7, 7.6, 34, 8, 2.8, GREY);
    B.box('plain', s * 28, 1, 7.6, 34.4, 0.14, 3.1, '#dadbd5');
    for (const [x, r] of [
      [14, 1.5],
      [18, 1.35],
      [23, 1.05],
      [36, 1.5],
      [42.5, 1.1],
    ])
      shrub(B, s * x, 1.1, 7.6, r);
    B.box('plain', s * 29.5, 1.14, 7.6, 8, 0.35, 1.9, '#4c6b35');
    for (let k = 0; k < 22; k++)
      B.box(
        'plain',
        s * (25.8 + k * 0.35),
        1.45,
        7.1 + (k % 3) * 0.5,
        0.26,
        0.2,
        0.26,
        ['#d8452f', '#e9a92f', '#e06a86'][k % 3],
        'b',
      );
    lampPost(B, s * 9.4, 0.9, 11.3);
    lampPost(B, s * 48, 0.3, 7.6);
    B.lathe(
      'plain',
      s * 6.8,
      4,
      [
        [0.45, 0.3],
        [0.8, 0.8],
        [0.75, 1.1],
        [0.02, 1.12],
      ],
      8,
      '#6a4d3a',
    );
    shrub(B, s * 6.8, 1.1, 4, 0.45);
  }
}
const STEP = 14;
Object.assign(hall, {
  skins: Object.fromEntries(
    [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 46, 47, 48].map((n) => ['w14568902' + n, null]),
  ),
  floors: [
    { x0: -52, x1: 52, z0: -3, z1: 9, h0: 0.3, h1: 0.3 },
    { x0: -8.5, x1: 8.5, z0: 9, z1: STEP, h0: 0.3, h1: -1.2 },
  ],
  walls: [
    [-51, -1.6, -5.2, -1.6],
    [5.2, -1.6, 51, -1.6],
    [-5.2, -1.6, -5.2, 0.7],
    [5.2, -1.6, 5.2, 0.7],
    [-3.4, -0.8, 3.4, -0.8],
    [-51, 0, -51, -18.6],
    [51, 0, 51, -18.6],
    ...[-1, 1].flatMap((s) => [
      [s * 11, 6.4, s * 45, 6.4],
      [s * 11, 9, s * 52, 9],
      [s * 9.4, 9, s * 9.4, 13.5],
      [s * 52, -1, s * 52, 9],
    ]),
    ...fence(hall, WEST),
    ...fence(hall, EAST),
    ...fence(hall, FRONT).filter(([a, b, c, d]) => Math.hypot(a - c, b - d) < 60),
    ...fence(hall, MIDDLE),
  ],
  facades: { rsWin: windows, rsOrn: ornament },
  build(B, api) {
    cityHall(B, api, false);
  },
  far(B, api) {
    cityHall(B, api, true);
  },
});

/* ================= the studio buildings with their arches, and the low wings below them ================= */
const POD = 4;
function wingFront(B, h, n, far, colour, band) {
  const w = (2 * h) / n,
    mid = Math.floor(n / 2);
  for (let i = 0; i < n; i++) {
    const a = -h + i * w,
      tall = h < 40 && Math.abs(i - mid) < 3,
      r = tall ? R.tall : R.arch,
      cut = 9.45 / WING;
    // the lower wall stands forward, the two upper floors lie between the piers
    rect(B, WIN, a, a + w, 0, 9.45, tall ? -0.55 : 0, WHITE, uv(r, i % 2, 0, cut));
    rect(B, WIN, a, a + w, 9.45, WING, -0.55, WHITE, uv(r, i % 2, cut, 1));
    if (far) continue;
    for (const q of [0, 0.5]) rib(B, a + w * q - 0.3, a + w * q + 0.3, tall ? 0 : 9.45, WING, -0.55, 0.3, WHITE);
    for (let k = 0; k < 6; k++)
      rect(B, 'plain', a + ((k + 0.2) * w) / 6, a + ((k + 0.82) * w) / 6, 18, 18.35, 0.72, '#3a3d3e');
  }
  rib(B, -h, h, 9.25, 9.7, -0.6, 0.4, WHITE, '#b5b4ae');
  rib(B, -h - 0.4, h + 0.4, WING, 20.9, -1, 0.7, WHITE, '#a9a8a2');
  rib(B, -h - 0.6, h + 0.6, 20.9, 21.3, -1.2, 1, WHITE, '#a9a8a2');
  rect(B, 'plain', -h, h, -6, 0, 0.02, '#cfcdc6');
  // the board along the roof: turquoise with a white border towards the monument, plain white along the street
  const z = -1.6;
  if (band) {
    const m = Math.max(1, Math.round((2 * h) / 19));
    for (let i = 0; i < m; i++) {
      const a = -h + ((2 * h) / m) * i;
      rect(B, ORN, a, a + (2 * h) / m, 21.5, 24.6, z, '#fff', uv(R.band));
    }
  } else rect(B, 'plain', -h, h, 21.5, 24.6, z, '#e6e8e6');
  B.quad(
    'plain',
    [-h, 21.5, z - 0.3],
    [h, 21.5, z - 0.3],
    [h, 24.6, z - 0.3],
    [-h, 24.6, z - 0.3],
    [0, 0, -1],
    '#b9bcbc',
  );
  B.quad('plain', [-h, 24.6, z - 0.3], [h, 24.6, z - 0.3], [h, 24.6, z], [-h, 24.6, z], [0, 1, 0], band ? TEAL : WHITE);
  for (const s of [-1, 1]) flank(B, 'plain', s * h, z - 0.3, z, 21.5, 24.6, s, band ? TEAL : WHITE);
}
function podium(B, m, ring, y, h, color = WHITE) {
  ring.forEach((a, i) =>
    face(B, m, a, ring[(i + 1) % ring.length], (l) => {
      rect(B, 'plain', -l, l, y - 5, y + 0.7, 0, '#c6c4bd');
      const n = Math.max(1, Math.round((2 * l) / 32));
      for (let k = 0; k < n; k++)
        rect(
          B,
          WIN,
          -l + (2 * l * k) / n,
          -l + (2 * l * (k + 1)) / n,
          y + 0.7,
          y + h - 1.1,
          0,
          '#fff',
          uv(R.shop, k % 2),
        );
      rib(B, -l - 0.2, l + 0.2, y + h - 1.1, y + h + 0.15, 0, 0.35, color, '#a9a8a2');
    }),
  );
  lid(B, m, ring, y + h, '#a9a8a4');
}
function studio(m, ring, front, corner, end, ids, low) {
  const pods = low.map(ringOf);
  ring = ringOf(ring);
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  const draw =
    (far) =>
    (B, { ground }) => {
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length],
          st = [a, b].every((p) => same(p, front) || same(p, corner)),
          sq = [a, b].every((p) => same(p, corner) || same(p, end));
        face(B, m, a, b, (h) => {
          const n = Math.max(1, Math.round((2 * h) / 5.4));
          if (st || sq) return wingFront(B, h, n, far, WHITE, sq);
          // ends and backs: plain walls with windows (estimated)
          for (let k = 0; k < n * 2; k++)
            rect(B, WIN, -h + (k * h) / n, -h + ((k + 1) * h) / n, 0, WING, 0, '#dddcd6', uv(R.back, k % 2));
          rect(B, 'plain', -h, h, -6, 0, 0, '#c6c4bd');
          rib(B, -h, h, WING, 21.3, -1, 0.3, WHITE, '#a9a8a2');
        });
      });
      lid(B, m, ring, 21, ROOF);
      for (const p of pods) podium(B, m, p, Math.max(...p.map((q) => ground(...loc(m, q)))), POD);
    };
  return Object.assign(m, {
    skins: Object.fromEntries(ids.map((k) => ['w14577900' + k, null])),
    walls: [ring, ...pods].flatMap((r) => fence(m, r)),
    build: draw(false),
    far: draw(true),
  });
}
const studioWest = studio(
    { id: 'republic-studio-west', x: 60, z: 1882, yaw: 0 },
    [
      [64.1, 1874.1],
      [97.3, 1833.9],
      [111.1, 1845.5],
      [73.1, 1891.3],
      [-58.1, 1903.1],
      [-59.1, 1885.2],
    ],
    [-58.1, 1903.1],
    [73.1, 1891.3],
    [111.1, 1845.5],
    ['04', '05', '08', '09'],
    [
      [
        [74.2, 1890.7],
        [111.8, 1845.3],
        [93, 1830.4],
        [105.8, 1814.1],
        [110.2, 1817.7],
        [129.5, 1815.8],
        [131.7, 1834.1],
        [85.6, 1890.3],
      ],
    ],
  ),
  studioEast = studio(
    { id: 'republic-studio-east', x: 310, z: 1858, yaw: 0 },
    [
      [298.2, 1850.9],
      [431.6, 1839.4],
      [432.7, 1857],
      [292.7, 1869.3],
      [246.7, 1831.1],
      [258.3, 1817.3],
    ],
    [432.7, 1857],
    [292.7, 1869.3],
    [246.7, 1831.1],
    ['03', '06', '07', '19', '21'],
    [
      [
        [246, 1831.5],
        [291.6, 1869.3],
        [292.2, 1874.7],
        [286, 1875.3],
        [241, 1837.8],
      ],
      [
        [258.3, 1816.8],
        [241, 1837.8],
        [225.6, 1824.6],
        [224.1, 1806.7],
        [243.9, 1805],
      ],
    ],
  );

/* ================= the two towers ================= */
function tower(m, ring, stairs, crown, foot, ids) {
  ring = ringOf(ring);
  crown = ringOf(crown);
  foot = ringOf(foot);
  stairs = stairs.map(ringOf);
  const draw = (far) => (B) => {
    const Y0 = 6,
      N = 14,
      F = 2.66,
      YT = Y0 + N * F;
    ring.forEach((a, i) =>
      face(B, m, a, ring[(i + 1) % ring.length], (h) => {
        rect(B, 'plain', -h, h, -4, Y0, 0, '#cfcdc6');
        if (h < 1.7) return rect(B, 'plain', -h, h, Y0, 45, 0, WHITE);
        const u = Math.min(1, (2 * h) / 30);
        for (let s = 0; s < N; s++) {
          const y = Y0 + s * F,
            k = ((i * 7 + s * 3) % 10) / 25,
            r = [S * k, R.strip[1], S * (k + u * 0.6), R.strip[3]];
          rect(B, WIN, -h, h, y + 1, y + F, -0.02, '#fff', uv(r));
          // white balcony fronts; every other floor one of them is left out and shows as a dark notch
          const gap = !far && s % 2 && h > 3 ? [h * 0.1, h * 0.45] : null;
          // the wall behind that notch
          if (gap) rect(B, 'plain', gap[0] - 0.1, gap[1] + 0.1, y - 0.1, y + 1.02, -0.02, '#8b8780');
          for (const [p, q] of gap
            ? [
                [-h, gap[0]],
                [gap[1], h],
              ]
            : [[-h, h]])
            far
              ? rect(B, 'plain', p, q, y - 0.1, y + 1.25, 0.3, WHITE)
              : rib(B, p, q, y - 0.1, y + 1.25, -0.02, 0.75, WHITE, '#8f8d87');
        }
        rect(B, 'plain', -h, h, YT, 45, 0, WHITE);
        rib(B, -h, h, YT, YT + 0.35, 0, 1, '#5c5a57', '#4a4845');
        rib(B, -h, h, YT + 0.9, 45.2, -0.3, 0.45, WHITE, '#8f8d87');
      }),
    );
    lid(B, m, ring, 45, ROOF);
    // the stair shafts stand a little proud of the roof
    for (const r of stairs) {
      r.forEach((a, i) =>
        face(B, m, a, r[(i + 1) % r.length], (h) => rect(B, 'plain', -h, h, -4, 47, 0.06, '#e4e2dc')),
      );
      lid(B, m, r, 47, ROOF);
    }
    // the dark red board on posts, without its lettering
    crown.forEach((a, i) =>
      face(B, m, a, crown[(i + 1) % crown.length], (h) => {
        const n = Math.max(1, Math.round((2 * h) / 6));
        for (let k = 0; k < n; k++) {
          const p = -h + (2 * h * k) / n,
            q = p + (2 * h) / n;
          rect(B, ORN, p, q, 52.6, 57, 0, '#fff', uv(R.slats));
          B.quad(
            ORN,
            [p, 52.6, -0.25],
            [q, 52.6, -0.25],
            [q, 57, -0.25],
            [p, 57, -0.25],
            [0, 0, -1],
            '#a99',
            uv(R.slats),
          );
          B.box('plain', p + 0.15, 44.8, -0.3, 0.28, 8, 0.28, '#4a3a36');
          if (far) continue;
          B.box('plain', (p + q) / 2, 48.6, -0.3, q - p, 0.16, 0.16, '#4a3a36');
          for (const s of [0, 1])
            B.quad(
              'plain',
              [s ? p : q, 48.7, -0.3],
              [(s ? p : q) + 0.15, 48.7, -0.3],
              [(s ? q : p) + 0.15, 52.6, -0.3],
              [s ? q : p, 52.6, -0.3],
              [0, 0, s ? 1 : -1],
              '#4a3a36',
            );
        }
      }),
    );
    podium(B, m, foot, 0, 5.6);
  };
  return Object.assign(m, {
    skins: Object.fromEntries(ids.map((k) => ['w14577900' + k, null])),
    walls: fence(m, foot),
    build: draw(false),
    far: draw(true),
  });
}
const towerWest = tower(
    { id: 'republic-tower-west', x: 130, z: 1798, yaw: 0 },
    [
      [117.7, 1815.5],
      [115.5, 1805.5],
      [116.8, 1800.1],
      [116.2, 1793.6],
      [123.3, 1784.6],
      [130, 1784.2],
      [133.6, 1782.3],
      [145.8, 1782.5],
      [146.6, 1792.9],
      [143.4, 1793.1],
      [143.7, 1798.7],
      [133.7, 1810.8],
      [128, 1811.3],
      [128.3, 1814.7],
    ],
    [
      [
        [115.5, 1805.5],
        [115.3, 1803],
        [119, 1802.7],
        [119.2, 1805.2],
      ],
      [
        [133.6, 1782.3],
        [136, 1782.1],
        [136.3, 1785.8],
        [133.9, 1786],
      ],
    ],
    [
      [120.6, 1808.7],
      [119.8, 1799.2],
      [129.1, 1787.6],
      [139.1, 1786.8],
      [139.7, 1796.7],
      [130.7, 1808.1],
    ],
    [
      [110.2, 1817.7],
      [107.6, 1815.6],
      [110, 1815.3],
      [108.7, 1798.6],
      [116, 1797.9],
      [116, 1793],
      [126.9, 1780.6],
      [148.2, 1779.9],
      [149, 1793.6],
      [129.5, 1815.8],
    ],
    ['15', '10', '11', '16', '18'],
  ),
  towerEast = tower(
    { id: 'republic-tower-east', x: 222, z: 1789, yaw: 0 },
    [
      [204.8, 1787.6],
      [203.7, 1777.1],
      [213.6, 1774.6],
      [219.2, 1775.7],
      [225.7, 1775],
      [234.9, 1781.8],
      [235.5, 1788.5],
      [237.5, 1791.9],
      [237.6, 1804.2],
      [227.2, 1805.2],
      [226.9, 1802.1],
      [221.3, 1802.6],
      [209, 1792.9],
      [208.2, 1787.3],
    ],
    [
      [
        [213.6, 1774.6],
        [216, 1774.4],
        [216.3, 1778.1],
        [213.9, 1778.3],
      ],
      [
        [233.9, 1794.7],
        [233.7, 1792.2],
        [237.5, 1791.9],
        [237.6, 1794.4],
      ],
    ],
    [
      [233, 1797.5],
      [223.4, 1798.6],
      [211.5, 1789.8],
      [210.4, 1779.8],
      [220.3, 1778.8],
      [232.1, 1787.5],
    ],
    [
      [224.1, 1806.7],
      [205.2, 1792.4],
      [201.3, 1792.7],
      [199.5, 1775.7],
      [221.8, 1773.3],
      [228, 1774],
      [236, 1780.5],
      [237.5, 1791.9],
      [242.9, 1791.5],
      [243.9, 1805],
    ],
    ['14', '12', '13', '17', '20'],
  );

/* ================= the Independence Monument and the fountains north of it ================= */
const mon = { id: 'republic-monument', x: 185.75, z: 1909.1, yaw: 0.066 };
const PLAT = 0.54,
  DISC = 21.6;
/* four matching sides: fn draws one, looking along +z */
function sides(B, fn) {
  for (let i = 0; i < 4; i++) {
    B.at(mon.x, mon.z, mon.yaw + (i * Math.PI) / 2);
    fn(i);
  }
  B.at(mon.x, mon.z, mon.yaw);
}
/* a square pillar with cut corners from a profile of [half width, height, courses]; it goes round every step, so
   ledges get their tops and undersides */
function pile(B, prof, cut, color) {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [r0, y0] = prof[i],
      [r1, y1, courses] = prof[i + 1],
      n = courses || 1,
      up = y1 - y0,
      out = r0 - r1;
    for (let k = 0; k < n; k++) {
      const a = r0 + ((r1 - r0) * k) / n,
        b = r0 + ((r1 - r0) * (k + 1)) / n,
        p = y0 + (up * k) / n,
        q = y0 + (up * (k + 1)) / n,
        c = Math.min(cut, a),
        d = Math.min(cut, b),
        t = uv(R.granite, k % 2, 0, 0.2);
      sides(B, () => {
        const flat = [
            [c - a, p, a],
            [a - c, p, a],
            [b - d, q, b],
            [d - b, q, b],
          ],
          edge = [
            [a - c, p, a],
            [a, p, a - c],
            [b, q, b - d],
            [b - d, q, b],
          ];
        if (courses) B.quad(ORN, ...flat, [0, out, up], '#fff', t);
        else B.quad('plain', ...flat, [0, out, up], color);
        B.quad('plain', ...edge, [up, out * 2, up], color);
      });
    }
  }
}
const CROWN = 24.25; // the top of the capital, where the leopard lies
function stele(B, far) {
  const seg = far ? 5 : 9,
    G = '#fff';
  const LOW = 5.9, // the shaft between its two ledges, thirteen courses
    HIGH = 17.7;
  pile(
    B,
    [
      [2.15, -1],
      [2.15, PLAT + 0.16],
      [1.32, PLAT + 0.16],
      [1.32, 1.02],
      [1.08, 1.02],
      [1.08, 5, 4],
      [0.88, 5.5],
      [0.88, LOW],
      [0.76, LOW],
      [0.76, HIGH, 13],
      [0.88, HIGH],
      [0.88, 18.08],
      [0.77, 18.08],
      [0.77, 19.42],
      [0.88, 19.42],
      [0.88, 19.8],
      [0.66, 19.8],
      [0.66, 21.5],
      [0.86, 21.5],
      [0.86, 21.92],
      [0.82, 21.92],
      [0.82, 22.25],
      [0.44, 22.25],
      [0.44, 23.66],
      [0.64, 23.66],
      [0.67, 23.78],
      [0.62, 23.92],
      [0.7, 23.95],
      [0.76, 24.03],
      [0.76, 24.16],
      [0.7, CROWN],
      [0, CROWN],
    ],
    0.09,
    GRANITE,
  );
  const wheel = (z, r, N, y) => {
    const [u0, v0, u1, v1] = R.rosette,
      mu = (u0 + u1) / 2,
      mv = (v0 + v1) / 2,
      A = (k) => (k / N) * Math.PI * 2,
      P = (k, d) => [Math.sin(A(k)) * r, y + Math.cos(A(k)) * r, d],
      T = (k) => [(mu + Math.sin(A(k)) * 62) / S, 1 - (mv - Math.cos(A(k)) * 62) / S];
    for (let k = 0; k < N; k++) {
      B.quad(ORN, [0, y, z], P(k, z), P(k + 1, z), P(k + 1, z), [0, 0, 1], G, [
        mu / S,
        1 - mv / S,
        ...T(k),
        ...T(k + 1),
        ...T(k + 1),
      ]);
      B.quad(
        'plain',
        P(k, 0.3),
        P(k + 1, 0.3),
        P(k + 1, z),
        P(k, z),
        [Math.sin(A(k + 0.5)), Math.cos(A(k + 0.5)), 0],
        GRANITE,
      );
    }
  };
  // the capital: on every side a broad leaf that curls out at its foot, with a dark notch at the corners
  const leaf = [
    [0.8, 22.25],
    [0.86, 22.42],
    [0.84, 22.62],
    [0.72, 22.88],
    [0.6, 23.2],
    [0.55, 23.45],
    [0.6, 23.68],
  ];
  sides(B, (i) => {
    rect(B, ORN, -0.57, 0.57, 2.45, 4.42, 1.1, G, uv(R.lattice));
    for (let k = 0; k < 13; k++) {
      const h = (HIGH - LOW) / 13;
      rect(B, ORN, -0.48, 0.48, LOW + h * k, LOW + h * (k + 1), 0.785, G, uv(R.carve));
    }
    rect(B, ORN, -0.52, 0.52, 18.14, 19.36, 0.795, G, uv(R.carve, i % 2));
    wheel(0.9, 0.845, far ? 10 : 22, 20.65);
    for (let k = 0; k + 1 < leaf.length; k++) {
      const [r0, y0] = leaf[k],
        [r1, y1] = leaf[k + 1],
        w0 = r0 * 0.68,
        w1 = r1 * 0.68;
      B.quad(
        k > 0 && k < 4 ? ORN : 'plain',
        [-w0, y0, r0],
        [w0, y0, r0],
        [w1, y1, r1],
        [-w1, y1, r1],
        [0, r0 - r1, y1 - y0],
        k > 0 && k < 4 ? G : GRANITE,
        uv(R.carve, false, Math.max(0, y0 - 22.42) / 0.78, Math.min(1, (y1 - 22.42) / 0.78)),
      );
      for (const s of [-1, 1])
        B.quad('plain', [s * w0, y0, 0.3], [s * w0, y0, r0], [s * w1, y1, r1], [s * w1, y1, 0.3], [s, 0, 0], GRANITE2);
    }
  });
  // round rods in the corners of the shaft with turned ends, and the two scrolls above each of them
  const rod = [
    [0.13, LOW],
    [0.155, LOW + 0.1],
    [0.12, LOW + 0.24],
    [0.155, LOW + 0.34],
    [0.155, LOW + 0.62],
    [0.12, LOW + 0.74],
    [0.155, LOW + 0.86],
  ];
  if (!far)
    for (let k = 2; k < 12; k++) {
      const y = LOW + ((HIGH - LOW) * k) / 13;
      rod.push([0.155, y - 0.025], [0.138, y], [0.155, y + 0.025]);
    }
  rod.push(
    ...rod
      .slice(0, 7)
      .map(([r, y]) => [r, HIGH + LOW - y])
      .reverse(),
  );
  const scroll = [
    [0.1, 18.08],
    [0.17, 18.25],
    [0.18, 18.5],
    [0.1, 18.78],
    [0.16, 18.95],
    [0.16, 19.15],
    [0.1, 19.42],
  ];
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      B.lathe('plain', s * 0.72, e * 0.72, rod, far ? 5 : 8, GRANITE);
      if (!far) B.lathe('plain', s * 0.7, e * 0.7, scroll, 8, GRANITE);
    }
  warrior(B, CROWN, seg, far);
}
/* the Golden Warrior on the winged snow leopard. In monument-2024.jpg, taken from the south-east, it is seen almost
   from the side with its head to the left, so it leaps to the south-west (estimated). The outline is measured there;
   the depth, towards and away from the camera, is estimated. Metres above the capital, z the way it leaps */
const LEAP = -0.6,
  TURN = 0.95; // the warrior looks out over the leopard's left shoulder
function warrior(B, y, seg, far) {
  B.at(mon.x, mon.z, mon.yaw + LEAP);
  const L = (p, c = BRONZE, m = 'plain', f = 1) =>
      limb(
        B,
        p.map((q) => [q[0], q[1] + y, q[2], q[3]]),
        c,
        seg,
        m,
        f,
      ),
    GOLD = '#ffe2a0';
  // leopard: hips on the slab, the body climbing steeply to a raised head
  L([
    [0, 0.2, -0.98, 0.22],
    [0, 0.32, -0.76, 0.3],
    [0, 0.55, -0.38, 0.26],
    [0, 0.85, 0, 0.28],
    [0, 1.18, 0.34, 0.33],
    [0, 1.5, 0.52, 0.25],
    [0, 1.82, 0.6, 0.19],
  ]);
  L([
    [0, 2.04, 0.56, 0.2],
    [0, 2.08, 0.72, 0.19],
    [0, 2.02, 0.87, 0.13],
  ]);
  for (const s of [-1, 1]) {
    L([
      [s * 0.13, 2.18, 0.6, 0.08],
      [s * 0.16, 2.33, 0.57, 0.05],
    ]);
    const up = s < 0 ? 0.42 : 0; // the right paws are higher than the left
    L([
      [s * 0.2, 1.15, 0.4, 0.2],
      [s * 0.26, 1.02 + up * 0.5, 0.78, 0.13],
      [s * 0.27, 1.08 + up, 1.12, 0.095],
      [s * 0.27, 1.1 + up, 1.24, 0.125],
    ]);
    L([
      [s * 0.18, 0.3, -0.72, 0.24],
      [s * 0.27, 0.12 + up * 0.5, -1.02, 0.16],
      [s * 0.29, -0.22 + up * 0.8, -1.16, 0.09],
      [s * 0.29, -0.5 + up, -1.3, 0.09],
      [s * 0.29, -0.55 + up, -1.38, 0.12],
    ]);
    // wings: blades spread level from the shoulders and swept back, gilded along the edge
    const w = [
      [0.2, 1.3, 0.5, 0.2, 1.05, 0.1],
      [0.5, 1.52, 0.2, 0.36, 1.38, -0.18],
      [0.68, 1.5, -0.22, 0.46, 1.36, -0.46],
      [0.72, 1.2, -0.68, 0.5, 1.12, -0.74],
      [0.68, 1.02, -0.92, 0.6, 1, -0.92],
    ];
    for (let k = 0; k < 4; k++) {
      const [a, b] = [w[k], w[k + 1]],
        q = (v, i, o) => [s * v[i], v[i + 1] + y + o, v[i + 2]];
      B.quad('plain', q(a, 0, 0.08), q(b, 0, 0.08), q(b, 3, 0.08), q(a, 3, 0.08), [0, 1, 0], '#6c6a4e');
      B.quad('plain', q(a, 0, 0), q(b, 0, 0), q(b, 3, 0), q(a, 3, 0), [0, -1, 0], BRONZE);
      B.quad('gold', q(a, 0, 0), q(b, 0, 0), q(b, 0, 0.08), q(a, 0, 0.08), [s, 0, 0], GOLD);
      B.quad('gold', q(a, 3, 0), q(b, 3, 0), q(b, 3, 0.08), q(a, 3, 0.08), [-s, 0, 0], GOLD);
    }
  }
  if (!far)
    L([
      [0, 0.3, -1.05, 0.07],
      [-0.05, 0.42, -1.35, 0.06],
      [-0.1, 0.72, -1.52, 0.05],
      [-0.12, 0.98, -1.45, 0.05],
    ]);
  // the warrior stands on its back
  B.at(mon.x, mon.z, mon.yaw + LEAP + TURN);
  for (const s of [-1, 1])
    L([
      [s * 0.14, 1.08, 0.1, 0.09],
      [s * 0.14, 1.22, 0, 0.11],
      [s * 0.15, 1.62, -0.01, 0.13],
      [s * 0.15, 1.92, 0.03, 0.12],
      [s * 0.12, 2.6, 0, 0.18],
    ]);
  L([
    [0, 2.5, 0, 0.31],
    [0, 2.75, 0, 0.27],
    [0, 3.02, 0, 0.23],
    [0, 3.35, 0.01, 0.29],
    [0, 3.52, 0, 0.24],
    [0, 3.68, 0, 0.12],
  ]);
  L(
    [
      [0, 3.22, 0.16, 0.16],
      [0, 3.42, 0.16, 0.15],
    ],
    GOLD,
    'gold',
  );
  L(
    [
      [0, 2.99, 0, 0.245],
      [0, 3.03, 0, 0.245],
    ],
    GOLD,
    'gold',
  );
  L([
    [0, 3.82, 0.03, 0.14],
    [0, 3.98, 0.04, 0.16],
  ]);
  // tall pointed helmet
  B.lathe(
    'gold',
    0,
    0.02,
    [
      [0.2, y + 3.96],
      [0.215, y + 4.08],
      [0.16, y + 4.3],
      [0.08, y + 4.55],
      [0.015, y + 4.76],
    ],
    seg,
    GOLD,
  );
  // the right hand is raised, the left holds the bow out low
  L([
    [-0.3, 3.42, 0, 0.13],
    [-0.46, 2.98, 0.02, 0.11],
    [-0.5, 2.58, 0.1, 0.095],
    [-0.54, 2.8, 0.3, 0.07],
    [-0.54, 3.06, 0.36, 0.08],
  ]);
  L([
    [0.3, 3.42, 0, 0.14],
    [0.55, 3.12, -0.06, 0.12],
    [0.74, 2.8, -0.02, 0.1],
    [0.82, 2.42, 0.08, 0.075],
    [0.84, 2.3, 0.1, 0.085],
  ]);
  L(
    [
      [0.3, 2.82, -0.12, 0.025],
      [0.55, 2.58, 0.02, 0.04],
      [0.84, 2.3, 0.1, 0.05],
      [1.15, 1.98, 0.14, 0.04],
      [1.42, 1.86, 0.12, 0.03],
      [1.6, 1.92, 0.1, 0.022],
    ],
    '#8a7a4a',
  );
  if (!far) {
    L(
      [
        [0.05, 3.1, -0.27, 0.09],
        [0.42, 3.95, -0.24, 0.1],
      ],
      GOLD,
      'gold',
    );
    L([
      [0.26, 2.85, 0.02, 0.035],
      [0.36, 2.1, -0.05, 0.03],
    ]);
  }
  B.at(mon.x, mon.z, mon.yaw);
}
/* a child on a foal, looking along +x */
function foal(B, x, z, yaw, girl) {
  B.at(...place(x, z), mon.yaw + yaw);
  const y = PLAT + 1.25,
    L = (p, c = BRONZE) =>
      limb(
        B,
        p.map((q) => [q[0] * 1.2, q[1] * 1.2 + y, q[2] * 1.2, q[3] * 1.2]),
        c,
        7,
      );
  pedestal(B, 3.5, 1.7);
  L([
    [-0.82, 1.42, 0, 0.27],
    [-0.4, 1.45, 0, 0.29],
    [0.15, 1.42, 0, 0.27],
    [0.62, 1.5, 0, 0.26],
  ]);
  L([
    [0.62, 1.55, 0, 0.23],
    [0.88, 1.95, 0, 0.15],
    [1.08, 2.32, 0, 0.13],
  ]);
  L([
    [1.05, 2.4, 0, 0.15],
    [1.3, 2.26, 0, 0.12],
    [1.55, 2.06, 0, 0.08],
  ]);
  for (const s of [-1, 1]) {
    L([
      [1.02, 2.5, s * 0.08, 0.05],
      [1, 2.72, s * 0.1, 0.02],
    ]);
    L([
      [0.62, 1.4, s * 0.15, 0.14],
      [0.7 + s * 0.18, 0.8, s * 0.15, 0.075],
      [0.66 + s * 0.2, 0.4, s * 0.15, 0.05],
      [0.7 + s * 0.22, 0.03, s * 0.15, 0.08],
    ]);
    L([
      [-0.85, 1.4, s * 0.15, 0.2],
      [-0.98 - s * 0.12, 0.82, s * 0.15, 0.085],
      [-0.9 - s * 0.22, 0.4, s * 0.15, 0.05],
      [-0.86 - s * 0.22, 0.03, s * 0.15, 0.08],
    ]);
    // the rider's leg and arm
    L([
      [-0.05, 1.82, s * 0.12, 0.13],
      [0.18, 1.5, s * 0.33, 0.1],
      [0.1, 1.05, s * 0.36, 0.06],
      [0.2, 0.98, s * 0.36, 0.06],
    ]);
    L([
      [0, 2.36, s * 0.2, 0.08],
      [0.06, 2.1, s * 0.27, 0.06],
      [0.4, 2.12, s * 0.22, 0.05],
    ]);
  }
  L([
    [-1.08, 1.52, 0, 0.09],
    [-1.28, 1.2, 0, 0.1],
    [-1.26, 0.75, 0, 0.05],
  ]);
  L([
    [0, 1.75, 0, 0.2],
    [0, 2.05, 0, 0.17],
    [0, 2.38, 0, 0.19],
    [0, 2.5, 0, 0.07],
  ]);
  L([
    [0.02, 2.62, 0, 0.14],
    [0.03, 2.75, 0, 0.16],
  ]);
  if (girl)
    L([
      [-0.12, 2.7, 0, 0.08],
      [-0.2, 2.3, 0, 0.05],
    ]);
  B.at(mon.x, mon.z, mon.yaw);
}
/* a seated robed figure looking along +x: the sage, or the mother with a child on her knee */
function seated(B, x, z, yaw, sage) {
  B.at(...place(x, z), mon.yaw + yaw);
  const y = PLAT + 1.25,
    L = (p, c = BRONZE) =>
      limb(
        B,
        p.map((q) => [q[0] * 1.15, q[1] * 1.15 + y, q[2] * 1.15, q[3] * 1.15]),
        c,
        8,
      );
  pedestal(B, 2.2, 1.9);
  L([
    [-0.25, 0.25, 0, 0.55],
    [-0.25, 0.8, 0, 0.45],
    [-0.25, 1.4, 0, 0.36],
    [-0.2, 1.8, 0, 0.36],
    [-0.18, 2.02, 0, 0.12],
  ]);
  L([
    [-0.15, 2.2, 0, 0.17],
    [-0.13, 2.38, 0, 0.18],
  ]);
  // the long robe over the knees
  L([
    [0.42, 0.05, 0, 0.5],
    [0.4, 0.5, 0, 0.42],
    [0.25, 0.85, 0, 0.36],
  ]);
  for (const s of [-1, 1]) {
    L([
      [-0.2, 0.85, s * 0.22, 0.25],
      [0.45, 0.88, s * 0.28, 0.2],
      [0.55, 0.4, s * 0.28, 0.17],
      [0.6, 0.05, s * 0.28, 0.2],
    ]);
    L([
      [-0.2, 1.78, s * 0.36, 0.15],
      [-0.05, 1.3, s * 0.48, 0.12],
      [0.35, 1.12, s * 0.28, 0.09],
    ]);
  }
  if (sage) {
    L([
      [-0.02, 2.1, 0, 0.1],
      [0.05, 1.75, 0, 0.05],
    ]);
    L([
      [-0.15, 2.5, 0, 0.2],
      [-0.15, 2.72, 0, 0.06],
    ]);
  } else {
    L([
      [-0.17, 2.45, 0, 0.21],
      [-0.28, 1.95, 0, 0.2],
    ]);
    L([
      [0.3, 1.1, 0, 0.17],
      [0.22, 1.45, 0.02, 0.14],
      [0.24, 1.62, 0.02, 0.13],
    ]);
  }
  B.at(mon.x, mon.z, mon.yaw);
}
function pedestal(B, w, d) {
  B.box('plain', 0, -1, 0, w + 0.5, 1 + PLAT + 0.12, d + 0.5, GRANITE2);
  B.box('plain', 0, PLAT + 0.1, 0, w, 1.02, d, GRANITE);
  B.box('plain', 0, PLAT + 1.12, 0, w - 0.25, 0.13, d - 0.25, BRONZE);
}
const place = (x, z) => {
  const c = Math.cos(mon.yaw),
    s = Math.sin(mon.yaw);
  return [mon.x + x * c + z * s, mon.z - x * s + z * c];
};
const FIGURES = [
  [9.4, 9, Math.PI + 0.12, 'boy'],
  [-9.4, 9, -0.12, 'girl'],
  [9.2, -9, -Math.PI / 2, 'sage'],
  [-9.2, -9, -Math.PI / 2, 'mother'],
];
/* the ten bronze panels: positions round the north side, as angles from north */
const POSTS = [-1, 1].flatMap((s) => [0, 1, 2, 3, 4, 5].map((i) => ({ s, i, a: s * (0.46 + i * 0.202) })));
const RIM = 20.6;
const ringAt = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
function reliefs(B) {
  for (const { s, i, a } of POSTS) {
    const [x, z] = place(...ringAt(a, RIM));
    B.at(x, z, mon.yaw - a);
    // round-headed granite post with a carved rosette
    B.box('plain', 0, PLAT, 0, 0.9, 0.35, 0.7, GRANITE2);
    B.box('plain', 0, PLAT + 0.3, 0, 0.72, 1.75, 0.5, GRANITE);
    for (let k = 0; k < 8; k++) {
      const p = (t, q) => [-Math.cos((t * Math.PI) / 8) * 0.42, PLAT + 2 + Math.sin((t * Math.PI) / 8) * 0.42, q],
        n = ((k + 0.5) * Math.PI) / 8;
      for (const e of [-1, 1])
        B.quad(
          'plain',
          [0, PLAT + 2, e * 0.26],
          p(k, e * 0.26),
          p(k + 1, e * 0.26),
          p(k + 1, e * 0.26),
          [0, 0, e],
          GRANITE,
        );
      B.quad(
        'plain',
        p(k, -0.26),
        p(k + 1, -0.26),
        p(k + 1, 0.26),
        p(k, 0.26),
        [-Math.cos(n), Math.sin(n), 0],
        GRANITE,
      );
    }
    for (const e of [-1, 1])
      B.quad(
        ORN,
        [-0.27, PLAT + 1.74, e * 0.27],
        [0.27, PLAT + 1.74, e * 0.27],
        [0.27, PLAT + 2.28, e * 0.27],
        [-0.27, PLAT + 2.28, e * 0.27],
        [0, 0, e],
        '#fff',
        uv(R.rosette),
      );
    if (i === 5) continue;
    const b = a + s * 0.101,
      [u, v] = place(...ringAt(b, RIM)),
      w = 1.68;
    B.at(u, v, mon.yaw - b);
    for (const e of [-1, 1])
      B.quad(
        ORN,
        [-w, PLAT + 0.25, e * 0.1],
        [w, PLAT + 0.25, e * 0.1],
        [w, PLAT + 2, e * 0.1],
        [-w, PLAT + 2, e * 0.1],
        [0, 0, e],
        '#fff',
        uv(i % 2 ? R.reliefA : R.reliefB, e * s < 0),
      );
    B.box('plain', 0, PLAT + 1.98, 0, w * 2, 0.1, 0.24, BRONZE);
    B.box('plain', 0, PLAT + 0.17, 0, w * 2, 0.1, 0.24, BRONZE);
  }
  B.at(mon.x, mon.z, mon.yaw);
}
/* the two triangular basins (OpenStreetMap w334078294, w1457790002) */
const BASINS = [
  [
    [157.7, 1832.9],
    [108.8, 1889.7],
    [174.1, 1883.7],
    [169.4, 1831.8],
  ],
  [
    [189.4, 1830.5],
    [194.2, 1882.4],
    [258.2, 1876.5],
    [201.1, 1829.4],
  ],
].map(ringOf);
function basins(B, ground) {
  const G = (p) => ground(...loc(mon, p)) + 0.03;
  for (const [n, ring] of BASINS.entries()) {
    // a granite kerb that follows the slope
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        k = Math.ceil(l / 9);
      for (let j = 0; j < k; j++) {
        const P = (t) => [a[0] + ((b[0] - a[0]) * t) / k, a[1] + ((b[1] - a[1]) * t) / k],
          p = P(j),
          q = P(j + 1),
          y0 = G(p),
          y1 = G(q);
        face(B, mon, p, q, (h) => {
          const Q = (x, y, z) => [x, (x < 0 ? y0 : y1) + y, z];
          for (const [z, e] of [
            [0.3, 1],
            [-0.3, -1],
          ])
            B.quad('conc', Q(-h, -0.6, z), Q(h, -0.6, z), Q(h, 0.42, z), Q(-h, 0.42, z), [0, 0, e], GRANITE);
          B.quad(
            'conc',
            Q(-h, 0.42, -0.36),
            Q(h, 0.42, -0.36),
            Q(h, 0.42, 0.36),
            Q(-h, 0.42, 0.36),
            [0, 1, 0],
            '#c4aea2',
          );
        });
      }
    });
    // the pipework lies in the pattern of a carpet border: a zigzag, a bar, a row of pointed loops
    const [o, e] = n
        ? [
            [202, 1869],
            [241, 1865.4],
          ]
        : [
            [126, 1876],
            [166, 1872.3],
          ],
      l = Math.hypot(e[0] - o[0], e[1] - o[1]),
      ux = (e[0] - o[0]) / l,
      uz = (e[1] - o[1]) / l,
      P = (s, t) => [o[0] + ux * s + uz * t, o[1] + uz * s - ux * t],
      pipe = (s0, t0, s1, t1) => {
        const p = P(s0, t0),
          q = P(s1, t1);
        face(B, mon, p, q, (h) => rib(B, -h, h, G(p) - 0.1, G(p) + 0.22, -0.09, 0.09, '#8d8f8c'));
      },
      spout = (s, t, h) => {
        const p = P(s, t);
        jet(B, ...((v) => [v[0], G(p) + 0.15, v[1]])(loc(mon, p)), h);
      };
    pipe(0, 5, l, 5);
    pipe(2, 9, l - 2, 9);
    const N = 9,
      w = l / N;
    for (let i = 0; i < N; i++) {
      const s = i * w;
      pipe(s + 0.4, 5, s + 0.4, 1.2);
      pipe(s + w - 0.4, 5, s + w - 0.4, 1.2);
      pipe(s + 0.4, 1.2, s + w / 2, 0);
      pipe(s + w / 2, 0, s + w - 0.4, 1.2);
      if (i > 0 && i < N - 1) {
        pipe(s, 9, s + w / 2, 11);
        pipe(s + w / 2, 11, s + w, 9);
      }
      spout(s + w / 2, 2.4, 3.2);
      spout(s + w / 2, 7, 5.5 - Math.abs(i - 4) * 0.5);
      spout(s + w * 0.98, 5.4, 2);
    }
  }
}
/* the two round fountains beside the monument: a broken ring of steps and rough blocks (seen from above in 2022) */
const ROUNDS = [
  [-42, -5],
  [42, -1.5],
];
function rounds(B, ground) {
  for (const [n, [x, z]] of ROUNDS.entries()) {
    const y = ground(x, z) + 0.14;
    const annulus = (r0, r1, h, a0, a1, c) => {
      const N = 18;
      for (let k = 0; k < N; k++) {
        const t = a0 + ((a1 - a0) * k) / N,
          u = a0 + ((a1 - a0) * (k + 1)) / N,
          p = (a, r, v) => [x + Math.sin(a) * r, y + v, z + Math.cos(a) * r],
          m = (t + u) / 2;
        B.quad('conc', p(t, r0, h), p(u, r0, h), p(u, r1, h), p(t, r1, h), [0, 1, 0], c);
        B.quad('conc', p(t, r1, -1), p(u, r1, -1), p(u, r1, h), p(t, r1, h), [Math.sin(m), 0, Math.cos(m)], c);
        B.quad('conc', p(t, r0, -1), p(u, r0, -1), p(u, r0, h), p(t, r0, h), [-Math.sin(m), 0, -Math.cos(m)], c);
      }
    };
    annulus(8.4, 9.2, 0.45, 0, 6.2832, GRANITE);
    B.cyl('water', x, y - 0.2, z, 8.4, 0.35, '#cfe3ea', 24);
    const a = n ? -0.9 : 0.9;
    annulus(5.6, 7.2, 0.75, a + 1, a + 5.2, '#c9c2b6');
    annulus(3.6, 5, 1.05, a + 1.3, a + 4.9, '#c9c2b6');
    for (let k = 0; k < 7; k++) {
      const t = k * 2.4 + n,
        r = 1 + (k % 3) * 0.9;
      B.box(
        'conc',
        x + Math.sin(t) * r,
        y - 0.2,
        z + Math.cos(t) * r,
        0.9 + (k % 2) * 0.5,
        0.8 + (k % 4) * 0.35,
        0.9,
        k % 2 ? '#b8b0a4' : '#a39a8e',
      );
      jet(B, x + Math.sin(t + 1) * (r + 1), y + 0.2, z + Math.cos(t + 1) * (r + 1), 1.6 + (k % 3) * 0.7);
    }
  }
}
function platform(B, far) {
  const N = 48,
    step = (r, h, c) => {
      for (let k = 0; k < N; k++) {
        const t = (k / N) * 6.2832,
          u = ((k + 1) / N) * 6.2832,
          p = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q],
          m = (t + u) / 2;
        B.quad(
          'pave',
          p(t, r - 0.5, h),
          p(u, r - 0.5, h),
          p(u, r, h),
          p(t, r, h),
          [0, 1, 0],
          c,
          [0, 0, 0.7, 0, 0.7, 0.12, 0, 0.12],
        );
        B.quad('conc', p(t, r, -1.6), p(u, r, -1.6), p(u, r, h), p(t, r, h), [Math.sin(m), 0, Math.cos(m)], '#a08678');
      }
    };
  const uvAt = (q) => [q[0] / 4, q[2] / 4];
  for (let k = 0; k < N; k++) {
    const p = (j) => [Math.sin((j / N) * 6.2832) * DISC, PLAT, Math.cos((j / N) * 6.2832) * DISC],
      a = p(k),
      b = p(k + 1);
    B.quad('pave', [0, PLAT, 0], a, b, b, [0, 1, 0], '#c4a698', [0, 0, ...uvAt(a), ...uvAt(b), ...uvAt(b)]);
  }
  step(DISC, PLAT, '#d2b6a8');
  if (far) return;
  step(DISC + 0.5, 0.36, '#c4a698');
  step(DISC + 1, 0.18, '#d2b6a8');
}
const TUBS = [-1, 1].flatMap((s) => [
  [s * 7, 19.6],
  [s * 11.5, 17.2],
  [s * 17.5, 11],
  [s * 5.8, -20.2],
]);
function monument(B, { ground }) {
  basins(B, ground);
  rounds(B, ground);
  if (!STELE) return;
  platform(B);
  stele(B);
  reliefs(B);
  for (const [x, z, yaw, who] of FIGURES)
    who === 'boy' || who === 'girl' ? foal(B, x, z, yaw, who === 'girl') : seated(B, x, z, yaw, who === 'sage');
  // the bronze book with the handprint, on the south side
  B.box('plain', 0, PLAT, 4.6, 1.3, 0.95, 0.9, GRANITE);
  for (const s of [-1, 1])
    B.quad(
      'plain',
      [0, PLAT + 1.02, 4.25],
      [s * 0.55, PLAT + 1.12, 4.25],
      [s * 0.55, PLAT + 1, 5],
      [0, PLAT + 0.96, 5],
      [0, 1, 0.1],
      '#6b6a4c',
    );
  for (const [i, [x, z]] of TUBS.entries()) {
    B.lathe(
      'plain',
      x,
      z,
      [
        [0.55, PLAT],
        [0.7, PLAT + 0.5],
        [0.6, PLAT + 0.51],
        [0.5, PLAT + 0.62],
        [0, PLAT + 0.7],
      ],
      10,
      '#7d5f54',
      (k, q) => (q > 2 ? '#48702f' : '#7d5f54'),
    );
    for (let k = 0; k < 34; k++) {
      const a = k * 2.4 + i,
        q = 0.108 * Math.sqrt(k);
      B.box(
        'plain',
        x + Math.sin(a) * q,
        PLAT + 0.62,
        z + Math.cos(a) * q,
        0.12,
        0.12 + (k % 5) * 0.03,
        0.12,
        ['#c9486e', '#d9779a', '#54803a', '#b93a4a'][k % 4],
        'b',
      );
    }
  }
}
/* the round platform as strips you can stand on: the top first, then the steps as one low ledge */
const strips = (r, h, n = 11) =>
  Array.from({ length: n }, (_, i) => {
    const z0 = -r + (2 * r * i) / n,
      z1 = z0 + (2 * r) / n,
      m = (z0 + z1) / 2,
      w = Math.sqrt(r * r - m * m);
    return { x0: -w, x1: w, z0, z1, h0: h, h1: h };
  });
const square = (x, z, a, b) => [
  [x - a, z - b, x + a, z - b],
  [x + a, z - b, x + a, z + b],
  [x + a, z + b, x - a, z + b],
  [x - a, z + b, x - a, z - b],
];
Object.assign(mon, {
  skins: { w1457552928: null, w1457552929: null, w1457552930: null, w1457552931: null },
  floors: STELE ? [...strips(DISC, PLAT), ...strips(DISC + 0.8, 0.27)] : [],
  walls: [
    ...BASINS.flatMap((r) => fence(mon, r)),
    ...ROUNDS.flatMap(([x, z]) =>
      Array.from({ length: 16 }, (_, i) =>
        [i, i + 1].flatMap((k) => [x + Math.sin(k * 0.3927) * 8.8, z + Math.cos(k * 0.3927) * 8.8]),
      ),
    ),
    ...(STELE
      ? [
          ...square(0, 0, 1.75, 1.75),
          [-0.3, 4.6, 0.3, 4.6],
          ...FIGURES.flatMap(([x, z, , w]) =>
            w === 'boy' || w === 'girl' ? square(x, z, 1.4, 0.6) : square(x, z, 0.75, 0.9),
          ),
          ...POSTS.filter((p) => p.i < 5).map(({ s, a }) => [...ringAt(a, RIM), ...ringAt(a + s * 0.202, RIM)]),
          ...TUBS.map(([x, z]) => [x - 0.3, z, x + 0.3, z]),
        ]
      : []),
  ],
  build: monument,
  far(B) {
    if (!STELE) return;
    platform(B, true);
    stele(B, true);
  },
});

/* ================= what the mall left above ground: a glass dome in a basin and curved white roofs ================= */
const PAVILIONS = [
    [
      [121, 2009.3],
      [118.4, 1996.9],
      [120, 1992.6],
      [132.3, 1992.7],
      [134.6, 1995],
      [136, 2007.5],
    ],
    [
      [245.1, 1968.7],
      [250.5, 1964.8],
      [253.4, 1970.3],
      [253.4, 1975.5],
      [246.3, 1976.9],
      [244.3, 1971.2],
    ],
    [
      [204.1, 2024.9],
      [202.7, 2007.6],
      [204.7, 2005],
      [227.9, 2003.8],
      [229.7, 2006.5],
      [231.6, 2022.8],
    ],
    [
      [192.1, 2026.5],
      [149.5, 2030.6],
      [148.9, 2022.4],
      [165.2, 2020.2],
      [164.5, 2011.5],
      [167.1, 2008.9],
      [188.1, 2006.9],
      [190.8, 2011],
    ],
    [
      [274.9, 1985],
      [273.1, 1977.1],
      [282.9, 1975.7],
      [282.9, 1966.7],
      [292.7, 1966],
      [295, 1974.3],
      [286.7, 1983.9],
    ],
  ].map(ringOf),
  CURVES = [
    [
      [164.9, 2008.1],
      [161.9, 2001.6],
      [159.9, 1995.1],
      [159.5, 1990.5],
      [160.3, 1981.1],
      [161.6, 1977.2],
      [165.8, 1969.3],
      [171.5, 1962.8],
      [176.5, 1959.6],
      [178.8, 1962.4],
      [180.1, 1966.1],
      [179.2, 1971.2],
      [173.2, 1980.3],
      [170.8, 1986.7],
      [170.7, 1990.5],
      [171.5, 1998.9],
      [171.4, 2003.5],
    ],
    [
      [205.2, 1957.4],
      [209.8, 1959.6],
      [217.6, 1964.8],
      [224.3, 1972.7],
      [227.6, 1980.4],
      [229.1, 1987.1],
      [228.9, 1994.5],
      [227, 2003.4],
      [222.2, 2001.6],
      [217.4, 1998.2],
      [215.4, 1995.1],
      [213.9, 1989.2],
      [214.2, 1982.5],
      [213.6, 1979.2],
      [211.1, 1971.9],
      [207.8, 1966.5],
      [204.6, 1962.8],
    ],
  ].map(ringOf);
const mall = { id: 'republic-dome', x: 194.5, z: 1991, yaw: 0 };
Object.assign(mall, {
  skins: Object.fromEntries([21, 22, 23, 24, 25, 26, 27, 28, 29].map((n) => ['w14569020' + n, null])),
  walls: MALL
    ? [
        ...PAVILIONS.flatMap((r) => fence(mall, r)),
        ...CURVES.flatMap((r) => fence(mall, inset(r, 0.8))),
        ...Array.from({ length: 16 }, (_, i) =>
          [i, i + 1].flatMap((k) => [Math.sin(k * 0.3927) * 7, Math.cos(k * 0.3927) * 7]),
        ),
      ]
    : [],
  build(B, { ground }) {
    if (!MALL) return;
    const y = ground(0, 0),
      top = (r) => Math.max(...r.map((p) => ground(...loc(mall, p))));
    B.lathe(
      'conc',
      0,
      0,
      [
        [7.6, y - 0.4],
        [7.6, y + 0.6],
        [7, y + 0.6],
        [6.9, y + 0.3],
      ],
      28,
      '#e6e4de',
    );
    B.lathe(
      'tint',
      0,
      0,
      [
        [7, y + 0.5],
        [6.2, y + 1.6],
        [4.4, y + 2.6],
        [2.2, y + 3.15],
        [0, y + 3.3],
      ],
      24,
      '#7fc4c4',
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      limb(
        B,
        [
          [7, 0.55],
          [6.2, 1.66],
          [4.4, 2.66],
          [2.2, 3.2],
          [0, 3.35],
        ].map(([r, h]) => [Math.sin(a) * r, y + h, Math.cos(a) * r, 0.06]),
        '#dfe6e6',
        3,
      );
    }
    for (const r of PAVILIONS) podium(B, mall, r, top(r), 3.2);
    for (const r of CURVES) {
      const h = top(r) + 3.1;
      lid(B, mall, r, h + 0.55, '#f4f3ef');
      lid(B, mall, r, h, '#c9c7c0', -1);
      r.forEach((a, i) =>
        face(B, mall, a, r[(i + 1) % r.length], (l) => rect(B, 'plain', -l, l, h, h + 0.55, 0, '#f4f3ef')),
      );
      const q = inset(r, 0.8);
      q.forEach((a, i) =>
        face(B, mall, a, q[(i + 1) % q.length], (l) =>
          rect(B, WIN, -l, l, h - 5, h, 0, '#fff', uv([(i % 8) * 32, 476, (i % 8) * 32 + 32, S])),
        ),
      );
    }
  },
});

/* the round basins at the ends of the two cascades beside the city hall: a ring of jets on the mapped water */
const cascade = (id, x, z) => ({
  id,
  x,
  z,
  yaw: 0.085,
  build(B, { ground }) {
    const y = ground(0, 0) + 0.05;
    B.lathe(
      'conc',
      0,
      0,
      [
        [2.2, y - 0.5],
        [2.2, y + 0.5],
        [1.6, y + 0.9],
        [0, y + 0.95],
      ],
      12,
      GRANITE,
    );
    jet(B, 0, y + 0.9, 0, 6, 0.2);
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10,
        r = i % 2 ? 9 : 5.5;
      jet(B, Math.sin(a) * r, ground(Math.sin(a) * r, Math.cos(a) * r) + 0.05, Math.cos(a) * r, i % 2 ? 2 : 3.4);
    }
  },
  walls: square(0, 0, 1.6, 1.6),
});

export default [
  hall,
  mon,
  studioWest,
  studioEast,
  towerWest,
  towerEast,
  mall,
  cascade('republic-cascade-west', 60.9, 2179.6),
  cascade('republic-cascade-east', 362, 2149.2),
];
