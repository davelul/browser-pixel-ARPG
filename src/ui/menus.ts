import { CLASSES, type Cls, type Gear } from '../entities/gear';
import { AHEAD, branchSpent, canRefund, spent, SYNERGY, talentLock, TALENTS, talentText, TIERS } from '../game/data';
import type { Game, Run } from '../game/game';
import { RISES } from '../game/host';
import {
  BAG,
  begin,
  BREW,
  fillShelf,
  fits,
  forget,
  fresh,
  gearOf,
  GOODS,
  goodsWorth,
  kindOf,
  lift,
  liftCost,
  loreOf,
  MAT_NAME,
  price,
  RARITY,
  resting,
  resume,
  score,
  sellPrice,
  setCount,
  SETS,
  SLOT_NAME,
  SLOTS,
  statOf,
  STAT_NAME,
  store,
  upCost,
  wipe,
  xpNeed,
  type BrewId,
  type Item,
  type Mat,
  type Save,
  type ShopId,
  type Slot,
  type Stat,
  type Stock,
} from '../game/items';
import { sheet, STYLE } from '../game/stats';
import type { Net } from '../net';
import { MAPS, MISSIONS, type MapId } from '../world/maps';
import { ultOf } from '../game/spells';
import { runesAct, runesPanel } from './runes';
import type { SpotId } from '../world/town';
import { CLASS } from './classes';
import { $, esc, type Hud } from './hud';
import { heroSrc, icon, img, itemIcon, itemSrc, portrait, prepare, pump } from './icons';
import { BINDS, keyName } from './input';
import { Logo } from './logo';
import { ahead, deed, doorOpen, TIP, wins, type Opened } from '../game/steps';
import { patch } from './patch';
import { gains, perkLines, perks } from './perks';
import { chipHelp, settings } from './settings';

type Panel =
  | ''
  | 'title'
  | 'pick'
  | 'saves'
  | 'fresh'
  | 'coop'
  | 'options'
  | 'help'
  | 'pause'
  | 'portal'
  | 'smith'
  | 'armor'
  | 'tailor'
  | 'staves'
  | 'jewel'
  | 'herbs'
  | 'trader'
  | 'runes'
  | 'mentor'
  | 'tavern'
  | 'mirror'
  | 'bag'
  | 'results'
  | 'lost'
  | 'reset'
  | 'chip';
const TITLES: Partial<Record<Panel, string>> = {
  saves: 'Characters',
  fresh: 'New character',
  coop: 'Co-op',
  tavern: 'Co-op',
  options: 'Settings',
  help: 'How to Play',
  pause: 'Pause',
  portal: 'Missions',
  smith: 'Weapons',
  armor: 'Armor',
  tailor: 'Clothing',
  staves: 'Staves & Bows',
  jewel: 'Jewelry',
  herbs: 'Potions',
  trader: 'Trader',
  runes: 'Abilities',
  mentor: 'Talents',
  mirror: 'Change Hero',
  bag: 'Equipment',
  results: 'Mission complete',
  lost: 'The darkness won this time',
  reset: 'Delete everything?',
  chip: 'Is the game slow?',
};
/** Who keeps each shop, small beside its title. */
const KEEPER: Partial<Record<Panel, string>> = {
  smith: 'Brage',
  armor: 'Sigrun',
  tailor: 'Liv',
  staves: 'Eir',
  jewel: 'Alva',
  herbs: 'Marit',
  trader: 'Falk',
  runes: 'Ylva',
  mentor: 'Tor',
};
/** Most talents have an icon of their own name. These borrow one. */
const TALENT_ICON: Record<string, string> = {
  edge: 'attack',
  eye: 'star',
  cleave: 'slam',
  exec: 'skull',
  tough: 'heart',
  iron: 'chest',
  dance: 'dash',
  riposte: 'charge',
  stand: 'bubble',
  might: 'wave',
  quick: 'clock',
  synergy: 'people',
  gale: 'whirl',
  zeal: 'doom',
  pyro: 'fireball',
  ward: 'chest',
  fingers: 'gloves',
  flow: 'clock',
  spark: 'blink',
  mirror: 'shadeblade',
};
/** What the shopkeeper says when you walk in. */
const GREET: Record<ShopId, string> = {
  smith: 'Everything here has a sharp end. Find it before it finds you.',
  armor: 'You come here wearing that? No, you know what. Try something on.',
  tailor: "Stand still, I'm measuring. How thin you are!",
  staves: 'The wood chooses who may carry it. Then we haggle over the price.',
  jewel: "Look, but don't breathe on them.",
  trader: "One of each, and never again. I'll be gone before you regret it.",
};
const SHOPS = Object.keys(GREET) as ShopId[];
/** Panels with a list on one side and the chosen thing on the other. */
const WIDE: Panel[] = [...SHOPS, 'runes', 'bag'];
const BLANK = fresh();
const num = (v: number) => (Math.round(v * 10) / 10).toString(),
  time = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
/** Ways to look through the bag. */
const KINDS: Record<string, [string, (i: Item) => boolean]> = {
  all: ['All', () => true],
  arms: ['Weapons', (i) => i.slot === 'sword'],
  armor: ['Armor', (i) => !['sword', 'amulet', 'ring', 'cape'].includes(i.slot)],
  extra: ['Trinkets', (i) => ['amulet', 'ring', 'cape'].includes(i.slot)],
  goods: ['Treasures', () => false],
};
const btn = (d: string, t: string, o: { off?: boolean; c?: string } = {}) =>
  `<button data-do="${d}"${o.off ? ' disabled' : ''} class="${o.c ?? ''}">${t}</button>`;
const cost = (c: Partial<Record<'gold' | Mat, number>>) =>
  (Object.entries(c) as [string, number][])
    .filter(([, v]) => v)
    .map(([k, v]) => `<span class="cost">${img(k === 'gold' ? 'coin' : k)}${v}</span>`)
    .join('');

