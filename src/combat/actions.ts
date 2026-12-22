import * as THREE from 'three';
import { clamp, rnd, seeded } from '../engine/util';
import { CLIPS, type ClipName } from '../entities/anim';
import { pieceGeo } from '../entities/gear';
import { solidMat, solidUniforms } from '../engine/materials';
import { LAYER } from '../engine/globals';
import { DISC, SHAPE } from '../fx/fx';
import type { Hero, Move, Script } from '../game/hero';
import type { Game } from '../game/game';
import { ABILITIES } from '../game/data';
import { rankMul } from '../game/stats';
import { heightAt, waterDepth } from '../world/terrain';
import { EL, type Hit, type RGB } from './combat';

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
  },
};
const fwd = (h: Hero, d: number) => new THREE.Vector3(h.pos.x + Math.sin(h.face) * d, h.pos.y, h.pos.z + Math.cos(h.face) * d);
const slowDown = (h: Hero, k: number) => {
  if (h.mine) h.vel.multiplyScalar(Math.exp(-k * h.dt));
};
function* until(h: Hero, T: number, f?: (t: number) => void): Script {
  let t = 0;
  while (t < T) {
    t += h.dt;
    f?.(t);
    yield;
  }
}
const pow = (h: Hero, id: string, extra: Partial<Hit> = {}): Hit => {
  const A = ABILITIES[id];
  return { mul: A.mul * rankMul(h.sheet ? h.sheet.rank(id) : 1), el: A.el, power: true, ...extra };
};
export const puff = (g: Game, p: THREE.Vector3, n: number, s: number) => {
  if (waterDepth(p.x, p.z) > 0.02) g.fx.splash(p.x, p.z, 1);
  else
    g.fx.parts.burst(n, p.clone().setY(p.y + 0.1), s, 0.9, {
      shape: SHAPE.PUFF,
      add: 0,
      life: 0.5,
      drag: 4,
      s0: 0.25,
      s1: 0.75,
      r: 0.26,
      g: 0.22,
      b: 0.17,
      a: 0.6,
    });
};

