/* Almaty Lines - the Almaty television tower on Kok-Tobe, 371.5 m, seen from the whole city.
   Heights and widths follow the table in docs/sights/koktobe.md (OpenStreetMap parts and photos of 2019 to 2024).
   Estimated: day colours, the foot below 44 m (no photo shows it), how the picture on the shaft moves. */
import * as THREE from 'three';
import { Batch, dress } from './city.js';
import { H as ground } from './map.js';
import { hazy } from './range.js';
import { LAMPS, NIGHT } from './light.js';
import { YEAR } from './era.js';

export const TV = [2695, 3003.5]; // OpenStreetMap
export const CLOCK = { value: 0 }; // seconds, for everything up here that moves by itself in a shader

/* a straight bar with `seg` sides from a to b */
export function tube(B, mat, a, b, r0, r1, color, seg = 5) {
  const d = b.map((v, i) => v - a[i]),
    l = Math.hypot(...d) || 1,
    n = d.map((v) => v / l),
    f = Math.hypot(n[0], n[2]),
    u = f > 0.02 ? [-n[2] / f, 0, n[0] / f] : [1, 0, 0],
    v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
    at = (o, r, i) => {
      const t = (i / seg) * Math.PI * 2,
        c = Math.cos(t) * r,
        s = Math.sin(t) * r;
      return o.map((q, k) => q + u[k] * c + v[k] * s);
    };
  for (let i = 0; i < seg; i++) {
    const t = ((i + 0.5) / seg) * Math.PI * 2,
      h = u.map((q, k) => q * Math.cos(t) + v[k] * Math.sin(t));
    B.quad(mat, at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i), h, color);
  }
}

/* adds light of its own at night: `glsl` sets vec3 e from vL (place in the mesh), uNight and uT */
export function glowing(m, key, glsl, vertex = '') {
  const f = m.onBeforeCompile,
    k = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    Object.assign(s.uniforms, { uNight: NIGHT, uT: CLOCK });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;' + vertex);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;uniform float uNight,uT;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\n{vec3 e=vec3(0.);${glsl}totalEmissiveRadiance+=e*uNight;}`,
      );
  };
  m.customProgramCacheKey = () => k() + key;
  return m;
}

/* lights seen as points from any distance, only at night, one draw: [x, y, z, size in metres, r, g, b] */
export function sparks(list) {
  const g = new THREE.BufferGeometry(),
    flat = (a, b) =>
      new THREE.Float32BufferAttribute(
        list.flatMap((q) => q.slice(a, b)),
        b - a,
      );
  g.setAttribute('position', flat(0, 3));
  g.setAttribute('size', flat(3, 4));
  g.setAttribute('color', flat(4, 7));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { uNight: NIGHT, px: LAMPS.px },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 color;attribute float size;uniform float uNight,px;varying vec3 c;
  void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=length(v.xyz);gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(px*size*700./d,2.6*px,46.*px);c=color*uNight*exp(-d*.00012);if(uNight<.02)gl_Position.z=2.*gl_Position.w;}`,
      fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(0.,1.-d);gl_FragColor=vec4(c*(a*a*.8+smoothstep(.45,.15,d)),1.);
  #include <colorspace_fragment>
  }`,
    }),
  );
  m.matrixAutoUpdate = true;
  return m;
}

/* Since 2024 (photo): a moving picture in orange and cream on the lower shaft, red-orange light above, dark pods.
   Before the new lighting: a dark shaft with rows of red lamps. */
