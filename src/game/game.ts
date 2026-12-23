import * as THREE from 'three';
import type { Sound } from '../audio';
import { MOVES } from '../combat/actions';
import { Combat, type Hit } from '../combat/combat';
import { showBreak, showSlam } from '../combat/impact';
import { classAct, classKill, classPerfect, classTick, hide, veil } from '../combat/classes';
import { banishAll, callClone, echo, shadowTick, trade, umbra } from '../combat/shadows';
import '../combat/rogue';
import '../combat/archer';
import {
  powerCoin,
  powerGuard,
  powerHurt,
  powerKill,
  powerPerfect,
  powerReset,
  powerRise,
  powerTick,
  ravens,
  slime,
} from '../combat/powers';
import { talentHurt, talentKill, talentTick } from '../combat/talents';
import { Hazards, type Haz } from '../combat/hazards';
import { G, MAX_FEET, MAX_PUSH, WATER_Y } from '../engine/globals';
import type { Pipeline } from '../engine/pipeline';
import { clamp, damp, pick, rnd } from '../engine/util';
import { deathBurst, Jelly, Jointed, Pieces } from '../entities/bodies';
import '../entities/bosses';
import '../entities/bosses2';
import '../entities/wilder';
import '../entities/nests';
import { Enemy, ENEMIES } from '../entities/enemy';
import { HELP, prepare } from '../entities/models';
import { CLASSES, type Cls, type Gear } from '../entities/gear';
import { DISC, Fx, Ribbon, SHAPE, type Disc } from '../fx/fx';
import type { Input } from '../ui/input';
import { MAPS, MISSIONS, type MapId } from '../world/maps';
import { Prop } from '../world/props';
import { edgeAt, heightAt, waterDepth } from '../world/terrain';
import { TownLife } from '../world/life';
import { TitleScene } from '../world/title';
import { SPOTS, type Spot } from '../world/town';
import { GameMap } from '../world/world';
import { BLESSINGS, FEATS } from '../world/feats';
import { HOLD_R } from '../world/zones';
import { FeatView } from './featview';
import { Cine } from './cine';
import { Control } from './control';
import { AHEAD, mendTalents, SYNERGY, type Element } from './data';
import type { Ev, HeroSnap, LookEv } from './events';
import { Hero, type Script } from './hero';
import { Host } from './host';
import {
  BAG,
  fits,
  gearOf,
  growLegends,
  load,
  GOODS,
  HAUL,
  RARITY,
  rollItem,
  SETS,
  setOf,
  UNIQUE,
  type Land,
  type Unique,
  sellPrice,
  score,
  SLOTS,
  store,
  xpNeed,
  type Item,
  type Mat,
  type RollOpts,
  type Save,
  type Slot,
} from './items';
import { Loot, type DropKind } from './loot';
import { isUlt, taughtBy } from './spells';
import { deed, release, shut, SLOT_AT } from './steps';
import { sheet, styleOf } from './stats';
import { fuseCast } from '../combat/fuse';
import { spellCast } from '../combat/spells';
import { Portal } from '../fx/portal';
import type { Rift } from '../fx/rift/rift';
import { Passage } from './passage';
import { Thrill } from './thrill';
import { Timeline } from './track';

export interface Pop {
  p: THREE.Vector3;
  v: number;
  x: number;
  txt: string;
  col: string;
  size: number;
  t: number;
  life: number;
}
interface Crescent {
  h: Hero;
  p: THREE.Vector3;
  d: THREE.Vector3;
  t: number;
  set: Set<unknown>;
  hit: Hit;
  r?: Ribbon;
}
export interface Run {
  map: MapId;
  tier: number;
  t: number;
  kills: number;
  hurt: number;
  downs: number;
  style: number;
  syn: number;
  perfect: number;
  gold: number;
  xp: number;
  mats: number;
  /** Things to sell that were picked up on this trip. They go into the save when it ends. */
  goods: Record<string, number>;
  found: Item[];
  lvl0: number;
  won: boolean;
  cursed: number;
  /** Times the whole team fell, and what it has cost this hero in gold. */
  falls: number;
  lost: number;
  /** Swigs left in the flask. */
  sips: number;
  /** The blessing taken at a shrine. */
  bless?: number;
}
export type Mode = 'title' | 'town' | 'run';
export interface Link {
  host: boolean;
  send(e: Ev): void;
  begin(real: number): void;
  tick(real: number): void;
  count: number;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Kill number and slot: how a hero in underwear gets dressed on the first trip. */
const FIRST_FINDS: Record<number, Slot> = {
  4: 'sword',
  9: 'legs',
  16: 'boots',
  25: 'chest',
  38: 'helm',
  55: 'gloves',
  75: 'shoulder',
  100: 'cape',
};

/** Swigs in a full flask, and the share of the trip's gold a fall costs. */
const SIPS = 4,
  TOLL = 0.5;

export class Game {
  scene = new THREE.Scene();
  fx: Fx;
  map!: GameMap;
  combat: Combat;
  haz: Hazards;
  host: Host;
  loot: Loot;
  pieces: Pieces;
  control: Control;
  cine: Cine;
  passage: Passage;
  /** Counts the journeys of the team, so nobody mixes up two of them. */
  trip = 0;
  save: Save = load();
  me!: Hero;
  heroes = new Map<number, Hero>();
  enemies: Enemy[] = [];
  props: Prop[] = [];
  pops: Pop[] = [];
  waves: Crescent[] = [];
  jobs: ((dt: number) => boolean)[] = [];
  /** The last element anybody cast, waiting for a second one to make a formula with. */
  spark: { el: Element; at: number } | null = null;
  fuseAt = -99;
  mode: Mode = 'title';
  tier = 0;
  /** Levels added to the map for heroes who have long outgrown it. */
  extra = 0;
  paused = false;
  quick = false;
  time = 0;
  clock = 0;
  link: Link | null = null;
  near: { kind: string; txt: string; spot?: Spot; id?: number } | null = null;
  run: Run | null = null;
  readonly feats = new FeatView(this);
  bossE: Enemy | null = null;
  /** The riddle the boss has set, and when it runs out. */
  trial: { x: string; d: number; end: number } | null = null;
  /** Riddles left unsolved in this fight. */
  fury = 0;
  wave = 0;
  waveMax = 0;
  /** Where the journey stands: place i is being fought for (do) or walked to (go). Past the last is the boss. */
  quest: { i: number; s: 'go' | 'do'; sides: number[] } = {
    i: 0,
    s: 'go',
    sides: [],
  };
  won = false;
  /** The team lies fallen, and the price is not paid yet. */
  private beaten = false;
  locked = false;
  /** Something better just went into the bag. One press puts it on. */
  offer: Item | null = null;
  private offerT = 0;
  onEvent: (e: string, d?: unknown) => void = () => {};
  /** The people and animals of Lyktheim, while we are there. */
  life: TownLife | null = null;
  /** Alive only while the title screen is showing. */
  front: TitleScene | null = null;
  leaving = 0;
  private stop = 0;
  private slow = 0;
  private q = 0;
  private camAt = V(0, 0, 0);
  private pushZoom = { z: 1, t: 0 };
  /** Camera spring: blows shove the view the way they travel. */
  private kicked = new THREE.Vector2();
  private kickV = new THREE.Vector2();
  private punch = 0;
  private punched = 0;
  private pending: { id: MapId; tier: number; re?: boolean; up?: number } | null = null;
  private backlog: Ev[] = [];
  private keepT = 10;
  streak = 0;
  thrill = new Thrill(this);
  private styleT = 0;
  private eyeT = 0;
  private bossY = 0;
  /** The circle of light to stand in while a lantern catches. */
  private ring: Disc | null = null;
  /** The host's clock, as a guest plays it back. */
  line = new Timeline();

  constructor(
    public pipe: Pipeline,
    public input: Input,
    public snd: Sound,
    public mobile: boolean,
    rift: Rift,
  ) {
    this.fx = new Fx(mobile);
    this.combat = new Combat(this);
    this.pieces = new Pieces(this.fx, mobile ? 22 : 40);
    this.loot = new Loot(this.fx);
    this.host = new Host(this);
    this.control = new Control(this);
    this.cine = new Cine(pipe, (on) => this.onEvent('cine', on));
    this.passage = new Passage(this, rift);
    this.haz = new Hazards(
      this.fx,
      () => (this.me.alive && this.mode === 'run' ? [this.me] : []),
      (n, v, p) => this.snd.play(n, v, p),
      (n, x, z) => this.combat.shake({ x, z }, n),
      (x, z) => this.boon({ t: 'boon', k: 'star', x, z, n: 0 }),
      (id) => this.enemies.find((e) => e.id === id),
    );
    this.mend();
    this.scene.matrixWorldAutoUpdate = false;
    this.scene.add(this.fx.group, this.pieces.group, this.loot.group);
    this.loot.onPick = (k, n, it, p, id) => this.pick(k, n, it, p, id);
    this.loot.onToss = (it) => this.thrill.tossed(it);
    this.loot.onLand = (it, p) => this.thrill.landed(it, p);
    this.makeMe(0);
    this.loadMap('title', 0);
    this.warmNow();
    this.settings();
  }
  get char() {
    return this.save.chars[this.save.cls];
  }
  get isHost() {
    return !this.link || this.link.host;
  }
  /** How dangerous this place is. Guests know it as well as the host. */
  get level() {
    return this.map.def.lvl + this.tier * 8 + this.extra;
  }
  get coop() {
    return this.heroes.size > 1;
  }
  get gear(): Gear {
    return gearOf(this.char.eq, this.save.cls);
  }
  ground(x: number, z: number) {
    return heightAt(x, z);
  }
  settings() {
    const o = this.save.opts;
    this.pipe.setQuality(o.quality);
    this.pipe.setRes(o.res);
    this.snd.volume(o.music, o.sfx, o.amb);
    this.control.auto = o.auto;
    this.pipe.bright = o.bright;
    this.pipe.flashMax = o.flash;
    this.input.bind(o.keys);
    store(this.save);
  }

  // ------------------------------------------------------------------ heroes
  makeMe(id: number) {
    const old = this.me,
      h = new Hero(id, this.save.name, this.save.cls, this.gear, true, this);
    if (old) {
      h.place(old.pos.x, old.pos.z, old.face);
      this.heroes.delete(old.id);
      old.dispose();
    } else h.place(0.5, 2.5, 0.785);
    this.me = h;
    this.heroes.set(id, h);
    this.recalc(true);
  }
  recalc(full = false) {
    const h = this.me,
      s = (h.sheet = sheet(this.char, this.save.cls, this.save.brew)),
      k = h.hp / h.max,
      b = BLESSINGS[this.run?.bless ?? -1];
    if (b) {
      if (b.stat === 'hp') s.hp = Math.round(s.hp * (1 + b.n / 100));
      else if (b.stat === 'dmg') s.s.dmg *= 1 + b.n / 100;
      else s.s[b.stat] += b.n;
    }
    h.max = s.hp;
    h.lvl = this.char.lvl;
    h.hp = full ? s.hp : Math.min(s.hp, Math.max(1, Math.round(k * s.hp)));
  }
  refit() {
    this.me.gear = this.gear;
    this.me.dress(this.gear);
    this.recalc(this.mode !== 'run');
    store(this.save);
    this.link?.send(this.lookEv());
  }
  /** Put something on, wherever it came from. What was worn goes back in the bag. */
  wear(it: Item) {
    const s = this.save,
      eq = this.char.eq,
      old = eq[it.slot],
      i = s.bag.indexOf(it);
    if (!fits(it, s.cls) || old === it) return false;
    if (i >= 0) s.bag.splice(i, 1);
    if (old) s.bag.push(old);
    eq[it.slot] = it;
    growLegends(this.char);
    it.isNew = false;
    this.refit();
    const c = new THREE.Color(it.rar ? RARITY[it.rar].col : '#ffffff'),
      p = this.me.pos;
    this.fx.disc(DISC.RING, p, 1.5, 0.35, c.clone().multiplyScalar(1.6));
    this.fx.parts.burst(10 + it.rar * 6, V(p.x, p.y + 0.9, p.z), 1.4, 2.6, {
      life: 0.55,
      s0: 0.1,
      s1: 0.03,
      r: c.r * 2.4,
      g: c.g * 2.4,
      b: c.b * 2.4,
    });
    this.snd.play(
      it.slot === 'sword'
        ? 'equipweapon'
        : it.slot === 'amulet' || it.slot === 'ring'
          ? 'equipjewel'
          : it.cls === 'rogue' || it.cls === 'archer'
            ? it.v
              ? 'equipleather'
              : 'equipcloth'
            : it.cls !== 'knight' || !it.v
              ? 'equipcloth'
              : it.v === 1
                ? 'equipleather'
                : 'equipmetal',
    );
    this.onEvent('worn', it);
    return true;
  }
  wearOffer() {
    const it = this.offer;
    this.offer = null;
    if (it && this.save.bag.includes(it)) this.wear(it);
    // several good finds at once: offer the next one straight away
    this.offer = this.save.bag.filter((i) => i.isNew && i !== it && this.better(i)).sort((x, y) => score(y) - score(x))[0] ?? null;
    this.offerT = 9;
    this.onEvent('offer', this.offer);
  }
  /** Is this worth changing into? */
  better(it: Item) {
    const e = this.char.eq[it.slot];
    return fits(it, this.save.cls) && e !== it && (!e || score(it) > score(e) * 1.01);
  }
  lookEv(): LookEv {
    const h = this.me;
    return {
      t: 'look',
      p: h.id,
      name: this.save.name,
      cls: this.save.cls,
      gear: this.gear,
      lvl: this.char.lvl,
      hp: h.max,
      x: h.pos.x,
      z: h.pos.z,
    };
  }
  private mend() {
    for (const c of CLASSES) this.save.chars[c].talents = mendTalents(c, this.save.chars[c].talents);
  }
  /** Play on as another character. Only from the title screen. */
  become(s: Save) {
    this.save = s;
    this.mend();
    this.makeMe(this.me.id);
    this.settings();
  }
  swap(c: Cls) {
    if (this.save.cls === c) return;
    this.save.cls = c;
    this.makeMe(this.me.id);
    store(this.save);
    this.fx.disc(DISC.RUNE, this.me.pos, 1.8, 1, new THREE.Color(1.6, 1.2, 3));
    this.puffAt(this.me.pos, [1.6, 1, 3]);
    this.link?.send(this.lookEv());
  }
  allDown() {
    return [...this.heroes.values()].every((h) => !h.alive);
  }
  dropHero(p: number) {
    const h = this.heroes.get(p);
    if (h && h !== this.me) {
      this.puffAt(h.pos, [1.4, 1.2, 1]);
      h.dispose();
      this.heroes.delete(p);
      this.onEvent('party');
    }
  }
  /** Back to playing alone, for example when the host disappears. */
  alone() {
    for (const p of [...this.heroes.keys()]) this.dropHero(p);
    this.link = null;
    if (this.me.id) {
      this.heroes.delete(this.me.id);
      this.me.id = 0;
      this.heroes.set(0, this.me);
    }
  }

