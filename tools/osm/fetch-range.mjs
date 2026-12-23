/* Downloads elevation for the mountains around the city once, into data/raw/dem-wide/ (not in git).

     node tools/osm/fetch-range.mjs

   About 28 m a pixel for the range the city looks at (to 30 km), about 56 m further out (to 57 km). tools/osm/skyline.py reads it.
   Elevation: Terrain Tiles on AWS Open Data, the same source as fetch.mjs. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { ORIGIN } from './area.mjs';

const OUT = new URL('../../data/raw/dem-wide/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const KM = 1 / 111.1, EAST = KM / Math.cos((ORIGIN.lat * Math.PI) / 180);
const tile = (lat, lon, z) => {
  const r = (lat * Math.PI) / 180;
  return [((lon + 180) / 360) * 2 ** z, ((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2) * 2 ** z].map(Math.floor);
};
const want = [];
for (const [z, west, east, north, south] of [[12, 30, 32, 6, 32], [11, 57, 57, 57, 57]]) {
  const [x0, y0] = tile(ORIGIN.lat + north * KM, ORIGIN.lon - west * EAST, z);
  const [x1, y1] = tile(ORIGIN.lat - south * KM, ORIGIN.lon + east * EAST, z);
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) want.push([z, x, y]);
}
const todo = want.filter(([z, x, y]) => !existsSync(new URL(`${z}_${x}_${y}.png`, OUT)));
console.log(want.length, 'tiles,', todo.length, 'to download');
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let t; (t = todo.pop()); ) {
    const [z, x, y] = t;
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);
    if (!r.ok) throw new Error(`elevation ${t}: ${r.status}`);
    writeFileSync(new URL(`${z}_${x}_${y}.png`, OUT), Buffer.from(await r.arrayBuffer()));
  }
}));
console.log('done');
