import * as THREE from 'three';
import { merge, part, PAT, smooth } from '../engine/util';
import {
  ball,
  box,
  BRICK,
  bust,
  CLOTH,
  cyl,
  detail,
  dusk,
  Frame,
  GOLD,
  GOODS,
  hang,
  house,
  IRON,
  lathe,
  PLANK,
  SIGN,
  spire,
  STONE,
  tiles,
  torus,
} from './buildings';
import {
  banner,
  arcBed,
  barrel,
  bed,
  bench,
  boat,
  cityTree,
  crate,
  fountain,
  grandLamp,
  haul,
  hay,
  lamp,
  lights,
  parapet,
  pier,
  pole,
  pot,
  rug,
  sack,
  sign,
  stall,
  table,
  wagon,
} from './decor';
import type { Act, Dress } from './folk';
import type { Kit } from './kit';

export type SpotId =
  'portal' | 'smith' | 'armor' | 'tailor' | 'staves' | 'jewel' | 'herbs' | 'trader' | 'runes' | 'mentor' | 'tavern' | 'mirror';
export interface Spot {
  id: SpotId;
  /** What you get here. This is the word on every sign, map and menu. */
  name: string;
  /** Who runs it. */
  who: string;
  icon: string;
  /** Buy gear, grow stronger, or go somewhere. */
  kind: 'gear' | 'grow' | 'go';
  /** What the place is for, under the name. */
  sub: string;
  verb: string;
  x: number;
  z: number;
  r: number;
  npc?: { x: number; z: number; face: number; look: Dress; act: Act; greet: string[] };
}
/** Everything the hero can walk up to and use. */
export const SPOTS: Spot[] = [
  {
    id: 'portal',
    name: 'Missions',
    who: '',
    sub: 'Choose where to fight',
    verb: 'Choose a mission',
    icon: 'portal',
    kind: 'go',
    x: -11.1,
    z: -11.1,
    r: 2.6,
  },
  {
    id: 'smith',
    name: 'Weapons',
    who: 'Brage',
    sub: 'Swords and daggers',
    verb: 'Shop for weapons',
    icon: 'sword',
    kind: 'gear',
    x: -11.6,
    z: -3.8,
    r: 2,
    npc: {
      x: -13.5,
      z: -3.8,
      face: 1.57,
      act: 'hammer',
      look: {
        top: '#6a4a38',
        trim: '#c88a3a',
        pants: '#3a3438',
        apron: '#4a2e20',
        beard: '#b8562a',
        style: 'bald',
        skin: '#d0946c',
        item: 'hammer',
        belly: 0.22,
        size: 1.08,
        boots: '#2a2020',
      },
      greet: ['The steel is hot. What will it be?', 'Mind the sparks, friend.', 'A dull sword is just a heavy stick.'],
    },
  },
  {
    id: 'armor',
    name: 'Armor',
    who: 'Sigrun',
    sub: 'Helmets, plate and leather',
    verb: 'Shop for armor',
    icon: 'helm',
    kind: 'gear',
    x: -10.9,
    z: 2.0,
    r: 1.9,
    npc: {
      x: -11.9,
      z: 2.2,
      face: 1.4,
      act: 'talk',
      look: {
        top: '#3a5a7a',
        trim: '#d9a441',
        pants: '#3a3a44',
        armor: '#a8b4c4',
        hair: '#d8b05a',
        style: 'braids',
        sash: '#a8323a',
        size: 1.04,
        boots: '#4a3828',
      },
      greet: [
        'Going out like that? We can fix it.',
        'Every dent in the plate is a wound you were spared.',
        'Try the helmet. It fits, or it does not.',
      ],
    },
  },
  {
    id: 'tailor',
    name: 'Clothing',
    who: 'Liv',
    sub: 'Robes, capes and boots',
    verb: 'Shop for clothing',
    icon: 'cape',
    kind: 'gear',
    x: -10.5,
    z: 6.7,
    r: 1.9,
    npc: {
      x: -11.6,
      z: 6.9,
      face: 1.5,
      act: 'talk',
      look: {
        top: '#b84a6a',
        trim: '#f0dcb0',
        skirt: '#8a2f54',
        apron: '#f0e4d0',
        hair: '#3a2430',
        style: 'bun',
        skin: '#c98a62',
        glasses: true,
      },
      greet: ['Hold still while I measure you.', 'Velvet is tougher than people think.', 'That color does nothing for you. This one does.'],
    },
  },
  {
    id: 'staves',
    name: 'Staves & Bows',
    who: 'Eir',
    sub: 'Staves and bows',
    verb: 'Shop for staves and bows',
    icon: 'staff',
    kind: 'gear',
    x: -1.0,
    z: -11.3,
    r: 1.9,
    npc: {
      x: -1.1,
      z: -12.4,
      face: 0.1,
      act: 'idle',
      look: {
        top: '#2f6a6a',
        trim: '#8ae0d0',
        skirt: '#245058',
        cape: '#1d3f4c',
        hair: '#e8e4dc',
        style: 'long',
        hat: 'band',
        hatC: '#d9a441',
        item: 'staff',
      },
      greet: ['The staff chooses. I only take the money.', 'Listen. It hums when you come near.', 'This one grew where lightning struck.'],
    },
  },
  {
    id: 'jewel',
    name: 'Jewelry',
    who: 'Alva',
    sub: 'Rings and amulets',
    verb: 'Shop for jewelry',
    icon: 'ring',
    kind: 'gear',
    x: 4.4,
    z: -11.1,
    r: 1.9,
    npc: {
      x: 4.5,
      z: -12.2,
      face: 0.1,
      act: 'work',
      look: {
        top: '#3a2f6a',
        trim: '#e8b648',
        skirt: '#2a2250',
        hair: '#1e1a24',
        style: 'curly',
        skin: '#8a5a40',
        glasses: true,
        sash: '#e8b648',
      },
      greet: [
        'Look, but do not breathe on the stones.',
        'A good ring is a small curse on your side.',
        'Gold is never afraid. That is why we wear it.',
      ],
    },
  },
  {
    id: 'herbs',
    name: 'Potions',
    who: 'Marit',
    sub: 'Healing herbs and brews',
    verb: 'Buy potions',
    icon: 'potion',
    kind: 'gear',
    x: 8.6,
    z: -10.9,
    r: 1.9,
    npc: {
      x: 9.7,
      z: -11.7,
      face: 0.2,
      act: 'work',
      look: {
        top: '#5a7a3a',
        trim: '#d8c080',
        skirt: '#4a5a2f',
        apron: '#c8b890',
        hair: '#a8a4a0',
        style: 'bun',
        hat: 'scarf',
        hatC: '#a84a3a',
        item: 'flask',
        belly: 0.18,
        size: 0.95,
      },
      greet: [
        'Drink this. Do not smell it first.',
        'Three leaves for fever, four for trouble.',
        'Du ser blek ut. Alle ser bleke ut i dette lyset.',
      ],
    },
  },
  {
    id: 'trader',
    name: 'Trader',
    who: 'Falk',
    sub: 'Sell finds, buy rare gear',
    verb: 'Trade with Falk',
    icon: 'coin',
    kind: 'gear',
    x: 11.0,
    z: 7.4,
    r: 2,
    npc: {
      x: 10.2,
      z: 6.5,
      face: 0.7,
      act: 'talk',
      look: {
        top: '#8a3a5a',
        trim: '#e8b648',
        pants: '#3a3a5a',
        cape: '#2f4a7a',
        hat: 'top',
        hatC: '#5a2a4a',
        beard: '#2a2024',
        hair: '#2a2024',
        skin: '#a8704c',
        sash: '#e8b648',
        belly: 0.12,
      },
      greet: [
        'Hides, ore, slime in jars. I buy it all.',
        'Empty your bag on the table and we will weigh it.',
        'Do not ask where it comes from. I never do.',
        'Sjeldent? Unikt! Nesten ubrukt!',
      ],
    },
  },
  {
    id: 'runes',
    name: 'Abilities',
    who: 'Ylva',
    sub: 'Learn and improve abilities',
    verb: 'Learn abilities',
    icon: 'rune',
    kind: 'grow',
    x: -6.4,
    z: -11.8,
    r: 2,
    npc: {
      x: -6.5,
      z: -13.0,
      face: 0.1,
      act: 'cast',
      look: {
        top: '#5a2a7a',
        trim: '#b08aff',
        skirt: '#46206a',
        cape: '#341a54',
        hat: 'witch',
        hatC: '#5a2a7a',
        hair: '#e8d8ff',
        style: 'long',
        item: 'staff',
      },
      greet: ['The runes spoke of you last night.', 'Keep your hands still while you read.', 'Magic is only will with good handwriting.'],
    },
  },
  {
    id: 'mentor',
    name: 'Talents',
    who: 'Tor',
    sub: 'Spend talent points',
    verb: 'Spend talent points',
    icon: 'star',
    kind: 'grow',
    x: -8.7,
    z: 9.7,
    r: 1.9,
    npc: {
      x: -9.9,
      z: 10.2,
      face: 1.3,
      act: 'talk',
      look: {
        top: '#2a4a6a',
        trim: '#e8d08a',
        pants: '#3a3438',
        armor: '#c8b88a',
        cape: '#2a4a6a',
        beard: '#d8d4cc',
        hair: '#d8d4cc',
        style: 'short',
        size: 1.05,
      },
      greet: ['Straighten your back. Then we talk.', 'You are stronger than last time. Show me.', 'Fall seven times. Get up eight.'],
    },
  },
  {
    id: 'tavern',
    name: 'Co-op',
    who: 'The Last Lantern',
    sub: 'Play with friends',
    verb: 'Play with friends',
    icon: 'people',
    kind: 'go',
    x: 12.9,
    z: -9.4,
    r: 2,
    npc: {
      x: 13.6,
      z: -10.3,
      face: -0.2,
      act: 'idle',
      look: {
        top: '#c8a878',
        trim: '#7a4a2a',
        pants: '#4a3a30',
        apron: '#f0e8d8',
        beard: '#6a3a1e',
        style: 'bald',
        belly: 0.35,
        item: 'tray',
        size: 1.05,
      },
      greet: [
        'Sit down! The first mug is on the house.',
        'Nobody should walk into the dark alone.',
        'The soup is hot. What it is, I do not know.',
      ],
    },
  },
  {
    id: 'mirror',
    name: 'Change Hero',
    who: '',
    sub: 'Play as another hero',
    verb: 'Change hero',
    icon: 'mirror',
    kind: 'go',
    x: 3.1,
    z: 10.6,
    r: 1.6,
  },
];

