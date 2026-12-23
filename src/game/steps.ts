import { MAPS, MISSIONS } from '../world/maps';
import type { SpotId } from '../world/town';
import { ABILITIES } from './data';
import type { Game } from './game';
import type { Cls } from '../entities/gear';
import { store, type Save } from './items';
import { newAt, taughtBy, ultOf } from './spells';

/**
 * The first hours of a new character. Things open one at a time, small deeds teach the game, and there is
 * always something near ahead. `save.early` holds the doors shut. A save from before this has them all open.
 */

// ------------------------------------------------------------------ what is open
/** The level each button of the fight wakes at, the ultimate last. The first is there from the start. */
export const SLOT_AT = [1, 2, 4, 5];
/** Whether button i (0-3) can be used yet. From the second map on they all can, also for a new class. */
export const slotOpen = (s: Save, i: number, lvl = s.chars[s.cls].lvl) => !s.early || s.unlocked > 0 || lvl >= SLOT_AT[i];

export type DoorId = 'shops' | 'train' | 'runes' | 'forge';
interface Door {
  id: DoorId;
  /** Maps won, or the level that opens it for someone who is stuck. */
  maps: number;
  lvl: number;
  spots: SpotId[];
  icon: string;
  name: string;
  text: string;
  /** Said by a door that is still shut. */
  when: string;
}
export const DOORS: Door[] = [
  {
    id: 'shops',
    maps: 1,
    lvl: 2,
    spots: ['smith', 'armor', 'tailor', 'staves', 'herbs', 'trader'],
    icon: 'coin',
    name: 'The shops',
    text: 'Weapons, armor and potions, and Falk buys what you bring home',
    when: 'Opens after your first mission',
  },
  {
    id: 'train',
    maps: 1,
    lvl: 2,
    spots: ['mentor'],
    icon: 'up',
    name: 'Tor, the trainer',
    text: 'Spend a talent point for every level',
    when: 'Opens after your first mission',
  },
  {
    id: 'runes',
    maps: 1,
    lvl: 7,
    spots: ['runes'],
    icon: 'rune',
    name: 'Ylva and the formulas',
    text: 'Learn new abilities, and mix two elements in a fight',
    when: `Opens when ${MAPS[MISSIONS[0]].bossName} is defeated`,
  },
  {
    id: 'forge',
    maps: 2,
    lvl: 12,
    spots: ['jewel'],
    icon: 'ring',
    name: 'Jewelry and upgrades',
    text: 'Rings from Alva, and Brage makes your gear stronger with materials',
    when: `Opens when ${MAPS[MISSIONS[1]].bossName} is defeated`,
  },
];
const top = (s: Save) => Math.max(...Object.values(s.chars).map((c) => c.lvl));
export const doorOpen = (s: Save, id: DoorId) => {
  const d = DOORS.find((q) => q.id === id)!;
  return !s.early || s.unlocked >= d.maps || top(s) >= d.lvl;
};
/** Why a place in town is shut, or nothing. */
export const shut = (s: Save, spot: SpotId) => {
  const d = DOORS.find((q) => q.spots.includes(spot));
  return d && !doorOpen(s, d.id) ? d.when : '';
};
export interface Opened {
  icon: string;
  name: string;
  text: string;
  /** The button of the fight it woke. */
  act?: string;
}
/** Doors that opened since the last time in town. Each is told once. */
export function newDoors(s: Save): Opened[] {
  const out = s.early ? DOORS.filter((d) => doorOpen(s, d.id) && !s.seen[`door-${d.id}`]) : [];
  for (const d of out) s.seen[`door-${d.id}`] = true;
  return out.map(({ icon, name, text }) => ({ icon, name, text }));
}
/** What a hero gets at each level after `from`, up to and including `to`. */
export function opens(s: Save, cls: Cls, from: number, to: number): Opened[] {
  const c = s.chars[cls],
    out: Opened[] = [];
  for (let l = from + 1; l <= to; l++) {
    const i = SLOT_AT.indexOf(l),
      id = i === 3 ? ultOf(c, cls) : c.slots[i];
    if (id && s.early && !s.unlocked)
      out.push({
        icon: id,
        name: ABILITIES[id].name,
        text: i === 3 ? 'Your ultimate is charged and ready' : 'New ability',
        act: ['a0', 'a1', 'a2', 'ult'][i],
      });
    for (const a of newAt(cls, l))
      if (!c.ranks[a.id])
        out.push({
          icon: a.id,
          name: a.name,
          text: doorOpen(s, 'runes') ? 'Ylva in Lanternheim can teach you' : 'You can learn this in Lanternheim later',
        });
  }
  return out;
}
/** A friend further ahead brought this hero along. Nothing is held back then. */
export function release(g: Game) {
  const s = g.save;
  if (!s.early || !g.coop) return;
  const far = g.mode === 'run' && MISSIONS.indexOf(g.map.def.id) > s.unlocked,
    big = [...g.heroes.values()].some((h) => h !== g.me && h.lvl >= g.char.lvl + 7);
  if (!far && !big) return;
  s.early = false;
  store(s);
  g.onEvent('opened', null);
  g.onEvent('say', { t: 'Your friend is far ahead, so everything is open for you too.', c: '#ffe08a' });
}

