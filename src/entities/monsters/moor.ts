import { part } from '../../engine/util';
import type { Bone } from '../../engine/rig';
import { B, C, CP, cyl, fade, gait, GL, LR, range, RT, S, sides, SK, sph, TAU, teeth, tor, tube, lathe, type Model } from './base';
import { clay } from './sculpt';

const gills = (r0: number, r1: number, y: number, n: number, col: string, e: number) =>
  range(n, (i) =>
    part(
      cyl(0.006, 0.006, 1, 3)
        .scale(1, r1 - r0, 7)
        .rotateZ(1.571)
        .translate((r0 + r1) / 2, y, 0)
        .rotateY((i / n) * TAU),
      col,
      GL(e),
    ),
  );
/** Little toadstool, used to decorate bigger things. */
export const shroom = (x: number, y: number, z: number, s: number, col: string, tilt = 0, e = 0.7) => [
  part(
    tube(
      [
        [x, y, z, s * 0.3],
        [x + tilt * s * 0.3, y + s * 0.5, z, s * 0.2],
        [x + tilt * s * 0.7, y + s, z, s * 0.17],
      ],
      6,
      4,
    ),
    '#d8ccb0',
    SK,
  ),
  part(
    sph(s * 0.62, 11, 5, 0, 1.6)
      .scale(1, 0.8, 1)
      .rotateZ(-tilt * 0.5)
      .translate(x + tilt * s * 0.75, y + s * 0.88, z),
    col,
    CP,
  ),
  part(
    cyl(s * 0.58, s * 0.2, s * 0.12, 11)
      .rotateZ(-tilt * 0.5)
      .translate(x + tilt * s * 0.75, y + s * 0.84, z),
    '#ffd8f4',
    GL(e),
  ),
];

