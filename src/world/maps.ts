import type { Grade } from '../engine/pipeline';
import { PAT } from '../engine/util';
import type { Kit } from './kit';
import type { TerrainDef } from './terrain';
import type { GateLook } from './gate';
import { TITLE_MAP } from './title';
import { buildTown, POND } from './town';
import { buildAvgrunn, buildGloed, buildGrav, buildSol, buildSopp, ROAD } from './wilds';
import { wild, type Journey } from './zones';

export type MapId = 'title' | 'town' | 'sol' | 'sopp' | 'grav' | 'gloed' | 'avgrunn';
type C3 = [number, number, number];
export interface Look {
  sun: C3;
  sunCol: C3;
  hi: C3;
  lo: C3;
  fog: C3;
  fogR: C3;
  sky: [string, string];
  env: [string, string];
  grass: C3 | [string, string, string];
  dirt: [string, string];
  stone: [string, string];
  /** Fallen leaves. */
  fall?: [string, string];
  moss: string;
  water: [string, string];
  ground: number;
  fluid: number;
  wet: number;
  moist: number;
  glow: C3;
  grade: Grade;
  heroLight: number;
  flowers: [string, string, string];
  flowerGlow: number;
  canopy: number;
  /** Cloud shade, ground mist, mist height, fallen leaves */
  mood?: [number, number, number, number];
}
export interface MapDef {
  id: MapId;
  name: string;
  sub: string;
  story: string;
  boss: string;
  bossName: string;
  bossSub: string;
  hint: string;
  lvl: number;
  /** The road to the boss. The town has none. */
  journey?: Journey;
  gate?: GateLook;
  /** kind, weight, first wave it may appear in */
  foes: [string, number, number][];
  terrain: TerrainDef;
  look: Look;
  grass: number;
  ambient: 'pollen' | 'spore' | 'mist' | 'ember' | 'void' | 'town' | 'title';
  music: number;
  colour: string;
  build(k: Kit, R: number): void;
}

const GRASS = {
  sol: ['#203f24', '#517a26', '#73842a'],
  sopp: ['#17332f', '#24514a', '#4a5a34'],
  grav: ['#1a2a30', '#2c4043', '#4a5148'],
  ash: ['#2a2020', '#3a2a24', '#4a3226'],
  void: ['#120f1c', '#1c1630', '#2a1e44'],
} as Record<string, [string, string, string]>;

