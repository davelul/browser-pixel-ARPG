import * as THREE from 'three';
import type { Haz } from '../combat/hazards';
import { crashes, struck } from '../combat/impact';
import { pick, rnd } from '../engine/util';
import { BOSS, ENEMIES, type Affix, type Arena, type Enemy, type HeroRef, type SpawnOpts } from '../entities/enemy';
import { isNest, NEST, rooted } from '../entities/nests';
import type { Prop, PropKind } from '../world/props';
import { HOLD_R, type Zone } from '../world/zones';
import type { SynId } from './data';
import type { Ev, HitEv } from './events';
import { Feats } from './feats';
import type { Game } from './game';

export type Phase = 'off' | 'intro' | 'roam' | 'fight' | 'breath' | 'rest' | 'boss' | 'won' | 'lost';
/** Nests and lanterns draw monsters without end. After this many (more in a team) the rest carry nothing, so waiting there never pays. */
const STILL = new THREE.Vector3();
const RICH = { nests: 45, hold: 90 };
/** How many times a team may rise again on one trip. */
export const RISES = 2;
/** Bigger than any ordinary monster, so everyone can see who leads. */
const CHAMP = 1.75;
const AFFIXES: Affix[] = ['rask', 'splitt', 'vern'],
  BOSS_AT: Record<string, [number, number]> = {
    king: [-3, -3],
    mother: [-4.6, -4.6],
    bell: [-3, -3],
    smith: [-3.4, -3.4],
    eye: [-5.6, -5.6],
    jotun: [-4, -4],
    kraken: [0, 0],
    orm: [-4, -4],
    drage: [-5, -5],
    hulkonge: [-3, -3],
  };

/** The referee. Runs on one machine only: monsters, waves, status effects and team combos. */
export class Host implements Arena {
  /** The monster acting right now, so its sounds come from where it stands. */
  source?: Enemy;
  phase: Phase = 'off';
  wave = 0;
  t = 0;
  tier = 0;
  heroes: HeroRef[] = [];
  seed = 0;
  cursed = false;
  clean = true;
  private ids = 0;
  private queue: { k: string; at: number; a: Affix; s: number }[] = [];
  private chests = 0;
  private burnT = 0;
  bleedT = 0;
  /** The place the heroes are winning back, or heading for. */
  zi = 0;
  /** Times the team has risen again on this trip. */
  falls = 0;
  /** How far the lantern has caught, 0 to 1. */
  prog = 0;
  private sent = 0;
  private beacons: number[] = [];
  private sprung = new Set<number>();
  readonly feats: Feats;
  private sides: { s: number; ids: number[] }[] = [];
  private nestT = 0;
  /** Monsters that came without being part of a counted wave, in this place. */
  private extra = 0;
  private strayT = 0;
  private stray = new Map<number, number>();
  constructor(private g: Game) {
    this.feats = new Feats(g, this);
  }
  get n() {
    return Math.max(1, this.g.heroes.size);
  }
  get enemies() {
    return this.g.enemies;
  }
  get map() {
    return this.g.map;
  }
  get fx() {
    return this.g.fx;
  }
  get props() {
    return this.g.props;
  }
  get left() {
    return this.queue.length + this.g.enemies.length;
  }
  get nests() {
    return this.g.enemies.filter((e) => isNest(e.kind)).length;
  }
  get zones(): Zone[] {
    return this.map.def.journey?.zones ?? [];
  }
  get level() {
    return this.g.level;
  }

