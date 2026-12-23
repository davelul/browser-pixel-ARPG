import * as THREE from 'three';
import { Track } from '../game/track';
import { WATER_Y } from '../engine/globals';
import { angDiff, clamp, damp, rnd } from '../engine/util';
import type { Haz, HazCol } from '../combat/hazards';
import type { Fx } from '../fx/fx';
import { heightAt, waterDepth } from '../world/terrain';
import { NAMES } from '../world/feats';
import type { GameMap } from '../world/world';
import { Jelly, Jointed, type Body } from './bodies';
import { BOSSES, MODELS, type Motion } from './models';

export interface HeroRef {
  id: number;
  pos: THREE.Vector3;
  alive: boolean;
  aggro: number;
  vel: THREE.Vector3;
}
export interface PropRef {
  id: number;
  kind: string;
  pos: THREE.Vector3;
  s: number;
  r: number;
  hits: number;
}
export type Affix = 'rask' | 'splitt' | 'vern' | 'storm' | 'tvilling' | 'deling' | 'vokter' | 'glo' | 'sug' | 'tyv' | '';
/** The first three are common champions. The rare ones have a name, a warning to read and a trick of their own, see game/feats.ts. */
export const AFFIX: Record<Exclude<Affix, ''>, { name: string; col: string; rare?: boolean; tip?: string; hp?: number }> = {
  rask: { name: 'Swift', col: '#7fe6ff' },
  splitt: { name: 'Explosive', col: '#ff9a4a' },
  vern: { name: 'Shielded', col: '#c8a8ff' },
  storm: { name: 'the Stormcaller', col: '#a8b4ff', rare: true, hp: 4.4, tip: 'Lightning strikes where you stand. Keep moving' },
  tvilling: { name: 'the Twin', col: '#ff9ae0', rare: true, hp: 2.7, tip: 'Finish both within seconds, or one calls the other back' },
  deling: { name: 'the Many', col: '#c8f06a', rare: true, hp: 3.8, tip: 'It breaks into three when it dies' },
  vokter: { name: 'the Warden', col: '#ffe08a', rare: true, hp: 4, tip: 'Everyone in its circle takes half damage. Defeat it first' },
  glo: { name: 'the Molten', col: '#ff8a3a', rare: true, hp: 4.4, tip: 'The ground burns behind it. Never follow in its tracks' },
  sug: { name: 'the Devourer', col: '#c07aff', rare: true, hp: 4.4, tip: 'When it draws you in, run out of the circle' },
  /** Not an enemy to fear. It only wants to get away. */
  tyv: { name: 'Light Thief', col: '#ffd84a', hp: 6 },
};
export interface SpawnOpts {
  scale?: number;
  affix?: Affix;
  fx?: number;
  fz?: number;
  drop?: boolean;
  lvl?: number;
}
/** What monsters may ask of the world. Only the host runs their brains. */
export interface Arena {
  n: number;
  tier: number;
  heroes: HeroRef[];
  enemies: Enemy[];
  map: GameMap;
  fx: Fx;
  props: PropRef[];
  cast(h: Haz): void;
  cancel(src: number): void;
  spawn(kind: string, x: number, z: number, o?: SpawnOpts): Enemy;
  sound(n: string, v?: number, p?: number): void;
  token(e: Enemy): boolean;
  addProp(kind: string, x: number, z: number, s?: number): PropRef;
  setProp(id: number, s: number): void;
  dropProps(kind?: string): void;
  say(t: string, c?: string): void;
  seed: number;
  stagger(e: Enemy, t: number): void;
  /** Tell everyone what the riddle is and how long they have. */
  trial(x: string, d: number, fury: number): void;
}
export type Brain = Generator<number | void, void, void>;
export type Gore = 'goo' | 'bone' | 'magma' | 'void' | 'spore' | 'mist';
export interface EnemyDef {
  name: string;
  hp: number;
  dmg: number;
  speed: number;
  xp: number;
  loot: number;
  r: number;
  h: number;
  goo: string;
  gore: Gore;
  jelly?: [string, string, string];
  fly?: boolean;
  boss?: boolean;
  brain: (e: Enemy, w: Arena) => Brain;
}

/**
 * How hard the bosses are. `life` and `blow` turn the whole fight up or down, on the first maps and on the last.
 * The other life and damage numbers are what each extra player adds.
 */
export const BOSS = {
  life: [6.8, 3.6],
  lifeEach: 1.3,
  /** Damage on the first maps and on the last. Life and armour catch up much later than the hero's own damage does. */
  blow: [1.9, 1],
  blowEach: 0.15,
  /** What gets through while a riddle is on, and what an unguarded boss takes once it is solved. */
  guard: 0.5,
  open: 1.6,
  /** A riddle left unsolved: this much of everyone's life, health back to the boss, and more damage for the rest of the fight. */
  toll: 0.6,
  heal: 0.06,
  fury: 0.2,
};
/** From the first number on the first maps to the second at level `full`. */
const byLevel = ([a, b]: number[], lvl: number, full: number) => a + (b - a) * clamp((lvl - 6) / (full - 6), 0, 1);
/** Strength of what ordinary enemies throw. It flies everywhere and comes from many at once, so each must hurt less than a blow. */
export const THROWN = 0.45;
const GRAV = 14,
  GATES = [0.75, 0.5, 0.25];
/** The colour of the blows that hunt everyone. */
const HOUND: Record<string, HazCol> = {
  king: 'goo',
  mother: 'poison',
  bell: 'soul',
  smith: 'fire',
  eye: 'void',
  jotun: 'ice',
  kraken: 'sea',
  orm: 'sand',
  drage: 'storm',
  hulkonge: 'gold',
};
let nextId = 1;
export const ANIMS = [
  '',
  'squash',
  'atk',
  'cast',
  'stun',
  'up',
  'down',
  'toll',
  'charge',
  'shut',
  'roar',
  'dive',
  'slam',
  'sweep',
  'fly',
  'sleep',
  'spin',
  'thrust',
];

/**
 * How hard the world hits back. The first map lets people learn, and from the second one on a hero who does not dodge,
 * or has not used what the last trip gave, is likely to fall.
 */
