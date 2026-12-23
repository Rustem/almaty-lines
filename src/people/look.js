/* Almaty Lines - who the people are: age, build, face, hair and what they wear in summer and winter.
   The mix follows docs/research/people.md: ages from statistics, clothes seen in 2024 photos; shares marked E there are
   estimates. Ordinary people of a mixed city; nobody is modelled after a real person. */
import { YEAR } from '../era.js';

export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/* skin with the hair colours that go with it */
const FACES = [
  [30, '#d9a988', ['#1b1614', '#1f1814', '#241a15']],
  [22, '#cf9b78', ['#17130f', '#1f1814']],
  [12, '#bd8662', ['#17130f', '#1c1613']],
  [18, '#e3b99c', ['#3a281c', '#2a1e17', '#6b4a2f']],
  [12, '#ecc7ae', ['#8a6440', '#a98455', '#4a3323', '#7a3f26']],
  [6, '#c69170', ['#17130f', '#2a1e17']],
];
const DARK = ['#22252b', '#2b2f36', '#2c3445', '#3a3d41', '#474b52', '#26324a', '#40392f', '#4a4f42', '#5a4a3c'],
  LIGHT = ['#e9e6df', '#f0efeb', '#d9cdb8', '#cfd6dc', '#c9c2b4'],
  TOPS = [
    '#eeedea',
    '#f3f2ef',
    '#24262a',
    '#2a2d33',
    '#d8ccb8',
    '#8fa3b8',
    '#6f7f6a',
    '#a9b9c9',
    '#7b3b3f',
    '#c9b4a0',
  ].concat(['#39506e', '#b7c4b1', '#d9b3a8', '#5b5e63', '#c7a24e']),
  JEANS = ['#2f3e55', '#3f5672', '#5d7690', '#22283a', '#7f95aa'],
  TROUSERS = ['#23252a', '#2b2e35', '#4a4740', '#8d8269', '#b8ab93', '#3d4238', '#1f2738'],
  SHOES = ['#e6e5e1', '#d4d4d2', '#1e1f21', '#2a2725', '#8a8d90', '#4a3527'],
  BRIGHT = ['#b5322c', '#d9a82f', '#e8e2d2', '#4f7fa8', '#7d9a5b', '#c98a9b', '#c9b48f'],
  BAGS = ['#1f2125', '#2a2c33', '#4b3a2c', '#7a5a3a', '#39506e', '#5a5d52', '#7d3a35', '#c8b79a'],
  DRESS = ['#2b2f3d', '#7f9a8a', '#c9a6a0', '#e4dccb', '#4d6a86', '#7a3b42', '#d8c79a', '#8d86a8'];

/* the children, so that no two look alike: age, girl, hair, summer top, legs and what they are, winter coat and hat.
   Invented, like everybody here */
const KIDS = [
  [5, 1, 'tail', '#e3b53f', '#e3b53f', 'dress', '#c99a2e', '#c98a9b'],
  [9, 1, 'long', '#4f8fc0', '#7f95aa', 'shorts', '#7a4a78', '#c9c2b4'],
  [4.4, 0, 'short', '#d8574a', '#2b2e35', 'shorts', '#2f5f95', '#b5322c'],
  [11.2, 0, 'crop', '#eeedea', '#3f5672', '', '#2b3350', '#4f7fa8'],
  [10, 1, 'braid', '#6fa07a', '#39506e', 'skirt', '#a8322c', '#e8e2d2'],
  [7, 0, 'crop', '#e08a45', '#5d7690', 'shorts', '#4d7a5a', '#d9a82f'],
  [6.3, 1, 'bob', '#d98fa6', '#d98fa6', 'dress', '#c56f86', '#4a4d52'],
  [12.3, 0, 'short', '#33425f', '#b8ab93', 'shorts', '#4b4d52', '#22252b'],
  [12, 1, 'tail', '#9a8fbd', '#23252a', '', '#8fa3b8', '#6b3b3b'],
];

/* kind: 'child', 'parent' (walks with a child or a pram), 'grand' (the same, older), 'student' or nothing.
   kid: which of KIDS a child is */
