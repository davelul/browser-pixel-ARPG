import * as THREE from 'three';
import { LAYER, WATER_Y } from '../engine/globals';
import { solidMat, solidUniforms } from '../engine/materials';
import { clamp, damp, merge, part, rnd } from '../engine/util';
import { pieceGeo, type Cls } from '../entities/gear';
import { DISC, SHAPE, type Disc, type Fx } from '../fx/fx';
import { castAndReflect } from '../world/kit';
import { heightAt, waterDepth } from '../world/terrain';
import { GOODS, look, RARITY, type Item, type Mat } from './items';
import type { Shape } from './goods';

const M = { metal: 1 };
const GEO = {
  coin: merge([
    part(new THREE.CylinderGeometry(0.115, 0.115, 0.035, 12).rotateX(Math.PI / 2), '#ffbf2e', M),
    part(new THREE.BoxGeometry(0.05, 0.09, 0.045), '#fff0a0', M),
  ]),
  gel: merge([part(new THREE.SphereGeometry(0.13, 12, 8).scale(1, 0.8, 1), '#5ee02a', { emis: 0.45 })]),
  core: part(new THREE.OctahedronGeometry(0.15).scale(0.8, 1.2, 0.8), '#4fb8ff', { emis: 1.1, flat: true }),
  herb: merge(
    [0, 1, 2].map((i) =>
      part(
        new THREE.ConeGeometry(0.05, 0.34, 4)
          .translate(0, 0.17, 0)
          .rotateZ(0.45)
          .rotateY(i * 2.1),
        '#5fe0b0',
        { emis: 0.4 },
      ),
    ),
  ),
  heart: merge([
    part(new THREE.SphereGeometry(0.13, 12, 9), '#ff2f45', { emis: 1.0 }),
    part(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8).translate(0, 0.15, 0), '#d8cfb8'),
  ]),
};
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
/** Things to sell, white so that each takes its colour from its own material. */
const GOOD_GEO: Record<Shape, () => THREE.BufferGeometry> = {
  orb: () =>
    merge([
      part(new THREE.SphereGeometry(0.13, 14, 10), '#fff', { emis: 0.35 }),
      part(new THREE.TorusGeometry(0.15, 0.018, 6, 18).rotateX(1.2), '#fff', M),
    ]),
  shard: () =>
    merge([
      part(new THREE.OctahedronGeometry(0.15).scale(0.6, 1.5, 0.6), '#fff', { emis: 0.5, flat: true }),
      part(new THREE.OctahedronGeometry(0.09).scale(0.6, 1.4, 0.6).rotateZ(-0.5).translate(0.1, -0.06, 0.02), '#ddd', {
        emis: 0.4,
        flat: true,
      }),
    ]),
  sack: () =>
    merge([
      part(new THREE.SphereGeometry(0.15, 12, 9).scale(1, 0.95, 0.9), '#fff', { emis: 0.12 }),
      part(new THREE.ConeGeometry(0.08, 0.12, 9).rotateX(Math.PI).translate(0, 0.18, 0), '#eee'),
      part(new THREE.TorusGeometry(0.05, 0.018, 6, 12).rotateX(Math.PI / 2).translate(0, 0.14, 0), '#caa45a', M),
    ]),
  plate: () =>
    merge([
      part(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 8).rotateX(Math.PI / 2), '#fff', M),
      part(box(0.12, 0.12, 0.07).rotateZ(0.785), '#ddd', { emis: 0.4 }),
    ]),
  claw: () =>
    merge([
      part(new THREE.ConeGeometry(0.075, 0.2, 7).translate(0, -0.02, 0), '#fff', { emis: 0.15 }),
      part(new THREE.ConeGeometry(0.05, 0.2, 7).rotateZ(-0.55).translate(0.05, 0.12, 0), '#eee', { emis: 0.3 }),
    ]),
};
/** Built the first time each is needed, then kept. */
const goodGeo: Record<string, THREE.BufferGeometry> = {};
function goodModel(id: string) {
  const d = GOODS[id];
  if (!goodGeo[id]) {
    const g = (goodGeo[id] = GOOD_GEO[d.shape]()),
      k = new THREE.Color(d.col),
      c = g.getAttribute('aCol');
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k.r, c.getY(i) * k.g, c.getZ(i) * k.b);
  }
  return goodGeo[id];
}
export type DropKind = 'coin' | Mat | 'heart' | 'item' | 'good';
export interface Drop {
  k: DropKind;
  n: number;
  it?: Item;
  /** Which thing to sell, when k is 'good'. */
  id?: string;
  m: THREE.Mesh;
  v: THREE.Vector3;
  t: number;
  land: boolean;
  beams: ReturnType<Fx['beam']>[];
  col: THREE.Color;
  spin: number;
  pull: boolean;
  rune?: Disc;
}
const shared = solidMat();
/** Height and width of the pillar of light over each quality. */
const PILLAR = [
  [0, 0],
  [2.4, 0.42],
  [4.2, 0.55],
  [7.5, 0.75],
  [12, 1.0],
];

