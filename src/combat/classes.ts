import * as THREE from 'three';
import { clamp, rnd } from '../engine/util';
import type { Enemy } from '../entities/enemy';
import { DISC, SHAPE } from '../fx/fx';
import { ORB } from '../fx/orbs';
import { GLOOM, murk, pool, spill } from '../fx/umbra';
import type { ActEv } from '../game/events';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { heightAt } from '../world/terrain';
import type { Hit } from './combat';

/**
 * What sets the rogue and the archer apart in every fight: cuts to gather and spend, hiding, stabs in the back, marks and
 * long shots, together with the talents that lean on them. Their moves are in rogue.ts and archer.ts.
 */
const near = (g: Game, p: { x: number; z: number }, r: number) =>
  g.enemies.filter((e) => !e.away && e.dist(p) < r + e.r).sort((a, b) => a.dist(p) - b.dist(p));

// ------------------------------------------------------------------ cuts
/** One more cut. The last one is announced. */
export function gain(h: Hero, g: Game, n = 1) {
  if (!h.mine || !h.pointCap) return;
  const was = Math.floor(h.points);
  h.points = Math.min(h.pointCap, h.points + n);
  if (was < h.pointCap && h.points >= h.pointCap) {
    g.snd.play('tick', 1, 1.7);
    g.fx.disc(DISC.RING, h.pos, 1.3, 0.25, new THREE.Color(...GLOOM), { follow: h.pos });
  } else if (Math.floor(h.points) > was) g.snd.play('tick', 0.3, 1 + h.points * 0.08);
}
/** Spend every cut on a finisher. */
export function spend(h: Hero, g: Game): number {
  const n = Math.floor(h.points);
  h.points = 0;
  h.finAt = g.time;
  return h.mine ? n : 0;
}

// ------------------------------------------------------------------ hiding
export const smoke = (g: Game, p: THREE.Vector3, n = 14, r = 1) => {
  murk(g, p.clone().setY(p.y + 0.7), Math.ceil(n * 0.6), 0.9 * r, { sp: 2.2 * r, life: 0.85 });
  spill(g, p, Math.min(2.2, 0.35 + n * 0.045) * r);
};
/** Out of sight for T seconds, on every machine. The enemies go for the spot where the hero was. */
export function veil(g: Game, h: Hero, T: number) {
  h.buff.veil = Math.max(h.buff.veil, T);
  h.decoy.copy(h.pos);
  smoke(g, h.pos);
  pool(g, h.pos, 1.5, 1.6);
  g.snd.play('vanish', h.mine ? 0.8 : 0.4, 1.2);
}
/** Only the hero's owner calls this one. */
export const hide = (g: Game, h: Hero, T: number) => g.emit({ t: 'veil', p: h.id, n: T + h.sheet.t('longveil') });
/** What a hero can do without being seen. */
const QUIET = new Set(['dash', 'wind', 'smoke', 'nightfall', 'double', 'caltrops']);
export function classAct(g: Game, h: Hero, e: ActEv) {
  if (h.buff.veil <= 0 || QUIET.has(e.a)) return;
  h.stab = 1.1;
  if (h.buff.night > 0) return;
  h.buff.veil = 0;
  smoke(g, h.pos, 7, 0.7);
}

