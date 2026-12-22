import * as THREE from 'three';
import type { Enemy } from '../entities/enemy';
import { DISC } from '../fx/fx';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import type { Hit } from './combat';

/** What gear powers remember between blows. Only the hero on this screen uses them. */
const mem = { leap: 0, bell: 0, casts: 0, hollow: 0, rime: 0, arms: 0, quiet: 0 };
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
  if (p.leap && mem.leap > 0 && !hit.quiet) {
    // one swing may strike several, so the bonus lasts for the rest of that swing
    mem.leap = Math.min(mem.leap, 0.12);
    k *= pct(p.leap);
  }
  return k;
}
export function powerHit(g: Game, h: Hero, e: Enemy, hit: Hit) {
  const p = h.sheet.pow;
  if (hit.quiet) return;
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
export function powerKill(g: Game, h: Hero, p: THREE.Vector3) {
  const w = h.sheet.pow;
  if (w.feast) g.healMe((h.max * w.feast) / 100, true);
  if (h.sheet.uniq.has('hollow')) mem.hollow = Math.min(20, mem.hollow + 1);
  if (w.echo && Math.random() * 100 < w.echo)
    g.combat.later(0.09, () => {
      g.combat.boom(p, 2.3, 'arcane', 0.5);
      g.combat.blast(h, p.x, p.z, 2.3, { mul: 0.7, el: 'arcane', kb: 5, power: true, quiet: true });
    });
}
export function powerHurt(g: Game, h: Hero) {
  if (mem.hollow >= 5) g.pop(h.pos, 'KRAFTEN SLIPPER', '#a88ab0', 0.9);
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
    g.pop(h.pos, 'KLAR IGJEN!', '#a8f4ff', 1.1);
  }
}
export function powerTick(g: Game, h: Hero, dt: number) {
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
  Object.assign(mem, { leap: 0, bell: 0, casts: 0, hollow: 0, rime: 0, arms: 0, quiet: 0 });
}
