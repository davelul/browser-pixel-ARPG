import * as THREE from 'three';
import { LAYER } from '../engine/globals';
import { ghostMat } from '../engine/materials';
import { rnd } from '../engine/util';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { heightAt } from '../world/terrain';
import { DISC, SHAPE } from './fx';

/** How shadow looks. The rogue's moves, her clones and the talents all draw it through here. */
export const VIOLET = '#9a5cff';

/** A copy of a hero in the pose of the moment. Shares its shader with the trail of a dash. */
export const shade = (g: Game, h: Hero, c: THREE.Color) => {
  const b = h.model.body.mats.map((m) => m.clone()),
    mat = ghostMat(b, c),
    m = new THREE.Mesh(h.model.body.mesh.geometry, mat);
  m.matrixAutoUpdate = false;
  m.layers.set(LAYER.FX);
  m.frustumCulled = false;
  m.matrix.copy(h.model.body.mesh.matrixWorld);
  g.fx.loose(m);
  return {
    m,
    k: (v: number) => (mat.uniforms.uA.value = v),
    /** Copy the hero as it stands now, moved this far to the side. */
    pose(x: number, z: number) {
      m.geometry = h.model.body.mesh.geometry;
      h.model.body.mats.forEach((q, i) => b[i].copy(q));
      m.matrix.copy(h.model.body.mesh.matrixWorld);
      m.matrix.elements[12] += x;
      m.matrix.elements[14] += z;
    },
    gone: () => {
      m.removeFromParent();
      mat.dispose();
    },
  };
};
export type Shade = ReturnType<typeof shade>;

/** Shadow sprays out over the ground and into the air, all around or along `dir`. */
export const spill = (g: Game, p: THREE.Vector3, k = 1, dir?: number) => {
  const at = p.clone().setY(p.y + 0.6),
    P = g.fx.parts;
  P.burst(Math.ceil(8 * k), at, 2.4 * k, 1.6, {
    shape: SHAPE.PUFF,
    add: 0,
    life: 0.7,
    drag: 3,
    s0: 0.3,
    s1: 0.9 * k,
    r: 0.07,
    g: 0.04,
    b: 0.13,
    a: 0.65,
  });
  for (let i = 0; i < 12 * k; i++) {
    const a = dir === undefined ? rnd(6.28) : dir + rnd(-0.6, 0.6),
      v = rnd(2, 6) * Math.sqrt(k);
    P.add({
      ...{ x: at.x, y: at.y, z: at.z },
      vx: Math.sin(a) * v,
      vy: rnd(1, 4.5),
      vz: Math.cos(a) * v,
      grav: 10,
      life: rnd(0.35, 0.7),
      s0: 0.11,
      s1: 0.03,
      stretch: 0.25,
      r: 1.1,
      g: 0.4,
      b: 2.4,
    });
  }
};
/** The streak a shadow leaves when it moves from one place to another. */
export const rift = (g: Game, from: THREE.Vector3, to: THREE.Vector3) => {
  const d = to.clone().sub(from),
    n = Math.ceil(d.length() * 5);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    g.fx.parts.add({
      x: from.x + d.x * u + rnd(-0.12, 0.12),
      y: from.y + d.y * u + rnd(0.2, 1.3),
      z: from.z + d.z * u + rnd(-0.12, 0.12),
      vx: d.x * 0.5,
      vz: d.z * 0.5,
      life: 0.25 + u * 0.25,
      s0: i % 3 ? 0.4 : 0.1,
      s1: i % 3 ? 0.1 : 0.02,
      shape: i % 3 ? SHAPE.PUFF : SHAPE.SPARK,
      add: i % 3 ? 0 : 1,
      r: i % 3 ? 0.06 : 1.2,
      g: i % 3 ? 0.03 : 0.5,
      b: i % 3 ? 0.12 : 2.6,
      a: 0.6,
    });
  }
};
/** Living shadow on the ground. */
export const pool = (g: Game, p: THREE.Vector3, r: number, dur: number, follow?: THREE.Vector3) => {
  g.fx.disc(DISC.SWIRL, p.clone().setY(heightAt(p.x, p.z)), r, dur, new THREE.Color(0.55, 0.25, 1.2), { follow });
};
