import * as THREE from 'three';
import { WATER_Y } from '../engine/globals';
import { angDiff, rnd } from '../engine/util';
import { DISC, SHAPE, type Disc, type Fx, type Laser } from '../fx/fx';
import { edgeAt, heightAt } from '../world/terrain';

export type HazCol = 'red' | 'goo' | 'poison' | 'soul' | 'fire' | 'void' | 'gold' | 'ice' | 'sea' | 'sand' | 'storm';
export const HCOL: Record<HazCol, [number, number, number]> = {
  red: [3.0, 0.55, 0.3],
  goo: [1.2, 2.8, 0.5],
  poison: [1.7, 0.6, 2.6],
  soul: [0.6, 1.5, 3.2],
  fire: [3.4, 1.0, 0.15],
  void: [2.7, 0.35, 2.3],
  gold: [3, 2.1, 0.5],
  ice: [1.0, 2.2, 3.2],
  sea: [0.3, 2.4, 1.9],
  sand: [3.0, 1.7, 0.4],
  storm: [2.0, 1.9, 3.6],
};
/**
 * How a fight is kept readable: what can still hurt is always this one warm red, whatever the monster is made of,
 * and what only shows that a blow has landed wears the monster's own colour, turned well down.
 * Heroes never put red on the ground. Green on the ground is always shelter.
 */
/** What a warning sounds like when it goes off. */
const BURST: Partial<Record<HazCol, string>> = {
  goo: 'haz_goo',
  poison: 'haz_goo',
  soul: 'haz_void',
  fire: 'haz_fire',
  void: 'haz_void',
  gold: 'haz_gold',
  ice: 'haz_ice',
  sea: 'haz_sea',
  sand: 'haz_sand',
  storm: 'haz_storm',
};
const WARN = () => new THREE.Color(3.0, 0.2, 0.12);
const SAFE = () => new THREE.Color(0.35, 2.8, 0.9);
/** The colour of the aftermath. `k` is how much of the glow is left. */
const tint = (c: HazCol = 'red', k = 0.5) => new THREE.Color(...HCOL[c]).multiplyScalar(k);
/** Given as the arc of a danger disc, this draws a ring that runs outwards; on a pool, a rim that says it burns. */
const RIM = 9;
/** Everything a monster can do to a hero. Plain data, so the host can send it to every player. */
export type Haz = {
  src?: number;
  dmg: number;
  c?: HazCol;
  kb?: number;
  hush?: boolean;
  /** Takes this share of a hero's life. Nothing but shelter helps. */
  sure?: number;
} & (
  | {
      k: 'circle';
      x: number;
      z: number;
      r: number;
      d: number;
      pool?: 'poison' | 'lava';
      pd?: number;
      /** Draws everyone close by towards the middle at this speed while it gathers. */
      suck?: number;
      /** A star that falls from the sky, and leaves gold behind. */
      star?: boolean;
    }
  | {
      k: 'cone';
      x: number;
      z: number;
      a: number;
      arc: number;
      r: number;
      d: number;
      slow?: number;
    }
  | {
      k: 'strip';
      x: number;
      z: number;
      a: number;
      len: number;
      w: number;
      d: number;
      pull?: boolean;
      laser?: number;
    }
  | { k: 'ring'; x: number; z: number; r: number; sp: number; d?: number }
  | {
      k: 'shot';
      x: number;
      y: number;
      z: number;
      vx: number;
      vz: number;
      r: number;
      life: number;
    }
  | {
      k: 'mortar';
      x: number;
      y: number;
      z: number;
      tx: number;
      tz: number;
      T: number;
      r: number;
      pool?: 'poison' | 'lava';
      pd?: number;
    }
  | {
      k: 'pool';
      x: number;
      z: number;
      r: number;
      dur: number;
      kind: 'poison' | 'lava';
    }
  /** The whole arena, except the shadow behind each grave [x, z, r]. */
  | {
      k: 'toll';
      x: number;
      z: number;
      r: number;
      d: number;
      safe: [number, number, number][];
    }
  /** The whole arena, except inside the circles [x, z, r]. */
  | {
      k: 'gale';
      x: number;
      z: number;
      r: number;
      d: number;
      safe: [number, number, number][];
    }
  /** A stare that follows its owner's angle and stops at `len`. */
  | { k: 'gaze'; x: number; z: number; w: number }
);
/** Is the target standing in the shadow of something, seen from the source? */
export const shaded = (h: { x: number; z: number; safe: [number, number, number][] }, x: number, z: number) =>
  h.safe.some(([gx, gz, r]) => {
    const dx = x - h.x,
      dz = z - h.z,
      L = Math.hypot(dx, dz) || 1,
      t = ((gx - h.x) * dx + (gz - h.z) * dz) / L;
    return t > 0 && t < L && Math.abs((gx - h.x) * dz - (gz - h.z) * dx) / L < r;
  });
