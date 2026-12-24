/* Almaty Lines - photo mode: the world stands still and only a camera moves.
   game.js calls PHOTO.init() once; while PHOTO.isOpen its frame() and step() do nothing but call ours, so no vehicle,
   person, cloud or sound moves on and there is nothing to put back for them. What photo mode changes itself (camera,
   light and weather, hidden arrows) is remembered in `was` and restored by close().

   For "Then and now": PHOTO.take() gives a finished picture as a canvas; frame.js draws the strip and makes files,
   share.js hands them on, store.js keeps them, looks.js colours them. See "Photo mode" in docs/ARCHITECTURE.md. */
import { $, el, say, seen } from '../ui.js';
import { clamp } from '../math.js';
import { METRO } from '../metro/index.js';
import { hands } from '../bikes.js';
import { sound } from '../sound.js';
import { LOOKS, cornerCss, cssOf, develop } from './looks.js';
import { mover } from './move.js';
import { forget, takePicture } from './picture.js';
import { placeAndYear } from './place.js';
import { back, buildView, closeAlbum, closeShot, covering, made, newest, showAlbum, showShot, state } from './view.js';
import * as album from './store.js';
import { T, written } from './words.js';
import './photo.css';

const ZOOM = [0.8, 5],
  TILT = 0.6, // radians to either side
  PACE = 1.7; // metres a second
let K, // what game.js lends, see init()
  open = false,
  busy = false, // the shutter has been pressed
  was = null, // what to put back
  move, // where the camera may go, see move.js
  look = 'natural',
  wish = null, // time and weather chosen for the photo
  dirty = 0, // frames still to be drawn: nothing is drawn while nothing changes
  late = 0, // seconds until what is visible is looked at again
  relit = false, // has the light been changed,
  moved = false, // has the camera left its place,
  stale = false, // and since the last look at what is visible?
  hint;
const ui = {},
  at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, zoom: 1 }, // the camera
  keys = {},
  fingers = new Map();
let stick = null, // { id, dx, dy }
  pair = null; // two fingers: { d, a, turned }

/* ---------- the camera ---------- */
function aim() {
  const c = K.cam;
  c.position.set(at.x, at.y, at.z);
  c.rotation.set(at.pitch, at.yaw, at.roll);
  if (c.zoom !== at.zoom) {
    c.zoom = at.zoom;
    c.updateProjectionMatrix();
  }
  K.around();
  dirty = 2;
}
function turn(dx, dy, k) {
  k /= at.zoom;
  const c = Math.cos(at.roll),
    s = Math.sin(at.roll);
  at.yaw -= (dx * c - dy * s) * k;
  at.pitch = clamp(at.pitch - (dy * c + dx * s) * k, -1.45, 1.45);
  aim();
}
function zoomBy(f) {
  at.zoom = clamp(at.zoom * f, ...ZOOM);
  aim();
  level();
}
function tiltBy(a) {
  at.roll = clamp(at.roll + a, -TILT, TILT);
  aim();
  level();
}
const level = () => seen(ui.level, Math.abs(at.roll) > 0.03 || Math.abs(at.zoom - 1) > 0.02);
function straighten() {
  at.roll = 0;
  at.zoom = 1;
  aim();
  level();
}
function walk(dt) {
  const k = (a, b) => (keys[a] || keys[b] ? 1 : 0);
  let x = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + (stick?.dx || 0),
    y = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - (stick?.dy || 0);
  const l = Math.hypot(x, y);
  if (l < 0.08) return;
  if (l > 1) {
    x /= l;
    y /= l;
  }
  const fx = -Math.sin(at.yaw), // where the camera looks, flat on the ground
    fz = -Math.cos(at.yaw),
    ox = at.x,
    oz = at.z;
  move((fx * y - fz * x) * PACE * dt, (fz * y + fx * x) * PACE * dt);
  if (at.x === ox && at.z === oz) return;
  if (K.G.bike) hands(K.G, Math.hypot(at.x - was.x, at.z - was.z) < 0.5); // seen from beside it, nobody holds the bars
  moved = stale = true;
  aim();
}

