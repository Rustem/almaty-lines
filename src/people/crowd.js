/* Almaty Lines - draws every person in one call. Each figure is unique and its triangles live in one big mesh; where it
   stands and how its joints are turned comes from a small texture that is rewritten each frame, and the vertex shader
   does the bending. Which figures are drawn, and how finely, is only a matter of which triangles are listed. */
import * as THREE from 'three';
import { build, frame } from './body.js';

const TEXELS = 8; // per person, four numbers each; see pose.js for 1 to 5
const SKIN = /* glsl */ `
attribute vec4 joint;
attribute float who;
uniform highp sampler2D people;
vec4 per(int k) { return texelFetch(people, ivec2(k, int(who + .5)), 0); }
void turnX(inout vec3 p, inout vec3 n, float y, float a) {
  float s = sin(a), c = cos(a); p.y -= y;
  p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); p.y += y; }
void turnY(inout vec3 p, inout vec3 n, float x, float a) {
  float s = sin(a), c = cos(a); p.x -= x;
  p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); p.x += x; }
void turnZ(inout vec3 p, inout vec3 n, vec2 o, float a) {
  float s = sin(a), c = cos(a); p.xy -= o;
  p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); p.xy += o; }
void person(inout vec3 p, inout vec3 n) {
  vec4 at = per(0), b = per(1), l = per(2), r = per(3), J = per(6), K = per(7);
  int j = int(joint.x + .5);
  vec3 w = joint.yzw / 255.;
  if (j == 7) { turnX(p, n, 0., -r.w); }
  else {
    float up = 0.;
    if (j == 1 || j == 2) {
      vec3 q = j == 1 ? l.xyz : r.xyz;
      turnX(p, n, J.z, -q.z * w.z);
      turnX(p, n, J.y, q.y * w.y);
      turnX(p, n, J.x, -q.x * w.x);
    } else if (j == 6) {
      // cloth follows the leg on its own side, and the outer one in front and behind; seated, it lies flat on the lap
      // and falls from the knees. J.z is 0.05 of the height
      float f = smoothstep(-.07, .07, p.z), s = smoothstep(-.09, .09, p.x),
        a = mix(mix(min(l.x, r.x), max(l.x, r.x), f), mix(r.x, l.x, s), .35),
        k = mix(min(l.y, r.y), mix(r.y, l.y, s), .6 - .6 * f),
        sit = smoothstep(.8, 1.2, min(l.x, r.x));
      vec2 lap = J.z * vec2(2.25, 1.3);
      p.xz = mix(p.xz, clamp(p.xz, -lap, lap), sit * w.z);
      turnX(p, n, J.y, mix(k, mix(r.y, l.y, s), sit) * w.y);
      turnX(p, n, J.x, -mix(a * w.x, mix(r.x, l.x, s) * w.z, sit));
    } else if (j == 3 || j == 4) {
      vec4 q = j == 3 ? per(4) : per(5);
      float s = j == 3 ? 1. : -1.;
      turnX(p, n, K.y, -q.z * w.y);
      turnY(p, n, s * K.z, -s * q.w * w.y);
      turnZ(p, n, vec2(s * K.z, K.x), s * q.y * w.x);
      turnX(p, n, K.x, -q.x * w.x);
      up = 1.;
    } else if (j == 5) {
      turnX(p, n, K.w, l.w * w.x);
      turnY(p, n, 0., b.w * w.x);
      up = 1.;
    } else up = w.x;
    turnY(p, n, 0., b.y * up);
    turnX(p, n, J.x, b.z * up);
    p.y += b.x;
  }
  turnY(p, n, 0., at.w);
  p += at.xyz;
}
`;
const patch = (m, tex, lit) => {
  m.onBeforeCompile = (s) => {
    s.uniforms.people = tex;
    s.vertexShader = SKIN + s.vertexShader;
    const go = 'vec3 pp = position, pn = PN; person(pp, pn);';
    if (lit)
      s.vertexShader = s.vertexShader
        .replace('#include <color_vertex>', 'vColor = pow(color * .91 + .08, vec3(2.2));')
        .replace('#include <beginnormal_vertex>', go.replace('PN', 'normal') + ' vec3 objectNormal = pn;');
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      (lit ? '' : go.replace('PN', 'vec3(0., 1., 0.)')) + ' vec3 transformed = pp;',
    );
  };
  return m;
};

