import type { Look } from '../entities/gear';
import type { Slot } from './catalog';
import type { Land } from './goods';

/**
 * Special powers. Rare and better gear can carry one, and sets give them for wearing two or four
 * pieces. The same power on several pieces adds up. What they do is in combat/powers.ts.
 */
export type PowerId =
  | 'giant'
  | 'opener'
  | 'leap'
  | 'feast'
  | 'shell'
  | 'brand'
  | 'frost'
  | 'hunger'
  | 'spark'
  | 'echo'
  | 'grace'
  | 'trophy'
  | 'rage'
  | 'crowd'
  | 'calm'
  | 'cloud'
  | 'bell'
  | 'glass'
  | 'caster'
  | 'brawler'
  | 'patient'
  | 'stone';
export interface Power {
  id: PowerId;
  n: number;
}
interface PDef {
  lo: number;
  hi: number;
  text: (n: string) => string;
  /** Found on sets only. */
  set?: boolean;
  /** Strong, but it costs something. Found on epics only, and never better for everyone. */
  deal?: boolean;
}
export const POWERS: Record<PowerId, PDef> = {
  giant: { lo: 12, hi: 28, text: (n) => `${n}% more damage to bosses and champions.` },
  opener: { lo: 30, hi: 70, text: (n) => `${n}% more damage to enemies at full life.` },
  leap: { lo: 40, hi: 90, text: (n) => `Your first hit after a dash deals ${n}% more damage.` },
  feast: { lo: 1, hi: 2.5, text: (n) => `Every kill heals ${n}% of your life.` },
  shell: { lo: 15, hi: 32, text: (n) => `Eight seconds without being hit gives you a shield worth ${n}% of your life.` },
  brand: { lo: 15, hi: 36, text: (n) => `${n}% more damage to burning enemies.` },
  frost: { lo: 15, hi: 36, text: (n) => `${n}% more damage to chilled or frozen enemies.` },
  hunger: { lo: 15, hi: 35, text: (n) => `Kill many in a row, and you deal up to ${n}% more damage.` },
  spark: { lo: 8, hi: 18, text: (n) => `Basic attacks have a ${n}% chance to throw chain lightning.` },
  echo: { lo: 15, hi: 35, text: (n) => `Enemies you kill have a ${n}% chance to explode.` },
  grace: { lo: 5, hi: 12, text: (n) => `A perfect dash heals ${n}% of your life.` },
  trophy: { lo: 25, hi: 60, text: (n) => `Enemies are ${n}% more likely to drop materials to sell.` },
  rage: { lo: 15, hi: 40, text: (n) => `Your ultimate charges ${n}% faster.` },
  crowd: { lo: 3, hi: 7, text: (n) => `${n}% more damage for every enemy close to you, up to six.` },
  calm: { lo: 14, hi: 32, text: (n) => `${n}% more damage when you have not been hit for four seconds.` },
  cloud: {
    lo: 40,
    hi: 40,
    set: true,
    text: (n) => `Your dash leaves a poison cloud that deals ${n}% damage twice a second.`,
  },
  bell: { lo: 220, hi: 220, set: true, text: (n) => `Every twelfth hit tolls a bell that deals ${n}% damage around the enemy and stuns.` },
  glass: { lo: 28, hi: 48, deal: true, text: (n) => `You deal ${n}% more damage, but take 25% more.` },
  caster: { lo: 35, hi: 60, deal: true, text: (n) => `Abilities deal ${n}% more damage, basic attacks 30% less.` },
  brawler: { lo: 35, hi: 60, deal: true, text: (n) => `Basic attacks deal ${n}% more damage, abilities 30% less.` },
  patient: { lo: 60, hi: 110, deal: true, text: (n) => `Heavy attacks deal ${n}% more damage, but you attack 15% slower.` },
  stone: { lo: 15, hi: 28, deal: true, text: (n) => `You take ${n}% less damage, but run 12% slower.` },
};
export const powerText = (p: Power) => POWERS[p.id].text(String(p.n));

