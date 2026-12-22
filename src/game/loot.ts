import * as THREE from 'three';
import { ARENA_R, LAYER, WATER_Y } from '../engine/globals';
import { depthMat, solidMat, solidUniforms } from '../engine/materials';
import { clamp, damp, merge, part, PAT, rnd } from '../engine/util';
import { heightAt, waterDepth } from '../world/terrain';
import { SHAPE, type Fx } from '../fx/fx';
import { RARITY, type Item, type Mat } from './items';

const M = { metal: 1 }, T = { metal: 1, pat: PAT.TRIM };
const GEO = {
  coin: merge([part(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 10).rotateX(Math.PI / 2), '#ffbf2e', M), part(new THREE.BoxGeometry(0.05, 0.09, 0.045), '#fff0a0', M)]),
  gel: merge([part(new THREE.SphereGeometry(0.13, 9, 6).scale(1, 0.8, 1), '#5ee02a', { emis: 0.45 })]), core: part(new THREE.OctahedronGeometry(0.15).scale(0.8, 1.2, 0.8), '#4fb8ff', { emis: 1.1, flat: true }),
  herb: merge([0, 1, 2].map((i) => part(new THREE.ConeGeometry(0.05, 0.34, 4).translate(0, 0.17, 0).rotateZ(0.45).rotateY(i * 2.1), '#5fe0b0', { emis: 0.4 }))), heart: merge([part(new THREE.SphereGeometry(0.13, 9, 7), '#ff2f45', { emis: 1.0 }), part(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 7).translate(0, 0.15, 0), '#d8cfb8')]),
  sword: merge([part(new THREE.BoxGeometry(0.09, 0.72, 0.03).translate(0, 0.36, 0), '#e4edf7', M), part(new THREE.BoxGeometry(0.3, 0.06, 0.07), '#fff', T), part(new THREE.BoxGeometry(0.05, 0.2, 0.05).translate(0, -0.12, 0), '#5a3823')]).rotateZ(0.7),
  helm: merge([part(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.3, 0, 1.9), '#b9c6d6', M), part(new THREE.BoxGeometry(0.04, 0.12, 0.32).translate(0, 0.17, 0), '#fff', T), part(new THREE.BoxGeometry(0.24, 0.05, 0.1).translate(0, 0, 0.16), '#0a0c10')]), chest: merge([part(new THREE.CylinderGeometry(0.24, 0.17, 0.38, 10).scale(1, 1, 0.75), '#b9c6d6', M), part(new THREE.BoxGeometry(0.06, 0.34, 0.36), '#fff', T)]),
  gloves: merge([-1, 1].map((s) => merge([part(new THREE.CylinderGeometry(0.1, 0.07, 0.18, 8).translate(s * 0.13, 0.05, 0), '#b9c6d6', M), part(new THREE.BoxGeometry(0.11, 0.12, 0.1).translate(s * 0.13, -0.08, 0), '#fff', T)]))), boots: merge([-1, 1].map((s) => merge([part(new THREE.CylinderGeometry(0.08, 0.075, 0.24, 8).translate(s * 0.12, 0.06, 0), '#b9c6d6', M), part(new THREE.BoxGeometry(0.13, 0.09, 0.24).translate(s * 0.12, -0.08, 0.05), '#fff', T)]))), amulet: merge([part(new THREE.TorusGeometry(0.16, 0.022, 5, 14), '#fff', T), part(new THREE.OctahedronGeometry(0.08).translate(0, -0.17, 0), '#ff5fd0', { emis: 1.2 })]),
};
export type DropKind = 'coin' | Mat | 'heart' | 'item';
interface Drop { k: DropKind; n: number; it?: Item; m: THREE.Mesh; v: THREE.Vector3; t: number; land: boolean; beam?: ReturnType<Fx['beam']>; col?: THREE.Color; spin: number; pull: boolean }
const shared = solidMat();

