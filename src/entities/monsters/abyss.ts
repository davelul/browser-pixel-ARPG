import type { Bone } from '../../engine/rig';
import * as THREE from 'three';
import { part, PAT } from '../../engine/util';
import {
  AB,
  B as BN,
  C,
  fade,
  gait,
  GL,
  list,
  LR,
  plate,
  rag,
  range,
  S,
  SC,
  sides,
  SK,
  sph,
  TAU,
  tor,
  tube,
  type Model,
  type Spring,
} from './base';
import { clay } from './sculpt';

/** Pale shell that catches light even in the dark. */
const B = { ...BN, emis: 0.24 };
const V = '#3a2f5c',
  MASK = '#f0e6f0';
export const stalker: Model = {
  glow: [1.5, 0.3, 2.4],
  rim: [0.5, 0.22, 0.8],
  springs: [
    ...list(5, (i): Spring => ['r' + i, 1, 0.1, 0.4]),
    ...list(5, (i): Spring => ['q' + i, 3, 0.12, 0.4]),
    ['crest', 1, -0.03, 0.2],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.96,
      0,
      [
        clay(0.024)
          .ball([0, 0, 0], [0.11, 0.09, 0.09], V, { ...AB, k: 0.05 })
          .limb(
            [
              [0, 0, 0, 0.075],
              [0, 0.18, 0, 0.06],
            ],
            V,
            { ...AB, k: 0.05 },
          )
          .bake(),
        part(tor(0.1, 0.022, 12).rotateX(1.571).translate(0, 0.05, 0), '#c8a8e8', B),
      ],
    ],
    ...range(5, (i): Bone[] => {
      const a = Math.PI + (i - 2) * 0.62;
      return [
        ['r' + i, 'body', S(a) * 0.1, 0.05, C(a) * 0.09, [rag(0.13, 0.38, '#54407e', 0.1, 0.04, i, 0.4).rotateY(a)]],
        ['q' + i, 'r' + i, 0, -0.36, 0, [rag(0.15, 0.4, '#48366e', 1.05, 0.05, i + 3, 0.5).rotateY(a)]],
      ];
    }),
    [
      'torso',
      'body',
      0,
      0.16,
      0,
      [
        clay(0.026)
          .limb(
            [
              [0, 0, 0, 0.07],
              [0, 0.14, -0.02, 0.1],
              [0, 0.32, -0.01, 0.13],
            ],
            V,
            { ...AB, k: 0.06 },
          )
          .both((s, c) =>
            c
              .ball([s * 0.12, 0.3, 0.04], [0.1, 0.09, 0.09], '#4a3c74', { ...AB, k: 0.05 })
              .ball([s * 0.22, 0.4, 0], [0.09, 0.075, 0.08], '#4a3c74', { ...AB, k: 0.05 }),
          )
          .dig([0, 0.26, 0.13], [0.03, 0.09, 0.05], '#ff4ac0', { k: 0.02, emis: 2 })
          .bake({ low: '#241a40' }),
        ...range(4, (i) =>
          sides((s) =>
            part(
              tube(
                [
                  [s * 0.025, 0.31 - i * 0.055, 0.125, 0.012],
                  [s * 0.1, 0.32 - i * 0.055, 0.11, 0.015],
                  [s * 0.15, 0.36 - i * 0.055, 0.03, 0.006],
                ],
                5,
                6,
              ),
              MASK,
              B,
            ),
          ),
        ),
        // shoulder plates and spines of the same pale shell as the mask
        ...sides((s) =>
          range(3, (i) =>
            part(
              tube(
                [
                  [s * (0.2 + i * 0.03), 0.44 - i * 0.05, -0.03, 0.055 - i * 0.008],
                  [s * (0.33 + i * 0.03), 0.52 - i * 0.07, -0.06, 0.036 - i * 0.006],
                  [s * (0.44 + i * 0.02), 0.64 - i * 0.13, -0.14, 0.002],
                ],
                6,
              ),
              i ? '#cbb4dc' : MASK,
              B,
            ),
          ),
        ),
      ],
    ],
    [
      'head',
      'torso',
      0,
      0.5,
      0.05,
      [
        clay(0.02)
          .ball([0, 0.1, -0.03], [0.1, 0.15, 0.11], V, { ...AB, k: 0.03 })
          .ball([0, 0.1, 0.03], [0.095, 0.155, 0.075], MASK, { ...B, k: 0.012 })
          .limb(
            [
              [0, 0.0, 0.05, 0.05],
              [0, -0.09, 0.07, 0.016],
            ],
            MASK,
            { ...B, k: 0.04 },
          )
          .both((s, c) =>
            c
              .dig([s * 0.046, 0.115, 0.105], [0.036, 0.017, 0.05], '#1a0620', { k: 0.008, rot: [0, 0, s * 0.5] })
              .dig([s * 0.052, 0.17, 0.09], [0.024, 0.011, 0.04], '#1a0620', { k: 0.006, rot: [0, 0, s * 0.5] }),
          )
          .dye([0, 0.04, 0.1], [0.009, 0.17, 0.06], '#c81e7a', { k: 0.006 })
          .bake({ ao: 0.5 }),
        ...sides((s) => [
          part(
            sph(0.017, 6, 5)
              .scale(1.7, 0.8, 0.7)
              .rotateZ(s * 0.5)
              .translate(s * 0.045, 0.113, 0.092),
            '#ff5ad0',
            GL(3.6),
          ),
          part(
            sph(0.011, 6, 5)
              .scale(1.6, 0.8, 0.7)
              .rotateZ(s * 0.5)
              .translate(s * 0.051, 0.169, 0.085),
            '#ff5ad0',
            GL(3.2),
          ),
        ]),
      ],
    ],
    [
      'crest',
      'head',
      0,
      0.2,
      -0.02,
      sides((s) => [
        fade(
          part(
            tube(
              [
                [s * 0.05, 0, 0, 0.032],
                [s * 0.13, 0.12, -0.04, 0.026],
                [s * 0.12, 0.3, -0.12, 0.016],
                [s * 0.05, 0.42, -0.12, 0.002],
              ],
              6,
              12,
            ),
            MASK,
            B,
          ),
          'y',
          0.1,
          0.4,
          '#b04ae0',
          0.7,
        ),
        part(
          tube(
            [
              [s * 0.06, -0.04, -0.02, 0.022],
              [s * 0.18, 0.02, -0.08, 0.016],
              [s * 0.24, 0.14, -0.16, 0.002],
            ],
            5,
          ),
          '#cbb4dc',
          B,
        ),
      ]),
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'torso',
        s * 0.27,
        0.4,
        0,
        [
          clay(0.022)
            .limb(
              [
                [0, 0, 0, 0.055],
                [s * 0.01, -0.12, 0, 0.05],
                [0, -0.42, 0, 0.032],
              ],
              V,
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
          clay(0.022)
            .limb(
              [
                [0, 0.02, 0, 0.04],
                [0, -0.1, 0, 0.042],
                [0, -0.3, 0, 0.03],
              ],
              '#4a3c74',
              AB,
            )
            .bake(),
          // the arm ends in a scythe
          fade(
            part(
              plate(
                [
                  [-0.05, 0.12],
                  [0.03, 0.14],
                  [0.055, -0.05],
                  [0.09, -0.32],
                  [0.07, -0.58],
                  [-0.02, -0.78],
                  [0.02, -0.5],
                  [0.0, -0.25],
                  [-0.045, -0.05],
                ],
                0.014,
                0.014,
              )
                .rotateY(-1.571)
                .translate(0, -0.28, 0.0),
              '#d8c4f0',
              { ...B, metal: 0.3 },
            ),
            'y',
            -0.5,
            -1.05,
            '#ff6ae0',
            1.3,
          ),
          part(
            tube(
              [
                [0, -0.06, -0.03, 0.03],
                [0, 0.04, -0.12, 0.018],
                [0, 0.12, -0.17, 0.002],
              ],
              5,
            ),
            MASK,
            B,
          ),
        ],
      ],
      [
        'leg' + k,
        'body',
        s * 0.08,
        -0.05,
        0,
        [
          clay(0.022)
            .limb(
              [
                [0, 0, 0, 0.07],
                [0, -0.14, 0.03, 0.06],
                [0, -0.42, 0.04, 0.032],
              ],
              V,
              AB,
            )
            .bake(),
        ],
      ],
      [
        'shin' + k,
        'leg' + k,
        0,
        -0.42,
        0.04,
        [
          clay(0.02)
            .limb(
              [
                [0, 0, 0, 0.038],
                [0, -0.16, -0.1, 0.03],
                [0, -0.44, -0.03, 0.02],
              ],
              '#4a3c74',
              { ...AB, k: 0.03 },
            )
            .bake(),
          part(
            tube(
              [
                [0, 0.05, 0.04, 0.008],
                [0, 0.0, 0.05, 0.026],
                [0, -0.1, -0.02, 0.01],
              ],
              5,
            ),
            MASK,
            B,
          ),
          ...range(2, (i) =>
            part(
              tube(
                [
                  [(i - 0.5) * 0.02, -0.42, -0.03, 0.02],
                  [(i - 0.5) * 0.06, -0.47, 0.06, 0.014],
                  [(i - 0.5) * 0.07, -0.49, 0.13, 0.002],
                ],
                5,
              ),
              '#cbb4dc',
              B,
            ),
          ),
        ],
      ],
    ]),
  ],
  pose: (b, m) => {
    gait(b, m, 1.0, 0.07);
    const p = S(m.walk * TAU),
      h = m.hurt ?? 0,
      q = S(m.t * 1.7 + m.seed),
      twitch = Math.abs(S(m.t * 0.7 + m.seed)) > 0.95 ? 1 : 0;
    b.body.position.y -= 0.05 + m.wind * 0.1 - m.hit * 0.02;
    b.body.position.z += m.hit * 0.18 - m.wind * 0.06;
    b.legL.rotation.x += -0.22 - m.hit * 0.4;
    b.legR.rotation.x += -0.08 + m.hit * 0.4;
    b.torso.rotation.x = 0.38 + q * 0.04 - m.wind * 0.35 + m.hit * 0.4 - h * 0.55 + m.mv * 0.12;
    b.torso.rotation.y = -p * 0.2 * m.mv;
    b.head.rotation.x = -0.42 + h * 0.5 + m.wind * 0.2;
    b.head.rotation.z = twitch * 0.65 + q * 0.05;
    b.head.rotation.y = twitch * 0.3 + p * 0.15 * m.mv;
    for (const [k, s] of LR) {
      // Wind up wide, then both blades cross in front
      b['arm' + k].rotation.x = -0.35 + s * p * 0.4 * m.mv - m.wind * 1.7 - m.hit * 0.65 + q * 0.04;
      b['arm' + k].rotation.z = s * (0.32 + m.wind * 1.15 - m.hit * 0.95);
      b['fore' + k].rotation.x = -0.75 - m.wind * 0.7 + m.hit * 0.25;
      b['fore' + k].rotation.z = -s * m.hit * 0.35;
    }
    for (let i = 0; i < 5; i++) {
      b['r' + i].rotation.x = 0.14 + S(m.t * 2.6 + i + m.seed) * 0.07;
      b['q' + i].rotation.x = 0.06 + S(m.t * 2.6 + i + m.seed - 1) * 0.16;
    }
  },
};