const SHOW = `float y=vL.y,a=atan(vL.x,vL.z);
 vec3 red=vec3(1.,.1,.025),amber=vec3(1.,.33,.07),cream=vec3(1.,.72,.42);
 if(y>46.&&y<160.){vec2 p=vec2(a*.6366,y*.085-uT*.09);p.x+=.5*mod(floor(p.y),2.);vec2 i=floor(p),q=fract(p)-.5;
  float h=fract(sin(dot(vec2(mod(i.x,4.),i.y),vec2(12.98,78.23)))*43758.5),r=length(q*vec2(1.,.92));
  e=mix(red*.55,mix(amber,cream,step(.45,h))*(.62+.3*q.y),smoothstep(.5,.44,r));}
 else if(y>=160.&&y<173.4)e=red*.6;
 else if(y>=173.4&&y<181.2)e=amber*.3*step(.3,vColor.r);
 else if(y>=181.2&&y<240.9)e=mix(red*.55,amber*1.05,exp(-abs(y-187.)*.09)+.55*exp(-max(0.,y-216.)*.16)*step(216.,y));
 else if(y>=253.7)e=mix(red*.6,amber*1.15,exp(-max(0.,y-254.)*.05)+.8*exp(-max(0.,y-288.)*.1)*step(288.,y))*(1.-.6*smoothstep(330.,365.,y));`;
/* sixteen sides of ribbed metal; the ribs fade before they get finer than a pixel */
const RIBS = `if(vL.y<240.&&vColor.r<.45&&vColor.r>.15){float k=atan(vL.x,vL.z)*10.186,w=fwidth(k);
 diffuseColor.rgb*=1.-.3*smoothstep(.32,.45,abs(fract(k)-.5))*smoothstep(.6,.2,w)*step(w,2.);}`;
/* from far away the mast would be thinner than a pixel and flicker: it keeps about one pixel, at most 1.6 m to each side */
const MAST = `if(position.y>253.7){vec3 wp=(modelMatrix*vec4(position,1.)).xyz;float r=length(position.xz),
 k=min(1.6,distance(wp,cameraPosition)*.00062);if(r>.01)transformed.xz*=max(1.,k/r);}`;

