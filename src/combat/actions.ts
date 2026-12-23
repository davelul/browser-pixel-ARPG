import * as THREE from 'three';
import { powerDash } from './powers';
import { clamp, rnd, seeded } from '../engine/util';
import { CLIPS, type ClipName } from '../entities/anim';
import { pieceGeo } from '../entities/gear';
import { solidMat, solidUniforms } from '../engine/materials';
import { LAYER } from '../engine/globals';
import { DISC, SHAPE } from '../fx/fx';
import { coat, gouge, gust, HUE, sweep } from '../fx/flair';
import { ORB } from '../fx/orbs';
import { spill } from '../fx/umbra';
import type { Hero, Move, Script } from '../game/hero';
import type { Game } from '../game/game';
import { ABILITIES } from '../game/data';
import { formsIn } from '../game/spells';
import { rankMul } from '../game/stats';
import { heightAt, waterDepth } from '../world/terrain';
import { EL, type Hit, type RGB } from './combat';
import { CHARGE, melee, weapon, wkind } from './weapons';

interface Atk {
  clip: ClipName;
  hit: [number, number];
  reach: number;
  half: number;
  mul: number;
  lunge: number;
  kb: number;
  cut: 'h' | 'd' | 'v';
  next: number;
  stop: number;
  shake: number;
  snd: string;
  pitch: number;
  /** Balance damage. */
  po: number;
  /** The painted crescent: from angle, to angle, roll. */
  arc: [number, number, number];
}
export const ATK: Record<string, Atk> = {
  slashR: {
    clip: 'slashR',
    hit: [0.12, 0.24],
    reach: 2.0,
    half: 1.45,
    mul: 1,
    lunge: 3.6,
    kb: 5,
    cut: 'h',
    next: 0.27,
    stop: 0.045,
    shake: 2,
    snd: 'swing',
    pitch: 1,
    po: 1,
    arc: [-1.75, 1.7, -0.12],
  },
  slashL: {
    clip: 'slashL',
    hit: [0.1, 0.22],
    reach: 2.0,
    half: 1.45,
    mul: 1.05,
    lunge: 3.6,
    kb: 5,
    cut: 'd',
    next: 0.25,
    stop: 0.045,
    shake: 2,
    snd: 'swing',
    pitch: 1.1,
    po: 1,
    arc: [1.7, -1.75, -0.42],
  },
  chop: {
    clip: 'chop',
    hit: [0.19, 0.3],
    reach: 2.3,
    half: 0.7,
    mul: 1.75,
    lunge: 4.6,
    kb: 8,
    cut: 'v',
    next: 0.42,
    stop: 0.09,
    shake: 5,
    snd: 'heavy',
    pitch: 1,
    po: 1.8,
    arc: [2.3, -0.35, 1.5],
  },
  thrust: {
    clip: 'thrust',
    hit: [0.14, 0.24],
    reach: 2.7,
    half: 0.42,
    mul: 1.5,
    lunge: 8,
    kb: 9,
    cut: 'h',
    next: 0.3,
    stop: 0.06,
    shake: 3,
    snd: 'swing',
    pitch: 1.3,
    po: 1.4,
    arc: [-0.3, 0.3, 0],
  },
  hewR: {
    clip: 'hewR',
    hit: [0.2, 0.34],
    reach: 2.1,
    half: 1.5,
    mul: 1.15,
    lunge: 4,
    kb: 6,
    cut: 'h',
    next: 0.36,
    stop: 0.055,
    shake: 3,
    snd: 'heavy',
    pitch: 1.15,
    po: 1.1,
    arc: [-1.9, 1.8, -0.1],
  },
  hewL: {
    clip: 'hewL',
    hit: [0.18, 0.32],
    reach: 2.1,
    half: 1.5,
    mul: 1.2,
    lunge: 4,
    kb: 6,
    cut: 'd',
    next: 0.35,
    stop: 0.055,
    shake: 3,
    snd: 'heavy',
    pitch: 1.22,
    po: 1.1,
    arc: [1.8, -1.9, -0.3],
  },
  pound: {
    clip: 'chop',
    hit: [0.19, 0.3],
    reach: 2.2,
    half: 0.8,
    mul: 1.5,
    lunge: 5,
    kb: 9,
    cut: 'v',
    next: 0.46,
    stop: 0.1,
    shake: 7,
    snd: 'heavy',
    pitch: 0.85,
    po: 1.9,
    arc: [2.3, -0.35, 1.5],
  },
  reapR: {
    clip: 'hewR',
    hit: [0.2, 0.34],
    reach: 2.3,
    half: 1.6,
    mul: 1.05,
    lunge: 3.4,
    kb: 4,
    cut: 'h',
    next: 0.35,
    stop: 0.045,
    shake: 2,
    snd: 'swing',
    pitch: 0.95,
    po: 1,
    arc: [-2, 1.9, -0.06],
  },
  reapL: {
    clip: 'hewL',
    hit: [0.18, 0.32],
    reach: 2.3,
    half: 1.6,
    mul: 1.1,
    lunge: 3.4,
    kb: 4,
    cut: 'h',
    next: 0.34,
    stop: 0.045,
    shake: 2,
    snd: 'swing',
    pitch: 1.05,
    po: 1,
    arc: [1.9, -2, -0.2],
  },
  harvest: {
    clip: 'spin',
    hit: [0.16, 0.48],
    reach: 2.4,
    half: Math.PI,
    mul: 1.4,
    lunge: 3,
    kb: 7,
    cut: 'h',
    next: 0.54,
    stop: 0.07,
    shake: 4,
    snd: 'heavy',
    pitch: 1.2,
    po: 1.8,
    arc: [-2.6, 3.4, 0.06],
  },
  spin: {
    clip: 'spin',
    hit: [0.16, 0.48],
    reach: 2.35,
    half: Math.PI,
    mul: 1.6,
    lunge: 3.5,
    kb: 9,
    cut: 'h',
    next: 0.54,
    stop: 0.08,
    shake: 5,
    snd: 'heavy',
    pitch: 1,
    po: 2,
    arc: [-2.6, 3.4, 0.06],
  },
};
export const fwd = (h: Hero, d: number) => new THREE.Vector3(h.pos.x + Math.sin(h.face) * d, h.pos.y, h.pos.z + Math.cos(h.face) * d);
export const slowDown = (h: Hero, k: number) => {
  if (h.mine) h.vel.multiplyScalar(Math.exp(-k * h.dt));
};
export function* until(h: Hero, T: number, f?: (t: number) => void): Script {
  let t = 0;
  while (t < T) {
    t += h.dt;
    f?.(t);
    yield;
  }
}
/** The size of an ability after its form. */
export const wide = (h: Hero, id: string) => formsIn(id, h.forms[id] ?? 0).reduce((k, f) => k * (f.size ?? 1), 1);
export const pow = (h: Hero, id: string, extra: Partial<Hit> = {}): Hit => {
  const A = ABILITIES[id],
    F = formsIn(id, h.forms[id] ?? 0),
    hit: Hit = {
      mul: F.reduce((k, f) => k * (f.mul ?? 1), A.mul * rankMul(h.sheet ? h.sheet.rank(id) : 1)),
      el: A.el,
      power: true,
      ...extra,
    };
  for (const f of F) {
    if (f.st) hit.st = { ...f.st, ...hit.st };
    if (f.kb) {
      hit.kb = (hit.kb ?? 4) * f.kb;
      hit.po = (hit.po ?? 1.1) * 2;
    }
    if (f.leech) hit.leech = f.leech;
  }
  return hit;
};
export const puff = (g: Game, p: THREE.Vector3, n: number, s: number) => {
  if (waterDepth(p.x, p.z) > 0.02) g.fx.splash(p.x, p.z, 1);
  else
    g.fx.parts.burst(n, p.clone().setY(p.y + 0.1), s, 0.9, {
      shape: SHAPE.PUFF,
      add: 0,
      life: 0.75,
      drag: 4,
      s0: 0.35,
      s1: 1.05,
      r: 0.26,
      g: 0.22,
      b: 0.17,
      a: 0.6,
    });
};

/** The colour a weapon paints with: its own glow, or whatever it has been dipped in. */
export const paint = (h: Hero, g: Game, k = 1) => {
  const z = h.buff.rune > 0 ? 'fire' : g.combat.infuse(h.pos).el;
  if (z === 'fire') return new THREE.Color(3.2, 1.15, 0.22).multiplyScalar(k);
  if (z === 'ice') return new THREE.Color(0.9, 2.2, 3.2).multiplyScalar(k);
  return h.ribbon.col.clone().multiplyScalar(k);
};
export const crop = (g: Game, h: Hero, reach: number, half: number) => {
  const out: THREE.Vector3[] = [];
  g.map.grass?.cut(h.pos.x, h.pos.z, reach, h.face, half, out);
  for (const p of out)
    g.fx.parts.add({
      x: p.x,
      y: p.y,
      z: p.z,
      vx: Math.sin(h.face) * rnd(1, 4) + rnd(-1.5, 1.5),
      vz: Math.cos(h.face) * rnd(1, 4) + rnd(-1.5, 1.5),
      vy: rnd(1.5, 4),
      grav: 6,
      drag: 2,
      life: 0.8,
      s0: 0.12,
      s1: 0.09,
      shape: SHAPE.LEAF,
      spin: rnd(-9, 9),
      rot: rnd(6),
      add: 0,
      r: 0.12,
      g: 0.3,
      b: 0.06,
    });
};
/** A talent leaves a shadow behind that repeats the blow a moment later. */
const twin = (h: Hero, g: Game, f: (k: number) => void) => {
  if (!h.sheet?.t('twin')) return;
  h.ghosts.snap();
  g.combat.later(0.24, () => {
    if (h.alive) f(0.5);
  });
};
/** Ground torn open by a hammer blow. */
export const thump = (g: Game, h: Hero, d: number, r: number) => {
  const f = fwd(h, d);
  g.combat.shake(f, 3 + r * 2);
  g.fx.disc(DISC.CRACK, f, r, 1.6, new THREE.Color(1.8, 1.1, 0.5));
  g.fx.disc(DISC.WAVE, f, r * 1.3, 0.3, new THREE.Color(1.1, 0.8, 0.4));
  g.fx.disc(DISC.RAYS, f, r * 1.5, 0.32, new THREE.Color(1.9, 1.35, 0.6));
  g.fx.chunks.burst(f, Math.round(3 + r * 3), 2.6 + r, 4 + r, 0.1);
  puff(g, f, 9, 1.4 + r * 0.6);
  g.snd.play('land', 0.8, 0.6);
};

