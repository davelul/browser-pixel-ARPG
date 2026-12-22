import type { Bone, Rig } from '../../engine/rig';
import { clamp, part } from '../../engine/util';
import {
  B,
  C,
  fade,
  GD,
  GL,
  IR,
  list,
  LR,
  MB,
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
  teeth,
  tor,
  type G,
  type Model,
  type Motion,
  type Spring,
} from './base';
import { biped, fighter, spike, T } from './kin';
import { heave, ringed } from './nests';
import { clay } from './sculpt';

const TEAL = '#2f8f8a',
  DARK = '#1c5a68',
  PALE = '#b8e0cc',
  CORAL = '#f0785a',
  AQUA = '#6af0dc';
const clamp1 = (x: number) => clamp(x, 0, 1);

/** Armoured crab with one huge claw it hides behind. */
export const krabbe: Model = {
  glow: [0.4, 1.7, 1.5],
  rim: [0.2, 0.18, 0.2],
  rise: 1,
  springs: [
    ['eyeL', 1, 0.1, 0.3],
    ['eyeR', 1, 0.1, 0.3],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.44,
      0,
      [
        clay(0.034)
          .ball([0, 0.06, -0.04], [0.6, 0.24, 0.44], '#d2603c', { ...SC, k: 0.06 })
          .ball([0, 0.2, -0.1], [0.44, 0.18, 0.32], '#e07a4c', { ...SC, k: 0.08 })
          .ball([0, -0.06, 0.02], [0.5, 0.14, 0.38], '#e8c8a0', { ...SK, k: 0.04 })
          .dig([0, 0.03, 0.42], [0.24, 0.07, 0.12], '#3a1616', { k: 0.03 })
          .both((s, c) =>
            c
              .ball([s * 0.26, 0.24, 0.02], [0.12, 0.07, 0.12], '#f09a68', { ...SC, k: 0.05 })
              .dig([s * 0.0, 0.37, -0.1], [0.02, 0.05, 0.3], '#8a3424', { k: 0.04 }),
          )
          .bake({ low: '#8a3a2c', bump: [0.03, 6, 1] }),
        ...sides((s) =>
          range(5, (i) =>
            spike(
              [s * (0.5 - i * 0.05), 0.1 + (i > 2 ? 0.06 : 0), 0.18 - i * 0.14],
              [s * 0.18, 0.09, 0.05 - i * 0.03],
              0.06,
              '#f4d8b0',
              B,
              0,
              5,
            ),
          ),
        ),
        // barnacles, a coral branch and an old anchor bolt
        ...range(6, (i) => {
          const a = i * 2.1 + 0.4,
            r = 0.16 + (i % 3) * 0.1;
          return part(
            tor(0.04, 0.02, 8)
              .rotateX(1.571)
              .translate(S(a) * r, 0.37 - r * 0.22, -0.12 + C(a) * r * 0.7),
            '#e8e0cc',
            B,
          );
        }),
        T(
          [
            [0.16, 0.3, -0.2, 0.04],
            [0.2, 0.5, -0.24, 0.034],
            [0.3, 0.62, -0.2, 0.012],
          ],
          CORAL,
          SK,
        ),
        T(
          [
            [0.19, 0.44, -0.23, 0.03],
            [0.12, 0.58, -0.28, 0.012],
          ],
          CORAL,
          SK,
        ),
        T(
          [
            [-0.2, 0.28, -0.24, 0.034],
            [-0.26, 0.46, -0.3, 0.012],
          ],
          AQUA,
          { ...SK, emis: 0.4 },
        ),
        // legs hang from here, mouth parts below
        ...range(4, (i) =>
          T(
            [
              [(i - 1.5) * 0.07, -0.02, 0.4, 0.028],
              [(i - 1.5) * 0.06, -0.12, 0.46, 0.022],
              [(i - 1.5) * 0.04, -0.2, 0.42, 0.006],
            ],
            '#f0a878',
            SC,
            5,
          ),
        ),
      ],
    ],
    ...LR.map(([k, s]): Bone => [
      'eye' + k,
      'body',
      s * 0.13,
      0.13,
      0.33,
      [
        T(
          [
            [0, 0, 0, 0.03],
            [s * 0.02, 0.1, 0.04, 0.024],
            [s * 0.03, 0.2, 0.06, 0.03],
          ],
          '#d2603c',
          SC,
        ),
        part(sph(0.058, 11, 8).translate(s * 0.03, 0.22, 0.07), '#1a0e18', { metal: 0.4 }),
        part(sph(0.03, 9, 7).translate(s * 0.03, 0.225, 0.107), '#9affe8', GL(2.4)),
      ],
    ]),
    ...LR.flatMap(([k, s]): Bone[] =>
      list(3, (i): Bone => [
        'leg' + k + i,
        'body',
        s * 0.42,
        -0.02,
        0.12 - i * 0.2,
        [
          T(
            [
              [0, 0, 0, 0.075],
              [s * 0.2, 0.14, -i * 0.05 + 0.03, 0.062],
              [s * 0.34, 0.1, -i * 0.08 + 0.05, 0.05],
            ],
            '#d2603c',
            SC,
          ),
          T(
            [
              [s * 0.33, 0.11, -i * 0.08 + 0.05, 0.052],
              [s * 0.46, -0.12, -i * 0.1 + 0.06, 0.036],
              [s * 0.5, -0.42, -i * 0.12 + 0.07, 0.004],
            ],
            '#f0a878',
            SC,
          ),
          part(sph(0.058, 8, 6).translate(s * 0.335, 0.105, -i * 0.08 + 0.05), '#f4d8b0', B),
        ],
      ]),
    ),
    // the crusher
    [
      'armR',
      'body',
      -0.42,
      0.04,
      0.24,
      [
        T(
          [
            [0, 0, 0, 0.1],
            [-0.14, 0.05, 0.14, 0.1],
            [-0.12, 0.06, 0.3, 0.09],
          ],
          '#d2603c',
          SC,
        ),
      ],
    ],
    [
      'clawR',
      'armR',
      -0.1,
      0.06,
      0.3,
      [
        clay(0.032)
          .ball([0.02, 0, 0.16], [0.24, 0.2, 0.25], '#d2603c', { ...SC, k: 0.06 })
          .limb(
            [
              [-0.1, -0.02, 0.3, 0.14],
              [-0.14, -0.04, 0.5, 0.1],
              [0.0, -0.03, 0.66, 0.03],
            ],
            '#e88858',
            { ...SC, k: 0.06 },
          )
          .bake({ low: '#8a3a2c', bump: [0.03, 7, 2] }),
        ...range(4, (i) => part(sph(0.036, 7, 5).translate(-0.05 + i * 0.012, 0.0, 0.36 + i * 0.075), '#f8ecd0', B)),
        ...range(4, (i) => spike([-0.14 + i * 0.06, 0.16, 0.1 + (i % 2) * 0.1], [-0.02, 0.12, 0.0], 0.045, '#f4d8b0', B, 0, 5)),
      ],
    ],
    [
      'jawR',
      'clawR',
      0.12,
      0,
      0.3,
      [
        T(
          [
            [0, 0, 0, 0.095],
            [0.07, 0, 0.18, 0.08],
            [-0.05, 0, 0.4, 0.012],
          ],
          '#f0a878',
          SC,
          9,
        ),
        ...range(3, (i) => part(sph(0.03, 7, 5).translate(-0.04 + i * 0.01, 0, 0.08 + i * 0.08), '#f8ecd0', B)),
      ],
    ],
    [
      'armL',
      'body',
      0.42,
      0.04,
      0.24,
      [
        T(
          [
            [0, 0, 0, 0.075],
            [0.1, 0.05, 0.14, 0.07],
            [0.06, 0.05, 0.28, 0.06],
          ],
          '#d2603c',
          SC,
        ),
      ],
    ],
    [
      'clawL',
      'armL',
      0.05,
      0.05,
      0.28,
      [
        clay(0.03)
          .ball([0, 0, 0.1], [0.11, 0.1, 0.14], '#d2603c', { ...SC, k: 0.04 })
          .limb(
            [
              [0.05, 0, 0.16, 0.06],
              [0.06, 0, 0.3, 0.045],
              [0, 0, 0.4, 0.012],
            ],
            '#e88858',
            { ...SC, k: 0.03 },
          )
          .bake(),
      ],
    ],
    [
      'jawL',
      'clawL',
      -0.05,
      0,
      0.17,
      [
        T(
          [
            [0, 0, 0, 0.045],
            [-0.04, 0, 0.12, 0.036],
            [0.03, 0, 0.24, 0.006],
          ],
          '#f0a878',
          SC,
        ),
      ],
    ],
  ],
  pose: (b, m) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      st = m.an === 'stun' ? 1 : 0,
      big = m.an === 'atk' ? 1 : 0,
      sm = m.an === 'sweep' ? 1 : 0;
    b.body.position.y += S(m.walk * TAU * 2) * 0.03 * m.mv + S(m.t * 2 + m.seed) * 0.012 - st * 0.12 - w * 0.05 - h * 0.06;
    b.body.rotation.set(
      -w * 0.16 + x * 0.2 - h * 0.2,
      big * (-w * 0.5 + x * 0.6) + sm * (w * 0.4 - x * 0.5),
      S(m.walk * TAU) * 0.06 * m.mv + st * (0.12 + S(m.t * 9) * 0.05),
    );
    for (const [k, s] of LR) {
      for (let i = 0; i < 3; i++) {
        const p = m.walk * TAU + i * 2.1 + (s > 0 ? 0 : Math.PI);
        b['leg' + k + i].rotation.set(
          0,
          s * (S(p) * 0.3 * m.mv) + (i - 1) * -s * 0.22,
          s * Math.max(0, C(p)) * 0.4 * m.mv + s * x * 0.12 + st * s * (0.3 + S(m.t * 14 + i * 2) * 0.25),
        );
      }
      b['eye' + k].rotation.set(-0.1 + st * 1.1 + S(m.t * 2.3 + s) * 0.08, 0, -s * 0.18 + S(m.t * 1.6) * 0.1 - h * s * 0.4);
    }
    // Shield up at rest: the great claw lies across the face
    b.armR.rotation.set(-0.1 - w * big * 0.7 + x * big * 0.35 + st * 0.5, 0.55 - w * big * 1.3 + x * big * 0.7, 0);
    b.clawR.rotation.set(0, 0.35 - w * big * 0.7 + x * big * 0.3, -0.25);
    b.jawR.rotation.y = 0.12 + w * big * 0.65 - x * big * 0.1 + S(m.t * 1.7) * 0.05;
    b.armL.rotation.set(-0.1 - w * sm * 0.8 + x * sm * 0.4 + st * 0.5, -0.4 + w * sm * 1.0 - x * sm * 0.7, 0);
    b.clawL.rotation.y = -0.4 + w * sm * 0.6;
    b.jawL.rotation.y = -0.15 - w * sm * 0.6 - Math.max(0, S(m.t * 3.1 + m.seed)) * 0.25;
  },
};

