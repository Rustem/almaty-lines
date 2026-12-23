/* The National Library ("Pushkinka", 1967-70), Abai 14, closing the view up Abylai Khan Avenue. Plan from
   OpenStreetMap; faces from reference/national-library/ (2010, 2017, 2025). See docs/sights/national-library.md.
   Estimated: heights (16 m, +/-1.5), bay count, the ground floor east of the entrance beyond the first few metres of
   granite, the east end (mirrored from the west), the south side (as the north, no lettering), courtyard walls, the annexes, all night lighting, where the fences and side planters run,
   the rose garden shown before 2000. The street front faces north: local +x is WEST. */
import { Batch, canvasTex, glass, lit, part, U } from '../city.js';
import { H } from '../map.js';
import { W } from '../world.js';
import { YEAR } from '../era.js';

const OX = -6.15,
  OZ = 1561.5,
  YAW = Math.PI + 0.083;
const HW = 53, // half the length of the main block
  D = 53.1, // its depth
  SOFFIT = 3.9, // underside of the overhang
  GL0 = 4.8, // bottom of the glazing
  GL1 = 13.2,
  TOP = 16,
  ROOF = 15.3,
  SET = -3.5, // the ground-floor front
  AXIS = 3; // the door, a little west of the middle, on Abylai Khan's line
const COURTS = [
  [-37.5, -21.6, -29.3, -10.1],
  [7.9, 39.6, -28.5, -9.4],
];
const SHEET = 'nlSheet',
  GLASS = 'nlGlass',
  NAME = 'nlName',
  // made from the game's plain material when the model is built (see season below)
  PAVING = 'nlPaving',
  FLORA = 'nlFlora',
  BLOOM = 'nlBloom';
const HALL = -12.6; // the glazed entrance hall ends here to the east (-x), a little past the second column
const PARAPET = '#bcbdb8',
  MULLION = '#b4babb',
  STONE = '#cbcbc4',
  GRANITE = '#8a5c47',
  COPING = '#b59a8c',
  CONCRETE = '#a9a8a2',
  IRON = '#2b2e30';
const PAVE = YEAR >= 2000; // after independence a rose garden gave way to paving

