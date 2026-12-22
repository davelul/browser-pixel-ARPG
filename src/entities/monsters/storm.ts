import type { Bone, Rig } from '../../engine/rig';
import { clamp, part } from '../../engine/util';
import {
  B,
  C,
  CL,
  fade,
  FE,
  GD,
  GL,
  IR,
  list,
  LR,
  LT,
  MB,
  oct,
  plate,
  range,
  RT,
  S,
  SC,
  sides,
  SK,
  sph,
  STN,
  TAU,
  tor,
  type G,
  type Model,
  type Motion,
} from './base';
import { biped, fighter, hoop, spike, T } from './kin';
import { heave, ringed } from './nests';
import { clay } from './sculpt';

const VIO = '#565484',
  NIGHT = '#2e3050',
  PALE = '#d8d0f0',
  SPARK = '#a8c8ff',
  BRASS = '#d8a850';
const clamp1 = (x: number) => clamp(x, 0, 1);
/** A jagged bolt between two points. */
const bolt = (a: [number, number, number], b: [number, number, number], r: number, e = 2, seed = 0): G[] =>
  range(4, (i) => {
    const at = (k: number): [number, number, number, number] => {
      const t = k / 4,
        j = k > 0 && k < 4 ? 0.16 * (k % 2 ? 1 : -1) * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) : 0;
      return [
        a[0] + (b[0] - a[0]) * t + j * C(seed),
        a[1] + (b[1] - a[1]) * t + j * 0.3,
        a[2] + (b[2] - a[2]) * t + j * S(seed),
        r * (1 - t * 0.7),
      ];
    };
    return T([at(i), at(i + 1)], SPARK, GL(e), 5, 1);
  });

/** Wings for the harpy: arm, forearm and three rows of feathers. s is the side. */
const feathers = (s: number, n: number, x0: number, x1: number, l0: number, l1: number, col: [string, string], back = 0.5): G[] =>
  range(n, (i) => {
    const t = i / (n - 1),
      x = x0 + (x1 - x0) * t,
      l = l0 + (l1 - l0) * t;
    return part(
      plate(
        [
          [-0.045, 0],
          [0.045, 0],
          [0.06, -l * 0.6],
          [0.02, -l],
          [-0.05, -l * 0.62],
        ],
        0.012,
      )
        .rotateX(1.571 - 0.12)
        .rotateY(s * t * back)
        .translate(s * x, -0.01 - (i % 2) * 0.008, 0),
      col[i % 2],
      FE,
    );
  });
