import * as THREE from 'three';
import { LAYER } from '../engine/globals';
import { portalMat } from '../engine/materials';
import { clamp, damp, rnd } from '../engine/util';
import { DISC, type Disc, type Fx } from './fx';
import { heightAt } from '../world/terrain';

const quad = new THREE.PlaneGeometry(2, 2);
/** Half the width and height of an open portal, in metres. */
export const PORTAL_W = 0.92,
  PORTAL_H = 1.34;

/** An upright door of light that always faces the camera. */
export class Portal {
  pos: THREE.Vector3;
  /** Middle of the light. */
  mid: THREE.Vector3;
  open = true;
  private k = 0;
  private t = 0;
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private disc: Disc;
  constructor(
    private fx: Fx,
    x: number,
    z: number,
    private col: THREE.Color,
  ) {
    this.pos = new THREE.Vector3(x, heightAt(x, z), z);
    this.mid = this.pos.clone().setY(this.pos.y + PORTAL_H + 0.06);
    this.mesh = Portal.sample(col);
    this.mesh.position.copy(this.mid);
    this.mesh.scale.set(0.01, 0.01, 1);
    fx.group.add(this.mesh);
    this.disc = fx.disc(DISC.RUNE, this.pos, 1.5, 60, col.clone());
    fx.flash(this.mid.clone(), 7, 0.6, [col.r * 1.4, col.g * 1.4, col.b * 1.4]);
  }
  /** Also drawn once behind the curtain, so the shader is ready before it is needed. */
  static sample(col: THREE.Color) {
    const m = new THREE.Mesh(quad, portalMat(col));
    m.layers.set(LAYER.FX);
    m.renderOrder = 3;
    m.frustumCulled = false;
    return m;
  }
  /** Returns false when it has closed and is gone. */
  update(dt: number) {
    this.t += dt;
    this.k += ((this.open ? 1 : 0) - this.k) * damp(this.open ? 11 : 9, dt);
    if (!this.open && this.k < 0.03) {
      this.dispose();
      return false;
    }
    const k = clamp(this.k, 0, 1),
      pop = this.open ? 1 + 0.22 * Math.sin(Math.min(1, this.t / 0.42) * Math.PI) : 1,
      c = this.col;
    // Opens as a slit that widens, and closes the same way
    this.mesh.scale.set((PORTAL_W + 0.5) * k * k * pop, (PORTAL_H + 0.5) * Math.min(1, k * 1.5) * pop, 1);
    this.mesh.material.uniforms.uK.value = Math.min(1, k * 1.4);
    this.fx.light(this.mid.clone(), 6.5, new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.9 * k), 40);
    if (Math.random() < dt * 46) {
      // Sparks are drawn in while it is open
      const a = rnd(6.28),
        r = rnd(1.5, 2.3),
        s = this.fx.parts,
        life = rnd(0.35, 0.6),
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      const right = { x: Math.SQRT1_2, z: -Math.SQRT1_2 };
      s.add({
        x: this.mid.x + right.x * x,
        y: Math.max(this.pos.y + 0.05, this.mid.y + y),
        z: this.mid.z + right.z * x,
        vx: (-right.x * x * 0.8) / life,
        vy: (-y * 0.8) / life,
        vz: (-right.z * x * 0.8) / life,
        life,
        s0: 0.1,
        s1: 0.02,
        r: c.r,
        g: c.g,
        b: c.b,
      });
    }
    return true;
  }
  dispose() {
    this.fx.endDisc(this.disc);
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
  }
}