const swing = (name: string): Move =>
  function* (h, g, a) {
    const A = ATK[name],
      C = CLIPS[A.clip].dur,
      set = new Set<unknown>();
    h.face = a.f;
    h.model.play(A.clip, a.sp);
    g.snd.play(A.snd, h.mine ? 1 : 0.5, A.pitch);
    let L = A.lunge;
    if (g.enemies.some((e) => !e.away && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < e.r + 0.95)) L *= 0.2;
    if (h.mine) h.vel.set(Math.sin(a.f) * L, 0, Math.cos(a.f) * L);
    let fired = false,
      thud = false;
    for (let t = 0; t < C;) {
      t += h.dt * a.sp;
      slowDown(h, 8);
      h.trail = t > A.hit[0] - 0.035 && t < A.hit[1] + 0.06;
      h.steer = t > A.next ? 0.35 : 0.1;
      if (t >= A.hit[0] && !fired) {
        fired = true;
        const out: THREE.Vector3[] = [];
        g.map.grass?.cut(h.pos.x, h.pos.z, A.reach, h.face, A.half, out);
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
        if (name === 'spin' && h.sheet?.uniq.has('moon')) crescent(g, h, h.face, { mul: 1.6, el: 'arcane', kb: 6, cut: 'h' });
      }
      if (t >= A.hit[0] && t <= A.hit[1]) {
        const last = a.n === 3;
        g.combat.arc(
          h,
          A.reach * (last ? 1.08 : 1),
          A.half,
          h.face,
          {
            mul: A.mul,
            el: 'phys',
            kb: A.kb,
            cut: A.cut,
            basic: true,
            stop: A.stop,
            shake: A.shake,
            st: { ...(last && h.sheet?.t('cleave') ? { sunder: 5 } : {}), ...(name === 'chop' || last ? { stun: 0.35 } : {}) },
          },
          set,
        );
        if (name === 'chop' && t > 0.24 && !thud) {
          thud = true;
          const f = fwd(h, 1.7);
          g.combat.shake(f, 4);
          g.fx.disc(DISC.CRACK, f, 1.1, 1.4, new THREE.Color(1.8, 1.1, 0.5));
          puff(g, f, 9, 2);
          g.snd.play('land', 0.7, 0.6);
        }
      }
      if (t > A.next) h.open = true;
      if (t > A.next + 0.05) h.loose = true;
      yield;
    }
  };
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
          pierce: u?.has('tongue') ? 2 : 0,
          hit: { mul: 0.92, el: 'arcane', kb: 3, basic: true, stop: 0.02, shake: 1.2 },
          onHit: (e, s) => {
            if (e && u?.has('tongue')) {
              s.home = 14;
              s.life = s.t + 0.5;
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
        { mul: 1.5, el: 'phys', kb: 12, cut: 'd', basic: true, stop: 0.07, shake: 4, st: { stun: 0.3 } },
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
  const burst = () =>
    g.fx.parts.burst(22, h.pos.clone().setY(h.pos.y + 0.8), 2.4, 2.4, { life: 0.5, drag: 3, s0: 0.12, s1: 0.03, r: 1.8, g: 0.9, b: 3 });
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
  if (h.sheet?.uniq.has('ember'))
    for (const k of [0.15, 0.55, 0.95])
      g.combat.zone(h, 'fire', from.x + (h.pos.x - from.x) * k, from.z + (h.pos.z - from.z) * k, 0.95, 2.6, 0.5, {
        mul: 0.28,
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
    R = big ? 2.95 : 2.4,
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
      g.map.grass?.cut(h.pos.x, h.pos.z, 2.2, 0, 9, []);
      if (waterDepth(h.pos.x, h.pos.z) > 0.03) g.fx.splash(h.pos.x + rnd(-1, 1), h.pos.z + rnd(-1, 1), 1);
    }
    const inf = g.combat.infuse(h.pos).el,
      c: RGB = inf === 'fire' || h.buff.rune > 0 ? [3.2, 1.1, 0.2] : inf === 'ice' ? [0.8, 2.2, 3.4] : [1.8, 1.5, 0.9];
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
          s0: 0.12,
          s1: 0.06,
          spin: 9,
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
  g.fx.parts.burst(26, p, 5, 9, { add: 0, grav: 18, life: 1.1, s0: 0.13, s1: 0.09, r: 0.16, g: 0.14, b: 0.11, ground: true, spin: 9 });
  g.combat.blast(
    h,
    p.x,
    p.z,
    3.5,
    pow(h, 'slam', { kb: 10, cut: 'v', stop: 0.12, shake: 14, st: { sunder: 6, stun: 0.8 } }),
    new Set(),
    0.45,
  );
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
      for (const o of [-0.3, 0, 0.3]) crescent(g, h, a.f + o, pow(h, 'wave', { kb: 6, cut: 'h', stop: 0.03, shake: 3 }));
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
  const set = new Set<unknown>();
  puff(g, h.pos, 14, 2.6);
  if (h.mine) h.inv = Math.max(h.inv, 0.25);
  yield* until(h, 0.46, () => {
    if (h.mine) h.vel.set(Math.sin(a.f) * 16.5, 0, Math.cos(a.f) * 16.5);
    g.combat.arc(h, 1.5, 1.4, a.f, pow(h, 'charge', { kb: 11, cut: 'd', stop: 0.05, shake: 6, st: { stun: 1.1, sunder: 6 } }), set);
    const s = rnd(-0.5, 0.5);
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
};
const runeblade: Move = function* (h, g) {
  h.model.play('shout', 1.5);
  g.snd.play('fire', 1, 0.7);
  h.buff.rune = 8;
  h.runeN = 0;
  g.fx.disc(DISC.RUNE, h.pos, 1.7, 1, new THREE.Color(3, 1, 0.2), { follow: h.pos });
  g.fx.flash(h.pos.clone().setY(1.2), 6, 0.5, [4, 1.5, 0.3]);
  g.fx.parts.burst(30, h.pos, 1.6, 6, { life: 0.8, s0: 0.3, s1: 0.03, shape: SHAPE.FLAME, r: 3.2, g: 1.1, b: 0.2 });
  yield* until(h, 0.36, (t) => {
    h.steer = 0.5;
    if (t > 0.2) h.open = h.loose = true;
  });
};
const shout: Move = function* (h, g) {
  h.model.play('shout');
  yield* until(h, 0.18);
  g.snd.play('horn', 1, 1.3);
  g.fx.disc(DISC.RING, h.pos, 8, 0.6, new THREE.Color(3, 1.9, 0.5));
  g.fx.disc(DISC.RUNE, h.pos, 2.4, 1.2, new THREE.Color(3, 2, 0.6), { follow: h.pos });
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
  m.scale.set(11, 6.5, 11);
  m.rotation.set(Math.PI, 0.78, 0);
  m.position.set(p.x, 26, p.z);
  g.scene.add(m);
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
        s0: 0.12,
        s1: 0.03,
        r: 3,
        g: 2.3,
        b: 0.9,
      });
    }
  });
  yield* until(h, 0.16, (t) => {
    m.position.y = p.y + 4.4 + (1 - Math.min(1, t / 0.16)) * 20;
  });
  m.position.y = p.y + 4.4;
  const glow = g.fx.beam(new THREE.Color(1.8, 1.2, 0.4));
  glow.position.copy(p);
  let gt = 0;
  g.jobs.push((dt) => {
    gt += dt;
    glow.scale.set(3.4 * Math.max(0, 1 - gt / 0.7), 14, 1);
    glow.material.uniforms.uK.value = Math.max(0, 1 - gt / 0.7);
    if (gt < 0.7) return true;
    g.fx.drop({ m: glow });
    return false;
  });
  g.combat.boom(p, 6, 'phys', 2);
  g.fx.disc(DISC.CRACK, p, 5.5, 4, new THREE.Color(3, 2, 0.6));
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
    pow(h, 'doom', { kb: 14, cut: 'v', stop: 0.16, shake: 20, st: { sunder: 6, stun: 1.6 }, ult: 0 }),
    set,
    0.3,
  );
  g.combat.blast(h, p.x, p.z, 26, pow(h, 'doom', { mul: 1.2, kb: 5, ult: 0 }), set);
  yield* until(h, 0.3, (t) => {
    if (t > 0.15) h.open = h.loose = true;
  });
  g.combat.later(0.5, () => {
    g.scene.remove(m);
    m.geometry.dispose();
    mat.dispose();
  });
};

