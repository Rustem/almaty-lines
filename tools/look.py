"""Photographs the game from places you name. Builds into its own folder, so many people can use it at once.

    python3 tools/look.py ID name=JS [name=JS ...]      ->  tools/out/ID/name.jpg and tools/out/ID/sheet.jpg

ID keeps your build and pictures apart from others. JS places the camera; examples:
    "front=G.go({sx:-7, sz:101, yaw:2.9}); G.p.pitch=.1"     stand at x, z. yaw 0 looks south (+z), PI north, PI/2 east
    "air=G.go({sx:-60, sz:170, yaw:2.6}); G.p.y=45; G.p.pitch=-.3"     look from 45 m up
    "far=...from 400 m away"     beyond about 300 m the simple version of a building is shown
    "night=G.setTod(3,true); G.go(...)"   times: 0 morning 1 afternoon 2 sunset 3 night
    "snow=G.setTod(0,true); G.winter=true; G.wint=1; G.applyLight(); G.go(...)"
YEAR=1992 in front shows that year. NOBUILD=1 skips the build. Prints draw calls and triangles per view, and errors.
"""
import os, subprocess, sys
import harness
from harness import *

me, views = sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]]
out = OUT / me; out.mkdir(parents=True, exist_ok=True)
dist = ROOT / 'tools' / 'out' / me / 'dist'
if not os.environ.get('NOBUILD'):
    r = subprocess.run(['npx', 'vite', 'build', '--outDir', str(dist), '--emptyOutDir', '--logLevel', 'error'], cwd=ROOT, capture_output=True, text=True)
    if r.returncode: sys.exit('BUILD FAILED\n' + r.stderr[-1500:])
harness.GAME = dist
srv = serve()
shots = []
with browser() as b:
    year = os.environ.get('YEAR')
    pg = open_game(b, f'http://127.0.0.1:{srv.server_address[1]}/index.html?test' + (f'&year={year}' if year else ''))
    for n, js in views:
        try:
            info = pg.evaluate('async () => {' + js + '; await G.settle(); adv(6); draw(); return [G.renderer.info.render.calls, G.renderer.info.render.triangles]}')
        except Exception as e:
            print(n, 'ERROR', str(e)[:300]); continue
        pg.wait_for_timeout(150); pg.evaluate('G.render()')
        pg.screenshot(path=str(out / f'{n}.jpg'), type='jpeg', quality=88, timeout=120000)
        shots.append(n); print(f'{n:14s} {info[0]} draw calls, {info[1]} triangles', flush=True)
srv.shutdown()
if shots:
    from PIL import Image
    s = Image.new('RGB', (2000, 600 * ((len(shots) + 1) // 2)))
    for i, n in enumerate(shots): s.paste(Image.open(out / f'{n}.jpg'), (i % 2 * 1000, i // 2 * 600))
    s.save(out / 'sheet.jpg', quality=88); print('sheet:', out / 'sheet.jpg')
