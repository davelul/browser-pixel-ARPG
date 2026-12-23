import * as THREE from 'three';
import { LAYER, WATER_Y } from '../engine/globals';
import { depthMat, slashMat, solidMat, zapMat } from '../engine/materials';
import { merge, part, PAT, rnd, seeded } from '../engine/util';
import { heightAt } from '../world/terrain';

export interface SlashOpts {
  /** Angles measured to the left of forward, in radians. The blade travels from `a0` to `a1`. */
  a0: number;
  a1: number;
  r0: number;
  r1: number;
  dur: number;
  col: THREE.Color;
  /** Tips the plane of the cut: 0 lies flat, a quarter turn stands on edge. */
  roll?: number;
  pitch?: number;
  /** Follows this point while it lives. */
  follow?: THREE.Vector3;
  k?: number;
  /** A cut of shadow, black with a burning edge. */
  shade?: boolean;
}
interface Slash {
  m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  t: number;
  dur: number;
  y: number;
  follow?: THREE.Vector3;
}
/** Painted crescents that hang in the air where a blade passed. */
export class Slashes {
  group = new THREE.Group();
  private pool: Slash[] = [];
  private i = 0;
  private n = new THREE.Vector3();
  constructor(
    n: number,
    private view: () => THREE.Vector3,
  ) {
    const g = new THREE.PlaneGeometry(1, 1, 64, 1).translate(0.5, 0.5, 0);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, slashMat());
      m.visible = false;
      m.frustumCulled = false;
      m.layers.set(LAYER.FX);
      m.renderOrder = 9;
      m.rotation.order = 'YXZ';
      this.group.add(m);
      this.pool.push({ m, t: 9, dur: 1, y: 0 });
    }
  }
  add(p: THREE.Vector3, face: number, y: number, o: SlashOpts) {
    const s = this.pool[this.i++ % this.pool.length],
      u = s.m.material.uniforms;
    s.t = 0;
    s.dur = o.dur;
    s.y = y;
    s.follow = o.follow;
    s.m.visible = true;
    s.m.position.set(p.x, p.y + y, p.z);
    // A cut on edge towards the camera would be a hairline, so it leans over until its face shows.
    let roll = o.roll ?? 0;
    for (let i = 0; i < 8; i++) {
      s.m.rotation.set(o.pitch ?? 0, face, roll);
      if (Math.abs(this.n.set(0, 1, 0).applyEuler(s.m.rotation).dot(this.view())) > 0.33) break;
      roll *= 0.9;
    }
    u.uArcs.value.set(o.a0, o.a1, o.r0, o.r1);
    u.uCol.value.copy(o.col);
    u.uSeed.value = rnd(99);
    u.uPow.value = o.k ?? 1;
    u.uShade.value = o.shade ? 1 : 0;
    u.uK.value = 0;
  }
  update(dt: number) {
    for (const s of this.pool) {
      if (!s.m.visible) continue;
      s.t += dt;
      if (s.t >= s.dur) {
        s.m.visible = false;
        continue;
      }
      if (s.follow) s.m.position.set(s.follow.x, s.follow.y + s.y, s.follow.z);
      s.m.material.uniforms.uK.value = s.t / s.dur;
    }
  }
  clear() {
    for (const s of this.pool) s.m.visible = false;
  }
}

const SEG = 15,
  ARMS = 3;
