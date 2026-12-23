/* Almaty Lines - where the sun stands, the seasons on the mountains, city light at night, rain and snow. */
import * as THREE from 'three';
import { H, map } from './map.js';
import { YEAR } from './era.js';
import { hash } from './chunks.js';
import { HILL, HILL_GLSL } from './range.js';

/* ---------- sun and season ---------- */
const LAT = (43.256 * Math.PI) / 180,
  LON = 76.943,
  ZONE = 5; // Almaty time is UTC+5
const asked = +new URLSearchParams(location.search).get('month');
/* the month outside: ?month=4, else September, the time of the dry leaves on the pavement */
export const MONTH = asked >= 1 && asked <= 12 ? Math.floor(asked) : 9;
export const WINTER = MONTH === 12 || MONTH < 3;
export const LEAFLESS = MONTH > 10 || MONTH < 4;
/* lower edge of lasting snow seen from the city, metres, January first (estimated: docs/research/light-weather.md) */
const SNOWLINE = [900, 900, 1500, 2300, 3000, 3500, 3800, 3800, 3700, 3000, 1500, 900];
export const snowline = SNOWLINE[MONTH - 1];

/* sun at a clock hour in the middle of a month: el above the horizon, az from south, east positive (radians) */
export function sunAt(month, hour) {
  const n = 15 + (month - 1) * 30.4,
    b = ((n - 81) * 2 * Math.PI) / 364,
    late = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), // minutes the sun is ahead of the clock
    dec = 0.4093 * Math.sin(((284 + n) * 2 * Math.PI) / 365),
    a = ((hour - ZONE + LON / 15 + late / 60 - 12) * Math.PI) / 12,
    el = Math.asin(Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(a));
  return { el, az: -Math.atan2(Math.sin(a), Math.cos(a) * Math.sin(LAT) - Math.tan(dec) * Math.cos(LAT)) };
}
/* the last hour with the sun `el` above the horizon */
const evening = (month, el) => {
  let h = 21;
  while (h > 12 && sunAt(month, h).el < el) h -= 0.02;
  return h;
};
/* gives the game's times of day (morning, afternoon, golden hour, night) their sun, for this month and for winter */
export function placeSun(TOD) {
  const w = WINTER ? MONTH : 1;
  for (const [m, el, az] of [
    [MONTH, 'el', 'az'],
    [w, 'elW', 'azW'],
  ])
    [sunAt(m, m > 3 && m < 10 ? 8.5 : 9.5), sunAt(m, 14), sunAt(m, evening(m, 0.17))].forEach((s, i) => {
      TOD[i][el] = Math.max(s.el, 0.16);
      TOD[i][az] = s.az;
    });
  // by night the light is the moon's, high in the south
  TOD[3].elW = TOD[3].el;
  TOD[3].azW = TOD[3].az;
}

/* ---------- shared by every material that shows light at night ---------- */
export const NIGHT = { value: 0 };

/* The simple far city: lit windows at night and snow on the roofs, drawn in the shader. */
/* own: the street light, for houses past the edge of the map. Their walls carry their own window grid (wu: window along the wall, storey), so the same windows are glass by day */
export function farCity(m, uSnow, own) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = NIGHT;
    s.uniforms.uSnow = uSnow;
    if (own) s.uniforms.uGlow = own;
    Object.assign(s.uniforms, HILL);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 fP;varying vec3 fN;' + (own ? 'attribute vec2 wu;varying vec2 vU;' : ''),
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfP=position;fN=normal;' + (own ? 'vU=wu;' : ''));
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 fP;varying vec3 fN;uniform float uNight,uSnow;\n' +
          (own ? 'varying vec2 vU;uniform vec3 uGlow;\n' : '') +
          'float fh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}\n' +
          HILL_GLSL,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  // lawns of the map turn into the dry grass and woods of the hill
