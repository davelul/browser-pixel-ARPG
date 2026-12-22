import type { Bone } from '../../engine/rig';
import { part, PAT } from '../../engine/util';
import { ball, irisOf, lid } from './abyss';
import {
  AB,
  B,
  BONE,
  box,
  C,
  CP,
  cyl,
  EM,
  fade,
  gait,
  GL,
  IR,
  lathe,
  list,
  LR,
  M,
  plate,
  rag,
  range,
  RT,
  S,
  sides,
  SK,
  sph,
  TAU,
  teeth,
  tor,
  tube,
  type Model,
  type Spring,
} from './base';
import { jawbone, skull } from './grave';
import { shroom } from './moor';
import { clay } from './sculpt';

const cloth = { pat: PAT.SHROUD };

// ------------------------------------------------------------------ the Spore Mother
export const mother: Model = {
  glow: [1.5, 0.55, 2.2],
  rim: [0.26, 0.1, 0.3],
  dot: 1.75,
  springs: [['cap', 1, -0.03, 0.1]],
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        // trunk that flares into roots, with a waist and shoulders
        clay(0.075)
          .limb(
            [
              [0, 0.1, 0, 1.0],
              [0, 0.75, 0, 0.72],
              [0, 1.45, 0, 0.55],
              [0, 2.05, 0.04, 0.66],
              [0, 2.75, 0, 0.5],
            ],
            '#c9ae94',
            { ...RT, k: 0.25 },
          )
          .each(9, (i, c) => {
            const a = (i / 9) * TAU + 0.35;
            c.limb(
              [
                [S(a) * 0.7, 0.55, C(a) * 0.7, 0.28],
                [S(a) * 1.15, 0.16, C(a) * 1.15, 0.2],
                [S(a + 0.22) * 1.7, 0.03, C(a + 0.22) * 1.7, 0.1],
                [S(a + 0.1) * 2.1, -0.08, C(a + 0.1) * 2.1, 0.03],
              ],
              i % 2 ? '#8a6a58' : '#9c7c66',
              { ...RT, k: 0.18 },
            );
          })
          .both((s, c) => c.ball([s * 0.55, 2.15, 0.1], [0.34, 0.3, 0.32], '#d8bea2', { ...SK, k: 0.18 }))
          // a hollow in the belly where the brood glows
          .dig([0, 0.98, 0.72], [0.34, 0.46, 0.36], '#ff7ae8', { k: 0.12, emis: 0.55 })
          .bake({ bump: [0.09, 2.2, 3], low: '#5a4048', lowK: 0.55, ao: 0.8 }),
        ...range(7, (i) =>
          part(
            sph(0.11 + (i % 3) * 0.035, 10, 8).translate(S(i * 2.4) * 0.17, 0.78 + (i / 7) * 0.42, 0.5 + C(i * 1.7) * 0.05),
            i % 2 ? '#ffb0ff' : '#c86aff',
            GL(1.5),
          ),
        ),
        // ribs of root across the hollow
        ...range(3, (i) =>
          part(
            tube(
              [
                [-0.36, 1.2 - i * 0.2, 0.52, 0.045],
                [0, 1.12 - i * 0.2, 0.78, 0.03],
                [0.36, 1.2 - i * 0.2, 0.52, 0.045],
              ],
              6,
            ),
            '#8a6a58',
            RT,
          ),
        ),
        ...range(8, (i) => {
          const a = 0.9 + i * 0.64,
            y = 0.5 + (i % 4) * 0.45;
          return part(
            sph(0.2 - (i % 3) * 0.04, 10, 4, 0, 1.6)
              .scale(1.2, 0.5, 1)
              .translate(S(a) * (0.86 - y * 0.12), y, C(a) * (0.86 - y * 0.12)),
            i % 2 ? '#b04ac8' : '#7a4ad0',
            CP,
          );
        }),
        ...shroom(1.15, 0.12, 0.75, 0.34, '#c03a9a', 0.2),
        ...shroom(1.4, 0.05, 0.5, 0.22, '#8a4ad8', 0.5),
        ...shroom(-1.2, 0.12, 0.7, 0.38, '#8a4ad8', -0.3),
        ...shroom(-1.0, 0.08, 1.05, 0.2, '#c03a9a', -0.2),
        ...shroom(-1.45, 0.02, 0.2, 0.26, '#c03a9a', -0.4),
      ],
    ],
    [
      'face',
      'body',
      0,
      1.78,
      0.42,
      [
        clay(0.045)
          .ball([0, 0.05, 0.12], [0.36, 0.46, 0.3], '#ead6bc', { ...SK, k: 0.1 })
          .ball([0, 0.22, 0.34], [0.32, 0.075, 0.12], '#c4a890', { ...SK, k: 0.06 })
          .limb(
            [
              [0, 0.2, 0.38, 0.05],
              [0, -0.03, 0.46, 0.06],
            ],
            '#f2e2cc',
            { ...SK, k: 0.06 },
          )
          .both((s, c) =>
            c
              .ball([s * 0.22, -0.06, 0.28], [0.12, 0.09, 0.12], '#f2e2cc', { ...SK, k: 0.07 })
              .dig([s * 0.165, 0.1, 0.4], [0.115, 0.075, 0.12], '#24081e', { k: 0.03, rot: [0, 0, -s * 0.25] })
              .dig([s * 0.13, 0.32, 0.36], [0.06, 0.035, 0.1], '#24081e', { k: 0.02, rot: [0, 0, -s * 0.3] }),
          )
          .bake({ low: '#a07a78', lowK: 0.4 }),
        ...sides((s) => [
          part(
            sph(0.062, 9, 7)
              .scale(1.3, 0.85, 0.7)
              .translate(s * 0.162, 0.1, 0.345),
            '#ff9aff',
            GL(3.2),
          ),
          part(
            sph(0.03, 7, 6)
              .scale(1.3, 0.8, 0.7)
              .translate(s * 0.128, 0.32, 0.32),
            '#ff9aff',
            GL(2.8),
          ),
          // tears of light
          part(
            tube(
              [
                [s * 0.17, 0.03, 0.4, 0.014],
                [s * 0.18, -0.1, 0.405, 0.02],
                [s * 0.17, -0.24, 0.35, 0.006],
              ],
              5,
            ),
            '#ff8af0',
            GL(1.3),
          ),
          // hair of hanging roots
          ...range(4, (i) =>
            part(
              tube(
                [
                  [s * (0.24 + i * 0.07), 0.62, 0.22 - i * 0.12, 0.05],
                  [s * (0.36 + i * 0.07), 0.2, 0.32 - i * 0.13, 0.038],
                  [s * (0.34 + i * 0.08), -0.25 - (i % 2) * 0.18, 0.34 - i * 0.12, 0.028],
                  [s * (0.38 + i * 0.08), -0.62 - (i % 2) * 0.2, 0.36 - i * 0.1, 0.006],
                ],
                6,
              ),
              i % 2 ? '#d8b8e0' : '#b890c8',
              RT,
            ),
          ),
        ]),
        ...teeth(8, 0.15, -0.2, 0.4, 0.075, 0.02),
      ],
    ],
    [
      'jaw',
      'face',
      0,
      -0.22,
      0.1,
      [
        clay(0.045)
          .limb(
            [
              [-0.2, 0.02, 0.04, 0.07],
              [0, -0.09, 0.24, 0.08],
              [0.2, 0.02, 0.04, 0.07],
            ],
            '#d8bea2',
            { ...SK, k: 0.06 },
          )
          .dig([0, 0.06, 0.16], [0.17, 0.08, 0.16], '#c01a7a', { k: 0.03, emis: 0.6 })
          .bake(),
        ...teeth(7, 0.13, 0.03, 0.29, -0.06, 0.018),
      ],
    ],
    [
      'cap',
      'body',
      0,
      2.72,
      -0.12,
      [
        clay(0.095)
          .ball([0, 0.12, 0], [1.55, 0.72, 1.5], '#8a2aa8', { ...CP, k: 0.15 })
          .ball([0.05, 0.72, -0.12], [0.85, 0.5, 0.8], '#a838c0', { ...CP, k: 0.4 })
          .ball([0.12, 1.15, -0.28], [0.32, 0.34, 0.32], '#c050d0', { ...CP, k: 0.3 })
          .dig([0, -0.5, 0], [1.5, 0.62, 1.45], '#5a1a6e', { k: 0.08 })
          .bake({ bump: [0.12, 1.4, 4], low: '#4a1060', lowK: 0.6, ao: 0.3 }),
        ...range(34, (i) =>
          part(
            cyl(0.012, 0.012, 1, 3)
              .scale(1, 0.95, 9)
              .rotateZ(1.571)
              .translate(0.92, 0.05, 0)
              .rotateY((i / 34) * TAU),
            '#ff9af0',
            GL(0.5),
          ),
        ),
        // torn veil hanging from the rim
        ...range(15, (i) => {
          const a = (i / 15) * TAU + 0.1,
            front = Math.max(0, C(a)) > 0.72;
          return front
            ? []
            : [
                rag(0.62, 0.62 + (i % 3) * 0.2, '#d8a8f0', 1.05, 0.06, i, 0.7)
                  .translate(0, 0, 1.38)
                  .rotateY(a),
              ];
        }),
        ...shroom(-0.7, 0.72, 0.75, 0.3, '#e86ab8', -0.4),
        ...shroom(-0.95, 0.58, 0.45, 0.2, '#e86ab8', -0.6),
        ...shroom(0.95, 0.62, -0.5, 0.28, '#b06af0', 0.5),
      ],
    ],
    [
      'lights',
      'cap',
      0,
      0,
      0,
      range(14, (i) => {
        const a = (i / 14) * TAU + 0.2,
          l = 0.4 + (i % 3) * 0.24;
        return [
          part(
            tube(
              [
                [S(a) * 1.18, 0.0, C(a) * 1.14, 0.02],
                [S(a) * 1.2, -l, C(a) * 1.16, 0.012],
              ],
              4,
              2,
            ),
            '#b88ae0',
            GL(0.3),
          ),
          part(
            sph(0.06 + (i % 2) * 0.02, 8, 6)
              .scale(1, 1.3, 1)
              .translate(S(a) * 1.2, -l - 0.05, C(a) * 1.16),
            '#ffb8ff',
            GL(1.9),
          ),
        ];
      }),
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'body',
        s * 0.72,
        2.12,
        0.12,
        [
          clay(0.06)
            .limb(
              [
                [0, 0, 0, 0.21],
                [s * 0.18, -0.42, 0.02, 0.15],
                [s * 0.08, -1.05, 0.05, 0.13],
              ],
              '#b89880',
              { ...RT, k: 0.12 },
            )
            .ball([s * 0.16, -0.3, -0.1], 0.12, '#9c7c66', { ...RT, k: 0.1 })
            .bake({ bump: [0.06, 4, s] }),
          ...shroom(s * 0.18, 0.08, -0.05, 0.2, '#c03a9a', s * 0.5),
        ],
      ],
      [
        'fore' + k,
        'arm' + k,
        s * 0.08,
        -1.05,
        0.05,
        [
          clay(0.055)
            .limb(
              [
                [0, 0, 0, 0.14],
                [-s * 0.05, -0.4, 0.06, 0.13],
                [0, -0.78, 0.1, 0.1],
              ],
              '#b89880',
              { ...RT, k: 0.1 },
            )
            .ball([0, -0.86, 0.12], [0.19, 0.12, 0.12], '#c9ae94', { ...RT, k: 0.08 })
            .bake({ bump: [0.05, 4, s + 3] }),
          ...range(5, (i) => {
            const u = i - 2;
            return fade(
              part(
                tube(
                  [
                    [u * 0.075, -0.88, 0.14, 0.05],
                    [u * 0.13, -1.1, 0.26, 0.042],
                    [u * 0.14, -1.34, 0.24, 0.03],
                    [u * 0.11, -1.58 + Math.abs(u) * 0.06, 0.1, 0.004],
                  ],
                  6,
                ),
                '#8a6a58',
                RT,
              ),
              'y',
              -1.2,
              -1.58,
              '#ff8af0',
              0.9,
            );
          }),
        ],
      ],
    ]),
  ],
  pose: (b, m) => {
    const q = S(m.t * 1.2),
      st = m.an === 'stun' ? 1 : 0,
      cast = m.an === 'cast' ? 1 : 0,
      h = m.hurt ?? 0;
    b.body.rotation.z = q * 0.035;
    b.body.rotation.x = st * 0.12 + (m.hit - m.wind) * 0.1 * (1 - cast);
    b.body.scale.set(1 + m.wind * 0.03, 1 + q * 0.012 - m.wind * 0.05 + m.hit * 0.05, 1 + m.wind * 0.03);
    b.cap.rotation.z = S(m.t * 0.9) * 0.05;
    b.cap.rotation.x = -0.2 + st * 0.35 + S(m.t * 7) * 0.02 * st + h * 0.1 - m.wind * 0.08;
    b.cap.scale.set(1 + q * 0.02 + m.wind * 0.09, 1 - q * 0.03 - m.wind * 0.18 + m.hit * 0.24, 1 + q * 0.02 + m.wind * 0.09);
    b.lights.rotation.y = S(m.t * 0.6) * 0.06;
    b.lights.rotation.x = S(m.t * 1.7) * 0.04 + m.hit * 0.1;
    b.face.rotation.y = S(m.t * 0.6) * 0.16 * (1 - m.wind);
    b.face.rotation.x = -0.1 + st * 0.5 - m.wind * 0.14 + m.hit * 0.2 + h * 0.15;
    b.face.rotation.z = S(m.t * 0.43) * 0.08;
    b.jaw.rotation.x = 0.08 + m.wind * 0.45 + m.hit * 0.55 + st * 0.3 + h * 0.3;
    for (const [k, s] of LR) {
      const w = S(m.t * 1.2 + s * 0.6);
      b['arm' + k].rotation.x = -0.45 + w * 0.12 - m.wind * (cast ? 2.2 : 1.5) - m.hit * (cast ? 1.7 : 0.75) + st * 0.6;
      b['arm' + k].rotation.z = s * (0.5 + m.wind * (cast ? 0.2 : 0.65) - m.hit * 0.55 + w * 0.04);
      b['fore' + k].rotation.x = -0.75 - w * 0.12 - m.wind * 0.25 + m.hit * 0.5 + st * 0.3;
      b['fore' + k].rotation.z = -s * (0.25 + m.wind * 0.15);
    }
  },
};

