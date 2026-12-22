import type { Cls, Look, WeaponKind } from '../entities/gear';
import type { Land } from './goods';

/**
 * Everything that can be found, by name. Gear comes in seven families per class, from what you
 * can dig out of a shed to things that should not exist. The family decides the silhouette, the
 * rarity decides how much it glows and how many powers it has.
 */
export const SLOTS = ['sword', 'helm', 'shoulder', 'chest', 'gloves', 'legs', 'boots', 'cape', 'amulet', 'ring'] as const;
export type Slot = (typeof SLOTS)[number];
export const SLOT_NAME: Record<Slot, string> = {
  sword: 'Våpen',
  helm: 'Hode',
  shoulder: 'Skuldre',
  chest: 'Kropp',
  gloves: 'Hender',
  legs: 'Bein',
  boots: 'Føtter',
  cape: 'Kappe',
  amulet: 'Amulett',
  ring: 'Ring',
};
/** Slots anyone can wear. The rest is cut for one class. */
export const SHARED: Slot[] = ['cape', 'amulet', 'ring'];

export interface Family {
  name: string;
  lvl: number;
  lore: string;
  metal: string;
  trim: string;
  cloth: string[];
}
export const FAMILY: Record<Cls, Family[]> = {
  knight: [
    {
      name: 'Skrot',
      lvl: 1,
      lore: 'Funnet i et uthus. Bedre enn ingenting, men bare så vidt.',
      metal: '#8a6a50',
      trim: '#a88a5c',
      cloth: ['#a08a62', '#8c7a5a', '#97805e'],
    },
    {
      name: 'Lær',
      lvl: 2,
      lore: 'Garvet i eikebark og sydd med senetråd.',
      metal: '#6e4526',
      trim: '#b98a4a',
      cloth: ['#4f6a3a', '#7a3a2a', '#3a5a6a'],
    },
    {
      name: 'Jern',
      lvl: 5,
      lore: 'Smidd i Lyktheim. Bulkene er fra forrige eier.',
      metal: '#8b949f',
      trim: '#b0803e',
      cloth: ['#a02030', '#1f4f9a', '#2a7a4a'],
    },
    {
      name: 'Stål',
      lvl: 9,
      lore: 'Båret av byvakten den gangen byen hadde en.',
      metal: '#c4cfdc',
      trim: '#e0b048',
      cloth: ['#b01c30', '#1c52b0', '#7a2a9a'],
    },
    {
      name: 'Ulvegarde',
      lvl: 14,
      lore: 'Ulvegarden sov ute og spiste først når flokken var mett.',
      metal: '#56606f',
      trim: '#b8c4d0',
      cloth: ['#33475e', '#4a3a55', '#5a2a30'],
    },
    {
      name: 'Dragebein',
      lvl: 20,
      lore: 'Skjellene er fortsatt varme.',
      metal: '#7a2420',
      trim: '#d8b07a',
      cloth: ['#3a1216', '#2a1a24', '#4a1a10'],
    },
    {
      name: 'Solgarde',
      lvl: 26,
      lore: 'Laget for å bli sett på lang avstand, av alle, hele natten.',
      metal: '#f2cf6a',
      trim: '#fff4d0',
      cloth: ['#f4ecdc', '#e8e0f0', '#d8ecf4'],
    },
  ],
  mage: [
    {
      name: 'Nattøy',
      lvl: 1,
      lore: 'Magikeren rakk ikke å kle på seg.',
      metal: '#8a7a6a',
      trim: '#c8b890',
      cloth: ['#9fb4d4', '#c4a4b8', '#a8c4a8'],
    },
    {
      name: 'Læregutt',
      lvl: 2,
      lore: 'Lukter fortsatt av brent tryllebok.',
      metal: '#8a7a60',
      trim: '#c0a468',
      cloth: ['#8a5a34', '#6a5a7a', '#5a6a4a'],
    },
    {
      name: 'Vandrer',
      lvl: 5,
      lore: 'Tykk ull, dype lommer og ingen spørsmål.',
      metal: '#7a848c',
      trim: '#c89a4a',
      cloth: ['#2f6a4a', '#2a5a7a', '#6a3a4a'],
    },
    {
      name: 'Runevever',
      lvl: 9,
      lore: 'Runene er vevd inn, ikke brodert. Det er en viktig forskjell.',
      metal: '#c0c8dc',
      trim: '#e8bc50',
      cloth: ['#3a3fb0', '#6a2aa0', '#1a6a8a'],
    },
    {
      name: 'Rimfrost',
      lvl: 14,
      lore: 'Det snør litt inni den.',
      metal: '#cfe6f4',
      trim: '#8fd0f0',
      cloth: ['#7fa8cc', '#a4b8dc', '#6a94b8'],
    },
    {
      name: 'Askebrann',
      lvl: 20,
      lore: 'Brenner sakte, og har gjort det i to hundre år.',
      metal: '#4a3034',
      trim: '#e88a3a',
      cloth: ['#8a1c1c', '#6a1a2a', '#3a1c22'],
    },
    {
      name: 'Stjernefall',
      lvl: 26,
      lore: 'Stoffet er klippet rett ut av nattehimmelen.',
      metal: '#d8c8ff',
      trim: '#f4e4a0',
      cloth: ['#1c1440', '#141c48', '#2a1040'],
    },
  ],
  rogue: [
    {
      name: 'Tyvegods',
      lvl: 1,
      lore: 'Tatt fra en tørkesnor. Eieren leter fortsatt.',
      metal: '#7a6a58',
      trim: '#a89070',
      cloth: ['#7a6a5a', '#6a7068', '#80685c'],
    },
    {
      name: 'Gatelær',
      lvl: 2,
      lore: 'Mykt nok til å snike i, stivt nok til å stoppe en tann.',
      metal: '#5a4030',
      trim: '#a08050',
      cloth: ['#4a3a34', '#3a4438', '#54343a'],
    },
    {
      name: 'Natteløper',
      lvl: 5,
      lore: 'Sydd uten en eneste spenne som kan klirre.',
      metal: '#59616e',
      trim: '#8f9aa8',
      cloth: ['#2c3648', '#3a2c44', '#28403c'],
    },
    {
      name: 'Skyggelauget',
      lvl: 9,
      lore: 'Lauget finnes ikke. Spør hvem som helst, de har fått betalt.',
      metal: '#5c5468',
      trim: '#c8a050',
      cloth: ['#3a1e30', '#24203c', '#1e3034'],
    },
    {
      name: 'Ravnekledd',
      lvl: 14,
      lore: 'Hver fjær er en hemmelighet noen betalte for.',
      metal: '#4a5672',
      trim: '#93a6cc',
      cloth: ['#1a2032', '#241c30', '#182a30'],
    },
    {
      name: 'Huggorm',
      lvl: 20,
      lore: 'Skiftet ham tre ganger. Alltid i måneskinn.',
      metal: '#3a6a44',
      trim: '#c8d06a',
      cloth: ['#16301e', '#26301a', '#123034'],
    },
    {
      name: 'Måneformørkelse',
      lvl: 26,
      lore: 'Den natten månen ble borte, var det noen som tok den.',
      metal: '#c4c8ea',
      trim: '#8f7aff',
      cloth: ['#14102a', '#1c1030', '#0e1430'],
    },
  ],
  archer: [
    {
      name: 'Fugleskremsel',
      lvl: 1,
      lore: 'Lånt av en som ikke trengte det. Fuglene er tilbake i åkeren.',
      metal: '#a08a5a',
      trim: '#c8a850',
      cloth: ['#8a6a44', '#6a7a4a', '#94553e'],
    },
    {
      name: 'Jeger',
      lvl: 2,
      lore: 'Lukter bål, granbar og litt for lite søvn.',
      metal: '#6a4a2e',
      trim: '#b08a50',
      cloth: ['#4c6a34', '#6a5a34', '#5c4a3a'],
    },
    {
      name: 'Skogvokter',
      lvl: 5,
      lore: 'Vokterne sverger til skogen, og skogen husker det.',
      metal: '#7a8a62',
      trim: '#b8904a',
      cloth: ['#2c5a34', '#3a5a2a', '#2a5248'],
    },
    {
      name: 'Falkejeger',
      lvl: 9,
      lore: 'Falken eier halvparten. Den får velge halvpart.',
      metal: '#b4a488',
      trim: '#d8a850',
      cloth: ['#7a3a24', '#2a4a6a', '#5a3a5c'],
    },
    {
      name: 'Hjortekongen',
      lvl: 14,
      lore: 'Geviret ble gitt, ikke tatt.',
      metal: '#a89470',
      trim: '#e4d8b4',
      cloth: ['#5a4028', '#3a4a30', '#4a3a3a'],
    },
    {
      name: 'Flammefugl',
      lvl: 20,
      lore: 'Fjærene slukner aldri helt. Ikke sov med dem på.',
      metal: '#8a3a20',
      trim: '#ffb040',
      cloth: ['#7a1e18', '#5a1a20', '#8a3a14'],
    },
    {
      name: 'Nordlys',
      lvl: 26,
      lore: 'Vevd på fjellet en natt himmelen kom for nær.',
      metal: '#bfe8e0',
      trim: '#5affc0',
      cloth: ['#123a44', '#1a2a50', '#20305a'],
    },
  ],
};

