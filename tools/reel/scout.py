"""Stills of candidate views for the reel, upright, without the game's own buttons.

    python3 tools/reel/scout.py 0/3        # every third view, so that three can run side by side
    python3 tools/reel/scout.py kbtu,opera # only these
    python3 tools/reel/scout.py sheet      # one contact sheet of what is there
"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import harness
from harness import OUT, browser, open_game, serve

out = OUT / 'scout'; out.mkdir(parents=True, exist_ok=True)
HELP = """
document.head.insertAdjacentHTML('beforeend', '<style>#hud,#map,#title,#toast{display:none!important}</style>');
G.renderer.setPixelRatio(1);
/* a vehicle of a line at the point of its route nearest to x, z that runs roughly along yaw; the others keep away */
window.V = (mode, no, x, z, yaw, spd = 7) => { const all = paths.filter(p => p.line === mode); let best = null;
  for (const v of fleet) { const p = v.path; if (p.line !== mode || (no && String(p.no ?? p.L?.no ?? '') !== no && no !== '*')) continue;
    for (let i = 0; i < p.p.length - 1; i++) { const a = p.p[i], b = p.p[i + 1], y = Math.atan2(b[0] - a[0], b[1] - a[1]), d = Math.hypot(a[0] - x, a[1] - z) + (yaw === null ? 0 : 60 * (1 - Math.cos(y - yaw)));
      if (!best || d < best.d) best = { d, v, p, i }; } }
  const { v, p } = best; v.s = p.nearest(x, z); if (yaw !== null) v.s = p.d ? p.d[best.i] : v.s; v.v = spd; v.dwell = 0; v.door = v.doorT = 0; v.blend = 0; v.req = null; v.place(); return v; };
window.C = async (x, z, tx, tz, { up = 0, pitch = .06, tod = 1, winter = 0, rain = 0, top = 0, run = 30, f = 58 } = {}) => {
  G.rain = !!rain; G.wet = rain; G.winter = !!winter; G.wint = winter; G.setTod(tod, true); G.applyLight();
  G.go({ sx: x, sz: z, yaw: Math.atan2(tx - x, tz - z), top: !!top }); G.p.pitch = pitch; await G.settle(); adv(run); Object.assign(G.p, { x, z, yaw: Math.atan2(tx - x, tz - z), pitch }); window.up_ = up; window.f_ = f; };
