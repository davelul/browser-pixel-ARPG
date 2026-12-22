import { hashStr, pick, rnd, seeded } from '../engine/util';
import type { Cls, Gear, Look } from '../entities/gear';
import type { MapId } from '../world/maps';

export const SLOTS = ['sword', 'helm', 'chest', 'gloves', 'boots', 'amulet'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAME: Record<Slot, string> = {
  sword: 'Våpen',
  helm: 'Hode',
  chest: 'Kropp',
  gloves: 'Hender',
  boots: 'Føtter',
  amulet: 'Amulett',
};
export const RARITY = [
  { name: 'Vanlig', col: '#c9d0d4', w: 50 },
  { name: 'Magisk', col: '#5aa2ff', w: 30 },
  { name: 'Sjelden', col: '#ffd84a', w: 14 },
  { name: 'Episk', col: '#c66bff', w: 4.6 },
  { name: 'Legendarisk', col: '#ff8a2a', w: 1.2 },
] as const;
const NOUN: Record<Slot, [string, 0 | 1 | 2]> = {
  sword: ['våpen', 1],
  helm: ['hjelm', 0],
  chest: ['rustning', 0],
  gloves: ['hansker', 2],
  boots: ['støvler', 2],
  amulet: ['amulett', 0],
};
/** "Magisk hjelm", "Sjeldent våpen", "Episke hansker". */
export const kindOf = (it: { rar: number; slot: Slot }) => {
  const [n, g] = NOUN[it.slot],
    a = RARITY[it.rar].name;
  return (
    `${a}${g === 2 ? (a === 'Sjelden' ? '' : 'e') : g === 1 && a === 'Sjelden' ? 't' : ''}`.replace(
      /^Sjelden$/,
      g === 2 ? 'Sjeldne' : 'Sjelden',
    ) + ` ${n}`
  );
};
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

export type Unique =
  | 'fire'
  | 'storm'
  | 'moon'
  | 'tongue'
  | 'winter'
  | 'volcano'
  | 'eye'
  | 'crown'
  | 'spore'
  | 'grip'
  | 'ember'
  | 'wind'
  | 'phoenix'
  | 'hang'
  | 'berserk'
  | 'bond';
interface UDef {
  slot: Slot;
  cls?: Cls;
  name: string;
  mage?: string;
  text: string;
  look: Partial<Look>;
  boss?: MapId;
}
/** Legendary gear: a rule change and its own silhouette, never only bigger numbers. */
export const UNIQUE: Record<Unique, UDef> = {
  fire: {
    slot: 'sword',
    name: 'Morgenbrann',
    mage: 'Brannhjertet',
    text: 'Fiender du dreper eksploderer i flammer.',
    look: { metal: '#4a1a12', trim: '#e08a2a', glow: '#ff7a1a' },
  },
  storm: {
    slot: 'sword',
    cls: 'knight',
    name: 'Tordentann',
    text: 'Hvert treff har 25 % sjanse for kjedelyn.',
    look: { metal: '#aab6e8', trim: '#5a68b8', glow: '#7a8cff' },
  },
  moon: {
    slot: 'sword',
    cls: 'knight',
    name: 'Månefall',
    text: 'Siste slag i komboen kaster en månebue.',
    look: { metal: '#dff2ff', trim: '#7ab8c8', glow: '#5ff0ff' },
  },
  tongue: {
    slot: 'sword',
    cls: 'mage',
    name: 'Stormtunge',
    text: 'Grunnangrepene hopper videre til to fiender til.',
    look: { metal: '#3a3f5a', trim: '#8a94c8', glow: '#8a9cff' },
  },
  winter: {
    slot: 'sword',
    cls: 'mage',
    name: 'Vinterøye',
    text: 'Treff på frosne fiender sprer isskår i alle retninger.',
    look: { metal: '#bfe0f0', trim: '#7ac0e0', glow: '#a8ecff' },
  },
  volcano: {
    slot: 'sword',
    name: 'Vulkanhjerte',
    mage: 'Vulkanstav',
    text: 'Hvert åttende treff får bakken til å bryte ut i lava.',
    look: { metal: '#3a2622', trim: '#6a3a22', glow: '#ff5a1a' },
  },
  eye: {
    slot: 'sword',
    name: 'Blikket',
    mage: 'Det tredje øyet',
    text: 'Våpenet ser selv. Hvert tredje sekund skyter det en stråle.',
    look: { metal: '#2a1e40', trim: '#8a3ac8', glow: '#ff2a6a' },
    boss: 'avgrunn',
  },
  crown: {
    slot: 'helm',
    name: 'Slimkongens krone',
    text: 'Drap kan sende en liten slim hoppende mot neste fiende.',
    look: { metal: '#c8ced8', trim: '#ffc83c', glow: '#8fff4a' },
    boss: 'sol',
  },
  spore: {
    slot: 'helm',
    name: 'Sporehatten',
    text: 'Blir du truffet, slipper du en giftsky rundt deg.',
    look: { metal: '#8a7a9a', trim: '#e58bff', glow: '#7fffe0', cloth: '#7a2a6a' },
    boss: 'sopp',
  },
  grip: {
    slot: 'gloves',
    name: 'Klokkerens grep',
    text: 'Kritiske treff stjeler 2 % av livet ditt tilbake.',
    look: { metal: '#4a5162', trim: '#d8ccae', glow: '#7fb2ff' },
    boss: 'grav',
  },
  ember: {
    slot: 'boots',
    name: 'Glødesko',
    text: 'Bykset ditt legger igjen et spor av ild.',
    look: { metal: '#3a2622', trim: '#c8601a', glow: '#ff6a1a' },
    boss: 'gloed',
  },
  wind: {
    slot: 'boots',
    name: 'Vindløperne',
    text: 'Du får ett ekstra byks.',
    look: { metal: '#dfe8ee', trim: '#8ac8d8', glow: '#c8f4ff' },
  },
  phoenix: {
    slot: 'chest',
    name: 'Fønikshjertet',
    text: 'Første gang du faller på et oppdrag, reiser du deg i flammer.',
    look: { metal: '#8a2a1a', trim: '#ffb03a', glow: '#ff7a2a', cloth: '#a8281a' },
  },
  hang: {
    slot: 'gloves',
    name: 'Bødlens hansker',
    text: '60 % mer skade på fiender under en tredel liv.',
    look: { metal: '#2a2a30', trim: '#8a1a2a', glow: '#ff3a4a' },
  },
  berserk: {
    slot: 'helm',
    name: 'Raseriet',
    text: 'Jo mindre liv du har, jo hardere slår du. Opptil 60 %.',
    look: { metal: '#7a2a2a', trim: '#e0d4b8', glow: '#ff3a2a' },
  },
  bond: {
    slot: 'amulet',
    name: 'Båndet',
    text: 'Synergier gjør 50 % mer skade og leger alle i nærheten.',
    look: { metal: '#e8dcc0', trim: '#ffd84a', glow: '#ff7ad0' },
  },
};
export interface Item {
  id: number;
  slot: Slot;
  cls?: Cls;
  name: string;
  rar: number;
  lvl: number;
  up: number;
  v: number;
  tint: number;
  stats: Partial<Record<Stat, number>>;
  uniq?: Unique;
  isNew?: boolean;
}
export type Mat = 'gel' | 'core' | 'herb';
export const MAT_NAME: Record<Mat, string> = { gel: 'Slimgelé', core: 'Kjerne', herb: 'Månegress' };

const BASE: Record<Slot, { names: string[]; mage?: string[]; main: Stat; v: number }> = {
  sword: {
    names: ['Kortsverd', 'Langsverd', 'Riddersverd', 'Bredsverd', 'Runeklinge'],
    mage: ['Vandrestav', 'Krystallstav', 'Ringstav', 'Treforken', 'Månestav'],
    main: 'dmg',
    v: 5,
  },
  helm: {
    names: ['Skinnhette', 'Jernhjelm', 'Visirhjelm', 'Kronhjelm', 'Hornhjelm'],
    mage: ['Hette', 'Spisshatt', 'Bredhatt', 'Pannebånd', 'Stjernehatt'],
    main: 'armor',
    v: 3,
  },
  chest: {
    names: ['Skinnvams', 'Ringbrynje', 'Platebrynje', 'Ulvebrynje'],
    mage: ['Linkappe', 'Pelskappe', 'Kampkappe', 'Tårnkappe'],
    main: 'armor',
    v: 5,
  },
  gloves: { names: ['Skinnhansker', 'Stålhansker', 'Klohansker'], mage: ['Linhansker', 'Runehansker', 'Klohansker'], main: 'armor', v: 2 },
  boots: { names: ['Støvler', 'Jernstøvler', 'Vandrerstøvler'], main: 'armor', v: 2 },
  amulet: { names: ['Amulett', 'Talisman', 'Runestein'], main: 'hp', v: 12 },
};
const AFF: [Stat, number, string][] = [
  ['dmg', 2.2, 'Styrkens'],
  ['hp', 9, 'Bjørnens'],
  ['armor', 2, 'Eikens'],
  ['crit', 3, 'Falkens'],
  ['critDmg', 10, 'Ulvens'],
  ['speed', 4, 'Vindens'],
  ['move', 3, 'Hjortens'],
  ['leech', 0.7, 'Iglens'],
  ['gold', 10, 'Skjærens'],
  ['power', 7, 'Månens'],
  ['cdr', 3, 'Timens'],
  ['syn', 9, 'Vennskapets'],
];
const FLAT: Stat[] = ['dmg', 'hp', 'armor', 'leech'];
let uid = Date.now() % 1e9;
const grow = (lvl: number) => 1 + (lvl - 1) * 0.15;

export interface RollOpts {
  minRar?: number;
  slot?: Slot;
  cls: Cls;
  boss?: MapId;
  uniq?: Unique;
}
export function rollItem(lvl: number, luck: number, o: RollOpts): Item {
  const min = o.uniq ? 4 : (o.minRar ?? 0),
    w = RARITY.map((r, i) => (i < min ? 0 : r.w * (i ? 1 + luck * i * 0.6 : 1)));
  let x = rnd(w.reduce((a, b) => a + b, 0)),
    rar = 0;
  while (rar < 4 && x > w[rar]) x -= w[rar++];
  let uniq = o.uniq;
  if (rar === 4 && !uniq) {
    const pool = (Object.keys(UNIQUE) as Unique[]).filter((u) => {
      const d = UNIQUE[u];
      return (!d.cls || d.cls === o.cls) && (!d.boss || d.boss === o.boss) && (!o.slot || d.slot === o.slot);
    });
    if (pool.length) uniq = pick(pool);
    else rar = 3;
  }
  const slot = uniq ? UNIQUE[uniq].slot : (o.slot ?? pick([...SLOTS, 'sword'] as const)),
    b = BASE[slot],
    g = grow(lvl),
    names = (o.cls === 'mage' && b.mage) || b.names,
    top = Math.min(names.length - 1, Math.floor(rnd(0, 2.2) + rar * 0.7 + lvl * 0.08)),
    v = Math.floor(rnd(0, top + 1));
  const stats: Item['stats'] = { [b.main]: Math.round(b.v * g * rnd(0.92, 1.18) * (1 + rar * 0.2)) },
    pool = [...AFF].sort(() => Math.random() - 0.5).slice(0, rar);
  for (const [s, q] of pool)
    stats[s] = Math.round(((stats[s] ?? 0) + q * (FLAT.includes(s) ? g : 1 + lvl * 0.025) * rnd(0.75, 1.25)) * 10) / 10;
  const it: Item = { id: uid++, slot, name: names[v], rar, lvl, up: 0, v, tint: Math.floor(rnd(1e6)), stats };
  if (slot === 'sword') it.cls = o.cls;
  if (uniq) {
    const d = UNIQUE[uniq];
    it.uniq = uniq;
    it.name = (o.cls === 'mage' && d.mage) || d.name;
  } else if (pool.length) it.name = `${pool[0][2]} ${names[v].toLowerCase()}`;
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
  let s = it.uniq ? 25 + it.lvl * 3 : 0;
  for (const q in it.stats) s += statOf(it, q as Stat) * WORTH[q as Stat];
  return s;
};
export const upCost = (it: Item) => ({
  gold: Math.round((25 + it.lvl * 9) * (1 + it.up * 0.8) * (1 + it.rar * 0.5)),
  gel: 2 + it.up * 2 + it.rar,
  core: it.up >= 3 ? it.up - 2 : 0,
});
export const salvage = (it: Item) => ({
  gel: 1 + it.rar,
  core: it.rar >= 2 ? it.rar - 1 : 0,
  gold: Math.round(4 + it.lvl * 2 * (it.rar + 1)),
});
export const price = (it: Item) => Math.round((30 + it.lvl * 16) * [1, 2.2, 5, 11, 26][it.rar]);

// ------------------------------------------------------------------ appearance
const METALS = ['#8f98a4', '#a8b6c8', '#c2ccd8', '#8e94ac', '#d2d8e4'],
  CLOTHS = {
    knight: ['#a02030', '#1f4f9a', '#2a7a4a', '#7a2a8a', '#b0641c'],
    mage: ['#3a3f9a', '#5a2a8a', '#1f6a7a', '#8a2a4a', '#2a5a3a', '#4a4a5a'],
  };
const TRIMS = ['#8a7050', '#7aa8e8', '#e8b83c', '#b880ff', '#ff9a3a'];
export function look(it: Item | undefined, cls: Cls, slot: Slot): Look {
  const def = cls === 'mage' ? '#46508a' : '#a02030';
  if (!it)
    return { v: cls === 'knight' && slot !== 'sword' ? 1 : 0, metal: '#a3adba', trim: '#a8834a', cloth: def, glow: '#9fc4e0', rar: 0 };
  const R = seeded(it.tint),
    L: Look = {
      v: it.v,
      metal: it.rar === 3 ? '#5a5a78' : METALS[Math.floor(R() * METALS.length)],
      trim: TRIMS[it.rar],
      cloth: it.rar ? CLOTHS[cls][Math.floor(R() * CLOTHS[cls].length)] : def,
      glow: RARITY[it.rar].col,
      rar: it.rar,
    };
  if (it.rar === 0) L.metal = '#8f98a4';
  if (it.uniq) Object.assign(L, UNIQUE[it.uniq].look, { uniq: it.uniq, v: slot === 'chest' ? 3 : 2 });
  return L;
}
export const gearOf = (eq: Partial<Record<Slot, Item>>, cls: Cls): Gear => ({
  sword: look(eq.sword, cls, 'sword'),
  helm: look(eq.helm, cls, 'helm'),
  chest: look(eq.chest, cls, 'chest'),
  gloves: look(eq.gloves, cls, 'gloves'),
  boots: look(eq.boots, cls, 'boots'),
});

// ------------------------------------------------------------------ save game
export interface Char {
  lvl: number;
  xp: number;
  eq: Partial<Record<Slot, Item>>;
  talents: Record<string, number>;
  ranks: Record<string, number>;
  slots: [string, string, string];
}
export interface Opts {
  music: number;
  sfx: number;
  quality: number;
  lines: number;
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
  v: 2;
  name: string;
  cls: Cls;
  chars: Record<Cls, Char>;
  gold: number;
  mats: Record<Mat, number>;
  bag: Item[];
  unlocked: number;
  tiers: Partial<Record<MapId, number>>;
  best: Partial<Record<string, { t: number; g: string }>>;
  opts: Opts;
  seen: Record<string, boolean>;
  shop: { seed: number; items: Item[] };
  kills: number;
}
const KEY = 'slimskogen.v2',
  OLD = 'slimskogen.v1';
export const BAG = 40;
const NAMES = ['Ask', 'Embla', 'Brage', 'Idun', 'Torvald', 'Sunniva', 'Eirik', 'Solveig'];
const char = (cls: Cls): Char => ({
  lvl: 1,
  xp: 0,
  eq: {},
  talents: {},
  ranks: cls === 'knight' ? { whirl: 1, slam: 1, wave: 1 } : { fireball: 1, nova: 1, arc: 1 },
  slots: cls === 'knight' ? ['whirl', 'slam', 'wave'] : ['fireball', 'nova', 'arc'],
});
const fresh = (): Save => ({
  v: 2,
  name: pick(NAMES),
  cls: 'knight',
  chars: { knight: char('knight'), mage: char('mage') },
  gold: 60,
  mats: { gel: 2, core: 0, herb: 6 },
  bag: [],
  unlocked: 0,
  tiers: {},
  best: {},
  opts: {
    music: 0.7,
    sfx: 0.85,
    amb: 0.7,
    quality: 2,
    lines: 2,
    bright: 1,
    flash: 1,
    shake: 1,
    numbers: true,
    buzz: true,
    auto: true,
    keys: {},
  },
  seen: {},
  shop: { seed: 0, items: [] },
  kills: 0,
});
/** Bring gold, materials and gear over from the first version of the game. */
function migrate(s: Save) {
  const o = JSON.parse(localStorage.getItem(OLD) ?? 'null');
  if (!o) return;
  const fix = (i: Item): Item => ({
    ...i,
    v: i.v ?? 1,
    tint: i.tint ?? hashStr(i.name),
    ...(i.slot === 'sword' ? { cls: 'knight' as Cls } : {}),
  });
  s.gold += o.gold ?? 0;
  for (const k of ['gel', 'core', 'herb'] as Mat[]) s.mats[k] += o.mats?.[k] ?? 0;
  s.chars.knight.lvl = Math.min(8, o.lvl ?? 1);
  for (const k in o.eq ?? {}) s.chars.knight.eq[k as Slot] = fix(o.eq[k]);
  s.bag = (o.bag ?? []).map(fix).slice(0, BAG);
}
export function load(): Save {
  const f = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Save | null;
    if (!s) {
      migrate(f);
      return f;
    }
    return {
      ...f,
      ...s,
      opts: { ...f.opts, ...s.opts },
      chars: { knight: { ...f.chars.knight, ...s.chars?.knight }, mage: { ...f.chars.mage, ...s.chars?.mage } },
    };
  } catch {
    return f;
  }
}
export function store(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: play without saving */
  }
}
export const xpNeed = (lvl: number) => Math.round(50 + 34 * Math.pow(lvl - 1, 1.5) + 16 * (lvl - 1));
