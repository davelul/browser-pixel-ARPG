import { part, PAT } from '../../engine/util';
import {
  AB,
  B,
  BONE,
  C,
  cyl,
  EM,
  fade,
  GL,
  IR,
  LR,
  plate,
  range,
  RT,
  S,
  SC,
  SK,
  sph,
  TAU,
  teeth,
  tor,
  tube,
  type G,
  type Model,
} from './base';
import { skull } from './grave';
import { shroom } from './moor';
import { clay } from './sculpt';

/** Nests stand still, breathe, and heave when something is born. */
export const heave: Model['pose'] = (b, m) => {
  const h = m.hurt ?? 0,
    q = S(m.t * 2.2 + m.seed);
  b.body.rotation.z = S(m.t * 38) * 0.05 * h;
  b.body.rotation.x = -h * 0.06;
  b.body.scale.set(1 + m.wind * 0.06, 1 - m.wind * 0.07 + m.hit * 0.08, 1 + m.wind * 0.06);
  const s = 1 + q * 0.035 + m.wind * 0.16 - m.hit * 0.14 + h * 0.08;
  b.heart.scale.set(s, 1 + q * 0.05 - m.wind * 0.18 + m.hit * 0.35, s);
};
export const ringed = (n: number, f: (a: number, i: number) => G | G[]) => range(n, (i) => f((i / n) * TAU, i));

