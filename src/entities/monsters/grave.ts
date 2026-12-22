import type { Bone } from '../../engine/rig';
import { part, PAT } from '../../engine/util';
import {
  B,
  BONE,
  box,
  C,
  cyl,
  FU,
  gait,
  GL,
  IR,
  list,
  LR,
  M,
  plate,
  rag,
  range,
  RT,
  S,
  sides,
  sph,
  TAU,
  teeth,
  tor,
  tube,
  type G,
  type Model,
  type Spring,
} from './base';
import { clay } from './sculpt';

const RUST = '#8a90a0';
/** Human skull, chin at the origin, facing +z. The jaw is separate so it can chatter. */
export const skull = (k = 1, eyes = '#7fc4ff', e = 3): G[] => [
  clay(0.021 * k)
    .ball([0, 0.17 * k, -0.02 * k], [0.125 * k, 0.125 * k, 0.15 * k], BONE, B)
    .ball([0, 0.08 * k, 0.07 * k], [0.08 * k, 0.07 * k, 0.07 * k], BONE, { ...B, k: 0.04 * k })
    .ball([0, 0.165 * k, 0.09 * k], [0.11 * k, 0.025 * k, 0.045 * k], '#efe6cc', { ...B, k: 0.03 * k })
    .both((s, c) =>
      c
        .ball([s * 0.08 * k, 0.095 * k, 0.07 * k], [0.035 * k, 0.025 * k, 0.05 * k], '#efe6cc', { ...B, k: 0.025 * k })
        .dig([s * 0.05 * k, 0.13 * k, 0.14 * k], [0.037 * k, 0.034 * k, 0.05 * k], '#0c0a14', { k: 0.012 * k })
        .dig([s * 0.115 * k, 0.07 * k, 0.0], [0.03 * k, 0.05 * k, 0.05 * k], '#5a4c3a', { k: 0.02 * k }),
    )
    .dig([0, 0.085 * k, 0.15 * k], [0.018 * k, 0.026 * k, 0.03 * k], '#0c0a14', { k: 0.008 * k })
    .bake({ low: '#a08c66', lowK: 0.6 }),
  ...sides((s) => part(sph(0.021 * k, 6, 5).translate(s * 0.049 * k, 0.128 * k, 0.122 * k), eyes, GL(e))),
  ...teeth(6, 0.052 * k, 0.03 * k, 0.137 * k, 0.03 * k, 0.012 * k, '#f4ecd4', 0.6),
];
export const jawbone = (k = 1): G[] => [
  clay(0.02 * k)
    .both((s, c) =>
      c.limb(
        [
          [s * 0.078 * k, 0.03 * k, -0.02 * k, 0.018 * k],
          [s * 0.07 * k, -0.035 * k, 0.03 * k, 0.022 * k],
          [0, -0.05 * k, 0.11 * k, 0.026 * k],
        ],
        '#c8b890',
        { ...B, k: 0.02 * k },
      ),
    )
    .bake(),
  ...teeth(5, 0.045 * k, -0.035 * k, 0.115 * k, -0.026 * k, 0.011 * k, '#f4ecd4', 0.6),
];
/** A bone with knuckles at both ends, hanging down from the origin. */
const shaft = (l: number, r: number, col = BONE): G =>
  clay(0.021)
    .limb(
      [
        [0, 0, 0, r * 1.5],
        [0, -l * 0.2, 0, r * 0.85],
        [0, -l * 0.8, 0, r * 0.8],
        [0, -l, 0, r * 1.4],
      ],
      col,
      { ...B, k: 0.02 },
    )
    .both((s, c) => c.ball([s * r * 0.8, -l, 0], r * 1.1, col, { ...B, k: 0.015 }))
    .bake({ low: '#b09a70', ao: 0.5 });
const cage = (w: number, y0: number, dy: number, n: number, t: number): G[] =>
  range(n, (i) => {
    const r = w * (1 - Math.abs(i - n * 0.55) * 0.1);
    return sides((s) =>
      part(
        tube(
          [
            [0, y0 + i * dy + 0.03, -r * 0.62, t],
            [s * r * 0.85, y0 + i * dy + 0.02, -r * 0.4, t * 1.05],
            [s * r, y0 + i * dy - 0.02, r * 0.15, t],
            [s * r * 0.35, y0 + i * dy - 0.05, r * 0.72, t * 0.75],
          ],
          6,
          9,
        ),
        BONE,
        B,
      ),
    );
  });

