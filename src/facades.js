/* Almaty Lines - ordinary buildings: walls, roofs, balconies, shop signs.
   All walls share one material. A wall is one quad whose uv counts window bays and floors; the shader looks up which cell
   of which sheet (sheets.js) each bay of each floor shows, so no two houses repeat and nothing is cut off at the roof.
   The dice are a small table of bytes that JavaScript reads as well, to put real balconies where they are painted.
   Types, fronts, businesses and roof shapes come from the map data (tools/osm/styles.py). */
import * as THREE from 'three';
import { DRESS, U, col } from './city.js';
import { H, map } from './map.js';
import { HOTEL, SHEETS, SHOPS, SIGNS, paintSheets, paintSigns } from './sheets.js';
import { YEAR } from './era.js';

const HOUSE = 0,
  STALIN = 1,
  PLAIN = 2,
  MERCHANT = 3,
  PANEL = 4,
  BRICK = 5,
  LOGGIA = 6,
  LATTICE = 7,
  RIBBON = 8,
  INFILL = 9,
  GLASS = 10,
  CLAD = 11,
  PUBLIC = 12,
  SHED = 13,
  RETAIL = 14,
  CANOPY = 15; // a roof on posts, open underneath
/* what a building is used for: `u` in the data, + 10 where that is estimated from what is inside it */
const OFFICE = 3,
  SHOP = 4,
  HOTELS = 5,
  CIVIC = 6;
const useOf = (q) => (q.u || 0) % 10;
/* wall colours where the map has none: ESTIMATED from docs/research/facades.md */
const PAINT = [
  ['#e8e6df', '#e5ddb3', '#b4cbc9', '#c99a80', '#dccbb0', '#e3d6c0'],
  ['#f2d6a7', '#ecd79a', '#e8c587', '#e9e0bb', '#e0b98c', '#e3b9a6', '#d3d6bc', '#f0dcae'],
  ['#efdcae', '#e9d9b4', '#e2c08f', '#e4c3b0', '#dcdcc6', '#eee6d0'],
  ['#c5d8c8', '#ddcfae', '#bccfd6', '#d9b79c'],
  ['#d3cec2', '#c9c3b4', '#d6ceb3', '#e0dac4', '#cfc8c0'],
  ['#dfcba2', '#cf9d7e', '#e6dfce', '#d4b48c', '#c98f72', '#e2d2a8'],
  ['#e4e0d4', '#d8d1b9', '#cfcdca', '#dcc9ae'],
  ['#e2dac8', '#e6dfcf', '#d3c8b2', '#d9d6ce'],
  ['#a9a8a2', '#bbb4a5', '#cfc6b2', '#b2b0ac'],
  ['#dfb987', '#ca8a6a', '#e6d3b0', '#d9ab8c', '#e0c49a'],
  ['#8db0c2', '#7c9faa', '#9ab0bd', '#8ba0ae', '#86aaa6'],
  ['#dccdb0', '#cfc2ae', '#bfae9a', '#e2dccf', '#c9c4bb'],
  ['#ead7a8', '#e4ccb9', '#dfdac9', '#d6decd', '#e6d9c0'],
  ['#c0b9ab', '#b1b7b6', '#c4ad95'],
  ['#e6e2d8', '#d0d3d2', '#dac9ae', '#c49e82', '#d8d5cc'],
];
const METAL = ['#9a9d9f', '#abadae', '#87918d', '#a29a90', '#6b8475', '#8f6456', '#96999c'],
  HOUSETOP = ['#9e9e9e', '#a9aaa8', '#93564a', '#8a5c50', '#5f7f70', '#6a83a0', '#b0aca4'],
  FLAT = ['#77736b', '#807c74', '#6c6d6c', '#8a867d'];
const FRONT = [col('#ffffff'), col('#cfe0e4'), col('#e2cfae'), col('#c9d6c2')]; // balcony fronts, as in the shader
const AWNING = ['#7a4038', '#3f5f52', '#46566a', '#8a7a5c', '#5c5a58'];

/* ---------- dice ---------- */
const T = 64,
  dice = new Uint8Array(T * T * 4);
{
  let s = 90125;
  for (let i = 0; i < dice.length; i++) dice[i] = (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) >>> 24;
}
const roll = (seed, i, j, k) => dice[((((j * 5 + (seed >> 6)) & 63) * T + ((i * 3 + seed) & 63)) << 2) + k] / 255;

