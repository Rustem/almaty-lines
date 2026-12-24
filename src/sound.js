/* Almaty Lines - the sound of the city, all synthesised with Web Audio: no recordings, nothing to license.
   What it should sound like, and what is only estimated, is in docs/research/soundscape.md. Every pitch, rhythm
   and level here is ESTIMATED; nothing was compared with a recording.

   Nodes: a fixed set of looping voices (beds, two vehicles, four cars, water, people) whose gain and pan are moved
   about six times a second, plus short-lived one-shots (bells, birds, steps) scheduled on the audio clock.

   Outside this file, a system adds its own sounds with
     sound.one(name, (kit, at, loudness, bus, pan) => {})   then  sound.play(name, at)
     sound.layer({ build(kit) -> state, update(kit, state, world, dt) })   a continuous sound
     sound.surface((world) => 'metal' | null)   what is underfoot, for the footsteps
     sound.space((world) => ({ cut, gain }) | null)   muffle the street (a tunnel, a hall)
   See `kit` below for what they get. */
import { clamp, lerp } from './math.js';
import { nearestRoad } from './map.js';
import { on } from './world.js';
import { fleet } from './transport.js';
import { peds } from './people/index.js';
import { cars } from './streets.js';
import { KT, PYLONS, APPLE, cabins } from './koktobe.js';

const MASTER = 1.25,
  RIDERS = 1.3, // the passengers' murmur in a full tram or bus
  GREEN_BAZAAR = [960, -870], // docs/research/soundscape.md
  hill = [[...APPLE, 4]]; // the one fountain heard up on Kok-Tobe (its sound is estimated)

/* ---------- registries ---------- */
const ones = new Map(),
  layers = [],
  surfaces = [],
  spaces = [];

/* a seeded generator: the same walk sounds the same */
const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* linear up to 0.7, then bends over: whatever piles up, the output cannot pass full scale */
function limiterCurve() {
  const n = 2049,
    c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1,
      a = Math.abs(x);
    c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28));
  }
  return c;
}