window.show = () => { G.step(.02); if (window.fly) { const q = fly; G.cam.position.set(q[0], q[1], q[2]); G.cam.rotation.set(q[4], q[3], 0, 'YXZ'); } else G.cam.position.y += window.up_ || 0; G.cam.fov = window.f_ || 66; G.cam.updateProjectionMatrix(); G.cam.updateMatrixWorld(); G.visible(); G.undergrowth(); G.reflect(); G.render(); window.up_ = 0; window.f_ = 0; window.fly = null; };
"""
# id: (label, year or None, script)
VIEWS = {
    'kbtu':     ('KBTU, old square', None, "await C(-22,112,8,42,{f:62,pitch:.16,run:60})"),
    'kbtueve':  ('KBTU at sunset', None, "await C(28,100,-4,42,{f:62,pitch:.16,tod:2,run:60})"),
    'kbtu92':   ('Old square 1992, Lenin', 1992, "await C(19+9,210+24,19,210,{f:62,pitch:.22,run:60})"),
    'kbtutrol': ('Trolleybus 5 at KBTU corner', None, "await C(-148,96,-120,30,{f:60,pitch:.06}); V('trolley',0,-137,58,null)"),
    'tramkun':  ('Tram 4 on Kunaev', None, "await C(601,180,584,120,{f:52,pitch:.07}); V('tram',0,589,150,null)"),
    'tramshev': ('Tram on Shevchenko', None, "await C(338,1041,380,1026,{f:56,pitch:.06}); V('tram',0,356,1032,null)"),
    'trambait': ('Tram on Baitursynuly, mountains', None, "await C(-1433,-16,-1412,240,{f:44,pitch:.07}); V('tram',0,-1437,24,null)"),
    'trambaz':  ('Tram by the Green Bazaar', None, "await C(916,-978,960,-992,{f:56,pitch:.07}); V('tram',0,934,-988,null)"),
    'tram92':   ('Tram on Tole Bi, 1992', 1992, "await C(736,47,660,58,{f:50,pitch:.06}); V('tram',0,712,52,null)"),
    'tramin':   ('Inside the tram', None, "await C(588,300,588,200,{f:70}); const v=V('tram',0,596,300,null,8); G.boardV(v); G.ride.ease=0; Object.assign(G.ride,{lx:0,lz:-4,yaw:0,pitch:-.04}); adv(20); G.ride.yaw=0"),
    'tramdrive':("Tram, driver's seat", None, "await C(588,300,588,200,{f:66}); const v=V('tram',0,596,300,null,8); G.boardV(v,true); G.ride.ease=0; adv(30); G.ride.yaw=0;G.ride.pitch=.06"),
    'cath':     ('Ascension Cathedral', None, "await C(764,-333,820,-338,{f:66,pitch:.3,run:60})"),
    'catheve':  ('Cathedral at sunset', None, "await C(752,-318,820,-338,{f:60,pitch:.26,tod:2,run:60})"),
    'snow':     ('Snow at the Cathedral', None, "await C(752,-322,820,-338,{f:60,pitch:.24,winter:1,run:60})"),
    'opera':    ('Opera and its fountain', None, "await C(243,664,208,765,{f:52,pitch:.1,up:.6,run:60})"),
    'operanight':('Opera at night', None, "await C(243,664,208,765,{f:52,pitch:.1,up:.6,tod:3,run:60})"),
    'spire':    ('House with the Spire', None, "await C(147,92,197,50,{f:62,pitch:.24,run:60})"),
    'arbat':    ('Arbat and TsUM', None, "await C(-78,-684,-190,-696,{f:50,pitch:.06,run:60})"),
    'arbat92':  ('Arbat 1992, same spot', 1992, "await C(-78,-684,-190,-696,{f:50,pitch:.06,run:60})"),
    'mosque':   ('Central Mosque', None, "await C(764,-1346,816,-1398,{f:62,pitch:.22,run:60})"),
    'glory':    ('Memorial of Glory', None, "await C(1024,-354,983,-353,{f:46,pitch:.1,run:40})"),
    'hotel':    ('Hotel Kazakhstan', None, "await C(1133,1326,1180,1206,{f:52,pitch:.3,run:60})"),
    'hotelnight':('Hotel Kazakhstan, crown lit', None, "await C(1133,1326,1180,1206,{f:52,pitch:.3,tod:3})"),
    'abai':     ('Abai and the Palace', None, "await C(1148,1420,1185,1398,{f:56,pitch:.2,run:40})"),
    'square':   ('Republic Square, monument', None, "await C(222,2062,214,2130,{f:60,pitch:.14,run:40})"),
    'station':  ('Almaty-2 station', None, "await C(-330,-1952,-316,-2002,{f:62,pitch:.12,run:60})"),
    'metroalm': ('Metro Almaly', None, "METRO.visit(2,0,8,0,.05);adv(30)"),
    'metrobai': ('Metro Baikonur', None, "METRO.visit(4,0,10,0,.05);adv(30)"),
    'metroin':  ('Metro entrance', None, "const w=METRO.WAYS.find(w=>w.st.n.en.startsWith('Auez')),[x,z]=w.out(0,-5),[a,b]=w.out(0,4);await C(x,z,a,b,{pitch:-.12,f:66})"),
    'cabin':    ('Gondola, city opening up', None, "await C(1700,1760,1300,1480,{});let c=cabins.filter(c=>c.o.yaw===KT.yaw).sort((a,b)=>Math.abs(a.o.w-KT.L*.82)-Math.abs(b.o.w-KT.L*.82))[0];G.gon={c,yaw:0,pitch:-.1,lx:0,lz:0,mx:0,mz:0,from:'A',ease:0,eye:[0,-2.75,0]};adv(4);await G.settle();G.gon.lz=-.5;G.gon.yaw=KT.yaw+Math.PI;G.gon.pitch=-.14;window.f_=62"),
    'cabinout': ('Gondola over the city', None, "await C(2660,2372,1130,1380,{top:1});G.step(.02);const c=cabins.filter(c=>c.o.w>KT.L*.8&&c.o.w<KT.L*.93)[0];window.fly=[c.o.x+KT.d[0]*22+KT.r[0]*5,cableY(c.o.w)+1.5,c.o.z+KT.d[1]*22+KT.r[1]*5,KT.yaw,-.14]"),
    'ktnight':  ('City lights from Kok-Tobe', None, "await C(2680,2369,1130,1380,{top:1,tod:3});window.fly=[2660,H(2660,2365)+22,2340,Math.atan2(-1530,-990)+Math.PI,-.13]"),
    'kttop':    ('View from Kok-Tobe', None, "await C(2680,2369,1130,1380,{top:1,tod:2});window.fly=[2660,H(2660,2365)+22,2340,Math.atan2(-1530,-990)+Math.PI,-.13]"),
    'ktwheel':  ('Kok-Tobe wheel', None, "await C(2646,2398,2672,2440,{f:70,pitch:.3,top:1,run:60})"),
    'promenade':('Panfilov promenade', None, "await C(188,430,206,640,{f:50,pitch:.05,run:60})"),
    'river':    ('Along the Vesnovka', None, "await C(-1853,1850,-1832,2000,{f:62,pitch:-.1,up:1})"),
    'rain':     ('Rain on Gogol', None, "await C(700,-522,800,-532,{f:44,pitch:.03,rain:1}); V('trolley',0,726,-528,null)"),
}


def sheet():
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 17); ids = [k for k in VIEWS if (out / f'{k}.jpg').exists()]
    W, H, n = 270, 480, 8; rows = -(-len(ids) // n); s = Image.new('RGB', (n * (W + 8), rows * (H + 34)), '#faf6ee'); d = ImageDraw.Draw(s)
    for i, k in enumerate(ids):
        x, y = i % n * (W + 8), i // n * (H + 34); s.paste(Image.open(out / f'{k}.jpg').resize((W, H), 3), (x, y + 28)); d.text((x + 4, y + 5), f'{i + 1}. {VIEWS[k][0]}', '#23211f', font=f)
    s.save(out / 'sheet.jpg', quality=88); print(out / 'sheet.jpg', len(ids))


if sys.argv[1] == 'sheet': sheet(); sys.exit()
a = sys.argv[1]; ids = list(VIEWS)[int(a[0])::int(a[2:])] if '/' in a else a.split(',')
srv = serve()
with browser() as b:
    for year in (None, 1992):
        todo = [k for k in ids if VIEWS[k][1] == year]
        if not todo: continue
        pg = open_game(b, f'http://127.0.0.1:{srv.server_address[1]}/index.html?test' + (f'&year={year}' if year else ''), width=540, height=960)
        pg.evaluate('() => {' + HELP + '}')
        for k in todo:
            try:
                pg.evaluate('async () => {G.ride=null;G.gon=null;if(METRO.inside)METRO.quit();' + VIEWS[k][2] + ';show()}'); pg.screenshot(path=str(out / f'{k}.jpg'), type='jpeg', quality=90); print(k, 'ok', flush=True)
            except Exception as e: print(k, 'ERROR', str(e)[:240].replace('\n', ' '), flush=True)
        pg.context.close()
srv.shutdown()
