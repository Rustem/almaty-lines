/* Almaty Lines - what every street, stop and sight is called in the year shown. The one source is data/facts/names.json;
   tools/osm/names.py makes the slim copy that is read here and decides, by the rules in the table, which name is large
   and which small. A place is known by its key everywhere else; names are asked for when they are written, so that they
   follow the language. */
import { ERA } from './era.js';
import { lang, nameWith, tr } from './lang.js';

const table = { places: {}, sights: {}, metro: {} };
let small = new Map(); // key + language + form -> what label() gave
export async function loadNames() {
  const r = await fetch('data/names.json');
  if (!r.ok) throw new Error(`The names did not load (${r.status})`);
  Object.assign(table, await r.json());
  small = new Map();
}
/* [large, small] periods of a place in the year shown; either can be missing */
function pair(key) {
  const p = table.places[key];
  if (!p) throw new Error(`No name for ${key}`);
  return p.v[ERA.year].map((i) => p.p[i] ?? null);
}
/* the forms of a period: [name in full, without the word for street, the official title] */
const part = (f, form) => (form === 'full' ? f[0] : form === 'title' ? f[2] || f[0] : f[1] || f[0]);
/* { name, other, once, lang }: the name of the year, the second name in small letters ("once Lenin Avenue", "today Dostyk
   Avenue"; '' if there is none), and that name alone. form: 'full' as on a sign, 'short' for stops and lists.
   Where the table has no Kazakh name, the whole label is Russian: one label never mixes languages.
   Where the name of the time is not known, today's name stands there and says so: it never passes for the old one. */
export function label(key, form = 'full', want = lang()) {
  const id = key + want + form;
  let o = small.get(id);
  if (o) return o;
  const [a, b] = pair(key),
    l = (a || b)[want] ? want : 'ru',
    today = b && b === table.places[key].p.at(-1),
    one = a ? part(a[l], form) : '',
    two = b?.[l] ? part(b[l], form) : '';
  const second = two && two !== one ? tr(today ? 'today' : 'once', { n: two }, l) : '';
  small.set(
    id,
    (o = { name: one || second, other: one ? second : '', today, once: second && two, known: !!a, lang: l }),
  );
  return o;
}
export const nameOf = (key, form = 'short') => label(key, form).name;
/* several places under one name, such as a square and the building on it */
export function labels(keys, form = 'full') {
  const all = keys.map((k) => label(k, form));
  if (all.length === 1) return all[0];
  const two = all.filter((o) => o.once);
  return {
    name: all.map((o) => o.name).join(' · '),
    other: two.length ? tr(two[0].today ? 'today' : 'once', { n: two.map((o) => o.once).join(' · ') }) : '',
  };
}
nameWith((key, form = 'full', l) => (table.places[key] ? label(key, form, l).name : '…')); // not there yet

/* the name on a sign that stands in the street, in one language; '' where it is not known */
export function signOf(key, l, form = 'full') {
  const f = pair(key)[0]?.[l];
  return f ? part(f, form) : '';
}
/* every name a place has or had, in all languages, for the search */
export function everyName(key) {
  const { p, also = [] } = table.places[key],
    out = new Set(also);
  for (const q of p) for (const l of ['en', 'ru', 'kk']) for (const n of q[l] || []) if (n) out.add(n);
  return [...out];
}
/* the keys of a sight of places.js and of a metro station of data/facts/metro-line.json */
export const sightKey = (id) => table.sights[id];
export const metroKey = (kk) => table.metro[kk];
export const isStreet = (key) => !!table.places[key].t;