  emit(e: Ev) {
    this.g.emit(e);
  }
  // ---- what brains may do
  cast(h: Haz) {
    this.g.emit({ t: 'haz', h: JSON.parse(JSON.stringify(h)) as Haz });
  }
  cancel(src: number) {
    this.g.emit({ t: 'cancel', id: src });
  }
  spawn(k: string, x: number, z: number, o: SpawnOpts = {}): Enemy {
    const id = ++this.ids;
    this.g.emit({
      t: 'spawn',
      id,
      k,
      x,
      z,
      l: o.lvl ?? this.level + Math.floor(this.zi * 0.7),
      s: o.scale ?? rnd(0.88, 1.18),
      a: o.affix ?? '',
      n: this.n,
      fx: o.fx,
      fz: o.fz,
      nd: o.drop === false,
    });
    return this.g.enemies.find((e) => e.id === id)!;
  }
  sound(n: string, v = 1, p = 1) {
    const at = this.source?.pos;
    this.g.emit({ t: 'snd', n, v, k: p, x: at?.x, z: at?.z });
  }
  token(e: Enemy) {
    return (
      e.def.boss ||
      this.g.enemies.filter((o) => o.attacking > 0 && !o.def.boss).length < 4 + this.n + Math.min(3, this.tier + Math.floor(this.level / 9))
    );
  }
  addProp(k: string, x: number, z: number, s = 0) {
    const id = ++this.ids;
    this.g.emit({ t: 'prop', id, k: k as PropKind, x, z, s });
    return this.g.props.find((p) => p.id === id)!;
  }
  setProp(id: number, s: number) {
    this.g.emit({ t: 'pset', id, s });
  }
  dropProps(k?: string) {
    this.g.emit({ t: 'pdrop', k });
  }
  say(x: string, c = '#fff') {
    this.g.emit({ t: 'say', x, c });
  }
  trial(x: string, d: number, n: number) {
    this.g.emit({ t: 'trial', x, d, n });
  }
  stagger(e: Enemy, d: number) {
    this.cancel(e.id);
    e.stun = e.vuln = d;
    e.shield = 0;
    e.act('stun');
    this.g.emit({ t: 'stag', id: e.id, d });
  }

