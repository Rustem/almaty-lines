/* Almaty Lines - the language of everything on the screen: English, Russian or Kazakh, one file each in src/lang/.
   tr('key', { n }) gives a text of the language chosen; index.html names its texts in data-t. Signs that stand in the
   streets do not follow the player: they are in the languages of their year (see src/names.js). */
import en from './lang/en.js';
import ru from './lang/ru.js';
import kk from './lang/kk.js';

export const LANGS = { en: 'English', ru: 'Русский', kk: 'Қазақша' };
const SAVE = 'almaty-lines-lang',
  WORDS = { en, ru, kk },
  known = (l) => (l && LANGS[l] ? l : ''),
  asked = typeof location === 'undefined' ? '' : known(new URLSearchParams(location.search).get('lang')); // for tools/
let now = asked || kept() || guess(),
  place = (key) => key; // names.js: a place by its key
const listeners = [];

function kept() {
  try {
    return known(localStorage.getItem(SAVE));
  } catch (e) {
    return '';
  }
}
/* the first of the browser's languages that the game speaks */
function guess() {
  if (typeof navigator === 'undefined') return 'en';
  for (const l of navigator.languages || [navigator.language || '']) {
    const k = known(l.slice(0, 2).toLowerCase());
    if (k) return k;
  }
  return 'en';
}
export const lang = () => now;
export function setLang(l) {
  if (!known(l) || l === now) return;
  now = l;
  try {
    localStorage.setItem(SAVE, l);
  } catch (e) {}
  // a page opened with ?lang= keeps the new choice when the year is changed
  if (asked) {
    const u = new URL(location.href);
    u.searchParams.delete('lang');
    history.replaceState(null, '', u);
  }
  page();
  for (const f of listeners) f();
}
/* called after every change of the language, for texts that are not written again by themselves */
export const onLang = (f) => listeners.push(f);
export const nameWith = (f) => (place = f);

/* a text with its {gaps} filled; {@key} and {@key:title} are names of places. `l`: another language than the chosen one */
export function tr(key, q, l = now) {
  const t = WORDS[l][key];
  if (t === undefined) {
    console.error('no text', key);
    return key;
  }
  return t.includes('{')
    ? t.replace(/\{(@?)([\w-]+)(?::(\w+))?\}/g, (_, at, k, form) => (at ? place(k, form, l) : (q?.[k] ?? '')))
    : t;
}
/* the page itself: data-t is the text of an element, data-t-label what a screen reader says, data-t-hint a placeholder */
export function page(root = document) {
  document.documentElement.lang = now;
  for (const e of root.querySelectorAll('[data-t]')) e.textContent = tr(e.dataset.t);
  for (const e of root.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', tr(e.dataset.tLabel));
  for (const e of root.querySelectorAll('[data-t-hint]')) e.placeholder = tr(e.dataset.tHint);
}
/* fill `box` with one button per language, each in its own words */
export function langButtons(box) {
  box.replaceChildren(
    ...Object.entries(LANGS).map(([l, name]) => {
      const b = document.createElement('button');
      b.textContent = name;
      b.lang = l;
      b.dataset.lang = l;
      b.onclick = () => setLang(l);
      return b;
    }),
  );
  const press = () => {
    for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.lang === now);
  };
  press();
  onLang(press);
}
