import * as THREE from 'three';
import { angDiff, clamp, damp, part, rnd } from '../engine/util';
import type { ClipName } from '../entities/anim';
import type { Enemy } from '../entities/enemy';
import { DISC, SHAPE } from '../fx/fx';
import { coat, gust, HUE } from '../fx/flair';
import { ORB } from '../fx/orbs';
import { shade } from '../fx/umbra';
import type { Game } from '../game/game';
import type { Hero, Move } from '../game/hero';
import { heightAt } from '../world/terrain';
import { BASIC, cast, full, fwd, hvy, MOVES, pow, puff, RANGE, slowDown, tail, until, wide } from './actions';
import { trapped } from './classes';
import type { Hit, RGB, ShotOpts } from './combat';
import { beat, chest, col, during, merged, near, on, pillar, sparks, thing, v3, vec } from './spells';
import { weapon } from './weapons';

/** Everything the archer does. The bow wants distance, the traps buy it, and the moon helps with the rest. */
const WIND: RGB = HUE.archer,
  MOON: RGB = [1.3, 2.2, 3.3];
const size = (h: Hero, id: string) => wide(h, id) * (h.sheet?.blast ?? 1);

// ------------------------------------------------------------------ the arrow
type Extra = Partial<ShotOpts> & { from?: THREE.Vector3; plain?: boolean };
/** Where the ghost hunters stand around the hero. */
const hunter = (g: Game, h: Hero, i: number) => {
  const a = h.face + [2.2, 3.14, -2.2][i],
    b = g.time * 0.8 + i * 2;
  return v3(h.pos.x + Math.sin(a) * 1.7 + Math.sin(b) * 0.15, h.pos.y, h.pos.z + Math.cos(a) * 1.7 + Math.cos(b) * 0.15);
};
/** Every arrow leaves through here: it goes for the marked one, and the ghost hunters answer it. */
const arrow = (g: Game, h: Hero, a: number, hit: Hit, o: Extra = {}) => {
  const p = o.from ?? fwd(h, 0.55).setY(h.pos.y + 1.05),
    prey = h.markT > 0 ? g.enemies.find((e) => e.id === h.mark && !e.away && !e.dead && e.dist(p) < 12) : undefined;
  g.combat.shot(h, {
    x: p.x,
    y: p.y,
    z: p.z,
    a,
    sp: 25,
    r: 0.3,
    life: 0.42,
    home: prey ? 10 : 1.6,
    look: 'arrow',
    hit,
    ...o,
    ...(prey && !o.grav ? { tgt: prey, life: Math.max(o.life ?? 0, 0.7), home: 10 } : {}),
  });
  if (h.buff.hunt > 0 && !o.plain && !o.from) {
    const e = near(g, { x: h.pos.x + Math.sin(a) * 5, z: h.pos.z + Math.cos(a) * 5 }, 6)[0];
    for (let i = 0; i < 3; i++) {
      const q = hunter(g, h, i).setY(h.pos.y + 1.05);
      arrow(g, h, e ? Math.atan2(e.pos.x - q.x, e.pos.z - q.z) : a, pow(h, 'wildhunt', { kb: 2, po: 0.6, stop: 0, shake: 0.5, ult: 0 }), {
        from: q,
        plain: true,
        life: 0.55,
        home: 4,
      });
    }
  }
};
/** The string lets go: a breath of light by the bow. */
const loosed = (g: Game, h: Hero, c: RGB = WIND, k = 1) => {
  const p = h.model.tip;
  g.snd.play('arrow', h.mine ? 0.9 : 0.45, 1.1 / k);
  g.fx.flash(p.clone(), 2 * k, 0.1, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4]);
  if (k > 1.25) gust(g, p.clone().setY(h.pos.y), 0.9 + k * 0.45, new THREE.Color(...c), Math.round(2 + k * 2));
  g.fx.parts.burst(Math.round(5 * k), p, 2.6 * k, 1, { life: 0.22, s0: 0.07, s1: 0.02, r: c[0], g: c[1], b: c[2] });
};
const kick = (h: Hero, v: number) => {
  if (h.mine) h.vel.set(-Math.sin(h.face) * v, 0, -Math.cos(h.face) * v);
};

// ------------------------------------------------------------------ plain shots
/** [clip, when it leaves, when the next may start, length, strength, how far] */
const SHOTS: Record<string, [ClipName, number, number, number, number, number]> = {
  draw1: ['shot', 0.19, 0.29, 0.42, 0.92, 0.42],
  draw2: ['shot2', 0.19, 0.29, 0.42, 0.92, 0.42],
  draw3: ['shot', 0.24, 0.4, 0.5, 1.5, 0.46],
  snap1: ['snap', 0.1, 0.27, 0.32, 0.86, 0.38],
  snap2: ['snap', 0.1, 0.4, 0.46, 0.86, 0.38],
};
const plain = (name: string): Move =>
  function* (h, g, a) {
    const [clip, at, next, T, mul, life] = SHOTS[name],
      W = weapon(h),
      last = name === 'draw3',
      sp = a.sp * (h.buff.storm > 0 ? 1.4 : 1),
      hit = (k = 1): Hit => ({
        mul: mul * W.mul * k,
        el: 'phys',
        kb: (last ? 7 : 3) * W.kb,
        po: (last ? 1.8 : 0.9) * W.poise,
        basic: true,
        stop: (last ? 0.05 : 0.022) * W.stop,
        shake: (last ? 3.5 : 1.6) * W.shake,
      });
    h.face = a.f;
    h.model.play(clip, sp * (at > 0.2 ? 0.82 : 1));
    if (clip !== 'snap') g.snd.play('bowdraw', h.mine ? 0.25 : 0.1, 1.5);
    let fired = false;
    for (let t = 0; t < T;) {
      t += h.dt * sp;
      h.steer = 0.55;
      if (t > at && !fired) {
        fired = true;
        const o = { life, pierce: h.sheet?.t('pierce') ? 1 : 0, size: last ? 1.35 : 1 };
        loosed(g, h, h.buff.storm > 0 ? [1.3, 1.6, 3.6] : WIND, last ? 1.4 : 1);
        kick(h, last ? 3 : 1);
        arrow(g, h, a.f, hit(), o);
        if (last && h.sheet?.t('splitarrow')) for (const s of [-0.19, 0.19]) arrow(g, h, a.f + s, hit(0.65), o);
        // The crossbow has two strings, and the third shot uses both.
        if (name === 'snap2') g.combat.later(0.08, () => h.alive && (loosed(g, h), arrow(g, h, h.face, hit(), { ...o, plain: true })));
      }
      if (t > next) h.open = true;
      if (t > at + 0.08) h.loose = true;
      yield;
    }
  };
