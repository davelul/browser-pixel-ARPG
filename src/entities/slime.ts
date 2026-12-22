import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARENA_R, LAYER } from '../engine/globals';
import { depthMat, slimeMat, slimeUniforms, solidMat } from '../engine/materials';
import { angDiff, clamp, damp, merge, part, rnd } from '../engine/util';
import { heightAt, waterDepth } from '../world/terrain';
import type { Fx } from '../fx/fx';
import { slice, toGeometry, type Soup } from './slice';

export type Kind = 'green' | 'blue' | 'pink' | 'gold' | 'king';
interface Def { name: string; col: string; deep: string; core: string; size: number; hp: number; dmg: number; speed: number; xp: number; goo: THREE.Color; loot: number }
const D = (name: string, col: string, deep: string, core: string, size: number, hp: number, dmg: number, speed: number, xp: number, loot: number): Def => ({ name, col, deep, core, size, hp, dmg, speed, xp, loot, goo: new THREE.Color(col) });
export const KINDS: Record<Kind, Def> = {
  green: D('Skogslim', '#6fe02c', '#10a832', '#06b04a', 0.52, 26, 8, 1, 6, 1), blue: D('Tåkeslim', '#38b4ff', '#1240a8', '#e9fbff', 0.56, 30, 10, 0.8, 9, 1.3),
  pink: D('Bærslim', '#ff4fa0', '#8c1468', '#5a0b52', 0.38, 14, 6, 1.45, 5, 0.8), gold: D('Gullslim', '#ffc93a', '#b8680c', '#fff3b0', 0.46, 40, 5, 1.5, 25, 8), king: D('Slimkongen', '#58d83a', '#14603a', '#ffcf4a', 1.55, 520, 20, 0.75, 120, 22),
};

const baseGeo = (() => {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.62, 6); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const w = 1 + Math.max(0, -y) * 0.22 - Math.max(0, y) * 0.12; x *= w; z *= w; y = y < 0 ? y * 0.6 : y * 1.02; p.setXYZ(i, x, y + 0.37, z); } g.computeVertexNormals(); return g.toNonIndexed();
})();
const baseSoup: Soup = { p: Array.from(baseGeo.attributes.position.array), n: Array.from(baseGeo.attributes.normal.array), c: new Array(baseGeo.attributes.position.count).fill(0) };
export const crownGeo = (() => { const gs = [part(new THREE.CylinderGeometry(0.27, 0.24, 0.12, 12, 1, true), '#ffc83c', { metal: 1 })]; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; gs.push(part(new THREE.ConeGeometry(0.065, 0.18, 4).translate(Math.cos(a) * 0.255, 0.13, Math.sin(a) * 0.255), '#ffc83c', { metal: 1 }), part(new THREE.OctahedronGeometry(0.035).translate(Math.cos(a + 0.52) * 0.27, 0, Math.sin(a + 0.52) * 0.27), i % 2 ? '#ff3355' : '#45d8ff', { emis: 1 })); } return merge(gs); })();

export interface World { hero: THREE.Vector3; heroAlive: boolean; fx: Fx; slimes: Slime[]; push: (p: THREE.Vector3, r: number) => void; hitHero: (dmg: number, from: THREE.Vector3, r: number) => boolean; shot: (from: THREE.Vector3, to: THREE.Vector3, dmg: number, c: THREE.Color) => void; sound: (n: string, v?: number, p?: number) => void; shake: (n: number) => void; slam: (p: THREE.Vector3, r: number, dmg: number, c: THREE.Color) => void }
type State = 'enter' | 'wait' | 'squash' | 'air' | 'land' | 'stun';

