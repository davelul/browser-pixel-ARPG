import { clamp, rnd } from '../engine/util';
import type { Haz, HazCol } from '../combat/hazards';
import { aim, air, chase, D, ENEMIES, fw, hover, lob, THROWN, turn, type Arena, type Brain, type Enemy, type HeroRef } from './enemy';

/** The monsters of maps 6 to 10. They hit harder and work in combinations. */

type Extra = Partial<Haz>;
/** A cone in front, after a wind-up. */
const cone = (e: Enemy, w: Arena, d: number, r: number, arc: number, c: HazCol, m = 1, o: Extra = {}) =>
  w.cast({
    k: 'cone',
    src: e.id,
    x: e.pos.x,
    z: e.pos.z,
    a: e.face,
    arc,
    r: r * e.scale,
    d,
    dmg: e.dmg * m,
    c,
    ...o,
  } as Haz);
const strip = (e: Enemy, w: Arena, d: number, len: number, wide: number, c: HazCol, m = 1, o: Extra = {}) =>
  w.cast({
    k: 'strip',
    src: e.id,
    x: e.pos.x,
    z: e.pos.z,
    a: e.face,
    len,
    w: wide,
    d,
    dmg: e.dmg * m,
    c,
    ...o,
  } as Haz);
const shot = (e: Enemy, w: Arena, a: number, v: number, c: HazCol, m = 0.8, r = 0.2, y = 1) =>
  w.cast({
    k: 'shot',
    src: e.id,
    x: e.pos.x + Math.sin(a) * e.r,
    y: e.pos.y + y,
    z: e.pos.z + Math.cos(a) * e.r,
    vx: Math.sin(a) * v,
    vz: Math.cos(a) * v,
    r,
    life: 14 / v,
    dmg: e.dmg * m * THROWN,
    c,
  });
/** Lunge along the heading so that the body follows the blow. */
const push = (e: Enemy, v: number) => e.vel.set(Math.sin(e.face) * v, 0, Math.cos(e.face) * v);
/** Rush in a straight line for `len` metres. */
const rush = function* (e: Enemy, len: number, v: number): Brain {
  for (let q = 0; q < len; q += v * e.dt) {
    e.pos.x += Math.sin(e.face) * v * e.dt;
    e.pos.z += Math.cos(e.face) * v * e.dt;
    yield;
  }
};
/** Closes in, waits for its turn, and returns the target if it is still near enough. */
const ready = function* (e: Enemy, w: Arena, reach: number, T: number): Generator<number | void, HeroRef | null, void> {
  yield* chase(e, w, reach);
  yield* turn(e, w, T);
  const h = e.target(w);
  return h && e.dist(h.pos) < reach + e.r + 1.8 ? h : null;
};

