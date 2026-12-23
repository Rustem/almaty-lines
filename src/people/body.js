/* Almaty Lines - builds the figure of one person: body, face, hair, clothes and what they carry.
   Lengths are parts of the height h, on the head parts of its height hh. */
import { JOINT, Shape, cross, mix, rgb, shade, skinZ } from './shape.js';

const { torso: TORSO, head: HEAD, skirt: SKIRT, ground: GROUND } = JOINT;
const deg = Math.PI / 180;

/* the joints, which the pose and the shader need as well */
export function frame(p) {
  const h = p.h,
    hh = p.child ? 0.196 + (h - 1) * 0.03 : (p.woman ? 0.216 : 0.228) * (0.6 + 0.4 * (h / (p.woman ? 1.62 : 1.745)));
  return {
    h,
    hh,
    hipY: h * (p.child ? 0.5 : 0.522),
    kneeY: h * 0.284,
    ankY: h * 0.05,
    hipX: h * (p.woman ? 0.05 : 0.049),
    shY: h - hh * 1.48,
    elY: h - hh * 1.48 - h * 0.168,
    shX: h * (p.child ? 0.1 : p.woman ? 0.1 : 0.112) * (0.55 + 0.45 * p.wide),
    neckY: h - hh * 0.98,
  };
}

/* the push bar of a pram, at the height of its walker's elbows: metres up and ahead of the feet. The hands close on it at
   `hand` below the elbow; pose.js bends the arms so that they get there */
export const pushBar = (F) => ({ y: 0.605 * F.h, z: 0.232 * F.h, hand: 0.192 * F.h });

/* ---------- head: [height, half width, front, back] from under the chin to the crown ---------- */
const SKULL = [
  [-0.04, 0.1, 0.24, 0.02],
  [0.0, 0.17, 0.365, 0.06],
  [0.07, 0.235, 0.4, 0.13],
  [0.17, 0.285, 0.41, 0.24],
  [0.28, 0.318, 0.405, 0.34],
  [0.4, 0.338, 0.395, 0.42],
  [0.5, 0.342, 0.38, 0.46],
  [0.59, 0.345, 0.405, 0.475],
  [0.72, 0.342, 0.395, 0.475],
  [0.84, 0.305, 0.34, 0.425],
  [0.93, 0.225, 0.245, 0.32],
  [0.985, 0.11, 0.12, 0.17],
];
function skull(p, y) {
  let i = 1;
  while (i < SKULL.length - 1 && SKULL[i][0] < y) i++;
  const a = SKULL[i - 1],
    b = SKULL[i],
    t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))),
    m = (k) => a[k] + (b[k] - a[k]) * t,
    low = Math.max(0, 1 - Math.abs(y - 0.16) / 0.25), // jaw
    mid = Math.max(0, 1 - Math.abs(y - 0.4) / 0.2); // cheekbones
  return [
    m(1) *
      (1 + low * ((p.woman ? -0.1 : 0.02) + (p.jaw - 0.5) * 0.2) + mid * (p.face - 0.4) * 0.09 + (p.wide - 1) * low),
    m(2),
    m(3),
  ];
}
const round = (v, pow) => Math.sign(v) * Math.abs(v) ** (2 / pow);
function onHead(p, a, y, grow = 0) {
  const [x, f, b] = skull(p, y),
    c = Math.cos(a);
  return [round(Math.sin(a), 2.25) * (x + grow), round(c, 2.25) * ((c > 0 ? f : b) + grow)];
}
const faceZ = (p, x, y) => {
  const [X, f] = skull(p, y);
  return f * (1 - Math.min(1, Math.abs(x) / X) ** 2.25) ** (1 / 2.25);
};
const along = (list, d) => {
  let i = 1;
  while (i < list.length - 1 && list[i][0] < d) i++;
  const [a, u] = list[i - 1],
    [b, v] = list[i];
  return u + (v - u) * Math.max(0, Math.min(1, (d - a) / (b - a)));
};
/* where hair and hats end, by angle from the face (0) to the nape (180) */
const HEM = {
  short: [[0, 0.8], [32, 0.79], [52, 0.68], [70, 0.5], [88, 0.4], [104, 0.34], [130, 0.14], [180, 0.08]], // prettier-ignore
  side: [[0, 0.72], [32, 0.76], [52, 0.68], [70, 0.5], [88, 0.38], [104, 0.3], [130, 0.1], [180, 0.04]], // prettier-ignore
  crop: [[0, 0.83], [32, 0.82], [50, 0.72], [66, 0.56], [90, 0.46], [106, 0.4], [130, 0.24], [180, 0.18]], // prettier-ignore
  bob: [[0, 0.8], [30, 0.76], [46, 0.58], [58, 0.12], [70, 0.0], [180, -0.06]], // prettier-ignore
  long: [[0, 0.84], [24, 0.8], [44, 0.6], [56, 0.1], [68, -0.42], [180, -0.72]], // prettier-ignore
  tied: [[0, 0.82], [40, 0.76], [62, 0.58], [84, 0.44], [110, 0.34], [140, 0.2], [180, 0.14]], // prettier-ignore
  scarf: [[0, 0.8], [34, 0.74], [50, 0.5], [60, 0.05], [74, -0.24], [180, -0.42]], // prettier-ignore
  beanie: [[0, 0.7], [60, 0.62], [100, 0.5], [180, 0.36]], // prettier-ignore
  cap: [[0, 0.74], [90, 0.66], [180, 0.5]], // prettier-ignore
  hood: [[0, 1.0], [26, 0.93], [44, 0.68], [58, 0.1], [72, -0.2], [180, -0.34]], // prettier-ignore
};