interface Zap {
  m: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  a: THREE.Vector3;
  b: THREE.Vector3;
  t: number;
  dur: number;
  re: number;
  w: number;
}
/** Jagged lightning with side branches. It finds a new path every few frames. */
export class Zaps {
  group = new THREE.Group();
  private pool: Zap[] = [];
  private i = 0;
  constructor(
    n: number,
    private view: () => THREE.Vector3,
  ) {
    for (let i = 0; i < n; i++) {
      const g = new THREE.BufferGeometry(),
        ix: number[] = [];
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * ARMS * 6), 3));
      const uv = new Float32Array(SEG * ARMS * 4);
      for (let a = 0; a < ARMS; a++)
        for (let j = 0; j < SEG; j++) {
          const q = a * SEG + j;
          uv.set([-1, j / (SEG - 1), 1, j / (SEG - 1)], q * 4);
          if (j < SEG - 1) ix.push(q * 2, q * 2 + 1, q * 2 + 2, q * 2 + 1, q * 2 + 3, q * 2 + 2);
        }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(ix);
      const m = new THREE.Mesh(g, zapMat());
      m.visible = false;
      m.frustumCulled = false;
      m.layers.set(LAYER.FX);
      m.renderOrder = 12;
      this.group.add(m);
      this.pool.push({ m, a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0, dur: 0, re: 0, w: 0.1 });
    }
  }
  add(a: THREE.Vector3, b: THREE.Vector3, col: THREE.Color, w = 0.11, dur = 0.24) {
    const z = this.pool[this.i++ % this.pool.length];
    z.a.copy(a);
    z.b.copy(b);
    z.t = 0;
    z.dur = dur;
    z.re = 0;
    z.w = w;
    z.m.visible = true;
    z.m.material.uniforms.uCol.value.copy(col);
    this.path(z);
  }
  private path(z: Zap) {
    const P = z.m.geometry.attributes.position as THREE.BufferAttribute,
      v = this.view(),
      d = z.b.clone().sub(z.a),
      L = d.length() || 1,
      s = d.clone().cross(v).normalize(),
      u = s.clone().cross(d).normalize(),
      main: THREE.Vector3[] = [];
    for (let a = 0; a < ARMS; a++) {
      const from = a ? main[3 + Math.floor(rnd(SEG - 7))] : z.a,
        to = a
          ? from
              .clone()
              .addScaledVector(d, rnd(0.18, 0.34))
              .addScaledVector(s, rnd(-0.3, 0.3) * L)
              .addScaledVector(u, rnd(-0.12, 0.2) * L)
          : z.b,
        J = Math.min(0.5, L * 0.13) * (a ? 0.5 : 1);
      let o1 = 0,
        o2 = 0;
      for (let j = 0; j < SEG; j++) {
        const t = j / (SEG - 1),
          e = Math.sin(t * Math.PI);
        o1 = o1 * 0.45 + rnd(-J, J);
        o2 = o2 * 0.45 + rnd(-J, J) * 0.6;
        const p = from
            .clone()
            .lerp(to, t)
            .addScaledVector(s, o1 * e)
            .addScaledVector(u, o2 * e),
          w = z.w * (a ? 0.45 * (1 - t) : 1);
        if (!a) main.push(p);
        const q = (a * SEG + j) * 2;
        P.setXYZ(q, p.x - s.x * w, p.y - s.y * w, p.z - s.z * w);
        P.setXYZ(q + 1, p.x + s.x * w, p.y + s.y * w, p.z + s.z * w);
      }
    }
    P.needsUpdate = true;
  }
  update(dt: number) {
    for (const z of this.pool) {
      if (!z.m.visible) continue;
      z.t += dt;
      if (z.t >= z.dur) {
        z.m.visible = false;
        continue;
      }
      if ((z.re += dt) > 0.045) {
        z.re = 0;
        this.path(z);
      }
      z.m.material.uniforms.uK.value = 1 - z.t / z.dur;
    }
  }
  clear() {
    for (const z of this.pool) z.m.visible = false;
  }
}

