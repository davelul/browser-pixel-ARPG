import { hashStr, pick, rnd, seeded } from '../engine/util';
import { CLASSES, KINDS, type Cls, type Gear, type Look, type WeaponKind } from '../entities/gear';
import type { MapId } from '../world/maps';
import { GOODS, type Land } from './goods';
import { POWERS, SETS, type Power, type PowerId, type SetId } from './powers';
import { ARMOR, COMMON, FAMILY, FIRST, LAST, LORE, PLACE, SHARED, SLOTS, UNIQUE, WEAPON, type Slot, type Unique } from './catalog';

export { GOODS, HAUL, type Good, type Land } from './goods';
export { POWERS, powerText, SETS, setOf, type Power, type PowerId, type SetId } from './powers';
export { SLOT_NAME, SLOTS, UNIQUE, type Slot, type Unique } from './catalog';
export const RARITY = [
  { name: 'Vanlig', col: '#c9d0d4', w: 50 },
  { name: 'Magisk', col: '#5aa2ff', w: 40 },
  { name: 'Sjelden', col: '#ffd84a', w: 30 },
  { name: 'Episk', col: '#c66bff', w: 5 },
  { name: 'Legendarisk', col: '#ff8a2a', w: 1.2 },
] as const;
export type Stat = 'dmg' | 'hp' | 'armor' | 'crit' | 'critDmg' | 'speed' | 'move' | 'leech' | 'gold' | 'power' | 'cdr' | 'syn';
export const STAT_NAME: Record<Stat, string> = {
  dmg: 'skade',
  hp: 'liv',
  armor: 'rustning',
  crit: '% kritisk sjanse',
  critDmg: '% kritisk skade',
  speed: '% angrepsfart',
  move: '% løpefart',
  leech: 'liv per treff',
  gold: '% mer gull',
  power: '% evneskade',
  cdr: '% kortere nedkjøling',
  syn: '% synergiskade',
};
export interface Item {
  id: number;
  slot: Slot;
  cls?: Cls;
  name: string;
  /** What kind of thing it is, when the name does not say it: "Ulvebitt" is a "Langsverd". */
  base: string;
  rar: number;
  lvl: number;
  up: number;
  /** Family, 0..6. See catalog.ts. */
  v: number;
  k?: WeaponKind;
  tint: number;
  stats: Partial<Record<Stat, number>>;
  uniq?: Unique;
  /** One special power, see powers.ts. */
  pow?: Power;
  set?: SetId;
  isNew?: boolean;
}
/** "Sjelden, Langsverd". The base is left out when the name already is the base. */
export const kindOf = (it: Item) => `${RARITY[it.rar].name}${it.base !== it.name ? `, ${it.base.toLowerCase()}` : ''}`;
export const loreOf = (it: Item) =>
  it.uniq
    ? UNIQUE[it.uniq].lore
    : (it.set && `Del av settet ${SETS[it.set].name}.`) ||
      (LORE[it.base] ?? (SHARED.includes(it.slot) ? '' : FAMILY[it.cls ?? 'knight'][it.v].lore));
export type Mat = 'gel' | 'core' | 'herb';
export const MAT_NAME: Record<Mat, string> = { gel: 'Slimgelé', core: 'Kjerne', herb: 'Månegress' };

