import type { Bone } from '../../engine/rig';
import * as THREE from 'three';
import { part } from '../../engine/util';
import {
  B,
  C,
  cyl,
  EM,
  fade,
  gait,
  GL,
  list,
  LR,
  range,
  S,
  sides,
  SK,
  sph,
  TAU,
  teeth,
  tube,
  MB,
  FU,
  plate,
  type Model,
  type Spring,
} from './base';
import { clay } from './sculpt';

const COAL = '#4a4468',
  HORN = '#1c1a2c';
export const imp: Model = {
  glow: [3.0, 1.0, 0.2],
  rim: [0.42, 0.13, 0.05],
  rise: 0.8,
  springs: [
    ['tail', 1, 0.05, 0.6],
    ['tail2', 3, 0.08, 0.8],
    ['earL', 2, -0.05, 0.3],
    ['earR', 2, -0.05, 0.3],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.44,
      0,
      [
        clay(0.024)
          .ball([0, 0.0, 0], [0.14, 0.12, 0.12], COAL, { ...SK, k: 0.05 })
          .ball([0, 0.17, 0.02], [0.19, 0.16, 0.15], '#5a5480', { ...SK, k: 0.08 })
          .both((s, c) => c.ball([s * 0.16, 0.24, -0.01], 0.075, '#6a6294', { ...SK, k: 0.05 }))
          // belly split open over a furnace
          .dig([0, 0.08, 0.15], [0.085, 0.13, 0.07], '#ff7a1a', { k: 0.03, emis: 1.5 })
          .bake({ low: '#2a2644', lowK: 0.6 }),
        ...range(3, (i) =>
          sides((s) =>
            part(
              tube(
                [
                  [s * 0.11, 0.17 - i * 0.065, 0.1, 0.014],
                  [s * 0.05, 0.155 - i * 0.065, 0.15, 0.013],
                  [s * 0.015, 0.14 - i * 0.065, 0.15, 0.004],
                ],
                5,
                5,
              ),
              '#8a7078',
              B,
            ),
          ),
        ),
        ...range(4, (i) =>
          part(
            tube(
              [
                [0, 0.3 - i * 0.09, -0.11 - S(i) * 0.02, 0.03],
                [0, 0.35 - i * 0.09, -0.2 - S(i) * 0.02, 0.003],
              ],
              5,
              3,
            ),
            HORN,
            B,
          ),
        ),
      ],
    ],
    [
      'head',
      'body',
      0,
      0.34,
      0.06,
      [
        clay(0.022)
          .ball([0, 0.08, 0.0], [0.17, 0.145, 0.155], '#6a6294', { ...SK, k: 0.04 })
          .ball([0, 0.0, 0.08], [0.13, 0.075, 0.1], '#6a6294', { ...SK, k: 0.05 })
          .ball([0, 0.13, 0.12], [0.14, 0.03, 0.05], '#3a3658', { ...SK, k: 0.025, rot: [0.2, 0, 0] })
          .ball([0, 0.055, 0.17], [0.025, 0.03, 0.035], '#8a6e78', { ...SK, k: 0.02 })
          .both((s, c) => c.dig([s * 0.075, 0.085, 0.15], [0.055, 0.04, 0.05], '#1c0c10', { k: 0.012, rot: [0, 0, s * 0.35] }))
          .dig([0, -0.02, 0.17], [0.105, 0.036, 0.07], '#ff6a14', { k: 0.012, emis: 1.7 })
          .bake({ ao: 0.65 }),
        ...sides((s) => [
          part(
            sph(0.034, 7, 6)
              .scale(1.2, 0.8, 0.7)
              .rotateZ(s * 0.35)
              .translate(s * 0.072, 0.083, 0.135),
            '#ffe860',
            GL(3),
          ),
          fade(
            part(
              tube(
                [
                  [s * 0.09, 0.18, 0, 0.05],
                  [s * 0.19, 0.28, -0.02, 0.042],
                  [s * 0.21, 0.4, 0.03, 0.028],
                  [s * 0.14, 0.5, 0.09, 0.004],
                ],
                7,
                12,
              ),
              HORN,
              B,
            ),
            'y',
            0.34,
            0.5,
            '#ff8a3a',
            0.8,
          ),
        ]),
        ...teeth(6, 0.085, 0.012, 0.165, 0.034, 0.012),
        ...teeth(5, 0.07, -0.052, 0.16, -0.03, 0.012),
      ],
    ],
    ...LR.map(([k, s]): Bone => [
      'ear' + k,
      'head',
      s * 0.15,
      0.08,
      -0.02,
      [
        clay(0.02)
          .ball([s * 0.13, 0.03, 0], [0.14, 0.055, 0.02], '#6a6294', { ...SK, rot: [0, 0, s * 0.3] })
          .dig([s * 0.12, 0.03, 0.025], [0.1, 0.034, 0.02], '#c8523a', { k: 0.01 })
          .bake(),
      ],
    ]),
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'arm' + k,
        'body',
        s * 0.18,
        0.24,
        0,
        [
          clay(0.02)
            .limb(
              [
                [0, 0, 0, 0.05],
                [s * 0.03, -0.17, -0.02, 0.036],
              ],
              COAL,
              SK,
            )
            .bake(),
        ],
      ],
      [
        'fore' + k,
        'arm' + k,
        s * 0.03,
        -0.17,
        -0.02,
        [
          clay(0.02)
            .limb(
              [
                [0, 0, 0, 0.04],
                [0, -0.08, 0.03, 0.045],
                [0, -0.17, 0.05, 0.034],
              ],
              '#5a5480',
              SK,
            )
            .ball([0, -0.2, 0.06], [0.045, 0.04, 0.045], '#6a6294', { ...SK, k: 0.03 })
            .bake(),
          ...range(4, (i) =>
            part(
              tube(
                [
                  [(i - 1.5) * 0.022, -0.2, 0.07, 0.015],
                  [(i - 1.5) * 0.034, -0.26, 0.1, 0.013],
                  [(i - 1.5) * 0.034, -0.31, 0.09, 0.002],
                ],
                5,
                5,
              ),
              HORN,
              B,
            ),
          ),
        ],
      ],
    ]),
    [
      'ember',
      'foreR',
      0,
      -0.28,
      0.1,
      [
        part(sph(0.07, 9, 7), '#ffb040', GL(2.8)),
        ...range(5, (i) =>
          part(
            tube(
              [
                [S(i * 1.26) * 0.04, 0.02, C(i * 1.26) * 0.04, 0.034],
                [S(i * 1.26 + 0.6) * 0.05, 0.11, C(i * 1.26 + 0.6) * 0.05, 0.02],
                [S(i) * 0.02, 0.19, C(i) * 0.02, 0.002],
              ],
              5,
              5,
            ),
            '#ff7a1a',
            GL(2),
          ),
        ),
      ],
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'leg' + k,
        'body',
        s * 0.09,
        -0.04,
        0,
        [
          clay(0.022)
            .limb(
              [
                [0, 0, 0, 0.075],
                [s * 0.03, -0.16, 0.08, 0.05],
              ],
              COAL,
              SK,
            )
            .bake(),
        ],
      ],
      [
        'shin' + k,
        'leg' + k,
        s * 0.03,
        -0.16,
        0.08,
        [
          clay(0.02)
            .limb(
              [
                [0, 0, 0, 0.05],
                [0, -0.1, -0.12, 0.032],
                [0, -0.21, -0.07, 0.032],
              ],
              '#3a3658',
              { ...SK, k: 0.03 },
            )
            .ball([0, -0.225, -0.03], [0.045, 0.028, 0.07], HORN, { ...B, k: 0.02 })
            .bake(),
          ...sides((q) =>
            part(
              tube(
                [
                  [q * 0.02, -0.215, 0.02, 0.022],
                  [q * 0.035, -0.235, 0.1, 0.003],
                ],
                5,
                3,
              ),
              HORN,
              B,
            ),
          ),
        ],
      ],
    ]),
    [
      'tail',
      'body',
      0,
      0.0,
      -0.1,
      [
        part(
          tube(
            [
              [0, 0, 0, 0.04],
              [0, -0.05, -0.12, 0.03],
              [0, -0.02, -0.24, 0.024],
            ],
            6,
          ),
          COAL,
          SK,
        ),
      ],
    ],
    [
      'tail2',
      'tail',
      0,
      -0.02,
      -0.24,
      [
        part(
          tube(
            [
              [0, 0, 0, 0.024],
              [0, 0.1, -0.08, 0.02],
              [0, 0.22, -0.05, 0.016],
            ],
            6,
          ),
          COAL,
          SK,
        ),
        part(
          plate(
            [
              [-0.03, 0],
              [-0.075, 0.04],
              [0, 0.17],
              [0.075, 0.04],
              [0.03, 0],
            ],
            0.02,
          ).translate(0, 0.2, -0.05),
          '#ff8a3a',
          GL(1.8),
        ),
      ],
    ],
  ],
  pose: (b, m) => {
    gait(b, m, 1.05, 0.12);
    const p = S(m.walk * TAU),
      q = S(m.t * 4 + m.seed),
      h = m.hurt ?? 0,
      hop = Math.abs(S(m.t * 5 + m.seed)) * (1 - m.mv);
    b.body.position.y += -0.03 + hop * 0.03 - m.wind * 0.06 + m.hit * 0.08;
    b.body.rotation.x = 0.22 + 0.16 * m.mv - m.wind * 0.6 + m.hit * 0.6 - h * 0.5 - m.air * 0.5;
    b.body.rotation.y += -m.wind * 0.7 + m.hit * 0.6;
    b.legL.rotation.x += -0.2 - m.air * 0.7;
    b.legR.rotation.x += -0.2 - m.air * 0.4;
    b.head.rotation.x = -0.32 + m.wind * 0.3 - m.hit * 0.3 + h * 0.4;
    b.head.rotation.y = m.wind * 0.6 - m.hit * 0.4;
    b.head.rotation.z = q * 0.12 + S(m.t * 1.3 + m.seed) * 0.12;
    b.earL.rotation.z = q * 0.12 - h * 0.6 - m.wind * 0.3;
    b.earR.rotation.z = -q * 0.12 + h * 0.6 + m.wind * 0.3;
    b.armR.rotation.x = -0.35 - m.wind * 2.5 - m.hit * 1.0 + p * 0.3 * m.mv;
    b.armR.rotation.z = -0.4 - m.wind * 0.3;
    b.foreR.rotation.x = -0.9 - m.wind * 0.5 + m.hit * 0.8;
    b.armL.rotation.x = -0.3 - p * 0.7 * m.mv - m.wind * 1.4 + m.hit * 1.3;
    b.armL.rotation.z = 0.45 + m.wind * 0.4;
    b.foreL.rotation.x = -0.9 + m.wind * 0.6;
    b.ember.scale.setScalar(Math.max(0.02, 0.75 + S(m.t * 13) * 0.08 + m.wind * 0.9 - m.hit * 0.75));
    b.tail.rotation.y = S(m.t * 3.4 + m.seed) * 0.4;
    b.tail2.rotation.y = S(m.t * 3.4 + m.seed - 0.9) * 0.5;
    b.tail2.rotation.z = q * 0.2;
  },
};