// ------------------------------------------------------------------ the Bell Ringer
const NIGHT = '#46527c',
  WAX = '#efe2bc';
export const bell: Model = {
  glow: [0.45, 1.0, 2.6],
  cloth: '#2c3248',
  rim: [0.1, 0.18, 0.4],
  springs: [
    ...list(11, (i): Spring => ['s' + i, 1, 0.07, 0.3]),
    ...list(11, (i): Spring => ['e' + i, 3, 0.1, 0.4]),
    ['back', 2, 0.07, 0.2],
    ['bell', 2, 0.12, 0.2],
    ['lamp', 3, 0.14, 0.3],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      1.75,
      0,
      [
        clay(0.06)
          .limb(
            [
              [0, 0.1, 0, 0.36],
              [0, -0.5, 0, 0.46],
            ],
            NIGHT,
            { ...cloth, k: 0.15 },
          )
          .bake({ bump: [0.05, 4, 2] }),
        part(tor(0.42, 0.045, 24).rotateX(1.571).scale(1, 1, 0.95).translate(0, -0.08, 0), '#6a4a34', RT),
        part(tor(0.42, 0.03, 24).rotateX(1.571).translate(0, -0.18, 0), '#a8863a', M),
        // gravedigger's keys and candles on the belt
        part(tor(0.11, 0.02, 14).translate(0.26, -0.26, 0.38), '#c8a04a', M),
        ...range(3, (i) =>
          part(
            box(0.03, 0.22, 0.02)
              .rotateZ((i - 1) * 0.3)
              .translate(0.26 + (i - 1) * 0.06, -0.44, 0.39),
            '#8a90a0',
            IR,
          ),
        ),
      ],
    ],
    ...range(11, (i): Bone[] => {
      const a = (i / 11) * TAU;
      return [
        [
          's' + i,
          'body',
          S(a) * 0.42,
          -0.36,
          C(a) * 0.42,
          [
            rag(0.42, 0.75, i % 2 ? NIGHT : '#3a4468', 0.1, 0.09, i)
              .rotateX(-0.2)
              .rotateY(a),
          ],
        ],
        [
          'e' + i,
          's' + i,
          S(a) * 0.14,
          -0.7,
          C(a) * 0.14,
          [
            rag(0.52, 0.8, i % 2 ? '#3a4468' : '#303858', 1.0, 0.11, i + 5, 0.5)
              .rotateX(-0.1)
              .rotateY(a),
          ],
        ],
      ];
    }),
    [
      'torso',
      'body',
      0,
      0.1,
      0,
      [
        ...range(9, (i) =>
          part(
            sph(0.085, 9, 6)
              .scale(1.1, 0.75, 1)
              .translate(0, 0.08 + i * 0.125, -0.16 - S(i * 0.4) * 0.05),
            '#cdbd94',
            B,
          ),
        ),
        ...range(5, (i) =>
          sides((s) =>
            part(
              tube(
                [
                  [0, 0.45 + i * 0.15, -0.2, 0.045],
                  [s * (0.36 + i * 0.02), 0.44 + i * 0.15, -0.08, 0.05],
                  [s * (0.38 + i * 0.02), 0.36 + i * 0.15, 0.2, 0.045],
                  [s * 0.12, 0.3 + i * 0.15, 0.4, 0.032],
                ],
                7,
                12,
              ),
              BONE,
              B,
            ),
          ),
        ),
        part(sph(0.17, 14, 10).translate(0, 0.62, 0.05), '#7fc0ff', GL(2.3)),
        ...range(4, (i) =>
          part(
            tube(
              [
                [S(i * 1.57) * 0.12, 0.62, 0.05 + C(i * 1.57) * 0.12, 0.05],
                [S(i * 1.57 + 0.6) * 0.16, 0.78, 0.05 + C(i * 1.57 + 0.6) * 0.1, 0.03],
                [0, 0.95, 0.05, 0.004],
              ],
              5,
            ),
            '#4a90ff',
            GL(1.6),
          ),
        ),
        // great hunched mantle with iron on the shoulders
        clay(0.062)
          .ball([0, 1.12, -0.14], [0.72, 0.34, 0.46], NIGHT, { ...cloth, k: 0.15 })
          .ball([0, 1.3, -0.32], [0.42, 0.3, 0.34], '#54629a', { ...cloth, k: 0.2 })
          .dig([0, 0.98, 0.3], [0.4, 0.3, 0.42], '#1a2038', { k: 0.08 })
          .bake({ bump: [0.07, 4, 6], low: '#2c3454' }),
        ...sides((s) => [
          clay(0.05)
            .ball([s * 0.64, 1.18, -0.02], [0.3, 0.2, 0.32], '#7c86a4', { ...IR, k: 0.03 })
            .dig([s * 0.62, 1.04, 0], [0.29, 0.17, 0.33], '#2a2e40', { k: 0.02 })
            .ball([s * 0.72, 1.08, -0.02], [0.3, 0.07, 0.34], '#98a2be', { ...IR, k: 0.02 })
            .bake(),
          ...range(3, (i) => [
            part(
              cyl(0.05, 0.055, 0.14 + (i % 2) * 0.1, 8).translate(s * (0.52 + i * 0.12), 1.42 - i * 0.05, -0.1 + (i % 2) * 0.16),
              WAX,
              SK,
            ),
            part(
              sph(0.04, 7, 6)
                .scale(0.8, 1.6, 0.8)
                .translate(s * (0.52 + i * 0.12), 1.55 - i * 0.05 + (i % 2) * 0.05, -0.1 + (i % 2) * 0.16),
              '#9adcff',
              GL(3),
            ),
          ]),
          // chain across the chest
          ...range(7, (i) => {
            const u = i / 6;
            return part(
              tor(0.055, 0.017, 10)
                .rotateY(i % 2 ? 1.571 : 0.2)
                .rotateZ(0.6 * s)
                .translate(s * (0.5 - u * 0.45), 0.98 - S(u * 1.57) * 0.28, 0.36 + S(u * 3.1) * 0.1),
              '#8a94b0',
              IR,
            );
          }),
        ]),
      ],
    ],
    [
      'back',
      'torso',
      0,
      1.2,
      -0.44,
      range(3, (i) =>
        rag(0.55, 1.35 - Math.abs(i - 1) * 0.2, i === 1 ? '#54629a' : NIGHT, 1.0, 0.1, i + 2, 0.4)
          .rotateX(0.14)
          .translate((i - 1) * 0.36, 0, Math.abs(i - 1) * 0.06),
      ),
    ],
    [
      'head',
      'torso',
      0,
      1.24,
      0.3,
      [
        ...skull(2.35, '#9adcff', 3.4),
        // hood
        clay(0.052)
          .ball([0, 0.42, -0.12], [0.42, 0.46, 0.46], '#54629a', { ...cloth, k: 0.1 })
          .limb(
            [
              [0, 0.78, -0.16, 0.22],
              [0, 0.96, -0.46, 0.13],
              [0, 0.82, -0.78, 0.04],
            ],
            '#54629a',
            { ...cloth, k: 0.14 },
          )
          .dig([0, 0.3, 0.32], [0.33, 0.46, 0.42], '#161c34', { k: 0.06 })
          .bake({ bump: [0.05, 5, 3], low: '#38446c' }),
        // iron crown of nails
        ...range(7, (i) => {
          const a = (i - 3) * 0.36;
          return part(
            tube(
              [
                [S(a) * 0.35, 0.62, C(a) * 0.3 - 0.0, 0.03],
                [S(a) * 0.4, 0.86 - Math.abs(i - 3) * 0.04, C(a) * 0.36, 0.004],
              ],
              5,
              3,
            ),
            '#98a2be',
            IR,
          );
        }),
        part(
          tube(
            [
              [-0.37, 0.6, 0.0, 0.03],
              [0, 0.6, 0.34, 0.034],
              [0.37, 0.6, 0.0, 0.03],
            ],
            6,
            14,
          ),
          '#6a7490',
          IR,
        ),
        // long wispy beard
        ...range(5, (i) =>
          rag(0.13, 0.62 - Math.abs(i - 2) * 0.12, '#c8d0dc', 1.0, 0.04, i, 0.3).translate(
            (i - 2) * 0.09,
            -0.08,
            0.28 - Math.abs(i - 2) * 0.05,
          ),
        ),
      ],
    ],
    ['jaw', 'head', 0, 0.0, 0, jawbone(2.35)],
    ...LR.map(([k, s]): Bone => [
      'arm' + k,
      'torso',
      s * 0.7,
      1.1,
      0,
      [
        part(
          tube(
            [
              [0, 0, 0, 0.1],
              [0, -0.35, 0, 0.06],
              [0, -0.82, 0, 0.09],
            ],
            8,
          ),
          BONE,
          B,
        ),
        clay(0.055)
          .limb(
            [
              [0, -0.05, 0, 0.2],
              [0, -0.55, 0, 0.27],
            ],
            NIGHT,
            { ...cloth, k: 0.1 },
          )
          .dig([0, -0.8, 0], [0.23, 0.32, 0.23], '#161c34', { k: 0.04 })
          .bake({ bump: [0.05, 5, s] }),
        ...range(5, (i) =>
          rag(0.3, 0.36, '#3a4468', 0.95, 0.06, i, 0.4)
            .translate(0, -0.6, 0.25)
            .rotateY(i * 1.257),
        ),
      ],
    ]),
    [
      'foreR',
      'armR',
      0,
      -0.82,
      0,
      [
        part(
          tube(
            [
              [0, 0, 0, 0.08],
              [0, -0.3, 0, 0.05],
              [0, -0.66, 0, 0.07],
            ],
            8,
          ),
          BONE,
          B,
        ),
        ...range(4, (i) =>
          part(
            tube(
              [
                [0.07, -0.7, 0.1 - i * 0.07, 0.036],
                [0.02, -0.82, 0.12 - i * 0.07, 0.034],
                [-0.07, -0.78, 0.1 - i * 0.07, 0.026],
              ],
              5,
            ),
            BONE,
            B,
          ),
        ),
        part(cyl(0.048, 0.056, 2.0, 9).rotateX(1.571).translate(0, -0.75, 0.42), '#6a4a34', RT),
        ...range(3, (i) => part(tor(0.062, 0.018, 10).translate(0, -0.75, -0.4 + i * 0.32), '#a8863a', M)),
        // the hammer is a clapper torn from a cathedral bell
        clay(0.045)
          .slab([0, -0.75, 1.38], [0.46, 0.23, 0.23], 0.07, '#7c86a4', { ...IR, k: 0.02 })
          .both((s, c) => c.slab([s * 0.44, -0.75, 1.38], [0.07, 0.28, 0.28], 0.05, '#98a2be', { ...IR, k: 0.015 }))
          .dye([0, -0.52, 1.38], [0.2, 0.05, 0.1], '#9adcff', { k: 0.02, emis: 1.6 })
          .bake({ ao: 0.5 }),
        ...sides((s) =>
          part(
            tor(0.25, 0.03, 4)
              .rotateZ(0.785)
              .rotateY(1.571)
              .translate(s * 0.26, -0.75, 1.38),
            '#c8a04a',
            M,
          ),
        ),
      ],
    ],
    [
      'foreL',
      'armL',
      0,
      -0.82,
      0,
      [
        part(
          tube(
            [
              [0, 0, 0, 0.08],
              [0, -0.3, 0, 0.05],
              [0, -0.66, 0, 0.07],
            ],
            8,
          ),
          BONE,
          B,
        ),
        ...range(4, (i) =>
          part(
            tube(
              [
                [-0.07, -0.7, 0.1 - i * 0.07, 0.036],
                [0.0, -0.84, 0.12 - i * 0.07, 0.034],
                [0.07, -0.78, 0.1 - i * 0.07, 0.026],
              ],
              5,
            ),
            BONE,
            B,
          ),
        ),
      ],
    ],
    [
      'bell',
      'foreL',
      0,
      -0.82,
      0,
      [
        part(tor(0.11, 0.04, 12).translate(0, -0.06, 0), '#8a6a2a', M),
        part(
          lathe(
            [
              [0.02, -0.12],
              [0.2, -0.14],
              [0.29, -0.26],
              [0.33, -0.55],
              [0.4, -0.8],
              [0.56, -1.0],
              [0.55, -1.05],
              [0.46, -1.02],
              [0.3, -0.75],
            ],
            26,
          ),
          '#dc8c14',
          { metal: 0.35, emis: 0.42 },
        ),
        ...[
          [0.35, -0.55, 0.026],
          [0.315, -0.36, 0.02],
          [0.5, -0.93, 0.03],
        ].map(([r, y, t]) => part(tor(r, t, 26).rotateX(1.571).translate(0, y, 0), '#f0c868', M)),
        ...range(8, (i) =>
          part(
            box(0.05, 0.12, 0.02)
              .translate(0, -0.68, 0.375)
              .rotateY((i / 8) * TAU),
            '#9adcff',
            GL(1.8),
          ),
        ),
        part(sph(0.13, 10, 8).translate(0, -1.02, 0), '#7c86a4', IR),
        part(cyl(0.03, 0.03, 0.5, 6).translate(0, -0.75, 0), '#7c86a4', IR),
      ],
    ],
    [
      'lamp',
      'body',
      -0.4,
      -0.2,
      0.2,
      [
        part(cyl(0.012, 0.012, 0.3, 4).translate(0, -0.15, 0), '#8a94b0', IR),
        part(sph(0.09, 9, 7).translate(0, -0.42, 0), '#9adcff', GL(2.4)),
        ...range(4, (i) =>
          part(
            cyl(0.012, 0.012, 0.26, 4)
              .translate(0, -0.42, 0.11)
              .rotateY(i * 1.571),
            '#8a94b0',
            IR,
          ),
        ),
        part(cyl(0.03, 0.13, 0.08, 8).translate(0, -0.28, 0), '#7c86a4', IR),
        part(cyl(0.12, 0.12, 0.04, 8).translate(0, -0.56, 0), '#7c86a4', IR),
      ],
    ],
  ],
  pose: (b, m) => {
    const q = S(m.t * 1.4),
      tolling = m.an === 'toll',
      toll = tolling ? Math.min(1, m.at * 1.4) : 0,
      atk = tolling ? 0 : 1,
      st = m.an === 'stun' ? 1 : 0,
      h = m.hurt ?? 0,
      w = m.wind * atk,
      x = m.hit * atk;
    b.body.position.y += q * 0.08 - st * 0.55 + toll * 0.25;
    b.body.rotation.x = m.mv * 0.18 - w * 0.08 + x * 0.12;
    b.body.rotation.y = -w * 0.3 + x * 0.35;
    b.body.rotation.z = S(m.t * 0.9) * 0.03;
    b.torso.rotation.x = 0.24 + q * 0.03 - w * 0.38 + x * 0.6 + st * 0.55 - toll * 0.35 - h * 0.12;
    b.torso.rotation.y = -w * 0.5 + x * 0.6;
    b.head.rotation.x = -0.28 + st * 0.5 - toll * 0.2 + h * 0.2;
    b.head.rotation.y = w * 0.6 - x * 0.5 + S(m.t * 0.7) * 0.15 * (1 - w);
    b.head.rotation.z = S(m.t * 0.8) * 0.1;
    b.jaw.rotation.x = 0.06 + w * 0.35 + x * 0.5 + toll * 0.5 + st * 0.3 + Math.max(0, S(m.t * 9)) * 0.06;
    b.armR.rotation.x = -0.6 - w * 2.0 - x * 0.45 + q * 0.04;
    b.armR.rotation.z = -0.35 - w * 0.25 + x * 0.35;
    b.foreR.rotation.x = -0.55 - w * 0.5 + x * 0.35;
    b.armL.rotation.x = -0.7 - toll * 2.0 + q * 0.06 + x * 0.3;
    b.armL.rotation.z = 0.35 - toll * 0.2 + w * 0.2;
    b.foreL.rotation.x = -0.5 - toll * 0.2;
    b.bell.rotation.x = 1.2 + toll * 1.5 - b.torso.rotation.x * 0.8 + S(m.t * (toll ? 9 : 2)) * (0.1 + toll * 0.5);
    b.back.rotation.x = 0.1 + S(m.t * 1.7) * 0.05 + m.mv * 0.1;
    b.lamp.rotation.z = S(m.t * 2.1) * 0.12;
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU,
        v = S(m.t * 2.2 + i * 1.4),
        o = 0.02 + v * 0.06 + toll * 0.25 + x * 0.12 - st * 0.05,
        o2 = 0.02 + S(m.t * 2.2 + i * 1.4 - 1.1) * 0.12 + toll * 0.2 + st * 0.5;
      b['s' + i].rotation.set(-C(a) * o, 0, S(a) * o);
      b['e' + i].rotation.set(-C(a) * o2, 0, S(a) * o2);
    }
  },
};