/* ---------- light and weather ---------- */
const weather = (s) => (s.winter ? 'snow' : s.rain ? 'rain' : 'clear');
function relight(change) {
  relit = true;
  Object.assign(wish, change);
  K.relight({ ...wish, wint: +wish.winter, wet: +wish.rain });
  dirty = 2;
  marks();
}
function dress(id) {
  look = id;
  K.canvas.style.filter = cssOf(id) === 'none' ? '' : cssOf(id);
  ui.corners.style.background = cornerCss(id);
  marks();
}
const press = (row, on) => {
  for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.v === String(on));
};
function marks() {
  press(ui.times, wish.tod);
  press(ui.weathers, weather(wish));
  press(ui.looks, look);
}

/* ---------- in and out ---------- */
function enter() {
  const { G, cam } = K;
  if (open || !G.started || G.arriving || METRO.busy() || K.elsewhere()) return;
  const locked = document.pointerLockElement === K.canvas;
  K.still();
  if (locked) document.exitPointerLock();
  was = {
    light: K.lightNow(),
    x: cam.position.x,
    y: cam.position.y,
    z: cam.position.z,
    turn: cam.rotation.clone(),
    zoom: cam.zoom,
    locked,
    // yellow arrows on the ground belong to the interface
    hidden: K.overlays().filter((m) => m?.visible),
  };
  for (const m of was.hidden) m.visible = false;
  Object.assign(at, { x: was.x, y: was.y, z: was.z, zoom: was.zoom });
  Object.assign(at, { yaw: was.turn.y, pitch: was.turn.x, roll: was.turn.z });
  wish = { tod: G.tod, winter: G.winter, rain: G.rain && !G.winter };
  move = mover(G, at);
  open = true;
  relit = moved = false;
  late = 0;
  sound.hush(true);
  ui.root.hidden = false;
  document.body.classList.add('photo');
  for (const e of [ui.times, ui.weathers]) seen(e, !METRO.inside); // no weather underground
  level();
  dress('natural');
  ui.hint.classList.remove('off');
  clearTimeout(hint);
  hint = setTimeout(() => ui.hint.classList.add('off'), 6000);
  thumb();
  dirty = 2;
}
function leave() {
  if (!open || busy) return;
  const { G, cam } = K;
  closeShot();
  closeAlbum();
  fingers.clear();
  stick = pair = null;
  for (const k in keys) keys[k] = 0;
  dress('natural');
  cam.position.set(was.x, was.y, was.z);
  cam.rotation.copy(was.turn);
  cam.zoom = was.zoom;
  cam.updateProjectionMatrix();
  for (const m of was.hidden) m.visible = true;
  if (G.bike) hands(G, true);
  const l = was.light;
  if (relit) K.relight(l);
  else if (moved) K.look();
  K.around();
  forget();
  clearTimeout(hint);
  ui.root.hidden = true;
  document.body.classList.remove('photo');
  open = false;
  sound.hush(false);
  if (was.locked) K.canvas.requestPointerLock?.()?.catch?.(() => {});
  was = null;
}

/* ---------- the picture ---------- */
const words = () => placeAndYear(K.G, K.sights, at);
/* What the camera sees now, in the chosen look, without a strip: { canvas, small, place, year }, or null if the device
   cannot. The canvas is used again by the next call. */
function take(id = look, short) {
  const r = takePicture(K, short);
  if (!r) return null;
  develop(r.canvas.getContext('2d'), r.canvas.width, r.canvas.height, id);
  return { ...r, ...words() };
}
async function shutter() {
  if (!open || busy || covering()) return;
  busy = true;
  await made(); // one closed quickly is still being kept
  if (!open) return void (busy = false);
  K.G.sound('shutter');
  ui.flash.classList.add('on');
  // the picture takes a moment: it is made behind the white
  if (!K.G.stop) await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  let p = null;
  try {
    p = take();
  } catch (e) {
    console.error(e);
  }
  busy = false;
  ui.flash.classList.remove('on');
  dirty = 2;
  if (!p) return complain(T.failed);
  await showShot({ base: p.canvas, small: p.small, place: p.place, year: p.year });
}
let worry;
function complain(t) {
  say(ui.worry, t);
  ui.worry.hidden = false;
  clearTimeout(worry);
  worry = setTimeout(() => (ui.worry.hidden = true), 7000);
}
let small = null;
async function thumb() {
  const b = await newest();
  if (small) URL.revokeObjectURL(small);
  small = b && URL.createObjectURL(b);
  ui.album.style.backgroundImage = small ? `url(${small})` : '';
  ui.album.classList.toggle('none', !small);
}

