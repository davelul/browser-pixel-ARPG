import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { coat, gouge, HUE, sweep } from '../fx/flair';
import { ORB } from '../fx/orbs';
import { solidMat, solidUniforms, type SolidU } from '../engine/materials';
import { LAYER } from '../engine/globals';
import { clamp, part, rnd, seeded } from '../engine/util';
import type { Enemy } from '../entities/enemy';
import { DISC, SHAPE } from '../fx/fx';
import { ABILITIES } from '../game/data';
import type { ActEv } from '../game/events';
import type { Game } from '../game/game';
import type { Hero, Move } from '../game/hero';
import { formsIn, FUSE_REST, FUSE_WINDOW, fuseLevel, fuseOf } from '../game/spells';
import { deed, doorOpen } from '../game/steps';
import { heightAt } from '../world/terrain';
import { ATK, cast, fwd, MOVES, paint, pow, puff, RANGE, tail, thump, until, wide } from './actions';
import { EL, type Hit, type RGB } from './combat';
import { melee } from './weapons';

/** The abilities learnt from bosses and at higher levels. Each one runs on every machine, and only the owner's hits count. */
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
  on = (x: number, z: number, up = 0) => v3(x, heightAt(x, z) + up, z),
  col = (c: RGB, k = 1) => new THREE.Color(...c).multiplyScalar(k),
  vec = (c: RGB, k = 1) => new THREE.Vector3(...c).multiplyScalar(k),
  live = (g: Game) => g.enemies.filter((e) => !e.away),
  near = (g: Game, p: { x: number; z: number }, r: number) =>
    live(g)
      .map((e) => ({ e, d: Math.hypot(e.pos.x - p.x, e.pos.z - p.z) - e.r }))
      .filter((o) => o.d < r)
      .sort((a, b) => a.d - b.d)
      .map((o) => o.e),
  chest = (e: Enemy) => v3(e.pos.x, e.pos.y + Math.min(1.2, e.r * 1.3), e.pos.z);
/** Something that lives for T seconds beside the hero's own movement. */
export const during = (g: Game, T: number, f: (t: number, dt: number) => void | false, end?: () => void) => {
  let t = 0;
  g.jobs.push((dt) => {
    t += dt;
    if (t < T && f(t, dt) !== false) return true;
    end?.();
    return false;
  });
};
/** Calls back every `gap` seconds, however long the frames are. */
export const beat = (gap: number, f: (n: number) => void, wait = 0) => {
  let t = wait,
    n = 0;
  return (dt: number) => {
    if ((t -= dt) <= 0) {
      t = gap;
      f(n++);
    }
  };
};
export const sparks = (g: Game, p: THREE.Vector3, r: number, c: RGB, up = 1, shape: number = SHAPE.PIXEL) => {
  const a = rnd(6.28),
    d = rnd(r);
  g.fx.parts.add({
    x: p.x + Math.cos(a) * d,
    y: p.y + rnd(0.3),
    z: p.z + Math.sin(a) * d,
    vy: rnd(0.5, 1.6) * up,
    life: rnd(0.3, 0.7),
    s0: shape === SHAPE.FLAME ? 0.4 : 0.1,
    s1: 0.03,
    shape,
    r: c[0],
    g: c[1],
    b: c[2],
  });
};

/** A column of light that narrows and goes out. */
export const pillar = (g: Game, p: THREE.Vector3, c: RGB, w: number, h: number, T: number) => {
  const m = g.fx.beam(new THREE.Color(...c));
  m.position.copy(p);
  during(
    g,
    T,
    (t) => {
      m.scale.set(w * (1 - (t / T) ** 2), h, 1);
      m.material.uniforms.uK.value = 1 - t / T;
    },
    () => g.fx.drop({ m }),
  );
};

// ------------------------------------------------------------------ solid things
const GEO: Record<string, THREE.BufferGeometry> = {};
export const merged = (...p: THREE.BufferGeometry[]) => mergeGeometries(p)!;
const geo = (k: 'snow' | 'stone' | 'pole' | 'blade' | 'cloth') =>
  (GEO[k] ??=
    k === 'snow'
      ? part(new THREE.IcosahedronGeometry(1, 2), '#dff2ff', { flat: true, emis: 0.12 })
      : k === 'stone'
        ? part(new THREE.CylinderGeometry(0.26, 0.42, 1.9, 6).translate(0, 0.95, 0), '#7d7a88', { flat: true })
        : k === 'blade'
          ? // A sword of light, point up, about as long as a real one
            merged(
              part(new THREE.CylinderGeometry(0.012, 0.085, 0.24, 4).scale(1, 1, 0.4).translate(0, 1.0, 0), '#fff4cc', {
                flat: true,
                emis: 1.5,
              }),
              part(new THREE.CylinderGeometry(0.085, 0.07, 0.8, 4).scale(1, 1, 0.4).translate(0, 0.48, 0), '#ffd878', {
                flat: true,
                emis: 1.2,
              }),
              part(new THREE.BoxGeometry(0.36, 0.06, 0.09).translate(0, 0.06, 0), '#e8982a', { flat: true, emis: 0.9 }),
              part(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 5).translate(0, -0.07, 0), '#8a4a1c', { flat: true, emis: 0.4 }),
            )
          : k === 'cloth'
            ? merged(
                part(new THREE.BoxGeometry(1.15, 0.78, 0.03).translate(0.6, 2.1, 0), '#b8202c', { emis: 0.15 }),
                part(new THREE.BoxGeometry(1.17, 0.07, 0.04).translate(0.6, 2.46, 0), '#f0b84a', { emis: 0.3 }),
                part(new THREE.BoxGeometry(1.17, 0.07, 0.04).translate(0.6, 1.74, 0), '#f0b84a', { emis: 0.3 }),
                part(new THREE.OctahedronGeometry(0.2).scale(1, 1.2, 0.2).translate(0.62, 2.1, 0), '#ffd86a', { flat: true, emis: 0.5 }),
              )
            : part(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6).translate(0, 1.3, 0), '#8a6238', { flat: true }));
export interface Thing {
  m: THREE.Mesh;
  u: SolidU;
  gone: () => void;
}
/** One mesh for the length of one cast. */
export const thing = (g: Game, q: THREE.BufferGeometry): Thing => {
  const u = solidUniforms(),
    mat = solidMat(u),
    m = new THREE.Mesh(q, mat);
  m.layers.set(LAYER.REFLECT);
  g.fx.loose(m);
  return {
    m,
    u,
    gone: () => {
      m.removeFromParent();
      mat.dispose();
    },
  };
};
/** A sword of light. All of them share one shape. */
const ghostBlade = (g: Game): Thing => thing(g, geo('blade'));

/** A crescent that flies: used by Ragnarok. */
export const bow = (g: Game, h: Hero, a: number, hit: Hit, c: RGB) => {
  const p = h.pos.clone().setY(h.pos.y + 0.8),
    set = new Set<unknown>(),
    dx = Math.sin(a),
    dz = Math.cos(a),
    draw = beat(0.05, () => g.fx.slashes.add(p, a, 0, { a0: -1.1, a1: 1.1, r0: 0.7, r1: 1.9, dur: 0.16, col: col(c, 0.5), follow: p }));
  during(g, 0.62, (_, dt) => {
    p.x += dx * 15 * dt;
    p.z += dz * 15 * dt;
    p.y = heightAt(p.x, p.z) + 0.8;
    draw(dt);
    g.fx.light(p, 5, vec(c), 30);
    g.combat.line(h, p.x - dx * 0.4, p.z - dz * 0.4, a, 1.4, 1.5, hit, set);
  });
};