const swing = (name: string): Move =>
  function* (h, g, a) {
    const A = ATK[name],
      W = weapon(h),
      C = CLIPS[A.clip].dur,
      reach = A.reach * W.reach,
      last = a.n === 3,
      set = new Set<unknown>();
    h.face = a.f;
    h.model.play(A.clip, a.sp);
    g.snd.play(A.snd, h.mine ? 1 : 0.5, A.pitch * W.pitch);
    let L = A.lunge;
    if (g.enemies.some((e) => !e.away && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < e.r + 0.95)) L *= 0.2;
    if (h.mine) h.vel.set(Math.sin(a.f) * L, 0, Math.cos(a.f) * L);
    let fired = false,
      thud = false,
      drawn = false;
    const blow = (k = 1): Hit => ({
      mul: A.mul * W.mul * k,
      el: 'phys',
      kb: A.kb * W.kb,
      cut: A.cut,
      basic: true,
      po: A.po,
      stop: A.stop * W.stop,
      shake: A.shake * W.shake,
      st: {
        ...(last && h.sheet?.t('cleave') ? { sunder: 5 } : {}),
        ...(name === 'chop' || name === 'pound' || last ? { stun: 0.35 } : {}),
      },
    });
    for (let t = 0; t < C;) {
      t += h.dt * a.sp;
      slowDown(h, 8);
      h.trail = t > A.hit[0] - 0.035 && t < A.hit[1] + 0.06;
      h.steer = t > A.next ? 0.35 : 0.1;
      if (t >= A.hit[0] - 0.03 && !drawn) {
        drawn = true;
        if (name === 'thrust') lance(g, h, reach + 0.3, paint(h, g, 0.8));
        else
          sweep(g, h, h.face, A.cut === 'v' ? 0.75 : 0.95, {
            a0: A.arc[0],
            a1: A.arc[1],
            roll: A.arc[2],
            r0: 0.7,
            r1: reach + 0.35,
            dur: (last ? 0.34 : 0.24) / Math.min(1.3, a.sp),
            col: paint(h, g, last ? 1.1 : 0.85),
            follow: h.pos,
          });
      }
      if (t >= A.hit[0] && !fired) {
        fired = true;
        crop(g, h, reach, A.half);
        if (h.sheet?.uniq.has('moon'))
          crescent(g, h, h.face, { mul: last ? 1.4 : 0.7, el: 'arcane', kb: last ? 6 : 2, cut: 'h', quiet: true });
        if (name === 'harvest') crescent(g, h, h.face, { mul: 0.9, el: 'arcane', kb: 4, cut: 'h', po: 1 });
        if (last)
          twin(h, g, (k) => {
            sweep(g, h, h.face, 0.9, {
              a0: A.arc[1],
              a1: A.arc[0],
              roll: -A.arc[2],
              r0: 0.7,
              r1: reach + 0.5,
              dur: 0.3,
              col: new THREE.Color(1, 0.8, 2.6),
            });
            g.combat.arc(h, reach, A.half, h.face, { ...blow(k), basic: false });
          });
      }
      if (t >= A.hit[0] && t <= A.hit[1]) {
        g.combat.arc(h, reach * (last ? 1.08 : 1), A.half, h.face, blow(), set);
        if (A.cut === 'v' && t > 0.24 && !thud) {
          thud = true;
          const r = name === 'pound' ? 1.9 : 1.1 * W.shake;
          thump(g, h, 1.7, r);
          gouge(g, h.pos, h.face, reach + 1, 1.2, paint(h, g));
          if (name === 'pound') {
            const p = fwd(h, 1.7);
            g.combat.blast(h, p.x, p.z, r, blow(0.7), set);
          }
        }
      }
      if (t > A.next) h.open = true;
      if (t > A.next + 0.05) h.loose = true;
      yield;
    }
  };
/** A straight line of light, for thrusts. */
export function lance(g: Game, h: Hero, L: number, c: THREE.Color, w = 0.2, T = 0.16) {
  const la = g.fx.laser(c, w),
    y = h.pos.y + 1,
    a = fwd(h, 0.5).setY(y),
    b = fwd(h, L).setY(y - 0.1);
  let t = 0;
  la.a.copy(a);
  la.b.copy(b);
  g.jobs.push((dt) => {
    t += dt;
    la.a.lerpVectors(a, b, Math.max(0, t / T - 0.25) * 0.9);
    la.m.material.uniforms.uK.value = Math.max(0, 1 - t / T);
    if (t < T) return true;
    g.fx.drop(la);
    return false;
  });
  for (let i = 0; i < 8; i++) {
    const k = rnd(1);
    g.fx.parts.add({
      x: a.x + (b.x - a.x) * k,
      y: y + rnd(-0.2, 0.2),
      z: a.z + (b.z - a.z) * k,
      vx: Math.sin(h.face) * 7,
      vz: Math.cos(h.face) * 7,
      drag: 3,
      life: 0.25,
      s0: 0.07,
      s1: 0.02,
      stretch: 0.25,
      r: c.r,
      g: c.g,
      b: c.b,
    });
  }
}

// ------------------------------------------------------------------ heavy attacks
/** Holding the heavy button. The blow itself is a new action that starts when it is let go. */
const wind: Move = function* (h, g, a) {
  const T = CHARGE_T(h);
  h.face = a.f;
  h.model.play(h.cls === 'rogue' ? 'coil' : h.cls === 'archer' ? 'nock' : melee(h) ? 'windup' : 'gather', 1, true);
  h.guard = 1 - 0.2 * (h.sheet?.t('wall') ?? 0) - 0.15;
  let step = 0;
  const core = {};
  yield* until(h, 5, (t) => {
    h.steer = 0.38;
    const u = t * a.sp,
      tip = h.model.tip,
      c = paint(h, g);
    if (step > 0 || !melee(h))
      g.fx.orbs.keep(core, {
        kind: melee(h) ? ORB.PLASMA : ORB.MAGIC,
        x: tip.x,
        y: tip.y,
        z: tip.z,
        size: 0.14 + Math.min(0.34, u * 0.16) + step * 0.05,
        col: c,
        k: melee(h) ? 0.6 : 0.9,
      });
    if (Math.random() < h.dt * (22 + step * 24)) {
      const b = rnd(6.28),
        d = rnd(0.7, 1.3);
      g.fx.parts.add({
        x: tip.x + Math.cos(b) * d,
        y: tip.y + rnd(-0.5, 0.8),
        z: tip.z + Math.sin(b) * d,
        vx: -Math.cos(b) * d * 3.6,
        vz: -Math.sin(b) * d * 3.6,
        life: 0.26,
        s0: 0.05,
        s1: 0.1,
        stretch: 0.35,
        r: c.r,
        g: c.g,
        b: c.b,
      });
    }
    if (step < 2 && u >= T[step]) {
      step++;
      g.fx.flash(tip.clone(), 3 + step * 1.6, 0.25, [c.r * 1.2, c.g * 1.2, c.b * 1.2]);
      g.fx.disc(DISC.RING, h.pos, 1.1 + step * 0.5, 0.25, c.clone());
      g.fx.parts.add({
        x: tip.x,
        y: tip.y,
        z: tip.z,
        life: 0.2,
        s0: 0.9 + step * 0.5,
        s1: 0.2,
        shape: SHAPE.SPARK,
        r: 2.8,
        g: 2.6,
        b: 2.2,
      });
      g.fx.orbs.add({ kind: ORB.SHELL, x: tip.x, y: tip.y, z: tip.z, size: 0.8 + step * 0.4, col: c, life: 0.28 });
      if (step === 2) puff(g, h.pos, 8, 2);
      if (h.mine) {
        g.snd.play('tick', 1, step === 1 ? 1 : 1.6);
        g.input.buzz(step * 14);
      }
    }
    if (step === 2) {
      g.fx.light(tip.clone(), 4.5, new THREE.Vector3(c.r, c.g, c.b), 30);
      if (h.mine) g.shake(1.2);
    }
  });
};
const CHARGE_T = (h: Hero) => CHARGE.map((v) => v / (1 + (h.sheet?.t('weight') ?? 0) * 0.1));
/** How far a hold of `t` seconds has come: 0, 1, 2, and 3 when let go just as it peaks. */
export const charged = (h: Hero, t: number) => {
  const T = CHARGE_T(h);
  return t < T[0] ? 0 : t < T[1] ? 1 : t < T[1] + 0.16 ? 3 : 2;
};
export const LV = [1, 1.55, 2.3, 2.9];
export const hvy = (h: Hero, n: number, mul: number, o: Partial<Hit>): Hit => {
  const W = weapon(h);
  return {
    mul: mul * LV[n] * W.mul,
    el: 'phys',
    hv: true,
    ult: 1.6,
    ...o,
    kb: (o.kb ?? 10) * W.kb,
    po: (o.po ?? 3) * (1 + n * 0.35),
    stop: (o.stop ?? 0.08) * (1 + n * 0.22) * W.stop,
    shake: (o.shake ?? 6) * (1 + n * 0.25) * Math.min(1.4, W.shake),
  };
};
/** What a fully loaded heavy blow does on top, whatever its shape. */
export const full = (h: Hero, g: Game, n: number, at: THREE.Vector3) => {
  if (n === 3) {
    g.pop(h.pos, 'PERFECT WEIGHT!', '#ffe9a0', 1.15);
    g.snd.play('perfect', 0.7);
    if (h.mine) g.gainStyle(9);
  }
  if (n < 2) return;
  const tint = h.cls === 'mage' || h.cls === 'archer' ? new THREE.Color(...HUE[h.cls]) : paint(h, g);
  g.shock(at.clone().setY(at.y + 0.6), 0.45);
  if (h.cls === 'rogue') spill(g, at, 2.2);
  else {
    g.fx.disc(DISC.RAYS, at, 3.8, 0.45, tint);
    if (h.cls === 'archer') gust(g, h.pos, 3, tint, 8);
    else g.fx.orbs.add({ kind: ORB.SHELL, x: at.x, y: at.y, z: at.z, size: 2.6, col: tint, life: 0.38, k: 1.1 });
  }
  if (h.mine) g.pipe.flash = Math.max(g.pipe.flash, 0.1);
  const S = h.sheet;
  if (S?.t('quake'))
    for (let i = 1; i <= 4; i++)
      g.combat.later(i * 0.075, () => {
        const p = new THREE.Vector3(at.x + Math.sin(h.face) * i * 1.5, 0, at.z + Math.cos(h.face) * i * 1.5);
        p.y = heightAt(p.x, p.z);
        g.fx.disc(DISC.CRACK, p, 1.5, 1.8, new THREE.Color(2.4, 1.2, 0.4));
        g.fx.chunks.burst(p, 6, 2, 7, 0.13);
        puff(g, p, 6, 1.6);
        g.combat.shake(p, 5);
        g.snd.play('land', 0.6, 0.5 + i * 0.05);
        g.combat.blast(h, p.x, p.z, 1.4, { mul: 1.1, el: 'phys', kb: 5, up: 5, po: 2, power: true });
      });
  if (S?.t('absolute')) {
    g.fx.disc(DISC.ICE, h.pos, 4.6, 2, new THREE.Color(0.8, 2, 3.2));
    g.fx.chunks.ring(h.pos, 3.6, 16, 1);
    g.snd.play('ice', 1, 0.7);
    g.combat.blast(h, h.pos.x, h.pos.z, 4.6, { mul: 0.7, el: 'ice', kb: 2, power: true, st: { chill: 1.3 } });
  }
};
export const recover = (h: Hero, T: number) =>
  until(h, T, (t) => {
    slowDown(h, 9);
    h.steer = 0.12;
    h.trail = t < 0.08;
    if (t > T * 0.5) h.open = true;
    if (t > T * 0.62) h.loose = true;
  });