/** Out of a hop: a fan at once, without a step to stand on. */
const snapfan: Move = function* (h, g, a) {
  const W = weapon(h);
  h.face = a.f;
  h.model.play('snap', 1.1);
  yield* until(h, 0.07);
  loosed(g, h, WIND, 1.3);
  for (let i = -2; i <= 2; i++)
    arrow(
      g,
      h,
      a.f + i * 0.15,
      { mul: 0.6 * W.mul, el: 'phys', kb: 6 * W.kb, po: 1, basic: true, dash: true, stop: 0.02, shake: 2 },
      { life: 0.34, plain: i !== 0 },
    );
  yield* until(h, 0.2, (t) => {
    h.steer = 0.4;
    if (t > 0.06) h.open = h.loose = true;
  });
};

// ------------------------------------------------------------------ drawn all the way
const longdraw: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('loose');
  h.guard = 0.85;
  const W = weapon(h),
    p = h.model.tip.clone(),
    end = fwd(h, 10).setY(p.y);
  loosed(g, h, WIND, 1.5 + a.n * 0.4);
  g.snd.play('thrust', 1, 0.7);
  g.fx.disc(DISC.RAYS, h.pos, 1.8 + a.n * 0.5, 0.25, col(WIND, 0.7));
  kick(h, 5 + a.n * 1.5);
  // The air stays torn for a moment where it went
  const la = g.fx.laser(col(WIND, 0.9 + a.n * 0.1), 0.16 + a.n * 0.07);
  la.a.copy(p);
  la.b.copy(end);
  during(
    g,
    0.24,
    (t) => {
      la.m.material.uniforms.uK.value = 1 - t / 0.24;
    },
    () => g.fx.drop(la),
  );
  arrow(g, h, a.f, hvy(h, a.n, 2.7 * W.mul, { kb: 13 * W.kb, stop: 0.09, shake: 7, po: 3.2, sure: a.n >= 2 && !!h.sheet?.t('headshot') }), {
    sp: 36,
    r: 0.45,
    life: 0.34,
    pierce: 9,
    size: 1.7 + a.n * 0.3,
  });
  full(h, g, a.n, fwd(h, 1));
  yield* tail(h, 0.34, 0.3);
};
/** Three bundles of powder in one shot. */
const cluster: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('loose');
  h.guard = 0.85;
  loosed(g, h, [3, 1.2, 0.3], 1.6);
  kick(h, 5);
  const W = weapon(h),
    R = (1.35 + a.n * 0.2) * (h.sheet?.blast ?? 1);
  for (let i = -1; i <= 1; i++)
    arrow(g, h, a.f + i * 0.24, hvy(h, a.n, 1.05 * W.mul, { kb: 9, stop: 0.05, shake: 5, po: 2.2 }), {
      blast: R,
      size: 1.4,
      life: 0.3 + (i ? 0 : 0.06),
      plain: i !== 0,
    });
  full(h, g, a.n, fwd(h, 1));
  yield* tail(h, 0.34, 0.3);
};
/** One arrow falls from the sky and stays in the ground a moment. */
const fall = (g: Game, x: number, z: number, wait: number, big: number, c: RGB, land: (p: THREE.Vector3) => void) =>
  g.combat.later(wait, () => {
    const p = on(x, z),
      from = v3(x - 2.2, p.y + 11, z - 1.2),
      T = 0.2,
      d = p.clone().sub(from).divideScalar(T);
    during(
      g,
      T,
      (t) => {
        const w = 0.085 * big;
        g.fx.parts.add({
          x: from.x + d.x * t,
          y: from.y + d.y * t,
          z: from.z + d.z * t,
          vx: d.x,
          vy: d.y,
          vz: d.z,
          life: 0.05,
          s0: w,
          s1: w,
          stretch: (1.2 * Math.sqrt(big)) / (w * d.length()),
          r: c[0] * 0.8,
          g: c[1] * 0.8,
          b: c[2] * 0.8,
        });
      },
      () => {
        land(p);
        stick(g, p, big);
      },
    );
  });
/** Shafts left standing in the ground, drawn as sparks without weight so that they cost nothing. */
const stick = (g: Game, p: THREE.Vector3, big: number) => {
  puff(g, p, 2, 0.8 * big);
  const w = 0.045 * big;
  for (const [y, c] of [
    [0.22, 0.45],
    [0.42, 1],
  ])
    g.fx.parts.add({
      x: p.x - 0.12 * y * big,
      y: p.y + y * big,
      z: p.z - 0.06 * y * big,
      vx: -0.0022,
      vy: 0.01,
      vz: -0.0012,
      life: 0.9,
      s0: w,
      s1: w * 0.6,
      stretch: (0.32 * big) / (w * 0.0103),
      add: 0,
      r: c * 0.8,
      g: c * 0.62,
      b: c * 0.42,
    });
};
const skyvolley: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('skyshot', 1.8);
  h.guard = 0.85;
  yield* until(h, 0.2);
  loosed(g, h, WIND, 1.6);
  const W = weapon(h),
    e = near(g, { x: a.tx, z: a.tz }, 2.5)[0],
    p = e ? e.pos.clone() : on(a.tx, a.tz),
    R = (1.9 + a.n * 0.25) * (h.sheet?.blast ?? 1);
  for (let i = 0; i < 3; i++) g.fx.parts.burst(2, h.model.tip, 9, 12, { life: 0.3, s0: 0.1, s1: 0.03, r: 0.7, g: 2.7, b: 2.5 });
  g.fx.disc(DISC.RUNE, p, R, 0.55, col(WIND, 0.6));
  for (let i = 0; i < 9; i++) {
    const b = i * 2.4,
      d = Math.sqrt(i / 9) * R;
    fall(g, p.x + Math.cos(b) * d, p.z + Math.sin(b) * d, 0.22 + i * 0.025, 1.2, WIND, () => undefined);
  }
  g.combat.later(0.5, () => {
    g.snd.play('slam', 0.6, 1.4);
    gust(g, p, R * 1.5, col(WIND), 10);
    g.combat.blast(h, p.x, p.z, R, hvy(h, a.n, 2.15 * W.mul, { kb: 5, up: 4, stop: 0.08, shake: 6, po: 2.8 }));
  });
  full(h, g, a.n, fwd(h, 1));
  yield* tail(h, 0.32, 0.4);
};