  /** The host vanished: finish the mission alone if possible, else walk home. */
  lostHost() {
    this.enemies.forEach((e) => (e.host = true));
    if (this.mode === 'run') this.travel('town');
    this.onEvent('party');
  }

  // ------------------------------------------------------------------ the one road for everything that happens
  emit(e: Ev) {
    this.apply(e);
    this.link?.send(e);
  }
  apply(e: Ev) {
    if (this.pending && e.t !== 'map' && e.t !== 'look' && e.t !== 'leave') {
      if (e.t === 'here' && e.n === this.trip) this.passage.ahead(e.p);
      this.backlog.push(e);
      return;
    }
    const find = (id: number) => this.enemies.find((o) => o.id === id),
      hero = (p: number) => this.heroes.get(p);
    switch (e.t) {
      case 'act': {
        const h = hero(e.p);
        if (h && h.alive && MOVES[e.a]) {
          h.forms[e.a] = e.n;
          h.run(e.a, MOVES[e.a](h, this, e));
          spellCast(this, h, e);
          classAct(this, h, e);
          echo(this, h, e);
        }
        break;
      }
      case 'veil': {
        const h = hero(e.p);
        if (h?.alive) veil(this, h, e.n);
        break;
      }
      case 'umbra': {
        const h = hero(e.p);
        if (h?.alive) umbra(this, h, e);
        break;
      }
      case 'fuse': {
        const h = hero(e.p);
        if (h) fuseCast(this, h, e);
        break;
      }
      case 'look': {
        if (e.p === this.me.id) break;
        const h = hero(e.p);
        if (h && h.cls === e.cls) {
          h.name = e.name;
          h.lvl = e.lvl;
          h.gear = e.gear;
          h.dress(e.gear);
        } else {
          const at = h ? h.pos.clone() : V(e.x, 0, e.z);
          h?.dispose();
          const n = new Hero(e.p, e.name, e.cls, e.gear, false, this);
          n.lvl = e.lvl;
          n.hp = n.max = e.hp;
          n.place(at.x, at.z);
          // Whoever joins a trip has to load the place first
          n.away = h ? h.away : this.mode === 'run' && !this.busy;
          this.heroes.set(e.p, n);
          if (!h) {
            if (!n.away) this.puffAt(n.pos, [1.6, 1.4, 1]);
            this.snd.play('summon', 0.6, 1.4);
            this.onEvent('toast', { t: `${e.name} joined!`, c: '#a5f56a' });
          }
        }
        this.onEvent('party');
        break;
      }
      case 'leave': {
        const h = hero(e.p);
        if (h) this.onEvent('toast', { t: `${h.name} left`, c: '#c9d0d4' });
        this.dropHero(e.p);
        break;
      }
      case 'hit': {
        if (this.isHost) this.host.hit(e);
        if (e.p !== this.me.id) {
          const o = find(e.id);
          if (o && !o.dead) {
            this.combat.impact(
              o,
              o.pos.clone().setY(o.pos.y + o.def.h * o.scale * 0.5),
              e.x,
              e.z,
              e.el,
              e.c,
              0.5,
              undefined,
              this.heroes.get(e.p),
            );
            this.pop(o.pos.clone().setY(o.pos.y + o.def.h * o.scale * 0.5), `${Math.round(e.d)}`, '#8fa3b0', 0.65);
          }
        }
        break;
      }
      case 'tick': {
        const o = find(e.id);
        if (o) this.pop(o.pos.clone().setY(o.pos.y + o.r), `${Math.max(1, Math.round(e.d))}`, e.k ? '#ff5a5a' : '#ff9a4a', 0.62);
        break;
      }
      case 'brk':
        showBreak(this, e.id);
        break;
      case 'slam':
        showSlam(this, e);
        break;
      case 'spawn':
        this.spawn(e);
        break;
      case 'haz':
        this.haz.add({ ...e.h });
        break;
      case 'cancel':
        this.haz.cancel(e.id);
        break;
      case 'trial':
        this.trial = e.d > 0 ? { x: e.x, d: e.d, end: this.time + e.d } : null;
        this.fury = e.n;
        break;
      case 'stag': {
        const o = find(e.id);
        if (o) {
          const c = V(o.pos.x, o.pos.y + 1.5, o.pos.z);
          o.body.flash(1);
          this.fx.disc(DISC.WAVE, o.pos, o.r * 4, 0.7, new THREE.Color(3, 2.3, 0.9));
          this.fx.flash(c, 12, 0.7, [5, 4, 2]);
          this.fx.parts.burst(50, c, 7, 7, {
            life: 1,
            grav: 8,
            s0: 0.14,
            s1: 0.04,
            r: 3,
            g: 2.4,
            b: 1.2,
          });
          this.snd.play('stagger');
          this.feel(0.12, 12);
          this.shock(c, 1);
          this.pop(c.setY(c.y + 1), 'STUNNED! Double damage', '#ffe08a', 1.4);
        }
        break;
      }
      case 'syn':
        this.synergy(e);
        break;
      case 'dead': {
        const o = find(e.id);
        if (o) this.kill(o, e);
        break;
      }
      case 'gone': {
        const o = find(e.id);
        if (!o) break;
        o.dead = true;
        this.enemies.splice(this.enemies.indexOf(o), 1);
        this.haz.cancel(o.id);
        this.feats.gone(o);
        o.dispose();
        break;
      }
      case 'feat':
        this.feats.feat(e);
        break;
      case 'elite':
        this.feats.elite(e);
        break;
      case 'bless':
        this.feats.bless(e);
        break;
      case 'boon':
        this.boon(e);
        break;
      case 'wave': {
        this.wave = e.n;
        this.waveMax = e.of;
        this.snd.play('horn');
        if (this.run && e.cursed) this.run.cursed++;
        this.onEvent('wave', e);
        this.host.clean = true;
        break;
      }
      case 'clear': {
        const z = this.map.def.journey?.zones[e.n];
        if (z) this.relight(V(z.x, heightAt(z.x, z.z), z.z));
        this.loot.vacuum();
        this.onEvent('clear', e.n);
        this.slowmo(0.55);
        const m = this.me;
        if (this.run) this.run.sips = Math.min(SIPS, this.run.sips + 1);
        if (!m.alive) this.rise(m, 0.5);
        else this.healMe(m.max * 0.25);
        break;
      }
      case 'zone': {
        const J = this.map.def.journey;
        this.quest.i = e.i;
        this.quest.s = e.s;
        this.wave = 0;
        for (let i = 0; i < e.i; i++) if (this.map.gate(i, false)) this.snd.play('gate', 0.8);
        if (e.s === 'do' && J?.zones[e.i].goal === 'hold') {
          const z = J.zones[e.i];
          this.ring = this.fx.disc(DISC.HOLD, V(z.x, 0, z.z), HOLD_R, 9999, new THREE.Color(1.9, 1.2, 0.42), { manual: true, arc: 0 });
        }
        this.onEvent('zone', e);
        break;
      }
      case 'side':
        this.quest.sides[e.i] = e.s + 1;
        this.onEvent('side', e);
        break;
      case 'again':
        this.toll();
        if (this.run) {
          this.run.falls = e.n;
          this.run.sips = Math.max(this.run.sips, SIPS - 1);
        }
        this.restart(e.i);
        break;
      case 'boss':
        this.bossIntro(find(e.id)!, e.q);
        break;
      case 'bossdead':
        this.bossOutro(V(e.x, heightAt(e.x, e.z), e.z));
        break;
      case 'win': {
        this.won = true;
        if (this.run) this.run.won = true;
        this.onEvent('win');
        const m = this.me;
        if (!m.alive) this.rise(m, 0.5);
        break;
      }
      case 'lose': {
        this.snd.play('die');
        this.slowmo(1.6);
        this.beaten = true;
        if (this.run) this.run.falls = e.n;
        this.learn();
        this.onEvent('lost');
        break;
      }
      case 'map': {
        this.trip = e.trip;
        // What was waiting belonged to a place we never got to
        this.backlog = [];
        this.pending = { id: e.id, tier: e.tier, re: e.re, up: e.up };
        this.onEvent('loading', MAPS[e.id]);
        this.passage.start(MAPS[e.id].colour);
        break;
      }
      case 'here': {
        const h = hero(e.p);
        if (!h?.away || e.n !== this.trip) break;
        h.away = false;
        h.place(e.x, e.z);
        if (this.passage.hidden) this.passage.ahead(e.p);
        else this.passage.emerge(h);
        this.onEvent('party');
        break;
      }
      case 'put': {
        const h = hero(e.p);
        this.cine.stop();
        if (h === this.me) this.placed = true;
        if (this.run) this.run.t = Math.max(this.run.t, e.s);
        if (h) {
          h.place(e.x, e.z);
          h.inv = 3;
          this.puffAt(h.pos, [2.4, 1.7, 0.7]);
        }
        break;
      }
      case 'prop': {
        const p = new Prop(e.id, e.k, e.x, e.z, e.s);
        this.props.push(p);
        this.scene.add(p.group);
        this.snd.play('rise', 0.5);
        break;
      }
      case 'pset': {
        const p = this.props.find((o) => o.id === e.id);
        if (p) {
          p.set(e.s);
          if (p.kind === 'chest' && e.s) this.chest(p);
          if (p.kind === 'seal' && e.s) this.snd.play('seal', 1);
          if (p.kind === 'lantern' && e.s === 1)
            this.fx.parts.burst(22, p.pos.clone().setY(1.4), 2.6, 4, {
              life: 0.7,
              s0: 0.12,
              s1: 0.03,
              r: 0.8,
              g: 3,
              b: 1,
            });
          if (p.kind === 'crystal' && e.s >= 1) {
            this.fx.flash(p.pos.clone().setY(1.4), 7, 0.6, [4, 1.2, 4]);
            this.fx.disc(DISC.WAVE, p.pos, 2.4, 0.5, new THREE.Color(3, 0.8, 3));
          }
          if (p.kind === 'grave') this.snd.play('land', 1, 0.4);
          if (p.kind === 'altar') {
            this.snd.play('roar', 0.7, 1.4);
            this.fx.flash(p.pos.clone().setY(1.5), 9, 0.7, [5, 0.6, 0.8]);
            this.pipe.hurt = 0.7;
          }
        }
        break;
      }
      case 'pdrop':
        for (const p of this.props) if ((e.k ? p.kind === e.k : p.kind !== 'beacon') && !(p.kind === 'chest' && !p.s)) p.remove();
        break;
      case 'phit': {
        this.props.find((p) => p.id === e.id)?.bump();
        this.snd.play('clank', 0.6, 1.4);
        if (this.isHost) this.host.touch(e.id, e.p);
        break;
      }
      case 'ouch': {
        const h = hero(e.p);
        this.host.clean = false;
        if (h && !h.mine) {
          h.model.hurt();
          this.pop(h.pos, `${e.d}`, '#c86a5a', 0.7);
        }
        break;
      }
      case 'down': {
        const h = hero(e.p);
        if (h) {
          h.alive = false;
          h.revive = 0;
          h.run('die', dying(h));
          this.snd.play('die', 0.7);
          if (this.run && h.mine) this.run.downs++;
          if (this.coop)
            this.onEvent('toast', {
              t: h.mine ? 'You are down. A friend can help you up.' : `${h.name} is down! Stand next to them to help.`,
              c: '#ff8a7a',
            });
        }
        break;
      }
      case 'up': {
        const h = hero(e.p);
        if (h) {
          h.end();
          h.alive = true;
          h.inv = 2;
          h.revive = 0;
          this.snd.play('level', 0.8);
          this.fx.disc(DISC.RUNE, h.pos, 1.8, 1.2, new THREE.Color(1, 3, 1.4));
          this.fx.flash(h.pos.clone().setY(1.2), 7, 0.6, [1.6, 4, 2]);
        }
        break;
      }
      case 'say':
        this.onEvent('say', { t: e.x, c: e.c });
        break;
      case 'snd':
        this.snd.play(e.n, e.v, e.k, e.x === undefined ? undefined : { x: e.x, z: e.z! });
        break;
      case 'shout': {
        const c = V(e.x, 0, e.z),
          m = this.me;
        if (Math.hypot(m.pos.x - c.x, m.pos.z - c.z) < 10 && m.alive) {
          m.buff.shout = 6;
          m.shield = Math.max(m.shield, m.max * 0.35);
          this.pop(m.pos, 'WAR CRY!', '#ffd05a', 1.1);
        }
        if (this.isHost)
          for (const o of this.enemies)
            if (!o.def.boss && o.dist(c) < 10) {
              o.taunt = e.p;
              o.tauntT = 5;
            }
        break;
      }
      case 'heal': {
        const h = hero(e.p);
        if (h && this.me.alive && this.me.pos.distanceTo(h.pos) < 8) this.healMe(this.me.max * e.k, true);
        break;
      }
      case 'emote': {
        const h = hero(e.p);
        if (h) this.onEvent('emote', { h, n: e.n });
        break;
      }
      case 'cheer': {
        const h = hero(e.p);
        if (h) this.thrill.cheer(h, e.k, e.n, e.u);
        break;
      }
      case 'home':
        if (this.isHost && (this.won || this.allDown())) this.travel('town');
        break;
    }
  }

