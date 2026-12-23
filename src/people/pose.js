/* Almaty Lines - how people hold themselves: walking, standing, sitting. Angles in radians, forward is positive.
   The walk uses the usual hip, knee and ankle curves of human gait; the body height follows from the lower foot, so
   feet stay on the ground, and the step follows the distance walked, so they do not slide. */
import { pushBar } from './body.js';

const N = 64,
  D = Math.PI / 180;
/* one stride from heel strike to heel strike, in twentieths */
const HIP = [24, 23, 20, 15, 10, 4, -1, -6, -10, -14, -16, -13, -5, 6, 17, 25, 29, 30, 28, 25],
  KNEE = [3, 9, 15, 17, 15, 11, 7, 5, 5, 8, 16, 29, 45, 58, 61, 54, 39, 21, 7, 2],
  ANKLE = [1, -5, -4, 0, 3, 5, 7, 9, 10, 9, 4, -7, -15, -12, -6, -1, 2, 3, 3, 3];
const curve = (a) =>
  Float32Array.from({ length: N + 1 }, (_, i) => {
    const u = ((i % N) / N) * a.length,
      k = Math.floor(u),
      t = u - k,
      q = (j) => a[(j + a.length) % a.length],
      [p0, p1, p2, p3] = [q(k - 1), q(k), q(k + 1), q(k + 2)];
    return D * (p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))));
  });
const hip = curve(HIP),
  knee = curve(KNEE),
  ankle = curve(ANKLE);
const read = (c, u) => {
  const x = (u - Math.floor(u)) * N,
    i = x | 0;
  return c[i] + (c[i + 1] - c[i]) * (x - i);
};
/* metres walked in one stride (two steps); long legs and a quick walk make it longer */
export const stride = (w) => 1.68 * w.F.hipY * w.gait;

/* lowest point of a leg below the hip */
function reach(F, a, b, c) {
  const t = a - b,
    y = Math.cos(a) * (F.hipY - F.kneeY) + Math.cos(t) * (F.kneeY - F.ankY),
    f = t + c,
    s = Math.sin(f),
    d = Math.cos(f) * F.ankY;
  return y + Math.max(d + s * 0.035 * F.h, d - s * 0.085 * F.h);
}

/* how far the thigh is raised when someone sits with the hip at height y and the shin tipped by t, so that the sole is
   on the floor; the legs of small children hang */
function thigh(F, y, t) {
  const c = (y - F.ankY - Math.cos(t) * (F.kneeY - F.ankY)) / (F.hipY - F.kneeY);
  return Math.acos(Math.max(-0.1, Math.min(0.6, c)));
}

/* shoulder and elbow angles that bring the hands to the push bar of a pram, wherever the body is in its step and
   however the ground slopes under the wheels */
function push(F, root, lean, slope) {
  const b = pushBar(F),
    y = b.y * Math.cos(slope) + b.z * Math.sin(slope) - root - F.hipY,
    z = b.z * Math.cos(slope) - b.y * Math.sin(slope),
    down = F.shY - F.hipY - (y * Math.cos(lean) + z * Math.sin(lean)),
    out = z * Math.cos(lean) - y * Math.sin(lean),
    l1 = F.shY - F.elY,
    d = Math.min(Math.hypot(down, out), (l1 + b.hand) * 0.995),
    el = Math.acos(Math.max(-1, Math.min(1, (d * d - l1 * l1 - b.hand * b.hand) / (2 * l1 * b.hand))));
  return [Math.atan2(out, down) - Math.atan2(b.hand * Math.sin(el), l1 + b.hand * Math.cos(el)), el];
}

