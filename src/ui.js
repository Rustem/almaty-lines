/* Almaty Lines - small helpers for everything written on the screen: the HUD, the guide and the city map. */
import { KINDS, inkOf } from './kinds.js';
import { lang, tr } from './lang.js';

export const $ = (id) => document.getElementById(id);
/* el('b', 'name', ...inside) makes an element with that id, or with a class if the name begins with a dot */
export function el(tag, name, ...inside) {
  const e = document.createElement(tag);
  if (name) name[0] === '.' ? (e.className = name.slice(1)) : (e.id = name);
  e.append(...inside);
  return e;
}
/* both touch the page only when something changes */
export const say = (e, t) => {
  if (e.textContent !== t) e.textContent = t;
};
export const seen = (e, on) => {
  if (e.hidden === !!on) e.hidden = !on;
};
/* the colours of a kind of transport on an element */
export function dye(e, kind) {
  e.style.background = KINDS[kind].color;
  e.style.color = inkOf(kind);
}
/* a line's number in its colour */
export function badge([kind, text]) {
  const e = el('i', '.bdg', text);
  dye(e, kind);
  return e;
}
/* measures as one says them */
export const metres = (d) =>
  d < 100
    ? tr('m', { n: Math.max(5, Math.round(d / 5) * 5) })
    : d < 950
      ? tr('m', { n: Math.round(d / 10) * 10 })
      : tr('km', { n: (d / 1000).toFixed(1).replace('.', lang() === 'en' ? '.' : ',') });
export const seconds = (t) => tr('s', { n: Math.max(5, Math.round(t / 5) * 5) });
export const minutes = (t) => tr('min', { n: Math.max(1, Math.round(t / 60)) });
export const speed = (v) => tr('kmh', { n: Math.round(Math.abs(v) * 3.6) });