// ------------------------------------------------------------------ deeds
interface Deed {
  id: string;
  n: number;
  /** 0 for the first map, 1 for the ones after. */
  set: 0 | 1;
  /** Done in town. The guide there already points at it, so it is not shown in a fight. */
  town?: boolean;
  text: (k: Keys) => string;
  ok?: (s: Save) => boolean;
}
type Keys = (act: string) => string;
const boss = (i: number): Deed => ({
  id: `boss${i}`,
  n: 1,
  set: i ? 1 : 0,
  text: () => `Defeat ${MAPS[MISSIONS[i]].bossName}`,
  ok: (s) => s.unlocked === i,
});
export const DEEDS: Deed[] = [
  { id: 'kill', n: 5, set: 0, text: () => 'Defeat 5 enemies' },
  { id: 'a0', n: 2, set: 0, text: (k) => `Use your ability ${k('a0')}` },
  { id: 'dash', n: 2, set: 0, text: (k) => `Dash out of the way ${k('dash')}` },
  { id: 'a1', n: 2, set: 0, text: (k) => `Try your new ability ${k('a1')}`, ok: (s) => slotOpen(s, 1) },
  { id: 'heavy', n: 2, set: 0, text: (k) => `Hold for a heavy attack ${k('heavy')}` },
  { id: 'a2', n: 2, set: 0, text: (k) => `Try your third ability ${k('a2')}`, ok: (s) => slotOpen(s, 2) },
  { id: 'ult', n: 1, set: 0, text: (k) => `Unleash your ultimate ${k('ult')}`, ok: (s) => slotOpen(s, 3) },
  { id: 'perfect', n: 1, set: 0, text: () => 'Dash just before a blow lands' },
  { id: 'chest', n: 1, set: 0, text: () => 'Find and open a chest' },
  boss(0),
  { id: 'talent', n: 1, set: 1, town: true, text: () => 'Spend a talent point with Tor' },
  { id: 'buy', n: 1, set: 1, town: true, text: () => 'Buy something from a shop' },
  { id: 'learn', n: 1, set: 1, town: true, text: () => 'Learn or improve an ability with Ylva' },
  { id: 'fuse', n: 3, set: 1, text: () => 'Use two abilities of different elements in a row', ok: (s) => doorOpen(s, 'runes') },
  { id: 'perfect5', n: 5, set: 1, text: () => 'Dash just before a blow lands' },
  boss(1),
  { id: 'upgrade', n: 1, set: 1, town: true, text: () => 'Upgrade a piece of gear with Brage' },
  boss(2),
  boss(3),
];
/** Deeds needed for the gift of each set. */
export const GIFT = [8, 6],
  GIFT_NAME = ['a rare weapon', 'an epic piece of armor'],
  GIFT_ICON = ['sword', 'chest'];
/** Gold for a deed of each set. */
export const PAY = [15, 60];
const done = (s: Save, d: Deed) => (s.deeds?.[d.id] ?? 0) >= d.n;
export const deedsDone = (s: Save, set: 0 | 1) => DEEDS.filter((d) => d.set === set && done(s, d)).length;
/** The set being worked on, or nothing when both gifts are given. */
const setOf = (s: Save) => (!s.deeds ? -1 : !s.seen.gift0 ? 0 : !s.seen.gift1 ? 1 : -1);

