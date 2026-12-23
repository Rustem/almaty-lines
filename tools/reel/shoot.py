"""Films the promo reel from real gameplay: 1080 x 1920, 30 fps, one MP4 per shot.

    python3 tools/reel/shoot.py test kbtu,board      # three stills per shot, to check framing
    python3 tools/reel/shoot.py film kbtu,board,...  # encode shots (slow: about a second per frame)
    python3 tools/reel/music.py                      # the original soundtrack (numpy, scipy)

Shots and captions live in film.js. Join the shot files with ffmpeg's concat demuxer and -c copy,
then add music.wav with -c:v copy. The shots were written against the prototype's invented street
grid, so their coordinates need redoing once the real map is in. Needs ffmpeg and the two
@fontsource packages from package.json.
"""
import os, pathlib, subprocess, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from harness import serve, browser, GAME, MODULES, THREE

HERE = pathlib.Path(__file__).resolve().parent
FONTS = MODULES / '@fontsource'
mode, ids = sys.argv[1], sys.argv[2].split(',')
scale = float(sys.argv[3]) if len(sys.argv) > 3 else .667     # render scale of the 3D view; captions stay sharp


def font_css():
    out = ''
    for family, pkg, weights in (('Unbounded', 'unbounded', (600, 800)), ('Golos Text', 'golos-text', (400, 500, 600, 700))):
        for w in weights:
            for sub, rng in (('latin', 'U+0-2AF,U+2000-206F,U+B7'), ('cyrillic', 'U+301,U+400-45F,U+490-491,U+4B0-4B1'), ('cyrillic-ext', 'U+460-48F,U+492-4AF,U+4B2-52F')):
                f = FONTS / pkg / 'files' / f'{pkg}-{sub}-{w}-normal.woff2'
                if f.exists(): out += f"@font-face{{font-family:'{family}';font-weight:{w};src:url(https://fonts.gstatic.com/{pkg}/files/{f.name}) format('woff2');unicode-range:{rng}}}"
    return out


srv = serve(); url = f'http://127.0.0.1:{srv.server_address[1]}/index.html?test'
with browser() as b:
    for shot in ids:
        out = HERE / f'{shot}.mp4'
        if mode == 'film' and out.exists(): continue
        g = b.new_page(viewport={'width': 1080, 'height': 1920})
        g.on('pageerror', lambda e: print('PAGE ERROR', (e.stack or str(e))[:500], flush=True))
        if THREE.exists(): g.route('**/three.min.js', lambda r: r.fulfill(path=str(THREE), content_type='text/javascript'))
        g.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body=font_css(), content_type='text/css', headers={'Access-Control-Allow-Origin': '*'}))
        g.route('https://fonts.gstatic.com/**', lambda r: r.fulfill(path=str(FONTS / r.request.url.split('gstatic.com/')[1]), content_type='font/woff2', headers={'Access-Control-Allow-Origin': '*'}))
        g.goto(url); g.wait_for_function('window.G && G.ready', timeout=180000)
        g.evaluate(f'G.stop = true; G.renderer.setPixelRatio({scale}); G.renderer.setSize(1080, 1920, false)')
        g.add_style_tag(path=str(HERE / 'film.css')); g.evaluate((HERE / 'film.js').read_text() + ';0')
        g.evaluate("""Promise.all(['800 70px Unbounded', '600 50px "Golos Text"', '700 50px "Golos Text"'].map(f => document.fonts.load(f)))""")
        g.evaluate(f"F.open('{shot}')"); n = g.evaluate(f"F.S['{shot}'].n"); t = time.time()
        if mode == 'test':
            pick = [int(n * .12), int(n * .55), n - 1]
            for i in range(n):
                if i in pick: g.evaluate(f"F.frame('{shot}', {i})"); g.screenshot(path=str(HERE / f'still_{shot}_{pick.index(i)}.jpg'), type='jpeg', quality=88)
                else: g.evaluate(f"(() => {{ F.S['{shot}'].at({i} / 30) }})()")
        else:
            tmp = HERE / f'tmp_{shot}.mp4'
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-',
                                   '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-r', '30',
                                   '-video_track_timescale', '30000', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', str(tmp)], stdin=subprocess.PIPE)
            for i in range(n): g.evaluate(f"F.frame('{shot}', {i})"); ff.stdin.write(g.screenshot(type='jpeg', quality=92))
            ff.stdin.close(); assert ff.wait() == 0; os.rename(tmp, out)
        print(shot, n, 'frames', round(time.time() - t, 1), 's', flush=True); g.close()