const armour = (h: Hero) => {
  h.guard = 0.6 - 0.12 * (h.sheet?.t('wall') ?? 0);
};
/** A wide, brutal swing. */
const smash: Move = function* (h, g, a) {
  const W = weapon(h),
    n = a.n,
    R = (2.35 + n * 0.16) * W.reach,
    set = new Set<unknown>();
  h.face = a.f;
  h.model.play('smash', a.sp);
  armour(h);
  g.snd.play('heavy', h.mine ? 1 : 0.5, 0.75 * W.pitch);
  g.snd.play('whirl', 0.6, 0.8);
  if (h.mine) h.vel.set(Math.sin(a.f) * (4 + n * 2), 0, Math.cos(a.f) * (4 + n * 2));
  yield* until(h, 0.08 / a.sp);
  sweep(g, h, h.face, 0.85, {
    a0: -2.1,
    a1: 2.1,
    roll: -0.08,
    r0: 0.6,
    r1: R + 0.5,
    dur: 0.34,
    col: paint(h, g, 1 + n * 0.12),
    follow: h.pos,
    k: 1.15,
  });
  if (n > 0)
    sweep(g, h, h.face, 1.05, {
      a0: -1.9,
      a1: 1.8,
      roll: -0.3,
      r0: 1,
      r1: R + 0.2,
      dur: 0.42,
      col: paint(h, g, 0.5),
      follow: h.pos,
    });
  crop(g, h, R, 1.5);
  const hit = (k = 1) => hvy(h, n, 1.75 * k, { kb: 15, cut: 'h', stop: 0.09, shake: 7, st: { stun: 0.4 } });
  yield* until(h, 0.12 / a.sp, () => {
    h.trail = true;
    slowDown(h, 5);
    g.combat.arc(h, R, 1.35, h.face, hit(), set);
  });
  if (n > 1 && wkind(h) === 'scythe') crescent(g, h, h.face, { mul: 1.6, el: 'arcane', kb: 6, cut: 'h' });
  if (n > 0) {
    puff(g, fwd(h, 1.2), 10, 3);
    for (const o of n > 1 ? [-0.55, 0, 0.55] : [0]) gouge(g, h.pos, h.face + o, R + 1 + n * 0.4, 1.4, paint(h, g));
  }
  full(h, g, n, fwd(h, 1.2));
  twin(h, g, (k) => {
    sweep(g, h, h.face, 0.9, {
      a0: 2.1,
      a1: -2.1,
      roll: 0.2,
      r0: 0.6,
      r1: R + 0.6,
      dur: 0.34,
      col: new THREE.Color(1, 0.8, 2.6),
    });
    g.combat.arc(h, R, 1.35, h.face, hit(k));
  });
  yield* recover(h, 0.4 / a.sp);
};
/** After one blow: from below, and up they go. */
const upper: Move = function* (h, g, a) {
  const W = weapon(h),
    n = a.n,
    R = 2.35 * W.reach,
    set = new Set<unknown>();
  h.face = a.f;
  h.model.play('launch', a.sp);
  armour(h);
  g.snd.play('heavy', h.mine ? 1 : 0.5, 1.05 * W.pitch);
  if (h.mine) h.vel.set(Math.sin(a.f) * 6, 0, Math.cos(a.f) * 6);
  yield* until(h, 0.11 / a.sp, () => slowDown(h, 6));
  const go = (k: number, c: THREE.Color) => {
    sweep(g, h, h.face, 0.7, { a0: -0.7, a1: 2.5, roll: 1.42, r0: 0.6, r1: R + 0.4, dur: 0.36, col: c, k: 1.15 });
    g.combat.arc(
      h,
      R,
      1,
      h.face,
      hvy(h, n, 1.35 * k, { kb: 3, up: 8.5 + n * 0.8, cut: 'v', stop: 0.07, shake: 6 }),
      k === 1 ? set : new Set(),
    );
  };
  go(1, paint(h, g, 1.1));
  gouge(g, h.pos, h.face, R + 1.4, 1.2, paint(h, g));
  g.fx.chunks.burst(fwd(h, 1), 5 + n * 3, 2, 8, 0.1, h.face);
  for (let i = 0; i < 10 + n * 5; i++) {
    const p = fwd(h, rnd(0.6, 2));
    g.fx.parts.add({
      x: p.x + rnd(-0.6, 0.6),
      y: p.y,
      z: p.z + rnd(-0.6, 0.6),
      vy: rnd(5, 12),
      drag: 2,
      grav: 6,
      life: 0.5,
      s0: 0.08,
      s1: 0.03,
      stretch: 0.2,
      r: 2.4,
      g: 2,
      b: 1.3,
    });
  }
  full(h, g, n, fwd(h, 1.2));
  twin(h, g, (k) => go(k, new THREE.Color(1, 0.8, 2.6)));
  yield* until(h, 0.08, () => {
    h.trail = true;
  });
  yield* recover(h, 0.32 / a.sp);
};
/** After two: a short leap that ends in the ground. */
const crush: Move = function* (h, g, a) {
  const W = weapon(h),
    n = a.n,
    T = 0.34 / Math.min(1.25, a.sp),
    d = clamp(Math.hypot(a.tx - h.pos.x, a.tz - h.pos.z) - 0.9, 0.4, 3.4),
    R = (2.2 + n * 0.3) * (wkind(h) === 'hammer' ? 1.2 : 1);
  h.face = a.f;
  h.solid = false;
  h.model.play('leap', 0.5 / T);
  armour(h);
  g.snd.play('dash', 0.7, 0.8);
  puff(g, h.pos, 8, 2);
  yield* until(h, T, (t) => {
    h.trail = t > T * 0.6;
    h.steer = 0;
    if (h.mine) h.vel.set((Math.sin(a.f) * d) / T, 0, (Math.cos(a.f) * d) / T);
    h.model.lift = Math.sin(Math.min(1, t / T) ** 0.8 * Math.PI) * 1.05;
  });
  h.model.lift = 0;
  h.solid = true;
  if (h.mine) h.vel.set(0, 0, 0);
  const p = fwd(h, 0.9),
    go = (k: number) => {
      g.combat.boom(p, R, 'phys', 0.8 + n * 0.2);
      g.combat.blast(
        h,
        p.x,
        p.z,
        R,
        hvy(h, n, 1.6 * k, { kb: 8, up: n > 1 ? 5.5 : 3.5, cut: 'v', stop: 0.1, shake: 10, po: 3.4, st: { stun: 0.5 } }),
        new Set(),
        0.3,
      );
    };
  sweep(g, h, h.face, 0.9, { a0: 2.4, a1: -0.4, roll: 1.52, r0: 0.5, r1: 2.4 * W.reach, dur: 0.26, col: paint(h, g, 0.9) });
  go(1);
  g.snd.play('slam', 1, W.pitch);
  full(h, g, n, p);
  twin(h, g, go);
  yield* recover(h, 0.36 / a.sp);
};
/** After three: two turns that drag everything in, and one last push. */
const mill: Move = function* (h, g, a) {
  const W = weapon(h),
    n = a.n,
    R = (2.5 + n * 0.12) * W.reach;
  h.face = a.f;
  h.model.play('mill', a.sp);
  h.guard = 0.5 - 0.1 * (h.sheet?.t('wall') ?? 0);
  g.snd.play('whirl', 1, W.pitch);
  let k = 0;
  yield* until(h, 0.64 / a.sp, (t) => {
    h.trail = true;
    h.steer = 0.7;
    if (t * a.sp > 0.06 + k * 0.145 && k < 4) {
      k++;
      g.snd.play('heavy', 0.7, (0.9 + k * 0.1) * W.pitch);
      sweep(g, h, h.face + k * 1.5, 0.8 + (k % 2) * 0.25, {
        a0: -2.7,
        a1: 2.7,
        roll: k % 2 ? 0.12 : -0.14,
        r0: 0.8,
        r1: R + 0.4,
        dur: 0.32,
        col: paint(h, g, 0.95),
        follow: h.pos,
      });
      crop(g, h, R, 9);
      g.combat.arc(h, R, 4, h.face, hvy(h, n, 0.5, { kb: 0, cut: 'h', stop: 0.03, shake: 3, po: 0.8, ult: 0.6, st: { pull: 4 } }));
    }
  });
  const end = (q: number) => {
    sweep(g, h, h.face, 0.7, { a0: -3.1, a1: 3.1, r0: 0.9, r1: R + 0.8, dur: 0.4, col: paint(h, g, 1), k: 1.2 });
    g.combat.arc(h, R + 0.3, 4, h.face, hvy(h, n, 1.3 * q, { kb: 16, cut: 'h', stop: 0.1, shake: 9, po: 3 }));
  };
  end(1);
  g.fx.disc(DISC.WAVE, h.pos, R + 1.4, 0.45, paint(h, g, 0.8));
  puff(g, h.pos, 16, 4);
  full(h, g, n, h.pos.clone());
  twin(h, g, end);
  yield* recover(h, 0.36 / a.sp);
};
/** Out of a dash, straight through everybody in the way. */
const dashcut: Move = function* (h, g, a) {
  const W = weapon(h),
    set = new Set<unknown>(),
    from = h.pos.clone();
  h.face = a.f;
  h.solid = false;
  h.model.play('dashcut', 1.1);
  g.snd.play('swing', h.mine ? 1 : 0.5, 1.35 * W.pitch);
  g.snd.play('thrust', 0.7);
  if (h.mine) h.inv = Math.max(h.inv, 0.1);
  sweep(g, h, h.face, 0.85, {
    a0: -1.6,
    a1: 2,
    roll: -0.1,
    r0: 0.6,
    r1: 2.6 * W.reach,
    dur: 0.3,
    col: paint(h, g, 0.9),
    follow: h.pos,
  });
  yield* until(h, 0.17, () => {
    h.trail = true;
    h.steer = 0;
    if (h.mine) h.vel.set(Math.sin(a.f) * 15, 0, Math.cos(a.f) * 15);
    if (Math.random() < h.dt * 60) h.ghosts.snap();
    g.combat.arc(
      h,
      1.9 * W.reach,
      1.7,
      h.face,
      { mul: 1.35 * W.mul, el: 'phys', kb: 6 * W.kb, cut: 'h', basic: true, dash: true, po: 1.6, stop: 0.05 * W.stop, shake: 4 },
      set,
    );
  });
  h.solid = true;
  if (h.mine) h.vel.multiplyScalar(0.3);
  const c = paint(h, g, 0.7);
  for (let i = 0; i < 14; i++) {
    const k = rnd(1);
    g.fx.parts.add({
      x: from.x + (h.pos.x - from.x) * k,
      y: h.pos.y + rnd(0.3, 1.2),
      z: from.z + (h.pos.z - from.z) * k,
      vx: Math.sin(a.f) * 3,
      vz: Math.cos(a.f) * 3,
      life: 0.35,
      s0: 0.08,
      s1: 0.02,
      stretch: 0.3,
      r: c.r,
      g: c.g,
      b: c.b,
    });
  }
  yield* until(h, 0.24, (t) => {
    slowDown(h, 9);
    h.steer = 0.2;
    if (t > 0.06) h.open = true;
    if (t > 0.1) h.loose = true;
  });
};
// ---- and what a staff does with the same button
/** A spear of light, longer the longer you wait. */
const ray: Move = function* (h, g, a) {
  const n = a.n,
    L = 7 + n * 1.3;
  h.face = a.f;
  h.model.play('cast', 1.5);
  armour(h);
  yield* until(h, 0.12);
  const c = new THREE.Color(2.3, 0.95, 3.4),
    go = (k: number) => {
      lance(g, h, L, c, 0.3 + n * 0.12, 0.3);
      g.combat.line(
        h,
        h.pos.x,
        h.pos.z,
        h.face,
        L,
        0.45 + n * 0.12,
        hvy(h, n, 1.7 * k, { el: 'arcane', kb: 9, cut: 'h', stop: 0.07, shake: 6, st: { stun: 0.3 } }),
      );
    };
  go(1);
  const tip = h.model.tip,
    far = fwd(h, L);
  g.fx.flash(tip.clone(), 6 + n, 0.3, [2, 0.9, 3.4]);
  g.fx.orbs.add({ kind: ORB.MAGIC, x: tip.x, y: tip.y, z: tip.z, size: 0.45 + n * 0.1, col: c, life: 0.3 });
  g.fx.orbs.add({ kind: ORB.SHELL, x: far.x, y: far.y + 0.9, z: far.z, size: 1.2 + n * 0.25, col: c, life: 0.35 });
  for (let i = 0; i < 10 + n * 4; i++) {
    const p = fwd(h, rnd(0.8, L));
    g.fx.parts.add({
      x: p.x + rnd(-0.3, 0.3),
      y: p.y + rnd(0.6, 1.2),
      z: p.z + rnd(-0.3, 0.3),
      vy: rnd(0.4, 1.6),
      life: rnd(0.4, 0.9),
      s0: 0.3,
      s1: 0.1,
      shape: SHAPE.GLYPH,
      r: c.r,
      g: c.g,
      b: c.b,
    });
  }
  for (let i = 1; i <= n + 1; i++) {
    const p = fwd(h, (L * i) / (n + 2));
    g.fx.disc(DISC.WAVE, p, 1.2, 0.35, new THREE.Color(1.6, 0.8, 2.4));
  }
  g.snd.play('beam', 1, 0.8);
  g.snd.play('arcane', 1);
  g.snd.play('boom', 0.35 + n * 0.15, 1.5);
  if (h.mine) h.vel.set(-Math.sin(a.f) * (3 + n * 2), 0, -Math.cos(a.f) * (3 + n * 2));
  full(h, g, n, fwd(h, 1.4));
  twin(h, g, go);
  yield* recover(h, 0.36);
};
/** The ground answers: a pillar under the enemy that throws it up. */
const pillar: Move = function* (h, g, a) {
  const n = a.n,
    R = 1.5 + n * 0.3,
    p = new THREE.Vector3(a.tx, heightAt(a.tx, a.tz), a.tz);
  h.face = a.f;
  h.model.play('raise', 2.2);
  armour(h);
  g.fx.disc(DISC.RUNE, p, R, 0.3, new THREE.Color(2.2, 1, 3.2));
  g.snd.play('charge', 0.4, 2);
  yield* until(h, 0.2);
  const b = g.fx.beam(new THREE.Color(1.5, 0.7, 2.3));
  let t = 0;
  b.position.copy(p);
  g.jobs.push((dt) => {
    t += dt;
    b.scale.set(R * 2.2 * Math.max(0, 1 - (t / 0.55) ** 2), 8, 1);
    b.material.uniforms.uK.value = Math.max(0, 1 - t / 0.55);
    if (t < 0.55) return true;
    g.fx.drop({ m: b });
    return false;
  });
  g.combat.boom(p, R, 'arcane', 0.9);
  g.fx.chunks.burst(p, 8 + n * 3, 2.4, 9, 0.12);
  g.combat.blast(h, p.x, p.z, R, hvy(h, n, 1.35, { el: 'arcane', kb: 2, up: 8.5 + n * 0.7, cut: 'v', stop: 0.06, shake: 6 }));
  full(h, g, n, p);
  yield* recover(h, 0.32);
};
/** A slow star that burns its way through a crowd and then bursts. */
const orb: Move = function* (h, g, a) {
  const n = a.n,
    R = 1.5 + n * 0.25,
    T = 1.15,
    p = h.pos.clone(),
    d = new THREE.Vector3(Math.sin(a.f), 0, Math.cos(a.f));
  h.face = a.f;
  h.model.play('push', 1.5);
  armour(h);
  yield* until(h, 0.18);
  g.snd.play('arcane', 1, 0.8);
  g.snd.play('wave', 0.6, 0.7);
  let t = 0,
    tick = 0;
  p.addScaledVector(d, 0.8);
  g.jobs.push((dt) => {
    t += dt;
    p.addScaledVector(d, dt * 5.2);
    const y = heightAt(p.x, p.z) + 0.85;
    g.fx.orbs.keep(p, {
      kind: ORB.MAGIC,
      x: p.x,
      y,
      z: p.z,
      size: (0.62 + n * 0.1) * Math.min(1, 0.4 + t * 4),
      col: [2.4, 0.9, 3.4],
      k: 1.1,
    });
    for (let i = 0; i < 2; i++) {
      const b = t * 16 + i * 3.14;
      g.fx.parts.add({
        x: p.x + Math.cos(b) * R * 0.7,
        y: y + Math.sin(b * 0.7) * 0.3,
        z: p.z + Math.sin(b) * R * 0.7,
        life: 0.4,
        s0: i ? 0.13 : 0.3,
        s1: 0.03,
        shape: i ? SHAPE.PIXEL : SHAPE.GLYPH,
        r: 2.2,
        g: 0.9,
        b: 3.4,
      });
    }
    g.fx.light(new THREE.Vector3(p.x, y, p.z), 5, new THREE.Vector3(2, 0.9, 3.2), 40);
    if ((tick -= dt) <= 0) {
      tick = 0.16;
      g.combat.blast(
        h,
        p.x,
        p.z,
        R,
        hvy(h, n, 0.26, { el: 'arcane', kb: -2, po: 0.5, stop: 0.012, shake: 2, ult: 0.4, st: { slow: 0.4 } }),
      );
    }
    if (t < T) return true;
    g.combat.boom(p, R * 1.7, 'arcane', 1);
    g.combat.blast(h, p.x, p.z, R * 1.7, hvy(h, n, 1.1, { el: 'arcane', kb: 12, stop: 0.07, shake: 8 }));
    return false;
  });
  full(h, g, n, fwd(h, 1.2));
  yield* recover(h, 0.36);
};
/** Out of a blink: a fan of sparks. */
const scatter: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('bolt2', 1.3);
  yield* until(h, 0.08);
  g.snd.play('bolt', 0.9, 0.8);
  g.fx.flash(h.model.tip.clone(), 4, 0.2, [1.8, 0.8, 2.8]);
  for (let i = -2; i <= 2; i++)
    g.combat.shot(h, {
      x: h.pos.x,
      y: h.pos.y + 1.1,
      z: h.pos.z,
      a: a.f + i * 0.2,
      sp: 18,
      r: 0.3,
      life: 0.42,
      home: 2,
      hit: { mul: 0.55, el: 'arcane', kb: 5, basic: true, dash: true, stop: 0.02, shake: 2 },
    });
  yield* until(h, 0.2, (t) => {
    h.steer = 0.4;
    if (t > 0.05) h.open = h.loose = true;
  });
};
/** Plain attacks: an ability may cut them short. The rogue and the archer add theirs. */
export const BASIC = new Set([...Object.keys(ATK), 'bolt1', 'bolt2', 'shove']);
/** Which heavy attack follows after `c` plain ones. */
export const heavyOf = (h: Hero, c: number) =>
  h.cls === 'rogue'
    ? ['gut', 'pirouette', 'plunge'][c % 3]
    : h.cls === 'archer'
      ? ['longdraw', 'cluster', 'skyvolley'][c % 3]
      : wkind(h) === 'staff'
        ? ['ray', 'pillar', 'orb'][c % 3]
        : wkind(h) === 'scythe'
          ? ['smash', 'upper', 'mill'][c % 3]
          : ['smash', 'upper', 'crush', 'mill'][c % 4];