export function buildTower() {
  const B = new Batch(false),
    T = new THREE.Group(),
    lamps = [],
    GREY = '#8c9195',
    LIGHT = '#b9bcbc',
    DARK = '#30363c',
    GALLERY = '#5c6266',
    // one band with sharp edges: radius and height below, radius and height above
    band = (r0, y0, r1, y1, c, seg = 28) =>
      B.lathe(
        'tower',
        0,
        0,
        [
          [r0, y0],
          [r1, y1],
        ],
        seg,
        c,
      ),
    ring = (r, y, out, h, c = GALLERY, seg = 20) => {
      band(r, y - 0.4, out, y, c, seg);
      band(out, y, out, y + h, c, seg);
      band(out, y + h, r, y + h, c, seg);
    },
    red = (r, y, n, size = 2.6) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI * 2;
        lamps.push([Math.sin(a) * r, y, Math.cos(a) * r, size, 1, 0.06, 0.03]);
      }
    };
  /* shaft: the collar round the foot, then a tube of sixteen sides, only slightly tapering */
  band(9.9, -8, 9.7, 38.8, GREY, 16);
  band(9.7, 38.8, 8.7, 39.4, LIGHT, 16);
  band(8.7, 39.4, 8.5, 43.8, GREY, 16);
  band(8.5, 43.8, 7.4, 44.4, LIGHT, 16);
  band(7.4, 44.4, 6.7, 172, GREY, 16);
  for (const [y, r] of [
    [84, 7.2],
    [126, 7],
    [161, 6.8],
  ])
    ring(r - 0.1, y, r + (y > 100 ? 1.7 : 0.8), 1.1);
  /* lower pod: two light rims with dark window bands, 27 m across */
  band(6.7, 171.4, 11.6, 173.6, '#7d8286');
  band(12.6, 173.6, 13, 175.3, LIGHT);
  band(11.6, 173.6, 12.6, 173.6, LIGHT);
  band(12.3, 175.3, 12.3, 177, DARK);
  band(12.3, 177, 13.5, 177, LIGHT);
  band(13.5, 177, 13.5, 178.7, LIGHT);
  band(13.5, 178.7, 12.7, 178.8, LIGHT);
  band(12.7, 178.8, 12.7, 181, DARK);
  band(12.9, 181, 5.4, 181.3, GALLERY);
  /* upper shaft with its ring platforms and the lattice of aerials outside it */
  band(5.9, 181, 5.2, 240, GREY, 16);
  for (const y of [198, 215, 232]) ring(5.3, y, y === 198 ? 6.6 : 8.3, 1, GALLERY, 16);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3,
      at = (r, y, s) => [Math.sin(a) * r + Math.cos(a) * s, y, Math.cos(a) * r - Math.sin(a) * s];
    for (const [y0, y1] of [
      [184, 213],
      [217, 230],
    ]) {
      for (const [r, s] of [
        [6.9, 0],
        [7.9, -0.9],
        [7.9, 0.9],
      ])
        tube(B, 'tower', at(r, y0, s), at(r, y1, s), 0.12, 0.12, GALLERY, 3);
      for (let y = y0, i = 0; y < y1 - 1; y += 3.2, i++)
        tube(
          B,
          'tower',
          at(7.9, y, i % 2 ? 0.9 : -0.9),
          at(7.9, Math.min(y1, y + 3.2), i % 2 ? -0.9 : 0.9),
          0.09,
          0.09,
          GALLERY,
          3,
        );
    }
  }
  /* upper pod: a taller drum, 21 m across */
  band(5.2, 238.4, 8.8, 241, '#7d8286');
  band(8.8, 241, 10.1, 241, LIGHT);
  band(10.1, 241, 10.2, 242.4, LIGHT);
  band(9.8, 242.4, 9.9, 245, DARK);
  band(9.9, 245, 10.4, 245, LIGHT);
  band(10.4, 245, 10.5, 248.2, LIGHT);
  band(10, 248.2, 10.1, 250.2, DARK);
  band(10.1, 250.2, 10.6, 250.2, LIGHT);
  band(10.6, 250.2, 10.7, 252.4, LIGHT);
  band(10.7, 252.4, 1.5, 252.7, GALLERY);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2,
      x = Math.sin(a) * 10.3,
      z = Math.cos(a) * 10.3;
    B.box('tower', x, 252.4, z, 0.16, i % 5 === 2 ? 5 : 1.3, 0.16, GALLERY);
    if (i % 4 === 1) B.box('tower', x * 0.88, 252.6, z * 0.88, 1.2, 1.3, 1.2, '#c9cccb');
  }
  B.lathe(
    'tower',
    0,
    0,
    [
      [10.35, 253.5],
      [10.35, 253.64],
    ],
    20,
    GALLERY,
  );
  /* mast: the orange-red foot, then pale steel, three ring platforms and the lamp */
  band(2.1, 252.6, 1.9, 287, '#b9765f', 8);
  band(1.6, 287, 1.4, 317, '#b3a39c', 8);
  band(1.15, 317, 1, 349, '#a5a6a6', 8);
  band(0.65, 349, 0.45, 370.6, '#a5a6a6', 6);
  for (const [y, r] of [
    [287, 3],
    [317, 2.6],
    [349, 2],
  ])
    ring(0.6, y, r, 1.3, GALLERY, 10);
  ring(0.3, 369.6, 1.5, 1.2, '#b5523c', 8);
  /* red lamps, as in the photo of 2023: at every platform and up the mast */
  red(10.2, 40, 6);
  red(8.9, 84.8, 4);
  red(9, 127, 5);
  red(8.8, 162, 5);
  red(13.2, 181.8, 10);
  red(8.5, 199, 4);
  red(8.6, 216, 6);
  red(8.6, 233, 5);
  red(10.8, 254, 10);
  for (const y of [270, 288.8, 303, 318.8, 334, 350.6]) red(2.4, y, 3, 3);
  lamps.push([0, 371.6, 0, 5, 1, 0.06, 0.03]);

  const m = hazy(dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'plain', 0));
  glowing(m, 'tv' + (YEAR >= 2024), YEAR >= 2024 ? SHOW : '', MAST);
  const f = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + RIBS);
  };
  B.build({ tower: m }, T, { shadow: false });
  T.add(sparks(lamps));
  T.position.set(TV[0], ground(...TV), TV[1]);
  return T;
}