/* ---------- painted sheets ---------- */
// the curtain wall: four bays by two storeys, 8.83 x 8.4 m, tiled along the front
function curtain(g, e, W2, H2) {
  const k = H2 / 8.4, // pixels per metre, up
    bw = W2 / 4;
  for (let f = 0; f < 2; f++) {
    const y0 = f * 4.2 * k,
      sp = 0.7 * k,
      row = 1.75 * k;
    for (let i = 0; i < 4; i++) {
      const x = i * bw;
      for (let r = 0; r < 2; r++) {
        const y = y0 + r * row;
        glass(g, x + 3, y + 3, bw - 6, row - 6, MULLION, 1); // for the reflections; painted over below
        const q = g.createLinearGradient(0, y, 0, y + row);
        q.addColorStop(0, r ? '#5d7887' : '#6f8d9e');
        q.addColorStop(1, r ? '#3b4d57' : '#526a77');
        g.fillStyle = q;
        g.fillRect(x, y, bw, row);
        // ceiling lamps and shelves seen through the glass
        if (r === 0 && (i + f) % 2) {
          g.fillStyle = 'rgba(235,240,235,.55)';
          g.fillRect(x + bw * 0.35, y + 14, 22, 7);
        }
        if (r === 1) {
          g.fillStyle = 'rgba(30,26,22,.35)';
          g.fillRect(x + 8, y + row * 0.55, bw - 16, row * 0.45);
        }
        lit(e, x + 3, y + 3, bw - 6, row - 6, (i + f * 2) % 3 ? 0.85 : 0.4);
      }
    }
    // a round white column behind the glass
    const cx = bw * (f ? 1.45 : 1.55);
    g.fillStyle = 'rgba(232,234,228,.62)';
    g.fillRect(cx, y0, 26, 2 * row);
    g.fillStyle = 'rgba(120,128,128,.35)';
    g.fillRect(cx + 18, y0, 8, 2 * row);
    // the pale green-blue strip under each storey, and the frames
    part(g, '#9cc4c6', 140, 0, y0 + 2 * row, W2, sp);
    part(g, MULLION, 170, 0, y0, W2, 4);
    part(g, MULLION, 170, 0, y0 + row - 2, W2, 5);
    part(g, MULLION, 170, 0, y0 + 2 * row - 2, W2, 5);
    for (let i = 0; i <= 4; i++) part(g, MULLION, 170, i * bw - 3, y0, 6, 4.2 * k);
  }
}
/* rectangles of the second sheet, canvas pixels */
const R = {
  panel: [0, 74, 512, 144], // blank parapet, 22 x 3 m
  tiles: [0, 150, 160, 310], // upright end-wall tiles, 6 x 6 m
  ground: [176, 150, 512, 310], // dark glazing of the ground floor, 6.6 x 3.9 m
  fin: [0, 320, 48, 512], // one bay of the windows at an end, 1.35 x 7 m
  wing: [56, 320, 256, 512], // ground-floor strip windows in red granite, 6 x 3.9 m
  ticker: [264, 320, 512, 344],
  court: [264, 350, 512, 512], // courtyard walls, 12 x 10.5 m
};
function sheet(g, e) {
  g.fillStyle = PARAPET;
  g.fillRect(0, 0, 512, 512);
  // parapet panels
  for (const [, y0, , y1] of [R.panel]) {
    part(g, PARAPET, 130, 0, y0 - 2, 512, y1 - y0 + 4);
    for (let x = 0; x < 512; x += 35) part(g, '#a4a6a2', 110, x, y0, 1, y1 - y0);
    part(g, '#d2d3ce', 160, 0, y0, 512, 3);
  }
  // end-wall tiles
  let [x0, y0, x1, y1] = R.tiles;
  // pale warm-grey concrete slabs, the parapet's tone, with thin joints only
  part(g, '#c0c0b9', 130, x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 10; i++) part(g, '#a6a7a1', 122, x0 + i * 16, y0, 1, y1 - y0);
  for (let j = 0; j < 4; j++) part(g, '#a6a7a1', 122, x0, y0 + j * 40, x1 - x0, 1);
  // ground floor: tall dark panes in slim frames
  [x0, y0, x1, y1] = R.ground;
  for (let i = 0; i < 5; i++) {
    const x = x0 + (i * (x1 - x0)) / 5,
      w = (x1 - x0) / 5;
    glass(g, x + 3, y0 + 3, w - 6, y1 - y0 - 6, '#6b7371', 1);
    const q = g.createLinearGradient(x, y0, x + w, y1);
    q.addColorStop(0, '#2b3432');
    q.addColorStop(0.6, '#47534f');
    q.addColorStop(1, '#252c2b');
    g.fillStyle = q;
    g.fillRect(x, y0, w, y1 - y0);
    part(g, '#7b8382', 160, x - 1.5, y0, 3, y1 - y0);
    part(g, '#7b8382', 160, x, y0 + 40, w, 3);
    lit(e, x + 3, y0 + 45, w - 6, y1 - y0 - 50, 0.55);
  }
  part(g, '#4c5150', 140, x0, y0, x1 - x0, 6);
  // an end bay: two tall narrow windows between white fins
  [x0, y0, x1, y1] = R.fin;
  part(g, '#e4e5e0', 150, x0, y0, x1 - x0, y1 - y0);
  for (const y of [y0 + 22, y0 + 116]) {
    glass(g, x0 + 11, y, 26, 62, '#c6cac7', 2);
    lit(e, x0 + 11, y, 26, 62, 0.8);
  }
  part(g, '#c9cbc6', 120, x0, y0 + 96, x1 - x0, 5);
  // west of the door: red granite with a strip of low windows
  [x0, y0, x1, y1] = R.wing;
  part(g, GRANITE, 150, x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = i % 2 ? 'rgba(40,15,8,.3)' : 'rgba(230,190,165,.25)';
    g.fillRect(x0 + ((i * 73) % 197), y0 + ((i * 41) % 189), 3, 3);
  }
  for (let i = 0; i < 5; i++) {
    glass(g, x0 + 5 + i * 39, y0 + 34, 34, 72, '#b9bdbb', 2);
    lit(e, x0 + 5 + i * 39, y0 + 34, 34, 72, 0.5);
  }
  // the red running line
  [x0, y0, x1, y1] = R.ticker;
  part(g, '#1b1414', 100, x0, y0, x1 - x0, y1 - y0);
  for (const c of [g, e]) {
    c.fillStyle = '#ff3b2a';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 14px "Golos Text",Arial,sans-serif';
    c.fillText('КІТАПХАНАҒА ҚОШ КЕЛДІҢІЗДЕР', (x0 + x1) / 2, y0 + 12, x1 - x0 - 8);
  }
  // courtyard walls: three floors of plain windows
  [x0, y0, x1, y1] = R.court;
  part(g, '#cfcdc4', 130, x0, y0, x1 - x0, y1 - y0);
  for (let f = 0; f < 3; f++)
    for (let i = 0; i < 6; i++) {
      glass(g, x0 + 8 + i * 41, y0 + 10 + f * 52, 26, 34, '#e8e8e2', 2);
      lit(e, x0 + 8 + i * 41, y0 + 10 + f * 52, 26, 34, 0.45);
    }
}

/* The lettering, 22 x 2.8 m of parapet. To get 1024 pixels of length out of a 512 sheet it is painted in two halves,
   the western text's first half in the top of the canvas and the second in the bottom. */
function lettering(g, e) {
  const VH = 130; // 46.5 pixels to the metre, both ways
  for (let half = 0; half < 2; half++)
    for (const c of [g, e]) {
      c.save();
      c.beginPath();
      c.rect(0, half * 256, 512, 256);
      c.clip();
      c.setTransform(c.canvas.width / 512, 0, 0, c.canvas.height / 512, 0, 0);
      c.translate(-half * 512, half * 256);
      c.scale(1, 256 / VH);
      if (c === g) {
        part(g, PARAPET, 130, 0, 0, 1024, VH);
        for (let x = 0; x < 1024; x += 70) part(g, '#a4a6a2', 110, x, 0, 1.5, VH);
      }
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 56px "Golos Text",Arial,sans-serif';
      c.lineJoin = 'round';
      for (const [t, y, w] of [
        ['ҚАЗАҚСТАН РЕСПУБЛИКАСЫНЫҢ', 40, 956],
        ['ҰЛТТЫҚ КІТАПХАНАСЫ', 96, 670],
      ]) {
        if (c === g) {
          // the edge of each raised letter, then its bright face, thickened
          g.fillStyle = '#62635c';
          g.fillText(t, 514, y + 3, w);
          g.lineWidth = 3;
          g.strokeStyle = g.fillStyle = '#fffbe6';
        } else {
          e.lineWidth = 2;
          e.strokeStyle = e.fillStyle = '#8c876c';
        }
        c.strokeText(t, 512, y, w);
        c.fillText(t, 512, y, w);
      }
      c.restore();
    }
}

