"""Builds the land around the city, out to the crest of the Zailiysky Alatau, from open elevation data.

    node tools/osm/fetch-range.mjs            # once
    .venv/bin/python tools/osm/skyline.py     # after bake.py, whose ground it joins

public/data/range.bin   one mesh at true scale and position. uint32: vertices, indices, lights. Per vertex float32 x, z, height,
                        inside (1: under the city, may be lowered); per light float32 x, z, height; uint16 indices, far first
public/data/range.webp  slope direction (r: x, g: z, 128 = flat) and hollow or ridge (b), in the same log-polar plane
public/data/range-city.webp  the mapped city from above, 8 m a pixel: what is seen past the streamed streets from Kok-Tobe
public/data/range.json  the plane's constants, for src/range.js, and what was measured

Detail goes only where someone in the city can see it: heights are compared from many viewpoints, and an error counts by
the angle it makes there. Prints the known peaks (data/facts/light-weather.json) against the result.
Elevation: Terrain Tiles on AWS Open Data; see docs/REFERENCES.md.
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import Delaunay
from geo import RAW, ROOT, latlon

OUT = ROOT / 'public' / 'data'
VERTS = 11000
RMAX, R0, TEX = 48000, 1500, 2048
REFR = (1 - .13) / 2 / 6371000      # the earth curving away, less what the air bends back
rng = np.random.default_rng(1)

# ---------------------------------------------------------------- heights
city = json.loads((OUT / 'city.json').read_text())
X0, Z0, X1, Z1 = (city[k] * city['chunk'] for k in ('i0', 'j0', 'i1', 'j1'))
HC = np.array(city['heights'], float).reshape(city['nz'], city['nx']) / 10

mosaics = []
for zoom in (12, 11):
    tiles = {tuple(map(int, f.stem.split('_')[1:])): f for f in (RAW / 'dem-wide').glob(f'{zoom}_*.png')}
    x0, y0 = (min(k[i] for k in tiles) for i in (0, 1)); x1, y1 = (max(k[i] for k in tiles) for i in (0, 1))
    a = np.full(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.nan)
    for (x, y), f in tiles.items():
        t = np.asarray(Image.open(f).convert('RGB')).astype(float)
        a[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    mosaics.append((zoom, x0, y0, a - city['sea']))

def dem(x, z):
    out = np.full(np.shape(x), np.nan)
    lat, lon = latlon(np.asarray(x, float), np.asarray(z, float))
    for zoom, x0, y0, a in reversed(mosaics):        # the finer one last, over the coarser
        n = 2 ** zoom * 256
        u = (lon + 180) / 360 * n - .5 - x0 * 256
        v = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - .5 - y0 * 256
        h = ndimage.map_coordinates(a, [v, u], order=1, cval=np.nan)
        out = np.where(np.isfinite(h), h, out)
    return out

def inside(x, z): return (x > X0) & (x < X1) & (z > Z0) & (z < Z1)
def height(x, z):
    c = ndimage.map_coordinates(HC, [(np.asarray(z) - Z0) / city['cell'], (np.asarray(x) - X0) / city['cell']], order=1, mode='nearest')
    d = dem(x, z)
    # outside, lean from the city's smoothed ground to the raw data over 600 m
    away = np.hypot(np.maximum(np.maximum(X0 - x, x - X1), 0), np.maximum(np.maximum(Z0 - z, z - Z1), 0))
    k = np.clip(away / 600, 0, 1)
    return c * (1 - k) + d * k

# ---------------------------------------------------------------- the plane: angle kept, distance as a logarithm
def warp(x, z):
    r = np.hypot(x, z); w = np.log1p(r / R0) / np.maximum(r, 1e-6)
    return x * w, z * w
def unwarp(a, b):
    w = np.hypot(a, b); r = np.expm1(w) * R0 / np.maximum(w, 1e-9)
    return a * r, b * r
W = math.log1p(RMAX / R0)
N = 1500
axis = np.linspace(-W, W, N)
GA, GB = np.meshgrid(axis, axis)
GX, GZ = unwarp(GA, GB)
R = np.hypot(GX, GZ)
GH = height(np.clip(GX, -56000, 56000), np.clip(GZ, -56000, 56000))
assert np.isfinite(GH[R <= RMAX]).all(), 'elevation tiles missing: run fetch-range.mjs'
GH = np.nan_to_num(GH)

# ---------------------------------------------------------------- what can be seen from the city
eyes = [(x, z, up) for x in np.linspace(X0 + 100, X1 - 100, 5) for z in np.linspace(Z0 + 100, Z1 - 100, 5) for up in (2, 60)]
kt = json.loads((OUT / 'net.json').read_text())['gondola'][0]
eyes += [(kt[0] / 10, kt[1] / 10, 30), (kt[-2] / 10, kt[-1] / 10, 30), ((kt[0] + kt[-2]) / 20, (kt[1] + kt[-1]) / 20, 60)]
def profile(x, z, up, bearings, n=700):
    """elevation angle (radians) and distance along each compass bearing"""
    r = np.geomspace(700, 47000, n)
    X = x + np.sin(bearings)[:, None] * r; Z = z - np.cos(bearings)[:, None] * r
    eye = height(np.array([x]), np.array([z]))[0] + up
    return X, Z, r, np.arctan((height(X, Z) - eye - r * r * REFR) / r)
seen = np.zeros((N, N))
for x, z, up in eyes:
    X, Z, r, e = profile(x, z, up, np.linspace(0, 2 * math.pi, 1440, endpoint=False))
    vis = e >= np.maximum.accumulate(e, 1) - math.radians(.12)
    a, b = warp(X[vis], Z[vis])
    i, j = (np.clip(((q + W) / (2 * W) * (N - 1)).round().astype(int), 0, N - 1) for q in (a, b))
    seen[j, i] = 1
seen = ndimage.binary_dilation(ndimage.binary_closing(seen > 0, iterations=2), iterations=3)
print(f'{100 * seen[R <= RMAX].mean():.0f}% of the land can be seen from the city')

# ---------------------------------------------------------------- mesh: add a point wherever the picture is still wrong
edge = np.concatenate([[(x, z) for x in np.arange(X0, X1 + 1, 128) for z in (Z0, Z1)], [(x, z) for z in np.arange(Z0 + 128, Z1, 128) for x in (X0, X1)]])
t = np.linspace(0, 2 * math.pi, 72, endpoint=False)
rim = np.stack([np.sin(t), np.cos(t)], 1) * RMAX
P = np.concatenate([edge, rim, [(0, 0)]])
PH = height(P[:, 0], P[:, 1])
ok = (R < RMAX * .995)
near = np.hypot(np.maximum(np.maximum(X0 - GX, GX - X1), 0), np.maximum(np.maximum(Z0 - GZ, GZ - Z1), 0))
weight = np.where(seen, 1, .06) / np.maximum(near, 1500) * ok
weight[inside(GX, GZ)] *= .5
while len(P) < VERTS:
    A = np.stack(warp(P[:, 0], P[:, 1]), 1)
    err = np.abs(LinearNDInterpolator(Delaunay(A), PH)(GA, GB) - GH)
    err = np.nan_to_num(err) * weight
    top = ndimage.maximum_filter(err, 11)
    j, i = np.nonzero((err == top) & (err > 0))
    k = np.argsort(-err[j, i])[:min(max(150, len(P) // 4), VERTS - len(P))]
    P = np.concatenate([P, np.stack([GX[j[k], i[k]], GZ[j[k], i[k]]], 1)]); PH = np.concatenate([PH, GH[j[k], i[k]]])
    if len(k) == 0: break
print(f'{len(P)} vertices, worst visible error now {math.degrees(np.percentile((err * (seen & ok))[seen & ok], 99.5)):.3f} deg (99.5%)')
A = np.stack(warp(P[:, 0], P[:, 1]), 1)
T = Delaunay(A).simplices
# drop what is hidden from everywhere, and make every triangle face up
c = A[T].mean(1)
at = lambda m, q: m[np.clip(((q[:, 1] + W) / (2 * W) * (N - 1)).round().astype(int), 0, N - 1), np.clip(((q[:, 0] + W) / (2 * W) * (N - 1)).round().astype(int), 0, N - 1)]
keep = at(seen, c) | np.any([at(seen, A[T[:, i]]) for i in range(3)], 0)
T = T[keep]
u, v = P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]; s = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
T[s > 0] = T[s > 0][:, ::-1]        # x east, z south: counter-clockwise from above is negative here
T = T[np.argsort(-np.hypot(*P[T].mean(1).T))]
IN = inside(P[:, 0], P[:, 1]) * 1.
PH = np.where(IN > 0, PH - 3, PH - .25)
used, inv = np.unique(T, return_inverse=True)
P, PH, IN, T = P[used], PH[used], IN[used], inv.reshape(T.shape)
# street lights of the city beyond the map, for the night view from Kok-Tobe: ESTIMATED, a plain grid like the real one
cand = []
for step, across in ((420, 0), (380, 1)):
    for a in np.arange(-13000, 13001, step):
        if rng.random() < .35: continue
        b = np.arange(-14000, 8000, 60.); o = a + rng.normal(0, 25)
        cand.append(np.stack([np.full(len(b), o), b] if across else [b, np.full(len(b), o)], 1))
L = np.concatenate(cand); L += rng.normal(0, 9, L.shape); lr = np.hypot(L[:, 0], L[:, 1])
hx = [dem(L[:, 0] + d, L[:, 1] + e) for d, e in ((150, 0), (-150, 0), (0, 150), (0, -150), (0, 0))]
flat = np.hypot(hx[0] - hx[1], hx[2] - hx[3]) / 300 < .06
L3 = np.column_stack([L, hx[4]])[flat & ~inside(L[:, 0], L[:, 1]) & (rng.random(len(L)) < np.clip(.75 - lr / 17000, 0, .6))]
print(len(L3), 'lights beyond the map')
head = np.array([len(P), T.size, len(L3)], 'u4').tobytes()
(OUT / 'range.bin').write_bytes(head + np.column_stack([P, PH, IN]).astype('<f4').tobytes() + L3.astype('<f4').tobytes() + T.astype('<u2').tobytes())
print(len(P), 'vertices', len(T), 'triangles', (OUT / 'range.bin').stat().st_size // 1024, 'KB')

# ---------------------------------------------------------------- slopes, finer than the mesh
S = TEX
ax = (np.arange(S) + .5) / S * 2 * W - W
TOP = -.9                            # nothing to the north needs detail
rows = ax[ax > TOP]
a, b = np.meshgrid(ax, rows)
x, z = unwarp(a, b); r = np.hypot(x, z)
ok = r < RMAX * 1.02
d = np.maximum(r * 2 * W / S * 1.1, 25)      # one texel on the ground
h = lambda x, z: np.nan_to_num(height(np.clip(x, -56000, 56000), np.clip(z, -56000, 56000)))
nx, nz = (h(x - d, z) - h(x + d, z)) / (2 * d), (h(x, z - d) - h(x, z + d)) / (2 * d)
l = np.sqrt(nx ** 2 + nz ** 2 + 1); nx, nz = nx / l, nz / l
hh = h(x, z)
hollow = np.clip((hh - ndimage.gaussian_filter(hh, 7)) / np.maximum(d * 4, 1), -1, 1)
vis = ndimage.gaussian_filter((ndimage.zoom(seen.astype(float), S / N, order=1)[-len(rows):, :S] > .3).astype(float), 2) * ok
blur = lambda q: ndimage.gaussian_filter(q, 6) * (1 - vis) + q * vis
pic = np.stack([128 + 127 * blur(nx) * ok, 128 + 127 * blur(nz) * ok, 128 + 110 * blur(hollow) * ok], -1)
Image.fromarray(np.clip(pic, 0, 255).astype('u1')).save(OUT / 'range.webp', quality=72, method=6)
print('slopes', pic.shape, (OUT / 'range.webp').stat().st_size // 1024, 'KB')

# ---------------------------------------------------------------- the city from above
PX, SS = 8, 2
SURF = dict(yard='#a8a395', grass='#7f9a55', pitch='#b9a27f', path='#bfb5a4', plaza='#c9bba6', service='#8d8f8f', water='#6f9fb8', road='#6f7378')      # as in src/chunks.js, from afar
ROOF = ['#7b5a4a', '#7a5747', '#6c6862', '#75716a', '#6b6e70', '#77736b', '#747069', '#7d7d79']
im = Image.new('RGB', ((X1 - X0) * SS // PX, (Z1 - Z0) * SS // PX), SURF['yard']); D = ImageDraw.Draw(im)
chunks = []
for f in sorted((OUT / 'c').glob('*.json')):
    i, j = map(int, f.stem.split('_')); chunks.append((i * city['chunk'], j * city['chunk'], json.loads(f.read_text())))
def spot(ox, oz, p): return [((ox + p[k] / 10 - X0) * SS / PX, (oz + p[k + 1] / 10 - Z0) * SS / PX) for k in range(0, len(p), 2)]
for n, col in SURF.items():
    for ox, oz, d in chunks:
        q = d['ground'].get(n, [])
        for k in range(0, len(q), 6): D.polygon(spot(ox, oz, q[k:k + 6]), fill=col)
for ox, oz, d in chunks:
    for q in d['buildings']: D.polygon(spot(ox, oz, q['p']), fill=ROOF[q['s'] % len(ROOF)])
    for t in d['trees']:
        x, y = spot(ox, oz, t[:2])[0]; D.ellipse((x - .8, y - .8, x + .8, y + .8), fill='#4a6a33')
im.resize((im.width // SS, im.height // SS), Image.LANCZOS).save(OUT / 'range-city.webp', quality=62, method=6)
print('city from above', im.width // SS, im.height // SS, (OUT / 'range-city.webp').stat().st_size // 1024, 'KB')

# ---------------------------------------------------------------- check against the known peaks
facts = json.loads((ROOT / 'data' / 'facts' / 'light-weather.json').read_text())
B = np.radians(np.arange(60, 300, .1))
X, Z, r, e = profile(0, 0, 2, B, 1500)
crest = np.degrees(e.max(1)); far = r[e.argmax(1)]
f = LinearNDInterpolator(np.stack(warp(P[:, 0], P[:, 1]), 1), PH)
for p in facts['peaks']:
    k = int(round((p['bearing_deg'] - 60) / .1)); w = slice(k - 8, k + 9); q = k - 8 + crest[w].argmax()
    print(f"{p['name'][:34]:36s} {p['bearing_deg']:6.1f} deg, {p['elevation_deg']:5.2f} up by its height | skyline there {crest[q]:5.2f} at {60 + q * .1:.1f}, {far[q] / 1000:.1f} km away")
me = f(*warp(X, Z)); eye = height(np.array([0.]), np.array([0.]))[0] + 2
mesh = np.degrees(np.nanmax(np.arctan((me - eye - r * r * REFR) / r), 1))
print(f'mesh against data along the skyline: mean {np.abs(mesh - crest).mean():.3f}, worst {np.abs(mesh - crest).max():.3f} deg')
sky = [round(float(v), 2) for v in crest[::10]]
(OUT / 'range.json').write_text(json.dumps(dict(r0=R0, w=W, top=float(rows[0] - W / S), sea=city['sea'], box=[X0, Z0, X1 - X0, Z1 - Z0], skyline=dict(first=60, step=1, deg=sky)), separators=(',', ':')))