export const sporeling: Model = {
  glow: [0.5, 1.5, 1.2],
  rim: [0.16, 0.1, 0.2],
  dot: 0.5,
  rise: 0.5,
  springs: [
    ['cap', 1, -0.05],
    ['armL', 1, 0.05],
    ['armR', 1, 0.05],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.26,
      0,
      [
        clay(0.026)
          .ball([0, 0.1, 0], [0.24, 0.23, 0.22], '#e6d4ae', SK)
          .ball([0, 0.3, 0.01], [0.19, 0.17, 0.18], '#f0e2c4', SK)
          .ball([0, 0.06, 0.12], [0.17, 0.15, 0.13], '#f6ecd2', SK)
          // brow and cheeks frame the eyes
          .ball([0, 0.29, 0.17], [0.15, 0.03, 0.05], '#c8ae86', { ...SK, k: 0.03 })
          .both((s, c) =>
            c
              .dig([s * 0.09, 0.2, 0.22], [0.066, 0.066, 0.06], '#2a1228', { k: 0.02 })
              .ball([s * 0.16, 0.12, 0.13], 0.055, '#e8a89a', { ...SK, k: 0.04 }),
          )
          .dig([0, 0.07, 0.25], [0.085, 0.04, 0.05], '#3a0f2a', { k: 0.015 })
          .bake({ low: '#a8845e', lowK: 0.5 }),
        ...sides((s) => part(sph(0.036, 7, 6).translate(s * 0.088, 0.195, 0.2), '#b8ffe0', GL(2.4))),
        ...teeth(4, 0.055, 0.105, 0.235, 0.034, 0.012),
        // the frill that tore when the cap opened
        fade(
          part(
            lathe(
              [
                [0.17, 0.42],
                [0.22, 0.42],
                [0.27, 0.39],
                [0.28, 0.35],
              ],
              14,
            ),
            '#fff4dc',
            SK,
          ),
          'y',
          0.42,
          0.35,
          '#c08ac0',
        ),
      ],
    ],
    [
      'cap',
      'body',
      0,
      0.42,
      -0.05,
      [
        clay(0.034)
          .ball([0, 0.08, 0], [0.38, 0.27, 0.36], '#b8327e', { ...CP, k: 0.06 })
          .ball([0.04, 0.27, -0.03], [0.2, 0.13, 0.2], '#d8468e', { ...CP, k: 0.12 })
          .dig([0, -0.17, 0], [0.37, 0.22, 0.36], '#8a3a86', { k: 0.03 })
          .bake({ bump: [0.03, 5, 2], low: '#6a1a5e', lowK: 0.55, ao: 0.4 }),
        ...gills(0.12, 0.33, 0.02, 14, '#ff9ae0', 0.55),
        ...shroom(-0.24, 0.24, -0.16, 0.13, '#e86ab0', -0.7),
      ],
    ],
    ...LR.map(([k, s]): Bone => [
      'arm' + k,
      'body',
      s * 0.2,
      0.2,
      0.02,
      [
        clay(0.024)
          .limb(
            [
              [0, 0, 0, 0.05],
              [s * 0.03, -0.12, 0.02, 0.04],
              [s * 0.02, -0.2, 0.05, 0.05],
            ],
            '#e6d4ae',
            SK,
          )
          .ball([s * 0.02, -0.24, 0.06], [0.075, 0.07, 0.075], '#b8327e', { ...SK, k: 0.03 })
          .each(3, (i, c) => c.ball([s * 0.02 + (i - 1) * 0.05, -0.3, 0.09], 0.026, '#e6d4ae', { ...SK, k: 0.03 }))
          .bake(),
      ],
    ]),
    ...LR.map(([k, s]): Bone => [
      'leg' + k,
      'body',
      s * 0.11,
      0,
      0,
      [
        clay(0.026)
          .limb(
            [
              [0, 0, 0, 0.075],
              [0, -0.16, 0, 0.055],
            ],
            '#c8ae86',
            SK,
          )
          .ball([0, -0.215, 0.04], [0.085, 0.05, 0.12], '#7a4a5a', { ...SK, k: 0.04 })
          .each(3, (i, c) => c.ball([(i - 1) * 0.055, -0.23, 0.14], 0.032, '#94607a', { ...SK, k: 0.02 }))
          .bake(),
      ],
    ]),
  ],
  pose: (b, m) => {
    gait(b, m, 1.0, 0.12);
    const q = S(m.t * 4 + m.seed),
      h = m.hurt ?? 0,
      run = m.walk * TAU;
    b.body.rotation.x = 0.16 * m.mv - m.wind * 0.55 + m.hit * 0.95 - h * 0.4;
    b.body.position.y -= m.wind * 0.09;
    b.body.position.z += m.hit * 0.12 - m.wind * 0.08;
    b.body.scale.set(1 + m.wind * 0.12 - m.hit * 0.06, 1 - m.wind * 0.14 + m.hit * 0.1 + q * 0.015, 1 + m.wind * 0.12 - m.hit * 0.06);
    b.cap.rotation.x = -0.34 + q * 0.05 - m.wind * 0.2 + m.hit * 0.4 + h * 0.3 + C(run * 2) * 0.06 * m.mv;
    b.cap.rotation.z = S(run) * 0.1 * m.mv;
    b.cap.scale.set(1 + m.wind * 0.12 + h * 0.1, 1 - m.wind * 0.16 + q * 0.03 - h * 0.2, 1 + m.wind * 0.12 + h * 0.1);
    for (const [k, s] of LR) {
      b['arm' + k].rotation.x = s * S(run) * 0.9 * m.mv - m.wind * 1.2 - m.hit * 1.6;
      b['arm' + k].rotation.z = s * (0.55 + m.wind * 1.1 + Math.abs(q) * 0.1);
    }
  },
};

