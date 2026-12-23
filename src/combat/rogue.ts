import * as THREE from 'three';
import { clamp, part, rnd } from '../engine/util';
import { ghostMat } from '../engine/materials';
import { LAYER } from '../engine/globals';
import type { ClipName } from '../entities/anim';
import type { Enemy } from '../entities/enemy';
import { DISC, SHAPE } from '../fx/fx';
import { ORB } from '../fx/orbs';
import type { Game } from '../game/game';
import type { Hero, Move } from '../game/hero';
import { heightAt } from '../world/terrain';
import { BASIC, cast, crop, full, fwd, hvy, MOVES, paint, pow, puff, RANGE, recover, slowDown, tail, until, wide } from './actions';
import { cloud, gain, smoke, spend, veil } from './classes';
import type { Hit } from './combat';
import { beat, bow, chest, col, during, merged, near, on, pillar, sparks, thing, v3, vec } from './spells';
import { weapon } from './weapons';

/** Everything the rogue does. Quick cuts gather, a finisher spends, and between them there is mostly smoke. */
const CRIMSON = [2.8, 0.5, 0.8] as [number, number, number],
  SHADE = [1.9, 0.8, 3] as [number, number, number];
const size = (h: Hero, id: string) => wide(h, id) * (h.sheet?.blast ?? 1);

// ------------------------------------------------------------------ plain cuts
interface Cut {
  clip: ClipName;
  /** When it hits, and when the next one may start. */
  at: number[];
  next: number;
  T: number;
  reach: number;
  half: number;
  mul: number;
  kb: number;
  po: number;
  lunge: number;
  cut: Hit['cut'];
  arc: [number, number, number][];
}
const CUTS: Record<string, Cut> = {
  cutR: {
    clip: 'cutR',
    at: [0.12],
    next: 0.2,
    T: 0.32,
    reach: 2.05,
    half: 1.3,
    mul: 0.82,
    kb: 3,
    po: 0.8,
    lunge: 4.2,
    cut: 'h',
    arc: [[-1.6, 1.5, -0.25]],
  },
  cutL: {
    clip: 'cutL',
    at: [0.12],
    next: 0.2,
    T: 0.32,
    reach: 2.05,
    half: 1.3,
    mul: 0.82,
    kb: 3,
    po: 0.8,
    lunge: 4.2,
    cut: 'd',
    arc: [[1.6, -1.5, 0.3]],
  },
  stabR: {
    clip: 'stabR',
    at: [0.11],
    next: 0.19,
    T: 0.3,
    reach: 2.5,
    half: 0.55,
    mul: 1.05,
    kb: 5,
    po: 1,
    lunge: 7,
    cut: 'h',
    arc: [[-0.5, 0.5, 0.1]],
  },
  stabL: {
    clip: 'stabL',
    at: [0.11],
    next: 0.19,
    T: 0.3,
    reach: 2.5,
    half: 0.55,
    mul: 1.05,
    kb: 5,
    po: 1,
    lunge: 7,
    cut: 'h',
    arc: [[0.5, -0.5, -0.1]],
  },
  crosscut: {
    clip: 'cross',
    at: [0.16, 0.22],
    next: 0.31,
    T: 0.42,
    reach: 2.25,
    half: 1.1,
    mul: 0.82,
    kb: 5,
    po: 1.1,
    lunge: 5,
    cut: 'd',
    arc: [
      [-1.6, 1.6, 0.75],
      [1.6, -1.6, -0.75],
    ],
  },
  twirl: {
    clip: 'twirl',
    at: [0.14, 0.22, 0.3],
    next: 0.4,
    T: 0.5,
    reach: 2.2,
    half: 3.2,
    mul: 0.55,
    kb: 4,
    po: 1,
    lunge: 3,
    cut: 'h',
    arc: [
      [-2.6, 1.4, 0.1],
      [-0.6, 3.2, -0.1],
      [1.4, 5, 0.05],
    ],
  },
};
const cut = (name: string): Move =>
  function* (h, g, a) {
    const A = CUTS[name],
      W = weapon(h),
      R = A.reach * W.reach;
    h.face = a.f;
    h.model.play(A.clip, a.sp);
    let L = A.lunge;
    if (near(g, h.pos, 0.95).length) L *= 0.2;
    if (h.mine) h.vel.set(Math.sin(a.f) * L, 0, Math.cos(a.f) * L);
    let n = 0,
      got = false;
    if (h.buff.ember > 0 && ++h.sunN % 3 === 0)
      g.combat.later(0.12, () =>
        bow(g, h, a.f, pow(h, 'emberblades', { kb: 5, po: 1.4, cut: 'h', stop: 0.02, shake: 3, st: { burn: 3 } }), [2.8, 1, 0.2]),
      );
    for (let t = 0; t < A.T;) {
      t += h.dt * a.sp;
      slowDown(h, 8);
      h.trail = t > A.at[0] - 0.05 && t < A.at[A.at.length - 1] + 0.06;
      h.steer = t > A.next ? 0.45 : 0.2;
      while (n < A.at.length && t >= A.at[n]) {
        const [a0, a1, roll] = A.arc[n],
          set = new Set<unknown>();
        g.snd.play('swing', h.mine ? 0.8 : 0.4, W.pitch * (1 + n * 0.1));
        g.fx.slashes.add(h.pos, h.face, 0.85 + n * 0.08, {
          a0,
          a1,
          roll,
          r0: 0.45,
          r1: R + 0.25,
          dur: 0.17,
          col: paint(h, g, 0.65),
          follow: h.pos,
        });
        if (!n) crop(g, h, R, A.half);
        g.combat.arc(
          h,
          R,
          A.half,
          h.face,
          {
            mul: A.mul * W.mul,
            el: 'phys',
            kb: A.kb * W.kb,
            po: A.po,
            cut: A.cut,
            basic: true,
            stop: 0.032 * W.stop,
            shake: 2 * W.shake,
            st: a.n === 3 ? { stun: 0.2 } : {},
          },
          set,
        );
        // One cut for each blow, however many it meets
        if (!got && [...set].some((e) => (e as Enemy).def)) {
          got = true;
          gain(h, g);
        }
        n++;
      }
      if (t > A.next) h.open = true;
      if (t > A.next + 0.04) h.loose = true;
      yield;
    }
  };