const steep = (lvl: number, first: number, full: number) => {
  // The middle maps meet a hero who has just found powers and high ranks. After them the levels alone are steep enough.
  const late = lvl < 13 ? 1 : lvl < 16 ? 0.84 : lvl < 24 ? 1.1 : lvl < 28 ? 0.78 : 0.88;
  return (first + (full - first) * Math.min(1, (lvl - 1) / 3)) * late;
};

/** What the level and the number of players do to every blow. */
export const bite = (lvl: number, n: number) =>
  // Steepest at first: gear comes quickly on the early maps, and armour takes the edge off everything.
  Math.max(1.4 + 0.4 * Math.pow(lvl - 1, 0.65), 1.15 + (lvl - 1) * 0.15) * steep(lvl, 1.5, 3.3) * (1 + BOSS.blowEach * (n - 1));

/** How much an affix makes a monster grow. */
const BIG = 1.32;
export class Enemy {
  id = nextId++;
  body: Body;
  def: EnemyDef;
  hp: number;
  max: number;
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  want = new THREE.Vector2();
  r: number;
  scale: number;
  face = 0;
  y = 0;
  vy = 0;
  air = false;
  dead = false;
  host = true;
  an = '';
  at = 9;
  wd = 0.01;
  ac = 0;
  private brain: Brain | null = null;
  private sleep = 0;
  dt = 0;
  private walk = rnd(1);
  private mv = 0;
  private seed = rnd(9);
  private last = new THREE.Vector3();
  private time = rnd(9);
  private airK = 0;
  // status: seconds left, plus who caused it for team combos
  burn = 0;
  burnDps = 0;
  chill = 0;
  frozen = 0;
  shock = 0;
  sunder = 0;
  stun = 0;
  slow = 0;
  vuln = 0;
  shield = 0;
  solid = 0;
  by: Record<string, number> = {};
  comboCd = 0;
  // balance and flight, see combat/impact.ts
  poise = 0;
  poiseT = 0;
  broken = 0;
  bleed = 0;
  bleedDps = 0;
  tossed = false;
  flung = 0;
  flungD = 0;
  flungP = 0;
  bump = 0;
  /** Trembling while the blow is frozen in time. */
  jolt = 0;
  /** How hard this player's last blow was, 0..1, and when it landed. */
  blow = 0;
  blowAt = -9;
  hidden = false;
  ghost = 0;
  attacking = 0;
  cd = rnd(0.2, 1.1);
  taunt = -1;
  tauntT = 0;
  ailT = 0;
  /** Extra numbers a boss shares with every screen, such as the angle of a beam. */
  x: number[] = [];
  phase = 0;
  /** Riddles the players left unsolved. */
  fury = 0;
  /** Seconds until the ground is struck under everyone. */
  private hound = 6;
  born = 0;
  hold = 0;
  nodrop = false;
  private threat: Record<number, number> = {};
  private track = new Track();

  constructor(
    public kind: string,
    x: number,
    z: number,
    public lvl: number,
    readonly n: number,
    scale = 1,
    public affix: Affix = '',
  ) {
    const d = (this.def = ENEMIES[kind]),
      el = affix ? BIG : 1;
    this.scale = scale * el;
    this.r = d.r * this.scale;
    this.max = this.hp =
      d.hp *
      Math.pow(1.135, lvl - 1) *
      steep(lvl, 1.2, 2.1) *
      (d.boss ? byLevel(BOSS.life, lvl, 30) * (1 + BOSS.lifeEach * (n - 1)) : 1.2 * (1 + 0.45 * (n - 1)) * scale * scale) *
      (affix ? (AFFIX[affix].hp ?? 3.4) : 1);
    this.pos.set(x, heightAt(x, z), z);
    this.last.copy(this.pos);
    this.body = d.jelly ? new Jelly(kind, ...d.jelly) : new Jointed(MODELS[kind] ?? BOSSES[kind], d.boss);
    this.body.mesh.position.copy(this.pos);
    if (affix) this.body.mark(new THREE.Color(AFFIX[affix].col), this.scale > 1.7 || !!AFFIX[affix].rare, d.h);
  }
  /** What it is called over its head and in messages. Rare ones have a name of their own. */
  get title() {
    const a = this.affix && AFFIX[this.affix];
    return !a ? this.def.name : a.rare ? `${NAMES[this.id % NAMES.length]}, ${a.name}` : a.name;
  }
  /** The size it was asked for, before an affix made it bigger. */
  get size() {
    return this.scale / (this.affix ? BIG : 1);
  }
  get dmg() {
    return (
      this.def.dmg *
      bite(this.lvl, this.n) *
      (this.affix ? 1.3 : 1) *
      (this.def.boss ? byLevel(BOSS.blow, this.lvl, 22) * (this.lvl < 6 ? 0.75 : 1) * (1 + BOSS.fury * this.fury) : 1)
    );
  }
  get fast() {
    return this.affix === 'rask' ? 1.5 : 1;
  }
  get top() {
    return this.pos.y + this.def.h * this.scale;
  }
  /** Off the board: burrowed, falling in, or not yet arrived. */
  get away() {
    return this.hidden || this.dead;
  }
  get combat() {
    return (this.frozen > 0 && !this.def.boss) || this.stun > 0;
  }
  /** A boss cannot be burned past a riddle. While one is on, the next one is the limit, and past the last he can fall. */
  get floor() {
    return this.def.boss ? (GATES[this.phase + (this.shield > 0 ? 1 : 0)] ?? 0) * this.max : 0;
  }
  get due() {
    return !!this.def.boss && this.phase < 3 && this.hp <= GATES[this.phase] * this.max + 0.5;
  }

  aggroBy(p: number, d: number) {
    this.threat[p] = (this.threat[p] ?? 0) + d;
  }

