/* Almaty Lines - the frame of a picture: the slim strip along its lower edge, and the picture as a file.
   Everything is measured in `u`, a thousand-and-eightieth of the short side, so it looks the same at any size;
   a picture taken sideways is low, so its strip is a little slimmer. */
import { T } from './words.js';

export const ADDRESS = 'rkamun-almaty-lines.netlify.app'; // the web address on every picture: change it here and nowhere else

const PAPER = '#fffaf0',
  INK = '#1d262b',
  SANS = '"Golos Text", system-ui, sans-serif',
  HEAD = 'Unbounded, Arial, sans-serif',
  unit = (w, h) => (Math.min(w, h) / 1080) * (w > h ? 0.85 : 1);
export const stripHeight = (w, h) => Math.round(92 * unit(w, h));

/* resolves when the letters of `text` can be drawn; a font that does not come within two seconds is done without */
export function fontsFor(text) {
  if (!document.fonts?.load) return Promise.resolve();
  const all = [`700 40px "Golos Text"`, `500 40px "Golos Text"`, `600 40px Unbounded`].map((f) =>
    document.fonts.load(f, text + T.game + ADDRESS),
  );
  return Promise.race([Promise.all(all).catch(() => {}), new Promise((r) => setTimeout(r, 2000))]);
}
/* writes `text` no wider than `max`, smaller if it must be, and shortened if that is not enough */
function fit(g, text, x, y, max, weight, size, least) {
  let s = size;
  const font = () => (g.font = `${weight} ${s}px ${SANS}`);
  for (font(); s > least && g.measureText(text).width > max; font()) s = Math.max(least, s * 0.96);
  if (g.measureText(text).width > max) {
    while (text.length > 1 && g.measureText(text + '…').width > max) text = text.slice(0, -1).trimEnd();
    text += '…';
  }
  g.fillText(text, x, y);
}
/* Draws the strip onto a finished picture of w x h pixels.
   place: the name; year: '2026', or '1992 / 2026' for two pictures side by side; only: nothing but the game's name */
export function drawStrip(g, w, h, { place, year, only }) {
  const u = unit(w, h),
    H = stripHeight(w, h),
    pad = 30 * u;
  g.save();
  g.textBaseline = 'alphabetic';
  if (only) {
    g.textAlign = 'right';
    g.font = `600 ${32 * u}px ${HEAD}`;
    g.shadowColor = 'rgba(0,0,0,.65)';
    g.shadowBlur = 12 * u;
    g.shadowOffsetY = 2 * u;
    g.fillStyle = '#fff';
    g.fillText(T.game, w - pad, h - pad);
    g.restore();
    return;
  }
  const top = h - H;
  g.fillStyle = PAPER;
  g.fillRect(0, top, w, H);
  // on the right the game and its address
  g.fillStyle = INK;
  g.textAlign = 'right';
  g.font = `600 ${29 * u}px ${HEAD}`;
  const a = g.measureText(T.game).width;
  g.fillText(T.game, w - pad, top + 42 * u);
  g.font = `500 ${22.5 * u}px ${SANS}`;
  const right = Math.max(a, g.measureText(ADDRESS).width);
  g.globalAlpha = 0.72;
  g.fillText(ADDRESS, w - pad, top + 73 * u);
  g.globalAlpha = 1;
  // on the left the place and the year: in one line, or in two if the name is long
  const room = w - pad * 2 - right - 34 * u,
    big = 37 * u;
  g.textAlign = 'left';
  g.font = `500 ${big}px ${SANS}`;
  const y = ` · ${year}`,
    yw = g.measureText(y).width;
  g.font = `700 ${big}px ${SANS}`;
  const pw = g.measureText(place).width;
  if (pw + yw <= room) {
    g.fillText(place, pad, top + 58 * u);
    g.font = `500 ${big}px ${SANS}`;
    g.fillText(y, pad + pw, top + 58 * u);
  } else {
    fit(g, place, pad, top + 42 * u, room, 700, 33 * u, 25 * u);
    g.font = `500 ${26 * u}px ${SANS}`;
    g.fillText(year, pad, top + 74 * u);
  }
  g.restore();
}
/* a canvas that is made once and used again; width 0 gives its memory back */
export function sized(c, w, h) {
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  return c;
}
/* the picture in canvas `from` with its strip, in canvas `to` */
export function framed(from, to, words) {
  sized(to, from.width, from.height);
  const g = to.getContext('2d');
  if (!g) throw new Error('no canvas');
  g.drawImage(from, 0, 0);
  drawStrip(g, to.width, to.height, words);
  return to;
}
/* a canvas as a JPEG; rejects when the device cannot make one */
export const jpeg = (c, quality = 0.92) =>
  new Promise((yes, no) => c.toBlob((b) => (b ? yes(b) : no(new Error('no picture'))), 'image/jpeg', quality));
/* a small copy for the album */
export function preview(from, side = 360) {
  const k = side / Math.min(from.width, from.height),
    c = document.createElement('canvas');
  sized(c, Math.round(from.width * k), Math.round(from.height * k));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(from, 0, 0, c.width, c.height);
  return jpeg(c, 0.8).finally(() => sized(c, 0, 0));
}
/* a name for the file that says what it is, in plain letters */
export function fileName(place, year, id) {
  const s = `${place} ${year}`
    .normalize('NFD')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return `almaty-lines-${s}${id ? '-' + id : ''}.jpg`;
}