/** Jellyfish that floats on the air, full of light and stingers. */
export const manet: Model = {
  glow: [0.35, 1.7, 1.6],
  rim: [0.1, 0.4, 0.42],
  springs: list(8, (i): Spring => ['t' + i, 1, 0.12, 0.5]).concat(list(8, (i): Spring => ['u' + i, 2, 0.16, 0.5])),
  bones: () => [
    [
      'body',
      null,
      0,
      1.25,
      0,
      [
        clay(0.034)
          .ball([0, 0.08, 0], [0.42, 0.34, 0.42], '#3aa8b0', { ...MB, k: 0.05 })
          .dig([0, -0.2, 0], [0.37, 0.27, 0.37], '#d078c8', { k: 0.03, ...MB })
          .each(9, (i, c) => {
            const a = (i / 9) * TAU;
            c.ball([S(a) * 0.36, -0.06, C(a) * 0.36], [0.1, 0.07, 0.1], '#7ae8dc', { ...MB, k: 0.05 });
          })
          .bake({ ao: 0.4 }),
        ...ringed(9, (a) => part(sph(0.028, 8, 6).translate(S(a) * 0.43, -0.08, C(a) * 0.43), '#d8fff4', GL(2))),
        ...ringed(6, (a) =>
          T(
            [
              [S(a) * 0.06, 0.42, C(a) * 0.06, 0.012],
              [S(a) * 0.3, 0.34, C(a) * 0.3, 0.02],
              [S(a) * 0.42, 0.08, C(a) * 0.42, 0.01],
            ],
            AQUA,
            GL(0.8),
            5,
          ),
        ),
      ],
    ],
    // the lantern inside, with a face of sorts
    [
      'core',
      'body',
      0,
      -0.03,
      0,
      [
        clay(0.026)
          .ball([0, 0, 0.02], [0.2, 0.17, 0.2], '#e084d0', { ...SK, emis: 0.35, k: 0.04 })
          .ball([0, -0.12, 0.02], [0.13, 0.14, 0.13], '#c064b8', { ...SK, emis: 0.2, k: 0.06 })
          .bake(),
        ...sides((s) =>
          part(
            sph(0.04, 10, 8)
              .scale(0.8, 1.2, 0.8)
              .translate(s * 0.08, -0.1, 0.19),
            '#f4fff8',
            GL(2.4),
          ),
        ),
      ],
    ],
    ...list(8, (i): Bone => {
      const a = (i / 8) * TAU + 0.2,
        f = i % 2;
      return [
        't' + i,
        'body',
        S(a) * (f ? 0.15 : 0.32),
        -0.1,
        C(a) * (f ? 0.15 : 0.32),
        [
          f
            ? part(
                plate(
                  [
                    [-0.05, 0],
                    [0.05, 0],
                    [0.075, -0.12],
                    [0.04, -0.24],
                    [0.06, -0.36],
                    [-0.05, -0.38],
                    [-0.07, -0.26],
                    [-0.04, -0.13],
                  ],
                  0.012,
                ).rotateY(a),
                '#f0a0dc',
                MB,
              )
            : T(
                [
                  [0, 0, 0, 0.026],
                  [0, -0.2, 0, 0.02],
                  [0, -0.38, 0, 0.018],
                ],
                '#58c8c8',
                SK,
                5,
              ),
        ],
      ];
    }),
    ...list(8, (i): Bone => {
      const a = (i / 8) * TAU + 0.2,
        f = i % 2;
      return [
        'u' + i,
        't' + i,
        0,
        -0.37,
        0,
        [
          f
            ? part(
                plate(
                  [
                    [-0.05, 0],
                    [0.05, 0],
                    [0.03, -0.12],
                    [0.045, -0.22],
                    [0, -0.38],
                    [-0.045, -0.2],
                    [-0.03, -0.1],
                  ],
                  0.012,
                ).rotateY(a),
                '#e078cc',
                MB,
              )
            : T(
                [
                  [0, 0, 0, 0.018],
                  [0.02, -0.22, 0, 0.012],
                  [0, -0.42, 0.02, 0.004],
                ],
                '#58c8c8',
                SK,
                5,
              ),
          ...(f ? [] : [part(sph(0.026, 7, 5).translate(0, -0.42, 0.02), '#d8fff4', GL(2.2))]),
        ],
      ];
    }),
  ],
  pose: (b, m) => {
    // Pumps: contracts quickly, opens slowly, and rises on each beat
    const q = (m.t * (0.55 + m.mv * 0.35) + m.seed) % 1,
      p = q < 0.25 ? S(q * TAU) : Math.exp(-(q - 0.25) * 4),
      w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      sq = p * 0.16 - w * 0.22 + x * 0.3;
    b.body.position.y += p * 0.12 + S(m.t * 0.9) * 0.05 + w * 0.2 - x * 0.12 - h * 0.1;
    b.body.scale.set(1 - sq, 1 + sq * 0.8, 1 - sq);
    b.body.rotation.set(0.1 + m.mv * 0.28 - h * 0.5, S(m.t * 0.4) * 0.4, S(m.t * 0.7 + m.seed) * 0.1 + h * 0.3);
    b.core.scale.setScalar(1 + w * 0.35 + S(m.t * 30) * 0.05 * w);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2,
        o = 0.1 - p * 0.24 + w * 1.0 - x * 0.2 + (m.an === 'stun' ? -0.1 : 0);
      b['t' + i].rotation.set(-C(a) * o + S(m.t * 2 + i) * 0.08, 0, S(a) * o);
      b['u' + i].rotation.set(-C(a) * o * 0.7 + S(m.t * 2 + i - 0.9) * 0.16, 0, S(a) * o * 0.7);
    }
  },
};