/* ---------- one engine: one audio context (live, or offline for measuring) ---------- */
function engine(ctx, places) {
  const rand = seeded(1854),
    rr = (a, b) => a + rand() * (b - a),
    node = (n, to) => (n.connect(to), n),
    gain = (v, to) => {
      const g = ctx.createGain();
      g.gain.value = v;
      return node(g, to);
    },
    filter = (type, f, q, to) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return node(b, to);
    },
    panner = (to) => {
      if (!ctx.createStereoPanner) return gain(1, to);
      return node(ctx.createStereoPanner(), to);
    };

  // master <- limiter <- [ world <- [ street (muffled indoors), here (the vehicle round you) ], ui ]
  const limit = ctx.createWaveShaper();
  limit.curve = limiterCurve();
  limit.connect(ctx.destination);
  const master = gain(MASTER, limit),
    world = gain(1, master),
    streetGain = gain(1, world),
    street = filter('lowpass', 18000, 0.5, streetGain),
    here = gain(1, world),
    ui = gain(1, master),
    bus = { out: street, in: here, ui };

  /* two loops of noise everything shares: rumbly (brown) and bright (white) */
  const noiseBuffer = (brown) => {
    const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
      d = b.getChannelData(0),
      r = seeded(brown ? 7 : 11);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const w = r() * 2 - 1;
      l = l * 0.97 + w * 0.1;
      d[i] = brown ? l * 1.3 : w * 0.5;
    }
    return b;
  };
  const brown = noiseBuffer(true),
    white = noiseBuffer(false);
  const loop = (buffer) => {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.start(0, rand() * 2);
    return s;
  };

  const kit = {
    ctx,
    bus,
    rand,
    rr,
    gain,
    filter,
    panner,
    /* move a parameter smoothly; `tc` seconds */
    set(p, v, tc = 0.15) {
      if (p) p.setTargetAtTime(v, ctx.currentTime, tc);
    },
    /* a silent looping noise voice; set .g.gain, .f, .pan.pan */
    noise(isBrown, type, f, q = 0.7, to = street) {
      const pan = panner(to),
        g = gain(0, pan),
        b = filter(type, f, q, g);
      loop(isBrown ? brown : white).connect(b);
      return { g: g.gain, f: b.frequency, pan: pan.pan, input: b };
    },
    osc(type, f, to) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(to);
      o.start();
      return o;
    },
    /* one note: from f (to f1), starting `delay` s from now */
    tone(f, delay, dur, vol, type = 'sine', to = ui, pan = 0, f1 = 0, attack = 0.006) {
      const t = ctx.currentTime + delay,
        o = ctx.createOscillator(),
        g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur / 2));
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g);
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        g.connect(p).connect(to);
      } else g.connect(to);
      o.start(t);
      o.stop(t + dur + 0.05);
    },
    /* one puff of filtered noise */
    burst(delay, dur, vol, type, f, q = 0.7, to = street, pan = 0, attack = 0.005) {
      const t = ctx.currentTime + delay,
        s = ctx.createBufferSource(),
        b = ctx.createBiquadFilter(),
        g = ctx.createGain();
      s.buffer = white;
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, dur / 2));
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      s.connect(b).connect(g);
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = pan;
        g.connect(p).connect(to);
      } else g.connect(to);
      s.start(t, rand() * 2.5);
      s.stop(t + dur + 0.05);
    },
  };
  const { set, tone, burst, noise, osc } = kit;

  const rasp = filter('bandpass', 1300, 0.9, street);

  /* ---------- where things are from the ears ---------- */
  let ear = { x: 0, z: 0, fx: 0, fz: 1 };
  const panOf = (x, z) => {
    const dx = x - ear.x,
      dz = z - ear.z,
      d = Math.hypot(dx, dz);
    return d < 0.5 ? 0 : clamp((dz * ear.fx - dx * ear.fz) / d, -1, 1) * 0.8 * Math.min(1, d / 4);
  };
  const near = (d, r) => Math.max(0, 1 - d / r) ** 1.6;
  kit.place = (x, z, r) => {
    const d = Math.hypot(x - ear.x, z - ear.z);
    return { d, a: near(d, r), pan: panOf(x, z) };
  };

  /* ---------- the looping voices ---------- */
  const city = noise(true, 'lowpass', 400),
    hiss = noise(false, 'bandpass', 900, 0.3),
    wind = noise(true, 'bandpass', 380, 0.9),
    leaves = noise(false, 'highpass', 3000),
    river = noise(true, 'bandpass', 1100, 0.5),
    riverLow = noise(true, 'lowpass', 340),
    aryk = noise(false, 'bandpass', 2500, 2),
    fountain = noise(false, 'highpass', 1100),
    // people on the pavement, heard with the street; and passengers beside you, heard in the vehicle
    voices = (to) => [noise(true, 'bandpass', 520, 3, to), noise(true, 'bandpass', 1150, 4, to)],
    crowd = voices(street),
    riders = voices(here);

  /* one tram, trolleybus or bus: motor (two oscillators), wheels, compressor or squeal */
  const vehicle = () => {
    const toStreet = gain(1, street),
      toHere = gain(0, here),
      pan = panner(toStreet),
      level = gain(1, pan);
    pan.connect(toHere);
    const motor = gain(0, level),
      f = filter('lowpass', 400, 0.7, motor),
      second = gain(0.5, f),
      squeal = gain(0, level),
      s1 = osc('sine', 3100, squeal),
      wobble = gain(45, s1.frequency);
    osc('sine', 6, wobble);
    const roll = gain(0, level),
      rf = filter('lowpass', 320, 0.7, roll);
    loop(brown).connect(rf);
    return {
      v: null,
      pan: pan.pan,
      toStreet: toStreet.gain,
      toHere: toHere.gain,
      o1: osc('sawtooth', 60, f),
      o2: osc('triangle', 90, second),
      motor: motor.gain,
      f: f.frequency,
      squeal: squeal.gain,
      s1: s1.frequency,
      roll: roll.gain,
      rf: rf.frequency,
    };
  };
  const vehicles = [vehicle(), vehicle()];
  /* a passing car: tyres and a low motor */
  const car = () => {
    const pan = panner(street),
      g = gain(0, pan),
      tyre = filter('bandpass', 850, 1.3, g),
      air = filter('lowpass', 2500, 0.7, tyre),
      mg = gain(0.11, g),
      mf = filter('lowpass', 160, 0.7, mg);
    loop(white).connect(air);
    return {
      c: null,
      g: g.gain,
      pan: pan.pan,
      tyre: tyre.frequency,
      air: air.frequency,
      motor: osc('sawtooth', 55, mf).frequency,
    };
  };
  const carVoices = [car(), car(), car(), car()];
  /* the gondola's machinery */
  const hum = { g: gain(0, here) };
  osc('sine', 100, gain(0.8, hum.g));
  osc('triangle', 201, gain(0.25, hum.g));

  /* the nearest K of a list into voices that keep their source while it stays among them */
  const best = [],
    bestD = [];
  function assign(list, voices, key, range) {
    const K = voices.length;
    let n = 0;
    for (const it of list) {
      const d = Math.hypot(it.x - ear.x, it.z - ear.z);
      if (d >= range || (n === K && d >= bestD[K - 1])) continue;
      let i = n < K ? n++ : K - 1;
      while (i > 0 && bestD[i - 1] > d) {
        best[i] = best[i - 1];
        bestD[i] = bestD[i - 1];
        i--;
      }
      best[i] = it;
      bestD[i] = d;
    }
    best.length = n;
    for (const q of voices) if (q[key] && !best.includes(q[key])) q[key] = null;
    for (const it of best)
      if (!voices.some((q) => q[key] === it)) {
        const q = voices.find((p) => !p[key]);
        q[key] = it;
        q.fresh = true;
      }
  }

  /* ---------- state between updates ---------- */
  const seen = new WeakMap(), // per vehicle: what it was doing last time
    was = (o) => {
      let m = seen.get(o);
      if (!m) seen.set(o, (m = { v: o.v, yaw: o.yaw, door: o.doorT, joint: 0, turn: 0, air: 3, comp: rr(8, 40) }));
      return m;
    },
    built = new Map(); // the layers' own state
  let foot = 0.5,
    feet = null,
    bird = 1.5,
    babble = 0,
    drop = 0,
    honk = 20,
    along = null, // the cabin's place on the cable last time
    gust = 0.5,
    gustT = 0;

  function play(name, at) {
    const f = ones.get(name);
    if (!f) return;
    let a = 1,
      p = 0,
      to = street;
    if (at) {
      if (at === kit.riding) to = here;
      else {
        a = clamp(1 - Math.hypot(at.x - ear.x, at.z - ear.z) / 90, 0, 1);
        p = panOf(at.x, at.z);
      }
    }
    if (a > 0) f(kit, at, a, to, p);
  }

  function steps(world, dt) {
    const { G } = world,
      r = G.ride,
      p = G.p;
    let v = 0;
    if (G.gon || G.bike || r?.out || r?.drive || r?.mode === 'seat' || !G.started) v = 0;
    else if (r) v = Math.hypot(r.mx, r.mz) * 1.25;
    else if (!(p.air > 0.12)) v = Math.hypot(p.mx || 0, p.mz || 0);
    if (!r && !G.gon) {
      // landing from a jump is a step too
      if (feet !== null && feet > 0.2 && !(p.air > 0)) foot = 1;
      feet = p.air || 0;
    }
    if (v < 0.4 && foot < 1) return void (foot = 0.6);
    const rate = v * 0.6;
    while (foot + rate * dt >= 1 || foot >= 1) {
      const delay = foot >= 1 ? 0 : (1 - foot) / rate;
      footstep(world, delay, clamp(v / 3.6, 0.6, 1.4));
      foot = 0;
      dt -= delay;
      if (dt <= 0) break;
    }
    foot += rate * Math.max(0, dt);
  }
  function surfaceAt(world) {
    for (const f of surfaces) {
      const s = f(world);
      if (s) return s;
    }
    const { G } = world,
      p = G.p;
    if (G.ride) return 'floor';
    if (G.winter) return 'snow';
    if (p.top || p.y > 0.5) return 'paving';
    if (on('water', p.x, p.z)) return 'water';
    if (on('road', p.x, p.z)) return 'road';
    if (on('grass', p.x, p.z)) return 'grass';
    return 'paving';
  }
  function footstep(world, t, k) {
    const s = surfaceAt(world),
      j = rr(0.85, 1.15),
      to = s === 'floor' ? here : street;
    if (s === 'snow') {
      // a squeaky crunch: many tiny grains
      for (let i = 0; i < 5; i++) burst(t + i * 0.022 + rr(0, 0.008), 0.035, 0.13 * k, 'bandpass', 1500 * j, 1.6, to);
    } else if (s === 'grass') {
      burst(t, 0.13, 0.1 * k, 'lowpass', 900 * j, 0.7, to, 0, 0.025);
      burst(t + 0.02, 0.09, 0.035 * k, 'highpass', 3500, 0.7, to);
    } else if (s === 'water') {
      burst(t, 0.2, 0.2 * k, 'bandpass', 1300 * j, 0.8, to, 0, 0.02);
      tone(500 * j, t + 0.02, 0.08, 0.04, 'sine', to, 0, 1100);
    } else if (s === 'floor') {
      burst(t, 0.07, 0.11 * k, 'lowpass', 600 * j, 1.2, to);
      tone(95 * j, t, 0.09, 0.09 * k, 'sine', to);
    } else if (s === 'metal') {
      burst(t, 0.06, 0.14 * k, 'bandpass', 2200 * j, 4, to);
      tone(310 * j, t, 0.15, 0.05 * k, 'triangle', to);
    } else {
      const road = s === 'road';
      burst(t, 0.045, (road ? 0.13 : 0.17) * k, 'bandpass', (road ? 1100 : 2100) * j, 1.1, to);
      burst(t, 0.07, 0.1 * k, 'lowpass', 320 * j, 0.7, to);
    }
  }

  /* ---------- birds: who sings depends on the season and the hour (docs/research/soundscape.md) ---------- */
  const calls = {
    myna(p, v) {
      for (let i = 0, t = 0; i < 4; i++) {
        const f = rr(1100, 3200),
          type = rand() < 0.5 ? 'square' : 'triangle',
          k = type === 'square' ? 0.3 : 1;
        for (let j = 0; j < 2; j++, t += rr(0.11, 0.17))
          tone(f, t, rr(0.06, 0.11), v * k, type, street, p, f * rr(0.6, 1.6));
      }
    },
    dove(p, v) {
      for (let i = 0; i < 3; i++) {
        const t = i * 1.25;
        tone(480, t, 0.22, v, 'sine', street, p, 500, 0.05);
        tone(540, t + 0.3, 0.42, v * 1.3, 'sine', street, p, 520, 0.08);
        tone(470, t + 0.8, 0.22, v * 0.8, 'sine', street, p, 450, 0.05);
      }
    },
    sparrow(p, v) {
      for (let i = 0, n = 3 + ((rand() * 5) | 0), t = 0; i < n; i++, t += rr(0.07, 0.25))
        tone(rr(3300, 4800), t, 0.05, v * 0.8, 'sine', street, p, rr(2900, 4200));
    },
    swift(p, v) {
      for (let i = 0; i < 4; i++) {
        const t = rr(0, 0.9),
          f = rr(5000, 6200);
        tone(f, t, 0.4, v * 0.6, 'triangle', street, clamp(p + rr(-0.6, 0.6), -1, 1), f * 0.78, 0.08);
      }
    },
    blackbird(p, v) {
      for (let i = 0, t = 0; i < 5; i++, t += rr(0.22, 0.42))
        tone(rr(1500, 2900), t, rr(0.18, 0.34), v, 'sine', street, p, rr(1600, 2800), 0.04);
    },
    tit(p, v) {
      for (let i = 0; i < 3; i++) {
        tone(4500, i * 0.36, 0.1, v * 0.7, 'sine', street, p);
        tone(3500, i * 0.36 + 0.15, 0.13, v * 0.7, 'sine', street, p);
      }
    },
    crow(p, v) {
      for (let i = 0, n = 3 + ((rand() * 4) | 0), t = 0; i < n; i++, t += rr(0.25, 0.8)) {
        const f = rr(470, 640),
          q = clamp(p + rr(-0.3, 0.3), -1, 1);
        // two saws a little apart beat against each other: the rasp
        tone(f, t, 0.28, v * 1.2, 'sawtooth', rasp, q, f * 0.82, 0.03);
        tone(f * 1.07, t, 0.28, v * 0.9, 'sawtooth', rasp, q, f * 0.86, 0.03);
        burst(t, 0.26, v * 1.2, 'bandpass', 1250, 2, street, q, 0.03);
      }
    },
    cricket(p, v) {
      for (let s = 0; s < 2; s++)
        for (let i = 0; i < 3; i++) tone(4500, s * 0.9 + i * 0.05, 0.035, v * 0.6, 'sine', street, p);
    },
  };
  function whoSings(G) {
    const night = G.tod === 3;
    if (G.winter) return night ? [] : ['crow', 'crow', 'crow', 'tit', 'sparrow', 'myna'];
    if (G.rain) return [];
    if (night) return ['cricket'];
    if (G.tod === 0) return ['dove', 'dove', 'myna', 'blackbird', 'sparrow', 'tit', 'sparrow'];
    if (G.tod === 2) return ['myna', 'myna', 'myna', 'swift', 'swift', 'sparrow', 'dove'];
    return ['myna', 'sparrow', 'sparrow', 'dove'];
  }

  /* ---------- every update: move gains, pans and pitches to where the world now is ---------- */
  function update(world, dt) {
    const { G } = world;
    ear = world.ear;
    const r = G.ride,
      v0 = r && !r.out ? r.v : null,
      winter = G.winter,
      night = G.tod === 3,
      snow = winter ? 0.7 : 1;
    kit.riding = r?.v || null;

    /* inside a vehicle or a cabin the street is muffled; open doors let it in */
    let cut = 18000,
      lvl = 1;
    if (G.gon) {
      const open = G.gon.c.o.end ? 1 : 0;
      cut = open ? 3000 : 700;
      lvl = open ? 0.8 : 0.45;
    } else if (v0) {
      const open = v0.door;
      cut = lerp(900, 5000, open);
      lvl = lerp(0.45, 0.85, open);
    }
    for (const f of spaces) {
      const s = f(world);
      if (s) {
        cut = Math.min(cut, s.cut);
        lvl *= s.gain;
      }
    }
    if (winter) cut = Math.min(cut, 9000);
    set(street.frequency, cut, 0.12);
    set(streetGain.gain, lvl, 0.12);

    /* the town far off: more of it the more cars are about, little of it at night */
    let around = 0;
    for (const c of cars) if (c.on && Math.abs(c.x - ear.x) < 150 && Math.abs(c.z - ear.z) < 150) around++;
    const park = !r && !G.gon && on('grass', ear.x, ear.z),
      busy = Math.min(1, around / 24);
    set(city.g, (0.085 + 0.11 * busy) * snow * (night ? 0.4 : 1) * (park || G.p.top ? 0.6 : 1), 1);
    set(hiss.g, 0.012 * busy * snow * (night ? 0.4 : 1) * (G.p.top ? 0.3 : 1), 1);

    /* cars */
    assign(cars, carVoices, 'c', 45);
    for (const q of carVoices) {
      const c = q.c;
      if (!c) {
        set(q.g, 0, 0.1);
        continue;
      }
      const d = Math.hypot(c.x - ear.x, c.z - ear.z),
        s = Math.abs(c.v),
        tc = q.fresh ? 0.3 : 0.12;
      q.fresh = false;
      set(q.g, near(d, 45) * (0.05 + 0.42 * Math.min(1, s / 11)) * (night ? 0.65 : 1), tc);
      set(q.pan, panOf(c.x, c.z));
      set(q.tyre, (500 + s * 55) * (winter ? 0.5 : 1));
      set(q.air, 900 + 5000 * near(d, 45)); // a far car is duller
      set(q.motor, s < 0.5 ? 30 : 48 + (s % 6) * 11 + s * 2);
    }
    honk -= dt;
    if (honk < 0) {
      honk = rr(25, 70);
      const c = carVoices.find((q) => q.c)?.c;
      if (c && around > 12 && !night) {
        const p = panOf(c.x, c.z),
          a = 0.07 * near(Math.hypot(c.x - ear.x, c.z - ear.z), 60);
        tone(400, 0, rr(0.15, 0.45), a, 'square', street, p);
        tone(505, 0, rr(0.15, 0.45), a, 'square', street, p);
      }
    }

    /* trams, trolleybuses, buses */
    assign(fleet, vehicles, 'v', 80);
    for (const q of vehicles) {
      const v = q.v;
      if (!v) {
        set(q.motor, 0);
        set(q.roll, 0);
        set(q.squeal, 0);
        continue;
      }
      const mine = v === r?.v,
        inside = v === v0,
        d = mine ? 0 : Math.hypot(v.x - ear.x, v.z - ear.z),
        a = near(d, 80),
        s = Math.abs(v.v),
        m = was(v),
        to = inside ? here : street,
        p = mine ? 0 : panOf(v.x, v.z),
        acc = (s - Math.abs(m.v)) / Math.max(dt, 0.02),
        tc = q.fresh ? 0.4 : 0.12;
      q.fresh = false;
      set(q.toHere, inside ? 1 : 0);
      set(q.toStreet, inside ? 0 : 1);
      set(q.pan, p);
      let motor, f, f2, cutoff, roll;
      if (v.kind === 'tram') {
        // an old resistor tram: a steady hum standing, a rising growl with notches when pulling
        const notch = acc > 0.15 ? Math.floor(G.time / 0.3) % 2 : 0;
        f = s < 0.3 ? 100 : 60 + s * 26 + notch * 5;
        f2 = f * 1.5;
        cutoff = 300 + s * 60;
        motor = s < 0.3 ? 0.025 : acc > 0.15 ? 0.1 : 0.05;
        roll = 0.34 * Math.min(1, s / 10);
      } else if (v.kind === 'trolley') {
        // quiet, with the inverter's whine climbing with speed
        f = 110 + s * 46;
        f2 = f * 2.01;
        cutoff = 500 + s * 120;
        motor = s > 0.3 ? 0.075 : 0.008;
        roll = 0.17 * Math.min(1, s / 10);
      } else {
        // a diesel or gas bus changing up through its gears
        f = s < 0.3 ? 33 : 40 + (s % 4.5) * 11 + s * 2;
        f2 = f * 1.5;
        cutoff = 260 + s * 30 + (acc > 0.15 ? 250 : 0);
        motor = s < 0.3 ? 0.07 : acc > 0.15 ? 0.17 : 0.11;
        roll = 0.17 * Math.min(1, s / 10);
      }
      set(q.o1.frequency, f, tc);
      set(q.o2.frequency, f2, tc);
      set(q.f, cutoff, 0.2);
      set(q.motor, a * motor, tc);
      set(q.roll, a * roll, tc);
      set(q.rf, winter ? 200 : 320);

      /* curve squeal: the tram turning hard at a crawl */
      const bend =
        Math.abs(Math.atan2(Math.sin(v.yaw - m.yaw), Math.cos(v.yaw - m.yaw))) / Math.max(0.05, s * dt || 0.05);
      m.turn = lerp(m.turn, v.kind === 'tram' && s > 1 && s < 7 && bend > 0.015 ? 1 : 0, 0.4);
      set(q.squeal, a * m.turn * 0.04, 0.2);
      set(q.s1, 2900 + s * 120, 0.3);

      /* rail joints: a pair of knocks every 12 m */
      if (v.kind === 'tram' && s > 1.5 && a > 0.12) {
        m.joint -= dt * s;
        if (m.joint < 0) {
          m.joint += 12;
          for (const t of [0, Math.min(0.14, 1.1 / s)]) {
            tone(95, t, 0.07, 0.15 * a, 'square', to, p);
            burst(t, 0.035, 0.1 * a, 'bandpass', 1700, 2, to, p);
          }
        }
      }
      /* air: the brakes let go as it stops, the doors sigh as they shut */
      m.air += dt;
      if (s < 0.05 && Math.abs(m.v) >= 0.05 && m.air > 3 && a > 0) {
        m.air = 0;
        burst(0, v.kind === 'bus' ? 0.7 : 0.4, 0.14 * a, 'highpass', 2200, 0.7, to, p, 0.01);
      }
      if (m.door && !v.doorT && a > 0) play('shut', v);
      /* the trolleybus compressor, now and then while it stands */
      if (v.kind === 'trolley' && s < 0.1) {
        m.comp -= dt;
        if (m.comp < 0) {
          m.comp = rr(30, 60);
          for (let i = 0; i < 22; i++) burst(i * 0.05, 0.035, 0.09 * a, 'bandpass', 330, 1.5, to, p);
        }
      }
      m.v = v.v;
      m.yaw = v.yaw;
      m.door = v.doorT;
    }

    /* the gondola: hum in the cabin and at the stations, a clatter over each pylon */
    let h = 0;
    if (G.gon) h = 0.09;
    else
      for (const [x, z] of [KT.A, KT.B])
        if ((z === KT.B[1]) === !!G.p.top) h = Math.max(h, 0.08 * near(Math.hypot(x - ear.x, z - ear.z), 40));
    set(hum.g.gain, h, 0.3);
    if (G.gon) {
      const w = G.gon.c.o.w;
      // one clatter as the cabin goes over each pylon, up or down
      if (along !== null && Math.abs(w - along) < 30)
        for (const p of PYLONS)
          if (along < p !== w < p)
            for (let i = 0; i < 6; i++) burst(i * 0.09, 0.08, 0.2 - i * 0.02, 'lowpass', 500, 1, here);
      along = w;
    } else along = null;

    /* wind: on the hill, up the cable, and a little in winter */
    gustT -= dt;
    if (gustT < 0) {
      gustT = rr(1.2, 4);
      gust = rr(0.35, 1);
    }
    const up = G.gon || G.p.top ? Math.max(0.45, G.high || 0) : G.high || 0;
    set(wind.g, (up * 0.45 + (winter ? 0.025 : 0)) * gust, 1.2);
    set(wind.f, 260 + 300 * gust, 1.5);
    set(leaves.g, !winter && (park || G.p.top) ? 0.008 + 0.022 * gust : 0, 1.4);

    /* water. Nothing of it reaches the hill; fountains and aryks are dry in winter (estimated) */
    let rd = 45,
      rx = 0,
      rz = 0;
    for (const p of places.rivers)
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ex = p[i + 2] - p[i],
          ez = p[i + 3] - p[i + 1];
        if (Math.abs(p[i] - ear.x) > 45 + Math.abs(ex) || Math.abs(p[i + 1] - ear.z) > 45 + Math.abs(ez)) continue;
        const t = clamp(((ear.x - p[i]) * ex + (ear.z - p[i + 1]) * ez) / (ex * ex + ez * ez || 1), 0, 1),
          x = p[i] + ex * t,
          z = p[i + 1] + ez * t,
          d = Math.hypot(x - ear.x, z - ear.z);
        if (d < rd) {
          rd = d;
          rx = x;
          rz = z;
        }
      }
    const flow = G.p.top ? 0 : near(rd, 45) * (winter ? 0.45 : 1) * (0.8 + 0.35 * gust);
    set(river.g, flow * 0.45, 0.6);
    set(riverLow.g, flow * 0.24, 0.6);
    set(river.pan, rd < 45 ? panOf(rx, rz) : 0, 0.3);
    set(river.f, 900 + rand() * 500, 0.3);

    let fa = 0,
      fx = 0,
      fz = 0;
    if (!winter)
      for (const [x, z, size] of G.p.top ? hill : places.fountains) {
        if (Math.abs(x - ear.x) > 80 || Math.abs(z - ear.z) > 80) continue;
        const reach = 24 + Math.min(30, size),
          a = near(Math.max(0, Math.hypot(x - ear.x, z - ear.z) - size), reach) * Math.min(1, 0.45 + size / 20);
        if (a > fa) {
          fa = a;
          fx = x;
          fz = z;
        }
      }
    set(fountain.g, fa * 0.17 * (0.9 + 0.1 * rand()), 0.4);
    if (fa) set(fountain.pan, panOf(fx, fz), 0.2);

    /* the aryk: the open channel beside the street (assumed along every street; estimated) */
    let ad = 9,
      ax = 0,
      az = 0;
    if (!winter && !G.p.top && !G.gon && !r) {
      const q = nearestRoad(ear.x, ear.z, 16, (s) => s.k !== 'pedestrian' && s.k !== 'service');
      if (q) {
        const k = (q.road.w / 2 + 1) / (q.d || 1);
        ax = q.x + (ear.x - q.x) * k;
        az = q.z + (ear.z - q.z) * k;
        ad = Math.hypot(ax - ear.x, az - ear.z);
      }
    }
    const trickle = near(ad, 6);
    set(aryk.g, trickle * 0.1, 0.3);
    if (trickle) {
      const p = panOf(ax, az);
      set(aryk.pan, p, 0.2);
      for (drop += dt * rr(5, 13); drop >= 1; drop--) {
        const f = rr(500, 1300);
        tone(f, rr(0, dt), 0.03, 0.035 * trickle, 'sine', street, p, f * 1.5);
      }
    }

    /* people: a murmur that grows with the number around you */
    let n = 0,
      mx = 0;
    for (const q of peds) {
      if (!q.on || q.mode === 'ride') continue;
      const d = Math.hypot(q.x - ear.x, q.z - ear.z);
      if (d < 22) {
        const k = 1 - d / 22;
        n += k;
        mx += panOf(q.x, q.z) * k;
      }
    }
    const bz = night ? 0 : near(Math.hypot(GREEN_BAZAAR[0] - ear.x, GREEN_BAZAAR[1] - ear.z), 70);
    const talk = Math.min(1, n / 7 + bz),
      aboard = v0 ? Math.min(1, v0.pax / 11) : 0;
    babble -= dt;
    if (babble <= 0) {
      babble = 0.17;
      // syllables: each voice jumps to a new loudness and vowel a few times a second
      const say = (voices, much, mid) =>
        voices.forEach((c, i) => {
          set(c.g, much * (rand() < 0.3 ? 0.05 : rr(0.12, 0.36)), 0.05);
          set(c.f, i ? rr(900, 1600) : rr(350, 700), 0.04);
          set(c.pan, clamp(mid + (i ? 0.25 : -0.25), -1, 1), 0.3);
        });
      say(crowd, talk, n ? mx / n : 0);
      say(riders, aboard * RIDERS, 0);
    }

    /* birds */
    bird -= dt;
    if (bird < 0) {
      const who = whoSings(G);
      bird = rr(1.2, 5) * (winter ? 1.6 : 1) * (park || G.p.top || G.tod === 0 ? 0.7 : 1.4);
      if (who.length && !v0 && !G.gon) calls[who[(rand() * who.length) | 0]](rr(-0.9, 0.9), rr(0.035, 0.08));
    }

    steps(world, dt);

    for (const l of layers) {
      let s = built.get(l);
      if (s === undefined) built.set(l, (s = l.build?.(kit) ?? null));
      l.update?.(kit, s, world, dt);
    }
  }

  return { ctx, kit, update, play, street, streetGain, master, world };
}