/** Out of a dash: straight through, blade first. */
const lungecut: Move = function* (h, g, a) {
  const W = weapon(h),
    set = new Set<unknown>();
  h.face = a.f;
  h.solid = false;
  h.model.play('lunge');
  g.snd.play('thrust', h.mine ? 1 : 0.5, 1.2);
  if (h.mine) h.inv = Math.max(h.inv, 0.12);
  yield* until(h, 0.17, () => {
    h.trail = true;
    if (h.mine) h.vel.set(Math.sin(a.f) * 18, 0, Math.cos(a.f) * 18);
    if (Math.random() < h.dt * 70) h.ghosts.snap();
    g.combat.arc(
      h,
      1.75,
      1.6,
      h.face,
      { mul: 1.7 * W.mul, el: 'phys', kb: 4, cut: 'h', basic: true, dash: true, po: 1.4, stop: 0.04, shake: 3 },
      set,
    );
  });
  if ([...set].some((e) => (e as Enemy).def)) gain(h, g, 2);
  h.solid = true;
  if (h.mine) h.vel.multiplyScalar(0.3);
  g.fx.slashes.add(h.pos, h.face, 0.85, {
    a0: -1.2,
    a1: 1.8,
    roll: -0.1,
    r0: 0.4,
    r1: 2.3,
    dur: 0.25,
    col: paint(h, g, 0.9),
    follow: h.pos,
  });
  yield* recover(h, 0.2);
};

// ------------------------------------------------------------------ finishers
/** Runs a finisher once, or three times over with the talent at the bottom of the tree. */
const finish = (h: Hero, g: Game, n: number, go: (k: number, i: number) => void) => {
  const p = spend(h, g),
    k = 1 + p * 0.22;
  if (p) {
    g.pop(h.pos, `${p} CUTS`, '#ff7a9a', 1 + p * 0.07);
    g.fx.disc(DISC.RAYS, h.pos, 1.6 + p * 0.3, 0.3, col(CRIMSON, 0.4 + p * 0.1));
  }
  go(k, 0);
  if (p >= 5 && h.sheet?.t('deathdance'))
    for (const i of [1, 2])
      g.combat.later(i * 0.13, () => {
        if (!h.alive) return;
        h.finAt = g.time;
        h.ghosts.snap();
        go(k * 0.5, i);
      });
  full(h, g, n, fwd(h, 1.1));
};
/** Both blades in, and out again to the sides. */
const gut: Move = function* (h, g, a) {
  const R = 2.3 + a.n * 0.12;
  h.face = a.f;
  h.model.play('gut', a.sp);
  h.guard = 0.75;
  g.snd.play('thrust', 1, 0.8);
  if (h.mine) h.vel.set(Math.sin(a.f) * (7 + a.n * 2), 0, Math.cos(a.f) * (7 + a.n * 2));
  yield* until(h, 0.12 / a.sp, () => slowDown(h, 5));
  finish(h, g, a.n, (k, i) => {
    g.snd.play('slash', 0.9, 0.8 + i * 0.15);
    for (const s of [-1, 1])
      g.fx.slashes.add(h.pos, h.face, 0.9, {
        a0: s * 0.1,
        a1: s * 2,
        roll: s * 0.35 + i * 0.3,
        r0: 0.4,
        r1: R + 0.4,
        dur: 0.3,
        col: paint(h, g, 0.95),
      });
    g.combat.arc(
      h,
      R,
      0.95,
      h.face,
      hvy(h, a.n, 2.35 * k, { kb: 9, cut: 'd', stop: 0.09, shake: 7, po: 2.6, st: { bleed: 4, stun: 0.3 } }),
    );
  });
  h.trail = true;
  yield* recover(h, 0.36 / a.sp);
};
/** Round and round, for when there are many. */
const pirouette: Move = function* (h, g, a) {
  const R = 2.5 + a.n * 0.15;
  h.face = a.f;
  h.model.play('twirl', 1.1 * a.sp);
  h.guard = 0.7;
  yield* until(h, 0.1 / a.sp);
  finish(h, g, a.n, (k, i) => {
    g.snd.play('whirl', 1, 1.2 + i * 0.15);
    for (const o of [0, 0.35])
      g.fx.slashes.add(h.pos, h.face + i, 0.7 + o, {
        a0: -3,
        a1: 3,
        roll: 0.12 - o * 0.6,
        r0: 0.6,
        r1: R + 0.3,
        dur: 0.34,
        col: paint(h, g, 0.7),
      });
    g.combat.arc(h, R, 4, h.face, hvy(h, a.n, 1.65 * k, { kb: 11, cut: 'h', stop: 0.07, shake: 6, po: 2.4, st: { bleed: 3 } }));
  });
  yield* until(h, 0.22 / a.sp, () => {
    h.trail = true;
    h.steer = 0.4;
  });
  yield* recover(h, 0.26 / a.sp);
};
/** Over the enemy, and down behind it. */
function* vault(h: Hero, g: Game, e: Enemy | undefined, a: { f: number; tx: number; tz: number }, T: number, up: number) {
  const from = h.pos.clone(),
    b = e ? Math.atan2(e.pos.x - from.x, e.pos.z - from.z) : a.f,
    to = e ? v3(e.pos.x + Math.sin(b) * (e.r + 0.75), 0, e.pos.z + Math.cos(b) * (e.r + 0.75)) : v3(a.tx, 0, a.tz);
  g.map.bar(from, to);
  g.map.collide(to, 0.4, 0.7);
  h.face = b;
  h.solid = false;
  if (h.mine) h.inv = Math.max(h.inv, T + 0.12);
  g.snd.play('dash', 0.8, 1.2);
  smoke(g, h.pos, 6, 0.6);
  yield* until(h, T, (t) => {
    const u = clamp(t / T, 0, 1),
      q = u * u * (3 - 2 * u);
    h.trail = u > 0.5;
    if (h.mine) {
      h.vel.set(0, 0, 0);
      h.pos.x = from.x + (to.x - from.x) * q;
      h.pos.z = from.z + (to.z - from.z) * q;
    }
    h.model.lift = Math.sin(u * Math.PI) * up;
    if (Math.random() < h.dt * 40) h.ghosts.snap();
  });
  h.model.lift = 0;
  h.solid = true;
  h.face = e ? Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z) : b;
}
const plunge: Move = function* (h, g, a) {
  const e = near(g, { x: a.tx, z: a.tz }, 1.6)[0] ?? near(g, h.pos, 4.6)[0];
  h.model.play('pounce', 1.24);
  yield* vault(h, g, e, a, 0.34, 1.7);
  yield* until(h, 0.04);
  finish(h, g, a.n, (k, i) => {
    const p = fwd(h, 1);
    g.snd.play('slam', 0.6, 1.4 + i * 0.1);
    g.fx.slashes.add(h.pos, h.face, 0.9, { a0: 2.3, a1: -0.5, roll: 1.45 - i * 0.5, r0: 0.4, r1: 2.6, dur: 0.24, col: paint(h, g, 0.95) });
    g.fx.disc(DISC.CRACK, p, 1.5, 1.3, col(CRIMSON, 0.7));
    g.combat.blast(
      h,
      p.x,
      p.z,
      1.5,
      hvy(h, a.n, 1.95 * k, { kb: 6, cut: 'v', stop: 0.1, shake: 8, po: 3, back: true, st: { stun: 0.5, bleed: 3 } }),
    );
  });
  yield* recover(h, 0.32 / a.sp);
};