/** Names per family, worst to best. */
type Names = readonly [string, string, string, string, string, string, string];
export const WEAPON: Record<WeaponKind, { cls: Cls; kind: string; names: Names }> = {
  sword: {
    cls: 'knight',
    kind: 'sverd',
    names: ['Rusten brødkniv', 'Kortsverd', 'Langsverd', 'Riddersverd', 'Ulvetann', 'Drageklinge', 'Solklinge'],
  },
  axe: { cls: 'knight', kind: 'øks', names: ['Vedøks', 'Håndøks', 'Skjeggøks', 'Stridsøks', 'Vargkløver', 'Dragekløver', 'Solbue'] },
  hammer: {
    cls: 'knight',
    kind: 'hammer',
    names: ['Klubbe med spiker', 'Steinhammer', 'Piggklubbe', 'Stridshammer', 'Runestein på skaft', 'Drageknyttneve', 'Solhammer'],
  },
  staff: {
    cls: 'mage',
    kind: 'stav',
    names: ['Kosteskaft', 'Vandrestav', 'Krystallstav', 'Ringstav', 'Istappstav', 'Glostav', 'Stjernestav'],
  },
  scythe: { cls: 'mage', kind: 'ljå', names: ['Rusten ljå', 'Slåttekarens ljå', 'Beinljå', 'Runeljå', 'Rimljå', 'Askeljå', 'Månesigd'] },
  dagger: {
    cls: 'rogue',
    kind: 'dolker',
    names: ['Smørkniver', 'Lommekniver', 'Dolker', 'Laugsdolker', 'Ravnenebb', 'Huggtenner', 'Månesplinter'],
  },
  claw: { cls: 'rogue', kind: 'klør', names: ['Hagegafler', 'Jernkroker', 'Nattklør', 'Stålklør', 'Kråkefingre', 'Giftklør', 'Måneklør'] },
  bow: { cls: 'archer', kind: 'bue', names: ['Bøyd kvist', 'Jaktbue', 'Barlindbue', 'Falkebue', 'Gevirbue', 'Flammebue', 'Nordlysbue'] },
  crossbow: {
    cls: 'archer',
    kind: 'armbrøst',
    names: ['Sprettert', 'Lett armbrøst', 'Jernarmbrøst', 'Falkearmbrøst', 'Gevirarmbrøst', 'Flammearmbrøst', 'Nordlysarmbrøst'],
  },
};
export const ARMOR: Record<Exclude<Slot, 'sword' | 'cape' | 'amulet' | 'ring'>, Record<Cls, Names>> = {
  helm: {
    knight: ['Bulkete kjele', 'Lærhette', 'Nesehjelm', 'Visirhjelm', 'Ulvehode', 'Dragehjelm', 'Solkrone'],
    mage: ['Nattlue med dusk', 'Hette', 'Bredbremmet hatt', 'Spisshatt', 'Iskrone', 'Glohorn', 'Stjernehatt'],
    rogue: ['Sokk med hull', 'Lærhette', 'Mørk hette', 'Laugsmaske', 'Ravnehette', 'Ormehette', 'Måneskygge'],
    archer: ['Stråhatt', 'Jegerlue', 'Grønn hette', 'Fjærhatt', 'Hjortegevir', 'Flammekam', 'Nordlyskrone'],
  },
  shoulder: {
    knight: ['Grytelokk', 'Lærskuldre', 'Jernskåler', 'Stålskuldre', 'Ulveskuldre', 'Drageskuldre', 'Solvinger'],
    mage: ['Strikket skjerf', 'Sjal', 'Reiseveske', 'Runeskuldre', 'Istapper', 'Askehorn', 'Svevende stjerner'],
    rogue: ['Stjålet håndkle', 'Lærklaff', 'Kort slengkappe', 'Laugsskuldre', 'Ravnevinger', 'Ormeskuldre', 'Månesigder'],
    archer: ['Halmdotter', 'Skulderlær', 'Barkskuldre', 'Falkeskuldre', 'Gevirskuldre', 'Flammevinger', 'Nordlysslør'],
  },
  chest: {
    knight: ['Potetsekk', 'Lærvams', 'Ringbrynje', 'Brystplate', 'Ulvebrynje', 'Skjellbrynje', 'Solharnisk'],
    mage: ['Nattskjorte', 'Læreguttens kittel', 'Reisekappe', 'Runekappe', 'Rimkappe', 'Glokappe', 'Stjernekappe'],
    rogue: ['Strikket undertrøye', 'Lærvest', 'Nattvams', 'Laugsjakke', 'Fjærvams', 'Ormeskinnsvams', 'Måneharnisk'],
    archer: ['Halmstappet skjorte', 'Jegervest', 'Skogvams', 'Falkejakke', 'Hjorteskinnskofte', 'Flammevams', 'Nordlyskofte'],
  },
  gloves: {
    knight: ['Filler til hendene', 'Lærhansker', 'Jernarmbånd', 'Stålhansker', 'Ulveklør', 'Drageklør', 'Solhansker'],
    mage: ['Ullvotter', 'Fingerløse hansker', 'Reisehansker', 'Runehansker', 'Frosthansker', 'Glohansker', 'Stjernehansker'],
    rogue: ['Hullete votter', 'Tyvehansker', 'Nattehansker', 'Laugshansker', 'Ravneklør', 'Gifthansker', 'Månehansker'],
    archer: ['Hagehansker', 'Skytehansker', 'Barkarmbånd', 'Falkenerhansker', 'Hjorteskinnshansker', 'Flammehansker', 'Nordlyshansker'],
  },
  legs: {
    knight: ['Lappete bukser', 'Lærbukser', 'Ringbrynjebukser', 'Stålbeinskinner', 'Ulvekilt', 'Skjellbukser', 'Solbeinskinner'],
    mage: ['Pysjamasbukser', 'Linbukser', 'Ullbukser', 'Runebukser', 'Vinterbukser', 'Askebukser', 'Nattbukser'],
    rogue: ['Avklipte bukser', 'Skinnbukser', 'Mørke bukser', 'Laugsbukser', 'Fjærbukser', 'Ormeskinnsbukser', 'Månebukser'],
    archer: ['Stoppede bukser', 'Jegerbukser', 'Skogbukser', 'Falkebukser', 'Hjorteskinnsbukser', 'Flammebukser', 'Nordlysbukser'],
  },
  boots: {
    knight: ['Tresko', 'Lærstøvler', 'Jernsko', 'Stålstøvler', 'Pelsstøvler', 'Drageføtter', 'Solstøvler'],
    mage: ['Kanintøfler', 'Sandaler', 'Vandrestøvler', 'Snabelsko', 'Snøstøvler', 'Glosko', 'Stjernesko'],
    rogue: ['Filttøfler', 'Lærsko', 'Listesko', 'Laugsstøvler', 'Ravneføtter', 'Ormestøvler', 'Månestøvler'],
    archer: ['Gjørmestøvler', 'Jegerstøvler', 'Mosestøvler', 'Falkestøvler', 'Hjorteklover', 'Flammestøvler', 'Nordlysstøvler'],
  },
};
export const COMMON: Record<'cape' | 'amulet' | 'ring', Names> = {
  cape: ['Gammelt teppe', 'Ullkappe', 'Reisekappe med hette', 'Ridderkappe', 'Vinterpels', 'Askekappe', 'Morgenrøde'],
  amulet: ['Snor med knapp', 'Trefigur', 'Kobberanheng', 'Sølvanheng', 'Ulvetannkjede', 'Drageøye', 'Solskive'],
  ring: ['Gardinring', 'Beinring', 'Kobberring', 'Signetring', 'Isring', 'Glødering', 'Stjernering'],
};
export const LORE: Partial<Record<string, string>> = {
  Potetsekk: 'Tre hull og en drøm.',
  'Bulkete kjele': 'Det var grøt i den i morges.',
  Grytelokk: 'Kjelen savner det.',
  Kanintøfler: 'Ørene er til for å høre fare. Sier kremmeren.',
  'Rusten brødkniv': 'Skorpen er verre enn slim.',
  'Klubbe med spiker': 'Spikeren var et uhell. Det beste uhellet noensinne.',
  Kosteskaft: 'Kosten er fortsatt på.',
  'Snor med knapp': 'Knappen bringer flaks. Snoren holder på knappen.',
  Gardinring: 'Noen mangler en gardin.',
  'Sokk med hull': 'To hull. Ett til hvert øye. Resten er tilfeldig.',
  Smørkniver: 'Livsfarlige for den som er laget av smør.',
  Hagegafler: 'Ugress og uvenner tas med roten.',
  'Stjålet håndkle': 'Det står «Lyktheim badehus» på det.',
  Stråhatt: 'Fuglene er ikke redde for den lenger.',
  'Bøyd kvist': 'Den ville helst vært et tre.',
  Sprettert: 'Forbudt i kirken siden forrige søndag.',
  'Halmstappet skjorte': 'Klør. Hele tiden. Overalt.',
  Pysjamasbukser: 'For den som vil sovne på jobb.',
};

