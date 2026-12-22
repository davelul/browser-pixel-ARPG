import type { Cls } from '../entities/gear';
import { MAPS, MISSIONS } from '../world/maps';
import { ABILITIES, abilitiesOf, RANK_MAX, rankCost, ULT, ultsOf, type Element } from './data';
import type { Char, Save } from './items';
import type { St } from './events';

/**
 * How abilities grow: when each one can be learnt, the two forms it can take, and the formulas that come from casting two
 * elements after one another. The moves themselves are in combat/actions.ts, combat/spells.ts and combat/fuse.ts.
 */
export interface Form {
  name: string;
  text: string;
  /** Damage, cooldown and size, multiplied. */
  mul?: number;
  cd?: number;
  size?: number;
  /** Knockback and balance damage, multiplied. */
  kb?: number;
  st?: St;
  /** Part of the hero's life given back for each enemy hit, and shield for each cast. */
  leech?: number;
  shield?: number;
  /** Uses that can be saved up. */
  charges?: number;
  /** Leaves this on the ground where the ability lands. */
  zone?: 'fire' | 'ice';
  /** Seconds of quicker blows after the cast. */
  haste?: number;
}
export const FORM_RANK = 3;
const F = (name: string, text: string, o: Omit<Form, 'name' | 'text'>): Form => ({ name, text, ...o });
const two = (n = 'Double') => F(n, 'You can store two uses, but each hits 20% weaker', { charges: 2, mul: 0.8 }),
  big = (n: string) => F(n, '30% larger', { size: 1.3 }),
  hard = (n: string) => F(n, '45% more damage, but 20% longer cooldown', { mul: 1.45, cd: 1.2 }),
  fast = (n: string) => F(n, '35% shorter cooldown', { cd: 0.65 }),
  life = (n: string) => F(n, 'Every enemy it hits gives you 1% health', { leech: 0.01 }),
  ward = (n: string) => F(n, 'Gives you a shield worth 15% of your health', { shield: 0.15 }),
  burn = (n: string) => F(n, 'Leaves fire on the ground for four seconds', { zone: 'fire' }),
  rime = (n: string) => F(n, 'Leaves frost on the ground for four seconds', { zone: 'ice' }),
  haste = (n: string) => F(n, 'You attack faster for three seconds afterwards', { haste: 3 }),
  fell = (n: string) => F(n, 'Staggers enemies twice as easily', { kb: 1.3, st: { sunder: 4 } }),
  chill = (n: string) => F(n, 'Chills everything it hits', { st: { chill: 0.4 } }),
  shock = (n: string) => F(n, 'Charges everything it hits', { st: { shock: 4 } }),
  flame = (n: string) => F(n, 'Sets fire to everything it hits', { st: { burn: 3 } }),
  bleed = (n: string) => F(n, 'Everything it hits bleeds for four seconds', { st: { bleed: 4 } });