// ------------------------------------------------------------------ knives in the air
const knife = (
  g: Game,
  h: Hero,
  p: THREE.Vector3,
  a: number,
  hit: Hit,
  o: { home?: number; life?: number; sp?: number; pierce?: number; size?: number; pts?: number } = {},
) =>
  g.combat.shot(h, {
    x: p.x,
    y: p.y,
    z: p.z,
    a,
    sp: o.sp ?? 21,
    r: 0.32,
    life: o.life ?? 0.4,
    home: o.home,
    pierce: o.pierce,
    size: o.size,
    look: 'knife',
    hit,
    onHit: (e) => e && o.pts && gain(h, g, o.pts),
  });
const hand = (h: Hero, d = 0.4) => fwd(h, d).setY(h.pos.y + 1);
const fan: Move = function* (h, g, a) {
  cast(h, 'fan', a.f, 1.25);
  yield* until(h, 0.16);
  g.snd.play('thrust', 1, 1.3);
  g.snd.play('whirl', 0.5, 1.4);
  g.fx.disc(DISC.RAYS, h.pos, 2.4, 0.25, paint(h, g, 0.8));
  for (let i = 0; i < 9; i++)
    knife(g, h, hand(h), a.f + (i - 4) * 0.23, pow(h, 'fan', { kb: 3, po: 0.8, stop: 0.015, shake: 2 }), { pierce: 1, pts: 0.34 });
  yield* tail(h, 0.26, 0.6);
};
const pounce: Move = function* (h, g, a) {
  const e = near(g, { x: a.tx, z: a.tz }, 1.8)[0] ?? near(g, h.pos, 7)[0];
  h.model.play('pounce', 1.2);
  yield* vault(h, g, e, a, 0.36, 2);
  const p = fwd(h, 1);
  g.snd.play('slash', 1, 0.8);
  g.fx.slashes.add(h.pos, h.face, 0.9, { a0: -1.8, a1: 1.8, roll: 0.6, r0: 0.4, r1: 2.6, dur: 0.26, col: col(CRIMSON) });
  g.fx.slashes.add(h.pos, h.face, 0.9, { a0: 1.8, a1: -1.8, roll: -0.6, r0: 0.4, r1: 2.6, dur: 0.3, col: col(CRIMSON) });
  puff(g, h.pos, 8, 2);
  g.combat.blast(h, p.x, p.z, 1.6, pow(h, 'pounce', { kb: 5, cut: 'd', stop: 0.09, shake: 7, po: 3, back: true, st: { stun: 0.6 } }));
  gain(h, g, 2);
  yield* tail(h, 0.26, 0.4);
};
const smokebomb: Move = function* (h, g) {
  h.model.play('vanish');
  if (h.mine) h.inv = Math.max(h.inv, 0.35);
  yield* until(h, 0.16);
  const p = h.pos.clone();
  g.snd.play('steam', 0.7, 1.3);
  veil(g, h, 3 + (h.sheet?.t('longveil') ?? 0));
  smoke(g, p, 34, 1.7);
  g.fx.disc(DISC.SWIRL, p, 3.2, 1.4, col(SHADE, 0.5));
  g.combat.blast(h, p.x, p.z, 3.1, pow(h, 'smoke', { kb: 4, po: 1.5, stop: 0.03, shake: 4, st: { stun: 0.7, slow: 2 } }));
  during(g, 2.6, (t, dt) => {
    if (Math.random() < dt * 22)
      g.fx.parts.add({
        x: p.x + rnd(-1.8, 1.8),
        y: p.y + rnd(0.1, 0.5),
        z: p.z + rnd(-1.8, 1.8),
        vy: 0.4,
        life: 1.2,
        s0: 0.7,
        s1: 1.7,
        shape: SHAPE.PUFF,
        add: 0,
        r: 0.13,
        g: 0.1,
        b: 0.2,
        a: 0.42 * (1 - t / 2.6),
      });
  });
  yield* tail(h, 0.2, 0.9);
};
/** A bottle or bomb on its way through the air. */
const lob = (g: Game, from: THREE.Vector3, to: THREE.Vector3, T: number, c: [number, number, number], land: () => void) => {
  const p = from.clone();
  during(
    g,
    T,
    (t) => {
      const u = t / T;
      p.lerpVectors(from, to, u).setY(from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * 2.2);
      g.fx.orbs.keep(p, { kind: ORB.MAGIC, x: p.x, y: p.y, z: p.z, size: 0.24, col: c });
      sparks(g, p, 0.1, c, 0.6);
    },
    land,
  );
};
const venom: Move = function* (h, g, a) {
  cast(h, 'fling', a.f);
  yield* until(h, 0.15);
  g.snd.play('dash', 0.6, 1.6);
  const p = on(a.tx, a.tz),
    R = 2.5 * size(h, 'venom'),
    hit = pow(h, 'venom');
  lob(g, hand(h), p, 0.4, [0.8, 2.6, 0.5], () => {
    g.snd.play('shatter', 0.7, 1.4);
    g.snd.play('poison', 1);
    g.fx.parts.burst(26, p.clone().setY(p.y + 0.4), 4.5, 3.5, {
      life: 0.8,
      grav: 6,
      s0: 0.2,
      s1: 0.05,
      shape: SHAPE.GLOW,
      r: 0.6,
      g: 1.9,
      b: 0.3,
    });
    cloud(g, h, p.x, p.z, R, 5, hit.mul);
    g.combat.blast(h, p.x, p.z, R, { ...hit, kb: 2, po: 0.6, stop: 0.02, shake: 3 });
  });
  yield* tail(h, 0.24, 0.6);
};
const hook: Move = function* (h, g, a) {
  cast(h, 'fling', a.f);
  yield* until(h, 0.13);
  g.snd.play('chain', 1);
  const list = near(g, h.pos, 8.5).filter((e) => {
      const d = Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z) - a.f;
      return Math.cos(d) > 0.92;
    }),
    e = list[0],
    end = e ? chest(e) : fwd(h, 7).setY(h.pos.y + 0.8),
    la = g.fx.laser(col([1.5, 1.4, 1.3]), 0.09);
  during(
    g,
    0.36,
    (t) => {
      la.a.copy(hand(h));
      const u = t < 0.1 ? t / 0.1 : 1;
      la.b.lerpVectors(la.a, e && !e.dead ? chest(e) : end, e ? u : u * (1 - Math.max(0, t - 0.15) * 4));
    },
    () => g.fx.drop(la),
  );
  yield* until(h, 0.1);
  if (e) {
    const L = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) || 1;
    g.combat.deal(
      h,
      e,
      pow(h, 'hook', { kb: 0, po: 3, cut: 'h', stop: 0.06, shake: 6, st: { pull: 26, stun: 1.1, sunder: 6 } }),
      (e.pos.x - h.pos.x) / L,
      (e.pos.z - h.pos.z) / L,
    );
    gain(h, g, 1);
    if (e.def.boss && h.mine) h.vel.set(Math.sin(a.f) * Math.min(22, L * 5), 0, Math.cos(a.f) * Math.min(22, L * 5));
  }
  yield* tail(h, 0.24, 0.5);
};
const rimeknives: Move = function* (h, g, a) {
  cast(h, 'fling', a.f, 1.1);
  yield* until(h, 0.13);
  g.snd.play('ice', 0.9, 1.4);
  for (let i = 0; i < 7; i++)
    g.combat.later(i * 0.035, () =>
      g.combat.shot(h, {
        x: h.pos.x,
        y: h.pos.y + 1.1,
        z: h.pos.z,
        a: h.face + (i - 3) * 0.32,
        sp: 17,
        r: 0.32,
        life: 0.9,
        home: 7,
        look: 'shard',
        hit: pow(h, 'rimeknives', { kb: 2, po: 0.8, stop: 0.015, shake: 2, st: { chill: 0.5 } }),
      }),
    );
  yield* tail(h, 0.26, 0.6);
};
let SPIKES: THREE.BufferGeometry | null = null;
/** A disc of small iron spikes, one metre wide. */
const spikes = () =>
  (SPIKES ??= merged(
    ...Array.from({ length: 40 }, (_, i) => {
      const a = i * 2.4,
        d = Math.sqrt((i + 0.5) / 40);
      return part(
        new THREE.TetrahedronGeometry(0.075)
          .rotateX(i)
          .rotateY(i * 1.7)
          .scale(1, 1.7, 1)
          .translate(Math.cos(a) * d, 0.04, Math.sin(a) * d),
        i % 5 ? '#aeb6c4' : '#d85a6a',
        { metal: 1, flat: true },
      );
    }),
  ));
