import { WATER_Y } from '../engine/globals';
import { pick, rnd } from '../engine/util';
import { AFFIX, bite, ENEMIES, type Affix, type Enemy } from '../entities/enemy';
import { FEATS, type FeatId } from '../world/feats';
import { heightAt, trailAt } from '../world/terrain';
import type { Path } from '../world/terrain';
import type { Game } from './game';
import type { Host } from './host';

type Leg = FeatId | 'elite' | null;
const RARE = (Object.keys(AFFIX) as Exclude<Affix, ''>[]).filter((a) => AFFIX[a].rare),
  /** Chance that a rare monster turns up on a trip, and how the number of events is spread. */
  ELITE = 0.5,
  COUNT = [1, 2, 2, 2, 2, 2, 3, 3],
  /** Hidden mounds on a trip. */
  MOUNDS = [0, 1, 1, 1, 1, 2, 2],
  /** How long one twin stays down before the other calls it back. */
  TWIN = 7;
const shuffle = <T>(a: T[]) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/** A point part of the way along a road. */
const along = (p: Path, t: number, side = 0) => {
  const f = Math.max(0, Math.min(0.9999, t)) * (p.pts.length - 1),
    i = Math.floor(f),
    [ax, az] = p.pts[i],
    [bx, bz] = p.pts[i + 1],
    L = Math.hypot(bx - ax, bz - az) || 1;
  return { x: ax + (bx - ax) * (f - i) - ((bz - az) / L) * side, z: az + (bz - az) * (f - i) + ((bx - ax) / L) * side };
};

/**
 * Deals out the surprises of a trip and runs them. Like the rest of the referee it lives on the host only:
 * everyone else hears about it through `feat`, `elite`, `boon` and `bless`.
 */
export class Feats {
  /** Tests may lay down the whole plan here, one entry for each place. */
  force: Leg[] | null = null;
  private plan: Leg[] = [];
  /** What came last time stays away this time. */
  private last = new Set<FeatId>();
  private wait: { k: Leg; t: number; i: number } | null = null;
  private road: { k: FeatId; i: number } | null = null;
  private cur: {
    k: FeatId;
    t: number;
    d: number;
    n: number;
    c: number;
    x: number;
    z: number;
    ids: number[];
    tick: number;
    seq: number[];
    step: number;
    miss: number;
    on: boolean[];
  } | null = null;
  private elite: {
    a: Affix;
    k: string;
    ids: number[];
    lvl: number;
    xp: number;
    soul: { id: number; t: number; x: number; z: number } | null;
  } | null = null;
  private beat = new Map<number, number>();
  private warded = new Set<number>();
  private spilt = 0;
  private picked = new Set<number>();
  constructor(
    private g: Game,
    private h: Host,
  ) {}
  private get level() {
    return this.h.level + Math.floor(this.h.zi * 0.7);
  }

  // ---- the plan
  start() {
    this.reset();
    this.plan = [];
    this.picked.clear();
    if (this.g.quick && !this.force) return;
    const n = this.h.zones.length;
    if (this.force) this.plan = [...this.force];
    else {
      const legs: Leg[] = Array(n).fill(null),
        order = shuffle(legs.map((_, i) => i));
      if (Math.random() < ELITE) {
        // Never on the first steps of the first map, and never right before the boss
        const i = order.findIndex((q) => q < n - 1 && (q > 0 || this.h.level > 3));
        if (i >= 0) legs[order.splice(i, 1)[0]] = 'elite';
      }
      const deck = shuffle((Object.keys(FEATS) as FeatId[]).filter((k) => !this.last.has(k))).slice(0, pick(COUNT));
      this.last = new Set(deck);
      for (const k of deck) if (order.length) legs[order.pop()!] = k;
      this.plan = legs;
    }
    for (let i = pick(MOUNDS); i > 0; i--) this.bury();
  }
  /** Hide something at the edge of a place, well away from the road. */
  private bury() {
    const z = pick(this.h.zones);
    let best = { x: 0, z: 0 },
      far = -1;
    for (let i = 0; i < 14; i++) {
      const p = this.h.map.freeSpot(0.9, z.r * 0.7, z.r, z.x, z.z),
        d = Math.min(5, trailAt(p.x, p.z)) + rnd(1);
      if (d > far && heightAt(p.x, p.z) > WATER_Y + 0.05 && this.h.props.every((o) => Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > 4))
        [best, far] = [p, d];
    }
    if (far > 2.4) this.h.addProp('cache', best.x, best.z);
  }
  /** The trip, or this try at it, is over. */
  reset() {
    this.wait = this.road = this.cur = this.elite = null;
    this.beat.clear();
    this.warded.clear();
  }
  /** Something will happen where the lantern was just lit, so nothing else should be put there. */
  claims(i: number) {
    const k = this.plan[i];
    return !!k && (k === 'elite' || FEATS[k].at === 'place');
  }
  cleared(i: number) {
    const k = this.plan[i];
    if (!k) return;
    this.plan[i] = null;
    if (k !== 'elite' && FEATS[k].at === 'road') this.road = { k, i };
    else this.wait = { k, t: 2.4, i };
  }
  /** Is the ambush on this road called off? One thing at a time. */
  taken(i: number) {
    return this.road?.i === i - 1 || (!!this.cur && FEATS[this.cur.k].at === 'road');
  }
  /** The next fight begins. What was going on fades away, so nobody has two tasks at once. */
  hush() {
    this.wait = this.road = null;
    if (this.cur) this.end(3);
  }
  /** The boss is next. A rare one that was left behind does not follow the heroes in. */
  leave() {
    this.hush();
    const ids = this.elite?.ids ?? [];
    this.reset();
    for (const id of ids) this.g.emit({ t: 'gone', id });
  }