/** Storm harpy. */
export const harpe: Model = {
  glow: [0.8, 1.1, 2.6],
  rim: [0.5, 0.42, 0.34],
  springs: [['tail', 1, 0.1, 0.3], ...list(3, (i): [string, number, number, number] => ['h' + i, 2, 0.12, 0.4])],
  bones: () => [
    [
      'body',
      null,
      0,
      1.5,
      0,
      [
        clay(0.028)
          .ball([0, 0.02, 0], [0.15, 0.2, 0.13], VIO, { ...FE, k: 0.05 })
          .ball([0, 0.18, 0.02], [0.17, 0.12, 0.13], '#7a74a8', { ...FE, k: 0.06 })
          .ball([0, 0.1, 0.09], [0.11, 0.16, 0.06], PALE, { ...FE, k: 0.05 })
          .ball([0, -0.16, -0.03], [0.13, 0.1, 0.13], NIGHT, { ...FE, k: 0.05 })
          .bake({ low: NIGHT }),
        ...ringed(9, (a) => spike([S(a) * 0.09, 0.27, C(a) * 0.08], [S(a) * 0.12, 0.06, C(a) * 0.1], 0.036, PALE, FE, 0.01, 5)),
        hoop(0.15, 0.02, -0.07, BRASS, GD, 0.9),
        part(oct(0.04).scale(1, 1.4, 0.6).translate(0, 0.13, 0.16), SPARK, GL(2.2)),
      ],
    ],
    [
      'head',
      'body',
      0,
      0.3,
      0.03,
      [
        clay(0.02)
          .ball([0, 0.09, 0], [0.09, 0.11, 0.1], '#c8b8d8', { ...SK, k: 0.03 })
          .ball([0, 0.13, -0.03], [0.1, 0.09, 0.1], NIGHT, { ...FE, k: 0.03 })
          .limb(
            [
              [0, 0.085, 0.08, 0.04],
              [0, 0.065, 0.15, 0.024],
              [0, 0.02, 0.175, 0.006],
            ],
            '#e0a840',
            { ...B, k: 0.015 },
          )
          .both((s, c) => c.dig([s * 0.045, 0.1, 0.085], [0.026, 0.017, 0.025], '#0c0818', { k: 0.008 }))
          .bake(),
        ...sides((s) =>
          part(
            sph(0.018, 8, 6)
              .scale(1.3, 0.8, 1)
              .translate(s * 0.045, 0.1, 0.075),
            '#c8dcff',
            GL(3),
          ),
        ),
        ...range(5, (i) =>
          spike(
            [(i - 2) * 0.03, 0.18, 0.02 - Math.abs(i - 2) * 0.02],
            [(i - 2) * 0.05, 0.2 - Math.abs(i - 2) * 0.03, -0.12],
            0.026,
            i % 2 ? '#7a74a8' : SPARK,
            i % 2 ? FE : GL(0.8),
            0.02,
            5,
          ),
        ),
      ],
    ],
    ...list(3, (i): Bone => [
      'h' + i,
      'head',
      (i - 1) * 0.05,
      0.12,
      -0.08,
      [
        T(
          [
            [0, 0, 0, 0.04],
            [(i - 1) * 0.04, -0.12, -0.09, 0.034],
            [(i - 1) * 0.07, -0.34, -0.12, 0.004],
          ],
          i % 2 ? '#7a74a8' : NIGHT,
          FE,
          6,
        ),
      ],
    ]),
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'wing' + k,
        'body',
        s * 0.13,
        0.21,
        -0.02,
        [
          T(
            [
              [0, 0, 0, 0.055],
              [s * 0.2, 0.03, 0.02, 0.045],
              [s * 0.42, 0, 0, 0.036],
            ],
            '#7a74a8',
            FE,
          ),
          ...feathers(s, 7, 0.02, 0.42, 0.32, 0.46, ['#b8a8d8', '#8c80b8'], 0.1),
          ...feathers(s, 6, 0.04, 0.4, 0.17, 0.22, ['#e8e0f4', '#c4b8e0'], 0.1).map((g) => g.translate(0, 0.022, 0)),
        ],
      ],
      [
        'fore' + k,
        'wing' + k,
        s * 0.42,
        0,
        0,
        [
          T(
            [
              [0, 0, 0, 0.038],
              [s * 0.2, 0.0, 0.03, 0.03],
              [s * 0.38, 0, 0, 0.018],
            ],
            '#7a74a8',
            FE,
          ),
          ...feathers(s, 9, 0.03, 0.4, 0.46, 0.62, ['#f0c878', '#e8e0f0'], 1.15),
          ...feathers(s, 6, 0.03, 0.36, 0.22, 0.24, ['#e8e0f4', '#c4b8e0'], 0.9).map((g) => g.translate(0, 0.022, 0)),
          ...range(3, (i) => spike([s * (0.36 - i * 0.03), 0, 0.02], [s * 0.05, -0.02, 0.09], 0.014, '#e0a840', B, 0, 4)),
        ],
      ],
      [
        'leg' + k,
        'body',
        s * 0.075,
        -0.2,
        0,
        [
          T(
            [
              [0, 0.02, 0, 0.075],
              [0, -0.12, 0.03, 0.055],
              [0, -0.2, 0.01, 0.026],
            ],
            NIGHT,
            FE,
          ),
        ],
      ],
      [
        'shin' + k,
        'leg' + k,
        0,
        -0.2,
        0.01,
        [
          T(
            [
              [0, 0, 0, 0.024],
              [0, -0.2, -0.02, 0.02],
            ],
            '#e0a840',
            SC,
            6,
          ),
          ...range(3, (i) =>
            T(
              [
                [0, -0.2, -0.02, 0.018],
                [(i - 1) * 0.055, -0.22, 0.07, 0.018],
                [(i - 1) * 0.075, -0.29, 0.11, 0.003],
              ],
              '#e0a840',
              SC,
              5,
            ),
          ),
          T(
            [
              [0, -0.2, -0.02, 0.018],
              [0, -0.22, -0.08, 0.015],
              [0, -0.28, -0.1, 0.003],
            ],
            '#e0a840',
            SC,
            5,
          ),
        ],
      ],
    ]),
    [
      'tail',
      'body',
      0,
      -0.2,
      -0.1,
      range(5, (i) =>
        part(
          plate(
            [
              [-0.045, 0],
              [0.045, 0],
              [0.07, -0.34],
              [0, -0.44],
              [-0.07, -0.34],
            ],
            0.01,
          )
            .rotateX(0.5)
            .rotateZ((i - 2) * 0.26),
          i % 2 ? '#f0c878' : '#b8a8d8',
          FE,
        ),
      ),
    ],
  ],
  pose: (b, m) => {
    const f = m.t * (m.an === 'cast' && m.wind > 0.2 ? 15 : 8.5) + m.seed * 3,
      w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      dive = m.an === 'dive' ? Math.max(w * 0.5, x, m.air) : 0,
      q = S(f),
      q2 = S(f - 0.9);
    b.body.position.y += -q * 0.07 + S(m.t * 1.3 + m.seed) * 0.07 + (m.an === 'dive' ? w * 0.35 - x * 0.7 : w * 0.12);
    b.body.rotation.set(0.02 + m.mv * 0.3 - w * 0.5 + dive * 0.7 - h * 0.4, 0, S(m.t * 0.9 + m.seed) * 0.1 + h * 0.3);
    b.head.rotation.set(0.05 - m.mv * 0.2 + w * 0.35 - dive * 0.4, S(m.t * 1.4 + m.seed) * 0.3 * (1 - w), 0);
    for (const [k, s] of LR) {
      b['wing' + k].rotation.set(0, s * (0.15 + dive * 0.75), s * (0.12 + q * 0.62 * (1 - dive) + w * 0.35 + dive * 0.35));
      b['fore' + k].rotation.set(0, s * (0.12 + dive * 0.55 + Math.max(0, C(f)) * 0.25), s * (q2 * 0.5 * (1 - dive) - 0.08));
      b['leg' + k].rotation.set(0.5 - w * 1.2 - dive * 1.7 + S(m.t * 2 + s) * 0.06, 0, s * 0.1);
      b['shin' + k].rotation.set(0.5 - dive * 0.6, 0, 0);
    }
    b.tail.rotation.set(0.5 + q * 0.12, 0, S(m.t * 1.5) * 0.12);
  },
};