  // ---- verbs used by brains
  act(an: string, wind = 0.01) {
    this.an = an;
    this.at = 0;
    this.wd = wind;
    this.ac = (this.ac + 1) % 200;
  }
  go(a: number, sp = 1) {
    const s = this.def.speed * sp * this.fast;
    this.want.set(Math.sin(a) * s, Math.cos(a) * s);
  }
  halt() {
    this.want.set(0, 0);
  }
  look(x: number, z: number, k = 9) {
    this.face += angDiff(Math.atan2(x - this.pos.x, z - this.pos.z), this.face) * damp(k, this.dt);
  }
  leap(x: number, z: number, T: number) {
    this.vel.set((x - this.pos.x) / T, 0, (z - this.pos.z) / T);
    this.vy = (GRAV * T) / 2;
    this.air = true;
    this.y = Math.max(this.y, 0.02);
  }
  dist(p: { x: number; z: number }) {
    return Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
  }
  ang(p: { x: number; z: number }) {
    return Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
  }
  target(w: Arena): HeroRef | null {
    if (this.tauntT > 0) {
      const t = w.heroes.find((h) => h.id === this.taunt);
      if (t) return t;
    }
    let b: HeroRef | null = null,
      s = 1e9;
    for (const h of w.heroes) {
      const d = this.dist(h.pos) - h.aggro - Math.min(3, ((this.threat[h.id] ?? 0) / this.max) * 5);
      if (d < s) {
        s = d;
        b = h;
      }
    }
    return b;
  }

  /** What a stagger adds to every hit. */
  get open() {
    return this.vuln > 0 ? (this.def.boss ? BOSS.open : 2) : 1;
  }
  /** How much of a hit gets through. Colour tells the player why. */
  resist(el: string, dx: number, dz: number): [number, string] {
    if (this.shield > 0) return [BOSS.guard, 'GUARDED'];
    let k = this.open;
    if (this.kind === 'ghost' && el === 'phys' && this.solid <= 0 && !this.combat) return [0.25 * k, 'MIST'];
    if (this.kind === 'golem' && !this.combat && this.an !== 'stun' && dx * Math.sin(this.face) + dz * Math.cos(this.face) < -0.35)
      return [0.35 * k, 'ARMOR'];
    const front = dx * Math.sin(this.face) + dz * Math.cos(this.face) < -0.35;
    if (this.kind === 'krabbe' && !this.combat && this.an !== 'stun' && front) return [0.35 * k, 'SHELL'];
    if (this.kind === 'vindridder' && !this.combat && this.attacking <= 0 && front) return [0.25 * k, 'SHIELD'];
    if (this.kind === 'gargoyle' && this.an === 'sleep' && !this.combat) return [0.2 * k, 'STONE'];
    if (this.kind === 'smith' && this.vuln <= 0) k *= 0.8;
    return [k, ''];
  }

  /** `at` is the moment to show on the host's clock. Only guests use it. */
  update(dt: number, w: Arena, at: number) {
    this.dt = dt;
    this.born += dt;
    this.time += dt;
    if (this.broken > 0) this.broken -= dt;
    if (this.host) this.simulate(dt, w);
    else this.follow(dt, at);
    // ---- shared presentation
    this.at += this.combat ? 0 : dt;
    const p = this.pos,
      dx = p.x - this.last.x,
      dz = p.z - this.last.z,
      sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
    this.last.copy(p);
    this.mv += (clamp(sp / Math.max(1, this.def.speed), 0, 1.2) - this.mv) * damp(10, dt);
    this.walk += Math.min(sp, 9) * dt * (0.62 / Math.max(0.35, this.def.h * this.scale * 0.55));
    this.airK += ((this.y > 0.05 ? 1 : 0) - this.airK) * damp(18, dt);
    // Draw back, hold, then swing so that the blow lands exactly when the damage does
    const sw = Math.min(0.085, this.wd * 0.25),
      go = this.wd - sw,
      k = clamp((this.at - go) / sw, 0, 1),
      blow = this.wd > 0.06,
      wind = !blow ? 0 : this.at < go ? 1 - (1 - this.at / go) ** 2.6 : 1 - k * k,
      hit = !blow || this.at < go ? 0 : k < 1 ? k * k : Math.exp(-Math.max(0, this.at - this.wd - 0.07) * 6),
      m: Motion = {
        t: this.combat ? this.seed : this.time,
        walk: this.walk,
        mv: this.combat ? 0 : Math.min(1, this.mv),
        wind,
        hit,
        an: this.stun > 0 && this.def.boss ? 'stun' : this.an,
        at: this.at,
        wd: this.wd,
        seed: this.seed,
        air: this.airK,
        x: this.x,
      };
    const M = this.body.mesh;
    M.position.copy(p);
    M.rotation.y = this.face;
    const f = this.body.fx,
      near = damp(9, dt);
    f.x += ((this.burn > 0 ? 1 : 0) - f.x) * near;
    f.y += ((this.frozen > 0 ? 1 : Math.min(0.55, this.chill * 0.55)) - f.y) * near;
    f.z += ((this.shock > 0 ? 0.7 : 0) - f.z) * near;
    f.w += (this.ghost - f.w) * damp(7, dt);
    this.body.shield(this.shield > 0 ? 1 : 0);
    this.body.update(dt, m, this.vy, this.def.jelly ? this.r : this.scale, this.attacking > 0 || this.kind === 'king' ? 1 : 0);
    M.visible = !(this.hidden && this.ghost > 0.98);
  }

