import type { Haz } from '../combat/hazards';
import { crashes, struck } from '../combat/impact';
import { pick, rnd } from '../engine/util';
import { ENEMIES, type Affix, type Arena, type Enemy, type HeroRef, type SpawnOpts } from '../entities/enemy';
import type { Prop, PropKind } from '../world/props';
import type { SynId } from './data';
import type { Ev, HitEv } from './events';
import type { Game } from './game';

export type Phase = 'off' | 'intro' | 'fight' | 'rest' | 'boss' | 'won' | 'lost';
const AFFIXES: Affix[] = ['rask', 'splitt', 'vern'],
  BOSS_AT: Record<string, [number, number]> = {
    king: [-3, -3],
    mother: [-4.6, -4.6],
    bell: [-3, -3],
    smith: [-3.4, -3.4],
    eye: [-5.6, -5.6],
  };

/** The referee. Runs on one machine only: monsters, waves, status effects and team combos. */
export class Host implements Arena {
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
  constructor(private g: Game) {}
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
  get level() {
    return this.g.map.def.lvl + this.tier * 8;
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
      l: o.lvl ?? this.level + Math.floor(this.wave * 0.5),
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
    this.g.emit({ t: 'snd', n, v, k: p });
  }
  token(e: Enemy) {
    return e.def.boss || this.g.enemies.filter((o) => o.attacking > 0 && !o.def.boss).length < 4 + this.n + Math.min(3, this.tier);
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
    if (e.shield <= 0 && e.comboCd <= 0) this.combo(e, v, d);
    if (st && !(boss && e.shield > 0)) {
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
      if (st.pull && !boss) {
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
    if (!boss && v.kb) {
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
    e.hp = Math.max(e.floor, e.hp - d);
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
    if (e.affix === 'splitt')
      this.cast({ k: 'circle', src: 0, x: e.pos.x, z: e.pos.z, r: 2.4, d: 0.8, dmg: e.dmg * 1.2, c: 'fire', kb: 10 });
    if (e.kind === 'sporeling')
      this.cast({ k: 'pool', src: 0, kind: 'poison', x: e.pos.x, z: e.pos.z, r: 1.05, dur: 2.6, dmg: e.dmg * 0.25 });
    if (e.def.boss) {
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
        const [r] = o.shield > 0 ? [0.08] : [o.vuln > 0 ? 2 : 1];
        this.wound(o, x * r, v.p, o === e ? undefined : { x: o.pos.x - e.pos.x, z: o.pos.z - e.pos.z, kb: 6, cut: 'd' });
      }
    }
  }

  // ---- the mission
  start(tier: number) {
    this.tier = tier;
    this.wave = 0;
    this.phase = 'intro';
    this.t = this.g.quick ? 0.6 : 4.4;
    this.queue = [];
    this.cursed = false;
    this.clean = true;
    this.chests = 0;
  }
  private next() {
    this.wave++;
    this.clean = true;
    const d = this.map.def,
      w = this.wave,
      c = Math.round((8 + w * 3 + d.lvl * 0.35 + this.tier * 2) * (1 + 0.4 * (this.n - 1)) * (this.cursed ? 1.35 : 1)),
      pool = d.foes.filter((f) => f[2] <= w),
      tot = pool.reduce((a, f) => a + f[1], 0);
    let at = 0;
    this.queue = [];
    for (let i = 0; i < c; i++) {
      let r = rnd(tot),
        k = pool[0][0];
      for (const f of pool) {
        if (r < f[1]) {
          k = f[0];
          break;
        }
        r -= f[1];
      }
      this.queue.push({ k, at, a: '', s: rnd(0.88, 1.18) });
      at += i % 5 === 4 ? rnd(0.8, 1.5) : rnd(0.06, 0.3);
    }
    const el = (w >= 2 ? 1 : 0) + (this.cursed ? 2 : 0) + (this.tier && w > 1 ? 1 : 0) + (this.n > 2 ? 1 : 0);
    for (let i = 0; i < el; i++) {
      const q = pick(this.queue.filter((o) => !o.a && o.k !== 'gold'));
      if (q) q.a = pick(AFFIXES);
    }
    this.g.emit({ t: 'wave', n: w, of: d.waves, cursed: this.cursed });
    this.phase = 'fight';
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
  touch(id: number) {
    const p = this.g.props.find((o) => o.id === id) as Prop | undefined;
    if (!p || p.gone) return;
    p.hits++;
    if (p.kind === 'chest' && !p.s) {
      this.setProp(id, 1);
      this.chests++;
    }
    if (p.kind === 'altar' && !p.s) {
      this.setProp(id, 1);
      this.cursed = true;
      this.t = Math.min(this.t, 1.6);
      this.say('Forbannelsen er løftet: flere og farligere fiender, dobbelt så mye loot.', '#ff6a7a');
    }
  }

  update(dt: number) {
    const g = this.g;
    this.heroes = [...g.heroes.values()].filter((h) => h.alive);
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
        const d = e.burnDps * 0.5 * (e.vuln > 0 ? 2 : 1) * (e.shield > 0 ? 0.08 : 1);
        g.emit({ t: 'tick', id: e.id, d: Math.round(d * 10) / 10, p: e.by.burn ?? 0 });
        this.wound(e, d, e.by.burn ?? 0);
      }
    }
    if (this.phase !== 'won' && this.phase !== 'lost' && g.heroes.size && !this.heroes.length && g.allDown()) {
      this.phase = 'lost';
      this.t = 2.8;
      this.queue = [];
      g.emit({ t: 'lose' });
      return;
    }
    if (this.phase === 'intro' && this.t <= 0) this.next();
    if (this.phase === 'fight') {
      const cap = (g.mobile ? 11 : 15) + this.n * 2 + Math.min(4, this.wave);
      for (const q of this.queue) q.at -= dt;
      while (this.queue.length && this.queue[0].at <= 0 && g.enemies.length < cap) {
        const q = this.queue.shift()!,
          a = rnd(6.283),
          R = this.map.R,
          j = !!ENEMIES[q.k].jelly,
          D = j ? R + 1.5 : R - rnd(1, 4),
          d2 = rnd(5, R - 4),
          p = j ? { x: Math.cos(a) * D, z: Math.sin(a) * D } : this.map.freeSpot(0.6, R * 0.45, R - 1.2);
        this.spawn(q.k, p.x, p.z, { affix: q.a, scale: q.s, ...(j ? { fx: Math.cos(a) * d2, fz: Math.sin(a) * d2 } : {}) });
      }
      if (!this.left) {
        g.emit({ t: 'clear', n: this.wave });
        this.phase = 'rest';
        const last = this.wave >= this.map.def.waves;
        this.t = g.quick ? 0.8 : last ? 7 : 5;
        this.cursed = false;
        if (this.clean && this.wave > 1) {
          const p = this.map.freeSpot(1, 1.5, 5);
          this.addProp('chest', p.x, p.z);
          this.say('Ingen ble truffet. En kiste dukker opp!', '#ffe08a');
        }
        if (!last && this.wave >= 1 && Math.random() < 0.65 && !g.quick) {
          const p = this.map.freeSpot(1.2, 2.5, 6);
          this.addProp('altar', p.x, p.z);
          this.t = 9;
        }
      }
    }
    if (this.phase === 'rest' && this.t <= 0) {
      this.dropProps('altar');
      if (this.wave >= this.map.def.waves) this.boss();
      else this.next();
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
}