export class Crowd {
  /* looks: one per person, see look.js */
  constructor(world, looks, shadowMat) {
    const n = (this.n = looks.length);
    this.looks = looks;
    this.data = new Float32Array(n * TEXELS * 4);
    this.tex = new THREE.DataTexture(this.data, TEXELS, n, THREE.RGBAFormat, THREE.FloatType);
    this.level = new Uint8Array(n); // 0 not drawn, 1 coarse, 2 fine
    this.frames = looks.map(frame);
    this.frames.forEach((F, i) =>
      this.data.set([F.hipY, F.kneeY, F.ankY, F.hipX, F.shY, F.elY, F.shX, F.neckY], i * 32 + 24),
    );
    const u = { value: this.tex };
    this.mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), u, true);
    this.depth = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), u, false);
    this.world = world;
    this.sets = {};
    this.season = '';
    // a soft dark spot under everyone, for night and shade
    this.spots = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.75).rotateX(-Math.PI / 2), shadowMat, n);
    this.spots.frustumCulled = false;
    this.spots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    world.add(this.spots);
  }
  /* summer or winter clothes; the figures of a season are built when it first comes */
  dress(season) {
    if (season === this.season) return;
    this.season = season;
    this.sets[season] ||= this.make(season);
    for (const k in this.sets) this.sets[k].mesh.visible = k === season;
    this.dirty = true;
  }
  make(season) {
    const S = this.looks.flatMap((p) => [build(p, season, false), build(p, season, true)]),
      nv = S.reduce((a, s) => a + s.p.length / 3, 0),
      pos = new Float32Array(nv * 3),
      nor = new Int8Array(nv * 4),
      col = new Uint8Array(nv * 4),
      joint = new Uint8Array(nv * 4),
      who = new Uint8Array(nv * 4),
      lists = [];
    let v = 0;
    S.forEach((s, i) => {
      const m = s.p.length / 3;
      pos.set(s.p, v * 3);
      for (let k = 0; k < m; k++) {
        for (let c = 0; c < 3; c++) {
          nor[(v + k) * 4 + c] = Math.round(s.n[k * 3 + c] * 127);
          col[(v + k) * 4 + c] = Math.min(255, Math.round(s.c[k * 3 + c]));
        }
        who[(v + k) * 4] = i >> 1;
      }
      joint.set(s.s.map(Math.round), v * 4);
      lists.push(Uint32Array.from(s.i, (q) => q + v));
      v += m;
    });
    const g = new THREE.BufferGeometry(),
      A = (name, a, size, norm, items = size) => {
        const b = new THREE.InterleavedBuffer(a, size);
        g.setAttribute(name, new THREE.InterleavedBufferAttribute(b, items, 0, norm));
      };
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    A('normal', nor, 4, true, 3);
    A('color', col, 4, true, 3);
    A('joint', joint, 4, false);
    A('who', who, 4, false, 1);
    const most = lists.reduce((a, l, i) => a + (i % 2 ? l.length : 0), 0),
      index = new THREE.BufferAttribute(new Uint32Array(most), 1).setUsage(THREE.DynamicDrawUsage);
    g.setIndex(index);
    g.setDrawRange(0, 0);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    const mesh = new THREE.Mesh(g, this.mat);
    mesh.customDepthMaterial = this.depth;
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    this.world.add(mesh);
    return { mesh, index, lists, vertices: nv };
  }
  setLevel(i, l) {
    if (this.level[i] === l) return;
    this.level[i] = l;
    this.dirty = true;
  }
  flush() {
    this.tex.needsUpdate = true;
    this.spots.instanceMatrix.needsUpdate = true;
    if (!this.dirty) return;
    this.dirty = false;
    const { mesh, index, lists } = this.sets[this.season];
    let k = 0;
    for (let i = 0; i < this.n; i++) {
      if (!this.level[i]) continue;
      const l = lists[i * 2 + this.level[i] - 1];
      index.array.set(l, k);
      k += l.length;
    }
    index.clearUpdateRanges();
    index.addUpdateRange(0, k);
    index.needsUpdate = k > 0;
    mesh.geometry.setDrawRange(0, k);
    mesh.visible = k > 0;
  }
}