  // ---- telling everyone
  private tell(s: number) {
    const q = this.cur!;
    this.g.emit({ t: 'feat', k: q.k, s, d: q.d ? Math.max(0.1, Math.round((q.d - q.t) * 10) / 10) : 0, n: q.n, c: q.c, x: q.x, z: q.z });
  }
  private begin(k: FeatId, x: number, z: number, n: number) {
    this.cur = { k, t: 0, d: FEATS[k].d, n, c: 0, x, z, ids: [], tick: 0, seq: [], step: 0, miss: 0, on: [] };
    this.tell(0);
  }
  private boon(k: string, x: number, z: number, n = 0) {
    this.g.emit({ t: 'boon', k, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, n });
  }
  private end(s: 2 | 3) {
    const q = this.cur!;
    this.tell(s);
    this.cur = null;
    if (q.k === 'thief') {
      const e = this.g.enemies.find((o) => q.ids.includes(o.id));
      if (e && !e.dead) this.g.emit({ t: 'gone', id: e.id });
    }
    if (q.k === 'wisps') this.h.dropProps('wisp');
    if (q.k === 'runes') this.h.dropProps('rune');
    if (q.k === 'shrine') this.h.dropProps('shrine');
    if (q.k === 'seal') {
      this.h.dropProps('seal');
      if (s === 2) this.h.addProp('chest', q.x, q.z);
    } else if (s === 2 && q.k !== 'shrine') this.boon(q.k, q.x, q.z);
  }

