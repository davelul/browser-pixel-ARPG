import * as THREE from 'three';
import { AFFIX, type Enemy } from '../entities/enemy';
import { DISC, SHAPE, type Disc, type Laser } from '../fx/fx';
import { BLESSINGS, FEATS, type FeatId } from '../world/feats';
import { heightAt } from '../world/terrain';
import type { Ev } from './events';
import { AURA } from './feats';
import type { Game } from './game';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type E<T extends Ev['t']> = Extract<Ev, { t: T }>;

/** The surprise that is on right now, as every screen knows it. */
export interface FeatNow {
  k: FeatId;
  /** When time is up, by the game's clock. 0 means no hurry. */
  end: number;
  n: number;
  c: number;
  x: number;
  z: number;
}
/** What the surprises look like. Runs on every machine and decides nothing. */
export class FeatView {
  now: FeatNow | null = null;
  private auras = new Map<number, Disc>();
  private tie: Laser | null = null;
  constructor(private g: Game) {}

  /** A new place, or another try. The discs are swept away by the game itself. */
  clear() {
    this.now = null;
    this.auras.clear();
    if (this.tie) this.g.fx.drop(this.tie);
    this.tie = null;
  }
  feat(v: E<'feat'>) {
    const g = this.g,
      d = FEATS[v.k];
    if (v.s < 2) {
      this.now = { k: v.k, end: v.d ? g.time + v.d : 0, n: v.n, c: v.c, x: v.x, z: v.z };
      if (!v.s) {
        g.snd.play(v.k === 'thief' ? 'goblin' : 'featstart', 0.9);
        g.onEvent('feat', { t: d.name, s: d.how, c: d.col });
      }
      return;
    }
    this.now = null;
    const p = V(v.x, heightAt(v.x, v.z), v.z);
    if (v.s === 2 && d.won) {
      g.snd.play('featwon', 1);
      g.onEvent('feat', { t: d.won, s: '', c: d.col });
      const c = new THREE.Color(d.col);
      g.fx.disc(DISC.WAVE, p, 5, 0.9, c.clone().multiplyScalar(2));
      g.fx.flash(p.clone().setY(p.y + 1), 9, 0.8, [c.r * 4, c.g * 4, c.b * 4]);
      g.gainUlt(12);
    } else if (v.s === 3 && d.lost) {
      g.snd.play('featlost', 0.8);
      g.onEvent('say', { t: `${d.lost}.`, c: '#c9d0d4' });
    }
  }
  elite(v: E<'elite'>) {
    const g = this.g,
      e = g.enemies.find((o) => o.id === v.id),
      a = v.a && AFFIX[v.a];
    if (!a) return;
    if (v.s) {
      g.snd.play('featwon', 1, 0.85);
      g.onEvent('feat', { t: `${a.name[0].toUpperCase()}${a.name.slice(1)} has fallen`, s: '', c: a.col });
      g.slowmo(0.5);
      g.shake(8);
      return;
    }
    g.snd.play('ambush', 1);
    g.onEvent('feat', { t: e?.title ?? a.name, s: a.tip ?? '', c: a.col });
  }
  bless(v: E<'bless'>) {
    const g = this.g,
      h = g.heroes.get(v.p),
      b = BLESSINGS[v.n];
    if (!h || !b) return;
    const p = h.pos;
    g.snd.play('shrine', h.mine ? 1 : 0.5);
    g.fx.disc(DISC.RUNE, p, 1.8, 1.4, new THREE.Color(...b.col), { follow: p });
    g.fx.flash(p.clone().setY(p.y + 1.2), 8, 0.9, [b.col[0] * 1.6, b.col[1] * 1.6, b.col[2] * 1.6]);
    g.fx.parts.burst(40, p, 1.4, 6, { life: 1.1, s0: 0.12, s1: 0.03, r: b.col[0], g: b.col[1], b: b.col[2] });
    if (!h.mine) return;
    if (g.run) g.run.bless = v.n;
    g.recalc();
    g.onEvent('feat', { t: `Blessing of the ${b.name}`, s: `${b.text}, until this trip is over`, c: b.css });
  }
  /** Something slips away in a puff. */
  gone(e: Enemy) {
    const c = new THREE.Color(e.affix ? AFFIX[e.affix].col : e.def.goo);
    this.g.puffAt(e.pos, [0.4 + c.r * 2, 0.4 + c.g * 2, 0.4 + c.b * 2]);
    this.lost(e);
  }
  /** A monster has left the field, one way or the other. */
  lost(e: Enemy) {
    const d = this.auras.get(e.id);
    if (d) this.g.fx.endDisc(d, 0.3);
    this.auras.delete(e.id);
  }
  update(dt: number) {
    const g = this.g,
      f = g.fx,
      twins: Enemy[] = [];
    for (const e of g.enemies) {
      if (!e.affix || e.dead) continue;
      const a = AFFIX[e.affix];
      if (e.affix === 'tyv' && Math.random() < dt * 26)
        f.parts.add({
          x: e.pos.x + (Math.random() - 0.5) * 0.7,
          y: e.pos.y + Math.random(),
          z: e.pos.z + (Math.random() - 0.5) * 0.7,
          life: 0.5,
          s0: 0.3,
          s1: 0.04,
          shape: SHAPE.SPARK,
          rot: Math.random() * 3,
          r: 3,
          g: 2.2,
          b: 0.7,
        });
      if (!a.rare) continue;
      if (e.affix === 'tvilling') twins.push(e);
      if (!this.auras.has(e.id)) {
        const c = new THREE.Color(a.col),
          ward = e.affix === 'vokter';
        this.auras.set(e.id, f.disc(DISC.RUNE, e.pos, ward ? AURA : 1.1 + e.r, 9999, c.multiplyScalar(ward ? 0.8 : 1), { follow: e.pos }));
      }
      f.light(e.pos.clone().setY(e.pos.y + 1.4), 5, new THREE.Vector3(...new THREE.Color(a.col).toArray()), 20);
    }
    // A band of light between the twins, so it is plain that they belong together
    if (twins.length === 2) {
      this.tie ??= f.laser(new THREE.Color(1.6, 0.6, 1.3), 0.12);
      for (const [o, e] of [
        [this.tie.a, twins[0]],
        [this.tie.b, twins[1]],
      ] as const)
        o.set(e.pos.x, e.pos.y + e.def.h * e.scale * 0.55, e.pos.z);
      this.tie.m.material.uniforms.uK.value = 0.55 + 0.2 * Math.sin(g.time * 5);
    } else if (this.tie) {
      f.drop(this.tie);
      this.tie = null;
    }
  }
}