export class Menus {
  cur: Panel = '';
  private back: Panel[] = [];
  private sel: number | string | null = null;
  private tab = 'buy';
  /** What the bag shows: everything, one kind of gear, or the things to sell. */
  private kind = 'all';
  /** Rare gear asks once more before it is sold. */
  private sure = 0;
  private tier = 0;
  private map: MapId = 'sol';
  private res: { r: Run; g: string } | null = null;
  private shown = 0;
  /** The panel took over from another one, so it does not rise into view. */
  private still = false;
  /** Another page of the same panel: start at the top. */
  private top = false;
  private copied = false;
  private navT = 0;
  private padWas = 0;
  private el = $('#screen');
  private codeIn = '';
  private wait: 'host' | 'join' | '' = '';
  private logo = new Logo();
  /** The title screen opens on the sky and waits for a first press, which also unlocks the sound. */
  private intro = true;
  /** Choosing a hero from the title menu only swaps seats by the fire. */
  private swapOnly = false;
  private entering = false;
  private stab = 'lyd';
  private grab = '';
  /** Something that went wrong, shown on the page about characters. */
  private note = '';
  /** Standing with the rune master, who teaches. */
  private master = false;
  /** Title entry to return to when a page closes. */
  private last = '';
  constructor(
    private g: Game,
    private hud: Hud,
    private net: Net,
  ) {
    const wake = (e: Event) => {
      if (!this.intro || this.cur !== 'title') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      g.snd.unlock();
      this.begin();
    };
    addEventListener('keydown', wake, true);
    this.el.addEventListener('click', wake);
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') g.front?.aim.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    });
    // Pointing at a title entry selects it, so mouse, keys and gamepad share one marker
    this.el.addEventListener('pointerover', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.title nav button');
      if (e.pointerType === 'mouse' && b && b !== document.activeElement) {
        b.focus({ preventScroll: true });
        g.snd.play('hover', 0.5);
      }
    });
    document.addEventListener('fullscreenchange', () => {
      if (this.cur === 'options') this.draw();
    });
    this.el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do]');
      if (b && !(b as HTMLButtonElement).disabled) {
        g.snd.unlock();
        this.run(b.dataset.do!);
      }
    });
    this.el.addEventListener('pointerdown', (e) => {
      g.snd.unlock();
      if ((e.target as HTMLElement).classList.contains('back') && this.closable) this.close();
    });
    this.el.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement,
        o = g.save.opts,
        k = t.dataset.opt;
      if (k) {
        (o as unknown as Record<string, number>)[k] = +t.value;
        g.settings();
        const u = t.nextElementSibling;
        if (u) u.textContent = `${Math.round(+t.value * 100)}%`;
        t.style.setProperty('--v', `${(+t.value - +t.min) / (+t.max - +t.min)}`);
      }
      if (t.id === 'name') {
        g.save.name = t.value.trim().slice(0, 12) || 'Adventurer';
        g.me.name = g.save.name;
        store(g.save);
      }
      if (t.id === 'code') {
        t.value = this.codeIn = t.value
          .toUpperCase()
          .replace(/[^A-Z]/g, '')
          .slice(0, 4);
      }
    });
    this.el.addEventListener('change', (e) => {
      if ((e.target as HTMLElement).id === 'name') g.link?.send(g.lookEv());
    });
    this.el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).id === 'code') this.run('join');
    });
    g.input.onMenu = (k) => this.key(k);
    net.onState = () => {
      if (this.wait && (net.state === 'open' || net.state === 'joined')) {
        this.wait = '';
        if (g.mode === 'title') this.enter();
        if (net.state === 'joined') {
          this.close(true);
          return;
        }
      }
      if (net.state === 'error') this.wait = '';
      if (this.cur === 'coop' || this.cur === 'tavern' || this.cur === 'pause') this.draw();
    };
  }
  private get closable() {
    return this.swapOnly || !['title', 'pick', 'lost'].includes(this.cur);
  }
  private get host() {
    return this.g.isHost;
  }

  /** The first press: the camera sinks from the sky to the fire and the menu fades in. */
  private begin() {
    const g = this.g;
    this.intro = false;
    g.snd.play('start');
    g.snd.play('summon', 0.4, 0.8);
    this.el.querySelector('.title')?.classList.remove('intro');
    this.sync();
    setTimeout(() => {
      if (this.cur === 'title') this.focus();
    }, 700);
  }

  // ---- opening and closing
  open(p: Panel, push = false) {
    this.note = '';
    const tip = TIP[p],
      // the four gear shops share theirs
      key = `tip-${tip === TIP.smith ? 'gear' : p}`,
      seen = this.g.save.seen;
    this.tip = '';
    if (tip && this.g.save.deeds && !seen[key] && !(p === 'runes' && push)) {
      this.tip = p;
      seen[key] = true;
    }
    // Seen from the bag or the pause menu, abilities can only be read and moved about
    if (p === 'runes') this.master = !push;
    this.grabKey('');
    if (push && this.cur) this.back.push(this.cur);
    else if (!push) this.back = [];
    this.cur = p;
    this.sel = null;
    this.sync();
    this.draw();
    this.focus();
  }
  /** Offer help with a slow graphics chip, if nothing else is going on. */
  offerChip() {
    const g = this.g,
      idle = this.cur === 'title' ? !this.intro : !this.cur && g.mode === 'town' && !g.cine.on;
    if (idle) this.open('chip', true);
    return idle;
  }
  close(all = false) {
    this.grabKey('');
    this.swapOnly = false;
    const p = all ? undefined : this.back.pop();
    if (this.cur) this.g.snd.play('ui', 0.7, 0.8);
    if (p) {
      this.cur = p;
      this.sync();
      this.draw();
      this.focus();
      return;
    }
    this.cur = this.g.mode === 'title' && !this.entering ? 'title' : '';
    this.back = [];
    this.sync();
    this.draw();
    if (this.cur) this.focus();
  }
  private sync() {
    const g = this.g,
      on = !!this.cur;
    g.input.menu = on;
    g.locked = on;
    g.paused = on && g.mode === 'run';
    $('#hud').classList.toggle('hide', g.mode === 'title');
    document.body.classList.toggle('menu', on);
    document.body.classList.toggle('front', !!g.front);
    if (g.front && !this.entering)
      g.front.view = this.cur === 'title' ? (this.intro ? 'intro' : 'menu') : this.cur === 'pick' ? 'pick' : 'panel';
  }
  private key(k: string) {
    const g = this.g;
    if (this.entering) return;
    if (this.intro && this.cur === 'title') {
      this.begin();
      return;
    }
    if (!this.cur) {
      if (g.cine.on) {
        g.input.any++;
        return;
      }
      if (k === 'esc') this.open('pause');
      else if (k === 'bag') {
        $('#bagBtn').classList.remove('new');
        this.open('bag');
      } else if (k === 'emote') this.hud.toggleEmotes();
      return;
    }
    if (k === 'esc' || (k === 'bag' && this.cur === 'bag') || (k === 'a1' && g.input.mode === 'pad')) {
      if (this.closable) this.close();
    } else if (k === 'dash') {
      const a = document.activeElement as HTMLElement | null;
      if (a && this.el.contains(a)) a.click();
    }
  }
  private focus() {
    if (this.g.input.mode === 'touch') return;
    const b =
      (this.last && this.cur === 'title' ? this.el.querySelector<HTMLElement>(`[data-do="${this.last}"]`) : null) ??
      this.el.querySelector<HTMLElement>('.main:not(:disabled)') ??
      this.el.querySelector<HTMLElement>('.tabs .on') ??
      this.el.querySelector<HTMLElement>('.bd [data-do]:not(:disabled)');
    b?.focus({ preventScroll: true });
  }
  /** Move the focus with a gamepad or the arrow keys: nearest button in the pushed direction. */
  update(dt: number) {
    this.logo.update(dt);
    if (!this.g.busy && (this.cur || this.g.mode !== 'run')) pump(this.el);
    if (this.cur === 'lost' && !this.g.allDown()) this.close(true);
    if (!this.cur || this.intro || this.grab || this.g.input.mode === 'touch') return;
    this.navT -= dt;
    const p = navigator.getGamepads?.().find((q) => q?.connected),
      i = this.g.input,
      b = (n: number) => (p?.buttons[n]?.pressed ? 1 : 0),
      x = b(15) - b(14) || (Math.abs(i.mx) > 0.5 ? Math.sign(i.mx) : 0),
      y = b(13) - b(12) || (Math.abs(i.my) > 0.5 ? -Math.sign(i.my) : 0),
      d = x * 3 + y;
    if (!d) {
      this.padWas = 0;
      return;
    }
    if (d === this.padWas && this.navT > 0) return;
    this.navT = d === this.padWas ? 0.13 : 0.32;
    this.padWas = d;
    const all = [...this.el.querySelectorAll<HTMLElement>('button:not(:disabled),input')],
      a = document.activeElement as HTMLElement;
    if (!all.includes(a)) {
      all[0]?.focus();
      return;
    }
    if (a instanceof HTMLInputElement && a.type === 'range' && x) {
      a.value = `${+a.value + x * 0.05}`;
      a.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const r = a.getBoundingClientRect(),
      cx = r.x + r.width / 2,
      cy = r.y + r.height / 2;
    let best = 1e9,
      to: HTMLElement | null = null;
    for (const o of all) {
      if (o === a) continue;
      const q = o.getBoundingClientRect(),
        dx = q.x + q.width / 2 - cx,
        dy = q.y + q.height / 2 - cy,
        f = dx * x + dy * y,
        s = Math.abs(dx * y) + Math.abs(dy * x);
      if (f < 4) continue;
      const c = f + s * 2.2;
      if (c < best) {
        best = c;
        to = o;
      }
    }
    if (to) {
      to.focus();
      to.scrollIntoView({ block: 'nearest' });
      this.g.snd.play('tick', 0.4);
    }
  }
  /** The page that shows its one-time tip now. */
  private tip = '';
  /** A new character with everything open from the start. */
  private skip = false;
  spot(id: SpotId) {
    if (id === 'portal') {
      const u = this.g.save.unlocked;
      this.map = MISSIONS[Math.min(u, MISSIONS.length - 1)];
      this.tier = Math.min(this.g.save.tiers[this.map] ?? 0, 0);
    }
    this.tab = 'buy';
    if (SHOPS.includes(id as ShopId)) this.tidy(id as ShopId);
    this.g.snd.play(
      id === 'runes' || id === 'mentor' ? 'page' : id === 'tavern' ? 'door' : id === 'mirror' || id === 'portal' ? 'open' : 'shopbell',
      0.7,
    );
    this.open(id);
  }
  results(d: { r: Run; g: string }) {
    this.res = d;
  }
  /** The town has loaded after a mission. */
  arrived(id: MapId) {
    this.ready(id);
    if (this.entering && id === 'town') this.welcome();
    else {
      // Someone who joins a team on the road never sees the town first
      this.entering = false;
      if (this.cur) this.close(true);
    }
    this.sync();
    if (id === 'town' && this.res && this.g.mode === 'town') {
      this.shown = 0;
      const seen = this.res;
      setTimeout(() => {
        if (this.res === seen && this.g.mode === 'town') {
          this.open('results');
          this.reveal();
        }
      }, 650);
    } else if (id !== 'town') this.res = null;
  }
  private reveal() {
    const n = this.res?.r.found.length ?? 0;
    if (this.cur !== 'results' || this.shown >= n) return;
    const it = this.res!.r.found[this.shown++];
    this.g.snd.play(it.rar >= 4 ? 'legend' : it.rar >= 3 ? 'epic' : 'item', 0.8, 0.9 + it.rar * 0.1);
    this.el.querySelector(`[data-n="${this.shown - 1}"]`)?.classList.add('open');
    setTimeout(() => this.reveal(), it.rar >= 3 ? 650 : 260);
  }
  lost() {
    setTimeout(() => {
      if (this.g.mode === 'run' && this.g.allDown()) this.open('lost');
    }, 1700);
  }
  private enter() {
    if (this.entering) return;
    this.entering = true;
    this.intro = false;
    this.close(true);
    this.g.input.menu = this.g.locked = true;
    this.g.snd.play('summon', 0.7, 1.2);
    this.g.enterTown();
  }
  private welcome() {
    const g = this.g;
    this.entering = false;
    this.close(true);
    this.hud.keys();
    this.hud.card({ t: 'Lanternheim', s: 'The last city of light', k: 'map', c: '#ffcf7a', n: 'Welcome' });
    if (!g.save.unlocked)
      setTimeout(() => {
        if (g.mode === 'town') this.hud.say("Follow the arrow to the Mission Gate, and we're on our way.", '#ffe08a');
      }, 3600);
  }

  /** Opened through a friend's link: go straight to the room. */
  invite(code: string) {
    this.intro = false;
    this.codeIn = code
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 4);
    this.open('coop', true);
    if (!this.g.save.seen.hero) this.open('pick', true);
  }

  /** The page was loaded again in the middle of a game with friends: straight back to them. */
  rejoin(code: string, now: boolean) {
    this.invite(code);
    if (!now || this.cur !== 'coop') return;
    this.wait = 'join';
    void this.net.join(code, true);
  }

  // ---- actions
  private run(s: string) {
    const [c, a, b] = s.split(':'),
      g = this.g,
      v = g.save,
      n = this.net,
      ok = (snd = 'ui') => {
        g.snd.play(snd);
        store(v);
      },
      item = (id: string) => [...v.bag, ...Object.values(g.char.eq)].find((i) => i && i.id === +id)!;
    switch (c) {
      case 'close':
        this.close();
        return;
      case 'open':
        ok('ui');
        g.snd.play('open');
        if (this.cur === 'title') this.last = s;
        if (a === 'pick' && this.wait) this.wait = '';
        this.open(a as Panel, true);
        return;
      case 'sel':
        // Tapping the same thing again lets go of it
        this.sel = `${this.sel}` === a ? null : /^\d+$/.test(a) ? +a : a;
        this.sure = 0;
        ok('tick');
        break;
      case 'tab':
        this.tab = a;
        this.top = true;
        this.sel = null;
        ok('tick');
        break;
      case 'change':
        ok();
        this.last = s;
        this.open('pick', true);
        this.swapOnly = true;
        this.draw();
        return;
      case 'play':
        ok();
        this.last = '';
        if (!v.seen.hero) {
          this.open('pick', true);
          return;
        }
        this.enter();
        return;
      case 'hero': {
        v.seen.hero = true;
        ok();
        g.swap(a as Cls);
        if (g.mode === 'town') this.ready('town');
        this.hud.keys();
        if (this.cur === 'pick') {
          if (this.swapOnly) {
            this.close();
            return;
          }
          if (this.back.includes('coop')) {
            this.back = [];
            this.open('coop', true);
            this.back = ['title'];
          } else this.enter();
          return;
        }
        if (this.cur === 'mirror') {
          this.close();
          return;
        }
        break;
      }
      case 'start':
      case 'resume': {
        const s =
          c === 'start'
            ? begin(v, this.el.querySelector<HTMLInputElement>('#newname')?.value.trim().slice(0, 12) || 'Adventurer', a as Cls, this.skip)
            : resume(v, a);
        if (!s) {
          g.snd.play('wrong');
          this.note = 'There is no room left to save on this device. Delete a character first.';
          this.draw();
          return;
        }
        g.become(s);
        this.hud.keys();
        g.snd.play('summon', 0.7, 1.2);
        this.enter();
        return;
      }
      case 'skip':
        this.skip = !this.skip;
        ok();
        break;
      case 'forget':
        forget(a);
        this.sel = null;
        ok('tick');
        break;
      case 'mission':
        this.map = a as MapId;
        this.tier = Math.min(this.tier, v.tiers[this.map] ?? 0);
        ok('tick');
        break;
      case 'tier':
        this.tier = +a;
        ok('tick');
        break;
      case 'go':
        ok('horn');
        this.close(true);
        g.travel(this.map, this.tier);
        return;
      case 'retry':
        if (g.run) {
          this.close(true);
          g.retry();
        }
        return;
      case 'home':
        this.close(true);
        g.travel('town');
        return;
      case 'leave':
        n.close();
        this.close(true);
        g.lostHost();
        return;
      case 'title':
        n.close();
        g.toTitle();
        this.close(true);
        this.open('title');
        return;
      // co-op
      case 'host':
        this.wait = 'host';
        void n.open();
        break;
      case 'join': {
        const i = this.el.querySelector<HTMLInputElement>('#code');
        this.wait = 'join';
        void n.join(i?.value || this.codeIn);
        break;
      }
      case 'quitroom':
        n.close();
        break;
      case 'share': {
        const u = `${location.origin}${location.pathname}?rom=${n.code}`;
        if (navigator.share && g.input.mode === 'touch')
          void navigator.share({ title: 'Lightkeepers', text: `Join me in Lightkeepers! Code ${n.code}`, url: u }).catch(() => {});
        else
          void navigator.clipboard
            ?.writeText(u)
            .then(() => {
              this.copied = true;
              this.draw();
              setTimeout(() => {
                this.copied = false;
                if (this.cur === 'tavern' || this.cur === 'coop' || this.cur === 'pause') this.draw();
              }, 1600);
            })
            .catch(() => {});
        return;
      }
      // options
      case 'opt': {
        const o = v.opts as unknown as Record<string, number | boolean>;
        o[a] = b === 'x' ? !o[a] : +b;
        if (a === 'quality' || a === 'res') v.seen.quality = true;
        g.settings();
        g.snd.play('tick');
        break;
      }
      case 'stab':
        this.grabKey('');
        this.stab = a;
        this.top = true;
        ok('tick');
        break;
      case 'full':
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen().catch(() => {});
        return;
      case 'bind':
        this.grabKey(this.grab === a ? '' : a);
        ok('tick');
        break;
      case 'unbind':
        v.opts.keys = {};
        g.settings();
        this.hud.keys();
        ok();
        break;
      case 'wipe':
        wipe();
        location.reload();
        return;
      // gear
      case 'equip': {
        const it = item(a);
        if (!it || !g.wear(it)) {
          ok('wrong');
          return;
        }
        this.sel = it.id;
        break;
      }
      case 'unequip': {
        const it = item(a);
        if (v.bag.length >= BAG) return;
        delete g.char.eq[it.slot];
        v.bag.push(it);
        g.refit();
        ok('equipcloth');
        break;
      }
      case 'best': {
        let n0 = 0;
        for (const s0 of SLOTS) {
          const cand = v.bag.filter((i) => i.slot === s0 && fits(i, v.cls)).sort((x, y) => score(y) - score(x))[0],
            now = g.char.eq[s0];
          if (cand && (!now || score(cand) > score(now))) {
            v.bag.splice(v.bag.indexOf(cand), 1);
            if (now) v.bag.push(now);
            g.char.eq[s0] = cand;
            n0++;
          }
        }
        if (n0) {
          g.refit();
          ok('equipcloth');
        } else ok('wrong');
        break;
      }
      case 'kind':
        this.kind = a;
        this.top = true;
        ok('tick');
        break;
      case 'sell': {
        const it = v.bag.find((i) => i.id === +a);
        if (!it) return;
        if (it.rar >= 3 && this.sure !== it.id) {
          this.sure = it.id;
          ok('tick');
          break;
        }
        v.bag.splice(v.bag.indexOf(it), 1);
        v.gold += sellPrice(it);
        this.sel = null;
        ok('buy');
        break;
      }
      case 'selljunk': {
        const old = this.junk();
        v.gold += old.reduce((q, i) => q + sellPrice(i), 0);
        v.bag = v.bag.filter((i) => !old.includes(i));
        this.sel = null;
        ok('buy');
        break;
      }
      case 'goods': {
        // One kind, or the whole pile
        for (const k of a ? [a] : Object.keys(v.goods)) {
          v.gold += (GOODS[k]?.value ?? 0) * (v.goods[k] ?? 0);
          delete v.goods[k];
        }
        ok('buy');
        break;
      }
      case 'lift': {
        const it = item(a),
          q = it && liftCost(it, g.char.lvl);
        if (!q || !this.can(q)) {
          ok('wrong');
          return;
        }
        this.pay(q);
        lift(it, g.char.lvl);
        if (Object.values(g.char.eq).includes(it)) g.refit();
        ok('anvil');
        break;
      }
      case 'up': {
        const it = item(a),
          q = upCost(it);
        if (it.up >= 10 || !this.can(q)) {
          ok('wrong');
          return;
        }
        this.pay(q);
        it.up++;
        deed(g, 'upgrade');
        if (Object.values(g.char.eq).includes(it)) g.refit();
        ok('anvil');
        break;
      }
      case 'buy': {
        const st = v.stock[this.shelf(this.cur as ShopId)],
          it = st?.items.find((i) => i?.id === +a);
        if (!st || !it || v.gold < this.cost(it) || v.bag.length >= BAG) {
          ok('wrong');
          return;
        }
        v.gold -= this.cost(it);
        st.items = st.items.map((i) => (i === it ? null : i));
        it.isNew = true;
        v.bag.push(it);
        this.sel = it.id;
        deed(g, 'buy');
        ok('buy');
        if (b === 'wear') g.wear(it);
        break;
      }
      case 'restock': {
        const p = this.restock;
        if (v.gold < p) {
          ok('wrong');
          return;
        }
        v.gold -= p;
        delete v.stock[this.shelf(this.cur as ShopId)];
        this.tidy(this.cur as ShopId);
        this.sel = null;
        ok('buy');
        break;
      }
      case 'herb': {
        const n0 = +a,
          p = this.herbCost(n0);
        if (v.gold < p) {
          ok('wrong');
          return;
        }
        v.gold -= p;
        v.mats.herb += n0;
        ok('buy');
        break;
      }
      case 'brew': {
        const id = a as BrewId,
          p = this.brewCost(id);
        if (v.gold < p || v.brew === id) {
          ok('wrong');
          return;
        }
        v.gold -= p;
        v.brew = id;
        g.recalc(true);
        ok('buy');
        break;
      }
      // skills
      case 'rank':
      case 'slot':
      case 'form':
      case 'ultpick':
      case 'spell':
      case 'sptab': {
        const snd = runesAct(g, c, a, b);
        if (c === 'rank' && snd !== 'wrong') deed(g, 'learn');
        this.top = c === 'sptab';
        this.hud.keys();
        ok(snd);
        break;
      }
      case 'talent': {
        const [bi, ni] = [+a, +b],
          br = TALENTS[v.cls][bi],
          nd = br.nodes[ni],
          t = g.char.talents;
        this.sel = `${bi}.${ni}`;
        this.branch = bi;
        ok('ui');
        if (this.points <= 0 || talentLock(br, nd, t) || (t[nd.id] ?? 0) >= nd.max) g.snd.play('tick', 0.3);
        break;
      }
      case 'learn':
      case 'unlearn': {
        const br = TALENTS[v.cls][+a],
          nd = br.nodes[+b],
          t = g.char.talents,
          r = t[nd.id] ?? 0;
        if (c === 'learn' ? this.points > 0 && !talentLock(br, nd, t) && r < nd.max : canRefund(br, nd, t)) {
          if (c === 'learn') t[nd.id] = r + 1;
          else if (r > 1) t[nd.id] = r - 1;
          else delete t[nd.id];
          g.recalc();
          if (c === 'learn') deed(g, 'talent');
          ok(c === 'learn' ? (nd.key ? 'legend' : 'level') : 'page');
          if (c === 'learn') g.snd.play('talent');
        } else ok('wrong');
        break;
      }
      case 'branch':
        this.branch = +a;
        this.sel = null;
        this.top = true;
        ok('ui');
        break;
      case 'reset':
        g.char.talents = {};
        g.recalc();
        ok('page');
        break;
    }
    this.draw();
  }
  /** Wait for a key and give it to an action. If another action had it, the two trade places. */
  private grabKey(a: string) {
    const g = this.g,
      i = g.input;
    this.grab = a;
    i.grab = !a
      ? null
      : (code) => {
          if (code !== 'Escape' && !/^(Arrow|F\d|Meta|OS|KeyP$|KeyJ$|KeyK$)/.test(code)) {
            const own = g.save.opts.keys,
              was = i.code(a),
              other = BINDS.find(([b]) => b !== a && i.code(b) === code)?.[0];
            own[a] = code;
            if (other) own[other] = was;
            for (const [b, , d] of BINDS) if (own[b] === d) delete own[b];
            g.settings();
            this.hud.keys();
            g.snd.play('open');
          } else g.snd.play('tick');
          this.grabKey('');
          this.draw();
        };
  }
  private can(q: Record<string, number>) {
    const v = this.g.save;
    return v.gold >= q.gold && v.mats.gel >= q.gel && v.mats.core >= q.core;
  }
  private pay(q: Record<string, number>) {
    const v = this.g.save;
    v.gold -= q.gold;
    v.mats.gel -= q.gel;
    v.mats.core -= q.core;
  }
  /** Gear nobody needs: plain finds that are worse than what their wearer already has on. */
  private junk() {
    const v = this.g.save;
    return v.bag.filter(
      (i) =>
        i.rar <= 2 &&
        !i.uniq &&
        !i.set &&
        !i.up &&
        (i.cls ? [i.cls] : CLASSES.filter((c) => v.chars[c].lvl > 1 || c === v.cls)).every((c) => {
          const e = v.chars[c].eq[i.slot];
          return e && score(e) >= score(i);
        }),
    );
  }
  private better(it: Item) {
    return this.g.better(it);
  }
  get points() {
    const c = this.g.char;
    return c.lvl - 1 - spent(this.g.save.cls, c.talents);
  }
  private get restock() {
    return 30 + this.g.char.lvl * 12;
  }
  private cost(it: Item) {
    return Math.round(price(it) * (this.cur === 'trader' ? 1.25 : 1));
  }
  private herbCost(n: number) {
    return Math.round(n * (3 + this.g.char.lvl * 0.8));
  }
  private brewCost(id: BrewId) {
    return Math.round(BREW[id].cost * (1 + this.g.char.lvl * 0.35));
  }
  /** Every hero has shelves of their own, so changing hero never brings new goods. Only the jeweller serves all alike. */
  private shelf(id: ShopId) {
    return (id === 'jewel' ? id : `${id}-${this.g.save.cls}`) as ShopId;
  }
  private stock(id: ShopId) {
    const v = this.g.save,
      all = v.stock as Partial<Record<string, Stock>>,
      key = this.shelf(id);
    if (!all[key]) {
      // Saves from before had one shelf per shop. Keep it if it was made for this hero.
      const old = v.stock[id];
      all[key] = old?.cls === v.cls ? old : fillShelf(id, this.g.char.lvl, v.cls);
      store(v);
    }
    return all[key]!.items;
  }

  // ---- drawing
  draw() {
    const e = this.el,
      p = this.cur,
      from = e.dataset.p ?? '';
    e.classList.toggle('hide', !p);
    if (!p) {
      e.innerHTML = '';
      e.dataset.p = '';
      return;
    }
    const pick = e.dataset.sel === `${this.sel}`,
      act = (document.activeElement as HTMLElement | null)?.dataset?.do,
      head = this.closable,
      top = this.top;
    this.top = false;
    e.dataset.p = p;
    e.dataset.sel = `${this.sel}`;
    if (p === 'title') {
      e.innerHTML = this.title();
      e.querySelector('.title')!.prepend(this.logo.el);
      return;
    }
    const v = this.g.save;
    if (from !== p) this.still = !!from && from !== 'title';
    const html = `<div class="back"><section class="pan p-${p} ${WIDE.includes(p) ? 'wide' : ''} ${this.still ? 'still' : ''}"><header><h2>${p === 'results' && this.res && !this.res.g ? (this.g.coop ? 'You all made it home' : 'You made it home') : (TITLES[p] ?? 'Choose your hero')}${KEEPER[p] && !(p === 'runes' && !this.master) ? `<small>${KEEPER[p]}</small>` : ''}</h2>${p === 'bag' ? btn('open:runes', 'Abilities', { c: 'hop' }) : ''}${[...SHOPS, 'herbs', 'runes', 'bag'].includes(p) ? `<div class="purse">${img('coin')}${v.gold}${(p === 'bag' ? ((doorOpen(v, 'forge') ? ['gel', 'core', 'herb'] : ['herb']) as Mat[]) : p === 'herbs' ? (['herb'] as Mat[]) : p === 'smith' && this.tab === 'up' ? (['gel', 'core'] as Mat[]) : []).map((m) => `<span class="mat">${img(m)}${v.mats[m]}</span>`).join('')}</div>` : ''}${head ? btn('close', '✕', { c: 'x' }) : ''}</header><div class="bd">${this.tip === p ? `<p class="tip">${img('star')}<span>${TIP[p]}</span></p>` : ''}${this.body(p)}</div></section></div>`;
    if (from !== p) {
      e.innerHTML = html;
      return;
    }
    const t = document.createElement('template');
    t.innerHTML = html;
    const pan = e.querySelector<HTMLElement>('.pan')!,
      tall = pan.offsetHeight;
    patch(e.firstElementChild!, t.content.firstElementChild!);
    // It may grow but not shrink while it is open, or everything in it would move under the pointer
    pan.style.minHeight = `min(${tall}px, 100%)`;
    if (top) for (const o of e.querySelectorAll('.bd, .list')) o.scrollTop = 0;
    if (top || !pick) for (const o of e.querySelectorAll('.side')) o.scrollTop = 0;
    // The pressed button may be gone or turned off. Then the chosen thing takes the focus, so keys and gamepad go on from there.
    const now = document.activeElement as HTMLButtonElement | null;
    if (act && (now?.dataset.do !== act || now.disabled))
      (e.querySelector<HTMLElement>(`[data-do="${act}"]:not(:disabled)`) ?? e.querySelector<HTMLElement>('.bd .on[data-do]'))?.focus({
        preventScroll: true,
      });
  }
  private body(p: Panel): string {
    switch (p) {
      case 'pick':
      case 'mirror':
        return this.heroes();
      case 'saves':
        return this.saves();
      case 'fresh':
        return this.fresh();
      case 'coop':
      case 'tavern':
        return this.room();
      case 'options':
        return settings(this.g, this.stab, this.grab);
      case 'chip':
        return chipHelp(this.g);
      case 'help':
        return this.help();
      case 'pause':
        return this.pause();
      case 'portal':
        return this.quests();
      case 'smith':
        return this.shop('smith');
      case 'armor':
      case 'tailor':
      case 'staves':
      case 'jewel':
      case 'trader':
        return this.shop(p);
      case 'herbs':
        return this.herbs();
      case 'runes':
        return this.runes();
      case 'mentor':
        return this.mentor();
      case 'bag':
        return this.bag();
      case 'results':
        return this.result();
      case 'lost':
        return this.lostBody();
      case 'reset':
        return `<p>Every character, all equipment and all progress on this device will be gone. This can't be undone.</p><div class="row">${btn('wipe', 'Yes, delete everything', { c: 'bad' })}${btn('close', 'Keep my game', { c: 'main' })}</div>`;
      default:
        return '';
    }
  }
  private saves() {
    const v = this.g.save,
      row = (s: Save, on: boolean) => {
        const c = s.chars[s.cls],
          ask = this.sel === s.id;
        return `<li class="${on ? 'on' : ''}"><img ${heroSrc(this.g.pipe, ...this.dressed(s.cls, undefined, s))} alt=""><div><b>${esc(s.name)}</b><span>${CLASS[s.cls].n}, level ${c.lvl}</span><small>${s.unlocked ? `${Math.min(s.unlocked, MISSIONS.length)} of ${MISSIONS.length} maps cleared` : 'No maps cleared yet'}, ${s.gold} gold</small>${ask ? `<p class="dn">Delete ${esc(s.name)} for good?</p>` : ''}</div><div class="row">${
          on
            ? `${btn('play', 'Continue', { c: 'main' })}${btn('change', 'Change class')}`
            : ask
              ? `${btn(`forget:${s.id}`, 'Delete', { c: 'bad' })}${btn(`sel:${s.id}`, 'Keep')}`
              : `${btn(`resume:${s.id}`, 'Play', { c: 'main' })}${btn(`sel:${s.id}`, 'Delete')}`
        }</div></li>`;
      };
    return `<ul class="saves">${v.seen.hero ? row(v, true) : ''}${resting()
      .map((s) => row(s, false))
      .join(
        '',
      )}</ul>${btn('open:fresh', '+ New character', { c: 'plus' })}<p class="dim">Each character has their own gold, bag, levels and maps. Nothing is lost when you start a new one.</p>${this.note ? `<p class="err">${this.note}</p>` : ''}`;
  }
  private fresh() {
    return `<label class="fld">Name<input id="newname" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Adventurer"></label><h3>Choose a class to begin</h3>${this.note ? `<p class="err">${this.note}</p>` : ''}${this.heroes(true)}${btn('skip', `<i></i><span>Everything open from the start<small>Skip the first steps and their gifts</small></span>`, { c: `skip ${this.skip ? 'on' : ''}` })}`;
  }
  private title() {
    const s = this.g.save,
      c = s.chars[s.cls];
    return `<div class="title ${this.intro ? 'intro' : ''}"><p class="press">${this.g.input.mode === 'touch' ? 'Tap to begin' : 'Press any key to begin'}</p><nav aria-label="Main menu">${btn('play', s.seen.hero ? `<b>Continue</b><small>${CLASS[s.cls].n}, level ${c.lvl}</small>` : '<b>New game</b><small>Choose your hero</small>', { c: 'main' })}${btn('open:coop', 'Co-op')}${s.seen.hero ? btn('open:saves', 'Characters<small>Start a new one or switch</small>') : ''}${btn('open:options', 'Settings')}${btn('open:help', 'How to Play')}</nav></div>`;
  }
  /** The four classes. As a character of its own, each starts from nothing. */
  private heroes(anew = false) {
    const g = this.g;
    return `<div class="heroes">${CLASSES.map((c) => {
      const ch = (anew ? BLANK : g.save).chars[c],
        on = this.cur === 'mirror' && c === g.save.cls;
      return `<button data-do="${anew ? 'start' : 'hero'}:${c}" class="hero ${on ? 'on' : ''}"><img ${anew ? heroSrc(g.pipe, ...this.dressed(c, undefined, BLANK)) : this.pic(c)} alt=""><b>${CLASS[c].n}</b><em>${ch.lvl > 1 ? `Level ${ch.lvl}` : CLASS[c].t}</em><p>${CLASS[c].d}</p><span class="abs">${ch.slots.map((a) => (a ? img(a) : '')).join('')}${img(ultOf(ch, c))}</span></button>`;
    }).join(
      '',
    )}</div><p class="dim">${anew ? 'Everyone starts at level 1 with nothing on but their underwear.' : this.cur === 'mirror' ? 'Gold, materials and bag are shared between your heroes. Level, abilities and talents belong to each.' : 'You can change hero at any time by the Mirror in town.'}</p>`;
  }
  /** The hero as dressed, or as they would look with `on` as well. As attributes of an <img>. */
  private pic(c: Cls, on?: Item) {
    return heroSrc(this.g.pipe, ...this.dressed(c, on));
  }
  private dressed(c: Cls, on?: Item, s = this.g.save): [Cls, Gear, string] {
    const eq = { ...s.chars[c].eq, ...(on ? { [on.slot]: on } : {}) };
    return [c, gearOf(eq, c), `p${c}${SLOTS.map((s) => `${eq[s]?.id ?? 0}+${eq[s]?.up ?? 0}`).join()}`];
  }
  /** Get the pictures of the menus ahead of time. The first of each kind is made at once, since its shader takes long. */
  private ready(id: MapId) {
    const g = this.g,
      v = g.save,
      town = id === 'town',
      own = [...Object.values(g.char.eq), ...v.bag],
      all = town ? [...own, ...SHOPS.flatMap((s) => this.stock(s))] : own,
      items = all.filter((i): i is Item => !!i);
    portrait(g.pipe, ...this.dressed(v.cls));
    if (items[0]) itemIcon(g.pipe, items[0], v.cls);
    prepare(
      g.pipe,
      items,
      v.cls,
      (town || id === 'title' ? CLASSES : [v.cls]).map((c) => this.dressed(c)),
    );
  }
  private room() {
    const n = this.net,
      g = this.g,
      s = n.state,
      name = `<label class="fld">Your name<input id="name" value="${esc(g.save.name)}" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false"></label>`,
      err = n.error ? `<p class="err">${n.error}</p>` : '';
    if (s === 'open' || s === 'joined')
      return `${name}<div class="code"><small>${s === 'open' ? 'Your room code' : 'You are in the room'}</small><b>${n.code}</b>${this.shareBtn('main')}</div><ul class="mates">${[...g.heroes.values()].map((h) => `<li>${img(CLASS[h.cls].hit)}<b>${esc(h.name)}</b><span>${CLASS[h.cls].n}, level ${h.lvl}</span></li>`).join('')}</ul><p class="dim">${s === 'open' ? 'Your friend opens the link or types the code. Enemies and bosses adapt to the number of players, and everyone gets their own loot.' : `The host chooses missions at the gate.${n.ping ? ` Delay ${n.ping} ms.` : ''}`}</p>${btn('quitroom', s === 'open' ? 'Close the room' : 'Leave the room')}`;
    if (s === 'opening' || s === 'joining')
      return `<p class="wait">${s === 'opening' ? 'Opening a room' : `Connecting to ${n.code}`} …</p>`;
    return `${err}${name}<div class="two"><div><h3>Create a room</h3><p class="dim">You get a four-letter code to share with up to three friends.</p>${btn('host', 'Open room', { c: 'main' })}</div><div><h3>Join a friend</h3><label class="fld">Room code<input id="code" value="${esc(this.codeIn)}" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD"></label>${btn('join', 'Join')}</div></div><button class="mini" data-do="open:${g.mode === 'title' ? 'pick' : 'mirror'}">${img(CLASS[g.save.cls].hit)}You are playing the ${CLASS[g.save.cls].n.toLowerCase()}. Bytt helt</button><p class="dim">Best together: ice, fire and lightning stick to enemies, and one good weapon hit sets it all off at once. Try bringing different heroes.</p>`;
  }
  private help() {
    const m = this.g.input.mode,
      K1 = (a: string) => keyName(this.g.input.code(a)),
      K =
        m === 'touch'
          ? [
              ['Left thumb', 'Move'],
              ['Large button', 'Attack. Hold for a combo'],
              ['The axe', 'Heavy attack. Hold to charge, release when it flashes. In the middle of a combo it becomes a different strike'],
              ['The arrow', 'Dash. Nothing can hurt you in the middle of a dash'],
              ['Ability buttons', 'Tap to aim by itself, or drag to choose a direction'],
              ['The flask', 'Drink. Uses three moongrass'],
            ]
          : m === 'pad'
            ? [
                ['Left stick', 'Move'],
                ['X', 'Attack. Hold for a combo'],
                ['LT', 'Heavy attack. Hold to charge, release when it flashes. In the middle of a combo it becomes a different strike'],
                ['A', 'Dash'],
                ['RB, B, Y', 'Abilities. The right stick aims'],
                ['RT', 'Ultimate'],
                ['LB', 'Drink'],
                ['D-pad up', 'Use'],
              ]
            : [
                [['up', 'left', 'down', 'right'].map(K1).join(' '), 'Move'],
                ['Left mouse button', 'Attack. Hold for a combo'],
                [
                  `Right mouse button or ${K1('heavy')}`,
                  'Heavy attack. Hold to charge, release when it flashes. In the middle of a combo it becomes a different strike',
                ],
                [K1('dash'), 'Dash. Nothing can hurt you in the middle of a dash'],
                [['a0', 'a1', 'a2'].map(K1).join(', '), 'Abilities'],
                [K1('ult'), 'Ultimate'],
                [K1('potion'), 'Drink. Uses three moongrass. The flask holds four sips per trip, and each lit lantern gives one back'],
                [K1('use'), 'Use'],
                [K1('wear'), 'Wear what you just found'],
                [K1('bag'), 'Equipment'],
                [K1('emote'), 'Say something to the team'],
              ];
    K.push(['Dash, then attack', 'A special attack straight out of the dash']);
    return `<dl class="keys">${K.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><h3>Stagger</h3><p>Heavy attacks and finishers knock enemies off balance. A staggered enemy takes far more damage from the next heavy attack. Enemies thrown into walls or into each other get hurt.</p><h3>Synergy</h3><p>Magic leaves a condition on the enemy. A strike of steel sets it off. It works alone too, but does 50% more when two players work together.</p><ul class="syn">${Object.values(
      SYNERGY,
    )
      .map((s) => `<li><b style="color:${s.col}">${s.name.replace('!', '')}</b> ${s.text}</li>`)
      .join(
        '',
      )}</ul><h3>For those who want to get good</h3><ul class="tips"><li>Dash at the last moment for a <b>Perfect</b>. Time slows down, and you get the dash back.</li><li>Press attack again just as the last strike lands. Five in a row gives full flow and faster attacks.</li><li>Vary your attacks. Higher style gives more gold and better loot.</li><li>Clear a wave without being hit, and a chest appears.</li><li>Everything you find can be worn right away, even during a mission. Tap the suggestion that appears, or open your bag.</li><li>The red altars make the next wave more dangerous, with more loot.</li><li>Enemies can knock each other into lava, water and their own bombs.</li></ul>`;
  }
  private pause() {
    const g = this.g,
      n = this.net,
      run = g.mode === 'run',
      guest = !g.isHost,
      room = n.state === 'open' || n.state === 'joined';
    return `${room ? `<div class="invite"><div><small>Room code</small><b>${n.code}</b></div>${this.shareBtn()}</div>` : ''}<nav class="col">${btn('close', 'Continue', { c: 'main' })}${btn('open:bag', 'Equipment')}${btn('open:runes', 'Abilities')}${run ? '' : btn('open:coop', room ? 'The room and your friends' : 'Co-op')}${btn('open:options', 'Settings')}${btn('open:help', 'How to Play')}${run ? (guest ? btn('leave', 'Leave the team') : btn('home', 'Give up and go home')) : btn('title', 'Main menu')}</nav>${run && g.coop ? '<p class="dim">The fight goes on while you look at this.</p>' : ''}`;
  }
  private shareBtn(c = '') {
    return btn('share', this.copied ? 'Link copied' : this.g.input.mode === 'touch' ? 'Share the link' : 'Copy the link', { c });
  }
  private quests() {
    const s = this.g.save,
      d = MAPS[this.map],
      open = (i: number) => i <= s.unlocked,
      top = s.tiers[this.map] ?? 0,
      tiers = Math.min(TIERS.length, top + 1),
      b = s.best[`${this.map}${this.tier}`],
      lv = Math.max(d.lvl + this.tier * 8, top ? this.g.char.lvl - AHEAD : 0),
      hard = lv - this.g.char.lvl,
      first = wins(s, s.cls, MISSIONS.indexOf(this.map));
    return `<div class="quest"><ol>${MISSIONS.map((id, i) => {
      const m = MAPS[id],
        t = s.tiers[id] ?? 0;
      return `<li><button data-do="mission:${id}" class="${id === this.map ? 'on' : ''}" ${open(i) ? '' : 'disabled'} style="--c:${m.colour}"><i>${open(i) ? i + 1 : img('lock')}</i><b>${open(i) ? m.name : '???'}</b><small>${open(i) ? (t ? `${'★'.repeat(Math.min(5, t))} Cleared` : 'New') : 'Clear the map before'}</small></button></li>`;
    }).join(
      '',
    )}</ol><div class="info" style="--c:${d.colour}"><div class="view v-${this.map}"><h3>${d.name}</h3><span>${d.sub}</span></div><p>${d.story}</p><p class="stat"><span>${img('skull')}${d.bossName}</span><span>${img('attack')}${d.journey?.zones.length ?? 0} areas</span><span class="${hard > 4 ? 'dn' : ''}">Level ${lv}</span>${b ? `<span>${img('clock')}${time(b.t)}, grade ${b.g}</span>` : ''}</p>${tiers > 1 ? `<div class="seg tiers">${Array.from({ length: tiers }, (_, i) => btn(`tier:${i}`, TIERS[i], { c: this.tier === i ? 'on' : '' })).join('')}</div>` : ''}${first.length ? `<h4>First win</h4>${this.gains(first)}` : ''}${hard > 4 ? '<p class="err">This will be tough. The smith and the trainer can help you first.</p>' : ''}${this.host ? btn('go', this.g.coop ? `Set out together (${this.g.heroes.size})` : 'Set out', { c: 'main' }) : '<p class="dim">The host chooses the mission.</p>'}</div></div>`;
  }

  /** Things to look forward to, one on each line. */
  private gains(l: Opened[]) {
    return `<ul class="ahead">${l.map((o) => `<li>${img(o.icon)}<span><b>${o.name}</b><small>${o.text}</small></span></li>`).join('')}</ul>`;
  }

  // ---- items
  private cell(it: Item | undefined, slot: Slot | null) {
    if (!it) return `<div class="sl e" title="${slot ? SLOT_NAME[slot] : ''}">${slot ? `<img src="${icon(slot)}" alt="">` : ''}</div>`;
    const g = this.g,
      c = RARITY[it.rar].col;
    return `<button class="sl r${it.rar} ${this.sel === it.id ? 'sel' : ''} ${fits(it, g.save.cls) ? '' : 'no'}" style="--c:${c}" data-do="sel:${it.id}" aria-label="${esc(it.name)}" title="${esc(it.name)}"><img ${itemSrc(g.pipe, it, g.save.cls)} alt="">${it.up ? `<s>+${it.up}</s>` : ''}${it.isNew ? '<em></em>' : ''}${!Object.values(g.char.eq).includes(it) && this.better(it) ? '<u></u>' : ''}</button>`;
  }
  /** Everything about one thing, with the difference from what is worn now on every line. */
  private detail(it: Item, acts: string, next = false, me = '') {
    const g = this.g,
      own = g.char.eq,
      worn = Object.values(own).includes(it),
      other = !fits(it, g.save.cls),
      e = worn || other || next ? undefined : own[it.slot],
      up = next && it.up < 10 ? { ...it, up: it.up + 1 } : undefined,
      keys = [...new Set([...Object.keys(it.stats), ...Object.keys(e?.stats ?? {})])] as Stat[],
      set = it.set ? SETS[it.set] : undefined,
      n = it.set ? setCount(own, it.set) : 0,
      // The set box below already names the set
      lore = set ? '' : loreOf(it),
      say = worn
        ? '<span class="tag">You are wearing it</span>'
        : other
          ? `<span class="tag">Only for the ${CLASS[it.cls!].n.toLowerCase()}</span>`
          : next
            ? ''
            : !own[it.slot]
              ? '<span class="tag up">You have nothing here yet</span>'
              : this.better(it)
                ? '<span class="tag up">Better than yours</span>'
                : '<span class="tag dn">Weaker than yours</span>';
    const loss = e ? perks(e) : [];
    return `<div class="det" style="--c:${RARITY[it.rar].col}"><div class="hd">${me ? `<img class="me" ${me} alt="">` : ''}<img ${itemSrc(g.pipe, it, g.save.cls)} alt=""><div><h3>${esc(it.name)}${it.up ? ` +${it.up}` : ''}</h3><small>${kindOf(it)}, level ${it.lvl}</small>${say}</div></div>${perkLines(it)}${loss.map((p) => `<p class="perk off">You give up: ${p.t}</p>`).join('')}<table><tr><th>${SLOT_NAME[it.slot]}</th><td>${up ? 'Now' : 'This'}</td><td>${up ? `+${it.up + 1}` : e ? 'Change' : ''}</td></tr>${keys
      .map((k) => {
        const a = statOf(it, k),
          d = up ? statOf(up, k) - a : e ? a - statOf(e, k) : 0,
          pc = STAT_NAME[k].startsWith('% ') ? '%' : '';
        return `<tr class="${a ? '' : 'gone'}"><th>${cap(STAT_NAME[k].replace('% ', ''))}</th><td>${a ? `+${num(a)}${pc}` : 'none'}</td><td class="${d > 0 ? 'up' : 'dn'}">${Math.abs(d) > 0.05 ? `${d > 0 ? '▲' : '▼'} ${num(Math.abs(d))}` : ''}</td></tr>`;
      })
      .join('')}</table>${
      set
        ? `<div class="set" style="--c:${set.col}"><b>${set.name}</b> <span>${n} of ${set.slots.length} on you</span><p>${set.slots.map((k) => `<i class="${own[k]?.set === it.set ? 'lit' : ''}">${SLOT_NAME[k]}</i>`).join(' ')}</p>${set.bonus.map((b) => `<p class="${n >= b.n ? 'lit' : ''}">${b.n} pieces: ${b.text}</p>`).join('')}</div>`
        : ''
    }${e ? `<p class="dim vs">Compared with ${esc(e.name)}${e.up ? ` +${e.up}` : ''}, which you are wearing.</p>` : ''}${lore ? `<p class="lore">${lore}</p>` : ''}<div class="row">${acts}</div></div>`;
  }
  /** A price that shows what is missing in red. */
  private bill(q: { gold: number; gel: number; core: number }) {
    const v = this.g.save;
    return `<div class="bill">${(['gold', 'gel', 'core'] as const)
      .filter((k) => q[k])
      .map((k) => {
        const has = k === 'gold' ? v.gold : v.mats[k];
        return `<span class="${has < q[k] ? 'dn' : ''}">${img(k === 'gold' ? 'coin' : k)}${q[k]}<small>${k === 'gold' ? 'gold' : MAT_NAME[k].toLowerCase()}, you have ${has}</small></span>`;
      })
      .join('')}</div>`;
  }
  private bagCells(list: Item[], fill = 0) {
    return `<div class="grid">${[...list]
      .sort(
        (x, y) =>
          +fits(y, this.g.save.cls) - +fits(x, this.g.save.cls) ||
          +this.better(y) - +this.better(x) ||
          y.rar - x.rar ||
          score(y) - score(x),
      )
      .map((i) => this.cell(i, null))
      .join('')}${Array.from({ length: Math.max(0, fill - list.length) }, () => '<div class="sl e"></div>').join('')}</div>`;
  }
  private goodsList(sell: boolean) {
    const v = this.g.save,
      all = Object.keys(v.goods)
        .filter((k) => v.goods[k] && GOODS[k])
        .sort((a, b) => GOODS[b].value - GOODS[a].value);
    if (!all.length)
      return `<p class="dim">${sell ? 'You have no treasures to sell. Monsters drop them.' : 'No treasures yet. Monsters drop them, and the shops pay well.'}</p>`;
    return `<ul class="goods">${all
      .map((k) => {
        const q = GOODS[k],
          n = v.goods[k];
        return `<li style="--c:${RARITY[q.rar].col}">${img(`good-${k}`)}<div><b>${q.name}</b> <i>× ${n}</i><small>${q.text}</small></div>${sell ? btn(`goods:${k}`, `Sell ${cost({ gold: q.value * n })}`) : cost({ gold: q.value * n })}</li>`;
      })
      .join('')}</ul>`;
  }
  private bag() {
    const g = this.g,
      s = g.save,
      it = [...s.bag, ...Object.values(g.char.eq)].find((i) => i && i.id === this.sel),
      worn = it && Object.values(g.char.eq).includes(it),
      S = sheet(g.char, s.cls, s.brew),
      a = S.s,
      act = !it
        ? ''
        : worn
          ? btn(`unequip:${it.id}`, 'Take off', { off: s.bag.length >= BAG })
          : btn(`equip:${it.id}`, 'Wear', { c: 'main', off: !fits(it, s.cls) }),
      loot = Object.values(s.goods).reduce((p, n) => p + n, 0);
    if (it?.isNew) it.isNew = false;
    const col = (q: Slot[]) =>
        `<div>${q.map((k) => `<span>${this.cell(g.char.eq[k], k)}<small>${SLOT_NAME[k]}</small></span>`).join('')}</div>`,
      try1 = it && !worn && fits(it, s.cls) ? it : undefined,
      list = s.bag.filter(KINDS[this.kind]?.[1] ?? (() => true)),
      row = (n: string, v: string) => `<tr><th>${n}</th><td>${v}</td></tr>`;
    const sum = `<div class="det sum"><h3>${esc(s.name)}</h3><small>${CLASS[s.cls].n}, level ${g.char.lvl}</small><table>${row('Health', `${S.hp}`)}${row('Damage', num(a.dmg))}${row('Armor', `${Math.round(a.armor)}`)}${row('Critical chance', `${Math.round(a.crit)}%`)}${row('Ability damage', `+${Math.round(a.power)}%`)}${row('Synergy damage', `+${Math.round(a.syn)}%`)}${row('Attack speed', `+${Math.round(a.speed)}%`)}${row('Cooldown reduction', `${Math.round(a.cdr)}%`)}${s.brew ? row(BREW[s.brew].name, BREW[s.brew].text) : ''}</table><p class="dim">Tap something to take a closer look.</p></div>`;
    return `<div class="split ${it ? '' : 'none'}"><div class="list"><div class="doll">${col(['helm', 'shoulder', 'chest', 'cape', 'legs'])}<figure><img ${this.pic(s.cls, try1)} alt="">${try1 ? '<figcaption>This is how it looks on you</figcaption>' : ''}</figure>${col(['sword', 'gloves', 'amulet', 'ring', 'boots'])}</div><div class="tabs kinds">${Object.entries(
      KINDS,
    )
      .map(([k, [t]]) => btn(`kind:${k}`, k === 'goods' && loot ? `${t} <i>${loot}</i>` : t, { c: this.kind === k ? 'on' : '' }))
      .join('')}</div>${
      this.kind === 'goods'
        ? `${this.goodsList(false)}${loot ? `<p class="dim">All of it is worth ${goodsWorth(s.goods)} gold in the shops.</p>` : ''}`
        : `<div class="bar2"><span>${s.bag.length} of ${BAG} slots used</span>${btn('best', 'Wear the best', { off: !s.bag.some((i) => this.better(i)) })}</div>${this.bagCells(list, this.kind === 'all' ? 16 : 0)}${list.length ? '' : '<p class="dim">None of this in your bag.</p>'}`
    }</div><aside class="side">${it ? btn(`sel:${it.id}`, '✕', { c: 'hush' }) + this.detail(it, act) : sum}</aside></div>`;
  }
  /** One line of a shop: what it is, what it would change, and what it costs. */
  private ware(i: Item) {
    const g = this.g,
      mine = fits(i, g.save.cls),
      worn = g.char.eq[i.slot],
      p = this.cost(i),
      say = !mine
        ? `<em>Only for the ${CLASS[i.cls!].n.toLowerCase()}</em>`
        : `${gains(i, worn)
            .map((q) => `<em class="${q.up ? 'up' : 'dn'}">${q.t}</em>`)
            .join('')}`;
    return `<li><button data-do="sel:${i.id}" class="ware ${this.sel === i.id ? 'on' : ''} ${mine ? '' : 'no'}" style="--c:${RARITY[i.rar].col}"><img ${itemSrc(g.pipe, i, g.save.cls)} alt=""><span><b>${esc(i.name)}</b><small>${kindOf(i)}, level ${i.lvl}</small><span class="gain">${say}</span>${perks(
      i,
    )
      .map((q) => `<small class="perk ${q.deal ? 'deal' : ''}">${q.t}</small>`)
      .join(
        '',
      )}</span><span class="buy">${mine ? (this.better(i) ? '<i class="up">Better</i>' : '<i>Weaker</i>') : ''}<span class="cost ${g.save.gold < p ? 'dn' : ''}">${img('coin')}${p}</span></span></button></li>`;
  }
  /** What the hero can use and is better comes first. Only on the way in, so nothing moves while you look. */
  private tidy(id: ShopId) {
    const q = this.stock(id),
      v = (i: Item | null) => (!i ? 0 : !fits(i, this.g.save.cls) ? 1 : this.better(i) ? 3 : 2);
    q.sort((a, b) => v(b) - v(a) || (a && b ? score(b) - score(a) : 0));
  }
  /** Shelves with real things on them. Tap one to see it on. */
  private shop(id: ShopId) {
    const g = this.g,
      s = g.save,
      T = this.tab,
      tabs = `<div class="tabs">${[['buy', 'Buy'], ...(id === 'smith' && doorOpen(s, 'forge') ? [['up', 'Upgrade']] : []), ['sell', 'Sell']]
        .map(([k, t]) => btn(`tab:${k}`, t, { c: T === k ? 'on' : '' }))
        .join('')}</div>`;
    if (T === 'sell') return tabs + this.sellTab();
    if (T === 'up') return tabs + this.upTab();
    const st = this.stock(id),
      it = st.find((i) => i && i.id === this.sel) ?? Object.values(g.char.eq).find((i) => i && i.id === this.sel),
      full = s.bag.length >= BAG,
      poor = !!it && s.gold < this.cost(it),
      mine = it && fits(it, s.cls),
      acts = !it
        ? ''
        : !st.includes(it)
          ? ''
          : `${mine ? btn(`buy:${it.id}:wear`, `Buy and wear ${cost({ gold: this.cost(it) })}`, { c: 'main', off: poor || full }) : ''}${btn(`buy:${it.id}`, mine ? 'Put in bag' : `Buy ${cost({ gold: this.cost(it) })}`, { off: poor || full })}${full ? '<p class="err">Your bag is full.</p>' : poor ? `<p class="dn">You are missing ${this.cost(it) - s.gold} gold.</p>` : ''}`,
      say = `<p class="say">“${GREET[id]}”</p>`;
    return `${tabs}<div class="split ${it ? '' : 'none'}"><div class="list">${say}<ul class="wares">${st
      .map((i) => (i ? this.ware(i) : '<li class="sold">Sold</li>'))
      .join(
        '',
      )}</ul>${id === 'trader' ? '' : `<div class="bar2"><span>New goods arrive after every mission.</span>${btn('restock', `Restock now ${cost({ gold: this.restock })}`, { off: s.gold < this.restock })}</div>`}</div><aside class="side"><figure class="try"><img ${this.pic(s.cls, mine ? it : undefined)} alt="">${it ? '' : '<figcaption>Tap an item to see it on you.</figcaption>'}</figure>${it ? btn(`sel:${it.id}`, '✕', { c: 'hush' }) + this.detail(it, acts, false, mine ? this.pic(s.cls, it) : '') : ''}</aside></div>`;
  }
  private sellTab() {
    const s = this.g.save,
      it = s.bag.find((i) => i.id === this.sel),
      old = this.junk(),
      worth = goodsWorth(s.goods),
      ask = it && this.sure === it.id;
    return `<div class="split ${it ? '' : 'none'}"><div class="list"><div class="bar2"><b>Treasures</b><span></span>${worth ? btn('goods:', `Sell all ${cost({ gold: worth })}`, { c: 'main' }) : ''}</div>${this.goodsList(true)}<div class="bar2"><b>Equipment in your bag</b><span></span>${old.length ? btn('selljunk', `Sell ${old.length} weak ${cost({ gold: old.reduce((q, i) => q + sellPrice(i), 0) })}`) : ''}</div>${s.bag.length ? this.bagCells(s.bag) : '<p class="dim">Your bag is empty.</p>'}</div><aside class="side">${it ? btn(`sel:${it.id}`, '✕', { c: 'hush' }) + this.detail(it, btn(`sell:${it.id}`, `${ask ? `Sure? ${RARITY[it.rar].name} sells` : 'Sell'} ${cost({ gold: sellPrice(it) })}`, { c: ask ? 'bad' : 'main' })) : '<div class="det sum"><p class="dim">Tap something in your bag to see what it is worth.</p><p class="dim">"Weak" means common, magic and rare things that are worse than what your heroes wear. Epic and legendary things are never included.</p></div>'}</aside></div>`;
  }
  private upTab() {
    const g = this.g,
      on = Object.values(g.char.eq).filter(Boolean) as Item[],
      it = [...on, ...g.save.bag].find((i) => i.id === this.sel),
      q = it && upCost(it),
      up = it && liftCost(it, g.char.lvl);
    return `<div class="split ${it ? '' : 'none'}"><div class="list"><h3>On you</h3>${on.length ? `<div class="grid">${on.map((i) => this.cell(i, null)).join('')}</div>` : '<p class="dim">You are not wearing anything.</p>'}<h3>In your bag</h3>${g.save.bag.length ? this.bagCells(g.save.bag) : '<p class="dim">Your bag is empty.</p>'}</div><aside class="side">${
      it
        ? btn(`sel:${it.id}`, '✕', { c: 'hush' }) +
          this.detail(
            it,
            `${it.up >= 10 ? '<p class="up">It is upgraded as far as it goes.</p>' : `<div class="deal">${this.bill(q!)}${btn(`up:${it.id}`, `Upgrade to +${it.up + 1}`, { c: 'main', off: !this.can(q!) })}</div>`}${up ? `<div class="deal"><p>Reforge it to level ${g.char.lvl}, so it keeps up with you.</p>${this.bill(up)}${btn(`lift:${it.id}`, 'Reforge', { off: !this.can(up) })}</div>` : ''}`,
            true,
          )
        : `<div class="det sum"><p>Choose something to improve.</p><p class="dim">Each step gives 12% more of everything on the item, up to +10. ${MAT_NAME.gel} and ${MAT_NAME.core.toLowerCase()}s are found on enemies.</p></div>`
    }</aside></div>`;
  }
  private herbs() {
    const s = this.g.save;
    return `<p class="say">“Three moongrass in a bottle. The rest is just warm water and good faith.”</p><p class="dim">Each drink uses three moongrass. You have enough for ${Math.floor(s.mats.herb / 3)}, and the flask holds four per trip.</p><div class="row">${[3, 9, 30].map((n) => btn(`herb:${n}`, `${n} moongrass ${cost({ gold: this.herbCost(n) })}`, { off: s.gold < this.herbCost(n) })).join('')}</div><h3>Brews</h3><p class="dim">You can have one brew in you at a time. It lasts until you are home from your next mission.</p><ul class="wares">${(
      Object.keys(BREW) as BrewId[]
    )
      .map((k) => {
        const b = BREW[k],
          p = this.brewCost(k),
          on = s.brew === k;
        return `<li><button data-do="brew:${k}" class="ware ${on ? 'on' : ''}" style="--c:${b.col}" ${on || s.gold < p ? 'disabled' : ''}>${img(`brew-${k}`)}<span><b>${b.name}</b><small>${b.text}</small></span>${on ? '<span class="up">Drunk</span>' : `<span class="cost">${img('coin')}${p}</span>`}</button></li>`;
      })
      .join('')}</ul>`;
  }
  private runes() {
    return runesPanel(this.g, this.master);
  }
  private branch = 0;
  private mentor() {
    const g = this.g,
      t = g.char.talents,
      P = this.points,
      B = TALENTS[g.save.cls],
      [bi, ni] = typeof this.sel === 'string' ? this.sel.split('.').map(Number) : [-1, -1],
      nd = B[bi]?.nodes[ni],
      c = g.char;
    const tree = (b: (typeof B)[number], i: number) => {
      const X = (n: { c: number }) => 50 + n.c * 100,
        Y = (n: { r: number }) => 45 + n.r * 90,
        // The roads between talents light up once you have walked them.
        roads = b.nodes
          .flatMap((n) =>
            n.req.map((q) => {
              const o = b.nodes.find((k) => k.id === q)!,
                on = t[q] ? (t[n.id] ? 'f' : talentLock(b, n, t) ? '' : 'h') : '';
              return `<path class="${on}" d="M${X(o)} ${Y(o)}V${Y(n) - 45}H${X(n)}V${Y(n)}"/>`;
            }),
          )
          .sort((p, q) => p.indexOf('"') - q.indexOf('"') || p.length - q.length)
          .join(''),
        forks = b.nodes
          .filter((n) => n.alt)
          .map((n, k, all) => (k ? `<text x="${(X(all[0]) + X(n)) / 2}" y="${Y(n) + 6}">or</text>` : ''))
          .join('');
      return `<section class="${this.branch === i ? 'on' : ''}" style="--c:${b.col}"><h3>${b.name}<small>${branchSpent(b, t)} points</small></h3><p class="dim">${b.sub}</p><div class="web"><svg viewBox="0 0 300 540" preserveAspectRatio="none">${roads}</svg><svg viewBox="0 0 300 540" class="or">${forks}</svg>${b.nodes
        .map((n, j) => {
          const r = t[n.id] ?? 0,
            lock = r ? '' : talentLock(b, n, t);
          return `<button data-do="talent:${i}:${j}" style="grid-area:${n.r + 1}/${n.c + 1}" class="${lock ? '' : 'o'} ${r ? 'h' : ''} ${r >= n.max ? 'm' : ''} ${n.key ? 'key' : ''} ${n.alt ? 'alt' : ''} ${!lock && !r && P > 0 ? 'can' : ''} ${bi === i && ni === j ? 'sel' : ''}" aria-label="${n.name}, ${r} of ${n.max}">${img(n.id === 'edge' ? CLASS[g.save.cls].hit : (TALENT_ICON[n.id] ?? n.id))}<small>${r}/${n.max}</small><span>${n.name}</span></button>`;
        })
        .join('')}</div></section>`;
    };
    let info =
      '<p class="dim">You get one point per level. Tap a talent to read about it. At the bottom of each branch waits one that changes the whole way you play.</p>';
    if (nd) {
      const r = t[nd.id] ?? 0,
        b = B[bi],
        full = r >= nd.max,
        lock = full ? '' : talentLock(b, nd, t);
      info = `<div style="--c:${b.col}"><h3>${nd.name}<small>${nd.key ? 'Key talent' : nd.alt ? 'Crossroads' : `Level ${r} of ${nd.max}`}</small></h3><p>${talentText(nd, r)}.</p>${r && !full && nd.per ? `<p class="up">Next: ${talentText(nd, r + 1)}.</p>` : ''}${lock ? `<p class="dn">${lock}</p>` : ''}<div class="row">${full ? '' : btn(`learn:${bi}:${ni}`, r ? 'Improve' : 'Learn', { c: 'main', off: P <= 0 || !!lock })}${r ? btn(`unlearn:${bi}:${ni}`, 'Take back', { off: !canRefund(b, nd, t) }) : ''}</div></div>`;
    }
    return `<div class="bar2"><b class="${P > 0 ? 'up' : ''}">${P > 0 ? `${P} points to spend` : 'No points to spend'}</b><span>Level ${c.lvl}, ${Math.round((c.xp / xpNeed(c.lvl)) * 100)}% to next</span>${btn('reset', 'Start over (free)', { off: !spent(g.save.cls, t) })}</div><div class="tabs branches">${B.map((b, i) => btn(`branch:${i}`, `${b.name} ${branchSpent(b, t) || ''}`, { c: this.branch === i ? 'on' : '' })).join('')}</div><div class="tree">${B.map(tree).join('')}</div><div class="det thin talent">${info}</div>`;
  }
  private result() {
    const { r, g } = this.res!,
      it = r.found.find((i) => i.id === this.sel),
      own = it && this.g.save.bag.includes(it),
      S = this.g.save,
      d = MAPS[r.map],
      worth = goodsWorth(r.goods),
      rows: [string, string][] = [
        ['Time', time(r.t)],
        ['Defeated', `${r.kills}`],
        ['Synergy', `${r.syn}`],
        ['Perfect dashes', `${r.perfect}`],
        ['Hits taken', `${r.hurt}`],
        ['Best style', STYLE[r.style] || 'None'],
        ['Gold', `+${r.gold}`],
        ['Experience', `+${r.xp}${this.g.char.lvl > r.lvl0 ? `, level ${this.g.char.lvl}!` : ''}`],
      ];
    return `<div class="res"><div class="grade g${g || 'x'}"><small>${d.name}${r.tier ? `, ${TIERS[r.tier]}` : ''}</small><b>${g || '…'}</b><span>${g === 'S' ? 'Flawless. You got an extra item.' : g ? `${d.bossName} is defeated` : 'Loot and experience are yours either way'}</span></div><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>${
      worth
        ? `<div class="bar2"><b>Treasures</b><span></span>${cost({ gold: worth })}</div><div class="spoils">${Object.keys(r.goods)
            .map((k) => `<span style="--c:${RARITY[GOODS[k].rar].col}">${img(`good-${k}`)}<b>${GOODS[k].name}</b> × ${r.goods[k]}</span>`)
            .join('')}</div><p class="dim">Sell them in one of the shops.</p>`
        : ''
    }${r.found.length ? `<div class="bar2"><b>Equipment you found</b></div><div class="grid found">${r.found.map((i, n) => `<div class="card ${n < this.shown ? 'open' : ''}" data-n="${n}" style="--c:${RARITY[i.rar].col}">${this.cell(i, null)}</div>`).join('')}</div>` : ''}${it ? (own ? this.detail(it, btn(`equip:${it.id}`, 'Wear', { c: 'main', off: !fits(it, S.cls) })) : Object.values(this.g.char.eq).includes(it) ? this.detail(it, '<p class="up">You are wearing it.</p>') : '') : r.found.length ? '<p class="dim">Tap an item to wear it.</p>' : ''}<div class="bar2"><b>Coming up</b></div>${this.gains(ahead(S))}<div class="row end">${this.points > 0 ? `<p class="up">You have ${this.points} talent ${this.points === 1 ? 'point' : 'points'} to spend with Tor, the trainer.</p>` : ''}${btn('close', 'Continue', { c: 'main' })}</div>`;
  }
  private lostBody() {
    const g = this.g,
      left = RISES - (g.run?.falls ?? 0);
    return `<p>${g.map.def.journey?.zones[g.quest.i]?.name ?? g.map.def.bossName} stood their ground.</p><ul class="toll">${g.lesson ? `<li class="up">You learned from the fight: +${g.lesson} experience</li>` : ''}<li>You keep your experience and equipment</li>${g.tollNow || g.tollGoods ? `<li class="dn">You lose half of what you gathered on this trip: ${g.tollNow} gold${g.tollGoods ? ` and ${g.tollGoods} things to sell` : ''}</li>` : ''}<li>${left ? `The lantern can raise you ${left === 1 ? 'one more time' : `${left} more times`} on this trip` : 'The lantern has no light left. Go home, grow stronger and come back'}</li></ul>${g.bossE ? `<p class="hint">${g.map.def.hint}</p>` : ''}<div class="row">${g.isHost ? (left > 0 ? btn('retry', 'Rise again', { c: 'main' }) : '') + btn('home', 'To Lanternheim', { c: left > 0 ? '' : 'main' }) : '<p class="dim">The host decides whether you try again.</p>' + btn('leave', 'Leave the team')}</div>`;
  }
}