const caltrops: Move = function* (h, g, a) {
  cast(h, 'fling', a.f);
  yield* until(h, 0.14);
  const p = on(a.tx, a.tz),
    R = 2.7 * size(h, 'caltrops'),
    o = thing(g, spikes());
  g.snd.play('coin', 0.8, 0.7);
  g.snd.play('equipmetal', 0.5, 1.4);
  g.fx.disc(DISC.RING, p, R, 0.4, col(CRIMSON, 0.7));
  const bite = beat(0.45, () =>
    g.combat.blast(
      h,
      p.x,
      p.z,
      R,
      pow(h, 'caltrops', { kb: 0, po: 0.4, stop: 0, shake: 0, quiet: true, trap: true, st: { slow: 0.9, bleed: 2.5 } }),
    ),
  );
  during(
    g,
    6,
    (t, dt) => {
      const k = Math.min(1, t * 6, (6 - t) * 4);
      o.m.position.copy(p).setY(p.y + 0.02);
      o.m.scale.set(R * Math.min(1, t * 6), 1.6 * k, R * Math.min(1, t * 6));
      bite(dt);
    },
    o.gone,
  );
  yield* tail(h, 0.24, 0.6);
};
const firebombs: Move = function* (h, g, a) {
  cast(h, 'fan', a.f, 1.3);
  yield* until(h, 0.15);
  g.snd.play('fire', 0.8, 1.3);
  const R = 1.9 * (h.sheet?.blast ?? 1);
  for (let i = 0; i < 5; i++)
    g.combat.shot(h, {
      x: h.pos.x,
      y: h.pos.y + 1,
      z: h.pos.z,
      a: a.f + (i - 2) * 0.3,
      sp: 8.5 + (i % 2) * 2,
      r: 0.35,
      life: 0.95 + (i % 2) * 0.12,
      grav: 24,
      hop: 5.5,
      look: 'fire',
      size: 1.1,
      blast: R,
      hit: pow(h, 'firebombs', { kb: 6, po: 1.8, stop: 0.03, shake: 5, st: { burn: 3 } }),
    });
  yield* tail(h, 0.28, 0.6);
};
/** From one to the next as a line of lightning. */
const stormstep: Move = function* (h, g, a) {
  h.face = a.f;
  h.solid = false;
  const seen = new Set<Enemy>();
  let any = false;
  for (let i = 0; i < 6; i++) {
    const e = near(g, h.pos, 6.5).find((o) => !seen.has(o) && !o.dead);
    if (!e) break;
    any = true;
    seen.add(e);
    const from = h.pos.clone().setY(h.pos.y + 0.9),
      b = Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z),
      d = e.r + 0.8;
    h.ghosts.snap();
    if (h.mine) {
      h.inv = Math.max(h.inv, 0.4);
      h.pos.set(e.pos.x + Math.sin(b) * d, 0, e.pos.z + Math.cos(b) * d);
      g.map.collide(h.pos, h.r, 0.7);
      h.pos.y = heightAt(h.pos.x, h.pos.z);
      h.vel.set(0, 0, 0);
    }
    h.face = b;
    h.model.play(i % 2 ? 'cutL' : 'cutR', 1.8);
    g.combat.bolt(from, v3(e.pos.x + Math.sin(b) * d, from.y, e.pos.z + Math.cos(b) * d));
    g.snd.play('zap', 0.9, 1 + i * 0.1);
    g.fx.flash(chest(e), 4, 0.2, [1.4, 1.6, 4]);
    g.fx.slashes.add(e.pos, b, 0.9, {
      a0: -1.7,
      a1: 1.7,
      roll: i % 2 ? 0.6 : -0.6,
      r0: 0.2,
      r1: 1.9,
      dur: 0.24,
      col: col([1.4, 1.6, 3.8]),
    });
    g.combat.deal(
      h,
      e,
      pow(h, 'stormstep', { kb: 3, po: 2, cut: 'd', stop: 0.035, shake: 4, st: { shock: 4, stun: 0.4 } }),
      Math.sin(b),
      Math.cos(b),
    );
    yield* until(h, 0.085);
  }
  if (!any) {
    h.model.play('dash');
    g.snd.play('zap', 0.7);
    yield* until(h, 0.17, () => {
      if (h.mine) h.vel.set(Math.sin(a.f) * 24, 0, Math.cos(a.f) * 24);
      h.ghosts.snap();
    });
    if (h.mine) h.vel.multiplyScalar(0.2);
  }
  h.solid = true;
  yield* tail(h, 0.18, 0.7);
};
/** A copy of the hero made of light, frozen in the pose of the moment. Shares its shader with the trail of a dash. */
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
const double: Move = function* (h, g) {
  cast(h, 'vanish', h.face, 1.2);
  yield* until(h, 0.14);
  const p = h.pos.clone(),
    T = 4,
    o = shade(g, h, new THREE.Color('#b060ff'));
  g.snd.play('summon', 0.8, 1.2);
  smoke(g, p, 8, 0.8);
  h.decoy.copy(p);
  h.buff.lure = T;
  g.fx.disc(DISC.SWIRL, p, 1.5, T, col(SHADE, 0.6));
  if (h.mine) h.vel.set(-Math.sin(h.face) * 9, 0, -Math.cos(h.face) * 9);
  during(
    g,
    T,
    (t) => {
      o.k(0.55 + Math.sin(t * 9) * 0.12);
      if (Math.random() < 0.3) sparks(g, p, 0.6, SHADE, 1.6);
      g.fx.light(p.clone().setY(p.y + 1), 4, vec([1.4, 0.5, 2.4]), 12);
    },
    () => {
      o.gone();
      if (g.mode !== 'run') return;
      g.combat.boom(p, 3.2, 'arcane', 1.3);
      g.combat.blast(
        h,
        p.x,
        p.z,
        3.4 * (h.sheet?.blast ?? 1),
        pow(h, 'double', { kb: 11, up: 4, po: 4, stop: 0.08, shake: 9, st: { stun: 0.5 } }),
      );
    },
  );
  yield* tail(h, 0.24, 0.8);
};
const deathmark: Move = function* (h, g, a) {
  cast(h, 'fling', a.f);
  yield* until(h, 0.12);
  const e = near(g, { x: a.tx, z: a.tz }, 2)[0] ?? near(g, h.pos, 9)[0];
  if (e) {
    g.snd.play('syn', 0.8, 0.7);
    h.mark = e.id;
    h.markT = 5.1;
    h.tally = 0;
    const L = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) || 1,
      hit = pow(h, 'deathmark', { kb: 2, po: 1, cut: 'h', stop: 0.05, shake: 4 });
    g.combat.bolt(hand(h), chest(e), CRIMSON);
    g.fx.disc(DISC.RUNE, e.pos, e.r + 0.9, 5, col(CRIMSON, 0.8), { follow: e.pos });
    g.combat.deal(h, e, hit, (e.pos.x - h.pos.x) / L, (e.pos.z - h.pos.z) / L);
    g.combat.later(5, () => {
      h.markT = 0;
      if (e.dead || !h.alive) return;
      g.snd.play('execute', 1, 0.9);
      for (let i = 0; i < 4; i++)
        g.fx.slashes.add(e.pos, i * 1.6, 0.9, {
          a0: -1.8,
          a1: 1.8,
          roll: rnd(-0.8, 0.8),
          r0: 0.2,
          r1: e.r + 2,
          dur: 0.35,
          col: col(CRIMSON),
        });
      g.fx.disc(DISC.RAYS, e.pos, e.r + 3, 0.5, col(CRIMSON));
      if (h.tally > 0)
        g.combat.deal(
          h,
          e,
          { mul: 1, flat: h.tally * 0.33 * (hit.mul / 1.2), el: 'phys', kb: 5, po: 5, cut: 'd', stop: 0.12, shake: 10 },
          0,
          1,
        );
    });
  }
  yield* tail(h, 0.22, 0.6);
};
let WHEEL: THREE.BufferGeometry | null = null;
const wheel = () =>
  (WHEEL ??= merged(
    part(new THREE.TorusGeometry(0.34, 0.05, 5, 20).rotateX(1.571), '#c4ccd8', { metal: 1 }),
    ...Array.from({ length: 6 }, (_, i) =>
      part(
        new THREE.ConeGeometry(0.1, 0.4, 3)
          .rotateZ(-1.9)
          .translate(0.5, 0, 0)
          .rotateY(i * 1.047),
        '#e8ecf4',
        { metal: 1, flat: true, emis: 0.25 },
      ),
    ),
  ));