// ------------------------------------------------------------------ arrows with something in them
/** A short draw, then the shot. */
function* draw(h: Hero, g: Game, a: { f: number }, c: RGB, k = 1.3) {
  cast(h, 'shot', a.f, k * 0.95);
  g.snd.play('bowdraw', h.mine ? 0.4 : 0.2, 1.3);
  yield* until(h, 0.2 / k, () => {
    slowDown(h, 7);
    sparks(g, h.model.tip, 0.25, c, 0.6);
  });
  loosed(g, h, c, 1.5);
  kick(h, 3.5);
}
const skewer: Move = function* (h, g, a) {
  yield* draw(h, g, a, WIND, 1.1);
  g.snd.play('thrust', 1, 0.75);
  const p = h.model.tip.clone(),
    la = g.fx.laser(col(WIND, 1.1), 0.34);
  la.a.copy(p);
  la.b.copy(fwd(h, 11.5).setY(p.y));
  during(
    g,
    0.34,
    (t) => {
      la.m.material.uniforms.uK.value = 1 - t / 0.34;
    },
    () => g.fx.drop(la),
  );
  for (let i = 1; i < 5; i++) {
    const q = fwd(h, i * 2.4).setY(p.y);
    g.combat.later(i * 0.03, () => g.fx.orbs.add({ kind: ORB.SHELL, x: q.x, y: q.y, z: q.z, size: 0.95, col: WIND, life: 0.26 }));
  }
  arrow(g, h, a.f, pow(h, 'skewer', { kb: 12, po: 3, stop: 0.06, shake: 6 }), { sp: 34, r: 0.55, life: 0.36, pierce: 20, size: 2.4 });
  yield* tail(h, 0.3, 0.5);
};
const multishot: Move = function* (h, g, a) {
  cast(h, 'fanshot', a.f, 1.6);
  g.snd.play('bowdraw', h.mine ? 0.4 : 0.2, 1.3);
  yield* until(h, 0.17);
  loosed(g, h, WIND, 2);
  kick(h, 5);
  for (let i = 0; i < 9; i++)
    arrow(g, h, a.f + (i - 4) * 0.13, pow(h, 'multishot', { kb: 7, po: 1, stop: 0.02, shake: 2 }), {
      life: 0.36,
      home: 0.5,
      plain: i !== 4,
      size: 1.2,
    });
  gust(g, fwd(h, 1), 3, col(WIND), 8);
  yield* tail(h, 0.28, 0.5);
};
const firearrow: Move = function* (h, g, a) {
  yield* draw(h, g, a, [3, 1.1, 0.2]);
  g.snd.play('fire', 0.8, 1.2);
  const R = 2.2 * size(h, 'firearrow'),
    hit = pow(h, 'firearrow', { kb: 9, po: 2.6, stop: 0.07, shake: 7, st: { burn: 4 } });
  arrow(g, h, a.f, hit, {
    blast: R,
    size: 1.8,
    life: 0.42,
    onHit: (_, s) => {
      g.fx.disc(DISC.SCORCH, on(s.x, s.z), R, 5, col([2.6, 0.9, 0.2], 0.6));
      g.combat.zone(h, 'fire', s.x, s.z, R * 0.9, 4, 0.5, {
        mul: hit.mul * 0.13,
        el: 'fire',
        kb: 0,
        quiet: true,
        power: true,
        st: { burn: 2 },
      });
    },
  });
  yield* tail(h, 0.26, 0.6);
};
const frostarrow: Move = function* (h, g, a) {
  yield* draw(h, g, a, [0.8, 2, 3]);
  g.snd.play('ice', 0.8, 1.2);
  const R = 2.3 * size(h, 'frostarrow');
  arrow(g, h, a.f, pow(h, 'frostarrow', { kb: 4, po: 2, stop: 0.06, shake: 6, st: { chill: 1.3 } }), {
    blast: R,
    size: 1.8,
    life: 0.42,
    onHit: (_, s) => {
      g.snd.play('frostnova', 0.6, 1.3);
      g.fx.chunks.ring(on(s.x, s.z), R * 0.75, 10, 1);
      g.fx.disc(DISC.ICE, on(s.x, s.z), R, 2.4, col([0.7, 1.8, 2.8]));
    },
  });
  yield* tail(h, 0.26, 0.6);
};
const thunderarrow: Move = function* (h, g, a) {
  yield* draw(h, g, a, [1.3, 1.6, 3.6]);
  g.snd.play('zap', 0.8, 1.2);
  const hit = pow(h, 'thunderarrow', { kb: 6, po: 2.4, stop: 0.07, shake: 7, st: { shock: 5, stun: 0.4 } });
  arrow(
    g,
    h,
    a.f,
    { ...hit, mul: hit.mul * 0.3, stop: 0.02 },
    {
      size: 1.8,
      life: 0.42,
      onHit: (e, s) => {
        g.combat.strike(h, on(s.x, s.z), 1.7 * size(h, 'thunderarrow'), hit);
        g.combat.chain(h, e ?? on(s.x, s.z), 4, { ...hit, mul: hit.mul * 0.45, stop: 0.01, shake: 2 }, 5.5);
      },
    },
  );
  yield* tail(h, 0.26, 0.6);
};
/** Arrows for a while over one place. */
const rain = (g: Game, h: Hero, p: THREE.Vector3, R: number, T: number) => {
  const ring = g.fx.disc(DISC.RUNE, p, R, T + 0.4, col(WIND, 0.35)),
    drop = beat(0.03, () => {
      const a = rnd(6.28),
        d = Math.sqrt(Math.random()) * R;
      fall(g, p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 0, 1.5, WIND, () => undefined);
    }),
    bite = beat(
      0.35,
      (n) => {
        if (n % 2 === 0) g.snd.play('arrow', 0.4, 0.8 + rnd(0.4));
        if (n % 3 === 0) gust(g, p, R * 1.05, col(WIND, 0.8), 5);
        g.combat.blast(h, p.x, p.z, R, pow(h, 'arrowrain', { kb: 0.5, po: 0.7, stop: 0.008, shake: 1.2, st: { slow: 0.6 } }));
      },
      0.3,
    );
  during(
    g,
    T,
    (_, dt) => {
      drop(dt);
      bite(dt);
    },
    () => g.fx.endDisc(ring),
  );
};
const arrowrain: Move = function* (h, g, a) {
  cast(h, 'skyshot', a.f, 1.7);
  g.snd.play('bowdraw', h.mine ? 0.4 : 0.2, 1.2);
  yield* until(h, 0.25);
  loosed(g, h, WIND, 2);
  g.fx.parts.burst(10, h.model.tip, 3, 16, { life: 0.35, s0: 0.1, s1: 0.03, r: 0.7, g: 2.7, b: 2.5 });
  const p = on(a.tx, a.tz);
  g.combat.later(0.2, () => rain(g, h, p, 2.7 * size(h, 'arrowrain'), 4));
  yield* tail(h, 0.3, 0.6);
};
const hopshot: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('hopback');
  h.solid = false;
  if (h.mine) {
    h.inv = Math.max(h.inv, 0.5);
    h.dashes = Math.max(h.dashes, h.sheet.t('secondstep') ? 2 : 1);
  }
  g.snd.play('hop', 1);
  puff(g, h.pos, 8, 1.6);
  gust(g, h.pos, 2.6, col(WIND), 8);
  let n = 0;
  yield* until(h, 0.42, (t) => {
    const u = clamp(t / 0.42, 0, 1);
    h.model.lift = Math.sin(u * Math.PI) * 1.1;
    if (h.mine) h.vel.set(-Math.sin(a.f) * 13 * (1 - u * 0.6), 0, -Math.cos(a.f) * 13 * (1 - u * 0.6));
    if (n < 5 && t > 0.1 + n * 0.05) {
      loosed(g, h, WIND, 1.1);
      const p = v3(h.pos.x, h.pos.y + 1 + h.model.lift, h.pos.z);
      arrow(g, h, a.f + (n - 2) * 0.09, pow(h, 'hopshot', { kb: 6, po: 1.2, stop: 0.025, shake: 2.5 }), {
        from: p,
        home: 4,
        life: 0.5,
        size: 1.2,
      });
      n++;
    }
  });
  h.model.lift = 0;
  h.solid = true;
  puff(g, h.pos, 6, 1.4);
  yield* tail(h, 0.12, 0.8);
};
const ricochet: Move = function* (h, g, a) {
  yield* draw(h, g, a, WIND);
  let n = 0,
    p = h.model.tip.clone();
  const seen: Enemy[] = [],
    next = (): Enemy | undefined => {
      const all = near(g, p, 7).filter((e) => e !== seen[0] && !e.dead);
      // The ones it has not met go first, and it never stands still on one.
      return all.find((e) => !seen.includes(e)) ?? all[0];
    },
    leap = (e: Enemy | undefined) => {
      if (!e) return;
      const from = p.clone(),
        T = Math.max(0.05, from.distanceTo(chest(e)) / 30);
      during(
        g,
        T,
        (t) => {
          const q = chest(e),
            d = q.clone().sub(from).normalize();
          p.lerpVectors(from, q, t / T);
          g.fx.parts.add({
            x: p.x,
            y: p.y,
            z: p.z,
            vx: d.x * 20,
            vy: d.y * 20,
            vz: d.z * 20,
            life: 0.05,
            s0: 0.08,
            s1: 0.08,
            stretch: 0.6,
            r: 1,
            g: 2.8,
            b: 2.6,
          });
          g.fx.parts.add({ x: p.x, y: p.y, z: p.z, life: 0.22, s0: 0.09, s1: 0.02, r: 0.5, g: 1.8, b: 1.7 });
        },
        () => {
          p = chest(e);
          if (!e.dead) {
            const d = p.clone().sub(from).setY(0).normalize();
            g.snd.play('clank', 0.35, 1.2 + n * 0.08);
            g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 0.5, col: WIND, life: 0.16 });
            const hit = pow(h, 'ricochet', { kb: 3, po: 1.2, stop: 0.025, shake: 3 });
            g.combat.deal(h, e, { ...hit, mul: hit.mul * (0.7 + n * 0.08) }, d.x, d.z);
          }
          seen.unshift(e);
          if (++n < 9) leap(next());
        },
      );
    };
  const first = near(g, { x: h.pos.x, z: h.pos.z }, 10)
    .filter((e) => Math.abs(angDiff(Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z), a.f)) < 0.5)
    .shift();
  if (first) leap(first);
  else
    arrow(g, h, a.f, pow(h, 'ricochet', { kb: 3, po: 1.2 }), {
      life: 0.45,
      plain: true,
      onHit: (e, s) => e && ((p = v3(s.x, s.y, s.z)), seen.unshift(e), n++, leap(next())),
    });
  yield* tail(h, 0.26, 0.6);
};

