/* The words of the game, without a browser: node tools/check_words.mjs
   The three language files must hold the same keys with the same {gaps}, be written in their own letters, and be all that
   the code asks for: no text may be typed into src/ or index.html, and none may lie about unused. */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)),
  bad = [],
  W = {};
for (const l of ['en', 'ru', 'kk']) W[l] = (await import(`${ROOT}src/lang/${l}.js`)).default;
const table = JSON.parse(readFileSync(`${ROOT}data/facts/names.json`, 'utf8')).places;
const gaps = (t) =>
  [...new Set([...t.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]).filter((k) => k[0] !== '@'))].sort().join();
const plain = (t) => t.replace(/\{[^}]+\}/g, ' ');
for (const l of ['ru', 'kk']) {
  for (const k in W.en) if (!(k in W[l])) bad.push(`${l}.js has no ${k}`);
  for (const k in W[l]) {
    if (!(k in W.en)) bad.push(`${l}.js has ${k}, en.js does not`);
    else if (gaps(W[l][k]) !== gaps(W.en[k])) bad.push(`${l} ${k}: other gaps than in English`);
    // keys of the keyboard are the only Latin letters
    const latin = plain(W[l][k])
      .match(/[A-Za-z]+/g)
      ?.filter((w) => !/^(WASD|Shift|[A-Z])$/.test(w));
    if (latin?.length) bad.push(`${l} ${k}: Latin letters: ${latin}`);
    if (l === 'ru' && /[әғқңөұүһі]/i.test(plain(W[l][k]))) bad.push(`ru ${k}: Kazakh letters`);
    if (l === 'kk' && plain(W[l][k]).length > 40 && !/[әғқңөұүһі]/i.test(plain(W[l][k])))
      bad.push(`kk ${k}: is this Kazakh?`);
  }
}
for (const [l, all] of Object.entries(W))
  for (const [k, t] of Object.entries(all)) {
    if (l === 'en' && /[а-яё]/i.test(t)) bad.push(`en ${k}: Cyrillic letters`);
    for (const m of t.matchAll(/\{@([\w-]+)/g)) if (!table[m[1]]) bad.push(`${l} ${k}: no place ${m[1]} in the table`);
  }

/* what the code asks for: whole keys, and beginnings that are completed while it runs */
const files = readdirSync(`${ROOT}src`, { recursive: true }).filter((f) => f.endsWith('.js') && !f.startsWith('lang'));
let code = readFileSync(`${ROOT}index.html`, 'utf8');
for (const f of files) code += readFileSync(`${ROOT}src/${f}`, 'utf8');
const quoted = new Set([...code.matchAll(/['"`]([\w.]+)['"`]/g)].map((m) => m[1])),
  begun = [...code.matchAll(/['"`]([a-z]+(?:\.[a-z]+)*\.)(?:['"`]|\$\{)/g)].map((m) => m[1]);
for (const m of code.matchAll(/(?:\btr\(|data-t(?:-label|-hint)?=)['"]([\w.]+[\w])['"]/g))
  if (!(m[1] in W.en)) bad.push(`the code asks for ${m[1]}, which no language has`);
for (const k in W.en)
  if (!quoted.has(k) && !quoted.has(k.replace(/\.old$/, '')) && !begun.some((b) => k.startsWith(b)))
    bad.push(`${k} is not used`);
/* texts typed into the page */
const html = readFileSync(`${ROOT}index.html`, 'utf8')
  .replace(/<(head|script)[\s\S]*?<\/\1>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '');
for (const t of html
  .replace(/<[^>]*>/g, '\n')
  .split('\n')
  .map((t) => t.trim()))
  if (/\p{L}{2}/u.test(t) && !['Almaty Lines', 'OpenStreetMap contributors'].includes(t))
    bad.push(`index.html: typed text “${t}”`);
for (const m of html.matchAll(/(?:aria-label|placeholder|title)="([^"]+)"/g))
  bad.push(`index.html: typed label “${m[1]}”`);
/* and into the messages */
for (const f of files) {
  const s = readFileSync(`${ROOT}src/${f}`, 'utf8');
  for (const m of s.matchAll(/\b(?:toast|banner|say|txt|twoLines|again)\([^;]*?(['"`])(\p{Lu}\p{Ll}+[^'"`]*)\1/gu))
    bad.push(`${f}: typed text “${m[2]}”`);
}
for (const b of bad) console.log('  FAIL ' + b);
console.log(`${Object.keys(W.en).length} texts in three languages, ${bad.length} errors`);
process.exit(bad.length ? 1 : 0);