/** Is the target inside one of the sheltered circles? */
export const sheltered = (h: { safe: [number, number, number][] }, x: number, z: number) =>
  h.safe.some(([gx, gz, r]) => Math.hypot(x - gx, z - gz) < r);
type Of<K extends Haz['k']> = Extract<Haz, { k: K }>;
export interface Victim {
  pos: THREE.Vector3;
  r: number;
  hurt(dmg: number, x: number, z: number, kb: number, h: Haz): boolean;
  pull(x: number, z: number): void;
  slow(t: number): void;
  /** Moved by this much, without being knocked off balance. */
  drag(x: number, z: number): void;
}
interface Live {
  h: Haz;
  t: number;
  disc?: Disc;
  laser?: Laser;
  /** How strongly the warning is drawn, 0..1. It follows how much it concerns the player at this screen. */
  heed?: number;
  done?: boolean;
  extra?: Disc[];
  hit: Set<Victim>;
  tick: number;
}

export class Hazards {
  private live: Live[] = [];
  /** Something is about to strike. Pools only lie there. */
  get busy() {
    return this.live.some((l) => !l.done && l.h.k !== 'pool');
  }
  /** Blows that landed just now. The more there are, the less each of them glows. */
  private din = 0;
  constructor(
    private fx: Fx,
    private victims: () => Victim[],
    private sound: (n: string, v?: number, p?: number) => void,
    private shake: (n: number, x: number, z: number) => void,
    /** A star has landed here. */
    private star: (x: number, z: number) => void,
    private source: (id: number) => { pos: THREE.Vector3; x: number[]; dead: boolean } | undefined,
  ) {}