  // ---- events
  private open(k: Leg, i: number) {
    const h = this.h,
      z = h.zones[i],
      road = h.map.def.journey!.paths[i];
    if (k === 'elite') return this.rare(i);
    if (k === 'wisps') {
      const n = 7;
      this.begin(k, z.x, z.z, n);
      for (let j = 0; j < n; j++) {
        const p = along(road, 0.24 + (0.46 * j) / (n - 1), (j % 2 ? 1 : -1) * rnd(0.7, 1.7));
        h.addProp('wisp', p.x, p.z);
      }
    }
    if (k === 'thief') {
      const p = along(road, 0.27),
        e = h.spawn('gold', p.x, p.z, { affix: 'tyv', scale: 1.15, drop: false });
      this.spilt = 0;
      this.begin(k, p.x, p.z, 0);
      this.cur!.ids = [e.id];
    }
    if (k === 'stars') this.begin(k, z.x, z.z, 0);
    if (k === 'seal') {
      // Lies there until somebody wants it
      const p = h.map.freeSpot(1.3, 4, 7, z.x, z.z);
      h.addProp('seal', p.x, p.z);
      h.say('A sealed chest has risen. Break the seal if you dare.', FEATS.seal.col);
    }
    if (k === 'runes') {
      this.begin(k, z.x, z.z, 4);
      const a = rnd(6.283),
        c = this.cur!;
      for (let j = 0; j < 4; j++) {
        const b = a + j * 1.571,
          p = h.map.freeSpot(0.9, 0, 1.6, z.x + Math.cos(b) * 5.2, z.z + Math.sin(b) * 5.2);
        c.ids.push(h.addProp('rune', p.x, p.z, j * 10).id);
      }
      c.seq = shuffle([0, 1, 2, 3]);
      c.step = -1;
      c.tick = 2.6;
    }
    if (k === 'shrine') {
      this.begin(k, z.x, z.z, 0);
      const two = shuffle([0, 1, 2, 3, 4, 5]).slice(0, 2);
      two.forEach((b, j) => {
        // side by side on the screen
        const s = j ? 1.7 : -1.7,
          p = h.map.freeSpot(0.9, 0, 1, z.x + 3 + s, z.z + 3 - s);
        h.addProp('shrine', p.x, p.z, b);
      });
      this.picked.clear();
    }
  }
  /** Somebody used a thing that belongs to a surprise. Returns true if it was one of ours. */
  touch(p: { id: number; kind: string; s: number; pos: { x: number; z: number }; hits: number }, by: number) {
    if (p.kind === 'cache') {
      if (p.s) return true;
      this.h.setProp(p.id, 1);
      this.boon('secret', p.pos.x, p.pos.z);
      return true;
    }
    if (p.kind === 'shrine') {
      if (this.picked.has(by)) return true;
      this.picked.add(by);
      this.g.emit({ t: 'bless', p: by, n: p.s });
      if ([...this.g.heroes.keys()].every((k) => this.picked.has(k)) && this.cur?.k === 'shrine') this.end(2);
      return true;
    }
    if (p.kind === 'seal') {
      if (p.s || this.cur || this.h.phase !== 'roam') return true;
      this.h.setProp(p.id, 1);
      this.begin('seal', p.pos.x, p.pos.z, 0);
      const c = this.cur!;
      c.ids = this.h.pack(p.pos.x, p.pos.z, Math.round((5 + this.h.zi) * this.h.crowd), this.h.zi > 1);
      c.n = c.ids.length;
      this.tell(1);
      return true;
    }
    return false;
  }