  // ---- hits
  hit(v: HitEv) {
    const e = this.g.enemies.find((o) => o.id === v.id);
    if (!e || e.away || e.hold > 0) return;
    const [k] = e.resist(v.el, v.x, v.z),
      boss = !!e.def.boss,
      tough = boss ? 0 : e.affix ? 0.5 : 1,
      st = v.st;
    let d = v.d * k;
    e.aggroBy(v.p, d);
    if (e.comboCd <= 0) this.combo(e, v, d);
    if (st) {
      if (st.burn) {
        e.burn = Math.max(e.burn, st.burn);
        e.burnDps = Math.max(e.burnDps, st.dps ?? 3);
        e.by.burn = v.p;
      }
      if (st.shock) {
        e.shock = Math.max(e.shock, st.shock);
        e.by.shock = v.p;
      }
      if (st.sunder) {
        e.sunder = Math.max(e.sunder, st.sunder);
        e.by.sunder = v.p;
      }
      if (st.slow) e.slow = Math.max(e.slow, st.slow * (boss ? 0.5 : 1));
      if (st.chill && e.frozen <= 0) {
        e.chill += st.chill * (boss ? 0.45 : e.affix ? 0.6 : 1);
        e.by.ice = v.p;
        if (e.chill >= 1) {
          e.chill = 0;
          e.frozen = (boss ? 1.2 : 1.9) + (st.frost ?? 0);
          if (!boss) this.interrupt(e);
          this.sound('ice', 0.5, 1.5);
        }
      }
      if (st.stun && tough && !(e.kind === 'golem' && k < 1)) {
        e.stun = Math.max(e.stun, st.stun * tough);
        if (st.stun > 0.3) this.interrupt(e);
      }
      if (st.pull && !boss && !rooted(e.kind)) {
        const h = this.g.heroes.get(v.p);
        if (h) {
          const dx = h.pos.x - e.pos.x,
            dz = h.pos.z - e.pos.z,
            L = Math.hypot(dx, dz);
          if (L > 1.4) {
            const f = Math.min(st.pull, L * 2.2) / (0.5 + e.r);
            e.vel.x += (dx / L) * f;
            e.vel.z += (dz / L) * f;
          }
        }
      }
    }
    if (!boss && v.kb && !rooted(e.kind)) {
      const f = (v.kb * 0.8) / (0.4 + e.r) / (e.air ? 3 : 1);
      e.vel.x += v.x * f;
      e.vel.z += v.z * f;
    }
    struck(this, e, v, d);
    this.wound(e, d, v.p, v);
  }
  interrupt(e: Enemy) {
    if (e.attacking > 0 || e.wd > 0.3) {
      this.cancel(e.id);
      e.reset();
      e.cd = Math.max(e.cd, 0.7);
      e.an = '';
    }
  }
  wound(e: Enemy, d: number, p: number, v?: { x: number; z: number; kb: number; cut: 'h' | 'd' | 'v' }) {
    if (e.dead) return;
    // The true reflection is the king himself
    const king = e.kind === 'ekte' && d < 1e8 && this.g.bossE;
    if (king) this.wound(king, d * BOSS.guard, p, v);
    if (e.dead) return;
    e.hp = Math.max(e.floor, e.hp - d);
    this.feats.hurt(e);
    if (e.hp > 0) return;
    const L = v ? Math.hypot(v.x, v.z) : 0;
    let x = v && L > 0.1 ? v.x : rnd(-1, 1),
      z = v && L > 0.1 ? v.z : rnd(-1, 1);
    const q = Math.hypot(x, z) || 1;
    x /= q;
    z /= q;
    this.g.emit({
      t: 'dead',
      id: e.id,
      p,
      x: Math.round(x * 100) / 100,
      z: Math.round(z * 100) / 100,
      f: 3 + (v?.kb ?? 3) * 0.35,
      cut: v?.cut ?? 'd',
      b: e.burn > 0 ? (e.by.burn ?? 0) : 0,
      eat: !!e.by.eat,
    });
    this.feats.dead(e);
    if (e.affix === 'splitt')
      this.cast({ k: 'circle', src: 0, x: e.pos.x, z: e.pos.z, r: 2.4, d: 0.8, dmg: e.dmg * 1.2, c: 'fire', kb: 10 });
    if (e.kind === 'sporeling')
      this.cast({ k: 'pool', src: 0, kind: 'poison', x: e.pos.x, z: e.pos.z, r: 1.05, dur: 2.6, dmg: e.dmg * 0.25 });
    if (e.def.boss) {
      e.hidden = false;
      e.ghost = 0;
      this.trial('', 0, e.fury);
      this.phase = 'won';
      this.t = 2.6;
      this.queue = [];
      for (const o of [...this.g.enemies]) if (!o.dead) this.wound(o, 1e9, p);
      this.g.emit({ t: 'pdrop' });
      this.g.emit({ t: 'bossdead', x: e.pos.x, z: e.pos.z });
    }
  }
  /** One hero sets the enemy up, another knocks it down. */
  private combo(e: Enemy, v: HitEv, d: number) {
    let s: SynId | null = null,
      q = v.p;
    if (v.el === 'phys') {
      if (e.frozen > 0) {
        s = 'knus';
        q = e.by.ice;
      } else if (e.burn > 0.3 && (!v.st?.burn || e.by.burn !== v.p)) {
        s = 'deton';
        q = e.by.burn;
      } else if (e.shock > 0) {
        s = 'over';
        q = e.by.shock;
      }
    } else if (e.sunder > 0) {
      s = 'gjennom';
      q = e.by.sunder;
    }
    if (!s) return;
    const k = (1 + v.sy / 100) * (q !== v.p ? 1.5 : 1),
      hits: [number, number][] = [],
      near = (r: number) =>
        this.g.enemies
          .filter((o) => o !== e && !o.away && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < r + o.r)
          .sort((a, b) => a.pos.distanceToSquared(e.pos) - b.pos.distanceToSquared(e.pos)),
      put = (o: Enemy, x: number) => hits.push([o.id, Math.round(x * k)]);
    e.comboCd = 0.3;
    if (s === 'knus') {
      e.frozen = 0;
      e.chill = 0;
      put(e, d * 1.5);
      near(2.8).forEach((o) => put(o, d));
    }
    if (s === 'deton') {
      put(e, d + Math.min(e.burn, 5) * e.burnDps);
      e.burn = 0;
      near(2.7).forEach((o) => put(o, d * 0.8 + e.burnDps));
    }
    if (s === 'over') {
      e.shock = 0;
      put(e, d * 0.6);
      near(6)
        .slice(0, 4)
        .forEach((o) => put(o, d * 0.85));
    }
    if (s === 'gjennom') {
      e.sunder = 0;
      put(e, d * 1.2);
      if (!e.def.boss) {
        e.stun = Math.max(e.stun, 1.2);
        this.interrupt(e);
      }
    }
    this.g.emit({ t: 'syn', id: e.id, s, p: v.p, q, d: Math.round(d), hits });
    for (const [id, x] of hits) {
      const o = this.g.enemies.find((w) => w.id === id);
      if (o) {
        const r = o.shield > 0 ? BOSS.guard : o.open;
        this.wound(o, x * r, v.p, o === e ? undefined : { x: o.pos.x - e.pos.x, z: o.pos.z - e.pos.z, kb: 6, cut: 'd' });
      }
    }
  }

