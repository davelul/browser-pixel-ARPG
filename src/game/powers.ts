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
  | 'bell';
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
}
export const POWERS: Record<PowerId, PDef> = {
  giant: { lo: 8, hi: 18, text: (n) => `${n} % mer skade mot bosser og mestere.` },
  opener: { lo: 15, hi: 35, text: (n) => `${n} % mer skade på fiender med fullt liv.` },
  leap: { lo: 20, hi: 50, text: (n) => `Første treff etter et byks gjør ${n} % mer skade.` },
  feast: { lo: 0.6, hi: 1.5, text: (n) => `Hvert drap leger ${n} % av livet ditt.` },
  shell: { lo: 8, hi: 18, text: (n) => `Åtte sekunder uten å bli truffet gir et skjold på ${n} % av livet ditt.` },
  brand: { lo: 10, hi: 24, text: (n) => `${n} % mer skade på fiender som brenner.` },
  frost: { lo: 10, hi: 24, text: (n) => `${n} % mer skade på fiender som er nedkjølt eller frosne.` },
  hunger: { lo: 8, hi: 20, text: (n) => `Drep mange på rad, og du gjør opptil ${n} % mer skade.` },
  spark: { lo: 4, hi: 10, text: (n) => `Grunnangrep har ${n} % sjanse for kjedelyn.` },
  echo: { lo: 8, hi: 20, text: (n) => `${n} % sjanse for at fiender du dreper, eksploderer.` },
  grace: { lo: 3, hi: 7, text: (n) => `Et perfekt byks leger ${n} % av livet ditt.` },
  trophy: { lo: 15, hi: 35, text: (n) => `${n} % større sjanse for at fiender slipper materialer.` },
  rage: { lo: 10, hi: 25, text: (n) => `Den ultimate evnen lades ${n} % raskere.` },
  crowd: { lo: 2, hi: 4, text: (n) => `${n} % mer skade for hver fiende i nærheten, opptil seks.` },
  calm: { lo: 10, hi: 22, text: (n) => `${n} % mer skade når du ikke er truffet på fire sekunder.` },
  cloud: {
    lo: 40,
    hi: 40,
    set: true,
    text: (n) => `Bykset ditt etterlater en giftsky som gjør ${n} % av skaden din to ganger i sekundet.`,
  },
  bell: { lo: 220, hi: 220, set: true, text: (n) => `Hvert tolvte treff slår en klokke som gjør ${n} % skade rundt fienden og lammer.` },
};
export const powerText = (p: Power) => POWERS[p.id].text(String(p.n).replace('.', ','));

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
    'Slimvokteren',
    'Slimvokterens',
    'sol',
    ['chest', 'legs', 'gloves', 'boots'],
    { metal: '#5a7a4a', trim: '#ffc83c', cloth: '#3a8a2a', glow: '#8fff4a' },
    ['feast', 1],
    ['echo', 35],
  ),
  spore: set(
    'Sporevandreren',
    'Sporevandrerens',
    'sopp',
    ['shoulder', 'chest', 'boots', 'cape'],
    { metal: '#5a4a7a', trim: '#5fffd8', cloth: '#6a2a7a', glow: '#c98bff' },
    ['trophy', 30],
    ['cloud', 40],
  ),
  klokke: set(
    'Klokkevakten',
    'Klokkevaktens',
    'grav',
    ['helm', 'chest', 'legs', 'amulet'],
    { metal: '#4a5368', trim: '#c8b88a', cloth: '#2a3a5a', glow: '#8fb4ff' },
    ['calm', 15],
    ['bell', 220],
  ),
  smie: set(
    'Smeltemesteren',
    'Smeltemesterens',
    'gloed',
    ['helm', 'shoulder', 'gloves', 'chest'],
    { metal: '#4a2a22', trim: '#ff8a2a', cloth: '#7a2210', glow: '#ff6a1a' },
    ['brand', 20],
    ['leap', 90],
  ),
  blikk: set(
    'De tusen øyne',
    'Den seendes',
    'avgrunn',
    ['helm', 'cape', 'gloves', 'ring'],
    { metal: '#2e2246', trim: '#e84aff', cloth: '#1c1034', glow: '#ff4ab0' },
    ['opener', 30],
    ['hunger', 45],
  ),
  jotun: set(
    'Jotunbane',
    'Jotunbanens',
    'frost',
    ['helm', 'chest', 'gloves', 'boots'],
    { metal: '#b8d4e8', trim: '#ff9a4a', cloth: '#e4ecf2', glow: '#8fe4ff' },
    ['frost', 22],
    ['shell', 35],
  ),
  dyp: set(
    'Dypets prest',
    'Dypprestens',
    'hav',
    ['helm', 'shoulder', 'legs', 'amulet'],
    { metal: '#d8e4e0', trim: '#ff8a7a', cloth: '#127a7a', glow: '#3affe0' },
    ['grace', 6],
    ['crowd', 9],
  ),
  farao: set(
    'Solfaraoen',
    'Solfaraoens',
    'sand',
    ['helm', 'chest', 'gloves', 'cape'],
    { metal: '#f0c040', trim: '#1ec8b8', cloth: '#f0e4c8', glow: '#ffe06a' },
    ['giant', 18],
    ['calm', 45],
  ),
  torden: set(
    'Tordenrytteren',
    'Tordenrytterens',
    'storm',
    ['shoulder', 'legs', 'boots', 'ring'],
    { metal: '#5a6a8a', trim: '#d88a4a', cloth: '#dce6f4', glow: '#5aa8ff' },
    ['rage', 25],
    ['spark', 30],
  ),
  konge: set(
    'Kongedreperen',
    'Kongedreperens',
    'krone',
    ['helm', 'chest', 'legs', 'cape'],
    { metal: '#1c1a22', trim: '#ffd040', cloth: '#7a0a1a', glow: '#ff3a3a' },
    ['giant', 25],
    ['hunger', 60],
  ),
};
export const setOf = (land: string) => (Object.keys(SETS) as SetId[]).find((s) => SETS[s].land === land);
