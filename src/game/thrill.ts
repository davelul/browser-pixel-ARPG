import * as THREE from 'three';
import { rnd } from '../engine/util';
import { AFFIX, type Enemy } from '../entities/enemy';
import { DISC, SHAPE } from '../fx/fx';
import { ORB } from '../fx/orbs';
import { waterDepth } from '../world/terrain';
import type { Game } from './game';
import type { Hero } from './hero';
import { RARITY, UNIQUE, type Item, type Unique } from './items';

type RGB = [number, number, number];
/** Kills in a row that make the lantern burn hotter. */
export const HEAT = [5, 10, 20, 35, 50];
export const heatOf = (n: number) => HEAT.filter((h) => n >= h).length;
/** Hotter is whiter, never redder: red and orange belong to the enemies' warnings. */
const GLOW: RGB[] = [
  [2.6, 1.8, 0.6],
  [2.9, 2.1, 0.8],
  [3, 2.5, 1.3],
  [2.9, 2.8, 2.1],
  [2.4, 2.9, 3.3],
];
const GOLD: RGB = [3, 2.2, 0.7];
/** Seconds between two kills before a streak is over, and how much a blow that lands puts back. */
const REST = 3,
  HOLD = 1.4;
const col = (c: RGB, k = 1) => new THREE.Color(c[0] * k, c[1] * k, c[2] * k);

/** Everything that makes a kill, a streak, a new level or a great find feel like something. Each player's own machine runs it. */
export class Thrill {
  /** Seconds left of the streak. */
  private left = 0;
  private heat = 0;
  /** Those who fell within the same moment. */
  private fell = { n: 0, t: 0, x: 0, y: 0, z: 0 };
  private rise: { from: number; to: number; hp: number; dmg: number } | null = null;
  private gifts: { it: Item; p: THREE.Vector3; up: number }[] = [];
  private falling = 0;
  /** Seconds until the words on the screen have been read, and there is room for the next moment. */
  private stage = 0;
  /** How much of the colour is gone while a legendary is in the air, 0..1. */
  hush = 0;
  constructor(private g: Game) {}

  /** Nothing is about to hit anybody, so the picture may be played with for a moment. */
  private get calm() {
    return !this.g.haz.busy;
  }
  /** 1 just after a kill, 0 when the streak is over. */
  get fuse() {
    return Math.max(0, Math.min(1, this.left / REST));
  }
  /** A burning lantern makes light feet. */
  get haste() {
    return 1 + this.heat * 0.02;
  }
  clear() {
    this.left = this.heat = this.falling = this.hush = this.fell.n = 0;
    this.g.streak = 0;
    this.gifts = [];
  }