const bolt = (clip: ClipName): Move =>
  function* (h, g, a) {
    h.face = a.f;
    h.model.play(clip, a.sp);
    let fired = false;
    for (let t = 0; t < 0.4;) {
      t += h.dt * a.sp;
      h.steer = 0.5;
      if (t > 0.15 && !fired) {
        fired = true;
        const p = h.model.tip,
          u = h.sheet?.uniq;
        g.snd.play('bolt', h.mine ? 0.8 : 0.4, clip === 'bolt1' ? 1 : 1.12);
        g.fx.flash(p.clone(), 2.6, 0.12, [1.4, 0.7, 2.2]);
        g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 0.75, col: [2.4, 0.9, 3.4], life: 0.2, k: 1.2 });
        if (h.mine) h.vel.set(-Math.sin(a.f) * 1.2, 0, -Math.cos(a.f) * 1.2);
        g.combat.shot(h, {
          x: h.pos.x + Math.sin(a.f) * 0.5,
          y: p.y,
          z: h.pos.z + Math.cos(a.f) * 0.5,
          a: a.f,
          sp: 16,
          r: 0.3,
          life: 0.75,
          home: 3.2,
          size: 1.3,
          pierce: (u?.has('tongue') ? 5 : 0) + (h.sheet?.t('pierce') ?? 0),
          hit: { mul: 0.92, el: 'arcane', kb: 3, basic: true, po: 0.9, stop: 0.02, shake: 1.6 },
          onHit: (e, s) => {
            if (e && u?.has('tongue')) {
              const alone = !g.enemies.some((o) => o !== e && !o.away && !o.dead && !s.seen.has(o) && o.dist(e.pos) < 7);
              s.home = 14;
              s.life = s.t + 0.6;
              s.hit = { ...s.hit, mul: s.hit.mul * (alone ? 0.7 : 0.95) };
              // nobody else to leap to: swing around and come back for the same one
              if (alone) g.combat.later(0.2, () => s.seen.delete(e));
            }
          },
        });
      }
      if (t > 0.24) h.open = true;
      if (t > 0.26) h.loose = true;
      yield;
    }
  };
/** The mage's own shove. Physical on purpose, so a lone mage can set off frost and fire. */
const shove: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('push', a.sp);
  const set = new Set<unknown>();
  let fired = false;
  for (let t = 0; t < 0.6;) {
    t += h.dt * a.sp;
    h.steer = 0.15;
    h.trail = t > 0.18 && t < 0.36;
    slowDown(h, 8);
    if (t > 0.25 && !fired) {
      fired = true;
      g.snd.play('heavy', 1, 1.2);
      const f = fwd(h, 1.4);
      g.fx.disc(DISC.WAVE, f, 2.1, 0.4, new THREE.Color(1.8, 1.0, 2.6));
      g.fx.orbs.add({ kind: ORB.SHELL, x: f.x, y: f.y + 0.4, z: f.z, size: 1.9, col: [2.3, 1, 3.3], life: 0.32 });
      g.fx.flash(f.clone().setY(f.y + 0.6), 4, 0.2, [1.6, 0.8, 2.4]);
      puff(g, f, 8, 2.4);
      for (let i = 0; i < 16; i++) {
        const b = h.face + rnd(-0.9, 0.9),
          v = rnd(5, 11);
        g.fx.parts.add({
          x: h.pos.x,
          y: h.pos.y + rnd(0.3, 1.2),
          z: h.pos.z,
          vx: Math.sin(b) * v,
          vz: Math.cos(b) * v,
          drag: 5,
          life: 0.35,
          s0: 0.09,
          s1: 0.03,
          stretch: 0.3,
          r: 2.3,
          g: 1.2,
          b: 3.2,
        });
      }
    }
    if (t > 0.25 && t < 0.36)
      g.combat.arc(
        h,
        2.7,
        0.95,
        h.face,
        { mul: 1.5, el: 'phys', kb: 13, cut: 'd', basic: true, po: 2.4, stop: 0.07, shake: 4, st: { stun: 0.3 } },
        set,
      );
    if (t > 0.38) h.open = true;
    if (t > 0.42) h.loose = true;
    yield;
  }
};