  // ------------------------------------------------------------------ travel
  /** Leave the title screen. Alone, the camera first dives towards the fire. */
  enterTown() {
    this.me.name = this.save.name;
    store(this.save);
    if (this.link || this.quick || !this.front) this.toTown();
    else {
      this.front.view = 'leave';
      this.leaving = 0.75;
    }
  }
  private toTown() {
    this.leaving = 0;
    this.mode = 'town';
    this.link?.send(this.lookEv());
    // A host may already have sent the party somewhere else
    if (this.pending) return;
    // Whoever is in our team stands there already
    this.pending = { id: 'town', tier: 0, re: true };
    this.onEvent('loading', MAPS.town);
    this.passage.start(MAPS.town.colour);
  }
  toTitle() {
    this.run = null;
    this.mode = 'title';
    this.passage.clear();
    this.loadMap('title', 0);
    this.warmNow();
    if (this.front) this.front.view = 'menu';
    this.pipe.fade = 1;
  }
  travel(id: MapId, tier = 0) {
    if (!this.isHost || this.busy) return;
    // Falling, learning and coming back stronger is the way through a new map, so only the ones already won keep up with the hero
    const lvls = [...this.heroes.values()].map((h) => h.lvl),
      mean = lvls.reduce((a, b) => a + b, 0) / Math.max(1, lvls.length),
      up = !this.save.tiers[id] ? 0 : Math.max(0, Math.round(mean) - AHEAD - MAPS[id].lvl - tier * 8);
    this.emit({ t: 'map', id, tier, trip: this.trip + 1, up });
  }
  /** On the way to another place. */
  get busy() {
    return !!this.pending || this.passage.hidden;
  }
  /** Where the team is, for someone who joins now. */
  whereabouts(): Extract<Ev, { t: 'map' }> {
    const q = this.pending;
    if (q) return { t: 'map', id: q.id, tier: q.tier, trip: this.trip, up: q.up };
    return this.mode === 'run'
      ? { t: 'map', id: this.map.def.id, tier: this.tier, trip: this.trip, re: true, up: this.extra }
      : { t: 'map', id: 'town', tier: 0, trip: this.trip };
  }
  /** A free spot next to someone who is standing, for a hero who joins along the way. */
  beside() {
    const h = [...this.heroes.values()].find((o) => o.alive && !o.away) ?? this.me;
    return this.map.freeSpot(0.6, 1, 2.5, h.pos.x, h.pos.z);
  }
  /** What has happened on this trip so far, told again to a hero who joins along the way. */
  story(p: number, at: { x: number; z: number }): Ev[] {
    if (this.pending || this.mode !== 'run') return [];
    const q = this.quest,
      out: Ev[] = this.props
        .filter((o) => !o.gone)
        .map((o) => ({
          t: 'prop',
          id: o.id,
          k: o.kind,
          x: o.pos.x,
          z: o.pos.z,
          s: o.s,
        }));
    q.sides.forEach((s, i) => s && out.push({ t: 'side', i, s: s - 1 }));
    out.push({ t: 'zone', i: q.i, s: q.s }, ...this.host.feats.story());
    if (this.wave)
      out.push({
        t: 'wave',
        n: this.wave,
        of: this.waveMax,
        cursed: this.host.cursed,
      });
    for (const e of this.enemies)
      if (!e.dead)
        out.push({
          t: 'spawn',
          id: e.id,
          k: e.kind,
          x: e.pos.x,
          z: e.pos.z,
          l: e.lvl,
          s: e.size,
          a: e.affix,
          n: e.n,
          nd: e.nodrop,
        });
    out.push({ t: 'put', p, x: at.x, z: at.z, s: this.run?.t ?? 0 });
    if (this.bossE) out.push({ t: 'boss', id: this.bossE.id, q: true });
    if (this.fury || this.trial)
      out.push({ t: 'trial', x: this.trial?.x ?? '', d: this.trial ? Math.max(0.1, this.trial.end - this.time) : 0, n: this.fury });
    if (this.won) out.push({ t: 'win' });
    return out;
  }
  private loadMap(id: MapId, tier: number, re = false, up = 0) {
    // Somewhere else already: a walk into town that was still under way must not pull this hero back later
    this.leaving = 0;
    // Coming back to the trip we fell out of: carry on with it instead of settling up.
    const kept = re && this.mode === 'run' && this.run?.map === id && !this.run.won ? this.run : null;
    if (this.run && this.mode === 'run' && !kept) this.finish();
    this.enemies.forEach((e) => e.dispose());
    this.enemies = [];
    this.feats.clear();
    this.bossE = null;
    this.trial = null;
    this.fury = 0;
    this.props.forEach((p) => p.dispose());
    this.props = [];
    this.haz.clear();
    this.combat.clear();
    for (const h of this.heroes.values()) banishAll(this, h);
    this.loot.clear();
    this.thrill.clear();
    this.pieces.clear();
    this.waves.forEach((w) => w.r?.mesh.removeFromParent());
    this.waves = [];
    this.jobs = [];
    this.pops = [];
    this.life?.dispose();
    this.life = null;
    this.cine.stop();
    this.front?.dispose();
    this.front = null;
    this.fx.reset();
    this.fx.sweep();
    this.map?.dispose();
    this.map = new GameMap(MAPS[id], this.pipe, this.mobile);
    this.fx.lamps = this.map.lamps;
    this.fx.eye = this.pipe.target;
    this.scene.add(this.map.group);
    if (id !== 'town' && id !== 'title') prepare([...MAPS[id].foes.map((f) => f[0]), 'core', MAPS[id].boss, `nest_${id}`]);
    this.tier = tier;
    this.extra = up;
    this.wave = 0;
    this.ring = null;
    this.quest = {
      i: 0,
      s: 'go',
      sides: (MAPS[id].journey?.sides ?? []).map(() => 0),
    };
    this.won = false;
    this.slow = this.stop = 0;
    this.pipe.low = 0;
    this.pipe.hurt = 0;
    const town = id === 'town',
      me = this.me,
      from = town ? { x: 0, z: 0 } : this.entry(0);
    me.model.group.visible = id !== 'title';
    if (id === 'title')
      this.front = new TitleScene(
        this.scene,
        this.fx,
        (c) => {
          const eq = this.save.chars[c].eq;
          return {
            gear: gearOf(eq, c),
            key: Object.values(eq)
              .map((i) => i?.id)
              .join(),
          };
        },
        this.mobile,
      );
    else TitleScene.reset(this.pipe);
    this.snd.boss = false;
    if (this.mode !== 'title') this.mode = town ? 'town' : 'run';
    // The same order on every machine, so nobody comes out on top of somebody else
    [...this.heroes.values()]
      .sort((a, b) => a.id - b.id)
      .forEach((h, i) => {
        const a = i * 1.57;
        h.end();
        h.alive = true;
        h.place(
          town ? 1.6 + Math.cos(a) * i : from.x + Math.cos(a) * Math.min(1, i) * 1.4 + 1.6,
          town ? 4.8 + Math.sin(a) * i : from.z + Math.sin(a) * Math.min(1, i) * 1.4 + 1.6,
          0.785,
        );
        h.inv = 0;
      });
    me.shield = 0;
    me.ult = town ? 0 : me.ult;
    me.phoenix = true;
    me.style = me.best = 0;
    me.cd = {};
    me.flow = 0;
    for (const k in me.buff) (me.buff as Record<string, number>)[k] = 0;
    this.recalc(true);
    this.camAt.copy(me.pos).setY(0.75);
    this.pipe.target.copy(this.camAt);
    if (town) {
      this.host.phase = 'off';
      this.life = new TownLife(this.scene, this.map, this.fx, this.snd, this.mobile, this.save.unlocked);
    } else if (id !== 'title') {
      this.run = kept ?? {
        map: id,
        tier,
        t: 0,
        kills: 0,
        hurt: 0,
        downs: 0,
        style: 0,
        syn: 0,
        perfect: 0,
        gold: 0,
        xp: 0,
        mats: 0,
        goods: {},
        found: [],
        lvl0: this.char.lvl,
        won: false,
        cursed: 0,
        falls: 0,
        lost: 0,
        sips: SIPS,
      };
      if (!kept) powerReset();
      else this.recalc();
      if (this.isHost) this.host.start(tier);
    }
  }
  /** Behind the curtain: leave the old place for good and build the next. */
  enter() {
    const q = this.pending;
    if (!q) return;
    this.pending = null;
    this.passage.clear();
    this.loadMap(q.id, q.tier, q.re, q.up);
    // The rest of the team is somewhere in the tunnel until they say otherwise. Those we join are here already.
    for (const h of this.heroes.values()) h.away = h === this.me || !q.re;
    this.placed = false;
    const b = this.backlog;
    this.backlog = [];
    b.forEach((e) => this.apply(e));
  }
  /** Everything is built. The curtain is still closed. */
  settled() {
    this.onEvent('map', this.map.def);
  }
  /** The curtain opens. Returns true if the team was already on its way and we were put down beside them. */
  arrive() {
    const me = this.me,
      d = this.map.def;
    let joined = this.placed;
    // While we were under way the others moved on
    for (const h of this.heroes.values()) if (h !== me && !h.away) h.place(h.heard.x, h.heard.z);
    if (this.mode === 'run' && !joined) {
      const near = [...this.heroes.values()]
        .filter((h) => h !== me && h.alive && !h.away)
        .sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0];
      if (near && near.pos.distanceTo(me.pos) > 14) {
        const p = this.map.freeSpot(0.6, 1, 2.5, near.pos.x, near.pos.z);
        me.place(p.x, p.z);
        joined = true;
      }
    }
    this.camAt.copy(me.pos).setY(me.pos.y * 0.5 + 0.75);
    this.pipe.target.copy(this.camAt);
    this.link?.send({ t: 'here', p: me.id, x: me.pos.x, z: me.pos.z, n: this.trip });
    if (this.mode === 'run' && !this.quick) {
      if (!joined) this.overture();
      else this.onEvent('card', { t: d.name, s: d.sub, k: 'map', c: d.colour, n: TIER_NAME(this.tier) });
    }
    return joined;
  }
  /** Everything stops where it is, on the way out of a place. */
  halt() {
    this.cine.stop();
    this.slow = this.stop = 0;
    if (this.near) {
      this.near = null;
      this.onEvent('near', null);
    }
    for (const h of this.heroes.values()) h.end();
    if (!this.front) this.cineZoom(this.mode === 'town' ? 0.98 : 1.12, 1.2);
  }
  /** Put down in the middle of a trip by the host, so there is no way in to show. */
  private placed = false;
  private warmNow() {
    for (const _ of this.warm(false));
    this.settled();
  }
  /** Everything this map can throw at the player, drawn once behind the curtain. Goes on when the shaders are ready. */
  *warm(wait = true): Generator<void, void, void> {
    const d = this.map.def,
      at = this.me.pos.clone(),
      box = new THREE.Group(),
      trail = new Ribbon(),
      mobs = [...new Set(['core', ...d.foes.map((f) => f[0]), d.boss, ...(HELP[d.boss] ?? []), `nest_${d.id}`])]
        .filter((k) => ENEMIES[k])
        .map((k) => new Enemy(k, at.x, at.z, 1, 1)),
      done = this.fx.samples(at);
    const door = Portal.sample(new THREE.Color(1, 1, 1));
    door.position.copy(at);
    box.add(trail.mesh, door, ...mobs.map((m) => m.body.mesh));
    this.fx.splat.flush(this.pipe.renderer, 1);
    try {
      if (wait) {
        this.pipe.request(this.scene, box);
        // Drawing with a shader that is not ready stops the whole graphics chip, and the curtain with it
        for (let i = 0; i < 600 && !this.pipe.ready; i++) yield;
      }
      this.pipe.warm(this.scene, box);
    } finally {
      done();
      door.material.dispose();
      mobs.forEach((m) => m.dispose());
      trail.mesh.geometry.dispose();
      (trail.mesh.material as THREE.Material).dispose();
    }
  }
  /** Where the heroes stand when place i begins: at its start, or at the way in after a defeat. */
  private entry(i: number) {
    const J = this.map.def.journey;
    if (!J || !i) return J ? J.zones[0] : { x: 0, z: 0 };
    const pts = J.paths[i - 1].pts;
    return { x: pts[5][0], z: pts[5][1] };
  }
  private restart(i: number) {
    this.enemies.forEach((e) => e.dispose());
    this.enemies = [];
    this.feats.clear();
    this.bossE = null;
    this.trial = null;
    this.fury = 0;
    this.snd.boss = false;
    this.haz.clear();
    this.combat.clear();
    for (const h of this.heroes.values()) banishAll(this, h);
    this.fx.reset();
    this.ring = null;
    this.props = this.props.filter((p) => {
      if (p.kind === 'beacon' || ((p.kind === 'chest' || p.kind === 'cache') && !p.s)) return true;
      p.dispose();
      return false;
    });
    this.map.gate(this.map.gates.length - 1, false);
    this.quest.i = i;
    this.quest.s = 'go';
    this.quest.sides = this.quest.sides.map((s) => (s === 1 ? 0 : s));
    this.wave = 0;
    this.slow = this.stop = 0;
    const at = this.entry(i);
    [...this.heroes.values()].forEach((h, k) => {
      h.end();
      h.alive = true;
      h.revive = 0;
      h.place(at.x + (k ? Math.cos(k * 1.57) * 1.3 : 0.9), at.z + (k ? Math.sin(k * 1.57) * 1.3 : 0.9), 0.785);
      h.inv = 2;
      this.puffAt(h.pos, [2.4, 1.7, 0.7]);
    });
    this.me.hp = this.me.max;
    this.me.phoenix = true;
    this.camAt.copy(this.me.pos).setY(0.75);
    this.pipe.target.copy(this.camAt);
    this.pipe.fade = 1;
    this.snd.play('level', 0.7);
    this.onEvent('zone', { t: 'zone', i, s: 'go' });
  }
  /** Try the place that beat us once more, with everything found so far. */
  retry() {
    if (this.isHost) this.host.again();
  }
  /** A lantern takes flame, and the light rolls out over the place it belongs to. */
  private relight(p: THREE.Vector3) {
    if (this.ring) {
      this.fx.endDisc(this.ring, 0.6);
      this.ring = null;
    }
    const c = p.clone().setY(p.y + 2.1);
    this.fx.flash(c, 15, 1.4, [5, 3.4, 1.4]);
    this.fx.disc(DISC.WAVE, p, 13, 1.5, new THREE.Color(2.6, 1.8, 0.7));
    this.fx.disc(DISC.WAVE, p, 7, 1, new THREE.Color(3, 2.2, 1));
    this.fx.parts.burst(60, c, 5, 7, {
      life: 1.6,
      grav: 5,
      drag: 0.7,
      s0: 0.14,
      s1: 0.03,
      r: 3,
      g: 2.1,
      b: 0.8,
    });
    this.snd.play('level', 0.9, 0.8);
    this.shake(6);
    const b = this.fx.beam(new THREE.Color(2.2, 1.5, 0.6));
    b.position.copy(p);
    let t = 0;
    this.jobs.push((dt) => {
      t += dt;
      b.scale.set(2.2 * Math.min(1, t * 6), 18, 1);
      b.material.uniforms.uK.value = Math.max(0, 1.2 - t * 0.55);
      if (t < 2.2) return true;
      this.fx.drop({ m: b });
      return false;
    });
  }
  /** The camera takes in the way ahead and comes back to the heroes. */
  private overture() {
    const d = this.map.def,
      me = this.me,
      z0 = d.journey?.zones[1] ?? {
        x: -this.map.R * 0.62,
        z: -this.map.R * 0.62,
      },
      far = V(z0.x - me.pos.x, 0, z0.z - me.pos.z),
      land = V(me.pos.x, 1.4, me.pos.z).add(far.setLength(Math.min(15, far.length()))),
      here = V(me.pos.x, me.pos.y * 0.5 + 0.9, me.pos.z),
      some = here.clone().lerp(land, 0.72);
    this.onEvent('card', {
      t: d.name,
      s: d.sub,
      k: 'map',
      c: d.colour,
      n: TIER_NAME(this.tier),
    });
    this.cine.play(
      [
        { T: 1.15, from: here, to: here, zoom: [1.3, 1.16], pitch: [0.55, 0.52], yaw: [0.785, 0.8] },
        { T: 1.6, from: here, to: some, zoom: [1.16, 1.1], pitch: [0.52, 0.44], yaw: [0.8, 0.9] },
        { T: 1.1, from: some, to: here, zoom: [1.1, 1.05], pitch: [0.44, 0.6283], yaw: [0.9, 0.785] },
      ],
      () => this.onEvent('say', { t: d.story, c: '#e8dfc8' }),
    );
  }
  private bossIntro(e: Enemy, quiet = false) {
    if (!e) return;
    const d = this.map.def,
      p = V(e.pos.x, 1.4, e.pos.z);
    this.bossE = e;
    this.bossY = 0;
    // The way back closes. Anyone still on the road is pulled in, so nobody stands outside.
    this.map.gate(this.map.gates.length - 1, true);
    const m = this.me,
      L = Math.hypot(m.pos.x, m.pos.z),
      In = this.map.R - 3;
    if (L > In) {
      m.place((m.pos.x / L) * In, (m.pos.z / L) * In, Math.atan2(-m.pos.x, -m.pos.z));
      this.puffAt(m.pos, TINT(d.colour));
    }
    e.body.mesh.visible = false;
    this.snd.play('horn', 1, 0.6);
    this.snd.boss = true;
    if (this.quick || quiet) {
      e.body.mesh.visible = true;
      this.onEvent('boss', d);
      return;
    }
    let t = 0,
      hit = false;
    this.jobs.push((dt) => {
      t += dt;
      const u = clamp((t - 1.0) / 0.45, 0, 1);
      e.body.mesh.visible = t > 1.0;
      this.bossY = (1 - u * u) * 9;
      if (t < 1 && Math.random() < dt * 60) {
        const a = rnd(6.28),
          r = rnd(1, 3.4);
        this.fx.parts.add({
          x: p.x + Math.cos(a) * r,
          y: heightAt(p.x, p.z),
          z: p.z + Math.sin(a) * r,
          vx: -Math.cos(a) * 2,
          vz: -Math.sin(a) * 2,
          vy: rnd(1, 5),
          life: 0.9,
          s0: 0.14,
          s1: 0.03,
          ...rgb(TINT(d.colour)),
        });
      }
      if (u >= 1 && !hit) {
        hit = true;
        this.bossY = 0;
        this.combat.boom(p, 4.5, 'phys', 1.6);
        this.shake(22);
        this.snd.play('doom', 0.8);
        this.fx.disc(DISC.WAVE, p, 9, 1, new THREE.Color(...TINT(d.colour)));
        this.fx.flash(p, 14, 0.9, scale(TINT(d.colour), 1.6));
        e.act('roar', 0.6);
        this.combat.later(0.35, () => {
          this.snd.play('b_roar', 1, 0.6);
          this.shock(p, 1);
          this.shake(10);
        });
        this.onEvent('card', {
          t: d.bossName,
          s: d.bossSub,
          k: 'boss',
          c: d.colour,
        });
      }
      return t < 2;
    });
    this.cine.play(
      [
        {
          T: 1.05,
          from: this.pipe.target.clone(),
          to: p,
          zoom: [1, 1.22],
          yaw: [0.785, 0.72],
        },
        {
          T: 2.5,
          from: p,
          to: p.clone().setY(1.9),
          zoom: [0.98, 1.3],
          yaw: [0.72, 0.98],
          pitch: [0.52, 0.42],
        },
      ],
      () => {
        this.onEvent('boss', d);
        this.onEvent('say', { t: d.hint, c: d.colour });
      },
    );
  }
  private bossOutro(p: THREE.Vector3) {
    const d = this.map.def,
      c = TINT(d.colour),
      at = p.clone().setY(p.y + 1.6);
    this.snd.boss = false;
    this.haz.clear();
    this.slowmo(2.4);
    this.pipe.flash = 0.9;
    this.shake(26);
    this.shock(at, 1.6);
    this.snd.play('doom', 0.7);
    this.snd.play('b_die');
    this.fx.disc(DISC.CRACK, p, 5, 9, new THREE.Color(...c));
    this.fx.disc(DISC.WAVE, p, 12, 1.2, new THREE.Color(...c));
    for (let i = 0; i < 6; i++)
      this.combat.later(i * 0.16, () => {
        this.fx.flash(at.clone().add(V(rnd(-1.5, 1.5), rnd(-1, 1), rnd(-1.5, 1.5))), 8, 0.4, scale(c, 0.7));
        this.fx.parts.burst(26, at, 8, 9, {
          life: 1.3,
          grav: 7,
          drag: 0.8,
          s0: 0.16,
          s1: 0.03,
          stretch: 0.1,
          ...rgb(c),
        });
        this.snd.play('boom', 0.6, 1.2 - i * 0.08);
      });
    this.combat.later(1.3, () => this.snd.play('victory'));
    const b = this.fx.beam(new THREE.Color(d.colour));
    b.position.copy(p);
    let t = 0;
    this.jobs.push((dt) => {
      t += dt;
      b.scale.set(3.4 * Math.min(1, t * 5), 20, 1);
      b.material.uniforms.uK.value = Math.max(0, 1.3 - t * 0.55);
      if (t < 2.4) return true;
      this.fx.drop({ m: b });
      return false;
    });
    if (!this.quick)
      this.cine.play([
        {
          T: 1.5,
          from: this.pipe.target.clone().lerp(at, 0.6),
          to: at,
          zoom: [1.1, 1.4],
          yaw: [0.785, 1.15],
          pitch: [0.58, 0.44],
        },
        {
          T: 1.7,
          from: at,
          to: V(p.x, 0.9, p.z),
          zoom: [1.4, 1.05],
          yaw: [1.15, 0.785],
          pitch: [0.44, 0.6283],
          at: () =>
            this.onEvent('card', {
              t: 'Victory',
              s: `${d.bossName} is defeated`,
              k: 'win',
              c: '#ffd86a',
            }),
        },
      ]);
  }