const cast = (h: Hero, clip: ClipName, f: number, sp = 1) => {
  h.face = f;
  h.model.play(clip, sp);
};
const tail = (h: Hero, T: number, steer = 0.4) =>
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
  g.fx.flash(h.model.tip.clone(), 5, 0.25, [4, 1.5, 0.3]);
  if (h.mine) h.vel.set(-Math.sin(a.f) * 3.4, 0, -Math.cos(a.f) * 3.4);
  g.combat.shot(h, {
    x: h.pos.x + Math.sin(a.f) * 0.6,
    y: h.pos.y + 1.2,
    z: h.pos.z + Math.cos(a.f) * 0.6,
    a: a.f,
    sp: 13,
    r: 0.42,
    life: 0.95,
    home: 1.4,
    size: 1.8,
    look: 'fire',
    blast: r,
    hit: pow(h, 'fireball', { kb: 9, stop: 0.05, shake: 6, st: { burn: 4 } }),
  });
  yield* tail(h, 0.28);
};
const nova: Move = function* (h, g) {
  cast(h, 'raise', h.face, 1.7);
  yield* until(h, 0.18);
  const go = () => {
    const p = h.pos;
    g.snd.play('ice', 1, 0.8);
    g.fx.disc(DISC.ICE, p, 4.3, 1.8, new THREE.Color(0.8, 2.0, 3.2));
    g.fx.disc(DISC.RING, p, 4.6, 0.35, new THREE.Color(1.4, 3, 4));
    g.fx.flash(p.clone().setY(1), 9, 0.5, [1.4, 3.4, 5.4]);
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
        s0: rnd(0.1, 0.24),
        s1: 0.03,
        shape: i % 3 ? SHAPE.PIXEL : SHAPE.SNOW,
        r: 1.2,
        g: 2.6,
        b: 3.6,
      });
    }
    g.combat.blast(h, p.x, p.z, 4.4, pow(h, 'nova', { kb: 4, stop: 0.06, st: { chill: 1.3 } }));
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
    g.combat.chain(h, near, 4 + Math.floor(((h.sheet?.rank('arc') ?? 1) - 1) / 2), hit, 5.5);
  } else g.combat.bolt(t, fwd(h, 5).setY(h.pos.y + 0.6));
  g.snd.play('zap', 1, 0.8);
  yield* tail(h, 0.26, 0.6);
};
/** A stone from the sky, used by both the meteor and its little sisters. */
const fall = (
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
    from = new THREE.Vector3(x - 7, 15, z - 5);
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    const u = Math.min(1, t / T),
      q = from.clone().lerp(p, u * u);
    for (let i = 0; i < 3; i++)
      g.fx.parts.add({
        x: q.x + rnd(-0.2, 0.2) * size,
        y: q.y + rnd(-0.2, 0.2) * size,
        z: q.z + rnd(-0.2, 0.2) * size,
        vx: -1.5,
        vy: 2,
        life: rnd(0.2, 0.55),
        s0: 0.65 * size,
        s1: 0.05,
        shape: el === 'fire' ? SHAPE.FLAME : SHAPE.GLOW,
        r: c[0],
        g: c[1],
        b: c[2],
      });
    g.fx.parts.add({ x: q.x, y: q.y, z: q.z, life: 0.05, s0: 0.8 * size, s1: 0.8 * size, shape: SHAPE.GLOW, r: 2.6, g: 2, b: 1.5 });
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
  const R = 3.2 * (h.sheet?.blast ?? 1),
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
          pow(h, 'meteor', { mul: pow(h, 'meteor').mul * (k < 1 ? 0.4 : 1), kb: 11, stop: 0.1, shake: 13, st: { burn: 5, stun: 0.6 } }),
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
  const R = 3.9;
  g.combat.zone(h, 'ice', a.tx, a.tz, R, 5.2, 0.5, pow(h, 'blizzard', { kb: 0, quiet: true, st: { chill: 0.24 } }));
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    for (let i = 0; i < 3; i++)
      if (Math.random() < dt * 34) {
        const b = rnd(6.28),
          d = Math.sqrt(Math.random()) * R,
          x = a.tx + Math.cos(b) * d,
          z = a.tz + Math.sin(b) * d;
        g.fx.parts.add({ x: x - 1.2, y: 6.5, z, vx: 2.4, vy: -13, life: 0.5, s0: 0.2, s1: 0.16, stretch: 0.18, r: 1.4, g: 2.6, b: 3.4 });
        if (i === 0)
          g.fx.parts.add({ x, y: heightAt(x, z) + 0.1, z, vy: 1, life: 0.35, s0: 0.4, s1: 0.1, shape: SHAPE.SNOW, r: 1.1, g: 2.1, b: 2.8 });
      }
    return t < 5;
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
    la.m.material.uniforms.uK.value = Math.min(1, t * 8, (2.3 - t) * 6);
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
      life: 0.4,
      s0: 0.12,
      s1: 0.03,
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
  if (h.mine) g.pipe.flash = 0.35;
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

export const MOVES: Record<string, Move> = {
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
export const RANGE: Record<string, number> = { slam: 6.2, meteor: 8.5, blizzard: 8, bubble: 7.5, doom: 7, starfall: 8, arc: 9 };
