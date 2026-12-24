/* Almaty Lines - the looks of a picture. Each is a short list of CSS filters: the browser applies them to the live view,
   and develop() does the same sums on the finished picture, because phones cannot be relied on to filter a canvas. */
export const LOOKS = {
  natural: { css: [] },
  film: {
    // faded blacks, warm paper, colours that have lost their strength, darker corners
    css: [
      ['contrast', 0.84],
      ['brightness', 1.06],
      ['saturate', 0.8],
      ['sepia', 0.3],
    ],
    corner: 0.32,
  },
  mono: {
    css: [
      ['grayscale', 1],
      ['contrast', 1.12],
    ],
    corner: 0.18,
  },
};
export const cssOf = (id) => LOOKS[id].css.map(([f, v]) => `${f}(${v})`).join(' ') || 'none';
/* the dark corners as a CSS background; corners() paints the same */
const CORNER = 0.45; // how far from the middle they begin, as a share of the way to a corner
export const cornerCss = (id) => {
  const a = LOOKS[id].corner;
  return a
    ? `radial-gradient(farthest-corner, transparent ${CORNER * 100}%, rgba(20,12,4,${a / 3}) 75%, rgba(20,12,4,${a}))`
    : 'none';
};

/* the filters as rows of a matrix (red, green, blue, constant), from the CSS Filter Effects specification */
const mix = (k, a) => a.map((r, i) => [0, 1, 2].map((j) => (i === j) * (1 - k) + r[j] * k).concat(0));
const grey = [0.2126, 0.7152, 0.0722];
const ROWS = {
  brightness: (v) => [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => (i === j ? v : 0))),
  contrast: (v) => [0, 1, 2].map((i) => [0, 1, 2, 3].map((j) => (i === j ? v : j === 3 ? 0.5 - v / 2 : 0))),
  grayscale: (v) => mix(v, [grey, grey, grey]),
  saturate: (v) => mix(1 - v, [[0.213, 0.715, 0.072], [0.213, 0.715, 0.072], [0.213, 0.715, 0.072]]), // prettier-ignore
  sepia: (v) => mix(v, [[0.393, 0.769, 0.189], [0.349, 0.686, 0.168], [0.272, 0.534, 0.131]]), // prettier-ignore
};
const BAND = 256; // rows at a time, so that a phone needs no second copy of the whole picture
/* turns the picture in `g` (w x h pixels) into the look */
export function develop(g, w, h, id) {
  const { css, corner } = LOOKS[id];
  if (css.length) {
    const M = css.reduce((m, [f, v]) => {
      const r = ROWS[f](v);
      return r.map((q) =>
        [0, 1, 2, 3].map((j) => q[0] * m[0][j] + q[1] * m[1][j] + q[2] * m[2][j] + (j === 3 ? q[3] : 0)),
      );
    }, ROWS.brightness(1));
    const [[a, b, c, d], [e, f, i, j], [k, l, m, n]] = M,
      [D, J, N] = [d * 255, j * 255, n * 255];
    for (let y = 0; y < h; y += BAND) {
      const im = g.getImageData(0, y, w, Math.min(BAND, h - y)),
        p = im.data; // clamps and rounds by itself
      for (let o = 0; o < p.length; o += 4) {
        const R = p[o],
          G = p[o + 1],
          B = p[o + 2];
        p[o] = R * a + G * b + B * c + D;
        p[o + 1] = R * e + G * f + B * i + J;
        p[o + 2] = R * k + G * l + B * m + N;
      }
      g.putImageData(im, 0, y);
    }
  }
  if (!corner) return;
  const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  q.addColorStop(CORNER, 'rgba(20,12,4,0)');
  q.addColorStop(0.75, `rgba(20,12,4,${corner / 3})`);
  q.addColorStop(1, `rgba(20,12,4,${corner})`);
  g.save();
  g.translate(w / 2, h / 2);
  g.scale((w / 2) * Math.SQRT2, (h / 2) * Math.SQRT2);
  g.fillStyle = q;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