// ------------------------------------------------------------------ knight
/** Stand ready. Being struck within the window answers for you, see Game.hurtHero. */
const parry: Move = function* (h, g) {
  h.model.play('shout', 1.6);
  h.buff.parry = 0.85;
  if (h.mine) h.vel.set(0, 0, 0);
  g.snd.play('armor', 1, 1.2);
  g.fx.disc(DISC.RING, h.pos, 1.5, 0.3, col(HUE.knight), { follow: h.pos });
  coat(g, h, 0.85, HUE.knight, () => h.buff.parry > 0, { k: 1 });
  yield* until(h, 0.85, (t) => {
    h.steer = 0.25;
    if (Math.random() < h.dt * 40) sparks(g, h.pos, 0.8, [2.4, 2.1, 1.4], 2);
    g.fx.light(h.pos.clone().setY(h.pos.y + 1), 3, vec([2, 1.8, 1.2]), 20);
    if (t > 0.35) h.open = true;
  });
};
const counter: Move = function* (h, g, a) {
  h.forms.parry = a.n;
  h.face = a.f;
  h.model.play('mill', 1.7);
  g.snd.play('parry', 1);
  g.snd.play('perfect', 0.7);
  g.pop(h.pos, 'COUNTER!', '#fff0c0', 1.3);
  if (h.mine) {
    g.slowmo(0.25);
    h.cd.parry = (h.cd.parry ?? 0) * 0.5;
  }
  g.fx.flash(h.pos.clone().setY(h.pos.y + 1), 6, 0.3, [3.4, 3, 2]);
  for (const r of [0.1, -0.35])
    sweep(g, h, h.face, 0.9, { a0: -2.8, a1: 3.2, r0: 0.9, r1: 3.5, dur: 0.34, col: paint(h, g), roll: r, follow: h.pos });
  yield* until(h, 0.1);
  g.combat.arc(h, 3.2, 4, h.face, pow(h, 'parry', { kb: 12, po: 9, cut: 'h', stop: 0.12, shake: 9, st: { stun: 0.8, sunder: 5 } }));
  puff(g, h.pos, 14, 3);
  g.fx.disc(DISC.RAYS, h.pos, 4.4, 0.45, paint(h, g));
  g.fx.orbs.add({ kind: ORB.SHELL, x: h.pos.x, y: h.pos.y, z: h.pos.z, size: 3.2, col: HUE.knight, life: 0.4, k: 1.2 });
  yield* tail(h, 0.34);
};
const icebreaker: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('chop', 1.15);
  if (h.mine) h.vel.set(0, 0, 0);
  yield* until(h, 0.23);
  thump(g, h, 1.2, 1);
  g.snd.play('frostnova', 1, 1.2);
  const set = new Set<unknown>(),
    o = h.pos.clone();
  for (let i = 0; i < 5; i++)
    g.combat.later(i * 0.055, () => {
      const d = 1.5 + i * 1.15,
        w = 0.5 + i * 0.42;
      for (let j = -2; j <= 2; j++) {
        const s = (j / 2) * w + rnd(-0.15, 0.15),
          x = o.x + Math.sin(a.f) * d + Math.cos(a.f) * s,
          z = o.z + Math.cos(a.f) * d - Math.sin(a.f) * s;
        g.fx.chunks.spike(x, z, rnd(1.1, 1.7) + i * 0.22, 0.6, a.f + rnd(-0.3, 0.3), Math.abs(j) * 0.02, 1.3);
      }
      const p = on(o.x + Math.sin(a.f) * d, o.z + Math.cos(a.f) * d, 0.3);
      g.fx.flash(p, 4, 0.25, [0.8, 2, 3]);
      g.fx.parts.burst(7, p, 2.4, 3, { life: 0.6, grav: 5, s0: 0.3, s1: 0.05, stretch: 0.05, shape: SHAPE.SHARD, r: 1.1, g: 2.2, b: 3 });
      g.combat.blast(
        h,
        p.x,
        p.z,
        w + 0.6,
        pow(h, 'icebreaker', { kb: 5, up: 4, po: 3, cut: 'v', stop: 0.05, shake: 5, st: { chill: 1.1 } }),
        set,
      );
    });
  yield* tail(h, 0.36);
};
const flamewheel: Move = function* (h, g) {
  h.model.play('shout', 1.7);
  g.snd.play('fire', 1, 0.8);
  const R = 2.3 * wide(h, 'flamewheel');
  g.fx.disc(DISC.RUNE, h.pos, R, 0.9, col([3, 1, 0.2]), { follow: h.pos });
  const hit = beat(0.3, () =>
    g.combat.arc(h, R + 0.5, 4, 0, pow(h, 'flamewheel', { kb: 2, stop: 0, shake: 1, po: 0.4, quiet: true, st: { burn: 2.5 } })),
  );
  let a = rnd(6.28);
  const balls = [{}, {}, {}];
  during(g, 7, (t, dt) => {
    if (!h.alive) return false;
    a += dt * 4.4;
    const k = Math.min(1, t * 3, (7 - t) * 3);
    for (let i = 0; i < 3; i++) {
      const b = a + i * 2.094,
        x = h.pos.x + Math.sin(b) * R * k,
        z = h.pos.z + Math.cos(b) * R * k,
        y = h.pos.y + 0.75 + Math.sin(t * 5 + i) * 0.12;
      g.fx.orbs.keep(balls[i], {
        kind: ORB.FIRE,
        x,
        y,
        z,
        size: 0.36 * k,
        col: [3.3, 1.15, 0.2],
        dir: { x: Math.cos(b), z: -Math.sin(b) },
      });
      if (Math.random() < dt * 55)
        g.fx.parts.add({
          x: x + rnd(-0.1, 0.1),
          y,
          z: z + rnd(-0.1, 0.1),
          vy: rnd(0.4, 1.4),
          vx: Math.cos(b) * -1.5,
          vz: Math.sin(b) * 1.5,
          life: rnd(0.25, 0.5),
          s0: 0.5,
          s1: 0.05,
          shape: SHAPE.FLAME,
          r: 2,
          g: 0.7,
          b: 0.12,
        });
    }
    g.fx.light(h.pos.clone().setY(h.pos.y + 1), R * 2, vec([2.2, 0.8, 0.2]), 24);
    hit(dt);
  });
  yield* tail(h, 0.32, 0.6);
};
/** Gone in smoke, and out of the shadow of one enemy after the other. */
const shadowstep: Move = function* (h, g, a) {
  h.face = a.f;
  h.solid = false;
  g.snd.play('vanish', 0.9, 1.4);
  const home = h.pos.clone(),
    list = near(g, h.pos, 8.5).slice(0, 5),
    smoke = (p: THREE.Vector3) => {
      g.fx.parts.burst(12, p.clone().setY(p.y + 0.7), 1.8, 1.4, {
        shape: SHAPE.PUFF,
        add: 0,
        life: 0.5,
        drag: 3,
        s0: 0.35,
        s1: 0.8,
        r: 0.1,
        g: 0.05,
        b: 0.18,
        a: 0.65,
      });
      g.fx.parts.burst(8, p.clone().setY(p.y + 0.7), 2.4, 2, { life: 0.4, drag: 2, s0: 0.1, s1: 0.02, r: 1.8, g: 0.8, b: 3 });
    };
  smoke(h.pos);
  if (!list.length) {
    h.inv = Math.max(h.inv, 0.3);
    h.model.play('dash');
    yield* until(h, 0.2, () => {
      if (h.mine) h.vel.set(Math.sin(a.f) * 22, 0, Math.cos(a.f) * 22);
    });
    if (h.mine) h.vel.multiplyScalar(0.2);
    smoke(h.pos);
    return;
  }
  for (const [i, e] of list.entries()) {
    if (h.mine) h.inv = Math.max(h.inv, 0.4);
    if (e.dead) continue;
    const b = Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z) + (i % 2 ? 0.7 : -0.7),
      d = e.r + 0.9;
    h.ghosts.snap();
    if (h.mine) {
      h.pos.set(e.pos.x + Math.sin(b) * d, 0, e.pos.z + Math.cos(b) * d);
      g.map.collide(h.pos, h.r, 0.7);
      h.pos.y = heightAt(h.pos.x, h.pos.z);
      h.vel.set(0, 0, 0);
    }
    h.face = Math.atan2(e.pos.x - h.pos.x, e.pos.z - h.pos.z);
    h.model.play(i % 2 ? 'slashL' : 'slashR', 2.1);
    smoke(h.pos);
    yield* until(h, 0.045);
    g.snd.play('slash', 0.8, 1.2 + i * 0.08);
    const s = i % 2 ? 1 : -1;
    g.fx.slashes.add(h.pos, h.face, 0.9, {
      a0: -1.9 * s,
      a1: 1.9 * s,
      r0: 0.5,
      r1: 2.5,
      dur: 0.26,
      col: col([1.9, 0.8, 3]),
      roll: s * 0.5,
    });
    const L = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) || 1;
    g.combat.deal(
      h,
      e,
      pow(h, 'shadowstep', { kb: 3, po: 2.4, cut: 'd', stop: 0.045, shake: 4 }),
      (e.pos.x - h.pos.x) / L,
      (e.pos.z - h.pos.z) / L,
    );
    yield* until(h, 0.075);
  }
  // A blink too far from the ground you left could be out of bounds for you, so return if it was.
  if (h.mine && !Number.isFinite(h.pos.x)) h.pos.copy(home);
  yield* tail(h, 0.2, 0.6);
};
const cyclone: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('spin', 1.1);
  g.snd.play('whirl', 1, 0.7);
  yield* until(h, 0.22);
  g.snd.play('rumble', 0.6, 1.4);
  const R = 1.9 * wide(h, 'cyclone'),
    p = fwd(h, 1.4),
    c = EL.arc.c,
    seen = { a: a.f };
  const hit = beat(0.28, (n) => {
    g.combat.blast(
      h,
      p.x,
      p.z,
      R,
      pow(h, 'cyclone', { kb: -4, up: n % 4 === 1 ? 5.5 : 0, po: 0.8, stop: 0.01, shake: 2, st: { shock: 3, slow: 0.4 } }),
    );
    const q = on(p.x + rnd(-R, R), p.z + rnd(-R, R));
    if (n % 2) g.fx.zaps.add(v3(p.x, p.y + 2.6, p.z), q, col(c, 0.8), 0.07, 0.18);
  });
  const swirl = beat(0.07, (n) => {
    const y = 0.25 + (n % 6) * 0.45;
    g.fx.slashes.add(p, rnd(6.28), y, {
      a0: -2,
      a1: 2.2,
      r0: R * (0.12 + y * 0.12),
      r1: R * (0.35 + y * 0.26),
      dur: 0.26,
      col: col([1, 1.5, 2.9], 0.95),
      follow: p,
    });
  });
  during(g, 4.2, (t, dt) => {
    // It wanders towards whoever is closest
    const e = near(g, p, 7)[0];
    if (e) {
      const b = Math.atan2(e.pos.x - p.x, e.pos.z - p.z),
        d = Math.atan2(Math.sin(b - seen.a), Math.cos(b - seen.a));
      seen.a += clamp(d, -2.2 * dt, 2.2 * dt);
    }
    p.x += Math.sin(seen.a) * 3.4 * dt;
    p.z += Math.cos(seen.a) * 3.4 * dt;
    g.map.collide(p, 0.4, 0.7);
    p.y = heightAt(p.x, p.z);
    swirl(dt);
    hit(dt);
    for (let i = 0; i < 2; i++)
      if (Math.random() < dt * 50) {
        const b = rnd(6.28),
          d = rnd(0.3, 1) * R;
        g.fx.parts.add({
          x: p.x + Math.cos(b) * d,
          y: p.y + rnd(0.1, 0.5),
          z: p.z + Math.sin(b) * d,
          vx: -Math.sin(b) * 6,
          vz: Math.cos(b) * 6,
          vy: rnd(2, 5),
          life: 0.55,
          s0: i ? 0.5 : 0.3,
          s1: i ? 1.3 : 0.5,
          rot: rnd(6.28),
          spin: i ? 9 : 0,
          shape: i ? SHAPE.GALE : SHAPE.PUFF,
          add: i,
          r: i ? 0.9 : 0.24,
          g: i ? 1.4 : 0.25,
          b: i ? 2.8 : 0.28,
          a: (i ? 0.8 : 0.3) * Math.min(1, (4.2 - t) * 2),
        });
      }
    g.fx.light(v3(p.x, p.y + 1.4, p.z), 5, vec(c, 0.6), 24);
    g.map.grass?.cut(p.x, p.z, 1.2, 0, 9, []);
  });
  yield* tail(h, 0.3);
};
const banner: Move = function* (h, g) {
  h.model.play('raise', 1.4);
  yield* until(h, 0.26);
  const p = fwd(h, 0.9),
    R = 4.6,
    pole = thing(g, geo('pole')),
    cloth = thing(g, geo('cloth'));
  pole.m.position.copy(on(p.x, p.z));
  cloth.m.position.copy(pole.m.position);
  g.snd.play('horn', 0.9, 1.1);
  g.snd.play('land', 0.8);
  g.combat.shake(p, 5);
  g.fx.disc(DISC.CRACK, p, 1.6, 2, col([2, 1.4, 0.5]));
  g.combat.blast(h, p.x, p.z, 3, pow(h, 'banner', { kb: 11, po: 4, stop: 0.06, shake: 6 }));
  const ring = beat(1, () => g.fx.disc(DISC.RING, p, R, 0.9, col([2.2, 1.6, 0.5], 0.7)));
  during(
    g,
    9,
    (t, dt) => {
      const me = g.me;
      pole.m.scale.setScalar(Math.min(1, t * 6));
      ring(dt);
      if (me.alive && Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < R) {
        me.buff.haste = Math.max(me.buff.haste, 0.3);
        me.hp = Math.min(me.max, me.hp + me.max * 0.012 * dt);
      }
      cloth.m.scale.copy(pole.m.scale);
      cloth.m.rotation.set(0, 0.5 + Math.sin(t * 2.6) * 0.3 + Math.sin(t * 6.1) * 0.1, Math.sin(t * 3.7) * 0.04);
      if (Math.random() < dt * 12) sparks(g, p, R, [2.2, 1.7, 0.6], 1);
      g.fx.light(v3(p.x, p.y + 1.8, p.z), 6, vec([1.6, 1.1, 0.4]), 14);
    },
    () => {
      pole.gone();
      cloth.gone();
    },
  );
  yield* tail(h, 0.3);
};
/** Blades drop out of the air, tip first. */
const rain = (g: Game, h: Hero, x: number, z: number, land: (p: THREE.Vector3) => void, k = 2.3) => {
  const o = ghostBlade(g),
    p = on(x, z),
    top = v3(0, 0, 0),
    streak = beat(0.05, () =>
      g.fx.parts.add({ x: p.x, y: top.y, z: p.z, vy: -9, life: 0.2, s0: 0.3, s1: 0.05, stretch: 0.22, r: 2.6, g: 1.9, b: 0.7 }),
    );
  o.m.scale.setScalar(k);
  o.m.rotation.set(Math.PI + rnd(-0.16, 0.16), rnd(6.28), 0);
  let hit = false;
  during(
    g,
    1.05,
    (t, dt) => {
      const u = Math.min(1, t / 0.24);
      o.m.position.set(p.x, p.y + 0.9 * k + (1 - u * u) * 9, p.z);
      top.y = o.m.position.y;
      if (u < 1) streak(dt);
      if (u >= 1 && !hit) {
        hit = true;
        land(p);
      }
      if (t > 0.8) o.m.scale.setScalar(k * Math.max(0.01, (1.05 - t) * 4));
    },
    o.gone,
  );
};
const swordrain: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.4);
  yield* until(h, 0.2);
  g.snd.play('summon', 0.7, 1.4);
  const S = seeded(a.r),
    R = 3.4;
  g.fx.disc(DISC.RUNE, v3(a.tx, 0, a.tz), R, 1.5, col([2.4, 1.8, 0.7]));
  for (let i = 0; i < 14; i++) {
    const b = S() * 6.28,
      d = Math.sqrt(S()) * R;
    g.combat.later(i * 0.085, () =>
      rain(g, h, a.tx + Math.cos(b) * d, a.tz + Math.sin(b) * d, (p) => {
        g.snd.play('thrust', 0.5, 0.8 + rnd(0.3));
        g.fx.disc(DISC.CRACK, p, 0.9, 1.2, col([2.2, 1.5, 0.6]));
        g.fx.disc(DISC.RAYS, p, 1.9, 0.3, col([2.8, 2, 0.8]));
        g.fx.flash(p.clone().setY(p.y + 0.5), 3, 0.18, [2.4, 1.9, 0.9]);
        puff(g, p, 4, 1.2);
        g.combat.blast(h, p.x, p.z, 1.45, pow(h, 'swordrain', { kb: 3, po: 1.4, cut: 'v', stop: 0.02, shake: 3 }));
      }),
    );
  }
  yield* tail(h, 0.36);
};
const bloodrite: Move = function* (h, g) {
  h.model.play('shout', 1.4);
  yield* until(h, 0.18);
  g.snd.play('bleed', 1, 0.7);
  g.snd.play('growl', 0.6, 0.8);
  if (h.mine) {
    h.hp = Math.max(1, h.hp - h.max * 0.12);
    g.pipe.hurt = Math.max(g.pipe.hurt, 0.35);
  }
  h.buff.rite = 7;
  g.fx.disc(DISC.RUNE, h.pos, 2, 1.1, col([3, 0.25, 0.2]), { follow: h.pos });
  g.fx.flash(h.pos.clone().setY(h.pos.y + 1), 7, 0.4, [4, 0.5, 0.4]);
  g.combat.blast(h, h.pos.x, h.pos.z, 3, pow(h, 'bloodrite', { kb: 8, po: 2, stop: 0.05, shake: 6, st: { bleed: 4 } }));
  during(g, 7, (_, dt) => {
    if (!h.alive) return false;
    if (Math.random() < dt * 26) sparks(g, h.pos.clone().setY(h.pos.y + rnd(1.4)), 0.5, [2.8, 0.25, 0.2], 1.4);
    g.fx.light(h.pos.clone().setY(h.pos.y + 1), 3.4, vec([2.2, 0.2, 0.15]), 14);
  });
  coat(g, h, 7, [2.8, 0.25, 0.25], () => h.buff.rite > 0, { k: 0.7 });
  yield* tail(h, 0.26, 0.6);
};
const fissure: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('smash', 1.1);
  if (h.mine) h.vel.set(0, 0, 0);
  yield* until(h, 0.26);
  thump(g, h, 1.3, 1.5);
  g.snd.play('rumble', 1);
  const o = h.pos.clone(),
    set = new Set<unknown>(),
    N = 7;
  for (let i = 0; i < N; i++)
    g.combat.later(i * 0.06, () => {
      const d = 1.6 + i * 1.25,
        s = Math.sin(i * 2.1) * 0.45,
        p = on(o.x + Math.sin(a.f) * d + Math.cos(a.f) * s, o.z + Math.cos(a.f) * d - Math.sin(a.f) * s);
      g.fx.disc(DISC.CRACK, p, 1.4, 4, col([3.2, 1.1, 0.25]));
      gouge(g, v3(p.x - Math.sin(a.f) * 1.1, 0, p.z - Math.cos(a.f) * 1.1), a.f, 2.4, 3.4, col([3.3, 1.2, 0.2]));
      g.fx.orbs.add({ kind: ORB.BLAST, x: p.x, y: p.y + 0.5, z: p.z, size: 0.85, col: [3.3, 1.1, 0.2], life: 0.5 });
      g.fx.chunks.burst(p, 6, 3, 9, 0.17);
      g.fx.flash(p.clone().setY(p.y + 0.4), 4, 0.3, [3.4, 1.2, 0.3]);
      for (let j = 0; j < 4; j++) sparks(g, p, 0.7, [2, 0.7, 0.12], 3, SHAPE.FLAME);
      g.combat.blast(h, p.x, p.z, 1.5, pow(h, 'fissure', { kb: 3, up: 7.5, po: 4, cut: 'v', stop: 0.05, shake: 7, st: { burn: 3 } }), set);
      if (i % 2)
        g.combat.zone(h, 'fire', p.x, p.z, 1.35, 3.6, 0.5, {
          mul: pow(h, 'fissure').mul * 0.07,
          el: 'fire',
          kb: 0,
          quiet: true,
          power: true,
          st: { burn: 2 },
        });
    });
  yield* tail(h, 0.42);
};
const sunshield: Move = function* (h, g) {
  h.model.play('raise', 1.6);
  yield* until(h, 0.16);
  g.snd.play('holy', 1);
  if (h.mine) h.shield = Math.max(h.shield, h.max * 0.3);
  const R = 1.7,
    T = 8,
    c: RGB = [3, 2.3, 1],
    hit = beat(0.4, () =>
      g.combat.arc(
        h,
        R + 0.7,
        4,
        0,
        pow(h, 'sunshield', { mul: pow(h, 'sunshield').mul * 0.4, kb: 5, po: 0.6, stop: 0, shake: 1, quiet: true }),
      ),
    );
  g.fx.flash(h.pos.clone().setY(h.pos.y + 1.2), 7, 0.5, [3.6, 2.8, 1.2]);
  during(
    g,
    T,
    (t, dt) => {
      if (!h.alive) return false;
      for (let i = 0; i < 4; i++) {
        const b = -t * 3 + i * 1.571,
          k = Math.min(1, t * 4),
          x = h.pos.x + Math.sin(b) * R * k,
          z = h.pos.z + Math.cos(b) * R * k;
        g.fx.parts.add({ x, y: h.pos.y + 0.9, z, life: 0.06, s0: 0.75, s1: 0.75, shape: SHAPE.RING, r: 1.3, g: 1, b: 0.4 });
        g.fx.parts.add({ x, y: h.pos.y + 0.9, z, life: 0.06, s0: 0.5, s1: 0.5, shape: SHAPE.SPARK, rot: t * 3, r: 1.4, g: 1.1, b: 0.5 });
      }
      hit(dt);
      g.fx.light(h.pos.clone().setY(h.pos.y + 1.2), 5, vec(c, 0.6), 16);
    },
    () => {
      if (!h.alive) return;
      g.combat.boom(h.pos.clone(), 3, 'arcane', 1);
      g.snd.play('holy', 0.7, 1.4);
      g.combat.blast(
        h,
        h.pos.x,
        h.pos.z,
        3.3,
        pow(h, 'sunshield', { mul: pow(h, 'sunshield').mul * 2.4, kb: 10, po: 4, stop: 0.06, shake: 7 }),
      );
    },
  );
  yield* tail(h, 0.26, 0.6);
};
/** Eight weapons of light ride over the field, one row behind the other. */
const einherjar: Move = function* (h, g, a) {
  h.face = a.f;
  h.model.play('raise', 1);
  h.guard = 0;
  if (h.mine) {
    h.inv = 1.2;
    h.vel.set(0, 0, 0);
    g.slowmo(0.4);
  }
  g.snd.play('ultcharge');
  g.snd.play('horn', 1, 0.8);
  g.cineZoom(0.9, 1.4);
  g.fx.disc(DISC.RUNE, h.pos, 3.4, 1.2, col([2.6, 2, 0.8]), { follow: h.pos });
  yield* until(h, 0.5);
  if (h.mine) g.pipe.flash = 0.25;
  g.fx.disc(DISC.RAYS, h.pos, 6, 0.7, col([3, 2.2, 0.8]));
  const S = Math.sin(a.f),
    C = Math.cos(a.f),
    o = h.pos.clone();
  for (let i = 0; i < 8; i++)
    g.combat.later(i * 0.13, () => {
      const lane = ((i * 3) % 8) - 3.5,
        m = ghostBlade(g),
        p = v3(o.x - S * 4 + C * lane * 1.5, 0, o.z - C * 4 - S * lane * 1.5),
        set = new Set<unknown>(),
        c = col([2.4, 1.9, 0.9], 0.5),
        draw = beat(0.045, () => g.fx.slashes.add(p, a.f, 0, { a0: -0.9, a1: 0.9, r0: 0.8, r1: 2.3, dur: 0.18, col: c, follow: p }));
      m.m.scale.setScalar(3.6);
      m.m.rotation.order = 'YXZ';
      m.m.rotation.set(Math.PI / 2, a.f, 0);
      g.snd.play('dash', 0.6, 0.7 + rnd(0.2));
      during(
        g,
        1.15,
        (_, dt) => {
          p.x += S * 19 * dt;
          p.z += C * 19 * dt;
          p.y = heightAt(p.x, p.z) + 1;
          m.m.position.copy(p);
          draw(dt);
          sparks(g, p, 0.5, [2.4, 1.8, 0.8], 0.5);
          g.fx.light(p, 5, vec([2.4, 1.8, 0.8]), 30);
          g.combat.line(
            h,
            p.x,
            p.z,
            a.f,
            1.6,
            1.15,
            pow(h, 'einherjar', { kb: 9, po: 3, cut: 'h', stop: 0.03, shake: 5, ult: 0, st: { sunder: 5 } }),
            set,
          );
        },
        m.gone,
      );
    });
  yield* tail(h, 0.5, 0.3);
};
const ragnarok: Move = function* (h, g) {
  h.model.play('shout', 0.9);
  h.guard = 0;
  if (h.mine) {
    h.inv = 1;
    h.vel.set(0, 0, 0);
    g.slowmo(0.5);
  }
  g.snd.play('ultcharge');
  g.cineZoom(1.15, 1.2);
  yield* until(h, 0.5, (t) => {
    h.model.size = 1 + t * 0.7;
    sparks(g, h.pos, 1.5, [2.2, 0.7, 0.12], 4, SHAPE.FLAME);
  });
  const T = 10;
  h.buff.ragna = T;
  g.snd.play('roar', 1, 0.8);
  g.snd.play('doom', 0.8);
  g.combat.boom(h.pos.clone(), 4.5, 'fire', 1.4);
  coat(g, h, T, [3.3, 1, 0.15], () => h.buff.ragna > 0, { size: 1.15, k: 0.95 });
  g.fx.disc(DISC.RAYS, h.pos, 7, 0.6, col([3.2, 1.1, 0.2]));
  g.combat.blast(
    h,
    h.pos.x,
    h.pos.z,
    4.8,
    pow(h, 'ragnarok', { mul: pow(h, 'ragnarok').mul * 3, kb: 14, up: 6, po: 8, stop: 0.12, shake: 14, ult: 0, st: { burn: 5, stun: 1 } }),
  );
  during(
    g,
    T,
    (t, dt) => {
      if (!h.alive) return false;
      h.model.size = 1.35 + Math.max(0, 0.12 - t) - Math.max(0, t - T + 0.4) * 0.85;
      if (Math.random() < dt * 40) sparks(g, h.pos, 0.7, [2, 0.6, 0.1], 3, SHAPE.FLAME);
      g.fx.light(h.pos.clone().setY(h.pos.y + 1.4), 6, vec([2.6, 0.9, 0.2]), 24);
    },
    () => (h.model.size = 1),
  );
  yield* tail(h, 0.25);
};

