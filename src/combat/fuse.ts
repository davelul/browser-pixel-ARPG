import * as THREE from 'three';
import { rnd } from '../engine/util';
import { DISC, SHAPE } from '../fx/fx';
import { ORB } from '../fx/orbs';
import type { Ev } from '../game/events';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { EL_NAME, FUSE, fuseLevel, type FuseId } from '../game/spells';
import { heightAt } from '../world/terrain';
import type { Hit } from './combat';

type FuseEv = Extract<Ev, { t: 'fuse' }>;
type Mix = (g: Game, h: Hero, p: THREE.Vector3, hit: (o: Partial<Hit>, k?: number) => Hit) => void;
const col = (r: number, g: number, b: number) => new THREE.Color(r, g, b),
  near = (g: Game, p: THREE.Vector3, r: number) =>
    g.enemies.filter((e) => !e.away && e.dist(p) < r + e.r).sort((a, b) => a.dist(p) - b.dist(p)),
  /** Every `gap` seconds for T seconds. */
  pulse = (g: Game, T: number, gap: number, f: (n: number) => void, each?: (dt: number) => void) => {
    let t = 0,
      q = 0,
      n = 0;
    g.jobs.push((dt) => {
      t += dt;
      if ((q -= dt) <= 0) {
        q = gap;
        f(n++);
      }
      each?.(dt);
      return t < T;
    });
  };
