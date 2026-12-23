"""Renders what the game would sound like in a few places, faster than real time, and measures it. Nobody hears
anything: it writes WAV files into tools/out/sound/ for a person to listen to, a picture of each (spectrograms.jpg: time across, pitch up
to 8 kHz, brighter is louder) and prints the levels.

    python3 tools/soundcheck.py              # every scene (needs `npm run build` first)
    python3 tools/soundcheck.py tram park    # some of them

peak: the loudest sample that comes out (1.0 is full scale). hot: the same before the limiter, so above 0.95 means
the limiter is working. rms: the average loudness in dB below full scale. "out" is the street filter at the end, Hz.
"""
import base64, sys, wave
from harness import *

# Each scene: how to set the world up, and what to do before every 0.16 s of sound.
HOLD = "for (let i = 0; i < 4; i++) G.step(.04)"
# an ordinary traffic street with no fountain in reach (KBTU has one 12 m away, which would be most of what is measured)
STREET = "G.winter = false; G.setTod(1, true); G.go({sx: 300, sz: 100, yaw: 0}); adv(100)"


def ride(kind, extra=''):
    return f"""G.winter = false; G.setTod(1, true); const v = fleet.find(v => v.kind == '{kind}');
      G.boardV(v); for (let i = 0; i < 6000 && !(v.v > 6 && v.door == 0 && v.path.ahead(v.s, v.next.s) > 150); i++) {{
        G.step(.04); }} {extra}"""


def beside(kind):
    return f"""G.winter = false; G.setTod(1, true); const s = stops.filter(s => s.path.line == '{kind}')[2];
      G.go({{sx: s.sx, sz: s.sz, yaw: 0}}); window.S = s;
      for (let i = 0; i < 9000; i++) {{ Object.assign(G.p, {{x: s.sx, z: s.sz, mx: 0, mz: 0}}); G.step(.05);
        if (fleet.some(v => v.path === s.path && v.next === s && s.path.ahead(v.s, s.s) < 30 && v.v > 2)) break; }}"""


SCENES = {
    'street': (STREET, HOLD),
    'walking': (STREET, "key('KeyW', 1); " + HOLD),
    'snow': ("G.winter = true; G.setTod(0, true); G.go({sx: 300, sz: 100, yaw: 0}); adv(100)", "key('KeyW', 1); " + HOLD),
    'night': ("G.winter = false; G.setTod(3, true); G.go({sx: 300, sz: 100, yaw: 0}); adv(100)", HOLD),
    'kbtu': ("G.winter = false; G.setTod(1, true); G.go({sx: -7, sz: 101, yaw: 0}); adv(100)", HOLD),
    'park': ("G.winter = false; G.setTod(0, true); G.go({sx: 750, sz: -330, yaw: 1.57}); adv(100)", HOLD),
    'evening': ("G.winter = false; G.setTod(2, true); G.go({sx: 750, sz: -330, yaw: 1.57}); adv(100)", HOLD),
    'crows': ("G.winter = true; G.setTod(1, true); G.go({sx: 750, sz: -330, yaw: 1.57}); adv(100)", HOLD),
    'tram': (beside('tram'), HOLD),
    'trolleybus': (beside('trolley'), HOLD),
    'bus': (beside('bus'), HOLD),
    'in_tram': (ride('tram'), HOLD),
    'in_bus': (ride('bus'), HOLD),
    'bells': (ride('tram', "G.ride.drive = true; window.n = 0;"), "if (n++ % 6 == 0) { G.sound('bell', G.ride.v); G.sound('door', G.ride.v); G.sound('ding'); } " + HOLD),
    'gondola': ("G.winter = false; G.setTod(1, true); G.go(LANDMARKS.find(l => l.id == 'gondola')); let n = 0; key('KeyW', 1); "
                "while (!G.gon && n++ < 3000) { const c = cabins.filter(c => c.o.end == 'A' && c.open > .8)[0]; "
                "if (c) G.p.yaw = Math.atan2(c.o.x - G.p.x, c.o.z - G.p.z); G.step(.05); } key('KeyW', 0); adv(500)", HOLD),
    'koktobe': ("G.winter = false; G.setTod(1, true); G.go(LANDMARKS.find(l => l.id == 'koktobe')); adv(100)", HOLD),
    'river': ("G.winter = false; G.setTod(1, true); const p = G.audio.places.rivers.slice().sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0]; "
              "G.go({sx: p[0] + 3, sz: p[1], yaw: 0}); adv(100)", HOLD),
    'fountain': ("G.winter = false; G.setTod(1, true); const f = G.audio.places.fountains.slice().sort((a, b) => b[2] - a[2])[0]; "
                 "G.go({sx: f[0] + f[2] + 3, sz: f[1], yaw: 0}); adv(100)", HOLD),
}

