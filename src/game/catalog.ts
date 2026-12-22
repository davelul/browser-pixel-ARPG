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
  sword: 'Weapon',
  helm: 'Helmet',
  shoulder: 'Shoulders',
  chest: 'Chest',
  gloves: 'Gloves',
  legs: 'Legs',
  boots: 'Boots',
  cape: 'Cape',
  amulet: 'Amulet',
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
      name: 'Scrap',
      lvl: 1,
      lore: 'Found in a shed. Better than nothing, but only just.',
      metal: '#8a6a50',
      trim: '#a88a5c',
      cloth: ['#a08a62', '#8c7a5a', '#97805e'],
    },
    {
      name: 'Leather',
      lvl: 2,
      lore: 'Tanned in oak bark and sewn with sinew.',
      metal: '#6e4526',
      trim: '#b98a4a',
      cloth: ['#4f6a3a', '#7a3a2a', '#3a5a6a'],
    },
    {
      name: 'Iron',
      lvl: 5,
      lore: 'Forged in Lanternheim. The dents are from the last owner.',
      metal: '#8b949f',
      trim: '#b0803e',
      cloth: ['#a02030', '#1f4f9a', '#2a7a4a'],
    },
    {
      name: 'Steel',
      lvl: 9,
      lore: 'Worn by the town guard, back when the town had one.',
      metal: '#c4cfdc',
      trim: '#e0b048',
      cloth: ['#b01c30', '#1c52b0', '#7a2a9a'],
    },
    {
      name: 'Wolfguard',
      lvl: 14,
      lore: 'The Wolfguard slept outside and ate only when the pack was full.',
      metal: '#56606f',
      trim: '#b8c4d0',
      cloth: ['#33475e', '#4a3a55', '#5a2a30'],
    },
    {
      name: 'Dragonbone',
      lvl: 20,
      lore: 'The scales are still warm.',
      metal: '#7a2420',
      trim: '#d8b07a',
      cloth: ['#3a1216', '#2a1a24', '#4a1a10'],
    },
    {
      name: 'Sunguard',
      lvl: 26,
      lore: 'Made to be seen from far away, by everyone, all night long.',
      metal: '#f2cf6a',
      trim: '#fff4d0',
      cloth: ['#f4ecdc', '#e8e0f0', '#d8ecf4'],
    },
  ],
  mage: [
    {
      name: 'Nightwear',
      lvl: 1,
      lore: 'The mage had no time to get dressed.',
      metal: '#8a7a6a',
      trim: '#c8b890',
      cloth: ['#9fb4d4', '#c4a4b8', '#a8c4a8'],
    },
    {
      name: 'Apprentice',
      lvl: 2,
      lore: 'Still smells of burnt spellbook.',
      metal: '#8a7a60',
      trim: '#c0a468',
      cloth: ['#8a5a34', '#6a5a7a', '#5a6a4a'],
    },
    {
      name: 'Wanderer',
      lvl: 5,
      lore: 'Thick wool, deep pockets and no questions.',
      metal: '#7a848c',
      trim: '#c89a4a',
      cloth: ['#2f6a4a', '#2a5a7a', '#6a3a4a'],
    },
    {
      name: 'Runeweaver',
      lvl: 9,
      lore: 'The runes are woven in, not embroidered. The difference matters.',
      metal: '#c0c8dc',
      trim: '#e8bc50',
      cloth: ['#3a3fb0', '#6a2aa0', '#1a6a8a'],
    },
    {
      name: 'Rimefrost',
      lvl: 14,
      lore: 'It snows a little inside.',
      metal: '#cfe6f4',
      trim: '#8fd0f0',
      cloth: ['#7fa8cc', '#a4b8dc', '#6a94b8'],
    },
    {
      name: 'Ashfire',
      lvl: 20,
      lore: 'Burns slowly, and has done so for two hundred years.',
      metal: '#4a3034',
      trim: '#e88a3a',
      cloth: ['#8a1c1c', '#6a1a2a', '#3a1c22'],
    },
    {
      name: 'Starfall',
      lvl: 26,
      lore: 'The cloth was cut straight out of the night sky.',
      metal: '#d8c8ff',
      trim: '#f4e4a0',
      cloth: ['#1c1440', '#141c48', '#2a1040'],
    },
  ],
  rogue: [
    {
      name: 'Stolen Goods',
      lvl: 1,
      lore: 'Taken from a clothesline. The owner is still looking.',
      metal: '#7a6a58',
      trim: '#a89070',
      cloth: ['#7a6a5a', '#6a7068', '#80685c'],
    },
    {
      name: 'Street Leather',
      lvl: 2,
      lore: 'Soft enough to sneak in, stiff enough to stop a tooth.',
      metal: '#5a4030',
      trim: '#a08050',
      cloth: ['#4a3a34', '#3a4438', '#54343a'],
    },
    {
      name: 'Nightrunner',
      lvl: 5,
      lore: 'Sewn without a single buckle that could rattle.',
      metal: '#59616e',
      trim: '#8f9aa8',
      cloth: ['#435473', '#5c446d', '#3e6861'],
    },
    {
      name: 'Shadow Guild',
      lvl: 9,
      lore: 'The guild does not exist. Ask anyone, they have been paid.',
      metal: '#5c5468',
      trim: '#c8a050',
      cloth: ['#612f4f', '#393264', '#305158'],
    },
    {
      name: 'Ravenclad',
      lvl: 14,
      lore: 'Every feather is a secret somebody paid for.',
      metal: '#4a5672',
      trim: '#93a6cc',
      cloth: ['#2a3556', '#3c2e53', '#274954'],
    },
    {
      name: 'Viper',
      lvl: 20,
      lore: 'Shed its skin three times. Always by moonlight.',
      metal: '#3a6a44',
      trim: '#c8d06a',
      cloth: ['#235533', '#41532a', '#1c555c'],
    },
    {
      name: 'Eclipse',
      lvl: 26,
      lore: 'The night the moon went missing, somebody took it.',
      metal: '#c4c8ea',
      trim: '#8f7aff',
      cloth: ['#221a4d', '#301957', '#162157'],
    },
  ],
  archer: [
    {
      name: 'Scarecrow',
      lvl: 1,
      lore: "Borrowed from someone who didn't need it. The birds are back in the field.",
      metal: '#a08a5a',
      trim: '#c8a850',
      cloth: ['#8a6a44', '#6a7a4a', '#94553e'],
    },
    {
      name: 'Hunter',
      lvl: 2,
      lore: 'Smells of campfire, spruce and a little too little sleep.',
      metal: '#6a4a2e',
      trim: '#b08a50',
      cloth: ['#4c6a34', '#6a5a34', '#5c4a3a'],
    },
    {
      name: 'Forest Warden',
      lvl: 5,
      lore: 'The wardens swear an oath to the forest, and the forest remembers.',
      metal: '#7a8a62',
      trim: '#b8904a',
      cloth: ['#2c5a34', '#3a5a2a', '#2a5248'],
    },
    {
      name: 'Falconer',
      lvl: 9,
      lore: 'The falcon owns half. It gets to choose which half.',
      metal: '#b4a488',
      trim: '#d8a850',
      cloth: ['#7a3a24', '#2a4a6a', '#5a3a5c'],
    },
    {
      name: 'Stag King',
      lvl: 14,
      lore: 'The antlers were given, not taken.',
      metal: '#a89470',
      trim: '#e4d8b4',
      cloth: ['#5a4028', '#3a4a30', '#4a3a3a'],
    },
    {
      name: 'Firebird',
      lvl: 20,
      lore: 'The feathers never quite go out. Do not sleep in them.',
      metal: '#8a3a20',
      trim: '#ffb040',
      cloth: ['#7a1e18', '#5a1a20', '#8a3a14'],
    },
    {
      name: 'Aurora',
      lvl: 26,
      lore: 'Woven on the mountain one night when the sky came too close.',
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
    kind: 'sword',
    names: ['Rusty Bread Knife', 'Shortsword', 'Longsword', "Knight's Sword", "Wolf's Tooth", 'Dragonblade', 'Sunblade'],
  },
  axe: {
    cls: 'knight',
    kind: 'axe',
    names: ['Wood Axe', 'Hand Axe', 'Bearded Axe', 'Battle Axe', 'Warg Cleaver', 'Dragon Cleaver', 'Sun Axe'],
  },
  hammer: {
    cls: 'knight',
    kind: 'hammer',
    names: ['Club with a Nail', 'Stone Hammer', 'Spiked Club', 'Warhammer', 'Runestone on a Stick', 'Dragonfist', 'Sunhammer'],
  },
  staff: {
    cls: 'mage',
    kind: 'staff',
    names: ['Broomstick', 'Walking Staff', 'Crystal Staff', 'Ringed Staff', 'Icicle Staff', 'Ember Staff', 'Star Staff'],
  },
  scythe: {
    cls: 'mage',
    kind: 'scythe',
    names: ['Rusty Scythe', "Haymaker's Scythe", 'Bone Scythe', 'Rune Scythe', 'Rime Scythe', 'Ash Scythe', 'Moon Sickle'],
  },
  dagger: {
    cls: 'rogue',
    kind: 'daggers',
    names: ['Butter Knives', 'Pocket Knives', 'Daggers', 'Guild Daggers', 'Raven Beaks', 'Viper Fangs', 'Moon Slivers'],
  },
  claw: {
    cls: 'rogue',
    kind: 'claws',
    names: ['Garden Forks', 'Iron Hooks', 'Night Claws', 'Steel Claws', 'Crow Fingers', 'Venom Claws', 'Moon Claws'],
  },
  bow: {
    cls: 'archer',
    kind: 'bow',
    names: ['Bent Twig', 'Hunting Bow', 'Yew Bow', 'Falcon Bow', 'Antler Bow', 'Flame Bow', 'Aurora Bow'],
  },
  crossbow: {
    cls: 'archer',
    kind: 'crossbow',
    names: ['Slingshot', 'Light Crossbow', 'Iron Crossbow', 'Falcon Crossbow', 'Antler Crossbow', 'Flame Crossbow', 'Aurora Crossbow'],
  },
};
export const ARMOR: Record<Exclude<Slot, 'sword' | 'cape' | 'amulet' | 'ring'>, Record<Cls, Names>> = {
  helm: {
    knight: ['Dented Pot', 'Leather Cap', 'Nasal Helm', 'Visored Helm', "Wolf's Head", 'Dragon Helm', 'Sun Crown'],
    mage: ['Nightcap with Tassel', 'Cloth Hood', 'Wide-Brimmed Hat', 'Pointed Hat', 'Ice Crown', 'Ember Horns', 'Star Hat'],
    rogue: ['Sock with Holes', 'Leather Hood', 'Dark Hood', 'Guild Mask', 'Raven Hood', 'Viper Hood', 'Moonshade'],
    archer: ['Straw Hat', "Hunter's Cap", 'Green Hood', 'Feathered Hat', 'Stag Antlers', 'Flame Crest', 'Aurora Crown'],
  },
  shoulder: {
    knight: ['Pot Lids', 'Leather Pauldrons', 'Iron Pauldrons', 'Steel Pauldrons', 'Wolf Pauldrons', 'Dragon Pauldrons', 'Sun Wings'],
    mage: ['Knitted Scarf', 'Shawl', 'Travel Satchel', 'Rune Mantle', 'Icicle Mantle', 'Ash Horns', 'Floating Stars'],
    rogue: ['Stolen Towel', 'Leather Flap', 'Short Cloak', 'Guild Mantle', 'Raven Wings', 'Viper Mantle', 'Moon Sickles'],
    archer: ['Straw Tufts', 'Leather Mantle', 'Bark Pauldrons', 'Falcon Mantle', 'Antler Mantle', 'Flame Wings', 'Aurora Veil'],
  },
  chest: {
    knight: ['Potato Sack', 'Leather Jerkin', 'Chainmail', 'Breastplate', 'Wolf Hauberk', 'Scale Hauberk', 'Sun Plate'],
    mage: ['Nightshirt', "Apprentice's Smock", 'Travel Robe', 'Rune Robe', 'Rime Robe', 'Ember Robe', 'Star Robe'],
    rogue: ['Knitted Undershirt', 'Leather Vest', 'Night Jerkin', 'Guild Jacket', 'Feather Jerkin', 'Snakeskin Jerkin', 'Moon Harness'],
    archer: ['Straw-Stuffed Shirt', "Hunter's Vest", 'Forest Jerkin', 'Falcon Jacket', 'Buckskin Tunic', 'Flame Jerkin', 'Aurora Tunic'],
  },
  gloves: {
    knight: ['Hand Rags', 'Leather Gloves', 'Iron Bracers', 'Steel Gauntlets', 'Wolf Claws', 'Dragon Claws', 'Sun Gauntlets'],
    mage: ['Wool Mittens', 'Fingerless Gloves', 'Travel Gloves', 'Rune Gloves', 'Frost Gloves', 'Ember Gloves', 'Star Gloves'],
    rogue: ['Holey Mittens', "Thief's Gloves", 'Night Gloves', 'Guild Gloves', 'Raven Talons', 'Venom Gloves', 'Moon Gloves'],
    archer: [
      'Gardening Gloves',
      'Shooting Gloves',
      'Bark Bracers',
      "Falconer's Gloves",
      'Buckskin Gloves',
      'Flame Gloves',
      'Aurora Gloves',
    ],
  },
  legs: {
    knight: ['Patched Trousers', 'Leather Trousers', 'Chain Leggings', 'Steel Greaves', 'Wolf Kilt', 'Scale Leggings', 'Sun Greaves'],
    mage: ['Pajama Pants', 'Linen Trousers', 'Wool Trousers', 'Rune Trousers', 'Winter Trousers', 'Ash Trousers', 'Night Trousers'],
    rogue: [
      'Cut-Off Trousers',
      'Hide Trousers',
      'Dark Trousers',
      'Guild Trousers',
      'Feather Trousers',
      'Snakeskin Trousers',
      'Moon Trousers',
    ],
    archer: [
      'Darned Trousers',
      "Hunter's Trousers",
      'Forest Trousers',
      'Falcon Trousers',
      'Buckskin Trousers',
      'Flame Trousers',
      'Aurora Trousers',
    ],
  },
  boots: {
    knight: ['Clogs', 'Leather Boots', 'Iron Shoes', 'Steel Boots', 'Fur Boots', 'Dragon Feet', 'Sun Boots'],
    mage: ['Bunny Slippers', 'Sandals', 'Walking Boots', 'Curly-Toed Shoes', 'Snow Boots', 'Ember Shoes', 'Star Shoes'],
    rogue: ['Felt Slippers', 'Leather Shoes', 'Creepers', 'Guild Boots', 'Raven Feet', 'Viper Boots', 'Moon Boots'],
    archer: ['Muddy Boots', "Hunter's Boots", 'Moss Boots', 'Falcon Boots', 'Stag Hooves', 'Flame Boots', 'Aurora Boots'],
  },
};
export const COMMON: Record<'cape' | 'amulet' | 'ring', Names> = {
  cape: ['Old Blanket', 'Wool Cloak', 'Hooded Travel Cloak', "Knight's Cape", 'Winter Fur', 'Ash Cloak', 'Red Dawn'],
  amulet: ['Button on a String', 'Wooden Charm', 'Copper Pendant', 'Silver Pendant', 'Wolf Tooth Necklace', "Dragon's Eye", 'Sun Disc'],
  ring: ['Curtain Ring', 'Bone Ring', 'Copper Ring', 'Signet Ring', 'Ice Ring', 'Ember Ring', 'Star Ring'],
};
export const LORE: Partial<Record<string, string>> = {
  'Potato Sack': 'Three holes and a dream.',
  'Dented Pot': 'There was porridge in it this morning.',
  'Pot Lids': 'The pots miss them.',
  'Bunny Slippers': 'The ears are for hearing danger. Says the peddler.',
  'Rusty Bread Knife': 'The crust is worse than slime.',
  'Club with a Nail': 'The nail was an accident. The best accident ever.',
  Broomstick: 'The broom is still on it.',
  'Button on a String': 'The button brings luck. The string holds the button.',
  'Curtain Ring': 'Somebody is missing a curtain.',
  'Sock with Holes': 'Two holes. One for each eye. The rest are chance.',
  'Butter Knives': 'Deadly to anyone made of butter.',
  'Garden Forks': 'Takes weeds and enemies out by the root.',
  'Stolen Towel': 'It says "Lanternheim Bathhouse" on it.',
  'Straw Hat': 'The birds are not afraid of it anymore.',
  'Bent Twig': 'It would rather have been a tree.',
  Slingshot: 'Banned in church since last Sunday.',
  'Straw-Stuffed Shirt': 'Itches. All the time. Everywhere.',
  'Pajama Pants': 'For those who want to fall asleep at work.',
};