/** Solskogen: a slime hive of amber gel cells, held in a stump. */
export const nest_sol: Model = {
  glow: [0.7, 1.5, 0.3],
  rim: [0.14, 0.2, 0.05],
  rise: 1.2,
  pose: heave,
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        clay(0.05)
          .limb(
            [
              [0, 0, 0, 0.62],
              [0, 0.4, 0, 0.5],
            ],
            '#8a6238',
            { ...RT, k: 0.12 },
          )
          .each(7, (i, c) => {
            const a = (i / 7) * TAU + 0.2;
            c.limb(
              [
                [S(a) * 0.4, 0.3, C(a) * 0.4, 0.2],
                [S(a) * 0.72, 0.08, C(a) * 0.72, 0.13],
                [S(a + 0.2) * 1.02, -0.05, C(a + 0.2) * 1.02, 0.04],
              ],
              '#7a5430',
              { ...RT, k: 0.1 },
            );
          })
          .dig([0, 0.72, 0], [0.46, 0.36, 0.46], '#3a2412', { k: 0.05 })
          .bake({ bump: [0.06, 4, 1], low: '#4a3a1c' }),
        ...ringed(9, (a, i) =>
          part(
            tube(
              [
                [S(a) * 0.5, 0.45, C(a) * 0.5, 0.09],
                [S(a) * 0.56, 0.72 + (i % 3) * 0.12, C(a) * 0.56, 0.05],
                [S(a) * 0.52, 0.86 + (i % 3) * 0.17, C(a) * 0.52, 0.005],
              ],
              6,
            ),
            '#9a7244',
            RT,
          ),
        ),
        ...shroom(0.7, 0.18, 0.35, 0.2, '#e8603a', 0.4, 0.3),
        ...shroom(-0.62, 0.2, 0.5, 0.15, '#f0884a', -0.4, 0.3),
        ...ringed(6, (a, i) =>
          part(
            tube(
              [
                [S(a + 0.4) * 0.48, 0.5, C(a + 0.4) * 0.48, 0.06],
                [S(a + 0.4) * 0.6, 0.3, C(a + 0.4) * 0.6, 0.05],
                [S(a + 0.4) * 0.62, 0.1 + (i % 2) * 0.1, C(a + 0.4) * 0.62, 0.065],
              ],
              7,
            ),
            '#8aea3a',
            { ...SK, emis: 0.25 },
          ),
        ),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.5,
      0,
      [
        clay(0.045)
          .ball([0, 0.2, 0], [0.42, 0.42, 0.42], '#7ae030', { ...SK, k: 0.05, emis: 0.2 })
          .each(12, (i, c) => {
            const y = 0.15 + (i / 12) * 0.5,
              r = Math.sqrt(Math.max(0.02, 0.2 - (y - 0.2) ** 2));
            c.ball([S(i * 2.4) * r, y, C(i * 2.4) * r], 0.17, i % 3 ? '#a8f04a' : '#e8d83a', { ...SK, k: 0.03, emis: 0.3 });
          })
          .bake({ ao: 0.9 }),
        ...range(12, (i) => {
          const y = 0.15 + (i / 12) * 0.5,
            r = Math.sqrt(Math.max(0.02, 0.2 - (y - 0.2) ** 2)) * 1.17;
          return part(sph(0.075, 8, 6).translate(S(i * 2.4) * r, y + 0.02, C(i * 2.4) * r), i % 3 ? '#1a7a2a' : '#c86a14', SK);
        }),
      ],
    ],
  ],
};
/** Soppmyra: a swollen spore sac with a mouth on top. */
export const nest_sopp: Model = {
  glow: [1.4, 0.6, 1.9],
  rim: [0.2, 0.1, 0.26],
  dot: 1,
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
        clay(0.05)
          .ball([0, 0.16, 0], [0.7, 0.3, 0.7], '#7a5a68', { ...RT, k: 0.12 })
          .each(8, (i, c) => {
            const a = (i / 8) * TAU;
            c.limb(
              [
                [S(a) * 0.5, 0.15, C(a) * 0.5, 0.15],
                [S(a + 0.2) * 1.0, -0.04, C(a + 0.2) * 1.0, 0.04],
              ],
              '#6a4a5c',
              { ...RT, k: 0.1 },
            );
          })
          .bake({ bump: [0.06, 4, 2] }),
        ...shroom(0.66, 0.12, 0.42, 0.34, '#c03a9a', 0.35),
        ...shroom(-0.7, 0.12, 0.34, 0.28, '#7a4ad0', -0.4),
        ...shroom(0.3, 0.1, 0.75, 0.2, '#7a4ad0', 0.1),
        ...shroom(-0.4, 0.15, -0.6, 0.36, '#c03a9a', -0.2),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.25,
      0,
      [
        clay(0.045)
          .ball([0, 0.42, 0], [0.5, 0.52, 0.5], '#c86ab0', { ...SK, k: 0.08 })
          .each(6, (i, c) => {
            const a = (i / 6) * TAU;
            c.limb(
              [
                [S(a) * 0.3, 0.0, C(a) * 0.3, 0.12],
                [S(a) * 0.5, 0.42, C(a) * 0.5, 0.1],
                [S(a) * 0.26, 0.88, C(a) * 0.26, 0.09],
              ],
              '#e08ac8',
              { ...SK, k: 0.06 },
            );
          })
          .dig([0, 1.02, 0], [0.22, 0.3, 0.22], '#ff9aff', { k: 0.06, emis: 1.2 })
          .bake({ low: '#5a2a6a', ao: 0.9 }),
        ...range(13, (i) =>
          part(
            sph(0.045 + (i % 3) * 0.022, 9, 7).translate(
              S(i * 2.4) * (0.5 - (i / 13) * 0.14),
              0.25 + (i / 13) * 0.6,
              C(i * 2.4) * (0.5 - (i / 13) * 0.14),
            ),
            i % 3 ? '#ffb8ff' : '#b86aff',
            GL(1.2),
          ),
        ),
      ],
    ],
  ],
};
/** Klokkegravlunden: an open grave that has been piled full. */
export const nest_grav: Model = {
  glow: [0.4, 1.0, 2.4],
  rim: [0.08, 0.14, 0.3],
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
        clay(0.055)
          .ball([0, 0.05, 0], [0.86, 0.3, 0.8], '#5a5468', { pat: PAT.HIDE, k: 0.1 })
          .slab([0, 0.75, -0.42], [0.4, 0.62, 0.11], 0.05, '#8a92a8', { pat: PAT.HIDE, k: 0.03, rot: [-0.12, 0, 0.06] })
          .ball([0.04, 1.32, -0.49], [0.4, 0.3, 0.11], '#8a92a8', { pat: PAT.HIDE, k: 0.03, rot: [-0.12, 0, 0.06] })
          .dig([-0.32, 1.42, -0.45], [0.16, 0.13, 0.3], '#5c6478', { k: 0.02 })
          .bake({ bump: [0.05, 5, 3], low: '#3a3848' }),
        part(
          plate(
            [
              [-0.04, -0.28],
              [0.04, -0.28],
              [0.04, 0.02],
              [0.16, 0.02],
              [0.16, 0.1],
              [0.04, 0.1],
              [0.04, 0.24],
              [-0.04, 0.24],
              [-0.04, 0.1],
              [-0.16, 0.1],
              [-0.16, 0.02],
              [-0.04, 0.02],
            ],
            0.03,
          )
            .rotateX(-0.12)
            .translate(0.02, 1.02, -0.32),
          '#7fc4ff',
          GL(1.4),
        ),
        ...range(7, (i) => {
          const a = i * 2.4 + 0.5,
            r = 0.42 + (i % 3) * 0.13;
          return skull(1.15 + (i % 2) * 0.2, '#7fc4ff', 2.2).map((g) =>
            g
              .rotateX(-0.3 + S(i) * 0.4)
              .rotateY(C(i * 1.7) * 0.7)
              .translate(S(a) * r, 0.2 + (i % 3) * 0.07, Math.abs(C(a)) * r * 0.9 + 0.02),
          );
        }),
        ...range(9, (i) =>
          part(
            tube(
              [
                [0, 0, 0, 0.045],
                [0, 0.18, 0, 0.026],
                [0, 0.4, 0, 0.045],
              ],
              6,
            )
              .rotateZ(1.1 + S(i * 3) * 0.6)
              .rotateY(i * 0.7)
              .translate(S(i * 0.7 + 1.5) * 0.55, 0.22, C(i * 0.7 + 1.5) * 0.5),
            BONE,
            B,
          ),
        ),
        ...range(4, (i) =>
          part(
            tube(
              [
                [S(i * 1.4 - 2.1) * 0.62, 0.1, C(i * 1.4 - 2.1) * 0.3 + 0.2, 0.05],
                [S(i * 1.4 - 2.1) * 0.75, 0.5, C(i * 1.4 - 2.1) * 0.35 + 0.2, 0.045],
                [S(i * 1.4 - 2.1) * 0.5, 0.85, C(i * 1.4 - 2.1) * 0.25 + 0.2, 0.012],
              ],
              6,
            ),
            BONE,
            B,
          ),
        ),
        part(tor(0.42, 0.035, 18, 4.4).rotateX(1.3).translate(0, 0.55, -0.42), '#7c86a4', IR),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.42,
      0.1,
      [
        part(sph(0.17, 12, 9), '#8fd0ff', GL(2.2)),
        ...ringed(6, (a, i) =>
          fade(
            part(
              tube(
                [
                  [S(a) * 0.1, 0.02, C(a) * 0.1, 0.09],
                  [S(a + 0.6) * 0.16, 0.26, C(a + 0.6) * 0.16, 0.05],
                  [S(a + 1.2) * 0.07, 0.48 + (i % 2) * 0.15, C(a + 1.2) * 0.07, 0.004],
                ],
                6,
              ),
              '#6ab4ff',
              GL(1.8),
            ),
            'y',
            0.1,
            0.6,
            '#2a5aff',
            1.2,
          ),
        ),
      ],
    ],
  ],
};
/** Glødegruva: a small volcano with obsidian teeth. */
export const nest_gloed: Model = {
  glow: [2.9, 0.8, 0.12],
  rim: [0.3, 0.1, 0.04],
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
        clay(0.055)
          .limb(
            [
              [0, -0.1, 0, 0.8],
              [0, 0.35, 0, 0.55],
              [0, 0.85, 0, 0.36],
            ],
            '#46465e',
            { ...EM, k: 0.12 },
          )
          .each(9, (i, c) => {
            const a = (i / 9) * TAU;
            c.slab(
              [S(a) * (0.62 - (i % 3) * 0.12), 0.18 + (i % 3) * 0.24, C(a) * (0.62 - (i % 3) * 0.12)],
              [0.2, 0.2, 0.15],
              0.06,
              i % 2 ? '#5c6080' : '#3a3c54',
              { ...EM, k: 0.025, rot: [0.4, a, 0.3] },
            );
          })
          .dig([0, 1.2, 0], [0.3, 0.42, 0.3], '#ff9a2a', { k: 0.05, emis: 1.6 })
          .bake({ heat: 1.0, bump: [0.08, 3.5, 4] }),
        ...ringed(9, (a, i) =>
          part(
            cyl(0, 0.1, 0.55 + (i % 3) * 0.2, 5)
              .translate(0, 0.25, 0)
              .rotateX(0.65)
              .rotateY(a)
              .translate(S(a) * 0.55, 0.12, C(a) * 0.55),
            '#2c2c44',
            { flat: true, metal: 0.35 },
          ),
        ),
        ...ringed(6, (a, i) =>
          part(
            cyl(0, 0.065, 0.34, 5)
              .translate(0, 0.14, 0)
              .rotateX(0.25)
              .rotateY(a + 0.3)
              .translate(S(a + 0.3) * 0.32, 1.0, C(a + 0.3) * 0.32),
            i % 2 ? '#ff8a3a' : '#2c2c44',
            { flat: true, emis: i % 2 ? 0.9 : 0 },
          ),
        ),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.98,
      0,
      [
        part(sph(0.24, 14, 9).scale(1, 0.5, 1), '#ffc050', GL(2.6)),
        ...ringed(5, (a, i) =>
          fade(
            part(
              tube(
                [
                  [S(a) * 0.12, 0.04, C(a) * 0.12, 0.09],
                  [S(a + 0.5) * 0.17, 0.24, C(a + 0.5) * 0.17, 0.055],
                  [S(a + 1) * 0.05, 0.42 + (i % 2) * 0.12, C(a + 1) * 0.05, 0.004],
                ],
                6,
              ),
              '#ffb040',
              GL(2),
            ),
            'y',
            0.1,
            0.5,
            '#ff4a0a',
            1.4,
          ),
        ),
      ],
    ],
  ],
};
/** Avgrunnen: a wound in the world with something looking out. */
export const nest_avgrunn: Model = {
  glow: [2.0, 0.3, 1.6],
  rim: [0.45, 0.16, 0.6],
  rise: 1.6,
  pose: (b, m) => {
    heave(b, m);
    b.heart.rotation.y = S(Math.floor(m.t * 0.8 + m.seed) * 12.9) * 0.3 * (1 - m.wind);
  },
  bones: () => [
    [
      'body',
      null,
      0,
      0,
      0,
      [
        clay(0.055)
          .ball([0, 0.08, 0], [0.8, 0.3, 0.7], '#4a3870', { ...AB, k: 0.15 })
          .both((s, c) =>
            c.limb(
              [
                [s * 0.5, 0.1, 0, 0.26],
                [s * 0.62, 0.65, -0.02, 0.2],
                [s * 0.36, 1.15, 0, 0.15],
                [s * 0.06, 1.42, 0.02, 0.06],
              ],
              '#7a549c',
              { ...SC, k: 0.12 },
            ),
          )
          .limb(
            [
              [-0.4, 0.2, 0.12, 0.17],
              [0, 0.12, 0.2, 0.19],
              [0.4, 0.2, 0.12, 0.17],
            ],
            '#7a549c',
            { ...SC, k: 0.1 },
          )
          .bake({ bump: [0.07, 4, 5], low: '#2a1c48' }),
        ...LR.flatMap(([, s]) =>
          range(5, (i) =>
            part(
              tube(
                [
                  [s * (0.62 - i * 0.02), 0.3 + i * 0.2, -0.02, 0.09],
                  [s * (0.84 - i * 0.05), 0.42 + i * 0.22, -0.06, 0.05],
                  [s * (0.96 - i * 0.09), 0.62 + i * 0.22, -0.12, 0.004],
                ],
                6,
              ),
              '#e4d0ec',
              { ...B, emis: 0.22 },
            ),
          ),
        ),
        ...LR.flatMap(([, s]) =>
          range(5, (i) =>
            part(
              tube(
                [
                  [s * (0.42 - i * 0.025), 0.32 + i * 0.19, 0.1, 0.05],
                  [s * (0.24 - i * 0.02), 0.34 + i * 0.18, 0.2, 0.004],
                ],
                5,
                3,
              ),
              '#fff0f4',
              { ...B, emis: 0.25 },
            ),
          ),
        ),
        ...teeth(7, 0.34, 0.34, 0.34, -0.16, 0.04, '#fff0f4', 0.3),
        ...ringed(6, (a, i) =>
          fade(
            part(
              tube(
                [
                  [S(a) * 0.6, 0.08, C(a) * 0.5, 0.12],
                  [S(a) * 1.0, 0.14, C(a) * 0.85, 0.08],
                  [S(a + 0.3) * 1.2, 0.03 + (i % 2) * 0.2, C(a + 0.3) * 1.05, 0.01],
                ],
                7,
              ),
              '#6a4a92',
              AB,
            ),
            'y',
            0.05,
            0.3,
            '#a04ae0',
            0.3,
          ),
        ),
      ],
    ],
    [
      'heart',
      'body',
      0,
      0.7,
      0,
      [
        part(sph(0.4, 20, 12).scale(0.9, 1.35, 0.35), '#2a0838', { pat: PAT.ABYSS }),
        part(sph(0.23, 16, 11).translate(0, 0, 0.06), '#f4dede', { emis: 0.12 }),
        part(sph(0.237, 14, 5, 0, 0.62).rotateX(1.35).translate(0, 0, 0.06), '#ff2a90', GL(1.5)),
        part(sph(0.243, 12, 4, 0, 0.36).scale(0.45, 1, 1).rotateX(1.35).translate(0, 0, 0.06), '#060008'),
        ...ringed(10, (a) =>
          part(
            tube(
              [
                [S(a) * 0.24, C(a) * 0.26, 0.05, 0.03],
                [S(a) * 0.36, C(a) * 0.46, 0.06, 0.012],
              ],
              5,
              2,
            ),
            '#c04a80',
            SK,
          ),
        ),
      ],
    ],
  ],
};
