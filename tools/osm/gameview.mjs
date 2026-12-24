/* What the game itself makes of the building data in one year, without a browser: runs src/era.js and reads the list of
   hand-made places. For check_buildings.py.

     node tools/osm/gameview.mjs 1992      -> { modelled: [map ids left out], stands: { map id: [type, floors, wall, roof] } } */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
globalThis.location = { search: `?year=${process.argv[2] || 2026}`, href: 'http://localhost/' };
globalThis.matchMedia = () => ({ matches: false });
globalThis.fetch = async (f) => ({
  ok: true,
  json: async () => JSON.parse(readFileSync(`${ROOT}public/${f}`, 'utf8')),
});
const vite = await createServer({
  root: ROOT,
  configFile: false,
  server: { middlewareMode: true, ws: false, watch: null },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
});
const { map, net } = await vite.ssrLoadModule('/src/map.js');
Object.assign(map, { names: map.names || [] });
Object.assign(net, { lines: net.lines || [] });
const { loadEra, buildingsThen } = await vite.ssrLoadModule('/src/era.js');
const { skins } = await vite.ssrLoadModule('/src/landmarks/index.js');
await loadEra();
const stands = {};
for (const f of readdirSync(`${ROOT}public/data/c`)) {
  const d = JSON.parse(readFileSync(`${ROOT}public/data/c/${f}`, 'utf8'));
  buildingsThen(d);
  for (const q of d.buildings) if (!q.was) stands[q.id] = [q.s, q.l, q.c || null, q.d || null];
}
const out = { modelled: [...skins].filter(([, s]) => s === null).map(([id]) => id), stands };
process.stdout.write(JSON.stringify(out), () => process.exit()); // vite would keep the process alive for a while
