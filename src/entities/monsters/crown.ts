import type { Bone } from '../../engine/rig';
import { clamp, part } from '../../engine/util';
import {
  AB,
  B,
  C,
  CL,
  GD,
  GL,
  IR,
  list,
  LR,
  oct,
  plate,
  range,
  S,
  sides,
  SK,
  SN,
  sph,
  STN,
  TAU,
  teeth,
  tor,
  type G,
  type Model,
} from './base';
import { biped, fighter, hoop, orbit, spike, T } from './kin';
import { heave, ringed } from './nests';
import { clay } from './sculpt';

const STEEL = '#7a7488',
  DARK = '#464058',
  GOLD = '#d8a848',
  BLOOD = '#8a1e34',
  VOID = '#241a3a',
  FIRE = '#ffd070';
const clamp1 = (x: number) => clamp(x, 0, 1);
/** A long blade along +z with a groove that glows. y is where the hand is. */
const sword = (y: number, len: number, wide: number, glow: string, grip = 0.3): G[] => [
  part(
    plate(
      [
        [-wide, 0],
        [wide, 0],
        [wide * 0.86, len * 0.8],
        [0, len],
        [-wide * 0.86, len * 0.8],
      ],
      wide * 0.42,
    )
      .rotateX(1.571)
      .rotateZ(1.571)
      .translate(0, y, 0.12),
    '#b0a8c0',
    IR,
  ),
  part(
    plate(
      [
        [-wide * 0.2, 0],
        [wide * 0.2, 0],
        [0, len * 0.78],
      ],
      wide * 0.52,
    )
      .rotateX(1.571)
      .rotateZ(1.571)
      .translate(0, y, 0.14),
    glow,
    GL(1.5),
  ),
  T(
    [
      [0, y - wide * 3.2, 0.2, wide * 0.25],
      [0, y - wide * 1.2, 0.1, wide * 0.5],
      [0, y + wide * 1.2, 0.1, wide * 0.5],
      [0, y + wide * 3.2, 0.2, wide * 0.25],
    ],
    GOLD,
    GD,
    7,
  ),
  T(
    [
      [0, y, 0.1, wide * 0.42],
      [0, y, -grip, wide * 0.4],
    ],
    '#4a2430',
    CL,
    7,
  ),
  part(oct(wide * 0.85).translate(0, y, -grip - wide * 0.4), glow, GL(1.2)),
];
const crown = (r: number, y: number, z: number, h: number, n: number, gem: string, burn = 0): G[] => [
  part(
    tor(r, r * 0.15, 28)
      .rotateX(1.571)
      .translate(0, y, z),
    GOLD,
    GD,
  ),
  part(
    tor(r * 1.03, r * 0.06, 28)
      .rotateX(1.571)
      .translate(0, y + r * 0.2, z),
    GOLD,
    GD,
  ),
  ...ringed(n, (a, i): G[] => {
    // one tine has snapped off
    const l = (i % 2 ? h * 0.62 : h) * (i === 4 ? 0.45 : 1),
      x = S(a) * r,
      q = z + C(a) * r;
    return [
      spike([x, y + r * 0.1, q], [S(a) * r * 0.3, l, C(a) * r * 0.3], r * 0.17, GOLD, GD, 0, 5),
      ...(i % 2
        ? []
        : [
            part(
              oct(r * 0.13)
                .scale(1, 1.4, 0.8)
                .translate(S(a) * r * 1.14, y + r * 0.08, z + C(a) * r * 1.14),
              gem,
              GL(1.4),
            ),
          ]),
      ...(burn
        ? [
            T(
              [
                [x * 1.1, y + l * 0.5, z + C(a) * r * 1.1, r * 0.2],
                [x * 1.2, y + l * 1.1, z + C(a) * r * 1.2, r * 0.17],
                [x * 1.05, y + l * 1.8, z + C(a) * r * 1.05, 0.004],
              ],
              i % 2 ? '#ff9a3c' : FIRE,
              GL(2.2),
              6,
            ),
          ]
        : []),
    ];
  }),
];
/** Torn cloak in two pieces. */
const cloak = (w: number, y: number, z: number, l: number, col: string, dark: string): Bone[] => [
  [
    'cape',
    'torso',
    0,
    y,
    z,
    [
      part(
        plate(
          [
            [-w * 0.8, 0],
            [w * 0.8, 0],
            [w * 1.05, -l * 0.5],
            [-w * 1.05, -l * 0.5],
          ],
          0.025,
        ),
        col,
        CL,
      ),
      ...range(5, (i) =>
        T(
          [
            [(i - 2) * w * 0.36, 0, -0.02, w * 0.09],
            [(i - 2) * w * 0.44, -l * 0.5, -0.03, w * 0.06],
          ],
          dark,
          CL,
          5,
        ),
      ),
    ],
  ],
  [
    'cape2',
    'cape',
    0,
    -l * 0.49,
    0,
    [
      part(
        plate(
          [
            [-w * 1.05, 0],
            [w * 1.05, 0],
            [w * 1.15, -l * 0.42],
            [w * 0.85, -l * 0.3],
            [w * 0.6, -l * 0.54],
            [w * 0.3, -l * 0.34],
            [0, -l * 0.58],
            [-w * 0.34, -l * 0.36],
            [-w * 0.64, -l * 0.52],
            [-w * 0.88, -l * 0.3],
            [-w * 1.15, -l * 0.46],
          ],
          0.025,
        ),
        dark,
        CL,
      ),
    ],
  ],
];

