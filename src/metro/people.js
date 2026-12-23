/* Almaty Lines - passengers on the platforms: they wait, walk to the open doors, get off and leave by the stairs.
   Drawn as four instanced meshes, whatever their number. */
import * as THREE from 'three';
import { Batch } from '../city.js';
import { CLOTH, HAIR, SKIN } from '../transport.js';
import { mats, seeded } from './kit.js';
import { DOORS } from './train.js';

const N = 34;
const rnd = seeded(2011);
const any = (a) => a[(rnd() * a.length) | 0];
const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _l = new THREE.Quaternion(),
  _v = new THREE.Vector3(),
  _s = new THREE.Vector3(1, 1, 1),
  UP = new THREE.Vector3(0, 1, 0),
  XX = new THREE.Vector3(1, 0, 0);

export class Crowd {
  constructor(parent) {
    const mk = (f) => {
        const B = new Batch(false);
        f(B);
        return B.build(mats(), new THREE.Group())[0].geometry;
      },
      W = '#fff';
    const parts = [
      mk((B) => {
        B.lathe(
          'plain',
          0,
          0,
          [
            [0.2, 0.76],
            [0.19, 1],
            [0.24, 1.34],
            [0.16, 1.44],
            [0.07, 1.47],
          ],
          7,
          W,
        );
        for (const s of [-1, 1]) B.box('plain', s * 0.27, 0.82, 0, 0.1, 0.56, 0.13, W);
      }),
      mk((B) =>
        B.lathe(
          'plain',
          0,
          0,
          [
            [0.05, 1.44],
            [0.1, 1.5],
            [0.115, 1.6],
            [0.09, 1.7],
            [0, 1.73],
          ],
          7,
          W,
        ),
      ),
      mk((B) => {
        B.lathe(
          'plain',
          0,
          -0.02,
          [
            [0.125, 1.6],
            [0.115, 1.7],
            [0, 1.77],
          ],
          7,
          W,
        );
        B.box('plain', 0, 1.5, -0.08, 0.2, 0.18, 0.08, W);
      }),
      mk((B) => {
        B.box('plain', 0, -0.8, 0, 0.14, 0.82, 0.17, W);
        B.box('plain', 0, -0.8, 0.05, 0.14, 0.08, 0.27, '#444');
      }),
    ];
    this.m = [0, 1, 2, 3, 3].map((i) => {
      const m = new THREE.InstancedMesh(parts[i], mats().plain, N);
      m.frustumCulled = false;
      parent.add(m);
      return m;
    });
    const C = new THREE.Color();
    this.p = [];
    for (let i = 0; i < N; i++) {
      this.p.push({
        x: 0,
        z: 0,
        yaw: 0,
        v: 1.1 + rnd() * 0.5,
        k: 0.92 + rnd() * 0.14,
        ph: rnd() * 6,
        on: false,
        go: [],
      });
      const t = any(['#2d3440', '#3f3a35', '#6b6252', '#23272b', '#5a6c80']);
      [any(CLOTH), any(SKIN), any(HAIR), t, t].forEach((c, j) => this.m[j].setColorAt(i, C.set(c)));
    }
  }
  /* people the station when the player comes to it */
  open(S) {
    this.S = S;
    for (const p of this.p) this.arrive(p, true);
  }
  /* a place on the platform beside a door, and how to get there from the hall */
  spot(p) {
    const { L } = this.S;
    p.side = rnd() < 0.5 ? -1 : 1;
    p.door = any(DOORS);
    p.wx = p.side * (L.hw - 1.25 - rnd() * (L.single ? 1.8 : Math.max(0.1, L.hw - L.back - 1.9)));
    p.wz = Math.max(-49, Math.min(49, p.door + (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.9)));
  }
  gap(z) {
    // the passage nearest to z
    return this.S.L.arcade.zs.reduce((a, q) => (Math.abs(q - z) < Math.abs(a - z) ? q : a), 1e9);
  }
  through(x0, z0, x1, z1) {
    // waypoints between the middle hall and a side platform
    const { L } = this.S;
    if (L.single) {
      const s = Math.sign(x0 || x1) || 1;
      return [
        [s * 1.9, z0],
        [s * 1.9, z1],
        [x1, z1],
      ];
    }
    const inHall = (x) => Math.abs(x) < L.back;
    if (inHall(x0) === inHall(x1)) return [[x1, z1]];
    const g = this.gap(inHall(x0) ? z1 : z0),
      s = Math.sign(inHall(x0) ? x1 : x0),
      a = [s * Math.min(L.ch - 1.3, 2.2), g],
      b = [s * (L.back + 0.6), g];
    return inHall(x0) ? [a, b, [x1, z1]] : [b, a, [x1, z1]];
  }
  arrive(p, anywhere) {
    this.spot(p);
    p.on = true;
    p.state = 'wait';
    if (anywhere) {
      p.x = p.wx;
      p.z = p.wz;
      p.go = [];
      p.yaw = (p.side * Math.PI) / 2;
      if (rnd() < 0.3) {
        // still on the way
        p.x = p.side * 1.9;
        p.z = -45 + rnd() * 90;
        p.go = this.through(p.x, p.z, p.wx, p.wz);
      }
    } else {
      const e = any(this.S.L.exits);
      p.x = (rnd() - 0.5) * 3;
      p.z = e * 51;
      p.go = this.through(p.x, p.z, p.wx, p.wz);
    }
    p.wait = 0;
  }
  /* trains: [{ side, door }] standing at this platform; me: the player in station coordinates */
  step(dt, trains, me) {
    const { L, st } = this.S;
    this.p.forEach((p, i) => {
      let y = 0;
      if (p.on) {
        const t = trains.find((t) => t.side === p.side);
        if (p.state === 'wait' && !p.go.length && t?.door > 0.9 && t.left > 5) {
          p.state = 'board';
          p.go = [
            [p.side * (L.hw - 0.7), p.door],
            [p.side * (L.hw + 0.9), p.door],
          ];
        }
        if (p.state === 'board' && p.x * p.side < L.hw - 0.3 && !(t?.door > 0.5)) {
          p.state = 'wait';
          p.go = [[p.wx, p.wz]];
        }
        const q = p.go[0];
        let move = 0;
        if (q) {
          const dx = q[0] - p.x,
            dz = q[1] - p.z,
            d = Math.hypot(dx, dz),
            a = Math.atan2(dx, dz);
          p.yaw += Math.atan2(Math.sin(a - p.yaw), Math.cos(a - p.yaw)) * Math.min(1, dt * 7);
          const block = me && Math.hypot(me.x - p.x - Math.sin(a) * 0.5, me.z - p.z - Math.cos(a) * 0.5) < 0.6;
          if (d < 0.12) p.go.shift();
          else if (!block) {
            move = Math.min(d, p.v * dt);
            p.x += (dx / d) * move;
            p.z += (dz / d) * move;
          }
        } else if (p.state === 'wait') {
          const a = (p.side * Math.PI) / 2;
          p.yaw += Math.atan2(Math.sin(a - p.yaw), Math.cos(a - p.yaw)) * Math.min(1, dt * 3);
        } else {
          // on board, or up the stairs: this one is gone, somebody else comes
          p.on = false;
          p.wait = 2 + rnd() * 30;
          p.off = p.state === 'board';
        }
        p.ph += move * 4.4;
        p.move = move > 0;
        if (Math.abs(p.z) > 50.5 && p.state !== 'board') y = 0;
      } else {
        p.wait -= dt;
        const t = trains.find((t) => t.door > 0.95 && t.left > 6);
        if (t && rnd() < dt * 0.35) {
          // gets off here
          this.spot(p);
          p.side = t.side;
          p.on = true;
          p.state = 'leave';
          p.door = any(DOORS);
          p.x = p.side * (L.hw + 0.8);
          p.z = p.door;
          const e = any(L.exits),
            x1 = (rnd() - 0.5) * 3,
            k = p.side * (L.hw - 1.2);
          p.go = [[k, p.door], ...this.through(k, p.door, x1, e * 51)];
        } else if (p.wait < 0) this.arrive(p);
      }
      const sw = p.on && p.move ? Math.sin(p.ph) * 0.5 : 0;
      _q.setFromAxisAngle(UP, p.yaw);
      _s.setScalar(p.on ? p.k : 0);
      _m.compose(_v.set(p.x, y + Math.abs(sw) * 0.05, st.s + p.z), _q, _s);
      for (let j = 0; j < 3; j++) this.m[j].setMatrixAt(i, _m);
      for (const s of [-1, 1]) {
        _l.setFromAxisAngle(XX, sw * s).premultiply(_q);
        _m.compose(
          _v.set(p.x + Math.cos(p.yaw) * s * 0.1, y + 0.8 * p.k, st.s + p.z - Math.sin(p.yaw) * s * 0.1),
          _l,
          _s,
        );
        this.m[s < 0 ? 3 : 4].setMatrixAt(i, _m);
      }
    });
    for (const m of this.m) m.instanceMatrix.needsUpdate = true;
  }
}