const MAIN: Record<Slot, [Stat, number]> = {
  sword: ['dmg', 6.5],
  helm: ['armor', 2.4],
  shoulder: ['armor', 2],
  chest: ['armor', 4],
  gloves: ['armor', 1.6],
  legs: ['armor', 2.6],
  boots: ['armor', 1.6],
  cape: ['hp', 8],
  amulet: ['hp', 10],
  ring: ['dmg', 1.1],
};
/** What each kind of weapon is good at. How it swings is up to combat. */
const EDGE: Record<WeaponKind, [Stat, number]> = {
  sword: ['crit', 3],
  axe: ['critDmg', 12],
  hammer: ['dmg', 1.2],
  staff: ['power', 6],
  scythe: ['speed', 5],
  dagger: ['crit', 4],
  claw: ['speed', 5],
  bow: ['critDmg', 14],
  crossbow: ['dmg', 1.2],
};
const AFF: [Stat, number, string][] = [
  ['dmg', 1.5, 'Styrkens'],
  ['hp', 6.5, 'Bjørnens'],
  ['armor', 1.5, 'Eikens'],
  ['crit', 2, 'Falkens'],
  ['critDmg', 7, 'Ulvens'],
  ['speed', 2.7, 'Vindens'],
  ['move', 2, 'Hjortens'],
  ['leech', 0.45, 'Iglens'],
  ['gold', 7, 'Skjærens'],
  ['power', 4.8, 'Månens'],
  ['cdr', 2, 'Timens'],
  ['syn', 6, 'Vennskapets'],
];
const FLAT: Stat[] = ['dmg', 'hp', 'armor', 'leech'];
let uid = Date.now() % 1e9;
const grow = (lvl: number) => 1 + (lvl - 1) * 0.17;
/** Best family that drops at a level. */
export const familyAt = (lvl: number) => FAMILY.knight.reduce((a, f, i) => (lvl >= f.lvl ? i : a), 0);
const baseName = (slot: Slot, cls: Cls, v: number, k?: WeaponKind) =>
  slot === 'sword'
    ? WEAPON[k ?? 'sword'].names[v]
    : slot === 'cape' || slot === 'amulet' || slot === 'ring'
      ? COMMON[slot][v]
      : ARMOR[slot][cls][v];

/** "Gammelt teppe" becomes "Falkens gamle teppe". */
const DEF: Record<string, string> = {
  rusten: 'rustne',
  mørk: 'mørke',
  lett: 'lette',
  kort: 'korte',
  grønn: 'grønne',
  stjålet: 'stjålne',
  bøyd: 'bøyde',
  halmstappet: 'halmstappede',
  gammelt: 'gamle',
  bredbremmet: 'bredbremmede',
  strikket: 'strikkede',
};
const definite = (n: string) => n.toLowerCase().replace(/^\S+/, (w) => DEF[w] ?? w);

/** What the pieces of a set are called. */
const PIECE: Record<Slot, Record<Cls, string>> = {
  sword: { knight: 'sverd', mage: 'stav', rogue: 'dolker', archer: 'bue' },
  helm: { knight: 'hjelm', mage: 'hatt', rogue: 'hette', archer: 'hette' },
  shoulder: { knight: 'skulderplater', mage: 'skulderstykker', rogue: 'skulderlær', archer: 'skulderlær' },
  chest: { knight: 'brynje', mage: 'kåpe', rogue: 'vams', archer: 'kofte' },
  gloves: { knight: 'stridshansker', mage: 'hansker', rogue: 'hansker', archer: 'skytehansker' },
  legs: { knight: 'beinskinner', mage: 'bukser', rogue: 'bukser', archer: 'bukser' },
  boots: { knight: 'jernstøvler', mage: 'sko', rogue: 'støvler', archer: 'støvler' },
  cape: { knight: 'kappe', mage: 'kappe', rogue: 'kappe', archer: 'kappe' },
  amulet: { knight: 'amulett', mage: 'amulett', rogue: 'amulett', archer: 'amulett' },
  ring: { knight: 'ring', mage: 'ring', rogue: 'ring', archer: 'ring' },
};

