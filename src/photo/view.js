/* Almaty Lines - what comes after the shutter: the picture with Share and Save, and the album "My photos".
   A file is always ready before its buttons can be pressed, because a phone lets a page share only straight from a tap. */
import { $, el, say, seen } from '../ui.js';
import { fileName, fontsFor, framed, jpeg, preview, sized } from './frame.js';
import { canShare, save, share } from './share.js';
import * as store from './store.js';
import { T, written } from './words.js';

const ui = {},
  out = document.createElement('canvas'); // the picture with its strip
let now = null, // the photo on the screen: { place, year, at, id, base (canvas, for a new one), file, url }
  told, // called when a screen opens or closes
  after = null, // where closing the photo leads: 'album' or the camera
  previews = [], // URLs of the small pictures
  sure = 0; // timer of "Tap again to delete"
let making = Promise.resolve();
let keeping = Promise.resolve(); // the album takes one thing at a time

const button = (id, text, act) => {
  const b = el('button', id);
  written(() => (b.textContent = text()));
  b.onclick = act;
  return b;
};
const cross = (id, label, act) => {
  const b = button(id, () => '×', act);
  written(() => b.setAttribute('aria-label', label()));
  return b;
};
export function buildView(changed) {
  told = changed;
  ui.img = el('img', 'phimg');
  ui.img.addEventListener('contextmenu', (e) => e.stopPropagation()); // a long press on the picture may save it
  ui.box = el('input');
  ui.box.type = 'checkbox';
  ui.box.onchange = () => (making = make(now));
  const only = el('span');
  ui.only = el('label', 'phonly', ui.box, only);
  ui.say = el('p', 'phsay');
  ui.say.setAttribute('role', 'status');
  ui.share = button(
    'phshare',
    () => T.share,
    () => {
      const p = now; // nothing may come between the tap and share()
      share(p.file).then((r) => p === now && r === 'failed' && tell(T.noShare));
    },
  );
  ui.save = button(
    'phsave',
    () => T.save,
    () => {
      save(now.file, now.url);
      tell(T.saved);
    },
  );
  ui.del = button('phdel', () => T.delete, erase);
  ui.shot = el(
    'section',
    'phshot',
    cross('phback', () => T.close, closeShot),
    el('div', 'phpic', ui.img),
    el('div', 'phfoot', ui.say, ui.only, el('div', 'phtwo', ui.del, ui.save, ui.share)),
  );
  ui.grid = el('div', 'phgrid');
  ui.none = el('p', 'phnone');
  const title = el('h2'),
    note = el('p', 'phnote');
  ui.album = el(
    'section',
    'phalbum',
    el(
      'header',
      '',
      title,
      cross('phshut', () => T.close, closeAlbum),
    ),
    ui.none,
    ui.grid,
    note,
  );
  written(() => {
    only.textContent = T.only;
    title.textContent = T.album;
    note.textContent = T.note(store.MOST);
    ui.shot.setAttribute('aria-label', T.picture);
    ui.album.setAttribute('aria-label', T.album);
  });
  ui.shot.hidden = ui.album.hidden = true;
  return [ui.album, ui.shot];
}
const tell = (t) => {
  say(ui.say, t);
  seen(ui.say, !!t);
};
const ready = (on) => {
  ui.share.disabled = ui.save.disabled = ui.box.disabled = !on;
};
/* the file of the photo on the screen has come: show it, and only now the buttons work */
function show(p, blob) {
  if (p.url) URL.revokeObjectURL(p.url);
  p.file = new File([blob], fileName(p.place, p.year), { type: 'image/jpeg' });
  p.url = URL.createObjectURL(blob);
  ui.img.src = p.url;
  ui.img.alt = T.photoOf(p.place, p.year);
  const can = canShare(p.file);
  seen(ui.share, can);
  ui.save.classList.toggle('pri', !can);
  ready(true);
}
function open(p, from) {
  now = p;
  after = from;
  ui.img.removeAttribute('src');
  ready(false);
  calm();
  seen(ui.only, !!p.base);
  seen(ui.del, !!p.id);
  ui.shot.hidden = false;
  told();
}