/* ---------- textures that must follow the snow, so not facades ---------- */
// pavers 20 x 10 cm, pale grey-beige with small staggered patches of pink; one tile is 2.4 m
const PAVER = 2.4;
function pavers(g, S) {
  g.fillStyle = '#948c85';
  g.fillRect(0, 0, S, S);
  const w = S / 12,
    h = S / 24;
  for (let j = 0; j < 24; j++)
    for (let i = 0; i < 12; i++) {
      const row = Math.floor(j / 3), // a patch is 2 pavers by 3 courses
        col = (i + (row % 2) * 2) % 4,
        k = (i * 37 + j * 61 + i * j * 13) % 17,
        pink = col < 2 ? k > 5 : k < 2,
        tone = (k % 5) * 3 - 6;
      g.fillStyle = pink
        ? `rgb(${182 + tone},${148 + tone},${139 + tone})`
        : `rgb(${198 + tone},${191 + tone},${181 + tone})`;
      const x = i * w + (j % 2) * (w / 2);
      for (const u of [x, x - S]) g.fillRect(u + 0.8, j * h + 0.8, w - 1.6, h - 1.6);
    }
}
// flower beds, atlas rectangles in canvas pixels: a carpet seen from above for each colour, and upright leaves
const F = {
  yellow: [0, 0, 256, 160],
  cream: [256, 0, 512, 160],
  maroon: [0, 160, 256, 320],
  orange: [256, 160, 512, 320],
  leaves: [0, 324, 512, 452],
};
const HUES = {
  yellow: ['#e6b90c', '#f2cc18', '#d89f04'],
  cream: ['#e4dcae', '#d5c884', '#ece7cc'],
  maroon: ['#76202f', '#8c2b36', '#5c1827'],
  orange: ['#e8791a', '#f5a11f', '#cc481a'],
};
function flora(g) {
  const n = (k, m) => (k * 7919 + 104729) % m; // fixed, so the sheet is always the same
  g.fillStyle = '#35602a';
  g.fillRect(0, 0, 512, 512);
  for (const [name, [x0, y0, x1, y1]] of Object.entries(F)) {
    if (name === 'leaves') {
      for (let k = 0; k < 900; k++) {
        const x = x0 + n(k, x1 - x0),
          top = y0 + n(k * 3, 60);
        g.fillStyle = ['#244a1f', '#3d6b2e', '#52823a', '#2f5a27', '#628f45'][k % 5];
        g.beginPath();
        g.moveTo(x - 2.5, y1);
        g.lineTo(x + n(k * 5, 17) - 8, top);
        g.lineTo(x + 2.5, y1);
        g.fill();
      }
      continue;
    }
    for (let k = 0; k < 420; k++) {
      g.fillStyle = HUES[name][k % 3];
      g.beginPath();
      g.arc(x0 + 5 + n(k, x1 - x0 - 10), y0 + 5 + n(k * 13 + 5, y1 - y0 - 10), 4 + (k % 3), 0, Math.PI * 2);
      g.fill();
    }
  }
}
/* the game's plain material (which turns white with snow) with a picture on it */
function like(plain, map) {
  const m = plain.clone();
  m.onBeforeCompile = plain.onBeforeCompile;
  m.customProgramCacheKey = plain.customProgramCacheKey;
  if (map) {
    m.map = map;
    map.anisotropy = 8;
  }
  return m;
}
/* beds lie bare under snow: draw nothing of the flowers while it is on the ground */
function hidden() {
  this.geometry.setDrawRange(0, U.uSnow.value > 0.4 ? 0 : Infinity);
}
/* the raised letters catch light on a face that looks north; the game dims facade lights to nothing by day */
function catching(renderer, scene, camera, geometry, material) {
  material.emissiveIntensity = Math.max(1, material.emissiveIntensity);
}
/* index.js builds the batch with the game's materials after build(): add ours to them at that moment */
function season(B) {
  B.build = function (mats, parent, opt) {
    mats[PAVING] ||= like(mats.plain, canvasTex(256, 256, pavers));
    mats[FLORA] ||= like(mats.plain, canvasTex(512, 512, flora, false));
    mats[BLOOM] ||= like(mats.plain);
    const out = Batch.prototype.build.call(this, mats, parent, opt);
    for (const q of out) {
      if (q.material === mats[PAVING]) q.castShadow = false;
      if (q.material === mats[NAME]) q.onBeforeRender = catching;
      if (q.material !== mats[FLORA] && q.material !== mats[BLOOM]) continue;
      // lit as from the open sky on every side, or the upright blooms go black against the sun
      const n = q.geometry.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
      q.castShadow = false;
      q.onBeforeRender = hidden;
    }
    return out;
  };
}

/* ---------- drawing helpers ---------- */
const uv = ([x0, y0, x1, y1], u = 1, v0 = 0, v1 = 1) => {
  const a = x0 / 512,
    b = a + ((x1 - x0) / 512) * u,
    lo = 1 - y1 / 512,
    h = (y1 - y0) / 512;
  return [a, lo + h * v0, b, lo + h * v0, b, lo + h * v1, a, lo + h * v1];
};
/* a wall from (x0, z0) to (x1, z1), y0..y1, looking along n */
const wall = (B, mat, x0, z0, x1, z1, y0, y1, n, color = '#fff', t) =>
  B.quad(mat, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], n, color, t || [0, 0, 1, 0, 1, 1, 0, 1]);