export interface RollOpts {
  minRar?: number;
  maxRar?: number;
  slot?: Slot;
  /** Slots to choose from when `slot` is left out. Repeat one to make it more likely. */
  slots?: readonly Slot[];
  cls: Cls;
  k?: WeaponKind;
  boss?: Land;
  uniq?: Unique;
  /** Legendaries the hero already has, so that a new one is new. */
  owned?: ReadonlySet<Unique>;
  set?: SetId;
}
export function rollItem(lvl: number, luck: number, o: RollOpts): Item {
  const min = o.uniq ? 4 : o.set ? 3 : (o.minRar ?? 0),
    max = o.set ? 3 : Math.max(min, o.maxRar ?? 4),
    w = RARITY.map((r, i) => (i < min || i > max ? 0 : r.w * (i ? 1 + luck * i * 0.6 : 1)));
  let x = rnd(w.reduce((a, b) => a + b, 0)),
    rar = min;
  while (rar < max && x > w[rar]) x -= w[rar++];
  let uniq = o.uniq;
  const slot0 = o.slot ?? (o.slots ? pick(o.slots) : undefined);
  if (rar === 4 && !uniq) {
    const pool = (Object.keys(UNIQUE) as Unique[]).filter((u) => {
      const d = UNIQUE[u];
      return (!d.cls || d.cls === o.cls) && (!d.boss || d.boss === o.boss) && (!(o.slot || o.k) || d.slot === (o.slot ?? 'sword'));
    });
    const fresh = pool.filter((u) => !o.owned?.has(u));
    if (pool.length) uniq = pick(fresh.length ? fresh : pool);
    else rar = 3;
  }
  const slot = uniq ? UNIQUE[uniq].slot : (slot0 ?? pick([...SLOTS, 'sword'] as const)),
    top = familyAt(lvl),
    q = Math.random() + rar * 0.12,
    v = Math.max(0, Math.min(6, o.set ? top : rar >= 3 && q > 1 ? top + 1 : q > 0.5 ? top : q > 0.16 ? top - 1 : top - 2)),
    g = grow(lvl) * (1 + (v - top) * 0.05),
    k: WeaponKind | undefined =
      slot !== 'sword'
        ? undefined
        : uniq
          ? KINDS[o.cls][0]
          : // the hero's first kind comes twice as often
            (o.k ?? pick([KINDS[o.cls][0], ...KINDS[o.cls]])),
    [main, mv] = MAIN[slot],
    stats: Item['stats'] = {},
    add = (s: Stat, n: number) => (stats[s] = Math.round(((stats[s] ?? 0) + n) * 10) / 10);
  add(main, Math.max(1, Math.round(mv * g * rnd(0.92, 1.18) * (1 + rar * 0.2))));
  if (k) add(EDGE[k][0], EDGE[k][1] * (EDGE[k][0] === 'dmg' ? g : 1 + lvl * 0.02));
  const pool = [...AFF].sort(() => Math.random() - 0.5).slice(0, rar);
  for (const [s, n] of pool) add(s, n * (FLAT.includes(s) ? g : 1 + lvl * 0.025) * rnd(0.75, 1.25));
  const base = baseName(slot, o.cls, v, k),
    it: Item = { id: uid++, slot, name: base, base, rar, lvl, up: 0, v, tint: Math.floor(rnd(1e6)), stats };
  if (k) it.k = k;
  if (!SHARED.includes(slot)) it.cls = o.cls;
  if (uniq) {
    const d = UNIQUE[uniq];
    it.uniq = uniq;
    it.name = d.as?.[o.cls] ?? d.name;
  } else if (o.set) {
    it.set = o.set;
    it.name = `${SETS[o.set].of} ${PIECE[slot][o.cls]}`;
  } else if (rar === 1) it.name = `${pool[0][2]} ${definite(base)}`;
  else if (rar >= 2) {
    const own = pick(FIRST) + pick(LAST[k ?? (slot as Exclude<Slot, 'sword'>)]);
    it.name = rar === 3 ? `${own} ${pick(PLACE)}` : own;
  }
  // every epic has a power of its own, and close to half of the rare ones
  if (rar === 3 || (rar === 2 && Math.random() < 0.45)) {
    const id = pick((Object.keys(POWERS) as PowerId[]).filter((k) => !POWERS[k].set)),
      { lo, hi } = POWERS[id],
      n = lo + (hi - lo) * Math.min(1, Math.random() * (rar === 3 ? 1 : 0.7) + (rar === 3 ? 0.15 : 0));
    it.pow = { id, n: hi < 5 ? Math.round(n * 10) / 10 : Math.round(n) };
  }
  return it;
}
export const statOf = (it: Item, s: Stat) => (it.stats[s] ?? 0) * (1 + it.up * 0.12);
const WORTH: Record<Stat, number> = {
  dmg: 3,
  hp: 0.5,
  armor: 1.6,
  crit: 1.6,
  critDmg: 0.4,
  speed: 1.3,
  move: 1,
  leech: 5,
  gold: 0.15,
  power: 0.7,
  cdr: 1.4,
  syn: 0.5,
};
export const score = (it: Item) => {
  // a rule change is worth more than a few points, but not for ever
  let s = it.uniq ? 25 + it.lvl * 3 : (it.pow ? 6 + it.lvl * 0.9 : 0) + (it.set ? 6 + it.lvl : 0);
  for (const q in it.stats) s += statOf(it, q as Stat) * WORTH[q as Stat];
  return s;
};
export const fits = (it: Item, cls: Cls) => !it.cls || it.cls === cls;
const upGold = (it: Item, lvl: number, up: number) => (30 + lvl * 11) * (1 + it.rar * 0.4) * 1.45 ** up;
export const upCost = (it: Item) => ({
  gold: Math.round(upGold(it, it.lvl, it.up)),
  gel: 3 + it.up * 3 + it.rar * 2,
  core: it.up >= 3 ? it.up - 2 : 0,
});
/**
 * What the smith takes to lift an old favourite to the hero's own level. Null when it would gain nothing.
 * Upgrades are cheap on low gear, so the lift also asks for part of what they would have cost at the new level.
 */
