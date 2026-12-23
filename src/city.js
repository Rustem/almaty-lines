/* Almaty Lines - the city: streets, blocks, landmarks, river, trees.
   Units are metres. x grows east, z grows SOUTH (towards the mountains, "up" in Almaty).
   The real street order is kept; distances are roughly halved. */
import { HILL, HILL_GLSL } from './range.js';
import * as THREE from 'three';
import { clamp, lerp } from './math.js';

const SEED0 = 4121966416;
const SLOPE = 0.032; // the whole city climbs towards the mountains
const RIVER_X = -720;
const NS = [
  // streets that run north-south
  { p: -840, kz: 'Байзақов к-сі', ru: 'ул. Байзакова', en: 'Baizakov St' },
  { p: RIVER_X, river: true, en: 'Esentai (Vesnovka)' },
  { p: -600, kz: 'Байтұрсынов к-сі', ru: 'ул. Космонавтов', en: 'Baitursynov St', old: 'Kosmonavtov', tram: true },
  { p: -500, kz: 'Масанчи к-сі', ru: 'ул. Масанчи', en: 'Masanchi St' },
  { p: -400, kz: 'Сейфуллин д-лы', ru: 'пр. Сейфуллина', en: 'Seifullin Ave', transit: true },
  { p: -300, kz: 'Наурызбай батыр к-сі', ru: 'ул. Дзержинского', en: 'Nauryzbai Batyr St', old: 'Dzerzhinskogo' },
  { p: -200, kz: 'Желтоқсан к-сі', ru: 'ул. Мира', en: 'Zheltoksan St', old: 'Mira' },
  {
    p: -100,
    kz: 'Абылай хан д-лы',
    ru: 'пр. Коммунистический',
    en: 'Abylai Khan Ave',
    old: 'Kommunistichesky',
    transit: true,
    z1: 520,
  },
  { p: 0, kz: 'Панфилов к-сі', ru: 'ул. Панфилова', en: 'Panfilov St', walk: true, z1: 520 },
  { p: 100, kz: 'Назарбаев д-лы', ru: 'ул. Фурманова', en: 'Nazarbayev Ave', old: 'Furmanova', transit: true },
  { p: 200, kz: 'Төлебаев к-сі', ru: 'ул. Тулебаева', en: 'Tulebaev St' },
  { p: 300, kz: 'Қонаев к-сі', ru: 'ул. Карла Маркса', en: 'Kunaev St', old: 'Karla Marksa' },
  { p: 400, kz: 'Уәлиханов к-сі', ru: 'ул. Валиханова', en: 'Valikhanov St', z0: -400 },
  { p: 500, kz: 'Достық д-лы', ru: 'пр. Ленина', en: 'Dostyk Ave', old: 'Lenina', transit: true },
];
const EW = [
  // streets that run west-east
  { p: -600, kz: 'Гоголь к-сі', ru: 'ул. Гоголя', en: 'Gogol St', transit: true },
  { p: -500, kz: 'Әйтеке би к-сі', ru: 'ул. Октябрьская', en: 'Aiteke Bi St', old: 'Oktyabrskaya', x1: 300 },
  { p: -400, kz: 'Қазыбек би к-сі', ru: 'ул. Советская', en: 'Kazybek Bi St', old: 'Sovetskaya' },
  { p: -300, kz: 'Төле би к-сі', ru: 'ул. Комсомольская', en: 'Tole Bi St', old: 'Komsomolskaya', tram: true },
  { p: -200, kz: 'Бөгенбай батыр к-сі', ru: 'ул. Кирова', en: 'Bogenbai Batyr St', old: 'Kirova' },
  { p: -100, kz: 'Қарасай батыр к-сі', ru: 'ул. Виноградова', en: 'Karasai Batyr St', old: 'Vinogradova' },
  { p: 0, kz: 'Қабанбай батыр к-сі', ru: 'ул. Калинина', en: 'Kabanbai Batyr St', old: 'Kalinina', transit: true },
  { p: 100, kz: 'Жамбыл к-сі', ru: 'ул. Джамбула', en: 'Zhambyl St', old: 'Dzhambula' },
  { p: 200, kz: 'Шевченко к-сі', ru: 'ул. Шевченко', en: 'Shevchenko St', tram: true },
  { p: 300, kz: 'Құрманғазы к-сі', ru: 'ул. Курмангазы', en: 'Kurmangazy St' },
  { p: 400, kz: 'Абай д-лы', ru: 'пр. Абая', en: 'Abay Ave', transit: true },
  { p: 520, kz: 'Сәтбаев к-сі', ru: 'ул. Сатпаева', en: 'Satpayev St', transit: true },
  {
    p: 650,
    kz: 'Бұқар жырау б-ры',
    ru: 'Ботанический б-р',
    en: 'Bukhar Zhyrau Blvd',
    old: 'Botanichesky',
    transit: true,
    x1: -400,
    blvd: true,
  },
];
const BX0 = -940,
  BX1 = 600,
  BZ0 = -700,
  BZ1 = 750;
for (const s of NS) {
  s.a = s.z0 ?? BZ0;
  s.b = s.z1 ?? BZ1;
  s.hw = s.river ? 10 : 7;
}
for (const s of EW) {
  s.a = BX0;
  s.b = s.x1 ?? BX1;
  s.hw = s.blvd ? 19 : 7;
}

const LANDMARKS = [
  {
    id: 'kbtu',
    n: 'KBTU, former Government House',
    x: -50,
    z: -292,
    sx: -50,
    sz: -262,
    yaw: Math.PI,
    t: "The grandest of the city's Stalin-era buildings, facing Old Square across Tole Bi.",
  },
  {
    id: 'spire',
    n: 'House with the spire',
    x: 14,
    z: -286,
    sx: -8,
    sz: -289,
    yaw: 1.28,
    t: 'The yellow corner house on Panfilov and Tole Bi, with its little lookout and green spire.',
  },
  {
    id: 'opera',
    n: 'Abay Opera House',
    x: -50,
    z: 25,
    sx: -50,
    sz: 14,
    yaw: 0,
    t: 'Opened in 1941. Look up past the roof: that is the Zailiysky Alatau.',
  },
  {
    id: 'cathedral',
    n: 'Ascension Cathedral',
    x: 400,
    z: -500,
    sx: 400,
    sz: -452,
    yaw: Math.PI,
    t: 'Built of timber in the early 1900s, it rode out the 1911 earthquake.',
  },
  {
    id: 'flame',
    n: 'Eternal flame, Panfilov Park',
    x: 465,
    z: -500,
    sx: 448,
    sz: -500,
    yaw: Math.PI / 2,
    t: 'The memorial avenue in the park of the 28 Panfilov guardsmen.',
  },
  {
    id: 'academy',
    n: 'Academy of Sciences',
    x: 350,
    z: 226,
    sx: 350,
    sz: 212,
    yaw: 0,
    t: 'The great archway on Shevchenko, with fountains on either side.',
  },
  {
    id: 'hotel',
    n: 'Hotel Kazakhstan',
    x: 535,
    z: 340,
    sx: 514,
    sz: 344,
    yaw: 1.5,
    t: 'Built in the 1970s with a golden crown, for decades the tallest thing in town.',
  },
  {
    id: 'palace',
    n: 'Palace of the Republic',
    x: 545,
    z: 440,
    sx: 511,
    sz: 412,
    yaw: 0.85,
    t: 'Where Abay Avenue meets Lenina. The usual place to say "let\'s meet".',
  },
  {
    id: 'gondola',
    n: 'Kok-Tobe gondola, lower station',
    x: 552,
    z: 556,
    sx: 543,
    sz: 545,
    yaw: 0.75,
    t: 'Cabins leave every few seconds. Walk into one: the ride up takes about a minute and a half.',
  },
  {
    id: 'koktobe',
    n: 'Kok-Tobe park',
    x: 938,
    z: 1020,
    sx: 944,
    sz: 1026,
    yaw: -2.45,
    top: true,
    t: 'The green hill above the city. The railing by the station has the best view of all.',
  },
  {
    id: 'republic',
    n: 'Republic Square',
    x: -50,
    z: 560,
    sx: -50,
    sz: 532,
    yaw: 0,
    t: 'The column with the golden warrior, and the city hall behind it.',
  },
  { id: 'circus', n: 'Circus', x: -785, z: 440, sx: -785, sz: 413, yaw: 0, t: 'On Abay, right beside the Vesnovka.' },
  {
    id: 'stadium',
    n: 'Central Stadium',
    x: -655,
    z: 440,
    sx: -650,
    sz: 413,
    yaw: 0,
    t: 'Floodlights over the river. You can hear match days from the boulevard.',
  },
  {
    id: 'esentai',
    n: 'Vesnovka embankment',
    x: -706,
    z: 300,
    sx: -706,
    sz: 260,
    yaw: 0,
    t: 'Snowmelt from the mountains, running down through the whole city.',
  },
  {
    id: 'bukhar',
    n: 'Bukhar Zhyrau Boulevard',
    x: -660,
    z: 650,
    sx: -694,
    sz: 650,
    yaw: Math.PI / 2,
    t: 'A long green alley between two roadways, crossing the Vesnovka.',
  },
  {
    id: 'tsum',
    n: 'TsUM department store',
    x: -50,
    z: -613,
    sx: -94,
    sz: -607,
    yaw: 2.4,
    t: 'The central department store at Gogol and Kommunistichesky.',
  },
];