/* ---------- the one-shots the game asks for ---------- */
const bellStrike = (kit, t, a, to, p) => {
  for (const [f, d, v] of [
    [1480, 0.5, 0.11],
    [2370, 0.35, 0.065],
    [3890, 0.2, 0.035],
  ])
    kit.tone(f, t, d, v * a, 'sine', to, p);
};
ones.set('bell', (k, v, a, to, p) => [0, 0.16, 0.32].forEach((t) => bellStrike(k, t, a, to, p)));
ones.set('horn', (k, v, a, to, p) => {
  k.tone(330, 0, 0.4, 0.11 * a, 'sawtooth', to, p);
  k.tone(415, 0, 0.4, 0.09 * a, 'sawtooth', to, p);
});
/* folding doors: a pneumatic sigh, then wood and metal */
ones.set('door', (k, v, a, to, p) => {
  k.burst(0, 0.6, 0.12 * a, 'highpass', 1800, 0.7, to, p, 0.08);
  k.tone(160, 0, 0.25, 0.08 * a, 'sawtooth', to, p);
  k.tone(90, 0.3, 0.15, 0.11 * a, 'square', to, p);
});
ones.set('shut', (k, v, a, to, p) => {
  k.burst(0, 0.5, 0.11 * a, 'highpass', 1800, 0.7, to, p, 0.05);
  k.tone(90, 0.6, 0.18, 0.12 * a, 'square', to, p);
  k.burst(0.6, 0.08, 0.12 * a, 'lowpass', 600, 1, to, p);
});
ones.set('thud', (k, v, a, to, p) => {
  k.tone(70, 0, 0.25, 0.3 * a, 'square', to, p);
  k.burst(0, 0.18, 0.25 * a, 'lowpass', 500, 1, to, p);
});
/* messages from the game itself are never muffled */
ones.set('ding', (k) => {
  k.tone(784, 0, 0.5, 0.11);
  k.tone(988, 0.18, 0.7, 0.11);
});
ones.set('stamp', (k) => {
  k.tone(523, 0, 0.3, 0.11);
  k.tone(659, 0.1, 0.3, 0.11);
  k.tone(784, 0.2, 0.6, 0.13);
});

