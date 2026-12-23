import * as THREE from 'three';
import type { Enemy } from '../entities/enemy';
import { rooted } from '../entities/nests';
import { DISC, SHAPE } from '../fx/fx';
import type { Ev, HitEv } from '../game/events';
import type { Game } from '../game/game';
import type { Host } from '../game/host';
import { rnd } from '../engine/util';

type Slam = Extract<Ev, { t: 'slam' }>;
/** How much an enemy can take before it loses its balance. */
export const balance = (e: Enemy) => (1.7 + e.r * 6) * (e.affix ? 1.8 : 1);
const heavy = (e: Enemy) => 0.45 + e.r * 1.1;

// ------------------------------------------------------------------ the host decides
/** Balance, launches and shoves. Runs on the host for every hit, before the damage lands. */
export function struck(w: Host, e: Enemy, v: HitEv, d: number) {
  if (e.def.boss || e.shield > 0) return;
  const st = v.st;
  if (st?.bleed) {
    e.bleed = Math.max(e.bleed, st.bleed);
    e.bleedDps = Math.max(e.bleedDps, st.bdps ?? 2);
    e.by.bleed = v.p;
  }
  // A nest has roots. It can bleed, but nothing tips it over or throws it.
  if (rooted(e.kind)) return;
  if (v.po && e.broken <= 0) {
    e.poise += v.po;
    e.poiseT = 1.4;
    if (e.poise >= balance(e)) {
      e.poise = 0;
      e.broken = 1.9;
      e.stun = Math.max(e.stun, 1.7);
      w.interrupt(e);
      w.emit({ t: 'brk', id: e.id });
    }
  }
  if (v.up && !e.def.fly && e.y < 1.6) {
    e.vy = v.up / (0.75 + e.r * 0.8);
    e.y = Math.max(e.y, 0.05);
    e.air = e.tossed = true;
    e.stun = Math.max(e.stun, 0.9);
    e.vel.multiplyScalar(0.25);
    w.interrupt(e);
  } else if (e.tossed && e.air) {
    // Every hit in the air keeps the enemy up a little longer.
    e.vy = Math.max(e.vy, 3.2);
    e.stun = Math.max(e.stun, 0.6);
  }
  if (Math.hypot(e.vel.x, e.vel.z) > 6 && (v.kb ?? 0) >= 9) {
    e.flung = 0.6;
    e.stun = Math.max(e.stun, 0.35);
  }
  if (e.flung > 0 || e.tossed) {
    e.flungD = Math.max(e.flungD, d * 0.4);
    e.flungP = v.p;
  }
}
/** Enemies in flight crash into each other, into walls and into the ground. */
export function crashes(w: Host, dt: number) {
  const beat = (w.bleedT -= dt) <= 0;
  if (beat) w.bleedT = 0.5;
  for (const e of [...w.enemies]) {
    if (e.dead) continue;
    if ((e.poiseT -= dt) <= 0) e.poise = Math.max(0, e.poise - dt * 2.4);
    if (e.bleed > 0) {
      e.bleed -= dt;
      if (beat && !e.away) {
        const d = Math.round(e.bleedDps * 5) / 10;
        w.emit({ t: 'tick', id: e.id, d, p: e.by.bleed ?? 0, k: 1 });
        w.wound(e, d, e.by.bleed ?? 0);
        if (e.dead) continue;
      }
    }
    if (e.tossed && !e.air) {
      e.tossed = false;
      hit(w, e, 'floor', 0.6);
      if (e.dead) continue;
    }
    if (e.flung <= 0) {
      if (!e.tossed) e.flungD = 0;
      e.bump = 0;
      continue;
    }
    e.flung -= dt;
    const sp = Math.hypot(e.vel.x, e.vel.z);
    if (sp < 4) {
      e.flung = 0;
      continue;
    }
    if (e.bump > 0.004) {
      e.flung = 0;
      e.stun = Math.max(e.stun, 0.9);
      hit(w, e, 'wall', 1);
      e.vel.multiplyScalar(-0.25);
      continue;
    }
    for (const o of [...w.enemies])
      if (
        o !== e &&
        !o.away &&
        !o.def.boss &&
        o.shield <= 0 &&
        o.flung <= 0 &&
        Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < (o.r + e.r) * 0.95
      ) {
        const k = rooted(o.kind) ? 0 : Math.min(1, heavy(e) / heavy(o));
        o.vel.x += e.vel.x * 0.75 * k;
        o.vel.z += e.vel.z * 0.75 * k;
        o.stun = Math.max(o.stun, 0.45);
        o.flungD = e.flungD * 0.7;
        o.flungP = e.flungP;
        w.interrupt(o);
        hit(w, o, 'foe', 1);
        e.vel.multiplyScalar(0.55);
        e.flung = Math.min(e.flung, 0.2);
        if (!o.dead && k && sp > 9) o.flung = 0.25;
        break;
      }
  }
}
function hit(w: Host, e: Enemy, k: Slam['w'], m: number) {
  const d = Math.max(1, Math.round(e.flungD * m)),
    x = e.vel.x,
    z = e.vel.z;
  w.emit({ t: 'slam', id: e.id, w: k, d, p: e.flungP, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 });
  w.wound(e, d, e.flungP, { x: x || 0.1, z, kb: 5, cut: 'd' });
}