  add(h: Haz) {
    const l: Live = { h, t: 0, hit: new Set(), tick: 0 },
      p = new THREE.Vector3(h.x, 0, h.z),
      c = WARN();
    if (h.k === 'circle' && h.d > 0) l.disc = this.fx.disc(DISC.DANGER, p, h.r, h.d + 0.05, c);
    if (h.k === 'circle' && h.star) this.sound('starfall', 0.5, rnd(0.9, 1.15));
    if (h.k === 'cone') l.disc = this.fx.disc(DISC.DANGER, p, h.r, h.d + 0.05, c, { arc: h.arc, ang: h.a });
    if (h.k === 'strip') l.disc = this.fx.disc(DISC.STRIP, p, h.w, h.d + 0.05, c, { ang: h.a, len: h.len, arc: h.w });
    if (h.k === 'ring') l.disc = this.fx.disc(DISC.DANGER, p, h.r, 99, c, { manual: true, arc: RIM });
    if (h.k === 'mortar') l.disc = this.fx.disc(DISC.DANGER, p.set(h.tx, 0, h.tz), h.r, h.T + 0.05, c);
    if (h.k === 'pool')
      l.disc = this.fx.disc(
        h.kind === 'lava' ? DISC.LAVA : DISC.POISON,
        p,
        h.r,
        h.dur,
        h.kind === 'lava' ? new THREE.Color(1.9, 0.45, 0.06) : new THREE.Color(1.0, 0.35, 1.7),
        { arc: RIM },
      );
    if (h.k === 'toll') {
      l.disc = this.fx.disc(DISC.DANGER, p, h.r, h.d + 0.05, c);
      l.extra = h.safe.map(([x, z, r]) => {
        const a = Math.atan2(x - h.x, z - h.z),
          d = Math.hypot(x - h.x, z - h.z);
        return this.fx.disc(DISC.STRIP, new THREE.Vector3(x, 0, z), r * 0.95, h.d + 0.05, SAFE(), {
          ang: a,
          len: Math.max(2.2, Math.min(5, h.r - d)),
          arc: r * 0.95,
        });
      });
    }
    if (h.k === 'gale') {
      l.disc = this.fx.disc(DISC.DANGER, p, h.r, h.d + 0.05, c);
      l.extra = h.safe.map(([x, z, r]) => this.fx.disc(DISC.DANGER, new THREE.Vector3(x, 0, z), r, h.d + 0.05, SAFE()));
    }
    if (h.k === 'gaze') {
      l.laser = this.fx.laser(c, h.w * 1.3);
      l.disc = this.fx.disc(DISC.STRIP, p, h.w, 99, c, { manual: true, len: 1, arc: h.w });
    }
    // Shelter lies on top of the danger around it.
    l.extra?.forEach((d) => {
      d.m.renderOrder++;
      d.m.material.uniforms.uSeed.value = 1;
    });
    if (l.disc && h.k !== 'pool') l.disc.m.material.uniforms.uSeed.value = l.heed = this.concern(l, this.victims());
    this.live.push(l);
  }
  /** A stunned or slain monster never finishes its blow. */
  cancel(src: number) {
    this.live = this.live.filter((l) => {
      const pending = l.h.src === src && 'd' in l.h && l.t < (l.h.d ?? 0);
      if (pending) this.drop(l);
      return !pending;
    });
  }
  clear() {
    this.live.forEach((l) => this.drop(l));
    this.live = [];
  }
  private drop(l: Live) {
    if (l.disc) this.fx.endDisc(l.disc, 0.1);
    l.extra?.forEach((d) => this.fx.endDisc(d, 0.1));
    if (l.laser) this.fx.drop(l.laser);
  }