  // ------------------------------------------------------------------ enemies
  private spawn(v: Extract<Ev, { t: 'spawn' }>) {
    const e = new Enemy(v.k, v.x, v.z, v.l, v.n, v.s, v.a);
    e.id = v.id;
    e.host = this.isHost;
    e.nodrop = !!v.nd;
    this.enemies.push(e);
    this.scene.add(e.body.mesh);
    if (v.fx !== undefined && this.isHost && ENEMIES[v.k].jelly) e.leap(v.fx, v.fz!, 0.9);
    if (!e.def.boss && !e.def.jelly) {
      const c = new THREE.Color(e.def.goo);
      this.fx.disc(DISC.RUNE, e.pos, 0.9, 0.8, c.clone().multiplyScalar(1.6));
      this.fx.parts.burst(9, e.pos, 1.2, 2.2, {
        shape: SHAPE.PUFF,
        add: 0.2,
        life: 0.7,
        s0: 0.4,
        s1: 1,
        r: c.r * 0.35,
        g: c.g * 0.35,
        b: c.b * 0.35,
        a: 0.6,
      });
    }
  }
  private kill(e: Enemy, v: Extract<Ev, { t: 'dead' }>) {
    e.dead = true;
    this.enemies.splice(this.enemies.indexOf(e), 1);
    this.haz.cancel(e.id);
    this.feats.lost(e);
    const c = V(e.pos.x, e.pos.y + Math.min(1.6, e.def.h * e.scale * 0.5), e.pos.z),
      goo = new THREE.Color(e.def.goo),
      wet = e.def.gore === 'goo' || e.def.gore === 'spore' || e.def.gore === 'void',
      side = V(v.z, 0, -v.x),
      n = (
        v.cut === 'v'
          ? side.clone().add(V(0, rnd(-0.15, 0.15), 0))
          : v.cut === 'h'
            ? V(v.x * 0.25 + rnd(-0.2, 0.2), 1, v.z * 0.25 + rnd(-0.2, 0.2))
            : side
                .clone()
                .multiplyScalar(0.8)
                .add(V(0, 0.75, 0))
      ).normalize(),
      boss = !!e.def.boss;
    // What dies from a heavy or a critical blow flies further
    const blow = v.p === this.me.id && this.time - e.blowAt < 0.35 ? e.blow : 0,
      force = v.f * (1 + blow * 0.7);
    e.hidden = false;
    e.body.mesh.visible = true;
    if (e.body instanceof Jelly)
      this.pieces.cut(e.body, e.r, goo, n, v.x, v.z, force * 0.6, boss ? 4 : blow > 0.8 || e.r > 0.5 || Math.random() < 0.45 ? 2 : 1);
    else if (e.body instanceof Jointed)
      this.pieces.shatter(e.body, e.scale, goo, v.x, v.z, force * 0.7, wet, boss ? 16 : this.mobile ? 5 : 8);
    deathBurst(this.fx, this.pipe.view, c, e.r, goo, wet, v.x, v.z, n, this.mobile ? 0.65 : 1);
    this.snd.play(e.def.gore === 'bone' ? 'bones' : e.def.gore === 'magma' ? 'land' : 'splat', 0.9, 0.9 / (0.45 + e.r), e.pos);
    e.dispose();
    if (boss) this.bossE = null;
    if (v.eat) return;
    const me = this.me,
      mine = v.p === me.id,
      S = me.sheet,
      p = e.pos.clone();
    if (this.run) this.run.kills++;
    this.save.kills++;
    deed(this, 'kill');
    this.thrill.kill(e, p, mine, blow, v.x, v.z);
    if (!e.nodrop || boss) this.reward(e);
    if (mine) {
      this.gainUlt(2.2);
      this.gainStyle(2.4 + Math.min(4, this.streak * 0.25));
      if (S.t('blood')) me.buff.blood = 4;
      talentKill(this, me, e, p);
      classKill(this, me, e, p);
      powerKill(this, me, e, p);
      this.feel(e.affix ? 0.09 : 0.035, e.affix ? 9 : 3);
      this.kick(v.x, v.z, Math.min(9, v.f + 1));
      const boom = (r: number, hit: Hit) =>
        this.combat.later(0.09, () => {
          this.combat.boom(p, r, hit.el, 0.6);
          this.combat.blast(me, p.x, p.z, r, hit);
        });
      if (S.uniq.has('fire'))
        boom(2.8, {
          mul: 2.2,
          el: 'fire',
          kb: 6,
          power: true,
          quiet: true,
          st: { burn: 2.5 },
        });
      if (S.uniq.has('crown')) slime(this, me, p);
    }
    if (v.b === me.id && S.t('wildfire') && v.b)
      this.combat.later(0.12, () => {
        this.combat.boom(p, 2.2, 'fire', 0.5);
        this.combat.blast(me, p.x, p.z, 2.2, {
          mul: 0.35,
          el: 'fire',
          kb: 3,
          power: true,
          quiet: true,
          st: { burn: 3 },
        });
      });
  }
  private synergy(v: Extract<Ev, { t: 'syn' }>) {
    const e = this.enemies.find((o) => o.id === v.id),
      S = SYNERGY[v.s],
      team = v.p !== v.q,
      me = this.me,
      in2 = v.p === me.id || v.q === me.id;
    if (!e) return;
    const c = V(e.pos.x, e.pos.y + 0.8, e.pos.z),
      col = new THREE.Color(S.col),
      el = ({ knus: 'ice', deton: 'fire', over: 'arc', gjennom: 'arcane' } as const)[v.s],
      // A frozen crowd can go off all at once. The words only need to be read a couple of times.
      fresh = this.pops.filter((o) => o.txt === S.name && o.t < 0.5).length;
    if (v.s !== 'over') this.combat.boom(c, v.s === 'gjennom' ? 1.8 : 2.7, el, 1);
    else {
      let a = c.clone();
      for (const [id] of v.hits) {
        const o = this.enemies.find((w) => w.id === id);
        if (o && o !== e) {
          const b = V(o.pos.x, o.pos.y + 0.7, o.pos.z);
          this.combat.bolt(a, b);
          a = b;
        }
      }
      this.fx.flash(c, 7, 0.35, [2, 2.4, 6]);
    }
    if (v.s === 'knus')
      this.fx.parts.burst(26, c, 6, 6, {
        life: 0.8,
        grav: 14,
        s0: 0.2,
        s1: 0.08,
        spin: 9,
        r: 1.3,
        g: 2.5,
        b: 3.2,
        ground: true,
      });
    for (const [id, d] of v.hits) {
      const o = this.enemies.find((w) => w.id === id);
      if (o) {
        o.body.flash(1);
        if (o === e || fresh < 1) this.pop(V(o.pos.x, o.pos.y + 1, o.pos.z), `${d}`, S.col, o === e ? 1.7 : 1.15);
      }
    }
    if (fresh < 2) this.pop(c.clone().setY(c.y + 1.4), S.name, S.col, team ? 1.7 : 1.35, 1.1);
    if (team) {
      if (fresh < 1) this.pop(c.clone().setY(c.y + 2.2), 'TEAMWORK!', '#ffe08a', 1.5, 1.2);
      this.fx.disc(DISC.RING, e.pos, 4.4, 0.5, col.clone().multiplyScalar(2.4));
    }
    this.snd.play('syn', team ? 1 : 0.8, v.s === 'knus' ? 1.2 : v.s === 'deton' ? 0.8 : 1);
    if (in2) {
      this.gainUlt(team ? 8 : 4.5);
      this.gainStyle(team ? 12 : 7);
      this.feel(0.05, 6);
      if (this.run) this.run.syn++;
    }
    if (v.p === me.id && me.sheet.uniq.has('bond')) this.emit({ t: 'heal', p: me.id, k: 0.06 });
  }

