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
    t: 'Nærkamp, rask og skjør',
    d: 'Samler kutt med knivene og bruker dem på avslutninger. Forsvinner i røyk og stikker i ryggen.',
    hit: 'daggers',
    dash: 'shade',
    heavy: 'sixth',
  },
  archer: {
    n: 'Bueskytteren',
    t: 'Avstand, presisjon',
    d: 'Holder avstand, spenner buen til den synger, og styrer kampen med feller og pilregn.',
    hit: 'bow',
    dash: 'roll',
    heavy: 'longshot',
  },
};
