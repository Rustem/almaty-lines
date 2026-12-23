/* Almaty Lines - what the guide shows on the screen: the "Nearest stop" button, the sheet with stops or steps, the
   banner at the top edge while guiding, and the strip with the line on board. Everything is made once; afterwards only
   words change. What is in it is decided in index.js. */
import { LOOK } from './times.js';
import './guide.css';

const $ = (id) => document.getElementById(id);
export function el(tag, id, ...inside) {
  const e = document.createElement(tag);
  if (id) id[0] === '.' ? (e.className = id.slice(1)) : (e.id = id);
  e.append(...inside);
  return e;
}
export const say = (e, t) => {
  if (e.textContent !== t) e.textContent = t;
};
const seen = (e, on) => {
  if (e.hidden === !!on) e.hidden = !on;
};
export const ui = {};

export function buildScreen({ nearest, end, start, close }) {
  const hud = $('hud');
  ui.hud = hud;
  ui.near = el('button', 'near', 'Nearest stop');
  ui.near.onclick = nearest;
  $('mini').after(ui.near);

  // the banner
  ui.arrow = el('div', 'gway');
  ui.arrow.innerHTML =
    '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 2.5 20 13h-5v8.5H9V13H4z" fill="currentColor"/></svg>';
  ui.num = el('b', 'gnum');
  ui.gt = el('div', 'gt');
  ui.gs = el('div', 'gs');
  ui.stop = el('button', 'gx', '×');
  ui.stop.setAttribute('aria-label', 'Stop guiding');
  ui.stop.onclick = end;
  const words = el('div', 'gw', ui.gt, ui.gs);
  words.setAttribute('role', 'status');
  ui.banner = el('div', 'guide', ui.arrow, ui.num, words, ui.stop);
  ui.banner.hidden = true;

  // the strip
  ui.no = el('b', 'sno');
  ui.end = el('span', 'send');
  ui.dots = [];
  const row = el('ol', 'sdots');
  for (let i = 0; i < 5; i++) {
    const n = el('span'),
      m = el('i', '', 'M'),
      li = el('li', '', n, m);
    ui.dots.push({ li, n, m });
    row.append(li);
  }
  ui.nx = el('strong');
  ui.nl = el('span', '', 'Next');
  ui.strip = el('div', 'strip', el('div', 'shead', ui.no, ui.end, el('div', 'snext', ui.nl, ' ', ui.nx)), row);
  ui.strip.hidden = true;
  hud.append(el('div', 'gtop', ui.strip, ui.banner));

  // the sheet
  ui.title = el('h2');
  ui.sub = el('p');
  const x = el('button', 'shx', '×');
  x.setAttribute('aria-label', 'Close');
  x.onclick = close;
  ui.rows = el('div', 'shr');
  ui.go = el('button', 'shgo', 'Start');
  ui.go.onclick = () => start(false);
  ui.walk = el('button', 'shwalk', 'Walk instead');
  ui.walk.onclick = () => start(true);
  ui.sheet = el('section', 'sheet', el('header', '', ui.title, x), ui.sub, ui.rows, el('div', 'shb', ui.walk, ui.go));
  ui.sheet.hidden = true;
  hud.append(ui.sheet);
}
/* a line's number in its colour, as [kind, text] */
export function badge([k, t]) {
  const e = el('i', '.bdg', t);
  e.style.background = LOOK[k].c;
  e.style.color = LOOK[k].ink || '#fff';
  return e;
}
/* rows of the sheet: { badges, title, sub, right, pick } */
export function rows(l) {
  ui.rows.replaceChildren(
    ...l.map((r, i) => {
      const b = el('span', '.rb', ...r.badges.map(badge)),
        t = el('span', '.rt', el('b', '', r.title), el('small', '', r.sub)),
        w = el('strong', '', r.right || ''),
        e = el(r.pick ? 'button' : 'div', '.row', b, t, w);
      if (r.pick) e.onclick = r.pick;
      r.live = (sub, right) => {
        say(t.lastChild, sub);
        say(w, right);
      };
      e.dataset.i = i + 1;
      return e;
    }),
  );
}
export function sheet(on, title, sub, go, walk) {
  seen(ui.sheet, on);
  ui.hud.classList.toggle('sheeted', !!on);
  if (!on) return;
  say(ui.title, title);
  say(ui.sub, sub || '');
  seen(ui.sub, !!sub);
  seen(ui.go, go);
  seen(ui.walk, walk);
}
/* num: a figure instead of the arrow, or '' */
export function banner(on, title, sub, num = '') {
  seen(ui.banner, on);
  ui.hud.classList.toggle('guiding', !!on);
  if (!on) return;
  say(ui.gt, title);
  say(ui.gs, sub || '');
  say(ui.num, num);
  seen(ui.num, !!num);
  seen(ui.arrow, !num);
}
let turned = 0;
/* the arrow of the banner: radians to the right of straight ahead; null: nothing to point at */
export function point(a) {
  const e = ui.arrow;
  if ((a === null) !== e.classList.contains('here')) e.classList.toggle('here', a === null);
  if (a === null || Math.abs(a - turned) < 0.04) return;
  turned = a;
  e.firstChild.style.transform = `rotate(${a.toFixed(2)}rad)`;
}
let was = '';
/* the strip: { kind, no, end, stops: [{ name, metro, off }] five at most, now: index of the next one, at: standing there } */
export function strip(o) {
  seen(ui.strip, !!o);
  ui.hud.classList.toggle('lined', !!o);
  if (!o) return;
  const key = o.no + o.end + o.now + o.at + o.stops.map((s) => (s ? s.name + !!s.off : '')).join('|');
  if (key === was) return;
  was = key;
  say(ui.no, o.no);
  ui.no.style.background = ui.strip.style.borderColor = LOOK[o.kind].c;
  ui.no.style.color = LOOK[o.kind].ink || '#fff';
  ui.strip.style.setProperty('--line', LOOK[o.kind].c);
  say(ui.end, '→ ' + o.end);
  say(ui.nl, o.at ? 'Now at' : 'Next');
  say(ui.nx, o.stops[o.now]?.name || '');
  ui.dots.forEach(({ li, n, m }, i) => {
    const s = o.stops[i];
    seen(li, !!s);
    if (!s) return;
    say(n, s.name);
    seen(m, s.metro);
    li.className = (i < o.now ? 'past ' : i === o.now ? 'now ' : '') + (s.off ? 'off' : '');
  });
}
export const near = (on) => seen(ui.near, on);
