import type { Bone } from '../../engine/rig';
import { clamp, part } from '../../engine/util';
import {
  B,
  C,
  CL,
  fade,
  GD,
  GL,
  list,
  LR,
  MB,
  oct,
  plate,
  range,
  S,
  SC,
  sides,
  SK,
  sph,
  STN,
  TAU,
  tor,
  WR,
  type G,
  type Model,
} from './base';
import { biped, fighter, hoop, spike, T } from './kin';
import { heave, ringed } from './nests';
import { clay } from './sculpt';

const GOLD = '#e0b050',
  LAPIS = '#2a58b8',
  TURQ = '#48e0c0',
  LINEN = '#d8c8a0',
  SAND = '#c89858';
const clamp1 = (x: number) => clamp(x, 0, 1);

/** Scarab: a jewel on legs, gilded wing cases over a glowing belly. */
export const skarabe: Model = {
  glow: [0.4, 1.8, 1.4],
  rim: [0.24, 0.22, 0.12],
  rise: 0.7,
  bones: () => [
    [
      'body',
      null,
      0,
      0.24,
      0,
      [
        clay(0.024)
          .ball([0, 0.02, -0.12], [0.24, 0.15, 0.28], '#1c4458', { ...SC, k: 0.03 })
          .ball([0, 0.08, 0.15], [0.21, 0.13, 0.13], LAPIS, { ...GD, k: 0.03 })
          .bake({ low: '#0e2030' }),
        part(sph(0.17, 12, 8).scale(1, 0.5, 1.4).translate(0, 0.08, -0.14), TURQ, GL(0.9)),
        part(tor(0.17, 0.022, 20).rotateX(0.25).scale(1.05, 0.72, 1).translate(0, 0.09, 0.05), GOLD, GD),
      ],
    ],
    [
      'head',
      'body',
      0,
      0.06,
      0.27,
      [
        clay(0.02)
          .ball([0, 0, 0.04], [0.13, 0.08, 0.1], '#1c4458', { ...SC, k: 0.02 })
          .ball([0, 0.02, 0.1], [0.15, 0.028, 0.07], GOLD, { ...GD, k: 0.02 })
          .bake(),
        ...range(5, (i) =>
          spike([(i - 2) * 0.052, 0.02, 0.15 - Math.abs(i - 2) * 0.012], [(i - 2) * 0.02, 0.01, 0.07], 0.024, GOLD, GD, 0, 4),
        ),
        ...sides((s) => part(sph(0.028, 9, 7).translate(s * 0.095, 0.055, 0.07), '#ffe08a', GL(2.2))),
        // the horn that tosses you
        T(
          [
            [0, 0.05, 0.05, 0.034],
            [0, 0.16, 0.13, 0.026],
            [0, 0.29, 0.13, 0.004],
          ],
          GOLD,
          GD,
        ),
      ],
    ],
    // wing cases
    ...LR.map(([k, s]): Bone => [
      'case' + k,
      'body',
      s * 0.015,
      0.13,
      0.04,
      [
        clay(0.022)
          .ball([s * 0.11, -0.02, -0.17], [0.13, 0.14, 0.26], TURQ, { ...GD, k: 0.02 })
          .dig([s * 0.1, -0.11, -0.17], [0.14, 0.13, 0.28], '#123848', { k: 0.01 })
          .dig([s * -0.12, 0, -0.17], [0.115, 0.3, 0.4], GOLD, { k: 0.014 })
          .bake({ ao: 0.6 }),
        T(
          [
            [s * 0.04, 0.1, 0.0, 0.012],
            [s * 0.15, 0.1, -0.14, 0.014],
            [s * 0.1, 0.04, -0.38, 0.01],
          ],
          GOLD,
          GD,
          5,
        ),
        part(
          oct(0.034)
            .scale(1, 0.6, 1.4)
            .translate(s * 0.09, 0.125, -0.14),
          '#ff7a4a',
          GL(0.9),
        ),
      ],
    ]),
    ...LR.map(([k, s]): Bone => [
      'wing' + k,
      'body',
      s * 0.03,
      0.13,
      -0.02,
      [
        part(
          plate(
            [
              [0, 0],
              [0.2, 0.05],
              [0.44, -0.04],
              [0.5, -0.2],
              [0.34, -0.3],
              [0.1, -0.2],
            ],
            0.006,
          )
            .rotateX(1.571)
            .scale(s, 1, 1),
          '#c8fff0',
          MB,
        ),
      ],
    ]),
    ...LR.flatMap(([k, s]): Bone[] =>
      list(3, (i): Bone => [
        'leg' + k + i,
        'body',
        s * 0.15,
        0,
        0.12 - i * 0.14,
        [
          T(
            [
              [0, 0, 0, 0.034],
              [s * 0.13, 0.07, (1 - i) * 0.05, 0.028],
              [s * 0.2, -0.05, (1 - i) * 0.08, 0.022],
              [s * 0.27, -0.23, (1 - i) * 0.12, 0.004],
            ],
            '#1c4458',
            SC,
            6,
          ),
          part(sph(0.03, 7, 5).translate(s * 0.14, 0.07, (1 - i) * 0.05), GOLD, GD),
        ],
      ]),
    ),
  ],
  pose: (b, m) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      fly = m.an === 'spin' ? Math.max(w, m.air, x) : m.air,
      buzz = S(m.t * 90 + m.seed);
    b.body.position.y += Math.abs(S(m.walk * TAU * 2)) * 0.02 + w * 0.1;
    b.body.rotation.set(
      -w * 0.45 + x * 0.35 - h * 0.4,
      S(m.t * 5 + m.seed) * 0.05 * m.mv,
      S(m.walk * TAU) * 0.08 * m.mv + S(m.t * 60) * 0.03 * w,
    );
    b.head.rotation.set(0.1 + w * 0.4 - x * 0.6 + S(m.t * 3) * 0.05, S(m.t * 1.7 + m.seed) * 0.25 * (1 - w), 0);
    for (const [k, s] of LR) {
      b['case' + k].rotation.set(fly * 0.5, s * fly * 0.35, s * fly * 0.95);
      b['wing' + k].rotation.set(0, s * (1.3 - fly * 1.3), s * (fly * (0.35 + buzz * 0.5)));
      b['wing' + k].scale.setScalar(0.4 + fly * 0.6);
      for (let i = 0; i < 3; i++) {
        const p = m.walk * TAU * 1.5 + i * 2.1 + (s > 0 ? 0 : Math.PI);
        b['leg' + k + i].rotation.set(0, S(p) * 0.4 * m.mv * -s, s * (Math.max(0, C(p)) * 0.35 * m.mv + fly * -0.5));
      }
    }
  },
};