export function build(p, season, fine) {
  const S = new Shape(fine),
    F = frame(p),
    { h, hh, hipY, kneeY, ankY, hipX, shY, elY, shX } = F,
    wear = p[season],
    cold = season === 'winter',
    skin = rgb(p.skin),
    hair = mix(rgb(p.hair), rgb('#a9a6a1'), p.grey),
    top = rgb(wear.top),
    legs = rgb(wear.legs),
    T = shY - hipY,
    at = (t) => hipY + t * T,
    W = p.wide,
    fem = p.woman && !p.child,
    side = fine ? 14 : 6,
    limb = fine ? 9 : 4;

  // ---- torso profile: [t, half width, half depth, forward]
  const belly = W ** 1.5,
    stout = Math.max(0, W - 1.08),
    prof =
      (fem
      ? [[-0.2, 0.082, 0.055, 0], [-0.02, 0.105 * W, 0.068 * W, -0.003], [0.14, 0.097 * W, 0.063 * W, 0], [0.34, 0.077 * belly, 0.053 * belly, 0.002], [0.5, 0.081 * W, 0.058 * W, 0.005], [0.67, 0.088 * W, 0.069 * W, 0.009], [0.84, 0.095, 0.058, 0.002], [0.96, 0.092, 0.047, -0.003], [1.03, 0.068, 0.04, -0.006], [1.085, 0.04, 0.036, -0.006], [1.13, 0.034, 0.032, -0.004]] // prettier-ignore
      : [[-0.2, 0.08, 0.055, 0], [-0.02, 0.096 * W, 0.066 * W, -0.002], [0.14, 0.093 * W, 0.063 * W, 0], [0.34, 0.087 * belly, 0.06 * belly, 0.003], [0.5, 0.092 * W, 0.063 * W, 0.004], [0.67, 0.1 * W, 0.067 * W, 0.004], [0.84, 0.107, 0.062, 0], [0.96, 0.105, 0.05, -0.003], [1.03, 0.078, 0.044, -0.006], [1.085, 0.045, 0.039, -0.006], [1.13, 0.037, 0.035, -0.004]]) // prettier-ignore
        // a stout figure carries its belly in front
        .map(([t, x, z, f]) => ({
          y: at(t),
          x: x * h,
          z: z * h,
          cz: (f + (t > 0 && t < 0.6 ? stout * 0.08 : 0)) * h,
          t,
        })),
    ringAt = (y, more = 0) => {
      let i = 1;
      while (i < prof.length - 1 && prof[i].y < y) i++;
      const a = prof[i - 1],
        b = prof[i],
        k = (y - a.y) / (b.y - a.y),
        m = (q) => a[q] + (b[q] - a[q]) * k;
      return { y, x: m('x') + more, z: m('z') + more, cz: m('cz'), t: m('t') };
    },
    bend = (r) => ({ ...r, w: [TORSO, Math.max(0, Math.min(1, (r.t - 0.05) / 0.5)), 0, 0] }),
    dusk = (c, k = 0.8) => shade(c, k);

  // ---- legs
  const covered = !(wear.skirt || wear.shorts),
    cut = wear.cut || 1,
    long = { longpuffer: 0.58, coat: 0.6, parka: 0.2 }[wear.wear] || 0,
    hemAt = (len) => hipY - len * (hipY - ankY), // of a skirt or a coat: `len` 0 hip, 1 ankle
    cloth = wear.skirt || (long > 0.5 ? long : 0),
    hidden = cloth ? hemAt(cloth) + 0.07 * h : 9, // no leg above this: a knee can never come through the cloth
    tucked = wear.boots && covered && cut < 1.15, // trousers inside the boots; wide ones fall over them
    legTube = (s, c, y1, girth, hem, ends) => {
      const J = s > 0 ? JOINT.legL : JOINT.legR,
        r = (y, x, z, a, b, more) => ({
          y,
          x: x * h,
          z: z * h,
          cx: s * hipX * (y > kneeY ? 1 : 0.96),
          w: [J, a, b, 0],
          ...more,
        }),
        list = [
          r(kneeY - 0.035 * h, 0.031 * girth, 0.034 * girth, 1, 0.9, { cz: -0.004 * h, e: 1 }),
          r(kneeY, 0.034 * girth, 0.037 * girth, 1, 0.5, {}),
          r(kneeY + 0.035 * h, 0.036 * girth, 0.04 * girth, 1, 0.1, { e: 1 }),
          r(hipY - 0.12 * h, 0.045 * Math.max(1, girth) * W, 0.052 * Math.max(1, girth) * W, 1, 0, {}),
          r(hipY - 0.045 * h, 0.046 * W, 0.055 * W, 0.92, 0, { e: 1 }),
          r(hipY + 0.025 * h, 0.034 * W, 0.044 * W, 0.45, 0, {}),
        ].filter((q) => q.y > y1 + 0.02 * h && q.y < hidden - 0.01 * h);
      if (cloth)
        list.push(r(hidden, 0.03, 0.033, 1, Math.max(0, Math.min(1, (kneeY + 0.035 * h - hidden) / (0.07 * h)))));
      if (y1 < kneeY) {
        if (y1 < kneeY - 0.1 * h && kneeY - 0.075 * h < hidden - 0.01 * h)
          list.unshift(
            r(kneeY - 0.075 * h, hem ? 0.033 * girth : 0.031, hem ? 0.036 * girth : 0.034, 1, 1, { cz: -0.007 * h }),
          );
        list.unshift(...(ends || [r(y1, 0.018, 0.02, 1, 1, {})]));
      } else list.unshift(r(y1, 0.047 * girth, 0.053 * girth, 1, 0, {}));
      S.tube(list, limb, { color: c, lid: hem ? 'b' : '', pow: 2.1 });
    };
  for (const s of [-1, 1]) {
    const J = s > 0 ? JOINT.legL : JOINT.legR,
      hem = 0.031 * (1 + (cut - 1) * 1.9);
    if (covered) {
      const end = (y, x, z, cz, w) => ({
        y: y * h,
        x: x * h,
        z: z * h,
        cx: s * hipX * 0.96,
        cz: cz * h,
        w: [J, 1, 1, w],
      });
      legTube(
        s,
        legs,
        (tucked ? 0.12 : 0.036) * h,
        1.06 * cut,
        true,
        tucked
          ? [end(0.12, 0.02, 0.022, -0.004, 0), end(0.166, 0.029, 0.032, -0.004, 0)]
          : [end(0.036, hem, hem * 1.12, 0.002, 0.25)],
      );
    } else {
      const stockings = cold || (p.woman && p.old);
      legTube(s, stockings ? (cold ? rgb('#1f2023') : shade(skin, 0.8)) : skin, 0.045 * h, 0.96, false);
      if (wear.shorts) legTube(s, legs, kneeY + 0.03 * h, 1.18, true);
    }
    // shoes, or boots with a shaft
    const c = rgb(wear.shoes),
      sole = wear.boots ? dusk(c, 0.6) : c[0] > 190 ? shade(c, 1.08) : rgb('#cfcdc8'),
      w = [J, 1, 1, 1],
      cx = s * hipX * 0.96,
      f = p.woman && !wear.boots ? 0.92 : 1,
      open = !covered && !cold && p.woman && p.eye > 0.4, // sandals and low shoes
      list = [
        { y: 0, x: 0.0255 * h * f, z: 0.072 * h, cx, cz: 0.034 * h, w, c: fine ? sole : c },
        { y: 0.013 * h, x: 0.027 * h * f, z: 0.073 * h, cx, cz: 0.034 * h, w, c },
        { y: 0.026 * h, x: 0.025 * h * f, z: 0.063 * h, cx, cz: 0.026 * h, w, e: 1, c: open ? skin : undefined },
        { y: 0.043 * h, x: 0.022 * h, z: 0.036 * h, cx, cz: 0.004 * h, w },
        { y: 0.056 * h, x: 0.021 * h, z: 0.026 * h, cx, cz: -0.001 * h, w: [J, 1, 1, 0.5], e: 1 },
      ];
    if (tucked)
      list.push(
        { y: 0.1 * h, x: 0.036 * h, z: 0.04 * h, cx, cz: -0.003 * h, w: [J, 1, 1, 0] },
        { y: 0.17 * h, x: 0.043 * h, z: 0.047 * h, cx, cz: -0.004 * h, w: [J, 1, 1, 0] },
      );
    S.on(J, 1, 1, 1).tube(list, fine ? 10 : tucked ? 6 : 5, { pow: 2.7, lid: 'bt', color: c });
  }

  // ---- hips
  const waist = wear.tuck ? 0.36 : 0.2;
  if (!wear.skirt || wear.wear !== 'dress')
    S.on(TORSO, 0, 0, 0).tube(
      [
        ringAt(at(-0.17), -0.012 * h),
        ringAt(at(-0.1), -0.002 * h),
        ringAt(at(0.02), 0.002 * h),
        ringAt(at(waist), 0.003 * h),
      ].map(bend),
      side,
      { color: legs, lid: 'b' },
    );

  /* The part of a skirt, dress or coat below the hips. Its weights: how far it follows the thigh in walking, how far it
     hangs from the knee, and how far it follows the thigh in sitting, when it lies on the lap (see crowd.js). */
  const drape = (len, c, flare, more = 0) => {
    const y1 = hemAt(len),
      a = ringAt(at(0.1), 0.004 * h + more),
      b = ringAt(at(-0.02), 0.006 * h + more),
      part = (v) => Math.max(0, Math.min(1, v)),
      list = [
        y1,
        ...(fine ? [0.12, 0.17, 0.215, 0.25, 0.284, 0.318, 0.36, 0.41] : [0.26, 0.31]).map((v) => v * h),
        hipY - 0.065 * h,
        hipY - 0.03 * h,
        b.y,
      ]
        .filter((y, i) => !i || y > y1 + 0.015 * h)
        .map((y) => {
          const t = (b.y - y) / (b.y - y1),
            down = (hipY - y) / h;
          return {
            y,
            x: b.x * (1 + (flare - 1) * t),
            z: b.z * (1 + (flare * 1.12 - 1) * t),
            cz: b.cz,
            w: [SKIRT, part(down / 0.13), part((kneeY + 0.035 * h - y) / (0.07 * h)), part(down / 0.055)],
          };
        });
    list.push({ ...a, w: [SKIRT, 0, 0, 0] });
    S.tube(list, side, { color: c, tint: fine ? (q, r, k) => shade(k, 0.94 + 0.08 * Math.cos(q * 7)) : null });
    // the inside, seen from low angles
    if (fine)
      S.tube([{ ...list[1], y: list[0].y + 0.03 * h, x: 0.01, z: 0.01 }, { ...list[0] }], side, {
        color: dusk(c, 0.35),
      });
  };
  if (wear.skirt) {
    const c = wear.wear === 'dress' ? top : legs;
    drape(wear.skirt, c, p.child ? 1.55 : 1.22 + p.jaw * 0.3);
    if (wear.wear !== 'dress')
      S.tube([ringAt(at(0.08), 0.004 * h), ringAt(at(0.37), 0.003 * h)].map(bend), side, { color: c });
  }

  // ---- upper clothes
  const kind = wear.wear,
    puff = /puffer/.test(kind),
    over = kind === 'open' ? rgb(wear.over) : top,
    pad = puff ? 0.02 : kind === 'coat' ? 0.012 : kind === 'parka' ? 0.016 : kind === 'open' ? 0.008 : 0.003,
    hem = kind === 'dress' ? 0.06 : wear.tuck ? 0.32 : long ? 0 : puff ? -0.08 : kind === 'shirt' ? -0.13 : -0.1,
    body = [],
    trunk = [], // where the triangles of the upper clothes are, and those of the sleeves
    sleeves = [],
    /* chest and sleeve cross at the shoulder; there both take their light from one common curve, so that they read as
       one piece of cloth without a groove */
    yoke = (from) => {
      const ease = (a, b, v) => {
        const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
        return t * t * (3 - 2 * t);
      };
      for (let i = from; i < S.p.length; i += 3) {
        const x = Math.abs(S.p[i]) / h,
          y = (S.p[i + 1] - shY) / h,
          z = S.p[i + 2] / h,
          X = shX / h,
          k = ease(0.03, 0.06, x) * ease(-0.1, -0.05, y) * (1 - ease(X, X + 0.02, x)),
          to = [Math.sign(S.p[i]) * Math.max(0, x - X + 0.02), Math.max(0, y + 0.02), z],
          l = Math.hypot(...to) || 1,
          n = to.map((v, j) => S.n[i + j] * (1 - k) + (v / l) * k),
          m = Math.hypot(...n) || 1;
        n.forEach((v, j) => (S.n[i + j] = v / m));
      }
    };
  {
    const y0 = at(hem),
      y1 = at(1.09),
      hangs = !puff && !long && !wear.tuck && kind !== 'dress',
      loose = hangs ? 0.005 : long ? 0.009 : 0,
      // a shirt hangs from the chest and does not follow the waist, nor curl in under the hips
      chest = ringAt(at(0.67)),
      falls = fem ? 0.7 : 1,
      hung = (y, more) => {
        const r = ringAt(hangs ? Math.max(y, at(-0.02)) : y, more);
        if (hangs && r.t < 0.67)
          for (const k of ['x', 'z']) r[k] = Math.max(r[k], r[k] + (chest[k] + more - r[k]) * falls);
        return { ...r, y, t: (y - hipY) / T };
      };
    if (puff && fine)
      for (let i = 0, n = Math.round((y1 - y0) / 0.085); i <= n * 2; i++) {
        const y = y0 + ((y1 - y0) * i) / (n * 2),
          r = ringAt(y, (pad - (i % 2 ? 0 : 0.0065)) * h);
        body.push({ ...r, dark: i % 2 ? 1 : 0.87 });
      }
    else {
      body.push(hung(y0, (pad + loose) * h));
      for (const r of prof)
        if (r.y > y0 + 0.03 * h && r.t < 1.06 && (fine || (r.t > 0.6 && r.t !== 0.84) || r.t === 0.34))
          body.push(hung(r.y, (pad + (r.t < 0.5 ? loose : 0)) * h));
      body.push(ringAt(y1, (pad * 0.5 + 0.002) * h));
    }
    const from = S.p.length,
      first = S.i.length;
    S.on(TORSO).tube(body.map(bend), side, {
      color: over,
      lid: hangs ? '' : 'b',
      tint: (a, r, c) => shade(c, (r.dark || 1) * (0.93 + 0.07 * Math.min(1, Math.max(0, (r.t || 0) + 0.2)))),
    });
    yoke(from);
    trunk.push([first, S.i.length]);
    // the open hem, seen from below
    if (hangs && fine)
      S.tube([{ ...body[0], y: y0 + 0.02 * h, x: body[0].x * 0.8, z: body[0].z * 0.8 }, body[0]].map(bend), side, {
        color: dusk(over, 0.5),
      });
    if (long) drape(long, over, kind === 'coat' ? 1.16 : 1.08, pad * h);
  }
  const hang = (y) => [TORSO, Math.max(0, Math.min(1, ((y - hipY) / T - 0.05) / 0.5)), 0, 0],
    /* a flat band up the front, a little off the cloth. It has a row at every ring of the clothes and lies on the same flat
       faces, so the cloth cannot come through it, however the body bends */
    strip = (x, half, y0, y1, c, lift = 0.0025) => {
      const n = fine ? 6 : 2,
        ys = puff
          ? Array.from({ length: n - 1 }, (_, i) => y0 + ((y1 - y0) * (i + 1)) / n)
          : body.map((r) => r.y).filter((y) => y > y0 + 0.004 * h && y < y1 - 0.004 * h),
        across = half > 0.02 * h ? [-1, 0, 1] : [-1, 1];
      S.sheet(
        [y0, ...ys, y1].map((y) =>
          across.map((u) => [x + u * half, y, skinZ(body, x + u * half, y, 2.3, false, side) + lift * h]),
        ),
        c,
        hang,
      );
    },
    /* a strap laid over the clothes: a path of { o, d } looks from o in direction d for the outermost cloth, { p, d } is a
       point as it is; e: 1 only when fine */
    strap = (path, half, c) => {
      const list = path.filter((q) => fine || !q.e),
        lift = (fine ? 0.0075 : 0.01) * h,
        put = (q, off, up) => {
          const o = (q.p || q.o).map((v, i) => v + off[i]),
            t = (q.p ? 0 : S.reach(o, q.d, q.over ? [...trunk, ...sleeves] : trunk)) + up;
          return o.map((v, i) => v + q.d[i] * t);
        },
        mid = list.map((q) => put(q, [0, 0, 0], lift));
      S.sheet(
        list.map((q, i) => {
          const a = mid[Math.max(0, i - 1)],
            b = mid[Math.min(mid.length - 1, i + 1)],
            w = cross(b.map((v, k) => v - a[k]), q.d), // prettier-ignore
            l = Math.hypot(...w) || 1,
            to = (k) => w.map((v) => (v / l) * half * k);
          return fine ? [put(q, to(-1), lift * 0.45), mid[i], put(q, to(1), lift * 0.45)] : [put(q, to(-1), lift), put(q, to(1), lift)]; // prettier-ignore
        }),
        c,
        hang,
      );
    },
    ahead = (x, t, z = 1, e = 0) => ({ o: [x * h, at(t), 0], d: [0, 0, z], e }),
    about = (a, t, e = 0) => ({ o: [0, at(t), 0], d: [Math.sin(a * deg), 0, Math.cos(a * deg)], e }),
    // over the shoulder at x: 0 is level to the front, 180 level to the back
    above = (x, a, e = 0) => ({
      o: [x * h, at(0.88), 0],
      d: [0, Math.sin(a * deg), Math.cos(a * deg)],
      over: true,
      e,
    });
  if (kind === 'open') strip(0, 0.034 * h, at(hem) + 0.004, at(1.03), top, 0.003);
  if (fine) {
    if (kind === 'shirt') {
      strip(0, 0.007 * h, at(hem) + 0.004, at(1.02), shade(over, 0.93));
      for (const s of [-1, 1])
        S.flat(
          [
            [s * 0.004 * h, at(1.0), skinZ(body, 0, at(1.0)) + 0.008 * h],
            [s * 0.036 * h, at(1.03), skinZ(body, 0.036 * h, at(1.03)) + 0.012 * h],
            [s * 0.038 * h, at(1.13), 0.02 * h],
            [s * 0.012 * h, at(1.1), 0.034 * h],
          ],
          shade(over, 1.05),
          [0, 0.4, 1],
        );
    }
    if (puff || kind === 'parka')
      strip(0, 0.0045 * h, at(hem) + 0.01, at(1.05), dusk(over, 0.62), puff ? 0.0085 : 0.003);
    if (kind === 'coat') {
      strip(0.02 * h, 0.0022 * h, at(hem), at(0.72), dusk(over, 0.6));
      for (const y of [0.18, 0.36, 0.54]) strip(0.006 * h, 0.006 * h, at(y), at(y) + 0.012 * h, dusk(over, 0.5), 0.004);
      for (const s of [-1, 1])
        S.flat(
          [
            [s * 0.004 * h, at(0.7), skinZ(body, 0, at(0.7)) + 0.006 * h],
            [s * 0.05 * h, at(0.9), skinZ(body, 0.05 * h, at(0.9)) + 0.008 * h],
            [s * 0.036 * h, at(1.07), 0.03 * h],
            [s * 0.01 * h, at(1.0), skinZ(body, 0.01 * h, at(1.0)) + 0.004 * h],
          ],
          dusk(over, 0.86),
          [0, 0.2, 1],
        );
    }
  }

  // ---- arms and hands
  const fat = (0.0265 + (fem || p.child ? 0 : 0.0035)) * (0.5 + 0.5 * W),
    thick = fat + (puff ? 0.0125 : cold ? 0.008 : kind === 'open' ? 0.006 : 0.004);
  for (const s of [-1, 1]) {
    const J = s > 0 ? JOINT.armL : JOINT.armR,
      cx = s * shX,
      wrist = elY - 0.146 * h,
      r = (y, x, z, a, b, m) => ({ y, x: x * h, z: z * h, cx: cx + s * (shY - y) * 0.02, w: [J, a, b, 0], ...m }),
      upto = shY - (shY - elY) * wear.sleeve,
      full = wear.sleeve >= 1,
      // over the shoulder the rings tip inwards, and the last ones lie inside the body: one slope from neck to arm.
      // `tip` is how far out and `y` how high above the shoulder joint the outer edge of the ring lies
      more = (thick - 0.034) * h,
      lift = pad * 0.6,
      over1 = (tilt, tip, y, a, b, turn, m) =>
        r(shY + y * h, thick * a, thick * b, turn, 0, { tilt: tilt * deg, tip, ...m }),
      glove = cold && wear.gloves;
    if (!full)
      S.tube(
        [
          r(wrist, 0.0135, 0.016, 1, 1),
          r(wrist + 0.076 * h, 0.021, 0.022, 1, 1),
          r(elY, 0.0205, 0.022, 1, 0.5),
          r(elY + 0.05 * h, 0.024, 0.026, 1, 0, { e: 1 }),
          r(shY - 0.05 * h, fat, fat, 1, 0),
        ],
        limb,
        { color: skin, pow: 2 },
      );
    const sl = [];
    if (full) {
      const k = puff ? 1.25 : 1;
      sl.push(
        r(wrist - 0.004 * h, (thick - 0.012) * 1.02, (thick - 0.01) * 1.02, 1, 1),
        r(wrist + 0.03 * h, (thick - 0.007) * k, (thick - 0.006) * k, 1, 1, { e: 1 }),
        r(elY - 0.035 * h, thick - 0.004, thick - 0.003, 1, 0.92),
        r(elY, thick - 0.003, thick - 0.002, 1, 0.5),
        r(elY + 0.035 * h, thick - 0.002, thick - 0.001, 1, 0.08, { e: 1 }),
      );
    } else sl.push(r(upto, thick * 1.03, thick * 1.1, 1, 0));
    sl.push(
      r(shY - 0.045 * h, thick, thick * 1.08, 1, 0),
      over1(35, shX + 0.029 * h + more, -0.012, 1, 1.08, 0.9, { e: 1 }),
      over1(65, shX + 0.011 * h + more * 0.6, 0.004 + lift * 0.5, 1, 1.12, 0.6),
      over1(82, shX * 0.8, 0.0135 + lift, 1, 1.2, 0.25, { e: 1 }),
      over1(90, shX * 0.54, 0.0225 + lift, 1.05, 1.25, 0),
      over1(90, shX * 0.3, 0.02 + lift, 0.95, 1.05, 0, { e: 1 }),
    );
    const from = S.p.length,
      first = S.i.length;
    S.tube(sl, limb, {
      color: over,
      lid: 'b',
      pow: 2.1,
      at: (a, q) => {
        if (q.tip === undefined) return null;
        const u = round(Math.sin(a), 2.1) * s * q.x - q.x; // from the outer edge inwards
        return [s * (q.tip + u * Math.cos(q.tilt)), q.y + u * Math.sin(q.tilt), round(Math.cos(a), 2.1) * q.z];
      },
    });
    yoke(from);
    sleeves.push([first, S.i.length]);
    const hc = glove ? rgb(wear.gloves) : skin,
      g = glove ? 0.002 : 0;
    if (p.pram) {
      // a fist round the push bar: the back of the hand, the knuckles and the fingers under the bar
      const y = elY - pushBar(F).hand;
      S.on(J, 1, 1, 0).tube(
        [
          r(y - 0.0175 * h, 0.017 + g, 0.008 + g, 1, 1, { cz: 0.001 * h, dome: 0.003 * h }),
          r(y - 0.011 * h, 0.0215 + g, 0.0155 + g, 1, 1),
          r(y + 0.01 * h, 0.022 + g, 0.0165 + g, 1, 1, { cz: 0.001 * h }),
          r(y + 0.026 * h, 0.017 + g, 0.0125 + g, 1, 1, { cz: 0.002 * h, e: 1 }),
          r(wrist + 0.006 * h, 0.0115 + g, 0.0125 + g, 1, 1),
        ],
        fine ? 9 : 4,
        { color: hc, lid: 'b', pow: 2.6 },
      );
      if (fine)
        for (let i = 0; i < 3; i++) {
          // the gaps between the fingers
          const x = cx + s * (shY - y) * 0.02 + (i - 1) * 0.0095 * h,
            q = (u, v, z) => [x + u * 0.0007 * h, y + v * h, z * h];
          S.flat([q(-1, 0.008, 0.0182 + g), q(1, 0.008, 0.0182 + g), q(1, -0.0115, 0.0162 + g), q(-1, -0.0115, 0.0162 + g)], shade(hc, 0.72), [0, 0, 1]); // prettier-ignore
        }
      continue;
    }
    S.on(J, 1, 1, 0).tube(
      [
        r(wrist - 0.098 * h, 0.0055 + g, 0.009 + g, 1, 1, { cz: 0.004 * h, dome: 0.004 * h }),
        r(wrist - 0.066 * h, 0.0085 + g, 0.018 + g, 1, 1, { cz: 0.003 * h }),
        r(wrist - 0.034 * h, 0.0105 + g, 0.021 + g, 1, 1, { cz: 0.002 * h, e: 1 }),
        r(wrist + 0.006 * h, 0.0105 + g, 0.0135 + g, 1, 1),
      ],
      fine ? 7 : 4,
      { color: hc, lid: 'b' },
    );
    if (fine)
      S.tube(
        [
          { y: wrist - 0.062 * h, x: 0.004 * h, z: 0.005 * h, cx: cx - s * 0.004 * h, cz: 0.028 * h },
          { y: wrist - 0.024 * h, x: 0.0065 * h, z: 0.008 * h, cx, cz: 0.014 * h },
        ],
        5,
        { color: shade(hc, 0.95), lid: 'b' },
      );
  }

  // ---- neck and what goes around it
  const y0 = h - hh, // chin
    hz = 0.012 * h,
    onNeck = (y, x, z, w, cz = 0) => ({ y, x: x * h, z: z * h, cz: cz * h, w: [HEAD, w, 0, 0] });
  S.tube(
    [
      onNeck(at(1.0), 0.05, 0.03, 0, -0.004),
      onNeck(at(1.12), p.woman ? 0.03 : 0.036, p.woman ? 0.031 : 0.036, 0.15, -0.003),
      onNeck(y0 + 0.2 * hh, p.woman ? 0.028 : 0.034, p.woman ? 0.031 : 0.036, 0.9, 0),
    ],
    fine ? 10 : 6,
    { color: shade(skin, 0.86), pow: 2 },
  );
  if (cold || kind === 'open') {
    const g = puff ? 0.052 : 0.045;
    S.tube(
      [
        onNeck(at(1.0), 0.06, 0.05, 0, -0.004),
        onNeck(at(1.08), g + 0.008, g + 0.004, 0, -0.004),
        onNeck(at(cold ? 1.24 : 1.15), g, g - 0.002, 0.3, 0),
        onNeck(at(cold ? 1.22 : 1.14), g - 0.008, g - 0.01, 0.3, 0),
      ],
      side,
      { color: shade(over, 0.92), pow: 2 },
    );
    if (wear.neck && wear.hat !== 'scarf')
      S.tube(
        [
          onNeck(at(1.04), 0.05, 0.05, 0, 0),
          onNeck(at(1.1), 0.063, 0.062, 0.1, 0.004),
          onNeck(at(1.2), 0.06, 0.06, 0.3, 0.006),
          onNeck(at(1.27), 0.045, 0.045, 0.4, 0.004),
        ],
        side,
        { color: rgb(wear.neck), pow: 2 },
      );
    if (cold && (puff || kind === 'parka') && wear.hat !== 'hood')
      S.tube(
        [
          { y: at(0.88), x: 0.03 * h, z: 0.01 * h, cz: -0.062 * h },
          { y: at(0.97), x: 0.062 * h, z: 0.022 * h, cz: -0.06 * h },
          { y: at(1.1), x: 0.06 * h, z: 0.024 * h, cz: -0.05 * h },
          { y: at(1.17), x: 0.045 * h, z: 0.012 * h, cz: -0.044 * h },
        ].map((r) => ({ ...r, w: [TORSO, 1, 0, 0] })),
        fine ? 10 : 6,
        { color: shade(over, 0.9), lid: 'bt' },
      );
  }

  // ---- head
  const HW = [HEAD, 1, 0, 0],
    pt = (x, y, z) => [x * hh, y0 + y * hh, hz + z * hh];
  S.on(HEAD, 1, 0, 0);
  const beard = p.beard ? mix(skin, hair, 0.55) : skin,
    ruddy = mix(skin, rgb('#c0685c'), cold ? 0.2 : 0.1);
  S.tube(
    SKULL.map(([y], i) => ({ y, w: HW, e: [1, 3, 4, 5, 7, 8, 11].includes(i) ? 1 : 0 })),
    fine ? 16 : 7,
    {
      color: skin,
      lid: 'bt',
      at: (a, r) => {
        const [x, z] = onHead(p, a, r.y);
        return pt(x, r.y, z);
      },
      tint: (a, r) => {
        const d = Math.abs(((a / deg + 180) % 360) - 180);
        if (r.y < 0.2 && d < 100 && p.beard) return beard;
        if (r.y < 0.05) return shade(skin, 0.86);
        return r.y > 0.25 && r.y < 0.45 && d > 20 && d < 60 ? ruddy : skin;
      },
    },
  );
  const EY = 0.475;
  if (fine) {
    for (const s of [-1, 1]) {
      const q = (x, y, l) => pt(s * x, y, faceZ(p, x, y) + l),
        tall = 0.021 + p.eye * 0.01 + (p.child ? 0.008 : 0),
        tilt = 0.008 * (1 - p.eye),
        x0 = 0.082,
        x1 = 0.206;
      S.flat(
        [
          q(x0, EY - 0.006, 0.004),
          q(0.115, EY - tall, 0.008),
          q(0.17, EY - tall, 0.007),
          q(x1, EY + tilt, 0.004),
          q(0.175, EY + tall, 0.008),
          q(0.115, EY + tall, 0.009),
        ],
        rgb('#ddd5cc'),
        [0, 0, 1],
      );
      const iris = [];
      for (let i = 0; i < 6; i++) {
        const a = i * 60 * deg;
        iris.push(q(0.144 + Math.cos(a) * 0.031, EY + 0.003 + Math.sin(a) * tall, 0.012));
      }
      S.flat(iris, p.hair > '#6' ? rgb('#4f6570') : rgb('#2a1c14'), [0, 0, 1]);
      const lid = shade(mix(skin, hair, p.woman && !p.child ? 0.8 : 0.5), 0.75);
      S.flat(
        [
          q(x0 - 0.004, EY - 0.002, 0.009),
          q(0.115, EY + tall - 0.003, 0.014),
          q(0.175, EY + tall - 0.003, 0.013),
          q(x1 + 0.012, EY + tilt + 0.004, 0.007),
          q(0.178, EY + tall + 0.012, 0.013),
          q(0.113, EY + tall + 0.012, 0.014),
        ],
        lid,
        [0, 0, 1],
      );
      const b = 0.575 + p.brow * 0.014,
        th = p.woman || p.child ? 0.019 : 0.032;
      S.flat(
        [
          q(0.062, b, 0.018),
          q(0.15, b + 0.012, 0.02),
          q(0.225, b - 0.008, 0.012),
          q(0.15, b + 0.012 + th, 0.02),
          q(0.066, b + th * 0.9, 0.018),
        ],
        mix(skin, hair, 0.75),
        [0, 0, 1],
      );
      // ear
      S.tube(
        [
          { y: y0 + 0.35 * hh, x: 0.02 * hh, z: 0.035 * hh, cz: hz - 0.03 * hh },
          { y: y0 + 0.43 * hh, x: 0.045 * hh, z: 0.06 * hh, cz: hz - 0.045 * hh },
          { y: y0 + 0.53 * hh, x: 0.05 * hh, z: 0.075 * hh, cz: hz - 0.055 * hh },
          { y: y0 + 0.59 * hh, x: 0.025 * hh, z: 0.045 * hh, cz: hz - 0.055 * hh },
        ].map((r) => ({ ...r, cx: s * 0.345 * hh })),
        6,
        { color: shade(ruddy, 0.95), lid: 'bt' },
      );
    }
    // nose
    const w = 0.05 + (p.woman ? 0 : 0.01) + p.face * 0.008,
      z = faceZ(p, 0, 0.35),
      out = 0.075 + p.jaw * 0.035,
      B = pt(0, 0.51, faceZ(p, 0, 0.51) + 0.01),
      N = pt(0, 0.325, z + out),
      L = pt(w, 0.3, z + 0.012),
      R = pt(-w, 0.3, z + 0.012),
      U = pt(0, 0.285, z + 0.02),
      Lb = pt(0.045, 0.46, faceZ(p, 0.045, 0.46)),
      Rb = pt(-0.045, 0.46, faceZ(p, 0.045, 0.46)),
      a = S.p.length / 3,
      i = S.i.length;
    for (const q of [B, N, L, R, U, Lb, Rb])
      S.v(...q, q === U ? shade(skin, 0.78) : q === N ? mix(skin, ruddy, 0.6) : skin);
    for (const q of [[0, 5, 1], [5, 2, 1], [0, 1, 6], [6, 1, 3], [1, 2, 4], [1, 4, 3]]) S.i.push(...q.map((k) => a + k)); // prettier-ignore
    S.smooth(a, i);
    // mouth
    const lip = mix(skin, rgb(p.woman ? '#a8403f' : '#93493f'), p.woman && !p.child ? 0.5 : 0.36),
      m = (x, y, l = 0.008) => pt(x, y, faceZ(p, Math.abs(x), y) + l),
      my = 0.185;
    S.flat([m(-0.1, my + 0.018), m(0, my - 0.003, 0.012), m(0.1, my + 0.018), m(0.032, my + 0.024, 0.012), m(0, my + 0.018, 0.013), m(-0.032, my + 0.024, 0.012)], shade(lip, 0.88), [0, 0, 1]); // prettier-ignore
    S.flat([m(-0.1, my + 0.018), m(-0.04, my - 0.03, 0.012), m(0.04, my - 0.03, 0.012), m(0.1, my + 0.018), m(0, my - 0.003, 0.012)], lip, [0, 0, 1]); // prettier-ignore
    if (p.glasses) {
      const c = rgb(p.eye > 0.5 ? '#1b1b1d' : '#5a4636'),
        g = (x, y) => pt(x, y, faceZ(p, 0.1, 0.47) + 0.045 - Math.abs(x) * 0.16);
      for (const s of [-1, 1]) {
        const o = [[0.045, 0.415], [0.235, 0.415], [0.24, 0.535], [0.04, 0.535]], // prettier-ignore
          n = [[0.058, 0.43], [0.222, 0.43], [0.226, 0.521], [0.054, 0.521]]; // prettier-ignore
        for (let k = 0; k < 4; k++) {
          const e = (k + 1) % 4;
          S.flat([g(s * o[k][0], o[k][1]), g(s * o[e][0], o[e][1]), g(s * n[e][0], n[e][1]), g(s * n[k][0], n[k][1])], c, [0, 0, 1]); // prettier-ignore
        }
        S.flat([g(s * 0.24, 0.52), g(s * 0.24, 0.5), pt(s * 0.36, 0.5, -0.02), pt(s * 0.36, 0.52, -0.02)], c, [
          s,
          0,
          0.2,
        ]);
      }
      S.flat([g(-0.045, 0.49), g(0.045, 0.49), g(0.045, 0.505), g(-0.045, 0.505)], c, [0, 0, 1]);
    }
  } else
    for (const s of [-1, 1]) {
      const q = (x, y) => pt(s * x, y, faceZ(p, x, y) + 0.03);
      S.flat([q(0.08, 0.44), q(0.2, 0.44), q(0.2, 0.52), q(0.08, 0.52)], mix(skin, rgb('#2a1c14'), 0.75), [0, 0, 1]);
    }

  // ---- hair and hats: a shell over the skull from a hem line to the crown
  const shell = (
    hemline,
    c,
    {
      grow = 0.05,
      up = grow,
      rows = fine ? 7 : 2,
      sides = fine ? 16 : 7,
      edge = 0.35,
      band,
      fall = 1,
      top: end = 1,
    } = {},
  ) => {
    const R = [];
    for (let i = 0; i <= rows; i++) {
      const t = i / rows;
      R.push({ y: t, t, w: HW, c: band && i === (fine ? 2 : 1) ? c : i ? undefined : band || c });
    }
    const bottom = S.p.length / 3;
    S.tube(R, sides, {
      lid: 't',
      pow: 2,
      at: (a, r) => {
        const d = Math.abs(((a / deg + 180) % 360) - 180),
          y1 = along(hemline, d),
          y = y1 + (end - 0.015 - y1) * Math.sin((r.t * Math.PI) / 2) ** 0.92,
          g = (r.t === 0 ? edge * grow : grow) + (up - grow) * r.t,
          low = Math.max(y, d > 50 ? 0.36 : y), // below the ears it hangs instead of following the neck
          [x, z] = onHead(p, a, Math.min(0.985, low), g),
          hang = Math.max(0, 0.3 - y);
        return pt(x * (1 - hang * 0.1 * fall), y + up * r.t ** 3, z + (d > 90 ? -hang * 0.03 : hang * 0.1));
      },
      tint: (a, r, k) => shade(k, 0.9 + 0.1 * r.t + (fine ? 0.05 * Math.cos(a * 9) : 0)),
    });
    // hair that hangs down moves less than the head
    for (let i = bottom; i < S.p.length / 3; i++) {
      const y = (S.p[i * 3 + 1] - y0) / hh;
      if (y < 0) S.s[i * 4 + 1] = 255 * Math.max(0.2, 1 + y * 1.2);
    }
  };
  const hat = cold ? wear.hat : p.style === 'cap' ? 'cap' : p.style === 'scarf' ? 'scarf' : '',
    st = p.style;
  if (hat !== 'scarf') {
    const flat = hat ? 0.6 : 1;
    if (st === 'long') shell(HEM.long, hair, { grow: 0.055 * flat, up: 0.07 * flat, edge: 1.1 });
    else if (st === 'bob') shell(HEM.bob, hair, { grow: 0.085 * flat, up: 0.075 * flat, edge: 0.8 });
    else if (/tail|bun|braid/.test(st)) {
      shell(HEM.tied, hair, { grow: 0.035, up: 0.045 });
      if (st === 'bun' && !hat)
        S.tube(
          [[0.66, 0.05, -0.5], [0.72, 0.12, -0.55], [0.82, 0.13, -0.57], [0.9, 0.05, -0.55]].map(([y, r, z]) => ({ y: y0 + y * hh, x: r * hh, z: r * hh, cz: hz + z * hh })), // prettier-ignore
          fine ? 9 : 5,
          { color: hair, lid: 'bt', pow: 2 },
        );
      else if (st !== 'bun') {
        const l = st === 'braid' ? -0.95 : -0.5;
        S.tube(
          [
            { y: l, r: 0.03, z: -0.52 },
            { y: l * 0.6, r: 0.075, z: -0.56 },
            { y: 0.1, r: 0.09, z: -0.6 },
            { y: 0.5, r: 0.08, z: -0.58, e: 1 },
            { y: 0.64, r: 0.045, z: -0.47 },
          ].map((q) => ({
            ...q,
            y: y0 + q.y * hh,
            x: q.r * hh,
            z: q.r * hh * 0.8,
            cz: hz + q.z * hh,
            w: [HEAD, q.y < 0 ? 0.6 : 1, 0, 0],
          })),
          fine ? 8 : 4,
          { color: hair, lid: 'bt', pow: 2 },
        );
      }
    } else if (st === 'bald') {
      const horseshoe = [[0, 0.8], [58, 0.72], [72, 0.5], [90, 0.42], [130, 0.16], [180, 0.1]]; // prettier-ignore
      S.tube(
        [0, 0.4, 0.75, 1].map((t) => ({ y: t, w: HW })),
        fine ? 16 : 8,
        {
          color: hair,
          at: (a, r) => {
            const d = Math.abs(((a / deg + 180) % 360) - 180),
              y1 = along(horseshoe, d),
              y = y1 + (0.78 - y1) * r.y,
              [x, z] = onHead(p, a, y, d < 60 ? -0.05 : r.y === 0 || r.y === 1 ? 0 : 0.03);
            return pt(x, y, z);
          },
        },
      );
    } else if (st === 'crop' || st === 'cap') shell(HEM.crop, mix(skin, hair, 0.88), { grow: 0.018, up: 0.035 });
    else shell(st === 'side' ? HEM.side : HEM.short, hair, { grow: 0.04 * flat, up: 0.085 * flat });
  }
  if (hat === 'scarf') {
    const c = rgb(p.scarfC);
    shell(HEM.scarf, c, { grow: 0.07, up: 0.07, edge: 1 });
    S.tube(
      [
        onNeck(at(0.98), 0.064, 0.05, 0, 0),
        onNeck(at(1.1), 0.056, 0.05, 0.2, 0.004),
        onNeck(y0 - 0.04 * hh, 0.044, 0.05, 0.7, 0.008),
        onNeck(y0 + 0.1 * hh, 0.036, 0.034, 1, 0.006),
      ],
      side,
      { color: shade(c, 0.93), pow: 2 },
    );
  }
  if (hat === 'beanie')
    shell(HEM.beanie, rgb(wear.hatC), { grow: 0.085, up: 0.12, edge: 1, band: shade(rgb(wear.hatC), 0.82) });
  if (hat === 'fur') shell(HEM.beanie, rgb('#3d3029'), { grow: 0.17, up: 0.12, edge: 0.9, band: rgb('#54443a') });
  if (hat === 'hood') shell(HEM.hood, shade(over, 0.95), { grow: 0.15, up: 0.14, edge: 0.9, fall: -1 });
  if (hat === 'cap') {
    const c = rgb(wear.hatC || p.winter.hatC);
    shell(HEM.cap, c, { grow: 0.055, up: 0.09, edge: 0.9 });
    const v = [];
    for (let k = -3; k <= 3; k++) {
      const a = k * 17 * deg;
      v.push(pt(Math.sin(a) * 0.36, 0.72 - Math.abs(k) * 0.006, 0.2 + Math.cos(a) * 0.52));
    }
    v.push(pt(0.33, 0.745, 0.16), pt(-0.33, 0.745, 0.16));
    S.flat(v, shade(c, 0.85), [0, 1, 0]).flat(v, shade(c, 0.5), [0, -1, 0]);
  }

  // ---- things carried
  S.on(TORSO);
  const bag = rgb(p.bagC),
    back = (y) => skinZ(body, 0, y, 2.3, true);
  if (p.bag === 'pack' && p.role !== 'rider') {
    const k = p.child ? 0.85 : 1,
      d = back(at(0.6)) - 0.004 * h;
    S.tube(
      [
        { y: at(0.14), x: 0.072, z: 0.032 },
        { y: at(0.2), x: 0.084, z: 0.045 },
        { y: at(0.6), x: 0.082, z: 0.044 },
        { y: at(0.88), x: 0.07, z: 0.034 },
        { y: at(0.96), x: 0.045, z: 0.018 },
      ].map((r) => ({ ...r, x: r.x * h * k, z: r.z * h * k, cz: d - r.z * h * k * 0.8, w: [TORSO, 1, 0, 0] })),
      fine ? 12 : 6,
      { color: bag, lid: 'bt', pow: 4 },
    );
    if (fine) S.box(0, at(0.36), d - 0.084 * h * k, 0.12 * h * k, 0.1 * h, 0.022 * h, shade(bag, 0.85));
    // from behind the top of the pack over the shoulder, down the chest and under the arm to its lower corner
    for (const s of [-1, 1])
      strap(
        [
          ahead(s * 0.058, 0.84, -1),
          above(s * 0.06, 150),
          above(s * 0.061, 122, 1),
          above(s * 0.062, 98),
          above(s * 0.062, 74, 1),
          above(s * 0.062, 50),
          above(s * 0.063, 22, 1),
          ahead(s * 0.065, 0.84),
          ahead(s * 0.067, 0.75, 1, 1),
          ahead(s * 0.069, 0.67),
          ahead(s * 0.071, 0.585, 1, 1),
          about(s * 54, 0.5),
          about(s * 66, 0.42, 1),
          about(s * 80, 0.34),
          about(s * 102, 0.29),
          { p: [s * 0.076 * h * k, at(0.25), d - 0.012 * h], d: [s, 0, 0] },
        ],
        0.0105 * h,
        shade(bag, 0.8),
      );
  } else if (p.bag === 'shoulder') {
    const x = -(shX + 0.012 * h),
      y = at(0.18);
    S.box(x, y, -0.012 * h, 0.05 * h, 0.12 * h, 0.17 * h, bag);
    if (fine) {
      // the strap: up in front of the shoulder, over it and down behind
      const d = thick * 1.22 + 0.006,
        up = 0.018 + pad * 0.6,
        line =
          [[0.05, 0], [d, -0.03], [d * 0.88, 0.002], [d * 0.35, up], [-d * 0.35, up], [-d * 0.88, 0.002], [-d, -0.03], [-0.06, 0]] // prettier-ignore
            .map(([z, v], i, l) => {
              const low = !i || i === l.length - 1;
              return [low ? x : -shX + 0.012 * h, low ? y + 0.055 * h : shY + v * h, z * h];
            });
      for (let i = 1; i < line.length; i++) {
        const [A, B] = [line[i - 1], line[i]],
          side = (q, k) => [q[0] + k * 0.006 * h, q[1] - k * 0.001 * h, q[2]],
          out = [0, Math.max(0, (A[1] + B[1]) / 2 - shY + 0.02 * h), (A[2] + B[2]) / 2];
        for (const e of [1, -1])
          S.flat([side(A, -1), side(A, 1), side(B, 1), side(B, -1)], shade(bag, 0.8), out.map((v) => v * e)); // prettier-ignore
      }
    }
  } else if (p.bag === 'cross') {
    S.box(0.075 * h, at(0.1), skinZ(body, 0.07 * h, at(0.12)) + 0.018 * h, 0.1 * h, 0.075 * h, 0.035 * h, bag, 0.5);
    strap(
      [
        ahead(0.062, 0.16),
        ahead(0.036, 0.42),
        ahead(0.006, 0.62, 1, 1),
        ahead(-0.03, 0.8),
        above(-0.054, 30),
        above(-0.058, 60, 1),
        above(-0.06, 92),
        above(-0.058, 125, 1),
        above(-0.054, 155),
        ahead(-0.02, 0.72, -1),
        ahead(0.014, 0.52, -1, 1),
        ahead(0.045, 0.34, -1),
        about(132, 0.27),
        about(104, 0.21, 1),
        about(76, 0.16),
        about(56, 0.13, 1),
      ],
      0.007 * h,
      shade(bag, 0.8),
    );
  } else if (p.bag === 'carrier' || p.bag === 'case') {
    const y = elY - 0.146 * h - 0.075 * h,
      x = shX + 0.012 * h,
      soft = p.bag === 'carrier';
    S.on(JOINT.armL, 1, 0.98, 0);
    S.box(x, y - (soft ? 0.12 : 0.09) * h, 0.004 * h, (soft ? 0.07 : 0.045) * h, (soft ? 0.17 : 0.15) * h, (soft ? 0.14 : 0.21) * h, soft ? rgb(p.carrierC) : bag, 0, soft ? 0.08 : 0); // prettier-ignore
    if (fine)
      S.box(x, y - 0.02 * h, 0.004 * h, 0.006 * h, 0.05 * h, 0.07 * h, shade(soft ? rgb(p.carrierC) : bag, 0.75));
  }
  if (p.phone && fine && !p.pram)
    S.on(JOINT.armR, 1, 1, 0).box(
      -shX + 0.012 * h,
      elY - 0.226 * h,
      0.012 * h,
      0.006 * h,
      0.076 * h,
      0.037 * h,
      rgb('#15161a'),
    );
  if (p.pram) pram(S, p, fine, pushBar(F));
  return S;
}