/** Shadow knight: a member of the king's guard, nothing but dark inside the plate. */
export const skyggeridder: Model = {
  glow: [2.2, 1.4, 0.4],
  rim: [0.3, 0.22, 0.32],
  rise: 1.8,
  springs: [
    ['cape', 1, 0.09, 0.3],
    ['cape2', 2, 0.12, 0.3],
    ['plume', 1, 0.12, 0.3],
  ],
  bones: () =>
    biped({
      hip: 0.88,
      sh: [0.3, 0.44, 0],
      arm: 0.34,
      leg: 0.4,
      legX: 0.14,
      neck: [0, 0.54, 0.05],
      body: [
        clay(0.03)
          .ball([0, 0, 0], [0.17, 0.12, 0.13], DARK, { ...IR, k: 0.03 })
          .bake(),
        hoop(0.175, 0.028, 0.05, GOLD, GD, 0.8),
        ...ringed(8, (a, i) =>
          part(
            plate(
              [
                [-0.066, 0],
                [0.066, 0],
                [0.076, -0.24],
                [0, -0.34],
                [-0.076, -0.24],
              ],
              0.02,
            )
              .rotateX(-0.22)
              .translate(0, 0.02, 0.145)
              .rotateY(a),
            i % 2 ? STEEL : DARK,
            IR,
          ),
        ),
      ],
      torso: [
        clay(0.028)
          .ball([0, 0.34, 0], [0.27, 0.19, 0.19], STEEL, { ...IR, k: 0.05 })
          .ball([0, 0.15, 0], [0.175, 0.17, 0.14], DARK, { ...IR, k: 0.04 })
          .both((s, c) =>
            c.limb(
              [
                [s * 0.22, 0.46, 0.1, 0.03],
                [s * 0.1, 0.3, 0.19, 0.036],
                [0, 0.12, 0.16, 0.024],
              ],
              '#6e667e',
              { ...IR, k: 0.03 },
            ),
          )
          .bake({ low: '#1c1826' }),
        part(oct(0.05).scale(1, 1.5, 0.6).translate(0, 0.35, 0.2), FIRE, GL(2.2)),
        ...sides((s) =>
          range(3, (i) =>
            clay(0.026)
              .ball([s * (0.32 + i * 0.035), 0.48 - i * 0.075, 0], [0.14 - i * 0.012, 0.075, 0.15 - i * 0.012], i % 2 ? DARK : STEEL, {
                ...IR,
                k: 0.02,
              })
              .dig([s * (0.31 + i * 0.03), 0.42 - i * 0.075, 0], [0.13, 0.06, 0.14], '#100c18')
              .bake(),
          ),
        ),
        ...sides((s) =>
          range(3, (i) =>
            spike([s * 0.33, 0.53, 0.08 - i * 0.09], [s * (0.14 - i * 0.02), 0.2 + i * 0.05, -0.05], 0.036, GOLD, GD, 0.01, 5),
          ),
        ),
      ],
      head: [
        part(sph(0.1, 10, 8).translate(0, 0.12, 0), '#08060e'),
        clay(0.02)
          .ball([0, 0.14, -0.01], [0.128, 0.155, 0.145], STEEL, { ...IR, k: 0.03 })
          .limb(
            [
              [0, 0.2, 0.11, 0.03],
              [0, 0.03, 0.155, 0.02],
            ],
            '#6e667e',
            { ...IR, k: 0.03 },
          )
          .both((s, c) =>
            c
              .dig([s * 0.052, 0.125, 0.14], [0.042, 0.016, 0.06], '#06040a', { k: 0.006 })
              .each(3, (i, d) => d.dig([s * (0.035 + i * 0.022), 0.05, 0.145], [0.006, 0.03, 0.05], '#06040a', { k: 0.004 })),
          )
          .bake(),
        ...sides((s) =>
          part(
            sph(0.019, 8, 6)
              .scale(1.6, 0.7, 1)
              .translate(s * 0.052, 0.125, 0.105),
            FIRE,
            GL(3),
          ),
        ),
        ...sides((s) =>
          T(
            [
              [s * 0.11, 0.2, -0.01, 0.036],
              [s * 0.2, 0.28, -0.04, 0.03],
              [s * 0.24, 0.42, 0.0, 0.004],
            ],
            GOLD,
            GD,
            7,
          ),
        ),
      ],
      upper: () => [
        clay(0.028)
          .limb(
            [
              [0, 0, 0, 0.078],
              [0, -0.32, 0, 0.058],
            ],
            DARK,
            IR,
          )
          .bake(),
      ],
      fore: (s) => [
        clay(0.026)
          .ball([0, 0, 0], [0.076, 0.07, 0.076], GOLD, { ...GD, k: 0.015 })
          .limb(
            [
              [0, -0.07, 0, 0.064],
              [0, -0.27, 0.01, 0.08],
            ],
            STEEL,
            { ...IR, k: 0.02 },
          )
          .ball([0, -0.35, 0.02], [0.06, 0.066, 0.07], DARK, { ...IR, k: 0.02 })
          .bake(),
        spike([s * 0.06, -0.1, 0], [s * 0.12, 0.12, -0.05], 0.036, STEEL, IR, 0, 5),
        ...(s < 0 ? sword(-0.36, 1.2, 0.062, FIRE) : []),
      ],
      thigh: () => [
        clay(0.028)
          .limb(
            [
              [0, 0.0, 0, 0.1],
              [0, -0.32, 0.01, 0.078],
            ],
            DARK,
            IR,
          )
          .bake(),
      ],
      shin: () => [
        clay(0.028)
          .ball([0, 0, 0.03], [0.08, 0.09, 0.085], GOLD, { ...GD, k: 0.015 })
          .limb(
            [
              [0, -0.08, 0, 0.074],
              [0, -0.34, 0, 0.064],
            ],
            STEEL,
            { ...IR, k: 0.02 },
          )
          .ball([0, -0.43, 0.06], [0.072, 0.05, 0.14], DARK, { ...IR, k: 0.03 })
          .bake(),
        spike([0, -0.43, 0.16], [0, 0.02, 0.13], 0.045, STEEL, IR, 0, 5),
      ],
      more: [
        ...cloak(0.26, 0.47, -0.16, 0.9, BLOOD, '#5a1426'),
        [
          'plume',
          'head',
          0,
          0.28,
          -0.03,
          range(6, (i) =>
            T(
              [
                [0, 0, -i * 0.024, 0.024],
                [0, 0.12 - i * 0.012, -0.11 - i * 0.035, 0.034],
                [0, -0.04 - i * 0.05, -0.32 - i * 0.012, 0.004],
              ],
              i % 2 ? BLOOD : '#c0344c',
              CL,
              5,
            ),
          ),
        ],
      ],
    }),
  pose: (b, m) => {
    fighter(b, m, { stride: 0.95, bob: 0.07, hunch: 0.16, right: [-0.55, -0.3, -0.75], left: [-0.3, 0.3, -0.7] });
    b.cape.rotation.x = 0.16 + S(m.t * 1.9) * 0.03;
    b.cape2.rotation.x = 0.1 + S(m.t * 1.9 - 0.9) * 0.05;
  },
};