/** Tomb warden: wrapped, gilded and patient, with a burial mask over nothing. */
export const mumie: Model = {
  glow: [0.4, 1.9, 1.5],
  rim: [0.24, 0.2, 0.12],
  rise: 2,
  springs: [
    ['rag0', 1, 0.16, 0.5],
    ['rag1', 2, 0.18, 0.5],
    ['rag2', 1, 0.16, 0.5],
    ['kilt', 2, 0.08, 0.3],
  ],
  bones: () =>
    biped({
      hip: 0.84,
      sh: [0.3, 0.46, 0],
      arm: 0.36,
      leg: 0.38,
      legX: 0.13,
      neck: [0, 0.54, 0.06],
      body: [
        clay(0.03).ball([0, 0, 0], [0.19, 0.14, 0.14], LINEN, WR).bake({ low: '#8a7450' }),
        hoop(0.18, 0.035, 0.06, GOLD, GD, 0.78),
        part(oct(0.06).scale(1.2, 1, 0.5).translate(0, 0.06, 0.16), TURQ, GL(1.3)),
      ],
      torso: [
        clay(0.032)
          .ball([0, 0.16, 0], [0.18, 0.22, 0.13], LINEN, { ...WR, k: 0.06 })
          .ball([0, 0.38, -0.01], [0.29, 0.16, 0.17], LINEN, { ...WR, k: 0.08 })
          .dig([-0.09, 0.2, 0.15], [0.07, 0.09, 0.07], '#1a1210', { k: 0.03 })
          .bake({ low: '#8a7450' }),
        ...range(3, (i) =>
          T(
            [
              [-0.15, 0.25 - i * 0.05, 0.1, 0.012],
              [-0.09, 0.24 - i * 0.05, 0.13, 0.014],
              [-0.03, 0.25 - i * 0.05, 0.13, 0.012],
            ],
            '#e0d4b4',
            B,
            5,
          ),
        ),
        part(sph(0.035, 8, 6).translate(-0.09, 0.2, 0.09), TURQ, GL(2)),
        // the broad collar of the dead
        ...range(4, (i) =>
          part(
            tor(0.15 + i * 0.045, 0.026, 26)
              .rotateX(1.571 + 0.22)
              .scale(1.18, 1, 0.95)
              .translate(0, 0.53 - i * 0.032, 0.02),
            i % 2 ? LAPIS : GOLD,
            GD,
          ),
        ),
        ...range(7, (i) =>
          part(
            sph(0.024, 7, 5)
              .scale(1, 1.6, 0.8)
              .translate(S((i - 3) * 0.38) * 0.33, 0.38 - C((i - 3) * 0.38) * 0.02, C((i - 3) * 0.38) * 0.24),
            i % 2 ? '#e0603c' : TURQ,
            { emis: 0.25 },
          ),
        ),
        ...sides((s) =>
          clay(0.028)
            .ball([s * 0.33, 0.46, 0], [0.13, 0.1, 0.14], GOLD, { ...GD, k: 0.02 })
            .dig([s * 0.33, 0.38, 0], [0.12, 0.09, 0.13], '#5a4020')
            .bake(),
        ),
      ],
      head: [
        clay(0.022)
          .ball([0, 0.15, 0], [0.13, 0.17, 0.13], GOLD, { ...GD, k: 0.03 })
          .ball([0, 0.06, 0.05], [0.09, 0.08, 0.09], GOLD, { ...GD, k: 0.03 })
          .limb(
            [
              [0, 0.17, 0.12, 0.018],
              [0, 0.1, 0.155, 0.024],
            ],
            GOLD,
            { ...GD, k: 0.015 },
          )
          .both((s, c) => c.dig([s * 0.055, 0.15, 0.13], [0.04, 0.02, 0.03], '#08101c', { k: 0.008 }))
          .bake({ ao: 0.6 }),
        ...sides((s) =>
          part(
            sph(0.02, 9, 7)
              .scale(1.4, 0.75, 1)
              .translate(s * 0.055, 0.15, 0.112),
            '#c8fff0',
            GL(2.8),
          ),
        ),
        // striped headcloth, tilted back so that the mask shows
        ...range(6, (i) => {
          const u = i / 5;
          return part(
            tor(0.15 + u * 0.035, 0.032, 18, Math.PI)
              .rotateX(-0.45 - u * 0.5)
              .translate(0, 0.16 - u * 0.03, -0.01 - u * 0.035),
            i % 2 ? LAPIS : GOLD,
            GD,
          );
        }),
        ...sides((s) =>
          range(5, (i) =>
            part(
              sph(0.05, 9, 6)
                .scale(1.05, 0.62, 0.7)
                .translate(s * (0.155 + i * 0.008), 0.12 - i * 0.055, 0.02 + i * 0.012),
              i % 2 ? LAPIS : GOLD,
              GD,
            ),
          ),
        ),
        T(
          [
            [0, 0.3, 0.09, 0.024],
            [0, 0.35, 0.14, 0.03],
            [0, 0.41, 0.11, 0.03],
            [0, 0.44, 0.15, 0.012],
          ],
          GOLD,
          GD,
        ),
        T(
          [
            [0, 0.0, 0.11, 0.024],
            [0, -0.08, 0.14, 0.02],
            [0, -0.16, 0.18, 0.012],
          ],
          LAPIS,
          GD,
        ),
      ],
      upper: (s) => [
        clay(0.028)
          .limb(
            [
              [0, 0.02, 0, 0.09],
              [s * 0.02, -0.18, 0, 0.074],
              [0, -0.35, 0, 0.06],
            ],
            LINEN,
            WR,
          )
          .bake({ low: '#a08a60' }),
      ],
      fore: (s) => [
        clay(0.028)
          .limb(
            [
              [0, 0, 0, 0.062],
              [0, -0.14, 0, 0.074],
              [0, -0.32, 0.01, 0.052],
            ],
            LINEN,
            WR,
          )
          .bake({ low: '#a08a60' }),
        hoop(0.074, 0.02, -0.2, GOLD, GD),
        hoop(0.068, 0.016, -0.26, LAPIS, GD),
        part(sph(0.06, 9, 7).scale(1, 1.1, 1).translate(0, -0.38, 0.02), '#4a3a2c', SK),
        ...range(4, (i) =>
          T(
            [
              [(i - 1.5) * 0.03, -0.42, 0.03, 0.016],
              [(i - 1.5) * 0.035, -0.49, 0.06, 0.013],
              [(i - 1.5) * 0.03, -0.53, 0.04, 0.004],
            ],
            '#4a3a2c',
            SK,
            5,
          ),
        ),
        ...(s < 0
          ? [
              // the crook of a king, wielded as a flail
              T(
                [
                  [0, -0.4, -0.35, 0.022],
                  [0, -0.4, 0.5, 0.024],
                  [0, -0.38, 0.86, 0.022],
                  [0, -0.2, 0.98, 0.022],
                  [0, -0.12, 0.84, 0.024],
                  [0, -0.2, 0.76, 0.012],
                ],
                GOLD,
                GD,
                8,
                22,
              ),
              ...range(6, (i) => part(tor(0.026, 0.012, 9).translate(0, -0.4, -0.2 + i * 0.12), LAPIS, GD)),
              part(oct(0.05).translate(0, -0.2, 0.86), TURQ, GL(2)),
            ]
          : []),
      ],
      thigh: () => [
        clay(0.03)
          .limb(
            [
              [0, 0.02, 0, 0.11],
              [0, -0.36, 0.01, 0.075],
            ],
            LINEN,
            WR,
          )
          .bake({ low: '#a08a60' }),
      ],
      shin: () => [
        clay(0.028)
          .limb(
            [
              [0, 0, 0, 0.078],
              [0, -0.2, -0.01, 0.074],
              [0, -0.38, 0, 0.055],
            ],
            LINEN,
            WR,
          )
          .ball([0, -0.41, 0.06], [0.065, 0.045, 0.13], '#b8a478', { ...WR, k: 0.03 })
          .bake({ low: '#7a6844' }),
      ],
      more: [
        [
          'kilt',
          'body',
          0,
          0.04,
          0.13,
          [
            part(
              plate(
                [
                  [-0.1, 0],
                  [0.1, 0],
                  [0.12, -0.42],
                  [0, -0.48],
                  [-0.12, -0.42],
                ],
                0.018,
              ),
              LAPIS,
              CL,
            ),
            part(
              plate(
                [
                  [-0.035, 0],
                  [0.035, 0],
                  [0.045, -0.46],
                  [-0.045, -0.46],
                ],
                0.02,
              ).translate(0, 0, 0.012),
              GOLD,
              GD,
            ),
          ],
        ],
        [
          'rag0',
          'foreL',
          0.02,
          -0.2,
          -0.03,
          [
            part(
              plate(
                [
                  [-0.035, 0],
                  [0.035, 0],
                  [0.03, -0.3],
                  [0.0, -0.52],
                  [-0.04, -0.34],
                ],
                0.008,
              ),
              LINEN,
              CL,
            ),
          ],
        ],
        [
          'rag1',
          'torso',
          0.16,
          0.36,
          -0.16,
          [
            part(
              plate(
                [
                  [-0.045, 0],
                  [0.045, 0],
                  [0.03, -0.4],
                  [0.05, -0.66],
                  [-0.01, -0.86],
                  [-0.05, -0.5],
                ],
                0.008,
              ),
              '#c8b688',
              CL,
            ),
          ],
        ],
        [
          'rag2',
          'head',
          -0.08,
          0.1,
          -0.15,
          [
            part(
              plate(
                [
                  [-0.035, 0],
                  [0.035, 0],
                  [0.04, -0.28],
                  [0, -0.5],
                  [-0.03, -0.3],
                ],
                0.008,
              ),
              LINEN,
              CL,
            ),
          ],
        ],
      ],
    }),
  pose: (b, m) => {
    fighter(b, m, { stride: 0.5, bob: 0.05, mass: 1.3, hunch: 0.14, right: [-0.7, -0.2, -0.6], left: [-0.9, 0.12, -0.5] });
    // One foot drags
    b.legL.rotation.x *= 0.55;
    b.torso.rotation.z += S(m.walk * TAU) * 0.08 * m.mv;
  },
};