// ------------------------------------------------------------------ traps
let JAW: THREE.BufferGeometry | null = null,
  PLATE: THREE.BufferGeometry | null = null,
  MINE: THREE.BufferGeometry | null = null;
/** Half of a bear trap, hinged along x, teeth up. */
const jaw = () =>
  (JAW ??= merged(
    part(new THREE.TorusGeometry(0.62, 0.05, 5, 14, Math.PI).rotateX(1.571), '#9aa2b0', { metal: 1, flat: true }),
    ...Array.from({ length: 7 }, (_, i) => {
      const a = 0.3 + i * 0.42;
      return part(new THREE.ConeGeometry(0.06, 0.24, 4).translate(Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62), '#d6dce6', {
        metal: 1,
        flat: true,
      });
    }),
  ));
const plate = () =>
  (PLATE ??= merged(
    part(new THREE.CylinderGeometry(0.26, 0.3, 0.06, 8).translate(0, 0.05, 0), '#7a5a34', { flat: true }),
    part(new THREE.BoxGeometry(1.35, 0.05, 0.09).translate(0, 0.04, 0), '#6a7080', { metal: 1, flat: true }),
    part(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8).translate(0, 0.1, 0), '#ffb84a', { emis: 0.9 }),
  ));
const mine = () =>
  (MINE ??= merged(
    part(new THREE.IcosahedronGeometry(0.26, 0).scale(1, 1.2, 1).translate(0, 0.3, 0), '#aee8ff', { flat: true, emis: 0.7 }),
    ...Array.from({ length: 6 }, (_, i) =>
      part(
        new THREE.ConeGeometry(0.08, 0.5, 4)
          .rotateX(-0.9)
          .translate(0, 0.16, -0.34)
          .rotateY(i * 1.047),
        '#7cc6ec',
        { flat: true, emis: 0.25 },
      ),
    ),
  ));
