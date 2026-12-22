import * as THREE from 'three';
import { LAYER } from '../engine/globals';
import { depthMat, solidMat, solidUniforms } from '../engine/materials';
import { damp, merge, part, PAT, rnd, roughen, seeded } from '../engine/util';
import { SHAPE, type Fx } from '../fx/fx';
import type { Obstacle } from './kit';
import { heightAt } from './terrain';

export interface GateLook {
  col: string;
  glow: string;
  pat: number;
}
/** A crooked thorn with a glowing vein, one unit tall. */
function thorn(L: GateLook) {
  const g: THREE.BufferGeometry[] = [],
    n = 7,
    pt = (t: number) => new THREE.Vector3(Math.sin(t * 2.2) * 0.2, t, Math.cos(t * 3.1) * 0.06),
    up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const a = pt(i / n),
      d = pt((i + 1.1) / n).sub(a),
      l = d.length(),
      w = 0.13 * (1 - i / n) + 0.012,
      q = new THREE.Quaternion().setFromUnitVectors(up, d.normalize()),
      put = (c: THREE.BufferGeometry) => c.applyQuaternion(q).translate(a.x, a.y, a.z);
    g.push(part(put(roughen(new THREE.CylinderGeometry(w * 0.84, w, l, 7, 2).translate(0, l / 2, 0), 0.2, 5, i)), L.col, { pat: L.pat }));
    if (i > 0 && i < 5) {
      const s = i % 2 ? 1 : -1;
      g.push(part(put(new THREE.ConeGeometry(0.03, 0.2, 5).rotateZ(-s * 1.2).translate(s * w * 1.5, l * 0.4, 0)), L.col, { pat: L.pat }));
      g.push(
        part(put(new THREE.BoxGeometry(w * 0.3, l * 0.7, w * 0.5).translate(0, l / 2, w * 0.86)), L.glow, { emis: 1.7, pat: PAT.RUNE }),
      );
    }
  }
  return merge(g);
}

/** A wall of thorns across a path. It sinks into the ground when the way opens. */
export class Gate {
  group = new THREE.Group();
  box: Obstacle;
  shut: boolean;
  private k: number;
  private mesh: THREE.InstancedMesh;
  private glow: THREE.Color;
  constructor(
    readonly m: { x: number; z: number; a: number; w: number },
    L: GateLook,
    shut: boolean,
  ) {
    const { x, z, a, w } = m,
      R = seeded(Math.round(x * 13 + z * 7)),
      n = Math.round(w * 4.6),
      cs = Math.cos(a),
      sn = Math.sin(a),
      M = new THREE.Matrix4();
    this.shut = shut;
    this.k = shut ? 1 : 0;
    this.glow = new THREE.Color(L.glow);
    this.box = { x, z, r: w + 1.2, w, d: 0.75, a };
    this.mesh = new THREE.InstancedMesh(thorn(L), solidMat(solidUniforms()), n);
    this.mesh.castShadow = true;
    this.mesh.userData.depth = depthMat;
    this.mesh.layers.set(LAYER.REFLECT);
    this.mesh.layers.enable(LAYER.SHADOW);
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * 2 * w - w,
        v = (R() - 0.5) * 1.1,
        px = x + u * cs + v * sn,
        pz = z - u * sn + v * cs,
        h = 1.7 + R() * 1.1 + Math.abs(u / w) * 0.7;
      M.compose(
        new THREE.Vector3(px, heightAt(px, pz) - 0.1, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.7, R() * 6.28, (R() - 0.5) * 0.7)),
        new THREE.Vector3(1.5, h, 1.5),
      );
      this.mesh.setMatrixAt(i, M);
      this.mesh.setColorAt(i, new THREE.Color().setScalar(0.8 + R() * 0.4));
    }
    this.mesh.computeBoundingSphere();
    this.group.add(this.mesh);
    this.pose();
  }
  private pose() {
    this.group.position.y = (this.k - 1) * 3.6;
    this.group.visible = this.k > 0.02;
  }
  update(dt: number, fx: Fx, near: boolean) {
    const to = this.shut ? 1 : 0;
    if (Math.abs(this.k - to) > 0.004) {
      this.k += (to - this.k) * damp(this.shut ? 7 : 2.6, dt);
      this.pose();
      if (near)
        for (let i = 0; i < 2; i++) {
          const u = rnd(-this.m.w, this.m.w),
            x = this.m.x + u * Math.cos(this.m.a),
            z = this.m.z - u * Math.sin(this.m.a);
          fx.parts.add({
            x,
            y: heightAt(x, z) + 0.2,
            z,
            vy: rnd(0.5, 2),
            life: 0.8,
            s0: 0.4,
            s1: 1,
            shape: SHAPE.PUFF,
            add: 0,
            r: 0.17,
            g: 0.15,
            b: 0.14,
            a: 0.5,
          });
        }
    }
    if (near && this.shut) {
      const c = this.glow;
      fx.light(new THREE.Vector3(this.m.x, 1.1, this.m.z), 5, new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(1.6), 8);
    }
  }
  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
    this.group.removeFromParent();
  }
}