export const liftCost = (it: Item, lvl: number) => {
  if (lvl - it.lvl < 2) return null;
  let gold = (60 + lvl * 22) * (1 + it.rar * 0.5);
  for (let i = 0; i < it.up; i++) gold += (upGold(it, lvl, i) - upGold(it, it.lvl, i)) * 0.7;
  return { gold: Math.round(gold), gel: 6 + it.rar * 3, core: 1 + it.rar };
};
export function lift(it: Item, lvl: number) {
  if (lvl <= it.lvl) return;
  const flat = grow(lvl) / grow(it.lvl),
    soft = (1 + lvl * 0.025) / (1 + it.lvl * 0.025);
  for (const k in it.stats) it.stats[k as Stat] = Math.round(it.stats[k as Stat]! * (FLAT.includes(k as Stat) ? flat : soft) * 10) / 10;
  it.lvl = lvl;
}
/** One good rare piece costs about what a whole trip brings home. */
export const price = (it: Item) =>
  Math.round(
    (40 + it.lvl * 16 + it.lvl * it.lvl * 0.6) *
      [1, 2.2, 5, 13, 32][it.rar] *
      (it.slot === 'sword' ? 1.6 : it.slot === 'chest' ? 1.3 : 0.9),
  );
/** What a shop gives for it. */
export const sellPrice = (it: Item) => Math.max(2, Math.round(price(it) * [0.12, 0.12, 0.09, 0.05, 0.05][it.rar] * (1 + it.up * 0.25)));
export const goodsWorth = (goods: Record<string, number>) =>
  Object.entries(goods).reduce((a, [id, n]) => a + (GOODS[id]?.value ?? 0) * n, 0);
/** Pieces of a set that are worn. */
export const setCount = (eq: Partial<Record<Slot, Item>>, id: SetId) => Object.values(eq).filter((i) => i?.set === id).length;

// ------------------------------------------------------------------ appearance
/** Light that belongs to the family itself, whatever the rarity. */
const EMBER: Record<Cls, string[]> = {
  knight: ['#c9d0d4', '#c9d0d4', '#c9d0d4', '#bfe0ff', '#8fc4ff', '#ff6a1a', '#ffd86a'],
  mage: ['#c9d0d4', '#ffe0a0', '#8fe0a0', '#8aa8ff', '#a8ecff', '#ff7a2a', '#c8a8ff'],
  rogue: ['#c9d0d4', '#c9d0d4', '#a8b8d0', '#e0b0ff', '#9fb8ff', '#a8ff4a', '#b8a0ff'],
  archer: ['#c9d0d4', '#c9d0d4', '#a8e08a', '#ffd88a', '#ffe8b0', '#ff8a2a', '#5affc8'],
};
const NAKED: Look = { v: -1, metal: '#8f98a4', trim: '#8a7050', cloth: '#f0ece4', glow: '#9fc4e0', ember: '#c9d0d4', rar: 0 };
export function look(it: Item | undefined, cls: Cls, slot: Slot): Look {
  if (!it) return { ...NAKED, ...(slot === 'sword' ? { k: KINDS[cls][0] } : {}) };
  const f = FAMILY[it.cls ?? cls][it.v],
    R = seeded(it.tint),
    L: Look = {
      v: it.v,
      metal: f.metal,
      trim: f.trim,
      cloth: f.cloth[Math.floor(R() * f.cloth.length)],
      glow: RARITY[it.rar].col,
      ember: EMBER[it.cls ?? cls][it.v],
      rar: it.rar,
      up: it.up,
    };
  if (it.k) L.k = it.k;
  if (it.set) Object.assign(L, SETS[it.set].look, { ember: SETS[it.set].look.glow });
  if (it.uniq) Object.assign(L, UNIQUE[it.uniq].look, { uniq: it.uniq, v: Math.max(3, it.v) });
  return L;
}
export const WORN = ['sword', 'helm', 'shoulder', 'chest', 'gloves', 'legs', 'boots', 'cape', 'amulet', 'ring'] as const;
export const gearOf = (eq: Partial<Record<Slot, Item>>, cls: Cls): Gear =>
  Object.fromEntries(WORN.map((s) => [s, look(eq[s], cls, s)])) as Gear;