/** Lies in wait until something steps close, and then goes off. */
const lie = (g: Game, p: THREE.Vector3, r: number, draws: (t: number, dt: number) => void, off: () => void, gone: () => void) => {
  let t0 = 0;
  during(
    g,
    22,
    (t, dt) => {
      if (g.mode !== 'run') return false;
      draws(t, dt);
      if (t > 0.3 && near(g, p, r).some((e) => !e.dead && e.y < 1)) {
        t0 = t;
        return false;
      }
    },
    () => {
      if (t0) off();
      gone();
    },
  );
};
const snare: Move = function* (h, g, a) {
  cast(h, 'plant', a.f, 1.6);
  yield* until(h, 0.19);
  const p = on(a.tx, a.tz),
    R = 2 * size(h, 'snare'),
    parts = [thing(g, plate()), thing(g, jaw()), thing(g, jaw())],
    set = (open: number) =>
      parts.forEach((o, i) => {
        o.m.position.copy(p);
        o.m.rotation.set(i ? (i === 1 ? -open : open) : 0, a.f + (i === 2 ? Math.PI : 0), 0, 'YXZ');
        if (i === 2) o.m.rotation.x = -open;
      });
  g.snd.play('equipmetal', 0.8, 0.8);
  puff(g, p, 5, 1);
  set(0);
  lie(
    g,
    p,
    1,
    (t) => {
      parts.forEach((o) => o.m.scale.setScalar(Math.min(1.1, t * 7)));
      if (Math.random() < 0.06) sparks(g, p, 0.4, WIND, 0.7);
    },
    () => {
      g.snd.play('clank', 1, 0.6);
      g.snd.play('execute', 0.5, 1.5);
      g.fx.disc(DISC.WAVE, p, R * 1.2, 0.3, col(WIND, 0.8));
      g.fx.disc(DISC.CRACK, p, R, 1.4, col(WIND, 0.7));
      g.fx.chunks.burst(p, 8, 4, 6, 0.1);
      g.combat.blast(
        h,
        p.x,
        p.z,
        R,
        pow(h, 'snare', { kb: 0, po: 4, stop: 0.09, shake: 8, trap: true, st: { stun: 2, bleed: 3, slow: 3 } }),
      );
      trapped(g, h, p);
    },
    () =>
      during(
        g,
        0.9,
        (t) => {
          set(Math.min(1.35, t * 22));
          parts.forEach((o) => o.m.scale.setScalar(1.1 * Math.min(1, (0.9 - t) * 5)));
        },
        () => parts.forEach((o) => o.gone()),
      ),
  );
  yield* tail(h, 0.2, 0.6);
};
const frostmine: Move = function* (h, g, a) {
  cast(h, 'plant', a.f, 1.6);
  yield* until(h, 0.19);
  const p = on(a.tx, a.tz),
    R = 2.6 * size(h, 'frostmine'),
    o = thing(g, mine());
  g.snd.play('ice', 0.6, 1.5);
  o.m.position.copy(p);
  lie(
    g,
    p,
    1.2,
    (t, dt) => {
      o.m.scale.setScalar(Math.min(1, t * 7) * (1 + Math.sin(t * 4) * 0.05));
      o.m.rotation.y += dt * 0.8;
      if (Math.random() < 0.12) sparks(g, p, 0.6, [0.8, 2, 3], 0.6, SHAPE.SNOW);
      g.fx.light(p.clone().setY(p.y + 0.6), 2.6, vec([0.3, 0.9, 1.5]), 8);
    },
    () => {
      g.snd.play('frostnova', 1, 1.1);
      g.combat.boom(p, R, 'ice', 1);
      for (const [n, d, s] of [
        [6, 0.25, 1.5],
        [12, 0.6, 1.1],
      ])
        g.fx.chunks.ring(p, R * d, n, s);
      g.fx.disc(DISC.ICE, p, R * 1.1, 3, col([0.7, 1.8, 2.8]));
      g.combat.blast(h, p.x, p.z, R, pow(h, 'frostmine', { kb: 3, up: 3, po: 4, stop: 0.09, shake: 9, trap: true, st: { chill: 1.6 } }));
      trapped(g, h, p);
    },
    o.gone,
  );
  yield* tail(h, 0.2, 0.6);
};
let THORN: THREE.BufferGeometry | null = null;
/** One curved root with thorns, a metre high. */
const thorn = () =>
  (THORN ??= merged(
    ...Array.from({ length: 6 }, (_, i) => {
      const u = i / 6,
        r = 0.11 * (1 - u) + 0.015;
      return part(
        new THREE.CylinderGeometry(r * 0.8, r, 0.21, 5)
          .rotateZ(u * 1.2 - 0.2)
          .translate(-Math.sin(u * 1.6) * 0.34 + 0.1, 0.09 + u * 0.98, 0),
        i > 3 ? '#86ffc4' : '#2c5a48',
        { flat: true, emis: 0.15 + u * 0.7 },
      );
    }),
    ...Array.from({ length: 5 }, (_, i) =>
      part(
        new THREE.ConeGeometry(0.035, 0.22, 4)
          .rotateZ(1.3)
          .rotateY(i * 2.1)
          .translate(0.06 - i * 0.03, 0.2 + i * 0.16, 0),
        '#d2ffe6',
        { flat: true, emis: 0.7 },
      ),
    ),
  ));
/** The grove comes up in three rings. Each is one shape, one metre from the middle to the rim. */
const GROVE: THREE.BufferGeometry[] = [];
const grove = (k: number) =>
  (GROVE[k] ??= merged(
    ...Array.from({ length: [3, 6, 9][k] }, (_, i) => {
      const a = i * (6.283 / [3, 6, 9][k]) + k * 0.4 + rnd(-0.2, 0.2),
        d = [0.16, 0.52, 0.88][k] + rnd(-0.07, 0.07),
        s = rnd(0.85, 1.35) * (1.2 - k * 0.15);
      return thorn()
        .clone()
        .scale(s * 0.42, s, s * 0.42)
        .rotateY(rnd(6.28))
        .translate(Math.cos(a) * d, 0, Math.sin(a) * d);
    }),
  ));