Object.assign(ENEMIES, {
  // ---------------------------------------------------------------- 6. Rimfjellet
  rimling: D('Rimeling', 34, 12, 3.7, 12, 1.1, 0.34, 1.05, '#9adcff', 'mist', function* (e, w) {
    yield* hover(e, w, 2.6, 4.6, rnd(0.4, 1.1));
    if (e.cd > 0 || !w.token(e)) return;
    const h = e.target(w);
    if (!h) return;
    const T = 0.42 * fw(w);
    e.attacking = 1.1;
    e.act('atk', T);
    yield* aim(e, w, T * 0.4);
    const L = Math.min(4.4, e.dist(h.pos) + 0.8);
    strip(e, w, T * 0.6 + 0.24, L, 0.5, 'ice', 1, { hush: true });
    yield T * 0.6;
    e.leap(e.pos.x + Math.sin(e.face) * L, e.pos.z + Math.cos(e.face) * L, 0.3);
    yield* air(e);
    // and straight out again
    const b = e.ang(h.pos) + Math.PI + rnd(-0.7, 0.7);
    e.leap(e.pos.x + Math.sin(b) * 2.6, e.pos.z + Math.cos(b) * 2.6, 0.36);
    yield* air(e);
    e.cd = rnd(1.1, 2.1) / e.fast;
  }),
  yeti: D('Snow Troll', 145, 21, 1.6, 30, 3, 0.82, 2.3, '#d8ecff', 'mist', function* (e, w) {
    const h = e.target(w);
    if (!h) return void (yield 0.4);
    if (e.cd <= 0 && e.dist(h.pos) > 3.4 && e.dist(h.pos) < 9 && w.token(e)) {
      const T = 0.85 * fw(w),
        L = Math.min(9, e.dist(h.pos) + 2.4);
      e.attacking = 2;
      e.act('charge', T);
      w.sound('growl', 0.7, 0.6);
      yield* aim(e, w, T * 0.5);
      strip(e, w, T * 0.5 + 0.1, L, 0.95, 'ice', 1, { kb: 13 });
      yield T * 0.5;
      yield* rush(e, L, 13);
      e.cd = rnd(2, 3.2) / e.fast;
      yield 0.5;
      return;
    }
    const t = yield* ready(e, w, 1.7, 1.6);
    if (!t) return;
    const T = 0.9 * fw(w);
    e.act('slam', T);
    yield* aim(e, w, T * 0.4);
    w.cast({
      k: 'circle',
      src: e.id,
      x: e.pos.x + Math.sin(e.face) * 1.5,
      z: e.pos.z + Math.cos(e.face) * 1.5,
      r: 2.2 * e.scale,
      d: T * 0.6,
      dmg: e.dmg,
      c: 'ice',
      kb: 12,
    });
    yield T * 0.6;
    w.cast({
      k: 'ring',
      src: e.id,
      x: e.pos.x,
      z: e.pos.z,
      r: 5,
      sp: 6,
      dmg: e.dmg * 0.5,
      c: 'ice',
    });
    yield 0.9;
    e.cd = rnd(1.4, 2.4) / e.fast;
  }),
  isvette: D(
    'Ice Wisp',
    38,
    14,
    1.7,
    15,
    1.6,
    0.42,
    1.9,
    '#7fd8ff',
    'mist',
    function* (e, w) {
      yield* hover(e, w, 4.2, 7.6, rnd(0.8, 1.6));
      const h = e.target(w);
      if (!h || e.cd > 0 || !w.token(e)) return;
      if (e.dist(h.pos) < 2.9) {
        const T = 0.75 * fw(w);
        e.attacking = 1;
        e.act('spin', T);
        w.cast({
          k: 'circle',
          src: e.id,
          x: e.pos.x,
          z: e.pos.z,
          r: 2.6 * e.scale,
          d: T,
          dmg: e.dmg,
          c: 'ice',
          kb: 9,
        });
        yield T + 0.5;
      } else {
        const T = 0.6 * fw(w);
        e.attacking = 1.4;
        e.act('cast', T);
        w.sound('charge', 0.35, 1.5);
        yield* aim(e, w, T);
        for (let i = 0; i < (e.affix ? 6 : 4); i++) {
          shot(e, w, e.ang(h.pos) + rnd(-0.05, 0.05), 9, 'ice', 0.65, 0.16, 1.3);
          w.sound('fire', 0.25, 1.9);
          yield 0.13;
        }
      }
      e.cd = rnd(1.7, 2.8) / e.fast;
    },
    { fly: true },
  ),

  // ---------------------------------------------------------------- 7. Det druknede tempelet
  krabbe: D('Armored Crab', 95, 16, 2.1, 22, 2.2, 0.66, 1.1, '#e0704a', 'goo', function* (e, w) {
    // Sideways, always with the shell towards you
    const s = Math.random() < 0.5 ? 1 : -1;
    for (let t = 0, T = rnd(0.7, 1.5); t < T; t += e.dt) {
      const h = e.target(w);
      if (!h) return void (yield 0.4);
      const d = e.dist(h.pos);
      e.look(h.pos.x, h.pos.z, 4);
      e.go(e.ang(h.pos) + s * (d > 3.2 ? 0.85 : 1.6), 1);
      yield;
    }
    e.halt();
    const h = e.target(w);
    if (!h || e.cd > 0 || e.dist(h.pos) > 3.4 + e.r || !w.token(e)) return;
    e.attacking = 1.8;
    for (let i = 0; i < 2; i++) {
      const T = (i ? 0.38 : 0.62) * fw(w);
      e.act(i ? 'sweep' : 'atk', T);
      yield* aim(e, w, T * 0.3);
      cone(e, w, T * 0.7, 2.7, 0.8, 'sea', 0.9);
      yield T * 0.7;
      push(e, 5);
      yield 0.25;
    }
    e.act('stun', 0.01);
    yield 0.9;
    e.act('');
    e.cd = rnd(1.2, 2.2) / e.fast;
  }),
  manet: D(
    'Stinging Jelly',
    42,
    14,
    1.35,
    14,
    1.4,
    0.48,
    1.9,
    '#5ae8d0',
    'goo',
    function* (e, w) {
      const h = e.target(w);
      if (!h) return void (yield 0.4);
      for (let t = 0; t < 2.2 && e.dist(h.pos) > 2.2; t += e.dt) {
        e.look(h.pos.x, h.pos.z, 3);
        e.go(e.ang(h.pos), 0.7 + 0.6 * Math.max(0, Math.sin(t * 5)));
        yield;
      }
      e.halt();
      if (e.cd > 0 || !w.token(e)) return void (yield 0.2);
      const T = 0.85 * fw(w);
      e.attacking = T + 0.4;
      e.act('cast', T);
      w.sound('charge', 0.4, 1.7);
      w.cast({
        k: 'circle',
        src: e.id,
        x: e.pos.x,
        z: e.pos.z,
        r: 3 * e.scale,
        d: T,
        dmg: e.dmg,
        c: 'storm',
        kb: 3,
      });
      yield T + 0.2;
      if (e.affix || Math.random() < 0.4) for (let i = 0; i < 6; i++) shot(e, w, (i / 6) * 6.283, 4.4, 'storm', 0.6);
      yield 0.8;
      e.cd = rnd(1.4, 2.4) / e.fast;
    },
    { fly: true },
  ),
  dypling: D('Deepling', 52, 15, 2.7, 16, 1.5, 0.4, 1.8, '#3ac8a8', 'goo', function* (e, w) {
    const far = Math.random() < 0.35;
    if (far) yield* hover(e, w, 4.5, 7.5, rnd(0.8, 1.6));
    else yield* chase(e, w, 2.4, 6);
    const h = e.target(w);
    if (!h || e.cd > 0 || !w.token(e)) return void (yield* hover(e, w, 2.6, 4.4, 0.4));
    const d = e.dist(h.pos);
    if (d > 4) {
      const T = 0.6 * fw(w);
      e.attacking = 1;
      e.act('cast', T);
      yield* aim(e, w, T);
      for (const o of [-0.16, 0, 0.16]) shot(e, w, e.face + o, 10, 'sea', 0.7, 0.18, 1.2);
      w.sound('swing', 0.5, 1.3);
    } else {
      e.attacking = 1.3;
      for (let i = 0; i < 2; i++) {
        const T = (i ? 0.34 : 0.56) * fw(w);
        e.act('thrust', T);
        yield* aim(e, w, T * 0.45);
        strip(e, w, T * 0.55, 3.6 * e.scale, 0.42, 'sea', 0.9);
        yield T * 0.55;
        push(e, 4);
        yield 0.2;
      }
    }
    e.cd = rnd(1.3, 2.3) / e.fast;
    yield 0.4;
  }),

  // ---------------------------------------------------------------- 8. Solgravene
  skarabe: D('Scarab', 26, 11, 3.4, 9, 0.9, 0.36, 0.7, '#3ad0b0', 'goo', function* (e, w) {
    yield* hover(e, w, 2.4, 4.8, rnd(0.4, 1.2));
    if (e.cd > 0 || !w.token(e)) return;
    const T = 0.5 * fw(w);
    e.attacking = 1.2;
    e.act('spin', T);
    yield* aim(e, w, T * 0.55);
    strip(e, w, T * 0.45 + 0.1, 5.6, 0.45, 'sand', 1, { hush: true });
    yield T * 0.45;
    w.sound('dash', 0.3, 1.5);
    yield* rush(e, 5.6, 12);
    e.act('');
    e.cd = rnd(1, 2) / e.fast;
    yield 0.45;
  }),
  mumie: D('Tomb Guardian', 105, 18, 1.15, 22, 2, 0.46, 1.95, '#d8c28a', 'bone', function* (e, w) {
    yield* chase(e, w, 5.2, 5);
    yield* turn(e, w, 2.2);
    const h = e.target(w);
    if (!h || e.dist(h.pos) > 7.5) return;
    if (e.dist(h.pos) > 2.6) {
      const T = 0.75 * fw(w);
      e.act('cast', T);
      yield* aim(e, w, T * 0.45);
      strip(e, w, T * 0.55, 7, 0.4, 'sand', 0.5, { pull: true, laser: 0.14 });
      yield T * 0.55 + 0.15;
    }
    const T = 0.62 * fw(w);
    e.act('atk', T);
    yield* aim(e, w, T * 0.3);
    cone(e, w, T * 0.7, 2.6, 1.1, 'sand', 1.1);
    yield T * 0.7 + 0.9;
    e.cd = rnd(1.6, 2.6) / e.fast;
  }),
  kobra: D('Temple Cobra', 46, 15, 2.0, 16, 1.6, 0.42, 1.6, '#e8b83a', 'goo', function* (e, w) {
    yield* hover(e, w, 3.6, 7, rnd(0.7, 1.5));
    const h = e.target(w);
    if (!h || e.cd > 0 || !w.token(e)) return;
    if (e.dist(h.pos) < 3) {
      const T = 0.44 * fw(w);
      e.attacking = 0.9;
      e.act('atk', T);
      yield* aim(e, w, T * 0.5);
      strip(e, w, T * 0.5, 3.2 * e.scale, 0.45, 'poison');
      yield T * 0.5 + 0.5;
    } else {
      const T = 0.6 * fw(w);
      e.attacking = 1.2;
      e.act('cast', T);
      yield* aim(e, w, T);
      for (let i = 0; i < 3; i++) {
        const q = 0.8 + i * 0.15;
        lob(e, w, h.pos.x + h.vel.x * q * i * 0.5, h.pos.z + h.vel.z * q * i * 0.5, q, 1.1, { c: 'poison', pool: 'poison', pd: 3 }, 0.8);
        w.sound('spit', 0.6, 1.1);
        yield 0.14;
      }
    }
    e.cd = rnd(1.6, 2.6) / e.fast;
  }),

  // ---------------------------------------------------------------- 9. Stormtinden
  harpe: D(
    'Harpy',
    44,
    16,
    3.7,
    17,
    1.6,
    0.42,
    2.1,
    '#b8c8ff',
    'mist',
    function* (e, w) {
      yield* hover(e, w, 3.4, 5.8, rnd(0.6, 1.4));
      const h = e.target(w);
      if (!h || e.cd > 0 || !w.token(e)) return;
      if (Math.random() < 0.4) {
        const T = 0.55 * fw(w);
        e.attacking = 1;
        e.act('cast', T);
        w.sound('screech', 0.4);
        yield* aim(e, w, T);
        for (let i = -2; i < 3; i++) shot(e, w, e.face + i * 0.2, 8, 'storm', 0.6, 0.15, 1.3);
      } else {
        e.attacking = 1.8;
        for (let i = 0; i < 2; i++) {
          const T = (i ? 0.38 : 0.55) * fw(w);
          e.act('dive', T);
          yield* aim(e, w, T * 0.55);
          const L = Math.min(8, e.dist(h.pos) + 2.4);
          strip(e, w, T * 0.45 + 0.12, L, 0.55, 'storm', 0.9, { hush: true });
          yield T * 0.45;
          w.sound('swing', 0.5, 1.4);
          yield* rush(e, L, 17);
          yield 0.2;
        }
      }
      e.act('');
      e.cd = rnd(1.5, 2.5) / e.fast;
    },
    { fly: true },
  ),
  vindridder: D('Wind Knight', 115, 19, 2.2, 27, 2.6, 0.5, 2.0, '#c8d8ff', 'mist', function* (e, w) {
    const h = yield* ready(e, w, 1.9, 0);
    if (!h) return;
    const T0 = 0.5 * fw(w);
    e.act('thrust', T0);
    yield* aim(e, w, T0 * 0.6);
    strip(e, w, T0 * 0.4, 3.2, 0.7, 'storm', 0.6, { kb: 12 });
    yield T0 * 0.4;
    push(e, 9);
    yield 0.3;
    // The guard opens now
    e.attacking = 2;
    for (let i = 0; i < 2; i++) {
      const T = (i ? 0.42 : 0.6) * fw(w);
      e.act(i ? 'sweep' : 'atk', T);
      yield* aim(e, w, T * 0.4);
      cone(e, w, T * 0.6, 2.9, 1.1, 'storm');
      yield T * 0.6;
      push(e, 4);
      yield 0.2;
    }
    yield 0.9;
    e.cd = rnd(1.4, 2.4) / e.fast;
  }),
  gnist: D(
    'Thunder Spark',
    40,
    16,
    3.2,
    17,
    1.6,
    0.36,
    1.6,
    '#a8a0ff',
    'mist',
    function* (e, w) {
      yield* hover(e, w, 3.8, 6.6, rnd(0.4, 1));
      const h = e.target(w);
      if (!h || e.cd > 0 || !w.token(e)) return;
      e.attacking = 1.8;
      for (let i = 0; i < (e.affix ? 3 : 2); i++) {
        const T = 0.6 * fw(w);
        e.act('cast', T);
        yield* aim(e, w, T * 0.35);
        strip(e, w, T * 0.65, 9, 0.34, 'storm', 0.65, { laser: 0.18 });
        yield T * 0.65 + 0.1;
        // Lightning never stands where it stood
        e.ghost = 1;
        yield 0.12;
        const a = e.ang(h.pos) + Math.PI + rnd(-1.6, 1.6);
        e.pos.x = h.pos.x + Math.sin(a) * rnd(3.6, 5.4);
        e.pos.z = h.pos.z + Math.cos(a) * rnd(3.6, 5.4);
        e.face = e.ang(h.pos);
        e.ghost = 0;
        w.sound('vanish', 0.3, 1.8);
        yield 0.12;
      }
      e.cd = rnd(1.4, 2.4) / e.fast;
    },
    { fly: true },
  ),

  // ---------------------------------------------------------------- 10. Den hule borgen
  skyggeridder: D('Shadow Knight', 110, 21, 2.9, 30, 2.8, 0.46, 2.0, '#e8b84a', 'void', function* (e, w) {
    const h = e.target(w);
    if (!h) return void (yield 0.4);
    if (e.dist(h.pos) > 4.5 && e.cd <= 0 && w.token(e)) {
      const T = 0.6 * fw(w),
        L = Math.min(8.5, e.dist(h.pos) + 0.6);
      e.attacking = 2.4;
      e.act('thrust', T);
      yield* aim(e, w, T * 0.55);
      strip(e, w, T * 0.45 + 0.1, L, 0.6, 'gold', 1, { hush: true });
      yield T * 0.45;
      w.sound('dash', 0.6);
      yield* rush(e, L - 0.8, 18);
    } else if (!(yield* ready(e, w, 1.6, 2.2))) return;
    for (const [i, q] of [0.5, 0.34, 0.62].entries()) {
      const T = q * fw(w);
      e.act(['atk', 'sweep', 'slam'][i], T);
      yield* aim(e, w, T * 0.4);
      if (i < 2) cone(e, w, T * 0.6, 2.6, 1.0, 'gold', 0.8);
      else
        w.cast({
          k: 'circle',
          src: e.id,
          x: e.pos.x + Math.sin(e.face) * 1.3,
          z: e.pos.z + Math.cos(e.face) * 1.3,
          r: 1.9 * e.scale,
          d: T * 0.6,
          dmg: e.dmg * 1.2,
          c: 'gold',
          kb: 10,
        });
      yield T * 0.6;
      push(e, 4);
      yield 0.12;
    }
    yield 0.9;
    e.cd = rnd(1.3, 2.2) / e.fast;
  }),
  hoffmagiker: D('Court Mage', 54, 18, 1.2, 24, 2.2, 0.42, 2.0, '#c84aff', 'void', function* (e, w) {
    yield* hover(e, w, 4.5, 8, rnd(0.6, 1.3));
    const h = e.target(w);
    if (!h || e.cd > 0 || !w.token(e)) return;
    e.attacking = 1.8;
    e.ghost = 1;
    w.sound('vanish', 0.5);
    yield 0.3;
    const a = rnd(6.28);
    e.pos.x = h.pos.x + Math.sin(a) * 5.4;
    e.pos.z = h.pos.z + Math.cos(a) * 5.4;
    e.face = e.ang(h.pos);
    e.ghost = 0;
    const T = 0.7 * fw(w);
    e.act('cast', T);
    yield* aim(e, w, T);
    if (Math.random() < 0.5) {
      // Three marks around you and one beneath
      const b = rnd(6.28);
      for (let i = 0; i < 4; i++)
        w.cast({
          k: 'circle',
          src: e.id,
          x: h.pos.x + (i ? Math.sin(b + i * 2.094) * 2.3 : 0),
          z: h.pos.z + (i ? Math.cos(b + i * 2.094) * 2.3 : 0),
          r: 1.25,
          d: i ? 1.05 : 0.7,
          dmg: e.dmg * 0.9,
          c: 'void',
        });
      yield 1.1;
    } else
      for (let i = 0; i < 12; i++) {
        shot(e, w, e.face + (i - 5.5) * 0.17, 5.4 + (i % 2) * 1.8, 'void', 0.6, 0.2, 1.3);
        if (i % 4 === 3) yield 0.16;
      }
    w.sound('fire', 0.5, 0.8);
    yield 0.5;
    e.cd = rnd(1.8, 3) / e.fast;
  }),
  gargoyle: D('Gargoyle', 130, 20, 3.0, 30, 2.8, 0.62, 1.9, '#9a94a8', 'bone', function* (e, w) {
    const h = e.target(w);
    if (!h) return void (yield 0.4);
    // Turns to stone between attacks, and wakes when you come near or after a while
    e.act('sleep');
    e.halt();
    for (let t = 0, T = rnd(1.4, 2.6); t < T; t += e.dt) {
      if (e.dist(h.pos) < 2.4 && t > 0.6) break;
      yield;
    }
    while (!w.token(e)) yield 0.25;
    e.attacking = 2.6;
    const T0 = 0.5 * fw(w);
    e.act('roar', T0);
    w.sound('growl', 0.6, 0.8);
    yield* aim(e, w, T0);
    const J = clamp(e.dist(h.pos) / 8, 0.65, 1),
      x = h.pos.x + h.vel.x * 0.3,
      z = h.pos.z + h.vel.z * 0.3;
    e.act('dive', J);
    w.cast({
      k: 'circle',
      src: e.id,
      x,
      z,
      r: 2.3 * e.scale,
      d: J,
      dmg: e.dmg * 1.1,
      c: 'gold',
      kb: 12,
    });
    e.leap(x, z, J);
    yield* air(e);
    yield 0.35;
    const T = 0.45 * fw(w);
    e.act('atk', T);
    yield* aim(e, w, T * 0.5);
    cone(e, w, T * 0.5, 2.5, 1.0, 'gold', 0.8);
    yield T * 0.5 + 0.7;
    e.cd = rnd(0.8, 1.6) / e.fast;
  }),
});