  /** 1 for a blow that would land on this player, less the further away it falls. */
  private concern(l: Live, V: Victim[]) {
    const h = l.h,
      v = V[0];
    if (!v) return 0.6;
    if (h.k === 'toll') return shaded(h, v.pos.x, v.pos.z) ? 0.5 : 1;
    if (h.k === 'gale') return sheltered(h, v.pos.x, v.pos.z) ? 0.5 : 1;
    if (h.k === 'ring' || h.k === 'gaze' || this.inside(l, v)) return 1;
    const mid =
        h.k === 'mortar'
          ? [h.tx, h.tz]
          : h.k === 'strip'
            ? [h.x + Math.sin(h.a) * h.len * 0.5, h.z + Math.cos(h.a) * h.len * 0.5]
            : [h.x, h.z],
      size = h.k === 'strip' ? h.len * 0.5 : 'r' in h ? h.r : 0,
      gap = Math.hypot(v.pos.x - mid[0], v.pos.z - mid[1]) - size;
    return h.k === 'mortar' && gap < 0.2 ? 1 : 0.75 - 0.35 * Math.min(1, Math.max(0, gap - 0.5) / 4);
  }
  private inside(l: Live, v: Victim) {
    const h = l.h,
      dx = v.pos.x - h.x,
      dz = v.pos.z - h.z,
      d = Math.hypot(dx, dz);
    if (h.k === 'circle') return d < h.r + v.r * 0.4;
    if (h.k === 'cone') return d < h.r + v.r * 0.4 && (d < 0.5 || Math.abs(angDiff(Math.atan2(dx, dz), h.a)) < h.arc + 0.12);
    if (h.k === 'strip') {
      const f = dx * Math.sin(h.a) + dz * Math.cos(h.a),
        s = Math.abs(dx * Math.cos(h.a) - dz * Math.sin(h.a));
      return f > -0.3 && f < h.len + 0.2 && s < h.w + v.r * 0.4;
    }
    return false;
  }
  /** Anything a monster throws: a hot core with a red glow, on a dark ground so that it shows on snow as well. */
  private bolt(x: number, y: number, z: number, r: number) {
    const P = this.fx.parts,
      at = { x, y, z, life: 0.05, shape: SHAPE.GLOW };
    P.add({ ...at, add: 0, s0: r * 5, s1: r * 5, r: 0.05, g: 0.01, b: 0.01, a: 0.75 });
    P.add({ ...at, s0: r * 3, s1: r * 3, r: 2.2, g: 0.16, b: 0.08 });
    P.add({ ...at, s0: r * 1.3, s1: r * 1.3, shape: SHAPE.PIXEL, r: 2.3, g: 0.75, b: 0.4 });
  }
  private boom(l: Live) {
    const h = l.h,
      k = 1 / (1 + this.din++ * 0.4),
      c = tint(h.c),
      p = new THREE.Vector3(h.x, Math.max(heightAt(h.x, h.z), WATER_Y) + 0.1, h.z),
      P = this.fx.parts;
    if (h.k === 'circle') {
      this.fx.disc(DISC.WAVE, p, h.r * 1.05, 0.32, c.clone().multiplyScalar(0.9 * k));
      if (h.r > 2.2 && k > 0.5) this.fx.disc(DISC.CRACK, p, h.r * 0.7, 1.1, c.clone().multiplyScalar(0.5));
      this.fx.flash(p.clone().setY(p.y + 0.6), h.r * 1.5, 0.2, [c.r * k, c.g * k, c.b * k]);
      P.burst(Math.round((4 + h.r * 3) * k), p, h.r * 2, 2, {
        shape: SHAPE.PUFF,
        add: 0.15,
        life: 0.45,
        drag: 3,
        s0: 0.25,
        s1: 0.75,
        r: 0.1 + c.r * 0.1,
        g: 0.1 + c.g * 0.1,
        b: 0.1 + c.b * 0.1,
        a: 0.4,
      });
      P.burst(Math.round((4 + h.r * 2.5) * k), p, h.r * 2.2, 4, {
        grav: 11,
        drag: 1.5,
        life: 0.4,
        s0: 0.08,
        s1: 0.03,
        r: c.r,
        g: c.g,
        b: c.b,
      });
      if (!h.hush) {
        this.sound(
          BURST[h.c ?? 'red'] ?? 'boom',
          Math.min(0.8, 0.2 + h.r * 0.16),
          BURST[h.c ?? 'red'] ? 1.25 - h.r * 0.07 : 1.5 - h.r * 0.15,
        );
        this.shake(h.r * 1.8, h.x, h.z);
      }
      if (h.pool)
        this.add({
          k: 'pool',
          kind: h.pool,
          x: h.x,
          z: h.z,
          r: h.r * 0.85,
          dur: h.pd ?? 5,
          dmg: h.dmg * 0.22,
          src: h.src,
        });
    } else if (h.k === 'cone') {
      for (let i = 0; i < 9 * k; i++) {
        const a = h.a + rnd(-h.arc, h.arc),
          s = rnd(3, h.r * 3.4);
        P.add({
          x: h.x,
          y: p.y + rnd(0.3, 1),
          z: h.z,
          vx: Math.sin(a) * s,
          vz: Math.cos(a) * s,
          vy: rnd(-0.3, 1),
          drag: 4,
          life: 0.28,
          s0: 0.1,
          s1: 0.03,
          stretch: 0.25,
          r: c.r,
          g: c.g,
          b: c.b,
        });
      }
      if (!h.hush) this.sound('swing', 0.5, 0.7);
    } else if (h.k === 'strip') {
      const n = Math.round(h.len * 1.4 * k);
      for (let i = 0; i < n; i++) {
        const f = rnd(h.len),
          s = rnd(-h.w, h.w);
        P.add({
          x: h.x + Math.sin(h.a) * f + Math.cos(h.a) * s,
          y: p.y + 0.1,
          z: h.z + Math.cos(h.a) * f - Math.sin(h.a) * s,
          vy: rnd(1, 4),
          grav: 8,
          life: 0.35,
          s0: 0.08,
          s1: 0.03,
          r: c.r,
          g: c.g,
          b: c.b,
        });
      }
      if (h.laser) {
        l.laser = this.fx.laser(WARN(), h.w * 0.8);
        this.sound('beam', 0.6);
      }
    }
  }

