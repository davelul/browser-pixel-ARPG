import * as THREE from 'three';
import type { Enemy } from '../entities/enemy';
import { DISC } from '../fx/fx';
import { isUlt } from '../game/spells';
import type { St } from '../game/events';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { rnd } from '../engine/util';
import type { Hit } from './combat';

/**
 * Every talent that does something during a fight, in one place. Plain numbers such as life and damage live in
 * stats.ts, and talents that reshape one ability sit with that ability in actions.ts. Only the hero's owner runs these.
 */
const near = (g: Game, p: THREE.Vector3, r: number) =>
  g.enemies.filter((e) => !e.away && e.dist(p) < r + e.r).sort((a, b) => a.dist(p) - b.dist(p));

/** Extra damage from talents, multiplied together. */
export function talentDamage(g: Game, h: Hero, e: Enemy, hit: Hit) {
  const t = h.sheet.t;
  let k = 1;
  if (hit.hv) k *= 1 + t('weight') * 0.12;
  if (hit.dash) k *= 1 + t('charger') * 0.4;
  if (h.buff.avatar > 0) k *= 1.3;
  if (h.buff.rite > 0) k *= 1.3;
  if (h.buff.ragna > 0) k *= 1.4;
  if (hit.quiet) return k;
  if (hit.basic && h.buff.chain > 0) k *= 1 + t('chain') * 0.1;
  if (e.frozen > 0) k *= 1 + t('shatter') * 0.15;
  if (t('sunburst') && hit.el === 'fire' && hit.power) k *= 1.25;
  if (t('duel') && near(g, h.pos, 5).length === 1) k *= 1.25;
  if (t('reaper')) k *= 1 + Math.min(0.3, near(g, h.pos, 4).length * 0.06);
  if (h.buff.revenge > 0) {
    k *= 1.6;
    h.buff.revenge = 0;
  }
  return k;
}
export const talentCrit = (h: Hero, e: Enemy) => (e.burn > 0 ? h.sheet.t('searing') * 5 : 0);
export function talentStatus(h: Hero, hit: Hit, crit: boolean, st: St) {
  const t = h.sheet.t;
  if (crit && hit.el === 'phys' && t('bleed')) {
    st.bleed = 4;
    st.bdps = h.sheet.s.dmg * 0.2 * t('bleed');
  }
  if (st.dps && t('inferno')) st.dps *= 1.6;
  if (t('sunburst') && hit.el === 'fire' && hit.power && !hit.quiet) st.stun = Math.max(st.stun ?? 0, 0.45);
}
export function talentHit(g: Game, h: Hero, e: Enemy, hit: Hit, dx: number, dz: number, at: THREE.Vector3) {
  const t = h.sheet.t,
    c = g.combat;
  if (hit.hv && t('pact') && h.pactT <= 0) {
    h.pactT = 0.35;
    g.healMe(h.max * 0.03, true);
  }
  if (h.buff.rite > 0 && !hit.quiet) h.sip(0.02);
  if (!hit.basic) return;
  if (Math.random() < t('flurry') * 0.15)
    c.later(0.1, () => {
      if (e.dead) return;
      c.mark(at, rnd(3.1), new THREE.Color(2.6, 2.4, 2.2), 1.2);
      c.deal(h, e, { mul: hit.mul * 0.5, el: hit.el, kb: 1, po: 0.4 }, dx, dz);
    });
  if (Math.random() < t('static') * 0.08) c.chain(h, e, 2, { mul: 0.55, el: 'arc', st: { shock: 3 }, power: true });
  if (t('icicle') && Math.random() < 0.25)
    c.shot(h, {
      x: h.pos.x,
      y: h.pos.y + 1.3,
      z: h.pos.z,
      a: h.face + rnd(-0.5, 0.5),
      sp: 15,
      r: 0.28,
      life: 0.9,
      home: 7,
      look: 'shard',
      hit: { mul: 0.6, el: 'ice', kb: 2, power: true, st: { chill: 0.3 } },
    });
  if (t('sunheart') && ++h.sunN >= 5) {
    h.sunN = 0;
    const p = e.pos.clone();
    c.later(0.08, () => {
      c.boom(p, 1.9, 'fire', 0.7);
      c.blast(h, p.x, p.z, 1.9 * h.sheet.blast, { mul: 0.9, el: 'fire', kb: 5, power: true, quiet: true, st: { burn: 3 } });
    });
  }
}
export function talentKill(g: Game, h: Hero, e: Enemy, p: THREE.Vector3) {
  const t = h.sheet.t,
    q = t('refund') * 0.4;
  if (q) for (const k in h.cd) h.cd[k] = Math.max(0, h.cd[k] - q);
  if (t('permafrost') && e.frozen > 0) {
    g.fx.chunks.ring(p, 1.1, 7, 0.8);
    g.combat.zone(h, 'ice', p.x, p.z, 1.8, 3, 0.5, { mul: 0.18, el: 'ice', kb: 0, quiet: true, power: true, st: { chill: 0.22 } });
  }
}
/** An ability was just used. */
export function talentCast(g: Game, h: Hero, id: string) {
  const t = h.sheet.t,
    c = g.combat;
  if (t('chain')) h.buff.chain = 3.5;
  if (isUlt(id)) {
    if (t('avatar')) {
      h.buff.avatar = 9;
      g.pop(h.pos, h.cls === 'mage' ? 'ARCHON!' : 'AVATAR!', '#ffd86a', 1.5);
    }
    return;
  }
  if (Math.random() < t('lucky') * 0.12) {
    h.cd[id] = 0.4;
    g.pop(h.pos, 'READY AGAIN!', '#a8f4ff', 1.1);
    g.snd.play('tick', 1, 1.6);
  }
  if (t('stormcall'))
    c.later(0.3, () => {
      for (const e of near(g, h.pos, 8).slice(0, 3))
        c.strike(h, e.pos, 1.1, { mul: 0.85, el: 'arc', kb: 3, power: true, st: { shock: 3 } });
    });
  if (t('frostblade'))
    c.later(0.2, () => {
      g.fx.disc(DISC.RING, h.pos, 3.8, 0.35, new THREE.Color(1, 2.4, 3.4));
      g.fx.chunks.ring(h.pos, 2.6, 9, 0.6);
      g.snd.play('ice', 0.5, 1.3);
      c.blast(h, h.pos.x, h.pos.z, 3.6, { mul: 0.35, el: 'ice', kb: 2, power: true, st: { chill: 0.45 } });
    });
}
export function talentHurt(g: Game, h: Hero, src: number) {
  const t = h.sheet.t,
    e = g.enemies.find((o) => o.id === src);
  if (t('revenge')) h.buff.revenge = 3;
  if (!e || e.away || e.dist(h.pos) > 3.4 + e.r) return;
  const d = e.dist(h.pos) || 1,
    x = (e.pos.x - h.pos.x) / d,
    z = (e.pos.z - h.pos.z) / d;
  if (t('thorns')) g.combat.deal(h, e, { mul: t('thorns') * 0.6, el: 'phys', kb: 4, po: 1 }, x, z);
  if (t('rime')) g.combat.deal(h, e, { mul: 0.2 * t('rime'), el: 'ice', kb: 2, st: { chill: 0.35 * t('rime') } }, x, z);
}
export function talentTick(h: Hero, dt: number) {
  h.pactT -= dt;
  const r = h.sheet.t('wind');
  if (r && h.alive && h.hurtT > 4 && h.hp < h.max) h.hp = Math.min(h.max, h.hp + h.max * 0.01 * r * dt);
}