/* ---------- helpers ---------- */
let _seed = 20260;
const rnd = () => (_seed = (_seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const rr = (a, b) => a + (b - a) * rnd(),
  pick = (a) => a[(rnd() * a.length) | 0];
const _colCache = {};
const col = (h) => _colCache[h] || (_colCache[h] = new THREE.Color(h).toArray());
const CHUNK = 170;

/* Collects quads per material and per map chunk, then makes one mesh for each. */
class Batch {
  constructor(chunked = true) {
    this.m = new Map();
    this.chunked = chunked;
    this.tf = null; // set by at(): where local x, z go
    this.lift = null; // (x, z) => ground height, added when the mesh is built
  }
  /* draw what follows around (x, z), turned by yaw; at() alone goes back to world coordinates */
  at(x, z, yaw = 0) {
    this.tf = x === undefined ? null : [x, z, Math.cos(yaw), Math.sin(yaw)];
    return this;
  }
  buf(mat, x, z) {
    const k = this.chunked ? mat + '|' + Math.floor(x / CHUNK) + '|' + Math.floor(z / CHUNK) : mat;
    let b = this.m.get(k);
    if (!b) this.m.set(k, (b = { mat, p: [], n: [], u: [], c: [], i: [] }));
    return b;
  }
  quad(mat, a, b, c, d, hint, color = '#fff', uv = [0, 0, 1, 0, 1, 1, 0, 1]) {
    if (this.tf) {
      const [X, Z, k, s] = this.tf,
        f = (q) => [X + q[0] * k + q[2] * s, q[1], Z - q[0] * s + q[2] * k];
      [a, b, c, d] = [f(a), f(b), f(c), f(d)];
      hint = [hint[0] * k + hint[2] * s, hint[1], hint[2] * k - hint[0] * s];
    }
    const B = this.buf(mat, (a[0] + c[0]) / 2, (a[2] + c[2]) / 2),
      o = B.p.length / 3;
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = d[0] - a[0],
      vy = d[1] - a[1],
      vz = d[2] - a[2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-10) {
      const wx = c[0] - a[0],
        wy = c[1] - a[1],
        wz = c[2] - a[2];
      nx = uy * wz - uz * wy;
      ny = uz * wx - ux * wz;
      nz = ux * wy - uy * wx;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    const flip = nx * hint[0] + ny * hint[1] + nz * hint[2] < 0;
    if (flip) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const cc = col(color);
    for (const q of [a, b, c, d]) {
      B.p.push(q[0], q[1], q[2]);
      B.n.push(nx, ny, nz);
      B.c.push(cc[0], cc[1], cc[2]);
    }
    B.u.push(...uv);
    flip ? B.i.push(o, o + 2, o + 1, o, o + 3, o + 2) : B.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  box(mat, cx, cy, cz, sx, sy, sz, color, skip = '') {
    // cy is the bottom
    const a = cx - sx / 2,
      b = cx + sx / 2,
      c = cy,
      d = cy + sy,
      e = cz - sz / 2,
      f = cz + sz / 2;
    this.quad(mat, [a, d, f], [b, d, f], [b, d, e], [a, d, e], [0, 1, 0], color);
    if (!skip.includes('b')) this.quad(mat, [a, c, f], [b, c, f], [b, c, e], [a, c, e], [0, -1, 0], color);
    this.quad(mat, [a, c, f], [b, c, f], [b, d, f], [a, d, f], [0, 0, 1], color);
    this.quad(mat, [a, c, e], [b, c, e], [b, d, e], [a, d, e], [0, 0, -1], color);
    this.quad(mat, [b, c, e], [b, c, f], [b, d, f], [b, d, e], [1, 0, 0], color);
    this.quad(mat, [a, c, e], [a, c, f], [a, d, f], [a, d, e], [-1, 0, 0], color);
  }
  flat(mat, x0, z0, x1, z1, y, color, s = 4) {
    this.quad(mat, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], color, [
      x0 / s,
      z0 / s,
      x1 / s,
      z0 / s,
      x1 / s,
      z1 / s,
      x0 / s,
      z1 / s,
    ]);
  }
  /* surface of revolution with smooth normals; profile is [radius, y] from the bottom up */
  lathe(mat, cx, cz, prof, seg, color, tint) {
    if (this.tf) {
      const [X, Z, k, s] = this.tf;
      [cx, cz] = [X + cx * k + cz * s, Z - cx * s + cz * k];
    }
    const B = this.buf(mat, cx, cz),
      o = B.p.length / 3,
      n = prof.length;
    for (let j = 0; j < n; j++) {
      const p0 = prof[Math.max(0, j - 1)],
        p1 = prof[Math.min(n - 1, j + 1)];
      let nr = p1[1] - p0[1],
        ny = p0[0] - p1[0];
      const l = Math.hypot(nr, ny) || 1;
      nr /= l;
      ny /= l;
      for (let i = 0; i <= seg; i++) {
        const t = (i / seg) * Math.PI * 2,
          s = Math.sin(t),
          c = Math.cos(t),
          cc = col(tint ? tint(i, j) : color);
        B.p.push(cx + s * prof[j][0], prof[j][1], cz + c * prof[j][0]);
        B.n.push(s * nr, ny, c * nr);
        B.u.push(i / seg, j / (n - 1));
        B.c.push(cc[0], cc[1], cc[2]);
      }
    }
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = o + j * (seg + 1) + i,
          b = a + 1,
          c = a + seg + 1,
          d = c + 1;
        B.i.push(a, b, d, a, d, c);
      }
  }
  cyl(mat, cx, cy, cz, r, h, color, seg = 8, r2 = r) {
    this.lathe(
      mat,
      cx,
      cz,
      [
        [r, cy],
        [r2, cy + h],
      ],
      seg,
      color,
    );
    if (r2 > 0.15)
      this.lathe(
        mat,
        cx,
        cz,
        [
          [r2, cy + h],
          [0, cy + h + 0.001],
        ],
        seg,
        color,
      );
  }
  build(mats, parent, opt = {}) {
    const out = [];
    for (const b of this.m.values()) {
      const g = new THREE.BufferGeometry();
      if (this.lift) {
        const gy = [];
        for (let i = 0; i < b.p.length; i += 3) gy.push(this.lift(b.p[i], b.p[i + 2]));
        for (let i = 0; i < gy.length; i++) b.p[i * 3 + 1] += gy[i];
        g.setAttribute('gy', new THREE.Float32BufferAttribute(gy, 1));
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
      g.setIndex(b.i);
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mats[b.mat]);
      m.castShadow = opt.shadow !== false && !mats[b.mat].userData.noCast;
      m.receiveShadow = true;
      parent.add(m);
      out.push(m);
    }
    this.m.clear();
    return out;
  }
}

/* ---------- textures drawn on canvas ---------- */
function canvasTex(w, h, draw, rep = true, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function speckle(g, w, h, n, dark, light) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < 0.5 ? dark : light;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
  }
}
/* Every facade is painted on four layers at once: colour, night windows, height (for relief) and glass
   (for reflections). HX and MX are the height and glass layers of the facade being painted. */
let HX = null,
  MX = null,
  _tx = 77;
const rt = () => (_tx = (_tx * 1664525 + 1013904223) >>> 0) / 4294967296;
const GREY = Array.from({ length: 256 }, (_, i) => `rgb(${i},${i},${i})`);
const lift = (v, x, y, w, h) => {
  if (HX) {
    HX.fillStyle = GREY[v & 255];
    HX.fillRect(x, y, w, h);
  }
};
const part = (g, c, v, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
  lift(v, x, y, w, h);
};
function glass(g, x, y, w, h, frame, split = 2) {
  part(g, frame, 96, x - 3, y - 3, w + 6, h + 6);
  const q = g.createLinearGradient(x, y, x, y + h),
    warm = rt() < 0.4;
  q.addColorStop(0, '#0f161c');
  q.addColorStop(0.5, warm ? '#2b2722' : '#1d2830');
  q.addColorStop(1, warm ? '#4a3f33' : '#33414b');
  part(g, '#111', 30, x, y, w, h);
  g.fillStyle = q;
  g.fillRect(x, y, w, h);
  const k = rt();
  if (k < 0.5) {
    const c = ['#e9e1cf', '#d9cdb6', '#e4e6e4', '#c9a98c', '#b7c3c0'][(rt() * 5) | 0],
      a = w * (0.16 + rt() * 0.16);
    g.fillStyle = c;
    g.globalAlpha = 0.62;
    g.fillRect(x, y, a, h);
    g.fillRect(x + w - a, y, a, h);
    g.globalAlpha = 0.25;
    g.fillStyle = '#000';
    for (let i = 3; i < a; i += 4) {
      g.fillRect(x + i, y, 1, h);
      g.fillRect(x + w - i, y, 1, h);
    }
    g.globalAlpha = 1;
  } else if (k < 0.72) {
    g.fillStyle = 'rgba(226,220,204,.55)';
    g.fillRect(x, y, w, h * (0.2 + rt() * 0.5));
  } else if (k < 0.86) {
    g.fillStyle = '#5d7a3c';
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(x + 8 + rt() * (w - 16), y + h - 7, 4 + rt() * 4, 0, 7);
      g.fill();
    }
  }
  g.fillStyle = 'rgba(0,0,0,.5)';
  g.fillRect(x, y, w, 5);
  g.fillRect(x, y, 3, h);
  if (MX) {
    MX.fillStyle = '#fff';
    MX.fillRect(x, y, w, h);
  }
  const bar = (a, b, c, d) => {
    part(g, frame, 88, a, b, c, d);
    if (MX) {
      MX.fillStyle = '#000';
      MX.fillRect(a, b, c, d);
    }
  };
  for (let i = 1; i < split; i++) bar(x + (w * i) / split - 1.5, y, 3, h);
  bar(x, y + h * 0.3, w, 2.5);
}
function lit(e, x, y, w, h, p) {
  if (rt() > p) return;
  const q = e.createLinearGradient(x, y, x, y + h),
    c = ['255,190,104', '255,212,150', '255,172,86', '226,230,255'][(rt() * 4) | 0],
    a = 0.55 + rt() * 0.45;
  q.addColorStop(0, `rgba(${c},${a})`);
  q.addColorStop(1, `rgba(${c},${a * 0.55})`);
  e.fillStyle = q;
  e.fillRect(x, y, w, h);
  e.fillStyle = 'rgba(0,0,0,.65)';
  e.fillRect(x + w / 2 - 1, y, 2.5, h);
  e.fillRect(x, y + h * 0.3, w, 2);
  if (rt() < 0.6) {
    e.fillStyle = 'rgba(70,30,0,.45)';
    e.fillRect(x, y, w * 0.24, h);
    e.fillRect(x + w * 0.76, y, w * 0.24, h);
  }
}
function normalTex(ctx, k) {
  const W = ctx.canvas.width,
    H = ctx.canvas.height,
    q = new Uint32Array(ctx.getImageData(0, 0, W, H).data.buffer),
    s = new Uint8Array(W * H),
    o = ctx.createImageData(W, H),
    d = new Uint32Array(o.data.buffer),
    // slopes are whole numbers from -255 to 255, so their bytes are worked out once
    len = new Float32Array(255 * 255 * 2 + 1);
  for (let i = 0; i < len.length; i++) len[i] = 127 / Math.sqrt(i * k * k + 1);
  for (let i = 0; i < q.length; i++) s[i] = q[i] & 255;
  for (let y = 0; y < H; y++) {
    const u = ((y + H - 1) % H) * W,
      v = ((y + 1) % H) * W,
      r = y * W;
    for (let x = 0; x < W; x++) {
      const dx = s[r + ((x + W - 1) % W)] - s[r + ((x + 1) % W)],
        dy = s[v + x] - s[u + x],
        l = len[dx * dx + dy * dy];
      d[r + x] = 0xff000000 | ((l + 128) << 16) | ((dy * k * l + 128) << 8) | (dx * k * l + 128);
    }
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.getContext('2d').putImageData(o, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
const FINE = matchMedia('(pointer: coarse)').matches ? 1.5 : 2;
function layer(W, H, fill, k = 1) {
  const c = document.createElement('canvas');
  c.width = W * k;
  c.height = H * k;
  const g = c.getContext('2d', { willReadFrequently: k === 1 });
  g.scale(k, k);
  g.fillStyle = fill;
  g.fillRect(0, 0, W, H);
  return g;
}
/* painted when a wall that wears it is first drawn, not at the start */
function facade(draw, W = 512, H = 512) {
  const blank = (s) => {
      const t = new THREE.CanvasTexture(document.createElement('canvas'));
      t.version = 0;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      if (s) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    },
    m = new THREE.MeshLambertMaterial({
      map: blank(1),
      emissiveMap: blank(1),
      emissive: 0xffffff,
      emissiveIntensity: 0,
      vertexColors: true,
      normalMap: blank(),
      specularMap: blank(),
      combine: THREE.MixOperation,
      reflectivity: 0.8,
    });
  m.onBeforeRender = () => {
    if (m.map.version) return;
    const g = layer(W, H, '#fff', FINE),
      e = layer(W, H, '#000');
    HX = layer(W, H, '#808080');
    MX = layer(W, H, '#000');
    draw(g, e, W, H);
    m.map.image = g.canvas;
    m.emissiveMap.image = e.canvas;
    m.normalMap.image = normalTex(HX, 0.02).image;
    m.specularMap.image = MX.canvas;
    for (const k of ['map', 'emissiveMap', 'normalMap', 'specularMap']) m[k].needsUpdate = true;
    HX = MX = null;
  };
  return dress(m, 'wall');
}
/* old plaster: soft blotches, hairline cracks, patches of repair */
function plaster(g, W, H, wall) {
  g.fillStyle = wall;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const x = rt() * W,
      y = rt() * H,
      r = 20 + rt() * 70,
      q = g.createRadialGradient(x, y, 0, x, y, r),
      c = rt() < 0.5 ? '60,40,20' : '255,250,235';
    q.addColorStop(0, `rgba(${c},.075)`);
    q.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = q;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rt() < 0.5 ? 'rgba(0,0,0,.055)' : 'rgba(255,255,255,.06)';
    g.fillRect(rt() * W, rt() * H, 0.7 + rt() * 1.3, 0.7 + rt() * 1.3);
  }
  g.lineWidth = 0.7;
  g.strokeStyle = 'rgba(50,35,20,.26)';
  for (let i = 0; i < 7; i++) {
    let x = rt() * W,
      y = rt() * H;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 9; k++) g.lineTo((x += (rt() - 0.5) * 14), (y += 3 + rt() * 9));
    g.stroke();
  }
}
const stalin = (wall) => (g, e, W, H) => {
  plaster(g, W, H, wall);
  const T = '#efe7d6',
    bw = W / 4,
    fl = [0, 118, 240, 362, 512],
    soft = (x, y, w, h, a = 0.3) => {
      const q = g.createLinearGradient(0, y, 0, y + h);
      q.addColorStop(0, `rgba(40,25,10,${a})`);
      q.addColorStop(1, 'rgba(40,25,10,0)');
      g.fillStyle = q;
      g.fillRect(x, y, w, h);
    };
  g.fillStyle = 'rgba(70,50,30,.2)';
  g.fillRect(0, 372, W, 140);
  lift(150, 0, 372, W, 140);
  for (let y = 384, r = 0; y < 494; y += 18, r++) {
    part(g, 'rgba(40,25,10,.34)', 70, 0, y, W, 2.5);
    g.fillStyle = 'rgba(255,255,255,.14)';
    g.fillRect(0, y + 2.5, W, 1.2);
    for (let x = (r % 2) * 21; x < W; x += 42) part(g, 'rgba(40,25,10,.26)', 80, x, y, 2, 18);
  }
  part(g, '#857e73', 190, 0, 494, W, 18);
  for (let i = 0; i < 400; i++) {
    g.fillStyle = rt() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.1)';
    g.fillRect(rt() * W, 494 + rt() * 18, 3, 1.5);
  }
  for (let f = 0; f < 4; f++)
    for (let b = 0; b < 4; b++) {
      const w = 56,
        h = f === 3 ? 82 : 74,
        x = b * bw + (bw - w) / 2,
        y = fl[f] + (f === 3 ? 34 : 30);
      soft(x - 14, y + h + 10, w + 28, 26, 0.26);
      part(g, T, 200, x - 11, y - 10, w + 22, h + 18);
      part(g, '#ddd2bd', 170, x - 6, y - 6, w + 12, h + 10);
      if (f === 2)
        for (const [q, c] of [
          [g, T],
          [HX, '#eee'],
        ]) {
          q.fillStyle = c;
          q.beginPath();
          q.moveTo(x - 17, y - 12);
          q.lineTo(x + w / 2, y - 29);
          q.lineTo(x + w + 17, y - 12);
          q.fill();
          if (q === g) {
            q.fillStyle = 'rgba(80,55,30,.3)';
            q.beginPath();
            q.moveTo(x - 4, y - 14);
            q.lineTo(x + w / 2, y - 24);
            q.lineTo(x + w + 4, y - 14);
            q.fill();
          }
        }
      if (f === 1) {
        part(g, T, 235, x - 16, y - 17, w + 32, 7);
        soft(x - 14, y - 10, w + 28, 6, 0.45);
      }
      if (f === 0)
        for (const [q, c] of [
          [g, T],
          [HX, '#d0d0d0'],
        ]) {
          q.fillStyle = c;
          q.beginPath();
          q.arc(x + w / 2, y - 4, w / 2 + 9, Math.PI, 0);
          q.fill();
        }
      if (f === 0) {
        g.fillStyle = 'rgba(80,55,30,.22)';
        g.beginPath();
        g.arc(x + w / 2, y - 4, w / 2 + 2, Math.PI, 0);
        g.fill();
        g.strokeStyle = T;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x + w / 2, y - 6, 9, 0, 7);
        g.stroke();
      }
      if (f === 3) part(g, T, 230, x + w / 2 - 7, y - 24, 14, 20);
      glass(g, x, y, w, h, '#ece4d3', 2);
      lit(e, x, y, w, h, f === 3 ? 0.22 : 0.42);
      part(g, T, 240, x - 15, y + h + 4, w + 30, 7);
      soft(x - 13, y + h + 11, w + 28, 7, 0.5);
      for (const sx of [x - 13, x + w + 9]) {
        g.fillStyle = 'rgba(50,40,28,.1)';
        g.fillRect(sx, y + h + 11, 3.5, 24 + rt() * 34);
      }
    }
  part(g, T, 240, 0, 360, W, 12);
  soft(0, 372, W, 12, 0.5);
  part(g, T, 235, 0, 0, W, 11);
  for (let x = 0; x < W; x += 12.8) part(g, '#e4dac5', 215, x, 11, 6.4, 8);
  soft(0, 18, W, 20, 0.5);
  for (let b = 0; b < 4; b += 2) {
    part(g, T, 190, b * bw - 7, 20, 14, 340);
    part(g, '#e2d7c1', 160, b * bw - 2, 40, 4, 300);
    part(g, '#f5eee0', 235, b * bw - 10, 20, 20, 14);
  }
};
const panel5 = (wall, bal) => (g, e, W, H) => {
  plaster(g, W, H, wall);
  const fh = H / 5,
    bw = W / 4;
  for (let i = 0; i < 9000; i++) {
    const v = 100 + rt() * 60;
    if (HX) {
      HX.fillStyle = `rgb(${v},${v},${v})`;
      HX.fillRect(rt() * W, rt() * H, 2, 2);
    }
  }
  for (let f = 0; f < 5; f++)
    for (let b = 0; b < 4; b++) {
      const x = b * bw,
        y = f * fh;
      g.fillStyle = `rgba(${rt() < 0.5 ? '0,0,0' : '255,255,255'},${rt() * 0.07})`;
      g.fillRect(x, y, bw, fh);
      part(g, 'rgba(45,38,30,.5)', 40, x, y, bw, 2.5);
      part(g, 'rgba(45,38,30,.5)', 40, x, y, 2.5, fh);
      if (rt() < 0.4) {
        g.fillStyle = 'rgba(210,205,195,.35)';
        g.fillRect(x - 2, y, 6, fh);
      }
      if (b % 2 && f < 4) {
        part(g, '#3f3c38', 40, x + 10, y + 12, bw - 20, fh - 14);
        glass(g, x + 24, y + 20, 34, fh - 34, '#ddd', 1);
        glass(g, x + 66, y + 24, 36, 40, '#ddd', 2);
        lit(e, x + 24, y + 20, 34, 46, 0.4);
        if (rt() < 0.5) glass(g, x + 13, y + 15, bw - 26, 44, ['#e8e6e0', '#d8d2c4', '#8a6a4c'][(rt() * 3) | 0], 4);
        else {
          g.fillStyle = 'rgba(0,0,0,.35)';
          g.fillRect(x + 10, y + 12, bw - 20, 12);
          if (rt() < 0.5)
            for (let i = 0; i < 5; i++) {
              g.fillStyle = ['#c8483a', '#e8e2d4', '#4f7ea0', '#d9a93c'][(rt() * 4) | 0];
              g.fillRect(x + 20 + i * 17, y + 34, 11, 18);
            }
        }
        part(g, bal[(rt() * bal.length) | 0], 220, x + 8, y + 60, bw - 16, 40);
        g.fillStyle = 'rgba(0,0,0,.16)';
        for (let i = 12; i < bw - 12; i += 7) {
          g.fillRect(x + i, y + 62, 1.6, 36);
          lift(180, x + i, y + 62, 2, 36);
        }
        g.fillStyle = 'rgba(70,45,20,.16)';
        g.fillRect(x + 20 + rt() * 70, y + 62, 9, 38);
      } else {
        glass(g, x + 34, y + 24, 60, 50, rt() < 0.5 ? '#f0eee8' : '#cfc8b8', 3);
        lit(e, x + 34, y + 24, 60, 50, 0.42);
        part(g, '#a39b8c', 210, x + 30, y + 77, 68, 4);
        g.fillStyle = 'rgba(0,0,0,.2)';
        g.fillRect(x + 32, y + 81, 66, 4);
      }
    }
};
/* Almaty's 1970s concrete sun-screens */
const sunscreen = (g, e, W, H) => {
  plaster(g, W, H, '#d3c7b0');
  const fh = H / 4,
    bw = W / 4;
  for (let f = 0; f < 4; f++)
    for (let b = 0; b < 4; b++) {
      const x = b * bw,
        y = f * fh;
      if (b % 2) {
        part(g, '#443d35', 20, x + 6, y + 8, bw - 12, fh - 12);
        lit(e, x + 6, y + 14, bw - 12, 74, 0.4);
        for (const [q, c, lw, o] of [
          [g, 'rgba(0,0,0,.45)', 6, 2.5],
          [g, '#e6dbc6', 6, 0],
          [HX, '#f0f0f0', 6, 0],
          [e, '#000', 6, 0],
        ]) {
          q.strokeStyle = c;
          q.lineWidth = lw;
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
              const cx = x + 20 + i * 29 + o,
                cy = y + 23 + j * 28 + o;
              q.beginPath();
              q.moveTo(cx, cy - 13);
              q.lineTo(cx + 13, cy);
              q.lineTo(cx, cy + 13);
              q.lineTo(cx - 13, cy);
              q.closePath();
              q.stroke();
            }
        }
      } else {
        glass(g, x + 24, y + 28, 80, 62, '#ebe4d6', 3);
        lit(e, x + 24, y + 28, 80, 62, 0.45);
        part(g, '#9f927a', 215, x + 14, y + 98, 100, 12);
        g.fillStyle = 'rgba(40,28,12,.3)';
        g.fillRect(x + 14, y + 110, 100, 5);
      }
      part(g, 'rgba(60,45,25,.42)', 50, x, y, bw, 3.5);
      part(g, 'rgba(60,45,25,.42)', 50, x, y, 3.5, fh);
    }
};
const tower = (wall, gl) => (g, e, W, H) => {
  plaster(g, W, H, wall);
  const fh = H / 4,
    bw = W / 4;
  for (let y = 0; y < H; y += 32) part(g, 'rgba(40,30,20,.18)', 95, 0, y, W, 1.5);
  for (let x = 0; x < W; x += 64) part(g, 'rgba(40,30,20,.14)', 95, x, 0, 1.5, H);
  for (let f = 0; f < 4; f++)
    for (let b = 0; b < 4; b++) {
      const wide = b % 2,
        x = b * bw + (wide ? 10 : 22),
        y = f * fh + 16,
        w = wide ? bw - 20 : bw - 44,
        h = fh - 32;
      glass(g, x, y, w, h, '#5c6266', wide ? 3 : 2);
      lit(e, x, y, w, h, 0.4);
      g.fillStyle = gl[0];
      g.globalAlpha = 0.16;
      g.fillRect(x, y, w, h);
      g.globalAlpha = 1;
      if (wide) {
        part(g, 'rgba(205,224,228,.42)', 200, x - 5, y + h * 0.55, w + 10, h * 0.5);
        part(g, '#e8e8e6', 235, x - 5, y + h * 0.55, w + 10, 4);
        g.fillStyle = 'rgba(30,20,10,.3)';
        g.fillRect(x - 5, y + h * 1.05, w + 10, 6);
      }
    }
};
const monumental = (g, e, W, H) => {
  plaster(g, W, H, '#d8cab0');
  for (let y = 0, r = 0; y < H; y += 26, r++) {
    part(g, 'rgba(90,65,40,.24)', 90, 0, y, W, 1.5);
    for (let x = (r % 2) * 32; x < W; x += 64) part(g, 'rgba(90,65,40,.18)', 95, x, y, 1.5, 26);
  }
  const fh = H / 5,
    bw = W / 4;
  for (let b = 0; b < 4; b++) {
    const x = b * bw + 34,
      w = 60;
    part(g, '#bfae8d', 80, x - 8, 26, w + 16, fh * 4 - 38);
    const q = g.createLinearGradient(x - 8, 0, x + 6, 0);
    q.addColorStop(0, 'rgba(50,30,10,.4)');
    q.addColorStop(1, 'rgba(50,30,10,0)');
    g.fillStyle = q;
    g.fillRect(x - 8, 26, 14, fh * 4 - 38);
    for (let f = 0; f < 5; f++) {
      const y = f * fh + 30,
        h = 62;
      glass(g, x, y, w, h, '#efe6d2', 3);
      lit(e, x, y, w, h, 0.4);
      if (f < 3) {
        part(g, '#b39e77', 120, x, y + h + 6, w, 26);
        for (const [s, c] of [
          [g, 'rgba(84,56,22,.6)'],
          [HX, '#ddd'],
        ]) {
          s.strokeStyle = c;
          s.lineWidth = 2;
          s.strokeRect(x + 5, y + h + 10, w - 10, 18);
          s.beginPath();
          s.moveTo(x + w / 2, y + h + 10);
          s.lineTo(x + w - 14, y + h + 19);
          s.lineTo(x + w / 2, y + h + 28);
          s.lineTo(x + 14, y + h + 19);
          s.closePath();
          s.stroke();
        }
      }
    }
    part(g, '#e9dec5', 215, b * bw - 9, 14, 18, fh * 4 - 14);
    part(g, '#d8cbb0', 180, b * bw - 3, 30, 6, fh * 4 - 46);
    part(g, '#f2ead6', 240, b * bw - 13, 14, 26, 12);
    g.fillStyle = 'rgba(70,45,20,.25)';
    g.fillRect(b * bw + 9, 26, 5, fh * 4 - 28);
  }
  part(g, '#e9dec5', 235, 0, 0, W, 14);
  part(g, '#e9dec5', 235, 0, fh * 4 - 4, W, 12);
  g.fillStyle = 'rgba(60,40,18,.3)';
  g.fillRect(0, fh * 4 + 8, W, 7);
  part(g, '#8b7a63', 200, 0, H - 22, W, 22);
};
/* shared weathering: big soft stains, rain streaks, dirt near the ground, cracks and repairs in asphalt, snow */
const U = {
  uSnow: { value: 0 },
  uN: { value: null },
  uT: { value: 0 },
  uWet: { value: 0 },
  uGlow: { value: new THREE.Color(0) },
};
function softNoise() {
  const S = 256,
    f = new Float32Array(S * S);
  for (let o = 0; o < 6; o++) {
    const k = 4 << o,
      a = 0.55 ** o,
      r = Array.from({ length: k * k }, rt);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const u = (x / S) * k,
          v = (y / S) * k,
          i = u | 0,
          j = v | 0,
          s = (u - i) ** 2 * (3 - 2 * (u - i)),
          t = (v - j) ** 2 * (3 - 2 * (v - j)),
          q = (a, b) => r[(b % k) * k + (a % k)];
        f[y * S + x] += a * lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t);
      }
  }
  return canvasTex(
    S,
    S,
    (g) => {
      const im = g.createImageData(S, S);
      for (let i = 0; i < S * S; i++) {
        const v = clamp((f[i] / 2.15 - 0.5) * 1.7 + 0.5, 0, 1) * 255;
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
        im.data[i * 4 + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    },
    true,
    false,
  );
}
const DRESS = {
  wall: 'float s1=texture2D(uN,vec2((vW.x+vW.z)*.013,vW.y*.021)).r,s2=texture2D(uN,vec2((vW.x+vW.z)*.19,vW.y*.011)).r;c*=.86+.28*s1;c*=mix(1.,.8+.3*s2,smoothstep(.35,.7,s1));c*=mix(1.,.6+.35*s2,smoothstep(2.4+s1*1.6,0.,vW.y));',
  plain: 'float s1=texture2D(uN,vec2((vW.x+vW.z)*.05,vW.y*.04+vW.z*.03)).r;c*=.89+.22*s1;',
  ground: 'float s1=texture2D(uN,vW.xz*.017).r,s2=texture2D(uN,vW.xz*.11).r;c*=.76+.3*s1+.18*s2;',
  yard: 'float s1=texture2D(uN,vW.xz*.017).r,s2=texture2D(uN,vW.xz*.11).r;c*=.76+.3*s1+.18*s2;c*=mix(vec3(1.),vec3(.68,.63,.57),uDead);', // damp earth without leaves over it
  grass:
    'float s1=texture2D(uN,vW.xz*.03).r,s2=texture2D(uN,vW.xz*.21).r;c*=.7+.6*s2;c=mix(c,c*vec3(1.32,1.12,.62),smoothstep(.5,.8,s1)*.75);',
  mark: 'float s1=texture2D(uN,vW.xz*.021).r,s2=texture2D(uN,vW.xz*.37).r;c=mix(c*(.72+.4*s2),vec3(.11),smoothstep(.5,.68,s2)*(.35+.6*s1));',
  asph: 'float s1=texture2D(uN,vW.xz*.021).r,s2=texture2D(uN,vW.xz*.0063+.37).r,s3=texture2D(uN,vW.xz*.16).r;c*=.7+.36*s1+.2*s3;float k=1.-smoothstep(0.,.016,abs(s1-.47));c*=1.-.42*k*smoothstep(.42,.62,s2);float p=smoothstep(.655,.665,texture2D(uN,floor(vW.xz*vec2(.9,.9))/.9*.013+.11).r);c*=1.-.24*p;',
};
/* street light on what stands beside the road: strongest low on the walls, on lawns only when snow throws it back; snow keeps
   the glow low so that the pools under the lamps stand out */
const GLOW = {
  grass: '.15*uSnow',
  wall: 'exp(-max(vW.y,0.)*.16)',
  asph: '(.55-.35*uSnow)',
  ground: '(.4-.25*uSnow)',
  yard: '(.4-.25*uSnow)',
};
/* `swept`: surfaces higher than that above the ground stay free of snow */
function dress(m, kind, snow = 0, swept = 0) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSnow: U.uSnow, uN: U.uN, uWet: U.uWet, uGlow: U.uGlow, uDead: HILL.uDead });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float gy;varying vec3 vW;varying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vW.y-=gy;vUp=normal.y;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        (kind === 'yard' ? 'uniform float uDead;\n' : '') +
          '#include <common>\nvarying vec3 vW;varying float vUp;uniform float uSnow,uWet;uniform vec3 uGlow;uniform sampler2D uN;',
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;${DRESS[kind]}c=mix(c,vec3(.86,.89,.95),smoothstep(.35,.75,vUp)*uSnow*${snow.toFixed(2)}${swept ? `*step(vW.y,${swept.toFixed(3)})` : ''});c*=1.-uWet*.42*smoothstep(.35,.75,vUp);diffuseColor.rgb=c;}`,
      );
    if (GLOW[kind])
      s.fragmentShader = s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uGlow*${GLOW[kind]};`,
      );
    if (m.specularMap)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <envmap_fragment>',
        'specularStrength*=.3+.7*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);\n#include <envmap_fragment>',
      );
  };
  if (kind === 'grass') {
    // lawns of the map turn into the dry grass and woods of the hill
    const f = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      f(s, r);
      Object.assign(s.uniforms, HILL);
      s.vertexShader = s.vertexShader
        .replace('attribute float gy;', 'attribute float gy;varying float vG;')
        .replace('vW.y-=gy;', 'vG=gy;vW.y-=gy;');
      s.fragmentShader = s.fragmentShader
        .replace('varying vec3 vW;', 'varying vec3 vW;varying float vG;')
        .replace('uniform sampler2D uN;', 'uniform sampler2D uN;\n' + HILL_GLSL)
        .replace(
          DRESS.grass,
          DRESS.grass + 'c=lawn(c);c=mix(c,hillTone(vW.xz,1.)*(.55+3.2*c.g),hillAt(vec3(vW.x,vG,vW.z)));',
        );
    };
  }
  m.customProgramCacheKey = () => kind + snow + swept + !!m.specularMap;
  return m;
}
const SHOPS = [
  'НАН · ХЛЕБ',
  'ДӘРІХАНА · АПТЕКА',
  'КІТАП · КНИГИ',
  'ГҮЛДЕР · ЦВЕТЫ',
  'КАФЕ',
  'СҮТ · МОЛОКО',
  'ШАШТАРАЗ · САЛОН',
  'АЗЫҚ-ТҮЛІК',
  'АЛМА · ЯБЛОКИ',
  'САҒАТ · ЧАСЫ',
  'АСХАНА · СТОЛОВАЯ',
  'ПОШТА · ПОЧТА',
  'КИНО',
  'МУЗЫКА',
  'ФОТО',
  'ТІГІН · АТЕЛЬЕ',
];
const SHOPC = ['#8c2f22', '#1f6b4c', '#22456e', '#87335f', '#6c4a1f', '#2a6f8c', '#5a3b78', '#9a4a14'];

