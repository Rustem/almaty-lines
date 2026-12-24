/* Almaty Lines - "what is this building?", for the owner. Only there when the address has ?tap: a click or a short tap on a
   building shows its address, map id, use, floors and year, and whether each is known, the owner's word or guessed. "Copy" puts
   it into one line to send. What is known comes from tools/osm/cards.py (public/data/cards.json); no name of a business. */
import * as THREE from 'three';
import { H } from './map.js';
import { YEAR } from './era.js';
import { el, say, seen } from './ui.js';
import './tap.css';

const USES = ['flats', 'house', 'office', 'shop', 'hotel', 'public building', 'shed or other'],
  HOW = ['guessed', 'known', 'your word'],
  REACH = 500;
const corners = (c, p) => {
  const a = [];
  for (let i = 0; i < p.length; i += 2) a.push([c.x + p[i] / 10, c.z + p[i + 1] / 10]);
  return a;
};
/* foot and top of the walls, as house() in facades.js builds them */
function heights(q, r) {
  const h = r.map((p) => H(p[0], p[1])),
    lo = Math.min(...h),
    mid = lo + (Math.max(...h) - lo) * 0.85;
  return [q.b ? mid + q.b : lo - 0.4, mid + q.h];
}
function inside(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0])
      c = !c;
  return c;
}
/* The first building on the ray from o along d. Walls are merged into shared meshes, so the outlines of the map are asked. */
export function pick(chunks, o, d) {
  let best = null,
    near = REACH;
  for (let t = 2; t < near; t += 2) if (o.y + d.y * t < H(o.x + d.x * t, o.z + d.z * t) - 0.3) near = t; // the ground hides what is behind
  for (const c of chunks) {
    if (!c.d) continue;
    for (const q of c.d.buildings) {
      const r = corners(c, q.p);
      let lo, top;
      const hit = (t) => {
        if (!(t > 0.1 && t < near)) return;
        if (top === undefined) [lo, top] = heights(q, r);
        const y = o.y + d.y * t;
        if (y < lo - 0.01 || y > top + 0.01) return;
        near = t;
        best = q;
      };
      for (let i = 0; i < r.length; i++) {
        const a = r[i],
          b = r[(i + 1) % r.length],
          ex = b[0] - a[0],
          ez = b[1] - a[1],
          k = d.x * ez - d.z * ex;
        if (Math.abs(k) < 1e-9) continue;
        const s = ((a[0] - o.x) * d.z - (a[1] - o.z) * d.x) / k;
        if (s >= 0 && s <= 1) hit(((a[0] - o.x) * ez - (a[1] - o.z) * ex) / k);
      }
      // from above, through the roof
      if (d.y < 0 && Math.hypot(r[0][0] - o.x, r[0][1] - o.z) < REACH) {
        [lo, top] = heights(q, r);
        const t = (top - o.y) / d.y;
        if (inside(r, o.x + d.x * t, o.z + d.z * t)) hit(t);
      }
    }
  }
  return best;
}

/* everything about one building in plain words */
export function describe(cards, chunks, q) {
  const own = cards.c[q.id] || [-1, '', 7, 0, 0, '', 0],
    whole = own[7] || q.id,
    parts = [];
  for (const c of chunks)
    for (const b of c.d?.buildings || []) if (b.id === whole || cards.c[b.id]?.[7] === whole) parts.push([c, b]);
  const floors = parts.map((p) => p[1].l),
    lo = Math.min(...floors),
    hi = Math.max(...floors),
    [s, n, use, how, sure, year, dated] = own,
    was = q.was ? 0 : null; // another building stood here in the year shown: all of it is a guess
  return {
    id: whole,
    parts,
    address: s < 0 ? 'No address on the map' : `${cards.s[s]} ${n || '(no number)'}`,
    use: [was === 0 ? 'an earlier building' : USES[use - 1], was ?? how],
    floors: [lo === hi ? `${lo}` : `${lo} to ${hi}`, was ?? sure],
    year: year && was === null ? [`${year}`, dated] : ['unknown', null],
  };
}
export const line = (a) =>
  [
    a.address,
    a.id,
    `${a.use[0]} (${HOW[a.use[1]]})`,
    `${a.floors[0]} ${a.floors[0] === '1' ? 'floor' : 'floors'} (${HOW[a.floors[1]]})`,
    a.year[1] === null ? 'year unknown' : `year ${a.year[0]} (${HOW[a.year[1]]})`,
    `seen in ${YEAR}`,
  ].join(' | ');

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const t = el('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

export async function startTap({ G, cam, scene, canvas, city }) {
  const loaded = fetch('data/cards.json').then((r) => r.json()),
    title = el('h2'),
    id = el('p', '.id'),
    rows = ['Use', 'Floors', 'Year'].map((k) => [el('dt', '', k), el('dd', '', el('span'), el('i'))]),
    button = el('button', '.copy', 'Copy'),
    shut = el('button', '.shut', '×'),
    box = el('aside', 'tapcard', shut, title, id, el('dl', '', ...rows.flat()), button);
  shut.setAttribute('aria-label', 'Close');
  box.hidden = true;
  document.body.append(box);
  const glow = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({
      color: 0xffc400,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );
  glow.visible = glow.frustumCulled = false;
  scene.add(glow);
  const mark = (parts) => {
    const v = [];
    for (const [c, q] of parts) {
      const r = corners(c, q.p),
        [lo, top] = heights(q, r);
      r.forEach(([x, z], i) => {
        const [u, w] = r[(i + 1) % r.length];
        v.push(x, lo, z, u, lo, w, u, top, w, x, lo, z, u, top, w, x, top, z);
      });
    }
    glow.geometry.dispose();
    glow.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    glow.visible = true;
  };
  const close = () => {
    seen(box, false);
    glow.visible = false;
  };
  shut.onclick = close;
  let text = '';
  button.onclick = async () => say(button, (await copy(text)) ? 'Copied' : 'Could not copy');
  const ray = new THREE.Raycaster(),
    at = new THREE.Vector2();
  /* x, y in pixels of the page; resolves to what is shown, or null */
  G.tapAt = async (x, y) => {
    const cards = await loaded,
      k = canvas.getBoundingClientRect(),
      chunks = [...city().c.values()];
    cam.updateMatrixWorld();
    ray.setFromCamera(at.set(((x - k.left) / k.width) * 2 - 1, 1 - ((y - k.top) / k.height) * 2), cam);
    const q = pick(chunks, ray.ray.origin, ray.ray.direction);
    if (!q) return (close(), null);
    const a = describe(cards, chunks, q);
    text = line(a);
    say(title, a.address);
    say(id, `Map id ${a.id}`);
    [a.use, a.floors, a.year].forEach(([v, how], i) => {
      const [span, tag] = rows[i][1].children;
      say(span, v);
      say(tag, HOW[how] || '');
      tag.className = 'h' + how;
    });
    say(button, 'Copy');
    seen(box, true);
    mark(a.parts);
    return { ...a, parts: a.parts.length, text };
  };
  // a tap is short and stays in its place; anything else is walking or looking round
  const down = new Map();
  canvas.addEventListener(
    'pointerdown',
    (e) => G.started && down.set(e.pointerId, [e.clientX, e.clientY, e.timeStamp]),
  );
  addEventListener('pointerup', (e) => {
    const d = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (!d || e.timeStamp - d[2] > 350 || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 8) return;
    G.tapAt(e.clientX, e.clientY);
  });
  addEventListener('pointercancel', (e) => down.delete(e.pointerId));
}
