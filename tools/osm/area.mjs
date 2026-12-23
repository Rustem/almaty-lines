/* The mapped area (area.json), and the conversion between latitude/longitude and game metres. geo.py is its twin. */
import { readFileSync } from 'node:fs';

const A = JSON.parse(readFileSync(new URL('area.json', import.meta.url), 'utf8'));
export const ORIGIN = A.origin;
export const BOX = A.box;
export const WIDE = A.wide; // metro and cable car
export const DEM_ZOOM = A.demZoom;

const R = Math.PI / 180;
const KZ = 111132.95 - 559.85 * Math.cos(2 * ORIGIN.lat * R);
const KX = 111412.84 * Math.cos(ORIGIN.lat * R) - 93.5 * Math.cos(3 * ORIGIN.lat * R);
export const toXZ = (lat, lon) => [(lon - ORIGIN.lon) * KX, (ORIGIN.lat - lat) * KZ];
export const toLatLon = (x, z) => [ORIGIN.lat - z / KZ, ORIGIN.lon + x / KX];
export const demPixel = (lat, lon) => {
  const n = 2 ** DEM_ZOOM;
  return [((lon + 180) / 360) * n, ((1 - Math.asinh(Math.tan(lat * R)) / Math.PI) / 2) * n];
};
export const demTiles = () => {
  const [x0, y0] = demPixel(BOX.north, BOX.west), [x1, y1] = demPixel(BOX.south, BOX.east), out = [];
  for (let x = Math.floor(x0); x <= Math.floor(x1); x++) for (let y = Math.floor(y0); y <= Math.floor(y1); y++) out.push([x, y]);
  return out;
};