/* a ground texture with matching relief */
function surface(S, draw, k, kind, snow, extra) {
  const g = layer(S, S, '#888', 1);
  HX = layer(S, S, '#808080');
  draw(g, S);
  const t = new THREE.CanvasTexture(g.canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: t, normalMap: normalTex(HX, k), ...extra });
  HX = null;
  return dress(m, kind, snow);
}
const grit = (g, S, n, a, b, r = 1.6, hv = 60) => {
  for (let i = 0; i < n; i++) {
    const x = rt() * S,
      y = rt() * S,
      w = 0.6 + rt() * r,
      up = rt() < 0.5;
    g.fillStyle = up ? b : a;
    g.fillRect(x, y, w, w);
    lift(up ? 128 + rt() * hv : 128 - rt() * hv, x, y, w + 0.6, w + 0.6);
  }
};
/* the wings of the former Government House: sand-coloured blocks, dark wooden windows between slim ribs,
   a granite foot with balustrades (reference/kbtu/p1180218.jpg) */
const government = (g, e, W, H) => {
  plaster(g, W, H, '#dcc3a0');
  const m = H / 21,
    bw = W / 4;
  for (let y = 0, r = 0; y < H; y += 0.62 * m, r++) {
    part(g, 'rgba(110,80,50,.2)', 100, 0, y, W, 1.2);
    for (let x = (r % 2) * 32; x < W; x += 64) part(g, 'rgba(110,80,50,.14)', 104, x, y, 1.2, 0.62 * m);
  }
  part(g, '#7a4a42', 175, 0, H - 2.1 * m, W, 2.1 * m);
  part(g, '#c4ae8c', 200, 0, H - 2.4 * m, W, 0.35 * m);
  part(g, '#c9b390', 170, 0, 2.1 * m, W, 0.3 * m);
  for (let b = 0; b < 4; b++) {
    const x = (b + 0.5) * bw,
      w = 1.5 * (bw / 3.9);
    for (const [y, h] of [
      [2.75, 2.3],
      [7, 2.3],
      [11.2, 2.3],
      [15.3, 2.2],
    ]) {
      part(g, '#cbb48f', 165, x - w / 2 - 7, y * m - 5, w + 14, h * m + 12);
      glass(g, x - w / 2, y * m, w, h * m, '#5a3a28', 2);
      lit(e, x - w / 2, y * m, w, h * m, 0.35);
      part(g, '#c4ae8c', 205, x - w / 2 - 9, (y + h) * m + 2, w + 18, 0.2 * m);
    }
    for (let k = -3; k <= 3; k++) part(g, '#c9b795', 200, x + k * 11 - 3, H - 3.35 * m, 6, 0.85 * m);
    part(g, '#d4bd98', 190, b * bw - 6, 2.4 * m, 12, H - 4.8 * m);
    part(g, '#bfa883', 225, b * bw - 11, 2.4 * m, 22, 0.75 * m);
  }
};
function makeMaterials(extra = {}) {
  U.uN.value = softNoise();
  const L = (o) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
  const decal = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };
  const M = {
    plain: dress(L({}), 'plain', 1),
    // tram track: the paving whitens like the asphalt beside it, trams keep the rails and grooves clear
    track: dress(L({}), 'plain', 0.32, 0.016),
    asph: surface(
      512,
      (g, S) => {
        g.fillStyle = '#626263';
        g.fillRect(0, 0, S, S);
        grit(g, S, 17000, 'rgba(20,20,24,.32)', 'rgba(215,210,200,.22)', 2.2, 90);
      },
      0.012,
      'asph',
      0.32,
    ),
    pave: surface(
      512,
      (g, S) => {
        g.fillStyle = '#7d756a';
        g.fillRect(0, 0, S, S);
        lift(60, 0, 0, S, S);
        for (let r = 0; r < 16; r++)
          for (let c = -1; c < 8; c++) {
            const x = c * 64 + (r % 2) * 32,
              y = r * 32,
              v = rt(),
              k = r % 8 === 0 ? ['#a58f7c', '#9f8874'] : ['#b9b0a3', '#aea598', '#c2b9ac', '#b3a999', '#bcb1a0'];
            part(g, k[(v * k.length) | 0], 150 + rt() * 26, x + 1.2, y + 1.2, 61.6, 29.6);
            g.fillStyle = 'rgba(255,255,255,.1)';
            g.fillRect(x + 1.2, y + 1.2, 61.6, 1.4);
          }
        grit(g, S, 9000, 'rgba(30,20,10,.12)', 'rgba(255,255,255,.12)', 1.6, 20);
      },
      0.016,
      'ground',
      0.88,
    ),
    grass: surface(
      512,
      (g, S) => {
        g.fillStyle = '#66793f';
        g.fillRect(0, 0, S, S);
        for (let i = 0; i < 10000; i++) {
          const x = rt() * S,
            y = rt() * S,
            a = rt() * 6.3,
            l = 3 + rt() * 7;
          g.strokeStyle = ['#7f9a4c', '#8ea858', '#55692f', '#475a28', '#a3a862'][(rt() * 5) | 0];
          g.globalAlpha = 0.6;
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          g.stroke();
        }
        g.globalAlpha = 1;
        grit(g, S, 9000, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 3, 100);
      },
      0.012,
      'grass',
      1,
    ),
    yard: surface(
      512,
      (g, S) => {
        g.fillStyle = '#918a7c';
        g.fillRect(0, 0, S, S);
        grit(g, S, 13000, 'rgba(30,25,15,.2)', 'rgba(255,250,235,.16)', 2.4, 70);
      },
      0.01,
      'yard',
      1,
    ),
    conc: surface(
      256,
      (g, S) => {
        g.fillStyle = '#aaa599';
        g.fillRect(0, 0, S, S);
        grit(g, S, 7000, 'rgba(0,0,0,.13)', 'rgba(255,255,255,.13)', 2, 40);
      },
      0.01,
      'ground',
      1,
    ),
    roof: surface(
      256,
      (g, S) => {
        g.fillStyle = '#e8e8e8';
        g.fillRect(0, 0, S, S);
        for (let x = 0; x < S; x += 32) {
          part(g, '#fff', 235, x, 0, 5, S);
          g.fillStyle = 'rgba(0,0,0,.35)';
          g.fillRect(x + 5, 0, 3, S);
        }
        for (let i = 0; i < 90; i++) {
          g.fillStyle = `rgba(${rt() < 0.6 ? '120,60,25' : '20,20,20'},${rt() * 0.16})`;
          g.fillRect(rt() * S, rt() * S, 4 + rt() * 26, 14 + rt() * 70);
        }
      },
      0.02,
      'plain',
      1,
    ),
    ao: new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      ...decal,
      map: canvasTex(
        4,
        64,
        (g, w, h) => {
          g.clearRect(0, 0, w, h);
          const q = g.createLinearGradient(0, h, 0, 0);
          q.addColorStop(0, 'rgba(12,10,8,.62)');
          q.addColorStop(0.35, 'rgba(12,10,8,.24)');
          q.addColorStop(1, 'rgba(12,10,8,0)');
          g.fillStyle = q;
          g.fillRect(0, 0, w, h);
        },
        false,
      ),
    }),
    man: L({
      alphaTest: 0.5,
      ...decal,
      map: canvasTex(
        128,
        128,
        (g, w) => {
          g.clearRect(0, 0, w, w);
          g.fillStyle = '#3b3a39';
          g.beginPath();
          g.arc(64, 64, 62, 0, 7);
          g.fill();
          g.strokeStyle = '#6f6c68';
          g.lineWidth = 5;
          g.beginPath();
          g.arc(64, 64, 52, 0, 7);
          g.stroke();
          g.lineWidth = 4;
          for (let i = -4; i < 5; i++) {
            const h = Math.sqrt(44 * 44 - (i * 10) ** 2);
            g.beginPath();
            g.moveTo(64 + i * 10, 64 - h);
            g.lineTo(64 + i * 10, 64 + h);
            g.stroke();
          }
        },
        false,
      ),
    }),
    tint: new THREE.MeshPhongMaterial({
      vertexColors: true,
      color: 0x4fa3a4,
      specular: 0xffffff,
      shininess: 90,
      combine: THREE.MixOperation,
      reflectivity: 0.3,
    }),
    gold: new THREE.MeshPhongMaterial({
      vertexColors: true,
      color: 0xf2c25e,
      specular: 0xffe0a0,
      shininess: 60,
      emissive: 0x2a1a00,
      combine: THREE.MixOperation,
      reflectivity: 0.28,
    }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xcfd2cc, vertexColors: true }),
    dash: L({
      alphaTest: 0.5,
      ...decal,
      map: canvasTex(32, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#dcd9cf';
        g.fillRect(0, 0, w, h * 0.5);
        for (let i = 0; i < 60; i++) {
          g.fillStyle = 'rgba(110,108,104,.6)';
          g.fillRect(rt() * w, rt() * h * 0.5, 3, 4);
        }
      }),
    }),
    zebra: L({
      alphaTest: 0.5,
      ...decal,
      map: canvasTex(64, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#dedbd1';
        g.fillRect(0, 0, w * 0.5, h);
        for (let i = 0; i < 260; i++) {
          g.fillStyle = `rgba(105,103,100,${0.2 + rt() * 0.5})`;
          g.fillRect(rt() * w * 0.5, rt() * h, 1 + rt() * 4, 2 + rt() * 7);
        }
      }),
    }),
    water: (() => {
      HX = layer(256, 256, '#808080');
      for (let i = 0; i < 900; i++) {
        const v = rt() < 0.5 ? 200 : 60,
          x = rt() * 256,
          y = rt() * 256,
          w = 2 + rt() * 9,
          h = 8 + rt() * 26;
        HX.fillStyle = `rgba(${v},${v},${v},.22)`;
        for (const a of [0, -256])
          for (const b of [0, -256]) {
            HX.beginPath();
            HX.ellipse(x + a + w, y + b + h, w, h, 0, 0, 7);
            HX.fill();
          }
      }
      const n = normalTex(HX, 0.016);
      HX = null;
      return new THREE.MeshPhongMaterial({
        color: 0x8fa09c,
        specular: 0x59636a,
        shininess: 70,
        vertexColors: true,
        combine: THREE.MixOperation,
        reflectivity: 0.42,
        normalMap: n,
        map: canvasTex(256, 256, (g, w, h) => {
          g.fillStyle = '#75898a';
          g.fillRect(0, 0, w, h);
          for (let i = 0; i < 420; i++) {
            g.fillStyle = `rgba(${rt() < 0.45 ? '206,222,220' : '40,60,60'},${0.03 + rt() * 0.12})`;
            const x = rt() * w,
              y = rt() * h,
              l = 10 + rt() * 50;
            g.fillRect(x, y, 1 + rt() * 2.4, l);
            g.fillRect(x, y - h, 1.5, l);
          }
        }),
      });
    })(),
    foam: new THREE.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    lm: facade(monumental),
    gh: facade(government),
    ss: facade(sunscreen),
    st0: facade(stalin('#dcb068')),
    st1: facade(stalin('#cf9480')),
    st2: facade(stalin('#a3b08c')),
    st3: facade(stalin('#dfcba4')),
    st4: facade(stalin('#98a9b2')),
    st5: facade(stalin('#ecbc48')),
    hotel: L({}),
    strip: new THREE.MeshBasicMaterial({ color: 0xcdb98e, fog: true }),
    kh0: facade(panel5('#c2b8a5', ['#6f94a6', '#b98455', '#cfc7b6', '#8c9a80'])),
    kh1: facade(panel5('#ad856c', ['#d8cfbc', '#c8bba2', '#7f8f97'])),
    md0: facade(tower('#ddd7cb', ['#a8c8d6'])),
    md1: facade(tower('#9c6448', ['#b6ced6'])),
    shop: facade(
      (g, e, W, H) => {
        SHOPS.forEach((s, i) => {
          const x = (i % 2) * 512,
            y = (i >> 1) * 64;
          for (const q of [g, e]) {
            q.fillStyle = q === g ? SHOPC[i % 8] : '#000';
            q.fillRect(x, y, 512, 64);
            if (q === g) {
              q.fillStyle = 'rgba(255,255,255,.12)';
              q.fillRect(x, y, 512, 5);
              q.fillStyle = 'rgba(0,0,0,.3)';
              q.fillRect(x, y + 58, 512, 6);
            }
            q.fillStyle = q === g ? '#fff4dc' : '#ffd890';
            q.font = '700 38px "Golos Text",Arial,sans-serif';
            q.textAlign = 'center';
            q.textBaseline = 'middle';
            q.fillText(s, x + 256, y + 34, 480);
          }
          HX.fillStyle = '#fff';
          HX.font = '700 38px "Golos Text",Arial,sans-serif';
          HX.textAlign = 'center';
          HX.textBaseline = 'middle';
          HX.fillText(s, x + 256, y + 34, 480);
        });
      },
      1024,
      512,
    ),
    plates: L({
      side: THREE.DoubleSide,
      map: canvasTex(1024, 1024, (g, W, H) => {
        [...NS, ...EW].forEach((s, i) => {
          const x = (i % 2) * 512,
            y = (i >> 1) * 72;
          g.fillStyle = '#184a8c';
          g.fillRect(x, y, 512, 72);
          g.strokeStyle = '#fff';
          g.lineWidth = 3;
          g.strokeRect(x + 5, y + 5, 502, 62);
          g.fillStyle = '#fff';
          g.textAlign = 'center';
          g.font = '700 32px "Golos Text",Arial,sans-serif';
          g.fillText(s.kz || s.en, x + 256, y + 36, 480);
          g.font = '500 20px "Golos Text",Arial,sans-serif';
          g.fillText(s.ru || '', x + 256, y + 59, 480);
        });
      }),
    }),
  };
  M.dash.userData.noCast =
    M.track.userData.noCast =
    M.zebra.userData.noCast =
    M.water.userData.noCast =
    M.foam.userData.noCast =
    M.asph.userData.noCast =
    M.pave.userData.noCast =
    M.grass.userData.noCast =
    M.yard.userData.noCast =
      true;
  M.ao.userData.noCast = M.man.userData.noCast = true;
  for (const k in extra) M[k] = facade(extra[k]);
  M.facades = [
    'lm',
    'gh',
    'ss',
    'st0',
    'st1',
    'st2',
    'st3',
    'st4',
    'st5',
    'kh0',
    'kh1',
    'md0',
    'md1',
    'shop',
    ...Object.keys(extra),
  ].map((k) => M[k]);
  return M;
}