const ROCK = '#4a4c66',
  DARK = '#33344c';
export const golem: Model = {
  glow: [2.8, 0.75, 0.12],
  rim: [0.3, 0.1, 0.04],
  rise: 2.2,
  bones: () => {
    const rock = (
      p: [number, number, number],
      h: [number, number, number],
      rot: [number, number, number],
      c: ReturnType<typeof clay>,
      col = ROCK,
      k = 0.025,
    ) => c.slab(p, h, Math.min(...h) * 0.42, col, { ...EM, k, rot });
    return [
      [
        'body',
        null,
        0,
        0.86,
        0,
        [
          rock([0, 0.02, 0], [0.4, 0.2, 0.3], [0, 0.2, 0], clay(0.045), DARK)
            .both((s, c) => rock([s * 0.28, -0.08, 0.05], [0.19, 0.18, 0.24], [0.2, s * 0.4, s * 0.25], c, ROCK))
            .bake({ heat: 1.0, bump: [0.05, 4, 1] }),
        ],
      ],
      [
        'torso',
        'body',
        0,
        0.3,
        0,
        [
          rock([0, 0.18, 0.02], [0.42, 0.26, 0.33], [0.1, 0, 0.05], clay(0.05), DARK)
            .both((s, c) => {
              rock([s * 0.4, 0.5, 0.0], [0.38, 0.3, 0.38], [0.15, s * 0.3, -s * 0.25], c, ROCK);
              rock([s * 0.27, 0.42, 0.33], [0.24, 0.2, 0.15], [-0.15, s * 0.35, s * 0.1], c, '#646888');
            })
            .each(5, (i, c) =>
              rock(
                [(i - 2) * 0.24, 0.72 + S(i * 2.4) * 0.05, -0.2],
                [0.17, 0.22 + (i % 2) * 0.1, 0.18],
                [-0.4, i, (i - 2) * -0.22],
                c,
                i % 2 ? '#5c6080' : ROCK,
              ),
            )
            .dig([0, 0.26, 0.42], [0.15, 0.15, 0.2], '#ff9a2a', { k: 0.03, emis: 2 })
            .bake({ heat: 1.05, bump: [0.05, 3, 5] }),
          part(new THREE.IcosahedronGeometry(0.13, 1).translate(0, 0.26, 0.32), '#ffc050', GL(2.6)),
          // moss and crystal grown on the back
          ...range(5, (i) =>
            part(
              cyl(0.0, 0.07, 0.4 + (i % 2) * 0.16, 5)
                .rotateX(-0.5 - (i % 2) * 0.2)
                .rotateZ((i - 2) * -0.28)
                .translate((i - 2) * 0.2, 0.98 - Math.abs(i - 2) * 0.05, -0.3),
              '#ff8a3a',
              { emis: 0.9, flat: true },
            ),
          ),
        ],
      ],
      [
        'head',
        'torso',
        0,
        0.66,
        0.36,
        [
          rock([0, 0.08, 0], [0.19, 0.17, 0.18], [0, 0, 0], clay(0.032), '#5c6080')
            .slab([0, 0.17, 0.12], [0.2, 0.055, 0.1], 0.02, '#747a9c', { ...EM, k: 0.015, rot: [0.2, 0, 0] })
            .both((s, c) => c.dig([s * 0.095, 0.085, 0.18], [0.075, 0.04, 0.07], '#1a0c08', { k: 0.01, rot: [0, 0, s * 0.25] }))
            .bake({ ao: 0.8 }),
          ...sides((s) =>
            part(
              sph(0.036, 7, 5)
                .scale(1.4, 0.75, 0.7)
                .rotateZ(s * 0.25)
                .translate(s * 0.095, 0.083, 0.165),
              '#ffd85a',
              GL(3),
            ),
          ),
        ],
      ],
      [
        'jaw',
        'head',
        0,
        -0.04,
        0.02,
        [
          rock([0, -0.045, 0.06], [0.2, 0.075, 0.17], [0, 0, 0], clay(0.03), '#5c6080').bake({ ao: 0.5 }),
          ...teeth(4, 0.13, 0.03, 0.22, -0.07, 0.034, '#9aa0c0'),
        ],
      ],
      ...LR.flatMap(([k, s]): Bone[] => [
        [
          'arm' + k,
          'torso',
          s * 0.78,
          0.52,
          0,
          [
            rock([s * 0.06, 0.06, 0], s > 0 ? [0.32, 0.29, 0.31] : [0.26, 0.23, 0.26], [0.3, s * 0.5, s * 0.3], clay(0.045), '#5c6080')
              .slab([s * 0.1, -0.3, 0], [0.16, 0.26, 0.17], 0.06, DARK, { ...EM, k: 0.03 })
              .bake({ heat: 1.0, bump: [0.05, 4, s + 3] }),
            ...(s > 0
              ? range(3, (i) =>
                  part(
                    cyl(0, 0.075, 0.34 - i * 0.05, 5)
                      .rotateZ(-0.5 - i * 0.35)
                      .translate(0.16 + i * 0.12, 0.38 - i * 0.12, (i - 1) * 0.12),
                    '#3a3c54',
                    { ...EM, flat: true },
                  ),
                )
              : []),
          ],
        ],
        [
          'fore' + k,
          'arm' + k,
          s * 0.12,
          -0.56,
          0,
          [
            rock([0, -0.18, 0.02], [0.22, 0.28, 0.23], [0, s * 0.3, s * 0.08], clay(0.045), ROCK)
              .slab([0, -0.5, 0.05], [0.27, 0.17, 0.25], 0.07, '#5c6080', { ...EM, k: 0.02 })
              .each(3, (i, c) => c.slab([(i - 1) * 0.165, -0.58, 0.25], [0.075, 0.12, 0.09], 0.035, '#747a9c', { ...EM, k: 0.015 }))
              .slab([-s * 0.24, -0.5, 0.14], [0.08, 0.13, 0.09], 0.035, '#747a9c', { ...EM, k: 0.015 })
              .bake({ heat: 1.1, bump: [0.04, 4, s + 7] }),
          ],
        ],
        [
          'leg' + k,
          'body',
          s * 0.31,
          -0.14,
          0,
          [rock([0, -0.14, 0], [0.2, 0.22, 0.21], [0.1, s * 0.3, 0], clay(0.045), DARK).bake({ heat: 1.0, bump: [0.05, 4, s + 9] })],
        ],
        [
          'shin' + k,
          'leg' + k,
          0,
          -0.32,
          0,
          [
            rock([0, -0.12, 0.0], [0.21, 0.19, 0.22], [0, -s * 0.2, 0], clay(0.045), ROCK)
              .slab([0, -0.3, 0.07], [0.25, 0.1, 0.31], 0.05, '#5c6080', { ...EM, k: 0.02 })
              .bake({ heat: 1.0, bump: [0.05, 4, s + 11] }),
          ],
        ],
      ]),
    ];
  },
  pose: (b, m) => {
    gait(b, m, 0.55, 0.1, 0.7);
    const p = S(m.walk * TAU),
      q = S(m.t * 1.6 + m.seed),
      h = m.hurt ?? 0;
    b.body.position.y -= m.wind * 0.06 + m.hit * 0.14;
    b.torso.rotation.x = 0.14 + q * 0.025 - m.wind * 0.42 + m.hit * 0.75 - h * 0.12;
    b.torso.rotation.y = -p * 0.22 * m.mv;
    b.torso.rotation.z = -p * 0.06 * m.mv;
    b.torso.scale.setScalar(1 + q * 0.012 + m.wind * 0.03);
    b.head.rotation.x = -0.1 + m.wind * 0.15 - m.hit * 0.45 + h * 0.15;
    b.head.rotation.y = S(m.t * 0.7 + m.seed) * 0.2 * (1 - m.wind) + p * 0.18 * m.mv;
    b.jaw.rotation.x = 0.05 + m.wind * 0.5 + m.hit * 0.3;
    for (const [k, s] of LR) {
      b['arm' + k].rotation.x = -0.18 + s * p * 0.45 * m.mv - m.wind * 2.45 - m.hit * 0.85;
      b['arm' + k].rotation.z = s * (0.16 - m.wind * 0.4 - m.hit * 0.25 + q * 0.02);
      b['fore' + k].rotation.x = -0.3 - m.wind * 0.55 + m.hit * 0.15;
      b['fore' + k].rotation.z = -s * (0.05 + m.wind * 0.35);
      b['leg' + k].rotation.x += (s > 0 ? -1 : 1) * m.hit * 0.2;
    }
  },
};