/** Flying crescent of light. */
export function crescent(g: Game, h: Hero, a: number, hit: Hit) {
  g.waves.push({ h, p: h.pos.clone().setY(h.pos.y + 0.75), d: new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), t: 0, set: new Set(), hit });
  g.snd.play('wave', h.mine ? 1 : 0.5);
}

const dash: Move = function* (h, g, a) {
  const from = h.pos.clone(),
    mage = h.cls === 'mage';
  h.face = a.f;
  h.solid = false;
  h.model.play('dash');
  g.snd.play(mage ? 'blink' : 'dash', h.mine ? 1 : 0.5);
  puff(g, h.pos, 9, 1.8);
  const burst = () => {
    const p = h.pos;
    g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y + 0.8, z: p.z, size: 1.05, col: [2, 0.9, 3.3], life: 0.3, k: 1.1 });
    g.fx.disc(DISC.SWIRL, p, 1.3, 0.4, new THREE.Color(2, 0.9, 3.2));
    g.fx.parts.burst(9, p.clone().setY(p.y + 0.8), 1.4, 2.2, {
      life: 0.7,
      drag: 2,
      s0: 0.3,
      s1: 0.1,
      shape: SHAPE.GLYPH,
      r: 1.8,
      g: 0.9,
      b: 3,
    });
    g.fx.parts.burst(16, p.clone().setY(p.y + 0.8), 4, 2.4, {
      life: 0.4,
      drag: 3,
      s0: 0.08,
      s1: 0.02,
      stretch: 0.25,
      r: 1.8,
      g: 0.9,
      b: 3,
    });
  };
  if (h.cls === 'archer') gust(g, h.pos, 1.7, new THREE.Color(...HUE.archer), 4);
  if (mage) {
    burst();
    g.fx.flash(h.pos.clone().setY(1), 4, 0.25, [1.6, 0.9, 3]);
  }
  const T = mage ? 0.17 : 0.25;
  yield* until(h, T, (t) => {
    if (h.mine) {
      const v = mage ? 25 : 14.5 * (1 - t * 1.6);
      h.vel.set(Math.sin(a.f) * v, 0, Math.cos(a.f) * v);
      h.inv = Math.max(h.inv, 0.12);
    }
    if (mage) h.model.size = Math.max(0.05, Math.abs(t / T - 0.5) * 2 - 0.4);
    if (waterDepth(h.pos.x, h.pos.z) > 0.02 && Math.random() < h.dt * 40) g.fx.splash(h.pos.x, h.pos.z, 1);
  });
  h.model.size = 1;
  if (mage) {
    burst();
    if (h.sheet?.t('spark')) {
      g.combat.boom(from, 1.6, 'arc', 0.5);
      g.combat.blast(h, from.x, from.z, 2, { mul: 0.8, el: 'arc', st: { shock: 4 }, kb: 5, power: true });
    }
  }
  if (h.mine && h.sheet.t('barrier')) h.shield = Math.max(h.shield, h.max * 0.1 * h.sheet.t('barrier'));
  if (h.mine) powerDash(g, h, from);
  if (h.sheet?.uniq.has('ember') || h.sheet?.t('firewalk'))
    for (const k of [0.15, 0.55, 0.95])
      g.combat.zone(h, 'fire', from.x + (h.pos.x - from.x) * k, from.z + (h.pos.z - from.z) * k, 0.95, 2.6, 0.5, {
        mul: h.sheet.uniq.has('ember') ? 0.6 : 0.28,
        el: 'fire',
        kb: 0,
        quiet: true,
        power: true,
        st: { burn: 2 },
      });
  if (h.mine) h.vel.multiplyScalar(0.4);
};

