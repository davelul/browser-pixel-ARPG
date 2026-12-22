import * as THREE from 'three';
import { angDiff, rnd } from '../engine/util';
import type { Enemy, Gore } from '../entities/enemy';
import { DISC, SHAPE, type Disc } from '../fx/fx';
import type { Element } from '../game/data';
import type { St } from '../game/events';
import type { Game } from '../game/game';
import type { Hero } from '../game/hero';
import { heightAt, waterDepth } from '../world/terrain';
import { powerDamage, powerHit } from './powers';
import { talentCrit, talentDamage, talentHit, talentStatus } from './talents';
import { weapon } from './weapons';

export type RGB = [number, number, number];
export const EL: Record<Element, { c: RGB; pop: string }> = {
  phys: { c: [3, 2.2, 1.0], pop: '#fff6e4' },
  fire: { c: [3.4, 1.2, 0.2], pop: '#ffb27a' },
  ice: { c: [0.9, 2.3, 3.4], pop: '#bfeaff' },
  arc: { c: [1.3, 1.5, 3.8], pop: '#b9c2ff' },
  arcane: { c: [2.4, 0.9, 3.4], pop: '#e6b8ff' },
};
/** What a blade meets inside each kind of monster. */
const HIT: Partial<Record<Gore, string>> = { goo: 'hit_goo', spore: 'hit_goo', bone: 'hit_bone', magma: 'hit_stone' };
export interface Hit {
  mul: number;
  el: Element;
  kb?: number;
  cut?: 'h' | 'd' | 'v';
  st?: St;
  power?: boolean;
  basic?: boolean;
  stop?: number;
  shake?: number;
  ult?: number;
  quiet?: boolean;
  /** Heavy blow, or a cut out of a dash. */
  hv?: boolean;
  dash?: boolean;
  /** Balance damage, and upward speed for blows that send the enemy flying. */
  po?: number;
  up?: number;
  /** Part of the hero's life won back. */
  leech?: number;
}
export type ZoneKind = 'fire' | 'ice' | 'poison' | 'bubble';
interface Zone {
  h: Hero;
  kind: ZoneKind;
  p: THREE.Vector3;
  r: number;
  t: number;
  dur: number;
  tick: number;
  every: number;
  hit: Hit;
  disc: Disc;
}
export interface ShotOpts {
  x: number;
  y: number;
  z: number;
  a: number;
  sp: number;
  r: number;
  life: number;
  hit: Hit;
  size?: number;
  home?: number;
  pierce?: number;
  blast?: number;
  grav?: number;
  hop?: number;
  look?: 'bolt' | 'fire' | 'shard' | 'slime';
  onHit?: (e: Enemy | null, s: Shot) => void;
}
export interface Shot extends ShotOpts {
  h: Hero;
  t: number;
  seen: Set<Enemy>;
  vy: number;
}
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Player attacks. Effects run everywhere, damage is worked out by whoever owns the hero. */
export class Combat {
  shots: Shot[] = [];
  zones: Zone[] = [];
  private timers: { t: number; f: () => void }[] = [];
  private volcano = 0;
  private gripT = 0;
  private glare = 0;
  private glareT = -1;
  constructor(private g: Game) {}
  later(t: number, f: () => void) {
    this.timers.push({ t, f });
  }
  clear() {
    this.zones.forEach((z) => this.g.fx.endDisc(z.disc, 0.05));
    this.shots = [];
    this.zones = [];
    this.timers = [];
  }
  private live() {
    return this.g.enemies.filter((e) => !e.away);
  }