interface Rock {
  p: THREE.Vector3;
  v: THREE.Vector3;
  e: THREE.Euler;
  w: THREE.Vector3;
  s: number;
  t: number;
  life: number;
}
interface Spike {
  p: THREE.Vector3;
  q: THREE.Quaternion;
  s: number;
  h: number;
  t: number;
  life: number;
  wait: number;
}
/** A cluster of three six-sided crystals, one metre high. */
const crystal = () => {
  const one = (r: number, h: number, x: number, z: number, lx: number, lz: number) => {
    const g = new THREE.CylinderGeometry(r * 0.72, r, h * 0.72, 6, 1),
      tip = new THREE.ConeGeometry(r * 0.72, h * 0.28, 6, 1).translate(0, h * 0.5, 0);
    for (const q of [g, tip])
      q.translate(0, h * 0.36, 0)
        .rotateX(lx)
        .rotateZ(lz)
        .translate(x, 0, z);
    // The point sits off centre, as if the crystal had grown towards the light
    const o = { flat: true, emis: 0.22, pat: PAT.CRYSTAL };
    return [part(g, '#ffffff', o), part(tip, '#ffffff', { ...o, emis: 0.4 })];
  };
  return merge([...one(0.15, 1, 0, 0, 0, 0), ...one(0.1, 0.62, 0.13, 0.03, 0.12, -0.38), ...one(0.085, 0.46, -0.1, 0.09, 0.42, 0.3)]);
};
const solid = (g: THREE.BufferGeometry, n: number) => {
  const m = new THREE.InstancedMesh(g, solidMat(), n);
  m.setColorAt(0, new THREE.Color());
  m.count = 0;
  m.frustumCulled = false;
  m.castShadow = true;
  m.userData.depth = depthMat;
  m.layers.set(LAYER.REFLECT);
  m.layers.enable(LAYER.SHADOW);
  return m;
};
/** Solid things torn loose by a blow: stones that bounce, and spikes that shoot out of the ground. */
export class Chunks {
  group = new THREE.Group();
  private rocks: Rock[] = [];
  private spikes: Spike[] = [];
  private rm: THREE.InstancedMesh;
  private sm: THREE.InstancedMesh;
  private M = new THREE.Matrix4();
  private Q = new THREE.Quaternion();
  private S = new THREE.Vector3();
  /** Colour of the ground here, set by the map. */
  ground = new THREE.Color('#5a5048');
  constructor(
    private nr: number,
    private ns: number,
  ) {
    const r = new THREE.DodecahedronGeometry(1, 0),
      S = seeded(5),
      p = r.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.1, p.getY(i) * 0.7, p.getZ(i) * (0.8 + S() * 0.02));
    this.rm = solid(part(r, '#ffffff', { flat: true }), nr);
    this.sm = solid(crystal(), ns);
    this.group.add(this.rm, this.sm);
  }
  burst(at: THREE.Vector3, n: number, sp: number, up: number, size = 0.13, dir?: number) {
    for (let i = 0; i < n; i++) {
      if (this.rocks.length >= this.nr) this.rocks.shift();
      const a = dir === undefined ? rnd(6.283) : dir + rnd(-0.9, 0.9),
        v = sp * rnd(0.35, 1);
      this.rocks.push({
        p: new THREE.Vector3(at.x + Math.sin(a) * 0.3, at.y + 0.1, at.z + Math.cos(a) * 0.3),
        v: new THREE.Vector3(Math.sin(a) * v, up * rnd(0.4, 1), Math.cos(a) * v),
        e: new THREE.Euler(rnd(6), rnd(6), rnd(6)),
        w: new THREE.Vector3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)),
        s: size * rnd(0.4, 1.25),
        t: 0,
        life: rnd(1.3, 2.4),
      });
    }
  }
  spike(x: number, z: number, h: number, lean: number, dir: number, wait = 0, life = 1.1) {
    if (this.spikes.length >= this.ns) this.spikes.shift();
    this.spikes.push({
      p: new THREE.Vector3(x, heightAt(x, z) - 0.06, z),
      q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(dir), 0, -Math.sin(dir)), lean),
      s: h * rnd(0.8, 1.15),
      h,
      t: 0,
      life: life * rnd(0.85, 1.2),
      wait,
    });
  }
  /** A crown of ice pointing outwards. */
  ring(at: THREE.Vector3, r: number, n: number, h: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + rnd(-0.15, 0.15),
        d = r * rnd(0.6, 1);
      this.spike(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, h * rnd(0.6, 1.2), rnd(0.25, 0.6), a, d * 0.03);
    }
  }
  update(dt: number) {
    this.rocks = this.rocks.filter((r) => (r.t += dt) < r.life);
    let n = 0;
    for (const r of this.rocks) {
      r.v.y -= 19 * dt;
      r.p.addScaledVector(r.v, dt);
      const h = Math.max(heightAt(r.p.x, r.p.z), WATER_Y - 0.2) + r.s * 0.4;
      if (r.p.y < h) {
        r.p.y = h;
        r.v.y = Math.abs(r.v.y) > 1.6 ? r.v.y * -0.38 : 0;
        r.v.x *= 0.62;
        r.v.z *= 0.62;
        r.w.multiplyScalar(0.55);
      }
      r.e.x += r.w.x * dt;
      r.e.y += r.w.y * dt;
      r.e.z += r.w.z * dt;
      const k = r.s * Math.min(1, (r.life - r.t) * 3);
      this.rm.setMatrixAt(n, this.M.compose(r.p, this.Q.setFromEuler(r.e), this.S.setScalar(k)));
      this.rm.setColorAt(n++, this.ground);
    }
    this.rm.count = n;
    this.spikes = this.spikes.filter((s) => (s.t += dt) < s.life + s.wait);
    n = 0;
    for (const s of this.spikes) {
      const t = s.t - s.wait;
      if (t < 0) continue;
      const g = Math.min(1, t / 0.08),
        k = g * (1 + 0.25 * Math.sin(Math.min(1, t / 0.2) * Math.PI)) * Math.min(1, (s.life - t) * 5);
      this.sm.setMatrixAt(n, this.M.compose(s.p, s.q, this.S.set(s.h * 0.9, s.s * k, s.h * 0.9)));
      this.sm.setColorAt(n++, ICE);
    }
    this.sm.count = n;
    for (const m of [this.rm, this.sm]) {
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
  clear() {
    this.rocks = [];
    this.spikes = [];
    this.rm.count = this.sm.count = 0;
  }
}
const ICE = new THREE.Color(0.42, 0.78, 0.98);