export const bones: Model = {
  glow: [0.35, 0.8, 2.2],
  cloth: '#3a3f58',
  rim: [0.05, 0.09, 0.2],
  rise: 1.5,
  springs: [
    ['cape', 1, 0.09, 0.3],
    ['cape2', 3, 0.1, 0.3],
    ['skirt', 2, 0.07, 0.3],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.84,
      0,
      [
        clay(0.023)
          .both((s, c) =>
            c
              .ball([s * 0.075, 0.02, 0], [0.07, 0.075, 0.05], BONE, { ...B, k: 0.03, rot: [0, s * 0.4, s * 0.35] })
              .dig([s * 0.075, 0.03, 0.05], [0.035, 0.035, 0.05], '#4a3c2c', { k: 0.02 }),
          )
          .ball([0, -0.03, -0.01], [0.05, 0.06, 0.05], BONE, { ...B, k: 0.03 })
          .bake(),
        part(tor(0.145, 0.026, 14).rotateX(1.571).scale(1, 1, 0.8).translate(0, 0.07, 0), '#6a4630', RT),
        part(box(0.07, 0.06, 0.03).translate(0, 0.07, 0.125), '#d0a24a', M),
      ],
    ],
    [
      'skirt',
      'body',
      0,
      0.06,
      0.0,
      [
        rag(0.2, 0.42, '#6a3448', 0.95, 0.05, 1).translate(0, 0, 0.13),
        rag(0.22, 0.38, '#54283a', 0.95, 0.05, 2).rotateY(3.1).translate(0, 0, -0.11),
      ],
    ],
    [
      'torso',
      'body',
      0,
      0.06,
      0,
      [
        ...range(7, (i) =>
          part(
            sph(0.036, 7, 5)
              .scale(1.1, 0.75, 1)
              .translate(0, 0.03 + i * 0.066, -0.075 - S(i * 0.5) * 0.02),
            '#cdbd94',
            B,
          ),
        ),
        ...cage(0.18, 0.2, 0.066, 4, 0.02),
        part(
          plate(
            [
              [-0.025, 0],
              [0.025, 0],
              [0.034, 0.24],
              [-0.034, 0.24],
            ],
            0.02,
          ).translate(0, 0.17, 0.125),
          BONE,
          B,
        ),
        ...sides((s) =>
          part(
            tube([
              [s * 0.03, 0.45, 0.1, 0.018],
              [s * 0.13, 0.485, 0.06, 0.02],
              [s * 0.24, 0.46, 0, 0.022],
            ]),
            BONE,
            B,
          ),
        ),
        part(sph(0.052, 9, 7).translate(0, 0.3, 0.01), '#6fb8ff', GL(2.4)),
        // one good pauldron, dented
        clay(0.026)
          .ball([-0.25, 0.47, 0], [0.125, 0.1, 0.13], RUST, IR)
          .dig([-0.24, 0.39, 0], [0.12, 0.08, 0.13], '#30323c', { ...IR, k: 0.015 })
          .ball([-0.27, 0.43, 0], [0.13, 0.03, 0.135], '#a8adba', { ...IR, k: 0.01 })
          .bake(),
        part(
          tube(
            [
              [-0.3, 0.54, 0, 0.03],
              [-0.36, 0.62, 0, 0.018],
              [-0.38, 0.7, 0, 0.003],
            ],
            6,
          ),
          '#b0b6c4',
          IR,
        ),
        part(
          tube(
            [
              [-0.2, 0.44, 0.11, 0.018],
              [0.0, 0.3, 0.16, 0.018],
              [0.15, 0.12, 0.13, 0.018],
            ],
            5,
          ),
          '#6a4630',
          RT,
        ),
      ],
    ],
    [
      'cape',
      'torso',
      0,
      0.47,
      -0.1,
      [
        rag(0.4, 0.42, '#7a3048', 0.0, 0.07, 3),
        part(
          tube(
            [
              [-0.2, 0, 0.02, 0.03],
              [0, -0.02, 0, 0.045],
              [0.2, 0, 0.02, 0.03],
            ],
            6,
          ),
          '#8a3a52',
          { pat: PAT.CLOTH },
        ),
      ],
    ],
    ['cape2', 'cape', 0, -0.4, 0, [rag(0.47, 0.4, '#7a3048', 1.05, 0.08, 4)]],
    [
      'head',
      'torso',
      0,
      0.53,
      0.03,
      [
        ...skull(1.12),
        // dented kettle helm with a broken horn
        clay(0.024)
          .ball([0, 0.225, -0.025], [0.165, 0.13, 0.185], RUST, IR)
          .dig([0, 0.12, 0.01], [0.17, 0.105, 0.21], '#2a2c36', { ...IR, k: 0.012 })
          .limb(
            [
              [0, 0.2, 0.17, 0.018],
              [0, 0.35, 0.02, 0.022],
              [0, 0.26, -0.2, 0.018],
            ],
            '#c8ccd8',
            { ...IR, k: 0.015 },
          )
          .bake(),
        part(
          tube([
            [0.14, 0.24, 0, 0.042],
            [0.25, 0.28, 0.0, 0.034],
            [0.3, 0.4, 0.02, 0.018],
            [0.29, 0.48, 0.05, 0.003],
          ]),
          '#d8c9a0',
          B,
        ),
        part(
          tube([
            [-0.14, 0.24, 0, 0.042],
            [-0.23, 0.27, 0, 0.034],
            [-0.255, 0.3, 0, 0.03],
          ]),
          '#d8c9a0',
          B,
        ),
      ],
    ],
    ['jaw', 'head', 0, 0.01, 0, jawbone(1.12)],
    ['armR', 'torso', -0.25, 0.44, 0, [shaft(0.29, 0.03)]],
    [
      'foreR',
      'armR',
      0,
      -0.3,
      0,
      [
        shaft(0.27, 0.026),
        ...range(4, (i) => part(sph(0.024, 6, 5).translate(-0.02 + (i % 2) * 0.045, -0.31, 0.03 - i * 0.022), BONE, B)),
        // notched longsword
        part(
          plate(
            [
              [-0.042, 0],
              [0.042, 0],
              [0.045, 0.3],
              [0.026, 0.34],
              [0.044, 0.38],
              [0.042, 0.6],
              [0.02, 0.635],
              [0.038, 0.67],
              [0.03, 0.82],
              [0.0, 0.94],
              [-0.03, 0.82],
              [-0.042, 0.45],
              [-0.03, 0.42],
              [-0.043, 0.39],
            ],
            0.012,
            0.012,
          )
            .rotateZ(0)
            .rotateY(1.571)
            .rotateX(1.571)
            .translate(0, -0.32, 0.1),
          '#aab4c8',
          IR,
        ),
        part(
          tube(
            [
              [-0.13, -0.32, 0.075, 0.016],
              [0, -0.32, 0.095, 0.024],
              [0.13, -0.32, 0.075, 0.016],
            ],
            6,
          ),
          '#c89a48',
          M,
        ),
        part(cyl(0.02, 0.022, 0.18, 7).rotateX(1.571).translate(0, -0.32, -0.02), '#5a3a2a', RT),
        part(sph(0.034, 7, 6).translate(0, -0.32, -0.12), '#c89a48', M),
      ],
    ],
    ['armL', 'torso', 0.25, 0.44, 0, [shaft(0.29, 0.03)]],
    [
      'foreL',
      'armL',
      0,
      -0.3,
      0,
      [
        shaft(0.27, 0.026),
        clay(0.026)
          .ball([0.05, -0.18, 0.09], [0.26, 0.27, 0.05], '#7a5236', { pat: PAT.PLANK })
          .dig([0.05, -0.18, 0.02], [0.24, 0.25, 0.04], '#3a2618', { k: 0.02 })
          .dig([0.3, -0.05, 0.1], [0.07, 0.05, 0.12], '#3a2618', { k: 0.01 })
          .bake({ ao: 0.4 }),
        part(tor(0.255, 0.024, 22, 5.6).rotateZ(0.9).translate(0.05, -0.18, 0.1), '#a0a6b4', IR),
        part(sph(0.075, 10, 6).scale(1, 1, 0.7).translate(0.05, -0.18, 0.135), '#c8ccd8', IR),
        ...range(4, (i) =>
          part(
            box(0.03, 0.17, 0.02)
              .translate(0, 0.15, 0)
              .rotateZ(i * 1.571 + 0.4)
              .translate(0.05, -0.18, 0.135),
            '#8a90a0',
            IR,
          ),
        ),
      ],
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      ['leg' + k, 'body', s * 0.095, -0.04, 0, [shaft(0.37, 0.034)]],
      [
        'shin' + k,
        'leg' + k,
        0,
        -0.38,
        0,
        [
          shaft(0.36, 0.03),
          clay(0.021)
            .ball([0, -0.4, -0.02], [0.04, 0.035, 0.05], BONE, B)
            .each(3, (i, c) =>
              c.limb(
                [
                  [0, -0.4, 0.02, 0.02],
                  [(i - 1) * 0.034, -0.42, 0.15, 0.015],
                ],
                BONE,
                { ...B, k: 0.02 },
              ),
            )
            .bake(),
          ...(s > 0
            ? [
                clay(0.024)
                  .ball([0, -0.16, 0.025], [0.062, 0.16, 0.055], RUST, IR)
                  .ball([0, -0.01, 0.035], [0.06, 0.055, 0.05], '#a8adba', { ...IR, k: 0.01 })
                  .bake(),
              ]
            : [
                part(tor(0.036, 0.018, 9).rotateX(1.571).translate(0, -0.12, 0), '#7a3048', { pat: PAT.CLOTH }),
                part(tor(0.034, 0.018, 9).rotateX(1.4).translate(0, -0.16, 0), '#8a3a52', { pat: PAT.CLOTH }),
              ]),
        ],
      ],
    ]),
  ],
  pose: (b, m) => {
    gait(b, m, 0.85, 0.07);
    const p = S(m.walk * TAU),
      h = m.hurt ?? 0,
      q = S(m.t * 2 + m.seed);
    b.body.position.y -= 0.03 + m.wind * 0.05 + m.hit * 0.06;
    b.body.position.z += m.hit * 0.1;
    b.body.rotation.y += -m.wind * 0.35 + m.hit * 0.45;
    b.legL.rotation.x += -0.12 - m.hit * 0.45;
    b.legR.rotation.x += 0.1 + m.hit * 0.35;
    b.torso.rotation.x = 0.2 + q * 0.03 - m.wind * 0.22 + m.hit * 0.5 - h * 0.45 + 0.08 * m.mv;
    b.torso.rotation.y = -p * 0.2 * m.mv - m.wind * 0.55 + m.hit * 0.7;
    b.torso.rotation.z = -p * 0.06 * m.mv + h * 0.15;
    b.head.rotation.x = -0.18 + h * 0.4 - m.hit * 0.25;
    b.head.rotation.y = p * 0.15 * m.mv + m.wind * 0.6 - m.hit * 0.5;
    b.head.rotation.z = S(m.t * 1.3 + m.seed) * 0.12 + h * 0.3;
    b.jaw.rotation.x =
      0.06 + Math.max(0, S(m.t * 11 + m.seed)) * 0.1 * (S(m.t * 0.9 + m.seed) > 0.3 ? 1 : 0) + m.wind * 0.35 + m.hit * 0.6 + h * 0.5;
    b.armR.rotation.x = -0.35 + p * 0.35 * m.mv - m.wind * 2.5 - m.hit * 0.75;
    b.armR.rotation.z = -0.28 - m.wind * 0.35 + m.hit * 0.45;
    b.foreR.rotation.x = -0.75 - m.wind * 0.35 + m.hit * 0.75;
    b.armL.rotation.x = -0.65 - p * 0.2 * m.mv + m.hit * 0.9 - h * 0.5;
    b.armL.rotation.z = 0.25 + m.hit * 0.4;
    b.foreL.rotation.x = -0.9 + m.wind * 0.25;
    b.foreL.rotation.y = -0.45;
    b.cape.rotation.x = 0.12 + q * 0.05;
    b.cape2.rotation.x = 0.08 + S(m.t * 2 + m.seed - 1) * 0.08;
  },
};

