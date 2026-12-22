import * as THREE from 'three';
import type { Grade } from '../engine/pipeline';
import { merge, part, PAT, roughen } from '../engine/util';
import type { Kit } from './kit';
import { V } from './kit';
import type { TerrainDef } from './terrain';
import { TITLE_MAP } from './title';
import { buildTown, POND } from './town';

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
  waves: number;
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
    waves: 0,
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
    waves: 4,
    colour: '#8fe05a',
    foes: [
      ['green', 5, 1],
      ['pink', 3, 1],
      ['blue', 2, 2],
      ['gold', 0.3, 1],
    ],
    terrain: {
      seed: 0,
      arena: 15,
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
      ],
    },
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
    },
    build(k, R) {
      k.ring(k.mobile ? 58 : 76, R + 1.3, R + 14, 2.35, (x, z) => k.tree(x, z, 0.9 + k.R() * 0.4), k.clearView(R));
      k.ring(120, R + 0.5, R + 9, 0.9, (x, z) =>
        k.bush(x, z, k.R() < 0.12 ? '#a8571d' : k.pick(['#3c7a2c', '#4a8a2e', '#5c9430', '#2c6440'])),
      );
      k.ring(150, R - 1.6, R + 7, 0.6, (x, z) => k.fern(x, z, k.R() < 0.5 ? '#4f8f2f' : '#3a7c3a', 0.8 + k.R() * 0.7));
      for (const [x, z, s] of [
        [-14.4, 1.8, 1.2],
        [-13.4, 3.4, 0.7],
        [3.4, -14.6, 1.1],
        [5.0, -14.0, 0.6],
        [13.4, -6.4, 1.0],
        [14.2, 2.2, 0.85],
        [-6.2, 13.4, 0.95],
        [7.6, 12.8, 0.8],
        [-3.4, -10.8, 0.7],
        [-5.0, -10.6, 0.45],
        [-13.6, -3.6, 0.8],
      ])
        k.rock(x, z, s);
      for (let i = 0; i < 90; i++) {
        const a = k.R() * 6.28,
          d = 3 + k.R() * R;
        k.rock(Math.cos(a) * d, Math.sin(a) * d, 0.05 + k.R() * 0.12, false);
      }
      k.pillar(-10.6, 0.8, 2.9, 0.04);
      k.pillar(1.0, -11.8, 3.1);
      k.pillar(8.2, -8.6, 1.2, -0.09);
      k.pillar(11.8, -0.4, 0.7);
      k.pillar(-7.4, 9.6, 1.0, 0.1);
      k.pillar(4.8, 4.6, 0.6, 0.05);
      k.pillar(-4.6, -3.2, 0.8, -0.05);
      const drum = [0, 1, 2, 3].map((i) =>
        part(
          roughen(new THREE.CylinderGeometry(0.4, 0.41, 0.62, 12, 2), 0.16, 2, i * 9)
            .rotateZ(Math.PI / 2)
            .translate(i * 0.68 - 1, 0.34, (k.R() - 0.5) * 0.12),
          '#87908b',
          { pat: PAT.STONE, flat: true },
        ),
      );
      k.add(merge(drum), 6.6, -11.2, { ry: 0.5 });
      k.block(6.6, -11.2, 1.1);
      k.add(
        part(roughen(new THREE.CylinderGeometry(0.34, 0.42, 4.2, 14, 8), 0.25, 1.4, 5), '#6b4d33', { pat: PAT.BARK })
          .rotateZ(Math.PI / 2 - 0.05)
          .translate(2.3, 0.3, 0),
        -9.6,
        11.0,
        { ry: 0.8 },
      );
      k.arch(-9.2, -13.4, 0.62, '#46d8ff');
      k.block(-9.2, -13.4, 1.9);
      k.crystals(-9.2, -13.4, '#5fdcff', [0.35, 1.7, 2.4], 3, 0.5);
      k.shroom(-14.0, -0.4, '#35e0c8', [0.2, 1.5, 1.2]);
      k.shroom(-3.4, -13.8, '#b45cff', [1.1, 0.35, 1.8]);
      k.shroom(12.8, -4.6, '#35e0c8', [0.2, 1.4, 1.2]);
      k.shroom(-8.8, 11.2, '#b45cff', [1.0, 0.35, 1.7]);
      k.shroom(10.6, 9.6, '#35e0c8', [0.2, 1.4, 1.2]);
    },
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
    waves: 4,
    colour: '#c77bff',
    foes: [
      ['sporeling', 5, 1],
      ['frog', 3, 1],
      ['caster', 2, 2],
      ['gold', 0.25, 2],
    ],
    terrain: {
      seed: 21,
      arena: 15.5,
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
      ],
    },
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
    },
    build(k, R) {
      const caps: [string, string, [number, number, number]][] = [
        ['#8a3a7a', '#e58bff', [1.3, 0.5, 1.9]],
        ['#2f6f86', '#6ff0ff', [0.3, 1.5, 1.9]],
        ['#a8503a', '#ffb27a', [1.7, 0.8, 0.4]],
      ];
      let lit = 0;
      k.ring(
        k.mobile ? 34 : 44,
        R + 1.2,
        R + 12,
        3.0,
        (x, z) => {
          const [c, g, l] = k.pick(caps);
          k.toadstool(x, z, k.rnd(0.9, 1.7), c, g, lit++ < 9 ? l : undefined);
        },
        k.clearView(R),
      );
      k.ring(18, R + 2, R + 11, 3.2, (x, z) => k.deadTree(x, z, k.rnd(0.9, 1.3), '#3a3a34'), k.clearView(R));
      k.toadstool(-5.6, 2.6, 0.62, '#8a3a7a', '#e58bff', [1.2, 0.5, 1.7]);
      k.toadstool(7.2, -1.2, 0.55, '#2f6f86', '#6ff0ff', [0.3, 1.4, 1.8]);
      k.toadstool(-1.2, -11.6, 0.8, '#2f6f86', '#6ff0ff', [0.3, 1.4, 1.8]);
      k.toadstool(3.2, 10.4, 0.5, '#a8503a', '#ffb27a', [1.5, 0.7, 0.35]);
      k.ring(110, R - 1.5, R + 9, 0.7, (x, z) => k.fern(x, z, k.pick(['#2f6a55', '#3c5f7a', '#5a4a7a']), k.rnd(0.8, 1.6)));
      k.ring(50, R + 0.4, R + 8, 1.1, (x, z) => k.bush(x, z, k.pick(['#2a5a50', '#35506a', '#4a3a68'])));
      for (let i = 0; i < 26; i++) {
        const a = k.R() * 6.28,
          d = 5 + k.R() * (R - 3),
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        for (let j = 0; j < 5; j++)
          k.add(
            merge([
              part(new THREE.CylinderGeometry(0.012, 0.02, 1.0, 4).translate(0, 0.5, 0), '#5a6a3a', { wind: 1 }),
              part(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 6).translate(0, 0.95, 0), '#5a3a22', { wind: 1 }),
            ]),
            x + k.rnd(-0.3, 0.3),
            z + k.rnd(-0.3, 0.3),
            { s: k.rnd(0.6, 1.1), rz: k.rnd(-0.15, 0.15) },
          );
      }
      for (const [x, z, s] of [
        [-13.6, 1.4, 1.1],
        [12.8, -2.6, 0.9],
        [5.8, -13, 1.2],
        [-3, 13.6, 0.8],
      ])
        k.rock(x, z, s, true, '#565f66');
      for (let i = 0; i < 12; i++) {
        const a = k.R() * 6.28,
          d = 4 + k.R() * R * 0.75;
        k.shroom(
          Math.cos(a) * d,
          Math.sin(a) * d,
          k.pick(['#35e0c8', '#b45cff', '#ff8ad0']),
          k.pick([
            [0.2, 1.3, 1.1],
            [1, 0.4, 1.6],
          ] as C3[]),
          4,
          0.35,
        );
      }
      k.arch(-10.6, -13.0, 0.7, '#c77bff', '#5f6672');
      k.block(-10.6, -13.0, 1.9);
    },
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
    waves: 4,
    colour: '#8fb8ff',
    foes: [
      ['bones', 5, 1],
      ['ghost', 3, 1],
      ['hound', 3, 2],
      ['gold', 0.2, 2],
    ],
    terrain: {
      seed: 47,
      arena: 16,
      rough: 1.1,
      rise: 1.1,
      basins: [
        [-6, 7.5, 1.9, 1.2, 0.14, 0.4],
        [7.2, 2.2, 1.6, 1.0, 0.13, -0.3],
        [2.4, -9.5, 2.0, 1.2, 0.14, 0.7],
        [-11, -3, 1.8, 1.4, 0.14, 0.1],
      ],
    },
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
    },
    build(k, R) {
      k.ring(
        k.mobile ? 34 : 44,
        R + 2,
        R + 13,
        2.9,
        (x, z) => k.deadTree(x, z, k.rnd(0.95, 1.6), k.pick(['#33302f', '#3d3733', '#2b2a2e'])),
        k.clearView(R),
      );
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          b = ((i + 0.86) / n) * 6.283,
          r = R + 0.7;
        if (Math.cos(a) + Math.sin(a) > 1.1) continue;
        k.fence(Math.cos(a) * r, Math.sin(a) * r, Math.cos(b) * r, Math.sin(b) * r);
      }
      for (let row = -3; row <= 3; row++)
        for (let c = -3; c <= 3; c++) {
          const x = row * 4.0 + (k.R() - 0.5) * 1.3,
            z = c * 4.0 + (k.R() - 0.5) * 1.3,
            d = Math.hypot(x, z);
          if (d < 5.2 || d > R - 1.8 || k.R() < 0.3) continue;
          k.tomb(x, z);
        }
      k.ring(40, R + 1.5, R + 9, 1.7, (x, z) => k.tomb(x, z));
      // crypt
      const S = { pat: PAT.BRICK },
        g = [
          part(new THREE.BoxGeometry(5.2, 3.2, 4), '#5d6474', S).translate(0, 1.6, 0),
          part(new THREE.BoxGeometry(5.8, 0.35, 4.6), '#6a7180', { pat: PAT.STONE }).translate(0, 3.3, 0),
          part(new THREE.BoxGeometry(1.5, 2.2, 0.3), '#0a0c14').translate(0, 1.1, 2.0),
          part(new THREE.CylinderGeometry(0.01, 3.4, 1.5, 4, 1).rotateY(0.785).scale(1, 1, 0.8), '#4a5162', { pat: PAT.ROOF }).translate(
            0,
            4.2,
            0,
          ),
        ];
      for (const s of [-1, 1])
        for (const q of [1.05, 2.3])
          g.push(part(new THREE.CylinderGeometry(0.2, 0.24, 2.9, 10), '#7a818f', { pat: PAT.STONE }).translate(s * q, 1.5, 2.35));
      g.push(
        part(new THREE.BoxGeometry(0.1, 0.5, 0.06), '#7fb2ff', { pat: PAT.RUNE, emis: 1.6 }).translate(0, 2.75, 2.2),
        part(new THREE.BoxGeometry(0.36, 0.1, 0.06), '#7fb2ff', { pat: PAT.RUNE, emis: 1.6 }).translate(0, 2.85, 2.2),
      );
      k.add(merge(g), -12.6, -13.4, { ry: 0.76, y: 0.1 });
      k.block(-12.6, -13.4, 3.0);
      k.lamp(-10.8, 1.4, -11.6, 5, [0.4, 0.8, 2.0]);
      for (const [x, z] of [
        [-4.4, -5.6],
        [5.8, -4.2],
        [-5.4, 4.6],
        [5.0, 6.2],
        [-12, 2],
        [10.6, -9.4],
        [1, -14],
        [12.6, 4],
        [-3.5, 12.6],
      ])
        k.candles(x, z, 5 + Math.floor(k.R() * 4));
      for (const [x, z] of [
        [-8.6, -9.2],
        [9.4, -13],
        [-14.4, 6],
      ])
        k.lanternPost(x, z, [0.5, 1.2, 2.2], 2.6, '#8fd0ff');
      k.ring(60, R - 2, R + 8, 0.9, (x, z) => k.fern(x, z, k.pick(['#2f4448', '#39424a', '#2a3a34']), k.rnd(0.7, 1.2)));
      for (let i = 0; i < 50; i++) {
        const a = k.R() * 6.28,
          d = 3 + k.R() * R;
        k.rock(Math.cos(a) * d, Math.sin(a) * d, 0.05 + k.R() * 0.1, false, '#59606c');
      }
      for (let i = 0; i < 9; i++) {
        const a = k.R() * 6.28,
          d = 6 + k.R() * 9,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        k.add(
          merge([
            part(new THREE.SphereGeometry(0.15, 10, 7).scale(1, 0.95, 1.1).translate(0, 0.12, 0), '#cfc6ae', { pat: PAT.BONE }),
            part(new THREE.SphereGeometry(0.045, 6, 4).translate(-0.06, 0.14, 0.13), '#0a0a0c'),
            part(new THREE.SphereGeometry(0.045, 6, 4).translate(0.06, 0.14, 0.13), '#0a0a0c'),
            part(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5).rotateZ(1.5).translate(0.3, 0.03, 0), '#cfc6ae', { pat: PAT.BONE }),
          ]),
          x,
          z,
          { ry: k.R() * 6 },
        );
      }
    },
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
    waves: 5,
    colour: '#ff8a3a',
    foes: [
      ['imp', 5, 1],
      ['bat', 4, 1],
      ['golem', 2, 2],
      ['gold', 0.2, 2],
    ],
    terrain: {
      seed: 88,
      arena: 16,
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
      ],
    },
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
    },
    build(k, R) {
      k.ring(
        k.mobile ? 60 : 84,
        R + 1.0,
        R + 13,
        1.9,
        (x, z) => k.basalt(x, z, 3 + Math.floor(k.R() * 5), k.rnd(1.6, 5.4)),
        (x, z, d) => !(x + z > R * 0.4 && d < R + 3),
      );
      k.ring(16, R + 0.6, R + 4, 1.6, (x, z) => k.basalt(x, z, 3, k.rnd(0.5, 1.1)));
      for (const [x, z, n, h] of [
        [-6.4, -6.8, 4, 1.4],
        [7.4, 1.6, 3, 1.0],
        [0.8, 8.8, 4, 1.2],
        [-10.4, 2.4, 3, 1.6],
        [8.6, -13.0, 5, 2.2],
      ])
        k.basalt(x, z, n, h);
      for (const [x, z] of [
        [-3.8, -9.6],
        [9.8, 3.4],
        [-12.6, 7],
        [5.6, 12.2],
        [14, -2],
      ])
        k.crystals(x, z, '#ff6a2a', [2.2, 0.75, 0.2], 6, k.rnd(0.8, 1.3));
      // the abandoned forge
      const I = { metal: 0.8 },
        B = { pat: PAT.BRICK };
      k.add(
        merge([
          part(new THREE.CylinderGeometry(1.5, 2.1, 4.6, 10), '#4a3632', B).translate(0, 2.2, 0),
          part(new THREE.CylinderGeometry(1.7, 1.5, 0.4, 10), '#5a4640', B).translate(0, 4.6, 0),
          part(new THREE.CylinderGeometry(1.3, 1.3, 0.1, 10), '#ffb347', { emis: 3 }).translate(0, 4.78, 0),
          part(new THREE.BoxGeometry(1.4, 1.5, 0.6), '#1a0c08').translate(0, 0.8, 1.7),
          part(new THREE.BoxGeometry(1.1, 0.7, 0.62), '#ff7a24', { emis: 3 }).translate(0, 0.55, 1.75),
          part(new THREE.TorusGeometry(1.9, 0.09, 5, 20).rotateX(Math.PI / 2), '#3a3a42', I).translate(0, 1.7, 0),
          part(new THREE.TorusGeometry(1.72, 0.09, 5, 20).rotateX(Math.PI / 2), '#3a3a42', I).translate(0, 3.2, 0),
        ]),
        -10.6,
        -12.2,
        { ry: 0.75 },
      );
      k.block(-10.6, -12.2, 2.3);
      k.lamp(-9.2, 1.0, -10.6, 7, [3.0, 1.1, 0.25], 0.15);
      k.lamp(-10.6, 5.0, -12.2, 7, [2.6, 0.9, 0.2], 0.1);
      const anvil = merge([
        part(new THREE.BoxGeometry(0.5, 0.42, 0.5), '#5b4030', { pat: PAT.PLANK }).translate(0, 0.2, 0),
        part(new THREE.BoxGeometry(0.9, 0.26, 0.34), '#5a606c', I).translate(0, 0.6, 0),
        part(new THREE.ConeGeometry(0.15, 0.5, 8).rotateZ(-Math.PI / 2), '#5a606c', I).translate(0.66, 0.62, 0),
      ]);
      k.add(anvil, -7.4, -11.6, { ry: 0.4 });
      k.block(-7.4, -11.6, 0.6);
      k.add(anvil, 3.2, -11.8, { ry: 1.4 });
      k.block(3.2, -11.8, 0.6);
      for (let i = 0; i < 70; i++) {
        const a = k.R() * 6.28,
          d = 3 + k.R() * (R + 2);
        k.rock(Math.cos(a) * d, Math.sin(a) * d, 0.06 + k.R() * 0.15, false, '#3d3331', PAT.HIDE);
      }
      for (let i = 0; i < 6; i++) {
        const a = -2.6 + i * 0.42,
          x = Math.cos(a) * (R + 0.8),
          z = Math.sin(a) * (R + 0.8);
        for (let j = 0; j < 12; j++)
          k.raw(
            part(new THREE.TorusGeometry(0.11, 0.032, 4, 8).rotateY(j % 2 ? 1.57 : 0), '#33343c', I).translate(x, 7.2 - j * 0.19, z),
            x,
            z,
          );
      }
    },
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
    waves: 5,
    colour: '#d05aff',
    foes: [
      ['stalker', 5, 1],
      ['watcher', 3, 1],
      ['maw', 3, 2],
      ['gold', 0.2, 2],
    ],
    terrain: {
      seed: 131,
      arena: 16,
      rough: 0.7,
      rise: -5,
      basins: [
        [-9, -4, 1.6, 1.2, 0.4, 0.3],
        [8.4, 5.6, 1.8, 1.2, 0.4, -0.4],
        [3.6, -10.4, 1.7, 1.1, 0.4, 0.8],
      ],
    },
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
    },
    build(k, R) {
      k.ring(
        22,
        R - 0.6,
        R + 1.6,
        2.6,
        (x, z) => k.rib(x, z, k.rnd(2.2, 4.6), Math.atan2(z, -x), '#2a2338', PAT.VOID, k.rnd(1.2, 1.9)),
        (x, z) => x + z < R * 0.75,
      );
      k.ring(
        9,
        R - 1.2,
        R + 0.6,
        4,
        (x, z) => k.obelisk(x, z, k.rnd(2.4, 4.4), '#d05aff'),
        (x, z) => x + z < R * 0.6,
      );
      for (const [x, z, h] of [
        [-5.4, -6.6, 1.4],
        [6.8, -5.2, 1.1],
        [-7.0, 6.0, 1.0],
        [5.2, 8.6, 0.9],
      ])
        k.obelisk(x, z, h, '#ff4a8a');
      for (const [x, z] of [
        [-11.4, 1],
        [10.6, -1.4],
        [0.4, 11.6],
        [-2.4, -12],
      ])
        k.crystals(x, z, '#a04aff', [1.2, 0.35, 2.4], 6, k.rnd(0.8, 1.2));
      for (let i = 0; i < 46; i++) {
        const a = k.R() * 6.28,
          d = R + 2 + k.R() * 14,
          s = k.rnd(0.3, 1.6),
          g = roughen(new THREE.IcosahedronGeometry(s, 2), 0.8, 1.2 / s, k.R() * 90).scale(1.3, 0.6, 1);
        const x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        if (x + z > R) continue;
        k.raw(part(g, '#221d30', { pat: PAT.STONE, flat: true }).translate(x, k.rnd(-0.6, 3.6), z), x, z);
      }
      for (let i = 0; i < 40; i++) {
        const a = k.R() * 6.28,
          d = 3 + k.R() * R;
        k.rock(Math.cos(a) * d, Math.sin(a) * d, 0.05 + k.R() * 0.12, false, '#2a2538', PAT.HIDE);
      }
      for (let i = 0; i < 12; i++) {
        const a = k.R() * 6.28,
          d = 5 + k.R() * (R - 5),
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        k.add(
          merge([
            part(new THREE.SphereGeometry(0.13, 10, 8), '#d8c8d8'),
            part(new THREE.SphereGeometry(0.07, 8, 6).translate(0.05, 0.05, 0.075), '#ff2a5a', { emis: 1.4 }),
          ]),
          x,
          z,
          { y: 0.1, ry: 0.5 + k.R() * 0.8 },
        );
      }
      void V;
    },
  },
};
export const MISSIONS: MapId[] = ['sol', 'sopp', 'grav', 'gloed', 'avgrunn'];
