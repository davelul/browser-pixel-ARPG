import type { Cls } from '../entities/gear';

export type Element = 'phys' | 'fire' | 'ice' | 'arc' | 'arcane';
export interface AbilityDef {
  id: string;
  cls: Cls;
  name: string;
  cd: number;
  mul: number;
  price: number;
  lvl: number;
  el: Element;
  text: string;
  combo?: string;
}
const A = (
  id: string,
  cls: Cls,
  name: string,
  cd: number,
  mul: number,
  price: number,
  lvl: number,
  el: Element,
  text: string,
  combo?: string,
): AbilityDef => ({ id, cls, name, cd, mul, price, lvl, el, text, combo });
export const ABILITIES: Record<string, AbilityDef> = Object.fromEntries(
  [
    A(
      'whirl',
      'knight',
      'Virvelvind',
      7,
      0.72,
      0,
      1,
      'phys',
      'Snurr gjennom horden og dra den inn mot bladet.',
      'Utløser alt magikeren har lagt på fiendene.',
    ),
    A(
      'slam',
      'knight',
      'Himmelfall',
      8,
      3.0,
      0,
      1,
      'phys',
      'Hopp høyt og knus bakken der du lander.',
      'Gir flenge: neste magiske treff slår gjennom.',
    ),
    A(
      'wave',
      'knight',
      'Månebue',
      5,
      1.35,
      0,
      1,
      'arcane',
      'Send tre buer av lys gjennom alt på linjen.',
      'Magisk skade som bryter gjennom flenge.',
    ),
    A('charge', 'knight', 'Stormangrep', 9, 2.4, 260, 3, 'phys', 'Løp rett gjennom fiendene bak skjoldskulderen.', 'Lammer og gir flenge.'),
    A(
      'runeblade',
      'knight',
      'Runeklinge',
      15,
      0.4,
      420,
      5,
      'fire',
      'Bladet brenner i åtte sekunder og setter fyr på alt det treffer.',
      'Hvert tredje slag utløser din egen brann.',
    ),
    A(
      'shout',
      'knight',
      'Krigsrop',
      17,
      0.8,
      620,
      8,
      'phys',
      'Skjold til alle i nærheten, og fiendene går på deg.',
      'Hele laget gjør 20 % mer skade i seks sekunder.',
    ),
    A(
      'haul',
      'knight',
      'Kjedestorm',
      12,
      1.8,
      900,
      11,
      'phys',
      'Kast kjeder i alle retninger og riv fiendene inn til deg.',
      'Samler dem perfekt for en frostnova.',
    ),
    A(
      'doom',
      'knight',
      'Dommedag',
      0,
      6.5,
      0,
      1,
      'phys',
      'Et sverd av lys faller fra himmelen.',
      'Utløser alle tilstander på hele skjermen.',
    ),
    A(
      'fireball',
      'mage',
      'Ildkule',
      4.5,
      2.2,
      0,
      1,
      'fire',
      'Eksploderer og setter fiendene i brann.',
      'Slag på brennende fiender gir detonasjon.',
    ),
    A('nova', 'mage', 'Frostnova', 8, 1.2, 0, 1, 'ice', 'En ring av is fryser alt rundt deg.', 'Slag på frosne fiender knuser dem.'),
    A(
      'arc',
      'mage',
      'Lynkjede',
      6,
      1.5,
      0,
      1,
      'arc',
      'Lynet hopper mellom fem fiender og lader dem opp.',
      'Slag på ladde fiender gir overladning.',
    ),
    A(
      'meteor',
      'mage',
      'Meteor',
      11,
      4.2,
      260,
      3,
      'fire',
      'En stein fra himmelen som lar bakken brenne.',
      'Ridderens slag tar fyr inne i ilden.',
    ),
    A(
      'blizzard',
      'mage',
      'Isstorm',
      14,
      0.45,
      420,
      5,
      'ice',
      'Istapper regner over et stort område.',
      'Ridderens slag fryser inne i stormen.',
    ),
    A(
      'beam',
      'mage',
      'Arkan stråle',
      12,
      0.55,
      620,
      8,
      'arcane',
      'En vedvarende stråle du styrer med siktet.',
      'Bryter gjennom flenge igjen og igjen.',
    ),
    A(
      'bubble',
      'mage',
      'Tidsboble',
      18,
      0.2,
      900,
      11,
      'arcane',
      'Tiden går saktere for alt inne i boblen.',
      'Vennene dine angriper 30 % raskere der inne.',
    ),
    A(
      'starfall',
      'mage',
      'Stjernefall',
      0,
      1.7,
      0,
      1,
      'arcane',
      'Himmelen åpner seg, og stjernene faller.',
      'Skifter mellom ild, is og lyn.',
    ),
  ].map((a) => [a.id, a]),
);
export const ULT: Record<Cls, string> = { knight: 'doom', mage: 'starfall' };
export const abilitiesOf = (c: Cls) => Object.values(ABILITIES).filter((a) => a.cls === c && a.cd > 0);
export const rankCost = (a: AbilityDef, rank: number) =>
  rank === 0 ? a.price : Math.round((90 + a.price * 0.4) * Math.pow(1.9, rank - 1));
export const RANK_MAX = 6;