/** Counts something the hero did. Safe to call for anything, any time. */
export function deed(g: Game, id: string) {
  const s = g.save,
    set = setOf(s),
    d = DEEDS.find((q) => q.id === id);
  if (id === 'perfect') deed(g, 'perfect5');
  if (!s.deeds || set < 0 || !d || done(s, d) || (d.set > set && !s.unlocked && !d.town)) return;
  s.deeds[id] = (s.deeds[id] ?? 0) + 1;
  if (!done(s, d)) return;
  const pay = PAY[d.set];
  s.gold += pay;
  if (g.run) g.run.gold += pay;
  g.onEvent('deed', { id, pay, n: deedsDone(s, d.set), of: GIFT[d.set] });
  g.snd.play('coin', 0.8, 1.2);
  if (!s.seen[`gift${d.set}`] && deedsDone(s, d.set) >= GIFT[d.set]) {
    s.seen[`gift${d.set}`] = true;
    g.gift(d.set ? 'armor' : 'weapon');
  }
  store(s);
}
/** The deed to show in a fight. The one on screen stays until it is done or has stood there too long. */
export class Guide {
  private at = '';
  private t = 0;
  next(g: Game, dt: number) {
    const s = g.save,
      set = setOf(s);
    if (set < 0 || g.mode !== 'run') return null;
    const all = DEEDS.filter((d) => d.set <= set && !d.town && !done(s, d) && (!d.ok || d.ok(s)));
    if (!all.length) return null;
    let i = all.findIndex((d) => d.id === this.at);
    this.t += dt;
    if (i < 0 || this.t > 45) {
      i = i < 0 ? 0 : (i + 1) % all.length;
      this.at = all[i].id;
      this.t = 0;
    }
    const d = all[i];
    return { d, late: d.set < set, has: s.deeds![d.id] ?? 0, n: deedsDone(s, set as 0 | 1), of: GIFT[set] };
  }
}

// ------------------------------------------------------------------ ahead
/** What the first win on a map brings. */
export function wins(s: Save, cls: Cls, i: number): Opened[] {
  if (i < s.unlocked) return [];
  const out: Opened[] = taughtBy(cls, i).map((a) => ({ icon: a.id, name: a.name, text: `${MAPS[MISSIONS[i]].bossName} teaches you this` }));
  if (s.early)
    for (const d of DOORS) if (d.maps === i + 1 && d.lvl > 2 && !doorOpen(s, d.id)) out.push({ icon: d.icon, name: d.name, text: d.text });
  return out;
}
/** The nearest things to look forward to, for the page after a trip. */
export function ahead(s: Save): Opened[] {
  const cls = s.cls,
    c = s.chars[cls],
    out: Opened[] = [],
    set = setOf(s);
  for (let l = c.lvl + 1; l <= c.lvl + 6 && out.length < 1; l++)
    for (const o of opens(s, cls, l - 1, l).slice(0, 1)) out.push({ icon: o.icon, name: o.name, text: `At level ${l}` });
  if (set >= 0) {
    const n = GIFT[set] - deedsDone(s, set as 0 | 1);
    out.push({
      icon: GIFT_ICON[set],
      name: set ? 'An epic piece of armor' : 'A rare weapon',
      text: `${n} more ${n === 1 ? 'deed' : 'deeds'}`,
    });
  }
  const m = MISSIONS[s.unlocked];
  if (m) {
    const w = wins(s, cls, s.unlocked)[0];
    out.push({ icon: w?.icon ?? 'portal', name: w?.name ?? `The way past ${MAPS[m].name}`, text: `Defeat ${MAPS[m].bossName}` });
  }
  return out;
}
/** One line for each screen, the first time a new player opens it. */
export const TIP: Partial<Record<string, string>> = {
  smith: 'A green number means the item is better than what you wear. "Buy and wear" puts it on at once.',
  armor: 'A green number means the item is better than what you wear. "Buy and wear" puts it on at once.',
  tailor: 'A green number means the item is better than what you wear. "Buy and wear" puts it on at once.',
  staves: 'A green number means the item is better than what you wear. "Buy and wear" puts it on at once.',
  trader: 'Everything you gather on a trip can be sold here. Falk also has a few surprises on the shelf.',
  herbs: 'Potions heal you in a fight. A brew makes you stronger for the whole next mission.',
  mentor: 'You get one talent point for every level. You can take points back for free, so just try things.',
  runes: 'Learn an ability for gold, then choose which button it sits on. The more you improve it, the harder it hits.',
  jewel: 'Rings and amulets often carry a power. Read what it does before you look at the numbers.',
  bag: 'A green arrow marks something better than what you wear. "Wear the best" does it all for you.',
};