export class Loot {
  group = new THREE.Group();
  drops: Drop[] = [];
  onPick: (k: DropKind, n: number, it: Item | undefined, p: THREE.Vector3, id?: string) => boolean = () => true;
  onLand: (it: Item, p: THREE.Vector3) => void = () => {};
  /** A piece of gear has just leapt out. */
  onToss: (it: Item) => void = () => {};
  constructor(private fx: Fx) {}
  drop(k: DropKind, at: THREE.Vector3, n = 1, it?: Item, cls: Cls = 'knight', up = 1, id?: string) {
    let mat = shared,
      geo: THREE.BufferGeometry = id ? goodModel(id) : GEO[(k === 'item' ? 'coin' : k) as keyof typeof GEO],
      s0 = id ? 1 + GOODS[id].rar * 0.15 : 1;
    const col = new THREE.Color(it ? RARITY[it.rar].col : id ? GOODS[id].col : '#fff');
    if (it) {
      const L = look(it, it.cls ?? cls, it.slot),
        u = solidUniforms();
      u.uTrim.value.set(L.trim);
      u.uCloth.value.set(L.cloth);
      u.uMetal.value.set(L.metal);
      u.uBlade.value.set(L.glow);
      mat = solidMat(u);
      geo = pieceGeo(it.slot, L, it.cls ?? cls);
      geo.computeBoundingSphere();
      s0 = 0.46 / Math.max(0.2, geo.boundingSphere!.radius);
    }
    const m = castAndReflect(new THREE.Mesh(geo, mat));
    m.layers.set(LAYER.REFLECT);
    m.layers.enable(LAYER.SHADOW);
    m.position.copy(at);
    m.position.y += 0.4;
    m.scale.setScalar(s0);
    if (it?.slot === 'sword') m.rotation.z = 0.5;
    this.group.add(m);
    // A legendary goes high and takes its time, so that there is something to look forward to
    const top = !!it && it.rar >= 4,
      a = rnd(6.283),
      s = top ? 0.7 : rnd(0.8, it ? 2.4 : 3.1);
    this.drops.push({
      k,
      n,
      it,
      id,
      m,
      v: new THREE.Vector3(Math.cos(a) * s, top ? 8.2 : rnd(4, 6.4) * up, Math.sin(a) * s),
      t: 0,
      land: false,
      col,
      beams: [],
      spin: rnd(3, 7),
      pull: false,
    });
    if (it) this.onToss(it);
    if (this.drops.length > 100) {
      const i = this.drops.findIndex((d) => !d.it);
      if (i >= 0) this.remove(this.drops.splice(i, 1)[0]);
    }
  }
  private remove(d: Drop) {
    this.group.remove(d.m);
    if (d.it) {
      (d.m.material as THREE.Material).dispose();
      d.m.geometry.dispose();
    }
    d.beams.forEach((b) => this.fx.drop({ m: b }));
    if (d.rune) this.fx.endDisc(d.rune, 0.2);
  }
  vacuum() {
    for (const d of this.drops) if (!d.it) d.pull = true;
  }
  /** Leaving with loot still on the ground: nobody should lose a drop to a slow thumb. */
  sweep() {
    const p = new THREE.Vector3();
    for (const d of this.drops) this.onPick(d.k, d.n, d.it, p, d.id);
    this.clear();
  }
  clear() {
    this.drops.forEach((d) => this.remove(d));
    this.drops = [];
  }
  update(dt: number, hero: THREE.Vector3, alive: boolean, keep: (p: { x: number; z: number }, r: number) => void) {
    const to = new THREE.Vector3();
    this.drops = this.drops.filter((d) => {
      d.t += dt;
      const p = d.m.position,
        big = !!d.it,
        h = Math.max(heightAt(p.x, p.z), WATER_Y) + (big ? 0.55 : 0.17),
        c = d.col;
      to.set(hero.x - p.x, hero.y + 0.7 - p.y, hero.z - p.z);
      const dist = Math.hypot(to.x, to.z);
      if (d.pull || (alive && d.t > 0.55 && !big && dist < 2.6)) {
        d.pull = true;
        const l = to.length();
        p.addScaledVector(to, Math.min(l, (5 + d.t * 9) * dt) / (l || 1));
        if (l < 0.5 && alive && this.onPick(d.k, d.n, d.it, p, d.id)) {
          this.remove(d);
          return false;
        }
      } else if (!d.land) {
        d.v.y -= 15 * dt;
        p.addScaledVector(d.v, dt);
        keep(p, 0.8);
        if (p.y < h && d.v.y < 0) {
          p.y = h;
          if (waterDepth(p.x, p.z) > 0.03) this.fx.ripple(p.x, p.z, 0.4);
          // A legendary lands once, and that is the moment
          if (d.v.y > -2.2 || (d.it && d.it.rar >= 4)) {
            d.land = true;
            if (d.it) this.settle(d);
          }
          d.v.y *= -0.42;
          d.v.x *= 0.55;
          d.v.z *= 0.55;
        }
        if (d.it && d.it.rar >= 4) {
          this.fx.light(p, 5, new THREE.Vector3(3, 2.2, 0.9), 60);
          for (let i = 0; i < 3; i++)
            this.fx.parts.add({
              x: p.x + rnd(-0.12, 0.12),
              y: p.y + rnd(-0.12, 0.12),
              z: p.z + rnd(-0.12, 0.12),
              life: rnd(0.4, 0.9),
              s0: 0.3,
              s1: 0.03,
              r: 3.2,
              g: 2.3,
              b: 0.8,
            });
        } else if (d.it && d.it.rar >= 2 && Math.random() < dt * 60)
          this.fx.parts.add({ x: p.x, y: p.y, z: p.z, life: 0.5, s0: 0.16, s1: 0.02, r: c.r * 2.6, g: c.g * 2.6, b: c.b * 2.6 });
      } else {
        if (d.k === 'coin' && d.t > 25) {
          this.remove(d);
          return false;
        }
        p.y += (h + (big ? Math.sin(d.t * 2.4) * 0.07 : 0) - p.y) * damp(9, dt);
        if (big && alive && d.t > 0.9 && dist < 1.0) {
          if (this.onPick(d.k, d.n, d.it, p)) {
            this.remove(d);
            return false;
          }
          d.t = 0.4;
        }
      }
      d.m.rotation.y += (d.land ? 1.8 : d.spin) * dt;
      if (!d.land && d.k === 'coin') d.m.rotation.x += 9 * dt;
      else d.m.rotation.x *= 0.9;
      if (d.it && d.land) {
        const r = d.it.rar,
          k = clamp((d.t - 0.6) * 1.8, 0, 1),
          y = h - 0.55;
        d.beams.forEach((b, i) => {
          b.position.set(p.x, y, p.z);
          b.material.uniforms.uK.value = k * (i ? 0.55 : 1) * (r >= 4 ? 1 + 0.2 * Math.sin(d.t * 5 + i) : 1);
          b.scale.y = PILLAR[r][0] * k;
        });
        this.fx.light(p, 2.4 + r * 0.7, new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.6 + r * 0.45), 2 + r * 4);
        if (r >= 1 && Math.random() < dt * (2 + r * 6)) {
          const a = rnd(6.28),
            q = rnd(0.15, 0.3 + r * 0.14);
          this.fx.parts.add({
            x: p.x + Math.cos(a) * q,
            y,
            z: p.z + Math.sin(a) * q,
            vx: -Math.sin(a) * 0.8,
            vz: Math.cos(a) * 0.8,
            vy: rnd(0.7, 1.4 + r * 0.7),
            life: rnd(0.7, 1.2 + r * 0.2),
            s0: 0.05 + r * 0.012,
            s1: 0.03,
            r: c.r * 2.5,
            g: c.g * 2.5,
            b: c.b * 2.5,
          });
        }
        if (r >= 4 && Math.random() < dt * 3)
          this.fx.parts.add({
            x: p.x + rnd(-0.5, 0.5),
            y: p.y + rnd(-0.2, 0.6),
            z: p.z + rnd(-0.5, 0.5),
            life: 0.35,
            s0: 0.5,
            s1: 0.05,
            rot: rnd(3),
            shape: SHAPE.SPARK,
            r: 3,
            g: 2.2,
            b: 1.2,
          });
      } else if (d.land && d.id && GOODS[d.id].rar) {
        // the rarer things to sell glitter, so that they are not lost in the grass
        this.fx.light(p, 1.8, new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.5), 1);
        if (Math.random() < dt * 5)
          this.fx.parts.add({
            x: p.x + rnd(-0.15, 0.15),
            y: p.y,
            z: p.z + rnd(-0.15, 0.15),
            vy: rnd(0.5, 1.1),
            life: 0.8,
            s0: 0.06,
            s1: 0.02,
            r: c.r * 2.4,
            g: c.g * 2.4,
            b: c.b * 2.4,
          });
      } else if (d.land && d.k === 'coin' && Math.random() < dt * 0.7)
        this.fx.parts.add({ x: p.x, y: p.y + 0.12, z: p.z, life: 0.25, s0: 0.24, s1: 0.05, shape: SHAPE.SPARK, r: 2.4, g: 2, b: 1.1 });
      return true;
    });
  }
  private settle(d: Drop) {
    const r = d.it!.rar,
      c = d.col,
      p = d.m.position;
    this.onLand(d.it!, p);
    if (r >= 1)
      for (const w of r >= 3 ? [1, 2.4] : [1]) {
        const b = this.fx.beam(c);
        b.scale.set(PILLAR[r][1] * w, 0.01, 1);
        d.beams.push(b);
      }
    if (r >= 2) {
      if (r < 4) this.fx.disc(DISC.WAVE, p, 0.9 + r * 0.5, 0.6, c.clone().multiplyScalar(2));
      this.fx.flash(p.clone().setY(p.y + 0.4), 4 + r, 0.6, [c.r * 4, c.g * 4, c.b * 4]);
    }
    // Gold rather than orange under a legendary: orange on the ground means danger
    if (r >= 3)
      d.rune = this.fx.disc(
        DISC.RUNE,
        p,
        0.7 + (r - 3) * 0.35,
        9999,
        r >= 4 ? new THREE.Color(2.4, 1.8, 0.6) : c.clone().multiplyScalar(1.3),
      );
  }
}