/* ---------- fingers, mouse, keys ---------- */
const span = () => {
  const [a, b] = [...fingers.values()];
  return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x) };
};
function listen(v) {
  v.addEventListener('pointerdown', (e) => {
    if (fingers.size > 1) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pair = fingers.size === 2 ? { ...span(), turned: 0 } : null;
    ui.root.classList.add('looking');
    try {
      v.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  v.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    if (!pair) return turn(dx, dy, e.pointerType === 'mouse' ? 0.004 : 0.0052);
    const s = span(),
      a = Math.atan2(Math.sin(s.a - pair.a), Math.cos(s.a - pair.a));
    zoomBy(s.d / pair.d);
    // a pinch always turns a little: the picture tilts only once the fingers clearly mean it
    if (Math.abs(pair.turned) > 0.14) tiltBy(a);
    else pair.turned += a;
    Object.assign(pair, s);
  });
  const up = (e) => {
    fingers.delete(e.pointerId);
    pair = null;
    if (!fingers.size) ui.root.classList.remove('looking');
  };
  v.addEventListener('pointerup', up);
  v.addEventListener('pointercancel', up);
  v.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      zoomBy(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 20 : 1), -120, 120) * 0.0022));
    },
    { passive: false },
  );
}
function steer(s) {
  const set = (e) => {
    const b = s.getBoundingClientRect(),
      r = b.width / 2;
    let x = (e.clientX - b.left - r) / (r * 0.8),
      y = (e.clientY - b.top - r) / (r * 0.8);
    const l = Math.max(1, Math.hypot(x, y));
    x /= l;
    y /= l;
    Object.assign(stick, { dx: x, dy: y });
    ui.knob.style.transform = `translate(${x * r * 0.45}px,${y * r * 0.45}px)`;
  };
  s.addEventListener('pointerdown', (e) => {
    stick = { id: e.pointerId };
    set(e);
    try {
      s.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  s.addEventListener('pointermove', (e) => stick?.id === e.pointerId && set(e));
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    s.addEventListener(n, (e) => {
      if (stick?.id !== e.pointerId) return;
      stick = null;
      ui.knob.style.transform = '';
    });
}
/* every key goes here while the mode is open; the game hears none */
function key(e, down) {
  if (!down) return void (keys[e.code] = 0);
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!e.repeat && !(e.code === 'Escape' && back()) && !covering()) leave();
    return;
  }
  if (covering() || e.ctrlKey || e.metaKey) return;
  const onButton = e.target?.closest?.('button') && (e.code === 'Space' || e.code === 'Enter');
  if ((e.code === 'Space' || e.code === 'Enter') && !onButton) {
    e.preventDefault();
    if (!e.repeat) shutter();
    return;
  }
  if (e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = 1;
}

/* ---------- the screen ---------- */
const CAMERA =
  '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M9.2 4h5.6l1.6 2.6H20a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.6a2 2 0 0 1 2-2h3.6zM12 8.7a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 1.9a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2z"/></svg>';
/* label() and text(value) are asked again when the language changes */
function chips(label, list, text, pick) {
  const r = el('div', '.phrow');
  r.setAttribute('role', 'group');
  written(() => r.setAttribute('aria-label', label()));
  for (const v of list) {
    const b = el('button');
    written(() => (b.textContent = text(v)));
    b.dataset.v = v;
    b.onclick = () => pick(v);
    r.append(b);
  }
  return r;
}
function build() {
  const opener = (id) => {
    const b = el('button', id);
    b.innerHTML = CAMERA;
    written(() => b.setAttribute('aria-label', (b.title = K.touch ? T.button : T.buttonKey)));
    b.onclick = enter;
    return b;
  };
  // beside the right thumb; and, because a sheet covers that corner, a second one under the street sign while one is up
  const foot = el('div', 'foot', opener('cam'));
  $('jump').before(foot);
  foot.append($('jump'));
  $('more').after(opener('cam2'));

  ui.view = el('div', 'phview');
  ui.corners = el('div', 'phcorners');
  ui.flash = el('div', 'phflash');
  ui.times = chips(() => T.time, [0, 1, 2, 3], (i) => T.times[i], (tod) => relight({ tod: +tod })); // prettier-ignore
  ui.weathers = chips(
    () => T.weather,
    Object.keys(T.weathers),
    (k) => T.weathers[k],
    (w) => relight({ winter: w === 'snow', rain: w === 'rain' }),
  );
  ui.looks = chips(() => T.look, Object.keys(LOOKS), (k) => T.looks[k], dress); // prettier-ignore
  ui.knob = el('i');
  ui.stick = el('div', 'phstick', ui.knob);
  written(() => ui.stick.setAttribute('aria-label', T.step));
  const b = (id, text, label, act) => {
    const e = el('button', id, text);
    if (label) written(() => e.setAttribute('aria-label', label()));
    e.onclick = act;
    return e;
  };
  ui.shutter = b('phshutter', '', () => T.shutter, shutter);
  ui.album = b(
    'phopen',
    '',
    () => T.openAlbum,
    () => showAlbum(),
  );
  ui.level = b('phlevel', '', null, straighten);
  ui.hint = el('p', 'phhint');
  written(() => {
    ui.level.textContent = T.level;
    ui.hint.textContent = K.touch ? T.hintTouch : T.hintKeys;
  });
  ui.worry = el('p', 'phworry');
  ui.worry.setAttribute('role', 'alert');
  ui.worry.hidden = true;
  ui.root = el(
    'section',
    'photo',
    ui.corners,
    ui.view,
    el(
      'div',
      'phtop',
      b('phx', '×', () => T.leave, leave),
      ui.hint,
      ui.level,
    ),
    ui.worry,
    el('div', 'phopts', ui.times, ui.weathers, ui.looks),
    el('div', 'phbar', ui.stick, ui.shutter, ui.album),
    ui.flash,
    ...buildView(() => {
      // a screen opened or closed: the camera underneath is out of reach meanwhile
      ui.root.classList.toggle('covered', covering());
      for (const k in keys) keys[k] = 0;
      if (open && !covering()) {
        dirty = 2;
        thumb();
      }
    }),
  );
  written(() => ui.root.setAttribute('aria-label', T.mode));
  ui.root.hidden = true;
  document.body.append(ui.root);
  listen(ui.view);
  steer(ui.stick);
}
/* the shutter: the mirror goes up and comes down */
sound.one('shutter', (k) => {
  k.burst(0, 0.03, 0.3, 'bandpass', 2600, 1.2, k.bus.ui, 0, 0.001);
  k.burst(0.075, 0.05, 0.22, 'bandpass', 1500, 1.2, k.bus.ui, 0, 0.001);
  k.tone(190, 0.075, 0.05, 0.08, 'triangle');
});

export const PHOTO = {
  get isOpen() {
    return open;
  },
  /* K: { G, cam, renderer, canvas, touch, sights,
       still(): let go of all keys and fingers, elsewhere(): is something else open?,
       lens(w, h): draw at w x h pixels, size(): draw for the screen again,
       around(): what depends on where the camera is, look(): and what of the city is shown, loading(): is it still coming?,
       lightNow(), relight(light), overlays(): meshes that belong to the interface } */
  init(k) {
    K = k;
    build();
    const again = () => (dirty = 2);
    addEventListener('resize', again);
    document.addEventListener('visibilitychange', again);
    addEventListener('blur', () => open && Object.keys(keys).forEach((q) => (keys[q] = 0)));
  },
  open: enter,
  close: leave,
  key,
  /* instead of the game's own step */
  step(dt) {
    if (covering() || busy) return;
    if (keys.KeyQ || keys.KeyE) tiltBy((keys.KeyQ ? 1 : -1) * dt * 0.5);
    walk(dt);
    late -= dt;
    if (late < 0 && (stale || K.loading())) {
      late = 0.3;
      stale = false;
      K.look();
      dirty = 2;
    }
  },
  /* instead of the game's own frame: draws only if something has changed, which spares the battery */
  frame(dt) {
    PHOTO.step(dt);
    if (!dirty || covering()) return;
    dirty--;
    K.G.render();
  },
  take,
  shutter,
  words,
  album, // see store.js
  /* for tools */
  at,
  state: () => ({ look, wish, was, busy, dirty, ...state() }),
};