// ------------------------------------------------------------------ sets
export type SetId = 'slim' | 'spore' | 'klokke' | 'smie' | 'blikk' | 'jotun' | 'dyp' | 'farao' | 'torden' | 'konge';
export interface SetDef {
  name: string;
  /** Goes in front of the name of each piece. */
  of: string;
  land: Land;
  slots: readonly [Slot, Slot, Slot, Slot];
  col: string;
  look: Partial<Look>;
  bonus: { n: 2 | 4; pow: Power; text: string }[];
}
const set = (
  name: string,
  of: string,
  land: Land,
  slots: SetDef['slots'],
  look: Partial<Look> & { glow: string },
  two: [PowerId, number],
  four: [PowerId, number],
): SetDef => ({
  name,
  of,
  land,
  slots,
  look,
  col: look.glow,
  bonus: ([two, four] as const).map(([id, n], i) => ({ n: i ? 4 : 2, pow: { id, n }, text: powerText({ id, n }) })),
});
/** One set from each land. No set uses the slot its land's boss has a legendary for. */
export const SETS: Record<SetId, SetDef> = {
  slim: set(
    'The Slime Keeper',
    "Slime Keeper's",
    'sol',
    ['chest', 'legs', 'gloves', 'boots'],
    { metal: '#5a7a4a', trim: '#ffc83c', cloth: '#3a8a2a', glow: '#8fff4a' },
    ['feast', 1],
    ['echo', 35],
  ),
  spore: set(
    'The Spore Walker',
    "Spore Walker's",
    'sopp',
    ['shoulder', 'chest', 'boots', 'cape'],
    { metal: '#5a4a7a', trim: '#5fffd8', cloth: '#6a2a7a', glow: '#c98bff' },
    ['trophy', 30],
    ['cloud', 40],
  ),
  klokke: set(
    'The Bell Warden',
    "Bell Warden's",
    'grav',
    ['helm', 'chest', 'legs', 'amulet'],
    { metal: '#4a5368', trim: '#c8b88a', cloth: '#2a3a5a', glow: '#8fb4ff' },
    ['calm', 15],
    ['bell', 220],
  ),
  smie: set(
    'The Melter',
    "Melter's",
    'gloed',
    ['helm', 'shoulder', 'gloves', 'chest'],
    { metal: '#4a2a22', trim: '#ff8a2a', cloth: '#7a2210', glow: '#ff6a1a' },
    ['brand', 20],
    ['leap', 90],
  ),
  blikk: set(
    'The Thousand Eyes',
    "Seer's",
    'avgrunn',
    ['helm', 'cape', 'gloves', 'ring'],
    { metal: '#2e2246', trim: '#e84aff', cloth: '#1c1034', glow: '#ff4ab0' },
    ['opener', 30],
    ['hunger', 45],
  ),
  jotun: set(
    'Jotunbane',
    "Jotunbane's",
    'frost',
    ['helm', 'chest', 'gloves', 'boots'],
    { metal: '#b8d4e8', trim: '#ff9a4a', cloth: '#e4ecf2', glow: '#8fe4ff' },
    ['frost', 22],
    ['shell', 35],
  ),
  dyp: set(
    'Priest of the Deep',
    "Deep Priest's",
    'hav',
    ['helm', 'shoulder', 'legs', 'amulet'],
    { metal: '#d8e4e0', trim: '#ff8a7a', cloth: '#127a7a', glow: '#3affe0' },
    ['grace', 6],
    ['crowd', 9],
  ),
  farao: set(
    'The Sun Pharaoh',
    "Sun Pharaoh's",
    'sand',
    ['helm', 'chest', 'gloves', 'cape'],
    { metal: '#f0c040', trim: '#1ec8b8', cloth: '#f0e4c8', glow: '#ffe06a' },
    ['giant', 18],
    ['calm', 45],
  ),
  torden: set(
    'The Thunder Rider',
    "Thunder Rider's",
    'storm',
    ['shoulder', 'legs', 'boots', 'ring'],
    { metal: '#5a6a8a', trim: '#d88a4a', cloth: '#dce6f4', glow: '#5aa8ff' },
    ['rage', 25],
    ['spark', 30],
  ),
  konge: set(
    'The Kingslayer',
    "Kingslayer's",
    'krone',
    ['helm', 'chest', 'legs', 'cape'],
    { metal: '#1c1a22', trim: '#ffd040', cloth: '#7a0a1a', glow: '#ff3a3a' },
    ['giant', 25],
    ['hunger', 60],
  ),
};
export const setOf = (land: string) => (Object.keys(SETS) as SetId[]).find((s) => SETS[s].land === land);