/** First half of a name that belongs to one single item in the world. */
export const FIRST =
  'Wolf Night Storm Frost Blood Raven Iron Shadow Thunder Moon Ash Troll Gold Grief Ember Ice Warg Fog Bear Sun Spark Grave Rust Dusk'.split(
    ' ',
  );
export const LAST: Record<Exclude<Slot, 'sword'> | WeaponKind, string[]> = {
  sword: ['bite', 'fang', 'edge', 'kiss', 'song', 'shard'],
  axe: ['cleaver', 'chop', 'maw', 'biter'],
  hammer: ['crusher', 'blow', 'rumble', 'fist'],
  staff: ['whisper', 'voice', 'branch', 'finger'],
  scythe: ['harvest', 'sickle', 'arc', 'hook'],
  dagger: ['prick', 'whisper', 'sisters', 'sting'],
  claw: ['rip', 'rift', 'gash', 'catch'],
  bow: ['string', 'bow', 'flight', 'hum'],
  crossbow: ['bolt', 'crack', 'latch', 'nail'],
  helm: ['grin', 'brow', 'gaze', 'crown'],
  shoulder: ['watch', 'burden', 'crest', 'ward'],
  chest: ['heart', 'embrace', 'breast', 'hide'],
  gloves: ['grip', 'fists', 'claw', 'handshake'],
  legs: ['stride', 'step', 'knees', 'march'],
  boots: ['track', 'tread', 'heel', 'leap'],
  cape: ['veil', 'wing', 'shade', 'breath'],
  amulet: ['eye', 'tear', 'memory', 'riddle'],
  ring: ['promise', 'oath', 'knot', 'pact'],
};
export const PLACE = [
  'of Rimefell',
  'of Sunwood',
  'of the Bell Graveyard',
  'of Old Lanternheim',
  'of the Northern Lights',
  'from the Bottom of the Abyss',
  'of the Last Winter',
  "from the King's Cellar",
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
/** Legendary gear. A hero sees two or three in a whole journey, so each one must change how the fight is played. */
export const UNIQUE: Record<Unique, UDef> = {
  fire: {
    slot: 'sword',
    name: 'Daybreak',
    as: { mage: 'The Burning Heart', rogue: 'The Fire Sisters', archer: 'The Burning Bow' },
    text: 'Your attacks set enemies on fire, and you deal 25% more damage to anything that burns. Whatever you kill explodes for 220% damage, and one blast can set off the next.',
    lore: 'The smith who made it never got to let go.',
    look: { metal: '#4a1a12', trim: '#e08a2a', glow: '#ff7a1a' },
  },
  storm: {
    slot: 'sword',
    cls: 'knight',
    name: 'Thunderfang',
    text: 'Your hits have a 30% chance to throw chain lightning. Every tenth hit calls a bolt from the sky for 350% damage.',
    lore: 'Never hold it above your head in the rain.',
    look: { metal: '#aab6e8', trim: '#5a68b8', glow: '#7a8cff' },
  },
  moon: {
    slot: 'sword',
    cls: 'knight',
    name: 'Moonfall',
    text: 'Every swing throws a crescent of moonlight that cuts through everything in front of you. The last one in the combo is twice as strong.',
    lore: 'There is a chip missing from the moon. Here it is.',
    look: { metal: '#dff2ff', trim: '#7ab8c8', glow: '#5ff0ff' },
  },
  tongue: {
    slot: 'sword',
    cls: 'mage',
    name: 'Stormtongue',
    text: 'Your basic attacks leap on to five more enemies. With nobody else around, they turn back and strike the same enemy again.',
    lore: 'Talks the most when it thunders.',
    look: { metal: '#3a3f5a', trim: '#8a94c8', glow: '#8a9cff' },
  },
  winter: {
    slot: 'sword',
    cls: 'mage',
    name: 'Wintereye',
    text: 'Your basic attacks chill to the bone. Hit a frozen enemy and shards of ice fly in every direction.',
    lore: 'Sees everything that freezes.',
    look: { metal: '#bfe0f0', trim: '#7ac0e0', glow: '#a8ecff' },
  },
  volcano: {
    slot: 'sword',
    name: 'Volcano Heart',
    as: { mage: 'Volcano Staff', rogue: 'The Volcano Teeth', archer: 'The Volcano Bow' },
    text: 'Every fifth basic hit makes the ground erupt for 300% damage and leaves lava behind.',
    lore: 'It is beating. Count the beats.',
    look: { metal: '#3a2622', trim: '#6a3a22', glow: '#ff5a1a' },
  },
  eye: {
    slot: 'sword',
    name: 'The Gaze',
    as: { mage: 'The Third Eye', rogue: 'The Sister Eyes', archer: 'The Aiming Eye' },
    text: 'The weapon sees for itself. Every other second it fires a beam through everything in its path for 250% damage.',
    lore: 'Do not look back.',
    look: { metal: '#2a1e40', trim: '#8a3ac8', glow: '#ff2a6a' },
    boss: 'avgrunn',
  },
  crown: {
    slot: 'helm',
    name: "The Slime King's Crown",
    text: 'Everything you kill rises again as a slime that hunts for you. In a long fight, one joins you every other second.',
    lore: 'A little sticky on the inside.',
    look: { metal: '#c8ced8', trim: '#ffc83c', glow: '#8fff4a' },
    boss: 'sol',
  },
  spore: {
    slot: 'helm',
    name: 'The Spore Hat',
    text: 'You walk in a cloud of spores that poisons and slows everyone close to you.',
    lore: 'Grows best in damp hair.',
    look: { metal: '#8a7a9a', trim: '#e58bff', glow: '#7fffe0', cloth: '#7a2a6a' },
    boss: 'sopp',
  },
  grip: {
    slot: 'gloves',
    name: "The Bell Ringer's Grip",
    text: "Critical hits heal 2% of your life. What you don't need becomes a shield, up to 40% of your life.",
    lore: 'The fingers ring when it goes quiet.',
    look: { metal: '#4a5162', trim: '#d8ccae', glow: '#7fb2ff' },
    boss: 'grav',
  },
  ember: {
    slot: 'boots',
    name: 'Ember Shoes',
    text: 'Your dash leaves a burning trail. You deal 30% more damage to burning enemies.',
    lore: 'Dries socks in no time.',
    look: { metal: '#3a2622', trim: '#c8601a', glow: '#ff6a1a' },
    boss: 'gloed',
  },
  wind: {
    slot: 'boots',
    name: 'The Windrunners',
    text: 'You get two extra dashes. For two seconds after a dash you deal 35% more damage.',
    lore: 'Tie them down at night, or they walk off.',
    look: { metal: '#dfe8ee', trim: '#8ac8d8', glow: '#c8f4ff' },
  },
  phoenix: {
    slot: 'chest',
    name: 'The Phoenix Heart',
    text: 'The first time you fall on a trip, you rise in flames with full life and deal double damage for ten seconds.',
    lore: 'Has already saved three owners. One of them twice.',
    look: { metal: '#8a2a1a', trim: '#ffb03a', glow: '#ff7a2a', cloth: '#a8281a' },
  },
  hang: {
    slot: 'gloves',
    name: "The Executioner's Gloves",
    text: 'Ordinary enemies below 25% life die from a single hit. Champions and bosses below a third take 70% more damage.',
    lore: 'He never shook hands with them on.',
    look: { metal: '#2a2a30', trim: '#8a1a2a', glow: '#ff3a4a' },
  },
  berserk: {
    slot: 'helm',
    name: 'The Rage',
    text: 'The less life you have, the harder you hit, up to 120%. Flasks heal you only half as much.',
    lore: 'The skull underneath is not decoration.',
    look: { metal: '#7a2a2a', trim: '#e0d4b8', glow: '#ff3a2a' },
  },
  bond: {
    slot: 'amulet',
    name: 'The Bond',
    text: 'Synergies deal 100% more damage and heal everyone nearby for 6% of their life.',
    lore: 'The other half is out there somewhere.',
    look: { metal: '#e8dcc0', trim: '#ffd84a', glow: '#ff7ad0' },
  },
  raven: {
    slot: 'cape',
    name: 'The Raven Cloak',
    text: 'A raven dives at an enemy every second. A perfect dash sends six at once.',
    lore: 'Hugin and Munin would like it back.',
    look: { metal: '#2a2e3a', trim: '#5a6a9a', glow: '#8aa0ff', cloth: '#14161f' },
  },
  thorn: {
    slot: 'shoulder',
    name: 'The Hedgehog',
    text: 'Whoever hits you gets 500% damage back, and so does everyone around you. You take 15% less damage.',
    lore: 'Hugs are not advised.',
    look: { metal: '#4a5a3a', trim: '#e8dcb0', glow: '#a8ff5a', cloth: '#3a4a2a' },
  },
  troll: {
    slot: 'legs',
    name: 'Troll Trousers',
    text: 'Two seconds without being hit, and you grow back 4% of your life per second.',
    lore: 'Never washed. That is the whole point.',
    look: { metal: '#5a6a4a', trim: '#8a7a50', glow: '#7dff8a', cloth: '#4a5a34' },
  },
  briefs: {
    slot: 'legs',
    name: "The King's Underpants",
    text: '15% more damage for every slot you leave empty.',
    lore: 'The king wore no clothes. The king won.',
    look: { metal: '#f2cf6a', trim: '#ffd84a', glow: '#ffd84a', cloth: '#7a1fa0' },
  },
  andvare: {
    slot: 'ring',
    name: 'Andvaranaut',
    text: 'Your hits knock coins out of enemies. Every coin heals you and gives 4% more damage for eight seconds, up to 60%.',
    lore: 'Cursed, says the dwarf. He said it with a smile.',
    look: { metal: '#ffc83c', trim: '#ffe9a0', glow: '#ffb01a' },
  },
  rime: {
    slot: 'shoulder',
    name: 'The Jotun Shoulders',
    text: 'Your hits chill. When you are hit, everything around you freezes for 300% damage, at most every fourth second.',
    lore: 'Carved out of the giant while he slept. He is still asleep.',
    look: { metal: '#a8d8f0', trim: '#e8f6ff', glow: '#7fe0ff', cloth: '#5a7a94' },
    boss: 'frost',
  },
  kraken: {
    slot: 'cape',
    name: 'The Kraken Cloak',
    text: 'Every fourth second it grabs everything around you, pulls it in and squeezes for 280% damage.',
    lore: 'It holds your hand when you are scared. With all eight.',
    look: { metal: '#1a5a5a', trim: '#ff8a7a', glow: '#3affe0', cloth: '#0e4a52' },
    boss: 'hav',
  },
  sunseal: {
    slot: 'amulet',
    name: 'Eye of the Sun God',
    text: 'Every ability sets the ground on fire around you and calls the sun down on the nearest enemy for 200% damage.',
    lore: 'Never open it indoors.',
    look: { metal: '#f0c040', trim: '#2ad8c8', glow: '#ffd04a' },
    boss: 'sand',
  },
  drake: {
    slot: 'chest',
    name: 'Heart of the Storm Dragon',
    text: 'When you dash, lightning strikes the five nearest enemies for 180% damage.',
    lore: 'Still beating. Preferably others.',
    look: { metal: '#4a5a7a', trim: '#d88a4a', glow: '#4aa8ff', cloth: '#2a344a' },
    boss: 'storm',
  },
  hollow: {
    slot: 'ring',
    name: 'The Hollow Ring',
    text: 'Every kill and every eighth hit gives 4% more damage, up to 100%. Get hit, and all of it is gone.',
    lore: 'The king wore it until there was no king left inside.',
    look: { metal: '#1c1a22', trim: '#ffd040', glow: '#ff2a3a' },
    boss: 'krone',
  },
  fourth: {
    slot: 'amulet',
    name: 'The Hourglass',
    text: 'Every other ability you use is ready again at once.',
    lore: 'The sand runs upward when nobody is looking.',
    look: { metal: '#c89a4a', trim: '#f0e0b0', glow: '#a8f4ff' },
  },
  twins: {
    slot: 'sword',
    cls: 'rogue',
    name: 'The Twins',
    text: 'Every basic hit is struck once more, for 75% of the damage.',
    lore: 'One does the talking. The other does it.',
    look: { metal: '#dfe6f4', trim: '#c84a6a', glow: '#ff6a9a' },
  },
  venom: {
    slot: 'sword',
    cls: 'rogue',
    name: "The Viper's Kiss",
    text: 'Your hits poison, and the poison stacks up to ten times. Enemies that die poisoned leave a cloud that poisons the rest.',
    lore: 'Do not lick the knife.',
    look: { metal: '#4a7a4a', trim: '#d8e06a', glow: '#8fff4a' },
  },
  rain: {
    slot: 'sword',
    cls: 'archer',
    name: 'Starfall Bow',
    text: 'Every fourth hit makes arrows rain on the enemy for 220% damage.',
    lore: 'Aim up. The stars do the rest.',
    look: { metal: '#2a3060', trim: '#f0e4a0', glow: '#ffe88a' },
  },
  hawk: {
    slot: 'sword',
    cls: 'archer',
    name: 'Hawkeye',
    text: 'The farther away the enemy is, the more damage you deal, up to 100%. Up close you deal 20% less.',
    lore: 'Sees a mouse a mile away. Rarely shoots at mice.',
    look: { metal: '#c8a878', trim: '#f4f0e4', glow: '#8ad8ff' },
  },
};
