/* Almaty Lines - light, sky, player, rides, driving, map, sound */
import * as THREE from 'three';
import { MAXPAX, vehicleMats } from './vehicles.js';
import { clamp, lerp } from './math.js';
import { rnd, rr, Batch, canvasTex, rt, U, makeMaterials } from './city.js';
import { H, KERB, map, nearestRoad, net, streetAt } from './map.js';
import { langButtons, onLang, setLang, tr } from './lang.js';
import { label, nameOf, signOf } from './names.js';
import { City, hash, lookup, onSurface } from './chunks.js';
import { addFacades, chimney } from './facades.js';
import { W, groundAt, hold as keepIn, on, onPad, pushOut, solid } from './world.js';
import { furnish, offRoad } from './streets.js';
import { Pools, items } from './pool.js';
import { lightPools, poolGeometry, streetKit, streetMaterials } from './streetscape.js';
import { AIR, HILL, LAND, airFog, buildRange, hazy, hill, season } from './range.js';
import { buildOutskirts } from './outskirts.js';
import {
  LAMPS,
  LEAFLESS,
  MONTH,
  NIGHT,
  WINTER,
  farCity,
  lampColor,
  lampPoints,
  placeSun,
  snowline,
  sunAt,
  weather,
} from './light.js';
import { facades, pavedOver, placeLandmarks, settleLandmarks } from './landmarks/index.js';
import { nearSight, sightsNow } from './places.js';
import { KINDS } from './kinds.js';
import { $, dye, say, seen, speed } from './ui.js';
import { ERA, ERAS, THEN, YEAR, arrive, eraButtons } from './era.js';
import {
  linePoles,
  paths,
  stops,
  buildPaths,
  buildLineside,
  BESIDE,
  arrivals,
  callsAt,
  comingIn,
  departures,
  waitText,
  VMat,
  fleet,
  signalGreen,
  Vehicle,
  carGeo,
  carGeo2,
  cars,
  carMesh,
  buildCars,
  updateCars,
} from './transport.js';
import {
  buildBikes,
  leave as leaveBike,
  mapBikes,
  offer,
  reach as reachBike,
  ride as rideBike,
  riders,
  ring,
  standing,
  slots,
  stepBikes,
  take,
} from './bikes.js';
import { METRO } from './metro/index.js';
import { buildPeds, dressPeds, parade, peds, updatePeds } from './people/index.js';
import { KT, TOWER_PARTS, cabins, cableY, buildKokTobe, moveKokTobe } from './koktobe.js';
import { kioskLight, kiosks, placeKiosks, planKiosks } from './kiosks.js';
import { placePlates, planPlates, plates } from './nameplates.js';
import { second } from './cars-then.js';
import { sound } from './sound.js';
import './sound-more.js';
import { arriveAt, connectArrivals, faultAt } from './arrive.js';
import { TRAVEL, points } from './travelmap.js';
import { buildGuide, guide } from './guide/index.js';
import { PHOTO } from './photo/index.js';