  // ------------------------------------------------------------------ loot and progress
  /** Legendaries this player already has, worn or packed away. */
  private owned() {
    const s = this.save;
    return new Set([...s.bag, ...CLASSES.flatMap((c) => Object.values(s.chars[c].eq))].flatMap((i) => i?.uniq ?? []));
  }
  /** Finds are few, so each should be worth stopping for: something new to try, or better than what is worn. */
  private roll(o: Partial<RollOpts> = {}, luck = 0) {
    const cls = this.save.cls,
      eq = this.char.eq,
      lvl = Math.max(1, Math.round((this.host.level + this.char.lvl) / 2)),
      k = luck + styleOf(this.me.style) * 0.05 + this.tier * 0.3 + (this.heroes.size - 1) * 0.05,
      opts: RollOpts = {
        cls,
        slots: this.wanted(),
        owned: this.owned(),
        minRar: 1,
        ...o,
      };
    let it = rollItem(lvl, k, opts);
    // Another go at something useful, but never at something rarer
    opts.minRar = opts.maxRar = it.rar;
    for (let i = 0; i < 4; i++) {
      const w = eq[it.slot];
      if (!w || it.uniq || it.set || (it.pow && it.pow.id !== w.pow?.id) || score(it) > score(w)) break;
      it = rollItem(lvl, k, opts);
    }
    return it;
  }
  /** Empty slots come first, then the ones with the weakest or oldest gear. */
  private wanted(): Slot[] {
    const eq = this.char.eq,
      best = Math.max(...SLOTS.map((k) => eq[k]?.lvl ?? 0));
    return [...SLOTS, 'sword' as const].flatMap((k) => {
      const i = eq[k];
      return Array<Slot>(!i ? 4 : i.rar < 2 || best - i.lvl > 3 ? 2 : 1).fill(k);
    });
  }
  /** A piece from this land's set, one the hero lacks if there is any. */
  private setPiece() {
    const id = setOf(this.map.def.id)!,
      s = this.save,
      has = [...s.bag.filter((i) => fits(i, s.cls)), ...Object.values(this.char.eq)].filter((i) => i?.set === id).map((i) => i!.slot),
      left = SETS[id].slots.filter((k) => !has.includes(k));
    return this.roll({
      set: id,
      slot: pick(left.length ? left : SETS[id].slots),
    });
  }
  /**
   * The one thing a boss leaves behind. Each win without a legendary makes the next one likelier, so a hero sees about
   * two on the way through all ten lands. The boss's own comes first.
   */
  private prize(id: Land) {
    const s = this.save,
      dry = s.dry ?? 0;
    s.dry = dry + 1;
    if (Math.random() < 0.05 + dry * 0.03 + this.tier * 0.04) {
      s.dry = 0;
      const own = (Object.keys(UNIQUE) as Unique[]).find((u) => UNIQUE[u].boss === id);
      return this.roll(own && !this.owned().has(own) ? { uniq: own } : { minRar: 4, boss: id, slots: undefined });
    }
    return Math.random() < 0.4 + this.tier * 0.1 ? this.setPiece() : this.roll({ minRar: 2, maxRar: 3 });
  }
  private good(tier: 0 | 1 | 2, at: THREE.Vector3, n = 1, up = 1) {
    const haul = HAUL[this.map.def.id as Land];
    if (haul) this.loot.drop('good', at, n, undefined, this.save.cls, up, haul[tier]);
  }
  private reward(e: Enemy) {
    const L = e.def.loot * (e.affix ? 4 : 1) * (this.run?.cursed && this.host.phase !== 'boss' ? 1.25 : 1),
      p = e.pos,
      l = this.loot,
      w = this.map.def.lvl + this.tier * 6,
      boss = !!e.def.boss,
      c = this.save.cls,
      id = this.map.def.id as Land,
      up = boss ? 1.5 : 1,
      more = 1 + (this.me.sheet.pow.trophy ?? 0) / 100;
    for (let i = 0; i < Math.min(Math.floor(rnd(0.2, 1.3) * L) + (e.kind === 'gold' ? 8 : 0), 20); i++)
      l.drop('coin', p, Math.ceil(rnd(1, 2.6) * (1 + w * 0.1)), undefined, c, up);
    if (Math.random() < 0.17 * L) l.drop('gel', p, L > 5 ? 3 : 1);
    if (Math.random() < 0.03 * L) l.drop('core', p, boss ? 3 : 1);
    if (Math.random() < 0.05 * L) l.drop('herb', p, boss ? 3 : 1);
    if (Math.random() < (this.me.hp < this.me.max * 0.45 ? 0.18 : 0.045) * Math.min(L, 4)) l.drop('heart', p);
    if (boss) {
      this.good(2, p, 1 + this.tier, up);
      for (let i = 0; i < 3; i++) this.good(1, p, 1, up);
      this.thrill.gift(this.prize(id), p, up);
    } else {
      if (Math.random() < 0.08 * Math.min(L, 4) * more) this.good(0, p);
      if (Math.random() < (e.affix ? 0.2 : e.kind === 'gold' ? 1 : 0.008) * more) this.good(1, p);
      // the first things to wear come at fixed kills, one at a time
      const first = FIRST_FINDS[this.save.kills],
        gift = first && !this.char.eq[first] ? first : null;
      if (gift) l.drop('item', p, 1, this.roll({ slot: gift, minRar: 0 }), c);
      else if (Math.random() < (e.affix ? 0.045 : e.kind === 'gold' ? 0.15 : 0)) l.drop('item', p, 1, this.roll({}, e.affix ? 0.8 : 0), c);
    }
    this.gainXp(Math.round(e.def.xp * (e.affix ? 3 : 1) * (1 + (e.lvl - 1) * 0.14)));
  }
  /** What the first deeds lead up to. On a trip it falls at the hero's feet, at home it goes in the bag. */
  gift(k: 'weapon' | 'armor') {
    const s = this.save,
      it = this.roll(
        k === 'weapon' ? { slot: 'sword', minRar: 2, maxRar: 2 } : { slots: ['helm', 'chest', 'legs', 'boots'], minRar: 3, maxRar: 3 },
        1,
      );
    if (this.mode === 'run' && this.run && !this.run.won) {
      this.combat.later(0.8, () => this.loot.drop('item', this.me.pos.clone(), 1, it, s.cls, 1.35));
      return;
    }
    it.isNew = true;
    s.bag.push(it);
    if (this.run) this.run.found.push(it);
    this.onEvent('loot', it);
  }
  /** The reward of a surprise. Mostly gold and things to sell: something to wear is as rare here as anywhere else. */
  private boon(v: Extract<Ev, { t: 'boon' }>) {
    const at = V(v.x, heightAt(v.x, v.z) + 0.5, v.z),
      c = this.save.cls,
      w = this.map.def.lvl + this.tier * 6,
      coins = (n: number, k = 1) => {
        for (let i = 0; i < n; i++)
          this.combat.later(n > 4 ? i * 0.04 : 0, () =>
            this.loot.drop('coin', at, Math.ceil(rnd(1.5, 3) * k * (1 + w * 0.11)), undefined, c, 1.2),
          );
      },
      find = (chance: number, luck: number) => {
        if (Math.random() < chance) this.combat.later(0.7, () => this.loot.drop('item', at, 1, this.roll({ maxRar: 3 }, luck), c, 1.35));
      };
    if (v.k === 'wisp') {
      this.snd.play('wisp', 0.9, 0.85 + v.n * 0.07);
      this.fx.flash(at, 4, 0.4, [1.6, 3, 4]);
      this.fx.parts.burst(14, at, 2, 4, { life: 0.6, s0: 0.12, s1: 0.03, r: 1.2, g: 2.4, b: 3.2 });
      this.me.buff.haste = Math.max(this.me.buff.haste, 1.6);
      return coins(1);
    }
    if (v.k === 'spill') return coins(2);
    if (v.k === 'star') {
      if (Math.random() < 0.5) coins(1, 1.4);
      return;
    }
    if (v.k === 'elite') {
      coins(14, 1.3);
      this.good(1, at, 1, 1.3);
      this.good(0, at, 2, 1.3);
      this.loot.drop('heart', at);
      find(0.25, 0.7);
      this.gainXp(v.n);
      return;
    }
    if (v.k === 'secret') {
      this.snd.play('secret', 1);
      this.onEvent('feat', { t: 'A hidden hoard', s: 'Somebody meant to come back for this', c: '#ffe08a' });
      this.fx.parts.burst(26, at, 3, 6, { life: 0.8, grav: 13, s0: 0.2, s1: 0.1, spin: 8, r: 0.4, g: 0.28, b: 0.16, ground: true });
    }
    this.fx.flash(at, 8, 0.9, [5, 3.8, 1.4]);
    coins(v.k === 'stars' ? 5 : 9, 1.2);
    this.good(v.k === 'secret' || Math.random() < 0.5 ? 1 : 0, at, 1, 1.3);
    this.good(0, at, 1, 1.3);
    find(0.06, 0.4);
  }
  private chest(p: Prop) {
    const at = p.pos.clone().setY(p.pos.y + 0.5),
      c = this.save.cls,
      w = this.map.def.lvl;
    this.snd.play('chest');
    deed(this, 'chest');
    this.fx.flash(at, 9, 1, [5, 3.8, 1.4]);
    this.fx.disc(DISC.WAVE, p.pos, 3.4, 0.7, new THREE.Color(3, 2.2, 0.7));
    this.fx.parts.burst(44, at, 3, 9, {
      life: 1.2,
      grav: 9,
      s0: 0.12,
      s1: 0.04,
      r: 3,
      g: 2.2,
      b: 0.8,
    });
    this.feel(0.05, 5);
    for (let i = 0; i < 10; i++)
      this.combat.later(i * 0.05, () => {
        this.loot.drop('coin', at, Math.ceil(rnd(2, 4) * (1 + w * 0.12)), undefined, c, 1.3);
        this.snd.play('coin', 0.4, 0.8 + i * 0.05);
      });
    for (let i = 0; i < 3; i++) this.combat.later(0.4 + i * 0.12, () => this.good(i ? 0 : 1, at, i ? 2 : 1, 1.3));
    if (this.won || Math.random() < 0.3)
      this.combat.later(0.9, () => {
        this.loot.drop('item', at, 1, this.roll({ maxRar: 3 }, this.won ? 0.8 : 0.4), c, 1.35);
        this.snd.play('mat', 0.8, 1.2);
      });
  }
  gainXp(n: number) {
    const c = this.char,
      was = { lvl: c.lvl, hp: this.me.max, dmg: this.me.sheet.s.dmg };
    c.xp += n;
    if (this.run) this.run.xp += n;
    while (c.xp >= xpNeed(c.lvl)) {
      c.xp -= xpNeed(c.lvl);
      c.lvl++;
      growLegends(c);
      this.recalc(true);
      // the ultimate wakes ready to be tried
      if (c.lvl === SLOT_AT[3] && this.save.early && !this.save.unlocked) this.me.ult = 100;
    }
    if (c.lvl > was.lvl) this.thrill.level(was.lvl, c.lvl, this.me.max - was.hp, this.me.sheet.s.dmg - was.dmg);
  }
  private pick(k: DropKind, n: number, it: Item | undefined, p: THREE.Vector3, id = '') {
    const s = this.save,
      r = this.run;
    if (it) {
      it.isNew = true;
      r?.found.push(it);
      const bare = !this.char.eq[it.slot] && fits(it, s.cls);
      if (bare) this.wear(it);
      else if (s.bag.length >= BAG) {
        const v = sellPrice(it);
        s.gold += v;
        this.onEvent('toast', {
          t: `Your bag is full. ${it.name} sold for ${v} gold.`,
          c: '#ff8a7a',
        });
      } else s.bag.push(it);
      this.snd.play('item', 1, 0.9 + it.rar * 0.1);
      this.onEvent('loot', it);
      this.thrill.got(it);
      if (!bare && s.bag.includes(it) && this.better(it)) {
        // the best find wins if several land at once
        if (!this.offer || this.offer.slot !== it.slot || score(it) > score(this.offer)) this.offer = it;
        this.offerT = 9;
        this.onEvent('offer', this.offer);
      }
    } else if (k === 'coin') {
      powerCoin(this, this.me);
      const v = Math.max(1, Math.round(n * (1 + this.me.sheet.s.gold / 100) * (1 + styleOf(this.me.style) * 0.08)));
      s.gold += v;
      if (r) r.gold += v;
      this.snd.play('coin', 0.7, rnd(0.9, 1.2));
      if (v > 2) this.pop(p, `+${v}`, '#ffd84a', 0.7);
    } else if (k === 'good') {
      const d = GOODS[id],
        to = r?.goods ?? s.goods;
      to[id] = (to[id] ?? 0) + n;
      this.snd.play(d.rar >= 3 ? 'item' : 'mat', 1, 0.9 + d.rar * 0.1);
      this.pop(p, d.name, d.rar ? RARITY[d.rar].col : d.col, d.rar ? 1.05 : 0.8, d.rar ? 1.4 : 0.9);
    } else if (k === 'heart') this.healMe(this.me.max * 0.16);
    else {
      s.mats[k as Mat] += n;
      if (r) r.mats += n;
      this.snd.play('mat');
    }
    return true;
  }
  /** How many swigs are left: the flask holds a few for each trip, and every one takes three herbs. */
  get drinks() {
    return Math.min(this.run?.sips ?? 0, Math.floor(this.save.mats.herb / 3));
  }
  healMe(n: number, quiet = false) {
    const h = this.me;
    if (!h.alive || h.hp >= h.max) return;
    h.hp = Math.min(h.max, h.hp + n);
    if (n >= 1 && (!quiet || n > h.max * 0.04)) {
      this.pop(h.pos, `+${Math.round(n)}`, '#7dff8a', quiet ? 0.7 : 1);
      if (!quiet) this.snd.play('heal', 0.8);
      this.fx.parts.burst(quiet ? 4 : 12, h.pos, 0.8, 2.4, {
        life: 0.8,
        r: 0.6,
        g: 2.6,
        b: 0.9,
        s0: 0.08,
        s1: 0.03,
      });
    }
  }
  gainUlt(n: number) {
    const h = this.me,
      was = h.ult;
    if (isUlt(h.actId) || h.buff.ragna > 0) return;
    h.ult = Math.min(100, h.ult + n * h.sheet.zeal * 0.85 * (1 + (h.sheet.pow.rage ?? 0) / 100));
    if (was < 100 && h.ult >= 100) {
      this.snd.play('ultready');
      this.onEvent('ult');
      this.fx.disc(DISC.RUNE, h.pos, 1.5, 1.2, new THREE.Color(3, 2.4, 1), {
        follow: h.pos,
      });
    }
  }
  gainStyle(n: number) {
    const h = this.me,
      a = styleOf(h.style);
    h.style = Math.min(190, h.style + n * (1 - h.style / 420));
    this.styleT = 1.6;
    const b = styleOf(h.style);
    h.best = Math.max(h.best, b);
    if (b > a) {
      this.onEvent('style', b);
      if (b >= 4) this.snd.play('tick', 0.8, 0.8 + b * 0.12);
    }
  }
  /** Falling costs half of the gold and the finds to sell from this trip. What was brought from home is safe. */
  get tollNow() {
    return Math.floor((this.run?.gold ?? 0) * TOLL);
  }
  /** What the same fall takes out of the bag of things to sell. */
  get tollGoods() {
    return Object.values(this.run?.goods ?? {}).reduce((a, n) => a + Math.floor(n * TOLL), 0);
  }
  private toll() {
    const r = this.run;
    if (!r || !this.beaten) return;
    this.beaten = false;
    const n = Math.min(this.tollNow, this.save.gold);
    r.gold -= n;
    r.lost += n;
    this.save.gold -= n;
    for (const id in r.goods) r.goods[id] -= Math.floor(r.goods[id] * TOLL);
  }
  /** A boss teaches the ones it beats: the further it was brought down, the more. */
  lesson = 0;
  private learn() {
    const b = this.bossE;
    this.lesson = 0;
    if (!b || this.char.lvl > this.level + 4) return;
    this.lesson = Math.round(xpNeed(this.char.lvl) * 0.4 * (1 - b.hp / b.max));
    if (this.lesson) this.gainXp(this.lesson);
  }
  private finish() {
    this.toll();
    const r = this.run!;
    if (r.won) deed(this, `boss${MISSIONS.indexOf(r.map)}`);
    this.run = null;
    this.thrill.flush();
    this.loot.sweep();
    for (const id in r.goods) this.save.goods[id] = (this.save.goods[id] ?? 0) + r.goods[id];
    r.style = Math.round(this.me.best);
    const par = 780 + r.tier * 60,
      k = clamp(
        62 +
          r.style * 5 -
          r.hurt * 0.75 -
          Math.max(0, (r.t - par) / par) * 40 -
          r.downs * 14 +
          Math.min(12, r.syn * 0.2) +
          Math.min(14, r.perfect * 0.4) +
          r.cursed * 3,
        0,
        100,
      ),
      g = !r.won ? '' : k >= 86 ? 'S' : k >= 72 ? 'A' : k >= 56 ? 'B' : k >= 38 ? 'C' : 'D',
      s = this.save;
    if (r.won) {
      const i = MISSIONS.indexOf(r.map);
      if (i >= s.unlocked) {
        const a = taughtBy(s.cls, i);
        if (a.length)
          this.onEvent('say', {
            t: `${this.map.def.bossName} taught you something: ${a.map((q) => q.name).join(' and ')}. Talk to the runemaster.`,
            c: '#ffe08a',
          });
      }
      s.unlocked = Math.max(s.unlocked, i + 1);
      s.tiers[r.map] = Math.max(s.tiers[r.map] ?? 0, r.tier + 1);
      const key = `${r.map}${r.tier}`,
        b = s.best[key];
      if (!b || r.t < b.t)
        s.best[key] = {
          t: Math.round(r.t),
          g: b && 'SABCD'.indexOf(b.g) < 'SABCD'.indexOf(g) ? b.g : g,
        };
      const bonus = Math.round((40 + this.map.def.lvl * 14) * (1 + r.tier) * [2.4, 1.7, 1.2, 0.8, 0.5]['SABCD'.indexOf(g)]);
      s.gold += bonus;
      r.gold += bonus;
      if (g === 'S') {
        const it = this.roll({ minRar: 2, maxRar: 3 });
        it.isNew = true;
        if (s.bag.length < BAG) s.bag.push(it);
        r.found.push(it);
      }
    }
    // shelves are filled again and the brew has worn off after every trip
    if (r.kills > 15) s.stock = {};
    if (s.brew) {
      s.brew = '';
      this.recalc(true);
    }
    store(s);
    this.onEvent('results', { r, g });
  }