/** Walking network: crossroads and which of them are joined. */
export const PATHS: { x: number; z: number; to: number[] }[] = [
  { x: 7.8, z: 0.6, to: [1, 7, 8] }, // 0 square, east
  { x: 5.5, z: 5.7, to: [0, 2, 9] }, // 1 south-east
  { x: 0, z: 7.6, to: [1, 3, 11] }, // 2 south
  { x: -6.2, z: 5.2, to: [2, 4, 12, 13] }, // 3 south-west
  { x: -7.9, z: 0, to: [3, 5, 14] }, // 4 west
  { x: -6.2, z: -6.0, to: [4, 6, 15] }, // 5 north-west
  { x: 0.4, z: -8.5, to: [5, 7, 16] }, // 6 north
  { x: 5.2, z: -6.4, to: [6, 0, 17] }, // 7 north-east
  { x: 11.2, z: -3.5, to: [0, 10] }, // 8 between the market rows
  { x: 4.2, z: 9.2, to: [1, 11] }, // 9 past the mirror
  { x: 15.6, z: -7.9, to: [8, 18] }, // 10 the far end of the market
  { x: 1.4, z: 13.6, to: [2, 9] }, // 11 by the pond
  { x: -6.6, z: 8.8, to: [3, 13] }, // 12 training yard
  { x: -9.6, z: 7.4, to: [3, 12, 14] }, // 13 tailor's corner
  { x: -10.2, z: 0.2, to: [4, 13, 19] }, // 14 craftsmen's street
  { x: -9.2, z: -9.2, to: [5, 16, 19] }, // 15 the gate
  { x: -3.6, z: -10.6, to: [6, 15, 17] }, // 16 rune street
  { x: 6.4, z: -10.2, to: [7, 16, 18] }, // 17 herb corner
  { x: 11.0, z: -9.6, to: [17, 10] }, // 18 below the tavern
  { x: -9.8, z: -6.9, to: [14, 15] }, // 19 by the smithy
];
/** Centre and half axes of the pond, lying across the view. */
/** The streets behind the square lie three steps up. The rise dies out towards the market and the park. */
export const terrace = (x: number, z: number) =>
  TERRACE * smooth(-0.6, 3.6, -(x + z) * Math.SQRT1_2) * smooth(6.95, 8.05, Math.hypot(x, z));
const TERRACE = 0.66;
export const POND: [number, number, number, number] = [9.8, 16.4, 5.0, 2.7];
export const HENS: [number, number] = [-17.2, 13.2];

export interface Role {
  look: Dress;
  act: Act;
  x: number;
  z: number;
  face: number;
  y?: number;
  /** Stays turned to the work whoever walks by. */
  fixed?: boolean;
  lines?: readonly string[];
}
export const LINES = {
  any: [
    'Good evening, hero.',
    'Did you hear the wolves last night? Those were not wolves.',
    'The lanterns burn lower than they used to.',
    'Have you tried the bread at the market?',
    'My mother says the gate whispers.',
    'Watch out for the slime. It does not wash off.',
    'Fine weather for staying at home.',
    'The smith sings when he thinks nobody hears.',
    'I was going to be a hero too. But my knee hurts.',
    "Marit's cat looks right through you.",
    'As long as the lantern burns, we stay.',
  ],
  won: [
    'It is you! You beat him!',
    'People sleep better now. Thank you.',
    'They talk about you in the tavern.',
    'The woods are quieter since you came.',
  ],
  kid: ['Got you!', 'I am going to be a knight!', 'Is that a real sword?', 'The dog is called Sausage!', 'You cannot play with us!'],
  guard: ['The gate is open. Come back alive.', 'Nobody goes out after nightfall. Except you.', 'We keep watch. You do the rest.'],
  drink: ['To those who never came home!', 'So the troll said … no, I forgot.', 'Another round!', 'I saw the Slime King once. He saw me.'],
};
const GUARD: Dress = {
  top: '#8a2f3a',
  trim: '#d9a441',
  pants: '#3a3438',
  armor: '#9aa6b6',
  hat: 'helm',
  hatC: '#a8b4c4',
  item: 'spear',
  cape: '#8a2f3a',
  size: 1.05,
};
export const CAST: Role[] = [
  // the gate
  { look: GUARD, act: 'guard', x: -9.9, z: -13.9, face: 0.9, fixed: true, lines: LINES.guard },
  { look: { ...GUARD, beard: '#6a3a22' }, act: 'guard', x: -13.9, z: -9.9, face: 0.7, fixed: true, lines: LINES.guard },
  // stall keepers
  {
    look: { top: '#d8c8a0', trim: '#a83a3a', pants: '#5a4a38', apron: '#a84a3a', hat: 'straw', hatC: '#d8b060', beard: '#8a5a34' },
    act: 'talk',
    x: 9.82,
    z: -5.52,
    face: 0.785,
    fixed: true,
    lines: ['Apples! Hardly any worms!', 'Plums from the south side of the wall!', 'Three for the price of four!'],
  },
  {
    look: {
      top: '#e8dcc8',
      trim: '#7a5a3a',
      skirt: '#8a6a4a',
      apron: '#f4ecdc',
      hat: 'chef',
      hair: '#8a4a2a',
      style: 'braids',
      belly: 0.2,
    },
    act: 'work',
    x: 12.32,
    z: -8.02,
    face: 0.785,
    fixed: true,
    lines: ['Straight from the oven!', 'Have a roll, you look thin.', 'Bread first. Dragons later.'],
  },
  {
    look: {
      top: '#4a7a9a',
      trim: '#e8dcc0',
      pants: '#3a4a5a',
      apron: '#6a7a6a',
      hat: 'cap',
      hatC: '#2f4a5a',
      beard: '#c8c0b4',
      hair: '#c8c0b4',
    },
    act: 'talk',
    x: 14.32,
    z: -2.12,
    face: 0.785,
    fixed: true,
    lines: ['Fresh fish! It just blinked!', 'Do not ask what kind of fish.', 'The pond gives, the pond takes.'],
  },
  {
    look: { top: '#7a9a5a', trim: '#f0dcb0', skirt: '#c86a8a', apron: '#f0e4d0', hat: 'flowers', hair: '#c87a3a', style: 'long' },
    act: 'talk',
    x: 16.92,
    z: -4.72,
    face: 0.785,
    fixed: true,
    lines: ['A flower for someone you miss?', 'Roses that can stand moonlight!', 'They smell better than most heroes.'],
  },
  // musicians and their audience
  {
    look: {
      top: '#3a7a5a',
      trim: '#e8b648',
      pants: '#8a3a4a',
      hat: 'beret',
      hatC: '#8a3a4a',
      cape: '#2a5a4a',
      hair: '#c8843a',
      style: 'tail',
      item: 'lute',
    },
    act: 'lute',
    x: 4.6,
    z: 1.6,
    face: 0.9,
    fixed: true,
    lines: [
      '♪ The lantern burned, the forest smiled … ♪',
      "♪ … and slime ran down to Lanternheim's tide ♪",
      'Would you like a song? It costs nothing. Almost.',
    ],
  },
  {
    look: { top: '#d87a4a', trim: '#f0dcb0', skirt: '#c84a4a', hair: '#4a2a20', style: 'long', hat: 'flowers' },
    act: 'dance',
    x: 6.3,
    z: 2.7,
    face: -2.2,
    fixed: true,
  },
  {
    look: { top: '#5a6a9a', trim: '#e8dcc0', pants: '#4a4038', hair: '#d8a04a', style: 'short' },
    act: 'dance',
    x: 5.3,
    z: 3.6,
    face: 2.9,
    fixed: true,
  },
  // pigeon lady
  {
    look: { top: '#6a5a7a', trim: '#d8c8a8', skirt: '#4a4460', hat: 'scarf', hatC: '#c8a050', hair: '#d8d4d0', style: 'bun' },
    act: 'feed',
    x: -5.0,
    z: 4.15,
    face: 0.785 + 1.2,
    lines: ['Come along, my little ones.', 'The gray one is called Gustav.', 'Do not run! You scare them!'],
    fixed: true,
  },
  // sparring pupils
  {
    look: { top: '#b8a070', trim: '#7a4a2a', pants: '#5a4a3a', hair: '#7a4a2a', style: 'short', item: 'sword', size: 0.96 },
    act: 'spar',
    x: -8.5,
    z: 13.1,
    face: 1.57,
    fixed: true,
    lines: ['Ouch!', 'That one did not count!'],
  },
  {
    look: { top: '#8a9ab0', trim: '#3a4a6a', pants: '#4a4a54', hair: '#2a2024', style: 'tail', item: 'sword', size: 0.96, skin: '#b87a54' },
    act: 'spar',
    x: -7.25,
    z: 13.1,
    face: -1.57,
    fixed: true,
    lines: ['Keep your guard up!', 'Once more!'],
  },
  // terrace guests
  {
    look: { top: '#8a4a3a', trim: '#d8c080', pants: '#4a3a30', beard: '#d8803a', style: 'bald', item: 'mug', belly: 0.3 },
    act: 'drink',
    x: 15.899999999999999,
    z: -8.9,
    face: 1.57,
    fixed: true,
    lines: LINES.drink,
  },
  {
    look: { top: '#4a6a5a', trim: '#e8dcc0', pants: '#4a4038', hair: '#4a3020', style: 'short', item: 'mug' },
    act: 'drink',
    x: 17.9,
    z: -8.9,
    face: -1.57,
    fixed: true,
    lines: LINES.drink,
  },
  {
    look: { top: '#6a4a8a', trim: '#e8b648', skirt: '#4a3468', hair: '#c84a2a', style: 'long', item: 'mug' },
    act: 'drink',
    x: 16.9,
    z: -9.9,
    face: 0,
    fixed: true,
    lines: LINES.drink,
  },
  {
    look: { top: '#5a5a64', trim: '#a8b0c0', pants: '#3a3438', cape: '#3a3a44', hat: 'hood', hatC: '#4a4a56', item: 'mug' },
    act: 'drink',
    x: 18.8,
    z: -7.2,
    face: 0,
    fixed: true,
    lines: ['…', 'You did not see me.', 'There is another gate. Do not ask me.'],
  },
  // everyday work
  {
    look: {
      top: '#7a8a9a',
      trim: '#e8dcc0',
      skirt: '#5a6a7a',
      apron: '#e8e0d0',
      hat: 'scarf',
      hatC: '#e8e0d0',
      hair: '#7a4a2a',
      item: 'cloth',
    },
    act: 'hang',
    x: -11.25,
    z: 4.15,
    face: -1.57,
    fixed: true,
    lines: ['Nothing ever dries in this fog.', 'Twelve shirts, and every one is brown.'],
  },
  {
    look: {
      top: '#8a7a5a',
      trim: '#5a4a34',
      pants: '#4a4438',
      hat: 'cap',
      hatC: '#6a5a44',
      beard: '#a8a098',
      hair: '#a8a098',
      item: 'broom',
    },
    act: 'sweep',
    x: -2.2,
    z: -8.9,
    face: 0.8,
    fixed: true,
    lines: ['Leaves. Always leaves. Where do they come from?', 'Wipe your feet, hero.'],
  },
  {
    look: { top: '#5a7a8a', trim: '#d8c080', pants: '#4a4a3a', hat: 'straw', hatC: '#c8a860', hair: '#8a6a4a', item: 'rod' },
    act: 'fish',
    x: 8.15,
    z: 14.75,
    y: 0.0,
    face: 0.785,
    fixed: true,
    lines: ['Hush. It is coming.', 'Three hours. One boot.', 'The ducks laugh at me.'],
  },
  {
    look: {
      top: '#4a4a7a',
      trim: '#d9a441',
      skirt: '#3a3a64',
      hat: 'witch',
      hatC: '#3a3a64',
      hair: '#c8a878',
      style: 'braids',
      item: 'book',
      size: 0.92,
    },
    act: 'read',
    x: -4.0,
    z: -12.7,
    face: 0.4,
    fixed: true,
    lines: ['… and then three drops of moonlight.', 'Ylva says I may cast spells when I am fifteen.'],
  },
];
export const WALKERS: Dress[] = [
  { top: '#a85a3a', trim: '#e8dcc0', skirt: '#6a3a2a', apron: '#e8dcc0', hair: '#5a3420', style: 'braids', item: 'basket' },
  {
    top: '#4a6a8a',
    trim: '#d9a441',
    pants: '#3a3a44',
    hair: '#2a2024',
    beard: '#2a2024',
    hat: 'cap',
    hatC: '#7a3a2a',
    item: 'crate',
    belly: 0.1,
  },
  { ...GUARD, item: 'lantern' },
  { top: '#7a4a7a', trim: '#e8c0a0', skirt: '#5a345a', cape: '#8a4a5a', hair: '#e0c078', style: 'long' },
  { top: '#6a7a4a', trim: '#d8c080', pants: '#5a4a34', hat: 'straw', hatC: '#d0a850', beard: '#b87a3a', item: 'bucket' },
  { top: '#c8b48a', trim: '#7a5a3a', pants: '#5a4a3a', hair: '#a85a2a', style: 'curly', skin: '#9a6444', item: 'bread' },
  { top: '#3a3a5a', trim: '#b8b0d8', skirt: '#2a2a48', hat: 'hood', hatC: '#3a3a5a', cape: '#2a2a48', item: 'lantern' },
  { top: '#b88a3a', trim: '#7a2f3a', pants: '#4a3a4a', hat: 'beret', hatC: '#7a2f3a', beard: '#4a2e20', cape: '#7a2f3a', belly: 0.2 },
  { top: '#5a8a8a', trim: '#f0e4d0', skirt: '#3f6a6e', hair: '#1e1a20', style: 'bun', skin: '#7a4e38', item: 'basket' },
  {
    top: '#8a8a7a',
    trim: '#5a4a3a',
    pants: '#4a4a44',
    hair: '#c8c4bc',
    beard: '#c8c4bc',
    hat: 'cap',
    hatC: '#5a5a4a',
    item: 'staff',
    size: 0.94,
  },
];
export const KIDS: Dress[] = [
  { top: '#c84a3a', trim: '#f0dcb0', pants: '#4a4a6a', hair: '#d8a040', style: 'short', size: 0.62 },
  { top: '#5a8ac0', trim: '#f0dcb0', skirt: '#3a6a9a', hair: '#7a3a20', style: 'braids', size: 0.6 },
  { top: '#7aa04a', trim: '#7a4a2a', pants: '#5a4a34', hair: '#2a2024', style: 'curly', skin: '#a87048', size: 0.55 },
];