RENDER = """async ([setup, tick, secs, want]) => {
  for (const k of ['KeyW']) key(k, 0);
  if (G.ride) { G.ride.drive = false; G.ride = null; } G.gon = null; Object.assign(G.p, {top: false, mx: 0, mz: 0, air: 0});
  window.V = null; new Function(setup)(); adv(4);
  const step = new Function(tick);
  let eng;
  const buf = await G.audio.render(secs, (dt, e) => { eng = e; step(); });
  key('KeyW', 0);
  const L = buf.getChannelData(0), R = buf.getChannelData(1);
  let peak = 0, sum = 0, sl = 0, sr = 0;
  for (let i = 0; i < L.length; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); sl += L[i] * L[i]; sr += R[i] * R[i]; }
  sum = (sl + sr) / 2;
  let pcm = null;
  if (want) { const q = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { q[2 * i] = L[i] * 32767; q[2 * i + 1] = R[i] * 32767; }
    const u = new Uint8Array(q.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); pcm = btoa(s); }
  // the limiter is linear up to 0.7, so its curve can be read backwards
  const hot = peak < .7 ? peak : .7 + .28 * Math.atanh(Math.min(.9999, (peak - .7) / .28));
  return {peak, hot, rms: 10 * Math.log10(sum / L.length + 1e-12), lr: 10 * Math.log10((sl + 1e-12) / (sr + 1e-12)),
    cut: eng.street.frequency.value, pcm};
}"""


def measure(page, name, secs=6, want=False):
    setup, tick = SCENES[name]
    return page.evaluate(RENDER, [setup, tick, secs, want])


def picture(clips, path):
    """One spectrogram per scene, so that a silent or a runaway voice can be seen."""
    import numpy as np
    from PIL import Image, ImageDraw
    W, H = 600, 200
    sheet = Image.new('RGB', (W * 3, (H + 16) * ((len(clips) + 2) // 3)), 'black')
    d = ImageDraw.Draw(sheet)
    for n, (name, pcm) in enumerate(clips):
        a = np.frombuffer(pcm, np.int16).reshape(-1, 2).mean(1) / 32768
        size = 2048
        hops = np.linspace(0, len(a) - size, W).astype(int)
        s = np.abs(np.fft.rfft(np.stack([a[i:i + size] for i in hops]) * np.hanning(size), axis=1))[:, :372]   # to 8 kHz
        db = 20 * np.log10(s / (size / 4) + 1e-9)
        im = Image.fromarray((np.clip((db + 100) / 75, 0, 1) * 255).astype(np.uint8).T[::-1]).resize((W, H))
        x, y = n % 3 * W, n // 3 * (H + 16)
        sheet.paste(im, (x, y + 16)); d.text((x + 4, y + 2), name, fill='white')
    sheet.save(path, quality=90)


if __name__ == '__main__':
    out = OUT / 'sound'; out.mkdir(parents=True, exist_ok=True)
    with game() as page:
        page.set_default_timeout(120000)
        clips = []
        for name in sys.argv[1:] or SCENES:
            r = measure(page, name, 8, True)
            with wave.open(str(out / f'{name}.wav'), 'wb') as w:
                w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(base64.b64decode(r['pcm']))
            clips.append((name, base64.b64decode(r['pcm'])))
            print(f"{name:11s} peak {r['peak']:.3f}  hot {r['hot']:.3f}  rms {r['rms']:6.1f} dB  left/right {r['lr']:+5.1f} dB  out {r['cut']:.0f}", flush=True)
    picture(clips, out / 'spectrograms.jpg')
    print('WAV files in', out)