/** Temple cobra: hood spread, gold rings around the coils. */
export const kobra: Model = {
  glow: [1.8, 1.2, 0.3],
  rim: [0.24, 0.2, 0.1],
  rise: 1.4,
  bones: () => {
    const seg = (l: number, r0: number, r1: number, i: number): G[] => [
      fade(
        T(
          [
            [0, 0, 0, r0],
            [0, l * 0.5, 0, (r0 + r1) / 2],
            [0, l, 0, r1],
          ],
          '#2c6a5c',
          SC,
          11,
          4,
        ),
        'z',
        r0 * 0.1,
        r0 * 0.8,
        '#e8c878',
      ),
      part(sph(r0, 11, 8), '#2c6a5c', SC),
      ...(i % 2 ? [hoop(r0 * 1.06, 0.022, l * 0.4, GOLD, GD)] : []),
    ];
    return [
      [
        'body',
        null,
        0,
        0.13,
        0,
        [
          fade(
            T(
              list(13, (i): [number, number, number, number] => [
                S(i * 0.72) * (0.34 - i * 0.004),
                -0.01 + i * 0.006,
                C(i * 0.72) * (0.34 - i * 0.004),
                0.03 + Math.min(1, i / 7) * 0.105,
              ]),
              '#2c6a5c',
              SC,
              11,
              40,
            ),
            'y',
            -0.02,
            -0.13,
            '#e8c878',
          ),
          part(sph(0.03, 8, 6).translate(0, 0, 0.36), GOLD, GD),
          ...range(3, (i) =>
            part(
              tor(0.125, 0.022, 14)
                .rotateY(3.4 + i * 1.3 + 1.571)
                .translate(S(3.4 + i * 1.3) * 0.33, 0.03, C(3.4 + i * 1.3) * 0.33),
              GOLD,
              GD,
            ),
          ),
        ],
      ],
      ['s0', 'body', 0, 0.02, -0.12, seg(0.28, 0.14, 0.13, 0)],
      ['s1', 's0', 0, 0.28, 0, seg(0.26, 0.13, 0.115, 1)],
      ['s2', 's1', 0, 0.26, 0, seg(0.26, 0.115, 0.1, 0)],
      ['s3', 's2', 0, 0.26, 0, seg(0.22, 0.1, 0.09, 1)],
      [
        'hoodL',
        's3',
        0.03,
        0.06,
        0,
        [
          clay(0.022)
            .ball([0.14, 0, 0], [0.18, 0.25, 0.045], '#2c6a5c', SC)
            .ball([0.13, 0, 0.03], [0.13, 0.2, 0.035], '#e8b04a', { ...SC, k: 0.02 })
            .dye([0.15, 0.05, 0.06], [0.07, 0.09, 0.06], '#b83a2c', { k: 0.02 })
            .bake(),
          part(oct(0.034).scale(1, 1.4, 0.5).translate(0.15, 0.05, 0.075), '#ffe08a', GL(1.8)),
        ],
      ],
      [
        'hoodR',
        's3',
        -0.03,
        0.06,
        0,
        [
          clay(0.022)
            .ball([-0.14, 0, 0], [0.18, 0.25, 0.045], '#2c6a5c', SC)
            .ball([-0.13, 0, 0.03], [0.13, 0.2, 0.035], '#e8b04a', { ...SC, k: 0.02 })
            .dye([-0.15, 0.05, 0.06], [0.07, 0.09, 0.06], '#b83a2c', { k: 0.02 })
            .bake(),
          part(oct(0.034).scale(1, 1.4, 0.5).translate(-0.15, 0.05, 0.075), '#ffe08a', GL(1.8)),
        ],
      ],
      [
        'head',
        's3',
        0,
        0.23,
        0.01,
        [
          clay(0.02)
            .ball([0, 0.03, 0.02], [0.12, 0.085, 0.13], '#2c6a5c', { ...SC, k: 0.04 })
            .ball([0, 0.02, 0.16], [0.085, 0.055, 0.13], '#387a68', { ...SC, k: 0.05 })
            .both((s, c) =>
              c.limb(
                [
                  [s * 0.04, 0.085, 0.15, 0.018],
                  [s * 0.1, 0.1, 0.06, 0.028],
                ],
                '#1c4a40',
                { ...SC, k: 0.02 },
              ),
            )
            .bake({ low: '#e8c878', lowK: 0.6 }),
          ...sides((s) => part(sph(0.026, 9, 7).translate(s * 0.085, 0.06, 0.12), '#ffd040', GL(2.4))),
          // crown of the temple
          hoop(0.09, 0.02, 0.085, GOLD, GD, 1.1),
          spike([0, 0.1, 0.1], [0, 0.17, 0.01], 0.034, GOLD, GD, 0, 5),
          part(sph(0.026, 8, 6).translate(0, 0.14, 0.12), '#ff6a3c', GL(1.4)),
          ...sides((s) =>
            T(
              [
                [s * 0.045, -0.01, 0.22, 0.014],
                [s * 0.045, -0.06, 0.235, 0.01],
                [s * 0.043, -0.12, 0.215, 0.002],
              ],
              '#fff4dc',
              B,
              5,
            ),
          ),
        ],
      ],
      [
        'jaw',
        'head',
        0,
        -0.03,
        0.04,
        [
          clay(0.02)
            .ball([0, 0, 0.1], [0.07, 0.025, 0.13], '#d8b868', SC)
            .ball([0, 0.015, 0.1], [0.05, 0.016, 0.1], '#a83a4a', { ...SK, k: 0.01 })
            .bake(),
        ],
      ],
      [
        'tongue',
        'jaw',
        0,
        0.02,
        0.2,
        [
          T(
            [
              [0, 0, 0, 0.01],
              [0, 0, 0.12, 0.008],
              [0.025, 0.01, 0.2, 0.002],
            ],
            '#e04a6a',
            {},
            4,
          ),
          T(
            [
              [0, 0, 0.11, 0.008],
              [-0.025, 0.01, 0.2, 0.002],
            ],
            '#e04a6a',
            {},
            4,
          ),
        ],
      ],
    ];
  },
  pose: (b, m) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      c = m.an === 'cast' ? 1 : 0,
      st = m.an === 'stun' ? 1 : 0;
    b.body.rotation.y = S(m.walk * TAU) * 0.35 * m.mv;
    b.body.position.y += Math.abs(S(m.walk * TAU)) * 0.02;
    for (let i = 0; i < 4; i++) {
      const s = S(m.t * 1.7 + m.seed - i * 0.7);
      b['s' + i].rotation.set(
        [-0.3, 0.08, 0.12, 0.05][i] +
          w * [-0.5, -0.32, 0.1, 0.4][i] +
          x * (c ? [0.35, 0.2, 0.1, 0.1][i] : [1.0, 0.5, -0.15, -0.55][i]) +
          m.mv * [0.22, 0.05, -0.05, -0.1][i] -
          h * 0.12 +
          st * [0.3, 0.3, 0.3, 0.4][i],
        0,
        s * 0.1 * (1 - w) + S(m.walk * TAU - i) * 0.12 * m.mv + h * 0.1,
      );
    }
    const hood = 0.72 + w * 0.4 + S(m.t * 1.3) * 0.05 - st * 0.4;
    b.hoodL.scale.set(hood, 1, 1);
    b.hoodR.scale.set(hood, 1, 1);
    b.hoodL.rotation.y = -0.25;
    b.hoodR.rotation.y = 0.25;
    b.head.rotation.set(0.28 - w * 0.4 - x * 0.2 + st * 0.3, S(m.t * 1.1 + m.seed) * 0.16 * (1 - w), 0);
    b.jaw.rotation.x = 0.06 + w * 0.75 + x * 0.35;
    const fl = Math.max(0, S(m.t * 2.3 + m.seed) * 3 - 2);
    b.tongue.scale.set(1, 1, Math.max(0.05, fl * (0.7 + 0.3 * S(m.t * 40))));
  },
};