  /** The air rushes towards the middle, and takes people with it. */
  private whirl(h: Of<'circle'>, k: number, V: Victim[], dt: number) {
    for (const v of V) {
      const dx = h.x - v.pos.x,
        dz = h.z - v.pos.z,
        L = Math.hypot(dx, dz);
      if (L > 0.7 && L < h.r + 3) v.drag((dx / L) * h.suck! * dt, (dz / L) * h.suck! * dt);
    }
    const c = tint(h.c, 0.7);
    if (Math.random() < dt * (30 + 40 * k)) {
      const a = rnd(6.283),
        d = h.r + rnd(3);
      this.fx.parts.add({
        x: h.x + Math.cos(a) * d,
        y: heightAt(h.x, h.z) + rnd(0.2, 1.4),
        z: h.z + Math.sin(a) * d,
        vx: -Math.cos(a) * d * 1.9 - Math.sin(a) * 2.4,
        vz: -Math.sin(a) * d * 1.9 + Math.cos(a) * 2.4,
        life: 0.5,
        s0: 0.1,
        s1: 0.03,
        stretch: 0.2,
        r: c.r,
        g: c.g,
        b: c.b,
      });
    }
  }
  /** A star on its way down. `k` runs from 1 to 0. */
  private falling(h: Of<'circle'>, k: number) {
    const x = h.x - k * 5,
      z = h.z - k * 2,
      y = heightAt(h.x, h.z) + k * 11 + 0.2,
      P = this.fx.parts;
    P.add({ x, y, z, life: 0.05, shape: SHAPE.GLOW, s0: 0.9, s1: 0.9, r: 3, g: 2.3, b: 1 });
    P.add({
      x: x + rnd(-0.1, 0.1),
      y,
      z: z + rnd(-0.1, 0.1),
      life: 0.45,
      shape: SHAPE.SPARK,
      s0: 0.42,
      s1: 0.04,
      rot: rnd(3),
      r: 3,
      g: 2,
      b: 0.8,
    });
    this.fx.light(new THREE.Vector3(x, y, z), 3.5, new THREE.Vector3(1.6, 1.2, 0.5), 9);
  }