/* ---------- the live sound of the game ---------- */
let live = null,
  look = null, // () => world: { G, ear: { x, z, fx, fz } }
  last = 0,
  muted = false,
  rendering = false;
const places = { rivers: [], fountains: [] };
let loading = null;
const load = () =>
  (loading ||= fetch('data/sound.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d && Object.assign(places, d))
    .catch(() => {}));

/* While the phone holds the audio (a call, Siri, another app) its clock stands still: anything scheduled then would
   pile up and go off all at once later. An offline render counts as hearing. */
const hearing = () => rendering || live.ctx.state === 'running';

/* the context sleeps while the sound is off or the page is hidden, to spare the battery */
function wake() {
  if (!live) return;
  const c = live.ctx,
    off = muted || document.hidden;
  if (off && c.state === 'running') c.suspend().catch(() => {});
  else if (!off && c.state !== 'running') c.resume().catch(() => {});
}

export const sound = {
  one: (name, fn) => ones.set(name, fn),
  layer: (l) => layers.push(l),
  surface: (fn) => surfaces.push(fn),
  space: (fn) => spaces.push(fn),
  places,
  get ctx() {
    return live?.ctx || null;
  },
  get engine() {
    return live;
  },
  get muted() {
    return muted;
  },
  /* the game tells us once how to look at the world */
  connect(fn) {
    look = fn;
  },
  /* only ever from a tap or a key press: browsers allow nothing else */
  start() {
    if (live) return wake();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      live = engine(new AC(), places);
    } catch (e) {
      return;
    }
    load();
    document.addEventListener('visibilitychange', wake);
    // phones stop the audio for calls and lock screens: the next touch brings it back
    // (a finger counts as a gesture only when it lifts)
    for (const e of ['pointerdown', 'pointerup', 'touchend']) addEventListener(e, wake);
    wake();
  },
  mute(m) {
    muted = m;
    if (!live) return;
    live.kit.set(live.master.gain, m ? 0 : MASTER, 0.03);
    if (m) setTimeout(wake, 150);
    else wake();
  },
  /* the city falls silent, or comes back; what the game itself says (bus.ui) is still heard */
  hush(on) {
    if (live) live.kit.set(live.world.gain, on ? 0 : 1, on ? 0.18 : 0.12);
  },
  play(name, at) {
    if (live && !muted && hearing()) live.play(name, at);
  },
  update() {
    if (!live || !look || rendering || !hearing()) return;
    const world = look(),
      { time } = world.G,
      dt = clamp(time - last, 0.02, 0.5);
    last = time;
    if (!muted && world.G.started) live.update(world, dt);
  },
  /* For tools/: render `seconds` of the scene as it stands into a buffer, faster than real time. `tick(dt, engine)`
     moves the game on between updates. Nothing is heard. */
  async render(seconds, tick, rate = 44100) {
    await load();
    const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate),
      e = engine(ctx, places),
      STEP = 0.16,
      keep = live;
    const run = () => {
      // while the game is moved on, its own calls to play() land in this buffer
      live = e;
      rendering = true;
      tick?.(STEP, e);
      e.update(look(), STEP);
      rendering = false;
      live = keep;
    };
    run();
    for (let t = STEP; t < seconds - 0.01; t += STEP)
      ctx.suspend(t).then(() => {
        run();
        ctx.resume();
      });
    return ctx.startRendering();
  },
};