/** First half of a name that belongs to one single item in the world. */
export const FIRST =
  'Ulve Natt Storm Frost Blod Ravne Jern Skygge Torden Måne Aske Troll Gull Sorg Glød Is Varg Tåke Bjørne Sol Lyn Grav Rust Tusmørke'.split(
    ' ',
  );
export const LAST: Record<Exclude<Slot, 'sword'> | WeaponKind, string[]> = {
  sword: ['bitt', 'tann', 'egg', 'kyss', 'sang', 'splint'],
  axe: ['kløver', 'hugg', 'kjeft', 'biter'],
  hammer: ['knuser', 'slag', 'dunder', 'neve'],
  staff: ['hvisker', 'røst', 'gren', 'finger'],
  scythe: ['høst', 'sigd', 'bue', 'krok'],
  dagger: ['stikk', 'hvisken', 'søstre', 'sting'],
  claw: ['riv', 'rift', 'flenge', 'fangst'],
  bow: ['streng', 'bue', 'flukt', 'sus'],
  crossbow: ['bolt', 'smell', 'hane', 'nagle'],
  helm: ['grin', 'panne', 'blikk', 'krone'],
  shoulder: ['vakt', 'bør', 'kam', 'vern'],
  chest: ['hjerte', 'favn', 'bryst', 'hud'],
  gloves: ['grep', 'never', 'klo', 'håndtrykk'],
  legs: ['gang', 'steg', 'knær', 'marsj'],
  boots: ['spor', 'tråkk', 'hæl', 'sprang'],
  cape: ['slør', 'vinge', 'skygge', 'pust'],
  amulet: ['øye', 'tåre', 'minne', 'gåte'],
  ring: ['løfte', 'ed', 'knute', 'pakt'],
};
export const PLACE = [
  'fra Tåkefjell',
  'fra Dypskogen',
  'fra Gravdal',
  'fra det gamle Lyktheim',
  'fra Nordlyset',
  'fra bunnen av Avgrunnen',
  'fra den siste vinteren',
  'fra kongens kjeller',
];