export const frog: Model = {
  glow: [0.9, 1.6, 0.3],
  rim: [0.06, 0.12, 0.08],
  dot: 0.2,
  rise: 0.45,
  bones: () => [
    [
      'body',
      null,
      0,
      0.3,
      0,
      [
        clay(0.032)
          .ball([0, 0.02, -0.08], [0.38, 0.27, 0.4], '#5e9a3e', { ...SK, k: 0.08 })
          .ball([0, 0.1, -0.2], [0.26, 0.24, 0.24], '#4a8038', { ...SK, k: 0.1 })
          .ball([0, -0.07, 0.08], [0.33, 0.21, 0.34], '#e2d68a', { ...SK, k: 0.05 })
          .both((s, c) => c.ball([s * 0.26, 0.05, 0.16], [0.15, 0.15, 0.17], '#5e9a3e', { ...SK, k: 0.08 }))
          .each(11, (i, c) =>
            c.ball(
              [S(i * 2.3) * 0.26, 0.22 + C(i * 1.7) * 0.05, -0.02 - (i % 5) * 0.09],
              0.04 + (i % 3) * 0.012,
              i % 2 ? '#86bc48' : '#3a6a34',
              {
                ...SK,
                k: 0.025,
              },
            ),
          )
          .bake({ low: '#a89a5a', lowK: 0.35 }),
        ...shroom(0.12, 0.3, -0.2, 0.17, '#e88a3a', 0.4, 1),
        ...shroom(-0.09, 0.32, -0.28, 0.12, '#e8a04a', -0.5, 1),
        ...shroom(-0.2, 0.24, -0.1, 0.09, '#e8a04a', -0.9, 1),
        ...range(5, (i) =>
          part(sph(0.03 + (i % 2) * 0.012, 7, 5).translate(S(i * 2.1) * 0.23, 0.26 - (i % 2) * 0.03, 0.02 - i * 0.05), '#dcff6a', GL(1.3)),
        ),
      ],
    ],
    [
      'jaw',
      'body',
      0,
      0,
      0.14,
      [
        clay(0.032)
          .ball([0, -0.03, 0.06], [0.33, 0.13, 0.29], '#f0e6a0', { ...SK, k: 0.05 })
          .ball([0, -0.1, 0.06], [0.24, 0.13, 0.22], '#f6d8a0', { ...SK, k: 0.06, emis: 0.12 })
          .dig([0, 0.09, 0.06], [0.28, 0.1, 0.24], '#b83a52', { k: 0.02 })
          .bake({ ao: 0.4 }),
        part(sph(0.15, 9, 5).scale(1, 0.3, 1.2).translate(0, 0.02, 0.08), '#ff7a92', SK),
      ],
    ],
    [
      'head',
      'body',
      0,
      0.08,
      0.14,
      [
        clay(0.03)
          .ball([0, 0.05, 0.06], [0.35, 0.16, 0.3], '#66a640', { ...SK, k: 0.06 })
          .ball([0, 0.07, 0.24], [0.2, 0.09, 0.14], '#86bc48', { ...SK, k: 0.08 })
          .both((s, c) =>
            c
              .ball([s * 0.19, 0.18, 0.09], [0.12, 0.13, 0.13], '#5e9a3e', { ...SK, k: 0.05 })
              .dig([s * 0.235, 0.2, 0.16], 0.085, '#1a1408', { k: 0.015 })
              .dig([s * 0.06, 0.1, 0.38], 0.018, '#2a3a18', { k: 0.01 }),
          )
          .dig([0, -0.09, 0.08], [0.33, 0.1, 0.32], '#8a2a42', { k: 0.02 })
          .bake({ ao: 0.6 }),
        ...sides((s) => [
          part(sph(0.082, 11, 8).translate(s * 0.23, 0.2, 0.145), '#ffcf3a', { emis: 0.65 }),
          part(
            sph(0.04, 8, 6)
              .scale(1.5, 0.55, 0.6)
              .translate(s * 0.245, 0.2, 0.215),
            '#0a0804',
          ),
          part(sph(0.013, 5, 4).translate(s * 0.225, 0.235, 0.225), '#ffffff', GL(1.4)),
        ]),
      ],
    ],
    ...LR.flatMap(([k, s]): Bone[] => [
      [
        'leg' + k,
        'body',
        s * 0.3,
        0,
        -0.18,
        [
          clay(0.032)
            .limb(
              [
                [0, 0.02, -0.02, 0.14],
                [s * 0.09, 0.06, 0.2, 0.09],
              ],
              '#5e9a3e',
              SK,
            )
            .dye([s * 0.12, 0.1, 0.06], [0.05, 0.2, 0.07], '#3a6a34')
            .bake(),
        ],
      ],
      [
        'shin' + k,
        'leg' + k,
        s * 0.09,
        0.05,
        0.2,
        [
          clay(0.028)
            .limb(
              [
                [0, 0, 0, 0.075],
                [s * 0.02, -0.2, -0.18, 0.05],
                [s * 0.05, -0.3, -0.06, 0.045],
              ],
              '#548c3a',
              SK,
            )
            .each(3, (i, c) =>
              c.limb(
                [
                  [s * 0.05, -0.3, -0.06, 0.035],
                  [s * (0.05 + (i - 1) * 0.11), -0.32, 0.14, 0.02],
                  [s * (0.05 + (i - 1) * 0.12), -0.32, 0.16, 0.034],
                ],
                '#a8c850',
                { ...SK, k: 0.04 },
              ),
            )
            .bake(),
        ],
      ],
      [
        'arm' + k,
        'body',
        s * 0.26,
        -0.04,
        0.22,
        [
          clay(0.028)
            .limb(
              [
                [0, 0, 0, 0.075],
                [s * 0.09, -0.11, 0.0, 0.055],
                [s * 0.06, -0.22, 0.06, 0.04],
              ],
              '#66a640',
              SK,
            )
            .each(3, (i, c) =>
              c.limb(
                [
                  [s * 0.06, -0.24, 0.07, 0.03],
                  [s * (0.06 + (i - 1) * 0.09), -0.255, 0.18, 0.028],
                ],
                '#a8c850',
                { ...SK, k: 0.03 },
              ),
            )
            .bake(),
        ],
      ],
    ]),
  ],
  pose: (b, m) => {
    const a = m.air,
      br = S(m.t * 3 + m.seed),
      h = m.hurt ?? 0,
      croak = Math.max(0, S(m.t * 1.3 + m.seed * 2) - 0.6) * 2.5;
    b.body.rotation.x = -a * 0.45 - m.wind * 0.35 + m.hit * 0.3 + h * 0.2;
    b.body.position.y += br * 0.015 - m.wind * 0.08 - h * 0.05;
    b.body.scale.set(1 + m.wind * 0.1 - a * 0.1, 1 - m.wind * 0.08, 1 - m.wind * 0.1 + a * 0.16);
    b.jaw.rotation.x = m.wind * 0.12 + m.hit * 0.95 + h * 0.25;
    b.head.rotation.x = -m.hit * 0.5 - h * 0.25 + br * 0.02;
    const sac = 1 + croak * 0.22 + m.wind * 0.4;
    b.jaw.scale.set(sac, sac, 1 + (sac - 1) * 0.5);
    for (const [k, s] of LR) {
      b['leg' + k].rotation.x = a * 1.7 - m.wind * 0.15;
      b['shin' + k].rotation.x = -a * 1.1;
      b['arm' + k].rotation.x = a * 1.1 - m.wind * 0.2;
      b['arm' + k].rotation.z = s * (0.05 + m.wind * 0.3);
    }
  },
};