/** Wind knight: hollow brass armour held up by a gale, lance and tower shield. */
export const vindridder: Model = {
  glow: [0.8, 1.2, 2.8],
  rim: [0.22, 0.22, 0.38],
  springs: [
    ['cape', 1, 0.09, 0.3],
    ['cape2', 2, 0.12, 0.3],
    ['plume', 1, 0.1, 0.3],
  ],
  bones: () =>
    biped({
      hip: 0.86,
      sh: [0.31, 0.44, 0],
      arm: 0.34,
      leg: 0.38,
      legX: 0.14,
      neck: [0, 0.54, 0.04],
      body: [
        clay(0.03)
          .ball([0, 0, 0], [0.18, 0.12, 0.14], '#4a4a70', { ...IR, k: 0.03 })
          .bake(),
        hoop(0.18, 0.03, 0.05, BRASS, GD, 0.8),
        ...ringed(7, (a, i) =>
          part(
            plate(
              [
                [-0.075, 0],
                [0.075, 0],
                [0.085, -0.2],
                [0, -0.27],
                [-0.085, -0.2],
              ],
              0.022,
            )
              .rotateX(-0.28)
              .translate(0, 0.02, 0.15)
              .rotateY(a),
            i % 2 ? '#8a90b8' : '#6a70a0',
            IR,
          ),
        ),
      ],
      torso: [
        // you can see right into it: there is only weather inside
        part(sph(0.17, 12, 9).scale(1, 1.3, 0.8).translate(0, 0.24, 0), SPARK, LT),
        clay(0.028)
          .ball([0, 0.33, 0.0], [0.28, 0.2, 0.2], '#8a90b8', { ...IR, k: 0.05 })
          .ball([0, 0.16, 0.01], [0.2, 0.15, 0.16], '#7a80aa', { ...IR, k: 0.04 })
          .limb(
            [
              [0, 0.5, 0.12, 0.03],
              [0, 0.3, 0.215, 0.035],
              [0, 0.08, 0.17, 0.025],
            ],
            BRASS,
            { ...GD, k: 0.02 },
          )
          .both((s, c) => c.dig([s * 0.1, 0.17, 0.16], [0.035, 0.09, 0.09], SPARK, { k: 0.015, emis: 1.6 }))
          .bake({ low: '#4a4a78' }),
        part(oct(0.055).scale(1, 1.3, 0.6).translate(0, 0.36, 0.235), SPARK, GL(2.6)),
        ...sides((s) => [
          clay(0.026)
            .ball([s * 0.34, 0.46, 0], [0.155, 0.12, 0.16], '#8a90b8', { ...IR, k: 0.02 })
            .dig([s * 0.34, 0.36, 0], [0.145, 0.11, 0.15], '#30305a')
            .bake(),
          part(
            tor(0.15, 0.02, 20)
              .rotateX(1.571)
              .scale(1, 1, 1.03)
              .translate(s * 0.34, 0.44, 0),
            BRASS,
            GD,
          ),
          ...range(3, (i) =>
            part(
              plate(
                [
                  [-0.03, 0],
                  [0.03, 0],
                  [0.035, 0.18],
                  [0, 0.26],
                  [-0.035, 0.18],
                ],
                0.012,
              )
                .rotateX(-0.5)
                .rotateZ(-s * (0.5 + i * 0.3))
                .translate(s * 0.35, 0.53, -0.04),
              i % 2 ? '#7a74a8' : PALE,
              FE,
            ),
          ),
        ]),
      ],
      head: [
        part(sph(0.1, 11, 8).translate(0, 0.12, 0.01), SPARK, LT),
        clay(0.02)
          .ball([0, 0.14, -0.01], [0.135, 0.155, 0.15], '#8a90b8', { ...IR, k: 0.03 })
          .limb(
            [
              [0, 0.12, 0.13, 0.035],
              [0, 0.03, 0.16, 0.022],
            ],
            '#9aa0c8',
            { ...IR, k: 0.03 },
          )
          .dig([0, 0.125, 0.16], [0.105, 0.017, 0.07], '#080818', { k: 0.006 })
          .dig([0, 0.06, 0.18], [0.012, 0.06, 0.06], '#080818', { k: 0.006 })
          .bake(),
        ...sides((s) =>
          part(
            sph(0.021, 8, 6)
              .scale(1.5, 0.7, 1)
              .translate(s * 0.05, 0.125, 0.115),
            '#d8e8ff',
            GL(3.2),
          ),
        ),
        part(tor(0.138, 0.015, 22).rotateX(1.571).scale(1, 1, 1.1).translate(0, 0.17, -0.01), BRASS, GD),
        // winged helmet
        ...sides((s) =>
          range(4, (i) =>
            part(
              plate(
                [
                  [-0.03, 0],
                  [0.03, 0],
                  [0.03, 0.17 + i * 0.045],
                  [0, 0.24 + i * 0.05],
                  [-0.03, 0.17 + i * 0.045],
                ],
                0.012,
              )
                .rotateY(s * 1.2)
                .rotateX(-0.25 - i * 0.24)
                .rotateZ(-s * 0.35)
                .translate(s * 0.135, 0.15, -0.0 - i * 0.02),
              i % 2 ? '#b8b0e0' : PALE,
              FE,
            ),
          ),
        ),
      ],
      upper: () => [
        part(sph(0.06, 9, 7).scale(1, 2.4, 1).translate(0, -0.17, 0), SPARK, LT),
        clay(0.028)
          .limb(
            [
              [0, -0.08, 0, 0.082],
              [0, -0.26, 0, 0.066],
            ],
            '#6a70a0',
            IR,
          )
          .bake(),
      ],
      fore: (s) => [
        part(sph(0.075, 9, 7).translate(0, 0, 0), BRASS, GD),
        clay(0.026)
          .limb(
            [
              [0, -0.08, 0, 0.068],
              [0, -0.28, 0.01, 0.082],
            ],
            '#8a90b8',
            { ...IR, k: 0.02 },
          )
          .ball([0, -0.35, 0.02], [0.062, 0.068, 0.07], '#4a4a70', { ...IR, k: 0.02 })
          .bake(),
        hoop(0.086, 0.014, -0.27, BRASS, GD),
        ...(s < 0
          ? [
              // lance
              T(
                [
                  [0, -0.36, -0.55, 0.022],
                  [0, -0.36, 0.1, 0.03],
                ],
                '#4a3850',
                RT,
              ),
              T(
                [
                  [0, -0.36, 0.1, 0.09],
                  [0, -0.36, 0.22, 0.06],
                  [0, -0.36, 1.0, 0.032],
                  [0, -0.36, 1.38, 0.003],
                ],
                '#a8b0d8',
                IR,
                10,
                14,
              ),
              part(tor(0.085, 0.022, 16).translate(0, -0.36, 0.1), BRASS, GD),
              ...range(5, (i) => part(tor(0.062 - i * 0.007, 0.01, 12).translate(0, -0.36, 0.3 + i * 0.15), SPARK, GL(1.6))),
            ]
          : [
              // tower shield with a storm eye
              clay(0.032)
                .slab([0.06, -0.22, 0.14], [0.27, 0.4, 0.035], 0.03, '#6a70a0', { ...IR, k: 0.02 })
                .slab([0.06, -0.22, 0.165], [0.2, 0.32, 0.03], 0.02, VIO, { ...IR, k: 0.01 })
                .ball([0.06, -0.2, 0.19], [0.1, 0.1, 0.06], BRASS, { ...GD, k: 0.02 })
                .bake(),
              part(sph(0.06, 11, 8).translate(0.06, -0.2, 0.225), SPARK, GL(2.2)),
              ...sides((q) => bolt([0.06, -0.2 + q * 0.09, 0.2], [0.06 + q * 0.06, -0.2 + q * 0.3, 0.2], 0.018, 1.4)),
              ...sides((q) =>
                T(
                  [
                    [0.06 - 0.27, -0.22 + q * 0.4, 0.15, 0.02],
                    [0.06, -0.22 + q * 0.45, 0.17, 0.026],
                    [0.06 + 0.27, -0.22 + q * 0.4, 0.15, 0.02],
                  ],
                  BRASS,
                  GD,
                ),
              ),
            ].map((g) => g.translate(-0.06, 0.22, 0).rotateX(1.571).translate(0, -0.3, 0))),
      ],
      thigh: () => [
        part(sph(0.075, 9, 7).scale(1, 2.2, 1).translate(0, -0.17, 0), SPARK, LT),
        clay(0.028)
          .limb(
            [
              [0, -0.1, 0, 0.1],
              [0, -0.3, 0.01, 0.08],
            ],
            '#6a70a0',
            IR,
          )
          .bake(),
      ],
      shin: () => [
        clay(0.028)
          .ball([0, 0, 0.02], [0.085, 0.085, 0.09], BRASS, { ...GD, k: 0.02 })
          .limb(
            [
              [0, -0.08, 0, 0.076],
              [0, -0.33, 0, 0.066],
            ],
            '#8a90b8',
            { ...IR, k: 0.02 },
          )
          .ball([0, -0.42, 0.06], [0.075, 0.05, 0.14], '#6a70a0', { ...IR, k: 0.03 })
          .bake(),
        spike([0, -0.41, 0.17], [0, 0.0, 0.12], 0.045, BRASS, GD, 0, 6),
      ],
      more: [
        [
          'cape',
          'torso',
          0,
          0.46,
          -0.17,
          [
            part(
              plate(
                [
                  [-0.24, 0],
                  [0.24, 0],
                  [0.3, -0.42],
                  [-0.3, -0.42],
                ],
                0.02,
              ),
              VIO,
              CL,
            ),
          ],
        ],
        [
          'cape2',
          'cape',
          0,
          -0.41,
          0,
          [
            part(
              plate(
                [
                  [-0.3, 0],
                  [0.3, 0],
                  [0.33, -0.34],
                  [0.2, -0.26],
                  [0.1, -0.46],
                  [-0.02, -0.3],
                  [-0.16, -0.48],
                  [-0.24, -0.3],
                  [-0.34, -0.4],
                ],
                0.02,
              ),
              NIGHT,
              CL,
            ),
          ],
        ],
        [
          'plume',
          'head',
          0,
          0.29,
          -0.02,
          range(6, (i) =>
            T(
              [
                [0, 0, -i * 0.025, 0.024],
                [0, 0.13 - i * 0.012, -0.1 - i * 0.04, 0.036],
                [0, 0.02 - i * 0.045, -0.32 - i * 0.02, 0.004],
              ],
              i % 2 ? '#8a78e0' : PALE,
              FE,
              5,
            ),
          ),
        ],
      ],
    }),
  pose: (b, m) => {
    fighter(b, m, { stride: 0.7, bob: 0.06, mass: 1.2, hunch: 0.12, right: [-0.55, -0.2, -0.85], left: [-0.95, 0.05, -0.75] });
    // The shield comes up between attacks and swings aside when he strikes
    const g = 1 - Math.max(m.wind, m.hit);
    if (m.an !== 'stun') {
      b.armL.rotation.y -= 0.35 * g;
      b.foreL.rotation.y -= 0.25 * g;
    }
    b.cape.rotation.x = 0.16 + S(m.t * 4.1) * 0.05;
    b.cape2.rotation.x = 0.12 + S(m.t * 4.1 - 0.9) * 0.1;
  },
};