export class Slime {
  mesh: THREE.Mesh; u = slimeUniforms(); def: Def; hp: number; max: number; pos = new THREE.Vector3(); vel = new THREE.Vector3(); r: number; face = 0; dead = false; slow = 0; burn = 0; elite = false;
  private st: State = 'enter'; private t = 0; private wait = rnd(0.1, 0.5); private sq = 1; private sv = 0; private atk = false; private hitDone = false; private lean = new THREE.Vector2(); private lv = new THREE.Vector2(); private cd = rnd(0.8, 2); private blink = rnd(3); private crown?: THREE.Mesh; private hops = 0;
  constructor(public kind: Kind, x: number, z: number, lvl: number, public scale = 1) {
    const d = (this.def = KINDS[kind]); this.max = this.hp = d.hp * Math.pow(1.13, lvl - 1) * scale * scale; this.r = d.size * scale; this.pos.set(x, heightAt(x, z), z);
    this.u.uCol.value.set(d.col); this.u.uDeep.value.set(d.deep); this.u.uCore.value.set(d.core); this.u.uPhase.value = rnd(9); this.u.uWob.value = 0.028;
    this.mesh = new THREE.Mesh(baseGeo, slimeMat(this.u)); this.mesh.castShadow = true; this.mesh.userData.depth = depthMat; this.mesh.layers.set(LAYER.REFLECT); this.mesh.layers.enable(LAYER.SHADOW); this.mesh.scale.setScalar(0.01);
    if (kind === 'king') { this.crown = new THREE.Mesh(crownGeo, solidMat()); this.crown.castShadow = true; this.crown.userData.depth = depthMat; this.crown.layers.set(LAYER.REFLECT); this.crown.layers.enable(LAYER.SHADOW); this.crown.position.set(0, 1.02, 0); this.crown.rotation.z = 0.14; this.mesh.add(this.crown); }
  }
  get size() { return this.r / 0.62; }
  /** Leap in from the undergrowth, or drop from the sky for the king. */
  enter(tx: number, tz: number) { this.st = 'air'; this.t = 0; if (this.kind === 'king') { this.pos.set(tx, 15, tz); this.vel.set(0, -4, 0); } else { const T = 0.85; this.pos.y += 0.6; this.vel.set((tx - this.pos.x) / T, 13 * T * 0.5, (tz - this.pos.z) / T); } this.face = Math.atan2(tx - this.pos.x, tz - this.pos.z); }
  hurt(dmg: number, dx: number, dz: number, knock: number) { this.hp -= dmg; this.u.uFlash.value = 1; const k = knock / (0.6 + this.r * this.r * 2.4); this.vel.x += dx * k; this.vel.z += dz * k; this.sv -= 7; this.lv.x += dx * 9; this.lv.y += dz * 9; if (this.kind !== 'king' && this.st !== 'air') { this.st = 'stun'; this.t = 0.16; this.atk = false; } }
  update(dt: number, w: World) {
    const { pos, vel, u } = this, f = this.slow > 0 ? 0.45 : 1; this.slow -= dt; const h = heightAt(pos.x, pos.z), dt2 = dt * f; this.t += this.st === 'stun' ? -dt : dt2; const dx = w.hero.x - pos.x, dz = w.hero.z - pos.z, dist = Math.hypot(dx, dz) || 1; this.cd -= dt2;
    const sp = this.def.speed, king = this.kind === 'king';
    const jump = (tx: number, tz: number, T: number) => { this.st = 'air'; this.t = 0; this.hitDone = false; vel.set((tx - pos.x) / T, 13 * T * 0.5, (tz - pos.z) / T); pos.y += 0.02; this.sv += 5; if (dist < 9) w.sound('hop', 0.25 * this.scale, king ? 0.5 : 1.2 / (this.r + 0.5)); };
    if (this.st === 'wait') {
      this.face += angDiff(Math.atan2(dx, dz), this.face) * damp(7, dt);
      if (this.t > this.wait && w.heroAlive) { this.st = 'squash'; this.t = 0; const reach = king ? 5.5 : 2.5 + this.r; this.atk = this.cd <= 0 && this.kind !== 'gold' && (this.kind === 'blue' ? dist < 7.5 : dist < reach); }
    } else if (this.st === 'squash') {
      const T = this.atk ? (king ? 0.62 : 0.4) : 0.15 / sp; const k = Math.min(1, this.t / T); this.sv += ((this.atk ? 0.55 : 0.72) - this.sq) * 260 * dt; if (this.atk) { this.sq += Math.sin(this.t * 70) * 0.012; this.face += angDiff(Math.atan2(dx, dz), this.face) * damp(9, dt); }
      if (this.atk && this.kind === 'blue' && k >= 1) { w.shot(pos.clone().add(new THREE.Vector3(0, this.r * 1.2, 0)), w.hero.clone(), this.def.dmg, this.def.goo); this.st = 'wait'; this.t = 0; this.wait = 0.9; this.cd = rnd(2.2, 3.4); this.sv += 9; this.atk = false; }
      else if (k >= 1) {
        if (this.atk) { const L = Math.min(dist + (king ? 0 : 0.7), king ? 6 : 3.4); jump(pos.x + (dx / dist) * L, pos.z + (dz / dist) * L, king ? 0.8 : 0.46); this.cd = king ? rnd(1.6, 2.4) : rnd(1.5, 2.8); }
        else { let a = Math.atan2(dx, dz) + rnd(-0.45, 0.45); if (this.kind === 'gold') a += Math.PI + rnd(-0.7, 0.7); if (this.kind === 'blue' && dist < 4) a += 2.2; const L = Math.min((king ? 1.7 : 1.35) * (0.8 + sp * 0.3), Math.max(0.5, dist - 0.7 - this.r)); jump(pos.x + Math.sin(a) * L, pos.z + Math.cos(a) * L, king ? 0.55 : 0.38 / Math.sqrt(sp)); }
      }
    } else if (this.st === 'air') {
      vel.y -= 13 * dt2 * (this.kind === 'king' && pos.y > 6 ? 2 : 1); pos.addScaledVector(vel, dt2); if (this.atk && !king && !this.hitDone && dist < this.r + 0.5 && pos.y - w.hero.y < 0.9) { if (w.hitHero(this.def.dmg * this.scale, pos, 9)) this.hitDone = true; }
      if (vel.y < 0 && pos.y <= h) { pos.y = h; const im = Math.min(1, -vel.y / 6); vel.multiplyScalar(0.15); vel.y = 0; this.st = 'land'; this.t = 0; this.sv -= 5 + im * 8; const wet = waterDepth(pos.x, pos.z) > 0.03; if (wet) w.fx.splash(pos.x, pos.z, 0.6 + this.r); else w.fx.splat.add(pos.x, pos.z, this.r * 0.85, this.def.goo);
        if (dist < 8) w.sound('land', 0.18 + this.r * 0.2, 1 / (this.r + 0.5)); if (king && (this.atk || this.hops === 0)) w.slam(pos.clone(), 3.0 * this.scale, this.def.dmg * this.scale, this.def.goo); this.hops++; this.atk = false; }
    } else if (this.st === 'land') { if (this.t > 0.16) { this.st = 'wait'; this.t = 0; this.wait = rnd(0.05, 0.4) / sp; } }
    else if (this.st === 'stun') { if (this.t <= 0) { this.st = 'wait'; this.t = 0; this.wait = rnd(0.05, 0.25); } }
    else { this.st = 'wait'; this.t = 0; }
    if (this.st !== 'air') { pos.x += vel.x * dt; pos.z += vel.z * dt; const k = Math.exp(-7 * dt); vel.x *= k; vel.z *= k; pos.y = h; }
    for (const o of w.slimes) { if (o === this) continue; const ax = pos.x - o.pos.x, az = pos.z - o.pos.z, m = Math.hypot(ax, az) || 0.01, q = (this.r + o.r) * 0.86 - m; if (q > 0) { const s = (q / m) * Math.min(1, 9 * dt) * (o.r / (this.r + o.r)); pos.x += ax * s; pos.z += az * s; } }
    if (this.hops > 0 || this.st !== 'air') { const m = Math.hypot(pos.x, pos.z), L = ARENA_R - this.r * 0.3; if (m > L) { pos.x *= L / m; pos.z *= L / m; } } w.push(pos, this.r * 1.25);
    // ---- jelly
    const air = this.st === 'air' ? clamp(1 + Math.abs(vel.y) * 0.05, 1, 1.32) : 1; this.sv += ((air - this.sq) * 190 - this.sv * 9) * dt; this.sq = clamp(this.sq + this.sv * dt, 0.38, 1.6); const wx = 1 / Math.sqrt(this.sq), s = this.size; const g = Math.min(1, this.mesh.scale.x / s / wx + dt * 5);
    this.mesh.scale.set(s * wx * g, s * this.sq * g, s * wx * g); this.mesh.position.copy(pos); this.mesh.rotation.y = this.face; this.lv.x += (-this.lean.x * 150 - this.lv.x * 7) * dt; this.lv.y += (-this.lean.y * 150 - this.lv.y * 7) * dt; this.lean.addScaledVector(this.lv, dt); const c = Math.cos(this.face), sn = Math.sin(this.face); u.uLean.value.set(clamp(this.lean.x * c - this.lean.y * sn, -0.45, 0.45), clamp(this.lean.x * sn + this.lean.y * c, -0.45, 0.45));
    u.uFlash.value *= Math.exp(-13 * dt); this.blink -= dt; if (this.blink < 0) this.blink = rnd(1.5, 5); u.uBlink.value = this.blink < 0.1 ? 6 : 1; u.uAnger.value = this.atk ? 1 : 0; this.mesh.updateMatrixWorld(); u.uInv.value.copy(this.mesh.matrixWorld).invert();
  }
  dispose() { (this.mesh.material as THREE.Material).dispose(); }
}