/** A full set of clothes from one family, for townsfolk and mannequins. */
export const outfit = (cls: Cls, v: number, o: Partial<Look> = {}): Gear => {
  const f = FAMILY[cls][v],
    L: Look = { v, metal: f.metal, trim: f.trim, cloth: f.cloth[0], glow: '#ffd08a', ember: EMBER[cls][v], rar: 0, ...o };
  return Object.fromEntries(WORN.map((s) => [s, s === 'cape' ? { ...L, v: -1 } : s === 'sword' ? { ...L, k: KINDS[cls][0] } : L])) as Gear;
};

// ------------------------------------------------------------------ shops
export type ShopId = 'smith' | 'armor' | 'tailor' | 'staves' | 'jewel' | 'trader';
const S = (slot: Slot, cls?: Cls, k?: WeaponKind) => ({ slot, cls, k });
type Ware = ReturnType<typeof S>;
/** Six weapons, shared evenly between the kinds a hero can use. */
const arms = (c: Cls) => [0, 1, 2, 3, 4, 5].map((i) => S('sword', c, KINDS[c][Math.floor((i * KINDS[c].length) / 6)]));
const clothes = (c: Cls) => (['helm', 'shoulder', 'chest', 'gloves', 'legs', 'boots'] as const).map((s) => S(s, c));
/** What stands on the shelves. The class decides the cut where both could shop. */
const SHELF: Record<ShopId, (c: Cls) => Ware[]> = {
  // Blades stand at the smith's, wood and strings at the staff maker's. Whoever has no use for a shop sees its usual goods.
  smith: (c) => arms(c === 'rogue' ? c : 'knight'),
  staves: (c) => arms(c === 'archer' ? c : 'mage'),
  armor: (c) => clothes(c === 'mage' ? 'knight' : c),
  tailor: (c) => [S('cape'), S('cape'), S('cape'), ...clothes(c === 'knight' ? 'mage' : c)],
  jewel: () => (['ring', 'ring', 'ring', 'amulet', 'amulet', 'amulet'] as const).map((s) => S(s)),
  trader: (c) => [0, 1, 2].map(() => S(pick(SLOTS), c)),
};
export interface Stock {
  lvl: number;
  cls: Cls;
  items: (Item | null)[];
}
export function fillShelf(id: ShopId, lvl: number, cls: Cls): Stock {
  const rich = Math.floor(rnd(6));
  return {
    lvl,
    cls,
    items: SHELF[id](cls).map((w, i) => {
      const o: RollOpts = { cls: w.cls ?? cls, slot: w.slot, k: w.k };
      if (id === 'trader') Object.assign(o, { minRar: i === 0 && Math.random() < 0.4 ? 4 : i === 1 ? 3 : 2 });
      else if (i === rich) o.minRar = 2;
      else Object.assign(o, { minRar: i % 2 && lvl > 1 ? 1 : 0, maxRar: 2 });
      return rollItem(lvl + (i === rich ? 1 : 0), 0.4, o);
    }),
  };
}
export type BrewId = 'bear' | 'fire' | 'hare' | 'magpie';
/** One brew works at a time, and lasts until the next mission is over. */
export const BREW: Record<BrewId, { name: string; text: string; col: string; cost: number }> = {
  bear: { name: 'Bjørnebrygg', text: '20 % mer liv', col: '#c8803a', cost: 40 },
  fire: { name: 'Ildvann', text: '12 % mer skade', col: '#ff6a3a', cost: 55 },
  hare: { name: 'Harens te', text: '10 % raskere til beins', col: '#7ae08a', cost: 30 },
  magpie: { name: 'Skjærens snaps', text: '35 % mer gull', col: '#ffd84a', cost: 35 },
};