const bramble: Move = function* (h, g, a) {
  cast(h, 'skyshot', a.f, 1.7);
  yield* until(h, 0.24);
  loosed(g, h, MOON, 1.8);
  const p = on(a.tx, a.tz),
    R = 2.8 * size(h, 'bramble'),
    T = 5,
    rings = [0, 1, 2].map((k) => thing(g, grove(k)));
  g.snd.play('rise', 1, 0.8);
  g.fx.disc(DISC.SWIRL, p, R, T, col(MOON, 0.6));
  const bite = beat(
    0.5,
    (n) =>
      g.combat.blast(
        h,
        p.x,
        p.z,
        R,
        pow(h, 'bramble', {
          kb: 0,
          po: n ? 0.6 : 3,
          stop: n ? 0 : 0.05,
          shake: n ? 0.5 : 5,
          quiet: n > 0,
          trap: true,
          st: { slow: 1, stun: n ? 0.28 : 0.8 },
        }),
      ),
    0.15,
  );
  during(
    g,
    T,
    (t, dt) => {
      rings.forEach((o, k) => {
        const u = clamp((t - k * 0.09) * 5, 0, 1),
          v = u * (2.2 - 1.2 * u) * clamp((T - t) * 3, 0, 1);
        o.m.position.copy(p);
        o.m.rotation.y = Math.sin(t * 1.3 + k) * 0.05;
        o.m.scale.set(R, 1.25 * v + 0.001, R);
      });
      bite(dt);
      if (Math.random() < dt * 24) sparks(g, on(p.x + rnd(-R, R) * 0.7, p.z + rnd(-R, R) * 0.7), 0.3, MOON, 1.2);
      g.fx.light(p.clone().setY(p.y + 1), R * 1.6, vec([0.6, 0.45, 1.3]), 14);
    },
    () => rings.forEach((o) => o.gone()),
  );
  yield* tail(h, 0.28, 0.6);
};

// ------------------------------------------------------------------ help from the wild
let WING: THREE.BufferGeometry | null = null,
  BIRD: THREE.BufferGeometry | null = null;
const wing = () =>
  (WING ??= merged(
    ...Array.from({ length: 5 }, (_, i) =>
      part(
        new THREE.ConeGeometry(0.11 - i * 0.008, 0.5 + i * 0.09, 3)
          .scale(1, 1, 0.16)
          .rotateX(-1.571 - 0.1)
          .translate(0.12 + i * 0.13, 0, -0.16 - i * 0.02)
          .rotateY(i * 0.1),
        i % 2 ? '#a8ecff' : '#e2fbff',
        { flat: true, emis: 0.9 },
      ),
    ),
    part(new THREE.CylinderGeometry(0.03, 0.06, 0.72, 5).rotateZ(1.571).translate(0.36, 0.01, 0.06), '#3f9fc0', { flat: true, emis: 0.7 }),
  ));
const bird = () =>
  (BIRD ??= merged(
    part(new THREE.SphereGeometry(0.15, 8, 6).scale(1, 0.95, 2.1), '#94e2f5', { flat: true, emis: 0.7 }),
    part(new THREE.SphereGeometry(0.11, 8, 6).translate(0, 0.07, 0.34), '#eefcff', { flat: true, emis: 0.9 }),
    part(new THREE.ConeGeometry(0.045, 0.14, 4).rotateX(1.9).translate(0, 0.05, 0.47), '#ffc860', { flat: true, emis: 0.8 }),
    ...[-1, 0, 1].map((s) =>
      part(
        new THREE.ConeGeometry(0.08, 0.5, 3)
          .scale(1, 1, 0.2)
          .rotateX(-1.571)
          .translate(s * 0.06, 0, -0.46)
          .rotateY(s * 0.12),
        '#4fb6d8',
        { flat: true, emis: 0.7 },
      ),
    ),
  ));
