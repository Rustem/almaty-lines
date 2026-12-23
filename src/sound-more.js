/* Almaty Lines - sounds of the parts added beside sound.js: the metro, bicycles and scooters, rain.
   Every level and pitch here is estimated and has only been measured, never compared with a recording. */
import { clamp } from './math.js';
import { sound } from './sound.js';
import { METRO } from './metro/index.js';

/* ---------- the metro: the street is gone, a hall that hums, a train that roars in the tunnel ---------- */
sound.space(() => (METRO.inside ? { cut: 200, gain: 0 } : null));
sound.surface(() => (METRO.inside ? 'floor' : null));
sound.layer({
  build: (k) => {
    const motor = k.gain(0, k.bus.in),
      f = k.filter('lowpass', 420, 0.7, motor);
    return {
      hall: k.noise(true, 'lowpass', 260, 0.7, k.bus.in),
      roar: k.noise(true, 'lowpass', 500, 0.7, k.bus.in),
      motor: motor.gain,
      f: f.frequency,
      a: k.osc('sawtooth', 80, f).frequency,
      b: k.osc('triangle', 120, f).frequency,
    };
  },
  update(k, s) {
    const v = METRO.inside ? METRO.hum() : 0;
    k.set(s.hall.g, METRO.inside ? 0.12 : 0, 0.3);
    k.set(s.roar.g, clamp(v / 14, 0, 1) * 0.42, 0.2);
    k.set(s.roar.f, 260 + v * 28, 0.2);
    k.set(s.motor, v > 0.3 ? 0.05 : 0);
    k.set(s.a, 80 + v * 26);
    k.set(s.b, 120 + v * 39);
    k.set(s.f, 420 + v * 30, 0.2);
  },
});

/* ---------- bicycles and scooters ---------- */
sound.one('ring', (k, v, a, to, p) => {
  for (const t of [0, 0.13]) {
    k.tone(2350, t, 0.55, 0.09 * a, 'sine', to, p);
    k.tone(3720, t, 0.4, 0.05 * a, 'sine', to, p);
  }
});
sound.one('kerb', (k, v, a, to, p) => k.tone(105, 0, 0.09, 0.16 * a, 'triangle', to, p));
sound.layer({
  build: (k) => {
    const motor = k.gain(0, k.bus.out),
      f = k.filter('lowpass', 900, 0.7, motor);
    return {
      tyres: k.noise(true, 'lowpass', 420),
      motor: motor.gain,
      a: k.osc('sawtooth', 150, f).frequency,
      b: k.osc('triangle', 300, f).frequency,
      tick: 0,
    };
  },
  update(k, s, { G }, dt) {
    const b = G.bike,
      v = Math.abs(b?.v || 0),
      scooter = b?.kind === 'scooter';
    k.set(s.tyres.g, clamp(v / 8, 0, 1) * 0.3);
    k.set(s.motor, scooter ? clamp(v / 5, 0, 1) * 0.014 : 0);
    k.set(s.a, 150 + v * 62, 0.1);
    k.set(s.b, 300 + v * 124, 0.1);
    // the freewheel ticks while nobody pedals
    if (!b || scooter || v < 1 || !(v < (s.v ?? 0) - 0.002)) s.tick = 0;
    else for (s.tick += dt * (6 + v * 3); s.tick >= 1; s.tick--) k.burst(k.rr(0, dt), 0.012, 0.02, 'bandpass', 4200, 3);
    s.v = v;
  },
});

/* ---------- rain: on the street, or on the roof over you ---------- */
sound.layer({
  build: (k) => ({ out: k.noise(false, 'highpass', 1800, 0.3), roof: k.noise(true, 'bandpass', 900, 0.4, k.bus.in) }),
  update(k, s, { G }) {
    const wet = METRO.inside ? 0 : G.wet || 0,
      under = G.ride || G.gon;
    k.set(s.out.g, wet * 0.09, 0.4);
    k.set(s.roof.g, under ? wet * 0.16 : 0, 0.4);
  },
});