  /** A boss never lets anyone stand still: the ground is struck under each hero, whoever he is after. */
  private hunt(dt: number, w: Arena) {
    if ((this.hound -= dt) > 0) return;
    this.hound = Math.max(2.8, 7 - this.phase * 1.1 - this.fury * 0.6 - (this.n > 1 ? 1 : 0)) * rnd(0.9, 1.1);
    for (const h of w.heroes)
      w.cast({
        k: 'circle',
        src: this.id,
        x: h.pos.x + h.vel.x * 0.3,
        z: h.pos.z + h.vel.z * 0.3,
        r: 1.7,
        d: 1,
        dmg: this.dmg * 0.6,
        c: HOUND[this.kind] ?? 'void',
      });
  }
  private simulate(dt: number, w: Arena) {
    // A boss rests less between his blows for each phase, each riddle left unsolved and each player.
    const k =
        (this.slow > 0 ? 0.42 : 1) *
        (this.def.boss && this.shield <= 0 ? Math.min(1.5, 1.1 + this.phase * 0.06 + this.fury * 0.08 + (this.n - 1) * 0.07) : 1),
      d = dt * k;
    if (this.def.boss && this.hold <= 0 && this.shield <= 0 && !this.combat) this.hunt(dt, w);
    for (const s of ['burn', 'frozen', 'shock', 'sunder', 'stun', 'slow', 'vuln', 'solid', 'comboCd', 'attacking', 'tauntT'] as const)
      if (this[s] > 0) this[s] -= dt;
    if (this.chill > 0 && this.frozen <= 0) this.chill = Math.max(0, this.chill - dt * 0.12);
    this.cd -= d * 1.3;
    if (this.hold > 0) {
      this.hold -= dt;
      this.shield = this.hold;
      const h = w.heroes[0];
      if (h) this.look(h.pos.x, h.pos.z, 3);
    } else if (this.combat) this.want.set(0, 0);
    else {
      this.dt = d;
      if (this.sleep > 0) this.sleep -= d;
      else {
        this.brain ??= (this.affix === 'tyv' ? thief : this.def.brain)(this, w);
        const r = this.brain.next();
        if (r.done) this.brain = null;
        else if (r.value) this.sleep = r.value;
      }
      this.dt = dt;
    }
    const p = this.pos;
    if (this.air) {
      this.vy -= GRAV * d;
      this.y += this.vy * d;
      p.x += this.vel.x * d;
      p.z += this.vel.z * d;
      if (this.y <= 0) {
        this.y = 0;
        this.air = false;
        this.vel.multiplyScalar(0.12);
        this.land(w);
      }
    } else {
      // A flung enemy slides instead of stopping dead.
      const f = Math.exp((this.flung > 0 ? -2.6 : -7) * dt);
      p.x += (this.vel.x + this.want.x * k) * dt;
      p.z += (this.vel.z + this.want.y * k) * dt;
      this.vel.x *= f;
      this.vel.z *= f;
    }
    if (!this.def.boss || this.kind === 'king')
      for (const o of w.enemies) {
        if (o === this || o.hidden) continue;
        const ax = p.x - o.pos.x,
          az = p.z - o.pos.z,
          m = Math.hypot(ax, az) || 0.01,
          q = (this.r + o.r) * 0.86 - m;
        if (q > 0) {
          const s = (q / m) * Math.min(1, 9 * dt) * (o.r / (this.r + o.r));
          p.x += ax * s;
          p.z += az * s;
        }
      }
    const wx = p.x,
      wz = p.z;
    if (this.born > 1.2) {
      if (!this.def.fly && !this.def.boss && this.kind !== 'ghost' && this.kind !== 'maw' && this.kind !== 'arm')
        w.map.collide(p, this.r * 0.8, this.r);
      else if (!this.def.boss) w.map.keep(p, this.r * 0.5);
      else {
        const L = Math.hypot(p.x, p.z),
          R = w.map.R - this.r * 0.5;
        if (L > R) {
          p.x *= R / L;
          p.z *= R / L;
        }
      }
    }
    this.bump = Math.max(this.bump, Math.hypot(p.x - wx, p.z - wz));
    p.y = heightAt(p.x, p.z) + this.y;
  }
  private land(w: Arena) {
    const p = this.pos;
    if (this.def.gore === 'goo' && waterDepth(p.x, p.z) < 0.03) w.fx.splat.add(p.x, p.z, this.r * 0.5, new THREE.Color(this.def.goo));
  }

  /** Forget whatever it was about to do. */
  reset() {
    this.brain = null;
    this.sleep = 0;
    this.attacking = 0;
    this.want.set(0, 0);
    if (this.hidden) {
      this.hidden = false;
      this.ghost = 0;
    }
  }

  // ---- network
  pack(): number[] {
    const fl =
        (this.frozen > 0 ? 1 : 0) |
        (this.burn > 0 ? 2 : 0) |
        (this.shock > 0 ? 4 : 0) |
        (this.sunder > 0 ? 8 : 0) |
        (this.stun > 0 ? 16 : 0) |
        (this.shield > 0 ? 32 : 0) |
        (this.hidden ? 64 : 0) |
        (this.vuln > 0 ? 128 : 0) |
        (this.solid > 0 ? 256 : 0) |
        (this.attacking > 0 ? 512 : 0) |
        (this.slow > 0 ? 1024 : 0),
      q = (v: number) => Math.round(v * 50) / 50;
    return [
      this.id,
      q(this.pos.x),
      q(this.pos.z),
      q(this.y),
      Math.round(this.face * 50) / 50,
      Math.round((this.hp / this.max) * 1000) / 1000,
      ANIMS.indexOf(this.an),
      this.ac,
      Math.round(this.wd * 100) / 100,
      fl,
      Math.round(this.ghost * 10) / 10,
      Math.round(this.chill * 10) / 10,
      ...this.x.map((v) => Math.round(v * 100) / 100),
    ];
  }
  unpack(a: number[], at: number) {
    if (!this.track.push({ t: at, x: a[1], z: a[2], y: a[3], f: a[4] })) return;
    this.hp = a[5] * this.max;
    if (a[7] !== this.ac) {
      this.ac = a[7];
      this.an = ANIMS[a[6]];
      this.wd = a[8];
      this.at = 0;
    }
    const f = a[9],
      t = 0.5;
    this.frozen = f & 1 ? t : 0;
    this.burn = f & 2 ? t : 0;
    this.shock = f & 4 ? t : 0;
    this.sunder = f & 8 ? t : 0;
    this.stun = f & 16 ? t : 0;
    this.shield = f & 32 ? t : 0;
    this.hidden = !!(f & 64);
    this.vuln = f & 128 ? t : 0;
    this.solid = f & 256 ? t : 0;
    this.attacking = f & 512 ? t : 0;
    this.slow = f & 1024 ? t : 0;
    this.ghost = a[10];
    this.chill = a[11];
    this.x = a.slice(12);
  }
  private follow(dt: number, at: number) {
    const o = this.track.at(at, dt),
      y0 = this.y;
    if (!o) return;
    // Local knockback fades out as the host's truth arrives
    this.vel.multiplyScalar(Math.exp(-9 * dt));
    this.pos.x = o.x + this.vel.x * 0.06;
    this.pos.z = o.z + this.vel.z * 0.06;
    this.y = o.y;
    this.vy = (this.y - y0) / Math.max(dt, 1e-3);
    this.pos.y = heightAt(o.x, o.z) + this.y;
    this.face += angDiff(o.f, this.face) * damp(24, dt);
  }
  dispose() {
    this.body.dispose();
  }
}