/* ---------- the materials ---------- */
export const painted = { ms: 0, sheets: 0 };
function arrays(size) {
  let kept = null; // both layers are painted together, each is dropped once it is on the graphics card
  const make = (k, s) => {
    const t = new THREE.DataArrayTexture(null, s, s, SHEETS.length);
    t.image = {
      width: s,
      height: s,
      depth: SHEETS.length,
      get data() {
        if (!kept?.[k]) {
          const t0 = performance.now();
          kept = paintSheets(size);
          painted.ms += performance.now() - t0;
          painted.sheets++;
        }
        const d = kept[k];
        kept[k] = null;
        return d;
      },
    };
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const a = make(0, size);
  a.colorSpace = THREE.SRGBColorSpace;
  return [a, make(1, size / 2)];
}
function wallMaterial(touch) {
  const [A, B] = arrays(touch ? 640 : 768),
    R = new THREE.DataTexture(dice, T, T);
  R.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial({
    vertexColors: true,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    combine: THREE.MixOperation,
    reflectivity: 0.6,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uN: U.uN, uA: { value: A }, uB: { value: B }, uR: { value: R } });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float gy;attribute vec4 sty;varying vec3 vW;varying vec2 vQ;flat varying vec4 vS;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vW.y-=gy;vQ=uv;vS=sty;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vW;varying vec2 vQ;flat varying vec4 vS;
uniform sampler2D uN,uR;uniform highp sampler2DArray uA,uB;
vec2 gCell;float gLayer;vec2 gDx,gDy;
vec4 look(highp sampler2DArray t,vec2 f){return textureGrad(t,vec3((gCell+vec2(f.x,1.-f.y))*.25,gLayer),gDx,gDy);}`,
      )
      .replace(
        '#include <color_fragment>',
        `
vec2 gd1=dFdx(vQ),gd2=dFdy(vQ);gDx=vec2(gd1.x,-gd1.y)*.25;gDy=vec2(gd2.x,-gd2.y)*.25;
int gI=int(max(0.,floor(vQ.x))),gJ=int(clamp(floor(vQ.y),0.,vS.y-1.)),gN=int(vS.y+.5),gS=int(vS.z+.5),gF=int(vS.w+.5);
vec2 gf=vec2(fract(vQ.x),clamp(vQ.y-float(gJ),.012,.995));
vec4 gR=texelFetch(uR,ivec2((gI*3+gS)&63,(gJ*5+(gS>>6))&63),0);
int gp=gF&7,gk=gp>0?(gI+((gF>>3)&7))%gp:9;
bool gBal=gk==0,gShop=false,gLob=false;gLayer=vS.x;
int gL=(gF>>12)&63,gLd=abs(gI+1-gL);
if((gF&64)!=0)gCell=vec2(3.,gJ==0?3.:gJ==gN-1?0.:2.);
else if(gJ==0){
  if((gF&128)!=0){gShop=true;gLayer=${SHOPS}.;gCell=floor(gR.rg*3.999);}
  else if(gL>0&&gLd<=((gF>>18)&1)){gLob=true;gCell=gLd==0?vec2(1.,2.):vec2(2.,1.);}
  else{int gd=(gF>>8)&3;gCell=vec2(gd==1&&gI%6==3||gd==2&&gI%9==4||gd==3&&gI==0?2.:gk==1?1.:0.,3.);}
}else if(gJ==gN-1)gCell=vec2(gBal?2.:gk==1?1.:0.,0.);
else if(gBal&&vS.x==${LATTICE}.)gCell=vec2(2.+float(gS&1),1.);
else if(gBal)gCell=gR.r<.34?vec2(2.,1.):gR.r<.68?vec2(3.,1.):vec2(2.,2.);
else if(gk==1)gCell=vec2(1.,1.);
else if((gF&1024)!=0)gCell=vec2(0.,gJ==1&&gN>2?2.:1.);
else gCell=vec2(0.,gR.r<.7?1.:2.);
// below the ground floor, where the street falls away, the bare wall goes on
if(vQ.y<0.&&!gShop){gCell=vec2(3.);gBal=gLob=false;gk=9;gf.y=clamp(fract(vQ.y-.1875),.012,.995);}
vec3 gTex=look(uA,gf).rgb;vec4 gAux=look(uB,gf);
bool gHome=(gF&2048)!=0;
if(gHome&&!gBal&&gJ+((gF&128)!=0?0:1)>0){float gc=abs(gf.x-.5);float gb=step(gR.g*.3+.02,gc)*step(gR.b,.6)+step(.62,gf.y)*step(.8,gR.b);
gTex=mix(gTex,mix(vec3(.62,.58,.5),vec3(.5,.55,.57),step(.5,gR.a)),gAux.r*min(gb,1.)*.62);}
gTex*=mix(1.,.72+.6*gR.g,gAux.r);
if(gBal&&gJ>0&&gHome&&vS.x>${STALIN}.5&&vS.x!=${LATTICE}.&&vS.x!=${INFILL}.&&vS.x!=${CLAD}.){int gc=int(gR.b*3.99);vec3 gq=gc==0?vec3(1.):gc==1?vec3(.62,.74,.78):gc==2?vec3(.76,.62,.43):vec3(.58,.67,.54);gTex*=mix(vec3(1.),gq,(1.-gAux.g)*(1.-gAux.r));}
diffuseColor.rgb*=gTex*mix(vec3(1.),vColor.rgb,gAux.g);
{vec3 c=diffuseColor.rgb;${DRESS.wall}diffuseColor.rgb=mix(c,diffuseColor.rgb,gAux.r*.8);}`,
      )
      .replace('#include <specularmap_fragment>', 'float specularStrength=gAux.r;')
      .replace(
        '#include <normal_fragment_maps>',
        `if(length(vViewPosition)<45.){float e=.012;vec2 h=vec2(look(uB,vec2(min(gf.x+e,.999),gf.y)).b,look(uB,vec2(gf.x,min(gf.y+e,.999))).b)-gAux.b;
vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,tg=normalize(cross(normal,up));normal=normalize(normal-(tg*h.x+up*h.y)*1.5*smoothstep(45.,25.,length(vViewPosition)));}`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `{float gl=gShop||gLob?1.:step(gR.a,gHome?.4:.22);vec3 gw=gR.g>.92?vec3(.62,.7,.85):mix(vec3(1.,.5,.16),vec3(1.,.68,.34),gR.b);
totalEmissiveRadiance*=gAux.r*gl*gw*(.22+.5*gR.r)*(.5+.5*gf.y)*(gShop||gLob?1.3:1.);}`,
      )
      .replace(
        '#include <envmap_fragment>',
        'specularStrength*=.3+.7*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);\n#include <envmap_fragment>',
      );
  };
  m.customProgramCacheKey = () => 'walls';
  return m;
}
/* adds what buildings need to the game's materials */
export function addFacades(M) {
  const touch = matchMedia('(pointer: coarse)').matches;
  M.walls = wallMaterial(touch);
  M.facades.push(M.walls);
  const c = document.createElement('canvas');
  c.width = touch ? 512 : 1024;
  c.height = (c.width / 16) * Math.ceil(SIGNS.length / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.version = 0;
  M.signs = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0 });
  M.signs.userData.noCast = true;
  M.signs.onBeforeRender = () => {
    if (t.version) return;
    paintSigns(c.getContext('2d'), c.width, c.height);
    t.needsUpdate = true;
  };
  return M;
}

/* ---------- geometry ---------- */
/* four corners, wound to face along n */
function quad(out, mat, p, n, c, gy, uv, sty) {
  const b = out.buf(mat),
    o = b.k,
    [A, B, C] = p,
    ux = B[0] - A[0],
    uy = B[1] - A[1],
    uz = B[2] - A[2],
    wx = C[0] - A[0],
    wy = C[1] - A[1],
    wz = C[2] - A[2],
    d = (uy * wz - uz * wy) * n[0] + (uz * wx - ux * wz) * n[1] + (ux * wy - uy * wx) * n[2];
  for (let i = 0; i < 4; i++)
    out.v(b, p[i][0], p[i][1], p[i][2], n[0], n[1], n[2], uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0, c, gy, sty);
  d > 0 ? b.i.push(o, o + 1, o + 2, o, o + 2, o + 3) : b.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
}
/* a triangle facing up, or along n; roof ribs run down the slope */
function tri(out, mat, A, B, C, c, gy, hint) {
  const b = out.buf(mat),
    o = b.k,
    ux = B[0] - A[0],
    uy = B[1] - A[1],
    uz = B[2] - A[2],
    wx = C[0] - A[0],
    wy = C[1] - A[1],
    wz = C[2] - A[2];
  let nx = uy * wz - uz * wy,
    ny = uz * wx - ux * wz,
    nz = ux * wy - uy * wx;
  const l = Math.hypot(nx, ny, nz);
  if (l < 1e-6) return;
  const f = (hint ? nx * hint[0] + nz * hint[1] : ny) < 0;
  const k = (f ? -1 : 1) / l;
  nx *= k;
  ny *= k;
  nz *= k;
  const q = Math.hypot(nx, nz) || 1,
    tx = q > 0.02 ? nz / q : 1,
    tz = q > 0.02 ? -nx / q : 0;
  for (const p of [A, B, C])
    out.v(b, p[0], p[1], p[2], nx, ny, nz, (p[0] * tx + p[2] * tz) / 4, (p[0] * tz - p[2] * tx) / 4, c, gy);
  f ? b.i.push(o, o + 2, o + 1) : b.i.push(o, o + 1, o + 2);
}
/* sun-bleached: strong light and tone mapping bring the strength back */
const faded = (c, k) => {
  const g = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
  return c.map((v) => Math.min(1, (v * 0.88 + g * 0.12) * k));
};
const mix = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/* how many floors the wall shows */
export function floorsOf(q) {
  const fh = q.h / q.l,
    s = SHEETS[q.s].h;
  return fh > s * 1.5 || fh < s * 0.68 ? Math.max(1, Math.round(q.h / s)) : q.l;
}
/* the types with flats: curtains, coloured balconies, more lights at night */
const HOMES = new Set([HOUSE, STALIN, PLAIN, MERCHANT, PANEL, BRICK, LOGGIA, LATTICE, INFILL, CLAD]);
/* every how many bays a balcony column stands, by type; 0 for none */
function rhythm(s, seed) {
  const r = (seed >> 3) % 8;
  return s === PANEL || s === BRICK ? [3, 3, 4, 2, 3, 4, 3, 5][r]
    : s === LOGGIA ? [2, 3, 2, 3][r & 3]
    : s === LATTICE ? [2, 2, 3, 2][r & 3]
    : s === INFILL ? [3, 4, 3, 5][r & 3]
    : s === CLAD ? [3, 4, 0, 5][r & 3]
    : s === PLAIN ? [0, 5, 6, 4][r & 3]
    : s === STALIN ? [0, 6, 5, 7][r & 3]
    : 0; // prettier-ignore
}

/* is bay k of a wall part of the shop at `q` [wall, decimetres along it, kind]? A shop takes the bay it is in and its neighbours. */
const shopAt = (q, k, bw) => Math.abs(k - Math.floor(q[1] / 10 / bw)) <= 1;
/* The way in for people who work or stay here: one lobby in the middle of the longest front, beside the shops on the map.
   { wall, bay, wide: 1 if three bays wide, else 0 }; ESTIMATED */
export function entrance(q, r, trade, unit) {
  if (q.b || ![RIBBON, GLASS, PUBLIC, RETAIL].includes(q.s)) return null;
  const long = (i) => Math.hypot(r[(i + 1) % r.length][0] - r[i][0], r[(i + 1) % r.length][1] - r[i][1]);
  // the wall the data names, or else the longest one on a street, or else the longest of all
  const wall = [[q.j], q.f, [...r.keys()]]
    .map((some) => (some || []).filter((i) => i !== undefined && long(i) >= 5))
    .find((some) => some.length)
    ?.reduce((a, i) => (long(i) > long(a) ? i : a));
  if (wall === undefined) return null;
  const l = long(wall),
    bays = Math.max(1, Math.round(l / unit)),
    shops = trade.get(wall) || [],
    free = (k, wide) => {
      for (let b = k - wide; b <= k + wide; b++) if (shops.some((s) => shopAt(s, b, l / bays))) return false;
      return true;
    };
  for (const wide of bays > 4 ? [1, 0] : [0])
    for (let d = 0; d <= bays >> 1; d++)
      for (const bay of [(bays >> 1) - d, (bays >> 1) + d])
        if (bay >= wide && bay + wide < bays && bay < 62 && free(bay, wide)) return { wall, bay, wide };
  return { wall, bay: Math.min(bays >> 1, 61), wide: 0 };
}

export function house(q, ox, oz, near, out, solids, fine, hash) {
  if (q.s === CANOPY) return canopy(q, ox, oz, near, out, solids);
  const id = hash(q.id),
    seed = (id * 4096) | 0,
    S = SHEETS[q.s],
    n = floorsOf(q);
  const rings = [q.p, ...(q.o || [])].map((r) => {
    const a = [];
    for (let i = 0; i < r.length; i += 2) a.push([ox + r[i] / 10, oz + r[i + 1] / 10]);
    return a;
  });
  let lo = 1e9,
    hi = -1e9,
    sum = 0;
  for (const p of rings[0]) {
    const h = H(p[0], p[1]);
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
    sum += h;
  }
  // the ground floor starts near the upper side of a slope, so that its windows are not buried
  const mid = q.b ? sum / rings[0].length : lo + (hi - lo) * 0.85,
    base = q.b ? mid + q.b : lo - 0.4,
    foot = q.b ? base : mid,
    top = mid + q.h,
    fh = (top - foot) / n,
    pal = PAINT[q.s],
    wc = col(q.c || pal[((id * 7919) % pal.length) | 0]),
    paint = q.s === GLASS ? wc : faded(wc, 1 + ((id * 131) % 1) * 0.12);
  let longest = 0;
  for (let i = 0, r = rings[0]; i < r.length; i++) {
    const e = r[(i + 1) % r.length];
    longest = Math.max(longest, Math.hypot(e[0] - r[i][0], e[1] - r[i][1]));
  }
  const slab = q.s >= PANEL && q.s <= LATTICE,
    beat = n > 1 ? rhythm(q.s, seed) : 0,
    front = new Set(q.f || []),
    trade = new Map(); // businesses by wall
  for (const w of q.w || []) (trade.get(w[0]) || trade.set(w[0], []).get(w[0])).push(w);
  const rows = q.s === GLASS || q.s === RETAIL || q.s === SHED ? 0 : 1,
    use = useOf(q),
    work = use >= OFFICE && use !== SHOP, // no shops but those on the map
    lobby = use === OFFICE || use === HOTELS || use === CIVIC ? entrance(q, rings[0], trade, S.w) : null,
    homely = HOMES.has(q.s) ? use < OFFICE : use === HOTELS && q.s !== GLASS, // curtains, and more lights at night
    shopping =
      q.m &&
      n > 1 &&
      rows &&
      q.s !== PUBLIC &&
      q.s !== MERCHANT &&
      !work &&
      (use === SHOP || (id * 977) % 1 < (q.s === INFILL || q.s === CLAD ? 0.8 : q.s === STALIN ? 0.3 : 0.42));
  rings.forEach((r, ri) => {
    for (let i = 0; i < r.length; i++) {
      // courtyards face inwards
      const P = ri ? r[(i + 1) % r.length] : r[i],
        Q = ri ? r[i] : r[(i + 1) % r.length],
        l = Math.hypot(P[0] - Q[0], P[1] - Q[1]);
      if (l < 0.05) continue;
      const ux = (Q[0] - P[0]) / l,
        uz = (Q[1] - P[1]) / l,
        nx = uz,
        nz = -ux,
        bays = Math.max(1, Math.round(l / S.w)),
        street = !ri && front.has(i),
        blank =
          l < 1.7 ||
          (slab && !street && l < 17 && l < longest * 0.5) ||
          (slab && l < longest * 0.32 && l < 14 && (id * 53) % 1 < 0.6),
        shop = street && !q.b && l > 5 && (shopping || trade.has(i)) && ![RETAIL, SHED, HOUSE, MERCHANT].includes(q.s), // an old merchant's house keeps its own windows
        beats = bays > 2 && beat ? beat : q.s === PANEL || q.s === LOGGIA ? 7 : 0,
        way = lobby?.wall === i && !ri ? lobby : null,
        phase = beats ? (beat && bays > 2 ? 1 + (seed % beats) : 3) % beats : 0,
        // doors to the stairs are on the yard side; Stalin-era fronts have an arch through to the yard
        doors =
          q.b || bays < 4 || shop || way
            ? 0
            : q.s === MERCHANT
              ? street
                ? 3
                : q.f?.length
                  ? 0
                  : 1
              : street || q.s === STALIN
                ? q.s === STALIN || q.s === PUBLIC || q.s === GLASS || q.s === RIBBON
                  ? 2
                  : q.f.length > 3
                    ? 1
                    : 0
                : work
                  ? 2
                  : 1,
        sty = [
          q.s,
          n,
          seed,
          beats |
            (phase << 3) |
            (blank ? 64 : 0) |
            (shop ? 128 : 0) |
            (doors << 8) |
            (q.s === STALIN ? 1024 : 0) |
            (homely ? 2048 : 0) |
            (way ? (way.bay + 1) * 4096 : 0) |
            (way?.wide ? 262144 : 0),
        ],
        // which bays are shops: all of them, or in an office only those beside a business that the map knows
        open = !shop
          ? () => false
          : !work
            ? () => true
            : (k) => trade.get(i).some((q) => shopAt(q, k, l / bays)) && !(way && Math.abs(k - way.bay) <= way.wide),
        quiet = [...sty.slice(0, 3), sty[3] & ~128];
      const b = out.buf('walls'),
        gP = Math.min(H(P[0], P[1]), top - 2), // dirt starts at the ground, which may slope along the wall
        gQ = Math.min(H(Q[0], Q[1]), top - 2),
        // a strip of the wall between two bays
        band = (y0, y1, v0, v1, i0 = 0, i1 = bays, st = sty) => {
          const p = (i) => [
              P[0] + ((Q[0] - P[0]) * i) / bays,
              P[1] + ((Q[1] - P[1]) * i) / bays,
              gP + ((gQ - gP) * i) / bays,
            ],
            A = p(i0),
            B = p(i1),
            u0 = i0 + 0.001,
            u1 = i1 - 0.001;
          const o = out.v(b, A[0], y0, A[1], nx, 0, nz, u0, v0, paint, A[2], st);
          out.v(b, B[0], y0, B[1], nx, 0, nz, u1, v0, paint, B[2], st);
          out.v(b, B[0], y1, B[1], nx, 0, nz, u1, v1, paint, B[2], st);
          out.v(b, A[0], y1, A[1], nx, 0, nz, u0, v1, paint, A[2], st);
          b.i.push(o, o + 2, o + 1, o, o + 3, o + 2);
        },
        // shops open at the level of their own pavement, every two bays: on a slope the ground floor gets taller downhill
        level = (i0, i1) => {
          const t = (i0 + i1) / 2 / bays,
            g = H(P[0] + (Q[0] - P[0]) * t + nx, P[1] + (Q[1] - P[1]) * t + nz);
          return Math.max(foot - 2.4, Math.min(foot + 0.5, g + 0.1));
        };
      if (shop) {
        const y = foot + fh,
          step = near ? 2 : bays;
        for (let k = 0, e; k < bays; k = e) {
          const on = open(k),
            most = on ? step : bays;
          for (e = k + 1; e < bays && e - k < most && open(e) === on;) e++;
          const g = on ? level(k, e) : foot;
          band(base, y, (base - g) / (y - g), 0.999, k, e, on ? sty : quiet);
        }
        band(y, top, 1.0001, n);
      } else band(base, top, (base - foot) / fh, n);
      if (solids && !(q.b > 2.2))
        solids.push([r[i][0], r[i][1], r[(i + 1) % r.length][0], r[(i + 1) % r.length][1], nx, nz]);
      if (!near) continue;
      const w = {
        P,
        ux,
        uz,
        nx,
        nz,
        l,
        bays,
        bw: l / bays,
        foot,
        fh,
        n,
        sty,
        paint,
        mid,
        seed: seed + i * 37,
        s: q.s,
        way,
        use,
      };
      if (!q.b) plinth(fine, w, blank ? 0 : doors, level, open, beats, phase);
      if (way) porch(fine, w);
      if (blank) continue;
      if (beat && bays > 2) balconies(fine, w, beats, phase);
      if (YEAR >= 2000 && homely && HOMES.has(q.s) && q.s !== HOUSE && q.s !== MERCHANT)
        coolers(fine, w, beats, phase, shop);
      if ((doors === 1 || doors === 3) && n > 1) canopies(fine, w, doors);
      if (shop || (q.s === MERCHANT && trade.has(i)) || ((trade.has(i) || street) && q.s === RETAIL && !q.b))
        signs(fine, w, trade.get(i) || [], shop && !work);
    }
  });
  roof(q, rings, near, out, fine, { top, mid, id, ox, oz, wc: paint, n });
}

const SHEET = col('#989792'), // what a canopy is made of: plain greys, ESTIMATED
  UNDER = col('#b4b2ab'),
  FASCIA = col('#d2d0c9'),
  POST = col('#85878a');
/* A roof on posts (building=roof): a thin slab, nothing under it but the posts, which are all one can walk into.
   From afar only its top is drawn. Posts stand where the map data says (q.k, see tools/osm/styles.py). */
function canopy(q, ox, oz, near, out, solids) {
  const rings = [q.p, ...(q.o || [])].map((r) => {
      const a = [];
      for (let i = 0; i < r.length; i += 2) a.push([ox + r[i] / 10, oz + r[i + 1] / 10]);
      return a;
    }),
    heights = rings[0].map((p) => H(p[0], p[1])),
    lo = Math.min(...heights),
    mid = lo + (Math.max(...heights) - lo) * 0.85,
    top = mid + q.h,
    under = top - (q.b ? Math.min(0.6, Math.max(0.12, q.h - q.b)) : 0.25),
    P = rings.flat(),
    V = rings.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1]))),
    faces = THREE.ShapeUtils.triangulateShape(V[0], V.slice(1)),
    lid = (y, up, c, mat) => {
      const b = out.buf(mat),
        o = b.k;
      for (const p of P) out.v(b, p[0], y, p[1], 0, up, 0, p[0] / 4, p[1] / 4, c, mid);
      for (const [i, j, l] of faces) {
        const w = (P[j][0] - P[i][0]) * (P[l][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[l][0] - P[i][0]);
        w < 0 === up > 0 ? b.i.push(o + i, o + j, o + l) : b.i.push(o + i, o + l, o + j);
      }
    };
  const roofing = q.d ? col(q.d) : SHEET;
  if (!near) return lid(top, 1, roofing, 'far');
  lid(top, 1, roofing, 'plain');
  lid(under, -1, UNDER, 'plain');
  rings.forEach((r, ri) => {
    for (let i = 0; i < r.length; i++) {
      const a = r[i],
        e = r[(i + 1) % r.length],
        l = Math.hypot(e[0] - a[0], e[1] - a[1]);
      if (l < 0.05) continue;
      const s = ri ? -1 : 1,
        n = [((e[1] - a[1]) / l) * s, 0, ((a[0] - e[0]) / l) * s];
      const edge = [
        [a[0], under, a[1]],
        [e[0], under, e[1]],
        [e[0], top, e[1]],
        [a[0], top, a[1]],
      ];
      quad(out, 'plain', edge, n, FASCIA, mid);
    }
  });
  const k = q.k || [],
    half = 0.08 + Math.min(0.2, q.h * 0.006); // tall canopies stand on thicker posts
  for (let i = 0; i < k.length; i += 2) {
    const x = ox + k[i] / 10,
      z = oz + k[i + 1] / 10,
      foot = H(x, z) - 0.3;
    block(out, x, foot, z, half * 2, under - foot, half * 2, POST, mid);
    if (!solids) continue;
    const c = [
      [x - half, z - half],
      [x + half, z - half],
      [x + half, z + half],
      [x - half, z + half],
    ];
    // two-sided walls (the last value): a post is too thin to have an inside to be put back out of
    [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ].forEach(([nx, nz], j) => solids.push([...c[j], ...c[(j + 1) % 4], nx, nz, 1]));
  }
}

const FLUSH = new Set([LOGGIA, LATTICE, GLASS]); // recessed: nothing stands out from the wall
const at = (w, s, d, y) => [w.P[0] + w.ux * s + w.nx * d, y, w.P[1] + w.uz * s + w.nz * d];
/* a box on the wall: s0 to s1 along it, d0 to d1 out of it, y0 to y1; the front may show the painted cell */
function shelf(out, w, s0, s1, d0, d1, y0, y1, c, cell, open, low) {
  const N = [w.nx, 0, w.nz],
    U0 = [-w.ux, 0, -w.uz],
    U1 = [w.ux, 0, w.uz],
    p = (s, d, y) => at(w, s, d, y);
  quad(
    out,
    cell ? 'walls' : 'plain',
    [p(s0, d1, y0), p(s1, d1, y0), p(s1, d1, y1), p(s0, d1, y1)],
    N,
    cell ? w.paint : c,
    w.mid,
    cell,
    cell && w.sty,
  );
  quad(out, 'plain', [p(s0, d0, y0), p(s0, d1, y0), p(s0, d1, y1), p(s0, d0, y1)], U0, c, w.mid);
  quad(out, 'plain', [p(s1, d0, y0), p(s1, d1, y0), p(s1, d1, y1), p(s1, d0, y1)], U1, c, w.mid);
  if (!low) quad(out, 'plain', [p(s0, d0, y0), p(s1, d0, y0), p(s1, d1, y0), p(s0, d1, y0)], [0, -1, 0], c, w.mid);
  if (!open) quad(out, 'plain', [p(s0, d0, y1), p(s1, d0, y1), p(s1, d1, y1), p(s0, d1, y1)], [0, 1, 0], c, w.mid);
}
function balconies(out, w, beats, phase) {
  if (FLUSH.has(w.s)) return;
  const deep = w.s === STALIN ? 0.75 : w.s === CLAD ? 0.5 : w.s === INFILL ? 0.85 : 0.95;
  for (let i = 0; i < w.bays; i++) {
    if ((i + phase) % beats) continue;
    for (let j = 1; j < w.n; j++) {
      const r = roll(w.sty[2], i, j, 0),
        last = j === w.n - 1,
        // is this balcony closed with glass? the same rule as the painted cells
        shut = w.s === INFILL || (last ? w.s === PANEL || w.s === PLAIN : r >= 0.34),
        tall = w.s === STALIN || w.s === CLAD || !shut ? 0.36 : 0.92,
        e = 0.07,
        c = w.s === STALIN || w.s === CLAD || w.s === INFILL ? FRONT[0] : FRONT[(roll(w.sty[2], i, j, 2) * 3.99) | 0],
        y = w.foot + j * w.fh;
      shelf(
        out,
        w,
        (i + e) * w.bw,
        (i + 1 - e) * w.bw,
        0,
        deep,
        y,
        y + tall * w.fh,
        c,
        [i + e, j + 0.001, i + 1 - e, j + 0.001, i + 1 - e, j + tall, i + e, j + tall],
        !shut,
      );
    }
  }
}
const SLAB = col('#b9b6ae'),
  STONE = [
    '#c2bcb0', '#c6bfb3', '#bdb7ab', '#6c4840', '#b3afa6', '#b0a99e', '#b0aca4', '#a7a39b', '#7f8388', '#ab9b88',
    '#8a8d8e', '#8d8780', '#bab4a9', '#a5a199', '#a09d96',
  ].map((c) => col(c)), // prettier-ignore
  /* how high above the ground floor's level a plinth may reach before it meets the windows; 0: none */
  SILL = [0.8, 0.8, 0.85, 0.8, 0.7, 0.7, 0.7, 0.7, 0.6, 0.65, 0.2, 0.38, 0.65, 0, 0.25];
/* the foot of a wall. Each stretch of about 8 m stands on its own piece of plinth, 0.6 to 0.9 m high, so it steps down with
   the street. Where the street falls further there is a basement: windows if they fit, otherwise vents. */
function plinth(out, w, doors, level, open, beats, phase) {
  const g = (s) => H(w.P[0] + w.ux * s + w.nx * 0.3, w.P[1] + w.uz * s + w.nz * 0.3),
    way = w.way,
    lobby = (i) => way && Math.abs(i - way.bay) <= way.wide,
    door = (i) => lobby(i) || (doors === 1 ? i % 6 === 3 : doors === 2 ? i % 9 === 4 : doors === 3 && i === 0),
    c = STONE[w.s],
    arch = w.s === STALIN;
  if (!SILL[w.s] && !(w.sty[3] & 128) && !way) return;
  for (let i = 0; i < w.bays;) {
    const s0 = i * w.bw;
    if (door(i)) {
      const wide = lobby(i) ? 1 + 2 * way.wide : 1, // a lobby's steps run along all of it
        y = Math.min(g(s0), g(s0 + w.bw * wide)),
        m = s0 + (w.bw * wide) / 2,
        up = w.foot - y;
      if (up > 0.12 && arch) {
        // the way to the yard goes down to the pavement: the painted arch again, drawn taller
        const [a, b, h] = [0.08, 0.92, 0.86],
          p = (u, q) => at(w, s0 + u * w.bw, 0.05, q),
          y1 = w.foot + h * w.fh,
          uv = [i + a, 0.001, i + b, 0.001, i + b, h, i + a, h];
        quad(out, 'walls', [p(a, y), p(b, y), p(b, y1), p(a, y1)], [w.nx, 0, w.nz], w.paint, y, uv, w.sty);
      } else if (up > 0.12) {
        // steps up to a door
        const half = wide > 1 ? (w.bw * wide) / 2 - 0.2 : Math.min(1.1, w.bw / 2),
          n = Math.min(4, Math.floor(up / 0.17));
        for (let k = 0; k <= n; k++)
          shelf(
            out,
            w,
            m - half,
            m + half,
            k && 0.72 + k * 0.28,
            1 + k * 0.28,
            y - 0.2,
            w.foot + (k ? (-k * up) / (n + 1) : 0.02),
            SLAB,
          );
      }
      i += wide;
      continue;
    }
    const shop = open(i),
      run = shop ? 2 : Math.max(1, Math.round(8 / w.bw));
    let e = i;
    while (e < w.bays && !door(e) && open(e) === shop && Math.floor(e / run) === Math.floor(i / run)) e++;
    const s1 = e * w.bw,
      A = g(s0),
      B = g(s1),
      M = g((s0 + s1) / 2),
      lo = Math.min(A, B, M),
      hi = Math.max(A, B, M),
      solid = w.s === GLASS || w.s === RETAIL || shop, // nothing to show under the floor of a shop
      cap = shop ? level(i, e) + 0.03 : w.foot + SILL[w.s],
      y = solid ? cap : Math.min(cap, hi + 0.62);
    if (y > lo + 0.06) {
      const d = 0.06;
      shelf(out, w, s0 - (i ? 0 : d), s1 + (e === w.bays ? d : 0), 0, d, lo - 0.3, y, c, null, false, true);
      const gap = w.foot - y;
      if (!solid && w.n > 1)
        for (let k = i; k < e; k++) {
          const m = (k + 0.5) * w.bw;
          if (gap > 0.72 && !(w.sty[3] & 64)) {
            if (beats && (k + phase) % beats < 2) continue;
            // a low window: the middle of the one two floors above
            shelf(out, w, m - 0.52, m + 0.52, 0, 0.03, w.foot - 0.7, w.foot - 0.1, SLAB);
            const at_ = (s, q) => at(w, s, 0.035, q),
              u = [k + 0.36, 1.42, k + 0.64, 1.42, k + 0.64, 1.7, k + 0.36, 1.7];
            quad(out, 'walls',
              [at_(m - 0.45, w.foot - 0.63), at_(m + 0.45, w.foot - 0.63), at_(m + 0.45, w.foot - 0.17), at_(m - 0.45, w.foot - 0.17)],
              [w.nx, 0, w.nz], w.paint, w.mid, u, w.sty); // prettier-ignore
          } else if (gap > 0.15 && (k + w.seed) % 2 === 0)
            quad(out, 'plain',
              [at(w, m - 0.2, d + 0.01, y - 0.32), at(w, m + 0.2, d + 0.01, y - 0.32), at(w, m + 0.2, d + 0.01, y - 0.14), at(w, m - 0.2, d + 0.01, y - 0.14)],
              [w.nx, 0, w.nz], GRILL, w.mid); // prettier-ignore
        }
    }
    i = e;
  }
}
const BOXC = col('#e4e3dd'),
  GRILL = col('#6f7274');
function coolers(out, w, beats, phase, shop) {
  const few = w.s === STALIN || w.s === PLAIN ? 0.1 : 0.2;
  for (let j = shop ? 1 : 0; j < w.n; j++)
    for (let i = 0; i < w.bays; i++) {
      if (roll(w.sty[2], i + 11, j + 3, 3) > few || (beats && (i + phase) % beats === 0)) continue;
      const s = (i + 0.86) * w.bw,
        y = w.foot + (j + 0.16) * w.fh + (j ? 0 : 1.6);
      shelf(out, w, s - 0.4, s + 0.4, 0.06, 0.36, y, y + 0.55, BOXC);
      quad(
        out,
        'plain',
        [
          at(w, s - 0.3, 0.37, y + 0.06),
          at(w, s + 0.12, 0.37, y + 0.06),
          at(w, s + 0.12, 0.37, y + 0.48),
          at(w, s - 0.3, 0.37, y + 0.48),
        ],
        [w.nx, 0, w.nz],
        GRILL,
        w.mid,
      );
    }
}
function canopies(out, w, doors) {
  for (let i = doors === 3 ? 0 : 3; i < (doors === 3 ? 1 : w.bays); i += 6)
    shelf(out, w, (i + 0.5) * w.bw - 1.2, (i + 0.5) * w.bw + 1.2, 0, 1.4, w.foot + 2.45, w.foot + 2.6, SLAB);
}
/* the roof over a lobby, and over a hotel's the word for it. Only today: what a hotel of today was before is not known */
const STEEL = col('#565b5f');
function porch(out, w) {
  const m = (w.way.bay + 0.5) * w.bw,
    half = Math.min(w.l / 2, w.bw * (0.5 + w.way.wide) + 0.25),
    s0 = Math.max(0, m - half),
    s1 = Math.min(w.l, m + half),
    y = w.foot + Math.min(w.fh - 0.45, 2.95),
    deep = w.use === HOTELS ? 2.4 : 1.6;
  shelf(out, w, s0, s1, 0, deep, y, y + 0.24, w.s === PUBLIC ? SLAB : STEEL);
  if (w.use !== HOTELS || YEAR <= 2000) return;
  const L = Math.min(5.2, s1 - s0),
    a = m - L / 2;
  sign(out, w, a, L, y + 0.24, deep - 0.08, HOTEL);
  shelf(out, w, a, a + L, deep - 0.18, deep - 0.09, y + 0.24, y + 0.24 + L / 8, GRILL);
}
const ROWS = Math.ceil(SIGNS.length / 2);
/* the board with word k: L metres long and an eighth of that high, d metres out from the wall */
function sign(out, w, a, L, y, d, k) {
  const u = (k % 2) / 2,
    v = 1 - (k >> 1) / ROWS,
    h = L / 8;
  quad(
    out,
    'signs',
    [at(w, a, d, y), at(w, a + L, d, y), at(w, a + L, d, y + h), at(w, a, d, y + h)],
    [w.nx, 0, w.nz],
    BOXC,
    w.mid,
    [u + 0.5, v - 1 / ROWS, u, v - 1 / ROWS, u, v, u + 0.5, v],
  );
}
/* mapped businesses where they are; on shopping streets the walls between them get everyday ones, seeded */
function signs(out, w, list, more) {
  const spots = list.map((q) => [q[1] / 10, q[2]]);
  if (more)
    for (let s = 3.4; s < w.l - 3; s += 6.4) {
      const r = roll(w.seed, (s * 3) | 0, 1, 0);
      if (r < 0.62 && spots.every((q) => Math.abs(q[0] - s) > 5.8))
        spots.push([s, 6 + ((w.seed + spots.length * 7) % 10)]);
    }
  for (const [s, k] of spots) {
    const L = Math.min(w.l - 0.4, 4.6),
      a = Math.max(0.2, Math.min(w.l - L - 0.2, s - L / 2)),
      y = w.foot + Math.min(w.fh * 0.83, 3),
      h = L / 8;
    sign(out, w, a, L, y, 0.2, k);
    shelf(out, w, a, a + L, 0, 0.19, y, y + h, GRILL);
    const r = roll(w.seed, (s * 5) | 0, 2, 1);
    if (r < 0.3) {
      const c = col(AWNING[(r * 16.6) | 0]);
      const A = [at(w, a, 0.2, y), at(w, a + L, 0.2, y), at(w, a + L, 1.4, y - 0.55), at(w, a, 1.4, y - 0.55)];
      quad(out, 'plain', A, [w.nx * 0.4, 1, w.nz * 0.4], c, w.mid);
      quad(out, 'plain', A, [-w.nx * 0.4, -1, -w.nz * 0.4], mix(c, 0.7), w.mid);
      quad(out, 'plain', [A[3], A[2], at(w, a + L, 1.4, y - 0.8), at(w, a, 1.4, y - 0.8)], [w.nx, 0, w.nz], c, w.mid);
    }
  }
}
const EAVES = col('#f1ede2'),
  WOODEN = col('#7a5a48'),
  LIFT = col('#a9a59b');
function roof(q, rings, near, out, fine, k) {
  const { top, mid, id, ox, oz } = k,
    flatC = col(FLAT[((id * 4001) % FLAT.length) | 0]);
  if (!q.r || q.r.k) flat(q, rings, near, out, flatC, k);
  if (q.r) {
    const p = q.r.p,
      list = q.s === HOUSE || q.s === MERCHANT ? HOUSETOP : METAL,
      raw = col(q.d || list[((id * 6007) % list.length) | 0]),
      tone = raw[0] > raw[2] * 1.3 ? [0.86, 1, 0.92] : [0.88, 1, 1.06], // the sheet's rust is warm; red paint fades to brown
      c = raw.map((v, i) => v * tone[i]),
      v = (i) => [ox + p[i * 3] / 10, top + p[i * 3 + 2] / 10, oz + p[i * 3 + 1] / 10],
      mat = near ? 'roof' : 'far';
    for (let i = 0; i < q.r.t.length; i += 3) tri(out, mat, v(q.r.t[i]), v(q.r.t[i + 1]), v(q.r.t[i + 2]), c, mid);
    if (q.r.g !== undefined) {
      // the triangle of wall under each end of the ridge
      const m = rings[0];
      for (const g of [q.r.g, q.r.g + 2]) {
        const a = m[g % 4],
          b = m[(g + 1) % 4],
          h = v(g === q.r.g ? 4 : 5)[1];
        tri(
          out,
          near ? 'plain' : 'far',
          [a[0], top, a[1]],
          [b[0], top, b[1]],
          [(a[0] + b[0]) / 2, h, (a[1] + b[1]) / 2],
          k.wc,
          mid,
          [b[1] - a[1], a[0] - b[0]],
        );
      }
    }
    if (!near) return;
    // the board and underside of the eaves
    const grand = q.s >= STALIN && q.s <= PLAIN,
      e = q.s === MERCHANT ? WOODEN : grand || q.s === HOUSE ? EAVES : SLAB,
      drop = grand ? 0.42 : 0.2;
    let o = 0;
    for (; o < (q.r.k || 0) * 4; o += 4) {
      // wings: a board round each, and one underside; what lies inside the house is hidden
      const m = [0, 1, 2, 3].map((i) => v(o + i)),
        low = m.map((a) => [a[0], top - drop, a[2]]);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4,
          a = m[(i + 3) % 4],
          l = Math.hypot(m[i][0] - a[0], m[i][2] - a[2]) || 1;
        quad(out, 'plain', [low[i], low[j], m[j], m[i]], [(m[i][0] - a[0]) / l, 0, (m[i][2] - a[2]) / l], e, mid);
      }
      quad(out, 'plain', low, [0, -1, 0], mix(e, 0.8), mid);
    }
    if (!q.r.k)
      for (const r of rings) {
        for (let i = 0; i < r.length; i++) {
          const j = (i + 1) % r.length;
          if (o + Math.max(i, j) >= p.length / 3) break;
          const A = v(o + i),
            B = v(o + j),
            l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1,
            s = o ? -1 : 1,
            N = [((B[2] - A[2]) / l) * s, 0, ((A[0] - B[0]) / l) * s];
          if (q.r.g === undefined || i % 2 !== q.r.g % 2) {
            quad(out, 'plain', [[A[0], top - drop, A[2]], [B[0], top - drop, B[2]], B, A], N, e, mid);
            quad(
              out,
              'plain',
              [
                [A[0], top - drop, A[2]],
                [B[0], top - drop, B[2]],
                [r[j][0], top - drop, r[j][1]],
                [r[i][0], top - drop, r[i][1]],
              ],
              [0, -1, 0],
              mix(e, 0.8),
              mid,
            );
          }
        }
        o += r.length;
        if (q.r.g !== undefined) break;
      }
    const at = chimney(q);
    if (at) block(fine, ox + at.x, top + at.y, oz + at.z, 0.6, 1.5, 0.6, q.s === HOUSE ? col('#a4705c') : SLAB, mid);
  }
}
/* height of a pitched roof above the walls, in the units of the data; undefined beside it */
function roofAt({ p, t }, x, z) {
  let top;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3,
      b = t[i + 1] * 3,
      c = t[i + 2] * 3,
      ux = p[b] - p[a],
      uz = p[b + 1] - p[a + 1],
      vx = p[c] - p[a],
      vz = p[c + 1] - p[a + 1],
      area = ux * vz - uz * vx;
    if (!area) continue;
    const u = ((x - p[a]) * vz - (z - p[a + 1]) * vx) / area,
      v = (ux * (z - p[a + 1]) - uz * (x - p[a])) / area;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const h = p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2]);
    if (top === undefined || h > top) top = h;
  }
  return top;
}
/* where a house has a chimney or a vent: the middle of its foot, 0.7 m inside the roof; y counts from the top of the walls.
   It stands on an edge of the roof triangles, the ridge if it can: the highest one where all of the foot is under the roof. */
export function chimney(q) {
  const { p, t, g, k } = q.r || {};
  if (!p || p.length < 15 || q.s > BRICK || k > 1) return null;
  const h = (i) => p[i * 3 + 2],
    edges = [];
  for (let i = 0; i < t.length; i++) {
    let a = t[i],
      b = t[i % 3 === 2 ? i - 2 : i + 1];
    if (h(a) > h(b) || (h(a) === h(b) && a > b)) [a, b] = [b, a]; // from the lower end to the higher
    const long = Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1]);
    if (h(b) > 0) edges.push([h(a) * 100 + h(b) * 10 + long / 100, a * 3, b * 3]); // height first, then length
  }
  edges.sort((a, b) => b[0] - a[0]);
  for (const [, a, b] of edges)
    for (const f of g === undefined ? [0.85, 0.5] : [0.7, 0.5]) {
      const [x, z, y] = [0, 1, 2].map((c) => p[a + c] + (p[b + c] - p[a + c]) * f),
        foot = y - 7;
      if ([-3, 3].every((u) => [-3, 3].every((w) => roofAt(q.r, x + u, z + w) > foot)))
        return { x: x / 10, y: foot / 10, z: z / 10 };
    }
  return null;
}
function flat(q, rings, near, out, flatC, { top, mid, n }) {
  const V = rings.map((r) => r.map((p) => new THREE.Vector2(p[0], p[1]))),
    P = rings.flat(),
    b = out.buf(near ? 'plain' : 'far'),
    o = b.k;
  for (const p of P) out.v(b, p[0], top, p[1], 0, 1, 0, p[0] / 4, p[1] / 4, flatC, mid);
  for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
    const w = (P[j][0] - P[i][0]) * (P[l][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[l][0] - P[i][0]);
    w < 0 ? b.i.push(o + i, o + j, o + l) : b.i.push(o + i, o + l, o + j);
  }
  // lift and stair heads on tall flat roofs
  if (n > 5 && !q.b && !q.r && rings.length === 1 && q.s !== GLASS) {
    let x = 0,
      z = 0;
    for (const p of rings[0]) ((x += p[0]), (z += p[1]));
    x /= rings[0].length;
    z /= rings[0].length;
    if (inside(rings[0], x, z)) block(out, x, top, z, 3.4, 2.4, 3.4, LIFT, mid, near ? 'plain' : 'far');
  }
}
function inside(r, x, z) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if (r[i][1] > z !== r[j][1] > z && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0])
      c = !c;
  return c;
}
function block(out, x, y, z, w, h, d, c, gy, mat = 'plain') {
  const p = (a, b, e) => [x + (a * w) / 2, y + b * h, z + (e * d) / 2];
  for (const [n, ...f] of [
    [[0, 0, 1], p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1)],
    [[0, 0, -1], p(-1, 0, -1), p(1, 0, -1), p(1, 1, -1), p(-1, 1, -1)],
    [[1, 0, 0], p(1, 0, -1), p(1, 0, 1), p(1, 1, 1), p(1, 1, -1)],
    [[-1, 0, 0], p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1)],
    [[0, 1, 0], p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1)],
  ])
    quad(out, mat, f, n, c, gy);
}
/* the four squares of a chunk whose details come and go with distance */
export const squareOf = (q) => (q.p[0] > map.chunk * 5 ? 1 : 0) + (q.p[1] > map.chunk * 5 ? 2 : 0);