/** A ball of flesh with the eye let in, veins and all. Shared by the watcher and the boss. */
export const ball = (r: number, seg = 26): THREE.BufferGeometry[] => [
  part(sph(r, seg, seg - 8), '#f4dede', { pat: PAT.NONE, emis: 0.06 }),
  ...range(13, (i) => {
    const a = i * 0.483 + 0.2,
      p = (d: number, o: number): [number, number, number, number] => [
        S(d) * C(a + o) * r * 1.002,
        S(d) * S(a + o) * r * 1.002,
        C(d) * r * 1.002,
        r * 0.017 * (0.4 + d * 0.6),
      ];
    return part(tube([p(0.62 + (i % 3) * 0.12, 0.05), p(0.9, -0.08), p(1.2, 0.1), p(1.6, 0)], 4, 9), i % 2 ? '#c8385c' : '#e06a80');
  }),
];
export const irisOf = (r: number, iris: string, ring: string): THREE.BufferGeometry[] => {
  const disc = (a: number, d: number, col: string, o: object) => part(sph(r * d, 26, 5, 0, a).rotateX(1.571), col, o);
  return [
    disc(0.56, 1.006, '#4a0a2a', {}),
    disc(0.5, 1.014, iris, GL(0.9)),
    ...range(18, (i) => {
      const a = (i / 18) * TAU,
        q = (d: number, w: number): [number, number, number, number] => [
          S(d) * C(a) * r * 1.012,
          S(d) * S(a) * r * 1.012,
          C(d) * r * 1.012,
          w * r,
        ];
      return part(tube([q(0.2, 0.014), q(0.33 + (i % 2) * 0.06, 0.022), q(0.47, 0.006)], 4, 4), ring, GL(1.5));
    }),
    part(
      sph(r * 1.03, 18, 5, 0, 0.27)
        .scale(0.5, 1, 1)
        .rotateX(1.571),
      '#050008',
    ),
    part(sph(r * 0.075, 8, 6).translate(-r * 0.24, r * 0.26, r * 0.96), '#ffffff', GL(1.6)),
  ];
};
/** Eyelid: a shell of flesh over part of the ball, thick along the edge. */
export const lid = (r: number, top: boolean, col: string, edge: string) => [
  clay(r * 0.085)
    .ball([0, 0, 0], r * 1.24, col, SK)
    .dig([0, 0, 0], r * 1.09, '#8a2a4a', { k: r * 0.02 })
    .dig([0, top ? -r * 2.62 : r * 2.62, r * 0.1], r * 2.9, '#d06a86', { k: r * 0.05 })
    .bake({ bump: [r * 0.03, 5 / r, 2], ao: 0.35 }),
  part(
    tor(r * 1.14, r * 0.085, 22, Math.PI)
      .rotateX(top ? -1.571 : 1.571)
      .rotateX(top ? -0.28 : 0.28),
    edge,
    SK,
  ),
];