export function look(seed, kind = '', kid = seed) {
  const r = random(seed * 7919 + 13),
    pick = (a) => a[(r() * a.length) | 0],
    odds = (list) => {
      let q = r() * list.reduce((s, x) => s + x[0], 0);
      return list.find((x) => (q -= x[0]) <= 0) || list[0];
    },
    K = KIDS[kid % KIDS.length],
    draw = r(),
    woman = kind === 'child' ? !!K[1] : draw < (/parent|grand/.test(kind) ? 0.75 : 0.52),
    u = r(),
    age =
      kind === 'child'
        ? K[0]
        : kind === 'parent'
          ? 26 + u * 16
          : kind === 'grand'
            ? 62 + u * 8
            : kind === 'student'
              ? 16 + u * 7
              : u < 0.09
                ? 13 + r() * 5
                : u < 0.47
                  ? 18 + r() * 12
                  : u < 0.86
                    ? 31 + r() * 29
                    : 61 + r() * 17,
    child = age < 13,
    old = age > 60,
    [, skin, hairs] = odds(FACES);
  let h = child ? 1.02 + (age - 5) * 0.066 : woman ? 1.62 + (r() + r() - 1) * 0.1 : 1.745 + (r() + r() - 1) * 0.11;
  if (old) h -= 0.05;
  if (age >= 13 && age < 16) h -= 0.07;
  // girth: 1 is slim; it grows with age for some
  const wide = child ? 0.98 + r() * 0.08 : 0.95 + r() * 0.12 + (age > 30 ? r() * r() * 0.32 : 0),
    grey = age > 48 ? Math.min(1, (age - 48) / 22 + r() * 0.3) : 0,
    p = {
      seed,
      woman,
      age,
      child,
      old,
      h,
      wide,
      skin,
      hair: pick(hairs),
      grey,
      face: r(),
      eye: r(),
      jaw: r(),
      brow: r(),
    };
  p.style = child
    ? K[2]
    : woman
      ? old
        ? pick(['bob', 'bun', 'short2', 'scarf'])
        : odds([
            [36, 'long'],
            [24, 'tail'],
            [16, 'bob'],
            [12, 'bun'],
            [7, 'braid'],
            [5, 'scarf'],
          ])[1]
      : old
        ? pick(['short', 'bald', 'crop', 'cap'])
        : odds([
            [44, 'short'],
            [30, 'crop'],
            [16, 'side'],
            [age > 38 ? 9 : 0, 'bald'],
            [8, 'cap'],
          ])[1];
  p.beard = !woman && age > 24 && r() < 0.16;
  p.glasses = r() < (old ? 0.4 : 0.14);
  const now = YEAR >= 2008,
    b = r();
  p.bag =
    kind === 'child'
      ? age > 6.5 && r() < 0.6
        ? 'pack'
        : ''
      : kind === 'student' || age < 30
        ? b < (now ? 0.42 : 0.12)
          ? 'pack'
          : b < 0.68
            ? woman
              ? 'shoulder'
              : now
                ? 'cross'
                : ''
            : ''
        : woman
          ? b < 0.55
            ? 'shoulder'
            : b < 0.78
              ? 'carrier'
              : ''
          : b < 0.16
            ? 'pack'
            : b < 0.34
              ? 'carrier'
              : b < 0.44
                ? 'case'
                : '';
  p.bagC = pick(BAGS);
  p.carrierC = pick(['#e9e7e0', '#d8d9d5', '#c9b48f', '#7d9a8d']);
  p.phone = now && !child && r() < (old ? 0.1 : 0.42);

  // ---- summer
  const wide2 = now && age < 45 && r() < 0.45, // loose trousers are what the 2024 photos show on the young
    denim = r() < 0.45,
    s = (p.summer = {
      legs: denim ? pick(JEANS) : pick(TROUSERS),
      cut: wide2 ? 1.32 : woman && r() < 0.4 ? 0.9 : 1.05,
      top: pick(TOPS),
      shoes: old ? pick(SHOES.slice(2)) : pick(SHOES),
      sleeve: 0.52,
      wear: 'tee',
    });
  const q = r();
  if (child) {
    [, , , s.top, s.legs] = K;
    if (K[5] === 'dress') Object.assign(s, { wear: 'dress', skirt: 0.62 });
    else if (K[5] === 'skirt') Object.assign(s, { skirt: 0.55, tuck: true });
    else s.shorts = K[5] === 'shorts';
  } else if (woman) {
    if (q < 0.27) Object.assign(s, { wear: 'dress', skirt: old ? 0.8 : 0.62 + r() * 0.3, top: pick(DRESS) });
    else if (q < 0.4) Object.assign(s, { skirt: 0.6 + r() * 0.32, legs: pick(DRESS.concat(TROUSERS)), tuck: true });
    else if (q < 0.62) Object.assign(s, { wear: 'shirt', sleeve: 1, top: pick(LIGHT.concat('#a9b9c9')) });
    else s.tuck = r() < 0.4;
  } else {
    if (old || q < 0.3)
      Object.assign(s, {
        wear: 'shirt',
        sleeve: r() < 0.5 ? 0.55 : 1,
        top: pick(LIGHT.concat('#8fa3b8', '#a9b9c9', '#a8a08c')),
        legs: pick(TROUSERS),
        cut: 1.08,
      });
    else if (q < 0.45 && age < 45) s.shorts = true;
    else if (q < 0.57) Object.assign(s, { wear: 'open', sleeve: 1, over: pick(DARK.concat('#6f7f6a', '#8d8269')) });
  }
  if (p.style === 'scarf') Object.assign(s, { sleeve: 1, shorts: false, skirt: s.skirt && 0.9 });
  p.scarfC = pick(['#c9b8a2', '#7d8a99', '#b99a9a', '#e3dccd', '#4a5568', '#8d9a80']);

  // ---- winter
  const c = r(),
    w = (p.winter = {
      legs: r() < 0.5 ? pick(JEANS.slice(0, 2).concat('#1f2430')) : pick(TROUSERS.slice(0, 3)),
      cut: wide2 ? 1.3 : woman ? 0.95 : 1.1,
      shoes: pick(['#1d1d1f', '#26211d', '#3b2a1f', '#5b4531', '#d9d6cf']),
      boots: woman ? r() < 0.75 : r() < 0.4,
      sleeve: 1,
      thick: 1,
      top: r() < 0.17 ? pick(BRIGHT) : pick(DARK),
    });
  w.wear = child
    ? 'puffer'
    : woman
      ? c < 0.32
        ? 'longpuffer'
        : c < 0.62
          ? 'coat'
          : c < 0.9
            ? 'puffer'
            : 'parka'
      : c < 0.52
        ? 'puffer'
        : c < 0.68
          ? 'coat'
          : c < 0.9
            ? 'parka'
            : 'longpuffer';
  if (child) w.top = K[6];
  if (w.wear === 'coat' && r() < 0.5) w.top = pick(['#8c7355', '#2c3a33', '#4b4d52', '#1f2126', '#a89a86', '#33405a']);
  if (p.style === 'scarf') w.hat = 'scarf';
  else {
    const k = r();
    w.hat = child || old ? 'beanie' : k < 0.42 ? 'beanie' : k < 0.62 ? 'hood' : '';
    if (old && !woman && k < 0.35) w.hat = 'fur'; // the ear-flap hat, worn tied up
  }
  w.hatC = r() < 0.25 ? pick(BRIGHT) : pick(['#22252b', '#4a4d52', '#5a5648', '#c9c2b4', '#2b3350', '#6b3b3b']);
  if (child) w.hatC = K[7];
  w.neck = r() < 0.5 ? pick(['#8a8d90', '#b9ab95', '#5c2f33', '#33405a', '#2b2d31', '#c9c2b4']) : '';
  w.gloves = r() < 0.55 ? pick(['#1c1d20', '#2b2523', '#4a4d52']) : '';
  return p;
}