// ------------------------------------------------------------------ the Molten Smith
const SLAG = '#3c3c56',
  STEEL = '#98a4c8',
  BRASS = '#d08a34';
export const smith: Model = {
  glow: [2.8, 0.7, 0.1],
  rim: [0.34, 0.11, 0.04],
  springs: [
    ['apron', 2, 0.05, 0.2],
    ['beard', 1, 0.05, 0.2],
    ['chain', 3, 0.1, 0.3],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      1.35,
      0,
      [
        clay(0.065)
          .ball([0, -0.05, 0], [0.7, 0.42, 0.52], SLAG, { ...EM, k: 0.1 })
          .bake({ heat: 0.9, bump: [0.09, 3, 1] }),
        clay(0.055)
          .limb(
            [
              [-0.5, 0.06, 0.12, 0.17],
              [0, 0.0, 0.5, 0.19],
              [0.5, 0.06, 0.12, 0.17],
            ],
            '#5a3a2c',
            { ...RT, k: 0.05 },
          )
          .limb(
            [
              [-0.5, 0.06, -0.12, 0.17],
              [0, 0.04, -0.45, 0.17],
              [0.5, 0.06, -0.12, 0.17],
            ],
            '#5a3a2c',
            { ...RT, k: 0.05 },
          )
          .bake(),
        part(
          plate(
            [
              [-0.17, -0.15],
              [0.17, -0.15],
              [0.2, 0],
              [0.17, 0.15],
              [-0.17, 0.15],
              [-0.2, 0],
            ],
            0.07,
          ).translate(0, 0.02, 0.7),
          BRASS,
          M,
        ),
        part(sph(0.07, 8, 6).translate(0, 0.02, 0.76), '#ffb04a', GL(2)),
      ],
    ],
    [
      'apron',
      'body',
      0,
      -0.1,
      0.56,
      [
        clay(0.05)
          .slab([0, -0.36, 0.05], [0.4, 0.42, 0.05], 0.04, '#7a4a34', { pat: PAT.HIDE, rot: [-0.1, 0, 0] })
          .each(4, (i, c) => c.dye([(i - 1.5) * 0.24, -0.7, 0.1], [0.1, 0.16 + (i % 2) * 0.1, 0.12], '#2a1a18', { k: 0.05 }))
          .bake({ bump: [0.05, 5, 1] }),
        // tongs and a small hammer hang here
        part(
          tube(
            [
              [0.18, 0, 0.12, 0.025],
              [0.2, -0.3, 0.14, 0.022],
              [0.14, -0.5, 0.14, 0.018],
            ],
            5,
          ),
          STEEL,
          IR,
        ),
        part(
          tube(
            [
              [0.24, 0, 0.12, 0.025],
              [0.2, -0.28, 0.15, 0.022],
              [0.28, -0.5, 0.14, 0.018],
            ],
            5,
          ),
          STEEL,
          IR,
        ),
        part(cyl(0.024, 0.024, 0.42, 6).translate(-0.2, -0.18, 0.13), '#5a3a2c', RT),
        part(box(0.2, 0.1, 0.1).translate(-0.2, -0.38, 0.14), STEEL, IR),
      ],
    ],
    [
      'torso',
      'body',
      0,
      0.36,
      0,
      [
        clay(0.07)
          .ball([0, 0.5, -0.02], [1.05, 0.78, 0.72], SLAG, { ...EM, k: 0.15 })
          .ball([0, 0.0, 0.02], [0.66, 0.36, 0.5], SLAG, { ...EM, k: 0.15 })
          .ball([0, 0.95, -0.28], [0.75, 0.42, 0.45], '#4c4c6a', { ...EM, k: 0.2 })
          .bake({ heat: 0.85, bump: [0.12, 2.6, 2] }),
        // breastplate with a furnace door in the middle
        clay(0.055)
          .both((s, c) => c.ball([s * 0.4, 0.62, 0.32], [0.48, 0.42, 0.38], STEEL, { ...IR, k: 0.06 }))
          .ball([0, 0.2, 0.36], [0.52, 0.22, 0.3], '#68708c', { ...IR, k: 0.02 })
          .ball([0, 0.02, 0.33], [0.46, 0.16, 0.28], STEEL, { ...IR, k: 0.02 })
          .dig([0, 0.5, -0.1], [0.9, 0.7, 0.62], '#22202c', { k: 0.03 })
          .dig([0, 0.5, 0.75], [0.25, 0.25, 0.34], '#ff8a1a', { k: 0.03, emis: 2 })
          .bake({ bump: [0.03, 4, 4] }),
        part(sph(0.24, 14, 10).scale(1, 1, 0.6).translate(0, 0.5, 0.5), '#ffbe50', GL(2.6)),
        part(tor(0.27, 0.06, 22).translate(0, 0.5, 0.7), BRASS, M),
        ...range(4, (i) => part(cyl(0.022, 0.022, 0.5, 6).translate((i - 1.5) * 0.12, 0.5, 0.74), '#2c2c3a', IR)),
        ...range(8, (i) => part(sph(0.035, 6, 5).translate(S((i / 8) * TAU) * 0.27, 0.5 + C((i / 8) * TAU) * 0.27, 0.75), '#ffdc90', M)),
        // chimneys
        ...sides((s) => [
          part(
            lathe(
              [
                [0.2, 0],
                [0.17, 0.1],
                [0.14, 0.6],
                [0.2, 0.68],
                [0.2, 0.8],
                [0.14, 0.8],
                [0.12, 0.5],
              ],
              14,
            )
              .rotateX(-0.32)
              .rotateZ(-s * 0.12)
              .translate(s * 0.42, 1.1, -0.42),
            '#5c6480',
            IR,
          ),
          part(
            tor(0.17, 0.03, 14)
              .rotateX(1.571)
              .rotateX(-0.32)
              .rotateZ(-s * 0.12)
              .translate(s * 0.45, 1.36, -0.51),
            BRASS,
            M,
          ),
          part(
            cyl(0.13, 0.13, 0.05, 12)
              .rotateX(-0.32)
              .rotateZ(-s * 0.12)
              .translate(s * 0.51, 1.8, -0.64),
            '#ff9a3a',
            GL(2.6),
          ),
        ]),
        ...range(5, (i) =>
          part(
            cyl(0, 0.12, 0.46, 5)
              .rotateX(-0.9)
              .translate((i - 2) * 0.2, 1.2 - Math.abs(i - 2) * 0.06 - (i % 2) * 0.08, -0.62),
            '#3a3a54',
            { ...EM, flat: true },
          ),
        ),
      ],
    ],
    [
      'head',
      'torso',
      0,
      1.2,
      0.42,
      [
        clay(0.04)
          .ball([0, 0.12, 0], [0.32, 0.34, 0.33], STEEL, { ...IR, k: 0.04 })
          .slab([0, 0.0, 0.15], [0.27, 0.2, 0.2], 0.07, '#68708c', { ...IR, k: 0.03 })
          .limb(
            [
              [0, 0.34, 0.24, 0.05],
              [0, 0.48, -0.02, 0.06],
              [0, 0.3, -0.32, 0.05],
            ],
            BRASS,
            { ...M, k: 0.02 },
          )
          .slab([0, 0.18, 0.3], [0.3, 0.045, 0.08], 0.03, BRASS, { ...M, k: 0.015 })
          .limb(
            [
              [0, 0.16, 0.34, 0.04],
              [0, -0.1, 0.4, 0.035],
            ],
            BRASS,
            { ...M, k: 0.015 },
          )
          .both((s, c) => c.dig([s * 0.14, 0.09, 0.38], [0.11, 0.045, 0.12], '#1a0a06', { k: 0.015, rot: [0, 0, s * 0.18] }))
          .bake({ ao: 0.7 }),
        ...sides((s) => [
          part(
            box(0.17, 0.05, 0.05)
              .rotateZ(s * 0.18)
              .translate(s * 0.14, 0.088, 0.3),
            '#ffd060',
            GL(3.2),
          ),
          fade(
            part(
              tube(
                [
                  [s * 0.28, 0.24, -0.02, 0.1],
                  [s * 0.55, 0.32, 0.02, 0.085],
                  [s * 0.72, 0.52, 0.12, 0.055],
                  [s * 0.68, 0.78, 0.26, 0.006],
                ],
                8,
                14,
              ),
              '#3a3448',
              B,
            ),
            'y',
            0.45,
            0.78,
            '#ff9a3a',
            1.2,
          ),
        ]),
      ],
    ],
    [
      'beard',
      'head',
      0,
      -0.12,
      0.26,
      range(9, (i) => {
        const u = (i - 4) / 4,
          l = 0.5 - Math.abs(u) * 0.22;
        return fade(
          part(
            tube(
              [
                [u * 0.24, 0.02, -u * u * 0.12, 0.085],
                [u * 0.28 + S(i * 2) * 0.04, -l * 0.5, 0.1 - u * u * 0.1, 0.07],
                [u * 0.16, -l, 0.1, 0.006],
              ],
              6,
            ),
            '#ffb040',
            GL(1.9),
          ),
          'y',
          -0.1,
          -0.5,
          '#e0380a',
          1.1,
        );
      }),
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'torso',
        s * 1.02,
        0.76,
        0,
        [
          clay(0.06)
            .limb(
              [
                [0, 0, 0, 0.36],
                [s * 0.1, -0.4, 0, 0.27],
                [s * 0.05, -0.85, 0, 0.22],
              ],
              SLAG,
              { ...EM, k: 0.12 },
            )
            .bake({ heat: 0.9, bump: [0.1, 3, s + 4] }),
          clay(0.055)
            .ball([s * 0.12, 0.12, 0], [0.5, 0.36, 0.48], STEEL, { ...IR, k: 0.03 })
            .dig([s * 0.06, -0.14, 0], [0.5, 0.34, 0.5], '#22202c', { k: 0.03 })
            .ball([s * 0.2, -0.06, 0], [0.46, 0.1, 0.47], '#68708c', { ...IR, k: 0.02 })
            .limb(
              [
                [-s * 0.2, 0.32, 0.26, 0.05],
                [s * 0.36, 0.38, 0, 0.055],
                [-s * 0.2, 0.32, -0.26, 0.05],
              ],
              BRASS,
              { ...M, k: 0.015 },
            )
            .bake(),
          ...range(3, (i) =>
            part(
              tube(
                [
                  [s * (0.1 + i * 0.16), 0.42 - i * 0.07, 0, 0.09],
                  [s * (0.2 + i * 0.22), 0.62 - i * 0.12, -0.02, 0.05],
                  [s * (0.24 + i * 0.27), 0.82 - i * 0.18, -0.02, 0.005],
                ],
                7,
              ),
              '#c8b8a0',
              B,
            ),
          ),
        ],
      ],
      [
        'fore' + k,
        'arm' + k,
        s * 0.05,
        -0.88,
        0,
        [
          clay(0.055)
            .limb(
              [
                [0, 0.05, 0, 0.22],
                [0, -0.35, 0, 0.26],
                [0, -0.66, 0, 0.22],
              ],
              '#68708c',
              { ...IR, k: 0.06 },
            )
            .limb(
              [
                [0, -0.1, 0, 0.27],
                [0, -0.12, 0, 0.27],
              ],
              BRASS,
              { ...M, k: 0.02 },
            )
            .limb(
              [
                [0, -0.6, 0, 0.265],
                [0, -0.62, 0, 0.265],
              ],
              BRASS,
              { ...M, k: 0.02 },
            )
            .slab([0, -0.86, 0.02], [0.2, 0.16, 0.22], 0.08, SLAG, { ...EM, k: 0.04 })
            .each(4, (i, c) => c.slab([-s * 0.04, -0.93, 0.2 - i * 0.12], [0.22, 0.09, 0.055], 0.04, '#5c5c7a', { ...EM, k: 0.015 }))
            .bake({ ao: 0.6 }),
          ...(k === 'R'
            ? [
                part(cyl(0.07, 0.08, 2.5, 9).rotateX(1.571).translate(0, -0.88, 0.6), '#5a3a2c', RT),
                ...range(4, (i) => part(tor(0.09, 0.025, 10).translate(0, -0.88, -0.45 + i * 0.4), BRASS, M)),
                // an anvil on a pole
                clay(0.055)
                  .slab([0, -0.88, 1.75], [0.36, 0.4, 0.5], 0.08, '#5c6480', { ...IR, k: 0.03 })
                  .slab([0, -0.88, 2.2], [0.44, 0.48, 0.14], 0.06, STEEL, { ...IR, k: 0.03 })
                  .slab([0, -0.88, 1.3], [0.4, 0.44, 0.1], 0.06, STEEL, { ...IR, k: 0.03 })
                  .both((q, c) => c.dig([q * 0.42, -0.88, 1.75], [0.1, 0.24, 0.3], '#ff8a1a', { k: 0.03, emis: 2 }))
                  .dig([0, -0.42, 1.75], [0.2, 0.12, 0.3], '#ff8a1a', { k: 0.03, emis: 2 })
                  .bake({ ao: 0.5, bump: [0.03, 4, 3] }),
              ]
            : range(3, (i) =>
                part(
                  cyl(0, 0.07, 0.24, 6)
                    .rotateX(1.571)
                    .translate((i - 1) * 0.14, -0.32, 0.36),
                  BRASS,
                  M,
                ),
              )),
        ],
      ],
      [
        'leg' + k,
        'body',
        s * 0.4,
        -0.28,
        0,
        [
          clay(0.06)
            .limb(
              [
                [0, 0, 0, 0.34],
                [s * 0.03, -0.42, 0.03, 0.25],
              ],
              SLAG,
              { ...EM, k: 0.1 },
            )
            .bake({ heat: 0.9, bump: [0.1, 3, s + 8] }),
          clay(0.055)
            .ball([s * 0.1, -0.1, 0.08], [0.3, 0.3, 0.34], STEEL, { ...IR, k: 0.03 })
            .dig([0, -0.12, 0], [0.32, 0.34, 0.34], '#22202c', { k: 0.03 })
            .bake(),
        ],
      ],
      [
        'shin' + k,
        'leg' + k,
        s * 0.03,
        -0.42,
        0.03,
        [
          clay(0.055)
            .limb(
              [
                [0, 0, 0, 0.27],
                [0, -0.36, 0, 0.3],
              ],
              '#68708c',
              { ...IR, k: 0.05 },
            )
            .ball([0, 0.02, 0.2], [0.19, 0.2, 0.15], STEEL, { ...IR, k: 0.02 })
            .slab([0, -0.5, 0.12], [0.31, 0.15, 0.44], 0.09, STEEL, { ...IR, k: 0.04 })
            .slab([0, -0.48, 0.5], [0.25, 0.12, 0.1], 0.06, BRASS, { ...M, k: 0.02 })
            .bake(),
        ],
      ],
    ]),
    [
      'chain',
      'body',
      -0.62,
      0.0,
      0.1,
      range(6, (i) =>
        part(
          tor(0.075, 0.024, 9)
            .rotateY(i % 2 ? 1.571 : 0)
            .translate(0, -0.06 - i * 0.12, 0),
          STEEL,
          IR,
        ),
      ),
    ],
  ],
  pose: (b, m) => {
    gait(b, m, 0.6, 0.12, 0.75);
    const p = S(m.walk * TAU),
      q = S(m.t * 1.6),
      ch = m.an === 'charge' ? 1 : 0,
      roar = m.an === 'roar' ? Math.max(m.wind, m.hit) : 0,
      st = m.an === 'stun' ? 1 : 0,
      h = m.hurt ?? 0,
      w = roar ? 0 : m.wind,
      x = roar ? 0 : m.hit;
    b.body.position.y -= st * 0.3 + w * 0.12 + x * 0.12 + ch * 0.12;
    b.body.rotation.y += -w * 0.25 + x * 0.3;
    b.torso.rotation.x = 0.12 + q * 0.025 - w * 0.35 * (1 - ch) + x * 0.7 + ch * 0.6 + st * 0.6 - roar * 0.35 - h * 0.08;
    b.torso.rotation.y = -p * 0.18 * m.mv - w * 0.35 + x * 0.35;
    b.torso.rotation.z = -p * 0.05 * m.mv + (st ? S(m.t * 3) * 0.04 : 0);
    b.torso.scale.setScalar(1 + q * 0.01 + w * 0.025);
    b.head.rotation.x = -0.2 - ch * 0.5 + st * 0.4 - roar * 0.35 - x * 0.35;
    b.head.rotation.y = S(m.t * 0.6) * 0.18 * (1 - w) + w * 0.3;
    b.beard.rotation.x = 0.05 + S(m.t * 5) * 0.06;
    b.beard.scale.set(1 + S(m.t * 11) * 0.04, 1 + S(m.t * 13) * 0.08 + roar * 0.4 + w * 0.2, 1);
    b.armR.rotation.x = -0.35 - w * 2.4 - x * 0.6 + p * 0.25 * m.mv + roar * 0.5;
    b.armR.rotation.z = -0.24 - w * 0.2 + x * 0.35 - roar * 0.6;
    b.foreR.rotation.x = -0.5 - w * 0.55 + x * 0.35;
    b.armL.rotation.x = -0.2 - p * 0.4 * m.mv - w * 1.5 - x * 0.5 - ch * 1.1 + roar * 0.4;
    b.armL.rotation.z = 0.24 + roar * 0.7 + w * 0.2;
    b.foreL.rotation.x = -0.55 - ch * 0.8 - w * 0.4;
    b.apron.rotation.x = -Math.max(0, Math.abs(p)) * 0.25 * m.mv + q * 0.02;
  },
};

