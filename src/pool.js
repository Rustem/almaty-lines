/* Almaty Lines - crowds of equal things (trees, lamps, benches) drawn with one call each, however many map chunks they
   stand in. A chunk hands in its list once; a few times a second each pool picks what is near enough and in front of the
   camera, and copies those matrices into one buffer that is reused. */
import * as THREE from 'three';
import { H, KERB } from './map.js';

const X = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  C = new THREE.Color();

/* list of [x, z, yaw] or [x, z, scale, yaw, height above the ground, colour] */
export function items(list, y = KERB) {
  const n = list.length,
    m = new Float32Array(n * 16),
    c = list[0]?.[5] !== undefined ? new Float32Array(n * 3) : null;
  list.forEach((t, i) => {
    const long = t.length > 3;
    X.compose(
      P.set(t[0], (t[4] ?? y) + H(t[0], t[1]), t[1]),
      Q.setFromAxisAngle(UP, long ? t[3] : t[2]),
      S.setScalar(long ? t[2] : 1),
    ).toArray(m, i * 16);
    if (c) C.set(t[5]).toArray(c, i * 3);
  });
  return { n, m, c };
}

class Pool {
  /* near, far: metres; cast: shadows; behind: kept in all directions within this distance (shadows reach into view) */
  constructor(parent, geo, mat, { near = 0, far, cast = false, receive = true, r = 1, reach = false }) {
    Object.assign(this, { near, far, r, reach, behind: cast ? 45 : 8, lists: new Map() });
    const m = (this.mesh = new THREE.InstancedMesh(geo, mat, 0));
    m.castShadow = cast;
    m.receiveShadow = receive;
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    m.visible = false;
    this.cap = 0;
    parent.add(m);
  }
  grow(n, colour) {
    const m = this.mesh;
    this.cap = Math.max(256, 2 ** Math.ceil(Math.log2(n)));
    m.dispose(); // lets go of the old buffers on the graphics chip
    m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 16), 16);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (colour) {
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3), 3);
      m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
  }
  fill(v) {
    const { mesh, r } = this,
      n0 = this.near * v.k,
      f = this.far * v.k * (this.reach ? v.reach : 1),
      lo = n0 > 0 ? n0 * n0 : -1,
      hi = f * f;
    let total = 0,
      colour = false;
    for (const l of this.lists.values()) {
      total += l.n;
      colour ||= !!l.c;
    }
    if (total > this.cap) this.grow(total, colour);
    const M = mesh.instanceMatrix.array,
      K = mesh.instanceColor?.array;
    let n = 0;
    for (const l of this.lists.values())
      for (let i = 0; i < l.n; i++) {
        const o = i * 16,
          dx = l.m[o + 12] - v.x,
          dz = l.m[o + 14] - v.z,
          d2 = dx * dx + dz * dz;
        if (d2 < lo || d2 >= hi) continue;
        const d = Math.sqrt(d2);
        if (d > this.behind && dx * v.fx + dz * v.fz < v.cos * d - r) continue;
        const q = n * 16;
        for (let k = 0; k < 16; k++) M[q + k] = l.m[o + k];
        if (K && l.c) for (let k = 0; k < 3; k++) K[n * 3 + k] = l.c[i * 3 + k];
        n++;
      }
    mesh.count = n;
    mesh.visible = n > 0;
    for (const [a, s] of [
      [mesh.instanceMatrix, 16],
      [mesh.instanceColor, 3],
    ])
      if (a && n) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * s);
        a.needsUpdate = true;
      }
  }
}

export class Pools {
  constructor(parent) {
    this.parent = parent;
    this.all = {};
    this.v = { x: 1e9, z: 0, fx: 0, fz: 1, cos: 0, k: 1, reach: 1 };
    this.stale = true;
  }
  add(name, geo, mat, o) {
    this.all[name] = new Pool(this.parent, geo, mat, o);
  }
  put(name, key, l) {
    if (!l.n) return;
    this.all[name].lists.set(key, l);
    this.stale = true;
  }
  /* forget everything a chunk handed in under this key */
  take(key) {
    for (const n in this.all) if (this.all[n].lists.delete(key)) this.stale = true;
  }
  /* call every frame; works only when the camera has moved or turned enough. low: cut distances on a slow phone,
     reach: how much farther to look from high up */
  update(cam, low, reach) {
    const v = this.v,
      e = cam.matrixWorld.elements,
      k = low ? 0.7 : 1;
    cam.updateMatrixWorld();
    let fx = -e[8],
      fz = -e[10];
    const flat = Math.hypot(fx, fz) || 1,
      steep = flat < 0.75; // looking well up or down: directions on the ground mean little
    fx /= flat;
    fz /= flat;
    const x = cam.position.x,
      z = cam.position.z;
    if (
      !this.stale &&
      Math.abs(x - v.x) + Math.abs(z - v.z) < 1.5 &&
      fx * v.fx + fz * v.fz > 0.995 &&
      v.k === k &&
      Math.abs(v.reach - reach) < 0.05 &&
      v.steep === steep
    )
      return;
    const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) + 0.2;
    Object.assign(v, {
      x,
      z,
      fx,
      fz,
      k,
      reach,
      steep,
      cos: steep || half > 1.5 ? -2 : Math.cos(half / Math.min(1, flat + 0.05)),
    });
    this.stale = false;
    for (const n in this.all) this.all[n].fill(v);
  }
}