export const FORMS: Record<string, [Form, Form]> = {
  whirl: [life('Blood Whirl'), big('Hurricane')],
  slam: [shock('Thunderfall'), two('Giant Leap')],
  wave: [chill('Winter Moon'), fast('New Moon')],
  charge: [two('Double Charge'), ward('Shield Wall')],
  runeblade: [haste('Hasty Rune'), fast('Eternal Ember')],
  shout: [haste('War Host'), fast('Short Command')],
  haul: [shock('Lightning Chains'), bleed('Barbs')],
  spirit: [two('Twin Weapons'), flame('Burning Spirit')],
  thunder: [hard("Thor's Wrath"), fell('Earthquake')],
  parry: [ward('Fortress'), fast('Quick Hand')],
  icebreaker: [hard('Glacier'), two('Ice Brother')],
  flamewheel: [big('Sun Wheel'), life('Warm Blood')],
  shadowstep: [bleed('Night Knives'), fast('Unrest')],
  cyclone: [big('Great Cast'), chill('Snowstorm')],
  banner: [fast('Light Banner'), ward("King's Banner")],
  swordrain: [flame('Glowing Swords'), hard('Heavy Swords')],
  bloodrite: [ward('Blood Shield'), fast('Thirst')],
  fissure: [fell('Abyssal Strike'), rime('Ice Rift')],
  sunshield: [life('Morning Sun'), hard('Midday Sun')],
  fireball: [two('Twin Flame'), burn('Oil Fire')],
  nova: [ward('Winter Cloak'), big('Great Nova')],
  arc: [fast('Quick Spark'), hard('High Voltage')],
  meteor: [big('The Mountain'), two('Twin Meteors')],
  blizzard: [shock('Winter Thunder'), fast('Snow Squall')],
  beam: [life('Thirsting Beam'), flame('Sunbeam')],
  bubble: [ward('Safe Bubble'), chill('Frozen Time')],
  volley: [bleed('Barbed Spears'), two('Two Salvos')],
  hole: [flame('Burning Rim'), hard('Collapse')],
  firewall: [big('Long Wall'), life('Fire Breath')],
  balllight: [two('Twin Orbs'), hard('Heavy Charge')],
  comet: [big('Avalanche'), rime('Glacier Track')],
  siphon: [flame('Fever'), ward('Borrowed Life')],
  totem: [shock('Lightning Stone'), two('Two Stones')],
  rimeguard: [fast('Thin Ice'), hard('Spiked Armor')],
  starswarm: [flame('Starfire'), haste('Star Wind')],
  breath: [burn('Dragon Pyre'), life('Dragon Blood')],
  tempest: [chill('Hail Cloud'), hard('Tempest')],
  rewind: [haste('Glimpse Ahead'), fast('Short Trace')],
  fan: [bleed('Jagged Knives'), two('Two Handfuls')],
  pounce: [two('Roof to Roof'), haste('Predator')],
  smoke: [fast('Thin Smoke'), ward('Thick Smoke')],
  venom: [big('Large Flask'), hard('Pure Venom')],
  hook: [bleed('Meat Hook'), fast('Fast Hand')],
  rimeknives: [two('Two Fists'), hard('Icicles')],
  caltrops: [flame('Glowing Spikes'), big('The Whole Bag')],
  firebombs: [burn('Tar Bombs'), hard('Gunpowder')],
  stormstep: [life('Taste of Lightning'), fast('Restless')],
  double: [fell('Heavy Shadow'), two('Two Shadows')],
  deathmark: [fast('Long List'), hard('Verdict')],
  chakram: [big('Mill Wheel'), chill('Rime Wheel')],
  tripwire: [fell('High-Voltage Wire'), two('Two Wires')],
  phantoms: [flame('Burning Phantoms'), haste('Phantom Dance')],
  emberblades: [life('Warm Hands'), fast('Endless Glow')],
  skewer: [shock('Lightning Tip'), hard('Ballista')],
  multishot: [flame('Fire Fan'), two('Two Quivers')],
  snare: [two('Two Traps'), bleed('Rusty Teeth')],
  firearrow: [big('Barrel of Pitch'), two('Twin Fires')],
  frostarrow: [ward('Ice Shield'), big('Winter Arrow')],
  arrowrain: [chill('Hailstorm'), hard('Heavy Points')],
  hopshot: [two('Double Bounce'), haste('Tailwind')],
  thunderarrow: [hard('Thunder Wedge'), fast('Spark Arrow')],
  falcon: [bleed('Sharp Talons'), haste("Falcon's Speed")],
  bramble: [life('Living Roots'), big('The Whole Grove')],
  huntmark: [fast('Eager Hunter'), ward("Hunter's Calm")],
  ricochet: [shock('Charged Tip'), hard('Lead Weight')],
  frostmine: [two('Two Mines'), rime('Deep Frost')],
  stormbow: [fast('Stormy Night'), ward("Storm's Shield")],
  arrowstorm: [life('Hot String'), burn('Pitch Arrows')],
};
const NONE: Form[] = [];
/** The forms at work for a set of bits: 1 is the first, 2 the second. */
export const formsIn = (id: string, bits: number): Form[] => {
  const f = FORMS[id];
  return !bits || !f ? NONE : f.filter((_, i) => bits & (1 << i));
};
export const formOf = (c: Char, id: string) => {
  const r = c.ranks[id] ?? 0;
  return r >= RANK_MAX ? 3 : r >= FORM_RANK ? (c.forms[id] ?? 0) : 0;
};
export function pickForm(c: Char, id: string, n: 1 | 2) {
  if ((c.ranks[id] ?? 0) < FORM_RANK || !FORMS[id]) return false;
  c.forms[id] = n;
  return true;
}
export const chargesOf = (id: string, bits: number) => formsIn(id, bits).reduce((n, f) => Math.max(n, f.charges ?? 1), 1);
export const formCd = (id: string, bits: number) => formsIn(id, bits).reduce((k, f) => k * (f.cd ?? 1), 1);

