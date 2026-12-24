/* Downloads the raw map and elevation data once, into data/raw/ (not in git).

     node tools/osm/fetch.mjs            only what is missing
     node tools/osm/fetch.mjs --refresh  everything again

   Everything after this step works from these files, never from the network.
   Map data (c) OpenStreetMap contributors, ODbL. Elevation: Terrain Tiles on AWS Open Data. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { BOX, WIDE, DEM_ZOOM, demTiles } from './area.mjs';

const RAW = new URL('../../data/raw/', import.meta.url);
mkdirSync(new URL('dem/', RAW), { recursive: true });
const refresh = process.argv.includes('--refresh');
const box = (b) => `${b.south},${b.west},${b.north},${b.east}`;
const pause = (s) => new Promise((r) => setTimeout(r, s * 1000));

const QUERIES = {
  buildings: `(way[building](${box(BOX)});relation[building](${box(BOX)});way["building:part"](${box(BOX)});relation["building:part"](${box(BOX)}););`,
  streets: `(way[highway](${box(BOX)});way[railway](${box(BOX)});way[waterway](${box(BOX)});way[barrier](${box(BOX)}););`,
  places: `(nwr[natural](${box(BOX)});nwr[landuse](${box(BOX)});nwr[leisure](${box(BOX)});nwr[tourism](${box(BOX)});nwr[historic](${box(BOX)});nwr[amenity](${box(BOX)});node[highway](${box(BOX)});node[railway](${box(BOX)}););`,
  uses: `(nwr[shop](${box(BOX)});nwr[office](${box(BOX)}););`, // what is inside buildings; its own file, so that places.json stays as it is
  transit: `(relation[route~"^(subway|trolleybus|bus|tram)$"](${box(BOX)});way[railway=subway](${box(WIDE)});way[aerialway](${box(WIDE)});node[station=subway](${box(WIDE)});node[railway=subway_entrance](${box(WIDE)}););`,
};
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

for (const [name, q] of Object.entries(QUERIES)) {
  const file = new URL(`${name}.json`, RAW);
  if (existsSync(file) && !refresh) {
    console.log(name, 'already there');
    continue;
  }
  for (let i = 0; ; i++) {
    const r = await fetch(SERVERS[i % 2], {
      method: 'POST',
      headers: { 'User-Agent': 'city-game-map-build/0.1' },
      body: new URLSearchParams({ data: `[out:json][timeout:120];${q}out geom;` }),
      signal: AbortSignal.timeout(150000),
    }).catch((e) => ({ ok: false, status: e.message }));
    if (r.ok) {
      const d = await r.json();
      if (d.elements?.length && !d.remark) {
        writeFileSync(file, JSON.stringify(d));
        console.log(name, d.elements.length, 'elements, data from', d.osm3s?.timestamp_osm_base);
        break;
      }
    }
    if (i === 5) throw new Error(`${name}: no luck after 6 tries (${r.status})`);
    console.log(name, 'server busy', r.status, 'waiting');
    await pause(10 * (i + 1));
  }
  await pause(4);
}
for (const [x, y] of demTiles()) {
  const file = new URL(`dem/${DEM_ZOOM}_${x}_${y}.png`, RAW);
  if (existsSync(file) && !refresh) continue;
  const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${DEM_ZOOM}/${x}/${y}.png`);
  if (!r.ok) throw new Error(`elevation ${x},${y}: ${r.status}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
console.log('elevation tiles', demTiles().length);