/** Court mage: a tall collar, four hands and a face that is only a mask. */
export const hoffmagiker: Model = {
  glow: [1.8, 0.4, 2.6],
  rim: [0.34, 0.16, 0.4],
  springs: [...list(6, (i): [string, number, number, number] => ['v' + i, 1, 0.1, 0.4]), ['cape', 1, 0.09, 0.3], ['cape2', 2, 0.12, 0.3]],
  bones: () => [
    ['body', null, 0, 1.0, 0, []],
    [
      'torso',
      'body',
      0,
      0,
      0,
      [
        clay(0.028)
          .ball([0, 0.36, 0], [0.22, 0.13, 0.14], '#4a2468', { ...CL, k: 0.06 })
          .limb(
            [
              [0, 0.3, 0, 0.13],
              [0, 0.05, 0, 0.1],
              [0, -0.35, 0, 0.17],
            ],
            '#5a2c7c',
            { ...CL, k: 0.06 },
          )
          .bake({ low: VOID }),
        part(
          plate(
            [
              [-0.05, 0.36],
              [0.05, 0.36],
              [0.07, -0.1],
              [0.05, -0.5],
              [-0.05, -0.5],
              [-0.07, -0.1],
            ],
            0.02,
          )
            .rotateX(-0.05)
            .translate(0, 0, 0.13),
          GOLD,
          GD,
        ),
        ...range(4, (i) =>
          part(
            oct(0.028)
              .scale(1, 1.3, 0.7)
              .translate(0, 0.26 - i * 0.14, 0.158 + i * 0.006),
            '#e070ff',
            GL(1.8),
          ),
        ),
        hoop(0.115, 0.026, 0.03, GOLD, GD),
        // the collar stands like a fan behind the head
        ...range(9, (i) => {
          const a = (i - 4) * 0.33;
          return [
            part(
              plate(
                [
                  [-0.055, 0],
                  [0.055, 0],
                  [0.085, 0.36],
                  [0, 0.46 - Math.abs(i - 4) * 0.02],
                  [-0.085, 0.36],
                ],
                0.012,
              )
                .rotateX(-0.42)
                .rotateZ(-a * 0.75)
                .translate(S(a) * 0.15, 0.4, -0.08 + C(a) * -0.03),
              i % 2 ? '#7a2c5c' : '#5a2c7c',
              CL,
            ),
            part(sph(0.024, 7, 5).translate(S(a) * 0.15 + S(a * 0.75) * 0.46, 0.4 + C(a * 0.75) * 0.4, -0.29), GOLD, GD),
          ];
        }),
        ...sides((s) =>
          clay(0.028)
            .ball([s * 0.22, 0.41, 0], [0.12, 0.075, 0.13], GOLD, { ...GD, k: 0.02 })
            .dig([s * 0.22, 0.36, 0], [0.11, 0.065, 0.12], '#3a1c10')
            .bake(),
        ),
      ],
    ],
    [
      'head',
      'torso',
      0,
      0.46,
      0.05,
      [
        part(sph(0.105, 11, 8).scale(1, 1.2, 1).translate(0, 0.12, -0.02), '#120a1c', AB),
        clay(0.018)
          .ball([0, 0.12, 0.03], [0.092, 0.135, 0.085], '#f0e4d0', { ...B, k: 0.02 })
          .limb(
            [
              [0, 0.12, 0.11, 0.013],
              [0, 0.07, 0.13, 0.015],
            ],
            '#f0e4d0',
            { ...B, k: 0.012 },
          )
          .dig([0, 0.12, -0.07], [0.12, 0.2, 0.1], '#2a1a30', { k: 0.01 })
          .both((s, c) =>
            c
              .dig([s * 0.04, 0.13, 0.115], [0.028, 0.012, 0.03], '#1a0a24', { k: 0.006 })
              .dig([s * 0.022, 0.035, 0.105], [0.026, 0.006, 0.03], '#1a0a24', { k: 0.004, rot: [0, 0, s * 0.5] }),
          )
          .bake(),
        ...sides((s) =>
          part(
            sph(0.014, 8, 6)
              .scale(1.5, 0.7, 1)
              .translate(s * 0.04, 0.13, 0.095),
            '#f0a0ff',
            GL(3),
          ),
        ),
        ...sides((s) =>
          part(
            plate(
              [
                [-0.008, 0],
                [0.008, 0],
                [0, -0.09],
              ],
              0.008,
            ).translate(s * 0.04, 0.115, 0.112),
            '#c02a5a',
            { emis: 0.4 },
          ),
        ),
        // hat of office: a tall split mitre leaning back
        ...sides((s) =>
          T(
            [
              [s * 0.05, 0.22, -0.03, 0.085],
              [s * 0.12, 0.4, -0.11, 0.062],
              [s * 0.23, 0.52, -0.1, 0.035],
              [s * 0.29, 0.46, -0.03, 0.014],
            ],
            s > 0 ? '#7a2c5c' : '#5a2c7c',
            CL,
            9,
            14,
          ),
        ),
        ...sides((s) => part(sph(0.034, 8, 6).translate(s * 0.29, 0.44, -0.02), GOLD, GD)),
        part(tor(0.108, 0.022, 20).rotateX(1.35).translate(0, 0.215, -0.01), GOLD, GD),
        part(oct(0.034).scale(1, 1.4, 0.7).translate(0, 0.215, 0.11), '#e070ff', GL(2)),
      ],
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'torso',
        s * 0.23,
        0.38,
        0.01,
        [
          clay(0.026)
            .limb(
              [
                [0, 0, 0, 0.065],
                [0, -0.26, 0, 0.07],
              ],
              '#5a2c7c',
              CL,
            )
            .bake({ low: VOID }),
        ],
      ],
      [
        'fore' + k,
        'arm' + k,
        0,
        -0.26,
        0,
        [
          // wide sleeve, thin hand
          part(tor(0.115, 0.018, 18).rotateX(1.571).scale(0.9, 1, 1.25).translate(0, -0.27, -0.02), GOLD, GD),
          clay(0.026)
            .limb(
              [
                [0, 0, 0, 0.068],
                [0, -0.26, -0.02, 0.11],
              ],
              '#7a2c5c',
              CL,
            )
            .dig([0, -0.3, -0.02], [0.09, 0.08, 0.12], VOID)
            .bake(),
          T(
            [
              [0, -0.2, 0, 0.024],
              [0, -0.34, 0.01, 0.026],
            ],
            '#d8c8d8',
            SK,
            6,
          ),
          ...range(4, (i) =>
            T(
              [
                [(i - 1.5) * 0.016, -0.34, 0.01, 0.012],
                [(i - 1.5) * 0.034, -0.42, 0.02, 0.01],
                [(i - 1.5) * 0.036, -0.5, 0.06, 0.002],
              ],
              '#d8c8d8',
              SK,
              5,
            ),
          ),
        ],
      ],
      // the other pair of hands belongs to nobody
      [
        'aux' + k,
        'body',
        s * 0.55,
        0.3,
        0.2,
        [
          part(sph(0.05, 9, 7).scale(1, 1.1, 0.7), '#f0e4d0', B),
          ...range(4, (i) =>
            T(
              [
                [(i - 1.5) * 0.024, 0.04, 0, 0.015],
                [(i - 1.5) * 0.04, 0.12, 0.03, 0.012],
                [(i - 1.5) * 0.036, 0.18, 0.09, 0.003],
              ],
              '#f0e4d0',
              B,
              5,
            ),
          ),
          T(
            [
              [s * -0.045, -0.01, 0.01, 0.015],
              [s * -0.1, 0.04, 0.05, 0.004],
            ],
            '#f0e4d0',
            B,
            5,
          ),
          part(sph(0.045, 10, 8).translate(0, 0.1, 0.11), '#e070ff', GL(2)),
          hoop(0.05, 0.014, -0.05, GOLD, GD),
        ],
      ],
    ]),
    ...list(6, (i): Bone => {
      const a = (i / 6) * TAU + 0.3;
      return [
        'v' + i,
        'body',
        S(a) * 0.13,
        -0.3,
        C(a) * 0.12,
        [
          part(
            plate(
              [
                [-0.09, 0],
                [0.09, 0],
                [0.15, -0.36],
                [0.06, -0.66],
                [0, -0.5],
                [-0.08, -0.7],
                [-0.14, -0.36],
              ],
              0.012,
            )
              .rotateX(-0.2)
              .rotateY(a),
            i % 2 ? '#5a2c7c' : '#3e1c5a',
          ),
        ],
      ];
    }),
    ...cloak(0.24, 0.42, -0.14, 0.95, '#3e1c5a', VOID),
    ...list(4, (i): Bone => [
      'r' + i,
      'body',
      0,
      0,
      0,
      [
        part(
          plate(
            [
              [-0.06, -0.08],
              [0.06, -0.08],
              [0.06, 0.08],
              [-0.06, 0.08],
            ],
            0.016,
          ),
          '#e8dcc0',
          B,
        ),
        part(
          plate(
            [
              [-0.03, -0.05],
              [0.03, -0.05],
              [0, 0.055],
            ],
            0.024,
          ),
          '#e070ff',
          GL(1.6),
        ),
      ],
    ]),
  ],
  pose: (b, m) => {
    fighter(b, m, { float: true, hunch: 0.06, right: [-0.55, -0.35, -0.9], left: [-0.55, 0.35, -0.9] });
    const w = m.wind,
      x = m.hit;
    b.body.position.y += S(m.t * 1.5 + m.seed) * 0.06 + w * 0.14 - x * 0.08;
    b.body.rotation.x += m.mv * 0.16;
    for (const [k, s] of LR) {
      const a = m.t * 0.9 + (s > 0 ? 0 : 2);
      b['aux' + k].position.set(s * (0.56 + w * 0.14 - x * 0.2), 0.28 + S(a * 1.7) * 0.07 + w * 0.36, 0.18 + C(a) * 0.06 + x * 0.35);
      b['aux' + k].rotation.set(-0.2 - w * 0.3 + x * 0.9, S(a) * 0.3, -s * (0.25 + w * 0.5));
    }
    for (let i = 0; i < 6; i++) b['v' + i].rotation.x = S(m.t * 1.8 + i) * 0.05 + x * 0.2;
    orbit(b, m, 4, 0.5, -0.15, 1.1 + w * 6, 0.25);
  },
};