// ------------------------------------------------------------------ the plan
type Q = [number, number];
export function buildTown(k: Kit, R: number) {
  const I = IRON,
    P = PLANK,
    S = STONE;
  detail.fine = !k.mobile;
  k.tone = dusk;
  const shop = (id: string, door: number, win: number, width: number, awning: [string, string], board: string) => ({
    door,
    win,
    width,
    awning,
    board,
    goods: GOODS[id](),
    sign: SIGN[id](),
  });
  // ---- lawns, beds and sand, read by the ground shader and the grass
  k.lawns.push(
    [-3.6, 12.6, 3.1, 1],
    [-8.0, 12.9, 2.5, 2],
    [9.8, 16.4, 7.0, 1],
    [-17.4, 13.4, 2.4, 1],
    [17.6, 3.6, 4.6, 1],
    [0, 19.4, 4.6, 1],
    [18.6, 11.0, 3.2, 1],
    [-16.4, -15.6, 1.7, 1],
    [14.6, 3.2, 2.4, 1],
  );

  // ================================================== craftsmen's street, on the left
  const smith = house(k, -16.4, -7.1, Math.PI / 2, {
    w: 4.5,
    d: 4.4,
    h: 4.6,
    wall: '#c4b49c',
    stone: '#8a7a74',
    roof: '#5a6070',
    lit: 1,
    dormer: 1,
    shop: shop('smith', 1.4, -0.75, 2.2, ['#5a5f6a', '#c8843a'], '#5a3a28'),
  });
  forge(k);
  smith.add(
    [
      part(cyl(0.3, 0.36, 0.5, 9, [0, 0.25, 0]), '#5b4030', { pat: PAT.BARK }),
      part(box(0.05, 0.62, 0.05, [0.05, 0.7, 0], [0, 0, 0.5]), '#8a6238', P),
      part(box(0.26, 0.16, 0.04, [-0.12, 0.6, 0], [0, 0, 0.5]), '#a8b4c4', I),
    ],
    0.3,
    3.5,
  );
  smith.block(0.3, 3.5, 0.36);

  const armor = house(k, -15.6, 1.7, Math.PI / 2, {
    w: 4.8,
    d: 4.2,
    h: 4.8,
    wall: '#c8b898',
    roof: '#4a6a8e',
    stone: '#7e8492',
    lit: 1,
    dormer: 2,
    shop: shop('armor', 1.35, -0.75, 2.3, ['#a8323a', '#e8dcc0'], '#2f4a6a'),
  });
  for (const [lx, c, t] of [
    [2.3, '#7c8898', '#a8323a'],
    [-2.35, '#a87a34', '#3a5a8a'],
  ] as const) {
    armor.add(suit(c, t), lx, 2.75, { ry: lx > 0 ? -0.3 : 0.3 });
    armor.block(lx, 2.75, 0.32);
  }

  const tailor = house(k, -15.3, 7.0, Math.PI / 2, {
    w: 4.4,
    d: 4.0,
    h: 4.6,
    wall: '#dcc8b8',
    roof: '#94506a',
    beam: '#5a3428',
    lit: 1,
    dormer: 1,
    ivy: true,
    shop: shop('tailor', -1.3, 0.7, 2.1, ['#b84a6a', '#f0e4d0'], '#7a2f4a'),
  });
  tailor.add(bust('#5a8a7a', '#e8dcc0', 0, 1.5), 2.35, 2.6, { ry: -0.3 });
  tailor.block(2.35, 2.6, 0.25);
  // cloth drying between the two houses
  {
    const a: Q = [-13.7, 4.4],
      cols = ['#c85a7a', '#e8dcc0', '#5a8ab0', '#d8a040', '#7a9a5a'];
    for (const x of [-14.0, -11.75]) pole(k, x, a[1], 2.3);
    k.add(part(box(2.25, 0.02, 0.02), '#c8b890'), -12.88, a[1], { y: 2.1 });
    cols.forEach((c, i) => {
      // shirts and sheets, creased where the pegs hold them
      const g = new THREE.PlaneGeometry(0.38, 0.8, 6, 6),
        p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const t = 0.5 - p.getY(j) / 0.8;
        p.setZ(j, Math.sin(p.getX(j) * 15 + i) * 0.04 * t);
        p.setY(j, p.getY(j) - 0.4 - Math.sin((p.getX(j) / 0.38 + 0.5) * Math.PI) * 0.05 * (1 - t));
      }
      g.computeVertexNormals();
      k.add(hang(part(g, c, CLOTH), 0, 1.3), -13.72 + i * 0.42, a[1], { y: 2.1 });
    });
    k.add(
      merge([
        part(cyl(0.3, 0.24, 0.26, 10, [0, 0.13, 0]), '#a8804a', CLOTH),
        part(ball(0.24, [0, 0.26, 0], [1, 0.5, 1]), '#e8dcc0', CLOTH),
      ]),
      -11.0,
      3.5,
    );
    k.block(-11.0, 3.5, 0.3);
  }

  // ================================================== the training yard and its hall
  const hall = house(k, -13.6, 14.0, 0.9, { w: 4.4, d: 3.4, h: 3.2, wall: '#c8b89a', roof: '#5f8560', door: 0, lit: 1 });
  hall.add([part(box(1.2, 1.2, 0.1, [0, 0, 0]), '#4a3020', P), ...SIGN.mentor().map((g) => g.translate(0, 0, 0.09))], 1.35, 1.86, {
    y: 2.45,
    s: 0.8,
  });
  for (const [x, z] of [
    [-10.3, 14.6],
    [-8.9, 15.6],
    [-7.2, 15.9],
  ] as Q[])
    dummy(k, x, z, Math.atan2(-7.6 - x, 12.4 - z));
  target(k, -11.1, 12.1, 1.7);
  k.fence(-9.6, 16.8, -7.9, 17.9);
  k.fence(-7.4, 18.0, -5.0, 18.3);
  rack(k, -11.4, 9.5, 1.57);
  hay(k, -5.2, 16.8, 0.9);
  hay(k, -12.0, 11.4, 0.8, false);

  // ================================================== rune street, along the top
  runeTower(k);
  const staves = house(k, -1.6, -15.8, 0, {
    w: 4.6,
    d: 4.0,
    h: 5.0,
    wall: '#8aa09a',
    roof: '#3f7a7c',
    beam: '#3a2a30',
    tall: 1.45,
    lit: 1,
    dormer: 1,
    ivy: true,
    shop: shop('staves', 1.35, -0.7, 2.2, ['#2f7a7a', '#d8f0e0'], '#234a50'),
  });
  staves.add(
    merge([
      part(cyl(0.24, 0.19, 0.62, 10, [0, 0.31, 0]), '#7a5230', P),
      ...[0, 1, 2, 3].flatMap((i) => {
        const a = i * 1.6,
          x = Math.cos(a) * 0.12,
          z = Math.sin(a) * 0.12;
        return [
          part(cyl(0.02, 0.03, 1.15, 5, [x * 1.8, 0.95, z * 1.8]), '#6b4a2a', P),
          part(
            new THREE.OctahedronGeometry(0.075).scale(0.8, 1.4, 0.8).translate(x * 1.8, 1.58, z * 1.8),
            ['#8ae0ff', '#c08aff', '#ff9a4a', '#8af09a'][i],
            { emis: 1.8, flat: true },
          ),
        ];
      }),
    ]),
    2.25,
    2.55,
  );
  staves.block(2.25, 2.55, 0.3);
  k.crystals(-4.3, -14.6, '#6ad0ff', [0.4, 1.2, 2.2], 5, 0.7);

  const jewel = house(k, 3.9, -15.5, 0, {
    w: 4.4,
    d: 3.8,
    h: 4.8,
    wall: '#cfc6d8',
    roof: '#65589a',
    beam: '#3a2f4a',
    lit: 1,
    dormer: 2,
    shop: shop('jewel', 1.3, -0.7, 2.1, ['#4a3a8a', '#e8b648'], '#33285c'),
  });
  for (const lx of [-2.3, 2.35]) {
    jewel.add([part(cyl(0.24, 0.3, 0.5, 8, [0, 0.25, 0]), '#8a8694', S), part(ball(0.2, [0, 0.62, 0]), '#e8b648', GOLD)], lx, 2.45);
    const [x, z] = jewel.at(lx, 2.45);
    k.leaves.blob(new THREE.Vector3(x, 1.0, z), 0.3, 22, 0.24, '#3c7a4c', 1.4);
    jewel.block(lx, 2.45, 0.3);
  }

  const herbs = house(k, 9.1, -15.2, 0, {
    w: 4.2,
    d: 3.6,
    h: 4.6,
    wall: '#c8c49a',
    roof: '#76864a',
    beam: '#54402a',
    lit: 1,
    ivy: true,
    shop: shop('herbs', -1.25, 0.65, 2.0, ['#5a8a3a', '#f0e8c8'], '#3f5a2a'),
  });
  bed(herbs, -2.55, 2.9, 0.8, 1.5, ['#a86ad0', '#e8e0f0']);
  bed(herbs, 2.75, 2.6, 0.7, 1.3, ['#e8a030', '#d84a3a']);
  cauldron(k, 7.6, -11.4);
  barrel(k, 11.5, -11.4);

  // ================================================== tavern and terrace, on the right
  const tav = house(k, 15.6, -13.0, -0.1, {
    w: 5.6,
    d: 4.2,
    h: 4.4,
    wall: '#d8c49a',
    roof: '#a8563c',
    stone: '#8a7c70',
    lit: 1,
    dormer: 3,
    shop: shop('tavern', -1.5, 0.95, 2.4, ['#8a3a2a', '#e8c878'], '#6a2f24'),
  });
  // the terrace: tables under a string of lanterns, casks against the wall
  table(k, 16.9, -8.9);
  table(k, 18.8, -6.2);
  tav.add(cask(), -2.35, 2.75, { ry: 0.2 });
  tav.block(-2.35, 2.75, 0.6);
  for (const [lx, lz, q] of [
    [2.55, 2.7, 1.15],
    [2.95, 3.25, 1.0],
  ])
    barrel(k, ...tav.at(lx, lz), q);
  for (const [x, z] of [
    [19.0, -8.6],
    [15.2, -9.9],
  ] as Q[])
    pot(k, x, z, k.pick(['#e85a5a', '#e8b040', '#d87ab0']), 1.1);

  // ================================================== the mission gate and the lamp temple behind it
  gate(k);
  temple(k);

  // ================================================== the square
  fountain(k);
  for (const [x, z, a] of [
    [-5.1, 0.2, 0],
    [0.2, -5.4, 1.57],
    [5.3, -1.6, 0],
    [-0.6, 5.7, 1.57],
  ])
    grandLamp(k, x, z, a);
  const sq = new Frame(k, 0, 0, 0);
  bench(sq, -5.05, 4.15, 1.98);
  bench(sq, -4.75, -4.75, 0.785);
  bench(sq, -1.9, 5.5, 2.9);
  // planting against the foot of the steps, with openings towards the gate and both streets
  arcBed(k, 6.35, 2.62, 3.0, ['#b8a8d8', '#8a78c0']);
  arcBed(k, 6.35, 3.26, 3.68, ['#e8d8d0', '#c87a8a']);
  arcBed(k, 6.35, 4.18, 4.6, ['#c87a8a', '#e8d8d0']);
  arcBed(k, 6.35, 4.86, 5.24, ['#8a78c0', '#b8a8d8']);
  steps(k);
  // two strings of lanterns, over the market and the terrace
  pole(k, 6.4, -2.6, 3.3);
  pole(k, 17.4, -7.4, 3.7);
  lights(k, [6.4, 3.2, -2.6], [17.4, 3.6, -7.4], 1.1);
  // ---- the mirror
  mirror(k);

  // ================================================== the market
  // two rows face the viewer with a lane between them
  const m = Math.PI / 4;
  stall(new Frame(k, 8.6, -4.3, m), 0, 0, '#b8403a', 'fruit');
  stall(new Frame(k, 11.1, -6.8, m), 0, 0, '#c89a3a', 'bread');
  stall(new Frame(k, 13.1, -0.9, m), 0, 0, '#3a6a9a', 'fish');
  stall(new Frame(k, 15.7, -3.5, m), 0, 0, '#5a8a4a', 'flowers');
  crate(k, 7.3, -2.2, 0.62, '#d8402f', 0.9);
  barrel(k, 6.9, -2.9, 0.95, '#8ab83a');
  crate(k, 10.6, -5.2, 0.6, '#c8863a', 0.7);
  sack(k, 9.6, -5.9, 1, '#e8dcc0');
  barrel(k, 11.7, 0.5, 1.0, '#7a98b0');
  crate(k, 15.0, -1.9, 0.6, '#8fb0c0', 0.8);
  pot(k, 17.3, -2.6, '#e85a7a', 1.1);
  pot(k, 17.8, -3.3, '#f0d060', 0.9);
  // Falk buys what heroes carry home, close to where they arrive
  const w = new Frame(k, 10.2, 3.9, m);
  wagon(w);
  rug(w, 0.2, 2.5, 2.4, 1.5, '#8a2f3a', '#d9a441');
  w.add(chest(), 1.5, 1.75, { ry: -0.3 });
  w.block(1.5, 1.75, 0.4);
  w.block(3.2, 0.1, 0.7);
  haul(new Frame(k, 7.95, 6.95, m));
  for (const [lx, lz, q, f] of [
    [-3.1, -0.5, 1.05, '#7a6a8a'],
    [-3.7, -0.7, 0.95, '#b08a5a'],
    [-2.6, -0.8, 0.9, '#6a7a4a'],
  ] as const)
    sack(k, ...w.at(lx, lz), q, f);
  crate(k, ...w.at(-4.6, -0.4), 0.6, '#8a5ab0', 0.8);
  hay(k, 14.0, 1.7, 0.7, false);

  // ================================================== garden of the four beds, with a sundial
  const gd = new Frame(k, 16.4, 4.2, m);
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      bed(
        gd,
        a * 1.35,
        b * 1.1,
        1.5,
        0.9,
        k.pick([
          ['#e85a7a', '#f0e0e0'],
          ['#e8b040', '#e87a3a'],
          ['#8a6ad0', '#d8c8f0'],
          ['#5ab0e0', '#e85a8a'],
        ]),
        true,
      );
  gd.add([
    part(
      lathe(
        [
          [0.42, 0],
          [0.42, 0.1],
          [0.3, 0.16],
          [0.17, 0.3],
          [0.15, 0.72],
          [0.3, 0.82],
          [0.34, 0.9],
          [0, 0.9],
        ],
        14,
      ),
      '#98939a',
      S,
    ),
    part(cyl(0.26, 0.26, 0.03, 16, [0, 0.91, 0]), '#d9a441', GOLD),
    part(box(0.02, 0.24, 0.26, [0, 1.0, 0], [0.5, 0, 0]), '#d9a441', GOLD),
  ]);
  gd.block(0, 0, 0.4);
  bench(gd, 0, -2.5);
  bench(gd, -3.0, 0.2, 1.3);

  // ================================================== park, pond and gardens towards the viewer
  k.tree(-3.6, 12.6, 0.95, ['#c98a22', '#b8641c', '#d3a52c', '#a84a24'], 0);
  {
    const o = new Frame(k, -3.6, 12.6, 0),
      g: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      g.push(
        part(box(0.74, 0.07, 0.38, [0, 0.44, 0.92]).rotateY(a), '#8a6238', P),
        part(box(0.08, 0.44, 0.3, [0.36, 0.22, 0.9]).rotateY(a), '#4a3020', P),
      );
    }
    o.add(g);
    k.block(-3.6, 12.6, 1.15);
    k.lamp(-3.6, 2.2, 13.8, 4.5, [1.3, 0.8, 0.35]);
    // paper lanterns hang in the oak
    for (const [x, y, z, c] of [
      [-2.5, 2.7, 13.4, '#ffb45a'],
      [-4.5, 3.0, 13.6, '#ff8a5a'],
      [-3.2, 3.3, 14.0, '#ffd98a'],
      [-2.3, 3.4, 12.4, '#ffb45a'],
      [-5.0, 2.8, 12.6, '#ffd98a'],
    ] as const)
      k.add(
        merge([
          part(ball(0.16, [0, 0, 0], [1, 1.2, 1], 10, 7), c, { pat: PAT.WINDOW, emis: 1.9, wind: 0.5 }),
          part(cyl(0.008, 0.008, 0.7, 4, [0, 0.5, 0]), '#2a2420', { wind: 0.4 }),
        ]),
        x,
        z,
        { y },
      );
  }
  const dock = new Frame(k, 7.2, 13.8, Math.PI / 4);
  pier(dock, 1.9);
  for (let i = 0; i < 4; i++) dock.block(0, 0.1 + i * 0.5, 0.62);
  boat(k, 11.4, 16.0, 0.5);
  k.tree(-1.4, 18.4, 0.72, ['#5c9430', '#6fa040', '#4a8a2e'], 0);
  for (let i = 0; i < 26; i++) {
    // reeds and lilies along the edge
    const a = (i / 26) * 6.283,
      u = Math.cos(a) * POND[2] * 1.03,
      v = Math.sin(a) * POND[3] * 1.06,
      x = POND[0] + (u + v) * Math.SQRT1_2,
      z = POND[1] + (v - u) * Math.SQRT1_2;
    if (Math.hypot(x - 7.9, z - 14.5) < 1.5) continue;
    if (i % 2)
      for (let j = 0; j < 4; j++)
        k.add(
          merge([
            part(cyl(0.012, 0.018, 0.9, 4, [0, 0.45, 0]), '#5a7a34', { wind: 0.6 }),
            part(cyl(0.03, 0.03, 0.17, 5, [0, 0.88, 0]), '#6a4024', { wind: 0.6 }),
          ]),
          x + k.rnd(-0.3, 0.3),
          z + k.rnd(-0.3, 0.3),
          { s: k.rnd(0.7, 1.2), rz: k.rnd(-0.12, 0.12) },
        );
    else k.rock(x + k.rnd(-0.15, 0.15), z + k.rnd(-0.15, 0.15), k.rnd(0.16, 0.34), false);
  }
  for (let i = 0; i < 12; i++) {
    const a = k.R() * 6.28,
      q = 0.45 + k.R() * 0.35,
      u = Math.cos(a) * POND[2] * q,
      v = Math.sin(a) * POND[3] * q,
      x = POND[0] + (u + v) * Math.SQRT1_2,
      z = POND[1] + (v - u) * Math.SQRT1_2,
      g = [part(cyl(0.2, 0.2, 0.015, 9), '#3f7a3a')];
    if (i % 3 === 0)
      for (let j = 0; j < 6; j++)
        g.push(
          part(
            new THREE.ConeGeometry(0.04, 0.13, 4)
              .rotateX(0.7)
              .translate(0, 0.05, 0.05)
              .rotateY(j * 1.05),
            '#f0c8dc',
            { emis: 0.25 },
          ),
        );
    k.raw(merge(g).translate(x, -0.09, z), x, z);
  }
  bench(new Frame(k, 4.3, 14.9, 0.5), 0, 0);
  bench(new Frame(k, -0.6, 15.4, 0.4), 0, 0);
  for (const [x, z] of [
    [2.4, 15.8],
    [-7.9, 7.6],
    [13.6, 10.6],
    [6.0, 10.6],
    [-0.4, 10.2],
    [13.0, -4.9],
    [18.6, 0.9],
    [12.6, 0.9],
  ] as Q[])
    lamp(k, x, z);

  // ================================================== greenery and clutter in the corners
  for (const [x, z, h, r] of [
    [-8.9, -1.6, 2.5, 1.05],
    [6.9, 11.9, 2.1, 0.9],
  ])
    cityTree(k, x, z, h, ['#4a8a2e', '#5c9430', '#3c7a2c'], r);
  const FL = ['#e85a7a', '#e8b040', '#d8d0f0', '#e87a3a', '#9a6ad0'];
  for (const [x, z] of [
    [-13.0, -1.0],
    [-12.7, 4.9],
    [-12.7, 9.0],
    [-8.3, -13.2],
    [1.3, -13.2],
    [6.4, -13.0],
    [-8.9, -14.2],
    [14.4, 9.6],
    [2.4, 14.4],
    [1.4, 9.2],
    [4.4, 9.6],
  ] as Q[])
    pot(k, x, z, k.pick(FL), k.rnd(0.85, 1.15));
  for (const [x, z, s] of [[1.5, -14.3, 0.9]]) barrel(k, x, z, s);
  for (const [x, z, s] of [
    [-13.0, -5.7, 0.55],
    [6.5, -14.2, 0.6],
  ])
    crate(k, x, z, s);
  sign(k, -4.6, -9.3, [
    [0.8, '#7ac0e0'],
    [-0.4, '#c8a878'],
    [2.6, '#c8785a'],
  ]);
  notice(k, -8.8, -5.0, 0.95);
  coop(k);
  handcart(k, 17.4, -0.6, 2.7);

  // ================================================== around the edge
  const front = (a: number) => a > -0.62 && a < 2.2;
  parapet(k, R + 0.45, -0.2, 2.02);
  for (let i = 0; i < 6; i++) {
    const a = 0.02 + i * 0.36;
    lamp(k, Math.cos(a) * (R + 0.5), Math.sin(a) * (R + 0.5), a + 0.6);
  }
  k.ring(
    56,
    R + 1.3,
    R + 3.4,
    0.9,
    (x, z) => k.bush(x, z, k.pick(['#3c7a2c', '#4a8a2e', '#5c9430', '#b8641c'])),
    (x, z) => front(Math.atan2(z, x)),
  );
  k.ring(
    16,
    R + 6,
    R + 15,
    3.2,
    (x, z) => k.tree(x, z, k.rnd(0.7, 1)),
    (x, z) => front(Math.atan2(z, x)) && x + z < 34,
  );
  // shrubs soften the foot of the walls, ferns and flowers the edge of the lawns
  for (const [x, z, q] of [
    [-13.3, -9.6, 0.7],
    [-13.1, -0.7, 0.75],
    [-13.1, 4.6, 0.6],
    [-12.7, 9.9, 0.8],
    [-10.9, 13.4, 0.6],
    [-9.4, -14.6, 0.8],
    [-4.6, -13.6, 0.7],
    [1.2, -13.7, 0.75],
    [6.6, -13.6, 0.7],
    [12.0, -13.2, 0.7],
    [19.2, -10.4, 0.9],
    [19.6, -4.4, 0.8],
    [19.2, 0.6, 0.8],
  ])
    k.bush(x, z, k.pick(['#2f5a38', '#3c6b3a', '#28503c']), q);
  for (const [u, v, r, t] of k.lawns)
    if (t === 1)
      for (let i = 0; i < r * 5; i++) {
        const a = k.R() * 6.283,
          q = r * k.rnd(0.86, 1.0),
          x = u + Math.cos(a) * q,
          z = v + Math.sin(a) * q;
        if (Math.hypot(x, z) > R || k.lawns.some(([p, o, w, c]) => c === 1 && Math.hypot(x - p, z - o) < w * 0.84)) continue;
        if (PATHS.some((p) => Math.hypot(p.x - x, p.z - z) < 1.6)) continue;
        if (i % 3) k.fern(x, z, k.pick(['#3c6b3a', '#4a7a3c', '#2f5a40']), k.rnd(0.5, 0.9));
        else k.leaves.blob(new THREE.Vector3(x, 0.28, z), 0.26, 18, 0.16, k.pick(['#b8a8d8', '#e8d8d0', '#c87a8a', '#d8b060']), 0.8);
      }
  // old trees stand between the roofs
  for (let i = 0; i < (k.mobile ? 0 : 9); i++) {
    const a = 2.5 + i * 0.345;
    if (Math.abs(a - 3.927) < 0.2) continue;
    k.tree(Math.cos(a) * 25.9, Math.sin(a) * 25.9, k.rnd(1.15, 1.4), ['#2f5a38', '#3c6b3a', '#5a6a34', '#8a5a2a'], 0);
  }
  // rows of homes climb away behind the shops
  const roofs = ['#9a5442', '#8a4c42', '#5a6c86', '#7a5a48', '#6c5c80', '#4f726c'],
    walls = ['#d8c8a4', '#cbb890', '#c8a884', '#b8b09a', '#d0b8a8', '#b8c0b8'];
  let n = 0;
  for (const [r, step, off] of [
    [23.1, 0.205, 0],
    [28.6, 0.185, 0.09],
  ])
    for (let a = 2.42 + off; a < 5.62; a += step) {
      const c = Math.abs(a - 3.927);
      if (c < (r < 26 ? 0.28 : 0.22)) continue;
      const x = Math.cos(a) * r + k.rnd(-0.3, 0.3),
        z = Math.sin(a) * r + k.rnd(-0.3, 0.3),
        side = a < 3.927;
      if (Math.hypot(x + 23.6, z + 8) < 3.6) continue;
      house(k, x, z, (side ? 1.571 : 0) + k.rnd(-0.12, 0.12) + (side ? 1 : -1) * Math.max(0, 0.5 - c) * -0.6, {
        w: k.rnd(3.5, 4.3),
        d: k.rnd(3.3, 3.8),
        h: k.rnd(3.8, 5.2) + (r > 26 ? 0.9 : 0),
        wall: walls[n % 6],
        roof: roofs[(n * 5 + 2) % 6],
        brick: n % 6 === 3,
        dormer: n % 3 === 0 ? 1 : 0,
        ivy: n % 4 === 1,
        plain: r > 26,
      });
      n++;
    }
  mill(k);
  for (let i = 0; i < 17; i++) {
    const a = 2.35 + i * 0.2,
      x = Math.cos(a) * 34,
      z = Math.sin(a) * 34,
      g = [part(box(7.2, 6.6, 1.4, [0, 3.1, 0]), '#66687a', BRICK)];
    for (let j = -3; j <= 3; j += 2) g.push(part(box(0.9, 0.9, 1.5, [j * 1.05, 6.7, 0]), '#66687a', BRICK));
    if (i % 4 === 2)
      g.push(
        part(cyl(1.9, 2.1, 9.6, 12, [0, 4.6, 0]), '#70728a', BRICK),
        spire(2.6, 3.8, '#5a6c86', 16).translate(0, 9.4, 0),
        part(box(0.5, 0.9, 0.1, [0, 7.4, 1.95]), '#ffb85a', { pat: PAT.WINDOW, emis: 2 }),
      );
    k.add(merge(g), x, z, { ry: -a + Math.PI / 2 });
  }
  // flames are deeper in colour than the sky, so each lamp makes its own pool
  for (const l of k.lamps)
    if (l.col.x > l.col.y && l.col.y > l.col.z) {
      l.col.set(l.col.x * 1.1, l.col.x * 0.56, l.col.x * 0.17);
      l.r *= 0.92;
    }
}

