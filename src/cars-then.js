/* Almaty Lines - cars of the 1990s: boxy saloons and estates. Invented generic shapes, no make and no badges.
   Seen in photos of 1995 to 2001, see docs/research/eras.md. */
import * as THREE from 'three';
import { Batch } from './city.js';
import { YEAR } from './era.js';

/* colours of the time: faded whites, beige, ochre, brick, brown, bottle green, light and dark blue (from the photos) */
export const PAINTS =
  YEAR < 1997
    ? ['#e9e6da', '#e9e6da', '#d8cba8', '#c49a4a', '#a8432f', '#7a4a34', '#3f5a48', '#6f8fa8', '#34506e', '#b9b7ae']
    : YEAR < 2010
      ? ['#efede6', '#efede6', '#d9d2bd', '#b9bcbc', '#8f9699', '#a03a2e', '#2f4660', '#5a4438', '#22262a', '#3f5a48']
      : null;

/* one of every three cars is the second model in the early 1990s, every other one in 2000 and today */
export const second = (i) => i % (YEAR < 1997 ? 3 : 2) === (YEAR < 1997 ? 2 : 1);

/* the colour given to each instance paints only the white parts; tyres, glass and metal keep their own */
export function paintWhite(m) {
  const f = m.onBeforeCompile,
    k = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
        if (min(color.r, min(color.g, color.b)) < 0.98) vColor.xyz = color.rgb;
      #endif`,
    );
  };
  m.customProgramCacheKey = () => k() + 'pw';
  return m;
}

export function carThen(mats, estate) {
  const B = new Batch(false),
    w = '#fff',
    glass = '#232b30',
    dark = '#2a2a2a',
    chrome = '#c9ccca',
    W = 0.8, // half width
    // the side seen from the left: z forward, y up
    tail = estate ? -1.92 : -1.98,
    deck = estate ? -1.86 : -1.12;
  // lower body: sill to waist, with upright ends
  B.box('v', 0, 0.36, 0, W * 2, 0.3, 4.0, w);
  B.quad('v', [-W, 0.66, 2.0], [W, 0.66, 2.0], [W, 0.86, 1.95], [-W, 0.86, 1.95], [0, 0, 1], w);
  B.quad('v', [-W, 0.86, 1.95], [W, 0.86, 1.95], [W, 0.94, 0.72], [-W, 0.94, 0.72], [0, 1, 0], w); // bonnet
  B.quad('v', [-W, 0.66, -2.0], [W, 0.66, -2.0], [W, 0.95, tail], [-W, 0.95, tail], [0, 0, -1], w);
  B.quad('v', [-W, 0.95, tail], [W, 0.95, tail], [W, 0.96, deck], [-W, 0.96, deck], [0, 1, 0], w); // boot lid
  for (const s of [-1, 1]) {
    const q = (a, b, c, d, k, o = 0) =>
      B.quad('v', ...[a, b, c, d].map(([z, y, x]) => [s * ((x ?? W) + o), y, z]), [s, 0.1, 0], k);
    q([-2, 0.66], [0.72, 0.66], [0.72, 0.94], [tail, 0.95], w);
    q([0.72, 0.66], [2, 0.66], [1.95, 0.86], [0.72, 0.94], w);
    // cabin side: body colour, with two windows set into it
    const r0 = estate ? -1.72 : -0.86;
    q([deck, 0.95], [0.72, 0.94], [0.2, 1.42, 0.66], [r0, 1.42, 0.66], w);
    const at = (z, y) => [z, y, W + (0.66 - W) * ((y - 0.95) / 0.47)];
    q(at(-0.32, 1), at(0.52, 1), at(0.16, 1.36), at(-0.32, 1.36), glass, 0.012);
    q(at(estate ? -1.02 : -0.9, 1), at(-0.42, 1), at(-0.42, 1.36), at(estate ? -1.02 : -0.76, 1.36), glass, 0.012);
    if (estate) q(at(-1.72, 1), at(-1.12, 1), at(-1.12, 1.36), at(-1.64, 1.36), glass, 0.012);
    B.box('v', s * W, 0.62, 0, 0.02, 0.035, 3.7, dark); // rubber strip
    for (const z of [0.12, -0.72]) B.box('v', s * (W - 0.005), 0.88, z, 0.03, 0.03, 0.14, chrome);
    B.box('v', s * (W + 0.07), 0.97, 0.5, 0.14, 0.1, 0.06, dark); // mirror
  }
  const r0 = estate ? -1.72 : -0.86;
  B.quad('v', [-0.66, 1.42, r0], [0.66, 1.42, r0], [0.66, 1.42, 0.2], [-0.66, 1.42, 0.2], [0, 1, 0], w);
  const pane = (z0, y0, z1, y1, dir) => {
    B.quad('v', [-W, y0, z0], [W, y0, z0], [0.66, y1, z1], [-0.66, y1, z1], [0, 0.4, dir], w);
    const u = 0.012 * dir;
    B.quad(
      'v',
      [-W + 0.09, y0 + 0.05, z0 + u - (z0 - z1) * 0.1],
      [W - 0.09, y0 + 0.05, z0 + u - (z0 - z1) * 0.1],
      [0.6, y1 - 0.05, z1 + u + (z0 - z1) * 0.1],
      [-0.6, y1 - 0.05, z1 + u + (z0 - z1) * 0.1],
      [0, 0.4, dir],
      glass,
    );
  };
  pane(0.72, 0.94, 0.2, 1.42, 1);
  pane(deck, 0.96, r0, 1.42, -1);
  for (const s of [-1, 1]) {
    B.box('v', 0, 0.42, s * 2.06, 1.62, 0.12, 0.1, chrome); // straight metal bumpers
    B.box('v', 0, 0.45, s * 2.12, 1.5, 0.05, 0.03, dark);
  }
  B.box('v', 0, 0.64, 2.0, 1.5, 0.17, 0.03, dark); // grille between square lamps
  for (const x of [-0.6, 0.6]) {
    B.box('v', x, 0.65, 2.01, 0.24, 0.15, 0.04, '#fff6d8');
    B.box('v', x, 0.7, -2.0, 0.3, 0.17, 0.05, '#b8261d');
  }
  B.box('v', 0, 0.62, -2.01, 0.46, 0.11, 0.03, '#e8e8e2'); // blank plate
  for (const z of [-1.22, 1.28])
    for (const s of [-1, 1]) {
      const n = 12,
        ring = (r, x, k) => {
          for (let i = 0; i < n; i += 2) {
            const p = (j) => [s * x, 0.3 + Math.sin((j / n) * 6.2832) * r, z + Math.cos((j / n) * 6.2832) * r];
            B.quad('v', [s * x, 0.3, z], p(i), p(i + 1), p(i + 2), [s, 0, 0], k);
          }
        };
      ring(0.36, W + 0.004, '#1b1b1b'); // dark arch
      ring(0.3, W + 0.012, '#242424');
      ring(0.17, W + 0.018, '#b9bcba');
      for (let i = 0; i < n; i++) {
        const p = (j, x) => [s * x, 0.3 + Math.sin((j / n) * 6.2832) * 0.3, z + Math.cos((j / n) * 6.2832) * 0.3],
          a = ((i + 0.5) / n) * 6.2832;
        if (Math.sin(a) < 0.3)
          B.quad('v', p(i, W), p(i + 1, W), p(i + 1, W - 0.18), p(i, W - 0.18), [0, Math.sin(a), Math.cos(a)], '#222');
      }
    }
  return B.build(mats, new THREE.Group())[0].geometry;
}
