"""The conversion between latitude/longitude and game metres (twin of area.mjs), and ground height from the elevation tiles."""
import json, math, pathlib
import numpy as np
import shapely
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
RAW = ROOT / 'data' / 'raw'
AREA = json.loads((HERE / 'area.json').read_text())
LAT0, LON0, ZOOM = AREA['origin']['lat'], AREA['origin']['lon'], AREA['demZoom']
KZ = 111132.95 - 559.85 * math.cos(2 * math.radians(LAT0))
KX = 111412.84 * math.cos(math.radians(LAT0)) - 93.5 * math.cos(3 * math.radians(LAT0))


def xz(lat, lon): return ((lon - LON0) * KX, (LAT0 - lat) * KZ)
def latlon(x, z): return (LAT0 - z / KZ, LON0 + x / KX)


# what the game covers: the whole chunks inside the mapped box
CHUNK = 256
(X0, Z0), (X1, Z1) = xz(AREA['box']['north'], AREA['box']['west']), xz(AREA['box']['south'], AREA['box']['east'])
I0, J0, I1, J1 = math.ceil(X0 / CHUNK), math.ceil(Z0 / CHUNK), math.floor(X1 / CHUNK), math.floor(Z1 / CHUNK)
EXTENT = shapely.box(I0 * CHUNK, J0 * CHUNK, I1 * CHUNK, J1 * CHUNK)
shapely.prepare(EXTENT)


class Ground:
    """Metres above sea level, bilinear between the elevation pixels (about 14 m apart, from ~30 m data)."""
    def __init__(self):
        self.t = {}
        for f in (RAW / 'dem').glob(f'{ZOOM}_*.png'):
            _, x, y = f.stem.split('_')
            a = np.asarray(Image.open(f).convert('RGB')).astype(float)
            self.t[int(x), int(y)] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    def px(self, i, j):
        t = self.t.get((i // 256, j // 256))
        return np.nan if t is None else t[j % 256, i % 256]

    def at(self, x, z):
        lat, lon = latlon(x, z)
        n = 2 ** ZOOM * 256
        u = (lon + 180) / 360 * n - .5
        v = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - .5
        i, j = math.floor(u), math.floor(v); a, b = u - i, v - j
        return ((self.px(i, j) * (1 - a) + self.px(i + 1, j) * a) * (1 - b) + (self.px(i, j + 1) * (1 - a) + self.px(i + 1, j + 1) * a) * b)