interface Piece { m: THREE.Mesh; u: ReturnType<typeof slimeUniforms>; v: THREE.Vector3; w: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; r: number; t: number; life: number; def: Def; rest: number; bled: number; delay: number }
/** The chunks a killed slime is really sliced into. */
export class Pieces {
  group = new THREE.Group(); private ps: Piece[] = [];
  constructor(private fx: Fx, private max: number) {}
  cut(s: Slime, normal: THREE.Vector3, dx: number, dz: number, force: number, cuts: number) {
    const inv = new THREE.Matrix4().copy(s.mesh.matrixWorld).invert(), M = s.mesh.matrixWorld; let soups: Soup[] = [baseSoup]; const planes: THREE.Vector3[] = [];
    for (let i = 0; i < cuts; i++) { const n = (i === 0 ? normal.clone() : new THREE.Vector3(rnd(-1, 1), rnd(-0.4, 0.4), rnd(-1, 1))).transformDirection(inv).normalize(); planes.push(n); const d = n.dot(new THREE.Vector3(0, 0.42, 0)) + rnd(-0.07, 0.07); soups = soups.flatMap((q) => slice(q, n, d)).filter((q) => q.c.length > 12); }
    const sc = s.mesh.scale;
    for (const q of soups) {
      const { g, c } = toGeometry(q); const u = slimeUniforms(); u.uCol.value.copy(s.u.uCol.value); u.uDeep.value.copy(s.u.uDeep.value); u.uCore.value.copy(s.u.uCore.value); u.uEyes.value = 0; u.uWob.value = 0.03; u.uPhase.value = rnd(9); u.uFlash.value = 0.85;
      const m = new THREE.Mesh(g, slimeMat(u)); m.castShadow = true; m.userData.depth = depthMat; m.layers.set(LAYER.REFLECT); m.layers.enable(LAYER.SHADOW); const off = c.clone().sub(new THREE.Vector3(0, 0.42, 0)).transformDirection(M); m.position.copy(c).applyMatrix4(M); m.quaternion.copy(s.mesh.quaternion); m.scale.copy(sc); this.group.add(m);
      const v = off.multiplyScalar(2.2 + force * 0.25); v.x += dx * force * rnd(0.3, 0.7); v.z += dz * force * rnd(0.3, 0.7); v.y = Math.abs(v.y) * 0.8 + rnd(1.8, 4.0); this.ps.push({ m, u, v, w: new THREE.Vector3(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6)), q: m.quaternion.clone(), s: sc.clone(), r: s.r * (cuts > 1 ? 0.42 : 0.52), t: 0, life: rnd(1.5, 2.2), def: s.def, rest: 0, bled: 0, delay: 0.05 });
    }
    while (this.ps.length > this.max) this.kill(this.ps.shift()!);
  }
  private kill(p: Piece) { this.group.remove(p.m); p.m.geometry.dispose(); (p.m.material as THREE.Material).dispose(); }
  update(dt: number) {
    const e = new THREE.Quaternion(), ax = new THREE.Vector3();
    this.ps = this.ps.filter((p) => { p.t += dt; const m = p.m, q = m.position; p.u.uFlash.value *= Math.exp(-11 * dt); if (p.t < p.delay) return true; p.v.y -= 14 * dt; q.addScaledVector(p.v, dt); const h = heightAt(q.x, q.z), k = Math.max(0, (p.t - p.life + 0.75) / 0.75), rr = p.r * (1 - k * 0.85);
      if (q.y < h + rr) { q.y = h + rr; if (p.v.y < -1.2) { if (waterDepth(q.x, q.z) > 0.03) this.fx.splash(q.x, q.z, p.r * 1.6); else this.fx.splat.add(q.x, q.z, p.r * rnd(1.5, 2.2), p.def.goo); p.v.y *= -0.32; p.w.multiplyScalar(0.55); } else { p.v.y = 0; p.w.multiplyScalar(Math.exp(-9 * dt)); } const f = Math.exp(-4.5 * dt); p.v.x *= f; p.v.z *= f; }
      else if ((p.bled += dt) > 0.05 && p.t < 0.8) { p.bled = 0; this.fx.goo.spray(q, 1, p.def.goo, 0.7, 0.8, undefined, 1, p.r * 0.22); }
      const l = p.w.length(); if (l > 0.01) p.q.premultiply(e.setFromAxisAngle(ax.copy(p.w).divideScalar(l), l * dt)); if (k > 0) { if (!p.rest) { p.rest = 1; if (waterDepth(q.x, q.z) < 0.02) this.fx.splat.add(q.x, q.z, p.r * 2.5, p.def.goo); } const flat = new THREE.Quaternion(); p.q.slerp(flat, dt * 1.5); m.scale.set(p.s.x * (1 + k * 0.35) * (1 - k * k * 0.5), p.s.y * (1 - k * 0.92), p.s.z * (1 + k * 0.35) * (1 - k * k * 0.5)); }
      m.quaternion.copy(p.q); m.updateMatrixWorld(); p.u.uInv.value.copy(m.matrixWorld).invert(); if (p.t > p.life) { this.kill(p); return false; } return true; });
  }
}
