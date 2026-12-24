"""Opens the game in headless Chromium for tests and screenshots.

The page's animation loop is stopped (G.stop = true) and tests advance the game themselves with
G.step(dt), so every run is deterministic. Rendering uses a software GPU: fine for correctness and
for counting draw calls, meaningless for frame rate.

Tests run against the built game in dist/, so run `npm run build` first (`npm test` does). Set GAME=folder to
run them against another build, to tell a regression from something that was always so.
Set OFFLINE=1 to block the web fonts as well (text falls back to a system font).
"""
import contextlib, http.server, os, pathlib, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
GAME = ROOT / os.environ.get('GAME', 'dist')
OUT = ROOT / 'tools' / 'out'
MODULES = ROOT / 'node_modules'
THREE = MODULES / 'three' / 'build' / 'three.min.js'
GPU = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
if os.environ.get('ANGLE'): GPU = [f"--use-angle={os.environ['ANGLE']}", '--ignore-gpu-blocklist', '--enable-gpu']      # ANGLE=metal: a Mac's own graphics chip, much faster

# BADGE=1: with the badge the free host lays over the lower right corner, where and as large as measured on the live site
BADGE = """addEventListener('DOMContentLoaded', () => { const f = document.createElement('div'); f.id = 'nl-badge-frame'; f.style = 'position:fixed;right:13px;bottom:13px;width:186px;height:48px;border-radius:24px;background:#0e1e25;z-index:2147483645'; document.body.append(f); });"""

HELPERS = """
G.stop = true;
window.adv = (n, dt = .05) => { for (let i = 0; i < n; i++) G.step(dt); };
window.key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
// what one could press but for the host's badge (BADGE=1), and credits it hides
window.under = () => { const f = document.getElementById('nl-badge-frame'), b = f?.getBoundingClientRect(), hit = new Set(); if (!b) return []; f.style.visibility = 'hidden';
  for (let x = b.left; x <= b.right; x += 3) for (let y = b.top; y <= b.bottom; y += 3) { const e = document.elementFromPoint(x, y)?.closest('button,a,input,#mapn span,#snext'); if (e) hit.add('badge on ' + (e.id || e.textContent.trim().slice(0, 30))); }
  f.style.visibility = ''; return [...hit]; };
window.tap = id => document.getElementById(id).click();
window.quiet = () => document.getElementById('toast').classList.remove('on');
window.draw = () => { quiet(); G.visible(); G.undergrowth(); G.reflect(); G.hud(); G.render(); };
"""


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k): super().__init__(*a, directory=str(GAME), **k)
        def log_message(self, *a): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


@contextlib.contextmanager
def browser():
    with sync_playwright() as p:
        try: b = p.chromium.launch(args=GPU)
        except Exception: b = p.chromium.launch(args=GPU, channel='chrome')   # no bundled browser: use installed Chrome
        try: yield b
        finally: b.close()


def open_game(b, url, width=1000, height=600, mobile=False, start=True):
    """Returns a page with the game loaded, its loop stopped and the helpers above installed."""
    ctx = b.new_context(viewport={'width': width, 'height': height}, has_touch=mobile, is_mobile=mobile)
    page = ctx.new_page()
    page.on('pageerror', lambda e: print('PAGE ERROR', (e.stack or str(e))[:800], flush=True))
    if THREE.exists():
        page.route('**/three.min.js', lambda r: r.fulfill(path=str(THREE), content_type='text/javascript'))
    if os.environ.get('OFFLINE'):
        page.route('**/fonts.g*/**', lambda r: r.abort())
    page.add_init_script("addEventListener('error', () => { window.broken = 1 }); addEventListener('unhandledrejection', () => { window.broken = 1 })")
    if os.environ.get('BADGE'): page.add_init_script(BADGE)
    page.goto(url)
    page.wait_for_function('window.broken || (window.G && G.ready)', timeout=90000)
    if not page.evaluate('!!(window.G && G.ready)'): raise SystemExit('the game did not start, see PAGE ERROR above')
    page.evaluate(HELPERS + ';0')
    if start:
        page.evaluate("G.start(); document.getElementById('title').hidden = true; adv(4)")
    return page


@contextlib.contextmanager
def game(year=None, **kw):
    srv = serve()
    with browser() as b:
        yield open_game(b, f'http://127.0.0.1:{srv.server_address[1]}/index.html?test' + (f'&year={year}' if year else ''), **kw)
    srv.shutdown()
