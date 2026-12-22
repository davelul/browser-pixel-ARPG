/**
 * What monsters leave behind when it is not gear: things with no use but their price.
 * Every land has three of them: one from ordinary monsters, a rarer one from champions and
 * chests, and a trophy that only its boss carries.
 */
export type Land = 'sol' | 'sopp' | 'grav' | 'gloed' | 'avgrunn' | 'frost' | 'hav' | 'sand' | 'storm' | 'krone';
export type Shape = 'orb' | 'shard' | 'sack' | 'plate' | 'claw';
export interface Good {
  name: string;
  text: string;
  value: number;
  rar: number;
  land: Land;
  col: string;
  shape: Shape;
}
const LVL: Record<Land, number> = { sol: 1, sopp: 4, grav: 7, gloed: 10, avgrunn: 13, frost: 16, hav: 19, sand: 22, storm: 25, krone: 28 };
/** Id, name, text, colour and shape, from the common one to the trophy. */
type Row = [string, string, string, string, Shape];
const LANDS: Record<Land, [Row, Row, Row]> = {
  sol: [
    ['slimperle', 'Slimperle', 'Ruller alltid mot nærmeste bekk.', '#7be83a', 'orb'],
    ['kongevoks', 'Kongevoks', 'Slimhoffet lager lys av den. De spiser lysene.', '#ffc23a', 'plate'],
    ['kronetagg', 'Kronetagg', 'Brukket av kronen til en som ikke ville gi seg.', '#ffe07a', 'shard'],
  ],
  sopp: [
    ['sporestov', 'Pose med sporestøv', 'Ikke nys.', '#c98bff', 'sack'],
    ['lyshatt', 'Lysende sopphatt', 'Leselampe for den som ikke er redd for prikker.', '#5fffd8', 'orb'],
    ['moderrot', 'Moderrot', 'Den vokser fortsatt, bare saktere.', '#ff8ad8', 'claw'],
  ],
  grav: [
    ['fingerbein', 'Fingerbein', 'Peker mot nord. Eller mot deg.', '#e8dcc0', 'claw'],
    ['gravmynt', 'Gravmynt', 'Lagt over øynene, tatt igjen med lange fingre.', '#8fb4d8', 'plate'],
    ['klokkekolv', 'Klokkekolv', 'Dirrer hver hele time.', '#b8c8ff', 'shard'],
  ],
  gloed: [
    ['slagg', 'Glødende slagg', 'Holder kaffen varm i et år.', '#ff7a2a', 'shard'],
    ['ildrubin', 'Ildrubin', 'Vokser bare der noen har brent seg.', '#ff3a3a', 'orb'],
    ['smedhjerte', 'Smedens slaggmerke', 'Stemplet hans. Han signerte alt, også fiender.', '#ffb03a', 'plate'],
  ],
  avgrunn: [
    ['skyggetrad', 'Skyggetråd', 'Kaster ingen skygge. Den er skyggen.', '#8a5ae8', 'sack'],
    ['stirrestein', 'Stirrestein', 'Blunker når du ser bort.', '#e84aff', 'orb'],
    ['pupill', 'Pupillen', 'Alt den har sett, ligger inni den ennå.', '#ff2a7a', 'orb'],
  ],
  frost: [
    ['rimkrystall', 'Rimkrystall', 'Smelter ikke, uansett hvor lenge du puster på den.', '#a8ecff', 'shard'],
    ['mammutspenne', 'Spenne fra langhuset', 'Drageslyng i sølv. Eieren sitter fortsatt ved bordet.', '#dfe8f0', 'plate'],
    ['jotuntann', 'Jotuntann', 'Stor som en melkespann og like kald.', '#e8f6ff', 'claw'],
  ],
  hav: [
    ['korallkvist', 'Korallkvist', 'Lukter av hav og gamle løfter.', '#ff8a7a', 'claw'],
    ['tempelperle', 'Tempelperle', 'Prestene telte dem hver kveld. Én manglet alltid.', '#f4ece4', 'orb'],
    ['krakenblekk', 'Krakens blekkpose', 'Nok til å skrive hele sagaen om hvordan du fikk den.', '#2ad0c0', 'sack'],
  ],
  sand: [
    ['solglass', 'Solglass', 'Sand som så for lenge på solen.', '#ffd86a', 'shard'],
    ['skarabe', 'Turkis skarabé', 'Den flyttet seg. Nei. Jo.', '#2ad8c8', 'plate'],
    ['ormeskjell', 'Skjell fra Sandormen', 'Kan brukes som skjold, bord eller båt.', '#e8b04a', 'plate'],
  ],
  storm: [
    ['tordenfjar', 'Tordenfjær', 'Reiser hår på armen i tre meters omkrets.', '#8ac8ff', 'claw'],
    ['lynglass', 'Lynglass', 'Et lyn som stivnet midt i en setning.', '#5a9aff', 'shard'],
    ['dragehorn', 'Stormdragens horn', 'Blås i det, og naboen tar inn klesvasken.', '#d88a4a', 'claw'],
  ],
  krone: [
    ['tronsplint', 'Splint av tronen', 'Svart marmor. Ingen har sittet godt på den.', '#6a5a7a', 'shard'],
    ['kongssegl', 'Kongens segl', 'Åpner dører som ikke finnes lenger.', '#d82a3a', 'plate'],
    ['tomkrone', 'Den tomme kronen', 'Den passer alle. Det er det som er galt med den.', '#ffd040', 'orb'],
  ],
};
export const GOODS: Record<string, Good> = {};
/** Ids per land, from common to trophy. */
export const HAUL = {} as Record<Land, [string, string, string]>;
for (const land of Object.keys(LANDS) as Land[]) {
  const rows = LANDS[land],
    l = LVL[land];
  HAUL[land] = [rows[0][0], rows[1][0], rows[2][0]];
  rows.forEach(([id, name, text, col, shape], i) => {
    const value = (6 + l * 1.5) * [1, 5, 30][i];
    GOODS[id] = { name, text, col, shape, land, rar: [0, 2, 3][i], value: value < 60 ? Math.round(value) : Math.round(value / 5) * 5 };
  });
}