  // ---- the mission
  start(tier: number) {
    this.tier = tier;
    this.falls = 0;
    this.wave = 0;
    this.phase = 'intro';
    this.t = this.g.quick ? 0.6 : 4.4;
    this.queue = [];
    this.cursed = false;
    this.clean = true;
    this.chests = 0;
    this.zi = 0;
    this.prog = 0;
    this.sprung.clear();
    this.stray.clear();
    this.sides = (this.map.def.journey?.sides ?? []).map(() => ({ s: 0, ids: [] }));
    this.beacons = this.zones.map((z) => this.addProp('beacon', z.x, z.z).id);
    this.feats.start();
  }
  /** Everyone fell. Set the current place back to how it was and let them try again. */
  again() {
    if (this.phase !== 'lost' || this.falls >= RISES) return;
    this.falls++;
    this.queue = [];
    this.wave = 0;
    this.prog = this.sent = 0;
    this.stray.clear();
    this.feats.reset();
    // Heroes come back halfway down the road, so the ambush there is spent.
    this.sprung.add(this.zi);
    this.g.emit({ t: 'again', i: this.zi, n: this.falls });
    if (this.zi < this.zones.length) this.setProp(this.beacons[this.zi], 0);
    for (const q of this.sides) if (q.s === 1) q.s = 0;
    this.phase = 'roam';
    this.t = 1.6;
  }
  private roll(pool: [string, number, number][]) {
    let r = rnd(pool.reduce((a, f) => a + f[1], 0));
    for (const f of pool) {
      if (r < f[1]) return f[0];
      r -= f[1];
    }
    return pool[0][0];
  }
  private pool(w: number) {
    return this.map.def.foes.filter((f) => f[2] <= w);
  }
  /** Line up `n` monsters to arrive over the next seconds. */
  private send(n: number, elites: number, late = 0) {
    const pool = this.pool(this.zi + this.wave);
    let at = late;
    for (let i = 0; i < n; i++) {
      this.queue.push({ k: this.roll(pool), at, a: '', s: rnd(0.88, 1.18) });
      at += i % 5 === 4 ? rnd(0.8, 1.5) : rnd(0.06, 0.3);
    }
    for (let i = 0; i < elites; i++) {
      const q = pick(this.queue.filter((o) => !o.a && o.k !== 'gold'));
      if (q) q.a = pick(AFFIXES);
    }
  }
  get crowd() {
    return (1 + 0.4 * (this.n - 1)) * (this.cursed ? 1.35 : 1);
  }
  private get elites() {
    return (
      (this.zi + this.wave >= 2 ? 1 : 0) +
      (this.cursed ? 2 : 0) +
      (this.tier && this.zi ? 1 : 0) +
      (this.n > 2 ? 1 : 0) +
      (this.level > 9 && this.wave ? 1 : 0)
    );
  }
  private next() {
    this.wave++;
    const d = this.map.def,
      z = this.zones[this.zi];
    this.queue = [];
    this.send(Math.round((7 + this.zi * 1.6 + this.wave * 3 + d.lvl * 0.3 + this.tier * 2) * this.crowd), this.elites);
    if (z.goal === 'hunt' && this.wave === z.n) {
      const big = d.foes.filter((f) => f[0] !== 'gold' && f[0] !== 'maw');
      // First, so a full field cannot keep the champion waiting.
      this.queue.unshift({ k: big[big.length - 1][0], at: 2.2, a: pick(AFFIXES), s: CHAMP });
      this.queue.sort((a, b) => a.at - b.at);
    }
    this.g.emit({ t: 'wave', n: this.wave, of: z.goal === 'waves' || z.goal === 'hunt' ? z.n : 1, cursed: this.cursed });
    this.phase = 'fight';
  }
  /** Somebody stepped into the place we are here for. */
  private begin() {
    const z = this.zones[this.zi],
      d = this.map.def;
    this.feats.hush();
    this.wave = 0;
    this.extra = 0;
    this.prog = this.sent = 0;
    this.clean = true;
    this.g.emit({ t: 'zone', i: this.zi, s: 'do' });
    if (z.goal === 'nests') {
      const n = z.n + (this.n > 2 ? 1 : 0),
        a0 = rnd(6.28);
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * 6.283,
          p = this.map.freeSpot(1.2, 0, 2, z.x + Math.cos(a) * z.r * 0.62, z.z + Math.sin(a) * z.r * 0.62);
        this.spawn(NEST[d.id], p.x, p.z, { scale: 1 });
      }
      this.nestT = 3;
    }
    this.next();
  }
  /** The place is won: light it, open the way and point to the next. */
  private finish() {
    const g = this.g,
      z = this.zones[this.zi],
      last = this.zi === this.zones.length - 1;
    this.queue = [];
    this.prog = 1;
    g.emit({ t: 'clear', n: this.zi });
    this.setProp(this.beacons[this.zi], 1);
    const spot = () => this.map.freeSpot(1.2, 2.4, 6, z.x, z.z);
    if (z.goal === 'hunt' || (this.clean && this.zi > 0)) {
      const p = spot();
      this.addProp('chest', p.x, p.z);
      if (this.clean) this.say('Nobody was hit. A chest appears!', '#ffe08a');
    }
    this.cursed = false;
    if (!last && Math.random() < 0.6 && !g.quick && !this.feats.claims(this.zi)) {
      const p = spot();
      this.addProp('altar', p.x, p.z);
    }
    this.feats.cleared(this.zi);
    this.zi++;
    this.wave = 0;
    this.phase = 'roam';
    this.t = g.quick ? 0.2 : 2.4;
    g.emit({ t: 'zone', i: this.zi, s: 'go' });
  }
  private anyone(x: number, z: number, r: number) {
    return this.heroes.some((h) => Math.hypot(h.pos.x - x, h.pos.z - z) < r);
  }
  /** Things that lie in wait along the road and off it. */
  private roam() {
    const J = this.map.def.journey!,
      z = J.zones[this.zi],
      road = this.zi ? J.paths[this.zi - 1] : null;
    if (road && !this.sprung.has(this.zi) && !this.feats.taken(this.zi)) {
      const [x, y] = road.pts[4];
      if (this.anyone(x, y, 8)) {
        this.sprung.add(this.zi);
        this.pack(x, y, Math.round((3 + this.zi * 0.7) * this.crowd), this.zi > 1 && Math.random() < 0.5);
        this.say('Ambush!', '#ff9a7a');
      }
    }
    if (this.t > 0) return;
    if (z) {
      if (this.anyone(z.x, z.z, z.r - 2.5)) this.begin();
    } else if (this.anyone(0, 0, this.map.R - 5)) {
      this.feats.leave();
      this.phase = 'rest';
      this.t = this.g.quick ? 0.4 : 1.8;
    }
  }
  pack(x: number, z: number, n: number, elite: boolean) {
    const ids: number[] = [],
      pool = this.pool(this.zi + 2).filter((f) => f[0] !== 'gold');
    for (let i = 0; i < n; i++) {
      const p = this.map.freeSpot(0.6, 1.5, 6, x, z);
      ids.push(this.spawn(this.roll(pool), p.x, p.z, { affix: elite && !i ? pick(AFFIXES) : '' }).id);
    }
    return ids;
  }
  private detours() {
    this.map.def.journey?.sides.forEach((c, i) => {
      const q = this.sides[i];
      if (!q.s && this.anyone(c.x, c.z, c.r - 1.5)) {
        q.s = 1;
        q.ids = this.pack(c.x, c.z, Math.round((5 + this.zi) * this.crowd), true);
        this.g.emit({ t: 'side', i, s: 0 });
      } else if (q.s === 1 && !this.g.enemies.some((e) => q.ids.includes(e.id))) {
        q.s = 2;
        for (let k = 0; k < 2; k++) {
          const p = this.map.freeSpot(1.1, 0.5, 3.5, c.x, c.z);
          this.addProp('chest', p.x, p.z);
        }
        this.g.emit({ t: 'side', i, s: 1 });
      }
    });
  }
  /** A monster left far behind finds its way back, so nobody has to go looking for the last one. */
  private gather() {
    for (const e of this.g.enemies) {
      if (e.def.boss || rooted(e.kind) || !this.heroes.length) continue;
      const h = this.heroes.reduce((a, b) => (e.dist(a.pos) < e.dist(b.pos) ? a : b));
      if (e.dist(h.pos) < 24) {
        this.stray.delete(e.id);
        continue;
      }
      const n = (this.stray.get(e.id) ?? 0) + 1;
      this.stray.set(e.id, n);
      if (n < 4) continue;
      this.stray.delete(e.id);
      const p = this.map.freeSpot(e.r, 9, 13, h.pos.x, h.pos.z);
      this.cancel(e.id);
      e.reset();
      e.pos.x = p.x;
      e.pos.z = p.z;
    }
  }
  private boss() {
    this.phase = 'boss';
    const k = this.map.def.boss,
      [x, z] = BOSS_AT[k];
    this.g.emit({ t: 'pdrop' });
    const e = this.spawn(k, x, z, { scale: 1, lvl: this.level + 2, drop: true });
    e.hold = this.g.quick ? 0.5 : 4.2;
    this.g.emit({ t: 'boss', id: e.id });
  }
  /** Somebody touched something: a lantern, a chest or the altar. */
  touch(id: number, by = 0) {
    const p = this.g.props.find((o) => o.id === id) as Prop | undefined;
    if (!p || p.gone) return;
    p.hits++;
    if (this.feats.touch(p, by)) return;
    if (p.kind === 'chest' && !p.s) {
      this.setProp(id, 1);
      this.chests++;
    }
    if (p.kind === 'altar' && !p.s) {
      this.setProp(id, 1);
      this.cursed = true;
      this.say('The curse is lifted: more and deadlier enemies, twice the loot.', '#ff6a7a');
    }
  }

  update(dt: number) {
    const g = this.g;
    // The enemies go for the spot where a hidden hero was last seen, or for the shadow that calls them.
    this.heroes = [...g.heroes.values()]
      .filter((h) => h.alive && !h.away)
      .map((h) => (h.buff.veil > 0 || h.buff.lure > 0 ? { id: h.id, pos: h.decoy, vel: STILL, alive: true, aggro: h.aggro } : h));
    if (this.phase === 'off') return;
    this.t -= dt;
    this.burnT -= dt;
    crashes(this, dt);
    const tick = this.burnT <= 0;
    if (tick) this.burnT = 0.5;
    for (const e of [...g.enemies]) {
      if (e.dead) continue;
      if (e.hp <= 0) {
        this.wound(e, 0, 0);
        continue;
      }
      if (tick && e.burn > 0 && !e.away) {
        const d = e.burnDps * 0.5 * (e.shield > 0 ? BOSS.guard : e.open);
        g.emit({ t: 'tick', id: e.id, d: Math.round(d * 10) / 10, p: e.by.burn ?? 0 });
        this.wound(e, d, e.by.burn ?? 0);
      }
    }
    if (this.phase !== 'won' && this.phase !== 'lost' && g.heroes.size && !this.heroes.length && g.allDown()) {
      this.phase = 'lost';
      this.t = 2.8;
      this.queue = [];
      g.emit({ t: 'lose', n: this.falls });
      return;
    }
    if ((this.strayT -= dt) <= 0) {
      this.strayT = 1;
      this.gather();
    }
    if (this.phase === 'intro' && this.t <= 0) {
      this.phase = 'roam';
      g.emit({ t: 'zone', i: 0, s: 'go' });
    }
    if (this.phase === 'roam' || this.phase === 'fight' || this.phase === 'breath') this.detours();
    if (this.phase === 'roam') this.roam();
    this.feats.update(dt);
    if (this.phase === 'fight') this.fight(dt);
    if (this.phase === 'breath' && this.t <= 0) this.next();
    if (this.phase === 'rest' && this.t <= 0) {
      this.dropProps('altar');
      this.boss();
    }
    if (this.phase === 'won' && this.t <= 0 && this.t > -90) {
      this.t = -100;
      for (let i = 0; i < 1 + Math.min(1, this.tier); i++) {
        const p = this.map.freeSpot(1.2, 1.5, 5);
        this.addProp('chest', p.x, p.z);
      }
      g.emit({ t: 'win' });
    }
  }
  private fight(dt: number) {
    const g = this.g,
      z = this.zones[this.zi],
      cap = (g.mobile ? 11 : 15) + this.n * 2 + Math.min(4, this.zi + this.wave);
    for (const q of this.queue) q.at -= dt;
    while (this.queue.length && this.queue[0].at <= 0 && g.enemies.length < cap) this.arrive(this.queue.shift()!, z);
    if (z.goal === 'hold') {
      const inside = this.anyone(z.x, z.z, HOLD_R);
      this.prog = Math.max(0, Math.min(1, this.prog + (inside ? dt / (g.quick ? 2 : z.n) : -dt * 0.012)));
      if (Math.abs(this.prog - this.sent) > 0.02) {
        this.sent = this.prog;
        this.setProp(this.beacons[this.zi], Math.min(0.99, Math.round(this.prog * 100) / 100));
      }
      if (this.prog >= 1) {
        for (const e of [...g.enemies]) if (!e.dead) this.wound(e, 1e9, -1);
        this.finish();
        return;
      }
      if (this.queue.length < 2 && g.enemies.length < cap * 0.45)
        this.send(Math.round(5 * this.crowd), Math.random() < 0.3 ? 1 : 0, rnd(0.8, 2));
      return;
    }
    const nests = this.nests;
    if (nests) {
      this.nestT -= dt;
      if (this.nestT <= 0 && g.enemies.length < cap) {
        this.nestT = rnd(3.4, 5) / Math.sqrt(this.crowd);
        const e = pick(g.enemies.filter((o) => isNest(o.kind))),
          a = rnd(6.283);
        e.act('cast', 0.6);
        for (let i = 0; i < 2; i++) {
          const b = a + i * 1.4,
            x = e.pos.x + Math.sin(b) * 1.1,
            y = e.pos.z + Math.cos(b) * 1.1;
          this.spawn(this.roll(this.pool(this.zi + 1).filter((f) => f[0] !== 'gold')), x, y, {
            scale: rnd(0.8, 0.95),
            fx: e.pos.x + Math.sin(b) * 3,
            fz: e.pos.z + Math.cos(b) * 3,
            drop: this.extra++ < RICH.nests * this.crowd,
          });
        }
        this.sound('summon', 0.35, 1.3);
      }
    }
    if (this.left) return;
    if ((z.goal === 'waves' || z.goal === 'hunt') && this.wave < z.n) {
      this.phase = 'breath';
      this.t = g.quick ? 0.3 : 2.4;
    } else this.finish();
  }
  /** Slime leaps in from the trees. Everything else rises from the ground, near enough to matter. */
  private arrive(q: { k: string; a: Affix; s: number }, z: Zone) {
    const h: { pos: { x: number; z: number } } = this.heroes.length ? pick(this.heroes) : { pos: z },
      o: SpawnOpts = { affix: q.a, scale: q.s, drop: z.goal !== 'hold' || this.extra++ < RICH.hold * this.crowd };
    if (ENEMIES[q.k].jelly) {
      let x = 0,
        y = 0,
        best = 1e9;
      for (let i = 0; i < 6; i++) {
        const a = rnd(6.283),
          px = z.x + Math.cos(a) * (z.r + 1.5),
          pz = z.z + Math.sin(a) * (z.r + 1.5),
          d = Math.abs(Math.hypot(px - h.pos.x, pz - h.pos.z) - 11);
        if (d < best) [best, x, y] = [d, px, pz];
      }
      const dx = h.pos.x - x,
        dz = h.pos.z - y,
        L = Math.hypot(dx, dz) || 1,
        k = Math.min(Math.max(3.5, L - rnd(3, 6)), 11) / L;
      this.spawn(q.k, x, y, { ...o, fx: x + dx * k, fz: y + dz * k });
      return;
    }
    let p = this.map.freeSpot(0.6, 6, 12, h.pos.x, h.pos.z);
    for (let i = 0; i < 6 && Math.hypot(p.x - z.x, p.z - z.z) > z.r; i++) p = this.map.freeSpot(0.6, 6, 12, h.pos.x, h.pos.z);
    this.spawn(q.k, p.x, p.z, o);
  }
}