// ------------------------------------------------------------------ save game
export interface Char {
  lvl: number;
  xp: number;
  eq: Partial<Record<Slot, Item>>;
  talents: Record<string, number>;
  ranks: Record<string, number>;
  slots: [string, string, string];
  /** The great ability in use, empty for the first one. */
  ult: string;
  /** Chosen form of each ability, 1 or 2. */
  forms: Record<string, number>;
  /** Formulas found, and how many times each has been used. */
  book: Record<string, number>;
}
export interface Opts {
  music: number;
  sfx: number;
  quality: number;
  /** Sharpness, an index into RES. */
  res: number;
  shake: number;
  numbers: boolean;
  buzz: boolean;
  auto: boolean;
  amb: number;
  bright: number;
  flash: number;
  /** Action to key code, only for keys the player has moved. */
  keys: Record<string, string>;
}
export interface Save {
  v: 3;
  /** Tells one character from the others on this device. */
  id: string;
  /** When it was last put away. */
  at?: number;
  name: string;
  cls: Cls;
  chars: Record<Cls, Char>;
  gold: number;
  mats: Record<Mat, number>;
  /** Things to sell, by id. See goods.ts. */
  goods: Record<string, number>;
  bag: Item[];
  unlocked: number;
  tiers: Partial<Record<MapId, number>>;
  best: Partial<Record<string, { t: number; g: string }>>;
  opts: Opts;
  seen: Record<string, boolean>;
  stock: Partial<Record<ShopId, Stock>>;
  brew: BrewId | '';
  kills: number;
}
const KEY = 'slimskogen.v2',
  OLD = 'slimskogen.v1',
  /** The characters that are not being played, one key each. */
  REST = 'slimskogen.save.',
  /** The id of the one that is, so that a second tab with another character cannot write over it. */
  WHO = 'slimskogen.who';