const SEG = 7,
  RR = [1.12, 1.05, 0.98, 0.92, 0.86, 0.84, 0.88];
/** The Sand Worm: swallowed a dynasty and still wears its gold. */
export const orm: Model = {
  glow: [2.0, 1.2, 0.3],
  rim: [0.26, 0.2, 0.1],
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        // the sand it pushes aside
        clay(0.12)
          .ball([0, -0.12, 0], [2.0, 0.42, 2.0], SAND, { ...STN, k: 0.2 })
          .each(9, (i, c) => {
            const a = (i / 9) * TAU;
            c.ball([S(a) * 1.4, 0.1, C(a) * 1.4], [0.52, 0.28 + (i % 3) * 0.1, 0.5], i % 2 ? '#d8aa68' : SAND, { ...STN, k: 0.25 });
          })
          .bake({ bump: [0.1, 3, 1] }),
        ...ringed(6, (a, i) =>
          part(
            sph(0.22, 6, 4)
              .scale(1, 0.8, 1.2)
              .rotateY(i)
              .translate(S(a + 0.3) * 1.75, 0.16, C(a + 0.3) * 1.75),
            '#a88a68',
            STN,
          ),
        ),
      ],
    ],
    ...list(SEG, (i): Bone => {
      const r = RR[i],
        l = 0.62;
      return [
        's' + i,
        i ? 's' + (i - 1) : 'body',
        0,
        i ? 0.6 : -0.35,
        0,
        [
          // belly
          fade(
            part(
              sph(r * 0.93, 18, 11)
                .scale(1, 0.62, 1)
                .translate(0, l * 0.45, 0),
              '#8a5a3c',
              SK,
            ),
            'z',
            r * 0.1,
            r * 0.9,
            '#e8b888',
          ),
          // overlapping plates of horn on the back and the sides
          ...range(7, (j) => {
            const a = Math.PI + (j - 3) * 0.6,
              big = 1 - Math.abs(j - 3) * 0.1;
            return part(
              sph(0.44, 10, 7)
                .scale(1.08 * big, 1.05 * big, 0.36)
                .rotateX(-0.2)
                .translate(0, l * 0.45, r * 0.86)
                .rotateY(a),
              j % 2 ? '#b87c48' : '#a06a3c',
              SC,
            );
          }),
          ...range(5, (j) => {
            const a = Math.PI + (j - 2) * 0.62;
            return spike([S(a) * r * 1.02, l * 0.4, C(a) * r * 1.02], [S(a) * 0.36, -0.22, C(a) * 0.36], 0.13, '#ecd8ac', B, 0.02, 6);
          }),
          // gold it has crawled through
          ...(i === 2 || i === 4
            ? [
                part(
                  tor(r * 1.02, 0.075, 34)
                    .rotateX(1.571)
                    .translate(0, l * 0.1, 0),
                  GOLD,
                  GD,
                ),
                ...range(5, (j) =>
                  part(
                    oct(0.11)
                      .scale(1, 1.3, 0.6)
                      .translate(S((j - 2) * 0.5) * r * 1.08, l * 0.1, C((j - 2) * 0.5) * r * 1.08),
                    j % 2 ? '#ff6a3c' : TURQ,
                    GL(0.9),
                  ),
                ),
              ]
            : []),
          // breathing holes that glow
          ...sides((s) =>
            part(
              sph(0.075, 8, 6)
                .scale(0.6, 1.3, 1)
                .translate(s * r * 0.92 * S(1.05), l * 0.35, r * 0.95 * C(1.05)),
              '#ffc860',
              GL(1.3),
            ),
          ),
        ],
      ];
    }),
    [
      'head',
      's' + (SEG - 1),
      0,
      0.56,
      0,
      [
        // a throat with rings of teeth
        clay(0.075)
          .ball([0, 0.1, 0], [0.98, 0.5, 0.98], '#a06a3c', { ...SC, k: 0.1 })
          .limb(
            [
              [0, 0.3, -0.5, 0.5],
              [0, 0.72, -0.5, 0.42],
              [0, 1.02, -0.3, 0.2],
            ],
            '#b87c48',
            { ...SC, k: 0.14 },
          )
          .both((s, c) =>
            c
              .ball([s * 0.62, 0.42, -0.34], [0.34, 0.4, 0.34], '#b87c48', { ...SC, k: 0.12 })
              .dig([s * 0.5, 0.78, -0.38], [0.14, 0.14, 0.12], '#2a1410', { k: 0.03 }),
          )
          .dig([0, 0.62, 0.14], [0.66, 0.62, 0.64], '#5a1820', { k: 0.06 })
          .bake({ bump: [0.05, 4, 3] }),
        part(sph(0.4, 14, 10).scale(1, 0.4, 1).translate(0, 0.12, 0.14), '#ff9a3c', GL(1.3)),
        ...range(2, (k) =>
          ringed(k ? 14 : 18, (a) =>
            T(
              [
                [S(a) * (0.72 - k * 0.2), 0.5 - k * 0.24, 0.14 + C(a) * (0.7 - k * 0.2), 0.07 - k * 0.012],
                [S(a) * (0.6 - k * 0.2), 0.72 - k * 0.24, 0.14 + C(a) * (0.58 - k * 0.2), 0.05 - k * 0.01],
                [S(a) * (0.42 - k * 0.14), 0.8 - k * 0.24, 0.14 + C(a) * (0.4 - k * 0.14), 0.006],
              ],
              '#fff0d0',
              B,
              6,
            ),
          ),
        ),
        // three pairs of eyes along the brow
        ...sides((s) => [
          part(sph(0.12, 12, 9).translate(s * 0.48, 0.8, -0.34), '#ffd050', GL(2.2)),
          part(sph(0.07, 9, 7).translate(s * 0.68, 0.66, -0.16), '#ffd050', GL(2)),
          part(sph(0.05, 8, 6).translate(s * 0.8, 0.52, 0.02), '#ffd050', GL(2)),
        ]),
        // a pharaoh's crown, stuck there for ever
        part(tor(0.44, 0.07, 26).translate(0, 0, 0).rotateX(0.5).translate(0, 0.82, -0.62), GOLD, GD),
        ...range(5, (i) =>
          spike(
            [(i - 2) * 0.2, 1.1 - Math.abs(i - 2) * 0.09, -0.52],
            [(i - 2) * 0.08, 0.5 - Math.abs(i - 2) * 0.1, -0.24],
            0.1,
            i % 2 ? LAPIS : GOLD,
            GD,
            0,
            6,
          ),
        ),
      ],
    ],
    // four mandibles
    ...list(4, (i): Bone => {
      const a = [0.75, -0.75, 2.2, -2.2][i];
      return [
        'jaw' + i,
        'head',
        S(a) * 0.82,
        0.36,
        0.14 + C(a) * 0.76,
        [
          T(
            (
              [
                [0, 0, 0, 0.2],
                [0.3, 0.36, 0, 0.17],
                [0.22, 0.86, 0, 0.09],
                [-0.12, 1.16, 0, 0.008],
              ] as [number, number, number, number][]
            ).map(([o, y, , r]) => [S(a) * o, y, C(a) * o, r]),
            i < 2 ? '#4a2c20' : '#5c3828',
            SC,
            9,
            14,
          ),
          T(
            [
              [S(a) * 0.4, 0.42, C(a) * 0.4, 0.07],
              [S(a) * 0.64, 0.6, C(a) * 0.64, 0.008],
            ],
            '#ecd8ac',
            B,
          ),
          T(
            [
              [S(a) * 0.34, 0.68, C(a) * 0.34, 0.06],
              [S(a) * 0.52, 0.9, C(a) * 0.52, 0.008],
            ],
            '#ecd8ac',
            B,
          ),
        ],
      ];
    }),
    // the tail breaks the surface behind it
    [
      't0',
      'body',
      -0.9,
      -0.3,
      -2.0,
      [
        T(
          [
            [0, 0, 0, 0.4],
            [0, 0.6, -0.1, 0.34],
            [0, 1.0, 0, 0.26],
          ],
          '#a06a3c',
          SC,
          11,
        ),
        ...range(3, (i) => spike([0, 0.4 + i * 0.2, -0.36 + i * 0.05], [0, 0.02, -0.26], 0.09, '#ecd8ac', B, 0, 5)),
      ],
    ],
    [
      't1',
      't0',
      0,
      0.98,
      0,
      [
        T(
          [
            [0, 0, 0, 0.27],
            [0, 0.4, 0.04, 0.18],
            [0, 0.8, 0.16, 0.07],
          ],
          '#b87c48',
          SC,
          10,
        ),
        T(
          [
            [0, 0.72, 0.12, 0.13],
            [0, 0.98, 0.26, 0.11],
            [0, 1.3, 0.62, 0.008],
          ],
          '#4a2c20',
          B,
          8,
        ),
        part(sph(0.12, 9, 7).translate(0, 0.76, 0.14), '#ffc860', GL(1.2)),
      ],
    ],
  ],
  pose: (b, m) => {
    const w = m.wind,
      x = m.hit,
      h = m.hurt ?? 0,
      down = m.an === 'down' ? clamp1(m.at / 0.6) : m.an === 'up' ? 1 - clamp1(m.at / 0.28) : 0,
      st = m.an === 'stun' ? clamp1(m.at * 3) : 0,
      bite = m.an === 'atk' ? 1 : 0,
      up = m.an === 'cast' || m.an === 'roar' || m.an === 'slam' ? 1 : 0,
      slam = m.an === 'slam' ? 1 : 0;
    b.body.position.y -= down * 5.2;
    b.body.scale.set(1, 1, 1);
    for (let i = 0; i < SEG; i++) {
      const s = S(m.t * 1.3 - i * 0.55),
        c = C(m.t * 0.9 - i * 0.6),
        rest = [-0.34, -0.16, 0.06, 0.28, 0.4, 0.42, 0.36][i];
      b['s' + i].rotation.set(
        rest +
          s * 0.045 +
          w * (bite ? [-0.3, -0.22, -0.12, 0, 0.1, 0.1, 0.1][i] : [-0.05, -0.05, -0.1, -0.16, -0.2, -0.2, -0.16][i]) +
          x *
            (bite
              ? [0.5, 0.36, 0.2, 0.02, -0.12, -0.2, -0.2][i]
              : slam
                ? [0.42, 0.3, 0.2, 0.1, 0, -0.1, -0.1][i]
                : [0, 0, 0, -0.06, -0.12, -0.16, -0.14][i]) +
          st * [0.42, 0.24, 0.1, 0, -0.05, -0.1, 0.1][i] -
          h * 0.02 -
          down * rest,
        S(m.walk * TAU * 0.5 - i * 0.7) * 0.05 * m.mv,
        c * 0.055 * (1 - w) + st * S(m.t * 2.2 - i * 0.4) * 0.05 + up * w * S(m.t * 31 + i) * 0.012,
      );
      const q = 1 + S(m.t * 2.2 - i * 0.9) * 0.022 + up * w * 0.05 * S(m.t * 9 - i);
      b['s' + i].scale.set(q, 1, q);
    }
    b.head.rotation.set(0.24 - w * 0.2 + st * 0.2, S(m.t * 0.8) * 0.1, S(m.t * 1.1) * 0.05);
    const o = 0.12 + S(m.t * 1.7) * 0.05 + w * 0.6 - x * bite * 0.62 + up * x * 0.7 + st * 0.35;
    for (let i = 0; i < 4; i++) {
      const a = [0.75, -0.75, 2.2, -2.2][i],
        k = o + S(m.t * 2.6 + i * 1.6) * 0.05;
      b['jaw' + i].rotation.set(C(a) * k, 0, -S(a) * k);
    }
    b.t0.rotation.set(0.1 + S(m.t * 1.1) * 0.12, 0, S(m.t * 0.8) * 0.18);
    b.t1.rotation.set(0.35 + S(m.t * 1.1 - 0.9) * 0.2 - w * 0.4, 0, S(m.t * 0.8 - 0.9) * 0.25);
  },
};