export const watcher: Model = {
  glow: [2.4, 0.3, 1.2],
  rim: [0.5, 0.16, 0.4],
  springs: [...list(6, (i): Spring => ['n' + i, 1, 0.12, 0.3]), ...list(6, (i): Spring => ['o' + i, 3, 0.16, 0.4])],
  bones: () => [
    [
      'body',
      null,
      0,
      1.45,
      0,
      [
        ...ball(0.33, 22),
        // cowl of flesh around the back
        clay(0.036)
          .ball([0, 0.02, -0.06], [0.39, 0.38, 0.36], '#6a4a86', { ...SK, k: 0.05 })
          .dig([0, 0, 0.24], [0.36, 0.33, 0.34], '#c05a80', { k: 0.03 })
          .each(5, (i, c) => c.ball([(i - 2) * 0.13, 0.3 - Math.abs(i - 2) * 0.05, -0.12], 0.085, '#80599c', { ...SK, k: 0.05 }))
          .bake({ bump: [0.04, 6, 1], low: '#4a2e62', lowK: 0.6 }),
        ...range(7, (i) => {
          const a = (i - 3) * 0.42;
          return part(
            tube(
              [
                [S(a) * 0.3, C(a) * 0.3, -0.12, 0.05],
                [S(a) * 0.46, C(a) * 0.44, -0.2, 0.032],
                [S(a) * 0.54, C(a) * 0.6, -0.36, 0.002],
              ],
              6,
            ),
            i % 2 ? '#e8d4e8' : '#c0a0d0',
            B,
          );
        }),
      ],
    ],
    ['iris', 'body', 0, 0, 0, irisOf(0.33, '#ff3a8a', '#ffb0d0')],
    ['lid', 'body', 0, 0, 0, lid(0.33, true, '#80599c', '#a878b8')],
    ['lid2', 'body', 0, 0, 0, lid(0.33, false, '#6a4a86', '#a878b8')],
    ...range(6, (i): Bone[] => {
      const a = (i / 6) * TAU + 0.5;
      return [
        [
          'n' + i,
          'body',
          S(a) * 0.17,
          -0.27,
          C(a) * 0.17 - 0.04,
          [
            part(
              tube(
                [
                  [0, 0.04, 0, 0.055],
                  [0, -0.13, 0, 0.042],
                  [0, -0.28, 0, 0.032],
                ],
                6,
              ),
              '#6a4a86',
              SK,
            ),
          ],
        ],
        [
          'o' + i,
          'n' + i,
          0,
          -0.27,
          0,
          [
            fade(
              part(
                tube(
                  [
                    [0, 0.01, 0, 0.033],
                    [0.02, -0.14, 0.01, 0.022],
                    [0, -0.32 - (i % 3) * 0.05, 0, 0.004],
                  ],
                  6,
                ),
                '#6a4a86',
                SK,
              ),
              'y',
              -0.1,
              -0.34,
              '#ff5aa0',
              1.3,
            ),
          ],
        ],
      ];
    }),
  ],
  pose: (b, m) => {
    const h = m.hurt ?? 0;
    b.body.position.y += S(m.t * 2 + m.seed) * 0.11 - m.hit * 0.06;
    b.body.position.z -= m.hit * 0.2 - m.wind * 0.05;
    b.body.rotation.x = 0.16 + m.mv * 0.1 - m.hit * 0.35 - h * 0.45;
    b.body.rotation.z = S(m.t * 1.3 + m.seed) * 0.09 + h * 0.3;
    const look = (1 - m.wind) * (1 - m.hit),
      // The gaze jumps from point to point, as eyes do
      sx = Math.floor(m.t * 0.9 + m.seed),
      dart = (k: number) => S(sx * 12.9 + k) * 0.22 * look;
    b.iris.rotation.x = -0.18 + dart(1) * 0.7;
    b.iris.rotation.y = dart(4);
    b.iris.scale.setScalar(1 + S(m.t * 45) * 0.012 * m.wind);
    const bl = S(m.t * 0.9 + m.seed) > 0.98 || h > 0.4 ? 0.95 : 0;
    b.lid.rotation.x = -0.62 + m.wind * 0.42 + bl - m.hit * 0.45;
    b.lid2.rotation.x = 0.12 - m.wind * 0.34 - bl * 0.8 + m.hit * 0.4;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.5,
        w = S(m.t * 3 + i * 1.6 + m.seed),
        o = 0.12 + w * 0.14 + m.wind * 0.55 - m.hit * 0.2;
      b['n' + i].rotation.set(-C(a) * o - m.mv * 0.2, 0, S(a) * o);
      const o2 = S(m.t * 3 + i * 1.6 + m.seed - 1.2) * 0.35 - m.wind * 0.6;
      b['o' + i].rotation.set(-C(a) * o2, 0, S(a) * o2);
    }
  },
};

