import type { Clone } from '../combat/shadows';
import * as THREE from 'three';
import type { Haz, Victim } from '../combat/hazards';
import type { Cls, Gear } from '../entities/gear';
import { Ghosts, HeroModel } from '../entities/heromodel';
import { angDiff, damp, rnd } from '../engine/util';
import { Ribbon, SHAPE, type Laser } from '../fx/fx';
import { HUE } from '../fx/flair';
import { heightAt, waterDepth } from '../world/terrain';
import type { ActEv, HeroSnap } from './events';
import type { Game } from './game';
import type { Sheet } from './stats';
import { Track, type Timeline } from './track';

export type Script = Generator<void, void, void>;
/** One of the four heroes. The owner's machine decides, the others replay the same scripts from the network. */
export class Hero implements Victim {
  model: HeroModel;
  ghosts: Ghosts;
  ribbon = new Ribbon();
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  face = -2.4;
  r = 0.32;
  hp = 100;
  max = 100;
  lvl = 1;
  alive = true;
  /** Still on the way here: not to be seen, hit or followed. */
  away = false;
  /** Walking in or out of a portal, see passage.ts. `show` is how much of the hero is on this side of it. */
  led = false;
  show = 1;
  aggro = 0;
  sheet!: Sheet;
  cd: Record<string, number> = {};
  dashes = 1;
  dashT = 0;
  ult = 0;
  inv = 0;
  shield = 0;
  dt = 0;
  t = 0;
  /** Running action, and how much steering it allows. */
  act: Script | null = null;
  actId = '';
  steer = 0;
  open = false;
  loose = false;
  trail = false;
  solid = true;
  guard = 1;
  private brk = true;
  buff = {
    rune: 0,
    shout: 0,
    blood: 0,
    haste: 0,
    rip: 0,
    chain: 0,
    revenge: 0,
    avatar: 0,
    parry: 0,
    rite: 0,
    ragna: 0,
    rime: 0,
    veil: 0,
    lure: 0,
    night: 0,
    ember: 0,
    storm: 0,
    hunt: 0,
    eclipse: 0,
  };
  /** Form of each ability in use, known on every machine because it travels with the cast. */
  forms: Record<string, number> = {};
  /** Cuts the rogue has gathered, spent by the heavy attack. */
  points = 0;
  /** Shadow clones of the rogue, seconds until one can take a blow again, and whether the dark is spread. */
  clones: Clone[] = [];
  swapCd = 0;
  dark = false;
  /** Seconds left in which a blow out of hiding counts as one. */
  stab = 0;
  /** Where the enemies think this hero is, while hidden or while a shadow draws them. */
  decoy = new THREE.Vector3();
  /** The marked enemy, for how long, and what it has taken since. */
  mark = 0;
  markT = 0;
  tally = 0;
  /** Hits in a row on the same enemy. */
  rowId = 0;
  rowN = 0;
  /** When a finisher last struck, by the game's clock. */
  finAt = -9;
  /** What life-giving hits can still give. It fills up slowly, so a crowd is no fountain. */
  private well = 0.05;
  /** Hit stop for one body only, used in co-op where time itself cannot stop. */
  stall = 0;
  pactT = 0;
  sunN = 0;
  flow = 0;
  flowT = 0;
  style = 0;
  best = 0;
  slowT = 0;
  hits = 0;
  runeN = 0;
  standCd = 0;
  phoenix = true;
  hurtT = 9;
  beam: Laser | null = null;
  aimAt = new THREE.Vector3();
  revive = 0;
  /** Where the owner last said they were. `pos` only catches up while the hero is being shown. */
  heard = new THREE.Vector3();
  private track = new Track();
  private line: Timeline | null = null;
  private far = new THREE.Vector3();
  private ghostT = 0;