/** Drowned guardian: fins, gills, a lure and a trident of coral. */
export const dypling: Model = {
  glow: [0.4, 1.7, 1.5],
  rim: [0.08, 0.26, 0.26],
  rise: 1.8,
  springs: [
    ['tail', 1, 0.14, 0.4],
    ['lure', 1, 0.14, 0.3],
    ['kilt', 2, 0.1, 0.3],
    ['finL', 1, 0.08, 0.3],
    ['finR', 1, 0.08, 0.3],
  ],
  bones: () =>
    biped({
      hip: 0.68,
      sh: [0.26, 0.4, 0],
      arm: 0.31,
      leg: 0.3,
      legX: 0.12,
      neck: [0, 0.48, 0.08],
      body: [
        clay(0.03).ball([0, 0, 0], [0.18, 0.13, 0.14], DARK, SC).bake(),
        T(
          [
            [0.17, 0.05, 0.02, 0.03],
            [0, 0.03, 0.16, 0.034],
            [-0.17, 0.05, 0.02, 0.03],
          ],
          '#d8b060',
          GD,
        ),
      ],
      torso: [
        clay(0.03)
          .ball([0, 0.16, 0], [0.18, 0.22, 0.14], TEAL, { ...SC, k: 0.06 })
          .ball([0, 0.36, -0.03], [0.26, 0.14, 0.16], TEAL, { ...SC, k: 0.08 })
          .ball([0, 0.2, 0.08], [0.13, 0.22, 0.08], PALE, { ...SK, k: 0.05 })
          .both((s, c) => c.each(3, (i, c2) => c2.dig([s * 0.13, 0.24 + i * 0.055, 0.13], [0.06, 0.012, 0.05], '#a83a4a', { k: 0.01 })))
          .bake({ low: DARK }),
        // dorsal sail
        part(
          plate(
            [
              [0, 0],
              [-0.22, 0.06],
              [-0.18, 0.18],
              [-0.32, 0.28],
              [-0.22, 0.38],
              [-0.28, 0.52],
              [-0.06, 0.5],
              [0, 0.4],
            ],
            0.014,
          )
            .rotateY(-Math.PI / 2)
            .translate(0, 0.04, -0.1),
          '#f08a6a',
          MB,
        ),
        // a collar of gold and shell on one shoulder
        clay(0.028)
          .ball([-0.29, 0.44, 0], [0.16, 0.11, 0.16], '#d8b060', { ...GD, k: 0.02 })
          .dig([-0.29, 0.36, 0], [0.15, 0.09, 0.15], '#5a4020')
          .bake(),
        ...range(3, (i) => spike([-0.28 - i * 0.05, 0.52 - i * 0.03, (i - 1) * 0.07], [-0.09, 0.15, 0], 0.035, CORAL, SK, 0, 5)),
      ],
      head: [
        clay(0.026)
          .ball([0, 0.12, 0.0], [0.16, 0.16, 0.18], TEAL, { ...SC, k: 0.05 })
          .ball([0, 0.04, 0.12], [0.14, 0.09, 0.12], PALE, { ...SK, k: 0.05 })
          .both((s, c) =>
            c.ball([s * 0.12, 0.13, 0.1], 0.06, DARK, { ...SK, k: 0.02 }).limb(
              [
                [s * 0.05, 0.155, 0.2, 0.024],
                [s * 0.13, 0.2, 0.14, 0.032],
                [s * 0.17, 0.19, 0.06, 0.02],
              ],
              DARK,
              { ...SK, k: 0.02 },
            ),
          )
          .dig([0, 0.045, 0.24], [0.13, 0.022, 0.09], '#140a18', { k: 0.012 })
          .bake({ low: '#3a8a80' }),
        ...sides((s) => part(sph(0.048, 12, 9).translate(s * 0.128, 0.135, 0.125), '#f0d860', GL(1.5))),
        ...sides((s) =>
          part(
            sph(0.02, 8, 6)
              .scale(0.7, 1.5, 1)
              .translate(s * 0.142, 0.137, 0.165),
            '#0a1420',
          ),
        ),
        ...teeth(8, 0.11, 0.03, 0.215, 0.05, 0.012),
        ...teeth(7, 0.1, 0.066, 0.225, -0.034, 0.01),
        part(
          plate(
            [
              [0, 0],
              [-0.1, 0.1],
              [-0.12, 0.24],
              [-0.24, 0.26],
              [-0.28, 0.12],
              [-0.3, 0],
              [-0.2, -0.06],
            ],
            0.012,
          )
            .rotateY(-Math.PI / 2)
            .translate(0, 0.22, 0.02),
          '#f08a6a',
          MB,
        ),
      ],
      upper: (s) => [
        T(
          [
            [0, 0.02, 0, 0.08],
            [s * 0.02, -0.14, 0, 0.062],
            [0, -0.3, 0, 0.05],
          ],
          TEAL,
          SC,
        ),
      ],
      fore: (s) => [
        T(
          [
            [0, 0, 0, 0.052],
            [0, -0.12, 0, 0.068],
            [0, -0.29, 0.01, 0.044],
          ],
          TEAL,
          SC,
        ),
        part(
          plate(
            [
              [0, 0],
              [0.16, 0.06],
              [0.12, -0.04],
              [0.18, -0.1],
              [0.1, -0.14],
              [0.12, -0.24],
              [0, -0.22],
            ],
            0.012,
          )
            .scale(s, 1, 1)
            .translate(s * 0.04, -0.03, 0),
          '#f08a6a',
          MB,
        ),
        part(tor(0.06, 0.02, 12).rotateX(1.571).translate(0, -0.23, 0), '#d8b060', GD),
        part(sph(0.058, 9, 7).scale(1, 1.2, 1).translate(0, -0.34, 0.02), PALE, SK),
        ...range(3, (i) => spike([(i - 1) * 0.034, -0.38, 0.04], [(i - 1) * 0.02, -0.07, 0.06], 0.018, PALE, B, 0, 5)),
        ...(s < 0
          ? [
              T(
                [
                  [0, -0.35, -0.7, 0.026],
                  [0, -0.35, 0.1, 0.03],
                  [0, -0.35, 0.82, 0.028],
                ],
                '#a8866a',
                RT,
              ),
              ...range(3, (i) =>
                T(
                  [
                    [0, -0.35, 0.78, 0.034],
                    [(i - 1) * 0.15, -0.35, 0.92, 0.034],
                    [(i - 1) * 0.13, -0.35, 1.22 + (i === 1 ? 0.12 : 0), 0.004],
                  ],
                  CORAL,
                  { ...SK, emis: 0.12 },
                  6,
                ),
              ),
              part(sph(0.055, 9, 7).translate(0, -0.35, 0.8), AQUA, GL(1.6)),
              ...range(3, (i) => part(tor(0.034, 0.014, 9).translate(0, -0.35, 0.5 + i * 0.08), '#d8b060', GD)),
            ]
          : []),
      ],
      thigh: () => [
        T(
          [
            [0, 0.02, 0, 0.11],
            [0, -0.16, 0.03, 0.09],
            [0, -0.3, 0, 0.056],
          ],
          TEAL,
          SC,
        ),
      ],
      shin: () => [
        T(
          [
            [0, 0, 0, 0.06],
            [0, -0.14, -0.03, 0.056],
            [0, -0.3, 0, 0.04],
          ],
          TEAL,
          SC,
        ),
        part(
          plate(
            [
              [-0.04, 0],
              [0.04, 0],
              [0.13, 0.26],
              [0.04, 0.22],
              [0, 0.29],
              [-0.04, 0.22],
              [-0.13, 0.26],
            ],
            0.022,
          )
            .rotateX(1.571)
            .translate(0, -0.315, -0.03),
          '#58a898',
          MB,
        ),
      ],
      more: [
        [
          'tail',
          'body',
          0,
          0,
          -0.12,
          [
            T(
              [
                [0, 0, 0, 0.09],
                [0, -0.12, -0.24, 0.06],
                [0, -0.16, -0.5, 0.02],
              ],
              TEAL,
              SC,
            ),
            part(
              plate(
                [
                  [0, 0],
                  [-0.2, 0.2],
                  [-0.12, 0],
                  [-0.22, -0.18],
                ],
                0.014,
              )
                .rotateY(-Math.PI / 2)
                .translate(0, -0.16, -0.42),
              '#f08a6a',
              MB,
            ),
          ],
        ],
        [
          'lure',
          'head',
          0,
          0.26,
          0.06,
          [
            T(
              [
                [0, 0, 0, 0.016],
                [0, 0.3, 0.06, 0.012],
                [0, 0.34, 0.3, 0.008],
              ],
              DARK,
              SK,
              5,
            ),
            part(sph(0.046, 10, 8).translate(0, 0.31, 0.33), '#d8fff4', GL(2.6)),
          ],
        ],
        [
          'kilt',
          'body',
          0,
          0.02,
          0.12,
          range(5, (i) =>
            part(
              plate(
                [
                  [-0.04, 0],
                  [0.04, 0],
                  [0.05, -0.16],
                  [0.01, -0.34 + Math.abs(i - 2) * 0.05],
                  [-0.04, -0.2],
                ],
                0.012,
              ).translate((i - 2) * 0.065, 0, -Math.abs(i - 2) * 0.02),
              i % 2 ? '#3a7a4a' : '#5a9a4a',
              SK,
            ),
          ),
        ],
        ...LR.map(([k, s]): Bone => [
          'fin' + k,
          'head',
          s * 0.15,
          0.1,
          -0.04,
          [
            part(
              plate(
                [
                  [0, -0.06],
                  [0.14, -0.1],
                  [0.1, -0.02],
                  [0.22, 0.02],
                  [0.12, 0.06],
                  [0.2, 0.18],
                  [0.04, 0.12],
                  [0, 0.08],
                ],
                0.012,
              ).scale(s, 1, 1),
              '#f08a6a',
              MB,
            ),
          ],
        ]),
      ],
    }),
  pose: (b, m) => {
    fighter(b, m, { stride: 0.85, hunch: 0.26, right: [-0.75, -0.25, -0.45], left: [-0.4, 0.4, -0.7] });
    // The free hand steadies the trident in a stab
    if (m.an === 'thrust') b.foreR.rotation.x += m.wind * 0.5;
    b.finL.rotation.y = 0.35 + S(m.t * 3) * 0.12 - m.wind * 0.5;
    b.finR.rotation.y = -0.35 - S(m.t * 3) * 0.12 + m.wind * 0.5;
    b.tail.rotation.y = S(m.t * 2.2) * 0.25;
    b.lure.rotation.x = S(m.t * 1.7) * 0.12;
  },
};

