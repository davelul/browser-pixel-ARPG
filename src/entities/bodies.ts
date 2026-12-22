import * as THREE from 'three';
import { slimeMat, slimeUniforms, solidMat, solidUniforms, veil } from '../engine/materials';
import { Rig } from '../engine/rig';
import { angDiff, clamp, part, rnd } from '../engine/util';
import { SHAPE, type Fx } from '../fx/fx';
import { heightAt, waterDepth } from '../world/terrain';
import { castAndReflect } from '../world/kit';
import type { Model, Motion } from './models';
import { gel } from './monsters/slime';
import { slice, toGeometry, type Soup } from './slice';

/** The visible part of a monster. Game logic only talks to this. */
export interface Body {
  mesh: THREE.Mesh;
  /** Champions carry the colour of their gift. */
  mark(col: THREE.Color, big: boolean, h: number): void;
  fx: THREE.Vector4;
  flash(v: number): void;
  shield(v: number): void;
  update(dt: number, m: Motion, vy: number, size: number, angry: number): void;
  push(dx: number, dz: number, k: number): void;
  dispose(): void;
}

// ------------------------------------------------------------------ jelly
const shard = part(new THREE.OctahedronGeometry(0.075).scale(0.6, 1.7, 0.6), '#ffffff', { emis: 0, flat: true });
/** A slow ring of splinters above the head, in the colour of the gift. */
class Halo {
  g = new THREE.Group();
  private u = solidUniforms();
  private mat = solidMat(this.u);
  private n: number;
  constructor(
    private rim: { value: THREE.Color },
    private col: THREE.Color,
    private big: boolean,
    h: number,
  ) {
    this.n = big ? 7 : 4;
    this.u.uFlashCol.value.copy(col).multiplyScalar(big ? 3 : 2.2);
    this.u.uFlash.value = 0.9;
    for (let i = 0; i < this.n; i++) {
      const m = castAndReflect(new THREE.Mesh(shard, this.mat));
      m.scale.setScalar(big ? 1.15 : 0.85);
      this.g.add(m);
    }
    this.g.position.y = h;
  }
  update(t: number) {
    const k = 0.75 + 0.25 * Math.sin(t * 4);
    this.rim.value.copy(this.col).multiplyScalar(k * (this.big ? 1.5 : 1));
    this.g.children.forEach((m, i) => {
      const a = (i / this.n) * 6.283 + t * 1.3;
      m.position.set(Math.sin(a) * 0.34, Math.sin(t * 2.4 + i * 1.9) * 0.05, Math.cos(a) * 0.34);
      m.rotation.set(0.25, a, 0, 'YXZ');
    });
  }
  dispose() {
    this.mat.dispose();
  }
}
export class Jelly implements Body {
  private halo: Halo | null = null;
  mesh: THREE.Mesh;
  u = slimeUniforms();
  fx: THREE.Vector4;
  private sq = 1;
  private sv = 0;
  private lean = new THREE.Vector2();
  private lv = new THREE.Vector2();
  private blink = rnd(3);
  private was = 0;
  private hurt = 0;
  private grown = 0.01;
  private top: THREE.Mesh | null = null;
  private topU = solidUniforms();
  constructor(
    public kind: string,
    col: string,
    deep: string,
    core: string,
  ) {
    const G = gel(kind);
    this.u.uCol.value.set(col);
    this.u.uDeep.value.set(deep);
    this.u.uCore.value.set(core);
    this.u.uPhase.value = rnd(9);
    this.u.uWob.value = 0.028;
    this.fx = this.u.uFx.value;
    this.u.uSort.value = ['green', 'pink', 'blue', 'gold', 'core', 'king'].indexOf(kind);
    this.mesh = castAndReflect(new THREE.Mesh(G.geo, slimeMat(this.u)));
    if (G.top) {
      this.top = castAndReflect(new THREE.Mesh(G.top, solidMat(this.topU)));
      this.topU.uFx.value = this.fx;
      this.mesh.add(this.top);
    }
  }
  mark(col: THREE.Color, big: boolean) {
    this.halo = new Halo(this.u.uRim, col, big, 1.38);
    this.mesh.add(this.halo.g);
  }
  flash(v: number) {
    this.u.uFlash.value = Math.max(this.u.uFlash.value, v);
    if (v > 0.5) {
      this.sv -= 6;
      this.hurt = 1;
    }
  }
  shield(v: number) {
    this.u.uShield.value = v;
  }
  push(dx: number, dz: number, k: number) {
    this.lv.x += dx * k;
    this.lv.y += dz * k;
  }
  update(dt: number, m: Motion, vy: number, size: number, angry: number) {
    const s = size / 0.62,
      air = m.air > 0.05;
    if (air && this.was <= 0.05) this.sv += 5;
    if (!air && this.was > 0.05) this.sv -= 9;
    this.was = m.air;
    const goal = air ? clamp(1 + Math.abs(vy) * 0.05, 1, 1.32) : m.an === 'squash' ? 1 - 0.45 * m.wind : m.an === 'stun' ? 0.72 : 1;
    this.sv += ((goal - this.sq) * 190 - this.sv * 9) * Math.min(dt, 0.03);
    if (m.wind > 0.5) this.sq += Math.sin(m.t * 70) * 0.01;
    this.sq = clamp(this.sq + this.sv * dt, 0.38, 1.6);
    const wx = 1 / Math.sqrt(this.sq);
    this.grown = Math.min(1, this.grown + dt * 4);
    this.mesh.scale.set(s * wx * this.grown, s * this.sq * this.grown, s * wx * this.grown);
    const d = Math.min(dt, 0.03);
    this.lv.x += (-this.lean.x * 150 - this.lv.x * 7) * d;
    this.lv.y += (-this.lean.y * 150 - this.lv.y * 7) * d;
    this.lean.addScaledVector(this.lv, d);
    const f = this.mesh.rotation.y,
      c = Math.cos(f),
      sn = Math.sin(f);
    this.u.uLean.value.set(clamp(this.lean.x * c - this.lean.y * sn, -0.45, 0.45), clamp(this.lean.x * sn + this.lean.y * c, -0.45, 0.45));
    this.u.uFlash.value *= Math.exp(-13 * dt);
    this.topU.uFlash.value = this.u.uFlash.value * 0.6;
    if (this.top) {
      // Ride along with the wobble, a little behind it
      const L = this.u.uLean.value;
      this.top.position.set(L.x * 0.9, 0, L.y * 0.9);
      this.top.rotation.set(L.y * 0.7 + Math.sin(m.t * 5 + this.u.uPhase.value) * 0.02, 0, -L.x * 0.7);
      this.top.scale.y = 1 + (1 / this.sq - 1) * 0.35;
      this.top.scale.x = this.top.scale.z = 1 + (Math.sqrt(this.sq) - 1) * 0.6;
    }
    // The mouth gapes on the way up and before a blow
    const gape = m.an === 'stun' ? 0.55 : air ? 0.85 : m.wind > 0.15 && m.wd > 0.3 ? m.wind : this.hurt;
    this.hurt *= Math.exp(-7 * dt);
    this.u.uMouth.value += (gape - this.u.uMouth.value) * Math.min(1, dt * 22);
    this.halo?.update(m.t);
    this.blink -= dt;
    if (this.blink < 0) this.blink = rnd(1.5, 5);
    this.u.uBlink.value = this.blink < 0.1 || m.an === 'stun' ? 6 : 1;
    this.u.uAnger.value = angry;
    this.mesh.updateMatrixWorld();
    this.u.uInv.value.copy(this.mesh.matrixWorld).invert();
  }
  dispose() {
    (this.mesh.material as THREE.Material).dispose();
    this.halo?.dispose();
    (this.top?.material as THREE.Material | undefined)?.dispose();
    this.mesh.removeFromParent();
  }
}