const chakram: Move = function* (h, g, a) {
  cast(h, 'fling', a.f);
  yield* until(h, 0.14);
  const o = thing(g, wheel()),
    K = size(h, 'chakram'),
    p = hand(h, 0.6),
    // It stops over the first enemy in the way, or where there is none, six metres out
    first = near(g, h.pos, 6).find((e) => Math.cos(Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z) - a.f) > 0.86),
    far = first ? Math.max(1.5, first.dist(h.pos)) : 6;
  g.snd.play('whirl', 1, 1.5);
  let back = 0;
  const from = p.clone(),
    hum = beat(0.3, () => g.snd.play('whirl', 0.4, 1.7)),
    arcs = beat(0.07, () =>
      g.fx.slashes.add(p, rnd(6.28), 0, {
        a0: -1.6,
        a1: 1.6,
        r0: 0.35 * K,
        r1: 1.15 * K,
        dur: 0.14,
        col: col([1.7, 1.5, 1.9], 0.6),
        follow: p,
      }),
    ),
    bite = beat(0.16, () =>
      g.combat.blast(h, p.x, p.z, 1.15 * K, pow(h, 'chakram', { kb: 1.5, po: 0.7, cut: 'h', stop: 0.012, shake: 2 })),
    );
  during(
    g,
    3.4,
    (t, dt) => {
      if (t < 0.4)
        p.set(from.x + Math.sin(a.f) * far * Math.sin((t / 0.4) * 1.571), 0, from.z + Math.cos(a.f) * far * Math.sin((t / 0.4) * 1.571));
      else if (t > 1.7) {
        back += dt * 26;
        const dx = h.pos.x - p.x,
          dz = h.pos.z - p.z,
          L = Math.hypot(dx, dz);
        if (L < 0.7) return false;
        p.x += (dx / L) * Math.min(L, back * dt);
        p.z += (dz / L) * Math.min(L, back * dt);
      }
      p.y = heightAt(p.x, p.z) + 0.85;
      o.m.position.copy(p);
      o.m.scale.setScalar(K);
      o.m.rotation.y = t * 26;
      arcs(dt);
      bite(dt);
      hum(dt);
    },
    o.gone,
  );
  yield* tail(h, 0.24, 0.7);
};
const tripwire: Move = function* (h, g, a) {
  cast(h, 'plant', a.f, 1.3);
  yield* until(h, 0.22);
  const c = on(a.tx, a.tz),
    sx = Math.cos(a.f) * 2.9,
    sz = -Math.sin(a.f) * 2.9,
    p = [on(c.x + sx, c.z + sz), on(c.x - sx, c.z - sz)],
    posts = p.map((q) => {
      const o = thing(g, wheelpost());
      o.m.position.copy(q);
      return o;
    }),
    A = p[0].clone().setY(p[0].y + 1),
    B = p[1].clone().setY(p[1].y + 1),
    dir = Math.atan2(B.x - A.x, B.z - A.z),
    T = 7;
  g.snd.play('zap', 1, 0.7);
  const spark = beat(0.09, () => g.fx.zaps.add(A, B, col([1.3, 1.6, 3.6], 0.9), 0.07, 0.14)),
    bite = beat(0.35, () =>
      g.combat.line(
        h,
        A.x,
        A.z,
        dir,
        A.distanceTo(B),
        0.8,
        pow(h, 'tripwire', { kb: 3, po: 1.2, stop: 0.01, shake: 2, trap: true, st: { shock: 4, stun: 0.45 } }),
      ),
    );
  during(
    g,
    T,
    (t, dt) => {
      posts.forEach((o) => o.m.scale.setScalar(Math.min(1, t * 7, (T - t) * 5)));
      spark(dt);
      bite(dt);
      g.fx.light(c.clone().setY(c.y + 1), 5, vec([0.7, 0.9, 2.4]), 16);
    },
    () => posts.forEach((o) => o.gone()),
  );
  yield* tail(h, 0.26, 0.5);
};
let POST: THREE.BufferGeometry | null = null;
const wheelpost = () =>
  (POST ??= merged(
    part(new THREE.CylinderGeometry(0.035, 0.05, 1.05, 6).translate(0, 0.5, 0), '#5a4a3a', { flat: true }),
    part(new THREE.OctahedronGeometry(0.12).scale(1, 1.6, 1).translate(0, 1.12, 0), '#a8c0ff', { flat: true, emis: 1.4 }),
  ));