  // ------------------------------------------------------------------ kills
  /** A blow that lands keeps a streak alive, so a tough enemy does not put it out. */
  hit() {
    if (this.heat) this.left = Math.max(this.left, HOLD);
  }
  kill(e: Enemy, p: THREE.Vector3, mine: boolean, blow: number, dx: number, dz: number) {
    const g = this.g,
      f = this.fell;
    g.streak = this.left > 0 ? g.streak + 1 : 1;
    this.left = REST;
    const h = heatOf(g.streak);
    if (h > this.heat) this.kindle(h);
    if (g.streak >= 3) g.onEvent('streak', g.streak);
    if (!f.n) Object.assign(f, { t: 0.34, x: 0, y: 0, z: 0 });
    f.n++;
    f.x += p.x;
    f.y += p.y;
    f.z += p.z;
    if (e.def.boss) return;
    if (e.affix) this.champion(e, p, mine);
    else if (mine && blow > 0) this.crunch(e, p, blow, dx, dz);
    if (mine && !g.enemies.length && g.left <= (g.isHost ? 0 : 1) && g.streak >= 4 && this.calm) {
      g.snd.play('lastkill');
      g.slowmo(0.42);
      g.cineZoom(1.08, 0.75);
    }
  }
  /** Killed by a heavy or a critical blow: it is thrown apart along the way the blow went. */
  private crunch(e: Enemy, p: THREE.Vector3, k: number, dx: number, dz: number) {
    const g = this.g,
      a = Math.atan2(dx, dz),
      n = Math.round((g.mobile ? 5 : 9) * k);
    g.snd.play('killcrunch', 0.6 + 0.4 * k, 1.05 / (0.7 + e.r), p);
    g.feel(0.045 + 0.03 * k, 4 + 3 * k);
    for (let i = 0; i < n; i++) {
      const q = a + rnd(-0.5, 0.5),
        v = rnd(6, 13);
      g.fx.parts.add({
        x: p.x,
        y: p.y + rnd(0.3, 0.9),
        z: p.z,
        vx: Math.sin(q) * v,
        vz: Math.cos(q) * v,
        vy: rnd(0.5, 4),
        grav: 9,
        drag: 2.6,
        life: rnd(0.25, 0.5),
        s0: 0.1,
        s1: 0.02,
        stretch: 0.32,
        r: 3,
        g: 2.8,
        b: 2.3,
      });
    }
    if (k > 0.8 && waterDepth(p.x, p.z) < 0.03) g.fx.chunks.burst(p, 4, 5, 5, 0.1, a);
  }
  private champion(e: Enemy, p: THREE.Vector3, mine: boolean) {
    const g = this.g,
      c = new THREE.Color(AFFIX[e.affix as Exclude<typeof e.affix, ''>].col),
      at = p.clone().setY(p.y + 0.8);
    g.snd.play('bigkill', 1, 1, p);
    g.fx.orbs.add({ kind: ORB.SHELL, x: p.x, y: p.y, z: p.z, size: 2.1, col: c.clone().multiplyScalar(2), life: 0.45 });
    g.fx.disc(DISC.RAYS, p, 3.4, 0.6, col(GOLD, 0.7));
    g.fx.disc(DISC.CRACK, p, 2, 3, col(GOLD, 0.6));
    g.fx.flash(at, 7, 0.45, [2.6, 2.1, 1.2]);
    g.fx.parts.burst(g.mobile ? 16 : 30, at, 5, 8, {
      life: 0.9,
      grav: 10,
      drag: 0.8,
      s0: 0.13,
      s1: 0.03,
      stretch: 0.14,
      ground: true,
      col: c.multiplyScalar(2.6),
    });
    if (!mine) return;
    g.feel(0.11, 11);
    g.shock(at, 0.7);
    if (this.calm) g.slowmo(0.26);
  }
  /** Many at once, counted when the last of them is down. */
  private many() {
    const g = this.g,
      f = this.fell,
      n = f.n,
      p = new THREE.Vector3(f.x / n, f.y / n, f.z / n);
    f.n = 0;
    if (n < 4 || g.cine.on) return;
    g.snd.play('multikill', Math.min(1, 0.6 + n * 0.05), Math.max(0.75, 1.1 - n * 0.03), p);
    g.fx.disc(DISC.WAVE, p, 2.4 + n * 0.22, 0.45, col(GLOW[2], 0.6));
    g.pop(p.setY(p.y + 1.2), `${n} at once!`, '#fff0c0', Math.min(1.9, 1.15 + n * 0.06), 1.1);
    if (!g.me.alive) return;
    g.gainStyle(n);
    if (n >= 6 && this.calm) g.slowmo(0.2);
  }

  // ------------------------------------------------------------------ streaks
  private kindle(h: number) {
    const g = this.g,
      p = g.me.pos,
      c = GLOW[h - 1];
    this.heat = h;
    g.snd.play(`streak${h}`);
    if (!g.me.alive) return;
    g.fx.disc(DISC.WAVE, p, 1.6 + h * 0.4, 0.45, col(c, 0.8));
    g.fx.flash(p.clone().setY(p.y + 1), 3 + h, 0.4, c);
    g.fx.parts.burst(8 + h * 5, p.clone().setY(p.y + 0.3), 1.6, 5 + h, {
      life: 0.8,
      drag: 1.2,
      s0: 0.1,
      s1: 0.02,
      stretch: 0.12,
      col: col(c),
    });
  }
  private burnOut() {
    const g = this.g,
      h = this.heat,
      n = g.streak;
    this.heat = 0;
    g.streak = 0;
    if (h < 2 || g.mode !== 'run') return;
    // A few coins per step, about what three small enemies carry
    const coins = h * 2,
      each = Math.max(1, Math.round((1 + (g.map.def.lvl + g.tier * 6) * 0.1) * 1.2));
    g.snd.play('streakend');
    g.onEvent('streakend', n);
    for (let i = 0; i < coins; i++) g.combat.later(i * 0.05, () => g.loot.drop('coin', g.me.pos, each, undefined, g.me.cls, 1.1));
  }
  /** Embers rising from everybody on the team, more of them the hotter it burns. */
  private embers(h: Hero, dt: number) {
    const g = this.g,
      k = this.heat,
      c = GLOW[k - 1],
      p = h.pos;
    if (h.mine) g.fx.light(p.clone().setY(p.y + 1.1), 2.6 + k * 0.5, new THREE.Vector3(...c).multiplyScalar(0.16 + k * 0.06), 14, false);
    if (Math.random() > dt * (4 + k * 5) * (g.mobile ? 0.6 : 1)) return;
    const a = rnd(6.283),
      d = rnd(0.25, 0.55);
    g.fx.parts.add({
      x: p.x + Math.cos(a) * d,
      y: p.y + rnd(0.1, 1.2),
      z: p.z + Math.sin(a) * d,
      vy: rnd(1.2, 2.4 + k * 0.3),
      sway: 0.7,
      life: rnd(0.5, 1),
      s0: 0.06 + k * 0.012,
      s1: 0.02,
      col: col(c),
    });
  }

