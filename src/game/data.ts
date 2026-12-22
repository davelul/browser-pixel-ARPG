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
  /** One of the hero's great abilities, paid for with a full charge instead of time. */
  ult?: boolean;
  /** Taught by the boss of this mission, counted from 0, instead of by the hero's level. */
  boss?: number;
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
  o: { ult?: boolean; boss?: number } = {},
): AbilityDef => ({ id, cls, name, cd, mul, price, lvl, el, text, combo, ...o });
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
    A('charge', 'knight', 'Stormangrep', 9, 2.4, 260, 2, 'phys', 'Løp rett gjennom fiendene bak skjoldskulderen.', 'Lammer og gir flenge.'),
    A(
      'runeblade',
      'knight',
      'Runeklinge',
      15,
      0.4,
      420,
      6,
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
      12,
      'phys',
      'Kast kjeder i alle retninger og riv fiendene inn til deg.',
      'Samler dem perfekt for en frostnova.',
    ),
    A(
      'spirit',
      'knight',
      'Åndevåpen',
      8,
      1.7,
      340,
      4,
      'phys',
      'Kast et lysende bilde av våpenet ditt. Det treffer på vei ut og på vei hjem.',
      'Utløser tilstander på alle det går gjennom.',
    ),
    A(
      'thunder',
      'knight',
      'Tordenspor',
      11,
      1.5,
      760,
      10,
      'arc',
      'Slå våpenet i bakken, og la lynet gå bortover foran deg.',
      'Lader fiendene, så dine egne slag gir overladning.',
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
      2,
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
      6,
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
      12,
      'arcane',
      'Tiden går saktere for alt inne i boblen.',
      'Vennene dine angriper 30 % raskere der inne.',
    ),
    A('volley', 'mage', 'Isspyd', 7, 0.55, 340, 4, 'ice', 'Ni spyd av is som finner veien selv.', 'Fryser den som får nok av dem.'),
    A(
      'hole',
      'mage',
      'Sort hull',
      15,
      0.22,
      760,
      10,
      'arcane',
      'Suger fiendene inn mot ett punkt og kaster dem ut igjen.',
      'Samler dem for ridderens tyngste slag.',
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
    A(
      'parry',
      'knight',
      'Motsverd',
      6,
      2.6,
      0,
      1,
      'phys',
      'Løft våpenet. Blir du truffet idet du står klar, slår du tilbake alt rundt deg.',
      'Et motslag slår fienden helt ut av balanse.',
      { boss: 0 },
    ),
    A(
      'icebreaker',
      'knight',
      'Isbryter',
      8,
      1.9,
      0,
      1,
      'ice',
      'Kløyv bakken foran deg så isen skyter opp.',
      'Fryser fiender, så ditt eget neste slag knuser dem.',
      { boss: 1 },
    ),
    A(
      'flamewheel',
      'knight',
      'Flammehjul',
      14,
      0.42,
      0,
      1,
      'fire',
      'Tre ildkuler går i ring rundt deg i sju sekunder.',
      'Setter fyr på alt du går forbi.',
      { boss: 2 },
    ),
    A(
      'shadowstep',
      'knight',
      'Skyggesteg',
      11,
      1.25,
      0,
      1,
      'arcane',
      'Forsvinn, og hogg opptil fem fiender fra hver sin skygge.',
      'Du kan ikke skades mens du er borte.',
      { boss: 4 },
    ),
    A(
      'cyclone',
      'knight',
      'Stormkast',
      13,
      0.42,
      0,
      1,
      'arc',
      'Slipp løs en virvelstorm som suger inn og løfter fiendene.',
      'Lader alt den tar med seg.',
      { boss: 5 },
    ),
    A(
      'banner',
      'knight',
      'Stridsfane',
      22,
      1.2,
      0,
      1,
      'phys',
      'Plant fanen. Alle venner ved den slår raskere og får litt liv tilbake.',
      'Hele laget nyter godt av den.',
      { boss: 6 },
    ),
    A(
      'swordrain',
      'knight',
      'Sverdregn',
      12,
      0.8,
      1500,
      15,
      'phys',
      'Fjorten sverd faller over området du peker på.',
      'Hvert sverd utløser det magien har lagt igjen.',
    ),
    A(
      'bloodrite',
      'knight',
      'Blodrite',
      18,
      1.6,
      2100,
      20,
      'phys',
      'Gi bort litt av livet. I sju sekunder slår du hardere, og hvert slag gir liv tilbake.',
      'Farlig og sterkt på samme tid.',
    ),
    A(
      'fissure',
      'knight',
      'Jordrevne',
      12,
      2.6,
      2900,
      25,
      'fire',
      'Slå opp en sprekk i bakken. Først kaster den, så brenner den.',
      'Fiender i lufta faller ned i flammene.',
    ),
    A(
      'sunshield',
      'knight',
      'Solskjold',
      17,
      0.75,
      0,
      1,
      'arcane',
      'Fire lysskjold går i ring rundt deg, beskytter og brenner.',
      'Når de slukner, sprenges de.',
      { boss: 8 },
    ),
    A(
      'firewall',
      'mage',
      'Flammemur',
      10,
      0.5,
      0,
      1,
      'fire',
      'Reis en mur av ild på tvers av veien.',
      'Alt som går gjennom den, tar fyr.',
      { boss: 0 },
    ),
    A(
      'balllight',
      'mage',
      'Kulelyn',
      10,
      0.5,
      0,
      1,
      'arc',
      'En treg kule av lyn som slår ut mot alt den passerer.',
      'Lader hele horden på veien.',
      { boss: 1 },
    ),
    A(
      'comet',
      'mage',
      'Snøras',
      11,
      2.6,
      0,
      1,
      'ice',
      'En snøball som vokser mens den ruller, og ender i et smell.',
      'Fryser alt den treffer til slutt.',
      { boss: 2 },
    ),
    A(
      'siphon',
      'mage',
      'Livstapp',
      13,
      0.42,
      0,
      1,
      'arcane',
      'Bind deg til opptil fire fiender og drikk av livet deres.',
      'Gir deg litt liv for hver av dem.',
      { boss: 4 },
    ),
    A(
      'totem',
      'mage',
      'Runestein',
      16,
      0.95,
      0,
      1,
      'phys',
      'Reis en stein som kaster stein på fiendene i ni sekunder.',
      'Magikerens eneste tunge slag. Utløser is, ild og lyn.',
      { boss: 5 },
    ),
    A(
      'rimeguard',
      'mage',
      'Rimrustning',
      18,
      1.5,
      0,
      1,
      'ice',
      'Et skjold av is. Det fryser fiender som kommer nær, og sprenges til slutt.',
      'Lar deg stå midt i horden.',
      { boss: 6 },
    ),
    A(
      'starswarm',
      'mage',
      'Stjernesverm',
      11,
      0.55,
      1500,
      15,
      'arcane',
      'Tolv stjerner samler seg rundt deg og flyr ut én etter én.',
      'Finner alltid noen å treffe.',
    ),
    A(
      'breath',
      'mage',
      'Drakeånde',
      13,
      0.5,
      2100,
      20,
      'fire',
      'Pust ild i en bred vifte mens du går.',
      'Brannen blir sterk nok til en stor detonasjon.',
    ),
    A(
      'tempest',
      'mage',
      'Uværssky',
      16,
      1.05,
      2900,
      25,
      'arc',
      'En sky følger fiendene og slår ned igjen og igjen.',
      'Jo færre fiender, jo flere lyn på hver.',
    ),
    A(
      'rewind',
      'mage',
      'Tidsspor',
      20,
      2.2,
      0,
      1,
      'arcane',
      'Sett et merke. Etter fire sekunder er du tilbake der, med halvparten av livet du mistet.',
      'Smellet der du kom fra, tar resten.',
      { boss: 8 },
    ),
    A(
      'einherjar',
      'knight',
      'Einherjer',
      0,
      2.1,
      0,
      1,
      'phys',
      'Åtte lysende våpen stormer over slagmarken i rekker.',
      'Bærer med seg alle tilstander de møter.',
      { ult: true, boss: 3 },
    ),
    A(
      'ragnarok',
      'knight',
      'Ragnarok',
      0,
      1.0,
      0,
      1,
      'fire',
      'I ti sekunder er du en kjempe. Hvert slag sender en bue av ild.',
      'Du tåler dobbelt så mye så lenge det varer.',
      { ult: true, boss: 7 },
    ),
    A(
      'winter',
      'mage',
      'Fimbulvinter',
      0,
      4.2,
      0,
      1,
      'ice',
      'Alt fryser. Så knuser du vinteren.',
      'Et vennlig slag i mellomtiden knuser dem enda en gang.',
      { ult: true, boss: 3 },
    ),
    A(
      'sunfall',
      'mage',
      'Solfall',
      0,
      7.0,
      0,
      1,
      'fire',
      'En sol synker mot bakken og drar alt inn i seg.',
      'Bakken brenner lenge etterpå.',
      { ult: true, boss: 7 },
    ),
  ].map((a) => [a.id, a]),
);
/** The great ability everybody starts with. `ultOf()` in spells.ts gives the chosen one. */
export const ULT: Record<Cls, string> = { knight: 'doom', mage: 'starfall' };
/** About what level a hero has when an ability comes within reach: each mission is three levels. */
const due = (a: AbilityDef) => (a.boss === undefined ? a.lvl : a.boss * 3 + 3.5);
export const abilitiesOf = (c: Cls) =>
  Object.values(ABILITIES)
    .filter((a) => a.cls === c && a.cd > 0)
    .sort((a, b) => due(a) - due(b));