// ------------------------------------------------------------------ damage
export const classSure = (h: Hero, hit: Hit) => !!hit.sure || (!hit.quiet && !hit.flat && (h.stab > 0 || h.buff.night > 0));
export function classDamage(g: Game, h: Hero, e: Enemy, hit: Hit, dx: number, dz: number) {
  const t = h.sheet.t;
  let k = 1;
  if (h.markT > 0 && h.mark === e.id && h.cls === 'archer') k *= 1.3;
  if (hit.trap) k *= 1 + t('trapper') * 0.2;
  if (t('corrode') && e.bleed > 0) k *= 1.2;
  if (t('prey') && e.hp > e.max * 0.9) k *= 1.4;
  if (hit.quiet) return k;
  if (h.cls === 'rogue') {
    if (h.stab > 0) {
      h.stab = 0;
      k *= 1.5 + t('veilhit') * 0.25;
      g.pop(h.pos, 'FROM THE SHADOWS!', '#d8a0ff', 1.15);
      if (t('nightform')) for (const q in h.cd) h.cd[q] = Math.max(0, h.cd[q] - 1);
    }
    if (hit.back || dx * Math.sin(e.face) + dz * Math.cos(e.face) > 0.35) k *= 1.25 + t('backstab') * 0.2;
  } else if (h.cls === 'archer' && !hit.trap) {
    k *= 1 + clamp((e.dist(h.pos) - 3) / 6, 0, 1) * (0.15 + t('longshot') * 0.08);
    if (t('steady') && h.vel.lengthSq() < 1.5) k *= 1 + t('steady') * 0.1;
    if (t('deadeye') && hit.basic) {
      h.rowN = h.rowId === e.id ? h.rowN + 1 : 1;
      h.rowId = e.id;
      if (h.rowN >= 4) {
        h.rowN = 0;
        k *= 3;
        g.pop(e.pos, 'BULLSEYE!', '#ffd86a', 1.3);
        g.fx.disc(DISC.RAYS, e.pos, 2, 0.35, new THREE.Color(3, 2.1, 0.6));
      }
    }
  }
  return k;
}
export function classHit(g: Game, h: Hero, e: Enemy, hit: Hit, d: number, dx: number, dz: number) {
  const t = h.sheet.t,
    c = g.combat;
  if (h.cls !== 'rogue' && h.cls !== 'archer') return;
  if (h.markT > 0 && h.mark === e.id && !hit.flat) h.tally += d;
  if (!hit.basic) return;
  if (Math.random() < t('toxin') * 0.12)
    c.deal(h, e, { mul: 0.12, el: 'arcane', quiet: true, kb: 0, st: { bleed: 5, bdps: h.sheet.s.dmg * 0.3, slow: 1 } }, dx, dz);
  if (h.buff.storm > 0) c.chain(h, e, 2, { mul: 0.5, el: 'arc', st: { shock: 3 }, power: true });
  if (Math.random() < t('elemental') * 0.1) {
    const el = (['fire', 'ice', 'arc'] as const)[Math.floor(rnd(3))];
    c.later(0.05, () => {
      if (!e.dead)
        c.deal(
          h,
          e,
          { mul: 0.45, el, kb: 1, power: true, st: el === 'fire' ? { burn: 3 } : el === 'ice' ? { chill: 0.45 } : { shock: 4 } },
          dx,
          dz,
        );
    });
  }
}
/** A cloud of poison. */
export const cloud = (g: Game, h: Hero, x: number, z: number, r: number, T: number, mul: number) =>
  g.combat.zone(h, 'poison', x, z, r, T, 0.4, {
    mul,
    el: 'arcane',
    kb: 0,
    quiet: true,
    power: true,
    st: { slow: 0.6, bleed: 1.2, bdps: (h.sheet?.s.dmg ?? 10) * 0.2 },
  });