/* ---------- collision: axis-aligned boxes in a grid ---------- */
const HASH = new Map(),
  HC = 20;
function solid(x0, z0, x1, z1) {
  const b = [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)];
  for (let i = Math.floor(b[0] / HC); i <= Math.floor(b[2] / HC); i++)
    for (let j = Math.floor(b[1] / HC); j <= Math.floor(b[3] / HC); j++) {
      const k = i * 4096 + j;
      (HASH.get(k) || HASH.set(k, []).get(k)).push(b);
    }
}
function pushOut(p, r) {
  let hit = false;
  const a = Math.floor(p.x / HC),
    c = Math.floor(p.z / HC);
  for (let i = a - 1; i <= a + 1; i++)
    for (let j = c - 1; j <= c + 1; j++)
      for (const b of HASH.get(i * 4096 + j) || []) {
        const qx = clamp(p.x, b[0], b[2]),
          qz = clamp(p.z, b[1], b[3]);
        let dx = p.x - qx,
          dz = p.z - qz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        hit = true;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          p.x = qx + (dx / d) * r;
          p.z = qz + (dz / d) * r;
        } else {
          const e = [p.x - b[0], b[2] - p.x, p.z - b[1], b[3] - p.z],
            m = Math.min(...e);
          if (m === e[0]) p.x = b[0] - r;
          else if (m === e[1]) p.x = b[2] + r;
          else if (m === e[2]) p.z = b[1] - r;
          else p.z = b[3] + r;
        }
      }
  return hit;
}
const onBridge = (x, z) => EW.some((s) => Math.abs(z - s.p) < s.hw && x > s.a && x < s.b);
function onRoad(x, z) {
  for (const s of NS) if (!s.river && Math.abs(x - s.p) < s.hw && z > s.a && z < s.b) return s;
  for (const s of EW) {
    const d = Math.abs(z - s.p);
    if (d < s.hw && (!s.blvd || d > 8) && x > s.a && x < s.b) return s;
  }
  return null;
}
/* ---------- the city ---------- */
const details = { win: [], ped: [], ac: [], dish: [], bin: [] },
  blocks = [],
  trees = [[], [], []],
  lamps = [],
  benches = [],
  intersections = [],
  smoke = [];