const whirl: Move = function* (h, g) {
  const big = !!h.sheet?.t('gale'),
    R = (big ? 2.95 : 2.4) * wide(h, 'whirl'),
    T = big ? 2.1 : 1.45;
  h.model.play('whirl');
  h.guard = 0.5;
  g.snd.play('heavy');
  let tick = 0;
  yield* until(h, T, (t) => {
    h.steer = 0.86;
    h.trail = true;
    tick -= h.dt;
    if (tick <= 0) {
      tick = 0.17;
      g.combat.arc(h, R, 4, h.face, pow(h, 'whirl', { kb: 0, cut: 'h', stop: 0.018, shake: 3, st: { pull: 3 } }));
      g.snd.play('swing', h.mine ? 0.9 : 0.4, 0.8 + t * 0.25);
      sweep(g, h, rnd(6.28), rnd(0.6, 1.1), {
        a0: -2.4,
        a1: 2.4,
        roll: rnd(-0.2, 0.2),
        r0: R * 0.4,
        r1: R + 0.4,
        dur: 0.24,
        col: paint(h, g, 0.95),
        follow: h.pos,
      });
      g.map.grass?.cut(h.pos.x, h.pos.z, 2.2, 0, 9, []);
      if (waterDepth(h.pos.x, h.pos.z) > 0.03) g.fx.splash(h.pos.x + rnd(-1, 1), h.pos.z + rnd(-1, 1), 1);
    }
    if (Math.random() < h.dt * 7) g.fx.disc(DISC.SWIRL, h.pos, R + 0.3, 0.45, paint(h, g, 0.45), { follow: h.pos });
    const inf = g.combat.infuse(h.pos).el,
      c: RGB = inf === 'fire' || h.buff.rune > 0 ? [3.2, 1.1, 0.2] : inf === 'ice' ? [0.8, 2.2, 3.4] : HUE.knight;
    for (let q = 0; q < 2; q++)
      if (Math.random() < h.dt * 60) {
        const b = rnd(6.28),
          r = rnd(1, R);
        g.fx.parts.add({
          x: h.pos.x + Math.sin(b) * r,
          y: h.pos.y + rnd(0.1, 0.9),
          z: h.pos.z + Math.cos(b) * r,
          vx: Math.cos(b) * 7,
          vz: -Math.sin(b) * 7,
          vy: rnd(0.8, 2.6),
          drag: 1.5,
          life: 0.55,
          s0: 0.09,
          s1: 0.03,
          stretch: 0.2,
          r: c[0],
          g: c[1],
          b: c[2],
        });
      }
  });
};
const slam: Move = function* (h, g, a) {
  const from = h.pos.clone(),
    to = new THREE.Vector3(a.tx, 0, a.tz),
    T = 0.52;
  h.face = a.f;
  h.solid = false;
  h.model.play('leap');
  g.snd.play('dash', 0.8);
  puff(g, h.pos, 12, 2.4);
  g.fx.disc(DISC.WAVE, to, 2.9, 0.5, new THREE.Color(1.6, 0.9, 0.3));
  if (h.mine) h.inv = Math.max(h.inv, T + 0.1);
  yield* until(h, T, (t) => {
    const u = clamp(t / T, 0, 1),
      e = u * u * (3 - 2 * u);
    h.trail = t > 0.36;
    if (h.mine) {
      h.vel.set(0, 0, 0);
      h.pos.x = from.x + (to.x - from.x) * e;
      h.pos.z = from.z + (to.z - from.z) * e;
    }
    h.model.lift = Math.sin(Math.pow(u, 0.8) * Math.PI) * 2.1;
  });
  h.model.lift = 0;
  h.solid = true;
  const p = fwd(h, 0.6);
  g.combat.boom(p, 3.5, 'phys', 1.3);
  g.fx.disc(DISC.CRACK, p, 3.4, 3.2, new THREE.Color(2.6, 1.2, 0.35));
  g.fx.chunks.burst(p, 20, 6, 10, 0.17);
  g.fx.disc(DISC.RAYS, p, 5.2, 0.55, new THREE.Color(3, 1.7, 0.5));
  g.fx.orbs.add({ kind: ORB.BLAST, x: p.x, y: p.y + 0.3, z: p.z, size: 1.9, col: [3.2, 1.5, 0.35], life: 0.5 });
  for (let i = 0; i < 5; i++) gouge(g, p, h.face + i * 1.257, rnd(3.2, 4.4), 1.9, new THREE.Color(3.2, 1.5, 0.35));
  g.snd.play('slam');
  g.combat.blast(
    h,
    p.x,
    p.z,
    3.5,
    pow(h, 'slam', { kb: 10, up: 5, po: 5, cut: 'v', stop: 0.12, shake: 14, st: { sunder: 6, stun: 0.8 } }),
    new Set(),
    0.45,
  );
  if (h.sheet?.t('crater'))
    g.combat.later(0.45, () => {
      g.combat.boom(p, 4.4, 'phys', 1);
      g.fx.chunks.burst(p, 16, 8, 8, 0.15);
      g.combat.blast(h, p.x, p.z, 4.4, pow(h, 'slam', { mul: pow(h, 'slam').mul * 0.5, kb: 9, up: 6, po: 4, stop: 0.06, shake: 9 }));
    });
  yield* until(h, 0.38, (t) => {
    slowDown(h, 10);
    h.trail = t < 0.1;
    if (t > 0.2) {
      h.open = h.loose = true;
    }
  });
};
const wave: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('wave', 1.15);
  if (h.mine) h.vel.set(0, 0, 0);
  g.snd.play('heavy', 1, 0.8);
  let f = false;
  yield* until(h, 0.54, (t) => {
    slowDown(h, 7);
    h.trail = t > 0.18 && t < 0.36;
    if (t > 0.23 && !f) {
      f = true;
      for (const o of h.sheet?.t('moons') ? [-0.6, -0.3, 0, 0.3, 0.6] : [-0.3, 0, 0.3])
        crescent(g, h, a.f + o, pow(h, 'wave', { kb: 6, cut: 'h', stop: 0.03, shake: 3 }));
      g.fx.flash(h.pos.clone().setY(1), 5, 0.3, [1, 3, 5]);
      if (h.mine) h.vel.set(-Math.sin(a.f) * 3, 0, -Math.cos(a.f) * 3);
    }
    if (t > 0.4) h.open = h.loose = true;
  });
};
const charge: Move = function* (h, g, a) {
  h.face = a.f;
  h.solid = false;
  h.guard = 0.25;
  h.model.play('charge', 1, true);
  g.snd.play('dash', 1, 0.7);
  const set = new Set<unknown>(),
    bow = {};
  puff(g, h.pos, 14, 2.6);
  coat(g, h, 0.5, HUE.knight, () => true, { size: 1.15, k: 1 });
  if (h.mine) h.inv = Math.max(h.inv, 0.25);
  yield* until(h, 0.46, () => {
    if (h.mine) h.vel.set(Math.sin(a.f) * 16.5, 0, Math.cos(a.f) * 16.5);
    g.combat.arc(h, 1.5, 1.4, a.f, pow(h, 'charge', { kb: 15, po: 4, cut: 'd', stop: 0.05, shake: 6, st: { stun: 1.1, sunder: 6 } }), set);
    const s = rnd(-0.5, 0.5),
      f = fwd(h, 0.35);
    g.fx.orbs.keep(bow, { kind: ORB.SHELL, x: f.x, y: h.pos.y + 0.1, z: f.z, size: 1.5, col: [3, 2, 0.8], k: 1.6 });
    if (Math.random() < h.dt * 30) puff(g, h.pos, 2, 1);
    if (Math.random() < h.dt * 22) h.ghosts.snap();
    g.fx.parts.add({
      x: h.pos.x + Math.cos(a.f) * s,
      y: h.pos.y + rnd(0.3, 1.3),
      z: h.pos.z - Math.sin(a.f) * s,
      vx: -Math.sin(a.f) * 5,
      vz: -Math.cos(a.f) * 5,
      life: 0.3,
      s0: 0.1,
      s1: 0.02,
      stretch: 0.3,
      r: 2.6,
      g: 2,
      b: 1.1,
    });
    g.map.grass?.cut(h.pos.x, h.pos.z, 1, 0, 9, []);
  });
  if (h.mine) h.vel.multiplyScalar(0.25);
  g.fx.disc(DISC.WAVE, fwd(h, 0.8), 2.2, 0.35, new THREE.Color(2.4, 1.8, 0.9));
  g.fx.disc(DISC.RAYS, fwd(h, 0.9), 2.4, 0.35, new THREE.Color(2.8, 1.9, 0.8));
};
const runeblade: Move = function* (h, g) {
  h.model.play('shout', 1.5);
  g.snd.play('fire', 1, 0.7);
  h.buff.rune = 8;
  coat(g, h, 8, [3.2, 1.1, 0.2], () => h.buff.rune > 0);
  h.runeN = 0;
  g.fx.disc(DISC.RUNE, h.pos, 1.7, 1, new THREE.Color(3, 1, 0.2), { follow: h.pos });
  g.fx.flash(h.pos.clone().setY(1.2), 6, 0.5, [3.4, 1.2, 0.25]);
  g.fx.orbs.add({ kind: ORB.SHELL, x: h.pos.x, y: h.pos.y, z: h.pos.z, size: 2.1, col: [3.4, 1.1, 0.2], life: 0.45, k: 1.2 });
  for (let i = 0; i < 22; i++) {
    // Flames stand in a ring and close around the blade
    const b = (i / 22) * 6.283,
      d = 1.25;
    g.fx.parts.add({
      x: h.pos.x + Math.cos(b) * d,
      y: h.pos.y + 0.15,
      z: h.pos.z + Math.sin(b) * d,
      vx: -Math.cos(b) * 1.6 - Math.sin(b) * 3,
      vz: -Math.sin(b) * 1.6 + Math.cos(b) * 3,
      vy: rnd(1.2, 2.6),
      life: rnd(0.5, 0.85),
      s0: 0.62,
      s1: 0.15,
      shape: SHAPE.FLAME,
      r: 3.2,
      g: 1.1,
      b: 0.2,
    });
  }
  g.fx.parts.burst(18, h.pos, 2, 7, { life: 0.8, grav: 5, s0: 0.08, s1: 0.02, stretch: 0.2, r: 3.2, g: 1.1, b: 0.2 });
  yield* until(h, 0.36, (t) => {
    h.steer = 0.5;
    if (t > 0.2) h.open = h.loose = true;
  });
};
const shout: Move = function* (h, g) {
  h.model.play('shout');
  yield* until(h, 0.18);
  const t0 = g.time;
  g.snd.play('horn', 1, 1.3);
  g.fx.disc(DISC.RING, h.pos, 8, 0.6, new THREE.Color(3, 1.9, 0.5));
  g.fx.disc(DISC.RUNE, h.pos, 2.4, 1.2, new THREE.Color(3, 2, 0.6), { follow: h.pos });
  g.fx.disc(DISC.RAYS, h.pos, 6, 0.55, new THREE.Color(2.6, 1.7, 0.5));
  for (let i = 0; i < 3; i++)
    g.combat.later(i * 0.09, () =>
      g.fx.orbs.add({
        kind: ORB.SHELL,
        x: h.pos.x,
        y: h.pos.y,
        z: h.pos.z,
        size: 3 + i * 0.9,
        col: [3, 1.9, 0.5],
        life: 0.45,
        k: 0.9 - i * 0.2,
      }),
    );
  coat(g, h, 8, HUE.knight, () => g.time - t0 < 0.5 || h.buff.shout > 0, { k: 0.55 });
  g.combat.shake(h.pos, 7);
  g.combat.blast(h, h.pos.x, h.pos.z, 4, pow(h, 'shout', { kb: 9 }));
  if (h.mine) g.emit({ t: 'shout', p: h.id, x: h.pos.x, z: h.pos.z });
  yield* until(h, 0.45, (t) => {
    h.steer = 0.3;
    if (t > 0.2) h.open = h.loose = true;
  });
};
const haul: Move = function* (h, g) {
  h.model.play('haul');
  yield* until(h, 0.16);
  g.snd.play('chain');
  const me = h.pos.clone().setY(h.pos.y + 1),
    R = 7.5,
    hit = pow(h, 'haul', { kb: 0, stop: 0.07, shake: 6, st: { pull: 15, stun: 0.7, sunder: 4 } });
  g.fx.disc(DISC.RING, h.pos, R, 0.3, new THREE.Color(1.4, 1.6, 2.2));
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785,
      e = new THREE.Vector3(me.x + Math.sin(a) * R, me.y - 0.4, me.z + Math.cos(a) * R);
    g.combat.bolt(me, e, [1.6, 1.7, 2.0]);
  }
  yield* until(h, 0.12);
  for (const e of g.enemies)
    if (!e.away && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < R + e.r)
      g.combat.bolt(me, new THREE.Vector3(e.pos.x, e.pos.y + 0.6, e.pos.z), [2.4, 2.2, 1.6]);
  g.combat.blast(h, h.pos.x, h.pos.z, R, hit);
  yield* until(h, 0.3, (t) => {
    if (t > 0.12) h.open = h.loose = true;
  });
};
const doom: Move = function* (h, g, a) {
  const p = new THREE.Vector3(a.tx, heightAt(a.tx, a.tz), a.tz),
    u = solidUniforms(),
    mat = solidMat(u);
  h.face = a.f;
  h.model.play('raise');
  h.guard = 0;
  if (h.mine) {
    h.inv = 1.4;
    h.vel.set(0, 0, 0);
    g.slowmo(0.5);
  }
  g.snd.play('ultcharge');
  g.cineZoom(1.12, 1.3);
  g.fx.disc(DISC.RUNE, p, 5.6, 1.35, new THREE.Color(1.7, 1.15, 0.38));
  u.uFlashCol.value.setRGB(2.0, 1.25, 0.35);
  u.uFlash.value = 0.42;
  const m = new THREE.Mesh(pieceGeo('sword', h.gear.sword, 'knight'), mat);
  m.layers.set(LAYER.REFLECT);
  m.scale.set(8.5, 6.5, 8.5);
  // Axes and hammers are built longer below the grip than swords, so measure how deep the head should go.
  m.geometry.computeBoundingBox();
  const rest = m.geometry.boundingBox!.max.y * 6.5 - 1.1;
  m.rotation.set(Math.PI, -0.78, 0);
  m.position.set(p.x, 26, p.z);
  g.fx.loose(m);
  yield* until(h, 0.62, () => {
    if (Math.random() < h.dt * 60) {
      const b = rnd(6.28),
        d = rnd(1, 5.4);
      g.fx.parts.add({
        x: p.x + Math.cos(b) * d,
        y: p.y,
        z: p.z + Math.sin(b) * d,
        vy: rnd(3, 9),
        life: 0.7,
        ...(Math.random() < 0.5 ? { s0: 0.42, s1: 0.15, shape: SHAPE.GLYPH } : { s0: 0.09, s1: 0.02, stretch: 0.2 }),
        r: 3,
        g: 2.3,
        b: 0.9,
      });
    }
  });
  yield* until(h, 0.16, (t) => {
    m.position.y = p.y + rest + (1 - Math.min(1, t / 0.16)) * 20;
  });
  m.position.y = p.y + rest;
  const glow = g.fx.beam(new THREE.Color(1.8, 1.2, 0.4));
  glow.position.copy(p);
  let gt = 0;
  g.jobs.push((dt) => {
    gt += dt;
    glow.scale.set(5 * Math.max(0, 1 - (gt / 0.7) ** 2), 15, 1);
    glow.material.uniforms.uK.value = Math.max(0, 1 - gt / 0.7);
    if (gt < 0.7) return true;
    g.fx.drop({ m: glow });
    return false;
  });
  g.combat.boom(p, 6, 'phys', 2);
  g.fx.disc(DISC.CRACK, p, 5.5, 4, new THREE.Color(3, 2, 0.6));
  for (let i = 0; i < 8; i++) gouge(g, p, i * 0.785 + 0.3, rnd(5, 7.5), 3, new THREE.Color(3.2, 1.9, 0.5));
  g.fx.disc(DISC.RAYS, p, 9, 0.8, new THREE.Color(3.2, 2.2, 0.8));
  g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 5.4, col: [3.2, 2.1, 0.7], life: 0.6, k: 1.2 });
  g.fx.chunks.burst(p, 40, 9, 13, 0.2);
  g.fx.flash(p.clone().setY(2), 13, 0.6, [4.5, 3.2, 1.2]);
  if (h.mine) g.pipe.flash = 0.35;
  g.snd.play('doom');
  g.fx.parts.burst(60, p, 9, 11, { life: 1.2, grav: 7, drag: 1, s0: 0.14, s1: 0.03, stretch: 0.14, r: 3.2, g: 2.4, b: 0.9 });
  const set = new Set<unknown>();
  g.combat.blast(
    h,
    p.x,
    p.z,
    5.8,
    pow(h, 'doom', { kb: 14, up: 9, po: 9, cut: 'v', stop: 0.16, shake: 20, st: { sunder: 6, stun: 1.6 }, ult: 0 }),
    set,
    0.3,
  );
  g.combat.blast(h, p.x, p.z, 26, pow(h, 'doom', { mul: 1.2, kb: 5, ult: 0 }), set);
  yield* until(h, 0.3, (t) => {
    if (t > 0.15) h.open = h.loose = true;
  });
  g.combat.later(0.5, () => {
    m.removeFromParent();
    m.geometry.dispose();
    mat.dispose();
  });
};

export const cast = (h: Hero, clip: ClipName, f: number, sp = 1) => {
  h.face = f;
  h.model.play(clip, sp);
};
export const tail = (h: Hero, T: number, steer = 0.4) =>
  until(h, T, (t) => {
    h.steer = steer;
    if (t > T * 0.45) h.open = h.loose = true;
  });
