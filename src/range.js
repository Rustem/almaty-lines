/* Almaty Lines - the land around the city, out to the crest of the Zailiysky Alatau, and the air in between.
   One mesh from open elevation data (tools/osm/skyline.py) at true scale and position. The far part is pulled in along
   the line of sight, so every ridge keeps its direction, height and order from wherever you stand, Kok-Tobe included. */
import * as THREE from 'three';

let data = null;
export async function loadRange() {
  const get = async (n) => {
    const r = await fetch('data/' + n);
    if (!r.ok) throw new Error(`The mountains did not load (${r.status})`);
    return r;
  };
  const [bin, info] = await Promise.all([
    get('range.bin').then((r) => r.arrayBuffer()),
    get('range.json').then((r) => r.json()),
  ]);
  const pic = (n) => {
    const t = new THREE.TextureLoader().load('data/' + n, undefined, undefined, () => console.warn(n, 'did not load'));
    t.flipY = false;
    t.anisotropy = 4;
    return t;
  };
  data = { bin, info, map: pic('range.webp'), town: pic('range-city.webp') };
  data.town.colorSpace = THREE.SRGBColorSpace;
}

/* ---------- the air: thickest near the ground, so the crest can float above a pale band ---------- */
/* ---------- the seasons in the hills, and where the hills begin ---------- */
/* woods and dry grass by month, January first, linear colours. ESTIMATED: brown in March and dark dull green in late
   summer are from the photographs in reference/light-weather/, the rest lies between them. */
const BARE = [0.085, 0.068, 0.052],
  STRAW = [0.17, 0.135, 0.085],
  HILLS = [
    [BARE, STRAW],
    [BARE, STRAW],
    [BARE, STRAW],
    [
      [0.06, 0.075, 0.032],
      [0.12, 0.13, 0.05],
    ],
    [
      [0.045, 0.075, 0.026],
      [0.09, 0.135, 0.042],
    ],
    [
      [0.04, 0.068, 0.025],
      [0.1, 0.135, 0.045],
    ],
    [
      [0.04, 0.064, 0.025],
      [0.14, 0.14, 0.055],
    ],
    [
      [0.042, 0.06, 0.025],
      [0.17, 0.15, 0.065],
    ],
    [
      [0.048, 0.06, 0.026],
      [0.185, 0.155, 0.07],
    ],
    [
      [0.1, 0.072, 0.03],
      [0.185, 0.15, 0.075],
    ],
    [[0.09, 0.07, 0.048], STRAW],
    [BARE, STRAW],
  ];
export const HILL = {
  uWood: { value: new THREE.Vector3() },
  uDry: { value: new THREE.Vector3() },
  uDead: { value: 0 }, // 1: lawns lie brown, November to March
};
export const season = (month) => {
  HILL.uWood.value.fromArray(HILLS[month - 1][0]);
  HILL.uDry.value.fromArray(HILLS[month - 1][1]);
};
/* 0 on the even slope the city lies on, 1 on Kok-Tobe and the foothills. The same rule in the game and in the shaders,
   so that a hill keeps one colour across the edge of the map. */
export const hill = (x, z, y) => {
  const t = Math.min(1, Math.max(0, (y - 26 - 0.035 * z - 0.012 * (x - 1280)) / 30));
  return t * t * (3 - 2 * t);
};
export const HILL_GLSL = `uniform vec3 uWood,uDry;uniform float uDead;
  vec3 lawn(vec3 c){return mix(c,dot(c,vec3(.3,.6,.1))*vec3(.92,.76,.53),uDead);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float hillAt(vec3 p){return smoothstep(26.,56.,p.y-.035*p.z-.012*(p.x-1280.));}
  vec3 hillTone(vec2 p,float fine){float g=vn(p*.0045)*.6+vn(p*.021)*.4;
    return mix(uWood*(1.+(vn(p*.13)-.5)*.9*fine),uDry,smoothstep(.56,.74,g));}`;

/* three.js copies the uniforms of its own materials; these have to stay the same object in every copy, see airFog() */
const live = (v) => ((v.clone = () => v), { value: v });
export const AIR = {
  aHor: live(new THREE.Color()), // colour of the horizon, the same as the street fog
  aBlue: live(new THREE.Color()), // what clear distance fades to
  aAir: live(new THREE.Vector4(1.2e-4, 300, 130, 820)), // thickness per metre, height it thins out over, fog near, fog far
  aStreet: live(new THREE.Vector2(1, 0)), // x is 1 down in the streets, where the fog closes the view, and 0 high up
};
const THIN = `uniform vec3 aHor,aBlue;uniform vec4 aAir;uniform vec2 aStreet;
  float airOf(vec3 r){float d=length(r),a=max(cameraPosition.y,-60.)+60.,e0=exp(-a/aAir.y),dy=r.y,
    m=abs(dy)<4.?e0:aAir.y*(e0-exp(-max(a+dy,0.)/aAir.y))/dy;return 1.-exp(-d*(aAir.x*m+7e-6));}
  vec3 airColor(vec3 r){return mix(aHor,aBlue,smoothstep(.015,.12,r.y/length(r)));}`;