/* the same, repeated in pieces about `step` long, each showing one rectangle of the sheet */
function tiled(B, r, x0, z0, x1, z1, y0, y1, n, step) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    k = l / step;
  for (let i = 0; i < k - 0.01; i++) {
    const a = i / k,
      b = Math.min(1, (i + 1) / k),
      P = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    wall(B, SHEET, ...P(a), ...P(b), y0, y1, n, '#fff', uv(r, (b - a) * k));
  }
}
function flat(B, x0, x1, z0, z1, y, color, down) {
  B.quad('plain', [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, down ? -1 : 1, 0], color);
}

/* ---------- the main block ---------- */
function glazed(B, z, s, far) {
  const n = [0, 0, s],
    reps = (HW * 2) / 8.83;
  wall(B, GLASS, -s * HW, z, s * HW, z, GL0, GL1, n, '#fff', [0, 0, reps, 0, reps, 1, 0, 1]);
  // the concrete edge beam below the glass
  B.box('plain', 0, SOFFIT, z - s * 0.2, HW * 2, GL0 - SOFFIT, 0.9, '#b0b0aa');
  if (far) return;
  for (let i = 0; i <= 48; i++)
    B.box('plain', -HW + (i * HW) / 24, GL0, z + s * 0.08, 0.09, GL1 - GL0, 0.16, MULLION, 'b');
  for (const y of [GL0, GL0 + 4.2]) B.box('plain', 0, y, z + s * 0.05, HW * 2, 0.07, 0.12, MULLION);
}
function end(B, s, far) {
  const x = s * HW,
    n = [s, 0, 0],
    za = -17,
    zb = -43,
    y0 = 5.5,
    y1 = 12.5;
  // the glazed fronts stop at a solid corner
  const tiles = (z0, z1, a, b) => tiled(B, R.tiles, x, z0, x, z1, a, b, n, 6);
  if (far) {
    tiles(0.25, -D, SOFFIT, TOP);
    return;
  }
  for (let y = SOFFIT; y < TOP - 0.1; y += 6.05) {
    const hi = Math.min(TOP, y + 6.05);
    for (const [a, b] of [
      [y, Math.min(hi, y0)],
      [Math.max(y, y1), hi],
    ])
      if (b - a > 0.05) tiles(za, zb, a, b);
    tiles(0.25, za, y, hi);
    tiles(zb, -D - 0.25, y, hi);
  }
  // the long recess with its thin white fins
  const xr = s * (HW - 0.5);
  tiled(B, R.fin, xr, za, xr, zb, y0, y1, n, (za - zb) / 19);
  B.quad('plain', [x, y0, za], [x, y0, zb], [xr, y0, zb], [xr, y0, za], [0, 1, 0], '#d6d7d2');
  B.quad('plain', [x, y1, za], [x, y1, zb], [xr, y1, zb], [xr, y1, za], [0, -1, 0], '#d6d7d2');
  for (const [z, d] of [
    [za, -1],
    [zb, 1],
  ])
    B.quad('plain', [x, y0, z], [xr, y0, z], [xr, y1, z], [x, y1, z], [0, 0, d], '#d6d7d2');
  for (let i = 1; i < 19; i++)
    B.box('plain', s * (HW - 0.2), y0, za - ((za - zb) * i) / 19, 0.6, y1 - y0, 0.14, '#ecede8', 'b');
}
function parapet(B, far) {
  // lettering in the middle of the north front, blank panels either side
  const z = 0.25,
    A = AXIS - 11,
    C = AXIS + 11,
    y0 = GL1;
  const M = (A + C) / 2;
  wall(B, NAME, A, z, M, z, y0, TOP, [0, 0, 1], '#fff', [0, 0.5, 1, 0.5, 1, 1, 0, 1]);
  wall(B, NAME, M, z, C, z, y0, TOP, [0, 0, 1], '#fff', [0, 0, 1, 0, 1, 0.5, 0, 0.5]);
  tiled(B, R.panel, HW, z, C, z, y0, TOP, [0, 0, 1], 22);
  tiled(B, R.panel, A, z, -HW, z, y0, TOP, [0, 0, 1], 22);
  tiled(B, R.panel, -HW, -D - 0.25, HW, -D - 0.25, y0, TOP, [0, 0, -1], 22);
  for (const [zz, s] of [
    [0, 1],
    [-D, -1],
  ]) {
    flat(B, -HW, HW, zz - 0.3, zz + 0.3, TOP, '#c6c7c2');
    flat(B, -HW, HW, zz, zz + s * 0.25, GL1, '#8d8e8a', true);
    if (!far) wall(B, 'plain', -HW, zz - s * 0.6, HW, zz - s * 0.6, ROOF, TOP, [0, 0, -s], '#a6a7a2');
  }
  for (const s of [-1, 1]) {
    flat(B, s * HW - 0.3, s * HW + 0.3, -D, 0, TOP, '#c6c7c2');
    if (!far) wall(B, 'plain', s * (HW - 0.6), 0, s * (HW - 0.6), -D, ROOF, TOP, [-s, 0, 0], '#a6a7a2');
  }
}
function roof(B) {
  const xs = [-HW, ...COURTS.flatMap((c) => [c[0], c[1]]), HW];
  for (let i = 0; i < xs.length - 1; i++) {
    const c = COURTS.find((q) => q[0] === xs[i]);
    if (!c) flat(B, xs[i], xs[i + 1], -D, 0, ROOF, '#949494');
    else {
      flat(B, c[0], c[1], -D, c[2], ROOF, '#949494');
      flat(B, c[0], c[1], c[3], 0, ROOF, '#949494');
    }
  }
}
function courts(B) {
  for (const [x0, x1, z0, z1] of COURTS) {
    flat(B, x0, x1, z0, z1, GL0, '#8a8b86');
    tiled(B, R.court, x0, z0, x1, z0, GL0, ROOF, [0, 0, 1], 12);
    tiled(B, R.court, x0, z1, x1, z1, GL0, ROOF, [0, 0, -1], 12);
    tiled(B, R.court, x0, z0, x0, z1, GL0, ROOF, [1, 0, 0], 12);
    tiled(B, R.court, x1, z0, x1, z1, GL0, ROOF, [-1, 0, 0], 12);
  }
}
const PYL = AXIS + 5.2;
// the two the 2025 photo shows; it and the 2017 one show none west of the pylon
const COLS = [AXIS - 10, AXIS - 3.6];
function ground(B, far) {
  const X = HW - 3,
    lo = -3;
  if (far) {
    B.box('plain', 0, lo, (SET - D) / 2, X * 2, SOFFIT - lo, D + SET, '#3c4442');
    return;
  }
  // under the windows, a dark stone base down into the slope
  tiled(B, R.ground, PYL, SET, HALL, SET, 0, SOFFIT, [0, 0, 1], 6.6);
  // east of the hall: a red granite pier (2025 photo, left edge), then, estimated, granite and windows as on the west
  B.box('plain', HALL - 1.2, -0.5, SET + 0.2, 2.4, SOFFIT + 0.5, 0.5, GRANITE, 'b');
  for (let y = 0.6; y < SOFFIT; y += 0.6) B.box('plain', HALL - 1.2, y, SET + 0.452, 2.4, 0.015, 0.006, '#4e3128', 'b');
  tiled(B, R.wing, HALL - 2.4, SET, -X, SET, 0, SOFFIT, [0, 0, 1], 6);
  tiled(B, R.wing, X, SET, PYL, SET, 0, SOFFIT, [0, 0, 1], 6);
  wall(B, 'plain', -X, SET, X, SET, lo, 0, [0, 0, 1], '#6d5348');
  for (const s of [-1, 1]) {
    tiled(B, R.ground, s * X, SET, s * X, -D + 0.3, 0, SOFFIT, [s, 0, 0], 6.6);
    wall(B, 'plain', s * X, SET, s * X, -D + 0.3, lo, 0, [s, 0, 0], '#6d5348');
  }
  tiled(B, R.ground, -X, -D + 0.3, X, -D + 0.3, 0, SOFFIT, [0, 0, -1], 6.6);
  wall(B, 'plain', -X, -D + 0.3, X, -D + 0.3, lo, 0, [0, 0, -1], '#6d5348');
  // soffit with its downlights
  flat(B, -HW, HW, SET, 0, SOFFIT, '#c9c8c0', true);
  for (const s of [-1, 1]) flat(B, s * X, s * HW, -D, SET, SOFFIT, '#c9c8c0', true);
  for (let x = -48; x <= 48; x += 3.2) B.box('lamp', x, SOFFIT - 0.04, -1.7, 0.28, 0.04, 0.28, '#fff');
  for (const x of COLS) {
    B.cyl('plain', x, lo, -0.9, 0.42, SOFFIT - lo, STONE, 12);
    for (let y = 0.8; y < SOFFIT; y += 0.8) B.cyl('plain', x, y, -0.9, 0.428, 0.025, '#83847f', 12);
  }
  // the doors
  for (let i = -2; i <= 2; i++) B.box('plain', AXIS + i * 1.15, 0, SET + 0.08, 0.1, 3, 0.1, '#c5cac8');
  B.box('plain', AXIS, 2.95, SET + 0.08, 4.8, 0.14, 0.12, '#c5cac8');
  for (const s of [-1, 1])
    for (const o of [0.12, 1.03]) B.box('plain', AXIS + s * o, 1, SET + 0.18, 0.05, 0.9, 0.06, '#d8d8d0');
  B.box('plain', AXIS, -0.3, SET + 0.7, 5.4, 0.45, 1.5, '#9b9892');
  // the pylon: two pale stone slabs with blue plaques
  for (const x of [PYL - 0.62, PYL + 0.62]) {
    B.box('plain', x, -1, -1.65, 1.2, SOFFIT + 1, 3.7, STONE);
    for (let y = 0.55; y < SOFFIT; y += 0.55) {
      B.box('plain', x, y, -1.65, 1.21, 0.018, 3.71, '#8f9089');
      B.box('plain', x + (Math.round(y / 0.55) % 2 ? -0.25 : 0.3), y - 0.55, 0.205, 0.018, 0.55, 0.01, '#8f9089');
    }
    B.box('plain', x, 2.3, 0.22, 0.7, 0.85, 0.05, '#2f5f9e');
    B.box('plain', x, 2.9, 0.25, 0.45, 0.04, 0.02, '#dfe6ee');
    for (const y of [2.45, 2.57, 2.69]) B.box('plain', x, y, 0.25, 0.54, 0.035, 0.02, '#dfe6ee');
  }
  // air conditioners, and the running line under the overhang on the west side
  for (const x of [17, 20.2, 36, 39.1]) {
    B.box('plain', x, 0.35, SET + 0.22, 0.95, 0.65, 0.4, '#e6e6e2');
    B.box('plain', x - 0.14, 0.45, SET + 0.43, 0.45, 0.45, 0.02, '#4a4e50');
  }
  if (YEAR >= 2010) {
    B.box('plain', 27, 3.32, -0.2, 11.2, 0.56, 0.2, '#201818');
    wall(B, SHEET, 21.5, -0.085, 32.5, -0.085, 3.36, 3.84, [0, 0, 1], '#fff', uv(R.ticker));
  }
  B.box('plain', PYL + 3.4, 3.35, -0.1, 1.5, 0.35, 0.06, '#2f6db0');
}
function flag(B) {
  const x = AXIS - 1,
    z = -2;
  B.cyl('plain', x, ROOF, z, 0.12, TOP + 7 - ROOF, '#d8dadb', 6, 0.07);
  B.box('plain', x, TOP + 7, z, 0.28, 0.28, 0.28, '#d9a92c');
  // flying to the west, a little waved
  const at = (u, v) => [x + 0.1 + u * 3.6, TOP + 4.9 + v * 1.9 - u * u * 0.35, z + Math.sin(u * 6) * 0.18 * u];
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1])
      B.quad('plain', at(i / 6, 0), at((i + 1) / 6, 0), at((i + 1) / 6, 1), at(i / 6, 1), [0, 0, s], '#25b3c8');
  const c = at(0.5, 0.55);
  for (const s of [-1, 1])
    for (let k = 0; k < 10; k++) {
      const p = (i) => [
        c[0] + Math.sin((i * Math.PI) / 5) * 0.4,
        c[1] + Math.cos((i * Math.PI) / 5) * 0.4,
        c[2] + s * 0.06,
      ];
      B.quad('plain', [c[0], c[1], c[2] + s * 0.06], p(k), p(k + 1), p(k + 1), [0, 0, s], '#f2c530');
    }
}