/** One piece of tentacle along +z: dark on top, pale with two rows of suckers underneath, round where it bends. */
const piece = (l: number, r0: number, r1: number, last = false): G[] => {
  const skin = (g: G, r: number) => (fade(g, 'y', r * 0.25, r * 1.05, DARK), fade(g, 'y', -r * 0.25, -r * 0.95, '#c8d8c0'), g),
    n = last ? 4 : 3;
  return [
    skin(
      T(
        [
          [0, 0, 0, r0],
          [0, 0, l * 0.5, (r0 + r1) / 2],
          [0, 0, l, last ? r1 * 0.2 : r1],
        ],
        TEAL,
        SK,
        11,
        4,
      ),
      r0,
    ),
    skin(part(sph(r0 * 1.01, 11, 8), TEAL, SK), r0),
    ...range(n, (i) => {
      const t = (i + 0.5) / n,
        r = r0 + (r1 - r0) * t;
      return [0.45, -0.45].map((s) =>
        part(
          sph(r * 0.3, 7, 4)
            .scale(1, 0.5, 1)
            .translate(s * r, -r * 0.86, t * l * (last ? 0.8 : 1)),
          '#f4c4b4',
          SK,
        ),
      );
    }),
  ];
};
const tentacle = (k: string, p: string | null, x: number, y: number, z: number, ls: number[], r: number[]): Bone[] =>
  ls.map((l, i): Bone => [
    k + i,
    i ? k + (i - 1) : p,
    i ? 0 : x,
    i ? 0 : y,
    i ? ls[i - 1] : z,
    piece(l, r[i], r[i + 1], i === ls.length - 1),
  ]);