export class Loot {
  group = new THREE.Group(); drops: Drop[] = []; onPick: (k: DropKind, n: number, it: Item | undefined, p: THREE.Vector3) => boolean = () => true; onLand: (it: Item) => void = () => {};
  constructor(private fx: Fx) {}
  drop(k: DropKind, at: THREE.Vector3, n = 1, it?: Item) {
    let mat = shared, col: THREE.Color | undefined; if (it) { const u = solidUniforms(); col = new THREE.Color(RARITY[it.rar].col); u.uTrim.value = col.clone(); mat = solidMat(u); } const m = new THREE.Mesh(it ? GEO[it.slot] : GEO[k as Exclude<DropKind, 'item'>], mat); m.castShadow = true; m.userData.depth = depthMat; m.layers.set(LAYER.REFLECT); m.layers.enable(LAYER.SHADOW); m.position.copy(at); m.position.y += 0.3; this.group.add(m); const a = rnd(6.283), s = rnd(0.8, it ? 2.2 : 2.9); this.drops.push({ k, n, it, m, v: new THREE.Vector3(Math.cos(a) * s, rnd(4, 6.4), Math.sin(a) * s), t: 0, land: false, col, spin: rnd(3, 7), pull: false });
    if (this.drops.length > 90) { const i = this.drops.findIndex((d) => !d.it); if (i >= 0) this.remove(this.drops.splice(i, 1)[0]); }
  }
  private remove(d: Drop) { this.group.remove(d.m); if (d.it) (d.m.material as THREE.Material).dispose(); if (d.beam) { this.fx.group.remove(d.beam); d.beam.material.dispose(); } }
  vacuum() { for (const d of this.drops) if (!d.it) d.pull = true; }
  clear() { this.drops.forEach((d) => this.remove(d)); this.drops = []; }
  update(dt: number, hero: THREE.Vector3, alive: boolean) {
    const to = new THREE.Vector3();
    this.drops = this.drops.filter((d) => {
      d.t += dt; const p = d.m.position; const big = !!d.it, h = Math.max(heightAt(p.x, p.z), WATER_Y) + (big ? 0.42 : 0.17); to.set(hero.x - p.x, hero.y + 0.7 - p.y, hero.z - p.z); const dist = Math.hypot(to.x, to.z);
      if (d.pull || (alive && d.t > 0.55 && !big && dist < 2.3)) { d.pull = true; const l = to.length(); p.addScaledVector(to, (Math.min(l, (5 + d.t * 9) * dt)) / (l || 1)); if (l < 0.45 && alive && this.onPick(d.k, d.n, d.it, p)) { this.remove(d); return false; } }
      else if (!d.land) { d.v.y -= 15 * dt; p.addScaledVector(d.v, dt); const L = Math.hypot(p.x, p.z), R = ARENA_R - 0.6; if (L > R) { p.x *= R / L; p.z *= R / L; } if (p.y < h && d.v.y < 0) { p.y = h; if (waterDepth(p.x, p.z) > 0.03) this.fx.ripple(p.x, p.z, 0.4); if (d.v.y > -2.2) { d.land = true; if (d.it) { this.onLand(d.it); d.beam = this.fx.beam(d.col!); const s = [0, 1.2, 2.0, 3.0, 4.4][d.it.rar]; d.beam.scale.set(0.3 + d.it.rar * 0.11, s || 0.01, 1); if (d.it.rar >= 2) { this.fx.disc(0, p, 0.9 + d.it.rar * 0.35, 0.6, d.col!.clone().multiplyScalar(2)); this.fx.flash(p.clone().setY(p.y + 0.4), 4, 0.6, [d.col!.r * 4, d.col!.g * 4, d.col!.b * 4]); } } } d.v.y *= -0.42; d.v.x *= 0.55; d.v.z *= 0.55; } }
      else { if (d.k === 'coin' && d.t > 25) { this.remove(d); return false; } p.y += (h + (big ? Math.sin(d.t * 2.4) * 0.07 : 0) - p.y) * damp(9, dt); if (big && alive && d.t > 0.9 && dist < 0.95) { if (this.onPick(d.k, d.n, d.it, p)) { this.remove(d); return false; } d.t = 0; } }
      d.m.rotation.y += (d.land ? 2.0 : d.spin) * dt; if (!d.land && d.k === 'coin') d.m.rotation.x += 9 * dt; else d.m.rotation.x *= 0.9;
      if (d.beam && d.it) { d.beam.position.set(p.x, h - 0.4, p.z); d.beam.material.uniforms.uK.value = clamp((d.t - 0.5) * 2, 0, 1); if (d.it.rar >= 1) { this.fx.light(p, 2.2 + d.it.rar * 0.45, new THREE.Vector3(d.col!.r, d.col!.g, d.col!.b).multiplyScalar(0.7 + d.it.rar * 0.35), 2 + d.it.rar * 3); if (Math.random() < dt * (2 + d.it.rar * 4)) this.fx.parts.add({ x: p.x + rnd(-0.35, 0.35), y: h - 0.3, z: p.z + rnd(-0.35, 0.35), vy: rnd(0.6, 1.5), life: 0.9, s0: 0.06, s1: 0.03, r: d.col!.r * 2.4, g: d.col!.g * 2.4, b: d.col!.b * 2.4 }); } }
      else if (d.land && d.k === 'coin' && Math.random() < dt * 0.7) this.fx.parts.add({ x: p.x, y: p.y + 0.12, z: p.z, life: 0.25, s0: 0.24, s1: 0.05, shape: SHAPE.SPARK, r: 2.4, g: 2, b: 1.1 }); return true;
    });
  }
}