/** Spark: a knot of ball lightning with a temper. */
export const gnist: Model = {
  glow: [0.9, 1.4, 3.2],
  rim: [0.4, 0.5, 1.0],
  bones: () => [
    [
      'body',
      null,
      0,
      0.72,
      0,
      [
        part(sph(0.21, 16, 12), SPARK, LT),
        part(sph(0.12, 10, 8), '#f0f6ff', GL(1.6)),
        ...sides((s) =>
          part(
            sph(0.05, 9, 7)
              .scale(0.85, 1.25, 0.6)
              .translate(s * 0.08, 0.03, 0.185),
            '#141030',
          ),
        ),
        ...sides((s) => part(sph(0.022, 7, 5).translate(s * 0.08, 0.035, 0.22), '#ffffff', GL(3))),
        T(
          [
            [-0.07, -0.06, 0.19, 0.01],
            [-0.02, -0.085, 0.2, 0.016],
            [0.02, -0.06, 0.205, 0.016],
            [0.07, -0.085, 0.185, 0.01],
          ],
          '#141030',
          {},
          5,
        ),
      ],
    ],
    ...list(3, (i): Bone => [
      'g' + i,
      'body',
      0,
      0,
      0,
      [
        part(tor(0.32 + i * 0.05, 0.017, 26).rotateX(1.571), BRASS, GD),
        ...ringed(3 + i, (a) =>
          part(
            oct(0.042)
              .scale(1, 1.6, 1)
              .translate(S(a) * (0.32 + i * 0.05), 0, C(a) * (0.32 + i * 0.05)),
            SPARK,
            GL(1.8),
          ),
        ),
      ],
    ]),
    ...list(6, (i): Bone => {
      const a = i * 2.4,
        y = 1 - ((i + 0.5) / 6) * 2,
        r = Math.sqrt(1 - y * y);
      return [
        'z' + i,
        'body',
        0,
        0,
        0,
        bolt([S(a) * r * 0.18, y * 0.18, C(a) * r * 0.18], [S(a) * r * 0.52, y * 0.52, C(a) * r * 0.52], 0.03, 2.4, a),
      ];
    }),
  ],
  pose: (b, m) => {
    const w = m.wind,
      x = m.hit,
      j = S(m.t * 61 + m.seed) * 0.02 * (1 + w * 2);
    b.body.position.x += j;
    b.body.position.y += S(m.t * 2.6 + m.seed) * 0.09 + w * 0.2;
    b.body.rotation.set(m.mv * 0.4 - w * 0.4 + x * 0.6 - (m.hurt ?? 0) * 0.8, S(m.t * 1.9 + m.seed) * 0.3 * (1 - w), S(m.t * 2.2) * 0.14);
    b.body.scale.setScalar(1 - w * 0.22 + x * 0.45 + S(m.t * 19) * 0.03);
    for (let i = 0; i < 3; i++) {
      b['g' + i].rotation.set(m.t * (1.1 + i * 0.5) + i, m.t * (0.7 - i * 0.3), i * 1.1);
      b['g' + i].scale.setScalar(1 - w * 0.3 + x * 0.5);
    }
    for (let i = 0; i < 6; i++) {
      // Bolts flicker on and off and jump to a new place each time
      const k = Math.floor(m.t * 11 + i * 0.37),
        on = S(k * 12.9 + i * 78.2 + m.seed) > 0.1 - w - x ? 1 : 0.02;
      b['z' + i].rotation.set(k * 1.7 + i, k * 2.3, 0);
      b['z' + i].scale.setScalar(on * (1 + x * 0.8));
    }
  },
};