  // ------------------------------------------------------------------ being hurt
  hurtHero(h: Hero, dmg: number, x: number, z: number, kb: number, z0: Haz): boolean {
    if (!h.mine || !h.alive || this.mode !== 'run' || dmg <= 0 || this.host.phase === 'won' || this.won || this.cine.on) return false;
    const pool = z0.k === 'pool' || z0.k === 'gaze';
    if (z0.sure) dmg = h.max * z0.sure;
    else if (h.actId === 'dash' || h.inv > 0) {
      if (h.actId === 'dash' && !pool && h.t < 0.26 && h.guard !== 0.99) {
        h.guard = 0.99;
        this.perfect(h);
      }
      return false;
    }
    if (h.buff.parry > 0 && !pool && !z0.sure) {
      h.buff.parry = 0;
      h.inv = 0.7;
      this.emit({
        t: 'act',
        p: h.id,
        a: 'counter',
        f: Math.atan2(x - h.pos.x, z - h.pos.z),
        tx: x,
        tz: z,
        sp: 1,
        n: h.forms.parry ?? 0,
        r: 0,
      });
      return false;
    }
    if (!pool && !z0.sure && h.guard !== 0 && trade(this, h)) return false;
    // Armour has to keep up with the place, or it would swallow everything in the end.
    const soak = 55 + this.level * 5;
    let d = z0.sure
      ? dmg
      : Math.max(1, dmg * (soak / (soak + h.sheet.s.armor)) * h.guard * (h.buff.ragna > 0 ? 0.5 : 1) * powerGuard(h) * rnd(0.9, 1.1));
    if (h.guard === 0 && !z0.sure) return false;
    if (h.shield > 0) {
      const a = Math.min(h.shield, d);
      h.shield -= a;
      d -= a;
      this.snd.play('clank', 0.7, 0.8);
      if (d < 1) {
        h.inv = 0.25;
        this.pop(h.pos, 'BLOCKED', '#a8d0ff', 0.9);
        return true;
      }
    }
    h.hp -= d;
    h.hurtT = 0;
    h.inv = pool ? 0.12 : 0.55;
    h.model.hurt();
    this.pop(h.pos, `${Math.round(d)}`, '#ff5a4a', 1.2);
    const dx = h.pos.x - x,
      dz = h.pos.z - z,
      L = Math.hypot(dx, dz) || 1;
    if (h.solid && h.guard === 1 && kb && !h.sheet.t('titan')) {
      h.vel.x += (dx / L) * kb * 0.6;
      h.vel.z += (dz / L) * kb * 0.6;
    }
    this.pipe.hurt = Math.max(this.pipe.hurt, pool ? 0.4 : 1);
    this.feel(pool ? 0 : 0.06, pool ? 2 : 7);
    this.snd.play('hurt', pool ? 0.5 : 1);
    this.input.buzz(60);
    this.kick(dx / L, dz / L, pool ? 0 : 6);
    h.style *= pool ? 0.9 : 0.55;
    h.flow = 0;
    if (this.run && !pool) this.run.hurt++;
    this.emit({ t: 'ouch', p: h.id, d: Math.round(d) });
    if (!pool) talentHurt(this, h, z0.src ?? -1);
    if (!pool) powerHurt(this, h);
    const S = h.sheet,
      cast = (id: string) =>
        this.emit({
          t: 'act',
          p: h.id,
          a: id,
          f: h.face,
          tx: h.pos.x,
          tz: h.pos.z,
          sp: 1,
          n: 0,
          r: 1,
        });
    if (S.uniq.has('thorn') && !pool)
      this.combat.later(0.05, () => {
        this.fx.disc(DISC.WAVE, h.pos, 2.8, 0.4, new THREE.Color(1.4, 2.6, 0.6));
        this.combat.blast(h, h.pos.x, h.pos.z, 3.2, {
          mul: 5,
          el: 'phys',
          kb: 7,
          power: true,
          quiet: true,
        });
      });
    if (h.hp > 0 && h.hp < h.max * 0.25 && h.standCd <= 0) {
      if (S.t('stand')) {
        h.standCd = 40;
        h.shield = h.max * 0.4;
        this.snd.play('epic');
        this.pop(h.pos, 'LAST STAND', '#7ac8ff', 1.2);
      }
      if (S.t('escape')) {
        h.standCd = 40;
        h.inv = 1;
        hide(this, h, 4);
        for (const s of [-1, 1]) callClone(this, h, 4, { x: h.pos.x + s, z: h.pos.z }, 3);
      }
      if (S.t('refuge')) {
        h.standCd = 40;
        h.inv = 1;
        cast('nova');
      }
    }
    if (h.hp <= 0) {
      h.hp = 0;
      if (S.uniq.has('phoenix') && h.phoenix) {
        h.phoenix = false;
        h.hp = h.max;
        h.inv = 2;
        powerRise();
        this.snd.play('legend');
        this.pop(h.pos, 'PHOENIX!', '#ffb03a', 1.6);
        this.combat.boom(h.pos, 4.5, 'fire', 2);
        this.combat.blast(h, h.pos.x, h.pos.z, 4.5, {
          mul: 4,
          el: 'fire',
          kb: 14,
          power: true,
          st: { burn: 5 },
        });
      } else {
        this.slowmo(1.2);
        this.emit({ t: 'down', p: h.id });
      }
    }
    return true;
  }
  private perfect(h: Hero) {
    this.pop(h.pos, 'PERFECT!', '#a8f4ff', 1.3);
    this.snd.play('perfect');
    this.slowmo(0.32);
    this.gainUlt(9);
    this.gainStyle(13);
    h.buff.rip = 3;
    h.dashes = Math.max(h.dashes, 1);
    if (this.run) this.run.perfect++;
    const S = h.sheet;
    powerPerfect(this, h);
    classPerfect(this, h);
    if (S.uniq.has('raven')) {
      const near = this.enemies.filter((o) => !o.away && !o.dead && o.dist(h.pos) < 8).sort((a, b) => a.dist(h.pos) - b.dist(h.pos));
      if (near.length)
        ravens(
          this,
          h,
          Array.from({ length: 6 }, (_, i) => near[i % near.length]),
          0.9,
        );
    }
    if (S.t('dance')) this.healMe(h.max * 0.05 * S.t('dance'), true);
    this.fx.disc(DISC.RING, h.pos, 2.2, 0.35, new THREE.Color(1.2, 2.8, 3.6));
    this.input.buzz(20);
    this.onEvent('perfect');
    deed(this, 'perfect');
  }
  private rise(h: Hero, k: number) {
    h.hp = Math.round(h.max * k);
    this.emit({ t: 'up', p: h.id, by: h.id });
  }