const falcon: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.5);
  yield* until(h, 0.2);
  g.snd.play('screech', 0.6, 1.5);
  const parts = [thing(g, bird()), thing(g, wing()), thing(g, wing())],
    p = v3(h.pos.x, h.pos.y + 1.8, h.pos.z),
    v = v3(0, 4, 0),
    K = 1.15 * wide(h, 'falcon');
  let e: Enemy | undefined,
    rest = 0.5,
    face = h.face,
    bank = 0,
    tilt = 0;
  g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 1.1, col: MOON, life: 0.3 });
  during(
    g,
    10,
    (t, dt) => {
      if (!h.alive || g.mode !== 'run') return false;
      rest -= dt;
      if (rest <= 0 && (!e || e.dead || e.away)) e = near(g, h.pos, 11).find((q) => !q.dead);
      const orbit = t * 2.4,
        goal =
          e && rest <= 0
            ? chest(e)
            : v3(h.pos.x + Math.sin(orbit) * 1.6, h.pos.y + 2.5 + Math.sin(t * 3) * 0.12, h.pos.z + Math.cos(orbit) * 1.6),
        dive = !!e && rest <= 0,
        want = goal.sub(p),
        L = want.length();
      want.multiplyScalar(Math.min(dive ? 17 : 8, L * 7) / Math.max(L, 0.01));
      v.lerp(want, damp(dive ? 9 : 5, dt));
      p.addScaledVector(v, dt);
      p.y = Math.max(p.y, heightAt(p.x, p.z) + 0.5);
      if (dive && L < e!.r + 0.55) {
        const d = v.clone().setY(0).normalize();
        g.combat.deal(h, e!, pow(h, 'falcon', { kb: 3, po: 1.2, cut: 'd', stop: 0.025, shake: 3 }), d.x, d.z);
        g.fx.slashes.add(e!.pos, Math.atan2(d.x, d.z), 0.9, {
          a0: -1.3,
          a1: 1.3,
          roll: rnd(-0.8, 0.8),
          r0: 0.2,
          r1: 1.5,
          dur: 0.2,
          col: col(MOON),
        });
        g.snd.play('slash', 0.4, 1.6);
        v.y = 9;
        rest = 0.42;
        e = undefined;
      }
      const f = Math.atan2(v.x, v.z),
        turn = angDiff(f, face);
      face += turn * damp(10, dt);
      bank += (clamp(-turn * 1.4, -0.9, 0.9) - bank) * damp(7, dt);
      tilt += (clamp(-v.y * 0.09, -0.8, 1) - tilt) * damp(9, dt);
      const flap = dive ? 0.75 + Math.sin(t * 30) * 0.08 : Math.sin(t * 13) * 0.62 + 0.15,
        s = K * Math.min(1, t * 5, (10 - t) * 4);
      parts.forEach((o, i) => {
        o.m.position.copy(p);
        o.m.rotation.set(tilt, face, bank, 'YXZ');
        if (i) {
          o.m.rotateZ(i === 1 ? flap : -flap);
          if (dive) o.m.rotateY(i === 1 ? 0.7 : -0.7);
        }
        o.m.scale.set(i === 2 ? -s : s, s, s);
      });
      if (Math.random() < dt * 40)
        g.fx.parts.add({ x: p.x, y: p.y, z: p.z, life: 0.5, s0: 0.12, s1: 0.02, shape: SHAPE.SPARK, r: 0.9, g: 2.1, b: 3 });
      g.fx.light(p, 2.6, vec([0.6, 0.5, 1.2]), 10);
    },
    () => {
      parts.forEach((o) => o.gone());
      g.fx.parts.burst(12, p, 2, 1, { life: 0.6, s0: 0.12, s1: 0.02, shape: SHAPE.SPARK, r: 0.9, g: 2.1, b: 3 });
    },
  );
  yield* tail(h, 0.24, 0.7);
};
const huntmark: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.7);
  yield* until(h, 0.14);
  const e = near(g, { x: a.tx, z: a.tz }, 2.2)[0] ?? near(g, h.pos, 11)[0];
  if (e) {
    h.mark = e.id;
    h.markT = 8;
    g.snd.play('syn', 0.7, 1.2);
    g.fx.disc(DISC.RUNE, e.pos, e.r + 1, 1.4, col(MOON), { follow: e.pos });
    pillar(g, e.pos, MOON, 1.8, 7, 0.5);
    g.combat.deal(h, e, pow(h, 'huntmark', { kb: 1, po: 1, stop: 0.03, shake: 3 }), Math.sin(a.f), Math.cos(a.f));
  }
  yield* tail(h, 0.18, 0.8);
};
const stormbow: Move = function* (h, g) {
  h.model.play('raise', 1.7);
  yield* until(h, 0.16);
  h.buff.storm = 7;
  coat(g, h, 7, [1.2, 1.6, 3.8], () => h.buff.storm > 0);
  g.snd.play('thunder', 0.8, 1.3);
  g.combat.strike(h, h.pos.clone(), 2.2, pow(h, 'stormbow', { kb: 7, po: 2, stop: 0.03, shake: 5, st: { shock: 4 } }));
  const arc = beat(0.16, () => {
    const p = h.model.tip;
    g.fx.zaps.add(p.clone(), p.clone().add(v3(rnd(-0.6, 0.6), rnd(-0.7, 0.7), rnd(-0.6, 0.6))), col([1.3, 1.6, 3.6]), 0.05, 0.12);
  });
  during(g, 7, (_, dt) => {
    if (h.buff.storm <= 0) return false;
    arc(dt);
    g.fx.light(h.model.tip, 3, vec([0.6, 0.8, 2]), 12);
  });
  yield* tail(h, 0.16, 0.9);
};
const arrowstorm: Move = function* (h, g, a) {
  h.face = a.f;
  h.guard = 0.8;
  let n = 0;
  const shoot = beat(0.075, () => {
    n++;
    if (n % 3 === 1) h.model.play('snap', 1.5);
    loosed(g, h, [3, 1.1, 0.2], 1);
    if (n % 4 === 0) g.snd.play('fire', 0.3, 1.6);
    arrow(g, h, h.face + rnd(-0.12, 0.12), pow(h, 'arrowstorm', { kb: 2, po: 0.7, stop: 0.008, shake: 1.5, st: { burn: 2 } }), {
      life: 0.42,
      size: 1.15,
      plain: n % 4 !== 0,
    });
  });
  yield* until(h, 2, (t) => {
    h.steer = 0.62;
    if (t > 0.3) h.open = false;
    shoot(h.dt);
  });
  yield* tail(h, 0.16, 0.8);
};