const ROBE = '#a8c4ee';
export const ghost: Model = {
  glow: [0.3, 1.0, 1.9],
  cloth: '#7f9cc8',
  rim: [0.12, 0.3, 0.5],
  springs: [
    ...list(9, (i): Spring => ['s' + i, 1, 0.1, 0.4]),
    ...list(9, (i): Spring => ['e' + i, 3, 0.13, 0.4]),
    ['sleeveL', 2, 0.1],
    ['sleeveR', 2, 0.1],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      1.05,
      0,
      [
        // hood drawn forward over the skull, hunched shoulders
        clay(0.028)
          .ball([0, 0.44, -0.02], [0.2, 0.22, 0.22], ROBE, { ...SH0(), k: 0.05 })
          .limb(
            [
              [0, 0.6, -0.04, 0.12],
              [0, 0.66, -0.2, 0.06],
              [0, 0.58, -0.32, 0.02],
            ],
            ROBE,
            { ...SH0(), k: 0.08 },
          )
          .ball([0, 0.2, -0.03], [0.29, 0.14, 0.19], '#8eaade', { ...SH0(), k: 0.08 })
          .limb(
            [
              [0, 0.12, 0, 0.2],
              [0, -0.22, 0, 0.21],
            ],
            '#8eaade',
            { ...SH0(), k: 0.1 },
          )
          .dig([0, 0.41, 0.17], [0.135, 0.16, 0.16], '#0a1226', { k: 0.03 })
          .bake({ ao: 0.85, bump: [0.04, 7, 2] }),
        ...skull(0.86, '#a8f4ff', 3.4).map((g) => g.translate(0, 0.3, 0.03)),
        part(tor(0.215, 0.018, 16).rotateX(1.571).translate(0, -0.12, 0), '#5a6278', IR),
        part(
          tube(
            [
              [0.12, -0.12, 0.18, 0.014],
              [0.14, -0.26, 0.21, 0.014],
              [0.12, -0.42, 0.2, 0.014],
            ],
            5,
          ),
          '#5a6278',
          IR,
        ),
      ],
    ],
    ['jaw', 'body', 0, 0.305, 0.03, jawbone(0.86)],
    ...range(9, (i): Bone[] => {
      const a = (i / 9) * TAU;
      return [
        [
          's' + i,
          'body',
          S(a) * 0.19,
          -0.14,
          C(a) * 0.19,
          [
            rag(0.2, 0.4, i % 2 ? '#8eaade' : '#7a98d0', 0.25, 0.05, i, 1)
              .rotateX(-0.16)
              .rotateY(a),
          ],
        ],
        [
          'e' + i,
          's' + i,
          S(a) * 0.06,
          -0.36,
          C(a) * 0.06,
          [rag(0.23, 0.42, i % 2 ? '#7a98d0' : '#6484c4', 1.15, 0.06, i + 4, 1).rotateY(a)],
        ],
      ];
    }),
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'body',
        s * 0.24,
        0.22,
        0,
        [
          clay(0.026)
            .limb(
              [
                [0, 0, 0, 0.08],
                [s * 0.02, -0.34, 0.02, 0.1],
              ],
              ROBE,
              SH0(),
            )
            .dig([s * 0.02, -0.46, 0.02], [0.085, 0.14, 0.085], '#16203c', { k: 0.02 })
            .bake(),
          part(
            tube(
              [
                [0, -0.2, 0, 0.026],
                [0.01 * s, -0.44, 0.02, 0.022],
                [0, -0.52, 0.03, 0.036],
              ],
              6,
            ),
            '#d4e4f4',
            B,
          ),
          ...range(4, (i) =>
            part(
              tube(
                [
                  [(i - 1.5) * 0.02, -0.51, 0.03, 0.013],
                  [(i - 1.5) * 0.05, -0.6, 0.06, 0.013],
                  [(i - 1.5) * 0.06, -0.72, 0.03, 0.009],
                  [(i - 1.5) * 0.055, -0.8, -0.02, 0.002],
                ],
                5,
                8,
              ),
              '#e8f4ff',
              B,
            ),
          ),
        ],
      ],
      ['sleeve' + k, 'arm' + k, s * 0.02, -0.34, -0.06, [rag(0.18, 0.34, '#7a98d0', 1.0, 0.05, s, 1)]],
    ]),
  ],
  pose: (b, m) => {
    const q = S(m.t * 2.2 + m.seed),
      h = m.hurt ?? 0;
    b.body.position.y += q * 0.08 + m.wind * 0.18 - m.hit * 0.1;
    b.body.position.z += m.hit * 0.25 - m.wind * 0.12;
    b.body.rotation.x = 0.1 + m.mv * 0.32 - m.wind * 0.45 + m.hit * 0.6 - h * 0.4;
    b.body.rotation.z = C(m.t * 1.6 + m.seed) * 0.06 + h * 0.2;
    b.body.rotation.y = S(m.t * 1.1 + m.seed) * 0.1;
    b.jaw.rotation.x = 0.08 + m.wind * 0.55 + m.hit * 0.75 + h * 0.3;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        w = S(m.t * 3.1 + i * 1.3 + m.seed) * 0.13,
        o = 0.06 + m.wind * 0.35 + w;
      b['s' + i].rotation.set(-C(a) * o, 0, S(a) * o);
      const o2 = 0.04 + S(m.t * 3.1 + i * 1.3 + m.seed - 1.1) * 0.24;
      b['e' + i].rotation.set(-C(a) * o2, 0, S(a) * o2);
    }
    for (const [k, s] of LR) {
      b['arm' + k].rotation.x = -0.95 + q * 0.12 - m.wind * 1.5 + m.hit * 0.55;
      b['arm' + k].rotation.z = s * (0.28 + m.wind * 0.75 - m.hit * 0.45);
    }
  },
};
function SH0() {
  return { pat: PAT.SHROUD };
}