  // ------------------------------------------------------------------ shapes
  arc(h: Hero, reach: number, half: number, ang: number, hit: Hit, set = new Set<unknown>()) {
    let n = 0;
    for (const e of this.live()) {
      if (set.has(e)) continue;
      const dx = e.pos.x - h.pos.x,
        dz = e.pos.z - h.pos.z,
        d = Math.hypot(dx, dz) || 0.01;
      if (d > reach + e.r || e.y > 2.1 || (d > e.r + 0.4 && Math.abs(angDiff(Math.atan2(dx, dz), ang)) > half + (e.r / d) * 0.6)) continue;
      set.add(e);
      this.deal(h, e, hit, dx / d, dz / d);
      n++;
    }
    for (const p of this.g.props)
      if (p.hit && !set.has(p)) {
        const dx = p.pos.x - h.pos.x,
          dz = p.pos.z - h.pos.z,
          d = Math.hypot(dx, dz);
        if (d < reach + p.r && (d < p.r + 0.4 || Math.abs(angDiff(Math.atan2(dx, dz), ang)) < half + 0.25)) {
          set.add(p);
          this.prop(h, p.id);
          n++;
        }
      }
    return n;
  }
  blast(h: Hero, x: number, z: number, r: number, hit: Hit, set = new Set<unknown>(), fall = 0) {
    let n = 0;
    for (const e of this.live()) {
      if (set.has(e)) continue;
      const dx = e.pos.x - x,
        dz = e.pos.z - z,
        d = Math.hypot(dx, dz) || 0.01;
      if (d > r + e.r) continue;
      set.add(e);
      this.deal(h, e, fall ? { ...hit, mul: hit.mul * (1 - Math.min(fall, (fall * d) / (r + 0.01))) } : hit, dx / d, dz / d);
      n++;
    }
    // What goes off by itself, such as gear powers and burning ground, must not spoil a puzzle
    if (hit.quiet) return n;
    for (const p of this.g.props)
      if (p.hit && !set.has(p) && Math.hypot(p.pos.x - x, p.pos.z - z) < r * 0.8 + p.r) {
        set.add(p);
        this.prop(h, p.id);
      }
    return n;
  }
  line(h: Hero, x: number, z: number, a: number, len: number, w: number, hit: Hit, set = new Set<unknown>()) {
    const s = Math.sin(a),
      c = Math.cos(a),
      on = (px: number, pz: number, r: number) => {
        const dx = px - x,
          dz = pz - z,
          f = dx * s + dz * c;
        return f > -r && f < len + r && Math.abs(dx * c - dz * s) < w + r;
      };
    let n = 0;
    for (const e of this.live())
      if (!set.has(e) && on(e.pos.x, e.pos.z, e.r * 0.8)) {
        set.add(e);
        this.deal(h, e, hit, s, c);
        n++;
      }
    for (const p of this.g.props)
      if (p.hit && !set.has(p) && on(p.pos.x, p.pos.z, p.r)) {
        set.add(p);
        this.prop(h, p.id);
      }
    return n;
  }
  private prop(h: Hero, id: number) {
    if (h.mine) this.g.emit({ t: 'phit', id, p: h.id });
  }
  shot(h: Hero, o: ShotOpts) {
    this.shots.push({ ...o, h, t: 0, seen: new Set(), vy: o.hop ?? 0 });
  }
  zone(h: Hero, kind: ZoneKind, x: number, z: number, r: number, dur: number, every: number, hit: Hit) {
    const c = kind === 'fire' ? [3, 1, 0.2] : kind === 'ice' ? [0.7, 1.8, 2.8] : kind === 'poison' ? [0.7, 2.4, 0.5] : [1.6, 1.0, 3],
      p = v3(x, 0, z),
      disc = this.g.fx.disc(
        kind === 'fire' ? DISC.FIRE : kind === 'ice' ? DISC.ICE : kind === 'poison' ? DISC.POISON : DISC.BUBBLE,
        p,
        r,
        dur,
        new THREE.Color(...(c as RGB)),
      );
    this.zones.push({ h, kind, p, r, t: 0, dur, tick: 0.1, every, hit, disc });
  }
  /** Standing in a mage's fire or frost charges a blade with it. */
  infuse(p: THREE.Vector3): { st?: St; el?: ZoneKind } {
    for (const z of this.zones)
      if ((z.kind === 'fire' || z.kind === 'ice') && Math.hypot(z.p.x - p.x, z.p.z - p.z) < z.r)
        return z.kind === 'fire' ? { st: { burn: 3 }, el: 'fire' } : { st: { chill: 0.34 }, el: 'ice' };
    return {};
  }
  bubble(p: THREE.Vector3) {
    return this.zones.some((z) => z.kind === 'bubble' && Math.hypot(z.p.x - p.x, z.p.z - p.z) < z.r);
  }

