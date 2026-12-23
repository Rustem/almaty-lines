/* Almaty Lines - every place on the city map that one can go to, as one list for the map, the search and the tests.
   A point: { kind, id, name, x, z, yaw?, lines?, kinds, text?, aka } where kind is one of KINDS and lines are
   [{ kind, no, color }]. For arrive.js it also carries what it is made of: way (metro entrance), row (bicycles or
   scooters), stop, or sx, sz (the view chosen for a sight). */
import { map, nameOf, streetName } from './map.js';
import { stops, towards } from './transport.js';
import { rows, waiting } from './bikes.js';
import { METRO } from './metro/index.js';
import { KT } from './koktobe.js';

/* label: the filter button; one: what its card says */
export const KINDS = {
  sight: { label: 'Sights', one: 'Sight', color: '#1f2a30' },
  metro: { label: 'Metro', one: 'Metro entrance', color: '#c8232c' },
  tram: { label: 'Tram', one: 'Tram stop', color: '#a87d00' },
  trolley: { label: 'Trolleybus', one: 'Trolleybus stop', color: '#2b6fb0' },
  bus: { label: 'Bus', one: 'Bus stop', color: '#1d8a35' },
  bike: { label: 'Bicycles', one: 'Bicycles', color: '#0b7a86' },
  scooter: { label: 'Scooters', one: 'Scooters', color: '#cf4f0a' },
  gondola: { label: 'Gondola', one: 'Gondola station', color: '#6b3fa0' },
};
const bare = (t) => (t || '').replace(/улица|проспект|бульвар| (Street|Avenue|Boulevard)$/gi, '').trim();

let list = null;
export function points(sights) {
  if (list) return list;
  list = [];
  const add = (kind, id, name, x, z, more) => list.push({ kind, id, name, x, z, kinds: [kind], aka: [], ...more });
  /* sights, with the two ends of the gondola among them */
  for (const l of sights) {
    const s = map.sights.reduce((a, q) =>
        Math.hypot(q.x - l.x, q.z - l.z) < Math.hypot(a.x - l.x, a.z - l.z) ? q : a,
      ),
      same = Math.hypot(s.x - l.x, s.z - l.z) < 90 ? Object.values(s.n) : [];
    add(l.id === 'gondola' ? 'gondola' : 'sight', l.id, l.n, l.x, l.z, {
      sx: l.sx,
      sz: l.sz,
      yaw: l.yaw,
      top: !!l.top,
      text: l.t,
      aka: [...(l.aka || []), ...same],
    });
  }
  {
    // on the paving of the summit, looking at the cabins that come in
    const [x, z] = KT.B;
    add('gondola', 'gondola-top', 'Kok-Tobe upper station', x, z, {
      sx: x + KT.d[0] * 13 + KT.r[0] * 7,
      sz: z + KT.d[1] * 13 + KT.r[1] * 7,
      top: true,
      text: `The ${KT.name} back down to the city leaves from here.`,
      aka: ['Кок-Тобе', 'Көк-Төбе'],
    });
  }
  METRO.WAYS.forEach((w) => {
    const n = w.st.n;
    add('metro', `metro-${n.en}-${w.d.ref}`, `${n.en} metro, entrance ${w.d.ref}`, w.x, w.z, {
      way: w,
      st: w.st,
      yaw: w.yaw,
      aka: [n.ru, n.kk, `Metro ${n.en}`],
    });
  });
  /* stops: those that share a shelter are one point. They take the spelling of the street sign where one is named
     after a street, and are found by its former and present names too */
  const streets = new Map(map.names.map((n, i) => [bare(n[1]).toLowerCase(), nameOf(i)])),
    shelters = [];
  stops.forEach((s, i) => {
    const line = { kind: s.path.line, no: s.path.S.no, color: s.path.S.color },
      shared =
        s.quiet &&
        shelters.find((q) => Math.cos(q.stop.yaw - s.yaw) > 0.5 && Math.hypot(q.stop.cx - s.cx, q.stop.cz - s.cz) < 20);
    if (shared) {
      if (!shared.lines.some((l) => l.no === line.no && l.kind === line.kind)) shared.lines.push(line);
      if (!shared.kinds.includes(line.kind)) shared.kinds.push(line.kind);
      return;
    }
    const n = streets.get(bare(s.ru).toLowerCase());
    add(line.kind, 'stop-' + i, n ? bare(n.en) : s.name, s.signX, s.signZ, {
      stop: s,
      ru: n?.ru,
      lines: [line],
      aka: [s.name, s.ru, s.kk, n?.old, n?.now].filter(Boolean),
    });
    shelters.push(list.at(-1));
  });
  rows.forEach((r, i) => {
    let name;
    add(r.k === 'scooter' ? 'scooter' : 'bike', `${r.k}-${i}`, '', r.x, r.z, { row: r, yaw: r.yaw });
    // the street is looked up when somebody asks
    Object.defineProperty(list.at(-1), 'name', {
      enumerable: true,
      get: () =>
        (name ??= `${{ scooter: 'Scooters', city: 'City bicycles', own: 'Bicycle rack' }[r.k]}, ${streetName(r.x, r.z)?.en || 'Almaty'}`),
    });
  });
  return list;
}
/* are its scooters out? They are put away for the winter */
export const shown = (p, G) => p.kind !== 'scooter' || !G.winter;
/* "Tram stop · tram 4, 6" */
export function what(p, G) {
  if (p.row) {
    const n = waiting(p.row, G).length,
      w = { scooter: 'scooter', city: 'city bicycle', own: 'bicycle' }[p.row.k];
    return n ? `${n} ${w}${n > 1 ? 's' : ''} here now` : 'None here just now; one will be brought back';
  }
  if (!p.lines) return p.top && p.kind === 'sight' ? 'Sight · hilltop park' : KINDS[p.kind].one;
  const on = p.kinds.map((k) => {
    const n = p.lines.filter((l) => l.kind === k).map((l) => l.no);
    return `${KINDS[k].one}, line${n.length > 1 ? 's' : ''} ${n.join(' and ')}`;
  });
  // the side of the street matters: the stops across from each other have the same name
  return `${on.join(' · ')} · towards ${towards(p.stop)}`;
}