  // ------------------------------------------------------------------ using things
  use() {
    const n = this.near;
    if (!n || this.passage.leaving) return;
    if (n.kind === 'spot') {
      // the sign already says when it opens
      if (shut(this.save, n.spot!.id)) return void this.snd.play('wrong', 0.4);
      this.snd.play('ui');
      this.onEvent('spot', n.spot!.id);
    } else if (n.kind === 'prop') this.emit({ t: 'phit', id: n.id!, p: this.me.id });
    else if (n.kind === 'home') this.goHome();
  }
  goHome() {
    if (this.isHost) this.travel('town');
    else {
      this.link?.send({ t: 'home' });
      this.onEvent('toast', { t: 'The host is taking you back …', c: '#c9d0d4' });
    }
  }
  private look() {
    const p = this.me.pos;
    release(this);
    let n: typeof this.near = null;
    if (this.mode === 'town') {
      const s = SPOTS.map((q) => ({
        q,
        d: Math.hypot(q.x - p.x, q.z - p.z) - q.r,
      })).sort((a, b) => a.d - b.d)[0];
      if (s.d < 0) n = { kind: 'spot', txt: shut(this.save, s.q.id) || s.q.verb, spot: s.q };
    } else if (this.mode === 'run' && this.me.alive) {
      const q = this.props.find(
        (o) =>
          !o.gone &&
          Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < o.r + 1.3 &&
          (o.kind === 'shrine'
            ? this.run?.bless === undefined
            : ((o.kind === 'chest' || o.kind === 'altar' || o.kind === 'cache') && !o.s) ||
              (o.kind === 'seal' && !o.s && this.quest.s === 'go' && !this.feats.now)),
      );
      if (q)
        n = {
          kind: 'prop',
          txt:
            q.kind === 'shrine'
              ? `Blessing of the ${BLESSINGS[q.s].name}: ${BLESSINGS[q.s].text}`
              : ({
                  altar: 'Lift the curse: a harder wave, more loot',
                  cache: 'Dig up what glitters',
                  seal: `Break the seal: ${FEATS.seal.d} seconds to defeat its guards`,
                }[q.kind as string] ?? 'Open the chest'),
          id: q.id,
        };
      else if (this.won) n = { kind: 'home', txt: 'Back to Lanternheim' };
    }
    if (n?.txt !== this.near?.txt || n?.id !== this.near?.id) {
      this.near = n;
      this.onEvent('near', n);
    }
  }