/* a pram, pushed at arm's length; it rolls on the ground, so it takes no part in the walk */
function pram(S, p, fine, bar) {
  S.on(GROUND, 0, 0, 0);
  const z = 0.92,
    n = fine ? 12 : 7,
    w = 0.21,
    c = rgb(p.bagC),
    lining = mix(c, rgb('#b9b4aa'), 0.45),
    blanket = rgb(['#d9cfb9', '#a9bccb', '#d3aeb0', '#b4c2a4', '#e4e0d6'][p.seed % 5]),
    metal = rgb('#3a3d41');
  S.tube(
    [
      { y: 0.5, x: w * 0.8, z: 0.27, cz: z },
      { y: 0.56, x: w * 0.95, z: 0.34, cz: z },
      { y: 0.76, x: w, z: 0.4, cz: z },
      { y: 0.78, x: w * 0.9, z: 0.37, cz: z, c: lining },
      { y: 0.66, x: w * 0.82, z: 0.33, cz: z },
    ],
    n,
    { color: c, lid: 'bt', pow: 3 },
  );
  // a sleeping baby: a small shape under a blanket, the head in a bonnet under the hood
  S.tube(
    [
      { y: 0.65, x: w * 0.84, z: 0.25, cz: z + 0.075 },
      { y: 0.7, x: w * 0.78, z: 0.235, cz: z + 0.07 },
      { y: 0.745, x: w * 0.5, z: 0.19, cz: z + 0.04, dome: 0.018 },
    ],
    n,
    { color: blanket, lid: 't', pow: 2.6, tint: (a, r, k) => shade(k, r.y < 0.68 ? 0.82 : 1) },
  );
  const bonnet = mix(blanket, rgb('#f4f1ea'), 0.65),
    H = [[-0.285, 0.022], [-0.262, 0.05], [-0.22, 0.066], [-0.185, 0.067, rgb(p.skin)], [-0.145, 0.055], [-0.115, 0.03]]; // prettier-ignore
  S.tube(
    H.filter((q, i) => fine || i !== 1).map(([y, r, k]) => ({ y, r, c: k })),
    fine ? 10 : 6,
    {
      color: bonnet,
      lid: 'bt',
      at: (a, q) => [Math.sin(a) * q.r, 0.745 - Math.cos(a) * q.r, z + q.y],
    },
  );
  // folding hood over the end nearer to the walker, open towards the far end
  const R = [];
  for (let i = 0; i <= (fine ? 5 : 3); i++) {
    const a = (i / (fine ? 5 : 3)) * 100 * deg;
    R.push(a);
  }
  for (let i = 0; i < R.length - 1; i++) {
    const m = fine ? 6 : 3;
    for (let j = 0; j < m; j++) {
      const q = (a, b) => [
        Math.cos(b) * w,
        0.76 + Math.sin(b) * 0.36 * Math.sin(Math.max(0.12, a)),
        z - 0.02 - Math.cos(a) * 0.38 * (0.35 + 0.65 * Math.sin(b)),
      ];
      const f = [q(R[i], (j / m) * Math.PI), q(R[i], ((j + 1) / m) * Math.PI), q(R[i + 1], ((j + 1) / m) * Math.PI), q(R[i + 1], (j / m) * Math.PI)]; // prettier-ignore
      const b = ((j + 0.5) / m) * Math.PI,
        o = [Math.cos(b), Math.sin(b), -0.4];
      S.flat(f, shade(c, i % 2 ? 0.92 : 0.8), o).flat(
        f,
        shade(c, 0.4),
        o.map((v) => -v),
      );
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (w - 0.01);
    S.box(x, 0.36, z, 0.02, 0.34, 0.025, metal, 0, 1.1);
    if (fine) S.box(x, 0.36, z, 0.02, 0.34, 0.025, metal, 0, -1.1);
    // the push rod, from the side of the body up to the end of the bar
    const y0 = 0.6,
      z0 = 0.66,
      l = Math.hypot(bar.y - y0, bar.z - z0) / 0.01,
      [u, v] = [(bar.z - z0) / l, (y0 - bar.y) / l], // across the rod
      side = (q, y, z) => [[y + u, z + v], [y - u, z - v]].map(([a, b]) => [x + q * 0.01, a, b]); // prettier-ignore
    for (const [e, f, to] of [
      [side(-1, y0, z0), side(-1, bar.y, bar.z), [-1, 0, 0]],
      [side(1, y0, z0), side(1, bar.y, bar.z), [1, 0, 0]],
    ])
      S.flat([e[0], e[1], f[1], f[0]], metal, to);
    for (const e of [0, 1]) {
      const [a, b, c, d] = [side(-1, y0, z0), side(1, y0, z0), side(1, bar.y, bar.z), side(-1, bar.y, bar.z)];
      S.flat([a[e], b[e], c[e], d[e]], metal, [0, e ? -u : u, e ? -v : v]);
    }
    for (const e of [-0.22, 0.22]) {
      const k = fine ? 12 : 7,
        r = 0.13,
        rim = [];
      for (let i = 0; i < k; i++)
        rim.push([x + s * 0.02, r + Math.sin((i / k) * 6.283) * r, z + e + Math.cos((i / k) * 6.283) * r]);
      S.flat(rim, rgb('#202124'), [s, 0, 0]).flat(
        rim.map((q) => [q[0] - s * 0.03, q[1], q[2]]),
        rgb('#202124'),
        [-s, 0, 0],
      );
      if (fine)
        S.flat(
          rim.map((q) => [q[0] + s * 0.002, r + (q[1] - r) * 0.6, z + e + (q[2] - z - e) * 0.6]),
          rgb('#a5a8ab'),
          [s, 0, 0],
        );
    }
  }
  const k = fine ? 6 : 4,
    end = w + 0.008,
    ring = (x) => Array.from({ length: k }, (_, i) => [x, bar.y + Math.cos((i / k) * 6.283) * 0.0145, bar.z + Math.sin((i / k) * 6.283) * 0.0145]), // prettier-ignore
    [A, B] = [ring(-end), ring(end)],
    black = rgb('#1c1d1f');
  for (let i = 0; i < k; i++) {
    const j = (i + 1) % k,
      m = ((i + 0.5) / k) * 6.283;
    S.flat([A[i], A[j], B[j], B[i]], black, [0, Math.cos(m), Math.sin(m)]);
  }
  S.flat(A, black, [-1, 0, 0]).flat(B, black, [1, 0, 0]);
}