/* ---------- a new picture ---------- */
/* p: { base: canvas without a strip, place, year, small: it had to be made smaller } */
export async function showShot(p) {
  ui.box.checked = false;
  open(p, null);
  tell(p.small ? T.small : '');
  making = fontsFor(p.place + p.year).then(() => make(p));
  await making;
}
/* resolves when the last picture is a file: until then its canvases are in use, also if the player has closed it already */
export const made = () => making;
async function make(p) {
  if (!p?.base) return;
  const only = ui.box.checked && p === now;
  if (p === now) ready(false);
  try {
    const blob = await jpeg(framed(p.base, out, { place: p.place, year: p.year, only })),
      small = await preview(out);
    if (p === now) show(p, blob);
    keep(p, blob, small); // closed at once or not, a picture taken is in the album
  } catch (e) {
    if (p === now) tell(T.failed);
  }
  if (!now) sized(out, 0, 0);
}
/* into the album at once; the photo can be shared and saved whether that works or not */
function keep(p, blob, small) {
  const { width: w, height: h } = out;
  keeping = keeping.then(async () => {
    try {
      if (p.id) await store.change(p.id, blob, small);
      else p.id = await store.add({ at: Date.now(), place: p.place, year: p.year, w, h }, blob, small);
      if (p === now) seen(ui.del, true);
    } catch (e) {
      if (p === now) tell(e.why === 'full' ? T.full : T.refused);
    }
  });
  return keeping;
}

/* ---------- one photo ---------- */
export function closeShot() {
  if (!now) return;
  if (now.url) URL.revokeObjectURL(now.url);
  now = null;
  ui.shot.hidden = true;
  ui.img.removeAttribute('src');
  making.then(() => now || sized(out, 0, 0));
  if (after === 'album') showAlbum();
  else told();
}
function calm() {
  clearTimeout(sure);
  sure = 0;
  say(ui.del, T.delete);
  ui.del.classList.remove('sure');
}
async function erase() {
  if (!sure) {
    say(ui.del, T.sure);
    ui.del.classList.add('sure');
    sure = setTimeout(calm, 4000);
    return;
  }
  calm();
  const p = now;
  try {
    await store.remove(p.id);
    if (p === now) closeShot();
  } catch (e) {
    if (p === now) tell(T.notDeleted);
  }
}

/* ---------- the album ---------- */
const clear = () => {
  for (const u of previews.splice(0)) URL.revokeObjectURL(u);
};
export async function showAlbum() {
  ui.album.hidden = false;
  told();
  let l = null;
  await keeping;
  try {
    l = await store.list();
  } catch (e) {}
  if (ui.album.hidden) return;
  clear();
  say(ui.none, l ? T.empty : T.noAlbum);
  seen(ui.none, !l?.length);
  ui.grid.replaceChildren(
    ...(l || []).map((c) => {
      const i = el('img'),
        b = el('button', '', i);
      previews.push((i.src = URL.createObjectURL(c.small)));
      i.alt = T.photoOf(c.place, c.year);
      b.onclick = () => look(c);
      return b;
    }),
  );
}
async function look(c) {
  const p = { id: c.id, place: c.place, year: c.year };
  ui.album.hidden = true;
  open(p, 'album');
  tell('');
  const b = await store.read(c.id).catch(() => null);
  if (p !== now) return;
  b ? show(p, b) : tell(T.gone);
}
export function closeAlbum() {
  ui.album.hidden = true;
  ui.grid.replaceChildren();
  clear();
  told();
}
/* the newest small picture for the button that opens the album, or null */
export async function newest() {
  await keeping;
  try {
    return (await store.list())[0]?.small || null;
  } catch (e) {
    return null;
  }
}
export const covering = () => !!now || !ui.album.hidden;
/* one step back; false if there was nothing to close */
export function back() {
  if (now) closeShot();
  else if (!ui.album.hidden) closeAlbum();
  else return false;
  return true;
}
/* for tools */
export const state = () => ({ now, keeping });