// ------------------------------------------------------------------ shared behaviours
const fw = (w: Arena) => 1 - Math.min(0.24, w.tier * 0.07);
/** Walk until close enough, circling a little so a horde does not stand in one line. */
function* chase(e: Enemy, w: Arena, range: number, maxT = 9, sp = 1): Brain {
  let t = 0;
  const side = rnd(-0.55, 0.55);
  while (t < maxT) {
    const h = e.target(w);
    if (!h) {
      e.halt();
      yield 0.3;
      return;
    }
    const d = e.dist(h.pos);
    if (d < range + e.r) break;
    e.look(h.pos.x, h.pos.z);
    e.go(e.ang(h.pos) + side * Math.min(1, d / 5), sp);
    t += e.dt;
    yield;
  }
  e.halt();
}
/** Hold a distance band while waiting for the next shot. */
function* hover(e: Enemy, w: Arena, near: number, far: number, T: number): Brain {
  let t = 0;
  const s = Math.random() < 0.5 ? 1 : -1;
  while (t < T) {
    const h = e.target(w);
    if (!h) {
      e.halt();
      yield 0.3;
      return;
    }
    const d = e.dist(h.pos),
      a = e.ang(h.pos);
    e.look(h.pos.x, h.pos.z);
    if (d < near) e.go(a + Math.PI + s * 0.5, 0.95);
    else if (d > far) e.go(a, 1);
    else e.go(a + s * 1.57, 0.55);
    t += e.dt;
    yield;
  }
  e.halt();
}
function* aim(e: Enemy, w: Arena, T: number): Brain {
  let t = 0;
  while (t < T) {
    const h = e.target(w);
    if (h) e.look(h.pos.x, h.pos.z, 12);
    t += e.dt;
    yield;
  }
}
const air = function* (e: Enemy): Brain {
  while (e.air) yield;
};
/** Wait for a free attack slot, so a crowd still leaves room to breathe. */
function* turn(e: Enemy, w: Arena, T: number): Brain {
  while (e.cd > 0 || !w.token(e)) {
    yield* hover(e, w, 1.6 + e.r, 3.6 + e.r, 0.35);
  }
  e.attacking = T;
}

function slime(opt: { reach: number; shy?: boolean; spit?: boolean; run?: boolean }) {
  return function* (e: Enemy, w: Arena): Brain {
    const sp = e.def.speed * e.fast;
    yield rnd(0.05, 0.4) / sp;
    const h = e.target(w);
    if (!h) {
      yield 0.4;
      return;
    }
    yield* aim(e, w, 0.12);
    const d = e.dist(h.pos),
      a = e.ang(h.pos);
    if (opt.spit && e.cd <= 0 && d < 8.5 && w.token(e)) {
      e.attacking = 0.7;
      e.act('squash', 0.5);
      yield* aim(e, w, 0.5);
      const T = clamp(d / 7, 0.55, 1.1);
      w.cast({
        k: 'mortar',
        src: e.id,
        x: e.pos.x,
        y: e.pos.y + e.r,
        z: e.pos.z,
        tx: h.pos.x + h.vel.x * T * 0.5,
        tz: h.pos.z + h.vel.z * T * 0.5,
        T,
        r: 1.15,
        dmg: e.dmg,
        c: 'soul',
      });
      w.sound('spit');
      e.cd = rnd(2.2, 3.4);
      yield 0.7;
      return;
    }
    if (!opt.run && e.cd <= 0 && d < opt.reach + e.r && w.token(e)) {
      e.attacking = 1;
      e.act('squash', 0.42 * fw(w));
      yield* aim(e, w, 0.42 * fw(w));
      const L = Math.min(d + 0.6, 3.6),
        x = e.pos.x + Math.sin(a) * L,
        z = e.pos.z + Math.cos(a) * L;
      w.cast({ k: 'circle', src: e.id, x, z, r: 0.75 + e.r * 0.8, d: 0.46, dmg: e.dmg, c: 'goo', hush: true });
      e.leap(x, z, 0.46);
      w.sound('hop', 0.3, 1.2 / (e.r + 0.5));
      yield* air(e);
      w.sound('land', 0.18 + e.r * 0.2, 1 / (e.r + 0.5));
      e.cd = rnd(1.4, 2.7) / e.fast;
      yield 0.25;
      return;
    }
    e.act('squash', 0.15 / sp);
    yield 0.15 / sp;
    let b = a + rnd(-0.45, 0.45),
      L = Math.min(1.35 * (0.8 + sp * 0.3), Math.max(0.5, d - 0.7 - e.r));
    if (opt.run) {
      b = a + Math.PI + rnd(-0.7, 0.7);
      L = 1.8;
    }
    if (opt.shy && d < 4) {
      b = a + 2.4;
      L = 1.6;
    }
    e.leap(e.pos.x + Math.sin(b) * L, e.pos.z + Math.cos(b) * L, 0.38 / Math.sqrt(sp));
    w.sound('hop', 0.12, 1.2 / (e.r + 0.5));
    yield* air(e);
  };
}
/** Leaps away from everyone, and now and then stops to laugh. That is the time to catch it. */
function* thief(e: Enemy, w: Arena): Brain {
  // It lets itself be seen first
  if (e.born < 1.5) {
    e.act('squash', 0.9);
    yield 1.4;
  }
  for (let i = 0; i < 3; i++) {
    let best = -1e9,
      to = { x: e.pos.x, z: e.pos.z };
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 6.283 + rnd(0.3),
        p = new THREE.Vector3(e.pos.x + Math.sin(a) * 3.4, 0, e.pos.z + Math.cos(a) * 3.4),
        x = p.x,
        z = p.z;
      w.map.collide(p, e.r, e.r + 0.3);
      w.map.bar(e.pos, p);
      // As far from the heroes as it can get, and not into a wall
      const s = Math.min(9, ...w.heroes.map((h) => h.pos.distanceTo(p))) - Math.hypot(p.x - x, p.z - z) * 1.6 + rnd(1.2);
      if (s > best) [best, to] = [s, p];
    }
    e.act('squash', 0.12);
    yield 0.14;
    e.face = e.ang(to);
    e.leap(to.x, to.z, 0.5);
    w.sound('hop', 0.25, 1.5);
    yield* air(e);
    yield 0.1;
  }
  e.act('squash', 0.9);
  w.sound('goblin', 0.8, 1);
  yield 1;
}
/** Crawls towards the Slime King to be eaten. */
function* coreBrain(e: Enemy, w: Arena): Brain {
  const k = w.enemies.find((o) => o.kind === 'king');
  if (!k) {
    yield 1;
    return;
  }
  e.act('squash', 0.28);
  yield 0.34;
  const a = e.ang(k.pos),
    L = Math.min(1.05, e.dist(k.pos));
  e.face = a;
  e.leap(e.pos.x + Math.sin(a) * L, e.pos.z + Math.cos(a) * L, 0.42);
  w.sound('hop', 0.2, 1.6);
  yield* air(e);
}