/** A looted sarcophagus with scarabs boiling out of it. */
export const nest_sand: Model = {
  glow: [1.9, 1.2, 0.3],
  rim: [0.26, 0.2, 0.1],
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
        clay(0.06)
          .ball([0, -0.05, 0], [1.05, 0.34, 1.0], SAND, { ...STN, k: 0.15 })
          .each(6, (i, c) => {
            const a = (i / 6) * TAU + 0.3;
            c.ball([S(a) * 0.72, 0.1, C(a) * 0.72], [0.4, 0.2 + (i % 2) * 0.14, 0.36], i % 2 ? '#d8aa68' : SAND, { ...STN, k: 0.2 });
          })
          .dig([0, 0.4, 0], [0.5, 0.26, 0.5], '#5a3a20', { k: 0.08 })
          .bake({ bump: [0.06, 5, 1], low: '#9a6c3c' }),
        // leaning obelisks with golden tips
        ...ringed(5, (a, i): G[] => {
          const h = 0.75 + (i % 3) * 0.32,
            x = S(a) * 0.82,
            z = C(a) * 0.82,
            dx = S(a) * 0.12 * (i % 2 ? 1 : -0.6),
            dz = C(a) * 0.12;
          return [
            clay(0.045)
              .limb(
                [
                  [x, 0, z, 0.17],
                  [x + dx, h, z + dz, 0.12],
                ],
                '#c8a878',
                { ...STN, k: 0.02 },
              )
              .bake({ bump: [0.03, 7, i] }),
            part(
              tor(0.135, 0.03, 12)
                .rotateX(1.571)
                .translate(x + dx * 0.95, h * 0.92, z + dz * 0.95),
              LAPIS,
              GD,
            ),
            spike([x + dx, h * 0.96, z + dz], [dx * 0.3, 0.32, dz * 0.3], 0.13, GOLD, GD, 0, 4),
            part(
              oct(0.05)
                .scale(1, 1.6, 0.5)
                .rotateY(a)
                .translate(x + S(a) * -0.13 + dx * 0.5, h * 0.55, z - C(a) * 0.13 + dz * 0.5),
              TURQ,
              GL(1.4),
            ),
          ];
        }),
        // gold spilled in the sand
        ...range(12, (i) =>
          part(
            sph(0.055, 7, 4)
              .scale(1, 0.35, 1)
              .translate(S(i * 2.4) * (0.5 + (i % 4) * 0.13), 0.24 - (i % 4) * 0.03, C(i * 2.4) * (0.5 + (i % 4) * 0.13)),
            GOLD,
            GD,
          ),
        ),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.3,
      0,
      [
        clay(0.045)
          .ball([0, 0.2, 0], [0.4, 0.42, 0.4], '#8a5c34', { ...SK, k: 0.05 })
          .each(8, (i, c) => c.dig([S(i * 2.4) * 0.34, 0.1 + (i % 4) * 0.13, C(i * 2.4) * 0.34], 0.085, '#ffa840', { k: 0.03 }))
          .bake({ bump: [0.05, 6, 2] }),
        ...range(8, (i) => part(sph(0.055, 8, 6).translate(S(i * 2.4) * 0.3, 0.1 + (i % 4) * 0.13, C(i * 2.4) * 0.3), '#ffd060', GL(1.7))),
        ...range(6, (i) => {
          const a = i * 1.05 + 0.4,
            y = 0.2 + (i % 3) * 0.16;
          return [
            part(sph(0.085, 9, 6).scale(1, 0.6, 1.3).rotateX(-0.9).translate(0, y, 0.38).rotateY(a), TURQ, GD),
            part(
              sph(0.045, 7, 5)
                .translate(0, y + 0.08, 0.36)
                .rotateY(a),
              LAPIS,
              GD,
            ),
          ];
        }),
      ],
    ],
  ],
};