export const MAPS: Record<MapId, MapDef> = {
  title: TITLE_MAP,
  town: {
    id: 'town',
    name: 'Lyktheim',
    sub: 'Den siste lysende byen',
    story: '',
    boss: '',
    bossName: '',
    bossSub: '',
    hint: '',
    lvl: 1,
    foes: [],
    colour: '#ffcf7a',
    terrain: { seed: 3, arena: 21, basins: [[POND[0], POND[1], POND[2], POND[3], 0.3, -Math.PI / 4]], rough: 0.3, rise: 0.5 },
    grass: 15000,
    ambient: 'town',
    music: 0,
    look: {
      sun: [-0.82, 0.5, 0.2],
      sunCol: [1.75, 0.92, 0.55],
      hi: [0.2, 0.25, 0.46],
      lo: [0.12, 0.12, 0.2],
      fog: [0.07, 0.085, 0.16],
      fogR: [24, 42, 0.9],
      sky: ['#3a3f6a', '#d89a6a'],
      env: ['#141526', '#c79a86'],
      grass: GRASS.sol,
      dirt: ['#463c38', '#5c5048'],
      stone: ['#5c5860', '#78717a'],
      moss: '#41583a',
      water: ['#3f6d74', '#173a4e'],
      ground: 5,
      fluid: 0,
      wet: 0.35,
      moist: 0.4,
      glow: [0, 0, 0],
      grade: { shaft: [0.13, 0.07, 0.05], lo: [0.86, 0.94, 1.24], hi: [1.08, 1.0, 0.88], exp: 1.06, sat: 1.18, vig: 0.46 },
      heroLight: 0.3,
      flowers: ['#e8dcc0', '#c05a78', '#e0a030'],
      flowerGlow: 0,
      canopy: 0,
    },
    build: buildTown,
  },
  sol: {
    id: 'sol',
    name: 'Solskogen',
    sub: 'Der lyset fortsatt når ned',
    story: 'Slimene har krøpet opp fra bekken. Noen har satt krone på den største.',
    boss: 'king',
    bossName: 'Slimkongen',
    bossSub: 'Han som svelger sine egne',
    hint: 'Når han skjelver, kaller han til seg kjerneslim. Drep dem før han svelger dem.',
    lvl: 1,
    colour: '#8fe05a',
    foes: [
      ['green', 5, 1],
      ['pink', 3, 1],
      ['blue', 2, 2],
      ['gold', 0.3, 1],
    ],
    journey: ROAD.sol,
    gate: { col: '#5a4630', glow: '#a8e04a', pat: PAT.BARK },
    terrain: wild(ROAD.sol, {
      seed: 0,
      arena: 18,
      rough: 1,
      rise: 1.3,
      basins: [
        [-9.5, -8, 5.4, 3.3, 0.62, 0.7],
        [-4.2, 3.6, 1.7, 1.1, 0.16, 0.3],
        [5.4, -3.2, 1.9, 1.15, 0.17, -0.5],
        [1.7, 7.6, 1.5, 0.95, 0.15, 0.9],
        [9.6, 4.4, 1.35, 0.85, 0.14, 0.1],
        [-1.4, -8.6, 1.5, 0.9, 0.15, -0.3],
        [-10.2, 6.8, 1.6, 1.1, 0.14, 1.2],
        [8.4, -10.2, 1.8, 1.1, 0.16, 0.6],
        [3.2, 12.4, 1.4, 0.9, 0.14, 0.2],
        [33.9, 37.07, 1.8, 1.1, 0.16, 0.3],
        [21.52, 40.25, 1.4, 0.9, 0.14, 1],
        [-35.76, 31.68, 6.5, 3, 0.6, 0.9],
        [-29.68, 25.04, 6.5, 2.6, 0.5, 0.75],
        [-23.03, 41.58, 2.2, 1.3, 0.2, 0],
        [-32.14, -12.56, 2.2, 1.4, 0.18, 0.5],
        [-44.87, -4.07, 1.6, 1, 0.15, 1.3],
        [-2.17, -32.82, 1.7, 1.1, 0.15, 0.2],
        [1.72, -43.78, 1.4, 0.9, 0.14, 0.8],
      ],
    }),
    grass: 26000,
    ambient: 'pollen',
    music: 1,
    look: {
      sun: [-0.92, 0.86, 0.02],
      sunCol: [2.75, 1.95, 1.12],
      hi: [0.21, 0.37, 0.5],
      lo: [0.07, 0.13, 0.16],
      fog: [0.03, 0.1, 0.12],
      fogR: [16.5, 33, 0.9],
      sky: ['#0d3a4a', '#8fb0a8'],
      env: ['#04211f', '#a8cbd2'],
      grass: GRASS.sol,
      dirt: ['#5a4a37', '#796748'],
      stone: ['#59605f', '#787873'],
      moss: '#4d7033',
      water: ['#406b5c', '#164248'],
      ground: 0,
      fluid: 0,
      wet: 0,
      moist: 1,
      glow: [0, 0, 0],
      grade: { shaft: [0.316, 0.206, 0.09], lo: [0.86, 1.02, 1.12], hi: [1.07, 1.01, 0.9], exp: 1, sat: 1.16, vig: 0.42 },
      heroLight: 0,
      flowers: ['#dfd9cd', '#cd81dd', '#ebbe4f'],
      flowerGlow: 0,
      canopy: 0.47,
      mood: [0.5, 0, 1, 1],
    },
    build: buildSol,
  },
  sopp: {
    id: 'sopp',
    name: 'Soppmyra',
    sub: 'Skumringen puster sporer',
    story: 'Luften smaker søtt. Det er den som dreper deg.',
    boss: 'mother',
    bossName: 'Sporemoren',
    bossSub: 'Rot til alt som råtner',
    hint: 'Lyktsoppene blinker i en rekkefølge. Slå dem i samme rekkefølge.',
    lvl: 4,
    colour: '#c77bff',
    foes: [
      ['sporeling', 5, 1],
      ['frog', 3, 1],
      ['caster', 2, 2],
      ['gold', 0.25, 2],
    ],
    journey: ROAD.sopp,
    gate: { col: '#6a4a6a', glow: '#c77bff', pat: PAT.FUNGUS },
    terrain: wild(ROAD.sopp, {
      seed: 21,
      arena: 18,
      rough: 1.5,
      rise: 1.0,
      basins: [
        [-10, -6, 5.2, 4.0, 0.5, 0.2],
        [9.6, -8.4, 4.2, 2.8, 0.4, -0.6],
        [-7.4, 9.0, 3.4, 2.3, 0.35, 0.9],
        [4.0, 5.0, 2.4, 1.5, 0.2, 0.4],
        [-2.6, -4.6, 2.0, 1.3, 0.18, -0.4],
        [12.0, 5.4, 2.6, 2.0, 0.3, 1.1],
        [0.6, 12.6, 2.6, 1.5, 0.25, 0.1],
        [48.89, 16.12, 3.6, 2.2, 0.3, 0.4],
        [35.46, 22.48, 3, 2, 0.3, 1.2],
        [24.27, -35.12, 7, 3.6, 0.5, 0.79],
        [39.4, -32.71, 4, 3, 0.4, 0.2],
        [27.38, -19.28, 3.2, 2.2, 0.3, 0.9],
        [-20.32, -29.38, 4, 2.6, 0.35, 0.2],
        [-7.59, -37.87, 3.4, 2.2, 0.3, 1],
        [-32.08, -2.78, 3.8, 2.6, 0.35, 0.5],
        [-44.1, 12.07, 3.4, 2.4, 0.3, 1.1],
      ],
    }),
    grass: 22000,
    ambient: 'spore',
    music: 2,
    look: {
      sun: [-0.86, 0.6, 0.3],
      sunCol: [1.5, 0.75, 0.95],
      hi: [0.17, 0.27, 0.42],
      lo: [0.07, 0.11, 0.17],
      fog: [0.055, 0.075, 0.15],
      fogR: [14, 29, 0.94],
      sky: ['#1d2a4a', '#a06a94'],
      env: ['#0c1528', '#a583a8'],
      grass: GRASS.sopp,
      dirt: ['#3d3a38', '#544a45'],
      stone: ['#4e5560', '#6a6a72'],
      moss: '#3f6a48',
      water: ['#3a5c46', '#16302e'],
      ground: 1,
      fluid: 2,
      wet: 0.8,
      moist: 1,
      glow: [0.25, 1.1, 1.0],
      grade: { shaft: [0.13, 0.06, 0.1], lo: [0.92, 0.98, 1.18], hi: [1.06, 0.98, 1.02], exp: 1.08, sat: 1.2, vig: 0.38 },
      heroLight: 0.35,
      flowers: ['#7fffe0', '#c98bff', '#ff9adf'],
      flowerGlow: 0.9,
      canopy: 0.5,
      mood: [0.2, 0.42, 0.9, 0.5],
      fall: ['#a03a6a', '#6a3a8a'],
    },
    build: buildSopp,
  },
  grav: {
    id: 'grav',
    name: 'Klokkegravlunden',
    sub: 'Månen ser alt og sier ingenting',
    story: 'Klokken ringer hver natt. Ingen har rørt den på hundre år.',
    boss: 'bell',
    bossName: 'Klokkeren',
    bossSub: 'Han som ringer de døde inn',
    hint: 'Når klokken løftes: stå bak en stor gravstein til tonen har gått.',
    lvl: 7,
    colour: '#8fb8ff',
    foes: [
      ['bones', 5, 1],
      ['ghost', 3, 1],
      ['hound', 3, 2],
      ['gold', 0.2, 2],
    ],
    journey: ROAD.grav,
    gate: { col: '#4a4c58', glow: '#7fb8ff', pat: PAT.BONE },
    terrain: wild(ROAD.grav, {
      seed: 47,
      arena: 18,
      rough: 1.1,
      rise: 1.1,
      basins: [
        [-6, 7.5, 1.9, 1.2, 0.14, 0.4],
        [7.2, 2.2, 1.6, 1.0, 0.13, -0.3],
        [2.4, -9.5, 2.0, 1.2, 0.14, 0.7],
        [-11, -3, 1.8, 1.4, 0.14, 0.1],
        [20.34, 41.33, 2, 1.3, 0.14, 0.4],
        [-42.01, 26.17, 2, 1.3, 0.14, 0.8],
        [-25.75, 24.05, 2.2, 1.4, 0.15, 0],
        [-35.39, -16.2, 2.2, 1.4, 0.15, 0.3],
        [18.89, -43.14, 2.6, 1.6, 0.18, 0.9],
      ],
    }),
    grass: 17000,
    ambient: 'mist',
    music: 3,
    look: {
      sun: [-0.75, 0.9, -0.28],
      sunCol: [0.72, 1.0, 1.65],
      hi: [0.1, 0.15, 0.27],
      lo: [0.04, 0.055, 0.1],
      fog: [0.03, 0.045, 0.085],
      fogR: [12, 28, 0.96],
      sky: ['#0e1a34', '#5f7eae'],
      env: ['#060b18', '#6f8cc0'],
      grass: GRASS.grav,
      dirt: ['#332f30', '#494340'],
      stone: ['#474d58', '#626872'],
      moss: '#38503f',
      water: ['#2c4450', '#0c1c2a'],
      ground: 2,
      fluid: 0,
      wet: 0.7,
      moist: 0.6,
      glow: [0, 0, 0],
      grade: { shaft: [0.04, 0.065, 0.12], lo: [0.88, 0.96, 1.26], hi: [0.98, 1.0, 1.1], exp: 1.14, sat: 1.06, vig: 0.3 },
      heroLight: 0.75,
      flowers: ['#9fb4d8', '#6a7ab8', '#c8d4e8'],
      flowerGlow: 0.15,
      canopy: 0.55,
      mood: [0.3, 0.46, 1.0, 0.4],
      fall: ['#4a3a34', '#6a5444'],
    },
    build: buildGrav,
  },
  gloed: {
    id: 'gloed',
    name: 'Glødegruva',
    sub: 'Fjellet blør ild',
    story: 'Smia under fjellet ble aldri slukket. Noe hamrer fortsatt der nede.',
    boss: 'smith',
    bossName: 'Smeltesmeden',
    bossSub: 'Hamret av sin egen vrede',
    hint: 'Den glødende rustningen tåler alt. Lokk ham til å storme rett i et vannkar.',
    lvl: 10,
    colour: '#ff8a3a',
    foes: [
      ['imp', 5, 1],
      ['bat', 4, 1],
      ['golem', 2, 2],
      ['gold', 0.2, 2],
    ],
    journey: ROAD.gloed,
    gate: { col: '#2e2628', glow: '#ff7a2a', pat: PAT.HIDE },
    terrain: wild(ROAD.gloed, {
      seed: 88,
      arena: 18.5,
      rough: 1.4,
      rise: 1.7,
      basins: [
        [-13.2, -5.0, 4.4, 3.4, 0.5, 0.5],
        [12.4, -9.4, 4.6, 3.2, 0.5, -0.5],
        [12.6, 7.4, 3.6, 2.8, 0.45, 0.9],
        [-8.4, 12.0, 3.8, 2.6, 0.45, 0.2],
        [-1.6, -14.6, 4.4, 2.2, 0.45, 0.1],
        [4.4, -4.8, 1.7, 1.1, 0.3, 0.7],
        [-5.2, 3.8, 1.6, 1.1, 0.3, -0.4],
        [33.16, 31.19, 3, 2.2, 0.45, 0.5],
        [48.71, 21.29, 2.4, 1.6, 0.4, 1],
        [-11.06, 52.67, 3.6, 2.4, 0.45, 0.2],
        [0.96, 37.82, 3, 2, 0.45, 1.2],
        [-50.93, 4.43, 4.2, 1.5, 0.45, 0.79],
        [-52.06, 14.61, 3, 2, 0.45, 1],
        [-31.55, 5.42, 3.2, 2.2, 0.45, 0.3],
        [-16.65, -25.95, 3.4, 2.2, 0.45, 0.6],
        [-9.58, -44.33, 2.8, 2, 0.45, 0.2],
      ],
    }),
    grass: 0,
    ambient: 'ember',
    music: 4,
    look: {
      sun: [-0.4, 1.0, 0.2],
      sunCol: [0.95, 0.42, 0.24],
      hi: [0.13, 0.085, 0.11],
      lo: [0.2, 0.075, 0.035],
      fog: [0.075, 0.022, 0.018],
      fogR: [13, 29, 0.95],
      sky: ['#1a0a08', '#7a3018'],
      env: ['#0c0506', '#a04a28'],
      grass: GRASS.ash,
      dirt: ['#2c2422', '#3f322c'],
      stone: ['#342c2d', '#4a3c39'],
      moss: '#4a2c1e',
      water: ['#7a2408', '#3a0c04'],
      ground: 3,
      fluid: 1,
      wet: 0,
      moist: 0,
      glow: [2.3, 0.46, 0.06],
      grade: { shaft: [0.05, 0.015, 0.006], lo: [1.08, 0.9, 0.96], hi: [1.1, 0.98, 0.86], exp: 1.12, sat: 1.16, vig: 0.26 },
      heroLight: 0.4,
      flowers: ['#000', '#000', '#000'],
      flowerGlow: 0,
      canopy: 0.52,
      mood: [0, 0.22, 0.7, 0],
    },
    build: buildGloed,
  },
  avgrunn: {
    id: 'avgrunn',
    name: 'Avgrunnen',
    sub: 'Ikke se opp',
    story: 'Under gruva slutter fjellet. Under fjellet slutter alt. Noe der nede har åpnet et øye.',
    boss: 'eye',
    bossName: 'Det Som Ser',
    bossSub: 'Øyet i bunnen av verden',
    hint: 'Blikket følger deg. Stå så en krystall havner mellom deg og øyet, til den lyser.',
    lvl: 13,
    colour: '#d05aff',
    foes: [
      ['stalker', 5, 1],
      ['watcher', 3, 1],
      ['maw', 3, 2],
      ['gold', 0.2, 2],
    ],
    journey: ROAD.avgrunn,
    gate: { col: '#241c36', glow: '#d05aff', pat: PAT.STONE },
    terrain: wild(ROAD.avgrunn, {
      seed: 131,
      arena: 18.5,
      rough: 0.7,
      rise: -5,
      basins: [
        [-9, -4, 1.6, 1.2, 0.4, 0.3],
        [8.4, 5.6, 1.8, 1.2, 0.4, -0.4],
        [3.6, -10.4, 1.7, 1.1, 0.4, 0.8],
        [30.49, 36.69, 1.8, 1.2, 0.4, 0.3],
        [50.12, -3.93, 2, 1.4, 0.4, 0.9],
        [7.73, -34.55, 2.2, 1.4, 0.4, 0.2],
        [-27.27, -22.08, 1.8, 1.3, 0.4, 1],
      ],
    }),
    grass: 0,
    ambient: 'void',
    music: 5,
    look: {
      sun: [-0.6, 0.9, -0.5],
      sunCol: [0.26, 0.15, 0.5],
      hi: [0.045, 0.035, 0.09],
      lo: [0.03, 0.012, 0.05],
      fog: [0.008, 0.004, 0.02],
      fogR: [11, 24, 0.97],
      sky: ['#0a0418', '#2a1050'],
      env: ['#030106', '#2c1a4c'],
      grass: GRASS.void,
      dirt: ['#110f1a', '#1b1728'],
      stone: ['#15131f', '#241f33'],
      moss: '#2a1e44',
      water: ['#1a0c34', '#05020c'],
      ground: 4,
      fluid: 3,
      wet: 0,
      moist: 0,
      glow: [1.25, 0.22, 2.1],
      grade: { shaft: [0.005, 0.002, 0.012], lo: [1.0, 0.88, 1.24], hi: [1.06, 0.94, 1.1], exp: 1.12, sat: 1.12, vig: 0.16 },
      heroLight: 0.7,
      flowers: ['#000', '#000', '#000'],
      flowerGlow: 0,
      canopy: 0,
      mood: [0, 0.35, 0.6, 0],
    },
    build: buildAvgrunn,
  },
};
export const MISSIONS: MapId[] = ['sol', 'sopp', 'grav', 'gloed', 'avgrunn'];