const fireball: Move = function* (h, g, a) {
  cast(h, 'cast', a.f, 1.2);
  yield* until(h, 0.2, () => {
    h.steer = 0.3;
  });
  g.snd.play('fire');
  const r = 2.6 * (h.sheet?.blast ?? 1);
  g.fx.flash(h.model.tip.clone(), 5, 0.25, [3.4, 1.2, 0.25]);
  g.fx.orbs.add({ kind: ORB.BLAST, x: h.model.tip.x, y: h.model.tip.y, z: h.model.tip.z, size: 0.7, col: [3.4, 1.2, 0.2], life: 0.35 });
  if (h.mine) h.vel.set(-Math.sin(a.f) * 3.4, 0, -Math.cos(a.f) * 3.4);
  for (const o of h.sheet?.t('twinball') ? [0, -0.34, 0.34] : [0])
    g.combat.shot(h, {
      x: h.pos.x + Math.sin(a.f) * 0.6,
      y: h.pos.y + 1.2,
      z: h.pos.z + Math.cos(a.f) * 0.6,
      a: a.f + o,
      sp: 13,
      r: 0.42,
      life: 0.95,
      home: 1.4,
      size: o ? 1.5 : 2.4,
      look: 'fire',
      blast: o ? r * 0.7 : r,
      hit: pow(h, 'fireball', {
        mul: pow(h, 'fireball').mul * (o ? 0.45 : 1),
        kb: 9,
        po: o ? 1 : 3,
        stop: 0.05,
        shake: 6,
        st: { burn: 4 },
      }),
    });
  yield* tail(h, 0.28);
};
const nova: Move = function* (h, g) {
  cast(h, 'raise', h.face, 1.7);
  yield* until(h, 0.18);
  const k = wide(h, 'nova');
  const go = () => {
    const p = h.pos;
    g.snd.play('ice', 1, 0.8);
    g.snd.play('frostnova');
    g.fx.chunks.ring(p, 3.9 * k, 20, 1.15);
    g.fx.chunks.ring(p, 2.1, 9, 0.7);
    g.fx.disc(DISC.ICE, p, 4.3 * k, 1.8, new THREE.Color(0.8, 2.0, 3.2));
    g.fx.disc(DISC.RING, p, 4.6 * k, 0.35, new THREE.Color(1.4, 3, 4));
    g.fx.flash(p.clone().setY(1), 9, 0.5, [0.9, 2.2, 3.8]);
    g.fx.disc(DISC.RAYS, p, 5.4 * k, 0.5, new THREE.Color(1, 2.4, 3.6));
    g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 4 * k, col: [0.9, 2.3, 3.4], life: 0.5, k: 1.3 });
    g.combat.shake(p, 6);
    g.shock(p, 0.6);
    for (let i = 0; i < 46; i++) {
      const a = rnd(6.28),
        v = rnd(4, 12);
      g.fx.parts.add({
        x: p.x,
        y: p.y + rnd(0.1, 0.8),
        z: p.z,
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: rnd(0, 3),
        drag: 3,
        grav: 5,
        life: rnd(0.4, 0.9),
        s0: i % 3 ? rnd(0.2, 0.42) : 0.26,
        s1: 0.05,
        stretch: i % 3 ? 0.05 : 0,
        spin: i % 3 ? 0 : 3,
        shape: i % 3 ? SHAPE.SHARD : SHAPE.SNOW,
        r: 1.2,
        g: 2.6,
        b: 3.6,
      });
    }
    g.combat.blast(h, p.x, p.z, 4.4 * k, pow(h, 'nova', { kb: 4, stop: 0.06, st: { chill: 1.3 } }));
  };
  go();
  if (h.sheet?.t('echo')) g.combat.later(0.6, go);
  yield* tail(h, 0.34);
};
const arc: Move = function* (h, g, a) {
  cast(h, 'cast', a.f, 1.35);
  yield* until(h, 0.17, () => {
    h.steer = 0.4;
  });
  g.fx.flash(h.model.tip.clone(), 5, 0.25, [1.4, 1.6, 4.4]);
  const t = new THREE.Vector3(h.model.tip.x, h.model.tip.y, h.model.tip.z),
    hit = pow(h, 'arc', { kb: 3, stop: 0.03, shake: 3, st: { shock: 5, stun: 0.25 } }),
    near = g.enemies
      .filter((e) => !e.away && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < 9 + e.r)
      .sort((p, q) => Math.hypot(p.pos.x - a.tx, p.pos.z - a.tz) - Math.hypot(q.pos.x - a.tx, q.pos.z - a.tz))[0];
  if (near) {
    const b = new THREE.Vector3(near.pos.x, near.pos.y + 0.7, near.pos.z);
    g.combat.bolt(t, b);
    const L = Math.hypot(b.x - h.pos.x, b.z - h.pos.z) || 1;
    g.combat.deal(h, near, hit, (b.x - h.pos.x) / L, (b.z - h.pos.z) / L);
    g.combat.chain(h, near, 4 + Math.floor(((h.sheet?.rank('arc') ?? 1) - 1) / 2) + (h.sheet?.t('fork') ?? 0) * 2, hit, 5.5);
  } else g.combat.bolt(t, fwd(h, 5).setY(h.pos.y + 0.6));
  g.snd.play('zap', 1, 0.8);
  yield* tail(h, 0.26, 0.6);
};
/** A stone from the sky, used by both the meteor and its little sisters. */
export const fall = (
  g: Game,
  h: Hero,
  x: number,
  z: number,
  T: number,
  size: number,
  el: 'fire' | 'ice' | 'arc',
  land: (p: THREE.Vector3) => void,
) => {
  const c = EL[el].c,
    p = new THREE.Vector3(x, heightAt(x, z), z),
    from = new THREE.Vector3(x - 7, 15, z - 5),
    way = p.clone().sub(from).normalize();
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    const u = Math.min(1, t / T),
      q = from.clone().lerp(p, u * u);
    g.fx.orbs.keep(from, {
      kind: el === 'fire' ? ORB.METEOR : el === 'ice' ? ORB.ICE : ORB.PLASMA,
      x: q.x,
      y: q.y,
      z: q.z,
      size: (el === 'ice' ? 1.1 : 0.72) * size,
      col: c,
      dir: way,
    });
    for (let i = 0; i < 3; i++)
      if (Math.random() < dt * 60)
        g.fx.parts.add({
          x: q.x + rnd(-0.35, 0.35) * size,
          y: q.y + rnd(-0.35, 0.35) * size,
          z: q.z + rnd(-0.35, 0.35) * size,
          vx: -way.x * 2 + rnd(-1, 1),
          vy: -way.y * 2 + rnd(-1, 1),
          vz: -way.z * 2 + rnd(-1, 1),
          life: rnd(0.3, 0.8),
          ...(i === 2 && el === 'fire'
            ? { s0: 0.5 * size, s1: 1.1 * size, shape: SHAPE.PUFF, add: 0, r: 0.08, g: 0.07, b: 0.07, a: 0.5 }
            : i || el !== 'fire'
              ? { s0: 0.1, s1: 0.02, stretch: 0.2, r: c[0], g: c[1], b: c[2] }
              : { s0: 0.8 * size, s1: 0.1, shape: SHAPE.FLAME, r: c[0], g: c[1], b: c[2] }),
        });
    g.fx.light(q, 6 * size, new THREE.Vector3(...c), 40);
    if (u >= 1) {
      land(p);
      return false;
    }
    return true;
  });
  void h;
};
const meteor: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.3);
  g.snd.play('ultcharge', 0.5, 1.6);
  const R = 3.2 * (h.sheet?.blast ?? 1) * wide(h, 'meteor'),
    S = seeded(a.r),
    one = (x: number, z: number, k: number, T: number) => {
      g.fx.disc(DISC.RUNE, new THREE.Vector3(x, 0, z), R * k, T, new THREE.Color(3, 1, 0.2));
      fall(g, h, x, z, T, k, 'fire', (p) => {
        g.combat.boom(p, R * k, 'fire', 1.5);
        g.combat.blast(
          h,
          p.x,
          p.z,
          R * k,
          pow(h, 'meteor', {
            mul: pow(h, 'meteor').mul * (k < 1 ? 0.4 : 1),
            kb: 11,
            up: k < 1 ? 0 : 7,
            po: 5,
            stop: 0.1,
            shake: 13,
            st: { burn: 5, stun: 0.6 },
          }),
          new Set(),
          0.3,
        );
        if (k === 1)
          g.combat.zone(h, 'fire', p.x, p.z, 2.7, 5, 0.5, { mul: 0.22, el: 'fire', kb: 0, quiet: true, power: true, st: { burn: 2 } });
      });
    };
  one(a.tx, a.tz, 1, 0.95);
  if (h.sheet?.t('rain'))
    for (let i = 0; i < 2; i++) {
      const b = S() * 6.28;
      one(a.tx + Math.cos(b) * 3.4, a.tz + Math.sin(b) * 3.4, 0.6, 1.2 + i * 0.22);
    }
  yield* tail(h, 0.5, 0.25);
};
const blizzard: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.3);
  yield* until(h, 0.2);
  g.snd.play('ice', 0.9, 0.5);
  const wide = !!h.sheet?.t('glacier'),
    R = wide ? 5.2 : 3.9,
    T = wide ? 7.5 : 5.2;
  g.combat.zone(h, 'ice', a.tx, a.tz, R, T, 0.5, pow(h, 'blizzard', { kb: 0, quiet: true, st: { chill: 0.24 } }));
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    for (let i = 0; i < 3; i++)
      if (Math.random() < dt * 34) {
        const b = rnd(6.28),
          d = Math.sqrt(Math.random()) * R,
          x = a.tx + Math.cos(b) * d,
          z = a.tz + Math.sin(b) * d;
        g.fx.parts.add({
          x: x - 1.2,
          y: 6.5,
          z,
          vx: 2.4,
          vy: -13,
          life: 0.5,
          s0: i ? 0.1 : 0.34,
          s1: i ? 0.06 : 0.3,
          stretch: i ? 0.3 : 0.1,
          shape: i ? SHAPE.PIXEL : SHAPE.SHARD,
          r: 0.8,
          g: 1.8,
          b: 2.7,
        });
        if (i === 1 && Math.random() < 0.35)
          g.fx.parts.add({
            x,
            y: heightAt(x, z) + rnd(0.2, 1),
            z,
            vx: 2.5,
            vz: 1,
            life: 1.1,
            s0: 1,
            s1: 2,
            shape: SHAPE.PUFF,
            add: 0.3,
            r: 0.16,
            g: 0.24,
            b: 0.32,
            a: 0.35,
          });
        if (i === 0)
          g.fx.parts.add({ x, y: heightAt(x, z) + 0.1, z, vy: 1, life: 0.35, s0: 0.4, s1: 0.1, shape: SHAPE.SNOW, r: 1.1, g: 2.1, b: 2.8 });
      }
    if (Math.random() < dt * 5) {
      const b = rnd(6.28),
        d = Math.sqrt(Math.random()) * R;
      g.fx.chunks.spike(a.tx + Math.cos(b) * d, a.tz + Math.sin(b) * d, rnd(0.4, 0.8), rnd(0.35), b, 0, 0.7);
    }
    return t < T - 0.2;
  });
  yield* tail(h, 0.34);
};
const beam: Move = function* (h, g, a) {
  cast(h, 'channel', a.f);
  h.model.hold = true;
  g.snd.play('beam');
  const L = 9.5;
  let tick = 0;
  h.beam = g.fx.laser(new THREE.Color(2.4, 0.8, 3.4), 0.42);
  yield* until(h, 2.3, (t) => {
    h.steer = 0.45;
    const la = h.beam!;
    la.a.copy(h.model.tip);
    const e = fwd(h, L);
    la.b.set(e.x, heightAt(e.x, e.z) + 0.8, e.z);
    const k0 = Math.min(1, t * 8, (2.3 - t) * 6);
    la.m.material.uniforms.uK.value = k0;
    g.fx.orbs.keep(la.a, {
      kind: ORB.MAGIC,
      x: la.a.x,
      y: la.a.y,
      z: la.a.z,
      size: 0.36 + 0.04 * Math.sin(t * 40),
      col: [2.4, 0.8, 3.4],
      k: k0,
    });
    g.fx.orbs.keep(la.b, { kind: ORB.PLASMA, x: la.b.x, y: la.b.y, z: la.b.z, size: 0.75, col: [2.4, 0.8, 3.4], k: k0 });
    if (Math.random() < h.dt * 9) g.fx.disc(DISC.WAVE, fwd(h, rnd(2, L)), 0.9, 0.35, new THREE.Color(1.6, 0.6, 2.4));
    tick -= h.dt;
    if (tick <= 0) {
      tick = 0.13;
      g.combat.line(h, h.pos.x, h.pos.z, h.face, L, 0.5, pow(h, 'beam', { kb: 1.4, stop: 0.012, shake: 2, st: { slow: 0.3 } }));
      if (h.mine) g.snd.play('beam', 0.4);
    }
    const k = rnd(1);
    g.fx.parts.add({
      x: h.pos.x + (e.x - h.pos.x) * k,
      y: la.a.y + (la.b.y - la.a.y) * k,
      z: h.pos.z + (e.z - h.pos.z) * k,
      vx: rnd(-1.5, 1.5),
      vy: rnd(-0.5, 1.5),
      vz: rnd(-1.5, 1.5),
      life: 0.5,
      s0: k > 0.6 ? 0.28 : 0.1,
      s1: 0.03,
      shape: k > 0.6 ? SHAPE.GLYPH : SHAPE.PIXEL,
      r: 2.5,
      g: 1,
      b: 3.4,
    });
    g.fx.light(la.a.clone(), 5, new THREE.Vector3(2.2, 0.9, 3.2), 30);
    if (t > 0.5) h.open = true;
  });
};
const bubble: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.5);
  yield* until(h, 0.18);
  g.snd.play('bubble');
  g.fx.flash(new THREE.Vector3(a.tx, 1, a.tz), 8, 0.5, [2, 1.3, 4]);
  g.combat.zone(h, 'bubble', a.tx, a.tz, 3.8, 6, 0.4, pow(h, 'bubble', { kb: 0, quiet: true, st: { slow: 0.7 } }));
  yield* tail(h, 0.3);
};
const starfall: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('raise', 0.75);
  h.guard = 0;
  if (h.mine) {
    h.inv = 1.2;
    h.vel.set(0, 0, 0);
    g.slowmo(0.4);
  }
  g.snd.play('ultcharge');
  g.cineZoom(1.12, 1.2);
  g.fx.disc(DISC.RUNE, h.pos, 3, 1.2, new THREE.Color(2.4, 1, 3.4), { follow: h.pos });
  yield* until(h, 0.55);
  g.fx.orbs.add({ kind: ORB.SHELL, x: h.pos.x, y: h.pos.y, z: h.pos.z, size: 3.4, col: [2.4, 1, 3.4], life: 0.6, k: 1.2 });
  if (h.mine) g.pipe.flash = 0.2;
  const S = seeded(a.r),
    n = 16,
    els = ['fire', 'ice', 'arc'] as const;
  for (let i = 0; i < n; i++)
    g.combat.later(i * 0.16, () => {
      const live = g.enemies.filter((e) => !e.away),
        e = live[Math.floor(S() * live.length)],
        b = S() * 6.28,
        d = S() * (e ? 0.9 : 6),
        x = (e?.pos.x ?? a.tx) + Math.cos(b) * d,
        z = (e?.pos.z ?? a.tz) + Math.sin(b) * d,
        el = els[i % 3],
        R = 2.3 * (h.sheet?.blast ?? 1);
      fall(g, h, x, z, 0.42, 0.62, el, (p) => {
        g.combat.boom(p, R, el, 0.8);
        g.combat.blast(
          h,
          p.x,
          p.z,
          R,
          pow(h, 'starfall', {
            el,
            kb: 5,
            stop: 0.03,
            shake: 5,
            ult: 0,
            st: el === 'fire' ? { burn: 4 } : el === 'ice' ? { chill: 0.7 } : { shock: 4 },
          }),
        );
      });
    });
  yield* tail(h, 0.4, 0.5);
};