const wingSkin = (s: number, pts: [number, number][], col: string): G => part(plate(pts, 0.035).rotateX(1.571).scale(s, 1, 1), col, MB);
/** The Storm Dragon: a neck like a whip, horns that carry lightning, wings that fill the sky. */
export const drage: Model = {
  glow: [0.8, 1.3, 3.0],
  rim: [0.2, 0.2, 0.4],
  bones: () => {
    const nk = (i: number, l: number, r0: number, r1: number): G[] => [
      fade(
        T(
          [
            [0, 0, 0, r0],
            [0, 0.0, l / 2, (r0 + r1) / 2],
            [0, 0, l, r1],
          ],
          VIO,
          SC,
          13,
          4,
        ),
        'y',
        -r0 * 0.2,
        -r0 * 0.9,
        '#c8b8e8',
      ),
      part(sph(r0, 13, 9), VIO, SC),
      spike([0, r0 * 0.8, l * 0.3], [0, 0.34, -0.2], 0.09, '#e0d8f4', B, 0.04, 6),
      ...sides((s) =>
        part(
          sph(0.05, 7, 5)
            .scale(1, 0.6, 1.8)
            .translate(s * r0 * 0.9, 0.06, l * 0.5),
          SPARK,
          GL(1.6),
        ),
      ),
    ];
    return [
      [
        'body',
        null,
        0,
        1.95,
        0,
        [
          clay(0.075)
            .ball([0, 0, 0.1], [0.72, 0.68, 0.95], VIO, { ...SC, k: 0.15 })
            .ball([0, 0.16, 0.5], [0.78, 0.6, 0.55], '#67629a', { ...SC, k: 0.2 })
            .ball([0, -0.2, 0.25], [0.5, 0.56, 0.86], '#b8a8dc', { ...SC, k: 0.12 })
            .ball([0, -0.05, -0.75], [0.52, 0.5, 0.6], VIO, { ...SC, k: 0.2 })
            .both((s, c) =>
              c
                .ball([s * 0.56, 0.34, 0.42], [0.32, 0.32, 0.4], '#67629a', { ...SC, k: 0.14 })
                .ball([s * 0.45, -0.18, -0.7], [0.3, 0.42, 0.42], VIO, { ...SC, k: 0.14 }),
            )
            .bake({ low: '#8a7ac0', bump: [0.03, 5, 2] }),
          // breastplate of storm light
          part(oct(0.2).scale(0.9, 1.4, 0.7).translate(0, 0.02, 1.08), SPARK, GL(2.2)),
          ...sides((s) => bolt([s * 0.12, 0.1, 1.02], [s * 0.66, 0.42, 0.72], 0.045, 1.7, s)),
          ...range(6, (i) =>
            spike(
              [0, 0.72 - Math.abs(i - 2) * 0.05, 0.62 - i * 0.32],
              [0, 0.42 - Math.abs(i - 2) * 0.05, -0.22],
              0.13,
              '#e0d8f4',
              B,
              0.05,
              6,
            ),
          ),
        ],
      ],
      ['n0', 'body', 0, 0.36, 0.72, nk(0, 0.58, 0.48, 0.38)],
      ['n1', 'n0', 0, 0, 0.56, nk(1, 0.54, 0.38, 0.32)],
      ['n2', 'n1', 0, 0, 0.52, nk(2, 0.5, 0.32, 0.28)],
      ['n3', 'n2', 0, 0, 0.48, nk(3, 0.42, 0.29, 0.29)],
      [
        'head',
        'n3',
        0,
        0,
        0.4,
        [
          clay(0.045)
            .ball([0, 0.06, 0.12], [0.36, 0.28, 0.38], VIO, { ...SC, k: 0.1 })
            .ball([0, 0.02, 0.62], [0.25, 0.15, 0.42], '#67629a', { ...SC, k: 0.14 })
            .ball([0, 0.07, 0.98], [0.19, 0.12, 0.14], '#67629a', { ...SC, k: 0.08 })
            .both((s, c) =>
              c
                .limb(
                  [
                    [s * 0.12, 0.22, 0.62, 0.05],
                    [s * 0.26, 0.27, 0.36, 0.085],
                    [s * 0.32, 0.22, 0.06, 0.06],
                  ],
                  NIGHT,
                  { ...SC, k: 0.05 },
                )
                .dig([s * 0.27, 0.13, 0.4], [0.08, 0.065, 0.11], '#0a0818', { k: 0.02 })
                .dig([s * 0.08, 0.16, 1.07], [0.035, 0.03, 0.05], '#0a0818', { k: 0.02 }),
            )
            .bake({ low: '#a898d0', lowK: 0.7 }),
          ...sides((s) =>
            part(
              sph(0.07, 11, 8)
                .scale(0.7, 0.8, 1.2)
                .translate(s * 0.255, 0.135, 0.42),
              '#e0ecff',
              GL(3),
            ),
          ),
          ...sides((s) =>
            range(7, (i) =>
              spike([s * (0.23 - i * 0.012), -0.05, 0.4 + i * 0.1], [s * 0.02, -0.14 + (i % 2) * 0.05, 0.02], 0.03, '#fff4e0', B, 0, 5),
            ),
          ),
          ...sides((s) => spike([s * 0.1, -0.03, 1.05], [0, -0.2, 0.03], 0.036, '#fff4e0', B, 0, 6)),
          // a crown of antlers
          ...sides((s) => [
            T(
              [
                [s * 0.2, 0.24, -0.02, 0.1],
                [s * 0.42, 0.5, -0.36, 0.085],
                [s * 0.56, 0.66, -0.8, 0.06],
                [s * 0.52, 0.98, -1.12, 0.008],
              ],
              '#e0d8f4',
              B,
              9,
              16,
            ),
            T(
              [
                [s * 0.43, 0.5, -0.38, 0.06],
                [s * 0.66, 0.78, -0.42, 0.045],
                [s * 0.66, 1.06, -0.54, 0.006],
              ],
              '#e0d8f4',
              B,
              7,
            ),
            T(
              [
                [s * 0.3, 0.36, -0.18, 0.055],
                [s * 0.34, 0.62, -0.1, 0.04],
                [s * 0.3, 0.84, -0.18, 0.006],
              ],
              '#e0d8f4',
              B,
              7,
            ),
            ...range(3, (i) =>
              spike(
                [s * 0.3, 0.02 - i * 0.07, 0.02],
                [s * (0.32 - i * 0.05), -0.02 - i * 0.05, -0.3],
                0.06,
                i % 2 ? '#e0d8f4' : NIGHT,
                B,
                0,
                5,
              ),
            ),
            part(sph(0.045, 7, 5).translate(s * 0.52, 0.98, -1.12), '#e0ecff', GL(3)),
            part(sph(0.04, 7, 5).translate(s * 0.66, 1.06, -0.54), '#e0ecff', GL(3)),
          ]),
        ],
      ],
      [
        'jaw',
        'head',
        0,
        -0.07,
        0.2,
        [
          clay(0.04)
            .ball([0, -0.04, 0.36], [0.22, 0.09, 0.44], '#a898d0', { ...SC, k: 0.05 })
            .ball([0, 0.03, 0.34], [0.14, 0.05, 0.36], '#8a3a5a', { ...SK, k: 0.02 })
            .bake(),
          ...sides((s) =>
            range(6, (i) =>
              spike([s * (0.19 - i * 0.012), 0.0, 0.28 + i * 0.09], [s * 0.01, 0.12 - (i % 2) * 0.04, 0.01], 0.026, '#fff4e0', B, 0, 5),
            ),
          ),
          ...range(3, (i) =>
            spike([(i - 1) * 0.1, -0.1, 0.5 - Math.abs(i - 1) * 0.1], [(i - 1) * 0.04, -0.26, -0.12], 0.045, '#e0d8f4', B, 0, 5),
          ),
          part(sph(0.1, 9, 7).scale(1, 0.6, 1).translate(0, 0.03, 0.06), SPARK, GL(2)),
        ],
      ],
      ...LR.flatMap(([k, s]): Bone[] => [
        [
          'wing' + k,
          'body',
          s * 0.55,
          0.5,
          0.3,
          [
            clay(0.05)
              .limb(
                [
                  [0, 0, 0, 0.2],
                  [s * 0.7, 0.05, 0.1, 0.15],
                  [s * 1.35, 0, 0, 0.12],
                ],
                VIO,
                SC,
              )
              .bake(),
            wingSkin(
              s,
              [
                [0, 0.04],
                [0.7, 0.12],
                [1.4, 0.04],
                [1.36, -1.3],
                [0.9, -1.12],
                [0.55, -1.5],
                [0.1, -1.05],
              ],
              '#9a6ab8',
            ),
            T(
              [
                [s * 1.3, 0.02, 0, 0.06],
                [s * 1.35, 0.03, -0.7, 0.04],
                [s * 1.36, 0, -1.34, 0.01],
              ],
              NIGHT,
              SC,
              7,
            ),
            T(
              [
                [s * 0.2, 0.02, 0, 0.06],
                [s * 0.45, 0.03, -0.8, 0.036],
                [s * 0.55, 0, -1.54, 0.01],
              ],
              NIGHT,
              SC,
              7,
            ),
          ],
        ],
        [
          'fore' + k,
          'wing' + k,
          s * 1.35,
          0,
          0,
          [
            T(
              [
                [0, 0, 0, 0.12],
                [s * 0.7, 0.03, 0.12, 0.09],
                [s * 1.5, 0, -0.1, 0.03],
                [s * 1.9, 0, -0.4, 0.006],
              ],
              VIO,
              SC,
              9,
              14,
            ),
            wingSkin(
              s,
              [
                [0, 0.04],
                [0.7, 0.14],
                [1.5, -0.06],
                [1.9, -0.4],
                [1.45, -0.62],
                [1.4, -1.15],
                [0.85, -0.98],
                [0.6, -1.5],
                [0.3, -1.1],
                [0.0, -1.32],
              ],
              '#9a6ab8',
            ),
            T(
              [
                [s * 0.1, 0.02, 0, 0.06],
                [s * 0.9, 0.03, -0.5, 0.036],
                [s * 1.4, 0, -1.18, 0.008],
              ],
              NIGHT,
              SC,
              7,
            ),
            T(
              [
                [s * 0.05, 0.02, 0, 0.06],
                [s * 0.35, 0.03, -0.8, 0.036],
                [s * 0.6, 0, -1.54, 0.008],
              ],
              NIGHT,
              SC,
              7,
            ),
            ...range(2, (i) => spike([s * (0.02 + i * 0.12), 0.05, 0.08], [s * 0.12, 0.12, 0.34], 0.06, '#e0d8f4', B, 0.04, 6)),
            ...bolt([s * 0.2, 0.05, -0.1], [s * 1.2, 0.05, -0.5], 0.03, 1.5, 1.57),
          ],
        ],
        [
          'leg' + k,
          'body',
          s * 0.52,
          -0.2,
          -0.62,
          [
            clay(0.055)
              .limb(
                [
                  [0, 0, 0, 0.3],
                  [s * 0.08, -0.45, 0.22, 0.24],
                  [s * 0.05, -0.72, 0.1, 0.16],
                ],
                VIO,
                { ...SC, k: 0.08 },
              )
              .bake(),
          ],
        ],
        [
          'shin' + k,
          'leg' + k,
          s * 0.05,
          -0.72,
          0.1,
          [
            clay(0.05)
              .limb(
                [
                  [0, 0, 0, 0.17],
                  [0, -0.4, -0.24, 0.12],
                  [0, -0.82, -0.1, 0.12],
                ],
                VIO,
                { ...SC, k: 0.06 },
              )
              .ball([0, -0.94, 0.02], [0.2, 0.1, 0.24], '#67629a', { ...SC, k: 0.06 })
              .bake(),
            ...range(3, (i) =>
              T(
                [
                  [(i - 1) * 0.12, -0.92, 0.16, 0.075],
                  [(i - 1) * 0.17, -0.94, 0.36, 0.06],
                  [(i - 1) * 0.19, -1.04, 0.52, 0.006],
                ],
                i % 2 ? '#e0d8f4' : '#c8c0e0',
                B,
                7,
              ),
            ),
          ],
        ],
        [
          'arm' + k,
          'body',
          s * 0.52,
          -0.1,
          0.62,
          [
            clay(0.05)
              .limb(
                [
                  [0, 0, 0, 0.22],
                  [s * 0.12, -0.34, -0.12, 0.16],
                  [s * 0.08, -0.62, -0.02, 0.12],
                ],
                VIO,
                { ...SC, k: 0.06 },
              )
              .bake(),
          ],
        ],
        [
          'hand' + k,
          'arm' + k,
          s * 0.08,
          -0.62,
          -0.02,
          [
            clay(0.045)
              .limb(
                [
                  [0, 0, 0, 0.12],
                  [0, -0.4, 0.14, 0.1],
                  [0, -0.74, 0.16, 0.1],
                ],
                VIO,
                { ...SC, k: 0.05 },
              )
              .ball([0, -0.86, 0.22], [0.16, 0.09, 0.18], '#67629a', { ...SC, k: 0.05 })
              .bake(),
            ...range(3, (i) =>
              T(
                [
                  [(i - 1) * 0.1, -0.86, 0.32, 0.055],
                  [(i - 1) * 0.14, -0.9, 0.48, 0.045],
                  [(i - 1) * 0.15, -1.0, 0.6, 0.005],
                ],
                '#e0d8f4',
                B,
                6,
              ),
            ),
          ],
        ],
      ]),
      ...list(5, (i): Bone => {
        const r = [0.42, 0.33, 0.26, 0.19, 0.12, 0.03],
          l = 0.62;
        return [
          't' + i,
          i ? 't' + (i - 1) : 'body',
          0,
          i ? 0 : -0.05,
          i ? -0.6 : -1.15,
          [
            fade(
              T(
                [
                  [0, 0, 0, r[i]],
                  [0, 0, -l / 2, (r[i] + r[i + 1]) / 2],
                  [0, 0, -l, r[i + 1]],
                ],
                VIO,
                SC,
                11,
                4,
              ),
              'y',
              -r[i] * 0.2,
              -r[i],
              '#a898d0',
            ),
            part(sph(r[i], 11, 8), VIO, SC),
            ...range(2, (j) =>
              spike([0, r[i] * 0.8, -0.12 - j * 0.3], [0, 0.26 - i * 0.03, -0.14], 0.075 - i * 0.008, '#e0d8f4', B, 0.03, 5),
            ),
            ...(i === 4
              ? [
                  wingSkin(
                    1,
                    [
                      [0, 0],
                      [-0.4, -0.35],
                      [-0.26, -0.75],
                      [0, -1.15],
                      [0.26, -0.75],
                      [0.4, -0.35],
                    ],
                    '#9a6ab8',
                  ).translate(0, 0, -0.3),
                  ...bolt([0, 0.03, -0.4], [0, 0.03, -1.3], 0.05, 2.2, 0),
                ]
              : []),
          ],
        ];
      }),
    ];
  },
  pose: (b: Rig['b'], m: Motion) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      is = (n: string) => (m.an === n ? 1 : 0),
      fly = is('fly') ? clamp1(m.at * 2.5) : is('dive') ? 1 : 0,
      dive = is('dive') ? clamp1(m.at * 6) : 0,
      st = is('stun') ? clamp1(m.at * 3) : 0,
      roar = is('roar') ? Math.max(w, x) : 0,
      cast = is('cast'),
      bite = is('atk'),
      sweep = is('sweep'),
      spin = is('spin'),
      p = S(m.walk * TAU),
      br = S(m.t * 1.5),
      f = m.t * 7.5,
      beat = S(f) * fly * (1 - dive);
    b.body.position.y += -beat * 0.22 + fly * 0.5 - st * 0.85 - (w * bite + w * cast) * 0.12 + Math.abs(p) * 0.06 * m.mv + br * 0.03;
    b.body.rotation.set(
      -fly * 0.12 + dive * 0.5 - roar * 0.25 + (bite * -w * 0.12 + bite * x * 0.18) - spin * w * 0.1,
      sweep * (w * 0.5 - x * 0.7) + spin * (-w * 0.7 + (m.at > m.wd - 0.1 ? Math.min(1, (m.at - m.wd + 0.1) * 2.2) * TAU : 0)),
      p * 0.04 * m.mv + st * 0.16,
    );
    // The neck coils back in an S and strikes like a snake
    const N = [-0.72, -0.42, 0.3, 0.62];
    for (let i = 0; i < 4; i++)
      b['n' + i].rotation.set(
        N[i] +
          br * 0.03 * (i + 1) * 0.5 +
          w * (bite + cast) * [-0.5, -0.35, 0.35, 0.45][i] +
          x * bite * [0.95, 0.62, -0.2, -0.5][i] +
          x * cast * [0.4, 0.3, -0.05, -0.3][i] +
          roar * [-0.3, -0.25, -0.3, -0.35][i] +
          fly * [0.5, 0.35, -0.2, -0.4][i] +
          st * [0.95, 0.5, -0.1, -0.3][i] -
          h * 0.04,
        S(m.t * 0.8 - i * 0.7) * 0.1 + sweep * (w * -0.25 + x * 0.3) + p * 0.03,
        S(m.t * 0.6 - i * 0.5) * 0.04,
      );
    b.head.rotation.set(
      0.42 - w * (bite + cast) * 0.1 - roar * 0.35 + fly * -0.1 + x * bite * -0.2 + st * 0.1,
      S(m.t * 0.9) * 0.12 * (1 - w),
      S(m.t * 0.7) * 0.06 + st * 0.3,
    );
    b.jaw.rotation.x =
      0.1 + br * 0.03 + w * (bite + cast) * 0.55 - x * bite * 0.45 + x * cast * 0.35 + roar * (0.75 + S(m.t * 37) * 0.05) + st * 0.25;
    for (const [k, s] of LR) {
      // Folded like a cloak on the ground, spread in the air and in threat
      const open = Math.max(fly, roar, w * 0.5 * (cast + spin), x * 0.35),
        q = S(f - 0.8) * fly * (1 - dive);
      b['wing' + k].rotation.set(
        0.12 * (1 - open),
        s * (0.95 * (1 - open) + dive * 0.6),
        s * (0.62 * (1 - open) + open * 0.3 + beat * 0.6 + br * 0.03 - st * 0.7 + dive * 0.4),
      );
      b['fore' + k].rotation.set(0, s * (1.15 * (1 - open) + dive * 0.5), s * (-0.75 * (1 - open) + q * 0.5 - open * 0.12));
      const g = S(m.walk * TAU + (s > 0 ? 0 : Math.PI));
      b['leg' + k].rotation.set(g * 0.35 * m.mv + fly * 0.7 - dive * 1.4 + st * -0.5, 0, s * (0.08 + st * 0.3));
      b['shin' + k].rotation.set(Math.max(0, -g) * 0.4 * m.mv + fly * 0.5 + st * 0.7, 0, 0);
      b['arm' + k].rotation.set(
        -g * 0.4 * m.mv + fly * 0.8 - dive * 1.6 + (s < 0 ? sweep * (-w * 1.5 + x * 0.6) : 0) + st * 0.4,
        0,
        s * 0.1 - (s < 0 ? sweep * (w * 0.6 - x * 0.7) : 0),
      );
      b['hand' + k].rotation.set(-Math.max(0, g) * 0.4 * m.mv - fly * 0.5 - (s < 0 ? sweep * w * 0.6 : 0), 0, 0);
    }
    for (let i = 0; i < 5; i++) {
      const s = S(m.t * 1.4 - i * 0.7);
      b['t' + i].rotation.set(
        [0.3, 0.1, -0.08, -0.16, -0.2][i] * (1 - fly) + s * 0.05 + fly * S(f * 0.5 - i * 0.6) * 0.1,
        C(m.t * 1.0 - i * 0.65) * 0.16 + spin * (w * 0.16 - x * 0.3) + sweep * (-w * 0.12 + x * 0.16) - p * 0.05 * m.mv,
        0,
      );
    }
  },
};