// ------------------------------------------------------------------ learning
/** Why an ability cannot be learnt yet, or nothing. */
export function spellLock(s: Save, id: string): string {
  const a = ABILITIES[id];
  if (a.boss !== undefined) {
    if (s.unlocked > a.boss) return '';
    const m = MISSIONS[a.boss];
    return m ? `Learned when you defeat ${MAPS[m].bossName}` : 'Taught by a boss further ahead';
  }
  return s.chars[a.cls].lvl < a.lvl ? `From level ${a.lvl}` : '';
}
export const canLearn = (s: Save, id: string) => {
  const r = s.chars[ABILITIES[id].cls].ranks[id] ?? 0;
  return !spellLock(s, id) && r < RANK_MAX && s.gold >= rankCost(ABILITIES[id], r);
};
export function learn(s: Save, id: string): boolean {
  const a = ABILITIES[id],
    c = s.chars[a.cls],
    r = c.ranks[id] ?? 0;
  if (a.ult || !canLearn(s, id)) return false;
  s.gold -= rankCost(a, r);
  c.ranks[id] = r + 1;
  const e = c.slots.indexOf('');
  if (!r && e >= 0) c.slots[e] = id;
  return true;
}
export function setSlot(c: Char, id: string, i: number) {
  const w = c.slots.indexOf(id);
  if (w >= 0) c.slots[w] = c.slots[i];
  c.slots[i] = id;
}
export const ultOf = (c: Char, cls: Cls) => (c.ult && ABILITIES[c.ult]?.cls === cls ? c.ult : ULT[cls]);
export function pickUlt(s: Save, id: string) {
  const a = ABILITIES[id];
  if (a.cd > 0 || spellLock(s, id)) return false;
  s.chars[a.cls].ult = id;
  return true;
}
export const isUlt = (id: string) => ABILITIES[id]?.cd === 0;
/** What the boss of a mission teaches a class. */
export const taughtBy = (cls: Cls, mission: number) => [...abilitiesOf(cls), ...ultsOf(cls)].filter((a) => a.boss === mission);
/** What a hero can learn at exactly this level. */
export const newAt = (cls: Cls, lvl: number) => abilitiesOf(cls).filter((a) => a.boss === undefined && a.lvl === lvl && lvl > 1);

// ------------------------------------------------------------------ formulas
export interface Fuse {
  name: string;
  a: Element;
  b: Element;
  text: string;
  col: string;
  mul: number;
}
const U = (a: Element, b: Element, name: string, mul: number, col: string, text: string): Fuse => ({ name, a, b, text, col, mul });
export const FUSE = {
  steam: U('fire', 'ice', 'Scalding Steam', 0.55, '#ffd8c8', 'A cloud of boiling steam hurts and slows everything inside.'),
  plasma: U('fire', 'arc', 'Plasma', 1.1, '#ffb0ff', 'Five explosions leap from enemy to enemy.'),
  volcano: U('fire', 'phys', 'Volcano', 1.5, '#ff8a3a', 'The ground splits, and glowing rock throws the enemies into the air.'),
  phoenix: U('fire', 'arcane', 'Phoenix', 1.5, '#ffb84a', 'A bird of fire bursts out of you and gives you a little health.'),
  conduct: U('ice', 'arc', 'Superconductor', 1.0, '#9ad8ff', 'The lightning runs through everyone at once and stuns them.'),
  glacier: U('ice', 'phys', 'Glacier Burst', 1.7, '#c8f4ff', 'Towers of ice break up and freeze everything around you.'),
  stasis: U('ice', 'arcane', 'Standstill', 0.5, '#b8b0ff', 'Time almost stops inside a bubble.'),
  hammer: U('arc', 'phys', 'Thunder Hammer', 2.6, '#b8c8ff', 'One enormous bolt strikes down and throws everything outward.'),
  singular: U('arc', 'arcane', 'Singularity', 1.6, '#d09aff', 'Everything is pulled into one point and blown apart.'),
  wraiths: U('phys', 'arcane', 'Spirit Host', 0.6, '#e8d8ff', 'Eight shadows slash back and forth.'),
} as const satisfies Record<string, Fuse>;
export type FuseId = keyof typeof FUSE;
export const fuseOf = (a: Element, b: Element) =>
  (Object.keys(FUSE) as FuseId[]).find((k) => (FUSE[k].a === a && FUSE[k].b === b) || (FUSE[k].a === b && FUSE[k].b === a));
/** Seconds between the two casts, and rest between two formulas. */
export const FUSE_WINDOW = 3.5,
  FUSE_REST = 5;
/** Uses needed for each level of a formula. */
export const FUSE_LEVELS = [1, 20, 60, 150];
export const fuseLevel = (n = 0) => FUSE_LEVELS.filter((v) => n >= v).length;
export const fuseMul = (n = 0) => 1 + Math.max(0, fuseLevel(n) - 1) * 0.25;
export const EL_NAME: Record<Element, string> = { phys: 'Steel', fire: 'Fire', ice: 'Ice', arc: 'Lightning', arcane: 'Moon' };
/** Every formula found makes all abilities 2 % stronger. */
export const bookPower = (c: Char) => Object.keys(c.book ?? {}).length * 2;