  // ------------------------------------------------------------------ levels
  /** Several levels at once are one moment, and it waits until the camera is back with the hero. */
  level(from: number, to: number, hp: number, dmg: number) {
    const r = this.rise;
    this.rise = r ? { from: r.from, to, hp: r.hp + hp, dmg: r.dmg + dmg } : { from, to, hp, dmg };
  }
  private ascend() {
    const g = this.g,
      r = this.rise!,
      h = g.me,
      p = h.pos;
    this.rise = null;
    g.snd.play('level');
    g.onEvent('level', r);
    this.stage = 2.6;
    g.emit({ t: 'cheer', p: h.id, k: 'level', n: r.to });
    this.pillar(h, GOLD, 1.7, 2.1);
    g.fx.disc(DISC.WAVE, p, 5, 0.8, col(GOLD));
    g.fx.disc(DISC.RUNE, p, 1.9, 1.8, col(GOLD, 0.8), { follow: p });
    g.fx.flash(p.clone().setY(p.y + 1.2), 9, 1, [5, 3.8, 1.4]);
    g.fx.parts.burst(g.mobile ? 30 : 60, p, 2, 8, { life: 1.2, s0: 0.13, s1: 0.03, stretch: 0.08, col: col(GOLD) });
    g.shock(p.clone().setY(p.y + 0.8), 0.9);
    g.shake(7);
    if (this.calm) {
      g.slowmo(0.5);
      g.cineZoom(1.12, 1.1);
    }
    if (!h.act && Math.hypot(h.vel.x, h.vel.z) < 1) h.model.play('raise', 0.9);
    if (g.mode === 'run') g.combat.blast(h, p.x, p.z, 3.5, { mul: 0.5, el: 'arcane', kb: 10, quiet: true });
  }
  /** Light from the sky, down on a hero or a find. */
  private pillar(at: Hero | THREE.Vector3, c: RGB, w: number, T: number) {
    const g = this.g,
      b = g.fx.beam(col(c, 0.55)),
      p = at instanceof THREE.Vector3 ? at.clone() : at.pos;
    let t = 0;
    b.position.copy(p);
    b.scale.set(w, 0.01, 1);
    g.jobs.push((dt) => {
      t += dt;
      const u = t / T;
      if (u >= 1) {
        g.fx.drop({ m: b });
        return false;
      }
      b.position.copy(p);
      b.scale.set(w * (1 - 0.55 * u), 16 * Math.min(1, t * 6), 1);
      b.material.uniforms.uK.value = Math.min(1, (1 - u) * 1.8);
      g.fx.light(p.clone().setY(p.y + 1.2), 6, new THREE.Vector3(...c).multiplyScalar(0.7 * (1 - u)), 40);
      return true;
    });
  }

