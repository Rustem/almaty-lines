/* Almaty Lines - every place on the city map that one can go to, as one list for the map, the search and the tests.
   A point: { kind, id, name, other, x, z, yaw?, lines?, kinds, text?, aka() } where kind is one of KINDS and lines are
   [{ kind, no }]. name, other (the second name, in small letters) and text follow the language; aka() gives every name
   for the search. For arrive.js it also carries what it is made of: way (metro entrance), row (bicycles or scooters),
   stop, or sx, sz (the view chosen for a sight). */
import { KINDS } from './kinds.js';
import { tr } from './lang.js';
import { streetAt } from './map.js';
import { everyName, label, nameOf } from './names.js';
import { stops } from './transport.js';
import { rows, waiting } from './bikes.js';
import { METRO } from './metro/index.js';
import { KT } from './koktobe.js';

let list = null;
export function points(sights) {
  if (list) return list;
  list = [];
  const add = (kind, id, words, x, z, more) =>
    list.push(
      Object.defineProperties(
        { kind, id, x, z, kinds: [kind], aka: () => [], ...more },
        {
          name: { enumerable: true, get: words.name },
          other: { enumerable: true, get: words.other || (() => '') },
          text: { enumerable: true, get: words.text || (() => '') },
        },
      ),
    );
  /* sights, with the two ends of the gondola among them */
  for (const l of sights)
    add(
      l.id === 'gondola' ? 'gondola' : 'sight',
      l.id,
      { name: () => l.n, other: () => l.o, text: () => l.t },
      l.x,
      l.z,
      { sx: l.sx, sz: l.sz, yaw: l.yaw, top: !!l.top, aka: () => l.keys.flatMap(everyName) },
    );
  {
    // on the paving of the summit, looking at the cabins that come in
    const [x, z] = KT.B;
    add(
      'gondola',
      'gondola-top',
      {
        name: () => tr('gondola.top', { n: nameOf('koktobe') }),
        text: () => tr(KT.old ? 'gondola.top.old' : 'gondola.top.text'),
      },
      x,
      z,
      {
        sx: x + KT.d[0] * 13 + KT.r[0] * 7,
        sz: z + KT.d[1] * 13 + KT.r[1] * 7,
        top: true,
        aka: () => everyName('koktobe'),
      },
    );
  }
  METRO.WAYS.forEach((w) =>
    add(
      'metro',
      `${w.st.key}-${w.d.ref}`,
      { name: () => tr('metro.entrance', { n: nameOf(w.st.key), r: w.d.ref }) },
      w.x,
      w.z,
      {
        way: w,
        st: w.st,
        yaw: w.yaw,
        aka: () => everyName(w.st.key).flatMap((n) => [n, `Metro ${n}`]),
      },
    ),
  );
  /* stops: signs that share a shelter are one point, as on the stop card */
  stops.forEach((s, i) => {
    if (s.group[0] !== s) return;
    const lines = [...new Map(s.group.map(({ path: p }) => [p.line + p.S.no, { kind: p.line, no: p.S.no }])).values()];
    add(s.path.line, 'stop-' + i, { name: () => s.name, other: () => label(s.key, 'short').other }, s.signX, s.signZ, {
      stop: s,
      lines,
      kinds: [...new Set(lines.map((l) => l.kind))],
      aka: () => everyName(s.key),
    });
  });
  rows.forEach((r, i) => {
    let key; // the street is looked up when somebody asks
    const name = () => tr('row.' + r.k, { n: nameOf((key ??= streetAt(r.x, r.z)) || 'city', 'full') });
    add(r.k === 'scooter' ? 'scooter' : 'bike', `${r.k}-${i}`, { name }, r.x, r.z, { row: r, yaw: r.yaw });
  });
  return list;
}
/* are its scooters out? They are put away for the winter */
export const shown = (p, G) => p.kind !== 'scooter' || !G.winter;
/* "Tram stop, lines 4 and 6 · to Orbita" */
export function what(p, G) {
  if (p.row) {
    const n = waiting(p.row, G).length;
    return n ? tr(`row.${p.row.k}.${n > 1 ? 'n' : 1}`, { n }) : tr('row.none');
  }
  if (!p.lines) return p.top && p.kind === 'sight' ? tr('one.top') : KINDS[p.kind].one;
  const on = p.kinds.map((k) => {
    const n = p.lines.filter((l) => l.kind === k).map((l) => l.no);
    return tr(n.length > 1 ? 'one.lines' : 'one.line', { kind: KINDS[k].one, n: n.join(tr('and')) });
  });
  // the side of the street matters: the stops across from each other have the same name
  return `${on.join(' · ')} · ${tr('to', { n: [...new Set(p.stop.group.map((s) => s.to))].join(', ') })}`;
}