/* Fills o (see people.js for the layout of the numbers) for person w at time t. */
export function pose(w, t, o, k) {
  const F = w.F,
    g = w.go, // 0 standing .. 1 walking
    A = w.gait * g,
    p = w.look,
    sit = w.sit;
  let la, lb, lc, ra, rb, rc;
  const ph = w.ph;
  let lean = 0.025 * g + (p.old ? 0.07 : 0),
    twist = 0,
    headYaw = 0,
    headDown = p.old ? -0.03 : 0.02,
    sl = 0.03,
    sr = 0.03,
    ol = 0.055 + w.slack * 0.04,
    or = ol,
    el = 0.2 + w.slack * 0.15,
    er = el + 0.04,
    il = 0.25,
    ir = 0.25,
    root;
  if (sit) {
    const q = w.slack;
    root = w.seat - F.hipY + 0.055 * F.h;
    // one foot a little further forward; the thighs slope as far as the soles need to rest on the floor
    lc = 0.14 * q - 0.08;
    rc = -0.02 - 0.25 * q;
    la = thigh(F, root + F.hipY, lc);
    ra = thigh(F, root + F.hipY, rc);
    lb = la + lc;
    rb = ra + rc;
    lean = q > 0.55 ? 0.12 : -0.08;
    sl = 0.42 + lean;
    sr = 0.46 + lean;
    el = 0.75 + q * 0.2;
    er = 0.8;
    il = ir = 0.45;
    ol = or = 0.12;
  } else {
    // one leg bears the weight while standing, and it changes now and then
    const s = Math.sin(t * 0.13 + w.slack * 40) > 0 ? 1 : -1,
      still = 1 - g;
    w.lean += (s - w.lean) * 0.02;
    const rest = w.lean * still;
    la = read(hip, ph) * A + Math.max(0, -rest) * 0.16;
    lb = read(knee, ph) * (0.4 + 0.6 * w.gait) * g + Math.max(0, -rest) * 0.26 + 0.02;
    lc = read(ankle, ph) * A + (Math.max(0, -rest) * 0.1 + 0.02) * still;
    ra = read(hip, ph + 0.5) * A + Math.max(0, rest) * 0.16;
    rb = read(knee, ph + 0.5) * (0.4 + 0.6 * w.gait) * g + Math.max(0, rest) * 0.26 + 0.02;
    rc = read(ankle, ph + 0.5) * A + (Math.max(0, rest) * 0.1 + 0.02) * still;
    root = Math.max(reach(F, la, lb, lc), reach(F, ra, rb, rc)) - F.hipY;
    const c = Math.cos((ph - 0.02) * 6.283) * A,
      swing = p.old ? 0.26 : 0.36;
    twist = -0.07 * c;
    sl += -swing * c - 0.02;
    sr += swing * c - 0.02;
    el += g * (0.2 - 0.2 * c);
    er += g * (0.2 + 0.2 * c);
    twist += still * Math.sin(t * 0.31 + w.slack * 9) * 0.05;
  }
  // what the hands and the head do
  const idle = Math.sin(t * 0.21 + w.slack * 50) + Math.sin(t * 0.137 + w.slack * 23);
  headYaw = idle * (g > 0.5 ? 0.1 : 0.24) + (w.gaze || 0);
  if (p.pram) {
    twist = 0;
    [sl, el] = [sr, er] = push(F, root, lean, w.grade || 0);
    ol = or = 0;
    il = ir = 0.08;
  } else {
    if (w.phone > 0.01) {
      const q = w.phone;
      sr += (0.42 + (sit ? 0.12 : 0) - sr) * q;
      er += (1.85 - er) * q;
      ir += (0.62 - ir) * q;
      or += (0.05 - or) * q;
      headDown += (0.42 - headDown) * q;
      headYaw += (-0.06 - headYaw) * q;
    }
    if (p.bag === 'carrier' || p.bag === 'case') {
      sl *= 0.5;
      el *= 0.35;
      ol += 0.05;
    }
    if (p.bag === 'shoulder' && !(w.phone > 0.5)) or += 0.14;
    if (w.hand) {
      // holding hands: + a child on the left, - on the right; the child itself reaches up
      if (p.child) {
        if (w.hand > 0) ((ol = 1.02), (el = 0.5), (sl = 0.12), (il = -0.5));
        else ((or = 1.02), (er = 0.5), (sr = 0.12), (ir = -0.5));
      } else if (w.hand > 0) ((ol = 0.3), (el = 0.12), (sl = 0.05));
      else ((or = 0.3), (er = 0.12), (sr = 0.05));
    }
    if (w.talk > 0.01 && !(w.phone > 0.5)) {
      const q = w.talk * Math.max(0, Math.sin(t * 0.9 + w.slack * 30)) * 0.8;
      er += (1.25 + Math.sin(t * 3.1 + w.slack * 9) * 0.2 - er) * q;
      sr += (0.25 - sr) * q;
    }
  }
  o[k + 4] = root;
  o[k + 5] = twist;
  o[k + 6] = lean;
  o[k + 7] = headYaw;
  o[k + 8] = la;
  o[k + 9] = lb;
  o[k + 10] = lc;
  o[k + 11] = headDown;
  o[k + 12] = ra;
  o[k + 13] = rb;
  o[k + 14] = rc;
  o[k + 15] = w.grade || 0;
  o[k + 16] = sl;
  o[k + 17] = ol;
  o[k + 18] = el;
  o[k + 19] = il;
  o[k + 20] = sr;
  o[k + 21] = or;
  o[k + 22] = er;
  o[k + 23] = ir;
}