export const BAG = 60;
const NAMES = ['Ask', 'Embla', 'Brage', 'Idun', 'Torvald', 'Sunniva', 'Eirik', 'Solveig'];
/** The three abilities each hero sets out with. */
const START: Record<Cls, [string, string, string]> = {
  knight: ['whirl', 'slam', 'wave'],
  mage: ['fireball', 'nova', 'arc'],
  rogue: ['fan', 'pounce', 'smoke'],
  archer: ['skewer', 'multishot', 'snare'],
};
const every = <T>(f: (c: Cls) => T) => Object.fromEntries(CLASSES.map((c) => [c, f(c)])) as Record<Cls, T>;
const char = (cls: Cls): Char => ({
  lvl: 1,
  xp: 0,
  eq: {},
  talents: {},
  ranks: Object.fromEntries(START[cls].map((id) => [id, 1])),
  slots: [...START[cls]],
  ult: '',
  forms: {},
  book: {},
});
/** Everything as it is before the first trip. */
export const fresh = (): Save => ({
  v: 3,
  id: Math.random().toString(36).slice(2, 10),
  name: pick(NAMES),
  cls: 'knight',
  chars: every(char),
  gold: 60,
  mats: { gel: 2, core: 0, herb: 6 },
  goods: {},
  bag: [],
  unlocked: 0,
  tiers: {},
  best: {},
  opts: {
    music: 0.7,
    sfx: 0.85,
    amb: 0.7,
    quality: 2,
    // A phone's pixels are too small to see, and all of them cost battery and memory
    res: matchMedia('(pointer: coarse)').matches ? 2 : 3,
    bright: 1,
    flash: 1,
    shake: 1,
    numbers: true,
    buzz: true,
    auto: true,
    keys: {},
  },
  seen: {},
  stock: {},
  brew: '',
  kills: 0,
});
const OLD_MAGE = /stav|treforken|hatt|\bhette|pannebånd|kappe|linhansker|runehansker/i;
/** Gear from before there were families: keep its name and stats, and give it a place in the catalogue. */
function modern(i: Item, wearer?: Cls): Item {
  const cls = i.cls ?? wearer ?? (OLD_MAGE.test(i.name) && !/skinnhette/i.test(i.name) ? 'mage' : 'knight'),
    v = familyAt(i.lvl),
    k = i.slot === 'sword' ? KINDS[cls][0] : undefined,
    it: Item = { ...i, v, base: baseName(i.slot, cls, v, k), tint: i.tint ?? hashStr(i.name) };
  if (k) it.k = k;
  if (!SHARED.includes(i.slot)) it.cls = cls;
  return it;
}
/** Bring gold, materials and gear over from the first version of the game. */
function migrate(s: Save) {
  const o = JSON.parse(localStorage.getItem(OLD) ?? 'null');
  if (!o) return;
  s.gold += o.gold ?? 0;
  for (const k of ['gel', 'core', 'herb'] as Mat[]) s.mats[k] += o.mats?.[k] ?? 0;
  s.chars.knight.lvl = Math.min(8, o.lvl ?? 1);
  for (const k in o.eq ?? {}) s.chars.knight.eq[k as Slot] = modern(o.eq[k], 'knight');
  s.bag = (o.bag ?? []).map((i: Item) => modern(i, 'knight')).slice(0, BAG);
}
/** Make a stored save fit for this version of the game. */
function revive(s: Save): Save {
  const f = fresh();
  if ((s.v as number) < 3) {
    s.v = 3;
    s.bag = (s.bag ?? []).map((i) => modern(i));
    for (const c of CLASSES) {
      const eq = s.chars?.[c]?.eq;
      for (const k in eq) eq[k as Slot] = modern(eq[k as Slot]!, c);
    }
  }
  return {
    ...f,
    ...s,
    opts: { ...f.opts, ...s.opts },
    // a save from before a hero existed gets that hero fresh
    chars: every((c) => ({ ...f.chars[c], ...s.chars?.[c] })),
  };
}
export function load(): Save {
  let s = fresh();
  try {
    const old = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (old) s = revive(old);
    else migrate(s);
    localStorage.setItem(WHO, s.id);
  } catch {
    /* nothing readable */
  }
  return s;
}
let sealed = false;
export function store(s: Save) {
  if (sealed) return;
  try {
    const who = localStorage.getItem(WHO);
    localStorage.setItem(!who || who === s.id ? KEY : REST + s.id, JSON.stringify(s));
  } catch {
    /* private mode: play without saving */
  }
}
/** The other characters on this device, the latest first. */
export function resting(): Save[] {
  const all: Save[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith(REST) || k === REST + localStorage.getItem(WHO)) continue;
      try {
        all.push(revive(JSON.parse(localStorage.getItem(k)!) as Save));
      } catch {
        /* one broken save must not hide the others */
      }
    }
  } catch {
    /* no storage */
  }
  return all.sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
}
/** Put `now` away and let `next` take its place. Settings belong to the device and come along. Nothing changes if there is no room. */
function change(now: Save, next: Save): Save | null {
  next.opts = now.opts;
  for (const k of ['quality', 'chip']) if (now.seen[k]) next.seen[k] = true;
  try {
    // A hero nobody has chosen yet is not worth keeping
    if (now.seen.hero) localStorage.setItem(REST + now.id, JSON.stringify({ ...now, at: Date.now() }));
    localStorage.setItem(WHO, next.id);
    localStorage.setItem(KEY, JSON.stringify(next));
    localStorage.removeItem(REST + next.id);
    return next;
  } catch {
    try {
      localStorage.setItem(WHO, now.id);
      localStorage.setItem(KEY, JSON.stringify(now));
    } catch {
      /* no storage */
    }
    return null;
  }
}
/** A new character with nothing at all. The one being played is kept. */
export const begin = (now: Save, name: string, cls: Cls) => change(now, { ...fresh(), name, cls, seen: { hero: true } });
export function resume(now: Save, id: string): Save | null {
  const next = resting().find((s) => s.id === id);
  return next ? change(now, next) : null;
}
export function forget(id: string) {
  try {
    localStorage.removeItem(REST + id);
  } catch {
    /* no storage */
  }
}
/** Delete everything. The page has to be loaded again afterwards, and saves nothing on its way out. */
export function wipe() {
  sealed = true;
  try {
    for (const k of Object.keys(localStorage)) if ([KEY, OLD, WHO].includes(k) || k.startsWith(REST)) localStorage.removeItem(k);
  } catch {
    /* nothing saved */
  }
}
/** One trip is worth about seven levels at first and two or three later on, so a hero stays a little ahead of the next map. */
export const xpNeed = (lvl: number) => Math.round(50 + 40 * (lvl - 1) + 22 * (lvl - 1) ** 2);
