"""Pictures of the baked map on its own (map.html), without the game. Writes tools/out/map_<name>.jpg.

    npm run build && .venv/bin/python tools/mapshots.py [names]

A view is x, z, eye height, yaw (0 looks south to the mountains, 90 east), pitch, in metres and degrees.
"""
import math, sys
from harness import GAME, OUT, browser, serve

VIEWS = {
    'kbtu':      (0, -95, 1.7, 0, 6),
    'above':     (-250, -350, 170, 35, -28),
    'high':      (-900, -900, 700, 45, -32),
    'square':    (0, 60, 30, 0, -10),
}
srv = serve()
with browser() as b:
    page = b.new_page(viewport=dict(width=1000, height=600))
    page.on('pageerror', lambda e: print('PAGE ERROR', (e.stack or str(e))[:600]))
    page.on('console', lambda m: m.type in ('error', 'warning') and print(m.type, m.text[:400]))
    page.goto(f'http://127.0.0.1:{srv.server_address[1]}/map.html')
    page.wait_for_function('window.ready', timeout=60000)
    for n in sys.argv[1:] or VIEWS:
        x, z, e, y, p = VIEWS[n]
        i = page.evaluate(f'view({x},{z},{e},{math.radians(y)},{math.radians(p)})')
        page.evaluate(f'view({x},{z},{e},{math.radians(y)},{math.radians(p)})')
        page.screenshot(path=str(OUT / f'map_{n}.jpg'), type='jpeg', quality=85)
        print(f"{n:10} {i['calls']:5} calls {i['triangles']:8} triangles {i['ms']:6} ms  {i['street']}", flush=True)
srv.shutdown()