const LEN = [0.85, 0.8, 0.75, 0.7, 0.65],
  RAD = [0.44, 0.37, 0.3, 0.22, 0.14, 0.05],
  ARMS = 8;
/** The Kraken: a drowned temple's god, wearing its altar as a crown. */
export const kraken: Model = {
  glow: [0.35, 1.9, 1.6],
  rim: [0.08, 0.26, 0.28],
  springs: [
    ['fin0', 1, 0.05, 0.2],
    ['fin1', 1, 0.05, 0.2],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        clay(0.105)
          .ball([0, 0.35, 0], [1.7, 0.7, 1.6], DARK, { ...SK, k: 0.25 })
          .each(ARMS, (i, c) => {
            const a = ((i + 0.5) / ARMS) * TAU;
            c.limb(
              [
                [S(a) * 0.9, 0.7, C(a) * 0.9, 0.5],
                [S(a) * 1.5, 0.42, C(a) * 1.5, 0.42],
              ],
              TEAL,
              { ...SK, k: 0.2 },
            );
          })
          .bake({ low: '#0e3444' }),
      ],
    ],
    [
      'head',
      'body',
      0,
      0.75,
      0.1,
      [
        clay(0.082)
          .ball([0, 0.75, -0.2], [1.16, 0.95, 1.05], TEAL, { ...SK, k: 0.2 })
          .limb(
            [
              [0, 1.1, -0.5, 0.95],
              [0, 2.0, -1.0, 0.86],
              [0, 2.9, -1.35, 0.5],
              [0, 3.3, -1.45, 0.12],
            ],
            TEAL,
            { ...SK, k: 0.3 },
          )
          .ball([0, 0.35, 0.55], [0.8, 0.5, 0.6], '#7cc4b0', { ...SK, k: 0.18 })
          .both((s, c) =>
            c
              .ball([s * 0.62, 0.92, 0.52], [0.42, 0.38, 0.34], '#58b0a4', { ...SK, k: 0.1 })
              .limb(
                [
                  [s * 0.24, 1.18, 0.86, 0.12],
                  [s * 0.64, 1.36, 0.76, 0.17],
                  [s * 1.0, 1.18, 0.42, 0.12],
                ],
                DARK,
                { ...SC, k: 0.08 },
              )
              .dig([s * 0.62, 0.92, 0.88], [0.27, 0.2, 0.2], '#071820', { k: 0.03 }),
          )
          .each(9, (i, c) => {
            const a = i * 2.4;
            c.dye([S(a) * 0.7, 1.5 + i * 0.16, -0.5 - i * 0.06 + C(a) * 0.5], [0.24, 0.2, 0.34], i % 2 ? '#9a4a7a' : '#1c5a68', { k: 0.1 });
          })
          .bake({ low: DARK, bump: [0.05, 3, 2] }),
        ...sides((s) =>
          part(
            sph(0.24, 16, 12)
              .scale(1, 0.9, 0.7)
              .translate(s * 0.62, 0.92, 0.7),
            '#e8c03a',
            GL(1.3),
          ),
        ),
        ...sides((s) =>
          part(
            sph(0.15, 12, 9)
              .scale(1.25, 0.32, 0.5)
              .translate(s * 0.62, 0.92, 0.84),
            '#0a0a14',
          ),
        ),
        // scars of light
        ...sides((s) =>
          range(3, (i) =>
            T(
              [
                [s * (0.5 + i * 0.16), 1.62 + i * 0.3, 0.42 - i * 0.26, 0.012],
                [s * (0.72 + i * 0.05), 1.7 + i * 0.36, 0.2 - i * 0.3, 0.035],
                [s * (0.84 - i * 0.03), 1.62 + i * 0.4, -0.05 - i * 0.3, 0.012],
              ],
              AQUA,
              GL(1.5),
              5,
            ),
          ),
        ),
        // crown: broken temple columns bound in gold
        part(
          tor(1.08, 0.12, 34)
            .rotateX(1.571 + 0.35)
            .translate(0, 1.76, -0.68),
          '#d8b060',
          GD,
        ),
        part(
          tor(1.1, 0.05, 34)
            .rotateX(1.571 + 0.35)
            .translate(0, 1.92, -0.72),
          '#d8b060',
          GD,
        ),
        ...range(7, (i) => {
          const a = (i - 3) * 0.5,
            x = S(a) * 1.09,
            z = -0.68 + C(a) * 1.03,
            y = 1.8 - C(a) * 0.36,
            h = [0.4, 0.62, 0.5, 0.92, 0.46, 0.7, 0.36][i];
          return [
            part(sph(0.11, 9, 7).translate(x, y + 0.05, z + 0.06), i % 2 ? AQUA : CORAL, GL(i % 2 ? 1.6 : 0.3)),
            spike([x, y + 0.08, z], [S(a) * 0.22, h, C(a) * 0.12 - 0.1], 0.13, i % 2 ? CORAL : '#d8b060', i % 2 ? SK : GD, 0, 7),
          ];
        }),
        // barnacles and corals on the mantle
        ...range(12, (i) => {
          const a = i * 1.9 + 0.5,
            y = 1.9 + (i % 5) * 0.22,
            r = 0.84 - (i % 5) * 0.09;
          return part(
            tor(0.075, 0.036, 9)
              .rotateX(1.2)
              .rotateY(a)
              .translate(S(a) * r, y, -0.95 - (i % 5) * 0.1 + C(a) * r),
            '#e8e0cc',
            B,
          );
        }),
        // a sword and an anchor left behind by those who came before
        part(
          plate(
            [
              [-0.05, 0],
              [0.05, 0],
              [0.05, 0.9],
              [-0.05, 0.9],
            ],
            0.03,
          )
            .rotateZ(-0.7)
            .rotateX(-0.3)
            .translate(0.5, 2.25, -0.9),
          '#9aa4b8',
          IR,
        ),
        part(
          plate(
            [
              [-0.22, 0],
              [0.22, 0],
              [0.22, 0.07],
              [-0.22, 0.07],
            ],
            0.06,
          )
            .translate(0, 0.86, 0)
            .rotateZ(-0.7)
            .rotateX(-0.3)
            .translate(0.5, 2.25, -0.9),
          '#d8b060',
          GD,
        ),
      ],
    ],
    [
      'jaw',
      'head',
      0,
      0.5,
      1.14,
      [
        clay(0.045)
          .limb(
            [
              [0, 0.12, 0.0, 0.26],
              [0, 0.08, 0.3, 0.17],
              [0, -0.14, 0.44, 0.03],
            ],
            '#2a2430',
            { ...B, k: 0.05 },
          )
          .bake(),
        ...range(9, (i) => {
          const u = (i - 4) / 4;
          return T(
            [
              [u * 0.46, 0.06, -0.06 - u * u * 0.12, 0.09],
              [u * 0.58, -0.22, 0.12 - u * u * 0.2, 0.07],
              [u * 0.5 + S(i * 2) * 0.08, -0.52 - (i % 2) * 0.12, 0.16 - u * u * 0.2, 0.012],
            ],
            i % 2 ? '#58b0a4' : TEAL,
            SK,
            7,
          );
        }),
      ],
    ],
    [
      'jaw2',
      'head',
      0,
      0.2,
      1.1,
      [
        T(
          [
            [0, 0, 0, 0.2],
            [0, -0.06, 0.2, 0.13],
            [0, 0.04, 0.32, 0.02],
          ],
          '#3a323e',
          B,
          9,
        ),
      ],
    ],
    ...list(2, (i): Bone => {
      const s = i ? -1 : 1;
      return [
        'fin' + i,
        'head',
        s * 0.6,
        2.3,
        -1.2,
        [
          part(
            plate(
              [
                [0, -0.6],
                [0.5, -0.5],
                [0.42, -0.2],
                [0.8, 0.0],
                [0.5, 0.2],
                [0.64, 0.6],
                [0.14, 0.62],
                [-0.3, 0.7],
              ],
              0.04,
            ).scale(s, 1, 1),
            '#c86a8a',
            MB,
          ),
        ],
      ];
    }),
    ...list(ARMS, (i) => {
      const a = ((i + 0.5) / ARMS) * TAU;
      return tentacle('a' + i + '_', 'body', S(a) * 1.35, 0.45, C(a) * 1.35, LEN, RAD);
    }).flat(),
  ],
  pose: (b, m) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      q = S(m.t * 1.3),
      down = m.an === 'down' ? clamp1(m.at / 0.8) : m.an === 'up' ? 1 - clamp1(m.at / 0.7) : 0,
      st = m.an === 'stun' ? 1 : 0,
      sp = m.an === 'spin' ? 1 : 0,
      ra = m.an === 'roar' || m.an === 'cast' ? Math.max(w, x * 0.8) : 0;
    b.body.position.y -= down * down * 5.4;
    b.body.rotation.y = down * 2.4;
    b.head.position.y += q * 0.07 - st * 0.35 + ra * 0.2 + w * 0.08;
    b.head.scale.set(1 + q * 0.018 + ra * 0.07, 1 - q * 0.018 + ra * 0.05, 1 + q * 0.018 + ra * 0.07);
    b.head.rotation.set(-w * 0.16 + x * 0.2 + st * 0.5 - h * 0.05, S(m.t * 0.6) * 0.08, S(m.t * 0.8) * 0.04 + st * S(m.t * 2) * 0.12);
    b.jaw.rotation.x = -ra * 0.5 - S(m.t * 2.2) * 0.04 - x * 0.2;
    b.jaw2.rotation.x = ra * 0.5 + S(m.t * 2.2) * 0.04;
    b.fin0.rotation.set(0, -0.4 + S(m.t * 1.6) * 0.18, 0);
    b.fin1.rotation.set(0, 0.4 - S(m.t * 1.6) * 0.18, 0);
    for (let i = 0; i < ARMS; i++) {
      const a = ((i + 0.5) / ARMS) * TAU,
        // the four in front are the ones that strike; left and right take turns
        front = i === 0 || i === ARMS - 1,
        mine = front && (m.an === 'slam' ? i === ARMS - 1 : m.an === 'sweep' ? i === 0 : false) ? 1 : 0,
        t = m.t * 0.9 + i * 1.7;
      for (let j = 0; j < 5; j++) {
        const o = b['a' + i + '_' + j],
          s = S(t - j * 0.85);
        // lies along the ground and curls up at the tip
        let up = [-0.45, 0.42, 0.3, -0.35, -0.7][j] + s * 0.13 * (1 + j * 0.3),
          side = C(t * 0.8 - j * 0.9) * 0.16 * (1 + j * 0.35);
        up += mine * (w * [-0.9, -0.6, -0.3, 0.4, 0.9][j] + x * [0.5, -0.36, -0.28, 0.36, 0.68][j]);
        side += mine * (x + w) * (j ? 0 : (i ? 1 : -1) * 0.38);
        up += sp * (w * [-0.7, -0.5, -0.4, -0.5, -0.5][j] + x * [0.42, -0.4, -0.28, 0.35, 0.66][j]);
        side += sp * x * 0.5;
        up += ra * [-0.7, -0.35, -0.2, 0.3, 0.5][j] * (1 - 0.5 * x) + ra * S(m.t * 17 + i + j) * 0.03;
        up += st * [0.3, -0.3, -0.25, 0.3, 0.65][j];
        up += down * [-0.8, -0.2, 0, 0, 0][j];
        o.rotation.set(up, (j ? 0 : a) + side * (1 - st * 0.7), 0);
      }
      b['a' + i + '_0'].scale.z = 1 + mine * x * 0.45 + sp * x * 0.4;
    }
  },
};