  constructor(
    public id: number,
    public name: string,
    public cls: Cls,
    public gear: Gear,
    public mine: boolean,
    private g: Game,
  ) {
    this.model = new HeroModel(cls, gear);
    this.ghosts = new Ghosts(
      this.model,
      new THREE.Color({ knight: '#7ac8ff', mage: '#b48cff', rogue: '#9a5cff', archer: '#7affe0' }[cls]),
      cls === 'rogue' ? 7 : 5,
      cls === 'rogue',
    );
    this.tint();
    g.scene.add(this.model.group, this.ribbon.mesh, this.ghosts.group);
  }
  tint() {
    const c = this.model.u.uBlade.value as THREE.Color;
    // A blade that glows paints with its own light, and a plain one with the hero's colour
    const own = Math.min(this.cls === 'rogue' ? 0.25 : 1, Math.max(c.r, c.g, c.b) * 1.2),
      q = HUE[this.cls];
    const k = this.cls === 'rogue' ? 0.4 : 1.9;
    this.ribbon.col.set(c.r * k + q[0] * (1 - own), c.g * k + q[1] * (1 - own), c.b * k + q[2] * (1 - own));
  }
  dress(gear: Gear) {
    this.model.dress(gear);
    this.tint();
  }
  place(x: number, z: number, f = this.face) {
    this.pos.set(x, heightAt(x, z), z);
    this.vel.set(0, 0, 0);
    this.face = f;
    this.track.clear();
    this.heard.copy(this.pos);
    this.model.lift = 0;
  }
  /** How many cuts there is room for. Only the rogue counts them. */
  get pointCap() {
    return this.cls !== 'rogue' ? 0 : this.sheet?.t('sixth') ? 7 : 5;
  }
  get speed() {
    const s = this.sheet?.s;
    return (
      5.1 *
      (1 + (s?.move ?? 0) / 100) *
      (this.slowT > 0 ? 0.55 : 1) *
      (this.mine ? this.g.thrill.haste : 1) *
      (this.buff.haste > 0 ? 1.15 : 1) *
      (this.buff.avatar > 0 ? 1.15 : 1) *
      (this.cls === 'mage' ? 0.98 : 1)
    );
  }
  get tempo() {
    return (
      1 +
      (this.sheet?.s.speed ?? 0) / 100 +
      this.flow * 0.035 +
      (this.buff.blood > 0 ? (this.sheet?.t('blood') ?? 0) * 0.08 : 0) +
      (this.buff.haste > 0 ? 0.3 : 0) +
      (this.buff.avatar > 0 ? 0.2 : 0)
    );
  }

  run(id: string, s: Script) {
    this.end();
    this.actId = id;
    this.act = s;
    this.t = 0;
    this.steer = 0;
    this.open = this.loose = false;
    this.solid = true;
    this.guard = 1;
    this.brk = true;
  }
  end() {
    if (this.beam) {
      this.g.fx.drop(this.beam);
      this.beam = null;
    }
    if (this.act) {
      this.act = null;
      this.actId = '';
      this.model.stop();
      this.model.lift = 0;
    }
    this.trail = false;
    this.solid = true;
    this.guard = 1;
    this.steer = 0;
  }

  sip(k: number) {
    if (!this.mine) return;
    k = Math.min(k, this.well);
    this.well -= k;
    if (k > 0.0005) this.g.healMe(this.max * k, true);
  }

  // ---- being hit. Only the owner's machine ever calls these.
  hurt(dmg: number, x: number, z: number, kb: number, h: Haz) {
    return this.g.hurtHero(this, dmg, x, z, kb, h);
  }
  pull(x: number, z: number) {
    const dx = x - this.pos.x,
      dz = z - this.pos.z,
      L = Math.hypot(dx, dz) || 1;
    this.vel.x += (dx / L) * Math.min(18, L * 5);
    this.vel.z += (dz / L) * Math.min(18, L * 5);
  }
  drag(x: number, z: number) {
    if (!this.alive || this.actId === 'dash') return;
    this.pos.x += x;
    this.pos.z += z;
  }
  slow(t: number) {
    this.slowT = Math.max(this.slowT, t);
  }