export const hound: Model = {
  glow: [0.3, 0.8, 2.2],
  rim: [0.08, 0.13, 0.26],
  rise: 0.9,
  springs: [
    ['tail', 1, -0.05, 0.6],
    ['tail2', 3, -0.06, 0.7],
    ['mane', 2, -0.04, 0.2],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.6,
      0,
      [
        // deep chest, cut open to the ribs, narrow waist, lean hips
        clay(0.027)
          .ball([0, 0.02, 0.2], [0.17, 0.22, 0.25], '#66708c', { ...FU, k: 0.06 })
          .limb(
            [
              [0, 0.06, 0.05, 0.13],
              [0, 0.07, -0.18, 0.1],
            ],
            '#586280',
            { ...FU, k: 0.08 },
          )
          .ball([0, 0.05, -0.27], [0.135, 0.15, 0.17], '#66708c', { ...FU, k: 0.07 })
          .limb(
            [
              [0, 0.1, 0.3, 0.15],
              [0, 0.22, 0.45, 0.11],
            ],
            '#727ea0',
            { ...FU, k: 0.08 },
          )
          .both((s, c) =>
            c
              .ball([s * 0.12, 0.05, 0.28], [0.08, 0.16, 0.11], '#727ea0', { ...FU, k: 0.05 })
              .dig([s * 0.17, -0.03, 0.08], [0.09, 0.13, 0.15], '#14204a', { k: 0.03 }),
          )
          .bake({ low: '#3a4058', lowK: 0.5 }),
        ...range(4, (i) =>
          sides((s) =>
            part(
              tube(
                [
                  [s * 0.04, 0.17, 0.2 - i * 0.075, 0.017],
                  [s * 0.15, 0.07, 0.19 - i * 0.075, 0.019],
                  [s * 0.13, -0.08, 0.2 - i * 0.07, 0.016],
                  [s * 0.03, -0.15, 0.21 - i * 0.06, 0.012],
                ],
                6,
              ),
              '#efe4c8',
              B,
            ),
          ),
        ),
        part(sph(0.075, 9, 7).scale(1, 1, 1.5).translate(0, 0, 0.09), '#5fa8ff', GL(2.2)),
        ...range(7, (i) =>
          part(
            tube(
              [
                [0, 0.17 - Math.abs(i - 2) * 0.008, 0.28 - i * 0.1, 0.032],
                [0, 0.29 - Math.abs(i - 2) * 0.02, 0.23 - i * 0.1, 0.004],
              ],
              5,
              3,
            ),
            BONE,
            B,
          ),
        ),
      ],
    ],
    [
      'mane',
      'body',
      0,
      0.24,
      0.32,
      range(15, (i) => {
        const a = ((i % 5) - 2) * 0.52,
          r = Math.floor(i / 5);
        return part(
          tube(
            [
              [S(a) * 0.1, C(a) * 0.05 - 0.02, 0.1 - r * 0.1, 0.045],
              [S(a) * 0.16, C(a) * 0.13, 0.02 - r * 0.1, 0.03],
              [S(a) * 0.2, C(a) * 0.18, -0.12 - r * 0.1, 0.003],
            ],
            5,
          ),
          i % 2 ? '#8a97bc' : '#465070',
          FU,
        );
      }),
    ],
    [
      'head',
      'body',
      0,
      0.27,
      0.5,
      [
        clay(0.022)
          .ball([0, 0.03, 0.02], [0.105, 0.095, 0.12], BONE, { ...B, k: 0.03 })
          .limb(
            [
              [0, 0.0, 0.1, 0.075],
              [0, -0.035, 0.27, 0.046],
            ],
            BONE,
            { ...B, k: 0.04 },
          )
          .ball([0, -0.015, 0.32], [0.035, 0.03, 0.03], '#8a7a5a', { ...B, k: 0.02 })
          .both((s, c) =>
            c
              .ball([s * 0.065, 0.075, 0.09], [0.04, 0.022, 0.05], '#f4ecd4', { ...B, k: 0.02 })
              .ball([s * 0.09, -0.01, 0.04], [0.03, 0.025, 0.07], '#f4ecd4', { ...B, k: 0.02 })
              .dig([s * 0.078, 0.042, 0.1], [0.046, 0.036, 0.05], '#0a0c1c', { k: 0.01 })
              .dig([s * 0.022, 0.0, 0.345], 0.014, '#1a1420', { k: 0.006 }),
          )
          .ball([0, 0.1, -0.05], [0.12, 0.07, 0.1], '#66708c', { ...FU, k: 0.03 })
          .bake({ low: '#a08c66', lowK: 0.6 }),
        ...sides((s) => [
          part(sph(0.024, 6, 5).translate(s * 0.078, 0.044, 0.1), '#7fd0ff', GL(3.4)),
          part(
            tube(
              [
                [s * 0.075, 0.09, -0.03, 0.042],
                [s * 0.15, 0.22, -0.05, 0.036],
                [s * 0.17, 0.36, -0.1, 0.003],
              ],
              5,
            ),
            '#66708c',
            FU,
          ),
          part(
            tube(
              [
                [s * 0.036, -0.05, 0.28, 0.015],
                [s * 0.04, -0.1, 0.29, 0.011],
                [s * 0.036, -0.135, 0.275, 0.002],
              ],
              5,
            ),
            '#fff6dc',
            B,
          ),
          ...range(4, (i) =>
            part(
              tube(
                [
                  [s * (0.042 + i * 0.006), -0.045, 0.23 - i * 0.04, 0.01],
                  [s * (0.044 + i * 0.006), -0.082, 0.23 - i * 0.04, 0.002],
                ],
                4,
                2,
              ),
              '#f4ecd4',
              B,
            ),
          ),
        ]),
      ],
    ],
    [
      'jaw',
      'head',
      0,
      -0.055,
      0.04,
      [
        clay(0.02)
          .both((s, c) =>
            c.limb(
              [
                [s * 0.07, 0.01, 0, 0.024],
                [s * 0.045, -0.025, 0.12, 0.02],
                [0, -0.02, 0.25, 0.022],
              ],
              '#cdbd94',
              { ...B, k: 0.02 },
            ),
          )
          .bake(),
        ...sides((s) =>
          range(4, (i) =>
            part(
              tube(
                [
                  [s * (0.026 + i * 0.008), -0.005, 0.23 - i * 0.045, 0.01],
                  [s * (0.03 + i * 0.008), 0.035 - i * 0.004, 0.235 - i * 0.045, 0.002],
                ],
                4,
                2,
              ),
              '#f4ecd4',
              B,
            ),
          ),
        ),
        part(sph(0.03, 7, 5).scale(1, 0.4, 3).translate(0, 0.0, 0.13), '#4a78d8', GL(0.8)),
      ],
    ],
    [
      'tail',
      'body',
      0,
      0.12,
      -0.4,
      range(4, (i) =>
        part(
          sph(0.036 - i * 0.004, 7, 5)
            .scale(1, 1, 1.4)
            .translate(0, 0.015 * i, -0.03 - i * 0.065),
          BONE,
          B,
        ),
      ),
    ],
    [
      'tail2',
      'tail',
      0,
      0.05,
      -0.27,
      range(5, (i) =>
        part(
          sph(0.023 - i * 0.003, 6, 5)
            .scale(1, 1, 1.5)
            .translate(0, 0.02 * i, -0.03 - i * 0.052),
          BONE,
          B,
        ),
      ),
    ],
    ...(['FL', 'FR', 'BL', 'BR'] as const).flatMap((k): Bone[] => {
      const s = k[1] === 'L' ? 1 : -1,
        f = k[0] === 'F';
      return [
        [
          'l' + k,
          'body',
          s * 0.13,
          f ? 0.02 : 0.05,
          f ? 0.29 : -0.3,
          [
            f
              ? clay(0.024)
                  .limb(
                    [
                      [0, 0, 0, 0.085],
                      [s * 0.02, -0.14, -0.04, 0.06],
                      [s * 0.01, -0.27, -0.05, 0.036],
                    ],
                    '#66708c',
                    { ...FU, k: 0.05 },
                  )
                  .bake({ low: '#465070' })
              : clay(0.024)
                  .ball([0, -0.04, 0], [0.075, 0.14, 0.12], '#66708c', { ...FU, k: 0.05 })
                  .limb(
                    [
                      [0, -0.08, 0.03, 0.08],
                      [s * 0.01, -0.24, 0.09, 0.04],
                    ],
                    '#66708c',
                    { ...FU, k: 0.05 },
                  )
                  .bake({ low: '#465070' }),
          ],
        ],
        [
          'k' + k,
          'l' + k,
          s * 0.01,
          f ? -0.27 : -0.24,
          f ? -0.05 : 0.09,
          [
            ...(f
              ? [
                  part(
                    tube(
                      [
                        [0, 0, 0, 0.034],
                        [0, -0.14, 0.02, 0.022],
                        [0, -0.29, 0.03, 0.026],
                      ],
                      6,
                    ),
                    BONE,
                    B,
                  ),
                ]
              : [
                  part(
                    tube(
                      [
                        [0, 0, 0, 0.036],
                        [0, -0.12, -0.13, 0.024],
                        [0, -0.17, -0.15, 0.03],
                        [0, -0.35, -0.08, 0.024],
                      ],
                      6,
                      10,
                    ),
                    BONE,
                    B,
                  ),
                ]),
            clay(0.02)
              .ball([0, f ? -0.31 : -0.36, f ? 0.05 : -0.05], [0.045, 0.03, 0.06], '#cdbd94', B)
              .bake(),
            ...range(3, (i) =>
              part(
                tube(
                  [
                    [(i - 1) * 0.028, f ? -0.3 : -0.355, f ? 0.09 : -0.01, 0.014],
                    [(i - 1) * 0.034, f ? -0.33 : -0.385, f ? 0.15 : 0.05, 0.002],
                  ],
                  5,
                  3,
                ),
                '#3a3426',
                B,
              ),
            ),
          ],
        ],
      ];
    }),
  ],
  pose: (b, m) => {
    // Bounding gallop: the back arches and stretches with the legs
    const p = m.walk * TAU * 0.8,
      k = m.mv,
      h = m.hurt ?? 0,
      idle = S(m.t * 3 + m.seed);
    const leg = (n: string, ph: number, hind: number) => {
      const w = S(p + ph);
      b['l' + n].rotation.x = w * 1.0 * k + (m.an === 'atk' ? m.wind * (hind ? -0.4 : -0.3) : 0);
      b['k' + n].rotation.x = (hind ? -1 : 1) * Math.max(0, C(p + ph)) * (hind ? 0.55 : 1.1) * k * (hind ? -1 : 1);
    };
    leg('FL', 0, 0);
    leg('FR', 0.55, 0);
    leg('BL', 2.6, 1);
    leg('BR', 3.1, 1);
    b.body.position.y += S(p + 0.8) * 0.075 * k - m.wind * 0.17 + m.air * 0.1 + idle * 0.008 - h * 0.06;
    b.body.position.z += -m.wind * 0.12 + m.hit * 0.1;
    b.body.rotation.x = S(p) * 0.17 * k + m.wind * 0.2 - m.air * 0.3 + h * 0.15;
    b.body.rotation.z = h * 0.25;
    b.body.scale.z = 1 + S(p + 0.4) * 0.06 * k + m.air * 0.12 - m.wind * 0.08;
    b.head.rotation.x = -S(p) * 0.12 * k + m.wind * 0.12 - m.hit * 0.35 + idle * 0.05 - m.air * 0.1;
    b.head.rotation.y = S(m.t * 0.8 + m.seed) * 0.25 * (1 - k) * (1 - m.wind) + h * 0.4;
    b.jaw.rotation.x = 0.14 + m.wind * 0.55 + m.hit * 0.4 + m.air * 0.5 + h * 0.3 + Math.max(0, idle) * 0.06;
    b.tail.rotation.x = 0.35 + idle * 0.1 + m.wind * 0.5;
    b.tail.rotation.y = S(m.t * 4 + m.seed) * 0.25;
    b.tail2.rotation.y = S(m.t * 4 + m.seed - 0.9) * 0.4;
    b.mane.rotation.x = -m.wind * 0.35 + idle * 0.03;
    if (m.air > 0.2) {
      const a = m.air;
      b.lFL.rotation.x = b.lFR.rotation.x = -1.25 * a;
      b.lBL.rotation.x = b.lBR.rotation.x = 1.15 * a;
      b.kFL.rotation.x = b.kFR.rotation.x = 0.3;
      b.kBL.rotation.x = b.kBR.rotation.x = 0.2;
    }
  },
};