  // ---- rare monsters
  private rare(i: number) {
    const h = this.h,
      z = h.zones[i],
      kinds = h.map.def.foes
        .map((f) => f[0])
        .filter((k) => !['gold', 'maw'].includes(k))
        .sort((a, b) => ENEMIES[b].hp - ENEMIES[a].hp),
      k = pick(kinds.slice(0, 2)),
      a = pick(RARE),
      ids: number[] = [],
      n = a === 'tvilling' ? 2 : 1,
      near = h.heroes.find((o) => Math.hypot(o.pos.x - z.x, o.pos.z - z.z) < z.r) ? z : (h.heroes[0]?.pos ?? z),
      from = h.map.freeSpot(1.2, 7, 10, near.x, near.z);
    for (let j = 0; j < n; j++) {
      const p = h.map.freeSpot(1, j ? 2 : 0, j ? 4 : 1.5, from.x, from.z);
      ids.push(h.spawn(k, p.x, p.z, { affix: a, scale: a === 'tvilling' ? 1.1 : 1.28, drop: false }).id);
    }
    // The warden is nothing without someone to protect
    h.pack(from.x, from.z, Math.round((a === 'vokter' ? 4 : 2) * h.crowd), false);
    this.elite = { a, k, ids, lvl: this.level, xp: ENEMIES[k].xp, soul: null };
    this.g.emit({ t: 'elite', id: ids[0], a, s: 0 });
  }
  /** Every blow on the thief shakes some gold loose. */
  hurt(e: Enemy) {
    if (e.affix !== 'tyv') return;
    const n = Math.min(8, Math.floor((1 - e.hp / e.max) * 9));
    while (this.spilt < n) {
      this.spilt++;
      this.boon('spill', e.pos.x, e.pos.z);
    }
  }
  dead(e: Enemy) {
    const q = this.elite,
      c = this.cur;
    this.beat.delete(e.id);
    if (c && c.ids.includes(e.id)) {
      if (c.k === 'thief') {
        c.x = e.pos.x;
        c.z = e.pos.z;
        this.end(2);
      } else if (c.k === 'seal') {
        c.c++;
        if (c.c >= c.n) this.end(2);
        else this.tell(1);
      }
    }
    if (!q?.ids.includes(e.id)) return;
    q.ids = q.ids.filter((i) => i !== e.id);
    if (e.affix === 'tvilling' && q.ids.length) {
      const p = this.h.addProp('soul', e.pos.x, e.pos.z);
      q.soul = { id: p.id, t: 0, x: e.pos.x, z: e.pos.z };
      this.h.say('Its twin will call it back. Finish the other one now!', AFFIX.tvilling.col);
      return;
    }
    if (e.affix === 'deling')
      for (let i = 0; i < 3; i++) {
        const b = (i / 3) * 6.283,
          p = this.h.map.freeSpot(0.6, 0, 0.6, e.pos.x + Math.cos(b) * 1.3, e.pos.z + Math.sin(b) * 1.3);
        this.h.spawn(e.kind, p.x, p.z, { scale: 0.85, drop: false, lvl: e.lvl });
      }
    if (q.soul) this.h.dropProps('soul');
    this.elite = null;
    this.g.emit({ t: 'elite', id: e.id, a: e.affix, s: 1 });
    this.boon('elite', e.pos.x, e.pos.z, Math.round(q.xp * 7 * (1 + (q.lvl - 1) * 0.14)));
  }
  private quirks(dt: number) {
    const h = this.h;
    let ward = false;
    for (const e of [...this.g.enemies]) {
      if (e.dead || !e.affix || !AFFIX[e.affix].rare || e.away) continue;
      const t = (this.beat.get(e.id) ?? 2.2) - (e.combat ? 0 : dt);
      this.beat.set(e.id, t);
      if (e.affix === 'vokter') ward = true;
      const near = h.heroes.filter((o) => e.dist(o.pos) < 15);
      if (t > 0 || !near.length) continue;
      if (e.affix === 'storm') {
        this.beat.set(e.id, 2.8);
        for (const o of near)
          h.cast({
            k: 'circle',
            src: 0,
            x: o.pos.x + o.vel.x * 0.25,
            z: o.pos.z + o.vel.z * 0.25,
            r: 1.6,
            d: 1.05,
            dmg: e.dmg * 0.8,
            c: 'storm',
          });
      } else if (e.affix === 'glo') {
        this.beat.set(e.id, 0.9);
        h.cast({ k: 'pool', src: 0, kind: 'lava', x: e.pos.x, z: e.pos.z, r: 0.95, dur: 3.6, dmg: e.dmg * 0.25, c: 'fire' });
      } else if (e.affix === 'sug') {
        this.beat.set(e.id, 6);
        e.slow = 1.8;
        e.act('cast', 1.7);
        h.cast({ k: 'circle', src: e.id, x: e.pos.x, z: e.pos.z, r: 3.1, d: 1.8, dmg: e.dmg * 1.6, kb: 12, c: 'void', suck: 2.5 });
        h.sound('summon', 0.7, 0.6);
      }
    }
    if (!ward && !this.warded.size) return;
    // The warden's circle: nobody inside it takes full damage, except the warden
    const now = new Set<number>(),
      W = this.g.enemies.filter((e) => e.affix === 'vokter' && !e.dead);
    for (const e of this.g.enemies)
      if (!e.dead && !e.def.boss && e.affix !== 'vokter' && W.some((w) => w.dist(e.pos) < AURA)) {
        e.shield = 1;
        now.add(e.id);
      }
    for (const e of this.g.enemies) if (this.warded.has(e.id) && !now.has(e.id)) e.shield = 0;
    this.warded = now;
  }