  // ------------------------------------------------------------------ damage
  deal(h: Hero, e: Enemy, hit: Hit, dx: number, dz: number) {
    if (!h.mine || e.away) return;
    const g = this.g,
      S = h.sheet,
      s = S.s,
      u = S.uniq,
      crit = Math.random() * 100 < s.crit + (e.frozen > 0 ? 20 : 0) + talentCrit(h, e),
      crush = !!hit.hv && e.broken > 0;
    let d = s.dmg * hit.mul * rnd(0.92, 1.08);
    if (hit.power) d *= 1 + s.power / 100;
    if (hit.el === 'fire') d *= S.fire;
    if (crit) d *= 1 + s.critDmg / 100;
    if (h.buff.shout > 0) d *= 1.2;
    if (h.buff.rip > 0 && !hit.quiet) {
      d *= 1 + S.t('riposte') * 0.5;
      h.buff.rip = 0;
    }
    if (u.has('hang') && e.hp < e.max / 3) d *= 1.6;
    if (u.has('berserk')) d *= 1 + 0.6 * (1 - h.hp / h.max);
    if (hit.basic) d *= 1 + h.flow * 0.05;
    d *= talentDamage(g, h, e, hit) * powerDamage(g, h, e, hit);
    if (crush) d *= 1.8;
    const st: St = { ...hit.st };
    if (hit.el === 'phys' && !hit.quiet) {
      const i = this.infuse(h.pos).st ?? this.infuse(e.pos).st;
      if (i) Object.assign(st, { ...i, ...st });
      if (h.buff.rune > 0) {
        h.runeN++;
        st.burn = Math.max(st.burn ?? 0, 3);
      }
    }
    if (st.bleed && !st.bdps) st.bdps = s.dmg * 0.25;
    if (hit.leech) h.sip(hit.leech * Math.min(1, hit.mul));
    if (st.burn) {
      st.burn *= S.burnT;
      st.dps = s.dmg * 0.34 * S.fire * (1 + s.power / 200);
    }
    if (st.chill) st.chill *= S.chill;
    if (S.frost) st.frost = S.frost;
    talentStatus(h, hit, crit, st);
    const [k, note] = e.resist(hit.el, dx, dz),
      at = v3(e.pos.x, e.pos.y + Math.min(1.6, e.def.h * e.scale * 0.6), e.pos.z),
      v = Math.max(1, Math.round(d * k)),
      col = note ? '#9fb0c4' : e.vuln > 0 ? '#ff9ae0' : crit ? '#ffd23a' : EL[hit.el].pop;
    g.pop(at, `${v}${crit ? '!' : ''}`, col, hit.quiet ? 0.8 : crit ? 1.5 : 1);
    if (note && !hit.quiet && Math.random() < 0.4) g.pop(at.clone().setY(at.y + 0.5), note, '#9fb0c4', 0.75);
    this.impact(e, at, dx, dz, hit.el, crit, hit.quiet ? 0.4 : hit.hv ? 1.5 : 1, hit.cut);
    if (!hit.quiet) {
      g.snd.play(note ? 'clank' : (HIT[e.def.gore] ?? 'hit'), 0.85, 1.1 / (0.6 + e.r), e.pos);
      if (crit) g.snd.play('crit', 0.8, 1, e.pos);
      if (hit.hv) g.snd.play('stagger', crush ? 0.55 : 0.3, 0.8, e.pos);
      if (hit.el === 'phys' && !note) g.snd.play(weapon(h).poise > 1.3 ? 'cleave' : 'slash', 0.7, 1, e.pos);
      if (crush) {
        g.pop(at.clone().setY(at.y + 0.7), 'KNUST!', '#ff8a3a', 1.35);
        g.snd.play('execute', 1, 1, e.pos);
        g.fx.disc(DISC.CRACK, e.pos, e.r * 2.6, 1.6, new THREE.Color(2.4, 1.2, 0.4));
        g.fx.chunks.burst(e.pos, 7, 4, 6);
      }
    }
    if (!hit.quiet) {
      h.hits++;
      g.gainUlt((hit.basic ? 1.3 : 0.9) * (hit.ult ?? 1) * (crit ? 1.5 : 1));
      g.gainStyle(hit.basic ? 0.9 : 1.5);
      if (s.leech) g.healMe(s.leech * (hit.basic ? 1 : 0.4), true);
      if (crit && u.has('grip') && this.gripT <= 0) {
        this.gripT = 0.3;
        g.healMe(h.max * 0.02, true);
      }
      if (crit && S.t('exec')) for (const q in h.cd) h.cd[q] = Math.max(0, h.cd[q] - 0.5);
      const stop = (hit.stop ?? 0.02) * (crush ? 1.7 : crit ? 1.35 : 1);
      g.feel(stop, (hit.shake ?? 2) * (crush ? 1.5 : 1));
      g.kick(dx, dz, (hit.shake ?? 2) * (hit.hv ? 1.1 : 0.7));
      e.jolt = Math.max(e.jolt, stop + 0.03);
    }
    g.emit({
      t: 'hit',
      p: h.id,
      id: e.id,
      d: Math.round(d * 10) / 10,
      el: hit.el,
      x: Math.round(dx * 100) / 100,
      z: Math.round(dz * 100) / 100,
      kb: hit.kb ?? 4,
      c: crit,
      cut: hit.cut ?? 'd',
      sy: s.syn,
      po: this.poise(h, hit),
      up: hit.up,
      st: Object.keys(st).length ? st : undefined,
    });
    if (hit.basic) this.procs(h, e, at);
    if (!hit.quiet) talentHit(g, h, e, hit, dx, dz, at);
    powerHit(g, h, e, hit);
  }
  private poise(h: Hero, hit: Hit) {
    if (hit.quiet && !hit.po) return undefined;
    const t = h.sheet.t,
      k = (hit.po ?? 1.1) * (hit.basic || hit.hv ? weapon(h).poise : 1) * (1 + t('breaker') * 0.2) * (hit.hv && t('titan') ? 3 : 1);
    return Math.round(k * 10) / 10;
  }
  /** A bright cut drawn across whatever was struck. */
  mark(at: THREE.Vector3, rot: number, c: THREE.Color, size = 1.4) {
    const P = this.g.fx.parts;
    P.add({
      x: at.x,
      y: at.y,
      z: at.z,
      life: 0.15,
      s0: size * 0.16,
      s1: size * 0.02,
      wide: 13,
      rot,
      shape: SHAPE.CUT,
      r: c.r,
      g: c.g,
      b: c.b,
    });
  }
  /** Lightning straight down from the sky. */
  strike(h: Hero, p: THREE.Vector3, r: number, hit: Hit) {
    const g = this.g,
      q = v3(p.x, heightAt(p.x, p.z), p.z);
    g.fx.zaps.add(v3(q.x + rnd(-1.4, 1.4), q.y + 9, q.z + rnd(-1.4, 1.4)), q, new THREE.Color(1.2, 1.5, 3.8), 0.16, 0.3);
    g.fx.disc(DISC.SCORCH, q, r * 1.1, 1.8, new THREE.Color(1.2, 1.5, 3.6));
    g.fx.disc(DISC.WAVE, q, r * 1.6, 0.3, new THREE.Color(1, 1.2, 2.8));
    g.fx.flash(q.clone().setY(q.y + 1), 7, 0.3, [1.8, 2.2, 5.5]);
    g.fx.parts.burst(12, q, 5, 6, { life: 0.4, grav: 9, s0: 0.09, s1: 0.03, stretch: 0.2, r: 1.4, g: 1.7, b: 3.8 });
    g.snd.play('zap', 0.8, 0.7);
    g.snd.play('thunder', 0.7);
    this.shake(q, 5);
    this.blast(h, q.x, q.z, r, hit);
  }
  private procs(h: Hero, e: Enemy, at: THREE.Vector3) {
    const u = h.sheet.uniq;
    if (u.has('storm') && Math.random() < 0.25) this.chain(h, e, 3, { mul: 0.7, el: 'arc', st: { shock: 3 } });
    if (u.has('volcano') && ++this.volcano >= 8) {
      this.volcano = 0;
      const p = e.pos.clone();
      this.later(0.12, () => {
        this.boom(p, 2.4, 'fire', 1);
        this.blast(h, p.x, p.z, 2.4, { mul: 1.6, el: 'fire', kb: 6, power: true, st: { burn: 3 } });
        this.zone(h, 'fire', p.x, p.z, 1.9, 3, 0.5, { mul: 0.25, el: 'fire', quiet: true, kb: 0, power: true });
      });
    }
    if (u.has('winter') && e.frozen > 0)
      for (let i = 0; i < 6; i++)
        this.shot(h, {
          x: at.x,
          y: at.y,
          z: at.z,
          a: i * 1.047 + rnd(0.4),
          sp: 13,
          r: 0.25,
          life: 0.5,
          look: 'shard',
          hit: { mul: 0.4, el: 'ice', kb: 2, st: { chill: 0.2 }, quiet: true },
        });
  }
  /** Lightning that jumps to whoever stands closest. */
  chain(h: Hero, from: Enemy | THREE.Vector3, n: number, hit: Hit, range = 5) {
    const at = (e: Enemy) => v3(e.pos.x, e.pos.y + Math.min(1.3, e.def.h * e.scale * 0.55), e.pos.z),
      seen = new Set<Enemy>();
    let a = from instanceof THREE.Vector3 ? from.clone() : at(from);
    if (!(from instanceof THREE.Vector3)) seen.add(from);
    this.g.snd.play('zap');
    const next = (i: number) => {
      const t = this.live()
        .filter((e) => !seen.has(e))
        .map((e) => ({ e, d: Math.hypot(e.pos.x - a.x, e.pos.z - a.z) }))
        .filter((o) => o.d < range + o.e.r)
        .sort((p, q) => p.d - q.d)[0];
      if (!t) return;
      seen.add(t.e);
      const b = at(t.e);
      this.bolt(a, b);
      const dx = b.x - a.x,
        dz = b.z - a.z,
        L = Math.hypot(dx, dz) || 1;
      this.deal(h, t.e, hit, dx / L, dz / L);
      a = b;
      if (i + 1 < n) this.later(0.055, () => next(i + 1));
    };
    next(0);
  }
  bolt(a: THREE.Vector3, b: THREE.Vector3, c: RGB = [1.2, 1.5, 3.6]) {
    const P = this.g.fx.parts,
      n = Math.max(3, Math.round(a.distanceTo(b) * 1.2));
    this.g.fx.zaps.add(a, b, new THREE.Color(...c));
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n),
        j = 0.24 * Math.sin((i / n) * 3.14);
      P.add({
        x: p.x + rnd(-j, j),
        y: p.y + rnd(-j, j),
        z: p.z + rnd(-j, j),
        life: rnd(0.08, 0.2),
        s0: 0.24,
        s1: 0.05,
        shape: i % 3 ? SHAPE.PIXEL : SHAPE.SPARK,
        r: c[0],
        g: c[1],
        b: c[2],
      });
    }
    this.g.fx.flash(b, 3.5, 0.2, [c[0] * 0.9, c[1] * 0.9, c[2] * 0.9]);
  }

  // ------------------------------------------------------------------ looks
  impact(e: Enemy, at: THREE.Vector3, dx: number, dz: number, el: Element, crit: boolean, k = 1, cut?: 'h' | 'd' | 'v') {
    const f = this.g.fx,
      c = EL[el].c,
      a = Math.atan2(dx, dz),
      wet = e.def.gore === 'goo' || e.def.gore === 'spore',
      goo = new THREE.Color(e.def.goo),
      hx = v3(at.x - dx * e.r * 0.7, at.y, at.z - dz * e.r * 0.7);
    e.body.flash(k > 0.5 ? 1 : 0.4);
    if (!e.host) e.vel.set(dx * 4, 0, dz * 4);
    e.body.push(dx, dz, 1.9 * k);
    if (cut && k > 0.5) {
      const R = this.g.pipe.right,
        side = dz * R.x - dx * R.z,
        rot = cut === 'v' ? 1.57 + rnd(-0.2, 0.2) : cut === 'd' ? 0.7 * Math.sign(side || 1) + rnd(-0.25, 0.25) : rnd(-0.22, 0.22),
        col = new THREE.Color(...c).multiplyScalar(0.8);
      this.mark(hx, rot, col, (crit ? 2.1 : 1.45) * Math.min(1.3, k) * (0.8 + e.r * 0.5));
      if (crit) this.mark(hx, rot + 1.2, col, 1.5);
    }
    if (wet) f.goo.spray(at, Math.round((crit ? 11 : 5) * k), goo, 4.5, 4, a, 0.9, 0.06 + e.r * 0.05);
    else
      f.parts.burst(Math.round((crit ? 9 : 5) * k), at, 3.4, 3.4, {
        add: 0,
        grav: 13,
        life: 0.6,
        s0: 0.09,
        s1: 0.05,
        r: goo.r * 0.7,
        g: goo.g * 0.7,
        b: goo.b * 0.7,
        ground: true,
      });
    // A blow through a crowd would burn out the picture, so the glare is shared between the hits.
    const now = this.g.time;
    if (now - this.glareT > 0.05) {
      this.glareT = now;
      this.glare = 0;
    }
    k *= 1 / (1 + this.glare++ * 0.45);
    f.parts.add({
      x: hx.x,
      y: hx.y,
      z: hx.z,
      life: 0.11,
      s0: (crit ? 1.8 : 1.1) * k,
      s1: 0.4,
      shape: SHAPE.SPARK,
      rot: rnd(3),
      r: c[0] * 0.8,
      g: c[1] * 0.8,
      b: c[2] * 0.8,
    });
    f.parts.add({
      x: hx.x,
      y: hx.y,
      z: hx.z,
      life: 0.1,
      s0: k,
      s1: 0.4,
      shape: SHAPE.GLOW,
      r: c[0] * 0.45,
      g: c[1] * 0.45,
      b: c[2] * 0.45,
      a: 0.6,
    });
    for (let i = 0; i < (crit ? 11 : 5) * k; i++) {
      const q = a + rnd(-1, 1),
        v = rnd(3, 9);
      f.parts.add({
        x: hx.x,
        y: hx.y,
        z: hx.z,
        vx: Math.sin(q) * v,
        vz: Math.cos(q) * v,
        vy: rnd(0, 4),
        drag: 5,
        grav: 7,
        life: rnd(0.15, 0.35),
        s0: 0.06,
        s1: 0.03,
        stretch: 0.3,
        r: c[0],
        g: c[1],
        b: c[2],
      });
    }
    f.flash(hx, 3, 0.16, [c[0] * 0.4, c[1] * 0.4, c[2] * 0.4]);
  }
  /** One explosion look for everything that goes off. */
  boom(p: THREE.Vector3, r: number, el: Element, k = 1) {
    const f = this.g.fx,
      c = EL[el].c,
      col = new THREE.Color(...c),
      q = v3(p.x, heightAt(p.x, p.z) + 0.15, p.z),
      P = f.parts;
    f.disc(DISC.WAVE, q, r * 1.3, 0.5, col.clone().multiplyScalar(0.7 * Math.min(1, 3 / r)));
    f.flash(q.clone().setY(q.y + 0.7), r * 2.4, 0.4, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8]);
    const wet = waterDepth(p.x, p.z) > 0.03;
    if (el === 'fire' || el === 'arc') f.disc(DISC.SCORCH, q, r * 0.85, 3.6, col.clone().multiplyScalar(0.7));
    if (el === 'ice') f.chunks.ring(q, r * 0.7, Math.round(5 + r * 2.4), 0.45 + r * 0.16);
    if (!wet && el !== 'ice' && r > 1.5) f.chunks.burst(q, Math.round(3 * r * k), r * 2, 4 + r, 0.07 + r * 0.014);
    if (el === 'arc')
      for (let i = 0; i < 3 + r; i++) {
        const a = rnd(6.28);
        f.zaps.add(q, v3(q.x + Math.cos(a) * r, q.y + rnd(0, 0.7), q.z + Math.sin(a) * r), col, 0.07, 0.22);
      }
    if (el === 'fire')
      for (let i = 0; i < 5 * r * k; i++) {
        // the fireball itself, then the smoke it turns into
        const a = rnd(6.28),
          d = rnd(0.1, 0.55) * r;
        P.add({
          x: q.x + Math.cos(a) * d,
          y: q.y + rnd(0.1, 0.6) * r * 0.6,
          z: q.z + Math.sin(a) * d,
          vy: rnd(1, 3.2),
          life: rnd(0.25, 0.5),
          s0: r * rnd(0.35, 0.6),
          s1: 0.1,
          shape: SHAPE.FLAME,
          r: 1.5,
          g: 0.5,
          b: 0.07,
        });
        if (i % 2)
          P.add({
            x: q.x + Math.cos(a) * d,
            y: q.y + 0.7,
            z: q.z + Math.sin(a) * d,
            vy: rnd(1.4, 2.8),
            life: rnd(0.8, 1.5),
            s0: 0.4,
            s1: r * 0.7,
            drag: 1,
            shape: SHAPE.PUFF,
            add: 0,
            r: 0.09,
            g: 0.075,
            b: 0.075,
            a: 0.6,
          });
      }
    if (r > 2) {
      f.disc(DISC.CRACK, q, r * 0.9, 2.6, col.clone().multiplyScalar(0.6));
      this.shake(p, r * 2 * k);
      this.g.shock(q, 0.5 * k);
    }
    P.burst(Math.round(14 * r * k), q, r * 2.4, 4, {
      life: 0.5,
      drag: 3,
      s0: 0.24,
      s1: 0.04,
      shape: el === 'fire' ? SHAPE.FLAME : el === 'ice' ? SHAPE.SNOW : SHAPE.PIXEL,
      r: c[0],
      g: c[1],
      b: c[2],
    });
    P.burst(Math.round(6 * r * k), q, r * 1.8, 2, {
      shape: SHAPE.PUFF,
      add: 0.1,
      life: 0.8,
      drag: 3,
      s0: 0.35,
      s1: 1.2,
      r: 0.2 + c[0] * 0.03,
      g: 0.18 + c[1] * 0.03,
      b: 0.17 + c[2] * 0.03,
      a: 0.6,
    });
    this.g.snd.play(el === 'ice' ? 'ice' : 'boom', Math.min(0.9, 0.25 + r * 0.14), 1.35 - r * 0.1);
    this.g.map?.grass?.cut(p.x, p.z, r, 0, 9, []);
    if (waterDepth(p.x, p.z) > 0.03) f.splash(p.x, p.z, 1 + r * 0.4);
  }
  shake(p: { x: number; z: number }, n: number) {
    const m = this.g.me.pos,
      d = Math.hypot(p.x - m.x, p.z - m.z);
    this.g.shake(n * Math.max(0.15, 1 - d / 16));
  }

  // ------------------------------------------------------------------ frame
  update(dt: number) {
    this.gripT -= dt;
    const due = this.timers.filter((o) => (o.t -= dt) <= 0);
    if (due.length) {
      this.timers = this.timers.filter((o) => o.t > 0);
      due.forEach((o) => o.f());
    }
    const f = this.g.fx,
      P = f.parts,
      R = this.g.map?.R ?? 15;
    this.zones = this.zones.filter((z) => {
      z.t += dt;
      z.tick -= dt;
      if (z.tick <= 0) {
        z.tick = z.every;
        if (z.hit.mul > 0 || z.hit.st) this.blast(z.h, z.p.x, z.p.z, z.r, z.hit);
      }
      const n = dt * z.r * z.r * (z.kind === 'fire' ? 5 : 3);
      if (Math.random() < n) {
        const a = rnd(6.28),
          d = Math.sqrt(Math.random()) * z.r,
          x = z.p.x + Math.cos(a) * d,
          zz = z.p.z + Math.sin(a) * d,
          y = heightAt(x, zz);
        if (z.kind === 'fire')
          P.add({
            x,
            y: y + 0.1,
            z: zz,
            vy: rnd(0.8, 2.4),
            life: 0.6,
            s0: rnd(0.25, 0.5),
            s1: 0.05,
            shape: SHAPE.FLAME,
            r: 3.1,
            g: 1.05,
            b: 0.18,
          });
        else if (z.kind === 'poison') P.add({ x, y, z: zz, vy: rnd(0.3, 1), life: 0.9, s0: 0.14, s1: 0.05, r: 0.7, g: 2.3, b: 0.5 });
        else if (z.kind === 'bubble')
          P.add({ x, y: y + rnd(0, 1.6), z: zz, vy: 0.12, life: 1.2, s0: 0.07, s1: 0.07, r: 1.6, g: 1.2, b: 3 });
      }
      f.light(
        v3(z.p.x, 0.7, z.p.z),
        z.r * 1.9,
        new THREE.Vector3(
          ...((z.kind === 'fire'
            ? [2.4, 0.9, 0.2]
            : z.kind === 'ice'
              ? [0.4, 1.1, 1.9]
              : z.kind === 'poison'
                ? [0.4, 1.5, 0.3]
                : [0.9, 0.6, 2]) as RGB),
        ).multiplyScalar(Math.min(1, (z.dur - z.t) * 2)),
        12,
      );
      return z.t < z.dur;
    });
    this.shots = this.shots.filter((s) => {
      s.t += dt;
      if (s.home) {
        let b: Enemy | null = null,
          best = 7;
        for (const e of this.live())
          if (!s.seen.has(e)) {
            const d = Math.hypot(e.pos.x - s.x, e.pos.z - s.z) - e.r;
            if (d < best && (s.home > 5 || Math.abs(angDiff(Math.atan2(e.pos.x - s.x, e.pos.z - s.z), s.a)) < 1.1)) {
              best = d;
              b = e;
            }
          }
        if (b) s.a += angDiff(Math.atan2(b.pos.x - s.x, b.pos.z - s.z), s.a) * Math.min(1, dt * s.home);
      }
      s.x += Math.sin(s.a) * s.sp * dt;
      s.z += Math.cos(s.a) * s.sp * dt;
      const gy = heightAt(s.x, s.z);
      if (s.grav) {
        s.vy -= s.grav * dt;
        s.y += s.vy * dt;
        if (s.y < gy + 0.15) {
          s.y = gy + 0.15;
          s.vy = s.hop ?? 0;
        }
      } else s.y += (gy + 0.95 - s.y) * Math.min(1, dt * 3);
      this.drawShot(s, dt);
      let end = s.t > s.life || Math.hypot(s.x, s.z) > R + 1,
        tgt: Enemy | null = null;
      if (!end)
        for (const e of this.live())
          if (!s.seen.has(e) && Math.hypot(e.pos.x - s.x, e.pos.z - s.z) < s.r + e.r && e.y < 2.4) {
            s.seen.add(e);
            tgt = e;
            if (!s.blast) this.deal(s.h, e, s.hit, Math.sin(s.a), Math.cos(s.a));
            if (!s.h.mine) this.impact(e, v3(s.x, s.y, s.z), Math.sin(s.a), Math.cos(s.a), s.hit.el, false, 0.6);
            s.onHit?.(e, s);
            if ((s.pierce = (s.pierce ?? 0) - 1) < 0) {
              end = true;
              break;
            }
          }
      if (!end && !s.hit.quiet)
        for (const p of this.g.props)
          // A lantern that is lit already is done, and lets the shot through to the one behind.
          if (p.hit && p.s !== 1 && Math.hypot(p.pos.x - s.x, p.pos.z - s.z) < s.r + p.r) {
            this.prop(s.h, p.id);
            end = true;
          }
      if (end) {
        const c = EL[s.hit.el].c;
        if (s.blast) {
          this.boom(v3(s.x, s.y, s.z), s.blast, s.hit.el, 1);
          this.blast(s.h, s.x, s.z, s.blast, s.hit);
        } else P.burst(7, v3(s.x, s.y, s.z), 2.6, 2, { life: 0.35, s0: 0.1, s1: 0.03, r: c[0], g: c[1], b: c[2] });
        if (!tgt) s.onHit?.(null, s);
      }
      return !end;
    });
  }
  private drawShot(s: Shot, dt: number) {
    const P = this.g.fx.parts,
      c = EL[s.hit.el].c,
      z = s.size ?? 1,
      look = s.look ?? 'bolt',
      at = { x: s.x, y: s.y, z: s.z };
    if (look === 'slime') {
      P.add({ ...at, life: 0.05, s0: 0.5, s1: 0.5, shape: SHAPE.PUFF, add: 0, r: 0.25, g: 0.9, b: 0.12, a: 1 });
      P.add({ ...at, life: 0.05, s0: 0.3, s1: 0.3, shape: SHAPE.GLOW, r: 0.4, g: 1.6, b: 0.2 });
      return;
    }
    // Five of these overlap while the shot flies, so each one is dim.
    const gk = look === 'shard' ? 0.12 : look === 'fire' ? 0.16 : 0.26;
    P.add({ ...at, life: 0.08, s0: 0.9 * z, s1: 0.7 * z, shape: SHAPE.GLOW, r: c[0] * gk, g: c[1] * gk, b: c[2] * gk });
    P.add({
      ...at,
      life: 0.045,
      s0: 0.34 * z,
      s1: 0.34 * z,
      shape: look === 'shard' ? SHAPE.PIXEL : SHAPE.SPARK,
      rot: look === 'shard' ? s.a : s.t * 12,
      r: 1.4 + c[0] * 0.5,
      g: 1.4 + c[1] * 0.5,
      b: 1.4 + c[2] * 0.5,
    });
    const tk = look === 'fire' ? 0.4 : 1;
    for (let i = 0; i < (look === 'fire' ? 3 : 1); i++)
      if (Math.random() < dt * 75)
        P.add({
          x: s.x + rnd(-0.12, 0.12) * z,
          y: s.y + rnd(-0.12, 0.12) * z,
          z: s.z + rnd(-0.12, 0.12) * z,
          vx: -Math.sin(s.a) * 1.5 + rnd(-0.4, 0.4),
          vy: rnd(-0.2, 0.9),
          vz: -Math.cos(s.a) * 1.5 + rnd(-0.4, 0.4),
          life: rnd(0.25, 0.5),
          s0: (look === 'fire' ? 0.4 : 0.15) * z,
          s1: 0.03,
          shape: look === 'fire' ? SHAPE.FLAME : SHAPE.PIXEL,
          r: c[0] * tk,
          g: c[1] * tk,
          b: c[2] * tk,
        });
    if (!s.hit.quiet) this.g.fx.light(v3(s.x, s.y, s.z), 3.2 * z, new THREE.Vector3(c[0], c[1], c[2]).multiplyScalar(0.6), 9);
  }
}