export const AIR_GLSL =
  THIN +
  `
  uniform vec4 box;
  // down in the streets the fog closes the view; past the edge of the map it stays thinner (not when seen from above: that drew the edge), and it always thins upward
  float veil(vec3 r){vec2 b=abs((r.xz+cameraPosition.xz-box.xy)/box.zw-.5)-.5;float d=length(r),
    past=smoothstep(0.,220.,max(b.x*box.z,b.y*box.w));
    return max(airOf(r),aStreet.x*smoothstep(aAir.z,aAir.w,d)*mix(1.,.3,past*smoothstep(.8,1.,aStreet.x))*(1.-smoothstep(-.005,.085,r.y/d)));}`;
/* Gives every ordinary material the same air as the land, by distance alone, so that the streamed city, the mapped city
   behind it and the plain beyond fade together without an edge. Worked out per corner, which costs less than per pixel. */
export function airFog() {
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec4 vAir;\n' + THIN + '\n#endif';
  C.fog_vertex = `#ifdef USE_FOG
  {vec3 r=mvPosition.xyz*mat3(viewMatrix);
  vAir=vec4(mix(airColor(r),aHor,aStreet.x),max(airOf(r),aStreet.x*smoothstep(aAir.z,aAir.w,length(r))*(1.-smoothstep(-.005,.085,r.y/length(r)))));}
  #endif`;
  C.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec4 vAir;\n#endif';
  // three.js fogs after tone mapping, which turned the pale haze a bright blue on buildings only; do it before, like the land
  C.fog_fragment = '';
  C.tonemapping_fragment =
    '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vAir.rgb,vAir.a);\n#endif\n' + C.tonemapping_fragment;
  for (const s of Object.values(THREE.ShaderLib)) if (s.uniforms.fogColor) Object.assign(s.uniforms, AIR);
}
/* for materials that must not vanish in the street fog: the gondola, the hilltop park, the television tower */
export function hazy(m, land) {
  m.fog = false;
  const f = m.onBeforeCompile,
    k = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    Object.assign(s.uniforms, AIR, { box: LAND.box });
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + AIR_GLSL)
      .replace(
        '#include <tonemapping_fragment>',
        `{vec3 r=-vViewPosition*mat3(viewMatrix);gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(r),${land ? 'veil' : 'airOf'}(r));}\n#include <tonemapping_fragment>`,
      );
  };
  m.customProgramCacheKey = () => k() + 'hz' + !!land;
  return m;
}