/** Gargoyle: rubble folded around ember eyes. */
export const gargoyle: Model = {
  glow: [2.4, 1.1, 0.3],
  rim: [0.24, 0.22, 0.28],
  rise: 1.4,
  bones: () => [
    ...biped({
      hip: 0.7,
      sh: [0.38, 0.5, 0.02],
      arm: 0.4,
      leg: 0.32,
      legX: 0.2,
      neck: [0, 0.56, 0.2],
      body: [
        clay(0.04)
          .ball([0, 0, 0], [0.25, 0.18, 0.22], '#7a7688', { ...STN, k: 0.05 })
          .bake({ bump: [0.03, 7, 1] }),
      ],
      torso: [
        clay(0.04)
          .ball([0, 0.2, 0], [0.27, 0.28, 0.23], '#8a8698', { ...STN, k: 0.08 })
          .ball([0, 0.44, 0], [0.4, 0.22, 0.27], '#9490a4', { ...STN, k: 0.1 })
          .both((s, c) => c.ball([s * 0.14, 0.42, 0.2], [0.16, 0.13, 0.1], '#9e9aae', { ...STN, k: 0.04 }))
          .bake({ low: '#565266', bump: [0.03, 7, 2] }),
        ...range(4, (i) => spike([0, 0.62 - i * 0.15, -0.22], [0, 0.12, -0.17], 0.06, '#6a667a', STN, 0.02, 5)),
        ...sides((s) =>
          T(
            [
              [s * 0.06, 0.36, 0.27, 0.012],
              [s * 0.16, 0.28, 0.25, 0.018],
              [s * 0.1, 0.14, 0.22, 0.01],
            ],
            '#ff9a3c',
            GL(1.4),
            5,
          ),
        ),
        // an old collar and chain
        part(
          tor(0.2, 0.034, 20)
            .rotateX(1.571 + 0.4)
            .translate(0, 0.58, 0.13),
          '#6a4c34',
          IR,
        ),
        ...range(4, (i) =>
          part(
            tor(0.036, 0.013, 9)
              .rotateY(i % 2 ? 1.571 : 0)
              .translate(0, 0.49 - i * 0.055, 0.32),
            '#6a4c34',
            IR,
          ),
        ),
      ],
      head: [
        clay(0.028)
          .ball([0, 0.12, 0], [0.19, 0.17, 0.18], '#8a8698', { ...STN, k: 0.05 })
          .ball([0, 0.04, 0.15], [0.14, 0.1, 0.13], '#9e9aae', { ...STN, k: 0.05 })
          .both((s, c) =>
            c
              .limb(
                [
                  [s * 0.04, 0.16, 0.2, 0.034],
                  [s * 0.15, 0.2, 0.12, 0.044],
                ],
                '#6a667a',
                { ...STN, k: 0.03 },
              )
              .dig([s * 0.075, 0.12, 0.18], [0.045, 0.03, 0.05], '#140c10', { k: 0.01 }),
          )
          .dig([0, -0.0, 0.26], [0.12, 0.028, 0.08], '#2a1010', { k: 0.012 })
          .bake({ bump: [0.02, 9, 3] }),
        ...sides((s) => part(sph(0.03, 9, 7).translate(s * 0.075, 0.12, 0.155), '#ffb050', GL(2.8))),
        ...teeth(6, 0.1, -0.02, 0.25, 0.05, 0.016),
        ...sides((s) =>
          T(
            [
              [s * 0.12, 0.24, 0, 0.055],
              [s * 0.26, 0.36, -0.08, 0.045],
              [s * 0.28, 0.54, -0.04, 0.006],
            ],
            '#6a667a',
            STN,
            7,
          ),
        ),
        ...sides((s) =>
          part(
            plate(
              [
                [0, -0.03],
                [0.17, 0.08],
                [0.24, 0.2],
                [0.09, 0.12],
                [0, 0.07],
              ],
              0.024,
            )
              .scale(s, 1, 1)
              .translate(s * 0.16, 0.1, -0.02),
            '#7a7688',
            STN,
          ),
        ),
      ],
      upper: (s) => [
        clay(0.04)
          .limb(
            [
              [0, 0.02, 0, 0.15],
              [s * 0.03, -0.2, 0, 0.125],
              [0, -0.4, 0, 0.09],
            ],
            '#8a8698',
            { ...STN, k: 0.05 },
          )
          .bake({ low: '#5e5a6e', bump: [0.02, 8, s] }),
      ],
      fore: (s) => [
        clay(0.038)
          .limb(
            [
              [0, 0, 0, 0.1],
              [0, -0.2, 0.01, 0.13],
              [0, -0.38, 0.02, 0.09],
            ],
            '#9490a4',
            { ...STN, k: 0.05 },
          )
          .ball([0, -0.46, 0.05], [0.11, 0.09, 0.12], '#7a7688', { ...STN, k: 0.03 })
          .bake({ bump: [0.02, 8, s + 4] }),
        ...range(3, (i) => spike([(i - 1) * 0.07, -0.5, 0.11], [(i - 1) * 0.02, -0.14, 0.09], 0.036, '#4e4a5c', STN, 0, 5)),
      ],
      thigh: (s) => [
        clay(0.038)
          .limb(
            [
              [0, 0.02, 0, 0.16],
              [s * 0.04, -0.3, 0.1, 0.12],
            ],
            '#8a8698',
            STN,
          )
          .bake({ bump: [0.02, 8, s + 7] }),
      ],
      shin: () => [
        clay(0.036)
          .limb(
            [
              [0, 0, 0.1, 0.11],
              [0, -0.2, -0.05, 0.085],
              [0, -0.32, 0.0, 0.085],
            ],
            '#7a7688',
            { ...STN, k: 0.04 },
          )
          .bake(),
        ...range(3, (i) =>
          T(
            [
              [(i - 1) * 0.07, -0.31, 0.03, 0.05],
              [(i - 1) * 0.1, -0.32, 0.16, 0.04],
              [(i - 1) * 0.11, -0.36, 0.25, 0.005],
            ],
            '#4e4a5c',
            STN,
            6,
          ),
        ),
      ],
    }),
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'wing' + k,
        'torso',
        s * 0.16,
        0.5,
        -0.2,
        [
          T(
            [
              [0, 0, 0, 0.075],
              [s * 0.26, 0.24, -0.08, 0.055],
              [s * 0.42, 0.5, -0.1, 0.05],
            ],
            '#7a7688',
            STN,
            8,
          ),
          part(
            plate(
              [
                [0, 0],
                [0.42, 0.5],
                [0.5, 0.0],
                [0.36, -0.1],
                [0.3, -0.36],
                [0.12, -0.22],
              ],
              0.028,
            )
              .scale(s, 1, 1)
              .translate(0, 0, -0.07),
            '#6a667a',
            STN,
          ),
          spike([s * 0.42, 0.48, -0.1], [s * 0.02, 0.17, 0.05], 0.045, '#4e4a5c', STN, 0, 5),
        ],
      ],
      [
        'tip' + k,
        'wing' + k,
        s * 0.42,
        0.5,
        -0.09,
        [
          T(
            [
              [0, 0, 0, 0.05],
              [s * 0.36, -0.06, -0.03, 0.034],
              [s * 0.66, -0.36, 0, 0.006],
            ],
            '#7a7688',
            STN,
            7,
          ),
          part(
            plate(
              [
                [0, 0],
                [0.36, -0.06],
                [0.66, -0.36],
                [0.46, -0.4],
                [0.42, -0.68],
                [0.24, -0.52],
                [0.08, -0.5],
              ],
              0.026,
            ).scale(s, 1, 1),
            '#6a667a',
            STN,
          ),
          T(
            [
              [0, 0, 0.0, 0.03],
              [s * 0.26, -0.3, 0.01, 0.024],
              [s * 0.42, -0.68, 0, 0.005],
            ],
            '#565266',
            STN,
            5,
          ),
        ],
      ],
    ]),
    [
      't0',
      'body',
      0,
      0,
      -0.18,
      [
        T(
          [
            [0, 0, 0, 0.1],
            [0, -0.14, -0.22, 0.075],
            [0, -0.2, -0.46, 0.055],
          ],
          '#7a7688',
          STN,
          7,
        ),
      ],
    ],
    [
      't1',
      't0',
      0,
      -0.2,
      -0.46,
      [
        T(
          [
            [0, 0, 0, 0.056],
            [0, 0.04, -0.22, 0.04],
            [0, 0.18, -0.36, 0.03],
          ],
          '#7a7688',
          STN,
          7,
        ),
        part(
          plate(
            [
              [0, -0.03],
              [0.09, 0.08],
              [0, 0.26],
              [-0.09, 0.08],
            ],
            0.03,
          ).translate(0, 0.17, -0.38),
          '#4e4a5c',
          STN,
        ),
      ],
    ],
  ],
  pose: (b, m) => {
    fighter(b, m, { stride: 0.75, bob: 0.09, mass: 1.4, hunch: 0.42, right: [-0.6, -0.25, -0.35], left: [-0.6, 0.25, -0.35] });
    const sl = m.an === 'sleep' ? clamp1(m.at * 4) : 0,
      dive = m.an === 'dive' ? 1 : 0,
      open = Math.max(dive, m.an === 'roar' ? Math.max(m.wind, m.hit) : 0, m.air),
      f = S(m.t * 13) * m.air;
    if (sl) {
      // Crouched on its pedestal, wings around it, perfectly still
      const k = sl;
      b.body.position.y -= 0.24 * k;
      b.torso.rotation.set(0.42 + 0.25 * k, 0, 0);
      b.torso.scale.setScalar(1);
      b.head.rotation.set(-0.35 * k, 0.1, 0);
      b.legL.rotation.set(-1.15 * k, 0, 0.25 * k);
      b.legR.rotation.set(-1.15 * k, 0, -0.25 * k);
      b.shinL.rotation.x = b.shinR.rotation.x = 1.3 * k;
      b.armL.rotation.set(-0.75, 0, 0.1);
      b.armR.rotation.set(-0.75, 0, -0.1);
    }
    if (dive) {
      b.body.rotation.x += 0.35;
      b.legL.rotation.x = b.legR.rotation.x = 0.6 - m.hit * 1.2;
      b.armL.rotation.x = b.armR.rotation.x = -1.5 + m.hit * 0.9;
    }
    for (const [k, s] of LR) {
      b['wing' + k].rotation.set(
        -0.1,
        s * (0.75 - open * 0.75 - sl * 1.0),
        s * (0.1 + sl * 0.15 - open * 0.55 + f * 0.6 + (1 - sl) * S(m.t * 1.7) * 0.03),
      );
      b['tip' + k].rotation.set(0, s * (0.5 * (1 - open) - sl * 0.9), s * (-0.75 * (1 - open) + f * 0.4));
    }
    b.t0.rotation.set(0.1, S(m.t * 1.6 + m.seed) * 0.25 * (1 - sl), 0);
    b.t1.rotation.set(0.1, S(m.t * 1.6 + m.seed - 0.9) * 0.3 * (1 - sl), 0);
  },
};