// ------------------------------------------------------------------ jointed monsters
export class Jointed implements Body {
  private halo: Halo | null = null;
  rig: Rig;
  mesh: THREE.Mesh;
  fx: THREE.Vector4;
  private sh = 0;
  private lean = new THREE.Vector2();
  private lv = new THREE.Vector2();
  private grown: number;
  private edge0 = 1;
  private hurt = 0;
  private age = 0;
  private from = new THREE.Vector3(NaN, 0, 0);
  private yaw = 0;
  /** Four springs in a row. Loose parts further out read from a later one. */
  private late = Array.from({ length: 4 }, () => ({ x: 0, y: 0, z: 0, w: 0, vx: 0, vy: 0, vz: 0, vw: 0 }));
  constructor(
    private model: Model,
    private big = false,
  ) {
    const u = solidUniforms();
    if (model.glow) u.uGlow.value.setRGB(...model.glow);
    if (model.cloth) u.uCloth.value.set(model.cloth);
    if (model.rim) u.uRim.value.setRGB(...model.rim);
    u.uDot.value = model.dot ?? 1;
    this.rig = new Rig(model.bones, u);
    this.mesh = this.rig.mesh;
    this.fx = u.uFx.value;
    this.grown = big || model.rise ? 1 : 0.02;
    u.uMetal.value.set('#8a8a94');
  }
  mark(col: THREE.Color, big: boolean, h: number) {
    this.halo = new Halo(this.rig.u.uRim, col, big, h + 0.22);
    this.mesh.add(this.halo.g);
  }
  flash(v: number) {
    this.rig.u.uFlash.value = Math.max(this.rig.u.uFlash.value, v * (this.big ? 0.42 : 0.75));
    if (v > 0.3) this.hurt = Math.max(this.hurt, this.big ? 0.35 : 1);
  }
  shield(v: number) {
    this.sh = v;
  }
  push(dx: number, dz: number, k: number) {
    this.lv.x += dx * k * 0.7;
    this.lv.y += dz * k * 0.7;
  }
  update(dt: number, m: Motion, _vy: number, size: number) {
    const r = this.rig,
      d = Math.min(dt, 0.03);
    r.zero();
    this.hurt *= Math.exp(-9 * dt);
    m.hurt = this.hurt;
    this.halo?.update(m.t);
    this.model.pose(r.b, m);
    this.follow(dt, m);
    this.trail(d, size);
    r.pose();
    this.age += dt;
    if (this.model.rise && this.age < 0.5) {
      const k = 1 - this.age / 0.5;
      this.mesh.position.y -= this.model.rise * size * k * k;
    }
    this.grown = Math.min(1, this.grown + dt * 4);
    this.mesh.scale.setScalar(size * this.grown);
    this.lv.x += (-this.lean.x * 130 - this.lv.x * 8) * d;
    this.lv.y += (-this.lean.y * 130 - this.lv.y * 8) * d;
    this.lean.addScaledVector(this.lv, d);
    const f = this.mesh.rotation.y,
      c = Math.cos(f),
      s = Math.sin(f);
    this.mesh.rotation.order = 'YXZ';
    this.mesh.rotation.x = clamp(this.lean.x * s + this.lean.y * c, -0.4, 0.4);
    this.mesh.rotation.z = clamp(-(this.lean.x * c - this.lean.y * s), -0.4, 0.4);
    const F = r.u.uFlash;
    F.value *= Math.exp(-13 * dt);
    if (this.sh > 0) {
      r.u.uFlashCol.value.setRGB(0.7, 1.1, 2.4);
      F.value = Math.max(Math.min(F.value, 0.6), 0.3 + 0.14 * Math.sin(m.t * 6));
    } else r.u.uFlashCol.value.setRGB(3, 2.8, 2.6);
    r.u.uEdge.value = this.edge0;
    veil(r.mat, this.fx.w > 0.01);
  }
  /** Bones glide towards the pose instead of jumping, quickly in a blow and slower as it settles. */
  private follow(dt: number, m: Motion) {
    const L = (this.parts ??= Object.values(this.rig.b)),
      A = (this.at ??= new Float32Array(L.length * 6).fill(NaN)),
      k = 1 - Math.exp(-dt * (m.hit > 0.4 ? 70 : m.wind > 0 || m.hit > 0.05 ? 34 : 20));
    L.forEach((o, i) => {
      const r = o.rotation,
        p = o.position,
        j = i * 6;
      if (isNaN(A[j])) A.set([r.x, r.y, r.z, p.x, p.y, p.z], j);
      A[j] += angDiff(r.x, A[j]) * k;
      A[j + 1] += angDiff(r.y, A[j + 1]) * k;
      A[j + 2] += angDiff(r.z, A[j + 2]) * k;
      A[j + 3] += (p.x - A[j + 3]) * k;
      A[j + 4] += (p.y - A[j + 4]) * k;
      A[j + 5] += (p.z - A[j + 5]) * k;
      r.set(A[j], A[j + 1], A[j + 2]);
      p.set(A[j + 3], A[j + 4], A[j + 5]);
    });
  }
  private at: Float32Array | null = null;
  private parts: THREE.Object3D[] | null = null;
  /** Tails, rags and ears follow the body through a chain of springs. */
  private trail(d: number, size: number) {
    const L = this.model.springs;
    if (!L || d <= 0) return;
    const p = this.mesh.position,
      f = this.mesh.rotation.y;
    if (isNaN(this.from.x) || this.from.distanceToSquared(p) > 2) {
      this.from.copy(p);
      this.yaw = f;
    }
    const c = Math.cos(f),
      s = Math.sin(f),
      vx = (p.x - this.from.x) / d / size,
      vz = (p.z - this.from.z) / d / size;
    let x = clamp(vx * c - vz * s, -9, 9),
      z = clamp(vx * s + vz * c, -9, 9),
      y = clamp((p.y - this.from.y) / d / size, -9, 9),
      w = clamp(angDiff(f, this.yaw) / d, -9, 9);
    this.from.copy(p);
    this.yaw = f;
    for (const q of this.late) {
      q.vx += ((x - q.x) * 170 - q.vx * 13) * d;
      q.vy += ((y - q.y) * 170 - q.vy * 13) * d;
      q.vz += ((z - q.z) * 170 - q.vz * 13) * d;
      q.vw += ((w - q.w) * 170 - q.vw * 13) * d;
      x = q.x += q.vx * d;
      y = q.y += q.vy * d;
      z = q.z += q.vz * d;
      w = q.w += q.vw * d;
    }
    for (const [n, i, k, turn] of L) {
      const o = this.rig.b[n].rotation,
        q = this.late[i];
      o.x += clamp((q.z + q.y * 0.6) * k, -1.1, 1.1);
      o.z -= clamp(q.x * k, -1, 1);
      if (turn) o.y -= clamp(q.w * turn * 0.4, -0.9, 0.9);
    }
  }
  dispose() {
    this.halo?.dispose();
    this.rig.dispose();
    this.mesh.removeFromParent();
  }
}