  update(dt: number) {
    this.model.group.visible = !this.away;
    if (this.away) return;
    if (this.stall > 0) {
      this.stall -= dt;
      dt *= 0.08;
    }
    this.dt = dt;
    this.t += dt;
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    for (const k in this.buff) {
      const b = this.buff as Record<string, number>;
      b[k] = Math.max(0, b[k] - dt);
    }
    this.inv -= dt;
    this.well = Math.min(0.05, this.well + dt * 0.025);
    this.slowT -= dt;
    this.standCd -= dt;
    this.swapCd -= dt;
    this.flowT -= dt;
    this.hurtT += dt;
    if (this.flowT < 0) this.flow = 0;
    if (this.shield > 0) this.shield = Math.max(0, this.shield - dt * this.max * 0.03);
    this.stab -= dt;
    this.markT -= dt;
    const cap = 1 + (this.sheet?.uniq.has('wind') ? 2 : 0) + (this.sheet?.t('secondstep') ? 1 : 0);
    if (this.dashes < cap) {
      this.dashT -= dt;
      if (this.dashT <= 0) {
        this.dashes++;
        this.dashT = 1.05;
      }
    }
    if (this.act && this.act.next().done) this.end();
    if (!this.mine && !this.led) this.follow(dt);
    const m = this.model,
      f = this.g.fx,
      p = this.pos,
      step = () => {
        this.ribbon.push(m.base, m.tip, this.brk && !(this.brk = false));
      };
    m.update(dt, p, this.face, this.alive ? this.vel : ZERO, this.trail ? step : undefined);
    this.ribbon.update(dt);
    if (this.led) this.model.fade = this.show;
    else this.model.fade += ((this.buff.veil > 0 ? 0.3 : 1) - this.model.fade) * Math.min(1, dt * 12);
    this.ghosts.update(dt);
    if (this.actId === 'dash' && (this.ghostT -= dt) <= 0) {
      this.ghostT = 0.04;
      this.ghosts.snap();
    }
    if (m.stepped >= 0) {
      const q = m.foot[m.stepped];
      m.stepped = -1;
      if (waterDepth(q.x, q.z) > 0.015) {
        f.splash(q.x, q.z, 0.55);
        if (this.mine) this.g.snd.play('wade');
      } else {
        if (this.mine) this.g.snd.play('step');
        f.parts.burst(2, q.clone().setY(p.y + 0.05), 0.4, 0.5, {
          shape: SHAPE.PUFF,
          add: 0,
          life: 0.35,
          s0: 0.12,
          s1: 0.32,
          r: 0.24,
          g: 0.2,
          b: 0.14,
          a: 0.45,
        });
      }
    }
    this.aura(dt);
  }
  private aura(dt: number) {
    const f = this.g.fx,
      m = this.model,
      c = m.u.uBlade.value as THREE.Color,
      p = this.pos,
      along = () => m.tip.clone().lerp(m.base, rnd(1));
    f.light(m.tip.clone(), this.act ? 2.6 : 1.7, new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(this.act ? 1.1 : 0.7), this.act ? 20 : 2);
    if (this.buff.rune > 0 || this.sheet?.uniq.has('fire') || this.sheet?.uniq.has('volcano'))
      if (Math.random() < dt * (this.buff.rune > 0 ? 60 : 20)) {
        const q = along();
        f.parts.add({
          x: q.x,
          y: q.y,
          z: q.z,
          vy: rnd(0.6, 1.8),
          life: 0.45,
          s0: 0.17,
          s1: 0.03,
          shape: SHAPE.FLAME,
          r: 3.2,
          g: 1.1,
          b: 0.2,
        });
      }
    if (this.sheet?.uniq.has('storm') || this.sheet?.uniq.has('tongue'))
      if (Math.random() < dt * 12) {
        const q = along();
        f.parts.add({
          x: q.x,
          y: q.y,
          z: q.z,
          vx: rnd(-1, 1),
          vy: rnd(-1, 1),
          life: 0.12,
          s0: 0.3,
          s1: 0.1,
          rot: rnd(3),
          shape: SHAPE.SPARK,
          r: 1.2,
          g: 1.4,
          b: 3.6,
        });
      }
    if (this.buff.avatar > 0 && Math.random() < dt * 50) {
      const a = rnd(6.28);
      f.parts.add({
        x: p.x + Math.cos(a) * 0.45,
        y: p.y + rnd(0, 1.4),
        z: p.z + Math.sin(a) * 0.45,
        vy: rnd(1.5, 3.5),
        life: 0.5,
        s0: 0.22,
        s1: 0.03,
        shape: SHAPE.FLAME,
        r: 3,
        g: 2,
        b: 0.6,
      });
    }
    if (this.buff.shout > 0 && Math.random() < dt * 14)
      f.parts.add({
        x: p.x + rnd(-0.4, 0.4),
        y: p.y + rnd(0, 0.4),
        z: p.z + rnd(-0.4, 0.4),
        vy: rnd(1, 2.4),
        life: 0.6,
        s0: 0.09,
        s1: 0.03,
        r: 3,
        g: 1.8,
        b: 0.5,
      });
    if (this.ult >= 100 && Math.random() < dt * 20) {
      const a = rnd(6.28);
      f.parts.add({
        x: p.x + Math.cos(a) * 0.5,
        y: p.y + 0.05,
        z: p.z + Math.sin(a) * 0.5,
        vy: rnd(1.4, 3),
        life: 0.7,
        s0: 0.1,
        s1: 0.03,
        r: 3,
        g: 2.4,
        b: 1,
      });
    }
    if (this.flow >= 3 && Math.random() < dt * 18) {
      const q = along();
      f.parts.add({ x: q.x, y: q.y, z: q.z, life: 0.3, s0: 0.1, s1: 0.02, r: 2.6, g: 2.4, b: 2 });
    }
    const F = m.u.uFlash,
      C = m.u.uFlashCol.value;
    if (this.shield > 0) {
      C.setRGB(1.1, 1.7, 3);
      F.value = Math.max(F.value, 0.16 + 0.06 * Math.sin(this.t * 6));
    } else C.setRGB(3, 2.8, 2.6);
  }