${
  own
    ? `if(abs(fN.y)<.5&&vU.y>0.){vec2 i=floor(vU),f=abs(vU-i-.5);float a=clamp(1.3-max(fwidth(vU.x),fwidth(vU.y)),0.,1.);
  bool door=vU.y<1.&&fh(i+floor(fP.xz*.02))>.86;if(door)f.y=vU.y<.72?0.:1.;
  float frame=step(f.x,.27)*step(f.y,.31),pane=step(f.x,.22)*step(f.y,.26);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.6,.55),frame*a);
  diffuseColor.rgb=mix(diffuseColor.rgb,door?vec3(.09,.055,.035):vec3(.045,.06,.075),mix(.24,pane,a));}`
    : ''
}
  if(fN.y>.5&&vColor.g>vColor.r*1.15)diffuseColor.rgb=mix(lawn(diffuseColor.rgb),hillTone(fP.xz,1.),hillAt(fP));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.63,.57),uDead*step(.5,fN.y)*smoothstep(.3,.36,vColor.r)); // yards, as in city.js
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.84),smoothstep(.5,.8,fN.y)*uSnow*.85);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `${own ? 'totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(.42-.25*uSnow*step(.5,fN.y));' : ''}
  if(uNight>.02&&abs(fN.y)<.5${own ? '&&vU.y>0.' : ''}){vec2 p=${own ? 'vU' : 'vec2(fP.x*fN.z-fP.z*fN.x,fP.y)/vec2(3.4,3.1)'},i=floor(p),f=abs(p-i-.5);
  float a=clamp(1.4-max(fwidth(p.x),fwidth(p.y)),0.,1.),r=fh(i${own ? '+floor(fP.xz*.02)' : ''}),on=step(.7,r)*step(f.x,.24)*step(f.y,.26);
  totalEmissiveRadiance+=mix(vec3(1.,.62,.27),vec3(.85,.9,1.),step(.93,r))*uNight*mix(.05,on*.95,a);}`,
      );
  };
  m.customProgramCacheKey = () => 'farcity' + !!own;
  return m;
}

/* ---------- street lamps seen as points of light: the whole city in one draw ---------- */
const LED = [1, 0.93, 0.8],
  WARM = [1, 0.8, 0.55],
  SODIUM = [1, 0.58, 0.22];
/* One street, one kind of lamp. Most are new and white, some of a warmer white, and part of the streets are still orange
   (shares estimated); before the 2010s all of them were. */