// ------------------------------------------------------------------ mage
const firewall: Move = function* (h, g, a) {
  cast(h, 'push', a.f, 1.3);
  yield* until(h, 0.2);
  g.snd.play('fire', 1, 0.7);
  const W = 3.6 * wide(h, 'firewall'),
    sx = Math.cos(a.f),
    sz = -Math.sin(a.f),
    N = Math.round(W / 0.9),
    T = 6;
  for (let i = -N; i <= N; i++) {
    const k = i / N,
      x = a.tx + sx * k * W,
      z = a.tz + sz * k * W;
    g.combat.later(Math.abs(k) * 0.22, () => {
      const p = on(x, z);
      g.fx.flash(p.clone().setY(p.y + 0.6), 3, 0.3, [3, 1.1, 0.2]);
      for (let j = 0; j < 5; j++) sparks(g, p, 0.5, [2, 0.7, 0.12], 4, SHAPE.FLAME);
      if (i % 2 === 0) g.combat.zone(h, 'fire', x, z, 1.15, T, 0.4, pow(h, 'firewall', { kb: 2, quiet: true, st: { burn: 3 } }));
    });
  }
  during(g, T, (t, dt) => {
    const n = dt * 22 * W * Math.min(1, (T - t) * 2);
    for (let i = 0; i < n || Math.random() < n - i; i++) {
      const k = rnd(-1, 1) * W,
        p = on(a.tx + sx * k, a.tz + sz * k);
      g.fx.parts.add({
        x: p.x + rnd(-0.2, 0.2),
        y: p.y + 0.2,
        z: p.z + rnd(-0.2, 0.2),
        vy: rnd(1.8, 4),
        life: rnd(0.35, 0.6),
        s0: rnd(0.5, 0.95),
        s1: 0.08,
        shape: SHAPE.FLAME,
        r: 1.5,
        g: 0.5,
        b: 0.08,
      });
      if (i > 14) break;
    }
  });
  yield* tail(h, 0.3);
};
const balllight: Move = function* (h, g, a) {
  cast(h, 'push', a.f, 1.2);
  yield* until(h, 0.2);
  g.snd.play('zap', 1, 0.6);
  const p = fwd(h, 1),
    c = EL.arc.c,
    hit = pow(h, 'balllight', { kb: 2, po: 0.6, stop: 0.012, shake: 2, st: { shock: 4, stun: 0.12 } }),
    zap = beat(0.24, () => {
      const list = near(g, p, 3.6).slice(0, 3),
        at = v3(p.x, p.y + 1, p.z);
      for (const e of list) {
        const L = Math.hypot(e.pos.x - p.x, e.pos.z - p.z) || 1;
        g.combat.bolt(at, chest(e));
        g.combat.deal(h, e, hit, (e.pos.x - p.x) / L, (e.pos.z - p.z) / L);
      }
      if (list.length) g.snd.play('zap', 0.4, 1.3);
      else g.fx.zaps.add(at, on(p.x + rnd(-1.6, 1.6), p.z + rnd(-1.6, 1.6)), col(c, 0.7), 0.06, 0.16);
    });
  during(
    g,
    3.6,
    (t, dt) => {
      p.x += Math.sin(a.f) * 3.3 * dt;
      p.z += Math.cos(a.f) * 3.3 * dt;
      p.y = heightAt(p.x, p.z);
      const y = p.y + 1 + Math.sin(t * 6) * 0.08;
      g.fx.orbs.keep(p, { kind: ORB.PLASMA, x: p.x, y, z: p.z, size: 1.05 + Math.sin(t * 9) * 0.06, col: [1.1, 1.4, 3.4], k: 1.2 });
      g.fx.light(v3(p.x, y, p.z), 6, vec(c, 0.8), 36);
      zap(dt);
    },
    () => {
      g.combat.boom(p, 2.4, 'arc', 1);
      g.combat.blast(h, p.x, p.z, 2.6, { ...hit, mul: hit.mul * 3, kb: 9, po: 3, stop: 0.05, shake: 6 });
    },
  );
  yield* tail(h, 0.28);
};
const comet: Move = function* (h, g, a) {
  cast(h, 'push', a.f, 1.1);
  yield* until(h, 0.22);
  g.snd.play('ice', 1, 0.5);
  g.snd.play('rumble', 0.7, 1.2);
  const K = wide(h, 'comet'),
    p = fwd(h, 1.2),
    o = thing(g, geo('snow')),
    set = new Set<unknown>(),
    ax = v3(Math.cos(a.f), 0, -Math.sin(a.f)),
    trail = beat(0.12, () => g.fx.disc(DISC.ICE, p, 0.8 + r() * 0.8, 1.4, col([0.6, 1.5, 2.4])));
  o.u.uFlashCol.value.setRGB(0.5, 1.3, 2.2);
  o.u.uFlash.value = 0.4;
  let t0 = 0;
  const r = () => (0.55 + t0 * 0.72) * K;
  during(
    g,
    1.35,
    (t, dt) => {
      t0 = t;
      const v = 7 + t * 5;
      p.x += Math.sin(a.f) * v * dt;
      p.z += Math.cos(a.f) * v * dt;
      p.y = heightAt(p.x, p.z);
      o.m.position.set(p.x, p.y + r() * 0.85, p.z);
      o.m.scale.setScalar(r());
      o.m.rotateOnWorldAxis(ax, (v * dt) / r());
      trail(dt);
      sparks(g, p, r(), [0.9, 1.9, 2.6], 2, SHAPE.SNOW);
      sparks(g, p, r(), [0.9, 1.9, 2.6], 3, SHAPE.SHARD);
      g.fx.light(v3(p.x, p.y + 1, p.z), 5, vec([0.5, 1.4, 2.4]), 30);
      g.combat.blast(
        h,
        p.x,
        p.z,
        r() + 0.3,
        pow(h, 'comet', { mul: pow(h, 'comet').mul * 0.6, kb: 9, po: 1.6, stop: 0.02, shake: 4, st: { chill: 0.35 } }),
        set,
      );
    },
    () => {
      o.gone();
      const R = 3 * K;
      g.combat.boom(p, R, 'ice', 1.2);
      g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: R, col: [0.9, 2.3, 3.4], life: 0.45, k: 1.2 });
      g.snd.play('shatter', 1);
      g.combat.blast(h, p.x, p.z, R, pow(h, 'comet', { kb: 9, up: 5, po: 4, stop: 0.09, shake: 11, st: { chill: 1.2 } }));
    },
  );
  yield* tail(h, 0.3);
};
const siphon: Move = function* (h, g, a) {
  cast(h, 'channel', a.f);
  h.model.hold = true;
  g.snd.play('beam', 0.8, 0.7);
  const list = near(g, h.pos, 7.5).slice(0, 4),
    ls = list.map(() => g.fx.laser(col([2.2, 0.35, 1.3]), 0.17)),
    T = 2.4;
  let k = 1,
    t0 = 0;
  // Drawn beside the action, so an interrupted cast still takes its threads away.
  during(
    g,
    T + 0.2,
    (_, dt) => {
      if (h.actId !== 'siphon') k -= dt * 6;
      if (k <= 0) return false;
      list.forEach((e, i) => {
        const l = ls[i],
          ok = !e.dead && !e.away && Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) < 9;
        l.a.copy(h.model.tip);
        if (ok) l.b.copy(chest(e));
        l.m.material.uniforms.uK.value = ok ? k * Math.min(1, t0 * 6) * (0.8 + 0.2 * Math.sin(t0 * 30 + i)) : 0;
        if (ok && Math.random() < dt * 30) {
          const q = rnd(1);
          g.fx.parts.add({
            x: l.b.x + (l.a.x - l.b.x) * q,
            y: l.b.y + (l.a.y - l.b.y) * q,
            z: l.b.z + (l.a.z - l.b.z) * q,
            vx: (l.a.x - l.b.x) * 1.4,
            vy: (l.a.y - l.b.y) * 1.4,
            vz: (l.a.z - l.b.z) * 1.4,
            life: 0.35,
            s0: 0.13,
            s1: 0.03,
            r: 2.4,
            g: 0.4,
            b: 1.3,
          });
        }
      });
    },
    () => ls.forEach((l) => g.fx.drop(l)),
  );
  const tick = beat(0.3, () => {
    for (const e of list)
      if (!e.dead && !e.away) {
        const L = Math.hypot(e.pos.x - h.pos.x, e.pos.z - h.pos.z) || 1;
        if (L > 9) continue;
        g.combat.deal(
          h,
          e,
          pow(h, 'siphon', { kb: 0, po: 0.3, stop: 0, shake: 1, st: { slow: 0.5 } }),
          (e.pos.x - h.pos.x) / L,
          (e.pos.z - h.pos.z) / L,
        );
        h.sip(0.006);
      }
  });
  yield* until(h, T, (t) => {
    t0 = t;
    h.steer = 0.55;
    tick(h.dt);
    if (t > 0.5) h.open = true;
    if (t > 0.9) h.loose = !list.some((e) => !e.dead);
  });
};
const totem: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.4);
  yield* until(h, 0.22);
  const p = on(a.tx, a.tz),
    o = thing(g, geo('stone')),
    T = 9,
    top = v3(p.x, p.y + 2.1, p.z);
  g.snd.play('rise', 0.8);
  g.snd.play('land', 0.9, 0.7);
  g.fx.chunks.burst(p, 9, 3, 6, 0.14);
  g.fx.disc(DISC.CRACK, p, 1.7, 2.4, col([1.8, 1.1, 2.4]));
  g.fx.disc(DISC.RUNE, p, 1.5, T, col([1.3, 0.8, 2]));
  o.u.uFlashCol.value.setRGB(1.4, 0.7, 2.4);
  const fire = beat(
    0.62,
    () => {
      const e = near(g, p, 8.5)[0];
      if (!e) return;
      o.u.uFlash.value = 0.6;
      g.snd.play('thrust', 0.5, 0.7);
      g.combat.shot(h, {
        x: top.x,
        y: top.y,
        z: top.z,
        a: Math.atan2(e.pos.x - p.x, e.pos.z - p.z),
        sp: 16,
        r: 0.4,
        life: 0.8,
        home: 6,
        size: 1.3,
        hit: pow(h, 'totem', { kb: 7, po: 2.2, cut: 'h', stop: 0.03, shake: 3 }),
        onHit: (q, s) => {
          if (q) g.fx.chunks.burst(on(s.x, s.z, 0.6), 5, 3, 4, 0.12);
        },
      });
    },
    0.3,
  );
  during(
    g,
    T,
    (t, dt) => {
      const k = Math.min(1, t * 5, (T - t) * 4);
      o.m.position.set(p.x, p.y - (1 - k) * 1.8, p.z);
      o.u.uFlash.value = Math.max(0, o.u.uFlash.value - dt * 3);
      fire(dt);
      g.fx.orbs.keep(top, {
        kind: ORB.MAGIC,
        x: top.x,
        y: top.y + 0.25 + Math.sin(t * 3) * 0.08,
        z: top.z,
        size: 0.42 * k,
        col: [1.8, 0.8, 3],
      });
      g.fx.light(top, 4, vec([1.4, 0.8, 2.2]), 14);
    },
    () => {
      g.fx.chunks.burst(p, 10, 3, 5, 0.15);
      o.gone();
    },
  );
  yield* tail(h, 0.3);
};
const rimeguard: Move = function* (h, g) {
  cast(h, 'raise', h.face, 1.7);
  yield* until(h, 0.16);
  g.snd.play('ice', 1, 0.7);
  g.snd.play('armor', 0.8);
  const T = 7;
  h.buff.rime = T;
  if (h.mine) h.shield = Math.max(h.shield, h.max * 0.4);
  g.fx.chunks.ring(h.pos, 1.3, 9, 0.6);
  g.fx.flash(h.pos.clone().setY(h.pos.y + 1), 6, 0.4, [1, 2.6, 4]);
  const cold = beat(0.5, () =>
    g.combat.arc(
      h,
      2.3,
      4,
      0,
      pow(h, 'rimeguard', { mul: pow(h, 'rimeguard').mul * 0.14, kb: 0, stop: 0, shake: 0, quiet: true, st: { chill: 0.3 } }),
    ),
  );
  during(
    g,
    T,
    (t, dt) => {
      if (!h.alive) return false;
      cold(dt);
      const pop = Math.min(1, t * 6);
      g.fx.orbs.keep(cold, { kind: ORB.DOME, x: h.pos.x, y: h.pos.y, z: h.pos.z, size: 1.35 * pop, col: [0.7, 1.9, 3], k: 0.7 });
      for (let i = 0; i < 5; i++) {
        const b = t * 2 + i * 1.257;
        g.fx.parts.add({
          x: h.pos.x + Math.sin(b) * 0.95,
          y: h.pos.y + 0.8 + Math.sin(t * 3 + i * 2) * 0.35,
          z: h.pos.z + Math.cos(b) * 0.95,
          life: 0.06,
          s0: 0.5,
          s1: 0.5,
          shape: SHAPE.SHARD,
          rot: b,
          r: 0.8,
          g: 1.2,
          b: 1.7,
        });
      }
      if (Math.random() < dt * 14) sparks(g, h.pos, 1.8, [0.9, 1.9, 2.6], 0.8, SHAPE.SNOW);
      g.fx.light(h.pos.clone().setY(h.pos.y + 1), 4, vec([0.5, 1.4, 2.2]), 14);
    },
    () => {
      h.buff.rime = 0;
      if (!h.alive) return;
      g.combat.boom(h.pos.clone(), 3, 'ice', 1.1);
      g.snd.play('shatter', 0.9);
      g.combat.blast(h, h.pos.x, h.pos.z, 3.3, pow(h, 'rimeguard', { kb: 10, po: 3, stop: 0.07, shake: 8, st: { chill: 0.7 } }));
    },
  );
  yield* tail(h, 0.26, 0.6);
};
const starswarm: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.3);
  g.snd.play('arcane', 1, 1.2);
  const N = 12,
    c = EL.arcane.c;
  let left = N;
  const loose = beat(
    0.14,
    () => {
      if (left <= 0) return;
      left--;
      const b = h.model.tip.y,
        q = left * 0.524 + h.t;
      g.snd.play('bolt', 0.35, 1.3 + left * 0.04);
      g.combat.shot(h, {
        x: h.pos.x + Math.sin(q) * 1.1,
        y: Math.max(h.pos.y + 1.6, b),
        z: h.pos.z + Math.cos(q) * 1.1,
        a: q,
        sp: 13,
        r: 0.34,
        life: 1.5,
        home: 9,
        size: 1.05,
        hit: pow(h, 'starswarm', { kb: 3, po: 0.9, stop: 0.014, shake: 2 }),
      });
    },
    0.5,
  );
  during(g, 0.5 + N * 0.15, (t, dt) => {
    if (!h.alive) return false;
    loose(dt);
    for (let i = 0; i < left; i++) {
      const b = i * 0.524 + t * 4,
        r = 1.1 * Math.min(1, t * 3);
      g.fx.parts.add({
        x: h.pos.x + Math.sin(b) * r,
        y: h.pos.y + 1.5 + Math.sin(t * 5 + i) * 0.12,
        z: h.pos.z + Math.cos(b) * r,
        life: 0.06,
        s0: 0.34,
        s1: 0.3,
        shape: SHAPE.SPARK,
        rot: b,
        r: c[0] * 0.7,
        g: c[1] * 0.7,
        b: c[2] * 0.7,
      });
    }
    g.fx.light(h.pos.clone().setY(h.pos.y + 1.6), 5, vec(c, 0.5), 20);
  });
  yield* tail(h, 0.4, 0.7);
};
const breath: Move = function* (h, g, a) {
  cast(h, 'channel', a.f);
  h.model.hold = true;
  g.snd.play('fire', 1, 0.6);
  const maw = beat(0.12, () => {
    const b = h.face + rnd(-0.4, 0.4),
      d = rnd(2.2, 4.6);
    g.fx.orbs.add({
      kind: ORB.BLAST,
      x: h.pos.x + Math.sin(b) * d,
      y: h.pos.y + 0.7,
      z: h.pos.z + Math.cos(b) * d,
      size: 0.5 + d * 0.16,
      col: [3.2, 1.1, 0.16],
      life: 0.42,
    });
  });
  const T = 1.9,
    L = 5.2,
    W = 0.62,
    tick = beat(0.15, (n) => {
      g.combat.arc(h, L, W, h.face, pow(h, 'breath', { kb: 1.5, po: 0.4, stop: 0.01, shake: 2, st: { burn: 3.5 } }));
      if (n % 3 === 0) g.snd.play('fire', 0.4, 0.8 + rnd(0.3));
    });
  yield* until(h, T, (t) => {
    h.steer = 0.55;
    if (t > 0.12) tick(h.dt);
    if (t > 0.25) maw(h.dt);
    const m = h.model.tip;
    for (let i = 0; i < 4; i++)
      if (Math.random() < h.dt * 60) {
        const b = h.face + rnd(-W, W) * 0.8,
          v = rnd(8, 12);
        g.fx.parts.add({
          x: m.x,
          y: m.y - 0.1,
          z: m.z,
          vx: Math.sin(b) * v + h.vel.x,
          vz: Math.cos(b) * v + h.vel.z,
          vy: rnd(-1.4, 0.8),
          drag: 1.2,
          life: rnd(0.35, 0.6),
          s0: 0.2,
          s1: rnd(0.8, 1.4),
          shape: SHAPE.FLAME,
          r: 1.2,
          g: 0.42,
          b: 0.07,
        });
      }
    g.fx.light(fwd(h, 2.4).setY(h.pos.y + 1), 7, vec([2.8, 1, 0.2]), 40);
    if (t > 0.6) h.open = true;
  });
};
const tempest: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 1.2);
  yield* until(h, 0.24);
  g.snd.play('rumble', 0.9);
  const p = on(a.tx, a.tz),
    T = 6.5,
    R = 3.6,
    H = 5.2,
    hit = beat(
      0.42,
      () => {
        const e = near(g, p, R);
        if (!e.length) return;
        const q = e[Math.floor(Math.random() * e.length)];
        g.combat.strike(h, q.pos, 1.2, pow(h, 'tempest', { kb: 4, po: 1.6, stop: 0.02, shake: 4, st: { shock: 4, stun: 0.25 } }));
      },
      0.4,
    );
  during(g, T, (t, dt) => {
    const e = near(g, p, 9)[0];
    if (e) {
      const d = v3(e.pos.x - p.x, 0, e.pos.z - p.z),
        L = d.length();
      if (L > 0.3) p.addScaledVector(d, (Math.min(3, L * 2) * dt) / L);
    }
    p.y = heightAt(p.x, p.z);
    for (let i = 0; i < 3; i++)
      if (Math.random() < dt * 46) {
        const b = rnd(6.28),
          d = Math.sqrt(Math.random()) * R * 0.75;
        g.fx.parts.add({
          x: p.x + Math.cos(b) * d,
          y: p.y + H + rnd(-0.3, 0.3),
          z: p.z + Math.sin(b) * d,
          vx: rnd(-0.4, 0.4),
          vz: rnd(-0.4, 0.4),
          life: 0.8,
          s0: 0.9,
          s1: 1.5,
          shape: SHAPE.PUFF,
          add: 0,
          r: 0.09,
          g: 0.1,
          b: 0.16,
          a: 0.55 * Math.min(1, t * 2, (T - t) * 2),
        });
        g.fx.parts.add({
          x: p.x + Math.sin(b) * d,
          y: p.y + H,
          z: p.z + Math.cos(b) * d,
          vy: -13,
          life: 0.38,
          s0: 0.05,
          s1: 0.05,
          stretch: 0.3,
          r: 0.4,
          g: 0.55,
          b: 1,
        });
      }
    hit(dt);
  });
  yield* tail(h, 0.34);
};
/** Leave a mark, and be pulled back to it. */
const rewind: Move = function* (h, g) {
  cast(h, 'raise', h.face, 1.8);
  yield* until(h, 0.14);
  g.snd.play('chime', 1, 0.7);
  const p = h.pos.clone(),
    hp = h.hp,
    T = 4;
  g.fx.disc(DISC.RUNE, p, 1.5, T, col([1.7, 1, 2.8]));
  g.fx.disc(DISC.SWIRL, p, 2, T, col([1.2, 0.7, 2.2]));
  h.ghosts.snap();
  during(
    g,
    T,
    (t, dt) => {
      if (!h.alive) return false;
      const b = -t * 5;
      for (const k of [0, 3.14])
        g.fx.parts.add({
          x: p.x + Math.sin(b + k) * 1.1,
          y: p.y + 0.2 + t * 0.3,
          z: p.z + Math.cos(b + k) * 1.1,
          life: 0.35,
          s0: 0.12,
          s1: 0.03,
          r: 1.7,
          g: 1,
          b: 2.8,
        });
      if (Math.random() < dt * 14) sparks(g, p, 1, [1.7, 1, 2.8], 1.5, SHAPE.GLYPH);
      g.fx.light(v3(p.x, p.y + 1, p.z), 3.5, vec([1.3, 0.8, 2.2]), 10);
    },
    () => {
      if (!h.alive || g.mode !== 'run') return;
      const q = h.pos.clone();
      g.combat.boom(q, 3.2, 'arcane', 1.2);
      g.combat.blast(h, q.x, q.z, 3.4, pow(h, 'rewind', { kb: 10, po: 4, stop: 0.08, shake: 9, st: { stun: 0.6 } }));
      g.combat.bolt(q.clone().setY(q.y + 1), p.clone().setY(p.y + 1), [2.2, 1, 3.4]);
      g.snd.play('blink', 1, 0.8);
      if (h.mine) {
        h.place(p.x, p.z);
        h.inv = Math.max(h.inv, 0.5);
        if (hp > h.hp) g.healMe((hp - h.hp) * 0.5);
      }
      g.fx.flash(p.clone().setY(p.y + 1), 5, 0.35, [2, 1.2, 3.6]);
    },
  );
  yield* tail(h, 0.2, 0.7);
};
const winter: Move = function* (h, g) {
  cast(h, 'raise', h.face, 0.8);
  h.guard = 0;
  if (h.mine) {
    h.inv = 1.3;
    h.vel.set(0, 0, 0);
    g.slowmo(0.5);
  }
  g.snd.play('ultcharge');
  g.cineZoom(0.9, 1.6);
  g.fx.disc(DISC.RUNE, h.pos, 3.2, 1.2, col([1, 2.4, 3.4]), { follow: h.pos });
  yield* until(h, 0.55, () => sparks(g, h.pos, 4, [1, 2, 2.8], 3, SHAPE.SNOW));
  const p = h.pos.clone(),
    R = 11;
  if (h.mine) g.pipe.flash = 0.35;
  g.snd.play('frostnova', 1, 0.7);
  g.fx.disc(DISC.ICE, p, R, 3.4, col([0.6, 1.6, 2.6]));
  g.fx.disc(DISC.RING, p, R, 0.6, col([1.2, 2.6, 3.6]));
  g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: R * 0.8, col: [0.8, 2, 3.2], life: 0.7, k: 1.1 });
  g.shock(p, 1);
  for (let i = 1; i < 6; i++) g.combat.later(i * 0.05, () => g.fx.chunks.ring(p, i * 2, 6 + i * 2, 0.7 + i * 0.12));
  g.combat.blast(
    h,
    p.x,
    p.z,
    R,
    pow(h, 'winter', { mul: pow(h, 'winter').mul * 0.2, kb: 0, stop: 0.1, shake: 10, ult: 0, st: { chill: 3, frost: 0.8, slow: 1 } }),
  );
  during(
    g,
    2,
    (_, dt) => {
      for (let i = 0; i < 3; i++)
        if (Math.random() < dt * 50) sparks(g, on(p.x + rnd(-R, R) * 0.7, p.z + rnd(-R, R) * 0.7), 1, [0.9, 1.8, 2.5], 1.4, SHAPE.SNOW);
      g.fx.light(p.clone().setY(p.y + 2), 12, vec([0.5, 1.4, 2.2]), 30);
    },
    () => {
      if (h.mine) g.pipe.flash = 0.25;
      g.snd.play('shatter', 1);
      g.snd.play('doom', 0.7, 1.3);
      for (const e of near(g, p, R)) {
        g.fx.chunks.ring(e.pos, e.r + 0.5, 5, 0.8);
        g.fx.parts.burst(8, chest(e), 4, 4, { life: 0.7, grav: 7, s0: 0.2, s1: 0.04, shape: SHAPE.SNOW, r: 1.2, g: 2.3, b: 3 });
      }
      g.combat.boom(p, 5, 'ice', 1.2);
      g.combat.blast(h, p.x, p.z, R, pow(h, 'winter', { kb: 9, po: 7, stop: 0.14, shake: 16, ult: 0 }));
    },
  );
  yield* tail(h, 0.4, 0.5);
};
const sunfall: Move = function* (h, g, a) {
  cast(h, 'raise', a.f, 0.7);
  h.guard = 0;
  if (h.mine) {
    h.inv = 1.3;
    h.vel.set(0, 0, 0);
    g.slowmo(0.4);
  }
  g.snd.play('ultcharge', 1, 0.8);
  g.cineZoom(0.88, 2);
  const p = on(a.tx, a.tz),
    R = 6,
    T = 2.3;
  g.fx.disc(DISC.RUNE, p, R, T, col([3, 1.3, 0.3]));
  const pull = beat(
    0.25,
    () =>
      g.combat.blast(
        h,
        p.x,
        p.z,
        R + 1,
        pow(h, 'sunfall', {
          mul: pow(h, 'sunfall').mul * 0.04,
          kb: -5,
          po: 0.4,
          stop: 0,
          shake: 2,
          ult: 0,
          quiet: true,
          st: { burn: 2, slow: 0.4 },
        }),
      ),
    0.6,
  );
  during(
    g,
    T,
    (t, dt) => {
      const u = t / T,
        y = p.y + 9 * (1 - u * u * u) + 1,
        s = 1.4 + u * 2.4;
      g.fx.orbs.keep(p, { kind: ORB.METEOR, x: p.x, y, z: p.z, size: s, col: [3.4, 1.3, 0.2], k: 1.2, dir: { x: 0, y: -1, z: 0 } });
      for (let i = 0; i < 3; i++) {
        const b = rnd(6.28);
        g.fx.parts.add({
          x: p.x + Math.cos(b) * s * 0.5,
          y: y + rnd(-0.5, 0.5) * s,
          z: p.z + Math.sin(b) * s * 0.5,
          vx: Math.cos(b) * 2,
          vy: rnd(1, 3),
          vz: Math.sin(b) * 2,
          life: 0.5,
          s0: 0.9,
          s1: 0.1,
          shape: SHAPE.FLAME,
          r: 1.6,
          g: 0.55,
          b: 0.08,
        });
      }
      g.fx.light(v3(p.x, y, p.z), 9 + u * 6, vec([3.4, 1.5, 0.4]), 60);
      pull(dt);
      if (Math.random() < dt * 20) sparks(g, p, R, [2.4, 1, 0.2], 4);
    },
    () => {
      if (h.mine) g.pipe.flash = 0.4;
      g.snd.play('doom', 1, 0.8);
      g.combat.boom(p, R, 'fire', 1.6);
      g.fx.chunks.burst(p, 34, 9, 12, 0.18);
      g.fx.disc(DISC.RAYS, p, R * 1.6, 0.7, col([3.4, 1.4, 0.3]));
      g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: R, col: [3.2, 1.2, 0.2], life: 0.55, k: 1.3 });
      g.shock(p, 1.2);
      g.combat.blast(
        h,
        p.x,
        p.z,
        R,
        pow(h, 'sunfall', { kb: 15, up: 8, po: 9, stop: 0.16, shake: 20, ult: 0, st: { burn: 6, stun: 1.2 } }),
        new Set(),
        0.3,
      );
      g.combat.zone(h, 'fire', p.x, p.z, R * 0.75, 6, 0.5, { mul: 0.35, el: 'fire', kb: 0, quiet: true, power: true, st: { burn: 3 } });
    },
  );
  yield* until(h, 0.7);
  yield* tail(h, 0.4, 0.6);
};

