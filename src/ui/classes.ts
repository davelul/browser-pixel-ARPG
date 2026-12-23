import type { Cls } from '../entities/gear';

interface ClassText {
  /** Name with article, used in running text as well. */
  n: string;
  /** What kind of hero it is, in a few words. */
  t: string;
  d: string;
  /** Icons for the plain attack and the dash. */
  hit: string;
  dash: string;
  /** For the heavy attack, where the weapon does not decide it. */
  heavy?: string;
}
/** How each hero is presented in the menus and on the buttons. */
export const CLASS: Record<Cls, ClassText> = {
  knight: {
    n: 'Knight',
    t: 'Melee, very sturdy',
    d: 'Strings combos together, gathers enemies and shatters whatever is frozen or on fire.',
    hit: 'attack',
    dash: 'dash',
  },
  mage: {
    n: 'Mage',
    t: 'Ranged, high damage',
    d: 'Covers the screen in fire, ice and lightning. Fragile, but sets enemies up for the others.',
    hit: 'staff',
    dash: 'blink',
  },
  rogue: {
    n: 'Rogue',
    t: 'Melee, fast and fragile',
    d: 'Builds up cuts with knives and spends them on finishers. Vanishes in smoke, strikes from behind and calls clones of shadow.',
    hit: 'daggers',
    dash: 'shade',
    heavy: 'sixth',
  },
  archer: {
    n: 'Archer',
    t: 'Ranged, precise',
    d: 'Keeps a distance, draws the bow until it sings, and controls the fight with traps and arrow rain.',
    hit: 'bow',
    dash: 'roll',
    heavy: 'longshot',
  },
};