/* ---------- the low annexes at both ends ---------- */
// [x0, x1, z0, z1, height] from OpenStreetMap, local
const ANNEX = [
  [53, 72.1, -53.1, -30.2, 6], // w1457810705
  [53, 72.1, -25.7, -3.2, 3.4], // w1457810706
  [-84.4, -53, -51.4, -30.8, 6], // w1457810707
  [-84.5, -53, -10.4, -1, 3.4], // w1457810708
];
function annexes(B, far) {
  for (const [x0, x1, z0, z1, h] of ANNEX) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    B.box('plain', x, -5, z, x1 - x0, 5 + h, z1 - z0, CONCRETE, 'b');
    if (far) continue;
    B.box('plain', x, h, z, x1 - x0 + 0.3, 0.18, z1 - z0 + 0.3, '#77756f');
    if (h > 5)
      for (let u = x0 + 2; u < x1 - 1; u += 3)
        for (const [zz, s] of [
          [z0, -1],
          [z1, 1],
        ])
          B.box('plain', u, 3.2, zz + s * 0.02, 1.2, 1.7, 0.06, '#41505a');
  }
}

/* the low wall beside the ramp at the west end, knee to waist high with a reddish stone coping (2010 photo) */
const KERBW = [55, 74, 1.5];
function kerbWall(B, G) {
  const [a, b, z] = KERBW;
  for (let x = a; x < b - 0.1; x += 3.8) {
    const x1 = Math.min(b, x + 3.8),
      g0 = G(x, z),
      g1 = G(x1, z),
      slab = (d, lo, hi, color) => {
        const p = (u, g, y, v) => [u, g + y, z + v];
        for (const s of [-1, 1])
          B.quad(
            'plain',
            p(x, g0, lo, s * d),
            p(x1, g1, lo, s * d),
            p(x1, g1, hi, s * d),
            p(x, g0, hi, s * d),
            [0, 0, s],
            color,
          );
        B.quad('plain', p(x, g0, hi, -d), p(x1, g1, hi, -d), p(x1, g1, hi, d), p(x, g0, hi, d), [0, 1, 0], color);
        for (const [u, g, s] of [
          [x, g0, -1],
          [x1, g1, 1],
        ])
          if (u === a || u === b)
            B.quad('plain', p(u, g, lo, -d), p(u, g, lo, d), p(u, g, hi, d), p(u, g, hi, -d), [s, 0, 0], color);
      };
    slab(0.2, -0.5, 0.62, '#8f8b84');
    slab(0.28, 0.62, 0.76, '#a8745f');
  }
  // a stone post finishes each end
  for (const x of [a, b]) {
    B.box('plain', x, G(x, z) - 0.5, z, 0.6, 1.36, 0.66, '#8f8b84', 'b');
    B.box('plain', x, G(x, z) + 0.86, z, 0.72, 0.12, 0.78, '#a8745f');
  }
}