Object.assign(MOVES, {
  parry,
  counter,
  icebreaker,
  flamewheel,
  shadowstep,
  cyclone,
  banner,
  swordrain,
  bloodrite,
  fissure,
  sunshield,
  einherjar,
  ragnarok,
  firewall,
  balllight,
  comet,
  siphon,
  totem,
  rimeguard,
  starswarm,
  breath,
  tempest,
  rewind,
  winter,
  sunfall,
});
Object.assign(RANGE, { swordrain: 8, firewall: 5.5, totem: 5, tempest: 8.5, sunfall: 8 });

// ------------------------------------------------------------------ around every cast
/** What a form adds to any ability, and the spark that makes formulas. Runs on every machine right after the move starts. */
export function spellCast(g: Game, h: Hero, e: ActEv) {
  const A = ABILITIES[e.a];
  if (h.buff.ragna > 0 && !A && (ATK[e.a] || e.a === 'dashcut' || ['smash', 'upper', 'crush', 'mill'].includes(e.a)) && melee(h))
    g.combat.later(0.16, () =>
      bow(
        g,
        h,
        e.f,
        {
          mul: pow(h, 'ragnarok').mul * 0.8,
          el: 'fire',
          kb: 6,
          po: 1.5,
          cut: 'h',
          stop: 0.02,
          shake: 3,
          power: true,
          ult: 0,
          st: { burn: 3 },
        },
        [2.8, 1, 0.2],
      ),
    );
  if (!A) return;
  for (const f of formsIn(e.a, e.n)) {
    if (f.shield && h.mine) h.shield = Math.max(h.shield, h.max * f.shield);
    if (f.haste) h.buff.haste = Math.max(h.buff.haste, f.haste);
    if (f.zone)
      g.combat.later(0.55, () =>
        g.combat.zone(h, f.zone!, e.tx, e.tz, 1.9, 4, 0.5, {
          mul: 0.22,
          el: f.zone!,
          kb: 0,
          quiet: true,
          power: true,
          st: f.zone === 'fire' ? { burn: 2 } : { chill: 0.24 },
        }),
      );
  }
  // Any hero's cast can be the first half, so friends can finish each other's formulas.
  const s = g.spark,
    k = s && g.time - s.at < FUSE_WINDOW && g.time - g.fuseAt > FUSE_REST ? fuseOf(s.el, A.el) : undefined;
  if (!k) {
    g.spark = { el: A.el, at: g.time };
    return;
  }
  g.spark = null;
  g.fuseAt = g.time;
  // a new character meets the formulas a little later
  if (h.mine && doorOpen(g.save, 'runes')) {
    deed(g, 'fuse');
    const at = fuseLevel((g.char.book[k] ?? 0) + 1);
    g.combat.later(0.42, () => {
      if (h.alive && g.mode === 'run') {
        const q = near(g, { x: e.tx, z: e.tz }, 3)[0]?.pos ?? near(g, h.pos, 6)[0]?.pos ?? v3(e.tx, 0, e.tz);
        g.emit({ t: 'fuse', p: h.id, k, x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10, n: at });
      }
    });
  }
}