export const caster: Model = {
  glow: [1.3, 0.7, 2.0],
  rim: [0.16, 0.1, 0.26],
  dot: 0.75,
  rise: 1.1,
  springs: [
    ['cap', 1, -0.05, 0.1],
    ['veil', 2, 0.06, 0.2],
    ['beard', 2, 0.1, 0.2],
    ['lamp', 3, 0.25, 0.3],
  ],
  bones: () => [
    [
      'body',
      null,
      0,
      0.1,
      0,
      [
        clay(0.036)
          .limb(
            [
              [0, 0, -0.02, 0.3],
              [0, 0.35, -0.04, 0.24],
              [0, 0.75, 0.02, 0.2],
              [0, 0.92, 0.04, 0.19],
            ],
            '#cbb996',
            { ...RT, k: 0.1 },
          )
          .each(7, (i, c) => {
            const a = (i / 7) * TAU + 0.3;
            c.limb(
              [
                [S(a) * 0.2, 0.08, C(a) * 0.2, 0.1],
                [S(a) * 0.36, -0.02, C(a) * 0.36, 0.06],
                [S(a + 0.25) * 0.54, -0.09, C(a + 0.25) * 0.54, 0.02],
              ],
              '#8a6e52',
              { ...RT, k: 0.07 },
            );
          })
          .ball([0, 0.64, 0.19], [0.06, 0.09, 0.08], '#dccaa4', { ...SK, k: 0.05 })
          .ball([0, 0.75, 0.17], [0.17, 0.035, 0.08], '#a08a68', { ...SK, k: 0.03 })
          .both((s, c) => c.dig([s * 0.1, 0.67, 0.21], [0.07, 0.06, 0.07], '#1a0c22', { k: 0.02 }))
          .bake({ bump: [0.03, 4, 1], low: '#5a4438', lowK: 0.6 }),
        ...sides((s) => part(sph(0.038, 7, 6).translate(s * 0.098, 0.665, 0.2), '#ffc8ff', GL(3))),
        ...shroom(0.2, 0.32, 0.14, 0.12, '#7a5ad0', 0.8),
        ...shroom(-0.24, 0.18, 0.08, 0.1, '#7a5ad0', -0.8),
      ],
    ],
    [
      'beard',
      'body',
      0,
      0.57,
      0.21,
      range(7, (i) => {
        const u = (i - 3) / 3;
        return part(
          tube([
            [u * 0.12, 0.02, -u * u * 0.05, 0.026],
            [u * 0.13, -0.14, 0.04 - u * u * 0.05, 0.02],
            [u * 0.1 + S(i * 2) * 0.02, -0.3 + Math.abs(u) * 0.12, 0.03, 0.006],
          ]),
          '#efe4cc',
          RT,
        );
      }),
    ],
    [
      'cap',
      'body',
      0,
      1.06,
      -0.12,
      [
        clay(0.045)
          .ball([0, 0.06, 0], [0.54, 0.3, 0.52], '#5a3fb4', { ...CP, k: 0.08 })
          .ball([0.02, 0.32, -0.04], [0.32, 0.22, 0.32], '#7450d0', { ...CP, k: 0.18 })
          .ball([0.06, 0.55, -0.12], [0.13, 0.16, 0.13], '#8a66e4', { ...CP, k: 0.12 })
          .dig([0, -0.2, 0], [0.52, 0.24, 0.5], '#3a2474', { k: 0.03 })
          .bake({ bump: [0.04, 3, 4], low: '#2c1a66', lowK: 0.6, ao: 0.4 }),
        ...gills(0.2, 0.48, -0.0, 18, '#c89aff', 0.6),
      ],
    ],
    [
      'veil',
      'cap',
      0,
      0,
      0,
      range(16, (i) => {
        const a = (i / 16) * TAU;
        return [
          part(
            tube(
              [
                [S(a) * 0.49, 0.0, C(a) * 0.47, 0.014],
                [S(a) * 0.5, -0.12 - (i % 3) * 0.05, C(a) * 0.48, 0.01],
              ],
              4,
              2,
            ),
            '#a88ae8',
            GL(0.3),
          ),
          part(sph(0.028, 6, 5).translate(S(a) * 0.5, -0.14 - (i % 3) * 0.05, C(a) * 0.48), '#ffb0ff', GL(2)),
        ];
      }),
    ],
    [
      'armL',
      'body',
      0.22,
      0.62,
      0.04,
      [
        part(
          tube([
            [0, 0, 0, 0.07],
            [0.09, -0.16, 0.05, 0.05],
            [0.07, -0.32, 0.16, 0.04],
          ]),
          '#a08a68',
          RT,
        ),
        ...range(4, (i) =>
          part(
            tube([
              [0.07, -0.31, 0.16, 0.024],
              [0.02 + i * 0.045, -0.4, 0.2 + (i % 2) * 0.03, 0.018],
              [0.0 + i * 0.055, -0.5, 0.17, 0.005],
            ]),
            '#8a6e52',
            RT,
          ),
        ),
      ],
    ],
    [
      'armR',
      'body',
      -0.22,
      0.62,
      0.04,
      [
        part(
          tube([
            [0, 0, 0, 0.07],
            [-0.1, -0.14, 0.05, 0.05],
            [-0.12, -0.24, 0.2, 0.045],
          ]),
          '#a08a68',
          RT,
        ),
        // crooked staff
        part(
          tube(
            [
              [-0.12, -0.66, 0.22, 0.02],
              [-0.15, -0.3, 0.22, 0.03],
              [-0.1, 0.1, 0.2, 0.026],
              [-0.16, 0.42, 0.22, 0.032],
              [-0.1, 0.62, 0.26, 0.026],
              [0.02, 0.62, 0.34, 0.018],
              [0.02, 0.52, 0.37, 0.008],
            ],
            7,
            22,
          ),
          '#6a4c38',
          RT,
        ),
        ...range(3, (i) => part(sph(0.036, 7, 5).translate(-0.12 + (i - 1) * 0.03, -0.24 + i * 0.045, 0.235), '#8a6e52', RT)),
      ],
    ],
    [
      'lamp',
      'armR',
      0.02,
      0.52,
      0.37,
      [
        part(sph(0.085, 11, 8).scale(1, 1.15, 1).translate(0, -0.1, 0), '#ff9aff', GL(2.2)),
        part(sph(0.1, 9, 5, 0, 1.3).translate(0, -0.07, 0), '#7450d0', SK),
        part(tor(0.088, 0.01, 12).rotateX(1.571).translate(0, -0.12, 0), '#4a3426', B),
      ],
    ],
  ],
  pose: (b, m) => {
    const q = S(m.t * 2 + m.seed),
      p = S(m.walk * TAU),
      h = m.hurt ?? 0;
    b.body.rotation.z = q * 0.04 + p * 0.12 * m.mv;
    b.body.rotation.x = 0.06 + 0.12 * m.mv - m.wind * 0.18 + m.hit * 0.3 - h * 0.25;
    b.body.position.y += Math.abs(p) * 0.05 * m.mv;
    b.body.scale.set(1 + m.wind * 0.06, 1 - m.wind * 0.08 + m.hit * 0.08 + q * 0.012, 1 + m.wind * 0.06);
    b.cap.scale.set(1 + m.wind * 0.18 - m.hit * 0.14, 1 - m.wind * 0.28 + m.hit * 0.45, 1 + m.wind * 0.18 - m.hit * 0.14);
    b.cap.rotation.z = -q * 0.05 - p * 0.08 * m.mv;
    b.cap.rotation.x = -0.36 - m.hit * 0.15 + h * 0.25;
    b.beard.rotation.x = -q * 0.06;
    b.armR.rotation.x = -0.1 - q * 0.05 - m.wind * 1.0 + m.hit * 0.5;
    b.armR.position.y += m.wind * 0.16;
    b.armL.rotation.x = -0.25 + q * 0.12 - m.wind * 1.9 - m.hit * 0.8;
    b.armL.rotation.z = 0.25 + m.wind * 0.6;
    b.lamp.scale.setScalar(1 + m.wind * 0.5 + S(m.t * 5) * 0.05 + m.hit * 0.3);
  },
};