/** Two elements meet. Each formula belongs to one pair, see FUSE in game/spells.ts. */
const MIX: Record<FuseId, Mix> = {
  steam(g, h, p, hit) {
    g.snd.play('steam', 1);
    g.snd.play('ice', 0.5, 0.7);
    const R = 3.6;
    pulse(
      g,
      4,
      0.4,
      () => g.combat.blast(h, p.x, p.z, R, hit({ el: 'fire', kb: 0, quiet: true, st: { slow: 1, burn: 1.5 } })),
      (dt) => {
        for (let i = 0; i < 3; i++)
          if (Math.random() < dt * 40) {
            const a = rnd(6.28),
              d = Math.sqrt(Math.random()) * R;
            g.fx.parts.add({
              x: p.x + Math.cos(a) * d,
              y: p.y + rnd(0.1, 0.6),
              z: p.z + Math.sin(a) * d,
              vy: rnd(0.8, 2),
              life: rnd(0.8, 1.4),
              s0: 0.5,
              s1: 1.6,
              shape: SHAPE.PUFF,
              add: 0,
              r: 0.62,
              g: 0.62,
              b: 0.66,
              a: 0.35,
            });
          }
      },
    );
  },
  plasma(g, h, p, hit) {
    const seen = new Set<unknown>();
    let at = p.clone();
    for (let i = 0; i < 5; i++)
      g.combat.later(i * 0.15, () => {
        const e = near(g, at, 7).find((o) => !seen.has(o)),
          q = e ? e.pos.clone() : i ? null : p;
        if (!q) return;
        if (e) seen.add(e);
        if (i) g.combat.bolt(at.clone().setY(at.y + 0.8), q.clone().setY(q.y + 0.8), [3, 1.2, 3]);
        g.combat.boom(q, 1.9, i % 2 ? 'arc' : 'fire', 0.8);
        g.combat.blast(h, q.x, q.z, 2, hit({ el: i % 2 ? 'arc' : 'fire', kb: 5, po: 2, stop: 0.03, shake: 5, st: { burn: 3, shock: 3 } }));
        at = q.clone();
      });
  },
  volcano(g, h, p, hit) {
    g.snd.play('rumble', 1);
    for (let i = 0; i < 4; i++)
      g.combat.later(i * 0.18, () => {
        const q = i ? new THREE.Vector3(p.x + rnd(-2.4, 2.4), 0, p.z + rnd(-2.4, 2.4)) : p.clone();
        q.y = heightAt(q.x, q.z);
        g.combat.boom(q, 2.1, 'fire', 1);
        g.fx.chunks.burst(q, 12, 5, 12, 0.2);
        g.combat.blast(h, q.x, q.z, 2.2, hit({ el: 'fire', kb: 6, up: 8, po: 4, stop: 0.05, shake: 8, st: { burn: 4 } }, i ? 0.5 : 1));
      });
  },
  phoenix(g, h, _, hit) {
    const p = h.pos.clone();
    g.snd.play('fire', 1, 0.6);
    g.snd.play('holy', 0.7);
    if (h.mine) g.healMe(h.max * 0.08);
    // Two wings that open to each side
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.combat.later(i * 0.05, () =>
          g.fx.slashes.add(p, h.face, 0.8 + i * 0.35, {
            a0: s * 0.2,
            a1: s * 2.4,
            r0: 1 + i * 0.4,
            r1: 3.4 + i * 0.35,
            dur: 0.5,
            col: col(2.8, 1 + i * 0.2, 0.2).multiplyScalar(0.7),
            roll: s * (0.2 + i * 0.13),
            follow: h.pos,
          }),
        );
    for (let i = 0; i < 40; i++) {
      const a = rnd(6.28),
        v = rnd(4, 9);
      g.fx.parts.add({
        x: p.x,
        y: p.y + 0.8,
        z: p.z,
        vx: Math.cos(a) * v,
        vz: Math.sin(a) * v,
        vy: rnd(1, 5),
        drag: 2,
        life: rnd(0.4, 0.9),
        s0: 0.6,
        s1: 0.06,
        shape: SHAPE.FLAME,
        r: 1.7,
        g: 0.6,
        b: 0.1,
      });
    }
    g.combat.boom(p, 3.4, 'fire', 0.8);
    g.combat.blast(h, p.x, p.z, 4, hit({ el: 'fire', kb: 11, po: 4, stop: 0.07, shake: 8, st: { burn: 4 } }));
  },
  conduct(g, h, p, hit) {
    const list = near(g, p, 9).slice(0, 12);
    g.snd.play('thunder', 1, 1.2);
    let a = p.clone().setY(p.y + 1);
    for (const e of list) {
      const b = new THREE.Vector3(e.pos.x, e.pos.y + 0.7, e.pos.z);
      g.combat.bolt(a, b, [0.9, 2, 3.8]);
      a = b;
    }
    g.fx.disc(DISC.RING, p, 9, 0.4, col(0.8, 1.8, 3.4));
    g.combat.blast(h, p.x, p.z, 9, hit({ el: 'arc', kb: 1, po: 2, stop: 0.06, shake: 7, st: { stun: 1.1, shock: 5, chill: 0.4 } }));
  },
  glacier(g, h, p, hit) {
    g.snd.play('frostnova', 1, 0.7);
    g.snd.play('slam', 0.8);
    for (let i = 0; i < 3; i++) g.combat.later(i * 0.09, () => g.fx.chunks.ring(p, 1 + i * 1.3, 6 + i * 4, 1.9 - i * 0.35));
    g.combat.boom(p, 3.4, 'ice', 1.2);
    g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 3.8, col: [0.9, 2.3, 3.4], life: 0.5, k: 1.2 });
    g.combat.blast(h, p.x, p.z, 4, hit({ el: 'ice', kb: 5, up: 5, po: 5, stop: 0.08, shake: 10, st: { chill: 1.6 } }));
  },
  stasis(g, h, p, hit) {
    g.snd.play('bubble', 1, 0.6);
    g.snd.play('chime', 0.8, 0.5);
    g.fx.flash(p.clone().setY(p.y + 1), 8, 0.5, [1.6, 1.6, 4]);
    g.combat.zone(h, 'bubble', p.x, p.z, 4.4, 4.5, 0.4, hit({ el: 'arcane', kb: 0, quiet: true, st: { slow: 1.2, chill: 0.2 } }, 0.5));
  },
  hammer(g, h, p, hit) {
    const at = near(g, p, 6)[0]?.pos.clone() ?? p;
    g.fx.disc(DISC.RUNE, at, 3, 0.5, col(1.4, 1.6, 3.6));
    g.combat.later(0.32, () => {
      for (let i = 0; i < 4; i++) g.combat.strike(h, at, 0.1, hit({ el: 'arc', quiet: true, kb: 0 }, 0.01));
      g.snd.play('thunder', 1, 0.7);
      g.snd.play('slam', 1);
      g.combat.boom(at, 3.6, 'arc', 1.4);
      g.fx.chunks.burst(at, 20, 7, 10, 0.17);
      g.combat.blast(
        h,
        at.x,
        at.z,
        3.8,
        hit({ el: 'phys', kb: 14, up: 7, po: 8, cut: 'v', stop: 0.13, shake: 14, st: { shock: 5, stun: 0.8 } }),
        new Set(),
        0.3,
      );
    });
  },
  singular(g, h, p, hit) {
    g.snd.play('bubble', 1, 0.45);
    g.fx.disc(DISC.SWIRL, p, 5.5, 1.1, col(1.6, 0.8, 3.2));
    pulse(
      g,
      1.1,
      0.16,
      (n) => {
        g.combat.blast(h, p.x, p.z, 6, hit({ el: 'arcane', kb: -7, po: 0.3, stop: 0, shake: 1, quiet: true }, 0.06));
        const a = n * 1.3;
        g.fx.zaps.add(
          new THREE.Vector3(p.x + Math.cos(a) * 4, p.y + 0.4, p.z + Math.sin(a) * 4),
          p.clone().setY(p.y + 1),
          col(2, 1, 3.6),
          0.08,
          0.2,
        );
      },
      () => {
        g.fx.orbs.keep(p, { kind: ORB.VOID, x: p.x, y: p.y + 1.1, z: p.z, size: 1.7, col: [1.6, 0.7, 3.2], k: 1.2 });
      },
    );
    g.combat.later(1.12, () => {
      g.combat.boom(p, 3.4, 'arcane', 1.4);
      g.shock(p, 0.9);
      g.combat.blast(h, p.x, p.z, 3.8, hit({ el: 'arcane', kb: 13, up: 6, po: 5, stop: 0.09, shake: 11, st: { shock: 4 } }));
    });
  },
  wraiths(g, h, p, hit) {
    g.snd.play('ghost', 0.9);
    for (let i = 0; i < 8; i++)
      g.combat.later(i * 0.08, () => {
        const a = i * 2.4,
          r = near(g, p, 4.5),
          q = (r[i % Math.max(1, r.length)]?.pos ?? p).clone();
        g.snd.play('slash', 0.5, 1 + rnd(0.4));
        g.fx.slashes.add(q, a, 0.9, { a0: -1.7, a1: 1.7, r0: 0.3, r1: 2.3, dur: 0.3, col: col(1.7, 1.3, 2.8), roll: rnd(-0.9, 0.9) });
        g.combat.blast(h, q.x, q.z, 1.7, hit({ el: i % 2 ? 'arcane' : 'phys', kb: 3, po: 1.4, cut: 'd', stop: 0.02, shake: 3 }));
      });
  },
};
export function fuseCast(g: Game, h: Hero, e: FuseEv) {
  const F = FUSE[e.k],
    p = new THREE.Vector3(e.x, heightAt(e.x, e.z), e.z),
    k = 1 + Math.max(0, e.n - 1) * 0.25;
  g.pop(p, F.name.toUpperCase() + '!', F.col, 1.5);
  g.snd.play('syn', 0.9);
  g.fx.disc(DISC.RAYS, p, 4.5, 0.45, new THREE.Color(F.col).multiplyScalar(2.4));
  if (g.me === h) {
    const b = g.char.book,
      had = b[e.k] ?? 0;
    b[e.k] = had + 1;
    g.gainStyle(6);
    if (!had) {
      g.recalc();
      g.slowmo(0.35);
      g.snd.play('reveal', 1);
      g.onEvent('say', { t: `New formula: ${F.name}. ${EL_NAME[F.a]} and ${EL_NAME[F.b].toLowerCase()} belong together.`, c: F.col });
    } else if (fuseLevel(had + 1) > fuseLevel(had)) g.onEvent('say', { t: `${F.name} is now level ${fuseLevel(had + 1)}.`, c: F.col });
  }
  MIX[e.k](g, h, p, (o, m = 1) => ({ mul: F.mul * k * m, el: F.a, power: true, ...o }));
}
