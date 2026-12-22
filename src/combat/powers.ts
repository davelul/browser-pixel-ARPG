import * as THREE from 'three';
import type { Enemy } from '../entities/enemy';
import { DISC } from '../fx/fx';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import type { St } from '../game/events';
import type { Hit } from './combat';

/** What gear powers remember between blows. Only the hero on this screen uses them. */
const mem = { leap: 0, bell: 0, casts: 0, hollow: 0, rime: 0, arms: 0, quiet: 0, rain: 0, clock: 0 };
/** Enemies with venom in them, and when it wears off. */
let sick = new WeakMap<Enemy, number>();
const near = (g: Game, p: THREE.Vector3, r: number) => g.enemies.filter((e) => !e.away && !e.dead && e.dist(p) < r + e.r);

export function powerDamage(g: Game, h: Hero, e: Enemy, hit: Hit) {
  const p = h.sheet.pow,
    pct = (n = 0) => 1 + n / 100;
  let k = 1;
  if (e.def.boss || e.affix) k *= pct(p.giant);
  if (e.hp >= e.max) k *= pct(p.opener);
  if (e.burn > 0) k *= pct(p.brand);
  if (e.frozen > 0 || e.chill > 0) k *= pct(p.frost);
  if (h.hurtT > 4) k *= pct(p.calm);
  if (p.hunger) k *= pct(p.hunger * Math.min(1, g.streak / 15));
  if (p.crowd) k *= pct(p.crowd * Math.min(6, near(g, h.pos, 4.5).length));
  if (mem.hollow) k *= pct(mem.hollow * 2);
  if (h.sheet.uniq.has('hawk')) k *= 1 + 0.5 * Math.max(0, Math.min(1, (e.dist(h.pos) - 3) / 9));
  if (p.leap && mem.leap > 0 && !hit.quiet) {
    // one swing may strike several, so the bonus lasts for the rest of that swing
    mem.leap = Math.min(mem.leap, 0.12);
    k *= pct(p.leap);
  }
  return k;
}
/** What a blow leaves in the one it strikes. */
export function powerStatus(h: Hero, e: Enemy, hit: Hit, st: St) {
  if (!h.sheet.uniq.has('venom') || (hit.quiet && !st.bleed)) return;
  st.bleed = Math.max(st.bleed ?? 0, 4);
  st.bdps = Math.max(st.bdps ?? 0, h.sheet.s.dmg * 0.35);
  sick.set(e, mem.clock + st.bleed);
}
/** Bright arrows out of the sky, then the blow where they land. */
function arrowRain(g: Game, h: Hero, e: Enemy) {
  const at = e.pos.clone(),
    r = 2.2;
  g.snd.play('volley', 0.5, 1.2, at);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      q = r * Math.sqrt(i / 9);
    for (let j = 0; j < 4; j++)
      g.fx.parts.add({
        x: at.x + Math.cos(a) * q,
        y: at.y + 6 + (i % 3) + j * 0.35,
        z: at.z + Math.sin(a) * q,
        vy: -24,
        life: 0.25 + (i % 3) * 0.05,
        s0: 0.13 - j * 0.025,
        s1: 0.05,
        r: 3,
        g: 2.5,
        b: 1.1,
      });
  }
  g.combat.later(0.24, () => {
    g.fx.disc(DISC.RING, at, r, 0.45, new THREE.Color(3, 2.4, 1));
    g.combat.blast(h, at.x, at.z, r, { mul: 1.3, el: 'phys', kb: 3, power: true, quiet: true });
  });
}
export function powerHit(g: Game, h: Hero, e: Enemy, hit: Hit) {
  const p = h.sheet.pow;
  if (hit.quiet) return;
  const u = h.sheet.uniq;
  if (hit.basic && u.has('twins'))
    g.combat.later(0.08, () => {
      if (e.dead || e.away) return;
      const dx = e.pos.x - h.pos.x,
        dz = e.pos.z - h.pos.z,
        l = Math.hypot(dx, dz) || 1;
      g.combat.deal(h, e, { mul: hit.mul * 0.4, el: hit.el, kb: 0, quiet: true, cut: hit.cut }, dx / l, dz / l);
    });
  if (u.has('rain') && ++mem.rain >= 6) {
    mem.rain = 0;
    arrowRain(g, h, e);
  }
  if (hit.basic && p.spark && Math.random() * 100 < p.spark)
    g.combat.chain(h, e, 3, { mul: 0.6, el: 'arc', st: { shock: 3 }, power: true });
  if (p.bell && ++mem.bell >= 12) {
    mem.bell = 0;
    const at = e.pos.clone();
    g.combat.later(0.1, () => {
      g.fx.disc(DISC.RING, at, 3.4, 0.6, new THREE.Color(1.6, 2.1, 3.4));
      g.fx.disc(DISC.WAVE, at, 3.4, 0.45, new THREE.Color(2.4, 2.2, 1.6));
      g.snd.play('toll', 0.6, 1.5);
      g.combat.blast(h, at.x, at.z, 3.2, { mul: p.bell! / 100, el: 'arcane', kb: 5, power: true, quiet: true, st: { stun: 0.8 } });
    });
  }
}
export function powerKill(g: Game, h: Hero, e: Enemy, p: THREE.Vector3) {
  const w = h.sheet.pow;
  if (h.sheet.uniq.has('venom') && (sick.get(e) ?? 0) > mem.clock - 0.6)
    g.combat.zone(h, 'poison', p.x, p.z, 2, 3, 0.5, {
      mul: 0.3,
      el: 'arcane',
      kb: 0,
      quiet: true,
      power: true,
      st: { bleed: 2 },
    });
  if (w.feast) g.healMe((h.max * w.feast) / 100, true);
  if (h.sheet.uniq.has('hollow')) mem.hollow = Math.min(20, mem.hollow + 1);
  if (w.echo && Math.random() * 100 < w.echo)
    g.combat.later(0.09, () => {
      g.combat.boom(p, 2.3, 'arcane', 0.5);
      g.combat.blast(h, p.x, p.z, 2.3, { mul: 0.7, el: 'arcane', kb: 5, power: true, quiet: true });
    });
}
export function powerHurt(g: Game, h: Hero) {
  if (mem.hollow >= 5) g.pop(h.pos, 'POWER UNLEASHED', '#a88ab0', 0.9);
  mem.hollow = 0;
  mem.quiet = 0;
  if (h.sheet.uniq.has('rime') && mem.rime <= 0) {
    mem.rime = 4;
    g.combat.later(0.05, () => {
      g.combat.boom(h.pos.clone(), 3.6, 'ice', 1);
      g.combat.blast(h, h.pos.x, h.pos.z, 3.6, { mul: 1, el: 'ice', kb: 4, power: true, quiet: true, st: { chill: 1 } });
    });
  }
}
export function powerPerfect(g: Game, h: Hero) {
  const n = h.sheet.pow.grace;
  if (n) g.healMe((h.max * n) / 100);
}
export function powerDash(g: Game, h: Hero, from: THREE.Vector3) {
  const p = h.sheet.pow;
  if (p.leap) mem.leap = 2.5;
  if (p.cloud)
    g.combat.zone(h, 'poison', from.x, from.z, 2, 3, 0.5, {
      mul: p.cloud / 100,
      el: 'arcane',
      kb: 0,
      quiet: true,
      power: true,
      st: { slow: 0.6 },
    });
  if (h.sheet.uniq.has('drake'))
    near(g, h.pos, 6)
      .sort((a, b) => a.dist(h.pos) - b.dist(h.pos))
      .slice(0, 3)
      .forEach((e, i) =>
        g.combat.later(0.06 + i * 0.07, () =>
          g.combat.strike(h, e.pos, 1.2, { mul: 0.9, el: 'arc', kb: 4, power: true, quiet: true, st: { shock: 3 } }),
        ),
      );
}
/** An ability was just used. */
export function powerCast(g: Game, h: Hero, id: string) {
  const u = h.sheet.uniq;
  if (u.has('sunseal'))
    g.combat.zone(h, 'fire', h.pos.x, h.pos.z, 2.2, 3.5, 0.5, {
      mul: 0.35,
      el: 'fire',
      kb: 0,
      quiet: true,
      power: true,
      st: { burn: 2 },
    });
  if (u.has('fourth') && ++mem.casts >= 4) {
    mem.casts = 0;
    h.cd[id] = 0.4;
    g.pop(h.pos, 'READY AGAIN!', '#a8f4ff', 1.1);
  }
}
export function powerTick(g: Game, h: Hero, dt: number) {
  mem.clock += dt;
  mem.leap -= dt;
  mem.rime -= dt;
  if (!h.alive) {
    mem.hollow = 0;
    return;
  }
  const n = h.sheet.pow.shell;
  mem.quiet += dt;
  if (n && mem.quiet > 8 && h.shield < 1) {
    mem.quiet = 0;
    h.shield = (h.max * n) / 100;
    g.snd.play('clank', 0.4, 1.4);
    g.fx.disc(DISC.RING, h.pos, 1.3, 0.5, new THREE.Color(1.2, 2, 3));
  }
  if (h.sheet.uniq.has('kraken') && (mem.arms -= dt) <= 0 && near(g, h.pos, 3.4).length) {
    mem.arms = 5;
    g.combat.boom(h.pos.clone(), 3.4, 'ice', 0.6);
    g.combat.blast(h, h.pos.x, h.pos.z, 3.4, { mul: 1.8, el: 'arcane', kb: -5, power: true, quiet: true, st: { slow: 2 } });
  }
}
/** Nothing is carried from one trip to the next. */
export function powerReset() {
  Object.assign(mem, { leap: 0, bell: 0, casts: 0, hollow: 0, rime: 0, arms: 0, quiet: 0, rain: 0, clock: 0 });
  sick = new WeakMap();
}