/* ---------- the forecourt ---------- */
function build(B, api) {
  clearTrees();
  season(B);
  const G = api.ground;
  glazed(B, 0, 1);
  glazed(B, -D, -1);
  parapet(B);
  for (const s of [-1, 1]) end(B, s);
  roof(B);
  courts(B);
  ground(B);
  flag(B);
  annexes(B);
  forecourt(B, G);
  kerbWall(B, G);
  for (const [x, z, h] of [
    [56.5, 6, 3.2],
    [60, 4.5, 2.2],
    [63.5, 7, 2.7],
    [58.5, 10, 1.6],
  ]) {
    const g = G(x, z);
    B.cyl('plain', x, g, z, 0.1, 0.6, '#4a3a2c', 6);
    for (let k = 0; k < 4; k++) {
      const y = g + 0.45 + (h * k) / 4.6,
        r = h * 0.26 * (1 - k / 4.6);
      B.cyl('plain', x, y, z, r, h * 0.33, k % 2 ? '#2f4a33' : '#3a5a3c', 8, 0.02);
    }
  }
}
const PLANTERS = [
  // x, z, width, depth, flowers (2025: tulips)
  [AXIS - 6.5, 7, 8, 2.4, 'cream'],
  [AXIS - 5.2, 12, 8.4, 2.5, 'maroon'],
  [AXIS - 3.8, 17.6, 9, 2.7, 'yellow'],
];
const SIDE = [
  [24, 3.6, 13, 2, 'yellow'],
  [-28, 12, 3, 9, 'orange'],
];
function bed(B, G, [x, z, w, d, hue]) {
  const gs = [G(x - w / 2, z - d / 2), G(x + w / 2, z - d / 2), G(x - w / 2, z + d / 2), G(x + w / 2, z + d / 2)],
    lo = Math.min(...gs) - 0.3,
    y = Math.max(...gs) + 0.55;
  B.box('plain', x, lo, z, w, y - lo, d, GRANITE, 'b');
  // coping round the edge, the soil inside it
  for (const s of [-1, 1]) {
    B.box('plain', x, y, z + s * (d / 2 - 0.11), w + 0.08, 0.1, 0.3, COPING);
    B.box('plain', x + s * (w / 2 - 0.11), y, z, 0.3, 0.1, d - 0.5, COPING);
  }
  flat(B, x - w / 2 + 0.25, x + w / 2 - 0.25, z - d / 2 + 0.25, z + d / 2 - 0.25, y + 0.03, '#3d3026');
  flowers(B, x - w / 2 + 0.25, x + w / 2 - 0.25, z - d / 2 + 0.25, z + d / 2 - 0.25, y, hue);
}
/* A dense bed: a block of upright leaves hiding the soil, carpeted with bloom on top, and rows of tulip heads
   standing out of it for a ragged outline. */