export const maw: Model = {
  glow: [2.4, 0.25, 0.9],
  rim: [0.42, 0.14, 0.42],
  bones: () => [
    ...list(3, (i): Bone => [
      ['body', 'neck', 'top'][i],
      i ? ['body', 'neck'][i - 1] : null,
      0,
      i ? 0.34 : 0,
      0,
      [
        clay(0.045)
          .limb(
            [
              [0, -0.1, 0, 0.52 - i * 0.07],
              [0, 0.2, 0, 0.43 - i * 0.05],
            ],
            '#6a4470',
            { ...SK, k: 0.1 },
          )
          .each(9, (j, c) => {
            const a = (j / 9) * TAU + i * 0.35;
            c.slab([S(a) * (0.47 - i * 0.055), 0.12, C(a) * (0.47 - i * 0.055)], [0.15, 0.17, 0.05], 0.045, j % 2 ? '#94689a' : '#7e5688', {
              ...SC,
              k: 0.03,
              rot: [0.28, a, 0],
            });
          })
          .bake({ low: '#3a2444', lowK: 0.8 }),
        ...range(4, (j) => {
          const a = (j / 4) * TAU + i * 0.8;
          return part(
            tube(
              [
                [S(a) * 0.42, 0.16, C(a) * 0.42, 0.055],
                [S(a) * (0.62 - i * 0.05), 0.24, C(a) * (0.62 - i * 0.05), 0.035],
                [S(a) * (0.7 - i * 0.06), 0.4, C(a) * (0.7 - i * 0.06), 0.003],
              ],
              6,
            ),
            '#e4d0dc',
            B,
          );
        }),
      ],
    ]),
    [
      'throat',
      'top',
      0,
      0.26,
      0,
      [
        clay(0.04)
          .ball([0, 0, 0], [0.4, 0.17, 0.4], '#a03060', { ...SK, k: 0.03 })
          .dig([0, 0.16, 0], [0.31, 0.24, 0.31], '#ff3a70', { k: 0.05, emis: 0.7 })
          .bake({ ao: 0.6 }),
        ...range(16, (i) => {
          const a = (i / 16) * TAU,
            r = i % 2 ? 0.33 : 0.25;
          return part(
            tube(
              [
                [S(a) * r, 0.05 - (i % 2 ? 0 : 0.07), C(a) * r, 0.03],
                [S(a) * r * 0.75, 0.17 - (i % 2 ? 0 : 0.07), C(a) * r * 0.75, 0.003],
              ],
              5,
              3,
            ),
            '#fff0e0',
            B,
          );
        }),
      ],
    ],
    [
      'tongue',
      'throat',
      0,
      0,
      0,
      [
        fade(
          part(
            tube(
              [
                [0, 0, 0, 0.1],
                [0.03, 0.2, 0.04, 0.075],
                [-0.02, 0.42, 0.02, 0.05],
                [0.02, 0.56, 0.08, 0.012],
              ],
              8,
            ),
            '#e04a78',
            SK,
          ),
          'y',
          0.1,
          0.56,
          '#ff9ab0',
        ),
      ],
    ],
    ...list(5, (i): Bone => [
      'p' + i,
      'top',
      S(i * 1.257) * 0.33,
      0.24,
      C(i * 1.257) * 0.33,
      [
        clay(0.036)
          .limb(
            [
              [0, 0, 0, 0.17],
              [0, 0.3, 0.05, 0.16],
              [0, 0.6, 0.02, 0.07],
              [0, 0.78, -0.06, 0.02],
            ],
            '#94689a',
            { ...SC, k: 0.05 },
          )
          .dig([0, 0.32, -0.16], [0.13, 0.36, 0.13], '#e8487a', { k: 0.03 })
          .bake({ ao: 0.6 })
          .rotateY(i * 1.257),
        ...range(4, (k) =>
          sides((s) =>
            part(
              tube(
                [
                  [s * (0.1 - k * 0.015), 0.12 + k * 0.15, -0.05, 0.03],
                  [s * (0.07 - k * 0.012), 0.15 + k * 0.15, -0.18, 0.003],
                ],
                5,
                3,
              ).rotateY(i * 1.257),
              '#fff0e0',
              B,
            ),
          ),
        ),
        part(
          sph(0.032, 7, 5)
            .translate(0, 0.42, 0.2)
            .rotateY(i * 1.257),
          '#ff5ab0',
          GL(2),
        ),
      ],
    ]),
  ],
  pose: (b, m) => {
    const up = m.an === 'up',
      o = up ? Math.min(1, m.at * 5.5) : 1,
      over = up ? Math.exp(-m.at * 4) * S(m.at * 16) * 0.35 : 0,
      h = m.hurt ?? 0,
      q = S(m.t * 1.8 + m.seed);
    b.body.position.y = -1.7 + 1.7 * o + over + S(m.t * 3) * 0.02;
    b.body.rotation.z = q * 0.07;
    const bend = -m.wind * 0.3 + m.hit * 0.5 - h * 0.2;
    b.neck.rotation.set(C(m.t * 1.5) * 0.08 + bend, 0, S(m.t * 1.8 + m.seed - 0.7) * 0.12);
    b.top.rotation.set(0.12 + C(m.t * 1.5 - 0.6) * 0.1 + bend, 0, S(m.t * 1.8 + m.seed - 1.4) * 0.14);
    b.top.scale.setScalar(1 + S(m.t * 4) * 0.02 + h * 0.06);
    b.throat.scale.setScalar(1 + S(m.t * 5) * 0.04);
    b.tongue.rotation.set(0.2 + S(m.t * 3.1) * 0.3 + m.hit * 0.8, 0, C(m.t * 2.6) * 0.3);
    b.tongue.scale.y = 0.75 + m.wind * 0.2 + m.hit * 0.8;
    const base = 0.42 + S(m.t * 4 + m.seed) * 0.08 + m.wind * 0.6 - m.hit * 0.95 + (up ? Math.exp(-m.at * 3) * 0.8 : 0) + h * 0.25;
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257,
        k = base + S(m.t * 4 + i * 1.3) * 0.06;
      b['p' + i].rotation.set(C(a) * k, 0, -S(a) * k);
    }
  },
};
