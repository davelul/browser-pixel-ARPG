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
    ['slimperle', 'Slime Pearl', 'Always rolls toward the nearest stream.', '#7be83a', 'orb'],
    ['kongevoks', 'Royal Wax', 'The slime court makes candles of it. They eat the candles.', '#ffc23a', 'plate'],
    ['kronetagg', 'Crown Spike', 'Broken off the crown of someone who would not give up.', '#ffe07a', 'shard'],
  ],
  sopp: [
    ['sporestov', 'Bag of Spore Dust', 'Do not sneeze.', '#c98bff', 'sack'],
    ['lyshatt', 'Glowing Mushroom Cap', 'A reading lamp for anyone not afraid of spots.', '#5fffd8', 'orb'],
    ['moderrot', 'Mother Root', 'Still growing, only slower.', '#ff8ad8', 'claw'],
  ],
  grav: [
    ['fingerbein', 'Finger Bone', 'Points north. Or at you.', '#e8dcc0', 'claw'],
    ['gravmynt', 'Grave Coin', 'Laid over the eyes, taken back by long fingers.', '#8fb4d8', 'plate'],
    ['klokkekolv', 'Bell Clapper', 'Trembles every hour, on the hour.', '#b8c8ff', 'shard'],
  ],
  gloed: [
    ['slagg', 'Glowing Slag', 'Keeps your coffee warm for a year.', '#ff7a2a', 'shard'],
    ['ildrubin', 'Fire Ruby', 'Grows only where somebody got burned.', '#ff3a3a', 'orb'],
    ['smedhjerte', "The Smith's Maker's Mark", 'His stamp. He signed everything, enemies too.', '#ffb03a', 'plate'],
  ],
  avgrunn: [
    ['skyggetrad', 'Shadow Thread', 'Casts no shadow. It is the shadow.', '#8a5ae8', 'sack'],
    ['stirrestein', 'Staring Stone', 'Blinks when you look away.', '#e84aff', 'orb'],
    ['pupill', 'The Pupil', 'Everything it has seen is still in there.', '#ff2a7a', 'orb'],
  ],
  frost: [
    ['rimkrystall', 'Rime Crystal', 'Does not melt, however long you breathe on it.', '#a8ecff', 'shard'],
    ['mammutspenne', 'Longhouse Buckle', 'Dragon knots in silver. The owner is still sitting at the table.', '#dfe8f0', 'plate'],
    ['jotuntann', 'Jotun Tooth', 'As big as a milk churn and just as cold.', '#e8f6ff', 'claw'],
  ],
  hav: [
    ['korallkvist', 'Coral Twig', 'Smells of sea and old promises.', '#ff8a7a', 'claw'],
    ['tempelperle', 'Temple Pearl', 'The priests counted them every night. One was always missing.', '#f4ece4', 'orb'],
    ['krakenblekk', "The Kraken's Ink Sac", 'Enough to write the whole saga of how you got it.', '#2ad0c0', 'sack'],
  ],
  sand: [
    ['solglass', 'Sun Glass', 'Sand that looked at the sun for too long.', '#ffd86a', 'shard'],
    ['skarabe', 'Turquoise Scarab', 'It moved. No. Yes.', '#2ad8c8', 'plate'],
    ['ormeskjell', 'Sandworm Scale', 'Can be used as a shield, a table or a boat.', '#e8b04a', 'plate'],
  ],
  storm: [
    ['tordenfjar', 'Thunder Feather', 'Raises the hair on your arms from three meters away.', '#8ac8ff', 'claw'],
    ['lynglass', 'Lightning Glass', 'A bolt of lightning that froze in the middle of a sentence.', '#5a9aff', 'shard'],
    ['dragehorn', 'Storm Dragon Horn', 'Blow it, and the neighbors take in their laundry.', '#d88a4a', 'claw'],
  ],
  krone: [
    ['tronsplint', 'Splinter of the Throne', 'Black marble. Nobody ever sat well on it.', '#6a5a7a', 'shard'],
    ['kongssegl', "The King's Seal", 'Opens doors that are no longer there.', '#d82a3a', 'plate'],
    ['tomkrone', 'The Empty Crown', 'It fits everyone. That is what is wrong with it.', '#ffd040', 'orb'],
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
    const value = (5 + l) * [1, 5, 30][i];
    GOODS[id] = { name, text, col, shape, land, rar: [0, 2, 3][i], value: value < 60 ? Math.round(value) : Math.round(value / 5) * 5 };
  });
}
