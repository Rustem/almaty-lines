/* Almaty Lines - what the guide shows on the screen: the "Nearest stop" button, the sheet with stops or steps, the
   banner at the top edge while guiding, and the strip with the line on board. Everything is made once; afterwards only
   words change. What is in it is decided in index.js. */
import { KINDS } from '../kinds.js';
import { page, tr } from '../lang.js';
import { $, badge, dye, el, say, seen } from '../ui.js';
import './guide.css';

export const ui = {};

/* an element whose text page() of lang.js writes */
function word(e, key) {
  e.dataset.t = key;
  return e;
}
export function buildScreen({ nearest, end, start, close }) {
  const hud = $('hud');
  ui.hud = hud;
  ui.near = word(el('button', 'near'), 'near');
  ui.near.onclick = nearest;
  $('mapo').after(ui.near);

  // the banner
  ui.arrow = el('div', 'gway');
  ui.arrow.innerHTML =
    '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 2.5 20 13h-5v8.5H9V13H4z" fill="currentColor"/></svg>';
  ui.num = el('b', 'gnum');
  ui.gt = el('div', 'gt');
  ui.gs = el('div', 'gs');
  ui.stop = el('button', 'gx', '×');
  ui.stop.dataset.tLabel = 'guide.stop';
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
  ui.nl = el('span');
  ui.no2 = el('small'); // the second name of the next stop, where there is room
  ui.strip = el('div', 'strip', el('div', 'shead', ui.no, ui.end, el('div', 'snext', ui.nl, ' ', ui.nx, ui.no2)), row);
  ui.strip.hidden = true;
  hud.append(el('div', 'gtop', ui.strip, ui.banner));

  // the sheet
  ui.title = el('h2');
  ui.sub = el('p');
  const x = el('button', 'shx', '×');
  x.dataset.tLabel = 'close';
  x.onclick = close;
  ui.rows = el('div', 'shr');
  ui.go = word(el('button', 'shgo'), 'start');
  ui.go.onclick = () => start(false);
  ui.walk = word(el('button', 'shwalk'), 'walk.instead');
  ui.walk.onclick = () => start(true);
  ui.sheet = el('section', 'sheet', el('header', '', ui.title, x), ui.sub, ui.rows, el('div', 'shb', ui.walk, ui.go));
  ui.sheet.hidden = true;
  hud.append(ui.sheet);
  page(hud);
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
/* room to break a long word between two syllables, for the narrow names under the dots: Pal-ace, School-children */
const V = 'aeiouyаеёиоуыэюяәіөұү',
  C = `[^\\s\\-«»hьъй${V}]`,
  SYLLABLE = new RegExp(`[${V}](?=${C}[${V}])|[${V}]${C}[ьъ]?(?=${C})`, 'gi');
const soft = (t) =>
  t.replace(/[^\s-]{9,}/g, (w) => w.replace(SYLLABLE, (v, i) => (i > 0 && i < w.length - 4 ? v + '\u00ad' : v)));
let was = '';
/* the strip: { kind, no, end, stops: [{ name, metro, off }] five at most, now: index of the next one, at: standing there } */
export function strip(o) {
  seen(ui.strip, !!o);
  ui.hud.classList.toggle('lined', !!o);
  if (!o) return;
  const key = tr('strip.next') + o.no + o.end + o.now + o.at + o.stops.map((s) => s.name + !!s.off).join('|');
  if (key === was) return;
  was = key;
  say(ui.no, o.no);
  dye(ui.no, o.kind);
  ui.strip.style.setProperty('--line', KINDS[o.kind].color);
  say(ui.end, '→ ' + o.end);
  say(ui.nl, tr(o.at ? 'strip.now' : 'strip.next'));
  say(ui.nx, o.stops[o.now]?.name || '');
  say(ui.no2, o.stops[o.now]?.other || '');
  ui.dots.forEach(({ li, n, m }, i) => {
    const s = o.stops[i];
    seen(li, !!s);
    if (!s) return;
    say(n, soft(s.name));
    seen(m, s.metro);
    li.className = (i < o.now ? 'past ' : i === o.now ? 'now ' : '') + (s.off ? 'off' : '');
  });
}
export const near = (on) => seen(ui.near, on);
