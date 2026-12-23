/* Almaty Lines - the year the city is shown in. Chosen on the title screen or with ?year=1992, fixed until reload.
   What belongs to a year comes from data/facts/eras.json through tools/osm/eras.py (public/data/eras.json). */
import { map, net } from './map.js';

export const ERAS = [
  { year: 2026, label: 'Now', t: 'The city of today.' },
  { year: 2000, label: '2000', t: 'Old and foreign cars share the streets. Most glass towers are not built yet.' },
  {
    year: 1992,
    label: '1990–95',
    t: 'Boxy cars and kiosks, dim lamps, Lenin on the old square and many old street names.',
  },
];
const asked = typeof location === 'undefined' ? 0 : +new URLSearchParams(location.search).get('year');
export const YEAR = asked >= 1900 && asked <= 2100 ? asked : 2026;
/* does something with optional from / to years exist now? `to` is the first year it is gone */
export const stands = (o) => !(o.from > YEAR) && !(o.to <= YEAR);
/* the choice nearest to the year shown */
export const ERA = ERAS.reduce((a, e) => (Math.abs(e.year - YEAR) < Math.abs(a.year - YEAR) ? e : a));

/* How the streets of the time look, as shares of today: all estimated, from the sources in docs/research/eras.md.
   cars, parked; poles: lamp posts, lit: how many of them burn, light: how strongly; windows: light in the houses;
   kiosks: chance of one at a street corner */
export const THEN = {
  2026: { cars: 1, parked: 1, poles: 1, lit: 1, light: 1, windows: 1, kiosks: 0 },
  2000: { cars: 0.65, parked: 0.6, poles: 0.9, lit: 0.85, light: 0.85, windows: 0.85, kiosks: 0.07 },
  1992: { cars: 0.35, parked: 0.35, poles: 0.75, lit: 0.6, light: 0.5, windows: 0.65, kiosks: 0.14 },
}[ERA.year];

const era = { b: {}, s: {}, p: [] };
/* before the game is built, after the map is there; today's city needs nothing */
export async function loadEra() {
  if (YEAR >= ERAS[0].year) return;
  const r = await fetch('data/eras.json');
  if (!r.ok) throw new Error(`The old city did not load (${r.status})`);
  Object.assign(era, await r.json());
  // every sign, plate and map label reads map.names: [kk, ru, en, old names, what it is called today]
  map.names = map.names.map((n) => {
    const s = era.s[n[1].toLowerCase()];
    return s && s[0] > YEAR ? [s[1], s[1], s[2], '', n[2]] : n;
  });
  // stops are named after the street they stand at, mostly without the word for street
  const bare = (t) => t.replace(/улица|проспект|бульвар| (Street|Avenue|Boulevard)$/gi, '').trim(),
    then = new Map(
      Object.entries(era.s)
        .filter(([, s]) => s[0] > YEAR)
        .map(([k, s]) => [bare(k), [bare(s[1]), bare(s[1]), bare(s[2])]]),
    );
  for (const l of net.lines) for (const s of l.stops) s[0] = then.get(bare(s[0][1]).toLowerCase()) || s[0];
}
/* is this footprint (OpenStreetMap id) not built yet? */
export const unbuilt = (id) => era.b[id]?.[0] > YEAR;
/* a chunk's buildings as they were: later ones are left out, or replaced by what stood there. Changes the chunk. */
export function buildingsThen(d) {
  const keep = [];
  for (const q of d.buildings) {
    if (!unbuilt(q.id)) {
      keep.push(q);
      continue;
    }
    const was = era.b[q.id][1];
    if (was && !(was.until <= YEAR)) keep.push({ ...q, b: undefined, r: undefined, n: undefined, ...was, was: 1 });
    else plot(q, d.trees);
  }
  d.buildings = keep;
}
/* a few trees where nothing stands yet, inside the footprint (estimated) */
function plot(q, trees) {
  const p = q.p,
    X = p.filter((_, i) => i % 2 === 0),
    Z = p.filter((_, i) => i % 2),
    x0 = Math.min(...X),
    x1 = Math.max(...X),
    z0 = Math.min(...Z),
    z1 = Math.max(...Z);
  for (let x = x0 + 50, i = 0; x < x1 - 20; x += 110)
    for (let z = z0 + 50; z < z1 - 20; z += 110, i++) {
      const u = x + ((i * 37) % 50) - 25,
        v = z + ((i * 53) % 50) - 25;
      if (i % 5 === 3 || !inside(p, u, v)) continue;
      if (trees.every((t) => Math.abs(t[0] - u) + Math.abs(t[1] - v) > 45))
        trees.push([Math.round(u), Math.round(v), i % 7 ? 0 : 1]);
    }
}
function inside(p, x, z) {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
    if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
}
/* the sights of the time: those not built yet are left out, some had another name */
export const placesThen = (list) =>
  list.flatMap((l) => {
    const w = era.p.find((p) => p.id === l.id && p.until > YEAR);
    return !stands(l) || w?.gone ? [] : [w ? { ...l, ...w, n: w.name, t: w.text } : l];
  });

/* ---------- choosing ---------- */
const SPOT = 'almaty-lines-spot';
/* open the same page in another year; `spot` [x, z, yaw] is where to stand, to see the same corner then and now */
export function travel(year, spot) {
  const u = new URL(location.href);
  year === ERAS[0].year ? u.searchParams.delete('year') : u.searchParams.set('year', year);
  try {
    if (spot) sessionStorage.setItem(SPOT, JSON.stringify(spot));
  } catch (e) {}
  location.assign(u);
}
export function arrive() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SPOT) || 'null');
    sessionStorage.removeItem(SPOT);
    return Array.isArray(s) && s.length === 3 && s.every(Number.isFinite) ? s : null;
  } catch (e) {
    return null;
  }
}
/* fill `box` with one button per period; `spot()` gives the place to come back to */
export function eraButtons(box, spot) {
  box.replaceChildren(
    ...ERAS.map((e) => {
      const b = document.createElement('button');
      b.textContent = e.label;
      b.dataset.year = e.year;
      b.setAttribute('aria-pressed', e === ERA);
      b.onclick = () => e !== ERA && travel(e.year, spot?.());
      return b;
    }),
  );
}
