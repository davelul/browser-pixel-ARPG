import type { Stat } from '../game/items';

/** Short surprises along the way. None of them is needed to finish, and no two trips bring the same ones. */
export type FeatId = 'thief' | 'wisps' | 'stars' | 'seal' | 'runes' | 'shrine';
export interface FeatInfo {
  name: string;
  /** What to do, in one line. */
  how: string;
  /** The short task at the top of the screen. */
  task: string;
  won: string;
  lost: string;
  col: string;
  /** Seconds to do it in. Nothing means no hurry. */
  d: number;
  /** Where it happens: in the place just won back, or on the road out of it. */
  at: 'place' | 'road';
}
export const FEATS: Record<FeatId, FeatInfo> = {
  thief: {
    name: 'The Light Thief',
    how: 'It drops gold when hit. Catch it before it slips away',
    task: 'Catch the thief',
    won: 'Everything it stole is yours',
    lost: 'The thief got away',
    col: '#ffd84a',
    d: 24,
    at: 'road',
  },
  wisps: {
    name: 'Stray lights',
    how: 'Run through them all before they fade',
    task: 'Gather the lights',
    won: 'Every light is safe',
    lost: 'The last lights faded',
    col: '#9fe8ff',
    d: 15,
    at: 'road',
  },
  stars: {
    name: 'Star shower',
    how: 'Dodge the falling stars and gather what they leave behind',
    task: 'Dodge the stars',
    won: 'The sky is quiet again',
    lost: '',
    col: '#ffe08a',
    d: 15,
    at: 'place',
  },
  seal: {
    name: 'The sealed chest',
    how: 'Defeat its guards in time, or it sinks back into the ground',
    task: 'Defeat the guards',
    won: 'The seal is broken',
    lost: 'The chest sank back into the ground',
    col: '#c8a8ff',
    d: 40,
    at: 'place',
  },
  runes: {
    name: 'The singing stones',
    how: 'Watch the order they light up in, then touch them in the same order',
    task: 'Touch the stones in order',
    won: 'The stones remember you',
    lost: 'The stones have fallen silent',
    col: '#8ab8ff',
    d: 0,
    at: 'place',
  },
  shrine: {
    name: 'Two old shrines',
    how: 'Take one blessing. It lasts for the rest of this trip',
    task: 'Choose a blessing',
    won: '',
    lost: '',
    col: '#ffe8b0',
    d: 0,
    at: 'place',
  },
};
/** Blessings from the shrines. Each hero may carry one, until the trip is over. */
export const BLESSINGS: { name: string; text: string; col: [number, number, number]; css: string; stat: Stat; n: number }[] = [
  { name: 'Ember', text: '12% more damage', col: [3, 1.5, 0.4], css: '#ffb45a', stat: 'dmg', n: 12 },
  { name: 'Oak', text: '15% more life', col: [2.4, 2, 1.3], css: '#e8d0a0', stat: 'hp', n: 15 },
  { name: 'Swallow', text: '12% faster on your feet', col: [0.9, 2.2, 3], css: '#8ae0ff', stat: 'move', n: 12 },
  { name: 'Hawk', text: '10% more critical hits', col: [2.8, 2.6, 1], css: '#fff08a', stat: 'crit', n: 10 },
  { name: 'Tide', text: 'Abilities return 12% sooner', col: [0.9, 1.3, 3.2], css: '#8aa8ff', stat: 'cdr', n: 12 },
  { name: 'Magpie', text: '40% more gold', col: [3, 2.2, 0.5], css: '#ffd84a', stat: 'gold', n: 40 },
];
/** First names for the rare ones. The kind of danger they are comes after. */
export const NAMES = [
  'Grimtooth',
  'Old Marrow',
  'Hollowjaw',
  'Ashmane',
  'Skarn',
  'Vileroot',
  'Moldur',
  'Thornback',
  'Dusk',
  'Ragna',
  'Embertongue',
  'Wailing Karn',
];
/** Colours of the four singing stones. */
export const STONES: [number, number, number][] = [
  [0.5, 1.5, 3.2],
  [3, 1.9, 0.5],
  [2.2, 0.9, 3],
  [2.4, 2.6, 2.7],
];