/** Magic leaves a state on the enemy. A blow from steel sets it off, and the other way round. */
export const SYNERGY = {
  knus: { name: 'KNUS!', col: '#a8ecff', text: 'Slag mot frossen fiende: den splintrer og skader alle rundt.' },
  deton: { name: 'DETONASJON!', col: '#ff9a3a', text: 'Slag mot brennende fiende: all brannen går av på én gang.' },
  over: { name: 'OVERLADNING!', col: '#a9b6ff', text: 'Slag mot ladd fiende: lynet hopper til fire til.' },
  gjennom: { name: 'GJENNOMBRUDD!', col: '#e59aff', text: 'Magi mot flenget fiende: dobbel skade og lammelse.' },
} as const;
export type SynId = keyof typeof SYNERGY;

export interface TalentDef {
  id: string;
  name: string;
  max: number;
  text: string;
}
export interface Branch {
  name: string;
  col: string;
  nodes: TalentDef[];
}
const T = (id: string, name: string, max: number, text: string): TalentDef => ({ id, name, max, text });
/** Five steps per branch. Step n opens after n*2 points in the branch. */
export const TALENTS: Record<Cls, Branch[]> = {
  knight: [
    {
      name: 'Klingen',
      col: '#ff8a5a',
      nodes: [
        T('edge', 'Skarp egg', 3, '+6 % skade per nivå'),
        T('eye', 'Falkeblikk', 3, '+4 % kritisk sjanse per nivå'),
        T('blood', 'Blodrus', 3, 'Drap gir +8 % angrepsfart per nivå i fire sekunder'),
        T('cleave', 'Kløyveren', 1, 'Siste slag i komboen flenger fienden'),
        T('exec', 'Bøddelen', 1, 'Kritiske treff tar et halvt sekund av nedkjølingene'),
      ],
    },
    {
      name: 'Vernet',
      col: '#7ac8ff',
      nodes: [
        T('tough', 'Seig', 3, '+8 % liv per nivå'),
        T('iron', 'Jernhud', 3, '+8 rustning per nivå'),
        T('dance', 'Dansen', 2, 'Perfekt byks leger 5 % liv per nivå'),
        T('riposte', 'Motstøt', 2, 'Slaget etter perfekt byks gjør 50 % mer skade per nivå'),
        T('stand', 'Siste skanse', 1, 'Under en fjerdedel liv får du skjold. Hvert 40. sekund'),
      ],
    },
    {
      name: 'Stormen',
      col: '#e0a0ff',
      nodes: [
        T('might', 'Evnekraft', 3, '+8 % evneskade per nivå'),
        T('quick', 'Kvikk', 3, '5 % kortere nedkjøling per nivå'),
        T('synergy', 'Samspill', 3, '+15 % synergiskade per nivå'),
        T('gale', 'Orkan', 1, 'Virvelvind blir større og varer lenger'),
        T('zeal', 'Iver', 1, 'Den store evnen lades 35 % raskere'),
      ],
    },
  ],
  mage: [
    {
      name: 'Ilden',
      col: '#ff8a3a',
      nodes: [
        T('pyro', 'Brannkraft', 3, '+8 % ildskade per nivå'),
        T('linger', 'Ulmende', 3, 'Brann varer 25 % lenger per nivå'),
        T('blast', 'Stort smell', 2, 'Eksplosjoner blir 15 % større per nivå'),
        T('wildfire', 'Løpeild', 1, 'Brennende fiender som dør, tenner de rundt'),
        T('rain', 'Meteorregn', 1, 'Meteor får to små følgesvenner'),
      ],
    },
    {
      name: 'Isen',
      col: '#8fe4ff',
      nodes: [
        T('chill', 'Kulde', 3, 'Fiender fryser 15 % raskere per nivå'),
        T('ward', 'Isvern', 3, '+6 % liv og +5 rustning per nivå'),
        T('deep', 'Dyp frost', 2, 'Frost varer 0,5 sekunder lenger per nivå'),
        T('echo', 'Ekko', 1, 'Frostnova slår én gang til'),
        T('refuge', 'Tilflukt', 1, 'Under en fjerdedel liv fryser alt rundt deg. Hvert 40. sekund'),
      ],
    },
    {
      name: 'Lynet',
      col: '#a9a0ff',
      nodes: [
        T('fingers', 'Kvikke fingre', 3, '+5 % angrepsfart per nivå'),
        T('flow', 'Arkan flyt', 3, '5 % kortere nedkjøling per nivå'),
        T('synergy', 'Samspill', 3, '+15 % synergiskade per nivå'),
        T('spark', 'Blinkstorm', 1, 'Blink etterlater et lynnedslag'),
        T('zeal', 'Iver', 1, 'Den store evnen lades 35 % raskere'),
      ],
    },
  ],
};
export const branchSpent = (b: Branch, t: Record<string, number>) => b.nodes.reduce((a, n) => a + (t[n.id] ?? 0), 0);
export const spent = (c: Cls, t: Record<string, number>) => TALENTS[c].reduce((a, b) => a + branchSpent(b, t), 0);
export const nodeOpen = (b: Branch, i: number, t: Record<string, number>) => branchSpent(b, t) >= i * 2;
export const TIERS = ['Normal', 'Mareritt', 'Pinsel', 'Avgrunn', 'Avgrunn II', 'Avgrunn III'];