function flowers(B, x0, x1, z0, z1, y, hue) {
  const top = y + 0.4;
  const side = (ax, az, bx, bz, n) => {
    const l = Math.hypot(bx - ax, bz - az),
      k = Math.ceil(l / 2);
    for (let i = 0; i < k; i++) {
      const P = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
      wall(B, FLORA, ...P(i / k), ...P((i + 1) / k), y, top, n, '#fff', uv(F.leaves, l / k / 2));
    }
  };
  side(x0, z0, x1, z0, [0, 0, -1]);
  side(x0, z1, x1, z1, [0, 0, 1]);
  side(x0, z0, x0, z1, [-1, 0, 0]);
  side(x1, z0, x1, z1, [1, 0, 0]);
  const nx = Math.ceil((x1 - x0) / 2),
    nz = Math.ceil((z1 - z0) / 1.25),
    w = (x1 - x0) / nx,
    d = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const a = x0 + i * w,
        c = z0 + j * d;
      B.quad(
        FLORA,
        [a, top, c + d],
        [a + w, top, c + d],
        [a + w, top, c],
        [a, top, c],
        [0, 1, 0],
        '#fff',
        uv(F[hue], w / 2, 0, d / 1.25),
      );
    }
  // the heads, both faces
  const m = Math.ceil((z1 - z0 - 0.1) / 0.27),
    n = Math.floor((x1 - x0 - 0.06) / 0.15);
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const k = i * 17 + j * 31 + i * j,
        u = x0 + 0.1 + (i + (j % 2) * 0.5) * ((x1 - x0 - 0.2) / n) + Math.sin(k) * 0.025,
        v = z0 + 0.07 + (j * (z1 - z0 - 0.14)) / (m - 1) + Math.cos(k * 1.7) * 0.05,
        t = top - 0.03 + Math.abs(Math.sin(k * 2.3)) * 0.07;
      for (const s of [-1, 1])
        B.quad(
          BLOOM,
          [u, t - 0.04, v],
          [u + 0.07, t + 0.13, v],
          [u, t + 0.09, v],
          [u - 0.07, t + 0.13, v],
          [0, 0, s],
          HUES[hue][k % 3],
        );
    }
}
/* a rose bush: a low dome of leaves with a few blooms */
function rose(B, G, x, z, k) {
  const y = G(x, z) + 0.14;
  B.cyl('plain', x, y, z, 0.36, 0.42, k % 2 ? '#3d5c2c' : '#47682f', 5, 0.16);
  for (let i = 0; i < 3; i++) {
    const a = k + i * 2.1;
    B.box(
      BLOOM,
      x + Math.sin(a) * 0.2,
      y + 0.38 + i * 0.04,
      z + Math.cos(a) * 0.2,
      0.1,
      0.09,
      0.1,
      k % 5 ? '#d8404e' : '#f0b8b6',
      'b',
    );
  }
}
function forecourt(B, G) {
  const lay = (x0, x1, z0, z1, color, lift) =>
    B.quad(
      'plain',
      [x0, G(x0, z0) + lift, z0],
      [x1, G(x1, z0) + lift, z0],
      [x1, G(x1, z1) + lift, z1],
      [x0, G(x0, z1) + lift, z1],
      [0, 1, 0],
      color,
    );
  // small pink and pale pavers, one picture repeated; before 2000 a path to the door between beds of roses
  const S = 2.36;
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 13; j++) {
      const x = -33 + i * S,
        z = SET + j * S;
      const path = Math.abs(x + 1.5 - AXIS) < 4 || j < 2 || j % 5 === 4;
      if (PAVE || path)
        B.quad(
          PAVING,
          [x, G(x, z) + 0.17, z],
          [x + S, G(x + S, z) + 0.17, z],
          [x + S, G(x + S, z + S) + 0.17, z + S],
          [x, G(x, z + S) + 0.17, z + S],
          [0, 1, 0],
          '#fff',
          [x, -z, x + S, -z, x + S, -z - S, x, -z - S].map((q) => q / PAVER),
        );
      else {
        lay(x, x + S, z, z + S, '#54743a', 0.17);
        for (let r = 0; r < 4; r++)
          if ((i + j + r) % 3) rose(B, G, x + 0.6 + (r % 2) * S * 0.5, z + 0.6 + (r >> 1) * S * 0.5, i * 5 + j * 3 + r);
      }
    }
  if (!PAVE) return;
  for (const p of [...PLANTERS, ...SIDE]) bed(B, G, p);
  // rail along the west bed
  for (let x = 17.5; x <= 30.5; x += 1.3) B.box('plain', x, G(x, 4.8), 4.8, 0.05, 1.15, 0.05, '#9a9e9f');
  for (const h of [0.75, 1.15])
    B.quad(
      'plain',
      [17.5, G(17.5, 4.8) + h, 4.8],
      [30.5, G(30.5, 4.8) + h, 4.8],
      [30.5, G(30.5, 4.8) + h + 0.07, 4.8],
      [17.5, G(17.5, 4.8) + h + 0.07, 4.8],
      [0, 0, 1],
      '#9a9e9f',
    );
  // dark iron fence along both sides, three flagpoles to the west
  for (const s of [-1, 1]) {
    const x = s * 34;
    for (let z = 1; z <= 24; z += 0.45) B.box('plain', x, G(x, z), z, 0.05, 1.7, 0.05, IRON, 'b');
    for (let z = 1; z < 24; z += 3) {
      B.box('plain', x, G(x, z), z, 0.14, 1.95, 0.14, IRON);
      for (const h of [0.35, 1.5]) lay(x - 0.03, x + 0.03, z, z + 3, IRON, h);
    }
  }
  for (const [i, x] of [26, 28.6, 31.2].entries()) {
    const z = 10,
      g = G(x, z);
    B.cyl('plain', x, g, z, 0.07, 9.5, '#d8dadb', 6, 0.04);
    for (const s of [-1, 1])
      wall(B, 'plain', x + 0.05, z, x + 1.5, z + 0.2, g + 8.3, g + 9.4, [0, 0, s], i === 1 ? '#25b3c8' : '#e8e8e4');
  }
}
function far(B) {
  glazed(B, 0, 1, true);
  glazed(B, -D, -1, true);
  parapet(B, true);
  for (const s of [-1, 1]) end(B, s, true);
  roof(B);
  ground(B, true);
  flag(B);
  annexes(B, true);
}