// ------------------------------------------------------------------ the great ones
const skyfall: Move = function* (h, g, a) {
  h.guard = 0;
  h.face = a.f;
  if (h.mine) {
    h.inv = 1.6;
    h.vel.set(0, 0, 0);
    g.slowmo(0.4);
  }
  g.snd.play('ultcharge');
  h.model.play('skyshot', 0.85);
  g.cineZoom(0.9, 2.4);
  g.fx.disc(DISC.RUNE, h.pos, 2.4, 0.9, col(WIND));
  yield* until(h, 0.5, () => sparks(g, h.pos, 1.4, WIND, 4));
  loosed(g, h, WIND, 3);
  pillar(g, h.pos, WIND, 3.2, 14, 0.7);
  gust(g, h.pos, 5, col(WIND), 14);
  g.snd.play('holy', 0.8, 1.2);
  const o = h.pos.clone();
  for (let i = 0; i < 30; i++)
    g.combat.later(0.35 + i * 0.062, () => {
      const list = near(g, o, 10),
        // Where the most of them stand, every third one
        e =
          i % 3 === 0
            ? [...list].sort((p, q) => near(g, q.pos, 2.5).length - near(g, p.pos, 2.5).length)[0]
            : list[(i * 5) % Math.max(1, list.length)],
        big = i % 3 === 0 ? 1.5 : 1,
        b = rnd(6.28),
        d = e ? rnd(0.7) : Math.sqrt(Math.random()) * 8,
        c = e ? e.pos : o,
        R = 1.7 * big * (h.sheet?.blast ?? 1);
      fall(g, c.x + Math.cos(b) * d, c.z + Math.sin(b) * d, 0, 3.4 * big, WIND, (p) => {
        g.snd.play('slam', 0.35 * big, 1.2 + rnd(0.3));
        g.fx.disc(DISC.CRACK, p, R, 1.6, col(WIND, 0.7));
        gust(g, p, R * 1.3, col(WIND), 3);
        g.fx.chunks.burst(p, 4, 4, 6, 0.12);
        g.fx.flash(p.clone().setY(p.y + 0.6), 3.5, 0.16, [0.5, 1.8, 1.7]);
        g.combat.blast(
          h,
          p.x,
          p.z,
          R,
          pow(h, 'skyfall', { mul: pow(h, 'skyfall').mul * big, kb: 5, up: 3, po: 2.5, stop: 0.02, shake: 5 * big, ult: 0 }),
        );
      });
    });
  yield* tail(h, 0.4, 0.4);
};
const sunbow: Move = function* (h, g, a) {
  const SUN: RGB = [3.4, 2.2, 0.7];
  h.guard = 0;
  h.face = a.f;
  if (h.mine) {
    h.inv = 2.2;
    h.vel.set(0, 0, 0);
    g.slowmo(0.4);
  }
  g.snd.play('ultcharge', 1, 1.1);
  g.cineZoom(0.95, 2.2);
  for (let i = 0; i < 3; i++) {
    h.model.play('nock', i ? 1.6 : 1, true);
    const T = i ? 0.3 : 0.45;
    yield* until(h, T, (t) => {
      const p = h.model.tip;
      g.fx.orbs.keep(h, { kind: ORB.FIRE, x: p.x, y: p.y, z: p.z, size: 0.2 + (t / T) * 0.45, col: SUN, dir: v3(0, 1, 0) });
      const b = rnd(6.28);
      g.fx.parts.add({
        x: p.x + Math.cos(b) * 1.3,
        y: p.y + rnd(-0.6, 0.9),
        z: p.z + Math.sin(b) * 1.3,
        vx: -Math.cos(b) * 5,
        vz: -Math.sin(b) * 5,
        life: 0.24,
        s0: 0.1,
        s1: 0.03,
        r: 3,
        g: 1.9,
        b: 0.6,
      });
      g.fx.light(p, 5, vec([2, 1.2, 0.4]), 30);
    });
    // Each shot turns to where they are thickest ahead
    const e = near(g, h.pos, 12).find((q) => Math.abs(angDiff(Math.atan2(q.pos.x - h.pos.x, q.pos.z - h.pos.z), h.face)) < 1.1);
    if (e) h.face = Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z);
    h.model.play('loose', 0.9);
    loosed(g, h, SUN, 3);
    g.snd.play('beam', 1, 0.7);
    g.snd.play('boom', 0.8, 1.3);
    if (h.mine) g.pipe.flash = 0.2;
    const f = h.face,
      s = fwd(h, 0.6),
      L = 14,
      la = [g.fx.laser(col(SUN), 0.75), g.fx.laser(col([3.6, 3.2, 2.4]), 0.3)];
    la.forEach((q) => {
      q.a.copy(h.model.tip);
      q.b.set(s.x + Math.sin(f) * L, h.model.tip.y, s.z + Math.cos(f) * L);
    });
    during(
      g,
      0.42,
      (t) => la.forEach((q) => (q.m.material.uniforms.uK.value = 1 - t / 0.42)),
      () => la.forEach((q) => g.fx.drop(q)),
    );
    g.combat.line(h, s.x, s.z, f, L, 1.5, pow(h, 'sunbow', { kb: 12, po: 6, stop: 0.12, shake: 13, ult: 0, st: { burn: 5 } }));
    const z = pow(h, 'sunbow').mul * 0.05;
    for (let k = 0; k < 6; k++) {
      const q = v3(s.x + Math.sin(f) * (1.6 + k * 2.2), 0, s.z + Math.cos(f) * (1.6 + k * 2.2));
      g.combat.later(k * 0.03, () =>
        g.combat.zone(h, 'fire', q.x, q.z, 1.2, 3.5, 0.5, { mul: z, el: 'fire', kb: 0, quiet: true, power: true, ult: 0, st: { burn: 2 } }),
      );
    }
    kick(h, 7);
    yield* until(h, 0.16, () => slowDown(h, 6));
  }
  yield* tail(h, 0.3, 0.4);
};
const wildhunt: Move = function* (h, g) {
  h.guard = 0;
  if (h.mine) {
    h.inv = 1;
    g.slowmo(0.4);
  }
  g.snd.play('horn', 0.8, 1.3);
  h.model.play('raise', 1.1);
  g.cineZoom(1.08, 1.4);
  gust(g, h.pos, 6, col(MOON), 14);
  g.fx.disc(DISC.RUNE, h.pos, 2.6, 1.6, col(MOON));
  yield* until(h, 0.4, () => sparks(g, h.pos, 2, MOON, 4));
  const T = 10,
    s = [0, 1, 2].map(() => shade(g, h, new THREE.Color('#5ad8ff')));
  h.buff.hunt = T;
  g.snd.play('ghost', 0.8, 1.2);
  g.combat.blast(h, h.pos.x, h.pos.z, 4.5, pow(h, 'wildhunt', { kb: 11, up: 3, po: 4, stop: 0.08, shake: 9, ult: 0, st: { stun: 0.5 } }));
  for (let i = 0; i < 3; i++) pillar(g, hunter(g, h, i), MOON, 1.8, 8, 0.6);
  during(
    g,
    T,
    (t) => {
      if (!h.alive || g.mode !== 'run') return false;
      s.forEach((o, i) => {
        const p = hunter(g, h, i);
        o.pose(p.x - h.pos.x, p.z - h.pos.z);
        o.k(0.95 * Math.min(1, t * 4, (T - t) * 2));
        if (Math.random() < 0.12) sparks(g, p, 0.4, MOON, 1.4);
      });
    },
    () => {
      h.buff.hunt = 0;
      s.forEach((o) => o.gone());
    },
  );
  yield* tail(h, 0.2, 0.8);
};

Object.assign(MOVES, {
  ...Object.fromEntries(Object.keys(SHOTS).map((k) => [k, plain(k)])),
  snapfan,
  longdraw,
  cluster,
  skyvolley,
  skewer,
  multishot,
  snare,
  firearrow,
  frostarrow,
  arrowrain,
  hopshot,
  thunderarrow,
  falcon,
  bramble,
  huntmark,
  ricochet,
  frostmine,
  stormbow,
  arrowstorm,
  skyfall,
  sunbow,
  wildhunt,
} satisfies Record<string, Move>);
for (const k in SHOTS) BASIC.add(k);
Object.assign(RANGE, { snare: 6, frostmine: 6, arrowrain: 9, bramble: 8.5, huntmark: 11 });