// ------------------------------------------------------------------ landmarks
/** Three worn steps in an arc between the square and the streets behind it. */
function steps(k: Kit) {
  const g: THREE.BufferGeometry[] = [],
    cs = ['#7b7f88', '#6e737d', '#858890', '#747882'];
  for (let i = 0; i < 3; i++) {
    const r = 7.12 + i * 0.36,
      n = 34 + i * 2;
    for (let j = 0; j < n; j++) {
      const a = 2.42 + ((j + 0.5) / n) * 3.02,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        top = (terrace(Math.cos(a) * 9, Math.sin(a) * 9) * (i + 1)) / 3;
      if (top < 0.03 * (i + 1)) continue;
      g.push(
        part(
          box((r * 3.02) / n - 0.02, 0.5, 0.42)
            .translate(0, top - 0.25 + k.R() * 0.012, 0)
            .rotateY(Math.PI / 2 - a)
            .translate(x, 0, z),
          k.pick(cs),
          STONE,
        ),
      );
    }
  }
  k.raw(merge(g), -5, -5);
}
function forge(k: Kit) {
  const f = new Frame(k, -15.2, -3.1, Math.PI / 2),
    g: THREE.BufferGeometry[] = [
      // hearth and hood
      part(box(1.7, 0.95, 1.3, [0, 0.47, -0.2]), '#6a5a54', BRICK),
      part(box(1.84, 0.12, 1.44, [0, 0.95, -0.2]), '#7a6a62', STONE),
      part(box(1.2, 0.12, 0.84, [0, 1.0, -0.16]), '#ff7a24', { emis: 2.4 }),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        part(
          new THREE.IcosahedronGeometry(0.12).translate(-0.45 + (i % 3) * 0.42, 1.05, -0.36 + Math.floor(i / 3) * 0.36),
          i % 2 ? '#2a2226' : '#ff9a3a',
          { flat: true, emis: i % 2 ? 0 : 1.8 },
        ),
      ),
      part(cyl(0.34, 1.05, 1.0, 4, [0, 0, 0]).rotateY(0.785).translate(0, 2.35, -0.3), '#4a4e5a', IRON),
      part(box(0.6, 2.4, 0.6, [0, 3.9, -0.3]), '#7a6058', BRICK),
      part(box(0.76, 0.14, 0.76, [0, 5.1, -0.3]), '#5a4a46', STONE),
      // bellows
      part(new THREE.ConeGeometry(0.34, 0.9, 8).rotateZ(1.57).scale(1, 0.55, 1).translate(1.35, 0.95, -0.2), '#7a4a2a', { pat: PAT.HIDE }),
      part(box(0.1, 0.8, 0.1, [1.55, 0.45, -0.2]), '#4a3020', PLANK),
    ];
  // open roof on posts
  for (const [x, z] of [
    [-1.75, 1.35],
    [1.75, 1.35],
    [-1.75, -1.3],
    [1.75, -1.3],
  ])
    g.push(part(box(0.16, z > 0 ? 2.7 : 3.4, 0.16, [x, z > 0 ? 1.35 : 1.7, z]), '#4a3020', PLANK));
  g.push(part(box(3.7, 0.14, 0.14, [0, 2.68, 1.35]), '#4a3020', PLANK));
  g.push(
    tiles(
      (u, t, l) => [(u - 0.5) * 4.1, 2.68 + t * 0.95 - 0.08 * Math.sin(u * Math.PI) + l * 0.9, 1.75 - t * 3.3 + l * 0.3],
      11,
      6,
      () => 13,
      '#5a6070',
    ),
  );
  // tools on a rail
  for (let i = 0; i < 6; i++)
    g.push(
      part(box(0.04, 0.5, 0.04, [-1.3 + i * 0.52, 2.3, 1.3]), '#6b4a2a'),
      part(box(0.16, 0.12, 0.08, [-1.3 + i * 0.52, 2.02, 1.3]), '#8a94a2', IRON),
    );
  f.add(g);
  f.block(0, -0.2, 1.05);
  f.block(1.4, -0.2, 0.5);
  k.smokes.push(new THREE.Vector3(...((p) => [p[0], 5.4, p[1]] as [number, number, number])(f.at(0, -0.3))));
  f.lamp(0, 1.5, 0.7, 6.5, [3.0, 1.2, 0.34], 0.16);
  // anvil on its block, in front of the smith
  k.add(
    merge([
      part(cyl(0.32, 0.38, 0.46, 10, [0, 0.23, 0]), '#5b4030', { pat: PAT.BARK }),
      part(torus(0.34, 0.03, [0, 0, 0], 12).rotateX(1.57).translate(0, 0.36, 0), '#3a3e48', IRON),
      part(box(0.42, 0.12, 0.26, [0, 0.52, 0]), '#6a727e', IRON),
      part(box(0.8, 0.2, 0.28, [0, 0.7, 0]), '#8a94a2', IRON),
      part(new THREE.ConeGeometry(0.12, 0.42, 8).rotateZ(-1.57).translate(0.58, 0.72, 0), '#8a94a2', IRON),
      part(box(0.44, 0.035, 0.07, [-0.1, 0.82, 0.02], [0, 0.4, 0]), '#ff8a30', { emis: 2.2 }),
    ]),
    -12.8,
    -3.8,
    { ry: 1.57 },
  );
  k.block(-12.8, -3.8, 0.48);
  // quenching trough, grindstone frame, coal
  k.add(
    merge([
      part(box(1.1, 0.42, 0.5, [0, 0.21, 0]), '#6b4a2a', PLANK),
      part(box(0.98, 0.04, 0.38, [0, 0.38, 0]), '#3f7a8a', { metal: 0.9 }),
      ...[-0.4, 0.4].map((x) => part(box(0.05, 0.44, 0.54, [x, 0.22, 0]), '#3a3e48', IRON)),
    ]),
    -12.8,
    -2.2,
    { ry: 1.45 },
  );
  k.block(-12.8, -2.4, 0.35);
  k.block(-12.8, -1.9, 0.35);
  k.add(
    merge(
      [-0.14, 0.14]
        .map((z) => part(box(0.62, 0.08, 0.07, [0, 0.7, z]), '#5a3a20', PLANK))
        .concat(
          [-1, 1].flatMap((s) =>
            [-0.14, 0.14].map((z) => part(box(0.07, 0.8, 0.07, [s * 0.24, 0.36, z], [0, 0, s * 0.25]), '#5a3a20', PLANK)),
          ),
        ),
    ),
    -12.6,
    -5.6,
    { ry: 0.4 },
  );
  k.block(-12.6, -5.6, 0.45);
  for (let i = 0; i < 14; i++)
    k.add(
      part(new THREE.IcosahedronGeometry(0.16).translate(0, 0.08 + (i % 3) * 0.09, 0), '#22202a', { flat: true, metal: 0.3 }),
      -13.9 + k.rnd(-0.4, 0.4),
      -1.0 + k.rnd(-0.35, 0.35),
      { ry: k.R() * 6 },
    );
  k.block(-13.9, -1.0, 0.55);
}
function suit(c: string, t: string) {
  const M = GOLD;
  return merge([
    part(cyl(0.26, 0.3, 0.12, 10, [0, 0.06, 0]), '#5a3a22', PLANK),
    part(cyl(0.05, 0.05, 1.2, 6, [0, 0.6, 0]), '#6b4a2a', PLANK),
    part(cyl(0.27, 0.19, 0.5, 12, [0, 1.12, 0]).scale(1, 1, 0.8), c, M),
    part(cyl(0.19, 0.3, 0.26, 12, [0, 0.76, 0]).scale(1, 1, 0.8), c, M),
    part(box(0.2, 0.5, 0.03, [0, 0.62, 0.23], [-0.08, 0, 0]), t, CLOTH),
    ...[-1, 1].flatMap((s) => [
      part(ball(0.15, [s * 0.31, 1.32, 0], [1, 0.85, 1]), c, M),
      part(
        torus(0.13, 0.025, [0, 0, 0])
          .rotateX(1.57)
          .translate(s * 0.31, 1.27, 0),
        t,
        CLOTH,
      ),
      part(cyl(0.06, 0.07, 0.4, 8, [s * 0.35, 1.04, 0]), c, M),
    ]),
    part(ball(0.17, [0, 1.62, 0], [1, 1.12, 1], 12, 8), c, M),
    part(box(0.24, 0.045, 0.1, [0, 1.62, 0.13]), '#14161c'),
    ...[0, 1, 2, 3].map((i) => part(ball(0.06, [0, 1.84 - i * 0.05, -0.02 - i * 0.07]), t, CLOTH)),
    part(cyl(0.3, 0.3, 0.05, 14, [0, 0, 0]).rotateX(1.4).translate(0.12, 0.42, 0.36), t),
    part(torus(0.3, 0.03, [0, 0, 0], 16).rotateX(-0.17).translate(0.12, 0.42, 0.38), c, M),
    part(ball(0.07, [0.12, 0.43, 0.4]), c, M),
  ]);
}
function dummy(k: Kit, x: number, z: number, ry: number) {
  k.add(
    merge([
      part(cyl(0.06, 0.08, 1.5, 7, [0, 0.75, 0]), '#5a3a20', PLANK),
      part(cyl(0.24, 0.2, 0.62, 10, [0, 1.05, 0]), '#c8a860', { pat: PAT.HIDE }),
      part(box(1.1, 0.09, 0.09, [0, 1.22, 0]), '#5a3a20', PLANK),
      part(ball(0.17, [0, 1.56, 0]), '#d8b870', { pat: PAT.HIDE }),
      part(cyl(0.21, 0.24, 0.1, 9, [0, 1.68, 0]), '#5a4a44', IRON),
      ...[0.85, 1.05, 1.28].map((y) => part(torus(0.235, 0.022, [0, 0, 0], 12).rotateX(1.57).translate(0, y, 0), '#7a4a2a')),
      part(cyl(0.24, 0.24, 0.04, 12, [0, 0, 0]).rotateX(1.57).translate(-0.42, 1.1, 0.1), '#a8323a', PLANK),
      part(cyl(0.1, 0.1, 0.06, 10, [0, 0, 0]).rotateX(1.57).translate(-0.42, 1.1, 0.11), '#d9a441', GOLD),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.34);
}
function target(k: Kit, x: number, z: number, ry: number) {
  const g = [
    part(box(0.09, 1.7, 0.09, [-0.4, 0.8, -0.1], [0.1, 0, 0]), '#5a3a20', PLANK),
    part(box(0.09, 1.7, 0.09, [0.4, 0.8, -0.1], [0.1, 0, 0]), '#5a3a20', PLANK),
  ];
  [
    [0.56, '#d8c08a'],
    [0.44, '#c83a3a'],
    [0.31, '#e8e0d0'],
    [0.17, '#c83a3a'],
    [0.07, '#ffd05a'],
  ].forEach(([r, c], i) =>
    g.push(
      part(
        cyl(r as number, r as number, 0.12, 18, [0, 0, 0])
          .rotateX(1.57 - 0.1)
          .translate(0, 1.1, 0.02 + i * 0.012),
        c as string,
        i ? {} : { pat: PAT.HIDE },
      ),
    ),
  );
  for (const [a, b] of [
    [0.1, 1.2],
    [-0.2, 0.95],
    [0.05, 1.05],
  ])
    g.push(
      part(cyl(0.012, 0.012, 0.5, 4, [0, 0, 0]).rotateX(1.5).translate(a, b, 0.32), '#8a6238'),
      part(box(0.07, 0.07, 0.1, [a, b + 0.02, 0.54]), '#e8e0d0'),
    );
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 0.5);
}
function rack(k: Kit, x: number, z: number, ry: number) {
  k.add(
    merge([
      part(box(1.8, 0.08, 0.1, [0, 1.05, 0]), '#5a3a20', PLANK),
      part(box(1.8, 0.08, 0.3, [0, 0.12, 0]), '#5a3a20', PLANK),
      ...[-0.86, 0.86].map((q) => part(box(0.1, 1.3, 0.12, [q, 0.65, 0]), '#5a3a20', PLANK)),
      ...[-0.6, -0.3, 0, 0.3, 0.6].flatMap((q, i) =>
        i % 2
          ? [
              part(cyl(0.02, 0.02, 1.8, 5, [q, 0.95, 0.06]), '#8a6238', PLANK),
              part(new THREE.ConeGeometry(0.06, 0.24, 4).translate(q, 1.95, 0.06), '#c9d6e6', GOLD),
            ]
          : [
              part(box(0.08, 0.85, 0.03, [q, 0.62, 0.08]), '#b08a54', PLANK),
              part(box(0.26, 0.05, 0.06, [q, 1.12, 0.08]), '#7a5230', PLANK),
              part(box(0.05, 0.18, 0.05, [q, 1.24, 0.08]), '#4a3020'),
            ],
      ),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x - 0.2, z + 0.4, 0.4);
  k.block(x + 0.2, z - 0.4, 0.4);
}
function runeTower(k: Kit) {
  const x = -6.9,
    z = -16.4,
    g: THREE.BufferGeometry[] = [],
    c = '#7f7a94',
    r8 = (a: number, b: number, h: number, y: number, col: string, o = BRICK) =>
      g.push(part(new THREE.CylinderGeometry(a, b, h, 8).rotateY(0.3927).translate(0, y, 0), col, o));
  r8(2.1, 2.3, 0.6, 0.25, '#66627a');
  r8(1.8, 1.95, 4.4, 2.6, c);
  r8(2.1, 1.85, 0.4, 4.9, '#66627a', STONE);
  r8(1.62, 1.7, 2.6, 6.2, c);
  r8(1.95, 1.6, 0.35, 7.5, '#66627a', STONE);
  g.push(spire(2.4, 4.3, '#7450a8', 24, 24, 0.5).translate(0, 7.6, 0), part(ball(0.16, [0.5, 11.9, 0]), '#d9a441', GOLD));
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785,
      s = Math.sin(a),
      q = Math.cos(a);
    if (i)
      g.push(
        part(
          box(0.16, 0.5, 0.05)
            .rotateY(a)
            .translate(s * 1.8, 2.6, q * 1.8),
          '#b08aff',
          { pat: PAT.RUNE, emis: 1.7 },
        ),
      );
    g.push(
      part(
        box(0.5, 1.0, 0.08)
          .rotateY(a)
          .translate(s * 1.56, 6.2, q * 1.56),
        '#d0a0ff',
        { pat: PAT.WINDOW, emis: 1.7 },
      ),
      part(
        box(0.64, 0.1, 0.16)
          .rotateY(a)
          .translate(s * 1.58, 6.75, q * 1.58),
        '#3a2f4a',
        PLANK,
      ),
    );
    g.push(
      part(
        box(0.2, 4.4, 0.2)
          .rotateY(a + 0.3927)
          .translate(Math.sin(a + 0.3927) * 1.9, 2.6, Math.cos(a + 0.3927) * 1.9),
        '#66627a',
        STONE,
      ),
    );
  }
  // arched door with a rune over it
  g.push(
    part(box(1.0, 1.7, 0.16, [0, 1.25, 1.84]), '#4a2e5a', PLANK),
    part(cyl(0.5, 0.5, 0.16, 14, [0, 0, 0]).rotateX(1.57).translate(0, 2.1, 1.84), '#4a2e5a', PLANK),
    part(torus(0.58, 0.1, [0, 2.1, 1.9], 18), '#66627a', STONE),
    ...[-1, 1].map((s) => part(box(0.18, 1.8, 0.22, [s * 0.58, 1.2, 1.88]), '#66627a', STONE)),
    part(new THREE.OctahedronGeometry(0.2).translate(0, 3.1, 1.86), '#c08aff', { emis: 2.2, flat: true }),
    part(torus(0.36, 0.04, [0, 3.1, 1.86], 18), '#d9a441', GOLD),
    part(cyl(1.1, 1.3, 0.16, 14, [0, 0.08, 2.3]), '#6a6678', STONE),
  );
  k.add(merge(g), x, z);
  k.block(x, z, 2.1);
  k.lamp(x, 2.4, z + 2.8, 4.2, [0.8, 0.5, 1.5], 0.1);
  k.crystals(-9.2, -15.0, '#b06aff', [1.2, 0.5, 2.3], 6, 0.9);
  // telescope and star chart outside
  k.add(
    merge([
      ...[0, 1, 2].map((i) =>
        part(
          cyl(0.025, 0.03, 1.1, 5, [0, 0, 0])
            .rotateX(0.35)
            .translate(0, 0.5, 0.2)
            .rotateY(i * 2.09),
          '#5a3a20',
          PLANK,
        ),
      ),
      part(cyl(0.09, 0.13, 1.1, 10, [0, 0, 0]).rotateX(0.9).translate(0, 1.2, 0), '#d9a441', GOLD),
      part(cyl(0.14, 0.14, 0.08, 10, [0, 0, 0]).rotateX(0.9).translate(0, 1.52, 0.4), '#3a2f4a'),
    ]),
    -5.0,
    -13.6,
    { ry: 0.6 },
  );
  k.block(-5.0, -13.6, 0.4);
}
function cauldron(k: Kit, x: number, z: number) {
  k.add(
    merge([
      part(ball(0.42, [0, 0.55, 0], [1, 0.9, 1], 14, 9), '#2b2e36', IRON),
      part(torus(0.36, 0.05, [0, 0, 0], 16).rotateX(1.57).translate(0, 0.86, 0), '#3a3e48', IRON),
      part(cyl(0.33, 0.33, 0.03, 14, [0, 0.86, 0]), '#5af07a', { emis: 1.5 }),
      ...[0, 1, 2].map((i) =>
        part(
          cyl(0.035, 0.035, 1.9, 5, [0, 0, 0])
            .rotateX(0.42)
            .translate(0, 0.85, 0.42)
            .rotateY(i * 2.09 + 0.5),
          '#5a3a20',
          PLANK,
        ),
      ),
      part(box(0.02, 0.7, 0.02, [0, 1.35, 0]), '#2b2e36', IRON),
      ...[0, 1, 2, 3].map((i) =>
        part(
          cyl(0.05, 0.05, 0.6, 6, [0, 0, 0])
            .rotateZ(1.57)
            .rotateY(i * 0.785)
            .translate(0, 0.07, 0),
          '#4a3020',
          { pat: PAT.BARK },
        ),
      ),
      part(new THREE.ConeGeometry(0.2, 0.24, 6).translate(0, 0.16, 0), '#ff8a2a', { emis: 2.4 }),
    ]),
    x,
    z,
  );
  k.block(x, z, 0.62);
  k.lamp(x, 1.2, z + 0.3, 3.8, [0.7, 1.9, 0.7], 0.12);
}
function gate(k: Kit) {
  const f = new Frame(k, -13.4, -13.4, Math.PI / 4);
  const S = STONE,
    cs = ['#7a8092', '#6c7284', '#868c9c', '#737a8c'],
    g: THREE.BufferGeometry[] = [];
  // three broad steps, each laid in slabs with a worn front edge
  for (let i = 0; i < 3; i++) {
    const w = 6.6 - i * 0.8,
      d = 4.6 - i * 0.8,
      y = 0.06 + i * 0.17,
      z0 = 0.25 - i * 0.1,
      n = 7 - i;
    g.push(part(box(w - 0.5, 0.2, d - 0.5, [0, y, z0]), cs[1], S));
    for (let q = 0; q < n; q++) {
      const x = ((q + 0.5) / n - 0.5) * w;
      g.push(part(box(w / n - 0.025, 0.2, 0.7, [x, y + k.R() * 0.015, z0 + d / 2 - 0.35]), k.pick(cs), S));
    }
    for (const e of [-1, 1])
      for (let q = 0; q < 5; q++)
        g.push(
          part(box(0.7, 0.2, (d - 0.7) / 5 - 0.025, [e * (w / 2 - 0.35), y, z0 - d / 2 + ((q + 0.5) * (d - 0.7)) / 5]), k.pick(cs), S),
        );
  }
  // runes set into the top step
  for (let i = 0; i < 9; i++)
    g.push(part(box(0.1, 0.03, 0.26, [-1.6 + i * 0.4, 0.51, 1.55], [0, (i % 3) * 0.5 - 0.5, 0]), '#7ad0ff', { pat: PAT.RUNE, emis: 1.5 }));
  // the ring of the gate: carved stones round a disc of light
  const cy = 2.75,
    disc = part(new THREE.CircleGeometry(1.66, 36), '#3a9ae8', { pat: PAT.PORTAL }),
    dp = disc.attributes.position,
    dm = disc.attributes.aMat;
  for (let i = 0; i < dp.count; i++) dm.setXY(i, dp.getX(i) / 1.66, dp.getY(i) / 1.66);
  g.push(disc.translate(0, cy, 0.05));
  for (let i = 0; i < 20; i++) {
    const a = i * 0.31416 + 0.157,
      big = i % 5 === 2;
    g.push(
      part(
        box(0.58 + (big ? 0.12 : 0), 0.62, 0.72 + (big ? 0.12 : 0))
          .translate(1.98, 0, 0)
          .rotateZ(a)
          .translate(0, cy, 0),
        big ? '#9aa0b2' : k.pick(cs),
        S,
      ),
      part(
        box(0.24, 0.1, 0.05)
          .translate(1.98, 0, big ? 0.43 : 0.37)
          .rotateZ(a)
          .translate(0, cy, 0),
        '#7ad0ff',
        { pat: PAT.RUNE, emis: 1.7 },
      ),
    );
  }
  g.push(
    part(torus(1.69, 0.05, [0, cy, 0.3], 40), '#d9a441', GOLD),
    part(torus(2.27, 0.05, [0, cy, 0.3], 40), '#d9a441', GOLD),
    // keystone with the town's flame
    part(box(0.62, 0.86, 0.92, [0, cy + 2.2, 0]), '#9aa0b2', S),
    part(new THREE.OctahedronGeometry(0.2).scale(0.8, 1.35, 0.5).translate(0, cy + 2.22, 0.48), '#ffd98a', { emis: 2.2, flat: true }),
    part(torus(0.3, 0.035, [0, cy + 2.22, 0.48], 22), '#d9a441', GOLD),
  );
  // shoulders carry the ring, and a pair of columns with blue fire flanks it
  for (const s of [-1, 1]) {
    g.push(
      part(box(0.9, 0.95, 1.0, [s * 1.75, 0.95, 0]), '#737a8c', S),
      part(box(1.04, 0.14, 1.12, [s * 1.75, 1.46, 0]), '#9aa0b2', S),
      part(box(0.9, 0.42, 0.9, [s * 2.85, 0.5, 0.5]), '#737a8c', S),
      part(
        lathe(
          [
            [0.4, 0.7],
            [0.4, 0.8],
            [0.3, 0.88],
            [0.34, 0.98],
            [0.27, 1.06],
            [0.24, 2.7],
            [0.3, 2.76],
            [0.26, 2.84],
            [0.42, 3.0],
            [0.42, 3.1],
          ],
          14,
        ).translate(s * 2.85, 0, 0.5),
        '#868c9c',
        S,
      ),
      part(
        lathe(
          [
            [0.1, 3.1],
            [0.16, 3.16],
            [0.38, 3.36],
            [0.4, 3.42],
          ],
          14,
        ).translate(s * 2.85, 0, 0.5),
        '#2b2e36',
        IRON,
      ),
      ...[0, 1, 2].map((i) =>
        part(
          new THREE.ConeGeometry(0.2 - i * 0.05, 0.6 - i * 0.1, 7).translate(
            s * 2.85 + (i - 1) * 0.13,
            3.7 - (i % 2) * 0.06,
            0.5 + (i - 1) * 0.05,
          ),
          '#7ad0ff',
          { emis: 2.0 },
        ),
      ),
      ...[0, 1, 2].map((i) => part(box(0.1, 0.24, 0.05, [s * 2.85, 1.4 + i * 0.45, 0.76]), '#7ad0ff', { pat: PAT.RUNE, emis: 1.6 })),
    );
  }
  f.add(g);
  f.block(0, 0, 2.2);
  f.block(2.85, 0.5, 0.6);
  f.block(-2.85, 0.5, 0.6);
  f.lamp(0, 2.4, 1.8, 6.5, [0.22, 0.75, 1.5], 0.12);
  // banners and lamps line the avenue from the square
  for (const [d, col] of [
    [1.6, '#2f5a9a'],
    [4.6, '#a8323a'],
  ] as const)
    for (const s of [-1, 1]) banner(k, ...f.at(s * (2.5 + d * 0.05), 3.6 + d), s * -0.35 + 0.785, col, 3.7);
  for (const s of [-1, 1]) grandLamp(k, ...f.at(s * 2.7, 6.7), 0.785);
}
function temple(k: Kit) {
  // the hall of the last light, seen between the arch and the roofs
  const f = new Frame(k, -20.6, -20.6, Math.PI / 4),
    c = '#8d889c',
    g: THREE.BufferGeometry[] = [part(box(9.4, 7.4, 5, [0, 3.7, -2]), c, BRICK), part(box(9.8, 0.4, 5.4, [0, 7.5, -2]), '#6d697e', STONE)];
  for (let i = 0; i < 4; i++) g.push(part(box(9.6 - i * 0.5, 0.26, 2.2 - i * 0.4, [0, 0.12 + i * 0.24, 1.6 - i * 0.2]), '#77738a', STONE));
  for (const x of [-3.9, -2.3, 2.3, 3.9])
    g.push(
      part(cyl(0.3, 0.38, 5.4, 10, [x, 3.7, 1.3]), '#a09cb0', STONE),
      part(box(0.9, 0.3, 0.9, [x, 6.5, 1.3]), '#8d889c', STONE),
      part(box(0.9, 0.3, 0.9, [x, 1.1, 1.3]), '#8d889c', STONE),
    );
  for (const x of [-3.1, 3.1])
    g.push(
      part(box(0.7, 3.4, 0.1, [x, 3.9, 0.54]), '#ffb85a', { pat: PAT.WINDOW, emis: 1.9 }),
      part(cyl(0.35, 0.35, 0.1, 12, [0, 0, 0]).rotateX(1.57).translate(x, 5.6, 0.54), '#ffb85a', { pat: PAT.WINDOW, emis: 1.9 }),
    );
  g.push(
    part(box(2.0, 3.6, 0.12, [0, 2.9, 0.54]), '#ffd08a', { pat: PAT.WINDOW, emis: 1.7 }),
    part(torus(1.05, 0.2, [0, 4.7, 0.6], 20), '#6d697e', STONE),
    part(cyl(0.95, 0.95, 0.12, 20, [0, 0, 0]).rotateX(1.57).translate(0, 4.7, 0.54), '#ffd08a', { pat: PAT.WINDOW, emis: 2.1 }),
    part(box(9.4, 0.5, 1.7, [0, 6.9, 1.0]), '#8d889c', STONE),
    part(cyl(1.6, 1.9, 5, 10, [0, 10, -2]), c, BRICK),
    part(cyl(1.3, 1.3, 2.2, 10, [0, 13.4, -2]), '#ffd98a', { pat: PAT.WINDOW, emis: 2.4 }),
    spire(2.3, 3.4, '#5a7898', 20).translate(0, 14.4, -2),
  );
  for (let i = 0; i < 8; i++)
    g.push(
      part(
        box(0.09, 3.4, 0.05)
          .rotateZ(i * 0.393)
          .scale(0.6, 0.6, 1)
          .translate(0, 4.7, 0.66),
        '#6d697e',
        STONE,
      ),
    );
  f.add(g, 0, 0, { y: -0.4 });
  f.lamp(0, 3, 2.6, 8, [2.4, 1.5, 0.65], 0.04);
}
function mirror(k: Kit) {
  const f = new Frame(k, 2.6, 9.5, 0.6);
  f.add([
    // a round dais of wedge stones, with a gold line let into it
    ...Array.from({ length: 14 }, (_, i) =>
      part(
        box(0.6, 0.18, 0.5)
          .translate(0, 0.08, 1.22)
          .rotateY(i * 0.4488),
        k.pick(['#5a586c', '#66637a', '#4f4d60']),
        STONE,
      ),
    ),
    part(
      lathe(
        [
          [1.1, 0.1],
          [1.1, 0.26],
          [1.04, 0.31],
          [0, 0.31],
        ],
        24,
      ),
      '#66637a',
      STONE,
    ),
    part(torus(0.86, 0.025, [0, 0, 0], 28).rotateX(1.571).translate(0, 0.31, 0), '#d9a441', GOLD),
    part(cyl(0.72, 0.72, 0.16, 22, [0, 0, 0]).rotateX(1.57).scale(1, 1.5, 1).translate(0, 1.62, 0), '#5a3a6a', STONE),
    part(cyl(0.6, 0.6, 0.2, 22, [0, 0, 0]).rotateX(1.57).scale(1, 1.5, 1).translate(0, 1.62, 0.01), '#3f5880', { metal: 0.9 }),
    part(torus(0.68, 0.075, [0, 0, 0.1], 26).scale(1, 1.5, 1).translate(0, 1.62, 0), '#d9a441', GOLD),
    part(new THREE.OctahedronGeometry(0.16).translate(0, 2.78, 0.06), '#ff7ad0', { emis: 2.2, flat: true }),
    ...[-1, 1].flatMap((s) => [
      part(torus(0.2, 0.05, [s * 0.36, 2.66, 0.04], 12), '#d9a441', GOLD),
      part(box(0.14, 0.5, 0.3, [s * 0.62, 0.5, 0], [0, 0, s * 0.35]), '#d9a441', GOLD),
      part(cyl(0.05, 0.06, 0.34, 7, [s * 0.98, 0.42, 0.35]), '#e8dcc0'),
      part(new THREE.ConeGeometry(0.035, 0.13, 5).translate(s * 0.98, 0.66, 0.35), '#ffb0e0', { emis: 3 }),
    ]),
  ]);
  f.block(0, 0, 0.95);
  f.lamp(0, 1.7, 1.1, 4.0, [0.9, 0.5, 1.15]);
}
/** Great cask lying on a cradle, with a tap. */
function cask() {
  return merge([
    part(
      lathe(
        [
          [0, -0.6],
          [0.44, -0.6],
          [0.47, -0.56],
          [0.55, 0],
          [0.47, 0.56],
          [0.44, 0.6],
          [0.41, 0.56],
          [0, 0.56],
        ],
        20,
      )
        .rotateX(Math.PI / 2)
        .translate(0, 0.72, 0),
      '#8a5c36',
      PLANK,
    ),
    ...[-0.5, -0.24, 0.24, 0.5].map((z) => part(torus(0.47 + 0.075 * (1 - Math.abs(z) * 1.7), 0.025, [0, 0.72, z], 22), '#3a3e48', IRON)),
    ...[-0.35, 0.35].map((z) => part(box(0.95, 0.26, 0.14, [0, 0.13, z]), '#4a3020', PLANK)),
    part(cyl(0.03, 0.03, 0.2, 7).rotateX(1.571).translate(0, 0.5, 0.66), '#d9a441', GOLD),
    part(box(0.12, 0.03, 0.03, [0, 0.56, 0.72]), '#d9a441', GOLD),
  ]);
}
function chest() {
  return merge([
    part(box(0.8, 0.4, 0.5, [0, 0.2, 0]), '#7a4a2a', PLANK),
    part(cyl(0.25, 0.25, 0.8, 12, [0, 0, 0]).rotateZ(1.57).rotateX(-0.9).translate(0, 0.52, -0.2), '#8a5a34', PLANK),
    ...[-0.3, 0.3].map((x) => part(box(0.07, 0.44, 0.54, [x, 0.2, 0]), '#d9a441', GOLD)),
    part(box(0.7, 0.05, 0.4, [0, 0.41, 0.02]), '#ffd05a', { emis: 0.7 }),
    ...[0, 1, 2, 3, 4].map((i) =>
      part(
        new THREE.OctahedronGeometry(0.06).translate(-0.24 + i * 0.12, 0.47, 0.06 - (i % 2) * 0.1),
        ['#ff5a7a', '#5ad0ff', '#7af08a', '#ffd05a', '#c08aff'][i],
        { emis: 1.1, flat: true },
      ),
    ),
  ]);
}
function notice(k: Kit, x: number, z: number, ry: number) {
  k.add(
    merge([
      part(box(1.9, 1.2, 0.1, [0, 1.4, 0]), '#7a5230', PLANK),
      ...[-1, 1].map((s) =>
        tiles(
          (u, t, l) => [(u - 0.5) * 2.3, 2.06 + t * 0.36 + l * 0.7, s * (0.42 * (1 - t) + l * 0.6) + 0.04],
          3,
          3,
          () => 8,
          '#9a5442',
        ),
      ),
      ...[-0.95, 0.95].map((q) => part(box(0.12, 2.2, 0.12, [q, 1.1, 0]), '#4a3020', PLANK)),
      ...(
        [
          [-0.62, 1.6, '#e8dcc0', 0.05],
          [-0.16, 1.68, '#d8c49a', -0.08],
          [0.34, 1.52, '#e8dcc0', 0.03],
          [-0.5, 1.12, '#c8a884', -0.05],
          [0.08, 1.16, '#e8dcc0', 0.1],
          [0.66, 1.1, '#d8b0a0', -0.1],
        ] as [number, number, string, number][]
      ).flatMap(([a, b, c, r]) => [
        part(box(0.36, 0.42, 0.03, [0, 0, 0], [0, 0, r]).translate(a, b, 0.07), c),
        part(ball(0.03, [a, b + 0.16, 0.1]), '#c83a3a'),
        part(box(0.22, 0.025, 0.02, [a, b, 0.09]), '#5a4a44'),
        part(box(0.22, 0.025, 0.02, [a, b - 0.08, 0.09]), '#5a4a44'),
      ]),
    ]),
    x,
    z,
    { ry },
  );
  k.block(x, z, 0.75);
}
function coop(k: Kit) {
  const f = new Frame(k, -18.6, 12.4, 0.9);
  f.add([
    part(box(1.5, 0.8, 1.0, [0, 0.8, 0]), '#a8623a', PLANK),
    ...[-1, 1].map((s) =>
      tiles(
        (u, t, l) => [(u - 0.5) * 1.8, 1.18 + t * 0.6 + l * 0.7, s * (0.72 * (1 - t) + l * 0.6)],
        4,
        2,
        () => 6,
        '#8a5c48',
      ),
    ),
    ...[-0.6, 0.6].flatMap((x) => [-0.4, 0.4].map((z) => part(box(0.1, 0.5, 0.1, [x, 0.22, z]), '#4a3020', PLANK))),
    part(cyl(0.2, 0.2, 0.05, 12, [0, 0, 0]).rotateX(1.57).translate(-0.3, 0.8, 0.51), '#1e1618'),
    part(box(0.34, 0.05, 1.0, [-0.3, 0.32, 0.95], [0.55, 0, 0]), '#8a6238', PLANK),
  ]);
  f.wall(0, 0, 0.85, 0.6);
  for (const [x, z] of [
    [-16.0, 12.4],
    [-16.4, 14.6],
  ] as Q[])
    k.block(x, z, 0.1);
  // wattle fence
  for (let i = 0; i < 9; i++) {
    const x = -15.7 - i * 0.12,
      z = 12.0 + i * 0.34;
    if (i === 3 || i === 4) continue;
    k.add(
      merge([
        part(cyl(0.035, 0.045, 0.75, 5, [0, 0.36, 0]), '#6b4a2a', PLANK),
        ...[0.2, 0.42, 0.6].map((y) => part(box(0.05, 0.06, 0.38, [0, y, 0.17]), '#8a6238', PLANK)),
      ]),
      x,
      z,
      { ry: -0.34 },
    );
    k.block(x, z, 0.14);
  }
}
function handcart(k: Kit, x: number, z: number, ry: number) {
  const g = [
    part(box(1.3, 0.1, 0.8, [0, 0.55, 0]), '#7a5230', PLANK),
    ...[-1, 1].flatMap((s) => {
      const w = [
        part(torus(0.36, 0.05, [0, 0, 0], 14), '#4a3020', PLANK),
        ...[0, 1, 2].map((i) => part(box(0.68, 0.05, 0.04, [0, 0, 0], [0, 0, i * 1.047]), '#8a6238', PLANK)),
      ];
      return [
        part(box(1.3, 0.26, 0.06, [0, 0.7, s * 0.4]), '#8a6238', PLANK),
        merge(w).translate(0, 0.38, s * 0.48),
        part(box(1.1, 0.06, 0.06, [1.0, 0.5, s * 0.3], [0, 0, -0.18]), '#5a3a20', PLANK),
      ];
    }),
    ...[0, 1, 2].map((i) =>
      part(
        cyl(0.12, 0.12, 0.95, 8, [0, 0, 0])
          .rotateZ(1.57)
          .translate(0, 0.74 + (i > 1 ? 0.2 : 0), i > 1 ? 0 : -0.16 + i * 0.32),
        '#6a4a30',
        { pat: PAT.BARK },
      ),
    ),
  ];
  k.add(merge(g), x, z, { ry });
  k.block(x, z, 0.7);
}
function mill(k: Kit) {
  const x = -23.6,
    z = -8.2;
  k.add(
    merge([
      part(cyl(1.7, 2.3, 7.4, 10, [0, 3.6, 0]), '#c8bca4', { pat: PAT.PLASTER }),
      part(cyl(1.95, 1.7, 0.3, 10, [0, 7.3, 0]), '#5a3a20', PLANK),
      spire(2.2, 2.3, '#9a5442', 16).translate(0, 7.4, 0),
      ...[1.6, 4.2].map((y) => part(box(0.1, 0.8, 0.55, [2.12 - y * 0.075, y, 0.3]), '#ffb85a', { pat: PAT.WINDOW, emis: 1.8 })),
      part(cyl(0.12, 0.12, 1.0, 8, [0, 0, 0]).rotateZ(1.57).translate(1.8, 7.3, 0), '#4a3020', PLANK),
    ]),
    x,
    z,
    { ry: -0.45 },
  );
}