  // ------------------------------------------------------------------ finds
  /** What a boss leaves waits for the camera to come back, or nobody would see it land. */
  gift(it: Item, p: THREE.Vector3, up: number) {
    this.gifts.push({ it, p: p.clone(), up });
  }
  /** Leaving in a hurry: what was still to come goes straight to the hero. */
  flush() {
    for (const o of this.gifts.splice(0)) this.g.loot.onPick('item', 1, o.it, o.p);
  }
  /** A piece of gear has leapt into the air. */
  tossed(it: Item) {
    const g = this.g;
    g.snd.play('lootpop', 0.7, 0.9 + it.rar * 0.08);
    if (it.rar < 4) return;
    // Everything holds its breath until it lands
    g.snd.play('legendfall');
    this.falling = 2.5;
    if (this.calm) g.slowmo(0.7);
  }
  landed(it: Item, p: THREE.Vector3) {
    const g = this.g;
    if (it.rar >= 1) g.snd.play(it.rar >= 4 ? 'legend' : it.rar >= 3 ? 'epic' : 'item', 1, 1.2);
    if (it.rar < 3) return;
    const top = it.rar >= 4,
      c = new THREE.Color(RARITY[it.rar].col),
      at = p.clone().setY(g.ground(p.x, p.z));
    this.pillar(at, top ? GOLD : [c.r * 2.4 + 0.3, c.g * 2.4 + 0.3, c.b * 2.4 + 0.3], top ? 3.2 : 1.7, top ? 2.6 : 1.1);
    g.fx.disc(DISC.RAYS, at, top ? 5 : 2.6, top ? 1.1 : 0.6, top ? col(GOLD) : c.clone().multiplyScalar(1.6));
    if (!top) {
      g.snd.play('lootrare');
      g.feel(0.03, 4);
      return;
    }
    this.falling = 0;
    g.feel(0.12, 14);
    g.shock(at.clone().setY(at.y + 0.6), 1.3);
    g.pipe.flash = Math.max(g.pipe.flash, 0.3);
    g.fx.disc(DISC.WAVE, at, 7, 0.9, col(GOLD));
    g.fx.parts.burst(g.mobile ? 34 : 70, at.clone().setY(at.y + 0.4), 5, 11, {
      life: 1.4,
      grav: 8,
      drag: 0.7,
      s0: 0.15,
      s1: 0.03,
      stretch: 0.1,
      ground: true,
      col: col(GOLD),
    });
    if (this.calm) g.cineZoom(1.06, 1);
    g.onEvent('legend', p);
    this.stage = 3;
  }
  /** A legendary is in the hero's hands. */
  got(it: Item) {
    const g = this.g,
      h = g.me;
    if (!it.uniq || !g.run) return;
    g.snd.play('legendget');
    this.stage = 7;
    this.pillar(h, GOLD, 1.5, 1.8);
    g.fx.disc(DISC.RUNE, h.pos, 1.7, 1.6, col(GOLD, 0.8), { follow: h.pos });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      g.fx.parts.add({
        x: h.pos.x + Math.cos(a) * 1.5,
        y: h.pos.y + 0.2,
        z: h.pos.z + Math.sin(a) * 1.5,
        vx: -Math.cos(a) * 1.6,
        vz: -Math.sin(a) * 1.6,
        vy: 2.6,
        life: 0.9,
        s0: 0.3,
        s1: 0.04,
        rot: rnd(3),
        shape: SHAPE.SPARK,
        col: col(GOLD, 0.8),
      });
    }
    g.emit({ t: 'cheer', p: h.id, k: 'legend', n: g.char.lvl, u: it.uniq });
  }
  /** Something great happened to a friend. */
  cheer(h: Hero, k: 'level' | 'legend', n: number, u?: Unique) {
    const g = this.g,
      name = u && UNIQUE[u]?.name;
    if (h.mine || (k === 'legend' && !name)) return;
    if (k === 'level') h.lvl = n;
    g.onEvent('friend', {
      who: h.name,
      what: k === 'level' ? `reached level ${n}` : `found ${name}`,
      c: k === 'level' ? '#ffe08a' : '#ffb070',
    });
    if (h.away || g.mode === 'title') return;
    this.pillar(h, GOLD, 1.1, 1.4);
    g.fx.disc(DISC.WAVE, h.pos, 2.6, 0.6, col(GOLD, 0.6));
    g.snd.play('friendcheer', 0.8, 1, h.pos);
  }

  // ------------------------------------------------------------------ every frame
  /** `dt` is the time of the world, `real` that of the player. */
  update(dt: number, real: number) {
    const g = this.g,
      away = g.cine.on || g.paused || (this.stage -= real) > 0;
    if (this.left > 0 && !g.cine.on && (this.left -= dt) <= 0) this.burnOut();
    if (this.fell.n && (this.fell.t -= dt) <= 0) this.many();
    if (this.heat && g.mode === 'run') for (const h of g.heroes.values()) if (h.alive && !h.away) this.embers(h, dt);
    if (this.rise && !away && g.mode !== 'title' && g.me.alive) this.ascend();
    // One wonder at a time: first the level, then what the boss left
    else if (this.gifts.length && !away && g.mode === 'run') {
      const o = this.gifts.shift()!;
      g.loot.drop('item', o.p, 1, o.it, g.save.cls, o.up);
    }
    this.falling -= real;
    const to = this.falling > 0 && this.calm ? 0.62 : 0;
    this.hush += (to - this.hush) * (1 - Math.exp(-(to ? 7 : 14) * real));
  }
}