/** An eyrie around a lightning-struck spire. */
export const nest_storm: Model = {
  glow: [0.8, 1.3, 3.0],
  rim: [0.2, 0.2, 0.4],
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
          .ball([0, 0, 0], [0.9, 0.36, 0.9], '#5a5a80', { ...STN, k: 0.1 })
          .each(6, (i, c) => {
            const a = (i / 6) * TAU + 0.4;
            c.slab([S(a) * 0.66, 0.16, C(a) * 0.66], [0.24, 0.2 + (i % 2) * 0.12, 0.22], 0.06, i % 2 ? '#6a6a94' : '#50507a', {
              ...STN,
              k: 0.08,
              rot: [0.2, a, 0.25],
            });
          })
          .dig([0, 0.48, 0], [0.5, 0.26, 0.5], '#24244a', { k: 0.08 })
          .bake({ bump: [0.06, 5, 2], low: '#34345a' }),
        // woven branches, and stolen spears
        ...range(20, (i) => {
          const a = i * 0.93,
            r = 0.66 + (i % 3) * 0.07,
            y = 0.32 + (i % 4) * 0.06;
          return T(
            [
              [S(a) * r, y, C(a) * r, 0.03],
              [S(a + 0.5) * r * 1.06, y + 0.09, C(a + 0.5) * r * 1.06, 0.036],
              [S(a + 1.0) * r * 1.1, y + 0.02 + (i % 3) * 0.12, C(a + 1.0) * r * 1.1, 0.008],
            ],
            i % 3 ? '#6a5a6a' : '#8a7484',
            RT,
            5,
            5,
          );
        }),
        ...ringed(4, (a, i): G[] => [
          T(
            [
              [S(a) * 0.62, 0.2, C(a) * 0.62, 0.03],
              [S(a) * 0.98, 1.15 + (i % 2) * 0.25, C(a) * 0.98, 0.026],
            ],
            '#8a7484',
            RT,
            6,
          ),
          spike([S(a) * 0.98, 1.13 + (i % 2) * 0.25, C(a) * 0.98], [S(a) * 0.09, 0.3, C(a) * 0.09], 0.06, BRASS, GD, 0, 5),
          part(sph(0.05, 7, 5).translate(S(a) * 0.97, 1.12 + (i % 2) * 0.25, C(a) * 0.97), SPARK, GL(2.2)),
        ]),
        ...range(9, (i) =>
          part(
            plate(
              [
                [-0.035, 0],
                [0.035, 0],
                [0.04, 0.24],
                [0, 0.34],
                [-0.04, 0.24],
              ],
              0.012,
            )
              .rotateX(0.9)
              .rotateY(i * 2.1)
              .translate(S(i * 2.1) * 0.66, 0.42, C(i * 2.1) * 0.66),
            i % 2 ? VIO : PALE,
            FE,
          ),
        ),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.34,
      0,
      [
        ...ringed(4, (a, i): G[] => [
          part(
            sph(0.19, 14, 10)
              .scale(1, 1.35, 1)
              .translate(S(a) * 0.23, 0.14, C(a) * 0.23),
            i % 2 ? '#8a80c8' : '#6a62a8',
            SC,
          ),
          ...bolt([S(a) * 0.4, 0.32, C(a) * 0.4], [S(a) * 0.42, -0.02, C(a) * 0.42], 0.02, 2, a + 1.57),
        ]),
        part(sph(0.2, 14, 10).scale(1, 1.4, 1).translate(0, 0.36, 0), SPARK, LT),
      ],
    ],
  ],
};