/** One of its arms, risen alone. */
export const arm: Model = {
  glow: [0.35, 1.9, 1.6],
  rim: [0.08, 0.26, 0.28],
  rise: 3.2,
  bones: () => {
    const L = [0.75, 0.72, 0.66, 0.6, 0.5],
      R = [0.46, 0.38, 0.3, 0.22, 0.15, 0.04];
    return [
      [
        'body',
        null,
        0,
        0,
        0,
        [
          clay(0.05)
            .ball([0, 0, 0], [0.66, 0.24, 0.66], DARK, { ...SK, k: 0.1 })
            .limb(
              [
                [0, 0, 0, 0.5],
                [0, 0.4, 0, 0.44],
              ],
              TEAL,
              { ...SK, k: 0.16 },
            )
            .bake({ low: '#0e3444' }),
          ...ringed(7, (a, i) =>
            part(
              sph(0.17, 7, 5)
                .scale(1, 0.7, 1)
                .translate(S(a) * 0.72, 0.03, C(a) * 0.72),
              i % 2 ? '#7a8a94' : '#64747e',
              STN,
            ),
          ),
          part(tor(0.45, 0.07, 22).rotateX(1.571).translate(0, 0.5, 0), '#d8b060', GD),
        ],
      ],
      ...tentacle('s', 'body', 0, 0.25, 0, L, R),
    ];
  },
  pose: (b: Rig['b'], m: Motion) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0;
    for (let j = 0; j < 5; j++) {
      const s = S(m.t * 1.6 + m.seed - j * 0.75);
      b['s' + j].rotation.set(
        [-1.45, 0.16, 0.24, 0.3, 0.5][j] +
          s * 0.1 +
          w * [-0.35, -0.35, -0.3, 0.2, 0.9][j] +
          x * [1.25, -0.02, -0.12, -0.16, 0.1][j] +
          h * 0.12 * S(m.t * 40 + j),
        C(m.t * 1.1 + m.seed - j * 0.8) * 0.18 * (1 - x),
        0,
      );
    }
    b.s0.scale.z = 1 + x * 0.5;
  },
};