const phantoms: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.6);
  yield* until(h, 0.18);
  g.snd.play('ghost', 0.8, 1.5);
  const N = 10;
  for (let i = 0; i < N; i++) {
    const b = (i / N) * 6.283,
      p = v3(h.pos.x + Math.sin(b) * 1.6, h.pos.y + 1.3 + (i % 3) * 0.3, h.pos.z + Math.cos(b) * 1.6);
    during(
      g,
      0.3 + i * 0.06,
      () => g.fx.orbs.keep(p, { kind: ORB.MAGIC, x: p.x, y: p.y, z: p.z, size: 0.2, col: SHADE }),
      () => {
        if (!h.alive) return;
        g.snd.play('thrust', 0.4, 1.4);
        const e = near(g, p, 10)[i % 3] ?? near(g, p, 10)[0];
        g.combat.shot(h, {
          x: p.x,
          y: p.y,
          z: p.z,
          a: e ? Math.atan2(e.pos.x - p.x, e.pos.z - p.z) : h.face,
          sp: 20,
          r: 0.35,
          life: 1.1,
          home: 8,
          tgt: e,
          look: 'knife',
          size: 1.4,
          pierce: 1,
          hit: pow(h, 'phantoms', { kb: 2, po: 1, stop: 0.015, shake: 2 }),
        });
      },
    );
  }
  yield* tail(h, 0.28, 0.7);
};
const emberblades: Move = function* (h, g) {
  h.model.play('shout', 1.5);
  yield* until(h, 0.18);
  h.buff.ember = 8;
  h.buff.rune = Math.max(h.buff.rune, 8);
  h.sunN = 2;
  g.snd.play('fire', 1, 1.1);
  g.fx.disc(DISC.SWIRL, h.pos, 2, 0.6, col([3, 1, 0.2]));
  g.combat.boom(h.pos.clone(), 1.8, 'fire', 0.6);
  for (let i = 0; i < 20; i++) sparks(g, h.pos, 0.8, [2.6, 0.9, 0.15], 4, SHAPE.FLAME);
  yield* tail(h, 0.14, 0.9);
};