  update(dt: number) {
    const h = this.h,
      g = this.g;
    this.quirks(dt);
    const tw = this.elite?.soul;
    if (tw && this.elite) {
      const was = Math.floor(tw.t * 2);
      tw.t += dt;
      if (Math.floor(tw.t * 2) !== was) h.setProp(tw.id, Math.min(1, tw.t / TWIN));
      if (tw.t >= TWIN) {
        h.dropProps('soul');
        this.elite.soul = null;
        const e = h.spawn(this.elite.k, tw.x, tw.z, { affix: 'tvilling', scale: 1.1, drop: false, lvl: this.elite.lvl });
        e.hp = e.max * 0.5;
        this.elite.ids.push(e.id);
        h.sound('summon', 0.9, 0.8);
      }
    }
    const people = [...g.heroes.values()].filter((o) => o.alive && !o.away),
      close = (x: number, z: number, r: number) => people.some((o) => Math.hypot(o.pos.x - x, o.pos.z - z) < r);
    if (h.phase === 'roam') {
      const w = this.wait,
        r = this.road;
      if (w && (w.t -= dt) <= 0) {
        this.wait = null;
        const z = h.zones[w.i];
        // They may have walked on already. A rare one comes after them, the rest is left behind
        if (w.k === 'elite' || close(z.x, z.z, z.r + 2)) this.open(w.k, w.i);
      }
      if (r) {
        const p = along(h.map.def.journey!.paths[r.i], 0.16);
        if (close(p.x, p.z, 5)) {
          this.road = null;
          this.open(r.k, r.i);
        }
      }
    }
    const q = this.cur;
    if (!q) return;
    q.t += dt;
    if (q.k === 'thief') {
      const e = g.enemies.find((o) => q.ids.includes(o.id));
      if (!e) return this.end(3);
    }
    if (q.k === 'wisps')
      for (const p of g.props)
        if (p.kind === 'wisp' && !p.gone && !p.s && close(p.pos.x, p.pos.z, 1.45)) {
          h.setProp(p.id, 1);
          q.c++;
          this.boon('wisp', p.pos.x, p.pos.z, q.c);
          if (q.c >= q.n) {
            q.x = p.pos.x;
            q.z = p.pos.z;
            return this.end(2);
          }
          this.tell(1);
        }
    if (q.k === 'stars') {
      q.tick -= dt;
      if (q.tick <= 0 && q.t > 1.2 && q.t < q.d - 1.4) {
        q.tick = rnd(0.42, 0.62) / Math.sqrt(people.length || 1);
        const o = pick(people.length ? people : [g.me]),
          on = Math.random() < 0.35,
          p = on ? { x: o.pos.x + o.vel.x * 0.4, z: o.pos.z + o.vel.z * 0.4 } : h.map.freeSpot(0.8, 1.5, 6, o.pos.x, o.pos.z);
        h.cast({ k: 'circle', src: 0, x: p.x, z: p.z, r: 1.35, d: 1.15, dmg: bite(this.level, h.n) * 9, c: 'gold', star: true });
      }
    }
    if (q.k === 'runes') this.stones(q, dt, close);
    if (q.d && q.t >= q.d && this.cur === q) this.end(q.k === 'stars' ? 2 : 3);
  }
  /** First the stones sing, then somebody answers. Three mistakes and they fall silent. */
  private stones(q: NonNullable<Feats['cur']>, dt: number, close: (x: number, z: number, r: number) => boolean) {
    const h = this.h,
      stone = (i: number) => this.g.props.find((p) => p.id === q.ids[i]);
    q.tick -= dt;
    if (q.step < 0) {
      if (q.tick > 0) return;
      const i = -q.step - 1;
      if (i > 0) h.setProp(q.ids[q.seq[i - 1]], q.seq[i - 1] * 10);
      if (i < 4) {
        const s = q.seq[i];
        h.setProp(q.ids[s], s * 10 + 1);
        this.g.emit({ t: 'snd', n: 'rune', v: 0.9, k: 0.8 + s * 0.2, x: q.x, z: q.z });
        q.step--;
        q.tick = 0.8;
      } else {
        q.step = q.c = 0;
        // Whoever already stands by a stone has not answered yet
        q.on = q.ids.map(() => true);
        this.tell(1);
      }
      return;
    }
    for (let i = 0; i < 4; i++) {
      const p = stone(i);
      if (!p) continue;
      const was = q.on[i];
      q.on[i] = close(p.pos.x, p.pos.z, p.r + 0.8);
      if (was || !q.on[i] || p.s % 10) continue;
      if (i === q.seq[q.step]) {
        h.setProp(p.id, i * 10 + 2);
        this.g.emit({ t: 'snd', n: 'rune', v: 1, k: 0.8 + i * 0.2, x: p.pos.x, z: p.pos.z });
        q.step++;
        q.c = q.step;
        if (q.step === 4) return this.end(2);
        this.tell(1);
      } else {
        if (++q.miss > 2) return this.end(3);
        h.sound('wrong', 0.7, 0.8);
        h.say(q.miss < 2 ? 'Not that one. Watch the order once more.' : 'Not that one. This is the last try.', FEATS.runes.col);
        for (let k = 0; k < 4; k++) h.setProp(q.ids[k], k * 10);
        q.step = -1;
        q.c = 0;
        q.tick = 1.8;
        this.tell(1);
        return;
      }
    }
  }
  /** For somebody who joins along the way. */
  story() {
    const q = this.cur;
    return q ? [{ t: 'feat' as const, k: q.k, s: 1, d: q.d ? Math.max(0.1, q.d - q.t) : 0, n: q.n, c: q.c, x: q.x, z: q.z }] : [];
  }
}
/** How far the warden's shelter reaches. */
export const AURA = 5;