const LANDMARKS = sightsNow(),
  OLD = KT.old ? '.old' : ''; // the cable car before the gondola has other words
{
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const FAR = touch ? 620 : 820;
  const TAP = new URLSearchParams(location.search).has('tap'); // the owner asks what a building is, see tap.js
  const G = (window.G = {
    time: 0,
    started: false,
    ride: null,
    p: { x: LANDMARKS[0].sx, z: LANDMARKS[0].sz, y: KERB, vy: 0, yaw: LANDMARKS[0].yaw, pitch: 0.12 },
    input: { x: 0, y: 0, gas: false, brake: false, rev: false, steer: 0, run: false },
    stamps: {},
    rides: {},
    fares: 0,
    tod: 1,
    winter: false,
    rain: false,
    view: 0,
  });
  const SAVE = 'almaty-lines-v2';

  /* ---------- renderer and scene ---------- */
  const renderer = new THREE.WebGLRenderer({
    canvas: $('c'),
    antialias: !touch || devicePixelRatio < 2.5,
    powerPreference: 'high-performance',
  });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking makes the browser finish each shader one by one
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let ratio = Math.min(devicePixelRatio, touch ? 1.6 : 1.75);
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(68, 1, 0.12, 6000);
  cam.rotation.order = 'YXZ';
  const world = new THREE.Group();
  scene.add(world);
  airFog();
  scene.fog = new THREE.Fog(0xffffff, 120, FAR); // switches the fog on; AIR says how much of it there is
  const sun = new THREE.DirectionalLight(0xffffff, 3),
    hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5);
  scene.add(sun, sun.target, hemi);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(touch ? 1536 : 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -75;
  sc.right = sc.top = 75;
  sc.near = 10;
  sc.far = 420;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  function size() {
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h ? 76 : 64;
    cam.updateProjectionMatrix();
    LAMPS.px.value = (h * ratio) / 600;
  }
  /* draws at w x h pixels of the same view, until size() is called: for photo mode */
  function lens(w, h) {
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    LAMPS.px.value = h / 600;
  }
  addEventListener('resize', size);

  const M = addFacades(makeMaterials(facades)),
    L = (o) => new THREE.MeshLambertMaterial(o);
  streetMaterials(M);
  Object.assign(VMat, {
    v: L({ vertexColors: true }),
    glass: new THREE.MeshPhongMaterial({
      color: 0x9db8c2,
      specular: 0xffffff,
      shininess: 80,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
      combine: THREE.MixOperation,
      reflectivity: 0.5,
    }),
    head: new THREE.MeshBasicMaterial({ color: 0xfff3cf }),
    tail: new THREE.MeshBasicMaterial({ color: 0xa3231b }),
    inlamp: new THREE.MeshBasicMaterial({ color: 0xf4f0e2 }),
    pole: L({ color: 0x33383a }),
    car: new THREE.MeshPhongMaterial({
      vertexColors: true,
      specular: 0x666666,
      shininess: 60,
      combine: THREE.MixOperation,
      reflectivity: 0.16,
    }),
    beam: new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffe2a4,
      map: canvasTex(
        64,
        128,
        (g, w, h) => {
          // a pool of light that has faded out before it reaches the edge of the picture
          g.fillStyle = '#000';
          g.fillRect(0, 0, w, h);
          g.scale(w / 2, h / 2);
          g.translate(1, 1);
          const q = g.createRadialGradient(0, 0.45, 0.02, 0, 0, 0.98);
          q.addColorStop(0, '#ddd');
          q.addColorStop(0.5, '#555');
          q.addColorStop(1, '#000');
          g.fillStyle = q;
          g.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2);
          g.fillRect(-1, -1, 2, 2);
        },
        false,
      ),
    }),
  });

  /* ---------- sky and mountains ---------- */
  const skyU = {
    top: { value: new THREE.Color() },
    hor: { value: new THREE.Color() },
    low: { value: new THREE.Color() }, // the haze over the land, darker than the sky when seen from above at night
    sunC: { value: new THREE.Color() },
    sunD: { value: new THREE.Vector3() },
    night: { value: 0 },
    cl: { value: 0 }, // 1: overcast
    t: { value: 0 },
    n: {
      value: canvasTex(
        256,
        256,
        (g, w, h) => {
          const im = g.createImageData(w, h),
            f = new Float32Array(w * h);
          for (let o = 0; o < 6; o++) {
            const k = 4 << o,
              a = 0.55 ** o,
              r = Array.from({ length: k * k }, rnd);
            for (let y = 0; y < h; y++)
              for (let x = 0; x < w; x++) {
                const u = (x / w) * k,
                  v = (y / h) * k,
                  i = u | 0,
                  j = v | 0,
                  s = (u - i) ** 2 * (3 - 2 * (u - i)),
                  t = (v - j) ** 2 * (3 - 2 * (v - j)),
                  q = (a, b) => r[(b % k) * k + (a % k)];
                f[y * w + x] += a * lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t);
              }
          }
          for (let i = 0; i < w * h; i++) {
            const v = clamp((f[i] / 2.2) * 255, 0, 255);
            im.data.set([v, v, v, 255], i * 4);
          }
          g.putImageData(im, 0, 0);
        },
        true,
        false,
      ),
    },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5000, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyU,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,hor,low,sunC,sunD;uniform float night,t,cl;uniform sampler2D n;
  void main(){vec3 v=normalize(d);float h=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.62,h),.6));float s=max(dot(v,sunD),0.);
  c+=sunC*(pow(s,700.)*3.+pow(s,24.)*.22+pow(s,4.)*.1)*(1.-night*.75)*(1.-cl*.9);
  vec2 q=v.xz/(v.y+.16)*.16;float f=texture2D(n,q+t*.0012).r*.65+texture2D(n,q*2.7-t*.0016).r*.35;f=smoothstep(.5-cl*.5,.78-cl*.3,f)*smoothstep(.02,.22,v.y);
  c=mix(c,mix(hor*1.02+sunC*.16,vec3(.05,.06,.1),night),f*(.75+cl*.2));
  vec2 g=floor(v.xz/(v.y+.3)*260.);float r=fract(sin(dot(g,vec2(12.98,78.23)))*43758.5);c+=step(.9965,r)*night*(1.-f)*smoothstep(.05,.3,v.y)*.8;
  c=mix(c*low/max(hor,vec3(.001)),c,smoothstep(-.02,.11,v.y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`,
    }),
  );
  sky.renderOrder = -2;
  scene.add(sky);

  /* the real range, see range.js */
  LAND.sunD = skyU.sunD;
  LAND.glow = U.uGlow;
  const range = buildRange();
  range.material.uniforms.sunD = skyU.sunD;
  scene.add(range);
  let glow; // the round shine of the lanterns
  let lamps; // every street lamp as a point of light

  /* ---------- instanced greenery, lamps, benches ---------- */
  const cull = [];
  const TMAP = touch ? 256 : 384;
  /* a real-looking spray: twigs, then a few hundred small leaves lit from above */
  function sprayTex(needle) {
    return canvasTex(
      TMAP,
      TMAP,
      (g, w, h) => {
        const k = w / 256;
        g.clearRect(0, 0, w, h);
        g.scale(k, k);
        g.lineCap = 'round';
        const tips = [];
        const twig = (x, y, a, l, d) => {
          const X = x + Math.cos(a) * l,
            Y = y + Math.sin(a) * l;
          g.strokeStyle = '#5d5040';
          g.lineWidth = d * 1.1;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(X, Y);
          g.stroke();
          for (let i = 0; i <= 5; i++) tips.push([x + ((X - x) * i) / 5, y + ((Y - y) * i) / 5, a]);
          if (d > 1) for (const s of [-1, 1]) twig(X, Y, a + s * (0.35 + rt() * 0.5), l * 0.74, d - 1);
        };
        for (let i = 0; i < 6; i++) twig(128, 128, i * 1.047 + rt() * 0.5, 38, needle ? 2 : 3);
        const N = needle ? 1500 : 620;
        for (let i = 0; i < N; i++) {
          const t = tips[(rt() * tips.length) | 0],
            r = needle ? 5 : 17,
            x = t[0] + (rt() - 0.5) * r * 2,
            y = t[1] + (rt() - 0.5) * r * 2,
            d = Math.hypot(x - 128, y - 128);
          if (d > 122) continue;
          const v = (105 + 105 * (i / N) + rt() * 40) | 0;
          g.save();
          g.translate(x, y);
          g.rotate(needle ? t[2] + (rt() < 0.5 ? 0.75 : -0.75) : rt() * 6.28);
          g.fillStyle = `rgb(${v},${v},${(v * 0.92) | 0})`;
          g.beginPath();
          needle ? g.ellipse(0, 0, 10, 1.5, 0, 0, 6.28) : g.ellipse(0, 0, 6.6 + rt() * 3, 3.4 + rt() * 1.6, 0, 0, 6.28);
          g.fill();
          if (!needle) {
            g.strokeStyle = 'rgba(255,255,230,.28)';
            g.lineWidth = 0.7;
            g.beginPath();
            g.moveTo(-6, 0);
            g.lineTo(6, 0);
            g.stroke();
          }
          g.restore();
        }
      },
      false,
    );
  }
  const spray = [sprayTex(false), sprayTex(true)];
  /* a bare bough: grows from the middle of the lower edge and forks into thin twigs */
  const boughs = (() => {
    const w = TMAP,
      cv = document.createElement('canvas');
    cv.width = cv.height = w;
    const g = cv.getContext('2d');
    g.scale(w / 256, w / 256);
    g.lineCap = 'round';
    const grow = (x, y, a, l, d) => {
      const X = x + Math.cos(a) * l,
        Y = y + Math.sin(a) * l;
      g.strokeStyle = ['#7c7067', '#75695f', '#6c6056', '#61554b', '#584d44'][d];
      g.lineWidth = [1.5, 1.7, 2.3, 3.4, 5][d];
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo((x + X) / 2 + (rt() - 0.5) * l * 0.25, (y + Y) / 2, X, Y);
      g.stroke();
      if (!d) return;
      grow(X, Y, a + (rt() - 0.5) * 0.35, l * 0.8, d - 1);
      for (const s of [-1, 1]) grow(X, Y, a + s * (0.4 + rt() * 0.4), l * (0.62 + rt() * 0.2), d - 1);
      if (d < 4)
        grow(x + (X - x) * 0.5, y + (Y - y) * 0.5, a + (rt() < 0.5 ? -1 : 1) * (0.5 + rt() * 0.4), l * 0.6, d - 1);
    };
    grow(128, 254, -1.57, 66, 4);
    // the clear part must have the colour of the twigs too, or the smaller copies get black edges
    const im = g.getImageData(0, 0, w, w),
      d = im.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 40) [d[i], d[i + 1], d[i + 2]] = [121, 109, 100];
    const t = new THREE.DataTexture(new Uint8Array(d.buffer), w, w);
    t.flipY = true;
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  })();
  /* bare twigs thin out to nothing in the small copies of the texture; far off the crown closes into a dark tuft instead */
  const BARE = { value: 0 };
  const leaf = (c, map, sway) => {
    const spruce = map === spray[1];
    const m = new THREE.MeshLambertMaterial({
      map,
      color: c,
      alphaTest: 0.33,
      side: THREE.DoubleSide,
      vertexColors: true,
    });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = U.uT;
      s.uniforms.uSnow = U.uSnow;
      s.uniforms.uBare = BARE;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;transformed.xz+=vec2(sin(uT*1.1+ph+position.y*.35),cos(uT*.9+ph*1.3+position.x))*${sway}*(position.y-1.);transformed.y+=sin(uT*2.7+ph+position.x*3.)*${sway}*.9;\n#endif`,
        );
      // snow on the upper side of the spruce branches, frost on bare twigs
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSnow,uBare;')
        .replace(
          '#include <color_fragment>',
          spruce
            ? '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),uSnow*(gl_FrontFacing?.7+.25*smoothstep(.15,.4,sampledDiffuseColor.r):.6*smoothstep(.38,.55,sampledDiffuseColor.r)));'
            : '#include <color_fragment>\nfloat far=uBare*smoothstep(45.,260.,length(vViewPosition));diffuseColor.a=min(1.,diffuseColor.a*(1.+3.2*far));diffuseColor.rgb*=1.-.4*far;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.75,.8),uSnow*.1);',
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          'float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
        )
        .replace(
          '#include <opaque_fragment>',
          '#if NUM_DIR_LIGHTS>0\noutgoingLight+=diffuseColor.rgb*vec3(1.05,1.1,.55)*directionalLights[0].color*pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),3.)*.13;\n#endif\n#include <opaque_fragment>',
        );
    };
    m.customProgramCacheKey = () => 'leaf' + sway + spruce;
    m.userData.c = new THREE.Color(c);
    m.userData.leaves = map;
    return m;
  };
  const leafM = [
      leaf('#7d9a4c', spray[0], '.011'),
      leaf('#8fa95a', spray[0], '.014'),
      leaf('#58806a', spray[1], '.004'),
    ],
    // trees past the edge of the map: whole ones within `reach` of the eye, cheap crowns beyond
    reach = { value: touch ? 170 : 260 },
    within = (m, op) => {
      const f = m.onBeforeCompile,
        k = m.customProgramCacheKey();
      m.onBeforeCompile = (s, r) => {
        f.call(m, s, r);
        s.uniforms.reach = reach;
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float reach;')
          .replace(
            '#include <project_vertex>',
            `if(distance(instanceMatrix[3].xz,cameraPosition.xz)${op}reach)transformed*=0.;\n#include <project_vertex>`,
          );
      };
      m.customProgramCacheKey = () => k + op;
      return m;
    },
    groveM = within(hazy(leaf('#7d9a4c', spray[0], '.0'), true), '<'),
    groveN = within(hazy(leaf('#7d9a4c', spray[0], '.011'), true), '>='),
    groveB = within(hazy(L({ vertexColors: true }), true), '>='),
    leafy = () => [leafM[0], leafM[1], groveM, groveN, KC.hillLeaf?.[0]].filter(Boolean),
    barkM = L({ vertexColors: true });
  function crown(kind, n) {
    const g = { p: [], n: [], u: [], c: [], i: [] },
      q = new THREE.Vector3(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      r = new THREE.Vector3(),
      far = n < 20;
    for (let k = 0; k < n; k++) {
      const t = k * 2.39996,
        y = 1 - (2 * (k + 0.5)) / n,
        rad = Math.sqrt(1 - y * y),
        v = (k + 0.5) / n;
      let cx, cy, cz, s, sh;
      if (kind === 0) {
        const lobe = 1 + 0.22 * Math.sin(t * 2.3 + 1),
          in_ = k % 4 === 0 ? 0.45 : 1;
        cx = Math.cos(t) * rad * 2.35 * lobe * in_;
        cz = Math.sin(t) * rad * 2.35 * lobe * in_;
        cy = 6.3 + y * 2.15 + 0.35 * Math.sin(t * 3);
        s = 2.5 + rt() * 0.7;
        sh = lerp(1.12, 0.5, v) * (in_ < 1 ? 0.62 : 1);
      } else if (kind === 1) {
        cx = Math.cos(t) * (0.55 + 0.3 * Math.sin(v * 3.1));
        cz = Math.sin(t) * (0.55 + 0.3 * Math.sin(v * 3.1));
        cy = 2.4 + v * 11.4;
        s = 2.75 * (1.1 - Math.abs(v - 0.36) * 1.05);
        sh = lerp(0.62, 1.12, v) * (0.88 + rt() * 0.2);
      } else {
        // a dense narrow cone: branches wind up the trunk without a gap and hang like shingles
        cx = Math.cos(t) * (1 - v) * 1.15;
        cz = Math.sin(t) * (1 - v) * 1.15;
        cy = 1.5 + v * 9.5;
        s = 3 * (1.12 - v * 0.85);
        sh = lerp(0.62, 1.1, v);
      }
      s *= far ? 1.5 : 1;
      q.set(cx, kind ? 0.3 : y * 1.4, cz).normalize();
      if (kind === 2) {
        a.set(-q.z, 0, q.x).normalize();
        b.set(q.x, -1.15, q.z).normalize();
      } else {
        r.set(rt() - 0.5, rt() - 0.5, rt() - 0.5).normalize();
        a.crossVectors(q, r).normalize();
        b.crossVectors(q, a).normalize();
        a.lerp(r, 0.55).normalize();
        b.addScaledVector(q, (rt() - 0.5) * 0.9);
        b.addScaledVector(a, -a.dot(b)).normalize(); // square again: a skewed card smears its leaves into streaks
      }
      const o = g.p.length / 3;
      for (const [e, f] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const X = cx + ((a.x * e + b.x * f) * s) / 2,
          Yy = cy + ((a.y * e + b.y * f) * s) / 2,
          Z = cz + ((a.z * e + b.z * f) * s) / 2;
        g.p.push(X, Yy, Z);
        const nl = r.set(X, kind ? 1.1 : (Yy - 5.9) * 1.1, Z).normalize();
        g.n.push(nl.x * 0.8, nl.y * 0.8 + 0.3, nl.z * 0.8);
        g.u.push((e + 1) / 2, (f + 1) / 2);
        g.c.push(sh, sh, sh);
      }
      g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const G2 = new THREE.BufferGeometry();
    G2.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
    G2.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3));
    G2.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
    G2.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3));
    G2.setIndex(g.i);
    return G2;
  }
  /* the same tree without leaves: boughs that start at the trunk and reach outward, few enough to see through */
  function bare(kind, n) {
    const p = [],
      nn = [],
      u = [],
      c = [],
      ix = [],
      d = new THREE.Vector3(),
      a = new THREE.Vector3(),
      r = new THREE.Vector3(),
      wide = n < 8 ? 1.35 : 1;
    for (let k = 0; k < n; k++) {
      const v = (k + 0.5) / n,
        t = k * 2.39996,
        e = kind ? 1.18 + 0.2 * v : 0.5 + 0.95 * v + (rt() - 0.5) * 0.3,
        y = kind ? 2 + v * 8.4 : 2.6 + v * 1.9,
        l = kind ? 3.6 - v * 0.6 : 4.1 + rt() * 0.7 - Math.abs(v - 0.5),
        w = ((kind ? 1.5 : 3.3) * wide) / 2,
        o = p.length / 3;
      d.set(Math.cos(t) * Math.cos(e), Math.sin(e), Math.sin(t) * Math.cos(e));
      r.set(rt() - 0.5, rt() - 0.5, rt() - 0.5);
      a.crossVectors(d, r).normalize();
      for (const [i, j] of [
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ]) {
        const X = a.x * w * i + d.x * l * j,
          Z = a.z * w * i + d.z * l * j;
        p.push(X, y + a.y * w * i + d.y * l * j, Z);
        r.set(X, 1.5, Z).normalize();
        nn.push(r.x * 0.7, r.y * 0.7 + 0.3, r.z * 0.7);
        u.push((i + 1) / 2, j);
        c.push(1, 1, 1);
      }
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    return g;
  }
  /* A crown with and without leaves. Broad-leaved crowns change geometry and material together, see undress(). */
  let isBare = false;
  const crowns = (kind, n) => {
    const g = crown(kind, n);
    if (kind < 2) {
      g.userData.pair = [g, bare(kind, n < 20 ? n : Math.round(n * 0.5))];
      g.userData.pair[1].userData.pair = g.userData.pair;
    }
    return g;
  };
  const dressed = (g) => g.userData.pair?.[+isBare] || g;
  /* leaves off or on. Bare twigs are blended, not cut out: far away they melt into a thin even haze and do not flicker */
  function undress(now) {
    if (now === isBare) return;
    isBare = now;
    BARE.value = +now;
    for (const m of leafy()) {
      m.map = now ? boughs : m.userData.leaves;
      m.alphaTest = now ? 0.04 : 0.33;
      m.transparent = now;
      m.depthWrite = !now;
      m.forceSinglePass = true; // both sides in one draw
      m.needsUpdate = true;
    }
    world.traverse((o) => o.isInstancedMesh && o.geometry.userData.pair && (o.geometry = dressed(o.geometry)));
  }
  /* trunk with a flared foot and boughs reaching into the crown */
  function trunk(kind) {
    const B = new Batch(false),
      g = new THREE.Group(),
      c = ['#75675a', '#a39e90', '#6b5645'][kind],
      R = [0.19, 0.16, 0.15][kind],
      H = [4.6, 9, 9.5][kind];
    B.lathe(
      'a',
      0,
      0,
      [
        [R * 1.75, 0],
        [R * 1.2, 0.25],
        [R, 0.95],
        [R * 0.99, 0.96],
        [R * 0.82, H * 0.55],
        [R * 0.3, H],
      ],
      8,
      c,
      // the lower trunk is whitewashed, as everywhere in the city
      (i, j) =>
        j < 3 && kind < 2
          ? (i + j) % 2
            ? '#e4e1d8'
            : '#d3cfc4'
          : (i + j) % 2
            ? c
            : ['#66594d', '#8f8a7c', '#5b4839'][kind],
    );
    const limb = (x0, y0, z0, x1, y1, z1, r0) => {
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2,
          b = a + Math.PI / 2,
          P = (t, k, X, Yy, Z) => [X + Math.cos(t) * r0 * k, Yy, Z + Math.sin(t) * r0 * k];
        B.quad(
          'a',
          P(a, 1, x0, y0, z0),
          P(b, 1, x0, y0, z0),
          P(b, 0.4, x1, y1, z1),
          P(a, 0.4, x1, y1, z1),
          [Math.cos((a + b) / 2), 0.1, Math.sin((a + b) / 2)],
          c,
        );
      }
    };
    if (kind === 0)
      for (let i = 0; i < 6; i++) {
        const t = i * 1.05 + 0.3,
          y = 2.7 + (i % 3) * 0.55;
        limb(0, y, 0, Math.cos(t) * 1.5, y + 2.6, Math.sin(t) * 1.5, 0.09);
      }
    B.build({ a: new THREE.Material() }, g);
    return g.children[0].geometry;
  }
  const geoOf = (f) => {
    const B = new Batch(false),
      g = new THREE.Group();
    f(B);
    const r = {};
    for (const m of B.build(
      Object.fromEntries(['a', 'b', 'c'].map((k) => [k, Object.assign(new THREE.Material(), { name: k })])),
      g,
    ))
      r[m.material.name] = m.geometry;
    return r;
  };
  const X4 = new THREE.Matrix4(),
    QQ = new THREE.Quaternion(),
    P3 = new THREE.Vector3(),
    S3 = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  const CC = new THREE.Color();
  const CHUNK = 170;
  function scatter(list, parts, y = KERB) {
    // parts: [geometry, material, near, far, castsShadow]
    const by = new Map();
    for (const t of list) {
      const k = Math.floor(t[0] / CHUNK) + ',' + Math.floor(t[1] / CHUNK);
      (by.get(k) || by.set(k, []).get(k)).push(t);
    }
    const out = [];
    for (const a of by.values()) {
      let sx = 0,
        sz = 0;
      for (const t of a) {
        sx += t[0];
        sz += t[1];
      }
      sx /= a.length;
      sz /= a.length;
      for (const [g, m, n, f, sh] of parts) {
        const I = new THREE.InstancedMesh(dressed(g), m, a.length);
        a.forEach((t, i) => {
          const s = t.length > 3 ? t[2] : 1,
            r = t.length > 3 ? t[3] : t[2];
          if (t[5]) I.setColorAt(i, CC.set(t[5]));
          I.setMatrixAt(
            i,
            X4.compose(P3.set(t[0], (t[4] ?? y) + H(t[0], t[1]), t[1]), QQ.setFromAxisAngle(UP, r), S3.setScalar(s)),
          );
        });
        I.castShadow = !!sh;
        I.receiveShadow = true;
        I.computeBoundingSphere();
        world.add(I);
        cull.push({ m: I, x: sx, z: sz, n, f, r: 85 });
        out.push(I);
      }
    }
    return out;
  }
  let drops;
  let envDirty = true,
    envAt = -9;
  const nightMat = new THREE.MeshBasicMaterial({ color: 0xe8e4d4 });

  /* ---------- time of day ---------- */
  const TOD = [
    {
      top: '#4f8fd0',
      hor: '#dfe3dc',
      sun: '#ffe6bd',
      si: 3.3,
      el: 0.5,
      az: 1.35,
      hs: '#cfdff0',
      hg: '#a59a84',
      hi: 2.05,
      night: 0,
      hz: 0.3,
      ex: 1,
    },
    {
      top: '#2f78c8',
      hor: '#cfe0ea',
      sun: '#fff3de',
      si: 4.1,
      el: 0.86,
      az: 0.35,
      hs: '#d0e0f2',
      hg: '#ab9e8c',
      hi: 2.05,
      night: 0,
      hz: 0.17,
      ex: 1,
    },
    {
      top: '#4a78ae',
      hor: '#f3c79a',
      sun: '#ffb268',
      si: 4.3,
      el: 0.32,
      az: -1.25,
      hs: '#bcc7dc',
      hg: '#a07f63',
      hi: 1.75,
      night: 0.25,
      hz: 0.28,
      ex: 1.05,
    },
    {
      top: '#0a1330',
      hor: '#2c3556',
      sun: '#9db4ea',
      si: 0.75,
      el: 0.7,
      az: 0.5,
      hs: '#6d80b8',
      hg: '#7a6450',
      hi: 1.8,
      night: 1,
      hz: 0.5,
      ex: 1.1,
    },
  ];
  const cur = {};
  let moon = 1; // strength of the sun or moon before aloft() dims it
  const colr = (h) => new THREE.Color(h);
  for (const t of TOD) for (const k of ['top', 'hor', 'sun', 'hs', 'hg']) t[k] = colr(t[k]);
  function setTod(k, snap) {
    G.tod = k;
    const t = TOD[k];
    if (snap) {
      for (const q in t) cur[q] = t[q].isColor ? t[q].clone() : t[q];
      applyLight();
    }
    $('tod').dataset.t = 'tod.' + TOD.indexOf(t);
    $('tod').textContent = tr($('tod').dataset.t);
  }
  placeSun(TOD);
  const NIGHTLY = (n) => clamp((n - 0.3) / 0.6, 0, 1),
    SNOWLIT = colr('#87878d'),
    GREY = colr('#9aa9b8'),
    PALE = colr('#d3dae0'),
    STREET = colr('#ffd9a8'),
    // leaves by season (estimated): fresh in spring, dusty in late summer, yellow in October
    LEAF = new THREE.Color(...(MONTH === 10 ? [1.7, 0.95, 0.5] : MONTH > 7 ? [0.85, 0.74, 0.72] : [1, 1, 1])),
    OVER = [colr('#8d979f'), colr('#b4bcc1')];
  function applyLight() {
    const c = cur,
      w = G.wint || 0,
      r = G.wet || 0,
      day = 1 - c.night,
      top = skyU.top.value.copy(c.top).lerp(GREY, w * 0.55 * day),
      hor = skyU.hor.value.copy(c.hor).lerp(PALE, w * 0.5 * day),
      el = lerp(c.el, c.elW, w),
      az = lerp(c.az, c.azW, w),
      ce = Math.cos(el);
    top.lerp(OVER[0], r * 0.85 * day);
    hor.lerp(OVER[1], r * 0.8 * day);
    skyU.cl.value = r;
    skyU.sunC.value.copy(c.sun);
    skyU.night.value = c.night > 0.3 ? (c.night - 0.3) / 0.7 : 0;
    skyU.sunD.value.set(Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce); // az 0 is south, east positive
    // snow by night is grey, not blue: city light and low cloud, hardly any moon (estimated)
    const pale = w * NIGHTLY(c.night);
    sun.color.copy(c.sun).lerp(SNOWLIT, pale * 0.85);
    moon = c.si * (1 - w * 0.25) * (1 - r * 0.8);
    hemi.color.copy(c.hs).lerp(SNOWLIT, pale * 0.85);
    hemi.groundColor.copy(c.hg);
    moon *= 1 - pale * 0.55;
    renderer.toneMappingExposure = c.ex;
    // the air: smog in winter, a grey curtain in rain
    AIR.aBlue.value.copy(hor).lerp(top, 0.52);
    G.haze = c.hz * 5.5e-4 * lerp(1, 2.6, w) * lerp(1, 5, r);
    AIR.aAir.value.y = lerp(320, 190, w);
    LAND.snow.value = w;
    LAND.snowline.value = lerp(snowline, Math.min(snowline, 900), w);
    const n = NIGHTLY(c.night); // dark at golden hour (0.25): the sun is still up
    NIGHT.value = n;
    U.uWet.value = r * (1 - w);
    aloft();
    for (const m of M.facades) m.emissiveIntensity = n * 1.25 * THEN.windows;
    M.signs.emissiveIntensity = n * 0.8;
    M.lamp.color.set(n > 0.3 ? 0xfff0d0 : 0xcfd2cc);
    VMat.beam.opacity = n * 0.5;
    VMat.beam.visible = n > 0;
    for (const m of vehicleMats()) m.emissiveIntensity = 0.1 + n * 0.5;
    VMat.inlamp.color.set(n > 0.2 ? 0xfff2c8 : 0xcfccc0);
    VMat.v.emissive.set(0x3a2c18).multiplyScalar(n * 0.55);
    nightMat.color.set(n > 0.15 ? 0xffe2a0 : 0xd9d6ca);
    M.hotel.emissive.set(0x86560c).multiplyScalar(n);
    M.gold.emissive.set(n > 0.3 ? 0xb87414 : 0x2a1a00);
    M.strip.color.set(n > 0.15 ? 0xffd98a : 0xcdb98e);
    if (KC.H) KC.H.bulb.color.set(n > 0.15 ? 0xffd890 : 0xd5d8d6);
    if (glow) {
      glow.material.opacity = n * 0.8 * THEN.light;
      glow.material.visible = n > 0.02;
    }
    if (lamps) lamps.visible = n > 0.02;
    poolM.opacity = n * 0.7 * THEN.light;
    poolM.visible = n > 0.02;
    kioskLight(n);
    snowMix(w);
    M.brook.visible = w < 0.5; // aryks run from spring to autumn (estimated)
    if (drops) {
      drops.snow.visible = w > 0.15;
      drops.rain.visible = r > 0.05 && w < 0.5;
      drops.snow.material.uniforms.k.value = w;
      drops.rain.material.uniforms.k.value = r;
      drops.snow.material.uniforms.light.value.setScalar(lerp(0.9, 0.35, n));
      drops.rain.material.uniforms.light.value.setScalar(lerp(0.72, 0.3, n));
    }
    for (const m of M.facades) m.reflectivity = lerp(0.68, 0.18, n);
    envDirty = true;
  }
  /* From high up a city at night is black with lights in it; down in the street the eye gets used to the dark. */
  function aloft() {
    const park = G.p.top && !G.gon && G.p.y < KT.TOP + 5, // standing between the lamps of the park
      n = NIGHT.value * (G.high || 0),
      k = cur.hi * (1 - n * (park ? 0.6 : 0.78)) * (1 - 0.38 * NIGHT.value * (G.wint || 0));
    hemi.intensity = k;
    LAND.up.value.copy(hemi.color).multiplyScalar(k);
    LAND.down.value.copy(hemi.groundColor).multiplyScalar(k);
    sun.intensity = moon * (1 - n * 0.6);
    LAND.sunC.value.copy(sun.color).multiplyScalar(sun.intensity);
    scene.fog.color.copy(skyU.hor.value).multiplyScalar(1 - n * 0.72);
    AIR.aHor.value.copy(scene.fog.color);
    skyU.low.value.copy(scene.fog.color);
    U.uGlow.value.copy(STREET).multiplyScalar(NIGHT.value * (park ? 0.35 : 0.42 * (1 - n * 0.6)));
  }
  /* for photo mode: the light and weather as they are, also halfway through a change, and setting them at once.
     relight() without `cur` gives the light of that time of day; with it, exactly what lightNow() saw. */
  function lightNow() {
    const c = {};
    for (const q in cur) c[q] = cur[q].isColor ? cur[q].clone() : cur[q];
    return { tod: G.tod, winter: G.winter, rain: G.rain, wint: G.wint, wet: G.wet, cur: c };
  }
  function relight({ tod, winter, rain, wint, wet, cur: c }) {
    Object.assign(G, { winter, rain, wint, wet });
    setTod(tod, true);
    if (c) for (const q in c) cur[q].isColor ? cur[q].copy(c[q]) : (cur[q] = c[q]);
    applyLight();
    dressPeds((wint || 0) > 0.5);
    around();
    visible();
    G.undergrowth();
    reflect();
  }
  /* added light must fade out in the fog, not take on its colour: that would show the square it is painted on */
  const fadeInFog = (m) => {
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <tonemapping_fragment>',
        '#ifdef USE_FOG\ngl_FragColor.rgb*=1.-vAir.a;\n#endif\n#ifdef TONE_MAPPING\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif',
      );
    };
    m.customProgramCacheKey = () => 'fadeInFog';
  };
  const poolM = new THREE.MeshBasicMaterial({
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true, // the lamps of each street have their colour
    map: canvasTex(
      64,
      64,
      (g) => {
        const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        q.addColorStop(0, '#fff');
        q.addColorStop(0.35, '#8a8a8a');
        q.addColorStop(0.7, '#2c2c2c');
        q.addColorStop(1, '#000');
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 64);
      },
      false,
    ),
  });
  function snowMix(w) {
    U.uSnow.value = w;
    // broad-leaved trees stand bare from November to March, and whenever snow lies; spruces carry it, see leaf()
    undress(LEAFLESS || w > 0.5);
    HILL.uDead.value = LEAFLESS ? 1 : w;
    bladeM.color.set(LEAFLESS ? '#8a7d6c' : '#b4c86e');
    for (const m of leafy()) isBare ? m.color.setRGB(0.5, 0.47, 0.45) : m.color.copy(m.userData.c).multiply(LEAF);
  }

  /* ---------- sound: made in sound.js ---------- */
  G.mute = false;
  G.riders = riders;
  G.audio = sound; // tools/ measure through it
  G.sound = (k, v) => sound.play(k, v);
  const ears = { x: 0, z: 0, fx: 0, fz: 1 },
    heard = { G, ear: ears },
    gaze = new THREE.Vector3();
  sound.connect(() => {
    cam.getWorldDirection(gaze);
    const l = Math.hypot(gaze.x, gaze.z) || 1;
    ears.x = cam.position.x;
    ears.z = cam.position.z;
    ears.fx = gaze.x / l;
    ears.fz = gaze.z / l;
    return heard;
  });

  /* ---------- controls ---------- */
  const keys = {},
    I = G.input;
  let look = null,
    stick = null;
  addEventListener('keydown', (e) => {
    if (!G.started) {
      if (e.code === 'Enter') start();
      return;
    }
    if (TRAVEL.isOpen) return (e.stopImmediatePropagation(), TRAVEL.key(e)); // nothing in the city hears it behind the map
    if (PHOTO.isOpen) return (e.stopImmediatePropagation(), PHOTO.key(e, true));
    if (e.repeat || G.arriving) return;
    keys[e.code] = 1;
    if (e.code === 'KeyE') act(0);
    if (e.code === 'KeyF') act(1);
    if (e.code === 'KeyV') act(2);
    if (e.code === 'KeyC') act(3);
    if (e.code === 'KeyG') doors();
    if (e.code === 'KeyB') bell();
    if (e.code === 'KeyM') TRAVEL.open();
    if (e.code === 'KeyP') PHOTO.open();
    if (e.code === 'KeyT') setTod((G.tod + 1) % 4);
    if (e.code === 'Space') {
      jump();
      e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    keys[e.code] = 0;
    if (PHOTO.isOpen) PHOTO.key(e, false);
  });
  const letGo = () => {
    for (const k in keys) keys[k] = 0;
    hold.gas = hold.brake = hold.rev = false;
  };
  addEventListener('blur', letGo);
  const cv = $('c'),
    hold = { gas: false, brake: false, rev: false };
  function turn(dx, dy, k) {
    if (PHOTO.isOpen) return;
    const r = G.ride || G.gon || G.bike;
    if (G.bike) G.bike.looked = G.time;
    if (r) {
      r.yaw -= dx * k;
      r.pitch = clamp(r.pitch - dy * k, -1.2, 1.2);
    } else {
      G.p.yaw -= dx * k;
      G.p.pitch = clamp(G.p.pitch - dy * k, -1.45, 1.45);
    }
  }
  cv.addEventListener('pointerdown', (e) => {
    if (!G.started) return;
    if (e.pointerType === 'mouse') {
      // with ?tap the mouse stays free to point at things, and dragging looks round
      if (cv.requestPointerLock && !TAP) {
        try {
          const p = cv.requestPointerLock();
          p?.catch?.(() => {});
        } catch (_) {}
      }
      look = { id: e.pointerId, x: e.clientX, y: e.clientY };
      return;
    }
    const canStick = !G.ride || !G.ride.drive || G.ride.v.free;
    if (e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.35 && !stick && canStick) {
      stick = { id: e.pointerId, x: e.clientX, y: e.clientY };
      const s = $('stick');
      s.style.left = e.clientX + 'px';
      s.style.top = e.clientY + 'px';
      s.classList.add('on');
    } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  addEventListener('pointermove', (e) => {
    if (document.pointerLockElement === cv) {
      turn(e.movementX, e.movementY, 0.0022);
      return;
    }
    if (stick && e.pointerId === stick.id) {
      let dx = e.clientX - stick.x,
        dy = e.clientY - stick.y;
      const l = Math.hypot(dx, dy),
        R = 52;
      if (l > R) {
        dx *= R / l;
        dy *= R / l;
      }
      stick.dx = dx / R;
      stick.dy = dy / R;
      $('knob').style.transform = `translate(${dx}px,${dy}px)`;
    } else if (look && e.pointerId === look.id) {
      turn(e.clientX - look.x, e.clientY - look.y, 0.0052);
      look.x = e.clientX;
      look.y = e.clientY;
    }
  });
  const end = (e) => {
    if (stick?.id === e.pointerId) {
      stick = null;
      $('stick').classList.remove('on');
      $('knob').style.transform = '';
    }
    if (look?.id === e.pointerId) look = null;
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
  for (const k of ['gas', 'brake', 'rev']) {
    const b = $(k);
    b.addEventListener('pointerdown', (e) => {
      hold[k] = true;
      b.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    for (const x of ['pointerup', 'pointercancel', 'lostpointercapture'])
      b.addEventListener(x, () => {
        hold[k] = false;
      });
  }
  addEventListener('contextmenu', (e) => e.preventDefault());
  function readInput() {
    const K = (a, b) => (keys[a] || keys[b] ? 1 : 0);
    I.x = clamp(K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft') + (stick?.dx || 0), -1, 1);
    I.y = clamp(K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown') - (stick?.dy || 0), -1, 1);
    I.run = keys.ShiftLeft || keys.ShiftRight || (stick && Math.hypot(stick.dx || 0, stick.dy || 0) > 0.93);
    I.steer = I.x;
    const free = G.ride?.drive && G.ride.v.free,
      sp = G.ride?.v.v || 0,
      s = K('KeyS', 'ArrowDown');
    I.rev = hold.rev || (free && s && sp < 0.3);
    I.gas = hold.gas || !!K('KeyW', 'ArrowUp') || I.rev;
    I.brake = hold.brake || !!(s && !I.rev) || !!(G.bike && keys.Space);
  }

  /* ---------- player ---------- */
  function jump() {
    if (!G.ride && !G.gon && !G.bike && !METRO.inside && G.p.air < 0.05) G.p.vy = 4.6;
  }
  let bob = 0;
  function walk(dt) {
    const p = G.p,
      sp = I.run ? 7.2 : 3.6,
      fx = Math.sin(p.yaw),
      fz = Math.cos(p.yaw);
    let mx = fx * I.y - fz * I.x,
      mz = fz * I.y + fx * I.x;
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
    const st = Math.min(1, dt * 10);
    p.mx = lerp(p.mx || 0, mx * sp, st);
    p.mz = lerp(p.mz || 0, mz * sp, st);
    const n = Math.max(1, Math.ceil((Math.hypot(p.mx, p.mz) * dt) / 0.25));
    for (let i = 0; i < n; i++) {
      p.x += (p.mx * dt) / n;
      p.z += (p.mz * dt) / n;
      if (p.y > -1.2) pushOut(p, 0.38);
    }
    for (const v of fleet) {
      const [a, b] = v.toLocal(p.x, p.z),
        hl = v.S.L / 2 + 0.35,
        hw = v.S.hw + 0.4,
        y = v.yawAt(b);
      if (Math.abs(a) < hw && Math.abs(b) < hl) {
        if (a < -1 && v.door > 0.6 && inDoor(v, b, 0.1) && p.mx * Math.cos(y) - p.mz * Math.sin(y) > 0.25) {
          enter(v, -v.S.hw - 0.05, b, 0.35);
          return rideCam(dt);
        }
        const q = hl - Math.abs(b) < hw - Math.abs(a) ? v.local(a, Math.sign(b) * hl) : v.local(Math.sign(a) * hw, b);
        p.x = q.x;
        p.z = q.z;
      }
    }
    for (const c of cars)
      if (Math.abs(c.x - p.x) < 4 && Math.abs(c.z - p.z) < 4) {
        const k = Math.cos(c.yaw),
          q = Math.sin(c.yaw),
          u = (p.x - c.x) * k - (p.z - c.z) * q,
          w = (p.x - c.x) * q + (p.z - c.z) * k;
        if (Math.abs(u) < 1.15 && Math.abs(w) < 2.4) {
          const m = Math.sign(u || 1) * 1.15 - u;
          p.x += k * m;
          p.z -= q * m;
        }
      }
    if (p.top) {
      p.x = clamp(p.x, KT.cx - KT.hx + 1, KT.cx + KT.hx - 1);
      p.z = clamp(p.z, KT.cz - KT.hz + 1, KT.cz + KT.hz - 1);
    } else {
      keepIn(p, map);
      if (METRO.street(p)) return;
    }
    nearC = null;
    if (G.time > cabinWait) {
      let m = 4.6;
      for (const c of cabins)
        if (c.o.end && c.open > 0.7) {
          const d = Math.hypot(c.o.x - p.x, c.o.z - p.z);
          if (d < m) {
            m = d;
            nearC = c;
          }
        }
      if (nearC && m < 1.45) return enterCabin(nearC);
    }
    const g = groundAt(p.x, p.z, p.y);
    p.vy -= 13 * dt;
    p.y += p.vy * dt;
    if (p.y <= g || (p.vy <= 0 && p.y - g < 0.3)) {
      p.y = p.y < g ? Math.min(g, p.y + Math.max(0.02, dt * 7)) : g;
      p.vy = 0;
      p.air = 0;
    } else p.air = (p.air || 0) + dt;
    const v = Math.hypot(p.mx, p.mz);
    bob += v * dt * 1.9;
    const by = Math.abs(Math.sin(bob)) * 0.035 * Math.min(1, v / 3);
    cam.position.set(p.x, H(p.x, p.z) + p.y + 1.68 + by, p.z);
    cam.rotation.set(p.pitch, p.yaw + Math.PI, 0);
  }
  /* Riding. The player has a real position inside the cabin (r.lx, r.lz, metres from the middle of the
   vehicle) and walks around in it while it moves. r.mode is 'walk' or 'seat'; r.drive is the cab. */
  const EYE = 1.57;
  const inDoor = (v, z, m = 0) => v.g.userData.doorR.some((d) => z > d[0] + 0.16 - m && z < d[1] - 0.16 + m);
  function walkInside(dt) {
    const r = G.ride,
      v = r.v,
      H = v.S.L / 2,
      W = v.S.hw - 0.27; // how far from the middle you can stand
    if (r.mode === 'seat') {
      if (Math.hypot(I.x, I.y) > 0.5) stand();
      return;
    }
    const sp = I.run ? 2.7 : 1.75,
      fx = Math.sin(r.yaw),
      fz = Math.cos(r.yaw);
    let mx = fx * I.y - fz * I.x,
      mz = fz * I.y + fx * I.x;
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
    const k = Math.min(1, dt * 9);
    r.mx = lerp(r.mx, mx * sp, k);
    r.mz = lerp(r.mz, mz * sp, k);
    const n = Math.max(1, Math.ceil((Math.hypot(r.mx, r.mz) * dt) / 0.05)),
      R = 0.19,
      open = v.door > 0.6;
    for (let i = 0; i < n; i++) {
      r.lx += (r.mx * dt) / n;
      r.lz += (r.mz * dt) / n;
      for (const b of v.g.userData.walls) {
        const qx = clamp(r.lx, b[0], b[2]),
          qz = clamp(r.lz, b[1], b[3]),
          dx = r.lx - qx,
          dz = r.lz - qz,
          d = Math.hypot(dx, dz);
        if (d >= R) continue;
        if (d > 1e-5) {
          r.lx = qx + (dx / d) * R;
          r.lz = qz + (dz / d) * R;
        } else {
          const e = [r.lx - b[0], b[2] - r.lx, r.lz - b[1], b[3] - r.lz],
            m = Math.min(...e);
          if (m === e[0]) r.lx = b[0] - R;
          else if (m === e[1]) r.lx = b[2] + R;
          else if (m === e[2]) r.lz = b[1] - R;
          else r.lz = b[3] + R;
        }
      }
      r.lx = Math.min(r.lx, W);
      r.lz = clamp(r.lz, -H + 0.6, H - 1.2);
      if (r.lx < -W) {
        if (open && inDoor(v, r.lz, 0.06)) {
          if (r.lx < -W - 0.42) return stepOut();
        } else if (r.lx < -W - 0.17 && open)
          r.lz = clamp(
            r.lz,
            ...v.g.userData.doorR
              .reduce((a, d) => (Math.abs((d[0] + d[1]) / 2 - r.lz) < Math.abs((a[0] + a[1]) / 2 - r.lz) ? d : a))
              .map((q, j) => q + (j ? -0.12 : 0.12)),
          );
        else r.lx = -W;
      }
    }
    r.step += Math.hypot(r.mx, r.mz) * dt * 2.3;
  }
  /* ---------- the Kok-Tobe gondola ---------- */
  let nearC = null,
    cabinWait = 0;
  function enterCabin(c) {
    const p = G.p;
    let y = p.yaw - c.o.yaw;
    y = Math.atan2(Math.sin(y), Math.cos(y));
    const s = Math.sin(c.o.yaw),
      k = Math.cos(c.o.yaw),
      dx = p.x - c.o.x,
      dz = p.z - c.o.z;
    G.gon = {
      c,
      yaw: y,
      pitch: p.pitch,
      lx: 0,
      lz: 0,
      mx: 0,
      mz: 0,
      from: c.o.end,
      ease: 0.8,
      eye: [dx * k - dz * s, H(p.x, p.z) + p.y + 1.66 - c.o.y, dx * s + dz * k],
    };
    nearC = null;
    p.mx = p.mz = 0;
    toast(tr('gondola' + OLD), tr(c.o.end === 'A' ? 'gondola.up' : 'gondola.down'));
    G.sound('ding');
  }
  function leaveCabin() {
    const r = G.gon,
      o = r.c.o,
      p = G.p,
      s = Math.sin(o.yaw),
      k = Math.cos(o.yaw);
    G.gon = null;
    Object.assign(p, {
      x: o.x - KT.exit * k,
      z: o.z + KT.exit * s,
      top: o.end === 'B',
      vy: 0,
      yaw: o.yaw - Math.PI / 2,
      pitch: 0,
      mx: 0,
      mz: 0,
    });
    p.y = p.top ? KT.TOP : KERB;
    pushOut(p, 0.4);
    cabinWait = G.time + 4;
  }
  function cabinCam(dt) {
    const r = G.gon,
      o = r.c.o;
    if (Math.abs(I.x) + Math.abs(I.y) > 0.05) {
      const fx = Math.sin(r.yaw),
        fz = Math.cos(r.yaw);
      r.lx = clamp(r.lx + (fx * I.y - fz * I.x) * dt * 1.2, -KT.room[0], KT.room[0]);
      r.lz = clamp(r.lz + (fz * I.y + fx * I.x) * dt * 1.2, -KT.room[1], KT.room[1]);
    }
    const t = [r.lx, 1.6 - KT.HANG, r.lz],
      e = r.eye;
    r.ease = Math.max(0, r.ease - dt);
    const q = r.ease > 0 ? 1 - Math.exp(-dt * 8) : 1;
    for (let i = 0; i < 3; i++) e[i] = lerp(e[i], t[i], q);
    const s = Math.sin(o.yaw),
      k = Math.cos(o.yaw),
      x = o.x + e[0] * k + e[2] * s,
      z = o.z - e[0] * s + e[2] * k,
      sw = o.end ? 0 : Math.sin(G.time * 0.9) * 0.008;
    cam.position.set(x, o.y + e[1], z);
    cam.rotation.set(r.pitch, o.yaw + r.yaw + Math.PI, sw);
    G.p.x = x;
    G.p.z = z;
    if (o.end && o.end !== r.from && !r.told) {
      r.told = 1;
      toast(o.end === 'B' ? nameOf('koktobe') : tr('gondola.lower'), tr('gondola.at'));
      G.sound('ding');
    }
  }
  function rideCam(dt) {
    const r = G.ride,
      v = r.v,
      o = {},
      acc = clamp((v.v - (r.pv ?? v.v)) / Math.max(dt, 0.001), -4, 4);
    r.pv = v.v;
    r.lean = lerp(r.lean || 0, acc, Math.min(1, dt * 3));
    if (!r.drive && !r.out) walkInside(dt);
    if (!G.ride) return;
    if (r.out) {
      const d = 13 + v.S.L * 0.3,
        a = v.yaw + r.yaw,
        h = clamp(3.6 - r.pitch * 9, 1.2, 14);
      r.cy = r.cy === undefined ? a : r.cy + Math.atan2(Math.sin(a - r.cy), Math.cos(a - r.cy)) * Math.min(1, dt * 4);
      const x = v.x - Math.sin(r.cy) * d,
        z = v.z - Math.cos(r.cy) * d;
      cam.position.set(x, Math.max(H(x, z), v.y) + h, z);
      cam.lookAt(v.x, v.y + 2.2, v.z);
    } else {
      const s = Math.min(1, Math.abs(v.v) / 6),
        t = r.drive
          ? v.S.eye
          : r.mode === 'seat'
            ? [r.seat[0], v.S.floor + 1.16, r.seat[1] + 0.02]
            : [
                r.lx,
                v.S.floor +
                  EYE -
                  clamp((-v.S.hw + 0.23 - r.lx) * v.S.floor, 0, v.S.floor * 0.5) +
                  Math.abs(Math.sin(r.step)) * 0.025,
                r.lz,
              ];
      r.ease = Math.max(0, r.ease - dt);
      const k = r.ease > 0 ? 1 - Math.exp(-dt * 9) : 1;
      for (let i = 0; i < 3; i++) r.eye[i] = lerp(r.eye[i], t[i], k);
      v.local(r.eye[0] + Math.sin(G.time * 2.1) * 0.008 * s, r.eye[2] - r.lean * 0.02, o);
      cam.position.set(o.x, v.y + r.eye[1] + r.eye[2] * v.gradeAt(r.eye[2]) + Math.sin(G.time * 17) * 0.004 * s, o.z);
      cam.rotation.set(
        r.pitch + Math.atan(v.gradeAt(r.eye[2])) * Math.cos(r.yaw),
        v.yawAt(r.eye[2]) + r.yaw + Math.PI,
        Math.sin(G.time * 1.7) * 0.005 * s,
      );
      if (!look && !document.pointerLockElement && r.drive) r.yaw *= Math.exp(-dt * 1.2);
    }
    v.local(r.lx, r.lz, o);
    G.p.x = o.x;
    G.p.z = o.z;
  }
  /* walking in through an open door, or stepping in with the button */
  function enter(v, lx, lz, ease) {
    leaveBike(G, false);
    const p = G.p,
      [a, b] = v.toLocal(p.x, p.z),
      vy = v.yawAt(lz),
      c = Math.cos(vy),
      s = Math.sin(vy),
      vx = p.mx || 0,
      vz = p.mz || 0;
    let y = p.yaw - vy;
    y = Math.atan2(Math.sin(y), Math.cos(y));
    G.ride = {
      v,
      mode: 'walk',
      drive: false,
      out: false,
      yaw: y,
      pitch: p.pitch,
      lx,
      lz,
      mx: vx * c - vz * s,
      mz: vx * s + vz * c,
      step: 0,
      eye: [a, p.y + 1.68, b],
      ease,
      seat: null,
    };
    p.mx = p.mz = 0;
    v.req = null;
    toast(tr('aboard', { n: v.path.low }), tr(touch ? 'aboard.touch' : 'aboard.keys'));
    if (!G.rides[v.kind]) {
      G.rides[v.kind] = 1;
      save();
    }
  }
  function board(v, drive) {
    const [, b] = v.toLocal(G.p.x, G.p.z),
      z = v.g.userData.doorZ.reduce((a, q) => (Math.abs(q - b) < Math.abs(a - b) ? q : a));
    enter(v, -0.6, z, 0.7);
    G.ride.mx = G.ride.mz = 0;
    if (drive) takeCab();
  }
  function stepOut() {
    const r = G.ride,
      v = r.v,
      o = v.local(Math.min(r.lx, -v.S.hw - 0.47), r.lz),
      p = G.p,
      y = v.yawAt(r.lz),
      c = Math.cos(y),
      s = Math.sin(y);
    if (r.drive) v.release();
    Object.assign(p, {
      x: o.x,
      z: o.z,
      y: 0.5,
      vy: 0,
      yaw: y + r.yaw,
      pitch: r.pitch,
      mx: r.mx * c + r.mz * s,
      mz: -r.mx * s + r.mz * c,
      air: 0.1,
    });
    v.hide = null;
    v.showPax();
    G.ride = null;
    const here = label(streetAt(p.x, p.z) || 'city');
    toast(here.name, tr('out'), undefined, here.other);
  }
  /* the button walks you out through the nearest door */
  function leave() {
    const r = G.ride,
      v = r.v;
    if (r.drive) {
      r.drive = false;
      v.release();
      r.lz = v.S.L / 2 - 2.9;
    }
    r.lz = v.g.userData.doorZ.reduce((a, z) => (Math.abs(z - r.lz) < Math.abs(a - r.lz) ? z : a), 99);
    r.lx = -v.S.hw - 0.25;
    if (r.mode === 'seat' || Math.abs(r.yaw) < 9) r.yaw = -Math.PI / 2;
    r.pitch = 0;
    r.mx = -1;
    r.mz = 0;
    stepOut();
  }
  function freeSeat() {
    const r = G.ride;
    if (!r || r.drive || r.mode === 'seat') return null;
    let s = null,
      m = 1.15;
    r.v.g.userData.seats.forEach((q, i) => {
      if (i < MAXPAX && i < r.v.pax) return;
      const d = Math.hypot(q[0] - r.lx, q[1] - r.lz);
      if (d < m) {
        m = d;
        s = q;
      }
    });
    return s;
  }
  function sit() {
    const r = G.ride;
    if (!r || r.drive) return;
    if (r.mode === 'seat') return stand();
    const s = freeSeat();
    if (!s) return;
    r.mode = 'seat';
    r.seat = s;
    r.ease = 0.8;
    r.mx = r.mz = 0;
    r.v.hide = s;
    r.v.showPax();
    r.lx = s[0];
    r.lz = s[1];
  }
  function stand() {
    const r = G.ride;
    r.mode = 'walk';
    r.ease = 0.5;
    r.lx = -0.18;
    r.lz = Math.min(r.lz, r.v.S.L / 2 - 2.95);
    r.seat = null;
    r.v.hide = null;
    r.v.showPax();
  }
  function takeCab() {
    const r = G.ride;
    if (r.mode === 'seat') stand();
    r.drive = true;
    r.yaw = 0;
    r.pitch = -0.1; // the road, and the top of the dashboard
    r.ease = 0.8;
    r.v.takeOver();
    toast(tr('driving', { n: r.v.path.low }), tr(r.v.free ? 'driving.free' : 'driving.line'));
  }
  function leaveCab() {
    const r = G.ride,
      v = r.v;
    r.drive = false;
    v.release();
    r.lx = -0.35;
    r.lz = v.S.L / 2 - 2.95;
    r.ease = 0.8;
    r.yaw = 0;
    toast(tr('autopilot'), tr('next', { n: v.next.name }));
  }
  /* the driver holds the doors a little for someone in the doorway or hurrying to it */
  G.atDoor = (v) => {
    const r = G.ride;
    if (r) return r.v === v && r.lx < -0.85;
    const [a, b] = v.toLocal(G.p.x, G.p.z);
    if (v.waved) return Math.abs(a) < 16 && Math.abs(b) < v.S.L / 2 + 26; // whoever waved is waited for from farther off
    return a < -1 && a > -8 && Math.abs(b) < v.S.L / 2 + 3;
  };
  /* nobody blocks a line for ever: who stands before shut doors for long is walked out of the way, to the kerb if they can */
  G.aside = (v, dt) => {
    const p = G.p,
      a = (p.x - v.x) * Math.cos(v.yaw) - (p.z - v.z) * Math.sin(v.yaw),
      k = (a > 0.5 ? 1 : -1) * (v.stuck > 17 ? -1 : 1) * 1.4 * dt;
    p.x += Math.cos(v.yaw) * k;
    p.z -= Math.sin(v.yaw) * k;
    pushOut(p, 0.38);
  };
  G.halt = (v) => {
    G.sound('door', v);
    if (G.ride?.v === v) toast(tr('doors.open'), tr('doors.here'));
  };
  let nearV = null,
    nearB = null,
    waveV = null, // the vehicle that a tap would stop,
    waveS = 0; // and the metre of its line where the player stands
  function act(i) {
    if (!G.started) return;
    if (METRO.inside) return METRO.act(i);
    const r = G.ride;
    if (G.gon) {
      if (i === 0) G.gon.c.o.end ? leaveCabin() : toast(tr('gondola.view'), tr('gondola.view.text'));
      return;
    }
    if (G.bike) {
      if (i === 0) G.bike.stop = true; // brakes, then steps off
      if (i === 1) ring(G);
      return;
    }
    if (i === 0 && nearC && !r) return enterCabin(nearC);
    if (!r) {
      if (i === 0 && nearV) board(nearV);
      else if (i === 1 && nearV) board(nearV, true);
      else if (i === 0 && waveV) G.wave();
      else if (nearB && i === (waveV ? 1 : 0)) mount(nearB);
      return;
    }
    if (i === 0) {
      const v = r.v;
      if (v.door > 0.5) leave();
      else if (r.drive) toast(tr(Math.abs(v.v) > 0.4 ? 'moving' : 'doors.closed'), tr('doors.first'));
      else if (v.dwell > 0) toast(tr('doors.closing'), tr('doors.again'));
      else {
        v.req = 'ask';
        toast(tr('heard'), v.path.ahead(v.s, v.next.s) < 40 ? tr('heard.at', { n: v.next.name }) : tr('heard.soon'));
        G.sound('ding');
      }
    }
    if (i === 1) r.drive ? leaveCab() : takeCab();
    if (i === 2) {
      r.out = !r.out;
      r.yaw = 0;
      r.pitch = 0;
      r.cy = undefined;
    }
    if (i === 3) sit();
  }
  function mount(o) {
    take(o, G);
    nearB = null;
    toast(tr('on.' + o.k), tr(touch ? 'on.touch' : 'on.keys'));
    if (!G.rides[o.k]) {
      G.rides[o.k] = 1;
      save();
    }
  }
  function cycling(dt) {
    const b = G.bike,
      free = !look && G.time - (b.looked ?? -9) > 1.2;
    if (rideBike(dt, G, cam, free) === 'off' && leaveBike(G) === 'docked') {
      toast(tr('docked'), '');
      G.sound('ding');
    }
  }
  function doors() {
    const r = G.ride;
    if (!r?.drive) return;
    const v = r.v;
    if (Math.abs(v.v) > 0.4) return toast(tr('doors.shut'), '');
    v.v = 0;
    v.doorT = v.doorT ? 0 : 1;
    if (!v.doorT) return; // shutting is heard by itself, in sound.js
    G.sound('door', v);
    let s = null,
      m = 11;
    for (const q of v.path.stops) {
      const d = Math.hypot(q.x - v.x, q.z - v.z);
      if (d < m) {
        m = d;
        s = q;
      }
    }
    if (!s && v.free)
      for (const q of stops)
        if (q.path.line === 'bus') {
          const d = Math.hypot(q.x - v.x, q.z - v.z);
          if (d < m) {
            m = d;
            s = q;
          }
        }
    if (!s) return toast(tr('nostop'), tr('nostop.text'));
    if (s === v.served) return;
    v.served = s;
    const off = Math.min(v.pax, 1 + ((rnd() * 3) | 0)),
      on = Math.min(MAXPAX - v.pax + off, s.wait);
    v.pax += on - off;
    s.wait = Math.max(0, s.wait - on);
    const neat = m < 2.5;
    G.fares += on * (neat ? 2 : 1);
    setTimeout(() => v.showPax(), 700);
    toast(s.name, tr(neat ? 'served.neat' : 'served', { on, off }));
    G.sound('ding');
    save();
  }
  function bell() {
    const r = G.ride;
    if (G.bike) return ring(G);
    if (r?.drive) G.sound(r.v.kind === 'tram' ? 'bell' : 'horn', r.v);
  }
  G.arrive = (v, s) => {
    G.sound('door', v);
    if (G.ride?.v === v) {
      toast(s.name, tr('doors.stop'), undefined, s.other);
      G.sound('ding');
    }
  };
  G.depart = (v) => {
    if (G.ride?.v === v) toast(tr('nextstop'), v.next.name);
  };

  /* ---------- waving, and finding the door ---------- */
  const SOON = 15, // seconds before a vehicle comes by that it can be waved down
    REACH = 13, // metres to the side from where one gets to its doors in time
    ACROSS = 32, // and from where it is still seen, on the other side of a wide street
    DOORS = 25; // metres from which open doors are pointed out
  let here = null; // where the lines pass the player: worked out again when they have moved
  function linesHere() {
    const p = G.p;
    if (here && Math.hypot(here.x - p.x, here.z - p.z) < 0.7) return here;
    here = { x: p.x, z: p.z, by: new Map() };
    for (const l of paths) {
      const by = [];
      for (const s of l.passes(p.x, p.z, ACROSS)) {
        const off = l.aside(s, p.x, p.z);
        if (off > -REACH && off < Math.max(REACH, l.kerb(s) + 3)) by.push({ s, reach: true });
        else if (openTo(l.p[s])) by.push({ s, reach: false });
      }
      if (by.length) here.by.set(l, by);
    }
    return here;
  }
  /* no building between the player and that place: it is the same street */
  const _q = {};
  function openTo([x, z]) {
    const p = G.p,
      n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 3);
    for (let i = 1; i < n; i++) {
      _q.x = lerp(p.x, x, i / n);
      _q.z = lerp(p.z, z, i / n);
      if (city?.pushOut(_q, 0.1)) return false;
    }
    return true;
  }
  /* what comes by the player next: { v, s, t seconds, how: 'wave', 'stop' (it halts here anyway) or 'across' } */
  function nextBy() {
    const at = linesHere().by;
    let best = null;
    for (const v of fleet) {
      const by = at.get(v.path);
      if (!by || v.free || v.driver || v.req) continue;
      const L = v.path;
      for (const { s, reach } of by) {
        let d = L.ahead(v.s, s);
        if (d > L.len - 3) d = 0; // just here
        if (d > 260 || (v.dwell > 0 && d < BESIDE) || !guide.wants(v, s)) continue;
        const t = d && comingIn(v, s, G.time);
        if (t > (v === waveV ? 60 : SOON)) continue; // once offered it stays, also when a signal turns red
        const e = v.dwell > 0 ? 1e9 : L.ahead(v.s, v.next.s),
          how = !reach ? 'across' : Math.abs(e - d) <= BESIDE ? 'stop' : 'wave';
        // the one offered stays until it has gone by; one that can be caught goes before one across the street
        const rank = (v === waveV && how === 'wave' ? 0 : reach ? 100 : 200) + t;
        if (!best || rank < best.rank) best = { v, s, t, how, rank };
      }
    }
    return best;
  }
  G.wave = () => {
    if (!waveV) return null;
    const v = waveV;
    v.wave(waveS);
    waveV = null;
    G.sound('ding');
    hud();
    return v;
  };
  const low = (v) => (v.path || v).low,
    side = (x, z) => {
      // which way that is for somebody who looks along G.p.yaw, in words and as an angle, clockwise
      const a = Math.atan2(x - G.p.x, z - G.p.z) - G.p.yaw,
        c = Math.cos(a),
        r = -Math.sin(a);
      const to = r > 0 ? 'right' : 'left';
      return [tr('way.' + (c > 0.93 ? 'straight' : c > 0.5 ? 'ahead.' + to : c < -0.7 ? 'behind' : to)), -a];
    };
  /* yellow arrows on the ground in front of open doors */
  const mats = (() => {
    const g = new THREE.BufferGeometry(),
      p = [];
    for (const x of [-0.62, 0]) {
      // a chevron that points along x, into the door
      const q = [[0, -0.6], [0.24, -0.6], [0.6, 0], [0.36, 0], [0.24, 0.6], [0, 0.6]]; // prettier-ignore
      for (const [a, b, c] of [
        [0, 3, 1],
        [3, 2, 1],
        [3, 5, 4],
        [3, 4, 2],
      ])
        // prettier-ignore
        for (const i of [a, b, c]) p.push(x + q[i][0], 0, q[i][1]);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    const m = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({
        color: 0xffc62e,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -8,
        side: THREE.DoubleSide,
      }),
      4,
    );
    m.name = 'mats';
    m.count = 0;
    m.frustumCulled = false;
    world.add(m);
    return m;
  })();
  let matted = null;
  function layMats(v) {
    mats.visible = !!v;
    if (v === matted) return;
    matted = v;
    mats.count = 0;
    if (!v) return;
    for (const z of v.g.userData.doorZ.slice(0, 4)) {
      const q = v.local(-v.S.hw - 0.95, z);
      X4.compose(
        P3.set(q.x, H(q.x, q.z) + groundAt(q.x, q.z) + 0.04, q.z),
        QQ.setFromAxisAngle(UP, v.yawAt(z)),
        S3.setScalar(1),
      );
      mats.setMatrixAt(mats.count++, X4);
    }
    mats.instanceMatrix.needsUpdate = true;
  }
  /* the nearest vehicle that stands with open doors, and the door to walk to */
  function openDoors() {
    let best = null,
      m = DOORS;
    for (const v of fleet) {
      if (!v.doorT || v.door < 0.3 || v.driver || Math.hypot(v.x - G.p.x, v.z - G.p.z) > DOORS + 16) continue;
      const q = v.doorTo(G.p.x, G.p.z);
      if (q.d < m) {
        m = q.d;
        best = q;
      }
    }
    return best;
  }
  /* the dark card above the buttons: what is coming, what it does, where the doors are */
  function tip(c) {
    let a = '',
      b = '',
      turned = null;
    const called = fleet.find((v) => v.req === 'wave'),
      open = openDoors(),
      stuck = fleet.find((v) => v.stuck > 4) || cars.find((c) => c.stuck > 4),
      secs = (t) => (t < 1.5 ? tr('here') : tr('s', { n: Math.round(t) }));
    layMats(open?.v);
    if (stuck) {
      a = stuck.S ? tr('inway', { n: low(stuck) }) : tr('inway.cars');
      b = tr('inway.text');
    } else if (nearV) {
      // at a stop the card says "here now" already, and the button what to do
      if (!departures(G.p.x, G.p.z)) [a, b] = [tr('doors.open'), tr('arrows')];
    } else if (open) {
      const [off] = open.v.toLocal(G.p.x, G.p.z),
        [way, turn] = side(open.x, open.z);
      a = tr('open.of', { n: low(open.v) });
      const d = tr('m', { n: Math.round(open.d) });
      b = off > open.v.S.hw ? tr('open.round', { d }) : tr('open.way', { d, way });
      turned = turn;
    } else if (called) {
      a = tr('foryou', { n: called.path.name });
      const t = comingIn(called, called.call, G.time);
      b = `${t < 40 ? secs(t) + ' · ' : ''}${tr(on('road', G.p.x, G.p.z) ? 'foryou.road' : 'foryou.wait')}`;
    } else if (c && c.how !== 'wave') {
      a = `${c.v.path.name} · ${secs(c.t)}`;
      b = tr(c.how === 'stop' ? 'nowave' : 'across');
    }
    // while the guide leads, its banner says where to go and when to get in; only what it cannot know is added
    show('tip', !!a && (!guide.leads || !!stuck || !!called));
    if (!a) return;
    txt('tipa', a);
    txt('tipb', b);
    show('tipi', turned !== null);
    if (turned !== null) $('tipi').style.transform = `rotate(${Math.round((turned * 180) / Math.PI / 5) * 5}deg)`;
  }

  /* ---------- the first minute ---------- */
  let told = null; // the message that sends the player to a stop, until it has been shown
  function firstStop() {
    let q = null,
      m = 450;
    for (const s of stops) {
      const d = Math.hypot(s.sx - G.p.x, s.sz - G.p.z);
      if (d < m) {
        m = d;
        q = s;
      }
    }
    if (!q) return;
    const names = q.group.map((s, i) => (i ? low(s.path) : s.path.name)),
      street = streetAt(q.x, q.z);
    toast(
      tr('first', { d: tr('m', { n: Math.round(m) }), way: side(q.sx, q.sz)[0] }),
      tr(names.length > 1 ? 'first.n' : 'first.1', { n: names.join(tr('and')) }) +
        (street ? tr('first.street', { n: nameOf(street, 'full') }) : '') +
        '. ' +
        tr(touch ? 'first.touch' : 'first.keys'),
      9000,
    );
  }
  function firstMinute() {
    const walking = !G.ride && !G.gon && !G.bike && !G.p.top;
    if (told !== null && G.time > told) {
      told = null;
      if (walking) firstStop();
    } else if (told === null && !G.taught.wave && walking && G.time > quietAt && (waveV || G.time > G.began + 40)) {
      G.taught.wave = 1;
      toast(waveV ? tr('teach.now', { n: low(waveV) }) : tr('teach'), tr(touch ? 'teach.touch' : 'teach.keys'), 8000);
      save();
    }
  }

  /* ---------- messages, save ---------- */
  let tT,
    quietAt = 0; // game time from which no message is up any more
  /* a in large letters, b below; other: the second name of the place in a */
  function toast(a, b, ms = 4200, other = '') {
    $('tA').textContent = a;
    txt('tO', other);
    show('tO', !!other);
    $('tB').textContent = b || '';
    $('toast').classList.add('on');
    clearTimeout(tT);
    tT = setTimeout(() => $('toast').classList.remove('on'), ms);
    quietAt = G.time + ms / 1000;
  }
  const state = () => ({
    stamps: G.stamps,
    rides: G.rides,
    taught: G.taught,
    fares: G.fares,
    tod: G.tod,
    winter: G.winter,
    rain: G.rain,
    p: [G.p.x, G.p.z, G.p.yaw],
  });
  function save() {
    try {
      localStorage.setItem(SAVE, JSON.stringify(state()));
    } catch (e) {}
    count();
  }
  const LINED = ['tram', 'trolley', 'bus'];
  G.taught = {}; // lessons given once: wave
  function load(d) {
    if (!d) return;
    Object.assign(G, { stamps: d.stamps || {}, rides: d.rides || {}, fares: d.fares | 0 });
    // who has been on board before needs no lesson in waving
    G.taught = d.taught || (LINED.some((k) => G.rides[k]) ? { wave: 1 } : {});
    if (d.tod >= 0) G.tod = d.tod;
    G.winter = !!d.winter;
    G.rain = !!d.rain && !d.winter;
    count();
  }
  function count() {
    const n = LANDMARKS.filter((l) => G.stamps[l.id]).length;
    $('cnt').textContent = tr('places', { n, all: LANDMARKS.length });
    $('fare').textContent = G.fares ? tr('fares', { n: G.fares }) : '';
  }

  /* ---------- map ---------- */
  const MS = touch ? 0.4 : 0.55, // map pixels per metre
    mapC = document.createElement('canvas');
  mapC.width = (map.x1 - map.x0) * MS;
  mapC.height = (map.z1 - map.z0) * MS;
  const mx = (x) => (x - map.x0) * MS,
    mz = (z) => (z - map.z0) * MS;
  function drawBase() {
    const g = mapC.getContext('2d'),
      trace = (p, close) => {
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) i ? g.lineTo(mx(p[i]), mz(p[i + 1])) : g.moveTo(mx(p[i]), mz(p[i + 1]));
        if (close) g.closePath();
      };
    g.fillStyle = '#efe6d2';
    g.fillRect(0, 0, mapC.width, mapC.height);
    for (const [k, c] of [
      ['green', '#a9cb86'],
      ['water', '#5fb3cf'],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      for (const p of map[k] || []) {
        for (let i = 0; i < p.length; i += 2)
          i ? g.lineTo(mx(p[i] / 10), mz(p[i + 1] / 10)) : g.moveTo(mx(p[0] / 10), mz(p[1] / 10));
        g.closePath();
      }
      g.fill('evenodd'); // a ring inside another is a hole
    }
    g.lineCap = g.lineJoin = 'round';
    for (const [grow, c] of [
      [3, '#cdbf9f'],
      [0, '#fffdf6'],
    ])
      for (const s of map.roads) {
        g.strokeStyle = c;
        g.lineWidth = Math.max(1.2, s.w * MS) + grow * MS * 1.6;
        trace(s.p);
        g.stroke();
      }
    for (const p of paths) {
      g.strokeStyle = p.S.color;
      g.lineWidth = 2.4;
      trace(p.p.filter((_, i) => i % 6 === 0).flat(), true);
      g.stroke();
    }
    METRO.drawMap(g, mx, mz);
    mapBikes(g, mx, mz);
    g.strokeStyle = KINDS.gondola.color;
    g.setLineDash([8, 6]);
    trace([...KT.A, ...KT.B]);
    g.stroke();
    g.setLineDash([]);
    for (const s of stops) {
      g.fillStyle = '#fff';
      g.strokeStyle = s.path.S.color;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(mx(s.x), mz(s.z), 3, 0, 7);
      g.fill();
      g.stroke();
    }
  }
  /* which way the player looks, as an angle on the map */
  const facing = () =>
    METRO.inside
      ? METRO.yaw
      : G.gon
        ? G.gon.c.o.yaw + G.gon.yaw
        : G.ride
          ? G.ride.v.yaw + (G.ride.out ? 0 : G.ride.yaw)
          : G.p.yaw;
  function mini() {
    const c = $('mini'),
      g = c.getContext('2d'),
      w = c.width,
      k = 1.35 / MS;
    g.save();
    g.clearRect(0, 0, w, w);
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2, 0, 7);
    g.clip();
    g.fillStyle = '#d9d2bf';
    g.fillRect(0, 0, w, w);
    g.translate(w / 2, w / 2);
    const yaw = facing();
    g.rotate(yaw - Math.PI);
    g.scale(k, k);
    g.drawImage(mapC, -mx(G.p.x), -mz(G.p.z));
    guide.draw(g, mx, mz, mx(G.p.x), mz(G.p.z), k);
    for (const v of fleet) {
      g.fillStyle = v.S.color;
      g.strokeStyle = '#fff';
      g.lineWidth = 2 / k;
      g.beginPath();
      g.arc(mx(v.x) - mx(G.p.x), mz(v.z) - mz(G.p.z), 6 / k, 0, 7);
      g.fill();
      g.stroke();
    }
    METRO.signs(g, mx, mz, 8 / k, Math.PI - yaw, mx(G.p.x), mz(G.p.z), w / k);
    for (const l of LANDMARKS) {
      g.fillStyle = G.stamps[l.id] ? '#2f7d5b' : '#1f2a30';
      g.save();
      g.translate(mx(l.x) - mx(G.p.x), mz(l.z) - mz(G.p.z));
      g.rotate(Math.PI / 4);
      g.fillRect(-4.5 / k, -4.5 / k, 9 / k, 9 / k);
      g.restore();
    }
    g.restore();
    g.fillStyle = '#1f2a30';
    g.strokeStyle = '#fff';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w / 2, w / 2 - 11);
    g.lineTo(w / 2 + 8, w / 2 + 8);
    g.lineTo(w / 2, w / 2 + 3);
    g.lineTo(w / 2 - 8, w / 2 + 8);
    g.closePath();
    g.stroke();
    g.fill();
  }
  /* Puts the player down at an exact place, whatever is there: for tools and tests. In the game every jump goes through
     arriveAt() in arrive.js, which first finds a place where one can stand, and then calls this. */
  function go(l) {
    leaveBike(G, false);
    if (G.ride) {
      if (G.ride.drive) G.ride.v.release();
      G.ride.v.hide = null;
      G.ride.v.showPax();
      G.ride = null;
    }
    G.gon = null;
    nearC = null;
    METRO.quit();
    Object.assign(G.p, {
      top: !!l.top,
      x: l.sx,
      z: l.sz,
      y: l.top ? KT.TOP + 0.1 : KERB + 0.1,
      vy: 0,
      yaw: l.yaw,
      pitch: l.pitch ?? 0.12,
      mx: 0,
      mz: 0,
    });
    cam.position.set(l.sx, H(l.sx, l.sz) + G.p.y + 1.68, l.sz);
    settle();
    pushOut(G.p, 0.4);
  }
  /* posts and trunks near a place, as [x, z, radius]: the player neither lands in one nor looks at its back */
  function sticks(x, z, r) {
    const out = [];
    for (const [n, w] of [
      ['trunk0', 0.35],
      ['trunk1', 0.35],
      ['trunk2', 0.35],
      ['lamp', 0.15],
      ['lantern', 0.15],
      ['signal', 0.15],
      ['bin', 0.3],
    ])
      for (const l of pools.all[n].lists.values())
        for (let i = 12; i < l.n * 16; i += 16)
          if (Math.abs(l.m[i] - x) < r && Math.abs(l.m[i + 2] - z) < r) out.push([l.m[i], l.m[i + 2], w]);
    for (const q of [...linePoles, ...plates()])
      if (Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r) out.push([q[0], q[1], 0.12]);
    return out;
  }
  G.travel = TRAVEL;
  G.photo = PHOTO;
  G.arriveAt = arriveAt;

  /* ---------- the name of a sight ---------- */
  /* comes up when somebody walks up to its walls, and again after they have been well away from it; from a tram only the
     first time, and closer by */
  const FRONT = 25,
    GONE = 150,
    named = new Set(); // sights whose name has been shown since the player came
  let settled = false;
  function nameCard(p, riding) {
    if (METRO.inside) return;
    let best = null,
      m = FRONT;
    for (const l of LANDMARKS) {
      const d = nearSight(l, p.x, p.z);
      if (d > GONE) named.delete(l);
      else if (!settled && G.stamps[l.id]) named.add(l); // where the last visit ended
      if (d > (riding ? 15 : FRONT) || named.has(l) || (riding && G.stamps[l.id])) continue;
      if (d < m) {
        m = d;
        best = l;
      }
    }
    settled = true;
    if (!best || G.time < G.told) return;
    named.add(best);
    const first = !G.stamps[best.id];
    G.stamps[best.id] = 1;
    toast(best.n, best.t, undefined, best.o);
    if (!first) return;
    G.sound('stamp');
    save();
  }
  /* whoever comes from the map has just read the name */
  G.nameShown = (id) => {
    const l = LANDMARKS.find((l) => l.id === id);
    if (!l) return;
    named.add(l);
    if (G.stamps[id]) return;
    G.stamps[id] = 1;
    save();
  };

  /* ---------- HUD ---------- */
  const show = (id, on) => seen($(id), on),
    txt = (id, t) => say($(id), t);
  const twoLines = (id, a, b) => {
    const e = $(id),
      t = a + (b ? '\n' + b : '');
    if (e.dataset.t === t && e.textContent) return;
    e.dataset.t = t;
    e.textContent = a;
    if (!b) return;
    const s = document.createElement('small');
    s.textContent = b;
    e.append(s);
  };
  function hud() {
    guide.hud();
    if (METRO.inside) {
      show('tip', false);
      METRO.hud({ show, txt, timetable });
      return mini();
    }
    const p = G.p,
      hill = p.top || G.gon || onPad(p.x, p.z), // by cabin, or on foot up the slope
      s = hill ? '' : streetAt(p.x, p.z),
      r = G.ride;
    if (hill) {
      txt('st', nameOf('koktobe'));
      txt('st2', tr(G.gon ? 'gondola.it' + OLD : 'gondola.park'));
    } else if (s) {
      const n = label(s);
      txt('st', n.name);
      txt('st2', n.other);
    }
    nearV = null;
    if (!r && !G.gon && !G.bike && !p.top) {
      let m = 4.2;
      for (const v of fleet) {
        if (v.door < 0.5) continue;
        const [a, b] = v.toLocal(p.x, p.z),
          d = Math.max(0, Math.abs(b) - v.S.L / 2) + Math.max(0, Math.abs(a) - v.S.hw);
        if (d < m) {
          m = d;
          nearV = v;
        }
      }
    }
    nearB = r || G.gon || G.bike || nearC ? null : reachBike(G);
    const walks = !r && !G.gon && !G.bike && !p.top && !nearC,
      next = walks && !nearV && !fleet.some((v) => v.req === 'wave' || (v.waved && v.door > 0.6)) ? nextBy() : null;
    waveV = next?.how === 'wave' ? next.v : null;
    waveS = next?.s;
    if (walks) tip(next);
    else {
      show('tip', false);
      layMats(null);
    }
    let a0 = '',
      a1 = '',
      a0b = ''; // a second, smaller line on the button
    if (r) {
      a0 = r.v.door > 0.5 ? tr('stepoff') : r.drive ? '' : tr(r.v.req ? 'stopping' : 'stophere');
      a1 = tr(r.drive ? 'leavecab' : 'drive');
    } else if (waveV) {
      a0 = tr('wave', { n: low(waveV), t: next.t < 1.5 ? tr('now') : tr('s', { n: Math.round(next.t) }) });
      a0b = tr('wave.any', { to: tr('to', { n: nameOf(waveV.path.bound(waveS)) }) });
      if (nearB) a1 = offer(nearB);
    } else if (nearV) {
      a0 = tr('board', { n: low(nearV) });
      a1 = tr('board.drive');
    } else if (nearB) a0 = offer(nearB);
    if (G.bike) {
      a0 = tr('getoff');
      a1 = tr('bell');
    }
    if (G.gon) a0 = G.gon.c.o.end ? tr('stepout') : '';
    else if (!r && nearC) {
      a0 = tr('gondola.board' + OLD);
      a1 = '';
    }
    twoLines('a0', a0, a0b);
    txt('a1', a1);
    show('a0', !!a0);
    show('a1', !!a1);
    show('a2', !!r);
    show('cab', !!(r && r.drive));
    show('rev', !!(r && r.drive && r.v.free));
    show('jump', !r && !G.gon && !G.bike && touch);
    show('stick', !r || (!r.out && !r.drive) || (r.drive && r.v.free));
    $('a0').classList.toggle('dim', !!r && !!r.v.req);
    const fs = r && !r.drive && !r.out && (r.mode === 'seat' ? tr('standup') : freeSeat() ? tr('sit') : '');
    txt('a3', fs || '');
    show('a3', !!fs);
    let board = '';
    if (r) {
      const v = r.v,
        d = v.free ? 0 : Math.round(v.path.ahead(v.s, v.next.s));
      if (r.drive && !v.free && d > v.path.len - 9) board = tr('at.stop', { n: v.next.name });
      else if (r.drive && !v.free) {
        if (d < 1.5 && v.served === v.next) v.pickNext(14);
        board = tr('at.way', { n: v.next.name, d: tr('m', { n: d }) });
      } else if (v.free) {
        let m = 1e9,
          q;
        for (const s of stops)
          if (s.path.line === 'bus' && s !== v.served) {
            const e = Math.hypot(s.x - v.x, s.z - v.z);
            if (e < m) {
              m = e;
              q = s;
            }
          }
        board = tr('at.nearest', { n: q.name, d: tr('m', { n: Math.round(m) }) });
      } else if (v.dwell > 0 && v.extra) board = tr('stopped'); // the rest is on the strip
      txt('spd', speed(v.v));
      if (r.drive && !v.free && v.served === v.next && v.doorT === 0 && v.v > 1) v.pickNext(14);
    } else if (G.gon) {
      const o = G.gon.c.o,
        up = o.up ?? o.yaw === KT.yaw,
        left = Math.max(0, up ? KT.L - o.w : o.w);
      board = o.end
        ? o.end === 'B'
          ? tr('gondola.station', { n: nameOf('koktobe') })
          : tr('gondola.lower')
        : tr('gondola.in', {
            n: up ? nameOf('koktobe') : tr('gondola.lower'),
            t: tr('s', { n: Math.round((left / KT.speed + 12) / 5) * 5 }),
            h: tr('high', { n: Math.round(cam.position.y - H(...KT.A)) }),
          });
    } else if (G.bike) board = speed(G.bike.v);
    else {
      timetable(p.top ? null : departures(p.x, p.z));
    }
    if (r || G.gon || G.bike) timetable(null);
    txt('board', board);
    show('board', !!board);
    if (G.started) nameCard(p, r || G.gon);
    if (G.started) firstMinute();
    mini();
  }

  /* ---------- reflections: sky, mountains and a hazy ring of town, seen in glass, water and paint ---------- */
  const cubeRT = new THREE.WebGLCubeRenderTarget(touch ? 128 : 256, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      type: THREE.HalfFloatType,
    }),
    cube = new THREE.CubeCamera(1, 6000, cubeRT);
  cube.position.set(0, 12, 0);
  scene.add(cube);
  const townM = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      transparent: true,
      map: canvasTex(2048, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        for (let x = 0; x < w;) {
          const a = 40 + rt() * 70,
            t = 70 + rt() * 62;
          g.fillStyle = ['#c9a878', '#b78e7a', '#9aa486', '#cbbd9c', '#8f9ca3', '#aa9f8c'][(rt() * 6) | 0];
          g.fillRect(x, t, a, h);
          g.fillStyle = '#39434a';
          for (let i = 5; i < a - 6; i += 10) for (let y = t + 8; y < h - 60; y += 14) g.fillRect(x + i, y, 5, 8);
          x += a + rt() * 14;
        }
        for (let i = 0; i < 420; i++) {
          g.fillStyle = ['#4e6a33', '#5d7a3c', '#435c2c'][(rt() * 3) | 0];
          g.beginPath();
          g.arc(rt() * w, 178 + rt() * 40, 10 + rt() * 14, 0, 7);
          g.fill();
        }
        g.fillStyle = '#77736a';
        g.fillRect(0, 212, w, 44);
      }),
    }),
    town = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 62, 40, 1, true).translate(0, 17, 0), townM),
    floor = new THREE.Mesh(
      new THREE.CircleGeometry(95, 24).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x6f6d69, fog: false }),
    );
  floor.position.y = -8;
  town.visible = floor.visible = false;
  scene.add(town, floor);
  function reflect() {
    envDirty = false;
    envAt = G.time;
    const f = [drops, lamps].flatMap((o) => (o === drops ? [o.rain, o.snow] : [o])).map((o) => [o, o.visible]),
      sp = sky.position.clone(),
      k = lerp(1, 0.06, clamp(cur.night, 0, 1));
    townM.color.setScalar(k * 0.8);
    floor.material.color.setScalar(k * 0.35);
    for (const [o] of f) o.visible = false;
    world.visible = false;
    town.visible = floor.visible = true;
    sky.position.set(0, 0, 0);
    const sh = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    cube.update(renderer, scene);
    renderer.shadowMap.autoUpdate = sh;
    town.visible = floor.visible = false;
    world.visible = true;
    sky.position.copy(sp);
    for (const [o, v] of f) o.visible = v;
  }
  for (const m of [...M.facades, M.water, M.brook, M.gold, M.tint, VMat.car, VMat.glass]) m.envMap = cubeRT.texture;

  /* ---------- grass blades and fallen leaves that follow the walker ---------- */
  const NG = touch ? 1300 : 3000,
    NL = touch ? 420 : 900,
    hash2 = (x, z) => {
      const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
  const bladeM = leaf(
      '#b4c86e',
      canvasTex(
        128,
        64,
        (g, w, h) => {
          g.clearRect(0, 0, w, h);
          for (let i = 0; i < 46; i++) {
            const x = rt() * w,
              l = 20 + rt() * 42,
              b = (rt() - 0.5) * 22,
              v = (120 + rt() * 130) | 0;
            g.fillStyle = `rgb(${v},${v},${(v * 0.8) | 0})`;
            g.beginPath();
            g.moveTo(x - 2, h);
            g.quadraticCurveTo(x, h - l * 0.6, x + b, h - l);
            g.quadraticCurveTo(x + 2, h - l * 0.5, x + 2.4, h);
            g.fill();
          }
        },
        false,
      ),
      '.0',
    ),
    fallM = L({
      map: canvasTex(
        64,
        64,
        (g) => {
          g.clearRect(0, 0, 64, 64);
          g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(32, 2);
          g.quadraticCurveTo(62, 26, 32, 62);
          g.quadraticCurveTo(2, 26, 32, 2);
          g.fill();
          g.strokeStyle = '#8a7a5a';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(32, 6);
          g.lineTo(32, 62);
          g.stroke();
        },
        false,
      ),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
    });
  const bladeG = (() => {
    const g = new THREE.BufferGeometry(),
      p = [],
      n = [],
      u = [],
      c = [],
      ix = [];
    for (let k = 0; k < 2; k++) {
      const a = k * 1.57 + 0.4,
        x = Math.cos(a) * 0.3,
        z = Math.sin(a) * 0.3,
        o = k * 4;
      p.push(-x, 0, -z, x, 0, z, x, 0.24, z, -x, 0.24, -z);
      for (let i = 0; i < 4; i++) {
        n.push(0, 1, 0);
        const v = i < 2 ? 0.72 : 1.2;
        c.push(v, v, v);
      }
      u.push(0, 0, 1, 0, 1, 1, 0, 1);
      ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setIndex(ix);
    return g;
  })();
  const blades = new THREE.InstancedMesh(bladeG, bladeM, NG),
    fall = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.13).rotateX(-Math.PI / 2), fallM, NL);
  blades.name = 'blades';
  for (const m of [blades, fall]) {
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.count = 0;
    world.add(m);
    for (let i = 0; i < m.instanceMatrix.count; i++)
      m.setColorAt(
        i,
        CC.set(
          m === fall
            ? ['#b98a35', '#a3682b', '#c9a546', '#8b9440', '#7a5530'][i % 5]
            : ['#ffffff', '#dfe6b8', '#fff2b8', '#c9dcb0'][i % 4],
        ),
      );
  }
  let ux = 1e9,
    uz = 1e9;
  function undergrowth() {
    const px = cam.position.x,
      pz = cam.position.z,
      hide = G.low || (G.ride && Math.abs(G.ride.v.v) > 7) || (G.bike && G.bike.v > 5) || !G.started;
    blades.visible = !hide && !G.winter;
    fall.visible = !hide && !G.winter;
    if (hide || Math.hypot(px - ux, pz - uz) < 1.6) return;
    ux = px;
    uz = pz;
    let n = 0;
    const R = touch ? 12 : 17,
      C = 0.36,
      thin = (0.92 * NG) / ((Math.PI * R * R) / C / C);
    for (let i = Math.floor((px - R) / C); i < (px + R) / C && n < NG; i++)
      for (let j = Math.floor((pz - R) / C); j < (pz + R) / C && n < NG; j++) {
        const h = hash2(i, j),
          x = (i + h) * C,
          z = (j + hash2(j, i)) * C,
          d = Math.hypot(x - px, z - pz);
        if (d > R || hash2(x, z) > thin || !on('grass', x, z) || pavedOver(x, z) || hill(x, z, H(x, z)) > 0.4) continue;
        const s = (LEAFLESS ? 0.5 : 1) * (0.55 + h * 0.75) * clamp((R - d) / 4, 0.05, 1);
        blades.setMatrixAt(
          n++,
          X4.compose(P3.set(x, H(x, z) + KERB - 0.01, z), QQ.setFromAxisAngle(UP, h * 6.28), S3.set(1, s, 1)),
        );
      }
    blades.count = n;
    blades.instanceMatrix.needsUpdate = true;
    n = 0;
    for (let i = Math.floor(px - 15); i < px + 15 && n < NL; i++)
      for (let j = Math.floor(pz - 15); j < pz + 15 && n < NL; j++)
        for (let k = 0; k < 3 && n < NL; k++) {
          const h = hash2(i + k * 0.37, j),
            x = i + h,
            z = j + hash2(j, i + k * 0.71);
          if (hash2(x, z) > 0.38 || on('road', x, z) || on('water', x, z)) continue;
          fall.setMatrixAt(
            n++,
            X4.compose(
              P3.set(x, H(x, z) + KERB + 0.025, z),
              QQ.setFromAxisAngle(UP, h * 40),
              S3.setScalar(0.7 + h * 0.7),
            ),
          );
        }
    fall.count = n;
    fall.instanceMatrix.needsUpdate = true;
  }
  /* soft shadows under trees, cars and benches where the sun shadow does not reach */
  let shadeKit;
  function buildShade() {
    const t = canvasTex(
        64,
        64,
        (g) => {
          g.clearRect(0, 0, 64, 64);
          const q = g.createRadialGradient(32, 32, 4, 32, 32, 32);
          q.addColorStop(0, 'rgba(10,8,6,.62)');
          q.addColorStop(0.55, 'rgba(10,8,6,.4)');
          q.addColorStop(1, 'rgba(10,8,6,0)');
          g.fillStyle = q;
          g.fillRect(0, 0, 64, 64);
        },
        false,
      ),
      m = new THREE.MeshBasicMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -6,
      }),
      P = (w, l) => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(0, 0.03, 0);
    shadeKit = [P(2.5, 5), m];
    const c = new THREE.InstancedMesh(P(2.5, 5), m, cars.length);
    c.frustumCulled = false;
    c.instanceMatrix = carMesh.instanceMatrix;
    world.add(c);
  }

  /* ---------- timetable at the stops ---------- */
  let ttKey = '';
  const ttRows = [];
  function timetable(d) {
    show('tt', !!d);
    if (!d) {
      ttKey = '';
      return;
    }
    const key = d.name + d.lines[0].to + d.yaw + d.lines.map((l) => l.no).join();
    if (key !== ttKey) {
      ttKey = key;
      txt('tts', d.name);
      txt('tto', d.other);
      show('tto', !!d.other);
      while (ttRows.length < d.lines.length) {
        const p = document.createElement('p'),
          e = ['b', 'span', 'small', 'strong'].map((n) => document.createElement(n));
        e[1].className = 'to';
        const to = document.createElement('span');
        const other = document.createElement('small');
        other.className = 'other';
        e[1].append(to, other, e[2]);
        p.append(e[0], e[1], e[3]);
        $('ttl').append(p);
        ttRows.push({ p, no: e[0], to, other, then: e[2], wait: e[3] });
      }
      ttRows.forEach((r, i) => {
        const l = d.lines[i];
        r.p.hidden = !l;
        if (!l) return;
        r.no.textContent = l.no;
        dye(r.no, l.mode);
        r.to.textContent = tr('to', { n: l.to });
        r.other.textContent = label(l.stop.end, 'short').other;
      });
    }
    d.lines.forEach((l, i) => {
      const r = ttRows[i],
        [a, b] = l.waits.map((w) => waitText(w)),
        then = b ? tr('then', { n: b }) : '';
      if (r.wait.textContent !== (a || '')) r.wait.textContent = a || '';
      if (r.then.textContent !== then) r.then.textContent = then;
    });
  }
  /* the lit board hanging in the shelter shows the same times */
  const ledGeo = new THREE.PlaneGeometry(2.5, 0.68),
    LW = 512, // pixels of a board
    LH = 140,
    LED = YEAR >= 2026 ? 'kk' : 'ru'; // a board in the street does not follow the player's language; ESTIMATED
  function ledBoards() {
    const x = cam.position.x,
      z = cam.position.z;
    for (const s of stops) {
      const near = !s.quiet && Math.hypot(s.x - x, s.z - z) < 45;
      s.led.visible = near;
      if (!near) continue;
      if (!s.ledC) {
        s.ledT = canvasTex(LW, LH, () => {}, false);
        s.ledC = s.ledT.image.getContext('2d');
        const m = new THREE.MeshBasicMaterial({ map: s.ledT });
        for (const f of [0, 1]) {
          const p = new THREE.Mesh(ledGeo, m);
          p.position.z = f ? -0.03 : 0.03;
          p.rotation.y = f * Math.PI;
          s.led.add(p);
        }
      }
      // a row for every line; where only one calls, its next two
      const rows = callsAt(s).lines.map((l) => [l, l.waits[0]]);
      if (rows.length === 1) rows.push([rows[0][0], rows[0][0].waits[1]]);
      const t = rows.map(([l, w]) => l.no + l.mode + waitText(w ?? 0, LED)).join('|');
      if (t === s.ledV) continue;
      s.ledV = t;
      const g = s.ledC,
        h = (LH - 12) / rows.length,
        f = Math.min(44, h * 0.68);
      g.fillStyle = '#14110c';
      g.fillRect(0, 0, LW, LH);
      g.fillStyle = '#3a3226';
      g.fillRect(0, 0, LW, 5);
      g.fillRect(0, LH - 5, LW, 5);
      g.textBaseline = 'middle';
      rows.forEach(([l, w], i) => {
        if (w === undefined) return;
        const y = 7 + h * (i + 0.5);
        g.fillStyle = '#ffb52e';
        g.font = `700 ${f}px "Golos Text",Arial`;
        g.textAlign = 'left';
        g.fillText({ tram: 'T', trolley: 'Ш', bus: 'A' }[l.mode] + l.no, 14, y, 84);
        g.textAlign = 'right';
        g.fillText(waitText(w, LED), LW - 12, y, 160);
        g.textAlign = 'left';
        g.font = `600 ${f * 0.72}px "Golos Text",Arial`;
        g.fillText(signOf(l.stop.end, LED, 'short') || signOf(l.stop.end, 'ru', 'short'), 106, y, LW - 106 - 178);
      });
      s.ledT.needsUpdate = true;
    }
  }

  /* ---------- visibility and loop ---------- */
  let statics = [];
  const RIDE = 0.55; // in a cabin the streamed city reaches less far than from the park, to keep the draw calls down
  function visible() {
    const x = cam.position.x,
      z = cam.position.z;
    const hi = (G.high || 0) * (touch ? 0.7 : 1) * (G.gon ? RIDE : 1),
      V = FAR * (1 + hi * 2.1);
    for (const c of statics) {
      const d = Math.hypot(c.x - x, c.z - z);
      c.m.visible = d < (c.fine ? FAR * 0.7 : c.mid ? Math.min(V, FAR * 1.15) : V) + c.r;
    }
    for (const c of cull) {
      const d = Math.hypot(c.x - x, c.z - z) - c.r;
      const f = c.f * (G.low ? 0.7 : 1) * (c.f > 300 ? 1 + hi * 2.1 : 1),
        n = c.n > 0 && G.low ? c.n * 0.7 : c.n;
      c.m.visible = d < f && d >= n;
    }
    for (const v of fleet) {
      const d = Math.hypot(v.x - x, v.z - z);
      v.g.visible = d < V;
      const n = d < (G.ride?.v === v ? 90 : 45);
      for (const r of v.g.userData.riders) r.visible = r.visible && n;
      if (n && !v.nr) v.showPax();
      v.nr = n;
    }
    for (const s of stops) s.sign.visible = Math.hypot(s.x - x, s.z - z) < 160;
    outskirts?.(x, z, lerp(FAR * 1.6, touch ? 1000 : 1300, hi), lerp(FAR * 0.75, touch ? 800 : 1200, hi));
    thicket(x, z);
    if (!city) return;
    city.update(x, z, 1, Math.min(V, touch ? 1500 : 2300));
    let built = 1e9; // metres to the nearest square not built yet: the land makes way no farther than that
    for (const c of city.c.values()) if (!c.nearG && !c.farG) built = Math.min(built, city.dist(c, x, z));
    LAND.built.value = Math.max(built, FAR);
    pools.update(cam, G.low, 1 + hi * 2.1);
    for (const c of city.c.values())
      for (const g of [c.nearG, c.farG])
        if (g?.visible)
          for (const q of g.userData.cull || []) {
            const d = Math.hypot(q.x - x, q.z - z) - q.r;
            q.m.visible = d < q.f * (G.low ? 0.7 : 1) && d >= q.n;
          }
  }
  let acc = 0,
    hT = 0,
    last = 0,
    fpsT = 0,
    fpsN = 0;
  function lights() {
    const on = [signalGreen(G.time, true), signalGreen(G.time, false)];
    sigM.forEach((m, i) => {
      const ns = i < 2,
        red = i % 2 === 0,
        g = on[ns ? 0 : 1];
      m.color.set(red ? (g ? 0x3a1512 : 0xff3a22) : g ? 0x35ff7a : 0x0f2b1a);
    });
  }
  const p1 = G.p;
  function step(dt) {
    if (PHOTO.isOpen) return PHOTO.step(dt); // the world stands still
    G.time += dt;
    readInput();
    METRO.step(dt);
    if (METRO.inside) {
      // the city above waits
      hT -= dt;
      if (hT < 0) {
        hT = 0.16;
        hud();
        sound.update();
      }
      guide.frame();
      return;
    }
    for (const v of fleet) v.update(dt, G);
    updateCars(dt, G);
    updatePeds(dt, G);
    lights();
    moveKokTobe(G.time, KC);
    if (KC.H) {
      const q = KC.H.cglass;
      q.reflectivity = G.gon ? 0.03 : 0.3;
      q.opacity = G.gon ? 0.1 : 0.42;
    }
    M.water.map.offset.y = (G.time * 0.22) % 1;
    M.water.normalMap.offset.set(Math.sin(G.time * 0.2) * 0.03, (G.time * 0.34) % 1);
    skyU.t.value = U.uT.value = G.time;
    const T = TOD[G.tod],
      k = 1 - Math.exp(-dt * 1.4);
    let ch = false;
    for (const q in T)
      if (T[q].isColor) {
        cur[q].lerp(T[q], k);
      } else if (typeof T[q] === 'number') {
        if (Math.abs(cur[q] - T[q]) > 0.001) ch = true;
        cur[q] = lerp(cur[q], T[q], k);
      }
    const w = G.winter ? 1 : 0;
    if (Math.abs((G.wint || 0) - w) > 0.002) {
      G.wint = lerp(G.wint || 0, w, k);
      ch = true;
    }
    const r = G.rain && !G.winter ? 1 : 0;
    if (Math.abs((G.wet || 0) - r) > 0.002) {
      G.wet = lerp(G.wet || 0, r, k);
      ch = true;
    }
    if (ch) applyLight();
    if (!G.started) {
      const a = G.time * 0.02;
      cam.position.set(60 + Math.sin(a) * 6, H(60, -330) + 42, -330);
      cam.rotation.set(-0.13, Math.PI + 0.12 + Math.sin(a * 1.3) * 0.05, 0);
    } else if (G.gon) cabinCam(dt);
    else if (G.ride) rideCam(dt);
    else if (G.bike) cycling(dt);
    else walk(dt);
    stepBikes(dt, G, cam);
    guide.frame();
    around();
    hT -= dt;
    if (hT < 0) {
      hT = 0.16;
      visible();
      hud();
      ledBoards();
      sound.update();
      undergrowth();
      if (envDirty && G.time - envAt > 0.7) reflect();
    }
  }
  /* what depends on where the camera is: height, haze, sky, the sun's shadows, trees and lamps near it */
  function around() {
    if (METRO.inside) return;
    {
      const h = clamp(
        // low enough to open in the first seconds of the ride, above anybody in the street or in a bus
        (cam.position.y - (p1.top || G.gon || onPad(p1.x, p1.z) ? H(...KT.A) : H(cam.position.x, cam.position.z)) - 5) /
          60,
        0,
        1,
      );
      G.high = h;
      const w = G.wint || 0;
      scene.fog.near = AIR.aAir.value.z = lerp(lerp(FAR * 0.3, 50, w), 200, h);
      scene.fog.far = AIR.aAir.value.w = lerp(lerp(FAR, FAR * 0.8, w), lerp(7000, 4200, w), h);
      if (NIGHT.value) aloft();
      AIR.aStreet.value.x = 1 - h;
      AIR.aAir.value.x = G.haze * lerp(1, 0.5, h); // from the hill the city has to be readable
      LAND.reach.value = lerp(FAR, touch ? 1500 : 2300, G.gon ? h * RIDE : h);
      LAMPS.reach.value = lerp(FAR * 1.1, 15000, h);
    }
    const c = cam.position;
    sky.position.copy(c);
    const q = 4,
      tx = Math.round((c.x + 0) / q) * q,
      tz = Math.round(c.z / q) * q;
    const gh = H(tx, tz);
    sun.target.position.set(tx, G.gon && c.y > gh + 30 ? Math.round(c.y / 4) * 4 : gh, tz);
    sun.position.copy(skyU.sunD.value).multiplyScalar(210).add(sun.target.position);
    for (const o of [drops.rain, drops.snow])
      if (o.visible) {
        o.material.uniforms.t.value = G.time % 3600;
        o.material.uniforms.clear.value = G.ride || G.gon ? 7 : 0.6; // no weather inside a cabin
      }
    pools.update(cam, G.low, 1 + (G.high || 0) * (touch ? 1.47 : 2.1));
  }
  G.step = step;
  G.render = () => (METRO.inside ? METRO.render(renderer) : renderer.render(scene, cam));
  G.reflect = reflect;
  G.undergrowth = () => {
    ux = 1e9;
    undergrowth();
  };
  G.cam = cam;
  G.renderer = renderer;
  G.go = go;
  G.boardV = board;
  G.sit = sit;
  G.setTod = setTod;
  G.applyLight = applyLight;
  G.visible = visible;
  G.hud = hud;
  function frame(t) {
    if (G.stop) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016),
      real = (t - last) / 1000;
    last = t;
    if (document.hidden) return;
    if (TRAVEL.isOpen || G.arriving) return;
    if (PHOTO.isOpen) return PHOTO.frame(dt);
    step(dt);
    G.render();
    fpsT += real;
    fpsN++;
    if (fpsT > 2.5) {
      const f = fpsN / fpsT;
      fpsT = fpsN = 0;
      if (f < 26 && ratio <= 0.82) G.low = true;
      if (f < 34 && ratio > 0.8) {
        ratio = Math.max(0.75, ratio * 0.85);
        size();
      } else if (f > 57 && ratio < Math.min(devicePixelRatio, 1.75)) {
        ratio = Math.min(devicePixelRatio, 1.75, ratio * 1.06);
        size();
      }
    }
  }
  function start() {
    if (G.started || !G.ready) return;
    G.started = true;
    sound.mute(G.mute);
    sound.start();
    $('title').classList.add('off');
    setTimeout(() => ($('title').hidden = true), 700);
    $('hud').hidden = false;
    G.began = G.time;
    told = G.time + 4.4; // after the name of the year, or of the place
    if (YEAR < ERAS[0].year) toast(`${nameOf('city')}, ${ERA.label}`, ERA.t);
    // a house or a kiosk may have stood here then
    if (came) arriveAt({ x: came[0], z: came[1], sx: came[0], sz: came[1], yaw: came[2] });
    hud();
  }
  G.start = start;

  const KC = {
    cam,
    world,
    M,
    hazy,
    leaf,
    crown: crowns,
    trunk,
    scatter,
    spray,
    barkM,
    touch,
    FAR,
    leafM,
    env: cubeRT.texture,
  };
  /* ---------- the streamed city: trees, lamps, parked cars and signals for one chunk ---------- */
  let city,
    props = new Map();
  const kit = {},
    pools = new Pools(world),
    sat = new Set(), // chunks whose benches already block the way
    underCable = (x, z) => {
      const dx = x - KT.A[0],
        dz = z - KT.A[1],
        w = dx * KT.d[0] + dz * KT.d[1];
      return w > -14 && w < KT.L + 14 && Math.abs(dx * KT.r[0] + dz * KT.r[1]) < (w < 14 || w > KT.L - 14 ? 10 : 0);
    };
  let outskirts;
  const grove = (list) => {
    const m = new THREE.InstancedMesh(dressed(kit.bush), groveM, list.length);
    list.forEach((t, i) => {
      const v = 0.62 + t[5] * 0.25;
      m.setColorAt(i, CC.setRGB(v, v, v * 0.9));
      m.setMatrixAt(i, X4.compose(P3.set(t[0], t[4], t[1]), QQ.setFromAxisAngle(UP, t[3]), S3.setScalar(t[2])));
    });
    m.computeBoundingSphere();
    m.matrixAutoUpdate = false;
    m.userData.list = list;
    groves.push(m);
    gx = 1e9;
    return m;
  };
  /* the whole trees near the eye: one set for all of the outskirts, laid out again every 25 m */
  const groves = [];
  let gx = 1e9,
    gz = 0,
    copse;
  function thicket(x, z) {
    if (!groves.length || Math.hypot(x - gx, z - gz) < 25) return;
    gx = x;
    gz = z;
    if (!copse) {
      const n = touch ? 300 : 600;
      copse = [
        new THREE.InstancedMesh(dressed(kit.high[0]), groveN, n),
        new THREE.InstancedMesh(kit.trunk[0], groveB, n),
      ];
      for (const m of copse) {
        m.frustumCulled = false;
        m.matrixAutoUpdate = false;
        world.add(m);
      }
    }
    let n = 0;
    for (const g of groves) {
      if (g.boundingSphere.center.distanceTo(cam.position) > g.boundingSphere.radius + reach.value + 25) continue;
      for (const t of g.userData.list) {
        if (n === copse[0].instanceMatrix.count || Math.hypot(t[0] - x, t[1] - z) > reach.value + 26) continue;
        const v = 0.62 + t[5] * 0.25;
        copse[0].setColorAt(n, CC.setRGB(v, v, v * 0.9));
        X4.compose(P3.set(t[0], t[4], t[1]), QQ.setFromAxisAngle(UP, t[3]), S3.setScalar(t[2]));
        for (const m of copse) m.setMatrixAt(n, X4);
        n++;
      }
    }
    for (const m of copse) {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    if (copse[0].instanceColor) copse[0].instanceColor.needsUpdate = true;
  }
  /* a few equal things of one chunk, shown between n and f metres */
  const putIn = (g) => (list, geo, mat, n, f, shadow) => {
    if (!list.length) return;
    const l = items(list),
      m = new THREE.InstancedMesh(geo, mat, l.n);
    m.instanceMatrix.array.set(l.m);
    if (l.c) m.instanceColor = new THREE.InstancedBufferAttribute(l.c, 3);
    m.castShadow = !!shadow;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.computeBoundingSphere();
    g.add(m);
    const c = m.boundingSphere.center;
    (g.userData.cull ||= []).push({ m, n, f, x: c.x, z: c.z, r: m.boundingSphere.radius * 0.7 });
  };
  function plant(c, g, near) {
    placeLandmarks(c, g, M, near);
    METRO.plant(c, g, M);
    if (!c.treed) {
      // trees of a chunk are handed over once; the pools choose full crowns, light ones or far ones by distance
      c.treed = true;
      const kinds = [[], [], []];
      c.d.trees.forEach(([x, z, k], i) => {
        const X = c.x + x / 10,
          Z = c.z + z / 10;
        if (city.clear(X, Z)) return;
        const a = hash(c.k + i),
          b = hash(i + c.k + 'b'),
          v = 0.82 + a * 0.3;
        kinds[k].push([
          X,
          Z,
          0.75 + a * 0.45,
          b * 6.28,
          KERB,
          CC.setRGB(v * (1 + (b - 0.5) * 0.16), v, v * 0.92).getHex(),
        ]);
      });
      // the map has only a few single trees on Kok-Tobe, the photographs show it wooded: ESTIMATED, one to about 900 square metres
      const lawn = c.d.ground.grass || [];
      for (let i = 0; i < lawn.length; i += 6) {
        const [ax, az, bx, bz, ex, ez] = lawn.slice(i, i + 6),
          n = Math.abs((bx - ax) * (ez - az) - (bz - az) * (ex - ax)) / 200 / 900,
          s = c.k + 'w' + i;
        for (let q = 0; q < n; q++) {
          if (n - q < hash(s + q)) continue;
          let u = hash(q + s + 'u'),
            v = hash(q + 'v' + s);
          if (u + v > 1) [u, v] = [1 - u, 1 - v];
          const X = c.x + (ax + (bx - ax) * u + (ex - ax) * v) / 10,
            Z = c.z + (az + (bz - az) * u + (ez - az) * v) / 10;
          if (hill(X, Z, H(X, Z)) < 0.4 + u * 0.4 || city.clear(X, Z)) continue;
          const w = 0.62 + v * 0.22;
          kinds[hash('k' + s + q) < 0.12 ? 2 : 0].push([X, Z, 0.7 + v * 0.45, u * 6.28, KERB, CC.setRGB(w, w, w * 0.9).getHex()]); // prettier-ignore
        }
      }
      kinds.forEach((l, k) => {
        const q = items(l);
        for (const n of ['high', 'low', 'far']) pools.put(n + k, c.k, q);
        pools.put('trunk' + k, c.k, { n: q.n, m: q.m, c: null });
      });
    }
    const P = near && props.get(c.k),
      key = c.k + 'n';
    if (!near) return;
    const at = (l) => items((l || []).map(([x, z, a]) => [c.x + x / 10, c.z + z / 10, (a || 0) / 100]));
    pools.put('bench', key, at(c.d.bench));
    pools.put('bin', key, at(c.d.bin));
    if (!sat.has(c.k))
      for (const [x, z] of c.d.bench || [])
        solid(c.x + x / 10 - 0.3, c.z + z / 10 - 0.3, c.x + x / 10 + 0.3, c.z + z / 10 + 0.3);
    sat.add(c.k);
    if (!P) return;
    const lit = { p: [], u: [], c: [], i: [] };
    for (const [k, l] of [
      ['lamp', offRoad(c, P.lamps)],
      ['lantern', offRoad(c, P.lanterns)],
    ]) {
      const q = items(l);
      lightPools(
        l.filter((q) => !q.dead),
        kit[k].pool,
        lit,
        lampColor,
      );
      for (const n of k === 'lamp' ? ['', 'Head'] : ['', 'Head', 'Glow']) pools.put(k + n, key, q);
    }
    if (lit.i.length) {
      const m = new THREE.Mesh(poolGeometry(lit), poolM);
      m.matrixAutoUpdate = false;
      g.add(m);
    }
    const cars = items(P.parked);
    const other = (_, i) => !!carGeo2 && second(i);
    pools.put('parked', key, items(P.parked.filter((t, i) => !other(t, i))));
    if (carGeo2) pools.put('parked2', key, items(P.parked.filter(other)));
    placeKiosks(c, putIn(g), M, city);
    placePlates(c, g, M);
    pools.put('parkedShade', key, { n: cars.n, m: cars.m, c: null });
    pools.put('signal', key, items(offRoad(c, P.poles)));
    for (const i of [0, 1]) {
      const q = items(offRoad(c, P.signals[i]));
      for (const j of [0, 1]) pools.put('disc' + (i * 2 + j), key, q);
    }
  }
  function unplant(c, near) {
    if (near) pools.take(c.k + 'n');
    if (!c.nearG && !c.farG) {
      pools.take(c.k);
      c.treed = false;
    }
  }
  function buildPools() {
    const nl = touch ? 45 : 70;
    for (const k of [0, 1, 2]) {
      pools.add('high' + k, dressed(kit.high[k]), leafM[k], { far: nl, cast: true, r: 5 });
      pools.add('low' + k, dressed(kit.low[k]), leafM[k], { near: nl, far: 300, r: 5 });
      pools.add('far' + k, dressed(kit.far[k]), leafM[k], { near: 300, far: FAR, r: 5, reach: true, receive: false });
      pools.add('trunk' + k, kit.trunk[k], barkM, { far: touch ? 90 : 130, cast: true, r: 2 });
    }
    const small = (n, geo, mat, far, o) => pools.add(n, geo, mat, { far, r: 1.5, ...o });
    for (const k of ['lamp', 'lantern']) {
      small(k, kit[k].a, barkM, k === 'lamp' ? 200 : 140);
      small(k + 'Head', kit[k].b, nightMat, 260);
      if (k === 'lantern') small(k + 'Glow', kit[k].glow, kit.glow, 420, { r: 3, receive: false }); // lampPoints() lights the rest
    }
    small('parked', carGeo, VMat.car, 190, { cast: true, r: 3 });
    if (carGeo2) small('parked2', carGeo2, VMat.car, 190, { cast: true, r: 3 });
    small('parkedShade', ...shadeKit, 110, { r: 3 });
    small('signal', kit.pole, barkM, 190, { r: 5 });
    for (const j of [0, 1, 2, 3]) small('disc' + j, kit.disc[j % 2], sigM[j], 220, { r: 5, receive: false });
    small('bench', kit.bench, barkM, 90);
    small('bin', kit.bin, barkM, 70);
  }
  /* load everything near the player before showing it: at the start and after a jump across the map */
  let settling = 0;
  /* With `at`, another place is made ready while the player stays where they are: resolves to true as soon as the squares
     around it can be stood on, or to false if something else was asked for meanwhile. */
  async function settle(far = FAR, at) {
    const id = ++settling;
    do {
      const q = at || (G.started ? G.p : cam.position);
      city.update(q.x, q.z, 4, far);
      if (at && [...city.c.values()].every((c) => c.nearG || city.dist(c, at.x, at.z) > 130)) return true;
      await new Promise((r) => setTimeout(r, 4));
    } while (id === settling && (city.pending || city.jobs || at));
    if (id !== settling) return false;
    if (G.started && !G.ride && !G.gon && !G.bike && !METRO.inside)
      cam.position.set(G.p.x, H(G.p.x, G.p.z) + G.p.y + 1.68, G.p.z);
    ux = 1e9;
    if (G.p.y < 3 && G.p.y > -1 && !G.ride && !G.gon && !METRO.inside) pushOut(G.p, 0.4);
    visible();
  }
  G.settle = settle;
  /* ---------- boot, in steps so the bar moves ---------- */
  season(MONTH);
  const sigM = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial());
  const jobs = [
    () => {
      size();
      M.far = farCity(L({ vertexColors: true }), U.uSnow);
      settleLandmarks();
      METRO.prepare();
      W.blocked = METRO.clear;
      METRO.init({
        G,
        cam,
        input: I,
        toast,
        settle,
        applyLight,
        streetAt,
        touch,
        ground: (p) => (p.y = groundAt(p.x, p.z, p.y)),
      });
      connectArrivals({ G, go, settle, toast, sticks });
      TRAVEL.init({ G, sights: LANDMARKS, facing, still: letGo });
      props = furnish(solid);
      lamps = lampPoints(props, range.userData.lights);
      scene.add(lamps);
      const P = W.pad;
      W.city = city = new City({
        mats: M,
        parent: world,
        near: touch ? 210 : 300,
        far: FAR,
        fine: touch ? 60 : 100,
        replaced: new Set([...TOWER_PARTS, ...METRO.replaced]),
        clear: (x, z) =>
          (x > P[0] - 6 && x < P[2] + 6 && z > P[1] - 6 && z < P[3] + 6) ||
          underCable(x, z) ||
          METRO.clear(x, z) ||
          (x > 2560 && x < 2710 && z > 2240 && z < 2400), // the view from Kok-Tobe's lookout
        plant,
        unplant,
        stops,
      });
    },
    () => {
      buildPaths();
      buildLineside(world, M);
      planKiosks(stops);
      planPlates();
    },
    () => {
      kit.high = [0, 1, 2].map((k) => crowns(k, [touch ? 34 : 46, touch ? 30 : 40, touch ? 36 : 45][k]));
      kit.low = [0, 1, 2].map((k) => crowns(k, 14));
      kit.far = [0, 1, 2].map((k) => crowns(k, 7));
      kit.bush = crowns(0, 4);
      kit.trunk = [0, 1, 2].map(trunk);
      Object.assign(kit, streetKit(geoOf));
      kit.glow = new THREE.MeshBasicMaterial({
        map: poolM.map,
        color: 0xffd08a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      glow = { material: kit.glow };
      for (const m of [poolM, kit.glow]) fadeInFog(m);
      outskirts = buildOutskirts(
        range.geometry,
        hazy(farCity(L({ vertexColors: true }), U.uSnow, U.uGlow), true),
        world,
        grove,
      );
    },
    () => {
      for (const p of paths) {
        const k = p.S.n,
          home =
            p.line === 'tram'
              ? p.stops.reduce((a, q) => (Math.hypot(q.x, q.z - 108) < Math.hypot(a.x, a.z - 108) ? q : a))
              : null;
        for (let i = 0; i < k; i++)
          fleet.push(new Vehicle(p, ((p.len * i) / k + (home ? home.s - 42 + p.len : 0)) % p.len, world));
      }
    },
    () => {
      buildKokTobe(KC);
    },
    () => {
      buildCars(world, Math.round((touch ? 60 : 100) * THEN.cars));
      buildShade();
      buildPools();
      buildPeds(world, touch, shadeKit[1]);
      drops = weather(touch ? 800 : 1500);
      scene.add(drops.rain, drops.snow);
    },
    () => buildBikes(world, touch),
    () => void buildGuide({ G, cam, world, toast }),
    () =>
      PHOTO.init({
        G,
        cam,
        renderer,
        canvas: cv,
        touch,
        sights: LANDMARKS,
        still() {
          letGo();
          for (const f of [stick, look]) if (f) end({ pointerId: f.id });
        },
        elsewhere: () => TRAVEL.isOpen,
        lens,
        size,
        around,
        look() {
          if (METRO.inside) return;
          visible();
          undergrowth();
        },
        loading: () => !METRO.inside && !!(city.pending || city.jobs),
        lightNow,
        relight,
        overlays: () => [mats, world.getObjectByName('trail')],
      }),
    () => {
      drawBase();
      for (const m of world.children)
        if (m.isMesh && !m.isInstancedMesh && m.geometry.boundingSphere) {
          const b = m.geometry.boundingSphere;
          if (b.radius < 400) {
            m.matrixAutoUpdate = false;
            statics.push({
              m,
              fine: [M.dash, M.zebra, M.man, M.ao, M.shop, M.plates].includes(m.material),
              mid: [M.conc, M.water, M.lamp, M.foam, M.yard].includes(m.material),
              x: b.center.x,
              z: b.center.z,
              r: b.radius,
            });
          }
        }
      world.updateMatrixWorld(true);
      if (WINTER) G.winter = true;
      setTod(G.tod, true);
      envDirty = true;
      if (G.winter) G.wint = 1;
      applyLight();
      if (G.rain) G.wet = 1;
      applyLight();
      $('snow').setAttribute('aria-pressed', G.winter);
      $('rain').setAttribute('aria-pressed', G.rain);
      count();
    },
    () => settle(),
    () =>
      TAP &&
      import('./tap.js').then((m) => m.startTap({ G, cam, scene, canvas: cv, city: () => city })).catch(console.error), // a tool: the game goes on without it
  ];
  let came,
    been = false; // is there a visit to go back to?
  function goText() {
    $('go').removeAttribute('data-t');
    $('go').textContent = been ? tr('go.back') : tr('go', { n: nameOf('tole-bi') });
  }
  function boot(d) {
    try {
      d = d && d.stamps ? d : JSON.parse(localStorage.getItem(SAVE) || 'null');
    } catch (e) {
      d = null;
    }
    load(d);
    came = arrive(); // from the same place in another year
    if (came) Object.assign(G.p, { x: came[0], z: came[1], yaw: came[2] });
    let i = 0;
    const next = () => {
      if (i < jobs.length) {
        Promise.resolve(jobs[i++]()).then(() => {
          $('bar').style.width = (i / jobs.length) * 100 + '%';
          setTimeout(next, 16);
        });
      } else {
        undergrowth();
        G.ready = true;
        $('go').disabled = false;
        been = !!d;
        goText();
        $('load').hidden = true;
        requestAnimationFrame((t) => {
          last = t;
          frame(t);
        });
      }
    };
    (document.fonts?.ready || Promise.resolve()).then(() => setTimeout(next, 30));
  }
  $('go').onclick = start;
  for (const i of [0, 1, 2, 3]) $('a' + i).onclick = () => act(i);
  $('dr').onclick = doors;
  $('bl').onclick = bell;
  $('jump').onclick = jump;
  $('mini').onclick = $('mapo').onclick = () => TRAVEL.open();
  $('tod').onclick = () => {
    setTod((G.tod + 1) % 4);
    save();
  };
  $('snow').onclick = () => {
    G.winter = !G.winter;
    if (G.winter) G.rain = false;
    $('snow').setAttribute('aria-pressed', G.winter);
    $('rain').setAttribute('aria-pressed', G.rain);
    save();
  };
  $('rain').onclick = () => {
    G.rain = !G.rain;
    if (G.rain) G.winter = false;
    $('snow').setAttribute('aria-pressed', G.winter);
    $('rain').setAttribute('aria-pressed', G.rain);
    save();
  };
  $('snd').onclick = () => {
    G.mute = !G.mute;
    $('snd').dataset.t = G.mute ? 'sound.off' : 'sound.on';
    $('snd').textContent = tr($('snd').dataset.t);
    sound.mute(G.mute);
  };
  const spot = () => [G.p.x, G.p.z, G.p.yaw];
  eraButtons($('when'));
  eraButtons($('erab'), () => (G.p.top ? null : spot()));
  langButtons($('lang'));
  langButtons($('langs'));
  const words = () => {
    $('whent').textContent = ERA.t;
    $('era').textContent = ERA.label;
    $('intro').textContent = tr(METRO.open ? 'intro' : 'intro.nometro');
    if (G.ready) goText();
  };
  words();
  onLang(() => {
    words();
    count();
    ttKey = '';
    $('toast').classList.remove('on'); // what it said was in the other language
    for (const id of ['tA', 'tO', 'tB']) $(id).textContent = '';
    if (G.started) hud();
  });
  $('era').classList.toggle('then', ERA !== ERAS[0]);
  $('era').onclick = () => {
    $('eras').hidden = !$('eras').hidden;
    $('era').setAttribute('aria-expanded', !$('eras').hidden);
    $('hud').classList.toggle('choosing', !$('eras').hidden);
  };
  $('keys').hidden = touch;
  if (!touch) $('mapo').dataset.t = 'map.key';
  $('mapo').textContent = tr($('mapo').dataset.t);
  $('touchhelp').hidden = !touch;
  const h = window.claude?.hot;
  h?.snapshot?.(state);
  h?.ready ? h.ready(boot) : boot(h?.data);

  // tools/ drives the game through these names. Open the page with ?test to get them.
  if (new URLSearchParams(location.search).has('test'))
    Object.assign(window, {
      setLang,
      tr,
      label,
      streetAt,
      pushOut,
      points,
      faultAt,
      LANDMARKS,
      KT,
      KCX: KC,
      chimney,
      cabins,
      cableY,
      H,
      map,
      net,
      W,
      YEAR,
      kiosks,
      plates,
      moveKokTobe,
      paths,
      stops,
      fleet,
      cars,
      pools,
      peds,
      parade,
      updatePeds,
      arrivals,
      departures,
      updateCars,
      nearestRoad,
      riders,
      standing,
      slots: () => [...slots.values()].flat(),
      reach: reachBike,
      leaveBike,
      city: () => city,
      furniture: () => props,
      offRoad,
      lookup,
      onSurface,
      range,
      LAND,
      sunAt,
      lamps: () => lamps,
      drops: () => drops,
      copse: () => copse,
    });
}
