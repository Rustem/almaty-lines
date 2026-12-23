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
export const AIR = {
  aHor: { value: new THREE.Color() }, // colour of the horizon, the same as the street fog
  aBlue: { value: new THREE.Color() }, // what clear distance fades to
  aAir: { value: new THREE.Vector4(1.2e-4, 300, 130, 820) }, // thickness per metre, height it thins out over, fog near, fog far
};
export const AIR_GLSL = `uniform vec3 aHor,aBlue;uniform vec4 aAir;
  float airOf(vec3 r){float d=length(r),a=max(cameraPosition.y,-60.)+60.,e0=exp(-a/aAir.y),dy=r.y,
    m=abs(dy)<4.?e0:aAir.y*(e0-exp(-max(a+dy,0.)/aAir.y))/dy;return 1.-exp(-d*(aAir.x*m+7e-6));}
  vec3 airColor(vec3 r){return mix(aHor,aBlue,smoothstep(.015,.12,r.y/length(r)));}`;
/* for materials that must not vanish in the street fog: the gondola, the hilltop park, the television tower */
export function hazy(m) {
  m.fog = false;
  const f = m.onBeforeCompile,
    k = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    Object.assign(s.uniforms, AIR);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + AIR_GLSL)
      .replace(
        '#include <tonemapping_fragment>',
        '{vec3 r=-vViewPosition*mat3(viewMatrix);gl_FragColor.rgb=mix(gl_FragColor.rgb,airColor(r),airOf(r));}\n#include <tonemapping_fragment>',
      );
  };
  m.customProgramCacheKey = () => k() + 'hz';
  return m;
}

export const LAND = {
  ...AIR,
  sunD: { value: new THREE.Vector3(0, 1, 0) },
  sunC: { value: new THREE.Color() }, // colour times strength, as the lamps of the scene have it
  up: { value: new THREE.Color() }, // sky light from above
  down: { value: new THREE.Color() }, // and thrown back from the ground
  snowline: { value: 3700 }, // metres above the sea where lasting snow begins
  snow: { value: 0 }, // 1: snow lies in the city too
  reach: { value: 820 }, // how far the streamed city is drawn; under it this land steps down out of sight
  street: { value: 1 }, // 1: down in the streets, where the fog closes the view; 0: high up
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
      vertexShader: `attribute float inside;uniform float reach;varying vec3 w,r;
  void main(){w=position;r=position-cameraPosition;float d=length(r.xz);
  r.y-=d*d*6.83e-8+inside*40.*(1.-smoothstep(reach*.85,reach*1.3,d)); // the earth curves away; the streamed city stands here
  d=length(r);float k=d<2600.?1.:(2600.+2300.*(1.-exp((2600.-d)/16000.)))/d;
  gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+r*k,1.);}`,
      fragmentShader: `varying vec3 w,r;uniform vec3 sunD,sunC,up,down;uniform float snowline,snow,sea,street;uniform vec4 plane,box;uniform sampler2D relief,town;
  ${AIR_GLSL}
  float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  void main(){
  float R=length(w.xz),l=log(1.+R/plane.x)/max(R,1.);vec2 q=w.xz*l;
  vec4 t=texture2D(relief,vec2((q.x+plane.y)/(2.*plane.y),(q.y-plane.z)/(plane.y-plane.z)));
  vec2 s=(t.rg*255.-128.)/127.;vec3 N=normalize(vec3(s.x,sqrt(max(1.-dot(s,s),.05)),s.y));
  float hollow=(t.b*255.-128.)/110.,d=length(r),
    k=vn(w.xz*.0021)*.55+vn(w.xz*.0083)*.45,fine=mix(.5,vn(w.xz*.047),exp(-d*.00018)),h=w.y+sea+(k-.5)*260.;
  // town and gardens, dry foothills, spruce on the shaded slopes, meadows, rock
  vec2 b=(w.xz-box.xy)/box.zw,g=abs(b-.5);vec3 real=texture2D(town,b).rgb;
  float blocks=mix(.5,h2(floor(w.xz/vec2(34.,27.))),exp(-d*.0003)),green=vn(w.xz*.004);
  vec3 c=mix(vec3(.24,.21,.18),vec3(.13,.18,.075),smoothstep(.35,.62,blocks*.5+green*.5))*(.8+.4*blocks);
  c=mix(c,real,step(max(g.x,g.y),.5));
  c=mix(c,mix(vec3(.25,.22,.095),vec3(.10,.14,.055),smoothstep(.35,.65,k-hollow*.35)),smoothstep(980.,1130.,h)*step(.5,max(g.x,g.y)));
  float wood=smoothstep(1250.,1500.,h)*(1.-smoothstep(2650.,2900.,h))*smoothstep(.05,-.28,s.y+(k-.5)*.5+hollow*.12);
  c=mix(c,vec3(.17,.17,.085),smoothstep(1500.,2100.,h));c=mix(c,vec3(.035,.062,.04),wood*.9);
  c=mix(c,vec3(.22,.20,.17),smoothstep(2850.,3300.,h));c=mix(c,vec3(.30,.285,.27)*(.75+.5*k),smoothstep(3200.,3600.,h));
  // snow lies longer in hollows and on the shaded side, and slides off the steepest rock
  float lie=smoothstep(-160.,220.,h-snowline-hollow*260.-s.y*420.)*smoothstep(.42,.62,N.y+k*.16);
  c=mix(c,vec3(.80,.84,.90),lie*(1.-wood*.62));c=mix(c,vec3(.72,.76,.82),snow*(1.-smoothstep(900.,1100.,h))*.8);
  vec3 light=sunC*max(dot(N,sunD),0.)+mix(down,up,.5+.5*N.y);
  c*=light*.3183*(1.+hollow*.45);
  float e=r.y/d,a=max(airOf(r),street*smoothstep(aAir.z,aAir.w,d)*(1.-smoothstep(.012,.05,e)));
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