/** The Hollow King: the armour rules on, long after the man inside has gone. */
export const hulkonge: Model = {
  glow: [2.4, 1.5, 0.4],
  rim: [0.34, 0.26, 0.3],
  springs: [
    ['cape', 1, 0.06, 0.25],
    ['cape2', 2, 0.09, 0.25],
    ['kilt', 2, 0.07, 0.2],
  ],
  bones: () =>
    biped({
      hip: 1.36,
      waist: 0.08,
      sh: [0.55, 0.72, 0],
      arm: 0.56,
      leg: 0.6,
      legX: 0.22,
      neck: [0, 0.88, 0.1],
      body: [
        clay(0.042)
          .ball([0, 0, 0], [0.27, 0.18, 0.21], DARK, { ...IR, k: 0.03 })
          .bake(),
        hoop(0.28, 0.045, 0.08, GOLD, GD, 0.8, 30),
        part(oct(0.08).scale(1.2, 1, 0.6).translate(0, 0.08, 0.26), FIRE, GL(2)),
        ...ringed(9, (a, i) =>
          part(
            plate(
              [
                [-0.1, 0],
                [0.1, 0],
                [0.125, -0.36],
                [0, -0.52],
                [-0.125, -0.36],
              ],
              0.03,
            )
              .rotateX(-0.25)
              .translate(0, 0.02, 0.22)
              .rotateY(a),
            i % 2 ? STEEL : DARK,
            IR,
          ),
        ),
      ],
      torso: [
        // what is left of him
        part(sph(0.26, 14, 10).scale(1, 1.4, 0.8).translate(0, 0.42, -0.02), VOID, AB),
        clay(0.042)
          .ball([0, 0.56, 0.0], [0.5, 0.32, 0.32], STEEL, { ...IR, k: 0.06 })
          .ball([0, 0.26, 0], [0.3, 0.27, 0.23], DARK, { ...IR, k: 0.06 })
          .both((s, c) =>
            c
              .limb(
                [
                  [s * 0.4, 0.8, 0.12, 0.05],
                  [s * 0.2, 0.56, 0.32, 0.06],
                  [0, 0.22, 0.26, 0.036],
                ],
                '#6e667e',
                { ...IR, k: 0.04 },
              )
              .each(3, (i, d) =>
                d.limb(
                  [
                    [s * 0.06, 0.4 - i * 0.1, 0.24 - i * 0.01, 0.022],
                    [s * 0.24, 0.42 - i * 0.1, 0.17, 0.018],
                  ],
                  GOLD,
                  { ...GD, k: 0.012 },
                ),
              ),
          )
          // a wound straight through the breastplate
          .dig([0.0, 0.62, 0.3], [0.1, 0.15, 0.24], '#0a0612', { k: 0.03 })
          .bake({ low: '#1c1826' }),
        part(sph(0.075, 12, 9).translate(0, 0.62, 0.2), FIRE, GL(2.6)),
        ...ringed(7, (a) =>
          T(
            [
              [S(a) * 0.12, 0.62 + C(a) * 0.17, 0.33, 0.016],
              [S(a) * 0.23, 0.62 + C(a) * 0.28, 0.32, 0.004],
            ],
            FIRE,
            GL(1.6),
            5,
          ),
        ),
        // pauldrons shaped like lions' heads, crowned with blades
        ...sides((s) => [
          clay(0.04)
            .ball([s * 0.6, 0.8, 0], [0.27, 0.21, 0.29], GOLD, { ...GD, k: 0.04 })
            .ball([s * 0.64, 0.76, 0.22], [0.14, 0.12, 0.14], GOLD, { ...GD, k: 0.05 })
            .dig([s * 0.6, 0.62, 0], [0.25, 0.18, 0.27], '#3a2410', { k: 0.02 })
            .both((q, c) => c.dig([s * 0.64 + q * 0.06, 0.82, 0.34], 0.03, '#2a0c10', { k: 0.01 }))
            .bake(),
          ...sides((q) => part(sph(0.02, 7, 5).translate(s * 0.64 + q * 0.06, 0.82, 0.325), '#ff5a4a', GL(2.4))),
          ...range(5, (i) =>
            spike(
              [s * (0.5 + i * 0.06), 0.96 - i * 0.03, 0.12 - i * 0.07],
              [s * (0.08 + i * 0.07), 0.42 - i * 0.05, -0.1],
              0.06,
              i % 2 ? STEEL : GOLD,
              i % 2 ? IR : GD,
              0.02,
              5,
            ),
          ),
        ]),
        // ermine collar
        clay(0.05)
          .limb(
            [
              [-0.44, 0.84, 0.08, 0.12],
              [-0.2, 0.92, -0.18, 0.15],
              [0.2, 0.92, -0.18, 0.15],
              [0.44, 0.84, 0.08, 0.12],
            ],
            '#e8e0e8',
            { ...SN, k: 0.08 },
          )
          .bake({ low: '#a898b0', bump: [0.03, 8, 1] }),
      ],
      head: [
        part(sph(0.17, 12, 9).scale(1, 1.2, 1).translate(0, 0.2, 0), '#06040a', AB),
        clay(0.028)
          .ball([0, 0.24, -0.02], [0.22, 0.26, 0.24], STEEL, { ...IR, k: 0.04 })
          .dig([0, 0.17, 0.2], [0.13, 0.17, 0.2], '#06040a', { k: 0.02 })
          .limb(
            [
              [0, 0.36, 0.2, 0.03],
              [0, 0.17, 0.25, 0.024],
            ],
            GOLD,
            { ...GD, k: 0.02 },
          )
          .both((s, c) =>
            c.limb(
              [
                [s * 0.13, 0.3, 0.17, 0.034],
                [s * 0.15, 0.12, 0.17, 0.036],
                [s * 0.06, -0.02, 0.2, 0.022],
              ],
              GOLD,
              { ...GD, k: 0.02 },
            ),
          )
          .bake(),
        ...sides((s) =>
          part(
            sph(0.034, 10, 8)
              .scale(1.4, 0.75, 1)
              .translate(s * 0.068, 0.215, 0.15),
            FIRE,
            GL(3.4),
          ),
        ),
        // a beard of black smoke
        ...range(7, (i) => {
          const u = (i - 3) / 3;
          return T(
            [
              [u * 0.1, 0.06, 0.12 - u * u * 0.04, 0.05],
              [u * 0.14, -0.14, 0.2 - u * u * 0.08, 0.045],
              [u * 0.08, -0.4 + Math.abs(u) * 0.14, 0.24 - u * u * 0.08, 0.004],
            ],
            i % 2 ? '#3a2c58' : VOID,
            AB,
            6,
          );
        }),
        ...crown(0.25, 0.42, -0.02, 0.4, 9, '#ff4a5a'),
      ],
      upper: (s) => [
        clay(0.042)
          .limb(
            [
              [0, 0, 0, 0.14],
              [0, -0.52, 0, 0.105],
            ],
            DARK,
            IR,
          )
          .bake(),
        ...range(2, (i) =>
          clay(0.04)
            .ball([s * 0.02, -0.16 - i * 0.15, 0], [0.18 - i * 0.02, 0.1, 0.19 - i * 0.02], i ? DARK : STEEL, IR)
            .dig([s * 0.02, -0.24 - i * 0.15, 0], [0.16, 0.09, 0.17], '#100c18')
            .bake(),
        ),
      ],
      fore: (s) => [
        clay(0.04)
          .ball([0, 0, 0], [0.13, 0.12, 0.13], GOLD, { ...GD, k: 0.02 })
          .limb(
            [
              [0, -0.1, 0, 0.11],
              [0, -0.44, 0.02, 0.145],
            ],
            STEEL,
            { ...IR, k: 0.03 },
          )
          .ball([0, -0.57, 0.04], [0.11, 0.12, 0.125], DARK, { ...IR, k: 0.03 })
          .bake(),
        hoop(0.15, 0.024, -0.43, GOLD, GD),
        ...range(3, (i) => spike([s * 0.1, -0.12 - i * 0.12, 0], [s * 0.18, 0.15, -0.06], 0.045, STEEL, IR, 0, 5)),
        ...(s < 0
          ? sword(-0.6, 2.35, 0.13, FIRE, 0.5)
          : range(4, (i) =>
              T(
                [
                  [(i - 1.5) * 0.055, -0.64, 0.08, 0.034],
                  [(i - 1.5) * 0.06, -0.76, 0.12, 0.028],
                  [(i - 1.5) * 0.055, -0.86, 0.06, 0.005],
                ],
                STEEL,
                IR,
                6,
              ),
            )),
      ],
      thigh: () => [
        clay(0.042)
          .limb(
            [
              [0, 0, 0, 0.165],
              [0, -0.52, 0.01, 0.125],
            ],
            DARK,
            IR,
          )
          .bake(),
      ],
      shin: (s) => [
        clay(0.04)
          .ball([0, 0, 0.05], [0.14, 0.15, 0.14], GOLD, { ...GD, k: 0.02 })
          .limb(
            [
              [0, -0.12, 0, 0.13],
              [0, -0.52, 0, 0.11],
            ],
            STEEL,
            { ...IR, k: 0.03 },
          )
          .ball([0, -0.68, 0.1], [0.125, 0.085, 0.24], DARK, { ...IR, k: 0.05 })
          .bake(),
        spike([0, -0.68, 0.28], [0, 0.03, 0.22], 0.075, STEEL, IR, 0, 5),
        spike([s * 0.06, 0.04, 0.12], [s * 0.05, 0.22, 0.08], 0.05, GOLD, GD, 0, 5),
      ],
      more: [
        ...cloak(0.56, 0.84, -0.26, 1.9, BLOOD, '#5a1426'),
        [
          'kilt',
          'body',
          0,
          0.04,
          0.24,
          [
            part(
              plate(
                [
                  [-0.13, 0],
                  [0.13, 0],
                  [0.16, -0.72],
                  [0.05, -0.62],
                  [-0.02, -0.84],
                  [-0.09, -0.64],
                  [-0.16, -0.76],
                ],
                0.024,
              ),
              BLOOD,
              CL,
            ),
            part(
              plate(
                [
                  [-0.045, -0.12],
                  [0.045, -0.12],
                  [0, -0.44],
                ],
                0.032,
              ),
              GOLD,
              GD,
            ),
          ],
        ],
      ],
    }),
  pose: (b, m) => {
    fighter(b, m, { stride: 0.6, bob: 0.07, mass: 1.7, hunch: 0.1, right: [-0.4, -0.28, -0.75], left: [-0.15, 0.34, -0.45] });
    if (m.an === 'stun') {
      // On one knee, leaning on the sword
      const k = clamp1(m.at * 3);
      b.legR.rotation.x = 0.3 * k;
      b.shinR.rotation.x = 1.35 * k;
      b.legL.rotation.x = -1.3 * k;
      b.shinL.rotation.x = 1.3 * k;
      b.body.position.y -= 0.12 * k;
      b.armR.rotation.x -= 0.9 * k;
    }
    b.cape.rotation.x = 0.14 + S(m.t * 1.3) * 0.03 + m.wind * 0.1;
    b.cape2.rotation.x = 0.08 + S(m.t * 1.3 - 0.9) * 0.05 + m.hit * 0.3;
  },
};