/** A clutch of eggs in a reef of coral and drowned stone. */
export const nest_hav: Model = {
  glow: [0.4, 1.8, 1.6],
  rim: [0.1, 0.28, 0.3],
  rise: 1.3,
  pose: heave,
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        clay(0.055)
          .ball([0, 0, 0], [0.95, 0.34, 0.95], '#3a6a74', { ...STN, k: 0.12 })
          .each(7, (i, c) => {
            const a = (i / 7) * TAU;
            c.ball([S(a) * 0.7, 0.16, C(a) * 0.7], [0.3, 0.26 + (i % 2) * 0.14, 0.3], i % 2 ? '#4a7e84' : '#c86a5a', {
              ...(i % 2 ? STN : SK),
              k: 0.12,
            });
          })
          .dig([0, 0.46, 0], [0.48, 0.26, 0.48], '#123a44', { k: 0.08 })
          .bake({ bump: [0.09, 5, 1], low: '#1c4450' }),
        // fans and branches of coral
        ...ringed(6, (a, i): G[] => [
          T(
            [
              [S(a) * 0.74, 0.2, C(a) * 0.74, 0.085],
              [S(a) * 0.94, 0.6, C(a) * 0.94, 0.07],
              [S(a) * 0.9, 1.0 + (i % 2) * 0.24, C(a) * 0.9, 0.02],
            ],
            i % 2 ? CORAL : '#e0a0c8',
            SK,
          ),
          T(
            [
              [S(a) * 0.9, 0.5, C(a) * 0.9, 0.055],
              [S(a + 0.3) * 1.04, 0.8, C(a + 0.3) * 1.04, 0.016],
            ],
            i % 2 ? CORAL : '#e0a0c8',
            SK,
          ),
          T(
            [
              [S(a) * 0.91, 0.72, C(a) * 0.91, 0.045],
              [S(a - 0.26) * 0.88, 1.0, C(a - 0.26) * 0.88, 0.014],
            ],
            i % 2 ? CORAL : '#e0a0c8',
            SK,
          ),
          part(
            tor(0.09, 0.045, 10)
              .rotateX(1.0)
              .rotateY(a + 0.5)
              .translate(S(a + 0.5) * 0.86, 0.32, C(a + 0.5) * 0.86),
            '#e8e0cc',
            B,
          ),
        ]),
        // a broken temple column through the middle of it
        T(
          [
            [-0.6, 0.1, -0.5, 0.2],
            [-0.5, 0.7, -0.62, 0.19],
            [-0.42, 1.2, -0.7, 0.18],
          ],
          '#a8b8b4',
          STN,
          10,
        ),
        part(tor(0.2, 0.06, 14).rotateX(1.45).translate(-0.42, 1.2, -0.7), '#d8b060', GD),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.36,
      0,
      [
        ...ringed(6, (a, i): G[] => [
          part(
            sph(0.2, 13, 10)
              .scale(1, 1.15, 1)
              .translate(S(a) * 0.3, 0.12 + (i % 2) * 0.1, C(a) * 0.3),
            '#48b8b0',
            { ...MB, emis: 0.2 },
          ),
          part(sph(0.075, 9, 7).translate(S(a) * 0.42, 0.14 + (i % 2) * 0.1, C(a) * 0.42), '#d8fff0', GL(1.5)),
        ]),
        part(sph(0.26, 14, 11).scale(1, 1.2, 1).translate(0, 0.38, 0), '#58ccc0', { ...MB, emis: 0.3 }),
        part(sph(0.11, 10, 8).translate(0, 0.4, 0.2), '#e8fff4', GL(1.8)),
      ],
    ],
  ],
};