export const ultsOf = (c: Cls) =>
  Object.values(ABILITIES)
    .filter((a) => a.cls === c && a.cd === 0)
    .sort((a, b) => due(a) - due(b));
/** What a boss teaches is free to learn, and costs as much to improve as what is learnt at that level. */
export const rankCost = (a: AbilityDef, rank: number) =>
  rank === 0 ? a.price : Math.round((90 + (a.boss === undefined ? a.price : 260 + a.boss * 270) * 0.4) * Math.pow(1.75, rank - 1));
export const RANK_MAX = 8;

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
  /** `#` is replaced with the number at the current rank. */
  text: string;
  per: number;
  /** Place in the branch: column 0 to 2, row 0 to 5. */
  c: number;
  r: number;
  /** Any one of these must be learnt first. */
  req: string[];
  /** A crossroads: only one talent in the same group can be chosen. */
  alt?: string;
  /** The one at the bottom that changes how the hero is played. */
  key?: boolean;
}
export interface Branch {
  name: string;
  sub: string;
  col: string;
  nodes: TalentDef[];
}
const T = (
  r: number,
  c: number,
  id: string,
  name: string,
  max: number,
  per: number,
  text: string,
  req: string[] = [],
  o: Partial<TalentDef> = {},
): TalentDef => ({
  id,
  name,
  max,
  text,
  per,
  c,
  r,
  req,
  ...o,
});
/** Points that must be spent in a branch before each row opens. */
export const ROWS = [0, 2, 5, 9, 13, 17];
export const TALENTS: Record<Cls, Branch[]> = {
  knight: [
    {
      name: 'Klingen',
      sub: 'Våpenet, komboen og de tunge slagene',
      col: '#ff8a5a',
      nodes: [
        T(0, 0, 'edge', 'Skarp egg', 3, 6, '+# % skade'),
        T(0, 2, 'eye', 'Falkeblikk', 3, 4, '+# % kritisk sjanse'),
        T(1, 0, 'weight', 'Tung hånd', 3, 12, 'Tunge slag gjør # % mer skade og lades raskere', ['edge']),
        T(1, 1, 'blood', 'Blodrus', 3, 8, 'Drap gir +# % angrepsfart i fire sekunder', ['edge', 'eye']),
        T(1, 2, 'cruel', 'Nådeløs', 3, 12, '+# % kritisk skade', ['eye']),
        T(2, 0, 'charger', 'Stormhogg', 2, 40, 'Angrep rett ut av et byks gjør # % mer skade', ['weight']),
        T(2, 1, 'cleave', 'Kløyveren', 1, 0, 'Siste slag i komboen flenger fienden', ['blood']),
        T(2, 2, 'bleed', 'Åpne sår', 2, 20, 'Kritiske treff blør: # % av skaden din hvert sekund i fire sekunder', ['cruel']),
        T(3, 0, 'duel', 'Duellant', 1, 0, '25 % mer skade når bare én fiende er i nærheten', ['charger', 'cleave'], { alt: 'a' }),
        T(3, 1, 'reaper', 'Slåmaskin', 1, 0, '6 % mer skade for hver fiende tett på deg, opptil 30 %', ['charger', 'cleave', 'bleed'], {
          alt: 'a',
        }),
        T(3, 2, 'exec', 'Bøddelen', 1, 0, 'Kritiske treff tar et halvt sekund av nedkjølingene', ['bleed']),
        T(4, 0, 'quake', 'Jordskjelv', 1, 0, 'Fulladede tunge slag sender et skjelv gjennom bakken foran deg', ['duel', 'reaper']),
        T(4, 2, 'flurry', 'Etterslag', 2, 15, '# % sjanse for at et vanlig slag treffer én gang til', ['exec', 'reaper']),
        T(5, 1, 'twin', 'Skyggetvilling', 1, 0, 'En skygge gjentar alle avslutninger og tunge slag med halv kraft', ['quake', 'flurry'], {
          key: true,
        }),
      ],
    },
    {
      name: 'Vernet',
      sub: 'Bli stående, og slå tilbake',
      col: '#7ac8ff',
      nodes: [
        T(0, 0, 'tough', 'Seig', 3, 8, '+# % liv'),
        T(0, 2, 'iron', 'Jernhud', 3, 8, '+# rustning'),
        T(1, 0, 'dance', 'Dansen', 2, 5, 'Perfekt byks leger # % av livet', ['tough']),
        T(1, 1, 'riposte', 'Motstøt', 2, 50, 'Slaget etter et perfekt byks gjør # % mer skade', ['tough', 'iron']),
        T(1, 2, 'thorns', 'Pigger', 3, 60, 'Fiender som treffer deg på nært hold, får # % av skaden din tilbake', ['iron']),
        T(2, 0, 'wind', 'Andre pust', 2, 1, 'Etter fire sekunder uten treff leges # % liv i sekundet', ['dance']),
        T(2, 1, 'breaker', 'Skjoldknuser', 3, 20, 'Slagene dine får fiender # % raskere ut av balanse', ['riposte']),
        T(2, 2, 'wall', 'Murvegg', 2, 20, 'Du tar # % mindre skade mens du lader et tungt slag', ['thorns']),
        T(3, 0, 'pact', 'Blodpakt', 1, 0, 'Tunge slag som treffer, leger 3 % av livet', ['wind', 'breaker'], { alt: 'a' }),
        T(3, 1, 'bulwark', 'Bolverk', 1, 0, '+25 % rustning og +8 % liv', ['breaker', 'wall'], { alt: 'a' }),
        T(4, 0, 'stand', 'Siste skanse', 1, 0, 'Under en fjerdedel liv får du skjold. Hvert 40. sekund', ['pact', 'bulwark']),
        T(4, 2, 'revenge', 'Hevn', 1, 0, 'Blir du truffet, gjør neste slag innen tre sekunder 60 % mer skade', ['bulwark', 'pact']),
        T(
          5,
          1,
          'titan',
          'Titan',
          1,
          0,
          '+30 % liv, ingenting dytter deg, og tunge slag velter nesten alt. Du går 10 % saktere',
          ['stand', 'revenge'],
          { key: true },
        ),
      ],
    },
    {
      name: 'Stormen',
      sub: 'Evnene, lynet og månen',
      col: '#e0a0ff',
      nodes: [
        T(0, 0, 'might', 'Evnekraft', 3, 8, '+# % evneskade'),
        T(0, 2, 'quick', 'Kvikk', 3, 5, '# % kortere nedkjøling'),
        T(1, 0, 'synergy', 'Samspill', 3, 15, '+# % synergiskade', ['might']),
        T(1, 1, 'chain', 'Kjedet kraft', 3, 10, 'Vanlige slag gjør # % mer skade rett etter en evne', ['might', 'quick']),
        T(1, 2, 'zeal', 'Iver', 1, 0, 'Den store evnen lades 35 % raskere', ['quick']),
        T(2, 0, 'gale', 'Orkan', 1, 0, 'Virvelvind blir større og varer lenger', ['synergy']),
        T(2, 1, 'crater', 'Etterskjelv', 1, 0, 'Himmelfall får bakken til å riste én gang til og kaster fiendene opp', ['chain']),
        T(2, 2, 'moons', 'Fem måner', 1, 0, 'Månebue sender fem buer i stedet for tre', ['zeal', 'chain']),
        T(3, 0, 'stormcall', 'Tordenrop', 1, 0, 'Hver evne kaller ned lyn på tre fiender', ['gale', 'crater'], { alt: 'a' }),
        T(3, 1, 'frostblade', 'Rimklinge', 1, 0, 'Hver evne sprenger ut en ring av frost rundt deg', ['crater', 'moons', 'gale'], {
          alt: 'a',
        }),
        T(4, 0, 'refund', 'Overskudd', 2, 0.4, 'Hvert drap tar # sekunder av nedkjølingene', ['stormcall', 'frostblade']),
        T(4, 2, 'lucky', 'Kampflyt', 2, 12, '# % sjanse for at en evne er klar igjen med en gang', ['frostblade', 'stormcall']),
        T(5, 1, 'avatar', 'Avatar', 1, 0, 'Etter den store evnen gjør du 30 % mer skade og er raskere i ni sekunder', ['refund', 'lucky'], {
          key: true,
        }),
      ],
    },
  ],
  mage: [
    {
      name: 'Ilden',
      sub: 'Brann og store smell',
      col: '#ff8a3a',
      nodes: [
        T(0, 0, 'pyro', 'Brannkraft', 3, 8, '+# % ildskade'),
        T(0, 2, 'linger', 'Ulmende', 3, 25, 'Brann varer # % lenger'),
        T(1, 0, 'blast', 'Stort smell', 2, 15, 'Eksplosjoner blir # % større', ['pyro']),
        T(1, 1, 'weight', 'Overladet', 3, 12, 'Tunge angrep gjør # % mer skade og lades raskere', ['pyro', 'linger']),
        T(1, 2, 'searing', 'Glohete', 3, 5, '+# % kritisk sjanse mot fiender som brenner', ['linger']),
        T(2, 0, 'twinball', 'Trillingkuler', 1, 0, 'Ildkule får to mindre kuler med seg', ['blast']),
        T(2, 1, 'firewalk', 'Glødespor', 1, 0, 'Blink etterlater et spor av ild', ['weight']),
        T(2, 2, 'wildfire', 'Løpeild', 1, 0, 'Brennende fiender som dør, tenner de rundt', ['searing']),
        T(3, 0, 'sunburst', 'Solutbrudd', 1, 0, 'Ildevner gjør 25 % mer skade og lammer et øyeblikk', ['twinball', 'firewalk'], {
          alt: 'a',
        }),
        T(3, 1, 'inferno', 'Inferno', 1, 0, 'Brann gjør 60 % mer skade', ['firewalk', 'wildfire', 'twinball'], { alt: 'a' }),
        T(4, 0, 'rain', 'Meteorregn', 1, 0, 'Meteor får to små følgesvenner', ['sunburst', 'inferno']),
        T(4, 2, 'refund', 'Næring', 2, 0.4, 'Hvert drap tar # sekunder av nedkjølingene', ['inferno', 'sunburst']),
        T(5, 1, 'sunheart', 'Solhjerte', 1, 0, 'Hvert femte vanlige treff eksploderer i flammer', ['rain', 'refund'], { key: true }),
      ],
    },
    {
      name: 'Isen',
      sub: 'Frys dem, og bli trygg selv',
      col: '#8fe4ff',
      nodes: [
        T(0, 0, 'chill', 'Kulde', 3, 15, 'Fiender fryser # % raskere'),
        T(0, 2, 'ward', 'Isvern', 3, 6, '+# % liv, og litt rustning'),
        T(1, 0, 'deep', 'Dyp frost', 2, 0.5, 'Frost varer # sekunder lenger', ['chill']),
        T(1, 1, 'shatter', 'Splintre', 3, 15, '# % mer skade på frosne fiender', ['chill', 'ward']),
        T(1, 2, 'barrier', 'Isbarriere', 2, 10, 'Blink gir et skjold på # % av livet', ['ward']),
        T(2, 0, 'echo', 'Ekko', 1, 0, 'Frostnova slår én gang til', ['deep']),
        T(2, 1, 'glacier', 'Isbre', 1, 0, 'Isstorm blir større og varer lenger', ['shatter']),
        T(2, 2, 'rime', 'Rimfrost', 2, 35, 'Fiender som treffer deg på nært hold, blir # % frosset', ['barrier']),
        T(3, 0, 'permafrost', 'Permafrost', 1, 0, 'Frosne fiender som dør, etterlater et felt av is', ['echo', 'glacier'], { alt: 'a' }),
        T(3, 1, 'icicle', 'Istapper', 1, 0, 'Vanlige treff kan sende en istapp som finner veien selv', ['glacier', 'echo', 'rime'], {
          alt: 'a',
        }),
        T(4, 0, 'wind', 'Stille vann', 2, 1, 'Etter fire sekunder uten treff leges # % liv i sekundet', ['permafrost', 'icicle']),
        T(4, 2, 'refuge', 'Tilflukt', 1, 0, 'Under en fjerdedel liv fryser alt rundt deg. Hvert 40. sekund', ['icicle', 'permafrost']),
        T(5, 1, 'absolute', 'Absolutt null', 1, 0, 'Fulladede tunge angrep fryser alt rundt deg til is', ['wind', 'refuge'], { key: true }),
      ],
    },
    {
      name: 'Lynet',
      sub: 'Fart, lyn og ren kraft',
      col: '#a9a0ff',
      nodes: [
        T(0, 0, 'fingers', 'Kvikke fingre', 3, 5, '+# % angrepsfart'),
        T(0, 2, 'flow', 'Arkan flyt', 3, 5, '# % kortere nedkjøling'),
        T(1, 0, 'static', 'Statisk', 3, 8, '# % sjanse for at vanlige treff sender ut kjedelyn', ['fingers']),
        T(1, 1, 'synergy', 'Samspill', 3, 15, '+# % synergiskade', ['fingers', 'flow']),
        T(1, 2, 'chain', 'Kjedet kraft', 3, 10, 'Vanlige angrep gjør # % mer skade rett etter en evne', ['flow']),
        T(2, 0, 'fork', 'Forgrenet', 2, 2, 'Lynkjede hopper til # fiender til', ['static']),
        T(2, 1, 'pierce', 'Gjennomslag', 1, 0, 'Kulene fra staven går gjennom den første fienden', ['synergy']),
        T(2, 2, 'zeal', 'Iver', 1, 0, 'Den store evnen lades 35 % raskere', ['chain']),
        T(3, 0, 'spark', 'Blinkstorm', 1, 0, 'Blink etterlater et lynnedslag', ['fork']),
        T(3, 1, 'stormcall', 'Tordenrop', 1, 0, 'Hver evne kaller ned lyn på tre fiender', ['fork', 'pierce', 'zeal'], { alt: 'a' }),
        T(3, 2, 'duel', 'Fokus', 1, 0, '25 % mer skade når bare én fiende er i nærheten', ['zeal', 'pierce'], { alt: 'a' }),
        T(4, 0, 'flurry', 'Dobbeltslag', 2, 15, '# % sjanse for at et vanlig angrep treffer én gang til', ['spark', 'stormcall']),
        T(4, 2, 'lucky', 'Tankeflukt', 2, 12, '# % sjanse for at en evne er klar igjen med en gang', ['duel', 'stormcall']),
        T(5, 1, 'avatar', 'Arkon', 1, 0, 'Etter den store evnen gjør du 30 % mer skade og er raskere i ni sekunder', ['flurry', 'lucky'], {
          key: true,
        }),
      ],
    },
  ],
};
type Ranks = Record<string, number>;
export const branchSpent = (b: Branch, t: Ranks) => b.nodes.reduce((a, n) => a + (t[n.id] ?? 0), 0);
export const spent = (c: Cls, t: Ranks) => TALENTS[c].reduce((a, b) => a + branchSpent(b, t), 0);
/** Why a talent cannot be learnt yet, or nothing when it can. */
export function talentLock(b: Branch, n: TalentDef, t: Ranks): string {
  const o = n.alt && b.nodes.find((q) => q !== n && q.alt === n.alt && t[q.id]);
  if (o) return `Du har valgt ${o.name}. Ta det tilbake for å velge dette i stedet.`;
  const left = ROWS[n.r] - b.nodes.reduce((a, q) => a + (q.r < n.r ? (t[q.id] ?? 0) : 0), 0);
  if (left > 0) return `Bruk ${left} poeng til høyere opp i ${b.name} først.`;
  if (n.req.length && !n.req.some((q) => t[q])) return `Krever ${n.req.map((q) => b.nodes.find((o) => o.id === q)!.name).join(' eller ')}.`;
  return '';
}
/** Everything learnt still has its road and its row. */
const sound = (b: Branch, t: Ranks) =>
  b.nodes.every((n) => {
    if (!t[n.id]) return true;
    const above = b.nodes.reduce((a, q) => a + (q.r < n.r ? (t[q.id] ?? 0) : 0), 0);
    return (
      t[n.id] <= n.max &&
      above >= ROWS[n.r] &&
      (!n.req.length || n.req.some((q) => t[q])) &&
      !(n.alt && b.nodes.some((q) => q !== n && q.alt === n.alt && t[q.id]))
    );
  });
/** Can one point be taken back without the rest of the branch falling down? */
export const canRefund = (b: Branch, n: TalentDef, t: Ranks) => !!t[n.id] && sound(b, { ...t, [n.id]: t[n.id] - 1 });
/** Old saves were built on another tree. Branches that no longer hold up give their points back. */
export function mendTalents(c: Cls, t: Ranks): Ranks {
  const out: Ranks = {};
  for (const b of TALENTS[c]) if (sound(b, t)) for (const n of b.nodes) if (t[n.id]) out[n.id] = t[n.id];
  return out;
}
export const talentText = (n: TalentDef, rank: number) =>
  n.text.replace('#', `${Math.round(n.per * Math.max(1, rank) * 10) / 10}`.replace('.', ','));
export const TIERS = ['Normal', 'Mareritt', 'Pinsel', 'Avgrunn', 'Avgrunn II', 'Avgrunn III'];