export const lampColor = (seed) => {
  const r = hash('street' + seed);
  return YEAR < 2012 || r < 0.3 ? SODIUM : r < 0.55 ? WARM : LED;
};
export const LAMPS = { reach: { value: 900 }, px: { value: 1 }, uNight: NIGHT };
/* props: Map of chunk -> { lamps: [[x, z, yaw, street, width]] }; beyond: Float32Array of x, z, height past the edge of the map */
export function lampPoints(props, beyond) {
  const p = [],
    c = [];
  const put = (seed, k) => c.push(...lampColor(seed).map((v) => v * k));
  for (const b of props.values())
    for (const l of b.lamps) {
      if (l[7]) continue;
      p.push(l[0] + Math.sin(l[2]) * 1.8, H(l[0], l[1]) + 8.9, l[1] + Math.cos(l[2]) * 1.8);
      put(l[5], l[6] > 17 ? 3.6 : l[6] > 12 ? 2 : 0.75); // the wide avenues are the bright lines
    }
  for (let i = 0; i < beyond.length; i += 3) {
    p.push(beyond[i], beyond[i + 2] + 8, beyond[i + 1]);
    // the streets out there lie 380 m apart one way and 420 m the other; every fourth or so is an avenue
    const a = (beyond[i] + 13000) / 380,
      b = (beyond[i + 1] + 13000) / 420,
      s = Math.abs(a - Math.round(a)) < Math.abs(b - Math.round(b)) ? 'a' + Math.round(a) : 'b' + Math.round(b);
    put(s, hash('avenue' + s) < 0.24 ? 2 : 0.4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: LAMPS,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 color;uniform float reach,px,uNight;varying vec3 c;
  void main(){vec3 r=position-cameraPosition;float d=length(r),k=d<2600.?1.:(2600.+2300.*(1.-exp((2600.-d)/16000.)))/d;
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+r*k,1.);float s=px*2200./d;gl_PointSize=clamp(s,2.2*px,60.*px);
  c=color*uNight*mix(1.,.45+.55*fract(sin(dot(position.xz,vec2(12.98,78.23)))*43758.5),smoothstep(300.,1500.,d))*(1.-smoothstep(reach*.75,reach,d))*mix(.75,1.,smoothstep(1.,8.,s/px))*exp(-d*.0003);if(c.r<.004)gl_Position.z=2.*gl_Position.w;}`,
      fragmentShader: `varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(0.,1.-d);gl_FragColor=vec4(c*(a*a*a*.8+smoothstep(.3,.12,d)),1.);
  #include <colorspace_fragment>
  }`,
    }),
  );
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.visible = false;
  m.name = 'lamps';
  return m;
}

/* ---------- the television tower: floodlit, with slowly changing colours (verified; the exact show is not known) ---------- */
const SHOW = ['#3aa0ff', '#38d0c0', '#ffb23a', '#ff5a78', '#8a62ff'].map((c) => new THREE.Color(c)),
  WHITE = new THREE.Color('#ffe9c4');
let tower = null;
export function lightTower(group, plain, make) {
  tower = make();
  group.traverse((m) => m.material === plain && (m.material = tower));
}
export function towerLight(time) {
  if (!tower) return;
  const t = (time / 14) % SHOW.length,
    i = Math.floor(t),
    f = Math.min(1, (t - i) * 4);
  if (YEAR < 2010) tower.emissive.copy(WHITE);
  else tower.emissive.copy(SHOW[(i + SHOW.length - 1) % SHOW.length]).lerp(SHOW[i], f);
  tower.emissiveIntensity = NIGHT.value * 0.32;
}

/* ---------- rain and snow: a box of drops that hangs in the world around the camera, moved in the shader ---------- */
export function weather(count) {
  let q = 7;
  const r = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296,
    make = (lines) => {
      const p = [],
        e = [];
      for (let i = 0; i < count; i++) {
        const a = [r(), r(), r()];
        p.push(...a);
        e.push(0);
        if (lines) {
          p.push(...a);
          e.push(1);
        }
      }
      const g = new THREE.BufferGeometry(),
        U = {
          t: { value: 0 },
          k: { value: 0 },
          clear: { value: 0 },
          light: { value: new THREE.Color() },
          px: LAMPS.px,
        };
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1));
      const m = new THREE.ShaderMaterial({
          uniforms: U,
          transparent: true,
          depthWrite: false,
          vertexShader: `attribute float e;uniform float t,clear,px;varying float a;const vec3 B=vec3(26.,16.,26.);
  void main(){vec3 s=position*B;float v=fract(position.x*37.+position.z*91.);
  s+=${lines ? 'vec3(t*.5,-t*(8.+v*2.),0.)' : 'vec3(sin(t*.8+v*40.)*.5+t*.2,-t*(1.1+v*.7),cos(t*.7+v*70.)*.5)'};
  s=mod(s-cameraPosition,B)-B*.5;float d=length(s);${lines ? 's.y+=e*.42;s.x-=e*.025;' : ''}
  a=smoothstep(13.,8.,d)*smoothstep(clear,clear+1.2,d)*(1.-e*.8);
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+s,1.);${lines ? '' : 'gl_PointSize=clamp(px*42./d,1.5*px,16.*px);'}}`,
          fragmentShader: `uniform float k;uniform vec3 light;varying float a;
  void main(){float f=a*k;${lines ? 'f*=.5;' : 'f*=smoothstep(1.,.3,length(gl_PointCoord-.5)*2.);'}gl_FragColor=vec4(light,f);
  #include <colorspace_fragment>
  }`,
        }),
        o = lines ? new THREE.LineSegments(g, m) : new THREE.Points(g, m);
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      o.visible = false;
      o.renderOrder = 5;
      return o;
    };
  return { rain: make(true), snow: make(false) };
}