  // ---- network
  snap(): HeroSnap {
    const q = (v: number) => Math.round(v * 50) / 50;
    return [
      this.id,
      q(this.pos.x),
      q(this.pos.z),
      q(this.face),
      q(this.vel.x),
      q(this.vel.z),
      Math.round(this.hp),
      this.max,
      (this.alive ? 1 : 0) | (this.inv > 0 ? 2 : 0) | (this.ult >= 100 ? 4 : 0) | (this.slowT > 0 ? 8 : 0) | (this.away ? 16 : 0),
      Math.round(this.shield),
    ];
  }
  /** `at` is when the owner was here, on the clock that `line` plays back. */
  read(s: HeroSnap, at: number, line: Timeline) {
    if (this.line !== line) {
      this.line = line;
      this.track.clear();
    }
    if (!this.track.push({ t: at, x: s[1], y: 0, z: s[2], f: s[3] })) return;
    this.far.set(s[4], 0, s[5]);
    this.heard.set(s[1], 0, s[2]);
    this.hp = s[6];
    this.max = s[7];
    this.alive = !!(s[8] & 1);
    this.ult = s[8] & 4 ? 100 : 0;
    this.shield = s[9];
  }
  private follow(dt: number) {
    const o = this.line && this.track.at(this.line.t, dt);
    if (!o) return;
    this.pos.x = o.x;
    this.pos.z = o.z;
    this.pos.y += (heightAt(o.x, o.z) - this.pos.y) * damp(18, dt);
    this.vel.lerp(this.far, damp(20, dt));
    this.face += angDiff(o.f, this.face) * damp(30, dt);
  }
  dispose() {
    this.end();
    this.model.dispose();
    this.ghosts.dispose();
    this.ribbon.mesh.geometry.dispose();
    this.ribbon.mesh.removeFromParent();
  }
}
const ZERO = new THREE.Vector3();
export type Move = (h: Hero, g: Game, a: ActEv) => Script;