/** An echo of the king: hollow helm, shroud and a sword of smoke. The real one wears fire. */
const echo = (real: boolean): Model => ({
  glow: real ? [2.8, 1.6, 0.4] : [0.8, 0.5, 1.8],
  rim: real ? [0.5, 0.34, 0.16] : [0.2, 0.16, 0.36],
  springs: [...list(7, (i): [string, number, number, number] => ['v' + i, 1, 0.08, 0.3]), ['cape', 1, 0.08, 0.3], ['cape2', 2, 0.1, 0.3]],
  bones: () => [
    ['body', null, 0, 1.12, 0, []],
    [
      'torso',
      'body',
      0,
      0,
      0,
      [
        clay(0.04)
          .ball([0, 0.46, 0], [0.38, 0.22, 0.24], '#4a4260', { ...IR, k: 0.06 })
          .limb(
            [
              [0, 0.4, 0, 0.22],
              [0, 0.0, 0, 0.17],
              [0, -0.3, 0, 0.2],
            ],
            VOID,
            { ...AB, k: 0.08 },
          )
          .bake(),
        ...sides((s) => [
          clay(0.04)
            .ball([s * 0.42, 0.56, 0], [0.19, 0.14, 0.2], '#5a5274', { ...IR, k: 0.02 })
            .dig([s * 0.42, 0.45, 0], [0.17, 0.12, 0.18], '#100c18')
            .bake(),
          ...range(3, (i) =>
            spike(
              [s * (0.4 + i * 0.05), 0.66 - i * 0.03, -0.02],
              [s * (0.08 + i * 0.07), 0.26 - i * 0.04, -0.06],
              0.042,
              '#5a5274',
              IR,
              0,
              5,
            ),
          ),
        ]),
      ],
    ],
    [
      'head',
      'torso',
      0,
      0.64,
      0.07,
      [
        part(sph(0.13, 10, 8).scale(1, 1.2, 1).translate(0, 0.16, 0), '#06040a', AB),
        clay(0.026)
          .ball([0, 0.18, -0.02], [0.165, 0.2, 0.18], '#5a5274', { ...IR, k: 0.03 })
          .dig([0, 0.13, 0.15], [0.1, 0.13, 0.15], '#06040a', { k: 0.02 })
          .bake(),
        ...sides((s) =>
          part(
            sph(0.026, 9, 7)
              .scale(1.4, 0.75, 1)
              .translate(s * 0.052, 0.16, 0.115),
            real ? FIRE : '#a890ff',
            GL(real ? 3.2 : 2),
          ),
        ),
        ...crown(0.19, 0.32, -0.02, 0.27, 9, real ? '#ff4a5a' : '#8a70d0', real ? 1 : 0),
      ],
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'torso',
        s * 0.4,
        0.5,
        0,
        [
          clay(0.04)
            .limb(
              [
                [0, 0, 0, 0.1],
                [0, -0.4, 0, 0.075],
              ],
              VOID,
              AB,
            )
            .bake(),
        ],
      ],
      [
        'fore' + k,
        'arm' + k,
        0,
        -0.42,
        0,
        [
          clay(0.036)
            .limb(
              [
                [0, 0, 0, 0.08],
                [0, -0.34, 0.01, 0.1],
              ],
              '#4a4260',
              { ...IR, k: 0.02 },
            )
            .ball([0, -0.44, 0.03], [0.08, 0.085, 0.09], '#3a3450', { ...IR, k: 0.02 })
            .bake(),
          ...(s < 0 ? sword(-0.46, 1.6, 0.09, real ? FIRE : '#8a70ff', 0.36) : []),
        ],
      ],
    ]),
    ...list(7, (i): Bone => {
      const a = (i / 7) * TAU;
      return [
        'v' + i,
        'body',
        S(a) * 0.17,
        -0.2,
        C(a) * 0.15,
        [
          part(
            plate(
              [
                [-0.11, 0],
                [0.11, 0],
                [0.16, -0.4],
                [0.07, -0.78],
                [0, -0.58],
                [-0.08, -0.84],
                [-0.15, -0.4],
              ],
              0.014,
            )
              .rotateX(-0.15)
              .rotateY(a),
            i % 2 ? '#3a2c58' : VOID,
          ),
        ],
      ];
    }),
    ...cloak(0.38, 0.58, -0.19, 1.3, real ? BLOOD : '#3a2c58', real ? '#5a1426' : VOID),
  ],
  pose: (b, m) => {
    fighter(b, m, { float: true, hunch: 0.08, mass: 1.3, right: [-0.45, -0.28, -0.75], left: [-0.2, 0.3, -0.5] });
    b.body.position.y += S(m.t * 1.4 + m.seed) * 0.05;
    for (let i = 0; i < 7; i++) b['v' + i].rotation.x = S(m.t * 1.7 + i) * 0.05;
  },
});
export const ekko = echo(false);
export const ekte = echo(true);