// ------------------------------------------------------------------ the great ones
const thousand: Move = function* (h, g) {
  h.guard = 0;
  h.solid = false;
  if (h.mine) {
    h.inv = 2.6;
    h.vel.set(0, 0, 0);
    g.slowmo(0.45);
  }
  g.snd.play('ultcharge');
  h.model.play('vanish');
  g.cineZoom(0.92, 2.2);
  yield* until(h, 0.3);
  smoke(g, h.pos, 20, 1.2);
  const o = h.pos.clone(),
    slash = beat(0.052, (n) => {
      const list = near(g, o, 9.5),
        e = list[(n * 7) % Math.max(1, list.length)],
        p = e ? e.pos : v3(o.x + rnd(-5, 5), o.y, o.z + rnd(-5, 5)),
        b = rnd(6.28);
      g.snd.play('slash', 0.5, 0.9 + rnd(0.6));
      g.fx.slashes.add(p, b, rnd(0.5, 1.2), {
        a0: -1.4,
        a1: 1.4,
        roll: rnd(-1.2, 1.2),
        r0: 0.1,
        r1: rnd(2, 3.4),
        dur: 0.22,
        col: col(n % 3 ? CRIMSON : SHADE, 0.9),
      });
      if (e) {
        if (n % 2 === 0)
          g.combat.bolt(
            p.clone().setY(p.y + rnd(0.4, 1.4)),
            v3(p.x + Math.sin(b) * 3, p.y + 1, p.z + Math.cos(b) * 3),
            n % 3 ? CRIMSON : SHADE,
          );
        g.combat.deal(
          h,
          e,
          pow(h, 'thousand', { kb: 1, po: 1, cut: (['h', 'd', 'v'] as const)[n % 3], stop: 0.012, shake: 3, ult: 0 }),
          Math.sin(b),
          Math.cos(b),
        );
      }
    });
  yield* until(h, 1.75, () => {
    h.model.size = 0.02;
    slash(h.dt);
  });
  h.model.size = 1;
  h.solid = true;
  h.model.play('gut', 0.9);
  g.snd.play('execute', 1, 0.8);
  if (h.mine) g.pipe.flash = 0.25;
  smoke(g, h.pos, 14, 1);
  g.fx.disc(DISC.RAYS, h.pos, 9, 0.6, col(CRIMSON));
  g.shock(h.pos, 0.8);
  g.combat.blast(
    h,
    o.x,
    o.z,
    9.5,
    pow(h, 'thousand', { mul: pow(h, 'thousand').mul * 3.5, kb: 8, po: 6, cut: 'd', stop: 0.14, shake: 14, ult: 0, st: { bleed: 5 } }),
  );
  gain(h, g, 7);
  yield* tail(h, 0.34, 0.4);
};
const nightfall: Move = function* (h, g) {
  h.guard = 0;
  if (h.mine) {
    h.inv = 1;
    g.slowmo(0.5);
  }
  g.snd.play('ultcharge', 1, 0.8);
  h.model.play('raise', 1.2);
  g.cineZoom(1.1, 1.4);
  yield* until(h, 0.42);
  const T = 8;
  veil(g, h, T);
  h.buff.night = T;
  g.snd.play('doom', 0.7, 1.4);
  const p = h.pos.clone();
  g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 9, col: [1, 0.3, 2.2], life: 0.7, k: 1.1 });
  g.fx.disc(DISC.SWIRL, p, 9, 1.4, col(SHADE, 0.7));
  g.combat.blast(h, p.x, p.z, 9, pow(h, 'nightfall', { kb: 6, po: 4, stop: 0.09, shake: 9, ult: 0, st: { slow: 3, stun: 0.6 } }));
  const last = beat(0.5, () => h.decoy.copy(h.pos).add(v3(rnd(-3, 3), 0, rnd(-3, 3))));
  during(g, T, (t, dt) => {
    if (!h.alive) return false;
    last(dt);
    for (let i = 0; i < 2; i++)
      if (Math.random() < dt * 50) {
        const a = rnd(6.28),
          d = Math.sqrt(Math.random()) * 8;
        g.fx.parts.add({
          x: h.pos.x + Math.cos(a) * d,
          y: h.pos.y + rnd(0.1, 2.5),
          z: h.pos.z + Math.sin(a) * d,
          vy: 0.3,
          life: 1.1,
          s0: i ? 0.12 : 1.3,
          s1: i ? 0.03 : 2.4,
          shape: i ? SHAPE.SPARK : SHAPE.PUFF,
          add: i,
          r: i ? 1.6 : 0.05,
          g: i ? 1 : 0.03,
          b: i ? 2.8 : 0.12,
          a: 0.42 * Math.min(1, T - t),
        });
      }
  });
  yield* tail(h, 0.2, 0.8);
};
const execution: Move = function* (h, g, a) {
  h.guard = 0;
  h.solid = false;
  if (h.mine) {
    h.inv = 1.6;
    h.vel.set(0, 0, 0);
    g.slowmo(0.6);
  }
  g.snd.play('ultcharge', 1, 1.2);
  h.model.play('coil', 1, true);
  g.cineZoom(1.2, 1.2);
  const e = near(g, h.pos, 11).sort((p, q) => Number(!!q.def.boss) - Number(!!p.def.boss) || q.hp - p.hp)[0];
  if (e) g.fx.disc(DISC.RUNE, e.pos, e.r + 1.6, 1, col(CRIMSON), { follow: e.pos });
  yield* until(h, 0.4, () => sparks(g, h.pos, 1, CRIMSON, 3));
  h.model.play('pounce', 1.2);
  yield* vault(h, g, e, a, 0.34, 3.2);
  const p = e ? e.pos.clone() : fwd(h, 1),
    dx = Math.sin(h.face),
    dz = Math.cos(h.face);
  if (h.mine) g.pipe.flash = 0.4;
  g.snd.play('execute', 1, 0.7);
  g.snd.play('slam', 1);
  g.shock(p, 1);
  pillar(g, p, CRIMSON, 3.4, 11, 0.55);
  g.fx.disc(DISC.CRACK, p, 3.6, 2.6, col(CRIMSON));
  g.fx.disc(DISC.RAYS, p, 7, 0.6, col([3.2, 0.9, 1]));
  g.fx.chunks.burst(p, 20, 6, 10, 0.16);
  for (let i = 0; i < 6; i++)
    g.fx.slashes.add(p, i * 1.05, 1, { a0: -2, a1: 2, roll: rnd(-1.2, 1.2), r0: 0.2, r1: 3.6, dur: 0.4, col: col(CRIMSON) });
  if (e)
    g.combat.deal(
      h,
      e,
      pow(h, 'execution', { kb: 16, po: 14, cut: 'v', stop: 0.2, shake: 20, ult: 0, sure: true, back: true, st: { stun: 1.5, sunder: 8 } }),
      dx,
      dz,
    );
  g.combat.blast(
    h,
    p.x,
    p.z,
    3.6,
    pow(h, 'execution', { mul: pow(h, 'execution').mul * 0.2, kb: 11, up: 5, po: 5, stop: 0, shake: 5, ult: 0 }),
    new Set(e ? [e] : []),
  );
  h.solid = true;
  if (h.mine && e) g.combat.later(0.35, () => e.dead && (h.ult = Math.max(h.ult, 50)));
  yield* tail(h, 0.4, 0.3);
};

Object.assign(MOVES, {
  ...Object.fromEntries(Object.keys(CUTS).map((k) => [k, cut(k)])),
  lungecut,
  gut,
  pirouette,
  plunge,
  fan,
  pounce,
  smoke: smokebomb,
  venom,
  hook,
  rimeknives,
  caltrops,
  firebombs,
  stormstep,
  double,
  deathmark,
  chakram,
  tripwire,
  phantoms,
  emberblades,
  thousand,
  nightfall,
  execution,
} satisfies Record<string, Move>);
for (const k in CUTS) BASIC.add(k);
Object.assign(RANGE, { pounce: 7, venom: 8, caltrops: 6.5, deathmark: 9, tripwire: 6 });
