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
}
/** How each hero is presented in the menus and on the buttons. The order here is the order in the menus. */
export const CLASS: Record<Cls, ClassText> = {
  knight: {
    n: 'Ridderen',
    t: 'Nærkamp, tåler mye',
    d: 'Slår komboer, samler fiender og knuser alt som er frosset eller tent på.',
    hit: 'attack',
    dash: 'dash',
  },
  mage: {
    n: 'Magikeren',
    t: 'Avstand, stor skade',
    d: 'Legger ild, is og lyn på hele skjermen. Tåler lite, men gjør fiendene klare for de andre.',
    hit: 'staff',
    dash: 'blink',
  },
  rogue: {
    n: 'Snikmorderen',
    t: 'Nærkamp, lynrask',
    d: 'To kniver og ingen nåde. Sniker seg bak fiendene og er borte før de rekker å snu seg.',
    hit: 'daggers',
    dash: 'shade',
  },
  archer: {
    n: 'Bueskytteren',
    t: 'Avstand, presisjon',
    d: 'Treffer hardt langt unna. Holder fiendene på avstand og flytter seg hele tiden.',
    hit: 'bow',
    dash: 'roll',
  },
};
export const HEROES = Object.keys(CLASS) as Cls[];
