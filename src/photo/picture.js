/* Almaty Lines - takes one picture of the world as the camera sees it, larger than the screen shows it.
   The game's own picture is made larger for a moment and copied before the browser shows anything, so nothing jumps,
   no second set of shaders is needed, and the normal game pays nothing. */
import { sized } from './frame.js';

export const SHORT = 1080; // pixels of the short side
const LESS = [1, 0.75, 0.5], // of that, when memory is short
  // the same view several times, moved by parts of a pixel, and the average of them: smooth edges on every phone
  AT = [[-0.125, -0.375], [0.375, -0.125], [-0.375, 0.125], [0.125, 0.375]]; // prettier-ignore

const sheet = document.createElement('canvas');
/* gives the memory back */
export const forget = () => sized(sheet, 0, 0);

/* `lens` is what game.js lends: { G, cam, renderer, lens(w, h), size() }.
   Returns { canvas, small } with small true if it had to be made smaller, or null if the device could not do it at all.
   The canvas is used again by the next picture. Must run while nothing else moves the camera. */
export function takePicture({ G, cam, renderer, lens, size }, short = SHORT) {
  G.render(); // signs that come into view for the first time are painted now, not halfway through
  const k = short / Math.min(innerWidth, innerHeight),
    samples = G.low ? 2 : 4;
  let got = null;
  for (const less of LESS) {
    const w = Math.round(innerWidth * k * less),
      h = Math.round(innerHeight * k * less);
    if (expose(w, h)) {
      got = { canvas: sheet, small: less < 1 };
      break;
    }
  }
  size();
  G.render();
  return got;

  function expose(w, h) {
    const gl = renderer.getContext(),
      auto = renderer.shadowMap.autoUpdate;
    try {
      const g = sized(sheet, w, h).getContext('2d', { alpha: false, willReadFrequently: true });
      if (!g) return false;
      lens(w, h);
      if (gl.isContextLost() || gl.drawingBufferWidth < w || gl.drawingBufferHeight < h) return false;
      for (let i = 0; i < samples; i++) {
        cam.setViewOffset(w, h, ...AT[i], w, h);
        G.render();
        renderer.shadowMap.autoUpdate = false; // the sun stands still
        g.globalAlpha = 1 / (i + 1);
        g.drawImage(renderer.domElement, 0, 0);
      }
      g.globalAlpha = 1;
      return gl.getError() !== gl.OUT_OF_MEMORY;
    } catch (e) {
      return false; // some browsers throw when a canvas is too much for them
    } finally {
      cam.clearViewOffset();
      renderer.shadowMap.autoUpdate = auto;
    }
  }
}