// ------------------------------------------------------------------ everybody sees it
export function showBreak(g: Game, id: number) {
  const e = g.enemies.find((o) => o.id === id);
  if (!e) return;
  e.broken = 1.9;
  const c = new THREE.Vector3(e.pos.x, e.pos.y + Math.min(1.5, e.def.h * e.scale * 0.6), e.pos.z);
  e.body.flash(1);
  g.fx.disc(DISC.WAVE, e.pos, e.r * 3.4, 0.4, new THREE.Color(2.6, 2.1, 0.9));
  g.fx.flash(c, 5, 0.3, [3, 2.5, 1.2]);
  for (let i = 0; i < 9; i++) {
    const a = rnd(6.28);
    g.fx.parts.add({
      x: c.x,
      y: c.y,
      z: c.z,
      vx: Math.cos(a) * 6,
      vz: Math.sin(a) * 6,
      vy: rnd(1, 5),
      life: 0.45,
      grav: 9,
      drag: 2,
      s0: 0.12,
      s1: 0.04,
      spin: 12,
      r: 3,
      g: 2.4,
      b: 1,
    });
  }
  g.snd.play('clank', 0.9, 0.55);
  g.snd.play('block', 1);
  g.pop(c, 'STAGGERED', '#ffe08a', 0.95);
}
export function showSlam(g: Game, v: Slam) {
  const e = g.enemies.find((o) => o.id === v.id);
  if (!e) return;
  const p = e.pos,
    f = g.fx,
    big = Math.min(1.4, 0.6 + e.r),
    c = new THREE.Vector3(p.x, p.y + 0.4, p.z),
    L = Math.hypot(v.x, v.z) || 1;
  e.body.flash(0.8);
  e.body.push(v.x / L, v.z / L, 2.4);
  g.pop(new THREE.Vector3(p.x, p.y + 0.6, p.z), `${v.d}`, '#ffd9a0', 0.9);
  g.combat.shake(p, 4 * big);
  if (v.w === 'foe') {
    f.parts.add({ x: c.x, y: c.y + 0.3, z: c.z, life: 0.12, s0: 1.3, s1: 0.5, shape: SHAPE.SPARK, r: 2.6, g: 2.2, b: 1.4 });
    g.snd.play('hit', 0.8, 0.7);
    return;
  }
  f.parts.burst(9, p, 2.6 * big, 1.4, { shape: SHAPE.PUFF, add: 0, life: 0.6, drag: 3, s0: 0.3, s1: 1, r: 0.27, g: 0.23, b: 0.18, a: 0.6 });
  f.disc(DISC.WAVE, p, 1.7 * big, 0.3, new THREE.Color(1.1, 0.9, 0.6));
  f.chunks.burst(p, v.w === 'wall' ? 9 : 5, 4, 5, 0.11);
  if (v.w === 'wall') {
    f.disc(DISC.CRACK, p, 1.4 * big, 2, new THREE.Color(1.2, 0.9, 0.6));
    f.flash(c, 4, 0.2, [2.2, 1.8, 1.2]);
    if (v.p === g.me.id) g.feel(0.05, 7);
  }
  g.snd.play('land', 1, 0.55);
  g.snd.play('slam', 0.7, 1.2);
}