// ------------------------------------------------------------------ the Thing That Sees
const R = 1.3,
  FLESH = '#6e4a92';
export const eye: Model = {
  glow: [2.2, 0.25, 1.3],
  rim: [0.46, 0.16, 0.5],
  springs: [
    ...list(7, (i): Spring => ['b' + i, 1, 0.05, 0.2]),
    ...list(7, (i): Spring => ['c' + i, 3, 0.08, 0.3]),
    ...list(5, (i): Spring => ['k' + i, 2, -0.04, 0.2]),
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      2.7,
      0,
      [
        ...ball(R, 40),
        // folds of flesh that hold the eye
        clay(0.11)
          .ball([0, 0.05, -0.22], [1.55, 1.5, 1.42], FLESH, { ...AB, k: 0.15 })
          .dig([0, -0.02, 0.95], [1.4, 1.3, 1.3], '#e06a9a', { k: 0.1 })
          .each(9, (i, c) => {
            const a = (i / 9) * TAU;
            c.ball([S(a) * 1.18, C(a) * 1.12, 0.12], [0.34, 0.34, 0.3], i % 2 ? '#8a62ac' : '#7a549c', { ...SK, k: 0.18 });
          })
          .bake({ bump: [0.12, 1.8, 1], low: '#3a2458', lowK: 0.6 }),
        // crown of horns, two rows
        ...range(9, (i) => {
          const a = (i - 4) * 0.4;
          return fade(
            part(
              tube(
                [
                  [S(a) * 1.2, C(a) * 1.2, -0.25, 0.2],
                  [S(a) * 1.65, C(a) * 1.65, -0.45, 0.14],
                  [S(a) * 1.9, C(a) * 2.0 + 0.1, -0.95, 0.07],
                  [S(a) * 1.8, C(a) * 2.2 + 0.1, -1.4, 0.006],
                ],
                8,
                14,
              ),
              '#f0e0ee',
              { ...B, emis: 0.2 },
            ),
            'y',
            1.6,
            2.4,
            '#c05ad8',
            0.8,
          );
        }),
        ...range(6, (i) => {
          const a = (i - 2.5) * 0.52;
          return part(
            tube(
              [
                [S(a) * 1.1, C(a) * 1.0, -0.9, 0.17],
                [S(a) * 1.5, C(a) * 1.4, -1.35, 0.1],
                [S(a) * 1.6, C(a) * 1.7, -1.9, 0.005],
              ],
              7,
            ),
            '#cbb4dc',
            { ...B, emis: 0.15 },
          );
        }),
        // teeth around the lower rim, for no good reason
        ...range(11, (i) => {
          const a = Math.PI + (i - 5) * 0.17;
          return part(
            tube(
              [
                [S(a) * 1.22, C(a) * 1.16, 0.52, 0.075],
                [S(a) * 1.16, C(a) * 1.12, 0.78, 0.05],
                [S(a) * 1.04, C(a) * 1.0, 0.96, 0.005],
              ],
              6,
            ),
            '#fff0e4',
            { ...B, emis: 0.2 },
          );
        }),
      ],
    ],
    ['iris', 'body', 0, 0, 0, irisOf(R, '#ff2a70', '#ffc060')],
    [
      'lid',
      'body',
      0,
      0,
      0,
      [
        ...lid(R, true, '#8a62ac', '#b888cc'),
        ...range(9, (i) =>
          part(
            tube(
              [
                [0, 0.38, R * 1.06, 0.05],
                [0, 0.42, R * 1.28, 0.035],
                [0, 0.62, R * 1.42, 0.004],
              ],
              5,
            ).rotateY((i - 4) * 0.2),
            '#e0b0f0',
            { ...B, emis: 0.4 },
          ),
        ),
      ],
    ],
    ['lid2', 'body', 0, 0, 0, lid(R, false, FLESH, '#b888cc')],
    // small eyes on stalks
    ...list(5, (i): Bone => {
      const a = (i - 2) * 0.62,
        x = S(a) * 1.25,
        y = C(a) * 1.05,
        l = 0.75 + (i % 2) * 0.3;
      return [
        'k' + i,
        'body',
        x,
        y,
        0.15,
        [
          part(
            tube(
              [
                [0, -0.1, 0, 0.13],
                [S(a) * l * 0.55, C(a) * l * 0.5, 0.2, 0.08],
                [S(a) * l * 0.8, C(a) * l, 0.42, 0.075],
              ],
              8,
            ),
            '#7a549c',
            SK,
          ),
          ...[
            part(sph(0.19, 14, 10), '#f4dede', { emis: 0.1 }),
            part(sph(0.196, 12, 4, 0, 0.6).rotateX(1.571), '#ff2a70', GL(1.6)),
            part(sph(0.2, 10, 4, 0, 0.28).scale(0.55, 1, 1).rotateX(1.571), '#060008'),
            part(sph(0.215, 14, 6, 0, 1.25).rotateX(-0.35), '#8a62ac', SK),
          ].map((g) => g.translate(S(a) * l * 0.85, C(a) * l * 1.08, 0.5)),
        ],
      ];
    }),
    ...range(7, (i): Bone[] => {
      const a = (i / 7) * TAU + 0.3,
        seg = (n: number) => {
          const r0 = 0.27 - n * 0.065,
            r1 = 0.21 - n * 0.065;
          return [
            part(
              tube(
                [
                  [0, 0.06, 0, r0],
                  [0, -0.42, 0, (r0 + r1) / 2],
                  [0, -0.88, 0, r1],
                ],
                10,
                6,
              ),
              n ? '#7a549c' : FLESH,
              AB,
            ),
            ...range(3, (j) => {
              const y = -0.18 - j * 0.28,
                rr = r0 - (r0 - r1) * (j / 3);
              return [
                part(
                  tor(0.075 - n * 0.015, 0.025, 10)
                    .translate(0, y, rr * 0.98)
                    .rotateY(a + Math.PI),
                  '#d898d0',
                  SK,
                ),
                part(
                  sph(0.05 - n * 0.01, 7, 5)
                    .translate(0, y, rr * 0.96)
                    .rotateY(a + Math.PI),
                  '#ff5ab0',
                  GL(1.3),
                ),
                part(
                  cyl(0, 0.05, 0.2 - n * 0.04, 5)
                    .rotateX(1.2)
                    .translate(0, y, rr)
                    .rotateY(a),
                  '#e8d4e8',
                  B,
                ),
              ];
            }),
          ];
        };
      return [
        ['a' + i, 'body', S(a) * 0.9, -0.85, C(a) * 0.9 - 0.1, seg(0)],
        ['b' + i, 'a' + i, 0, -0.85, 0, seg(1)],
        [
          'c' + i,
          'b' + i,
          0,
          -0.85,
          0,
          [
            fade(
              part(
                tube(
                  [
                    [0, 0.05, 0, 0.145],
                    [0.03, -0.45, 0, 0.1],
                    [-0.02, -0.85, 0, 0.05],
                    [0, -1.1, 0, 0.006],
                  ],
                  9,
                ),
                '#8a62ac',
                AB,
              ),
              'y',
              -0.5,
              -1.1,
              '#ff5ab0',
              1.4,
            ),
          ],
        ],
      ];
    }),
  ],
  pose: (b, m) => {
    const st = m.an === 'stun' ? 1 : 0,
      shut = m.an === 'shut' ? 1 : 0,
      q = S(m.t * 1.1),
      h = m.hurt ?? 0,
      slam = m.an === 'atk' ? 1 : 0;
    b.body.position.y += q * 0.18 - st * 1.1 + slam * (m.wind * 0.6 - m.hit * 0.9);
    b.body.rotation.z = S(m.t * 0.7) * 0.06 + st * 0.25;
    b.body.rotation.x = 0.02 + st * 0.3 + slam * (m.hit * 0.2 - m.wind * 0.15);
    const sx = Math.floor(m.t * 0.7),
      calm = Math.max(0, 1 - m.wind - m.hit - st);
    b.iris.rotation.x = -0.06 + S(sx * 7.3) * 0.1 * calm;
    b.iris.rotation.y = S(sx * 12.9 + 4) * 0.16 * calm + (st ? S(m.t * 9) * 0.25 : 0);
    b.iris.scale.setScalar(1 + S(m.t * 50) * 0.006 * m.wind);
    const o = Math.min(1, m.wind * 0.5 + st),
      blink = Math.max(S(m.t * 0.8) > 0.985 ? 1 : 0, h) * (1 - m.wind);
    b.lid.rotation.x = -0.58 + shut * 0.95 - o * 0.25 + m.hit * 0.2 + blink * 0.7;
    b.lid2.rotation.x = 0.2 - shut * 0.5 + o * 0.2 - blink * 0.4;
    for (let i = 0; i < 5; i++) {
      const w = S(m.t * 1.9 + i * 1.7);
      b['k' + i].rotation.set(
        w * 0.16 + m.wind * 0.25 + st * 0.6,
        S(m.t * 1.1 + i * 2.2) * 0.3,
        C(m.t * 1.5 + i) * 0.14 - st * (i - 2) * 0.2,
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.3,
        w = (d: number) => S(m.t * 1.7 + i * 1.05 - d),
        sp = 0.5 + w(0) * 0.12 + m.wind * 0.75 - m.hit * 0.35 * slam - st * 0.3;
      b['a' + i].rotation.set(-C(a) * sp + S(m.t * 2.1 + i) * 0.06, 0, S(a) * sp);
      const s2 = -0.35 + w(0.8) * 0.2 + m.wind * 0.35 - m.hit * 0.3 * slam,
        s3 = -0.5 + w(1.6) * 0.32 + m.wind * 1.0 - m.hit * 0.3 * slam;
      b['b' + i].rotation.set(-C(a) * s2, 0, S(a) * s2);
      b['c' + i].rotation.set(-C(a) * s3, 0, S(a) * s3);
    }
  },
};