const wing = (pts: [number, number][], s: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x * s, y))), {
    depth: 0.012,
    bevelEnabled: false,
  }).rotateX(1.571);
export const bat: Model = {
  glow: [2.6, 0.9, 0.2],
  rim: [0.45, 0.16, 0.06],
  springs: [['feet', 2, 0.09], ['tail', 3, 0.1, 0.5], ...list(2, (i): Spring => ['ear' + 'LR'[i], 1, -0.04])],
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        clay(0.022)
          .ball([0, -0.02, -0.02], [0.17, 0.18, 0.17], '#5c5478', { ...FU, k: 0.05 })
          .ball([0, 0.1, 0.08], [0.15, 0.135, 0.14], '#6e6690', { ...FU, k: 0.05 })
          .ball([0, 0.045, 0.2], [0.075, 0.055, 0.06], '#c49a94', { ...SK, k: 0.03 })
          .ball([0, 0.085, 0.24], [0.03, 0.032, 0.02], '#5a3038', { ...SK, k: 0.01 })
          .both((s, c) => c.dig([s * 0.072, 0.12, 0.2], [0.042, 0.036, 0.04], '#1c0c10', { k: 0.01, rot: [0, 0, s * 0.35] }))
          .dig([0, -0.0, 0.23], [0.05, 0.026, 0.05], '#4a0f14', { k: 0.01 })
          .dye([0, -0.1, 0.14], [0.09, 0.1, 0.09], '#ff8a3a', { k: 0.05, emis: 1.2 })
          .bake({ low: '#38324e', lowK: 0.5 }),
        ...sides((s) => [
          part(sph(0.03, 7, 6).translate(s * 0.07, 0.118, 0.195), '#ffe060', GL(3)),
          part(
            tube(
              [
                [s * 0.026, 0.0, 0.25, 0.012],
                [s * 0.028, -0.06, 0.245, 0.002],
              ],
              5,
              3,
            ),
            '#fff4dc',
            B,
          ),
        ]),
      ],
    ],
    ...LR.map(([k, s]): Bone => [
      'ear' + k,
      'body',
      s * 0.08,
      0.2,
      0.05,
      [
        clay(0.02)
          .limb(
            [
              [0, 0, 0, 0.055],
              [s * 0.05, 0.11, 0, 0.05],
              [s * 0.1, 0.25, -0.02, 0.008],
            ],
            '#5c5478',
            FU,
          )
          .dig([s * 0.05, 0.11, 0.055], [0.036, 0.09, 0.035], '#d8785a', { k: 0.01, rot: [0, 0, -s * 0.35] })
          .bake(),
      ],
    ]),
    [
      'feet',
      'body',
      0,
      -0.17,
      -0.02,
      sides((s) =>
        part(
          tube(
            [
              [s * 0.06, 0.02, 0, 0.026],
              [s * 0.065, -0.07, 0.03, 0.016],
              [s * 0.065, -0.11, 0.0, 0.003],
            ],
            5,
          ),
          '#3a2a32',
          B,
        ),
      ),
    ],
    [
      'tail',
      'body',
      0,
      -0.1,
      -0.16,
      [
        part(
          tube(
            [
              [0, 0, 0, 0.03],
              [0, -0.07, -0.12, 0.016],
              [0, -0.05, -0.25, 0.01],
            ],
            5,
          ),
          '#5c5478',
          SK,
        ),
        part(sph(0.036, 7, 5).translate(0, -0.05, -0.27), '#ff8a3a', GL(2)),
      ],
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'w' + k,
        'body',
        s * 0.12,
        0.05,
        -0.02,
        [
          fade(
            part(
              wing(
                [
                  [0, 0.1],
                  [0.2, 0.19],
                  [0.4, 0.24],
                  [0.42, -0.2],
                  [0.34, -0.15],
                  [0.26, -0.24],
                  [0.16, -0.16],
                  [0.06, -0.22],
                  [0, -0.14],
                ],
                s,
              ),
              '#b05040',
              MB,
            ),
            'z',
            0.1,
            -0.24,
            '#e88a4a',
          ),
          part(
            tube(
              [
                [0, 0, 0.09, 0.034],
                [s * 0.2, 0.02, 0.19, 0.026],
                [s * 0.42, 0, 0.24, 0.024],
              ],
              6,
            ),
            '#3e3858',
            SK,
          ),
          part(
            tube(
              [
                [s * 0.4, 0.004, 0.23, 0.014],
                [s * 0.34, 0.0, 0.0, 0.01],
                [s * 0.26, 0, -0.23, 0.003],
              ],
              4,
            ),
            '#2a2640',
            SK,
          ),
          part(
            tube(
              [
                [s * 0.42, 0, 0.24, 0.018],
                [s * 0.45, 0.03, 0.31, 0.003],
              ],
              5,
              3,
            ),
            HORN,
            B,
          ),
        ],
      ],
      [
        't' + k,
        'w' + k,
        s * 0.42,
        0,
        0,
        [
          fade(
            part(
              wing(
                [
                  [0, 0.24],
                  [0.24, 0.2],
                  [0.5, 0.02],
                  [0.38, -0.04],
                  [0.33, -0.16],
                  [0.22, -0.1],
                  [0.12, -0.27],
                  [0, -0.2],
                ],
                s,
              ),
              '#c05c44',
              MB,
            ),
            'z',
            0.1,
            -0.24,
            '#f09a50',
          ),
          part(
            tube(
              [
                [0, 0, 0.24, 0.024],
                [s * 0.24, 0.01, 0.2, 0.015],
                [s * 0.5, 0, 0.02, 0.004],
              ],
              5,
            ),
            '#3e3858',
            SK,
          ),
          part(
            tube(
              [
                [0, 0.004, 0.23, 0.014],
                [s * 0.19, 0, 0.03, 0.009],
                [s * 0.33, 0, -0.16, 0.003],
              ],
              4,
            ),
            '#2a2640',
            SK,
          ),
          part(
            tube(
              [
                [0, 0.004, 0.23, 0.014],
                [s * 0.06, 0, 0.0, 0.009],
                [s * 0.12, 0, -0.26, 0.003],
              ],
              4,
            ),
            '#2a2640',
            SK,
          ),
        ],
      ],
    ]),
  ],
  pose: (b, m) => {
    const f = m.t * (m.wind > 0.05 ? 11 : 14) + m.seed,
      h = m.hurt ?? 0,
      flap = S(f),
      // Fold back into a stoop, then snap open
      dive = m.hit;
    b.body.position.y = 1.35 + S(m.t * 3 + m.seed) * 0.12 - flap * 0.055 + m.wind * 0.55 - m.hit * 0.8;
    b.body.rotation.x = 0.1 + 0.3 * m.mv - m.wind * 0.75 + dive * 0.55 - h * 0.5;
    b.body.rotation.z = S(m.t * 2.1 + m.seed) * 0.12 + h * 0.5;
    for (const [k, s] of LR) {
      b['w' + k].rotation.z = s * (flap * 0.75 * (1 - dive) + 0.1 + m.wind * 0.35 + dive * 0.35);
      b['w' + k].rotation.y = s * (dive * 0.75 - C(f) * 0.12);
      b['t' + k].rotation.z = s * (S(f - 0.95) * 0.85 * (1 - dive) - dive * 0.3);
      b['t' + k].rotation.y = s * dive * 0.7;
      b['ear' + k].rotation.x = m.wind * 0.3 - dive * 0.8;
      b['ear' + k].rotation.z = -s * (h * 0.4 + Math.max(0, S(m.t * 1.9 + m.seed + s)) * 0.12);
    }
  },
};