// ------------------------------------------------------------------ legendary
export type Unique =
  | 'fire'
  | 'storm'
  | 'moon'
  | 'tongue'
  | 'winter'
  | 'volcano'
  | 'eye'
  | 'crown'
  | 'spore'
  | 'grip'
  | 'ember'
  | 'wind'
  | 'phoenix'
  | 'hang'
  | 'berserk'
  | 'bond'
  | 'raven'
  | 'thorn'
  | 'troll'
  | 'briefs'
  | 'andvare'
  | 'rime'
  | 'kraken'
  | 'sunseal'
  | 'drake'
  | 'hollow'
  | 'fourth'
  | 'twins'
  | 'venom'
  | 'rain'
  | 'hawk';
export interface UDef {
  slot: Slot;
  cls?: Cls;
  name: string;
  /** What it is called for heroes who carry it in another form. */
  as?: Partial<Record<Cls, string>>;
  text: string;
  lore: string;
  look: Partial<Look>;
  boss?: Land;
}
/** Legendary gear: a rule change and its own silhouette, never only bigger numbers. */
export const UNIQUE: Record<Unique, UDef> = {
  fire: {
    slot: 'sword',
    name: 'Morgenbrann',
    as: { mage: 'Brannhjertet', rogue: 'Brannsøstrene', archer: 'Brannbuen' },
    text: 'Fiender du dreper eksploderer i flammer.',
    lore: 'Smeden som laget det, rakk aldri å slippe taket.',
    look: { metal: '#4a1a12', trim: '#e08a2a', glow: '#ff7a1a' },
  },
  storm: {
    slot: 'sword',
    cls: 'knight',
    name: 'Tordentann',
    text: 'Hvert treff har 25 % sjanse for kjedelyn.',
    lore: 'Hold det aldri over hodet i regnvær.',
    look: { metal: '#aab6e8', trim: '#5a68b8', glow: '#7a8cff' },
  },
  moon: {
    slot: 'sword',
    cls: 'knight',
    name: 'Månefall',
    text: 'Siste slag i komboen kaster en månebue.',
    lore: 'Det mangler en flis av månen. Her er den.',
    look: { metal: '#dff2ff', trim: '#7ab8c8', glow: '#5ff0ff' },
  },
  tongue: {
    slot: 'sword',
    cls: 'mage',
    name: 'Stormtunge',
    text: 'Grunnangrepene hopper videre til to fiender til.',
    lore: 'Den snakker mest når det tordner.',
    look: { metal: '#3a3f5a', trim: '#8a94c8', glow: '#8a9cff' },
  },
  winter: {
    slot: 'sword',
    cls: 'mage',
    name: 'Vinterøye',
    text: 'Treff på frosne fiender sprer isskår i alle retninger.',
    lore: 'Ser alt som fryser.',
    look: { metal: '#bfe0f0', trim: '#7ac0e0', glow: '#a8ecff' },
  },
  volcano: {
    slot: 'sword',
    name: 'Vulkanhjerte',
    as: { mage: 'Vulkanstav', rogue: 'Vulkantennene', archer: 'Vulkanbuen' },
    text: 'Hvert åttende treff får bakken til å bryte ut i lava.',
    lore: 'Det banker. Tell slagene.',
    look: { metal: '#3a2622', trim: '#6a3a22', glow: '#ff5a1a' },
  },
  eye: {
    slot: 'sword',
    name: 'Blikket',
    as: { mage: 'Det tredje øyet', rogue: 'Søsterøynene', archer: 'Øyet som sikter' },
    text: 'Våpenet ser selv. Hvert tredje sekund skyter det en stråle.',
    lore: 'Ikke se tilbake.',
    look: { metal: '#2a1e40', trim: '#8a3ac8', glow: '#ff2a6a' },
    boss: 'avgrunn',
  },
  crown: {
    slot: 'helm',
    name: 'Slimkongens krone',
    text: 'Drap kan sende en liten slim hoppende mot neste fiende.',
    lore: 'Den er litt klissete på innsiden.',
    look: { metal: '#c8ced8', trim: '#ffc83c', glow: '#8fff4a' },
    boss: 'sol',
  },
  spore: {
    slot: 'helm',
    name: 'Sporehatten',
    text: 'Blir du truffet, slipper du en giftsky rundt deg.',
    lore: 'Vokser best i fuktig hår.',
    look: { metal: '#8a7a9a', trim: '#e58bff', glow: '#7fffe0', cloth: '#7a2a6a' },
    boss: 'sopp',
  },
  grip: {
    slot: 'gloves',
    name: 'Klokkerens grep',
    text: 'Kritiske treff stjeler 2 % av livet ditt tilbake.',
    lore: 'Fingrene ringer når det blir stille.',
    look: { metal: '#4a5162', trim: '#d8ccae', glow: '#7fb2ff' },
    boss: 'grav',
  },
  ember: {
    slot: 'boots',
    name: 'Glødesko',
    text: 'Bykset ditt legger igjen et spor av ild.',
    lore: 'Tørker sokker på et øyeblikk.',
    look: { metal: '#3a2622', trim: '#c8601a', glow: '#ff6a1a' },
    boss: 'gloed',
  },
  wind: {
    slot: 'boots',
    name: 'Vindløperne',
    text: 'Du får ett ekstra byks.',
    lore: 'Bundet fast om natten, ellers går de.',
    look: { metal: '#dfe8ee', trim: '#8ac8d8', glow: '#c8f4ff' },
  },
  phoenix: {
    slot: 'chest',
    name: 'Fønikshjertet',
    text: 'Første gang du faller på et oppdrag, reiser du deg i flammer.',
    lore: 'Har allerede reddet tre eiere. Én av dem to ganger.',
    look: { metal: '#8a2a1a', trim: '#ffb03a', glow: '#ff7a2a', cloth: '#a8281a' },
  },
  hang: {
    slot: 'gloves',
    name: 'Bødlens hansker',
    text: '60 % mer skade på fiender under en tredel liv.',
    lore: 'Han hilste aldri med dem på.',
    look: { metal: '#2a2a30', trim: '#8a1a2a', glow: '#ff3a4a' },
  },
  berserk: {
    slot: 'helm',
    name: 'Raseriet',
    text: 'Jo mindre liv du har, jo hardere slår du. Opptil 60 %.',
    lore: 'Hodeskallen under er ikke pynt.',
    look: { metal: '#7a2a2a', trim: '#e0d4b8', glow: '#ff3a2a' },
  },
  bond: {
    slot: 'amulet',
    name: 'Båndet',
    text: 'Synergier gjør 50 % mer skade og leger alle i nærheten.',
    lore: 'Den andre halvparten finnes et sted.',
    look: { metal: '#e8dcc0', trim: '#ffd84a', glow: '#ff7ad0' },
  },
  raven: {
    slot: 'cape',
    name: 'Ravnekappen',
    text: 'Perfekt byks sender ravner mot alle fiender rundt deg.',
    lore: 'Hugin og Munin vil gjerne ha den tilbake.',
    look: { metal: '#2a2e3a', trim: '#5a6a9a', glow: '#8aa0ff', cloth: '#14161f' },
  },
  thorn: {
    slot: 'shoulder',
    name: 'Pinnsvinet',
    text: 'Den som treffer deg, får igjen. Det gjør alle rundt også.',
    lore: 'Klemmer frarådes.',
    look: { metal: '#4a5a3a', trim: '#e8dcb0', glow: '#a8ff5a', cloth: '#3a4a2a' },
  },
  troll: {
    slot: 'legs',
    name: 'Trollbroka',
    text: 'Fire sekunder uten å bli truffet, så gror du 2 % liv i sekundet.',
    lore: 'Aldri vasket. Det er hele poenget.',
    look: { metal: '#5a6a4a', trim: '#8a7a50', glow: '#7dff8a', cloth: '#4a5a34' },
  },
  briefs: {
    slot: 'legs',
    name: 'Kongens underbukser',
    text: '9 % mer skade for hver plass på kroppen du lar stå tom.',
    lore: 'Kongen hadde ingen klær på. Kongen vant.',
    look: { metal: '#f2cf6a', trim: '#ffd84a', glow: '#ffd84a', cloth: '#7a1fa0' },
  },
  andvare: {
    slot: 'ring',
    name: 'Andvarenaut',
    text: 'Hver mynt du plukker opp, leger deg.',
    lore: 'Forbannet, sier dvergen. Han sa det med et smil.',
    look: { metal: '#ffc83c', trim: '#ffe9a0', glow: '#ffb01a' },
  },
  rime: {
    slot: 'shoulder',
    name: 'Jotunskuldrene',
    text: 'Blir du truffet, fryser alt rundt deg. Det kan skje hvert fjerde sekund.',
    lore: 'Hugget ut av kjempen mens han sov. Han sover fortsatt.',
    look: { metal: '#a8d8f0', trim: '#e8f6ff', glow: '#7fe0ff', cloth: '#5a7a94' },
    boss: 'frost',
  },
  kraken: {
    slot: 'cape',
    name: 'Krakenkappen',
    text: 'Hvert femte sekund griper den fiendene rundt deg og drar dem inn.',
    lore: 'Den holder deg i hånden når du er redd. Med alle åtte.',
    look: { metal: '#1a5a5a', trim: '#ff8a7a', glow: '#3affe0', cloth: '#0e4a52' },
    boss: 'hav',
  },
  sunseal: {
    slot: 'amulet',
    name: 'Solgudens øye',
    text: 'Evnene dine setter fyr på bakken der du står.',
    lore: 'Åpne det aldri innendørs.',
    look: { metal: '#f0c040', trim: '#2ad8c8', glow: '#ffd04a' },
    boss: 'sand',
  },
  drake: {
    slot: 'chest',
    name: 'Stormdragens hjerte',
    text: 'Når du bykser, slår lynet ned i de tre nærmeste fiendene.',
    lore: 'Det slår fortsatt. Helst andre.',
    look: { metal: '#4a5a7a', trim: '#d88a4a', glow: '#4aa8ff', cloth: '#2a344a' },
    boss: 'storm',
  },
  hollow: {
    slot: 'ring',
    name: 'Den hule ringen',
    text: 'Hvert drap gir 2 % mer skade, opptil 40 %. Alt er borte når du blir truffet.',
    lore: 'Kongen bar den til det ikke var noen konge igjen inni.',
    look: { metal: '#1c1a22', trim: '#ffd040', glow: '#ff2a3a' },
    boss: 'krone',
  },
  fourth: {
    slot: 'amulet',
    name: 'Timeglasset',
    text: 'Hver fjerde evne du bruker, er klar igjen med en gang.',
    lore: 'Sanden renner oppover når ingen ser.',
    look: { metal: '#c89a4a', trim: '#f0e0b0', glow: '#a8f4ff' },
  },
  twins: {
    slot: 'sword',
    cls: 'rogue',
    name: 'Tvillingene',
    text: 'Hvert treff med grunnangrepet blir slått en gang til, med 40 % av skaden.',
    lore: 'Den ene snakker. Den andre gjør det.',
    look: { metal: '#dfe6f4', trim: '#c84a6a', glow: '#ff6a9a' },
  },
  venom: {
    slot: 'sword',
    cls: 'rogue',
    name: 'Huggormens kyss',
    text: 'Angrepene dine forgifter. Fiender som dør av gift eller med gift i kroppen, etterlater en giftsky.',
    lore: 'Ikke slikk av kniven.',
    look: { metal: '#4a7a4a', trim: '#d8e06a', glow: '#8fff4a' },
  },
  rain: {
    slot: 'sword',
    cls: 'archer',
    name: 'Stjerneregn',
    text: 'Hvert sjette treff får piler til å regne over fienden.',
    lore: 'Sikt opp. Stjernene tar resten.',
    look: { metal: '#2a3060', trim: '#f0e4a0', glow: '#ffe88a' },
  },
  hawk: {
    slot: 'sword',
    cls: 'archer',
    name: 'Falkeblikk',
    text: 'Jo lengre unna fienden er, jo mer skade gjør du. Opptil 50 %.',
    lore: 'Ser en mus på en mil. Skyter sjelden på mus.',
    look: { metal: '#c8a878', trim: '#f4f0e4', glow: '#8ad8ff' },
  },
};