export const LAND = {
  ...AIR,
  ...HILL,
  sunD: { value: new THREE.Vector3(0, 1, 0) },
  sunC: { value: new THREE.Color() }, // colour times strength, as the lamps of the scene have it
  up: { value: new THREE.Color() }, // sky light from above
  down: { value: new THREE.Color() }, // and thrown back from the ground
  snowline: { value: 3700 }, // metres above the sea where lasting snow begins
  snow: { value: 0 }, // 1: snow lies in the city too
  reach: { value: 820 }, // how far the streamed city is drawn; under it this land steps down out of sight
  glow: { value: new THREE.Color(0) }, // street light on the first houses past the edge of the map
  built: { value: 1e9 }, // how far it has really been built so far; where it is missing this land stays, or the sky shows through
  relief: { value: null },
  town: { value: null }, // the mapped city from above
  box: { value: new THREE.Vector4() },
  plane: { value: new THREE.Vector4() },
  sea: { value: 813 },
};
export function buildRange() {
  const [nv, ni, nl] = new Uint32Array(data.bin, 0, 3),
    { info } = data,
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
  g.setAttribute('inside', new THREE.BufferAttribute(new Float32Array(nv), 1));
  const v = new Float32Array(data.bin, 12, nv * 4);
  for (let i = 0; i < nv; i++) {
    g.attributes.position.setXYZ(i, v[i * 4], v[i * 4 + 2], v[i * 4 + 1]);
    g.attributes.inside.setX(i, v[i * 4 + 3]);
  }
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(data.bin, 12 + nv * 16 + nl * 12, ni), 1));
  LAND.relief.value = data.map;
  LAND.town.value = data.town;
  LAND.box.value.set(...info.box);
  LAND.plane.value.set(info.r0, info.w, info.top, 0);
  LAND.sea.value = info.sea;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: LAND,
      vertexShader: `attribute float inside;uniform float reach,built;varying vec3 w,r;
  void main(){float R=min(reach,built);w=position;r=position-cameraPosition;float d=length(r.xz);
  r.y-=d*d*6.83e-8+inside*40.*(1.-smoothstep(R*.85,R*1.3,d)); // the earth curves away; the streamed city stands here
  d=length(r);float k=d<2600.?1.:(2600.+2300.*(1.-exp((2600.-d)/16000.)))/d;
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+r*k,1.);}`,
      fragmentShader: `varying vec3 w,r;uniform vec3 sunD,sunC,up,down,glow;uniform float snowline,snow,sea,reach,built;uniform vec4 plane;uniform sampler2D relief,town;
  ${AIR_GLSL}
  ${HILL_GLSL}
  void main(){
  float R=length(w.xz),l=log(1.+R/plane.x)/max(R,1.);vec2 q=w.xz*l;
  vec4 t=texture2D(relief,vec2((q.x+plane.y)/(2.*plane.y),(q.y-plane.z)/(plane.y-plane.z)));
  vec2 s=(t.rg*255.-128.)/127.;vec3 N=normalize(vec3(s.x,sqrt(max(1.-dot(s,s),.05)),s.y));
  float hollow=(t.b*255.-128.)/110.,d=length(r),
    k=vn(w.xz*.0021)*.55+vn(w.xz*.0083)*.45,fine=mix(.5,vn(w.xz*.047),exp(-d*.00018)),h=w.y+sea+(k-.5)*260.;
  // just inside the edge of the map this mesh has not sunk far enough yet and would cover the streets
  vec2 e_=abs((w.xz-box.xy)/box.zw-.5)*box.zw-box.zw*.5;float in0=max(e_.x,e_.y);if(in0<-.5&&length(r.xz)<min(reach,built)*.8)discard;
  // town and gardens, dry foothills, spruce on the shaded slopes, meadows, rock
  vec2 b=(w.xz-box.xy)/box.zw,g=abs(b-.5);float past=max(max(g.x*box.z-box.z*.5,g.y*box.w-box.w*.5),0.);
  vec3 real=texture2D(town,clamp(b,.002,.998),past>0.?4.:0.).rgb;real=mix(real,lawn(real),smoothstep(-.005,.02,real.g-real.r));
  // a town of bare trees is dark from above: twigs over yards and streets (estimated, after the photograph of March 2023)
  vec3 twigs=mix(vec3(1.),vec3(.62,.56,.5)*(.72+.56*vn(w.xz*.03)),uDead);real*=twigs;
  float blocks=mix(.5,h2(floor(w.xz/vec2(34.,27.))),exp(-d*.0003)),green=vn(w.xz*.004);
  // yards and streets the colour of the mapped ground, gardens between them
  vec2 lot=abs(fract((w.xz+vec2(10.,25.))/vec2(180.,150.))-.5);float lane=max(smoothstep(.46,.48,lot.x),smoothstep(.455,.475,lot.y));
  vec3 yard=vec3(.39,.367,.30),c=mix(yard,mix(uWood*1.5,uDry,.35),smoothstep(.38,.62,blocks*.35+green*.3+vn(w.xz*.03)*.35)*.85)*(.85+.3*blocks);c*=twigs;
  c=mix(c,vec3(.17,.175,.185),lane*exp(-d*.0003)*.8);
  c=mix(real,c,smoothstep(0.,160.,past));
  // close by: the plots of outskirts.js, a garden round every house and a trodden strip along the fence
  vec2 T=mod(w.xz-box.xy,640.)/vec2(36.,30.),in_=abs(fract(T)-.5);float near=exp(-d*.0016),own=h2(floor(T)+floor((w.xz-box.xy)/640.)*18.);
  vec3 bed=mix(lawn(vec3(.105,.15,.05)),uDry,own*.55)*(.75+.5*vn(w.xz*.35));
  c=mix(c,mix(yard*.8,bed,smoothstep(.49,.45,max(in_.x,in_.y))*smoothstep(.2,.42,own+vn(w.xz*.11)*.5)),near*.9*smoothstep(2.,14.,past)*(1.-lane));
  float up_=hillAt(w)*mix(smoothstep(-.02,.03,real.g-real.r),1.,step(.001,past));c=mix(c,hillTone(w.xz,exp(-d*.0004)),up_);
  float wood=smoothstep(1250.,1500.,h)*(1.-smoothstep(2650.,2900.,h))*smoothstep(.05,-.28,s.y+(k-.5)*.5+hollow*.12);
  c=mix(c,vec3(.17,.17,.085),smoothstep(1500.,2100.,h));c=mix(c,vec3(.035,.062,.04),wood*.9);
  c=mix(c,vec3(.22,.20,.17),smoothstep(2850.,3300.,h));c=mix(c,vec3(.30,.285,.27)*(.75+.5*k),smoothstep(3200.,3600.,h));
  // snow lies longer in hollows and on the shaded side, and slides off the steepest rock
  float lie=smoothstep(-160.,220.,h-snowline-hollow*260.-s.y*420.)*smoothstep(.42,.62,N.y+k*.16);
  c=mix(c,vec3(.80,.84,.90),lie*(1.-wood*.62));c=mix(c,vec3(.72,.76,.82),snow*(1.-smoothstep(1100.,1300.,h))*(.8-.3*up_));
  vec3 light=sunC*max(dot(N,sunD),0.)+mix(down,up,.5+.5*N.y);
  c*=light*.3183*(1.+hollow*.45)+glow*.4*near*smoothstep(0.,5.,past)*(1.-.6*snow);
  float a=veil(r);
  gl_FragColor=vec4(mix(c,airColor(r),a),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,
    }),
  );
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = -1;
  m.name = 'range';
  m.userData.lights = new Float32Array(data.bin.slice(12 + nv * 16, 12 + nv * 16 + nl * 12)); // lamps beyond the map
  data = null;
  return m;
}