/** Thrones, banners and a hole in the floor where the court used to be. */
export const nest_krone: Model = {
  glow: [2.2, 1.3, 0.4],
  rim: [0.3, 0.24, 0.3],
  rise: 1.4,
  pose: heave,
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        clay(0.06)
          .ball([0, -0.04, 0], [0.98, 0.32, 0.98], '#4e4a5e', { ...STN, k: 0.1 })
          .each(8, (i, c) => {
            const a = (i / 8) * TAU;
            c.slab([S(a) * 0.7, 0.12, C(a) * 0.7], [0.24, 0.14 + (i % 3) * 0.08, 0.18], 0.04, i % 2 ? '#5e5a70' : '#46425a', {
              ...STN,
              k: 0.04,
              rot: [(i % 3) * 0.16, a, 0.12],
            });
          })
          .dig([0, 0.42, 0], [0.5, 0.3, 0.5], '#140e22', { k: 0.06 })
          .bake({ bump: [0.04, 6, 2], low: '#2a2638' }),
        // the back of a throne
        clay(0.045)
          .slab([0, 0.95, -0.76], [0.36, 0.62, 0.07], 0.05, '#4a3040', { ...IR, k: 0.02 })
          .slab([0, 0.95, -0.7], [0.26, 0.48, 0.05], 0.03, BLOOD, { ...CL, k: 0.01 })
          .bake(),
        ...range(5, (i) =>
          spike([(i - 2) * 0.16, 1.54, -0.76], [(i - 2) * 0.05, 0.46 - Math.abs(i - 2) * 0.1, -0.03], 0.06, GOLD, GD, 0, 5),
        ),
        ...sides((s) => [
          T(
            [
              [s * 0.38, 0.2, -0.74, 0.06],
              [s * 0.4, 1.0, -0.78, 0.055],
              [s * 0.37, 1.6, -0.76, 0.065],
            ],
            GOLD,
            GD,
            8,
          ),
          part(sph(0.09, 10, 8).translate(s * 0.37, 1.66, -0.76), GOLD, GD),
        ]),
        part(oct(0.09).scale(1, 1.4, 0.6).translate(0, 1.32, -0.63), '#ff4a5a', GL(1.8)),
        // swords left in the stone, and cracks that glow
        ...ringed(5, (a, i): G[] =>
          i === 2 || i === 3
            ? []
            : [
                part(
                  plate(
                    [
                      [-0.04, 0],
                      [0.04, 0],
                      [0.04, 0.62],
                      [-0.04, 0.62],
                    ],
                    0.02,
                  )
                    .rotateZ((i % 2 ? 1 : -1) * 0.25)
                    .rotateY(a)
                    .translate(S(a) * 0.8, 0.16, C(a) * 0.8),
                  '#8a8498',
                  IR,
                ),
                part(
                  plate(
                    [
                      [-0.13, 0.6],
                      [0.13, 0.6],
                      [0.13, 0.66],
                      [-0.13, 0.66],
                    ],
                    0.04,
                  )
                    .rotateZ((i % 2 ? 1 : -1) * 0.25)
                    .rotateY(a)
                    .translate(S(a) * 0.8, 0.16, C(a) * 0.8),
                  GOLD,
                  GD,
                ),
              ],
        ),
        ...ringed(6, (a) =>
          T(
            [
              [S(a) * 0.46, 0.3, C(a) * 0.46, 0.03],
              [S(a + 0.12) * 0.66, 0.31, C(a + 0.12) * 0.66, 0.02],
              [S(a) * 0.88, 0.2, C(a) * 0.88, 0.006],
            ],
            FIRE,
            GL(1.4),
            5,
          ),
        ),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.42,
      0,
      [
        part(sph(0.34, 18, 13), VOID, AB),
        part(sph(0.15, 12, 9).translate(0, 0.02, 0.24), FIRE, GL(2)),
        part(sph(0.075, 9, 7).scale(0.5, 1.5, 0.5).translate(0, 0.02, 0.385), '#0a0612'),
        ...crown(0.27, 0.24, 0, 0.26, 9, '#ff4a5a'),
        ...ringed(6, (a) =>
          T(
            [
              [S(a) * 0.28, -0.1, C(a) * 0.28, 0.08],
              [S(a) * 0.5, 0.0, C(a) * 0.5, 0.055],
              [S(a + 0.3) * 0.62, -0.14, C(a + 0.3) * 0.62, 0.012],
            ],
            '#2e2248',
            AB,
            7,
          ),
        ),
      ],
    ],
  ],
};