export function classKill(g: Game, h: Hero, e: Enemy, p: THREE.Vector3) {
  const t = h.sheet.t;
  if (t('relentless') && g.time - h.finAt < 0.6) {
    h.finAt = -9;
    gain(h, g, 3);
  }
  if (t('nightform')) hide(g, h, 1);
  if (t('plague') && e.bleed > 0) cloud(g, h, p.x, p.z, 1.9 * h.sheet.blast, 3.5, 0.22);
  if (h.cls === 'archer' && h.markT > 0 && h.mark === e.id) {
    const n = near(g, p, 9).find((o) => o !== e && !o.dead);
    if (n) h.mark = n.id;
    else h.markT = 0;
  }
}
/** The owner used an ability. */
export function classCast(g: Game, h: Hero) {
  if (!h.sheet.t('shrapnel')) return;
  g.combat.later(0.22, () => {
    const a = rnd(6.28);
    for (let i = 0; i < 5; i++)
      g.combat.shot(h, {
        x: h.pos.x,
        y: h.pos.y + 1,
        z: h.pos.z,
        a: a + i * 1.257,
        sp: 19,
        r: 0.3,
        life: 0.4,
        home: 5.5,
        look: 'knife',
        hit: { mul: 0.5, el: 'phys', kb: 2, power: true, stop: 0.01, shake: 1 },
      });
  });
}
export function classPerfect(g: Game, h: Hero) {
  if (h.sheet.t('smokestep')) hide(g, h, 2);
  if (h.cls === 'rogue') gain(h, g, 2);
}
/** A trap has gone off. */
export function trapped(g: Game, h: Hero, p: THREE.Vector3) {
  if (!h.sheet?.t('wildlord')) return;
  if (h.mine) h.dashes = Math.max(h.dashes, 1);
  for (let i = 0; i < 8; i++)
    g.combat.shot(h, {
      x: p.x,
      y: p.y + 0.7,
      z: p.z,
      a: i * 0.785,
      sp: 18,
      r: 0.32,
      life: 0.42,
      home: 3,
      pierce: 1,
      look: 'arrow',
      hit: { mul: 0.7, el: 'phys', kb: 4, power: true, trap: true, stop: 0.01, shake: 1 },
    });
}
let birdT = 0;
export function classTick(g: Game, h: Hero, dt: number) {
  const n = Math.floor(h.points),
    P = g.fx.parts;
  // The cuts circle the hero, and burn when there is room for no more.
  for (let i = 0; i < n; i++) {
    const a = g.time * (n >= h.pointCap ? 4.5 : 2.2) + (i * 6.283) / n;
    P.add({
      x: h.pos.x + Math.sin(a) * 0.62,
      y: h.pos.y + 0.55 + Math.sin(g.time * 3 + i) * 0.05,
      z: h.pos.z + Math.cos(a) * 0.62,
      life: 0.05,
      s0: 0.2,
      s1: 0.2,
      wide: 2.1,
      rot: a,
      shape: SHAPE.INK,
      add: 0,
      r: n >= h.pointCap ? 3.4 : 1.7,
      g: n >= h.pointCap ? 1.6 : 0.5,
      b: n >= h.pointCap ? 3.8 : 3,
    });
  }
  if (h.markT > 0) {
    const e = g.enemies.find((o) => o.id === h.mark && !o.away);
    if (e)
      P.add({
        x: e.pos.x,
        y: e.pos.y + e.def.h * e.scale + 0.55 + Math.sin(g.time * 5) * 0.06,
        z: e.pos.z,
        life: 0.05,
        s0: 0.85,
        s1: 0.85,
        shape: SHAPE.GLYPH,
        r: h.cls === 'rogue' ? 2.6 : 0.6,
        g: h.cls === 'rogue' ? 0.8 : 2.8,
        b: h.cls === 'rogue' ? 3.6 : 2.6,
      });
  }
  if (h.buff.veil > 0 && h.alive) {
    // Hidden: hardly more than a rip in the air, with shadow running out of it
    g.fx.orbs.keep(h.ribbon, {
      kind: ORB.SHROUD,
      x: h.pos.x,
      y: h.pos.y + 0.95,
      z: h.pos.z,
      size: 1.12,
      col: GLOOM,
      k: 0.75 * Math.min(1, h.buff.veil * 3),
    });
    if (Math.random() < dt * 9) murk(g, h.pos.clone().setY(heightAt(h.pos.x, h.pos.z) + rnd(0.1, 0.8)), 1, 0.55, { sp: 0.8 });
  }
  if (h.alive && h.sheet.t('companion') && (birdT -= dt) <= 0) {
    const e = near(g, h.pos, 8)[0];
    birdT = e ? 1.5 : 0.3;
    if (e) {
      const a = rnd(6.28);
      g.combat.shot(h, {
        x: h.pos.x + Math.cos(a),
        y: h.pos.y + 1.9,
        z: h.pos.z + Math.sin(a),
        a: Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z) + rnd(-0.7, 0.7),
        sp: 14,
        r: 0.35,
        life: 1.2,
        home: 9,
        tgt: e,
        size: 1.2,
        hit: { mul: 0.75, el: 'arcane', kb: 2, power: true, stop: 0.01, shake: 1 },
      });
    }
  }
}