// ------------------------------------------------------------------ remains
interface Piece {
  m: THREE.Mesh;
  jelly: ReturnType<typeof slimeUniforms> | null;
  v: THREE.Vector3;
  w: THREE.Vector3;
  q: THREE.Quaternion;
  s: THREE.Vector3;
  r: number;
  t: number;
  life: number;
  goo: THREE.Color;
  rest: number;
  bled: number;
  wet: boolean;
}
type Cut = ReturnType<typeof toGeometry>[];
const cutCache = new Map<string, Cut[]>();
/**
 * Slices are made once per slime, tilt of the blade and number of cuts, facing +x. A slime is nearly
 * round, so turning the pieces towards the blade looks the same as cutting it there and then.
 */
export function cutSet(kind: string, tilt: number, cuts: number): Cut {
  const key = `${kind}${tilt}${cuts}`;
  let v = cutCache.get(key);
  if (!v) {
    const { soup } = gel(kind);
    v = Array.from({ length: cuts > 1 ? 2 : 1 }, () => {
      let soups: Soup[] = [soup];
      for (let i = 0; i < cuts; i++) {
        const n = (
            i
              ? new THREE.Vector3(rnd(-1, 1), rnd(-0.4, 0.4), rnd(-1, 1))
              : new THREE.Vector3(
                  ...(
                    [
                      [1, 0.05, 0],
                      [0.75, 0.66, 0],
                      [0.25, 0.97, 0],
                    ] as const
                  )[tilt],
                )
          ).normalize(),
          d = n.y * 0.42 + rnd(-0.05, 0.05);
        soups = soups.flatMap((q) => slice(q, n, d)).filter((q) => q.c.length > 12);
      }
      return soups.map(toGeometry);
    });
    cutCache.set(key, v);
  }
  return v[Math.floor(Math.random() * v.length)];
}
/** Slimes are really sliced along the blade. Everything else falls apart at the joints. */
export class Pieces {
  group = new THREE.Group();
  private ps: Piece[] = [];
  constructor(
    private fx: Fx,
    private max: number,
  ) {}
  private add(m: THREE.Mesh, p: Omit<Piece, 'm' | 'q' | 's' | 't' | 'rest' | 'bled' | 'w' | 'life'>, life = rnd(1.5, 2.3)) {
    castAndReflect(m);
    this.group.add(m);
    this.ps.push({
      m,
      q: m.quaternion.clone(),
      s: m.scale.clone(),
      t: 0,
      rest: 0,
      bled: 0,
      w: new THREE.Vector3(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6)),
      life,
      ...p,
    });
  }
  cut(b: Jelly, r: number, goo: THREE.Color, normal: THREE.Vector3, dx: number, dz: number, force: number, cuts: number) {
    b.mesh.updateMatrixWorld(true);
    const M = b.mesh.matrixWorld,
      n = normal.clone().transformDirection(M.clone().invert()),
      turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-n.z, n.x));
    for (const { g, c: c0 } of cutSet(b.kind, Math.abs(n.y) > 0.8 ? 2 : Math.abs(n.y) > 0.35 ? 1 : 0, cuts)) {
      const u = slimeUniforms(),
        c = c0.clone().applyQuaternion(turn);
      u.uCol.value.copy(b.u.uCol.value);
      u.uDeep.value.copy(b.u.uDeep.value);
      u.uCore.value.copy(b.u.uCore.value);
      u.uEyes.value = 0;
      u.uSort.value = b.u.uSort.value;
      u.uWob.value = 0.03;
      u.uPhase.value = rnd(9);
      u.uFlash.value = 0.85;
      u.uFx.value.copy(b.fx);
      const m = new THREE.Mesh(g, slimeMat(u)),
        v = c
          .clone()
          .sub(new THREE.Vector3(0, 0.42, 0))
          .transformDirection(M)
          .multiplyScalar(2.2 + force * 0.25);
      m.position.copy(c).applyMatrix4(M);
      m.quaternion.copy(b.mesh.quaternion).multiply(turn);
      m.scale.copy(b.mesh.scale);
      v.x += dx * force * rnd(0.3, 0.7);
      v.z += dz * force * rnd(0.3, 0.7);
      v.y = Math.abs(v.y) * 0.8 + rnd(1.8, 4.0);
      this.add(m, { jelly: u, v, r: r * (cuts > 1 ? 0.42 : 0.52), goo, wet: true });
    }
    this.trim();
  }
  shatter(b: Jointed, size: number, goo: THREE.Color, dx: number, dz: number, force: number, wet: boolean, max: number) {
    b.mesh.updateMatrixWorld(true);
    const u = solidUniforms();
    u.uGlow.value.copy(b.rig.u.uGlow.value);
    u.uCloth.value.copy(b.rig.u.uCloth.value);
    u.uMetal.value.copy(b.rig.u.uMetal.value);
    u.uFx.value.copy(b.fx).setW(0);
    const mat = solidMat(u),
      M = new THREE.Matrix4(),
      P = new THREE.Vector3(),
      Q = new THREE.Quaternion(),
      S = new THREE.Vector3();
    b.rig.shards.slice(0, max).forEach(({ g, i, c, r }) => {
      M.multiplyMatrices(b.mesh.matrixWorld, b.rig.mats[i]);
      M.decompose(P, Q, S);
      const m = new THREE.Mesh(g, mat);
      m.position.copy(c).applyMatrix4(M);
      m.quaternion.copy(Q);
      m.scale.copy(S);
      const a = rnd(6.28),
        v = new THREE.Vector3(
          Math.cos(a) * rnd(0.5, 2.4) + dx * force * rnd(0.3, 0.9),
          rnd(2.2, 5.4),
          Math.sin(a) * rnd(0.5, 2.4) + dz * force * rnd(0.3, 0.9),
        );
      this.add(m, { jelly: null, v, r: Math.max(0.05, r * S.x * 0.45), goo, wet }, rnd(1.7, 2.8));
    });
    void size;
    this.trim();
  }
  private trim() {
    while (this.ps.length > this.max) this.kill(this.ps.shift()!);
  }
  private kill(p: Piece) {
    // Geometry belongs to the kind and stays. The pieces of one monster share a material.
    this.group.remove(p.m);
    if (!this.ps.some((o) => o !== p && o.m.material === p.m.material)) (p.m.material as THREE.Material).dispose();
  }
  clear() {
    for (let p; (p = this.ps.pop());) this.kill(p);
  }
  update(dt: number) {
    const gone: Piece[] = [],
      e = new THREE.Quaternion(),
      ax = new THREE.Vector3(),
      flat = new THREE.Quaternion();
    this.ps = this.ps.filter((p) => {
      p.t += dt;
      const m = p.m,
        q = m.position;
      if (p.jelly) p.jelly.uFlash.value *= Math.exp(-11 * dt);
      if (p.t < 0.04) return true;
      p.v.y -= 14 * dt;
      q.addScaledVector(p.v, dt);
      const h = heightAt(q.x, q.z),
        k = Math.max(0, (p.t - p.life + 0.75) / 0.75),
        rr = p.r * (1 - k * 0.85);
      if (q.y < h + rr) {
        q.y = h + rr;
        if (p.v.y < -1.2) {
          if (waterDepth(q.x, q.z) > 0.03) this.fx.splash(q.x, q.z, p.r * 1.6);
          else if (p.wet) this.fx.splat.add(q.x, q.z, p.r * rnd(1.5, 2.2), p.goo);
          p.v.y *= -0.32;
          p.w.multiplyScalar(0.55);
        } else {
          p.v.y = 0;
          p.w.multiplyScalar(Math.exp(-9 * dt));
        }
        const f = Math.exp(-4.5 * dt);
        p.v.x *= f;
        p.v.z *= f;
      } else if (p.wet && (p.bled += dt) > 0.05 && p.t < 0.8) {
        p.bled = 0;
        this.fx.goo.spray(q, 1, p.goo, 0.7, 0.8, undefined, 1, p.r * 0.22);
      }
      const l = p.w.length();
      if (l > 0.01) p.q.premultiply(e.setFromAxisAngle(ax.copy(p.w).divideScalar(l), l * dt));
      if (k > 0) {
        if (p.jelly) {
          if (!p.rest) {
            p.rest = 1;
            if (waterDepth(q.x, q.z) < 0.02) this.fx.splat.add(q.x, q.z, p.r * 2.5, p.goo);
          }
          p.q.slerp(flat, dt * 1.5);
          m.scale.set(p.s.x * (1 + k * 0.35) * (1 - k * k * 0.5), p.s.y * (1 - k * 0.92), p.s.z * (1 + k * 0.35) * (1 - k * k * 0.5));
        } else {
          m.scale.copy(p.s).multiplyScalar(1 - k * 0.98);
          if (Math.random() < dt * 14)
            this.fx.parts.add({
              x: q.x,
              y: q.y,
              z: q.z,
              vy: rnd(0.4, 1.3),
              life: 0.5,
              s0: 0.07,
              s1: 0.02,
              r: p.goo.r * 2,
              g: p.goo.g * 2,
              b: p.goo.b * 2,
            });
        }
      }
      m.quaternion.copy(p.q);
      if (p.jelly) {
        m.updateMatrixWorld();
        p.jelly.uInv.value.copy(m.matrixWorld).invert();
      }
      if (p.t > p.life) {
        gone.push(p);
        return false;
      }
      return true;
    });
    gone.forEach((p) => this.kill(p));
  }
}

