"""Refits the arrival-time prediction (RATE in src/transport.js) to the simulation.

Run this after changing routes, stops, speeds or signals, and copy the three numbers per line into
RATE. They are seconds per metre, seconds per stop on the way, and seconds per junction on the way.
All three years together: the lines and the signals differ a little. Needs numpy.
"""
import numpy as np
from harness import game

data = {'tram': [], 'trolley': [], 'bus': []}
for year in (2026, 2000, 1992):
    with game(year=year) as page:
        got = page.evaluate("""() => { Object.assign(G.p, {x: -40, z: -99}); const out = {tram: [], trolley: [], bus: []}, open = [];
      for (let i = 0; i < 16000; i++) { G.time += .05; for (const v of fleet) v.update(.05, G); updateCars(.05, G);
        if (i % 400 == 0) for (const v of fleet) for (const q of v.path.stops) { const d = v.path.ahead(v.s, q.s); if (d < 5 || d > 1700) continue;
          const n = v.path.stops.filter(s => v.path.ahead(v.s, s.s) < d - 2).length, g = v.path.gates.filter(s => v.path.ahead(v.s, s.s) < d).length;
          open.push([v, q, G.time, d, n, g, Math.max(0, v.dwell)]); }
        for (let k = open.length - 1; k >= 0; k--) { const o = open[k]; if (o[0].next === o[1] && o[0].dwell > 8.5 && !o[0].extra) { out[o[0].kind].push([o[3], o[4], o[5], o[6], G.time - o[2]]); open.splice(k, 1); } } }
      return out; }""")
    for kind in data:
        data[kind] += got[kind]
for kind, rows in data.items():
    a = np.array(rows); X = a[:, :3]; y = a[:, 4] - a[:, 3]
    c, *_ = np.linalg.lstsq(X, y, rcond=None); err = np.abs(X @ c - y)
    print(f"{kind:8} RATE = [{c[0]:.3f}, {c[1]:.2f}, {c[2]:.2f}]   typical error {err.mean():.1f} s, 95% within {np.percentile(err, 95):.0f} s  ({len(a)} samples)")