function buildCity(world, M) {
  _seed = SEED0; // keeps the same city, whatever the textures use
  const B = new Batch(),
    Y = 0.14;
  const tree = (x, z, k = 0, s = 1) => trees[k].push([x, z, s * rr(0.85, 1.2), rnd() * 6.28]);
  const wall = (mat, x0, z0, x1, z1, y, h, n, bay = 3.4, tileH = h, color = '#fff') => {
    const len = Math.hypot(x1 - x0, z1 - z0),
      u = Math.max(1, Math.round(len / bay)) / 4;
    B.quad(mat, [x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0], n, color, [
      0,
      0,
      u,
      0,
      u,
      h / tileH,
      0,
      h / tileH,
    ]);
  };
  const walls = (mat, x0, z0, x1, z1, y, h, bay, tileH, color) => {
    wall(mat, x0, z1, x1, z1, y, h, [0, 0, 1], bay, tileH, color);
    wall(mat, x1, z0, x0, z0, y, h, [0, 0, -1], bay, tileH, color);
    wall(mat, x1, z1, x1, z0, y, h, [1, 0, 0], bay, tileH, color);
    wall(mat, x0, z0, x0, z1, y, h, [-1, 0, 0], bay, tileH, color);
  };
  /* standing-seam metal roof: seams run down the slope */
  const slope = (a, b, c, d, n, color) => {
    const along = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? 0 : 2,
      u = (p) => p[along] / 4.2,
      v = (p) => p[1] / 4;
    B.quad('roof', a, b, c, d, n, color, [u(a), v(a), u(b), v(b), u(c), v(c), u(d), v(d)]);
  };
  const hip = (x0, z0, x1, z1, y, h, color) => {
    const w = x1 - x0,
      d = z1 - z0,
      k = Math.min(w, d) / 2,
      long = w > d;
    const a = long ? [x0 + k, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z0 + k],
      b = long ? [x1 - k, y + h, (z0 + z1) / 2] : [(x0 + x1) / 2, y + h, z1 - k];
    if (long) {
      slope([x0, y, z1], [x1, y, z1], b, a, [0, 1, 1], color);
      slope([x0, y, z0], [x1, y, z0], b, a, [0, 1, -1], color);
      slope([x0, y, z0], [x0, y, z1], a, a, [-1, 1, 0], color);
      slope([x1, y, z0], [x1, y, z1], b, b, [1, 1, 0], color);
    } else {
      slope([x1, y, z0], [x1, y, z1], b, a, [1, 1, 0], color);
      slope([x0, y, z0], [x0, y, z1], b, a, [-1, 1, 0], color);
      slope([x0, y, z0], [x1, y, z0], a, a, [0, 1, -1], color);
      slope([x0, y, z1], [x1, y, z1], b, b, [0, 1, 1], color);
    }
  };
  /* soft contact shadow where a wall meets the ground */
  const shade = (x0, z0, x1, z1) => {
    const y = Y + 0.03,
      d = 1.7,
      uv = [0, 0, 1, 0, 1, 1, 0, 1],
      q = (a, b, c, e) =>
        B.quad('ao', [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [e[0], y, e[1]], [0, 1, 0], '#fff', uv);
    q([x0, z1], [x1, z1], [x1 + d, z1 + d], [x0 - d, z1 + d]);
    q([x0, z0], [x1, z0], [x1 + d, z0 - d], [x0 - d, z0 - d]);
    q([x1, z0], [x1, z1], [x1 + d, z1 + d], [x1 + d, z0 - d]);
    q([x0, z0], [x0, z1], [x0 - d, z1 + d], [x0 - d, z0 - d]);
  };
  /* st = Stalin-era, kh = 1960s panel, ss = 1970s with sun-screens, md = new tower */
  function building(style, x0, z0, x1, z1, front = 's', shops = false) {
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0;
    solid(x0, z0, x1, z1);
    shade(x0, z0, x1, z1);
    const faces = [
      [x0, z1, x1, z1, 0, 's'],
      [x1, z0, x0, z0, Math.PI, 'n'],
      [x1, z1, x1, z0, Math.PI / 2, 'e'],
      [x0, z0, x0, z1, -Math.PI / 2, 'w'],
    ];
    const along = (f, bay, fn) => {
      const len = Math.hypot(f[2] - f[0], f[3] - f[1]),
        n = Math.max(1, Math.round(len / bay));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        fn(f[0] + (f[2] - f[0]) * t, f[1] + (f[3] - f[1]) * t, i, n);
      }
    };
    if (style !== 'md')
      for (const [px, pz] of [
        [x0, z1],
        [x1, z0],
      ]) {
        const s = px === x0 ? -1 : 1;
        B.cyl(
          'plain',
          px + s * 0.13,
          0.2,
          pz - s * 0.5 * (pz === z1 ? 1 : 1) + (pz === z1 ? -0.1 : 0.1),
          0.07,
          style === 'ss' ? 26 : 14.4,
          '#8f938f',
          5,
        );
      }
    if (style === 'st') {
      for (const f of faces)
        if (f[5] === front)
          along(f, 3.5, (x, z) => {
            details.win.push([x, z, 1, f[4], 12.18], [x, z, 1, f[4], 8.63]);
            details.ped.push([x, z, 1, f[4], 4.96]);
          });
    }
    if (style === 'kh' || style === 'ss' || style === 'st')
      for (const f of faces) {
        const fl = style === 'ss' ? 9 : style === 'kh' ? 5 : 3,
          fh = style === 'ss' ? 3 : style === 'kh' ? 2.96 : 3.6;
        along(f, 3.4, (x, z, i, n) => {
          for (let k = 1; k < fl; k++) {
            const q = rx();
            if (q < (style === 'st' ? 0.035 : 0.1))
              details.ac.push([
                x + (((f[2] - f[0]) / n) * 0.36) / 1,
                z + ((f[3] - f[1]) / n) * 0.36,
                1,
                f[4],
                k * fh + 0.35,
              ]);
            else if (q > 0.982) details.dish.push([x, z, 1, f[4], k * fh + 0.3]);
          }
        });
      }
    if (style === 'st') {
      const m = 'st' + ((rnd() * 5) | 0),
        h = 15.4;
      walls(m, x0, z0, x1, z1, 0, h, 3.5);
      B.box('plain', cx, h, cz, w + 1.3, 0.35, d + 1.3, '#f0e8d8');
      B.box('plain', cx, h - 0.5, cz, w + 0.7, 0.5, d + 0.7, '#e4dac6', 'b');
      hip(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5, h + 0.35, 3.2, pick(['#8a4a36', '#6d5a4c', '#5d7265', '#7b4a3c']));
      for (let i = 0; i < 3; i++)
        B.box('plain', rr(x0 + 3, x1 - 3), h + 1.2, rr(z0 + 3, z1 - 3), 0.9, 3, 0.9, '#a8674c', 'b');
      const horiz = front === 's' || front === 'n',
        len = horiz ? w : d,
        n = Math.max(1, Math.round(len / 3.5)),
        bay = len / n;
      for (let i = 1; i < n - 1; i += 3)
        for (const y of [4.75, 8.3]) {
          const o = (horiz ? x0 : z0) + (i + 0.5) * bay,
            s = front === 's' || front === 'e' ? 1 : -1,
            f = front === 's' ? z1 : front === 'n' ? z0 : front === 'e' ? x1 : x0;
          const bx = (u, yy, v, su, sy, sv, c) =>
            horiz
              ? B.box('plain', o + u, yy, f + s * v, su, sy, sv, c)
              : B.box('plain', f + s * v, yy, o + u, sv, sy, su, c);
          bx(0, y, 0.55, 2.6, 0.18, 1.1, '#efe6d4');
          bx(0, y + 0.95, 1.05, 2.6, 0.12, 0.1, '#efe6d4');
          for (let q = -1.2; q <= 1.21; q += 0.4) bx(q, y + 0.18, 1.05, 0.12, 0.8, 0.1, '#f3ecdd');
          bx(-0.9, y - 0.5, 0.3, 0.25, 0.5, 0.5, '#dcd2be');
          bx(0.9, y - 0.5, 0.3, 0.25, 0.5, 0.5, '#dcd2be');
        }
    } else if (style === 'kh') {
      const h = 14.8;
      walls(rnd() < 0.6 ? 'kh0' : 'kh1', x0, z0, x1, z1, 0, h, 3.3);
      B.box('plain', cx, h, cz, w + 0.5, 0.5, d + 0.5, '#8f887c', 'b');
      {
        const hz = w >= d,
          len = hz ? w : d;
        for (let u = len * 0.25; u < len; u += len * 0.5)
          for (const s of [front === 's' || front === 'e' ? -1 : 1]) {
            const bx = (o, y, v, a, b, c, col) =>
              hz
                ? B.box('plain', x0 + u + o, y, (s > 0 ? z1 : z0) + s * v, a, b, c, col)
                : B.box('plain', (s > 0 ? x1 : x0) + s * v, y, z0 + u + o, c, b, a, col);
            bx(0, 2.75, 0.8, 2.6, 0.16, 1.7, '#a9a294');
            bx(0, 0.14, 0.05, 1.5, 2.3, 0.12, '#5b4030');
            bx(0, 0.14, 0.7, 2.4, 0.16, 1.5, '#9c978b');
            for (const e of [-1.15, 1.15]) bx(e, 0.3, 1.45, 0.09, 2.45, 0.09, '#5a7480');
          }
      }
      for (let i = 0; i < 3; i++)
        B.box('plain', rr(x0 + 3, x1 - 3), h + 0.5, rr(z0 + 3, z1 - 3), 1.2, 1.4, 1.2, '#9a9286', 'b');
    } else if (style === 'ss') {
      const h = 27;
      walls('ss', x0, z0, x1, z1, 0, h, 3.6, 12);
      B.box('plain', cx, h, cz, w + 1, 0.8, d + 1, '#cbbfa8');
      B.box('plain', cx, h + 0.8, cz, 6, 2.6, 5, '#b7ab95', 'b');
    } else {
      const h = pick([42, 48, 54, 63, 72]),
        m = pick(['md0', 'md1']);
      walls(m, x0, z0, x1, z1, 0, h, 3.7, 13);
      B.box('plain', cx, h, cz, w + 0.6, 1.1, d + 0.6, '#d9d3c6', 'b');
      B.box('plain', cx, h + 1.1, cz, w * 0.5, 4, d * 0.5, m === 'md0' ? '#c5beb0' : '#8d5a42', 'b');
    }
    if (shops) {
      const horiz = front === 's' || front === 'n',
        len = horiz ? w : d,
        s = front === 's' || front === 'e' ? 1 : -1,
        f = front === 's' ? z1 : front === 'n' ? z0 : front === 'e' ? x1 : x0;
      for (let u = 6; u < len - 5; u += 10.5) {
        const k = (rnd() * 16) | 0,
          uu = (k % 2) / 2,
          v1 = 1 - (k >> 1) / 8,
          v0 = v1 - 1 / 8,
          o = (horiz ? x0 : z0) + u,
          flip = front === 's' || front === 'w',
          a = flip ? o - 3 : o + 3,
          b = flip ? o + 3 : o - 3,
          q = f + s * 0.22;
        const P = (t, y, e = q) => (horiz ? [t, y, e] : [e, y, t]);
        B.quad('shop', P(a, 3.5), P(b, 3.5), P(b, 4.25), P(a, 4.25), horiz ? [0, 0, s] : [s, 0, 0], '#fff', [
          uu,
          v0,
          uu + 0.5,
          v0,
          uu + 0.5,
          v1,
          uu,
          v1,
        ]);
        B.quad(
          'plain',
          P(a, 3.4),
          P(b, 3.4),
          P(b, 2.75, f + s * 1.5),
          P(a, 2.75, f + s * 1.5),
          [0, 1, 0],
          SHOPC[k % 8],
        );
      }
    }
  }
  function fountain(x, z, r) {
    B.lathe(
      'conc',
      x,
      z,
      [
        [r + 0.5, Y],
        [r + 0.5, Y + 0.7],
        [r, Y + 0.7],
        [r, Y + 0.2],
      ],
      20,
      '#d9d0c0',
    );
    B.lathe(
      'water',
      x,
      z,
      [
        [r, Y + 0.45],
        [0, Y + 0.46],
      ],
      20,
      '#dff',
    );
    B.lathe(
      'conc',
      x,
      z,
      [
        [0.5, Y + 0.4],
        [0.4, Y + 1.5],
        [1.5, Y + 1.8],
        [0, Y + 1.7],
      ],
      12,
      '#d9d0c0',
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        q = r * 0.6,
        sn = Math.sin(a),
        cs = Math.cos(a),
        P = (t) => [t * q, Y + 1.7 + 1.7 * t - 2.95 * t * t];
      for (let k = 0; k < 6; k++) {
        const [d0, y0] = P(k / 6),
          [d1, y1] = P((k + 1) / 6),
          w0 = 0.05 + k * 0.02,
          w1 = w0 + 0.02;
        B.quad(
          'foam',
          [x + sn * d0 - cs * w0, y0, z + cs * d0 + sn * w0],
          [x + sn * d0 + cs * w0, y0, z + cs * d0 - sn * w0],
          [x + sn * d1 + cs * w1, y1, z + cs * d1 - sn * w1],
          [x + sn * d1 - cs * w1, y1, z + cs * d1 + sn * w1],
          [0, 1, 0],
        );
      }
    }
    B.cyl('foam', x, Y + 1.7, z, 0.1, 1.5, '#fff', 6, 0.04);
    solid(x - r, z - r, x + r, z + r);
  }
  const bench = (x, z, a) => {
    benches.push([x, z, a]);
    if (rx() < 0.45) details.bin.push([x + Math.cos(a) * 1.25, z - Math.sin(a) * 1.25, 1, a]);
  };
  const lamp = (x, z, a) => lamps.push([x, z, a]);
  const flowers = (x0, z0, x1, z1) => {
    B.box('plain', (x0 + x1) / 2, Y, (z0 + z1) / 2, x1 - x0, 0.25, z1 - z0, '#5d7a38', 'b');
    const n = Math.min(70, (x1 - x0) * (z1 - z0) * 1.2);
    for (let i = 0; i < n; i++) {
      const px = rr(x0 + 0.2, x1 - 0.2),
        pz = rr(z0 + 0.2, z1 - 0.2),
        c = pick(['#d8342c', '#f2c230', '#fff2e0', '#e2608c']);
      for (let k = 0; k < 3; k++)
        B.box(
          'plain',
          clamp(px + rx() * 0.5 - 0.25, x0 + 0.1, x1 - 0.1),
          Y + 0.24,
          clamp(pz + rx() * 0.5 - 0.25, z0 + 0.1, z1 - 0.1),
          0.15,
          0.08 + rx() * 0.16,
          0.15,
          c,
          'b',
        );
    }
  };

  /* ---- blocks between the streets ---- */
  const xs = [BX0, ...NS.map((s) => s.p), BX1],
    zs = [BZ0, ...EW.map((s) => s.p), BZ1];
  const poly = (r, d, c) => {
    const k = Math.max(0.02, c - d * 0.586),
      [a, b, e, f] = [r[0] + d, r[1] + d, r[2] - d, r[3] - d];
    return [
      [a + k, b],
      [e - k, b],
      [e, b + k],
      [e, f - k],
      [e - k, f],
      [a + k, f],
      [a, f - k],
      [a, b + k],
    ];
  };
  const ring = (mat, r, d0, d1, y, color, c, s = 4) => {
    const A = poly(r, d0, c),
      D = poly(r, d1, c);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8,
        q = [A[i], A[j], D[j], D[i]];
      B.quad(
        mat,
        ...q.map((p) => [p[0], y, p[1]]),
        [0, 1, 0],
        color,
        q.flatMap((p) => [p[0] / s, p[1] / s]),
      );
    }
  };
  const fillPoly = (mat, r, d, y, color, c, s = 4) => {
    const q = [r[0] + d, r[1] + d, r[2] - d, r[3] - d];
    B.flat(mat, ...q, y, color, s);
  };
  const curb = (r, c) => {
    const A = poly(r, 0, c);
    for (let i = 0; i < 8; i++) {
      const a = A[i],
        b = A[(i + 1) % 8];
      B.quad(
        'conc',
        [a[0], -0.05, a[1]],
        [b[0], -0.05, b[1]],
        [b[0], Y, b[1]],
        [a[0], Y, a[1]],
        [a[0] + b[0] - r[0] - r[2], 0, a[1] + b[1] - r[1] - r[3]],
        '#d8d4ca',
      );
    }
  };

  const special = (i0, j0, i1, j1) => ({ x0: xs[i0], z0: zs[j0], x1: xs[i1], z1: zs[j1] });
  const done = new Set();
  function block(i, j, i2, j2) {
    for (let a = i; a < i2; a++) for (let b = j; b < j2; b++) done.add(a + ',' + b);
    const hx = (k) => (k === 0 || k === xs.length - 1 ? 0 : NS[k - 1].hw),
      hz = (k) => {
        if (k === 0 || k === zs.length - 1) return 0;
        const s = EW[k - 1];
        return s.hw;
      };
    let r = [xs[i] + hx(i), zs[j] + hz(j), xs[i2] - hx(i2), zs[j2] - hz(j2)];
    // room for the two tram turning loops
    if (i === xs.length - 2) {
      if (zs[j2] === -300) r[3] = -318;
      if (zs[j] === -300) r[1] = -282;
    }
    if (i === 0) {
      if (zs[j2] === 200) r[3] = 182;
      if (zs[j] === 200) r[1] = 218;
    }
    const cx = (r[0] + r[2]) / 2,
      cz = (r[1] + r[3]) / 2,
      c = 6;
    blocks.push(r);
    curb(r, c);
    ring('conc', r, 0, 0.35, Y, '#e4dfd4', c);
    ring('grass', r, 0.35, 2.5, Y, '#fff', c);
    ring('conc', r, 2.5, 2.7, Y + 0.06, '#bdb8ac', c);
    ring('water', r, 2.7, 3.15, Y - 0.05, '#9fb0a8', c, 2);
    ring('conc', r, 3.15, 3.35, Y + 0.06, '#bdb8ac', c);
    ring('pave', r, 3.35, 7.6, Y, '#fff', c);
    const edge = (x0, z0, x1, z1, road) => {
      if (!road) return;
      const L = Math.hypot(x1 - x0, z1 - z0),
        ux = (x1 - x0) / L,
        uz = (z1 - z0) / L,
        inX = -uz,
        inZ = ux;
      for (let u = 11; u < L - 9; u += 9.5) {
        const k = (Math.abs(z0) + Math.abs(x0)) % 3 < 1 ? 1 : 0;
        tree(x0 + ux * u + inX * 1.5, z0 + uz * u + inZ * 1.5, k);
      }
      for (let u = 15.7; u < L - 10; u += 28.5)
        lamp(x0 + ux * u + inX * 0.9, z0 + uz * u + inZ * 0.9, Math.atan2(-inX, -inZ));
    };
    edge(r[0], r[1], r[2], r[1], j > 0);
    edge(r[2], r[1], r[2], r[3], i2 < xs.length - 1);
    edge(r[2], r[3], r[0], r[3], j2 < zs.length - 1);
    edge(r[0], r[3], r[0], r[1], i > 0);
    fill(r, cx, cz, i, j);
    return r;
  }
  function perimeter(r, style, shops) {
    const [x0, z0, x1, z1] = [r[0] + 9, r[1] + 9, r[2] - 9, r[3] - 9],
      W = x1 - x0,
      D = z1 - z0,
      dp = 13;
    fillPoly('yard', r, 7.6, Y, '#fff', 6);
    const st = () => (typeof style === 'function' ? style() : style);
    const row = (a, b, z, f) => {
      const n = Math.max(1, Math.round((b - a) / 33)),
        w = (b - a) / n;
      for (let i = 0; i < n; i++)
        building(st(), a + i * w + (i ? 2.4 : 0), z, a + (i + 1) * w - (i < n - 1 ? 2.4 : 0), z + dp, f, shops);
    };
    if (W < 24 || D < 24) {
      if (W > 14 && D > 14) building(st(), x0, z0, x1, z1, 's', shops);
      return;
    }
    row(x0, x1, z0, 'n');
    row(x0, x1, z1 - dp, 's');
    if (D > 40) {
      const a = z0 + dp + 5,
        b = z1 - dp - 5;
      if (b - a > 10) {
        if (rnd() < 0.85) building(st(), x0, a, x0 + dp, b, 'w', shops);
        if (rnd() < 0.85) building(st(), x1 - dp, a, x1, b, 'e', shops);
      }
    }
    // courtyard life
    const yx0 = x0 + dp + 4,
      yx1 = x1 - dp - 4,
      yz0 = z0 + dp + 4,
      yz1 = z1 - dp - 4;
    if (yx1 - yx0 < 10 || yz1 - yz0 < 10) return;
    B.flat('grass', yx0 + 2, yz0 + 2, yx1 - 2, yz1 - 2, Y + 0.02, '#fff');
    for (let i = 0; i < 7; i++) tree(rr(yx0 + 2, yx1 - 2), rr(yz0 + 2, yz1 - 2), i % 3 ? 0 : 2);
    const px = (yx0 + yx1) / 2,
      pz = (yz0 + yz1) / 2;
    B.box('plain', px, Y, pz, 5, 0.06, 4, '#d9bd84', 'b');
    B.box('plain', px + 4, Y, pz, 0.12, 2.2, 0.12, '#c33a2b');
    B.box('plain', px + 7, Y, pz, 0.12, 2.2, 0.12, '#c33a2b');
    B.box('plain', px + 5.5, Y + 2.2, pz, 3.2, 0.12, 0.12, '#2c6f9a');
    B.box('plain', px + 5.5, Y + 0.6, pz, 0.7, 0.08, 0.4, '#e0a52c');
    bench(px - 4, pz, 0);
    bench(px, pz - 4, 1.57);
  }
  function square(r, paveColor = '#fff') {
    fillPoly('pave', r, 7.6, Y, paveColor, 6);
  }

  function fill(r, cx, cz, i, j) {
    const id = Math.round(cx / 10) + ',' + Math.round(cz / 10),
      at = (x, z) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
    if (at(-50, -350)) return kbtu(r);
    if (at(-50, -250)) return oldSquare(r);
    if (at(50, -250)) return spireHouse(r);
    if (at(-50, 50)) return opera(r);
    if (at(400, -500)) return park(r);
    if (at(350, 250)) return academy(r);
    if (at(550, 350)) return hotel(r);
    if (at(550, 460)) return palace(r);
    if (at(550, 640)) return lowerStation(r);
    if (at(-50, 640)) return republic(r);
    if (at(-785, 460)) return circus(r);
    if (at(-655, 460)) return stadium(r);
    if (at(-50, -650)) return tsum(r);
    const south = cz > 520,
      west = cx < -500,
      golden = cx > -200 && cx < 500 && cz > -400 && cz < 400;
    if (cz > 380 && cx < -400) return perimeter(r, () => (rnd() < 0.5 ? 'md' : 'kh'), south);
    if (golden) return perimeter(r, () => (rnd() < 0.93 ? 'st' : 'ss'), rnd() < 0.7);
    if (south) return perimeter(r, () => pick(['ss', 'md', 'kh']), false);
    perimeter(r, west ? () => (rnd() < 0.75 ? 'kh' : 'ss') : () => pick(['st', 'st', 'kh', 'ss']), rnd() < 0.5);
  }

  /* ---- landmarks (own simplified models) ---- */
  function kbtu(r) {
    // long stone wings, a taller centre, ten white columns between two solid pylons
    square(r, '#e6ddd2');
    const x0 = -88,
      x1 = -12,
      z0 = -384,
      z1 = -318,
      h = 21,
      c = -50,
      st = '#f3dfb8',
      sd = '#d6c096',
      dk = '#8c7a5e',
      red = '#8a5348',
      cw = 25,
      zf = z1 + 9;
    const cornice = (a, b, e, f, y, d = 1.3) => {
      B.box('plain', (a + b) / 2, y, (e + f) / 2, b - a + d, 0.5, f - e + d, dk);
      B.box('plain', (a + b) / 2, y + 0.5, (e + f) / 2, b - a + d * 2, 0.55, f - e + d * 2, '#9a886a');
      for (let x = a; x <= b + 0.01; x += 1.5)
        for (const z of [e - d * 0.75, f + d * 0.75]) B.box('plain', x, y + 0.1, z, 0.5, 0.42, 0.7, dk);
      for (let z = e; z <= f + 0.01; z += 1.5)
        for (const x of [a - d * 0.75, b + d * 0.75]) B.box('plain', x, y + 0.1, z, 0.7, 0.42, 0.5, dk);
    };
    const railing = (a, b, z, y) => {
      B.box('plain', (a + b) / 2, y + 0.9, z, b - a, 0.06, 0.06, '#c9ccc8');
      for (let x = a; x <= b; x += 1.6) B.box('plain', x, y, z, 0.05, 0.9, 0.05, '#c9ccc8');
    };
    walls('lm', x0, z0, x1, z1, 0, h, 3.8, 21, st);
    solid(x0, z0, x1, z1);
    shade(x0, z0, x1, z1);
    cornice(x0, x1, z0, z1, h);
    B.box('plain', c, 0, (z0 + z1) / 2, x1 - x0 + 0.5, 1.5, z1 - z0 + 0.5, red, 'b');
    railing(x0, x1, z1 + 1, h + 1);
    // the taller centre
    walls('lm', c - cw, z1 - 22, c + cw, z1 + 3, 0, 28, 3.8, 21, st);
    B.box('plain', c, 24.2, z1 - 9.4, cw * 2 + 0.9, 0.4, 25.8, '#cbb58c');
    solid(c - cw, z1, c + cw, z1 + 3);
    cornice(c - cw, c + cw, z1 - 22, zf, 28, 1.7);
    railing(c - cw, c + cw, zf + 1.4, 29);
    B.box('plain', c, 29, z1 - 8, 40, 0.5, 22, '#8f8a80');
    for (const e of [-1, 1]) {
      const x = c + e * (cw - 2.6);
      B.box('plain', x, 1.6, zf - 2.4, 5.2, 26.4, 4.8, sd);
      for (let y = 2.6; y < 23; y += 1.3) B.box('plain', x, y, zf + 0.015, 5.2, 0.06, 0.03, '#b8a277');
      B.box('plain', x, 21.8, zf - 2.4, 5.7, 0.5, 5.3, '#c3ad83');
      solid(x - 2.6, zf - 4.8, x + 2.6, zf);
      B.box('conc', x + e * 1.4, 0, zf + 1.6, 9, 1.6, 7, red);
      solid(x + e * 1.4 - 4.5, zf - 1, x + e * 1.4 + 4.5, zf + 5);
    }
    // steps of red granite, columns, entablature with plain panels
    B.box('conc', c, 0, z1 + 6.6, cw * 2, 1.6, 7.4, '#cdb9a2');
    for (let i = 0; i < 5; i++)
      B.box('conc', c, 0, zf + 1.6 + i * 0.75, 38, 1.6 - (i + 1) * 0.3, 0.8, i % 2 ? '#a86a5a' : '#c4a892');
    for (let i = 0; i < 10; i++) {
      const x = c - 18.6 + i * 4.133,
        z = zf - 1.7;
      B.box('plain', x, 1.6, z, 2, 0.5, 2, '#e9e2d2');
      B.lathe(
        'plain',
        x,
        z,
        [
          [0.98, 2.1],
          [0.86, 2.6],
          [0.86, 9],
          [0.74, 19.4],
        ],
        16,
        '#f8f4ea',
        (k) => (k % 2 ? '#f8f4ea' : '#e6dfcf'),
      );
      B.lathe(
        'plain',
        x,
        z,
        [
          [0.76, 19.3],
          [0.95, 20],
          [0.86, 20.5],
          [1.25, 21.5],
        ],
        10,
        '#a8946e',
        (k) => (k % 2 ? '#b8a47c' : '#8d7a58'),
      );
      B.box('plain', x, 21.5, z, 2.3, 0.4, 2.3, '#a8946e');
      solid(x - 0.8, z - 0.8, x + 0.8, z + 0.8);
    }
    B.box('plain', c, 21.9, zf - 2.2, 40.4, 6.1, 4.2, '#dcc79c');
    B.box('plain', c, 23.9, zf - 0.05, 40.6, 0.35, 0.5, '#b59f74');
    for (let i = 0; i < 9; i++) {
      const x = c - 17.8 + i * 4.45;
      if (i === 4)
        B.lathe(
          'gold',
          x,
          zf + 0.1,
          [
            [1.05, 25.9],
            [0, 25.95],
          ],
          18,
          '#fff',
        );
      else {
        B.box('plain', x, 24.8, zf - 0.06, 3, 2.2, 0.12, '#c9b388');
        B.box('plain', x, 25.1, zf, 2.5, 1.6, 0.1, '#e2cfa6');
      }
    }
    B.cyl('gold', c, 25.2, zf + 0.1, 0.95, 1.5, '#ffe7ae', 16);
    for (const x of [-9, 0, 9]) {
      B.box('plain', c + x, 1.6, z1 + 3.12, 3, x ? 5 : 6.4, 0.25, '#5f4128');
      B.box('plain', c + x, x ? 6.6 : 8, z1 + 3.12, 4, 0.7, 0.6, '#f0e6d0');
    }
    B.cyl('plain', c, 29, zf - 6, 0.1, 9.5, '#e4e6e4', 6, 0.05);
    B.box('plain', c + 1.8, 36.6, zf - 6, 3.4, 1.8, 0.05, '#25a9bd');
    for (const e of [-1, 1]) B.cyl('plain', c + e * 22, 29, zf - 6, 0.07, 6, '#e4e6e4', 5);
    // forecourt: white bowls, clipped trees and thujas
    for (const e of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = c + e * (29.5 + i * 3.6),
          z = -305.6;
        B.lathe(
          'conc',
          x,
          z,
          [
            [0.45, Y],
            [0.85, 0.5],
            [0.95, 0.95],
            [0.75, 1.2],
            [0.7, 1.05],
          ],
          14,
          '#fbf8f2',
        );
        B.lathe(
          'plain',
          x,
          z,
          [
            [0.72, 1.1],
            [0.5, 1.5],
            [0, 1.6],
          ],
          8,
          '#a8433c',
        );
      }
      for (let i = 0; i < 4; i++) {
        const x = c + e * (29 + i * 2.6),
          z = z1 + 3.4;
        B.lathe(
          'plain',
          x,
          z,
          [
            [0.5, Y],
            [0.72, 1],
            [0.5, 2.8],
            [0, 4.4],
          ],
          9,
          '#3f5c34',
          (k, q) => ((k + q) % 2 ? '#3f5c34' : '#50703f'),
        );
      }
      B.box('conc', c + e * 34, Y, -308.8, 2.6, 0.55, 0.9, '#efece6');
    }
  }
  function oldSquare(r) {
    square(r, '#e9dfd4');
    const c = -50;
    fountain(c, -240, 6.5);
    B.box('grass', c, Y, -268, 12, 0.16, 22, '#fff', 'b');
    // the formal carpet of flowers on the axis of the Government House
    const bed = (x, z, w, d, cl) => {
        B.box('plain', x, Y + 0.1, z, w, 0.14, d, '#4d6a35', 'b');
        const n = Math.min(260, w * d * 20);
        for (let i = 0; i < n; i++)
          B.box(
            'plain',
            x + (rx() - 0.5) * w * 0.96,
            Y + 0.2,
            z + (rx() - 0.5) * d * 0.96,
            0.13,
            0.08 + rx() * 0.12,
            0.13,
            cl[(rx() * cl.length) | 0],
            'b',
          );
      },
      R1 = ['#c8352c', '#d9482f', '#b52a2a'],
      W1 = ['#f3f0e8', '#dcdad2', '#e8e6e0'],
      O1 = ['#e08a34', '#e9a23c', '#d9692c'],
      D1 = ['#6e2a2c', '#83343a'];
    for (let i = 0; i < 4; i++) {
      const z = -276.5 + i * 5.2;
      bed(c, z, 5 - i * 0.5, 2.2, i % 2 ? R1 : O1);
      bed(c, z + 2.1, 3, 0.9, W1);
    }
    for (const e of [-1, 1]) {
      bed(c + e * 4.1, -268, 0.7, 19, W1);
      bed(c + e * 5.2, -268, 0.5, 20.5, D1);
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = c + sx * 21,
          z = -250 + sz * 20;
        B.box('grass', x, Y, z, 22, 0.22, 22, '#fff', 'b');
        flowers(x - 8, z - 8, x + 8, z - 5.5);
        for (const [a, b] of [
          [-7, 6],
          [7, 6],
          [0, 2],
          [-7, -2],
          [7, -2],
        ])
          tree(x + a, z + b, a ? 0 : 2);
        bench(c + sx * 9, z, sx * 1.57);
      }
    for (const e of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = c + e * 8.6,
          z = -236 + i * 2.1,
          h = 1.6 + Math.sin(i * 0.8 + 1) * 0.9;
        if (z < -218) {
          B.box('conc', x, Y, z, 0.5, 0.04, 0.5, '#777', 'b');
          B.cyl('foam', x, Y, z, 0.1, h, '#fff', 6, 0.03);
          B.lathe(
            'foam',
            x,
            z,
            [
              [0.32, Y + 0.04],
              [0.12, Y + h * 0.5],
              [0.05, Y + h],
            ],
            7,
            '#fff',
          );
        }
      }
    kvas(-20, -286);
  }
  /* the yellow house with a green spire on the corner of Panfilov and Tole Bi */
  function spireHouse(r) {
    fillPoly('yard', r, 7.6, Y, '#fff', 6);
    const x0 = r[0] + 9,
      z0 = r[1] + 9,
      x1 = r[2] - 9,
      z1 = r[3] - 9,
      h = 15.4,
      ye = '#eec04c',
      wt = '#f8f1e0',
      gn = '#33604f',
      dp = 13;
    const wing = (a, b, c, d) => {
      solid(a, b, c, d);
      shade(a, b, c, d);
      walls('st5', a, b, c, d, 0, h, 3.5);
      const cx = (a + c) / 2,
        cz = (b + d) / 2;
      B.box('plain', cx, h - 0.5, cz, c - a + 0.8, 0.5, d - b + 0.8, '#eadfc8', 'b');
      B.box('plain', cx, h, cz, c - a + 1.6, 0.4, d - b + 1.6, wt);
      hip(a - 0.5, b - 0.5, c + 0.5, d + 0.5, h + 0.4, 3, '#5a5f5c');
      const lg = c - a > d - b;
      for (let u = 4; u < (lg ? c - a : d - b) - 3; u += 5)
        for (const s of [-1, 1]) {
          const x = lg ? a + u : cx + s * dp * 0.33,
            z = lg ? cz + s * dp * 0.33 : b + u;
          B.box('plain', x, h + 0.6, z, 1.5, 1.5, 1.5, '#4c5250', 'b');
        }
    };
    wing(x0 + 4, z0, x0 + 52, z0 + dp);
    wing(x0, z0 + 4, x0 + dp, z0 + 50); // white half-columns down both street fronts
    for (let i = 3; i < 13; i++) {
      B.box('plain', x0 + 4 + i * 3.69, 4.6, z0 - 0.15, 0.75, 10.2, 0.45, wt);
      B.box('plain', x0 - 0.15, 4.6, z0 + 4 + i * 3.54, 0.45, 10.2, 0.75, wt);
    }
    const tx = x0 + 3.2,
      tz = z0 + 3.2,
      oct = (R, y, H, m, c, uv) => {
        for (let i = 0; i < 8; i++) {
          const a = ((i - 0.5) * Math.PI) / 4,
            b = ((i + 0.5) * Math.PI) / 4,
            p = [tx + Math.sin(a) * R, tz + Math.cos(a) * R],
            q = [tx + Math.sin(b) * R, tz + Math.cos(b) * R];
          B.quad(
            m,
            [p[0], y, p[1]],
            [q[0], y, q[1]],
            [q[0], y + H, q[1]],
            [p[0], y + H, p[1]],
            [Math.sin((a + b) / 2), 0, Math.cos((a + b) / 2)],
            c,
            uv ? [0, 0, 0.25, 0, 0.25, 1, 0, 1] : undefined,
          );
          B.quad(
            'plain',
            [tx, y + H, tz],
            [p[0], y + H, p[1]],
            [q[0], y + H, q[1]],
            [q[0], y + H, q[1]],
            [0, 1, 0],
            '#8b8f88',
          );
        }
      };
    const ringBal = (R, y) => {
      for (let i = 0; i < 8; i++) {
        const a = ((i - 0.5) * Math.PI) / 4,
          b = ((i + 0.5) * Math.PI) / 4;
        for (let k = 0; k < 6; k++) {
          const t = a + ((b - a) * k) / 6,
            q = (Math.cos(Math.PI / 8) / Math.cos(t - (a + b) / 2)) * R;
          B.box(
            'plain',
            tx + Math.sin(t) * q,
            y,
            tz + Math.cos(t) * q,
            k ? 0.18 : 0.5,
            k ? 0.8 : 1.15,
            k ? 0.18 : 0.5,
            wt,
          );
        }
      }
      oct(R + 0.12, y + 0.8, 0.2, 'plain', wt);
    };
    const arched = (R, y, w, H) => {
      const ap = R * Math.cos(Math.PI / 8);
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4,
          n = [Math.sin(t), Math.cos(t)],
          u = [n[1], -n[0]],
          P = (a, b, o) => [tx + n[0] * (ap + o) + u[0] * a, b, tz + n[1] * (ap + o) + u[1] * a],
          pn = (ww, y0, y1, o, c, m = 'plain') => {
            B.quad(m, P(-ww, y0, o), P(ww, y0, o), P(ww, y1, o), P(-ww, y1, o), [n[0], 0, n[1]], c);
            for (let k = 0; k < 6; k++) {
              const p = (k / 6) * Math.PI,
                q = ((k + 1) / 6) * Math.PI;
              B.quad(
                m,
                P(0, y1, o),
                P(Math.cos(p) * ww, y1 + Math.sin(p) * ww, o),
                P(Math.cos(q) * ww, y1 + Math.sin(q) * ww, o),
                P(0, y1, o),
                [n[0], 0, n[1]],
                c,
              );
            }
          };
        pn(w + 0.28, y - 0.25, y + H, 0.05, wt);
        pn(w, y, y + H, 0.09, '#9fb6bd', 'tint');
        B.quad(
          'plain',
          P(-0.05, y, 0.12),
          P(0.05, y, 0.12),
          P(0.05, y + H + w, 0.12),
          P(-0.05, y + H + w, 0.12),
          [n[0], 0, n[1]],
          wt,
        );
      }
    };
    oct(6.3, 0, h, 'st5', '#fff', true);
    solid(tx - 6, tz - 3, tx + 3, tz + 3);
    solid(tx - 3, tz - 6, tx + 3, tz + 3);
    solid(tx - 4.6, tz - 4.6, tx, tz);
    shade(tx - 5, tz - 5, tx, tz);
    oct(6.6, h, 0.5, 'plain', wt);
    oct(6.2, h + 0.5, 5.4, 'plain', ye);
    arched(6.2, h + 1.6, 0.85, 2.1);
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) * Math.PI) / 4;
      B.box('plain', tx + Math.sin(t) * 6.15, h + 0.5, tz + Math.cos(t) * 6.15, 0.6, 5.4, 0.6, wt);
    }
    oct(6.7, 21.3, 0.4, 'plain', wt);
    oct(7.5, 21.7, 0.5, 'plain', '#e3d6bb');
    ringBal(6.7, 22.2);
    oct(4.7, 22.2, 4.6, 'plain', ye);
    arched(4.7, 23.6, 0.62, 1.3);
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) * Math.PI) / 4;
      B.box('plain', tx + Math.sin(t) * 4.65, 22.2, tz + Math.cos(t) * 4.65, 0.45, 4.6, 0.45, wt);
    }
    oct(5.4, 26.8, 0.5, 'plain', '#e3d6bb');
    ringBal(4.8, 27.3);
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.5) * Math.PI) / 4;
      B.lathe(
        'plain',
        tx + Math.sin(t) * 4.8,
        tz + Math.cos(t) * 4.8,
        [
          [0.24, 28.4],
          [0.32, 29.2],
          [0.16, 30.2],
          [0, 30.9],
        ],
        7,
        gn,
      );
    }
    oct(2.5, 27.3, 2.4, 'plain', ye);
    oct(2.8, 29.7, 0.35, 'plain', wt);
    B.lathe(
      'plain',
      tx,
      tz,
      [
        [2.5, 30],
        [1.9, 31],
        [1.35, 31.8],
        [1.15, 32.4],
        [0.12, 45],
      ],
      8,
      gn,
      (i) => (i % 2 ? gn : '#3f7360'),
    );
    B.lathe(
      'gold',
      tx,
      tz,
      [
        [0, 44.8],
        [0.28, 45.2],
        [0, 45.6],
      ],
      8,
      '#fff',
    );
    B.cyl('plain', tx, 45.4, tz, 0.05, 1.8, '#333', 5);
    {
      const n = [-0.7071, -0.7071],
        ap = 5.82,
        bx = tx + n[0] * ap,
        bz = tz + n[1] * ap;
      B.lathe(
        'plain',
        bx,
        bz,
        [
          [1.5, 4.3],
          [0, 4.6],
        ],
        8,
        wt,
      );
      B.cyl('plain', bx + n[0] * 0.2, 0.1, bz + n[1] * 0.2, 1.05, 3.6, '#4b3a2c', 8);
      for (let i = 0; i < 3; i++)
        B.lathe(
          'conc',
          bx,
          bz,
          [
            [2.8 - i * 0.5, 0.1 + i * 0.16],
            [2.8 - i * 0.5, 0.26 + i * 0.16],
            [0, 0.27 + i * 0.16],
          ],
          8,
          '#7b4a42',
        );
    }
    building('st', x0 + 18, z1 - dp, x1, z1, 's', true);
    building('st', x1 - dp, z0 + dp + 6, x1, z1 - dp - 5, 'e', true);
    B.flat('grass', x0 + dp + 5, z0 + dp + 5, x1 - dp - 5, z1 - dp - 5, Y + 0.02, '#fff');
    for (const [a, b] of [
      [24, 24],
      [38, 30],
      [30, 42],
      [22, 38],
    ])
      tree(x0 + a, z0 + b, 0);
    bench(x0 + 30, z0 + 28, 0);
  }
  function kvas(x, z) {
    // the yellow barrel on wheels every summer corner had
    const bb = B;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.283,
        b = ((i + 1) / 10) * 6.283,
        R = 0.85,
        y = 1.55;
      bb.quad(
        'plain',
        [x - 1.5, y + Math.cos(a) * R, z + Math.sin(a) * R],
        [x + 1.5, y + Math.cos(a) * R, z + Math.sin(a) * R],
        [x + 1.5, y + Math.cos(b) * R, z + Math.sin(b) * R],
        [x - 1.5, y + Math.cos(b) * R, z + Math.sin(b) * R],
        [0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)],
        '#e8b429',
      );
      for (const s of [-1, 1])
        bb.quad(
          'plain',
          [x + s * 1.5, y, z],
          [x + s * 1.5, y + Math.cos(a) * R, z + Math.sin(a) * R],
          [x + s * 1.5, y + Math.cos(b) * R, z + Math.sin(b) * R],
          [x + s * 1.5, y, z],
          [s, 0, 0],
          '#c98f18',
        );
    }
    for (const s of [-0.7, 0.7]) B.cyl('plain', x, Y, z + s, 0.35, 0.3, '#222');
    B.box('plain', x, Y + 0.3, z, 2.6, 0.3, 1, '#555');
    B.box('plain', x + 2.4, Y, z, 0.9, 1, 1.2, '#f3ead6');
    solid(x - 1.5, z - 0.9, x + 2.8, z + 0.9);
  }
  function opera(r) {
    square(r, '#f3e8d8');
    const c = -50,
      z0 = 28,
      w = '#e9d6ae',
      t = '#f8f0dd',
      H = 17;
    fountain(c, 18.5 + 1.2, 3);
    walls('st3', c - 24, z0 + 6, c + 24, 80, 0, H, 4, H, '#fff');
    solid(c - 24, z0 + 4, c + 24, 82);
    B.box('plain', c, H, (z0 + 86) / 2, 50, 0.9, 80 - z0 - 4, t);
    walls('st3', c - 13, 48, c + 13, 78, H + 0.9, 8, 4, 16);
    hip(c - 14, 47, c + 14, 79, H + 8.9, 4, '#7d8a7f');
    B.box('conc', c, 0, z0 + 2, 36, 0.9, 9, '#d8ccb6');
    B.box('conc', c, 0, z0 - 3, 36, 0.45, 1.5, '#d8ccb6');
    B.box('plain', c, 0.9, z0 + 5.8, 32, H - 1, 0.5, '#d5b97e');
    for (let i = 0; i < 8; i++) {
      const x = c - 14 + i * 4;
      B.cyl('plain', x, 0.9, z0, 0.62, 11.5, t, 12, 0.52);
      B.box('plain', x, 0.9, z0, 1.6, 0.5, 1.6, t);
      B.box('plain', x, 12.3, z0, 1.7, 0.6, 1.7, '#e2c27a');
      solid(x - 0.6, z0 - 0.6, x + 0.6, z0 + 0.6);
      if (i < 7) B.box('lm', x + 2, 0.9, z0 + 5.4, 2.2, 7, 0.2, '#7a5a38');
    }
    B.box('plain', c, 12.9, z0 + 2.4, 32, 2.8, 6.4, w);
    B.box('plain', c, 15.7, z0 + 2.4, 33.6, 0.7, 7.4, t);
    B.quad(
      'plain',
      [c - 16, 16.4, z0 - 0.8],
      [c + 16, 16.4, z0 - 0.8],
      [c, 21.5, z0 - 0.8],
      [c, 21.5, z0 - 0.8],
      [0, 0, -1],
      w,
    );
    B.quad(
      'plain',
      [c - 17, 16.4, z0 - 1.2],
      [c, 22, z0 - 1.2],
      [c, 22, z0 + 14],
      [c - 17, 16.4, z0 + 14],
      [-1, 2, 0],
      '#8a978b',
    );
    B.quad(
      'plain',
      [c + 17, 16.4, z0 - 1.2],
      [c, 22, z0 - 1.2],
      [c, 22, z0 + 14],
      [c + 17, 16.4, z0 + 14],
      [1, 2, 0],
      '#8a978b',
    );
    for (const s of [-1, 1]) {
      B.box('grass', c + s * 29, Y, 24, 11, 0.2, 12, '#fff', 'b');
      tree(c + s * 29, 23, 2);
      tree(c + s * 33, 60, 1);
      tree(c + s * 33, 48, 1);
      flowers(c + s * 29 - 4, 27, c + s * 29 + 4, 29);
      bench(c + s * 20, 20, 0);
    }
  }
  function park(r) {
    fillPoly('grass', r, 7.6, Y, '#fff', 6);
    const c = 400,
      z = -500;
    B.flat('pave', c - 4, r[1] + 7, c + 4, r[3] - 7, Y + 0.03, '#f1e4d2');
    B.flat('pave', r[0] + 7, z - 4, c - 24, z + 4, Y + 0.03, '#f1e4d2');
    B.flat('pave', c + 24, z - 4, r[2] - 7, z + 4, Y + 0.03, '#f1e4d2');
    B.flat('pave', c - 24, z - 26, c + 24, z + 26, Y + 0.05, '#f7ead8');
    // Ascension Cathedral
    const y = '#efc65f',
      wt = '#fbf5e6',
      dome = (x, zz, by, R, a, b) => {
        B.cyl('plain', x, by, zz, R * 0.85, R * 1.5, wt, 12);
        for (let i = 0; i < 6; i++) {
          const t = i * 1.047;
          B.box('plain', x + Math.sin(t) * R * 0.86, by + 0.3, zz + Math.cos(t) * R * 0.86, 0.5, R, 0.5, '#4d6b8c');
        }
        const pr = [
          [R, by + R * 1.5],
          [R * 1.18, by + R * 1.95],
          [R * 1.05, by + R * 2.5],
          [R * 0.62, by + R * 3.05],
          [R * 0.2, by + R * 3.5],
          [0.08, by + R * 3.9],
        ];
        B.lathe('plain', x, zz, pr, 16, a, (i) => (i % 4 < 2 ? a : b));
        B.box('gold', x, by + R * 3.8, zz, 0.14, 2.2, 0.14, '#fff');
        B.box('gold', x, by + R * 3.8 + 1.4, zz, 1.1, 0.14, 0.14, '#fff');
      };
    const bodyB = (x, zz, sx, sz, h) => {
      B.box('plain', x, 0, zz, sx, h, sz, y);
      B.box('plain', x, h, zz, sx + 0.9, 0.5, sz + 0.9, wt);
      B.box('plain', x, 0, zz, sx + 0.5, 1.2, sz + 0.5, '#b9ab93');
      hip(x - sx / 2 - 0.4, zz - sz / 2 - 0.4, x + sx / 2 + 0.4, zz + sz / 2 + 0.4, h + 0.5, 2.6, '#4f8a72');
      solid(x - sx / 2, zz - sz / 2, x + sx / 2, zz + sz / 2);
      for (const s of [-1, 1]) {
        for (let u = -sx / 2 + 1.8; u < sx / 2 - 1; u += 3) {
          B.box('plain', x + u, 2.6, zz + s * (sz / 2 + 0.03), 1.5, 4, 0.12, wt);
          B.box('st4', x + u, 3, zz + s * (sz / 2 + 0.1), 0.95, 3.1, 0.1, '#41566b');
          B.box('plain', x + u + 1.5, 1.2, zz + s * (sz / 2 + 0.05), 0.3, h - 1.2, 0.2, wt);
        }
        for (let u = -sz / 2 + 1.8; u < sz / 2 - 1; u += 3) {
          B.box('plain', x + s * (sx / 2 + 0.03), 2.6, zz + u, 0.12, 4, 1.5, wt);
          B.box('st4', x + s * (sx / 2 + 0.1), 3, zz + u, 0.1, 3.1, 0.95, '#41566b');
          B.box('plain', x + s * (sx / 2 + 0.05), 1.2, zz + u + 1.5, 0.2, h - 1.2, 0.3, wt);
        }
      }
    };
    bodyB(c, z, 16, 30, 11);
    bodyB(c, z, 27, 14, 11);
    bodyB(c, z, 12, 12, 17);
    bodyB(c, z + 17, 8, 8, 19);
    dome(c, z, 18, 4, '#3f8f6c', '#e9c247');
    for (const a of [-1, 1])
      for (const b of [-1, 1]) dome(c + a * 7, z + b * 8, 11.5, 1.9, a * b > 0 ? '#3d6fae' : '#c8493a', '#f3e6c2');
    B.box('plain', c, 19, z + 17, 6, 6, 6, y);
    B.box('plain', c, 25, z + 17, 7, 0.5, 7, wt);
    dome(c, z + 17, 25.4, 2.2, '#3f8f6c', '#e9c247');
    for (let i = 0; i < 4; i++) B.box('conc', c, 0, z + 23 + i * 0.5, 7 - i * 0.5, 1.2 - i * 0.3, 0.5, '#cfc3ab');
    // memorial with the flame
    B.flat('conc', 452, z - 9, 478, z + 9, Y + 0.06, '#8b8580');
    B.box('conc', 478, Y, z, 2.5, 7, 22, '#5c5552');
    solid(476.7, z - 11, 479.3, z + 11);
    B.box('plain', 476.7, 2.5, z, 0.1, 2, 14, '#a08a5a');
    B.lathe(
      'plain',
      465,
      z,
      [
        [2.2, Y],
        [2.2, 0.5],
        [0.8, 0.6],
        [0, 0.6],
      ],
      5,
      '#c8b07a',
    );
    for (let i = 0; i < 95; i++) {
      const x = rr(r[0] + 11, r[2] - 11),
        q = rr(r[1] + 11, r[3] - 11);
      if (
        (Math.abs(x - c) < 27 && Math.abs(q - z) < 30) ||
        Math.abs(x - c) < 6 ||
        Math.abs(q - z) < 6 ||
        (x > 448 && Math.abs(q - z) < 14)
      )
        continue;
      tree(x, q, i % 4 ? 0 : 2, 1.2);
    }
    for (let u = -80; u < 81; u += 16) {
      bench(c + 5, z + u, -1.57);
      lamp(c - 5, z + u + 8, 1.57);
      if (Math.abs(u) > 30) bench(c + u, z - 5, 0);
    }
  }
  function academy(r) {
    square(r, '#efe4d2');
    const c = 350,
      z0 = 230,
      z1 = 280;
    for (const s of [-1, 1]) {
      walls('lm', c + s * 22 - 14, z0, c + s * 22 + 14, z1, 0, 22, 3.6);
      solid(c + s * 22 - 14, z0, c + s * 22 + 14, z1);
      B.box('plain', c + s * 22, 22, (z0 + z1) / 2, 29.5, 0.9, z1 - z0 + 1.6, '#efe4cb');
      fountain(c + s * 17, 221, 2.6);
    }
    // gate: two pylons and the deep arch
    for (const s of [-1, 1]) {
      B.box('plain', c + s * 7, 0, z0 + 4, 3.2, 25, 12, '#e6d9bd');
      solid(c + s * 7 - 1.6, z0 - 2, c + s * 7 + 1.6, z0 + 10);
      B.box('plain', c + s * 7, 25, z0 + 4, 2.2, 3, 9, '#efe5cf');
      for (let y = 2; y < 24; y += 2.4) B.box('plain', c + s * 7, y, z0 - 2.05, 2, 1.7, 0.12, '#c9b588');
    }
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * i) / 10,
        b = (Math.PI * (i + 1)) / 10,
        R = 5.4,
        p = (t) => [c + Math.cos(t) * R, 15 + Math.sin(t) * R];
      const A = p(a),
        D = p(b);
      for (const z of [z0 - 2, z0 + 10])
        B.quad(
          'plain',
          [A[0], A[1], z],
          [D[0], D[1], z],
          [D[0], 23, z],
          [A[0], 23, z],
          [0, 0, z < z0 ? -1 : 1],
          '#e6d9bd',
        );
      B.quad(
        'plain',
        [A[0], A[1], z0 - 2],
        [D[0], D[1], z0 - 2],
        [D[0], D[1], z0 + 10],
        [A[0], A[1], z0 + 10],
        [c - (A[0] + D[0]) / 2, 15 - (A[1] + D[1]) / 2, 0],
        '#c5ab74',
      );
    }
    B.box('plain', c, 23, z0 + 4, 11.2, 2.2, 12, '#efe5cf');
    walls('lm', c - 8.2, z0 + 14, c + 8.2, z1, 0, 22, 4.1);
    B.box('plain', c, 22, (z0 + 14 + z1) / 2, 16.4, 0.8, z1 - z0 - 13, '#efe4cb');
    B.box('plain', c, 0, z0 + 13.8, 5, 7, 0.5, '#5c3d25');
    B.box('plain', c, 7, z0 + 13.7, 6, 0.7, 0.8, '#f3e9d3');
    solid(c - 8.2, z0 + 13.5, c + 8.2, z1);
    for (let i = -3; i < 4; i++)
      if (i) {
        tree(c + i * 9, 288, 0);
      }
    lamp(c - 9, 218, 0);
    lamp(c + 9, 218, 0);
  }
  function hotel(r) {
    // tall slab with ribbed ends, saw-tooth balconies and the golden crown
    square(r);
    const x = 556,
      z = 346,
      h = 78,
      hw = 9,
      hd = 22,
      st = '#ecd9b0';
    walls('ss', x - hw, z - hd, x + hw, z + hd, 5, h, 3.4, 11, '#f6e6c6');
    for (let q = -hd + 1.4; q < hd; q += 3.38)
      for (const s of [-1, 1]) {
        const a = x + s * hw,
          o = 1.5;
        B.quad(
          'hotel',
          [a, 5, z + q - 1.7],
          [a + s * o, 5, z + q + 1.2],
          [a + s * o, 5 + h, z + q + 1.2],
          [a, 5 + h, z + q - 1.7],
          [s, 0, -0.5],
          '#cfb98c',
        );
        B.quad(
          'hotel',
          [a, 5, z + q + 1.2],
          [a + s * o, 5, z + q + 1.2],
          [a + s * o, 5 + h, z + q + 1.2],
          [a, 5 + h, z + q + 1.2],
          [0, 0, 1],
          st,
        );
        for (let y = 6; y < 5 + h; y += 3) {
          B.quad(
            'tint',
            [a + s * 0.1, y + 0.5, z + q - 1.4],
            [a + s * (o + 0.04), y + 0.5, z + q + 1.1],
            [a + s * (o + 0.04), y + 2.2, z + q + 1.1],
            [a + s * 0.1, y + 2.2, z + q - 1.4],
            [s, 0, -0.5],
            '#7d8a88',
          );
          B.box('hotel', a + s * 0.8, y - 0.1, z + q - 0.2, 1.7, 0.18, 2.9, '#f0dfb8');
        }
      }
    for (const e of [-1, 1])
      for (const [dx, R, dz, top] of [
        [-6.2, 3.1, 1, 80],
        [0, 3, 4, 88],
        [6.2, 3.1, 1, 80],
      ]) {
        const px = x + dx,
          pz = z + e * (hd + dz);
        B.lathe(
          'hotel',
          px,
          pz,
          [
            [R, 5],
            [R, top],
            [0, top + 0.05],
          ],
          14,
          st,
          (i) => (i % 2 ? st : '#dcc797'),
        );
        for (let y = 8; y < top - 6; y += 14)
          for (const f of [-0.55, 0.55])
            B.box('strip', px + f * R * 0.6, y, pz + e * R * 0.985, 0.16, 10, 0.12, '#fff');
      }
    B.box('plain', x - 3, 0, z, 34, 5, 62, '#cbb891');
    B.box('plain', x - 3, 5, z, 36, 0.7, 64, '#e8d9b6');
    solid(x - 20, z - 31, x + 14, z + 31);
    for (let q = -28; q < 29; q += 3.5) B.box('tint', x - 20.1, 0.6, z + q, 0.2, 3.6, 2.8, '#9ab');
    // stepped cornice, then the crown: tall posts with globes and slats hanging in curves between them
    const ringP = (off) => {
      const p = [],
        a = hw + 1 + off,
        d = hd + 2 + off;
      for (let i = 0; i <= 10; i++) p.push([x - a, z - d + (2 * d * i) / 10]);
      for (let i = 1; i < 6; i++) {
        const t = (i / 6) * Math.PI;
        p.push([x - Math.cos(t) * a, z + d + Math.sin(t) * 4]);
      }
      for (let i = 0; i <= 10; i++) p.push([x + a, z + d - (2 * d * i) / 10]);
      for (let i = 1; i < 6; i++) {
        const t = (i / 6) * Math.PI;
        p.push([x + Math.cos(t) * a, z - d - Math.sin(t) * 4]);
      }
      return p;
    };
    for (const [off, y, H] of [
      [0.3, 80, 2],
      [1.6, 83.4, 2.6],
    ]) {
      const p = ringP(off);
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          n = [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z];
        B.quad('hotel', [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + H, b[1]], [a[0], y + H, a[1]], n, '#f4d894');
        B.quad('hotel', [a[0], y, a[1]], [b[0], y, b[1]], [x, y, z], [x, y, z], [0, -1, 0], '#c98a3a');
        B.quad('hotel', [a[0], y + H, a[1]], [b[0], y + H, b[1]], [x, y + H, z], [x, y + H, z], [0, 1, 0], '#b9a67c');
      });
    }
    B.box('hotel', x, 82, z, 17, 1.6, 48, '#6b5a3c');
    const p = ringP(0.7);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length],
        n = [a[0] - x, 0, a[1] - z];
      B.cyl('gold', a[0], 86, a[1], 0.26, 12, '#ffe0a0', 6, 0.1);
      B.lathe(
        'gold',
        a[0],
        a[1],
        [
          [0, 97.6],
          [0.5, 98.3],
          [0, 99],
        ],
        7,
        '#fff0c0',
      );
      B.lathe(
        'gold',
        a[0],
        a[1],
        [
          [0, 95.8],
          [0.38, 96.3],
          [0, 96.8],
        ],
        6,
        '#fff0c0',
      );
      for (let k = 0; k < 12; k++) {
        const t = (k + 0.5) / 12,
          w = (0.32 / 12) * 1.0,
          H = 5 + 5.6 * Math.pow(Math.abs(t * 2 - 1), 1.7),
          P = (q) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q],
          u = P(t - w),
          v = P(t + w),
          q0 = [u[0], 86, u[1]],
          q1 = [v[0], 86, v[1]],
          q2 = [v[0], 86 + H, v[1]],
          q3 = [u[0], 86 + H, u[1]];
        B.quad('gold', q0, q1, q2, q3, n, '#ffd987');
        B.quad(
          'gold',
          q0,
          q1,
          q2,
          q3,
          n.map((e) => -e),
          '#d9a640',
        );
      }
    });
    for (let q = -26; q < 27; q += 13) tree(r[0] + 11, z + q, 2);
  }
  function palace(r) {
    square(r, '#efe2d0');
    const x = 574,
      z = 458;
    B.box('conc', x - 1, 0, z, 46, 1, 66, '#cfc3ab');
    for (let i = 0; i < 3; i++) B.box('conc', x - 24.4 - i * 0.5, 0, z, 0.5, 0.8 - i * 0.25, 50, '#d8ccb4');
    solid(x - 19, z - 30, x + 23, z + 30);
    B.box('tint', x + 2, 1, z, 38, 9.4, 58, '#fff');
    for (let q = -28; q <= 28; q += 2.8) B.box('plain', x - 17.1, 1, z + q, 0.16, 9.4, 0.16, '#dfe9e8');
    for (const y of [4, 7.2]) B.box('plain', x - 17.1, y, z, 0.14, 0.14, 58, '#dfe9e8');
    for (const q of [-29.5, -10, 10, 29.5]) B.box('plain', x - 19, 0, z + q, 1.5, 10.6, 1.9, '#efe8da');
    B.box('gold', x, 10.4, z, 46, 4.4, 66, '#c08a3a');
    B.box('plain', x, 14.8, z, 47, 0.7, 67, '#efe4cc');
    B.box('plain', x, 10.1, z, 46.6, 0.35, 66.6, '#efe4cc');
    for (let q = -32.4; q <= 32.4; q += 1.35) B.box('plain', x - 23.15, 10.7, z + q, 0.35, 3.9, 0.5, '#ecdcb8');
    for (let q = -22; q <= 22; q += 1.35)
      for (const s of [-1, 1]) B.box('plain', x + q, 10.7, z + s * 33.15, 0.5, 3.9, 0.35, '#ecdcb8');
    // the poet on his red stone pedestal, at the end of Abay Avenue
    const mx = 524,
      mz = 424;
    B.box('conc', mx, Y, mz, 11, 0.3, 11, '#c9a48c');
    B.box('conc', mx, 0.44, mz, 9.4, 0.3, 9.4, '#d0ab92');
    for (let k = 0; k < 7; k++) {
      const w = 5.6 - k * 0.36,
        y = 0.74 + k * 1.05,
        n = 4 - (k > 3);
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          if (a && a < n - 1 && b && b < n - 1) continue;
          const u = w / n,
            o = (k % 2) * 0.06;
          B.box(
            'conc',
            mx - w / 2 + u * (a + 0.5),
            y,
            mz - w / 2 + u * (b + 0.5),
            u - 0.04 + rx() * 0.14,
            1.03,
            u - 0.04 + rx() * 0.14,
            ['#d08d76', '#dc9f88', '#c5806a', '#e3ac96'][(rx() * 4) | 0],
            'b',
          );
        }
    }
    B.box('plain', mx - 2.42, 4.4, mz, 0.1, 1.7, 1.3, '#5a5044');
    B.box('plain', mx, 8.05, mz, 2.5, 0.3, 2.5, '#3c423e');
    B.lathe(
      'plain',
      mx,
      mz,
      [
        [1.15, 8.3],
        [1.2, 9.2],
        [1.02, 11],
        [1.08, 12.4],
        [0.9, 13],
        [0.34, 13.3],
        [0.44, 13.7],
        [0.46, 14.2],
        [0.34, 14.6],
        [0, 14.75],
      ],
      14,
      '#5d6862',
      (i) => (i % 3 ? '#5d6862' : '#6b776f'),
    );
    for (const e of [-1, 1])
      B.lathe(
        'plain',
        mx - 0.15,
        mz + e * 1.02,
        [
          [0.2, 10.4],
          [0.3, 11.4],
          [0.26, 12.7],
          [0.05, 12.95],
        ],
        8,
        '#454d49',
      );
    solid(mx - 3, mz - 3, mx + 3, mz + 3);
    flowers(mx - 4, mz + 9, mx + 4, mz + 12);
    fountain(526, 462, 4);
    for (const q of [484, 496]) tree(530, q, 2);
  }
  function lowerStation(r) {
    // the gondola itself is in koktobe.js
    square(r, '#efe2d0');
    for (const [a, b, c, d] of [
      [516, 668, 552, 684],
      [562, 676, 590, 700],
      [516, 706, 552, 722],
    ])
      building('kh', a, b, c, d, 'w');
    for (const [a, b] of [
      [518, 545],
      [518, 612],
      [530, 612],
      [518, 640],
      [534, 640],
      [550, 645],
      [590, 545],
    ])
      tree(a, b, b > 600 ? 0 : 2);
    bench(530, 548, 0);
    bench(538, 548, 0);
    lamp(520, 552, 1.57);
    lamp(546, 604, 0);
  }
  function republic(r) {
    square(r, '#efe6da');
    const c = -50;
    B.box('conc', c, Y, 566, 18, 0.6, 18, '#b9ab97');
    B.box('conc', c, 0.7, 566, 11, 0.6, 11, '#c9bca6');
    B.cyl('conc', c, 1.3, 566, 2.2, 3, '#d8ccb6', 12);
    B.cyl('conc', c, 4.3, 566, 1.25, 22, '#e8ddc8', 12, 1);
    B.box('gold', c, 26.3, 566, 2.6, 0.5, 2.6, '#fff');
    solid(c - 5.5, 560.5, c + 5.5, 571.5);
    B.lathe(
      'gold',
      c,
      566,
      [
        [0.75, 26.8],
        [0.8, 27.8],
        [0.5, 28.6],
        [0.7, 29.6],
        [0.22, 30],
        [0.36, 30.5],
        [0.28, 30.9],
        [0, 32.2],
      ],
      8,
      '#fff',
    );
    for (const s of [-1, 1])
      B.quad(
        'gold',
        [c, 28, 566],
        [c, 28.8, 566],
        [c + s * 2.6, 30.4, 566.4],
        [c + s * 1.8, 28.6, 566.3],
        [0, 0, -1],
        '#ffe9b0',
      );
    // city hall up the hill
    walls('lm', c - 46, 662, c + 46, 700, 0, 26, 4, 26);
    solid(c - 46, 662, c + 46, 700);
    B.box('plain', c, 26, 681, 95, 1.6, 41, '#efe4cb');
    walls('lm', c - 18, 655, c + 18, 664, 0, 31, 4, 26);
    solid(c - 18, 655, c + 18, 664);
    B.box('plain', c, 31, 660, 38, 1.4, 12, '#efe4cb');
    for (let i = -4; i <= 4; i++) B.box('plain', c + i * 4, 0, 654, 1.1, 29, 1.1, '#f3ead6');
    B.cyl('plain', c, 32, 662, 0.14, 10, '#ddd', 6);
    B.box('plain', c + 2.2, 39, 662, 4, 2.4, 0.06, '#1aa6b8');
    for (const s of [-1, 1]) {
      fountain(c + s * 40, 560, 6);
      fountain(c + s * 75, 560, 6);
      B.box('grass', c + s * 58, Y, 610, 70, 0.25, 46, '#fff', 'b');
      flowers(c + s * 58 - 30, 588, c + s * 58 + 30, 591);
      for (let k = 0; k < 14; k++) tree(c + s * (30 + (k % 7) * 9.5), 604 + (k > 6 ? 20 : 0), k % 3 ? 2 : 0);
      for (const [a, w] of [[88, 28]]) building('ss', c + s * a - 14, 662, c + s * a + 14, 690, 'n');
    }
    B.box('conc', c, Y, 630, 18, 0.1, 40, '#e9dcc6', 'b');
    for (let q = 545; q < 640; q += 19) {
      lamp(c - 14, q, 1.57);
      lamp(c + 14, q, -1.57);
    }
  }
  function circus(r) {
    square(r, '#f1e2ce');
    const x = -785,
      z = 462;
    B.lathe(
      'plain',
      x,
      z,
      [
        [29, Y],
        [29, 1.2],
        [25, 1.2],
        [25, 8.5],
        [30, 9.2],
        [30, 10.6],
        [24, 11],
      ],
      28,
      '#e7dcc6',
    );
    B.lathe(
      'st4',
      x,
      z,
      [
        [25.1, 1.3],
        [25.1, 8.2],
      ],
      28,
      '#6b8596',
    );
    B.lathe(
      'plain',
      x,
      z,
      [
        [27, 10.8],
        [19, 14.5],
        [10, 20],
        [4.2, 25],
        [4.2, 27],
        [0, 29.5],
      ],
      28,
      '#c9443a',
      (i) => (i % 4 < 2 ? '#c8412f' : '#f1e4c8'),
    );
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 6.283;
      B.box('plain', x + Math.sin(a) * 27, Y, z + Math.cos(a) * 27, 0.7, 9.2, 0.7, '#f5ecd9');
    }
    solid(x - 21, z - 21, x + 21, z + 21);
    solid(x - 28, z - 11, x + 28, z + 11);
    solid(x - 11, z - 28, x + 11, z + 28);
    for (let i = 0; i < 6; i++) {
      tree(r[0] + 11, 420 + i * 16, 0);
      B.cyl('plain', x - 25 + i * 10, Y, 415, 0.07, 6, '#ddd', 5);
      B.box('plain', x - 24.3 + i * 10, 5, 415, 1.4, 0.9, 0.04, pick(['#d23c2e', '#e9b52d', '#1f8c9c']));
    }
  }
  function stadium(r) {
    square(r);
    const x = -655,
      z = 463;
    const oval = (a, b, y0, a2, b2, y1, c, mat = 'plain') => {
      for (let i = 0; i < 32; i++) {
        const t = (i / 32) * 6.283,
          u = ((i + 1) / 32) * 6.283,
          P = (q, A, C, y) => [x + Math.sin(q) * A, y, z + Math.cos(q) * C];
        B.quad(
          mat,
          P(t, a, b, y0),
          P(u, a, b, y0),
          P(u, a2, b2, y1),
          P(t, a2, b2, y1),
          a2 > a ? [-Math.sin(t), 1, -Math.cos(t)] : [Math.sin(t), 0.2, Math.cos(t)],
          typeof c === 'function' ? c(i) : c,
        );
      }
    };
    oval(39, 47, Y, 38.9, 46.9, 11, (i) => (i % 2 ? '#d9cfbd' : '#c4b8a2'));
    oval(26, 34, 1.4, 39, 47, 11, (i) => ['#c9803a', '#d9ab4a', '#3b7f8f', '#d9ab4a'][(i >> 1) % 4]);
    B.lathe(
      'plain',
      x,
      z,
      [
        [25.9, 0.3],
        [0, 0.3],
      ],
      24,
      '#b0553c',
    );
    B.flat('grass', x - 17, z - 26, x + 17, z + 26, 0.4, '#b8d890');
    solid(x - 28, z - 34, x + 28, z + 34);
    solid(x - 39, z - 18, x + 39, z + 18);
    solid(x - 17, z - 47, x + 17, z + 47);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const px = x + a * 34,
          pz = z + b * 41;
        B.cyl('plain', px, 0, pz, 0.7, 34, '#b8bcc0', 6, 0.4);
        B.box('lamp', px, 33, pz, 7, 4.5, 0.7, '#fff');
      }
  }
  function tsum(r) {
    fillPoly('pave', r, 7.6, Y, '#fff', 6);
    const x0 = -84,
      x1 = -16,
      z0 = -665,
      z1 = -616,
      c = -50;
    walls('md0', x0, z0, x1, z1, 0, 17, 5, 17, '#fff8ea');
    solid(x0, z0, x1, z1);
    B.box('plain', c, 17, (z0 + z1) / 2, 70, 1.4, 51, '#e3d8c4');
    for (let x = x0; x <= x1; x += 4.25) B.box('plain', x, 4.6, z1 + 0.4, 0.5, 12.4, 0.8, '#f4ead6');
    B.box('plain', c, 4, z1 + 1.6, 70, 0.6, 3.2, '#d2c4aa');
    B.box('gold', c, 18.4, z1, 0.6, 3, 0.6, '#fff');
    const k = SHOPS.length;
    B.box('plain', c, 18.4, z1 - 0.5, 22, 4, 0.5, '#a62c22');
  }

  /* tile the map, merging the special areas */
  const ix = (v) => xs.indexOf(v),
    iz = (v) => zs.indexOf(v);
  block(ix(300), iz(-600), ix(500), iz(-400));
  block(ix(-200), iz(520), ix(100), zs.length - 1);
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      if (done.has(i + ',' + j)) continue;
      if (xs[i] >= -400 && zs[j] === 520) block(i, j, i + 1, zs.length - 1);
      else block(i, j, i + 1, j + 1);
    }

  /* asphalt under everything, open along the river */
  for (const [a, b] of [
    [BX0, RIVER_X - 10],
    [RIVER_X + 10, BX1],
  ])
    for (let x = a; x < b; x += 100)
      for (let z = BZ0; z < BZ1; z += 100)
        B.flat('asph', x, z, Math.min(b, x + 100), Math.min(BZ1, z + 100), -0.005, '#fff', 5);
  for (const [a, b, c, d] of [
    [-2600, -2600, BX0, 2600],
    [BX1, -2600, 2600, 2600],
    [BX0, -2600, BX1, BZ0],
    [BX0, BZ1, BX1, 2600],
  ])
    B.flat('grass', a, b, c, d, -0.02, '#a9ab96', 9);

  /* the Vesnovka: concrete channel, water, little weirs, railings, bridges */
  const Rx = RIVER_X;
  for (let z = BZ0; z < BZ1; z += 50) {
    for (const s of [-1, 1])
      B.quad(
        'conc',
        [Rx + s * 10, Y, z],
        [Rx + s * 10, Y, z + 50],
        [Rx + s * 5.5, -2.9, z + 50],
        [Rx + s * 5.5, -2.9, z],
        [-s, 1, 0],
        '#cfcabd',
        [0, z / 5, 0, z / 5 + 10, 1, z / 5 + 10, 1, z / 5],
      );
    B.quad(
      'water',
      [Rx - 5.7, -2.5, z],
      [Rx + 5.7, -2.5, z],
      [Rx + 5.7, -2.5, z + 50],
      [Rx - 5.7, -2.5, z + 50],
      [0, 1, 0],
      '#fff',
      [0, z / 9, 1.6, z / 9, 1.6, z / 9 + 50 / 9, 0, z / 9 + 50 / 9],
    );
    B.box('conc', Rx, -2.9, z + 25, 11.4, 0.62, 1, '#b8b3a6');
    for (let k = 0; k < 9; k++)
      B.box('foam', Rx + rr(-5, 5), -2.5, z + 23.6 + rr(-1, 0.4), rr(0.6, 1.8), rr(0.05, 0.28), rr(0.4, 1.4), '#fff');
    for (let k = 0; k < 6; k++)
      B.box(
        'conc',
        Rx + rr(-5, 5),
        -2.8,
        z + rr(0, 50),
        rr(0.4, 1),
        rr(0.4, 0.75),
        rr(0.4, 1),
        pick(['#8d8a82', '#777470', '#a19c90']),
      );
  }
  const cuts = EW.filter((s) => s.a < Rx && s.b > Rx);
  let zz = BZ0;
  for (const s of [...cuts, { p: BZ1, hw: 0 }]) {
    const a = zz,
      b = s.p - s.hw;
    for (const q of [-1, 1]) {
      const x = Rx + q * 9.8;
      B.box('plain', x, 1.05, (a + b) / 2, 0.09, 0.09, b - a, '#4a6a5c');
      B.box('plain', x, 0.55, (a + b) / 2, 0.06, 0.06, b - a, '#4a6a5c');
      for (let z = a; z <= b; z += 2.5) B.box('plain', x, Y, z, 0.1, 0.98, 0.1, '#4a6a5c');
    }
    if (s.hw) {
      B.flat('asph', Rx - 10, b, Rx + 10, s.p + s.hw, -0.005, '#fff', 5);
      B.quad(
        'conc',
        [Rx - 10, -0.7, b],
        [Rx + 10, -0.7, b],
        [Rx + 10, -0.7, s.p + s.hw],
        [Rx - 10, -0.7, s.p + s.hw],
        [0, -1, 0],
        '#888',
      );
      for (const q of [-1, 1]) {
        const z = s.p + q * (s.hw - 0.2);
        B.box('conc', Rx, -0.75, z, 20.4, 1, 0.5, '#cdc7b9');
        B.box('plain', Rx, 1.1, z, 20, 0.14, 0.16, '#4a6a5c');
        for (let x = -9.6; x <= 9.7; x += 1.2) B.box('plain', Rx + x, 0.25, z, 0.09, 0.85, 0.09, '#4a6a5c');
        for (const e of [-1, 1]) B.box('conc', Rx + e * 10, 0, z, 0.7, 1.6, 0.7, '#d9d2c2');
      }
    }
    zz = s.p + s.hw;
  }
  for (const z of [BZ0, BZ1]) B.box('conc', Rx, -3, z, 21, 4.4, 1.5, '#a9a497');
  for (let z = BZ0 + 25; z < BZ1; z += 25)
    for (const s of [-1, 1])
      if (!onBridge(Rx, z) && !onBridge(Rx, z + 6) && !onBridge(Rx, z - 6))
        bench(Rx + s * 14.4, z, s > 0 ? -1.57 : 1.57);

  /* Bukhar Zhyrau: the green alley down the middle */
  const bl = [BX0, -840, Rx, -600, -500, -400];
  for (let i = 0; i < bl.length - 1; i++) {
    const a = bl[i] + (i === 0 ? 0 : bl[i] === Rx ? 10 : 13),
      b = bl[i + 1] - (bl[i + 1] === Rx ? 10 : 13),
      r = [a, 642, b, 658];
    curb(r, 3);
    ring('conc', r, 0, 0.3, Y, '#e4dfd4', 3);
    ring('grass', r, 0.3, 5.4, Y, '#fff', 3);
    fillPoly('pave', r, 5.4, Y, '#f3e2cf', 3);
    for (let x = a + 6; x < b - 4; x += 8) {
      tree(x, 644.6, 0, 1.05);
      tree(x, 655.4, 0, 1.05);
    }
    for (let x = a + 10; x < b - 6; x += 16) {
      bench(x, 648, 0);
      bench(x + 5, 652, 3.14);
      lamp(x + 2, 647.2, 0);
    }
    flowers(a + 4, 645.8, a + 12, 647);
    flowers(b - 12, 653, b - 4, 654.2);
  }

  /* markings, crossings, signs, signals */
  const exists = (s, v) => v > s.a && v < s.b;
  for (const n of NS)
    for (const e of EW)
      if (!n.river && (exists(n, e.p - 1) || exists(n, e.p + 1)) && (exists(e, n.p - 1) || exists(e, n.p + 1)))
        intersections.push({ x: n.p, z: e.p, n, e });
  for (const s of NS) {
    if (s.river || s.walk) continue;
    for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i],
        b = zs[i + 1];
      if (!exists(s, (a + b) / 2)) continue;
      if (!s.tram)
        B.quad(
          'dash',
          [s.p - 0.08, 0.012, a + 14],
          [s.p + 0.08, 0.012, a + 14],
          [s.p + 0.08, 0.012, b - 14],
          [s.p - 0.08, 0.012, b - 14],
          [0, 1, 0],
          '#fff',
          [0, 0, 1, 0, 1, 12, 0, 12],
        );
    }
  }
  for (const s of EW) {
    if (s.blvd) continue;
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i],
        b = xs[i + 1];
      if (!exists(s, (a + b) / 2) || s.tram) continue;
      B.quad(
        'dash',
        [a + 14, 0.012, s.p - 0.08],
        [a + 14, 0.012, s.p + 0.08],
        [b - 14, 0.012, s.p + 0.08],
        [b - 14, 0.012, s.p - 0.08],
        [0, 1, 0],
        '#fff',
        [0, 0, 1, 0, 1, 12, 0, 12],
      );
    }
  }
  const all = [...NS, ...EW],
    plate = (x, y, z, i, alongX) => {
      const u = (i % 2) / 2,
        v1 = 1 - ((i >> 1) * 72) / 1024,
        v0 = v1 - 72 / 1024,
        w = 0.95;
      for (const s of [1, -1]) {
        const o = 0.03 * s;
        alongX
          ? B.quad(
              'plates',
              [x - w * s, y, z + o],
              [x + w * s, y, z + o],
              [x + w * s, y + 0.3, z + o],
              [x - w * s, y + 0.3, z + o],
              [0, 0, s],
              '#fff',
              [u, v0, u + 0.5, v0, u + 0.5, v1, u, v1],
            )
          : B.quad(
              'plates',
              [x + o, y, z + w * s],
              [x + o, y, z - w * s],
              [x + o, y + 0.3, z - w * s],
              [x + o, y + 0.3, z + w * s],
              [s, 0, 0],
              '#fff',
              [u, v0, u + 0.5, v0, u + 0.5, v1, u, v1],
            );
      }
    };
  for (const q of intersections) {
    const { x, z, n, e } = q,
      H = e.hw,
      W = n.hw;
    for (const s of [-1, 1]) {
      if (exists(n, z + s * 20)) {
        const c = z + s * (H + 4.4);
        B.quad(
          'zebra',
          [x - W, 0.014, c - 1.7],
          [x + W, 0.014, c - 1.7],
          [x + W, 0.014, c + 1.7],
          [x - W, 0.014, c + 1.7],
          [0, 1, 0],
          '#fff',
          [0, 0, 11, 0, 11, 1, 0, 1],
        );
      }
      if (exists(e, x + s * 20) && !e.blvd) {
        const c = x + s * (W + 4.4);
        B.quad(
          'zebra',
          [c - 1.7, 0.014, z - H],
          [c - 1.7, 0.014, z + H],
          [c + 1.7, 0.014, z + H],
          [c + 1.7, 0.014, z - H],
          [0, 1, 0],
          '#fff',
          [0, 0, 11, 0, 11, 1, 0, 1],
        );
      }
    }
    const px = x + W + 2.1,
      pz = z + H + 5;
    if (!(x === 400 && z < -400)) {
      B.cyl('plain', px, 0, pz, 0.05, 3.3, '#8b9096', 6);
      plate(px, 2.9, pz, all.indexOf(e), true);
      plate(px, 2.55, pz, all.indexOf(n), false);
    }
  }
  for (const s of NS)
    if (!s.river && !s.walk)
      for (let z = s.a + 45; z < s.b; z += 100)
        if (z < BZ1 - 10)
          B.quad(
            'man',
            [s.p + 1.2, 0.013, z],
            [s.p + 1.95, 0.013, z],
            [s.p + 1.95, 0.013, z + 0.75],
            [s.p + 1.2, 0.013, z + 0.75],
            [0, 1, 0],
          );
  for (const s of EW)
    if (!s.blvd)
      for (let x = s.a + 52; x < s.b; x += 100)
        if (Math.abs(x - RIVER_X) > 14)
          B.quad(
            'man',
            [x, 0.013, s.p - 2],
            [x + 0.75, 0.013, s.p - 2],
            [x + 0.75, 0.013, s.p - 1.25],
            [x, 0.013, s.p - 1.25],
            [0, 1, 0],
          );
  for (const r of blocks)
    for (const [x, z, e] of [
      [r[0], (r[1] + r[3]) / 2 + 9, 0],
      [(r[0] + r[2]) / 2 - 9, r[3], 1],
    ]) {
      e
        ? B.box('plain', x, 0.005, z + 0.28, 0.9, 0.02, 0.42, '#2e2d2c', 'b')
        : B.box('plain', x - 0.28, 0.005, z, 0.42, 0.02, 0.9, '#2e2d2c', 'b');
    }
  B.build(M, world);
}
let _rx = 991;
const rx = () => (_rx = (_rx * 1664525 + 1013904223) >>> 0) / 4294967296;

export {
  DRESS,
  plaster,
  part,
  glass,
  lit,
  SLOPE,
  RIVER_X,
  NS,
  EW,
  BX0,
  BX1,
  BZ0,
  BZ1,
  LANDMARKS,
  rnd,
  rr,
  pick,
  col,
  CHUNK,
  Batch,
  canvasTex,
  rt,
  U,
  dress,
  makeMaterials,
  HASH,
  solid,
  pushOut,
  onBridge,
  onRoad,
  details,
  blocks,
  trees,
  lamps,
  benches,
  intersections,
  buildCity,
};