/** Shared burst for any kill: gore, light and the bright line of the cut. */
export function deathBurst(
  fx: Fx,
  view: THREE.Vector3,
  c: THREE.Vector3,
  r: number,
  goo: THREE.Color,
  wet: boolean,
  dx: number,
  dz: number,
  n: THREE.Vector3,
  k: number,
) {
  const a = Math.atan2(dx, dz),
    P = fx.parts;
  if (wet) {
    fx.goo.spray(c, Math.round(20 * k * (0.6 + r)), goo, 5.5, 6, a, 1.3, 0.065 + r * 0.07);
    fx.goo.spray(c, Math.round(9 * k * (0.6 + r)), goo, 3, 7, undefined, 1, 0.05 + r * 0.06);
    fx.splat.add(c.x, c.z, r * 2.5, goo);
    for (let i = 0; i < 4; i++)
      fx.splat.add(
        c.x + dx * (0.7 + i * 0.5) + rnd(-0.3, 0.3),
        c.z + dz * (0.7 + i * 0.5) + rnd(-0.3, 0.3),
        r * rnd(0.6, 1.2),
        goo,
        1.7,
        Math.atan2(dz, dx),
      );
  } else
    P.burst(Math.round(26 * k), c, 5, 5, {
      shape: SHAPE.PIXEL,
      add: 0,
      grav: 14,
      life: 1.1,
      s0: 0.1,
      s1: 0.06,
      r: goo.r * 0.6,
      g: goo.g * 0.6,
      b: goo.b * 0.6,
      ground: true,
      spin: 9,
    });
  P.burst(8, c, 2.2, 1.6, {
    shape: SHAPE.PUFF,
    add: 0.35,
    life: 0.55,
    s0: 0.45 + r * 0.5,
    s1: 1.1 + r,
    drag: 3,
    r: goo.r * 0.7,
    g: goo.g * 0.7,
    b: goo.b * 0.7,
    a: 0.55,
  });
  fx.flash(c, 3.5 + r, 0.3, [goo.r * 1.6 + 0.2, goo.g * 1.6 + 0.2, goo.b * 1.6 + 0.2]);
  const t = new THREE.Vector3().crossVectors(n, view).normalize();
  for (let i = -7; i <= 7; i++)
    P.add({
      x: c.x + t.x * i * 0.13,
      y: c.y + t.y * i * 0.13,
      z: c.z + t.z * i * 0.13,
      vx: t.x * i * 0.9,
      vy: t.y * i * 0.9,
      vz: t.z * i * 0.9,
      life: 0.17,
      s0: 0.15 - Math.abs(i) * 0.014,
      s1: 0.02,
      r: 3.5,
      g: 3.4,
      b: 3,
    });
  if (waterDepth(c.x, c.z) > 0.03) fx.splash(c.x, c.z, 1 + r);
}