// ------------------------------------------------------------------ newer abilities
/** A ghost of the weapon in hand flies out and comes back. */
const spirit: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('hurl', 1.2);
  yield* until(h, 0.2);
  const u = solidUniforms(),
    mat = solidMat(u),
    m = new THREE.Mesh(pieceGeo('sword', h.gear.sword, h.cls), mat),
    set = new Set<unknown>(),
    dir = new THREE.Vector3(Math.sin(a.f), 0, Math.cos(a.f)),
    p = h.pos.clone(),
    R = 1.35,
    c = h.ribbon.col;
  u.uFlashCol.value.setRGB(0.5 + c.r * 0.6, 0.5 + c.g * 0.6, 0.6 + c.b * 0.6);
  u.uFlash.value = 0.5;
  m.scale.setScalar(1.5);
  m.rotation.order = 'YXZ';
  g.fx.loose(m);
  g.snd.play('whirl', 1, 1.2);
  let t = 0,
    back = false,
    snd = 0;
  g.jobs.push((dt) => {
    t += dt;
    if (!back && t > 0.42) {
      back = true;
      set.clear();
    }
    if (back) dir.set(h.pos.x - p.x, 0, h.pos.z - p.z);
    const L = dir.length() || 1;
    p.addScaledVector(dir, (Math.min(back ? 4 + (t - 0.42) * 34 : 19 * (1 - t * 1.4), 22) * dt) / L);
    p.y = heightAt(p.x, p.z) + 0.85;
    m.position.copy(p);
    m.rotation.set(Math.PI / 2, 0, t * 24);
    g.fx.slashes.add(p, t * 24, 0, { a0: -1.4, a1: 1.4, r0: 0.4, r1: R + 0.2, dur: 0.15, col: c.clone().multiplyScalar(0.5) });
    if ((snd -= dt) < 0) {
      snd = 0.13;
      g.snd.play('swing', 0.35, 1.4);
    }
    g.combat.blast(h, p.x, p.z, R, pow(h, 'spirit', { kb: back ? -5 : 5, cut: 'h', po: 1.6, stop: 0.03, shake: 4 }), set);
    if ((back && L < 1) || t > 1.7) {
      m.removeFromParent();
      m.geometry.dispose();
      mat.dispose();
      return false;
    }
    return true;
  });
  yield* tail(h, 0.3);
};
/** The blade goes into the ground and lightning walks away from it. */
const thunder: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('chop', 1.1);
  if (h.mine) h.vel.set(0, 0, 0);
  yield* until(h, 0.24);
  thump(g, h, 1.4, 1.2);
  const o = h.pos.clone();
  for (let i = 0; i < 6; i++)
    g.combat.later(i * 0.085, () => {
      const d = 1.8 + i * 1.45,
        p = new THREE.Vector3(o.x + Math.sin(a.f) * d, 0, o.z + Math.cos(a.f) * d);
      g.combat.strike(h, p, 1.35, pow(h, 'thunder', { kb: 5, up: 4, po: 2, stop: 0.04, shake: 5, st: { shock: 5, stun: 0.3 } }));
    });
  yield* tail(h, 0.34);
};
/** A volley of ice that finds its own way. */
const volley: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.6);
  yield* until(h, 0.14);
  for (let i = 0; i < 9; i++)
    g.combat.later(i * 0.045, () => {
      const o = (i % 2 ? 1 : -1) * (0.15 + i * 0.09);
      g.snd.play('ice', 0.25, 1.5 + i * 0.06);
      g.combat.shot(h, {
        x: h.pos.x + Math.cos(h.face) * o * 0.8,
        y: h.pos.y + 1.7,
        z: h.pos.z - Math.sin(h.face) * o * 0.8,
        a: h.face + o,
        sp: 15,
        r: 0.3,
        life: 1.1,
        home: 6.5,
        size: 1.3,
        look: 'shard',
        hit: pow(h, 'volley', { kb: 3, po: 0.8, cut: 'd', stop: 0.018, shake: 2, st: { chill: 0.22 } }),
      });
    });
  yield* tail(h, 0.42, 0.5);
};
/** Everything falls towards one point, and then away from it. */
const hole: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.4);
  yield* until(h, 0.2);
  const p = new THREE.Vector3(a.tx, heightAt(a.tx, a.tz), a.tz),
    R = 4.2,
    T = 2.2;
  g.snd.play('bubble', 1, 0.5);
  g.snd.play('rumble', 0.8);
  g.fx.disc(DISC.SWIRL, p, R, T, new THREE.Color(1.9, 0.6, 3));
  g.combat.later(T, () => g.fx.disc(DISC.SCORCH, p, R * 0.7, 1.6, new THREE.Color(1.6, 0.5, 2.8)));
  let t = 0,
    tick = 0;
  g.jobs.push((dt) => {
    t += dt;
    const k = Math.min(1, t * 5) * (1 + 0.08 * Math.sin(t * 30));
    for (let i = 0; i < 4; i++) {
      const b = rnd(6.28),
        d = rnd(0.5, 1) * R;
      g.fx.parts.add({
        x: p.x + Math.cos(b) * d,
        y: p.y + rnd(0.1, 1.6),
        z: p.z + Math.sin(b) * d,
        vx: -Math.cos(b) * d * 2.2 - Math.sin(b) * 4,
        vz: -Math.sin(b) * d * 2.2 + Math.cos(b) * 4,
        life: 0.4,
        s0: 0.1,
        s1: 0.03,
        stretch: 0.2,
        r: 2,
        g: 0.7,
        b: 3.2,
      });
    }
    g.fx.orbs.keep(p, {
      kind: ORB.VOID,
      x: p.x,
      y: p.y + 1.1,
      z: p.z,
      size: 0.95 * k * (t > T - 0.25 ? Math.max(0.2, (T - t) * 4) : 1),
      col: [2.2, 0.75, 3.4],
    });
    g.fx.light(new THREE.Vector3(p.x, p.y + 1, p.z), 6, new THREE.Vector3(1.6, 0.6, 3), 40);
    if ((tick -= dt) <= 0) {
      tick = 0.2;
      g.combat.blast(h, p.x, p.z, R, pow(h, 'hole', { kb: -5, po: 0.5, stop: 0, shake: 1.5, quiet: true, st: { slow: 0.4 } }));
    }
    if (t < T) return true;
    g.combat.boom(p, 3.4, 'arcane', 1.5);
    g.shock(p, 0.9);
    g.combat.blast(h, p.x, p.z, 3.6, pow(h, 'hole', { mul: pow(h, 'hole').mul * 12, kb: 14, up: 7, po: 5, stop: 0.1, shake: 12 }));
    return false;
  });
  yield* tail(h, 0.34);
};

export const MOVES: Record<string, Move> = {
  wind,
  smash,
  upper,
  crush,
  mill,
  dashcut,
  ray,
  pillar,
  orb,
  scatter,
  spirit,
  thunder,
  volley,
  hole,
  ...Object.fromEntries(Object.keys(ATK).map((k) => [k, swing(k)])),
  bolt1: bolt('bolt1'),
  bolt2: bolt('bolt2'),
  shove,
  dash,
  whirl,
  slam,
  wave,
  charge,
  runeblade,
  shout,
  haul,
  doom,
  fireball,
  nova,
  arc,
  meteor,
  blizzard,
  beam,
  bubble,
  starfall,
};
/** How each ability picks its spot: aimed at a point, or just a direction. */
export const RANGE: Record<string, number> = { slam: 6.2, meteor: 8.5, blizzard: 8, bubble: 7.5, doom: 7, starfall: 8, arc: 9, hole: 8 };