  update(dt: number) {
    const V = this.victims();
    this.din *= Math.exp(-6 * dt);
    this.live = this.live.filter((l) => {
      const h = l.h;
      l.t += dt;
      if (l.heed !== undefined && l.disc) {
        l.heed += (this.concern(l, V) - l.heed) * Math.min(1, dt * 12);
        l.disc.m.material.uniforms.uSeed.value = l.heed;
      }
      const hurt = (v: Victim, x = h.x, z = h.z) => v.hurt(h.dmg, x, z, h.kb ?? 5, h);
      if (h.k === 'circle' || h.k === 'cone' || h.k === 'strip') {
        if (l.t < h.d) {
          if (h.k === 'circle' && h.suck) this.whirl(h, l.t / h.d, V, dt);
          if (h.k === 'circle' && h.star) this.falling(h, 1 - l.t / h.d);
          return true;
        }
        if (!l.done) {
          l.done = true;
          this.boom(l);
          if (h.k === 'circle' && h.star) this.star(h.x, h.z);
          for (const v of V)
            if (this.inside(l, v)) {
              const ok = hurt(v);
              if (ok && h.k === 'strip' && h.pull) v.pull(h.x, h.z);
              if (ok && h.k === 'cone' && h.slow) v.slow(h.slow);
            }
        }
        if (h.k === 'strip' && h.laser && l.laser) {
          const y = heightAt(h.x, h.z) + 1.3;
          l.laser.a.set(h.x, y, h.z);
          l.laser.b.set(h.x + Math.sin(h.a) * h.len, y - 0.7, h.z + Math.cos(h.a) * h.len);
          l.laser.m.material.uniforms.uK.value = Math.min(1, (h.d + h.laser - l.t) * 6);
          l.tick -= dt;
          if (l.tick <= 0) {
            l.tick = 0.3;
            for (const v of V) if (this.inside(l, v) && l.t > h.d + 0.1) hurt(v);
          }
          if (l.t > h.d + h.laser) {
            this.fx.drop(l.laser);
            l.laser = undefined;
            return false;
          }
          return true;
        }
        return false;
      }
      if (h.k === 'toll') {
        if (l.t < h.d) return true;
        this.fx.disc(DISC.RING, new THREE.Vector3(h.x, 0, h.z), h.r, 0.6, tint(h.c, 0.4));
        this.fx.flash(new THREE.Vector3(h.x, 3, h.z), 14, 0.4, [0.9, 1.4, 2.4]);
        this.sound('bell', 1);
        this.shake(9, 0, 0);
        for (const v of V) if (!shaded(h, v.pos.x, v.pos.z)) hurt(v);
        return false;
      }
      if (h.k === 'gale') {
        const c = tint(h.c, 0.6);
        // The storm gathers strength before it breaks
        if (l.t < h.d) {
          const u = l.t / h.d;
          if (Math.random() < dt * (12 + 40 * u)) {
            const a = rnd(6.28),
              d = Math.sqrt(Math.random()) * h.r;
            this.fx.parts.add({
              x: h.x + Math.cos(a) * d,
              y: rnd(0.3, 3.4),
              z: h.z + Math.sin(a) * d,
              vx: 5 + 9 * u,
              vz: -3 - 5 * u,
              life: 0.6,
              s0: 0.07,
              s1: 0.03,
              stretch: 0.2,
              r: c.r * 0.6,
              g: c.g * 0.6,
              b: c.b * 0.6,
            });
          }
          return true;
        }
        this.fx.disc(DISC.RING, new THREE.Vector3(h.x, 0, h.z), h.r, 0.5, c.clone().multiplyScalar(0.7));
        this.fx.flash(new THREE.Vector3(h.x, 3, h.z), 14, 0.35, [c.r, c.g, c.b]);
        this.sound('boom', 1, 0.6);
        this.shake(8, h.x, h.z);
        for (const v of V) if (!sheltered(h, v.pos.x, v.pos.z)) hurt(v);
        return false;
      }
      if (h.k === 'gaze') {
        const s = this.source(h.src!);
        if (!s || s.dead || !s.x[0]) {
          this.drop(l);
          return false;
        }
        const a = s.x[1],
          L = s.x[2],
          sx = Math.sin(a),
          cz = Math.cos(a),
          y = heightAt(s.pos.x, s.pos.z);
        l.laser!.a.set(s.pos.x + sx * 1.2, y + 2.6, s.pos.z + cz * 1.2);
        const ex = s.pos.x + sx * L,
          ez = s.pos.z + cz * L;
        l.laser!.b.set(ex, heightAt(ex, ez) + 0.5, ez);
        l.laser!.m.material.uniforms.uK.value = Math.min(1, l.t * 1.5) * (s.x[0] < 1 ? 0.25 : 1);
        const floor = l.disc!.m;
        floor.position.set(s.pos.x, y + 0.05, s.pos.z);
        floor.rotation.y = a;
        floor.scale.z = floor.material.uniforms.uRad.value = Math.max(0.1, L);
        floor.material.uniforms.uK.value = s.x[0] < 1 ? 0 : 1;
        const c = WARN(),
          P = this.fx.parts;
        if (s.x[0] >= 1) {
          this.fx.light(l.laser!.b.clone(), 4, new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.6), 40);
          if (Math.random() < dt * 24)
            P.add({
              x: ex,
              y: l.laser!.b.y,
              z: ez,
              vx: rnd(-3, 3),
              vy: rnd(1, 5),
              vz: rnd(-3, 3),
              grav: 8,
              life: 0.5,
              s0: 0.1,
              s1: 0.03,
              r: c.r,
              g: c.g,
              b: c.b,
            });
          l.tick -= dt;
          if (l.tick <= 0)
            for (const v of V) {
              const dx = v.pos.x - s.pos.x,
                dz = v.pos.z - s.pos.z,
                f = dx * sx + dz * cz,
                q = Math.abs(dx * cz - dz * sx);
              if (f > 0.8 && f < L + 0.2 && q < h.w + v.r * 0.5 && v.hurt(h.dmg, s.pos.x, s.pos.z, 2, h)) l.tick = 0.45;
            }
        }
        return true;
      }
      if (h.k === 'ring') {
        const t = l.t - (h.d ?? 0);
        if (t < 0) return true;
        const R = t * h.sp;
        l.disc!.m.material.uniforms.uK.value = R / h.r;
        if (R > h.r) {
          this.fx.endDisc(l.disc!, 0.05);
          return false;
        }
        for (const v of V) {
          if (l.hit.has(v)) continue;
          const d = Math.hypot(v.pos.x - h.x, v.pos.z - h.z);
          if (Math.abs(d - R) < 0.32) {
            l.hit.add(v);
            hurt(v);
          }
        }
        return true;
      }
      if (h.k === 'shot') {
        h.x += h.vx * dt;
        h.z += h.vz * dt;
        const c = tint(h.c),
          gy = Math.max(heightAt(h.x, h.z), WATER_Y);
        h.y += (gy + 0.9 - h.y) * Math.min(1, dt * 4);
        const p = new THREE.Vector3(h.x, h.y, h.z);
        this.bolt(h.x, h.y, h.z, h.r);
        if (Math.random() < dt * 16)
          this.fx.parts.add({ x: h.x, y: h.y, z: h.z, vy: rnd(-0.2, 0.4), life: 0.3, s0: h.r * 0.6, s1: 0.03, r: c.r, g: c.g, b: c.b });
        this.fx.light(p, 2, new THREE.Vector3(1.1, 0.3, 0.1), 7);
        for (const v of V)
          if (!l.hit.has(v) && Math.hypot(v.pos.x - h.x, v.pos.z - h.z) < h.r + v.r) {
            l.hit.add(v);
            if (hurt(v, h.x - h.vx, h.z - h.vz)) {
              this.fx.parts.burst(6, p, 3, 2, {
                life: 0.35,
                s0: 0.1,
                s1: 0.03,
                r: c.r,
                g: c.g,
                b: c.b,
              });
              return false;
            }
          }
        return l.t < h.life && edgeAt(h.x, h.z) < 0.5;
      }
      if (h.k === 'mortar') {
        const u = l.t / h.T,
          c = tint(h.c),
          top = 2.6 + h.T * 1.2,
          x = h.x + (h.tx - h.x) * u,
          z = h.z + (h.tz - h.z) * u,
          y = h.y * (1 - u) + heightAt(h.tx, h.tz) * u + Math.sin(u * Math.PI) * top;
        if (u < 1) {
          this.bolt(x, y, z, 0.17);
          if (Math.random() < dt * 24) this.fx.parts.add({ x, y, z, life: 0.3, s0: 0.12, s1: 0.03, r: c.r, g: c.g, b: c.b });
          return true;
        }
        this.add({
          k: 'circle',
          x: h.tx,
          z: h.tz,
          r: h.r,
          d: 0,
          dmg: h.dmg,
          c: h.c,
          pool: h.pool,
          pd: h.pd,
          src: h.src,
          kb: h.kb,
        });
        return false;
      }
      // pools burn at intervals
      l.tick -= dt;
      if (l.tick <= 0) {
        l.tick = 0.5;
        for (const v of V) if (l.t > 0.3 && Math.hypot(v.pos.x - h.x, v.pos.z - h.z) < h.r * 0.85) v.hurt(h.dmg, h.x, h.z, 0, h);
      }
      if (Math.random() < dt * 2 * h.r) {
        const a = rnd(6.28),
          d = Math.sqrt(Math.random()) * h.r * 0.8,
          lava = h.kind === 'lava';
        this.fx.parts.add({
          x: h.x + Math.cos(a) * d,
          y: heightAt(h.x, h.z) + 0.08,
          z: h.z + Math.sin(a) * d,
          vy: rnd(0.5, 1.6),
          life: 0.8,
          s0: 0.09,
          s1: 0.03,
          ...(lava ? { r: 3, g: 0.9, b: 0.15 } : { r: 1.3, g: 0.5, b: 2.2 }),
        });
      }
      return l.t < (h as Of<'pool'>).dur;
    });
  }
}