  // ------------------------------------------------------------------ feel
  pop(p: THREE.Vector3, txt: string, col: string, size = 1, life = 0.8) {
    if (!this.save.opts.numbers && /^\d/.test(txt)) return;
    this.pops.push({
      p: V(p.x + rnd(-0.2, 0.2), p.y + 1.0, p.z + rnd(-0.2, 0.2)),
      v: 3.2,
      x: rnd(-0.7, 0.7),
      txt,
      col,
      size,
      t: 0,
      life,
    });
    if (this.pops.length > 46) this.pops.shift();
  }
  feel(stop: number, shake: number) {
    if (!this.coop) this.stop = Math.max(this.stop, stop);
    else this.me.stall = Math.max(this.me.stall, Math.min(0.09, stop));
    this.shake(shake);
    if (stop > 0.03) this.input.buzz(stop * 260);
  }
  shake(n: number) {
    this.q = Math.max(this.q, n * this.save.opts.shake);
  }
  /** Shove the camera in world direction (x, z), and lean in a little on the big ones. */
  kick(x: number, z: number, n: number) {
    const r = this.pipe.right,
      v = this.pipe.view,
      k = n * 14 * this.save.opts.shake;
    this.kickV.x += (x * r.x + z * r.z) * k;
    this.kickV.y -= (x * v.x + z * v.z) * k * 0.6;
    if (n > 5) this.punch = Math.max(this.punch, Math.min(0.045, n * 0.004) * this.save.opts.shake);
  }
  slowmo(t: number) {
    if (!this.coop) this.slow = Math.max(this.slow, t);
  }
  cineZoom(z: number, t: number) {
    this.pushZoom = { z, t };
  }
  shock(p: THREE.Vector3, w: number) {
    const v = p.clone().project(this.pipe.cam);
    if (w >= this.pipe.shock.w) this.pipe.shock.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, 0.02, w);
  }
  puffAt(p: THREE.Vector3, c: [number, number, number]) {
    this.fx.parts.burst(28, V(p.x, p.y + 0.7, p.z), 2, 4, {
      life: 0.8,
      s0: 0.14,
      s1: 0.03,
      r: c[0],
      g: c[1],
      b: c[2],
    });
    this.fx.flash(V(p.x, p.y + 1, p.z), 6, 0.5, [c[0] * 1.4, c[1] * 1.4, c[2] * 1.4]);
  }

  // ------------------------------------------------------------------ frame
  update(real: number) {
    const frame = Math.min(real, 1 / 20);
    this.clock += real;
    this.link?.begin(real);
    this.input.poll();
    if (this.passage.update(frame, real)) {
      this.link?.tick(real);
      return;
    }
    const going = this.passage.leaving;
    this.pipe.fade = Math.max(0, this.pipe.fade - frame * 1.6);
    if (this.paused && !this.coop && !going) return;
    let ts = 1;
    if (this.stop > 0) {
      this.stop -= frame;
      ts = 0.04;
    } else if (this.slow > 0) {
      this.slow -= frame;
      ts = 0.3;
    }
    const dt = frame * ts,
      me = this.me;
    if (this.leaving > 0 && (this.leaving -= frame) <= 0) this.toTown();
    this.time += dt;
    G.uTime.value = this.time;
    if (this.cine.on && this.input.any > 0 && this.cine.age > 0.7) this.cine.stop();
    this.input.any = 0;
    const locked = this.cine.on || this.locked || this.mode === 'title' || this.paused;
    if (this.isHost && this.mode === 'run' && !going) this.host.update(dt);
    if (!me.led) this.control.update(dt, locked || going);
    for (const h of this.heroes.values()) {
      h.update(dt);
      shadowTick(this, h, dt);
    }
    if (this.combat.bubble(me.pos)) me.buff.haste = 0.3;
    for (const e of [...this.enemies])
      if (!e.dead && !going) {
        this.host.source = e;
        e.update(dt, this.host, this.line.t);
        if (e === this.bossE && this.bossY > 0) {
          e.body.mesh.position.y += this.bossY;
        }
      }
    this.host.source = undefined;
    for (const e of this.enemies)
      if (e.jolt > 0) {
        // real time on purpose: this is what moves while everything else stands still
        e.jolt -= frame;
        const a = Math.min(0.11, e.jolt * 1.4);
        e.body.mesh.position.x += Math.sin(this.clock * 110 + e.id) * a;
        e.body.mesh.position.z += Math.cos(this.clock * 97 + e.id * 2) * a;
      }
    this.combat.update(dt);
    this.crescents(dt);
    if (!going) this.haz.update(dt);
    // A job that ends may start another, so the new ones are gathered on the side.
    const jobs = this.jobs;
    this.jobs = [];
    this.jobs = [...jobs.filter((j) => j(dt)), ...this.jobs];
    this.pieces.update(dt);
    this.loot.update(dt, me.pos, me.alive, (p, r) => this.map.keep(p, r));
    this.props = this.props.filter((p) => {
      if (!p.update(dt, this.fx)) return true;
      p.dispose();
      return false;
    });
    if (this.life) {
      const half = { x: this.pipe.cam.right, y: this.pipe.cam.top };
      this.life.update(dt, me.pos, this.near?.spot?.id ?? null, this.pipe.target, half, this.mode === 'town' && !locked);
      this.pipe.reflect = this.life.wet(this.pipe.target, half);
    }
    if (this.front) {
      // Swapping hero in the menu makes a new model, which must stay out of the picture too
      me.model.group.visible = false;
      this.front.update(dt, this.save.cls);
    }
    this.map.update(dt, this.fx, this.pipe.target);
    if (this.run && this.mode === 'run' && !this.won) this.run.t += dt;
    // Phones may throw a page away without warning. At most this much is lost.
    if (this.mode === 'run' && (this.keepT -= dt) <= 0) {
      this.keepT = 10;
      store(this.save);
    }
    this.feats.update(dt);
    this.passives(dt);
    if (!going) this.look();
    this.light();
    if (this.ring?.manual) {
      const u = this.ring.m.material.uniforms,
        fed = this.hold?.in ? 1 : 0;
      u.uK.value = u.uK.value + (this.prog - u.uK.value) * damp(6, dt);
      u.uArc.value = u.uArc.value + (fed - u.uArc.value) * damp(9, dt);
    }
    this.fx.ambient(this.map.def.ambient, dt, this.pipe.target, this.mobile ? 0.6 : 1);
    this.fx.update(dt);
    this.thrill.update(dt, frame);
    this.styleT -= dt;
    if (this.offer && ((this.offerT -= dt) <= 0 || !this.save.bag.includes(this.offer) || !this.better(this.offer))) {
      this.offer = null;
      this.onEvent('offer', null);
    }
    if (this.styleT <= 0) me.style = Math.max(0, me.style - dt * (4 + me.style * 0.09));
    for (const p of this.pops) {
      p.t += frame;
      p.p.y += p.v * frame;
      p.v -= 8 * frame;
      p.p.x += p.x * frame;
      p.p.z -= p.x * frame;
    }
    this.pops = this.pops.filter((p) => p.t < p.life);
    this.camera(frame, real);
    this.passage.aim();
    this.link?.tick(real);
  }
  private passives(dt: number) {
    const me = this.me;
    talentTick(me, dt);
    if (this.mode !== 'run') {
      if (me.hp < me.max) me.hp = me.max;
      return;
    }
    powerTick(this, me, dt);
    classTick(this, me, dt);
    if (me.alive && me.sheet.uniq.has('troll') && me.hurtT > 2) this.healMe(me.max * 0.04 * dt, true);
    if (me.alive && me.sheet.uniq.has('eye') && (this.eyeT -= dt) <= 0) {
      const e = this.enemies.filter((o) => !o.away && o.dist(me.pos) < 9).sort((a, b) => a.dist(me.pos) - b.dist(me.pos))[0];
      if (e) {
        this.eyeT = 2;
        const a = Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z),
          l = this.fx.laser(new THREE.Color(3, 0.4, 0.9), 0.26);
        let t = 0;
        this.jobs.push((d) => {
          t += d;
          l.a.copy(me.model.tip);
          l.b.set(me.pos.x + Math.sin(a) * 10, me.pos.y + 0.7, me.pos.z + Math.cos(a) * 10);
          l.m.material.uniforms.uK.value = 1 - t / 0.35;
          if (t < 0.35) return true;
          this.fx.drop(l);
          return false;
        });
        this.combat.line(me, me.pos.x, me.pos.z, a, 10, 0.4, {
          mul: 2.5,
          el: 'arcane',
          kb: 3,
          power: true,
          quiet: true,
        });
        this.snd.play('beam', 0.5, 1.4);
      }
    }
    // A friend standing close lifts the fallen
    if (!me.alive && this.coop) {
      const by = [...this.heroes.values()].find((h) => h !== me && h.alive && !h.away && h.pos.distanceTo(me.pos) < 1.9);
      me.revive = by ? me.revive + dt / 2.6 : Math.max(0, me.revive - dt * 0.4);
      if (me.revive >= 1) {
        me.hp = Math.round(me.max * 0.45);
        this.emit({ t: 'up', p: me.id, by: by!.id });
      }
    }
    for (const h of this.heroes.values())
      if (!h.alive && h !== me)
        h.revive = me.alive && h.pos.distanceTo(me.pos) < 1.9 ? Math.min(1, h.revive + dt / 2.6) : Math.max(0, h.revive - dt * 0.4);
  }
  private crescents(dt: number) {
    this.waves = this.waves.filter((w) => {
      w.t += dt;
      if (!w.r) {
        w.r = new Ribbon();
        w.r.life = 0.5;
        w.r.col.set(0.7, 2.4, 4.2);
        (w.r.mesh.material as THREE.ShaderMaterial).uniforms.uPow.value = 1.5;
        this.scene.add(w.r.mesh);
      }
      const done = w.t > 0.85 || edgeAt(w.p.x, w.p.z) > 0.5;
      if (done) {
        w.r.mesh.removeFromParent();
        w.r.mesh.geometry.dispose();
        return false;
      }
      w.p.addScaledVector(w.d, 13.5 * dt);
      w.p.y = Math.max(heightAt(w.p.x, w.p.z), WATER_Y) + 0.75;
      const S = V(w.d.z, 0, -w.d.x),
        W = Math.min(1.9, 0.7 + w.t * 3.2),
        N = 26;
      w.r.reset();
      for (let i = 0; i <= N; i++) {
        const a = (i / N - 0.5) * 2.7,
          th = 0.95 * Math.cos(a * 0.58) ** 2 + 0.02,
          o = w.p
            .clone()
            .addScaledVector(S, Math.sin(a) * W)
            .addScaledVector(w.d, Math.cos(a) * W * 0.8 - 0.5);
        o.y += Math.sin(a) * 0.42;
        w.r.push(o.clone().addScaledVector(w.d, -th), o);
      }
      w.r.update(0);
      this.fx.light(w.p.clone(), 5, V(0.8, 3.0, 5), 60);
      for (let i = 0; i < 3; i++) {
        const a = rnd(-1, 1);
        this.fx.parts.add({
          x: w.p.x + S.x * a * W,
          y: w.p.y + rnd(-0.4, 0.4),
          z: w.p.z + S.z * a * W,
          vx: w.d.x * 3,
          vz: w.d.z * 3,
          vy: rnd(0, 1),
          life: rnd(0.2, 0.5),
          s0: 0.09,
          s1: 0.02,
          r: 0.5,
          g: 1.9,
          b: 3.2,
        });
      }
      if (waterDepth(w.p.x, w.p.z) > 0.03 && Math.random() < dt * 22) this.fx.ripple(w.p.x, w.p.z, 1.1);
      this.map.grass?.cut(w.p.x, w.p.z, 1.6, 0, 9, []);
      this.combat.line(w.h, w.p.x - w.d.x * 0.5, w.p.z - w.d.z * 0.5, Math.atan2(w.d.x, w.d.z), 0.9, W, w.hit, w.set);
      return true;
    });
  }
  private light() {
    const t = this.pipe.target,
      L = this.map.def.look;
    if (L.heroLight)
      for (const h of this.heroes.values())
        this.fx.light(h.pos.clone().setY(h.pos.y + 1.9), 7.5, V(1.4, 1.2, 1).multiplyScalar(L.heroLight), h.mine ? 45 : 9, false);
    const push: THREE.Vector4[] = [];
    for (const h of this.heroes.values()) push.push(new THREE.Vector4(h.pos.x, h.pos.y + h.model.lift, h.pos.z, 0.62));
    for (const e of this.enemies) if (e.y < 0.6 && !e.hidden) push.push(new THREE.Vector4(e.pos.x, e.pos.y, e.pos.z, e.r * 1.25));
    G.uPush.value.forEach((v, i) => (i < Math.min(MAX_PUSH, push.length) ? v.copy(push[i]) : v.set(0, -99, 0, 0.001)));
    let n = 0;
    const T = G.uFeet.value,
      foot = (p: THREE.Vector3, r: number, up = 0) => {
        if (n < MAX_FEET && r > 0 && up < 1.5 && Math.hypot(p.x - t.x, p.z - t.z) < 16)
          T[n++].set(p.x, Math.max(heightAt(p.x, p.z), WATER_Y), p.z, r * (1 - up * 0.4));
      };
    for (const h of this.heroes.values()) if (h.alive && !h.away) foot(h.pos, 0.85, h.model.lift);
    for (const e of this.enemies) if (!e.hidden) foot(e.pos, e.r * 1.8, e.y);
    for (const p of this.life?.feet() ?? []) foot(p, 0.8);
    for (; n < MAX_FEET; n++) T[n].w = 0;
    for (const s of this.map.smokes)
      if (Math.random() < 0.06)
        this.fx.parts.add({
          x: s.x,
          y: s.y,
          z: s.z,
          vx: 0.35,
          vy: 0.8,
          life: 3.4,
          s0: 0.4,
          s1: 1.8,
          shape: SHAPE.PUFF,
          add: 0,
          r: 0.2,
          g: 0.19,
          b: 0.22,
          a: 0.4,
        });
  }
  private camera(f: number, real: number) {
    const P = this.pipe,
      me = this.me;
    if (this.front) this.front.camera(P, f, matchMedia('(prefers-reduced-motion: reduce)').matches);
    else if (!this.cine.update(f)) {
      this.pushZoom.t -= f;
      const b = this.bossE,
        z = this.pushZoom.t > 0 ? this.pushZoom.z : this.mode === 'town' ? (this.mobile ? 0.86 : 0.76) : b ? 0.88 : 0.96;
      P.zoom /= 1 + this.punched;
      this.cine.rest(f, z);
      this.punch *= Math.exp(-9 * f);
      this.punched += (this.punch - this.punched) * damp(40, f);
      P.zoom *= 1 + this.punched;
      const w = me.pos.clone();
      if (b && !b.dead) w.lerp(b.pos, 0.2);
      // Lean a little towards the middle of a round arena. Out on the road there is no middle.
      const k = 0.9 + 0.1 * clamp((Math.hypot(w.x, w.z) - this.map.R + 3) / 8, 0, 1);
      this.camAt.set(w.x * k + Math.sin(me.face) * 0.35, w.y * 0.5 + 0.75, w.z * k + Math.cos(me.face) * 0.35);
      P.target.lerp(this.camAt, damp(6.5, f));
    }
    this.q *= Math.exp(-9 * f);
    P.shake.set(this.q * 0.75 * Math.sin(this.clock * 91 + real * 700), this.q * 0.75 * Math.cos(this.clock * 77 + real * 900));
    const s = Math.min(f, 0.03);
    this.kickV.x += (-this.kicked.x * 420 - this.kickV.x * 26) * s;
    this.kickV.y += (-this.kicked.y * 420 - this.kickV.y * 26) * s;
    this.kicked.addScaledVector(this.kickV, s);
    P.shake.add(this.kicked);
    P.hush = this.thrill.hush;
    P.flash = Math.max(0, P.flash - f * 2.4);
    P.hurt = Math.max(
      P.hurt * Math.exp(-4 * f),
      this.mode === 'run' && me.hp < me.max * 0.28 && me.alive ? 0.35 + 0.12 * Math.sin(this.clock * 6) : 0,
    );
    if (P.shock.w > 0) {
      P.shock.z += f * 1.3;
      P.shock.w -= f * 2.2;
    }
    P.low += ((me.alive || this.mode !== 'run' ? 0 : this.coop ? 0.6 : 1) - P.low) * damp(1.5, f);
    if (!this.front) G.uHero.value.copy(me.pos).setY(me.pos.y + 0.9 + me.model.lift);
    this.snd.scene(this.mode === 'title' ? 'title' : this.map.def.id);
    this.snd.cast(this.heroes.values());
    this.snd.ear = me.pos;
    this.snd.weak = this.mode === 'run' && me.alive && me.hp < me.max * 0.28;
    this.snd.intensity +=
      (clamp(this.enemies.length / 9 + (this.bossE ? 0.6 : 0), 0, 1) * (this.mode === 'run' ? 1 : 0) - this.snd.intensity) * damp(0.8, f);
  }

  // ------------------------------------------------------------------ snapshots
  snapshot() {
    return {
      h: [...this.heroes.values()].map((h) => h.snap()),
      e: this.enemies.map((e) => e.pack()),
      w: [this.host.left, this.wave, this.host.prog, this.host.nests],
    };
  }
  /** The host's [enemies left, wave, lantern progress, nests left]. */
  readWorld(w: number[]) {
    this.remote = w;
    this.remoteLeft = w[0];
  }
  readHeroes(s: HeroSnap[], at: number) {
    for (const q of s) {
      const h = this.heroes.get(q[0]);
      if (!h || h === this.me) continue;
      h.read(q, at, this.line);
      // The host sees them, so their arrival must have been before our time
      if (h.away && !(q[8] & 16) && !this.busy && this.passage.since > 2)
        this.apply({ t: 'here', p: h.id, x: q[1], z: q[2], n: this.trip });
    }
  }
  readEnemies(s: number[][], at: number) {
    for (const a of s) this.enemies.find((e) => e.id === a[0])?.unpack(a, at);
  }
  remoteLeft = 0;
  /** What the host last told us: monsters left, wave, lantern progress, nests left. */
  remote: number[] = [];
  get prog() {
    return this.isHost ? this.host.prog : (this.remote[2] ?? 0);
  }
  /** The lantern is being guarded right now. `in` says whether anyone alive stands in its light. */
  get hold(): { x: number; z: number; in: boolean; me: boolean } | null {
    const z = this.map.def.journey?.zones[this.quest.i];
    if (this.mode !== 'run' || z?.goal !== 'hold' || this.quest.s !== 'do' || this.bossE || this.won) return null;
    const at = (h: Hero) => h.alive && !h.away && Math.hypot(h.pos.x - z.x, h.pos.z - z.z) < HOLD_R;
    return { x: z.x, z: z.z, in: [...this.heroes.values()].some(at), me: at(this.me) };
  }
  get nests() {
    return this.isHost ? this.host.nests : (this.remote[3] ?? 0);
  }
  get left() {
    return this.isHost ? this.host.left : this.remoteLeft;
  }
}
const scale = (c: [number, number, number], k: number): [number, number, number] => [c[0] * k, c[1] * k, c[2] * k],
  rgb = (c: [number, number, number]) => ({ r: c[0], g: c[1], b: c[2] });
const TINT = (h: string): [number, number, number] => {
  const c = new THREE.Color(h);
  return [0.4 + c.r * 2.8, 0.4 + c.g * 2.8, 0.4 + c.b * 2.8];
};
const TIER_NAME = (t: number) => ['', 'Nightmare', 'Torment', 'Abyss', 'Abyss II', 'Abyss III'][t] ?? '';
function* dying(h: Hero): Script {
  h.model.play('die', 1, true);
  h.trail = false;
  for (;;) {
    if (h.mine) h.vel.multiplyScalar(Math.exp(-7 * h.dt));
    yield;
  }
}
