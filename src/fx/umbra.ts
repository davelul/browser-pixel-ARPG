import * as THREE from 'three';
import { LAYER } from '../engine/globals';
import { ghostMat } from '../engine/materials';
import { rnd } from '../engine/util';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { DISC, SHAPE } from './fx';
import { ORB } from './orbs';
import type { SlashOpts } from './strike';

/** How shadow looks. The rogue's moves, her clones and the talents all draw it through here. */
export const VIOLET = '#9a5cff';
/** The light along the edge of a shadow. Its inside is always black. */
export const GLOOM: [number, number, number] = [1.9, 0.6, 3.4];
const EDGE = new THREE.Color(...GLOOM);

/** A copy of a hero in the pose of the moment: a dark body with a burning edge. Shares its shader with the trail of a dash. */
export const shade = (g: Game, h: Hero, c: THREE.Color, dark = true) => {
  const b = h.model.body.mats.map((m) => m.clone()),
    mat = ghostMat(b, c),
    m = new THREE.Mesh(h.model.body.mesh.geometry, mat);
  mat.uniforms.uDark.value = dark ? 1 : 0;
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

/** Drops of shadow, thrown all around or along `dir`. They fall and lie still for a moment. */
export const spurt = (g: Game, at: THREE.Vector3, n: number, sp: number, dir?: number, half = 0.6) => {
  for (let i = 0; i < n; i++) {
    const a = dir === undefined ? rnd(6.28) : dir + rnd(-half, half),
      v = sp * rnd(0.35, 1.1),
      s = rnd(0.1, 0.24);
    g.fx.parts.add({
      x: at.x,
      y: at.y + rnd(-0.2, 0.3),
      z: at.z,
      vx: Math.sin(a) * v,
      vy: rnd(1, 5.5),
      vz: Math.cos(a) * v,
      grav: 13,
      life: rnd(0.4, 0.85),
      s0: s,
      s1: s * 0.35,
      stretch: 0.2,
      shape: SHAPE.INK,
      add: 0,
      ground: true,
      col: EDGE,
    });
  }
};
/** Torn smoke, black with a burning edge. */
export const murk = (g: Game, at: THREE.Vector3, n: number, r: number, o: { up?: number; sp?: number; life?: number } = {}) =>
  g.fx.parts.burst(n, at, o.sp ?? 1.6 * r, o.up ?? 1.2, {
    shape: SHAPE.SHADE,
    add: 0,
    life: o.life ?? 0.7,
    drag: 3.4,
    s0: 0.45 * r,
    s1: 1.15 * r,
    col: EDGE,
  });
let recent: { x: number; z: number; t: number }[] = [];
/** Shadow sprays out over the ground and into the air, all around or along `dir`. */
export const spill = (g: Game, p: THREE.Vector3, k = 1, dir?: number) => {
  // Several at once on the same spot would bury the enemies there, so each one after the first is smaller and low
  recent = recent.filter((r) => g.time - r.t < 0.35 && g.time >= r.t);
  const crowd = recent.filter((r) => Math.hypot(r.x - p.x, r.z - p.z) < 3).length;
  recent.push({ x: p.x, z: p.z, t: g.time });
  k /= 1 + crowd * 0.8;
  const q = Math.sqrt(k),
    at = p.clone().setY(p.y + 0.7);
  if (crowd < 2) g.fx.orbs.add({ kind: ORB.UMBRA, x: at.x, y: at.y, z: at.z, size: 0.95 * q, col: GLOOM, life: 0.36 });
  g.fx.disc(DISC.INK, p, 2.1 * q, 0.6, EDGE);
  murk(g, at, Math.ceil(4 * k), 0.8 * q);
  spurt(g, at, Math.ceil(11 * k), 5.5 * q, dir);
  g.fx.flash(at, 3 * q, 0.18, [0.7, 0.25, 1.5]);
};
/** The streak a shadow leaves when it moves from one place to another. */
export const rift = (g: Game, from: THREE.Vector3, to: THREE.Vector3) => {
  const d = to.clone().sub(from),
    L = d.length(),
    n = Math.min(22, Math.ceil(L * 3.2));
  if (L < 0.1) return;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      big = i % 3;
    g.fx.parts.add({
      x: from.x + d.x * u + rnd(-0.12, 0.12),
      y: from.y + d.y * u + rnd(0.3, 1.2),
      z: from.z + d.z * u + rnd(-0.12, 0.12),
      vx: (d.x / L) * 3,
      vz: (d.z / L) * 3,
      life: 0.22 + u * 0.3,
      s0: big ? 0.6 : 0.16,
      s1: big ? 0.95 : 0.04,
      stretch: big ? 0 : 0.35,
      shape: big ? SHAPE.SHADE : SHAPE.INK,
      add: 0,
      col: EDGE,
    });
  }
};
/** Living shadow on the ground. */
export const pool = (g: Game, p: THREE.Vector3, r: number, dur: number, follow?: THREE.Vector3) =>
  g.fx.disc(DISC.SHADOW, p, r * 1.15, dur, EDGE, { follow });
/** A cut of shadow in the air. */
export const gash = (g: Game, p: THREE.Vector3, face: number, y: number, o: Omit<SlashOpts, 'col'> & { col?: THREE.Color }) =>
  g.fx.slashes.add(p, face, y, { col: EDGE, shade: true, ...o });