const lob = (
  e: Enemy,
  w: Arena,
  x: number,
  z: number,
  T: number,
  r: number,
  o: Partial<Haz> & { pool?: 'poison' | 'lava'; pd?: number } = {},
  m = 1,
) => w.cast({ k: 'mortar', src: e.id, x: e.pos.x, y: e.top - 0.2, z: e.pos.z, tx: x, tz: z, T, r, dmg: e.dmg * m, ...o } as Haz);

const D = (
  name: string,
  hp: number,
  dmg: number,
  speed: number,
  xp: number,
  loot: number,
  r: number,
  h: number,
  goo: string,
  gore: Gore,
  brain: EnemyDef['brain'],
  o: Partial<EnemyDef> = {},
): EnemyDef => ({ name, hp, dmg, speed, xp, loot, r, h, goo, gore, brain, ...o });
export const ENEMIES: Record<string, EnemyDef> = {
  green: D('Forest Slime', 26, 8, 1, 6, 1, 0.52, 1.0, '#6fe02c', 'goo', slime({ reach: 2.5 }), {
    jelly: ['#6fe02c', '#10a832', '#06b04a'],
  }),
  pink: D('Berry Slime', 14, 6, 1.45, 5, 0.8, 0.38, 0.8, '#ff4fa0', 'goo', slime({ reach: 2.6 }), {
    jelly: ['#ff4fa0', '#8c1468', '#5a0b52'],
  }),
  blue: D('Mist Slime', 30, 9, 0.8, 9, 1.3, 0.56, 1.1, '#38b4ff', 'goo', slime({ reach: 2.2, spit: true, shy: true }), {
    jelly: ['#38b4ff', '#1240a8', '#e9fbff'],
  }),
  gold: D('Gold Slime', 40, 5, 1.6, 25, 9, 0.46, 0.9, '#ffc93a', 'goo', slime({ reach: 0, run: true }), {
    jelly: ['#ffc93a', '#b8680c', '#fff3b0'],
  }),
  core: D('Core Slime', 52, 0, 1, 4, 0.4, 0.44, 0.9, '#ffb84a', 'goo', coreBrain, { jelly: ['#ffb84a', '#c84a14', '#fff6c0'] }),
  sporeling: D('Sporeling', 26, 9, 2.7, 7, 1, 0.34, 0.95, '#b05ad8', 'spore', function* (e, w) {
    yield* chase(e, w, 1.4);
    yield* turn(e, w, 0.9);
    const h = e.target(w);
    if (!h || e.dist(h.pos) > 3) return;
    const T = 0.48 * fw(w);
    e.act('atk', T);
    yield* aim(e, w, T * 0.6);
    w.cast({
      k: 'cone',
      src: e.id,
      x: e.pos.x,
      z: e.pos.z,
      a: e.face,
      arc: 0.7,
      r: 1.75 * e.scale,
      d: T * 0.4,
      dmg: e.dmg,
      c: 'poison',
      hush: true,
    });
    yield T * 0.4;
    e.vel.set(Math.sin(e.face) * 5, 0, Math.cos(e.face) * 5);
    e.cd = rnd(1.1, 2.0) / e.fast;
    yield 0.4;
  }),
  frog: D('Bog Frog', 44, 11, 1.8, 11, 1.4, 0.5, 0.85, '#8fc84a', 'goo', function* (e, w) {
    const h = e.target(w);
    if (!h) {
      yield 0.4;
      return;
    }
    const d = e.dist(h.pos),
      a = e.ang(h.pos);
    if (e.cd <= 0 && d < 5.6 && w.token(e)) {
      const T = 0.62 * fw(w);
      e.attacking = T + 0.3;
      e.act('atk', T);
      yield* aim(e, w, T * 0.45);
      w.cast({
        k: 'strip',
        src: e.id,
        x: e.pos.x,
        z: e.pos.z,
        a: e.face,
        len: 5.4,
        w: 0.34,
        d: T * 0.55,
        dmg: e.dmg,
        c: 'goo',
        pull: true,
        laser: 0.16,
      });
      yield T * 0.55 + 0.5;
      e.cd = rnd(2.4, 3.6) / e.fast;
      return;
    }
    yield rnd(0.2, 0.6) / e.fast;
    yield* aim(e, w, 0.1);
    const b = d < 2.6 ? a + Math.PI + rnd(-0.6, 0.6) : a + rnd(-0.5, 0.5),
      L = Math.min(2.8, Math.max(1, Math.abs(d - 3.6)));
    e.leap(e.pos.x + Math.sin(b) * L, e.pos.z + Math.cos(b) * L, 0.55);
    w.sound('hop', 0.2, 0.7);
    yield* air(e);
  }),
  caster: D('Shroom Lobber', 38, 12, 0.7, 12, 1.5, 0.55, 1.7, '#8a6ae0', 'spore', function* (e, w) {
    yield* hover(e, w, 4, 7.5, rnd(0.8, 1.6));
    if (!w.token(e)) return;
    const h = e.target(w);
    if (!h) return;
    e.attacking = 1.2;
    e.act('cast', 0.7);
    yield* aim(e, w, 0.7);
    for (let i = 0; i < 3; i++) {
      const T = 1.0 + i * 0.16;
      lob(e, w, h.pos.x + h.vel.x * T * 0.55 * i + rnd(-0.6, 0.6) * i, h.pos.z + h.vel.z * T * 0.55 * i + rnd(-0.6, 0.6) * i, T, 1.15, {
        c: 'poison',
        pool: 'poison',
        pd: 3.2,
      });
      w.sound('spit', 0.8, 0.7);
      yield 0.16;
    }
    yield rnd(1.4, 2.2) / e.fast;
  }),
  bones: D('Bone Warrior', 40, 13, 2.1, 10, 1.1, 0.38, 1.75, '#d8ceb2', 'bone', function* (e, w) {
    yield* chase(e, w, 1.5);
    yield* turn(e, w, 1.1);
    const h = e.target(w);
    if (!h || e.dist(h.pos) > 3.2) return;
    const n = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const T = (i ? 0.36 : 0.58) * fw(w);
      e.act('atk', T);
      w.cast({ k: 'cone', src: e.id, x: e.pos.x, z: e.pos.z, a: e.face, arc: 0.95, r: 2.15 * e.scale, d: T, dmg: e.dmg });
      yield T;
      e.vel.set(Math.sin(e.face) * 3, 0, Math.cos(e.face) * 3);
      yield 0.22;
      if (n > 1) yield* aim(e, w, 0.08);
    }
    e.cd = rnd(1.2, 2.2) / e.fast;
    yield 0.3;
  }),
  ghost: D(
    'Wraith',
    34,
    12,
    2.0,
    12,
    1.4,
    0.4,
    2.0,
    '#9ab4dc',
    'mist',
    function* (e, w) {
      e.ghost = 0.5;
      yield* chase(e, w, 2.6, 5);
      yield* turn(e, w, 1.4);
      const h = e.target(w);
      if (!h || e.dist(h.pos) > 4.5) return;
      e.ghost = 0;
      e.solid = 2.6;
      const T = 0.8 * fw(w);
      e.act('atk', T);
      w.sound('ghost', 0.5);
      yield* aim(e, w, T * 0.45);
      w.cast({
        k: 'cone',
        src: e.id,
        x: e.pos.x,
        z: e.pos.z,
        a: e.face,
        arc: 0.6,
        r: 3.6 * e.scale,
        d: T * 0.55,
        dmg: e.dmg,
        c: 'soul',
        slow: 1.6,
      });
      yield T * 0.55 + 1.1;
      e.cd = rnd(1.6, 2.6) / e.fast;
      e.ghost = 0.5;
      const a = e.ang(h.pos) + rnd(2, 4);
      for (let t = 0; t < 0.9; t += e.dt) {
        e.go(a, 1.2);
        yield;
      }
      e.halt();
    },
    { fly: true },
  ),
  hound: D('Grave Hound', 28, 12, 4.3, 9, 1, 0.42, 0.95, '#6a7ab0', 'bone', function* (e, w) {
    yield* hover(e, w, 3.2, 5.2, rnd(0.6, 1.4));
    if (e.cd > 0 || !w.token(e)) return;
    const h = e.target(w);
    if (!h) return;
    const T = 0.46 * fw(w);
    e.attacking = 1;
    e.act('atk', T);
    w.sound('growl', 0.5);
    yield* aim(e, w, T * 0.4);
    const L = Math.min(6.4, e.dist(h.pos) + 1.8),
      a = e.face;
    w.cast({ k: 'strip', src: e.id, x: e.pos.x, z: e.pos.z, a, len: L, w: 0.5, d: T * 0.6 + 0.22, dmg: e.dmg, hush: true });
    yield T * 0.6;
    e.leap(e.pos.x + Math.sin(a) * L, e.pos.z + Math.cos(a) * L, 0.36);
    yield* air(e);
    e.cd = rnd(1.5, 2.6) / e.fast;
    yield 0.35;
  }),
  imp: D('Ember Imp', 28, 12, 3.0, 10, 1.1, 0.32, 1.1, '#ff7a2a', 'magma', function* (e, w) {
    yield* hover(e, w, 3.4, 6.5, rnd(0.7, 1.5));
    if (!w.token(e)) return;
    const h = e.target(w);
    if (!h) return;
    e.attacking = 0.8;
    e.act('cast', 0.42);
    yield* aim(e, w, 0.42);
    const n = e.affix ? 5 : Math.random() < 0.3 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const a = e.face + (i - (n - 1) / 2) * 0.26;
      w.cast({
        k: 'shot',
        src: e.id,
        x: e.pos.x,
        y: e.pos.y + 0.9,
        z: e.pos.z,
        vx: Math.sin(a) * 7.2,
        vz: Math.cos(a) * 7.2,
        r: 0.2,
        life: 2,
        dmg: e.dmg * THROWN,
        c: 'fire',
      });
    }
    w.sound('fire', 0.4, 1.3);
    e.cd = rnd(1.4, 2.4) / e.fast;
    yield 0.35;
    if (e.dist(h.pos) < 2.6) {
      const b = e.ang(h.pos) + Math.PI + rnd(-0.6, 0.6);
      e.leap(e.pos.x + Math.sin(b) * 3, e.pos.z + Math.cos(b) * 3, 0.45);
      yield* air(e);
    }
  }),
  golem: D('Magma Golem', 130, 21, 1.15, 26, 3, 0.85, 2.3, '#ff6a1a', 'magma', function* (e, w) {
    yield* chase(e, w, 1.9);
    yield* turn(e, w, 1.6);
    const h = e.target(w);
    if (!h || e.dist(h.pos) > 4.5) return;
    const T = 1.0 * fw(w);
    e.act('atk', T);
    w.sound('growl', 0.6, 0.5);
    yield* aim(e, w, T * 0.4);
    const x = e.pos.x + Math.sin(e.face) * 1.6,
      z = e.pos.z + Math.cos(e.face) * 1.6;
    w.cast({ k: 'circle', src: e.id, x, z, r: 2.1 * e.scale, d: T * 0.6, dmg: e.dmg, c: 'fire', pool: 'lava', pd: 4, kb: 11 });
    yield T * 0.6 + 1.0;
    e.cd = rnd(1.4, 2.4) / e.fast;
  }),
  bat: D(
    'Ash Bat',
    22,
    11,
    3.8,
    9,
    1,
    0.34,
    1.7,
    '#ff8a3a',
    'magma',
    function* (e, w) {
      yield* hover(e, w, 2.6, 4.6, rnd(0.6, 1.5));
      if (e.cd > 0 || !w.token(e)) return;
      const h = e.target(w);
      if (!h) return;
      const T = 0.52 * fw(w);
      e.attacking = 0.9;
      e.act('dive', T);
      w.sound('screech', 0.35);
      yield* aim(e, w, T * 0.5);
      const L = e.dist(h.pos) + 2.2,
        a = e.face;
      w.cast({ k: 'strip', src: e.id, x: e.pos.x, z: e.pos.z, a, len: L, w: 0.42, d: T * 0.5 + 0.2, dmg: e.dmg, c: 'fire', hush: true });
      yield T * 0.5;
      e.vel.set(Math.sin(a) * L * 6.4, 0, Math.cos(a) * L * 6.4);
      yield 0.5;
      e.cd = rnd(1.3, 2.2) / e.fast;
    },
    { fly: true },
  ),
  stalker: D('Shadow Walker', 40, 16, 3.1, 13, 1.4, 0.38, 1.95, '#a04aff', 'void', function* (e, w) {
    yield* chase(e, w, 4.2, 5);
    if (e.cd > 0 || !w.token(e)) {
      yield* hover(e, w, 3, 5, 0.5);
      return;
    }
    const h = e.target(w);
    if (!h) return;
    e.ghost = 1;
    w.sound('vanish', 0.5);
    yield 0.45;
    e.hidden = true;
    const a = Math.atan2(h.vel.x, h.vel.z) + Math.PI * (Math.hypot(h.vel.x, h.vel.z) > 1 ? 0 : 1) + rnd(-0.5, 0.5);
    yield 0.35;
    e.pos.x = h.pos.x + Math.sin(a) * 1.7;
    e.pos.z = h.pos.z + Math.cos(a) * 1.7;
    e.face = e.ang(h.pos);
    e.hidden = false;
    e.ghost = 0;
    e.attacking = 1;
    const T = 0.55 * fw(w);
    e.act('atk', T);
    w.cast({ k: 'cone', src: e.id, x: e.pos.x, z: e.pos.z, a: e.face, arc: 1.1, r: 2.5 * e.scale, d: T, dmg: e.dmg, c: 'void' });
    yield T + 0.9;
    e.cd = rnd(1.6, 2.8) / e.fast;
  }),
  watcher: D(
    'Watching Eye',
    36,
    15,
    1.6,
    14,
    1.5,
    0.42,
    1.9,
    '#ff4a8a',
    'void',
    function* (e, w) {
      yield* hover(e, w, 4, 7, rnd(0.8, 1.6));
      if (e.cd > 0 || !w.token(e)) return;
      const T = 1.05 * fw(w);
      e.attacking = T + 0.6;
      e.act('cast', T);
      w.sound('charge', 0.4);
      yield* aim(e, w, T * 0.4);
      w.cast({
        k: 'strip',
        src: e.id,
        x: e.pos.x,
        z: e.pos.z,
        a: e.face,
        len: 10,
        w: 0.36,
        d: T * 0.6,
        dmg: e.dmg,
        c: 'void',
        laser: 0.55,
      });
      yield T * 0.6 + 0.8;
      e.cd = rnd(1.8, 3) / e.fast;
    },
    { fly: true },
  ),
  maw: D('The Maw', 74, 19, 2.8, 18, 2, 0.6, 1.5, '#c03a6a', 'void', function* (e, w) {
    e.act('down');
    e.hidden = true;
    e.ghost = 1;
    const T0 = rnd(1, 2);
    for (let t = 0; t < T0; t += e.dt) {
      const h = e.target(w);
      if (!h) {
        yield 0.3;
        return;
      }
      if (e.dist(h.pos) > 0.4) e.go(e.ang(h.pos), 1);
      else e.halt();
      yield;
    }
    e.halt();
    while (!w.token(e)) yield 0.3;
    const T = 0.75 * fw(w);
    e.attacking = 1;
    w.cast({ k: 'circle', src: e.id, x: e.pos.x, z: e.pos.z, r: 1.7 * e.scale, d: T, dmg: e.dmg, c: 'void', kb: 9 });
    w.sound('rumble', 0.6);
    yield T;
    e.hidden = false;
    e.ghost = 0;
    e.act('up');
    yield 1.1;
    for (let i = 0; i < 2; i++) {
      const h = e.target(w);
      if (!h || e.dist(h.pos) > 3.2) {
        yield 0.5;
        continue;
      }
      e.act('atk', 0.6);
      yield* aim(e, w, 0.2);
      w.cast({
        k: 'cone',
        src: e.id,
        x: e.pos.x,
        z: e.pos.z,
        a: e.ang(h.pos),
        arc: 0.6,
        r: 2.6 * e.scale,
        d: 0.4,
        dmg: e.dmg * 0.8,
        c: 'void',
      });
      yield 0.9;
    }
  }),
};
export { chase, hover, aim, air, lob, fw, turn, D };
export const gy = (x: number, z: number) => Math.max(heightAt(x, z), WATER_Y);