/* ---------- the map's scattered trees that would stand on the forecourt, right before the door ---------- */
const DONE = new WeakSet(),
  BARE = new WeakSet();
const before = (x, z) => x > -30 && x < 34 && z > -4 && z < 37;
function clearTrees() {
  const c = Math.cos(YAW),
    s = Math.sin(YAW);
  for (const [i, j] of [
    [-1, 5],
    [0, 5],
    [-1, 6],
    [0, 6],
  ]) {
    const square = W.city?.at((i + 0.5) * 256, (j + 0.5) * 256),
      d = square?.d,
      low = square?.low;
    const here = (X, Z) => {
      const dx = X - OX,
        dz = Z - OZ;
      return [dx * c - dz * s, dx * s + dz * c];
    };
    // no tufts of grass through the paving: forget the map's lawn there (8 m cells; drawing is untouched)
    if (low && PAVE && !BARE.has(low)) {
      BARE.add(low);
      for (const k of low.grass.keys()) {
        const a = Math.round(k / 100),
          b = k - a * 100,
          [x, z] = here(i * 256 + a * 8 + 4, j * 256 + b * 8 + 4);
        if (x > -34 && x < 34 && z > -4 && z < 29) low.grass.delete(k);
      }
    }
    if (!d || DONE.has(d)) continue;
    DONE.add(d);
    d.trees = d.trees.filter((t) => {
      // the front stays open; the street trees stay to either side
      return !before(...here(i * 256 + t[0] / 10, j * 256 + t[1] / 10));
    });
  }
}
/* the squares are built one at a time, so each one with trees on the forecourt has to ask for itself */
const clearer = (n, x, z) => ({ id: 'national-library-trees' + n, x, z, yaw: 0, from: 1970, build: clearTrees });

const rect = (x0, x1, z0, z1) => [
  [x0, z0, x1, z0],
  [x1, z0, x1, z1],
  [x1, z1, x0, z1],
  [x0, z1, x0, z0],
];
const library = {
  id: 'national-library',
  x: OX,
  z: OZ,
  yaw: YAW,
  from: 1970,
  skins: {
    r19950013: null,
    w1457810705: null,
    w1457810706: null,
    w1457810707: null,
    w1457810708: null,
  },
  walls: [
    ...rect(-HW + 3, HW - 3, -D + 0.3, SET),
    ...COLS.map((x) => [x - 0.05, -0.9, x + 0.05, -0.9]),
    ...rect(PYL - 0.9, PYL + 0.9, -3.3, -0.1),
    ...ANNEX.flatMap(([x0, x1, z0, z1]) => rect(x0, x1, z0, z1)),
    [KERBW[0], KERBW[2], KERBW[1], KERBW[2]],
    [HALL - 2.4, SET + 0.45, HALL, SET + 0.45],
    ...(PAVE
      ? [
          ...[...PLANTERS, ...SIDE].flatMap(([x, z, w, d]) =>
            rect(x - w / 2 + 0.3, x + w / 2 - 0.3, z - d / 2 + 0.3, z + d / 2 - 0.3),
          ),
          [-34, 1, -34, 24],
          [34, 1, 34, 24],
          [17.5, 4.8, 30.5, 4.8],
        ]
      : []),
  ],
  facades: { [SHEET]: sheet, [GLASS]: curtain, [NAME]: lettering },
  build,
  far,
};
export default [library, clearer(1, 10, 1545), clearer(2, -10, 1520), clearer(3, 10, 1520)];
