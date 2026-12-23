import * as THREE from 'three';
import { rnd } from '../engine/util';
import type { Cls } from '../entities/gear';
import type { Element } from '../game/data';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { heightAt } from '../world/terrain';
import { DISC, SHAPE } from './fx';
import { ORB } from './orbs';
import type { SlashOpts } from './strike';
import { GLOOM, murk, spurt } from './umbra';

type RGB = [number, number, number];
/**
 * The colour each hero strikes with. Red and orange rings on the ground belong to the enemies' warnings, and green ones to
 * the safe places in a boss fight, so no hero owns those.
 */
export const HUE: Record<Cls, RGB> = { knight: [3.2, 2.05, 0.6], mage: [2.4, 0.9, 3.4], rogue: GLOOM, archer: [0.5, 2.7, 2.5] };
/** What a blow of this kind looks like from this hero. Magic keeps the colour of its element. */
export const hue = (h: Hero, el: Element, of: Record<Element, { c: RGB }>): RGB => (el === 'phys' ? HUE[h.cls] : of[el].c);

/** A swing with some weight: the cut itself, a deeper one inside it, and what flies off the edge. */
export const sweep = (g: Game, h: Hero, face: number, y: number, o: SlashOpts, k = 1) => {
  const p = h.pos,
    R = o.r1;
  g.fx.slashes.add(p, face, y, o);
  g.fx.slashes.add(p, face, y - 0.06, {
    ...o,
    r0: o.r0 * 0.7,
    r1: R * 0.8,
    dur: o.dur * 1.25,
    col: o.col.clone().multiplyScalar(0.55),
  });
  const n = Math.round(7 * k);
  for (let i = 0; i < n; i++) {
    const u = (i + rnd(1)) / n,
      a = face + o.a0 + (o.a1 - o.a0) * u,
      s = Math.sign(o.a1 - o.a0),
      v = rnd(3, 8),
      lift = Math.sin(o.roll ?? 0) * Math.sin(a - face) * -R;
    g.fx.parts.add({
      x: p.x + Math.sin(a) * R * 0.92,
      y: Math.max(0.15, y + lift) + p.y,
      z: p.z + Math.cos(a) * R * 0.92,
      vx: Math.cos(a) * s * v + Math.sin(a) * 1.5,
      vz: -Math.sin(a) * s * v + Math.cos(a) * 1.5,
      vy: rnd(0, 2.5),
      grav: 7,
      drag: 2.5,
      life: rnd(0.2, 0.5),
      s0: 0.085,
      s1: 0.02,
      stretch: 0.3,
      col: o.col,
    });
  }
};
/** A glowing gash in the ground, out from `p` along `face`. */
export const gouge = (g: Game, p: THREE.Vector3, face: number, len: number, dur: number, c: THREE.Color) =>
  g.fx.disc(DISC.GASH, new THREE.Vector3(p.x + Math.sin(face) * len * 0.5, 0, p.z + Math.cos(face) * len * 0.5), len * 0.56, dur, c, {
    ang: face,
  });

/** A coat of flame or shadow around a hero, for as long as `on` says so. */
export const coat = (g: Game, h: Hero, T: number, c: RGB, on: () => boolean, o: { dark?: boolean; size?: number; k?: number } = {}) => {
  const key = {};
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    if (t >= T || !h.alive || !on()) return false;
    const s = (o.size ?? 1) * h.model.size;
    g.fx.orbs.keep(key, {
      kind: o.dark ? ORB.SHROUD : ORB.COAT,
      x: h.pos.x,
      y: h.pos.y + 0.95 * s + h.model.lift,
      z: h.pos.z,
      size: 1.12 * s,
      col: c,
      k: (o.k ?? 0.8) * Math.min(1, t * 5, (T - t) * 3),
    });
    return true;
  });
};

/** Wind that races round and out, for the archer. */
export const gust = (g: Game, p: THREE.Vector3, r: number, c: THREE.Color, n = 6) => {
  g.fx.disc(DISC.GALE, p, r, 0.42, c);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + rnd(0.6),
      d = r * rnd(0.35, 0.7);
    g.fx.parts.add({
      x: p.x + Math.sin(a) * d,
      y: p.y + rnd(0.2, 1.2),
      z: p.z + Math.cos(a) * d,
      vx: Math.cos(a) * 4 + Math.sin(a) * 2,
      vz: -Math.sin(a) * 4 + Math.cos(a) * 2,
      vy: rnd(0.5, 2),
      drag: 2,
      life: rnd(0.3, 0.55),
      s0: 0.35 + r * 0.12,
      s1: 0.7 + r * 0.2,
      rot: rnd(6.28),
      spin: 9,
      shape: SHAPE.GALE,
      col: c,
    });
  }
};

/** What is left in the air where a hero struck somebody, on top of the light every blow gives. */
export const strikeMark = (g: Game, h: Hero, at: THREE.Vector3, a: number, big: boolean, k: number) => {
  const f = g.fx;
  if (h.cls === 'rogue') {
    spurt(g, at, Math.round((big ? 9 : 4) * k), big ? 7 : 5, a, 0.7);
    if (big) {
      f.orbs.add({ kind: ORB.UMBRA, x: at.x, y: at.y, z: at.z, size: 0.8 * Math.min(1.3, k), col: GLOOM, life: 0.34 });
      murk(g, at, 2, 0.6);
    }
  } else if (h.cls === 'archer') {
    const c = new THREE.Color(...HUE.archer);
    for (let i = 0; i < (big ? 3 : 1); i++)
      f.parts.add({
        x: at.x,
        y: at.y,
        z: at.z,
        vx: Math.sin(a) * 2,
        vz: Math.cos(a) * 2,
        life: 0.26,
        s0: 0.45 * k,
        s1: (big ? 1.7 : 1.1) * k,
        rot: rnd(6.28),
        spin: i % 2 ? -11 : 11,
        shape: SHAPE.GALE,
        col: c,
      });
  } else if (h.cls === 'knight' && big) {
    // Heavy steel throws sparks up as well as away
    f.parts.burst(Math.round(8 * k), at, 5, 7, {
      grav: 12,
      drag: 1.4,
      life: 0.6,
      s0: 0.1,
      s1: 0.025,
      stretch: 0.25,
      ground: true,
      col: new THREE.Color(...HUE.knight),
    });
  }
};
/** Where the ground is under a point. */
export const floor = (x: number, z: number) => new THREE.Vector3(x, heightAt(x, z), z);
