import * as THREE from 'three';
import type { Bone, Rig } from '../engine/rig';
import { part, PAT, roughen, type PartOpts } from '../engine/util';

type G = THREE.BufferGeometry;
const cyl = (a: number, b: number, h: number, n = 8, open = false) => new THREE.CylinderGeometry(a, b, h, n, 1, open),
  sph = (r: number, w = 12, h = 8, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, t0, t1),
  box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z),
  cone = (r: number, h: number, n = 5) => new THREE.ConeGeometry(r, h, n),
  tor = (r: number, t: number, n = 14, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 6, n, arc),
  oct = (r: number) => new THREE.OctahedronGeometry(r);
const rough = (g: G, a: number, f: number, s = 1) => roughen(g, a, f, s);
const BONE = '#d8ceb2',
  B: PartOpts = { pat: PAT.BONE },
  F: PartOpts = { pat: PAT.FUNGUS, emis: 0.7 },
  HI: PartOpts = { pat: PAT.HIDE },
  MG: PartOpts = { pat: PAT.MAGMA },
  VO: PartOpts = { pat: PAT.VOID },
  M: PartOpts = { metal: 1 },
  CL: PartOpts = { pat: PAT.CLOTH },
  GL = (e = 1.5): PartOpts => ({ emis: e });
const pair = (f: (s: number) => G | G[]) => [-1, 1].flatMap((s) => f(s));

/** What the pose code gets to know about the monster this frame. */
export interface Motion {
  t: number;
  walk: number;
  mv: number;
  wind: number;
  hit: number;
  an: string;
  at: number;
  seed: number;
  air: number;
}
export interface Model {
  bones: () => Bone[];
  pose: (b: Rig['b'], m: Motion) => void;
  glow?: [number, number, number];
  cloth?: string;
}
const S = Math.sin,
  C = Math.cos;

/** A humanoid gait: legs, counter-swinging arms, bobbing hips. */
function gait(b: Rig['b'], m: Motion, stride: number, bob: number) {
  const p = m.walk * 6.283;
  b.legL.rotation.x = S(p) * stride * m.mv;
  b.legR.rotation.x = -S(p) * stride * m.mv;
  if (b.shinL) {
    b.shinL.rotation.x = Math.max(0, C(p)) * stride * 1.2 * m.mv + 0.08;
    b.shinR.rotation.x = Math.max(0, -C(p)) * stride * 1.2 * m.mv + 0.08;
  }
  b.body.position.y += Math.abs(C(p)) * bob * m.mv - bob * 0.5 * m.mv;
}

export const MODELS: Record<string, Model> = {
  // ---------------------------------------------------------------- Soppmyra
  sporeling: {
    glow: [0.4, 1.8, 1.5],
    bones: () => [
      [
        'body',
        null,
        0,
        0.26,
        0,
        [
          part(rough(sph(0.24, 12, 9).scale(1, 1.15, 0.95), 0.12, 5).translate(0, 0.16, 0), '#d8c8ae', HI),
          ...pair((s) => [
            part(sph(0.052, 7, 6).translate(s * 0.1, 0.24, 0.2), '#140a1a'),
            part(sph(0.022, 5, 4).translate(s * 0.09, 0.265, 0.245), '#c8ffe8', GL(1.6)),
          ]),
          part(box(0.16, 0.035, 0.03).translate(0, 0.12, 0.225), '#2a0f24'),
        ],
      ],
      [
        'cap',
        'body',
        0,
        0.36,
        0,
        [
          part(sph(0.44, 20, 8, 0, 1.6).scale(1, 0.75, 1), '#a03a7a', F),
          part(cyl(0.43, 0.16, 0.08, 20).translate(0, -0.03, 0), '#e8a8d8', GL(0.35)),
        ],
      ],
      [
        'armL',
        'body',
        0.23,
        0.18,
        0,
        [part(cyl(0.05, 0.035, 0.24, 6).translate(0, -0.1, 0), '#c8b89a', HI), part(sph(0.06, 7, 5).translate(0, -0.22, 0), '#a03a7a')],
      ],
      [
        'armR',
        'body',
        -0.23,
        0.18,
        0,
        [part(cyl(0.05, 0.035, 0.24, 6).translate(0, -0.1, 0), '#c8b89a', HI), part(sph(0.06, 7, 5).translate(0, -0.22, 0), '#a03a7a')],
      ],
      [
        'legL',
        'body',
        0.11,
        0,
        0,
        [
          part(cyl(0.065, 0.055, 0.22, 7).translate(0, -0.12, 0), '#b8a88a', HI),
          part(box(0.12, 0.07, 0.19).translate(0, -0.23, 0.03), '#7a5a4a', HI),
        ],
      ],
      [
        'legR',
        'body',
        -0.11,
        0,
        0,
        [
          part(cyl(0.065, 0.055, 0.22, 7).translate(0, -0.12, 0), '#b8a88a', HI),
          part(box(0.12, 0.07, 0.19).translate(0, -0.23, 0.03), '#7a5a4a', HI),
        ],
      ],
    ],
    pose: (b, m) => {
      gait(b, m, 0.9, 0.09);
      b.body.rotation.z = S(m.walk * 6.28) * 0.16 * m.mv;
      b.body.rotation.x = 0.1 * m.mv - m.wind * 0.5 + m.hit * 0.9;
      b.body.position.y -= m.wind * 0.08;
      b.cap.rotation.x = S(m.t * 5 + m.seed) * 0.05 - m.wind * 0.35 + m.hit * 0.5;
      b.cap.scale.set(1 + m.wind * 0.12, 1 - m.wind * 0.18 + S(m.t * 4) * 0.03, 1 + m.wind * 0.12);
      b.armL.rotation.z = 0.7 + m.wind;
      b.armR.rotation.z = -0.7 - m.wind;
    },
  },
  frog: {
    glow: [0.9, 1.6, 0.3],
    bones: () => [
      [
        'body',
        null,
        0,
        0.3,
        0,
        [
          part(rough(sph(0.42, 14, 10).scale(1, 0.72, 1.15), 0.16, 4), '#4a7a4a', HI),
          part(sph(0.36, 12, 8).scale(1, 0.6, 1.05).translate(0, -0.1, 0.1), '#c8c88a', HI),
          ...[0, 1, 2, 3, 4].map((i) =>
            part(sph(0.07 - i * 0.006, 7, 5).translate(S(i * 2.3) * 0.22, 0.24 + C(i) * 0.03, -0.1 - (i % 3) * 0.12), '#d8ff6a', GL(1.1)),
          ),
        ],
      ],
      ['jaw', 'body', 0, 0.0, 0.2, [part(sph(0.36, 12, 6, 1.35, 0.9).scale(1, 0.7, 0.9), '#a8a86a', HI)]],
      [
        'head',
        'body',
        0,
        0.1,
        0.26,
        [
          part(sph(0.34, 12, 7, 0, 1.75).scale(1.08, 0.72, 0.95), '#5a8a4a', HI),
          ...pair((s) => [
            part(sph(0.115, 9, 7).translate(s * 0.2, 0.2, 0.08), '#5a8a4a', HI),
            part(sph(0.09, 9, 7).translate(s * 0.215, 0.215, 0.12), '#f8d84a', GL(0.7)),
            part(box(0.03, 0.12, 0.03).translate(s * 0.225, 0.215, 0.2), '#0a0a08'),
          ]),
        ],
      ],
      ...(['L', 'R'] as const).flatMap((k): Bone[] => {
        const s = k === 'L' ? 1 : -1;
        return [
          ['leg' + k, 'body', s * 0.34, 0.02, -0.18, [part(sph(0.17, 9, 7).scale(0.7, 1, 1.5), '#4a7a4a', HI)]],
          [
            'shin' + k,
            'leg' + k,
            s * 0.08,
            -0.1,
            0.1,
            [
              part(cyl(0.06, 0.05, 0.34, 6).rotateX(1.2).translate(0, -0.06, -0.12), '#3a6a3a', HI),
              part(box(0.2, 0.04, 0.26).translate(0, -0.14, 0.06), '#7a9a4a', HI),
            ],
          ],
          [
            'arm' + k,
            'body',
            s * 0.3,
            -0.06,
            0.3,
            [
              part(cyl(0.055, 0.045, 0.24, 6).translate(0, -0.1, 0), '#4a7a4a', HI),
              part(box(0.16, 0.04, 0.16).translate(0, -0.22, 0.05), '#7a9a4a', HI),
            ],
          ],
        ];
      }),
    ],
    pose: (b, m) => {
      const a = m.air,
        br = S(m.t * 3 + m.seed);
      b.body.rotation.x = -a * 0.4 - m.wind * 0.35 + m.hit * 0.2;
      b.body.position.y += br * 0.015 - m.wind * 0.08;
      b.jaw.rotation.x = m.wind * 0.25 + m.hit * 0.9;
      b.head.rotation.x = -m.hit * 0.45;
      b.jaw.scale.setScalar(1 + Math.max(0, br) * 0.1 + m.wind * 0.25);
      for (const [k, s] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        b['leg' + k].rotation.x = a * 1.5;
        b['shin' + k].rotation.x = a * 1.2;
        b['arm' + k].rotation.x = -a * 0.9;
        b['arm' + k].rotation.z = s * 0.15;
      }
    },
  },
  caster: {
    glow: [1.5, 0.6, 2.2],
    bones: () => [
      [
        'body',
        null,
        0,
        0.1,
        0,
        [
          part(rough(cyl(0.24, 0.42, 1.0, 12).translate(0, 0.45, 0), 0.2, 4), '#a89a8a', HI),
          ...pair((s) => part(sph(0.07, 8, 6).translate(s * 0.12, 0.72, 0.22), '#ffd8ff', GL(1.5))),
          part(sph(0.1, 8, 6).scale(1, 0.7, 0.6).translate(0, 0.52, 0.29), '#1a0a1a'),
          ...[0, 1, 2, 3, 4, 5].map((i) =>
            part(
              cone(0.09, 0.5, 5)
                .rotateZ(-1.9)
                .translate(0.38, 0.0, 0)
                .rotateY(i * 1.05),
              '#6a5a4a',
              { pat: PAT.BARK },
            ),
          ),
        ],
      ],
      [
        'cap',
        'body',
        0,
        0.98,
        0,
        [
          part(sph(0.66, 22, 9, 0, 1.62).scale(1, 0.62, 1), '#4a3a8a', F),
          part(cyl(0.65, 0.2, 0.13, 22).translate(0, -0.04, 0), '#c8a8ff', GL(0.4)),
          ...[0, 1, 2, 3].map((i) =>
            part(
              cyl(0.08, 0.11, 0.2, 8, true)
                .rotateZ(-0.5)
                .translate(0.28, 0.36, 0)
                .rotateY(i * 1.571 + 0.5),
              '#6a4aa8',
              HI,
            ),
          ),
          ...[0, 1, 2, 3].map((i) =>
            part(
              sph(0.07, 7, 5)
                .translate(0.32, 0.43, 0)
                .rotateY(i * 1.571 + 0.5),
              '#ff9aff',
              GL(2),
            ),
          ),
        ],
      ],
      ['armL', 'body', 0.3, 0.6, 0.05, [part(cone(0.06, 0.6, 5).rotateX(Math.PI).translate(0, -0.26, 0), '#6a5a4a', { pat: PAT.BARK })]],
      ['armR', 'body', -0.3, 0.6, 0.05, [part(cone(0.06, 0.6, 5).rotateX(Math.PI).translate(0, -0.26, 0), '#6a5a4a', { pat: PAT.BARK })]],
    ],
    pose: (b, m) => {
      const q = S(m.t * 2 + m.seed);
      b.body.rotation.z = q * 0.05 + S(m.walk * 6.28) * 0.12 * m.mv;
      b.cap.scale.set(1 + m.wind * 0.22 - m.hit * 0.15, 1 - m.wind * 0.35 + m.hit * 0.5, 1 + m.wind * 0.22 - m.hit * 0.15);
      b.cap.rotation.z = -q * 0.05;
      b.armL.rotation.z = 0.5 + q * 0.2 + m.wind * 1.6;
      b.armR.rotation.z = -0.5 + q * 0.2 - m.wind * 1.6;
    },
  },
  // ---------------------------------------------------------------- Klokkegravlunden
  bones: {
    glow: [0.4, 0.9, 2.4],
    cloth: '#3a3f58',
    bones: () => {
      const arm = (): G[] => [part(cyl(0.035, 0.03, 0.3, 6).translate(0, -0.15, 0), BONE, B), part(sph(0.05, 6, 5), BONE, B)],
        leg: G[] = [part(cyl(0.045, 0.035, 0.38, 6).translate(0, -0.19, 0), BONE, B)];
      return [
        [
          'body',
          null,
          0,
          0.84,
          0,
          [
            part(sph(0.13, 9, 6).scale(1.15, 0.7, 0.85), BONE, B),
            part(box(0.3, 0.3, 0.03).rotateX(-0.1).translate(0, -0.16, 0.1), '#2e3248', CL),
          ],
        ],
        [
          'torso',
          'body',
          0,
          0.06,
          0,
          [
            part(cyl(0.035, 0.04, 0.42, 6).translate(0, 0.2, -0.05), BONE, B),
            ...[0, 1, 2, 3].map((i) =>
              part(
                tor(0.17 - Math.abs(i - 1.2) * 0.018, 0.02, 12)
                  .rotateX(1.45)
                  .scale(1, 1, 0.75)
                  .translate(0, 0.18 + i * 0.075, 0),
                BONE,
                B,
              ),
            ),
            part(cyl(0.03, 0.03, 0.42, 6).rotateZ(1.571).translate(0, 0.47, 0), BONE, B),
            ...pair((s) => part(sph(0.1, 8, 5, 0, 1.7).translate(s * 0.23, 0.46, 0), '#5a6278', M)),
            part(sph(0.06, 8, 6).translate(0, 0.28, 0), '#6fa8ff', GL(1.8)),
          ],
        ],
        [
          'head',
          'torso',
          0,
          0.55,
          0.02,
          [
            part(sph(0.14, 12, 9).scale(0.95, 1.05, 1.1).translate(0, 0.12, 0), BONE, B),
            part(box(0.15, 0.07, 0.14).translate(0, 0.0, 0.05), BONE, B),
            ...pair((s) => [
              part(sph(0.045, 7, 5).translate(s * 0.055, 0.12, 0.125), '#08080c'),
              part(sph(0.02, 5, 4).translate(s * 0.055, 0.12, 0.16), '#6fb0ff', GL(2.4)),
            ]),
            part(sph(0.155, 12, 6, 0, 1.3).translate(0, 0.14, -0.01), '#4a5268', M),
          ],
        ],
        ['armR', 'torso', -0.24, 0.45, 0, arm()],
        [
          'foreR',
          'armR',
          0,
          -0.3,
          0,
          [
            part(cyl(0.03, 0.025, 0.28, 6).translate(0, -0.14, 0), BONE, B),
            part(box(0.07, 0.08, 0.08).translate(0, -0.29, 0), BONE, B),
            part(box(0.2, 0.05, 0.05).translate(0, -0.32, 0.06), '#5a4a3a', M),
            part(box(0.028, 0.075, 0.82).translate(0, -0.32, 0.5), '#8a93a8', M),
            part(box(0.03, 0.03, 0.7).translate(0, -0.29, 0.48), '#6a5a4a', HI),
          ],
        ],
        ['armL', 'torso', 0.24, 0.45, 0, arm()],
        [
          'foreL',
          'armL',
          0,
          -0.3,
          0,
          [
            part(cyl(0.03, 0.025, 0.28, 6).translate(0, -0.14, 0), BONE, B),
            part(cyl(0.25, 0.25, 0.05, 14).rotateX(1.571).translate(0.04, -0.2, 0.1), '#5b4030', { pat: PAT.PLANK }),
            part(tor(0.25, 0.025, 16).translate(0.04, -0.2, 0.1), '#5a6278', M),
            part(sph(0.07, 8, 5).translate(0.04, -0.2, 0.14), '#5a6278', M),
          ],
        ],
        ['legL', 'body', 0.09, -0.04, 0, leg],
        [
          'shinL',
          'legL',
          0,
          -0.38,
          0,
          [part(cyl(0.035, 0.03, 0.38, 6).translate(0, -0.19, 0), BONE, B), part(box(0.08, 0.05, 0.2).translate(0, -0.4, 0.05), BONE, B)],
        ],
        ['legR', 'body', -0.09, -0.04, 0, leg],
        [
          'shinR',
          'legR',
          0,
          -0.38,
          0,
          [part(cyl(0.035, 0.03, 0.38, 6).translate(0, -0.19, 0), BONE, B), part(box(0.08, 0.05, 0.2).translate(0, -0.4, 0.05), BONE, B)],
        ],
      ];
    },
    pose: (b, m) => {
      gait(b, m, 0.75, 0.05);
      b.torso.rotation.x = 0.16 + S(m.t * 2 + m.seed) * 0.03 + m.hit * 0.35;
      b.torso.rotation.y = S(m.walk * 6.28) * 0.15 * m.mv - m.wind * 0.7 + m.hit * 0.8;
      b.head.rotation.x = -0.1;
      b.head.rotation.z = S(m.t * 1.3 + m.seed) * 0.12;
      b.armR.rotation.x = -0.4 - m.wind * 2.3 - m.hit * 0.9;
      b.armR.rotation.z = -0.25 - m.wind * 0.4;
      b.foreR.rotation.x = -0.7 + m.wind * 0.3 + m.hit * 0.5;
      b.armL.rotation.x = -0.7;
      b.armL.rotation.z = 0.2;
      b.foreL.rotation.x = -0.9;
      b.foreL.rotation.y = -0.4;
    },
  },
  ghost: {
    glow: [0.3, 1.0, 1.8],
    cloth: '#7f9cc8',
    bones: () => [
      [
        'body',
        null,
        0,
        1.05,
        0,
        [
          part(sph(0.2, 12, 8, 0, 2).scale(1.05, 1.15, 1).translate(0, 0.42, 0), '#9ab4dc', CL),
          part(cyl(0.19, 0.34, 0.8, 14, true).translate(0, 0.0, 0), '#7f9cc8', CL),
          part(sph(0.13, 10, 8).translate(0, 0.4, 0.07), '#050814'),
          ...pair((s) => part(sph(0.032, 6, 5).translate(s * 0.05, 0.42, 0.185), '#a8f0ff', GL(2.6))),
          part(box(0.05, 0.09, 0.03).translate(0, 0.31, 0.19), '#a8f0ff', GL(0.8)),
        ],
      ],
      [
        'tail',
        'body',
        0,
        -0.38,
        0,
        [
          part(cyl(0.34, 0.2, 0.4, 14, true).translate(0, -0.18, 0), '#6484b4', CL),
          ...[0, 1, 2, 3, 4, 5].map((i) =>
            part(
              cone(0.1, 0.44, 4)
                .rotateX(Math.PI)
                .translate(0.17, -0.5 - (i % 2) * 0.12, 0)
                .rotateY(i * 1.05),
              '#4a689a',
              CL,
            ),
          ),
        ],
      ],
      [
        'armL',
        'body',
        0.2,
        0.2,
        0,
        [
          part(cyl(0.05, 0.12, 0.46, 8, true).translate(0, -0.22, 0), '#7f9cc8', CL),
          ...[0, 1, 2].map((i) =>
            part(
              cone(0.02, 0.22, 4)
                .rotateX(Math.PI)
                .translate((i - 1) * 0.045, -0.54, 0.02),
              '#d8ecff',
              B,
            ),
          ),
        ],
      ],
      [
        'armR',
        'body',
        -0.2,
        0.2,
        0,
        [
          part(cyl(0.05, 0.12, 0.46, 8, true).translate(0, -0.22, 0), '#7f9cc8', CL),
          ...[0, 1, 2].map((i) =>
            part(
              cone(0.02, 0.22, 4)
                .rotateX(Math.PI)
                .translate((i - 1) * 0.045, -0.54, 0.02),
              '#d8ecff',
              B,
            ),
          ),
        ],
      ],
    ],
    pose: (b, m) => {
      const q = S(m.t * 2.2 + m.seed);
      b.body.position.y += q * 0.09;
      b.body.rotation.x = 0.15 + m.mv * 0.3 - m.wind * 0.4 + m.hit * 0.5;
      b.tail.rotation.x = 0.2 + m.mv * 0.45 + S(m.t * 3 + m.seed) * 0.14;
      b.armL.rotation.x = b.armR.rotation.x = -0.9 + q * 0.15 - m.wind * 1.7 + m.hit * 0.8;
      b.armL.rotation.z = 0.25 + m.wind * 0.5;
      b.armR.rotation.z = -0.25 - m.wind * 0.5;
    },
  },
  hound: {
    glow: [0.3, 0.8, 2.2],
    bones: () => [
      [
        'body',
        null,
        0,
        0.56,
        0,
        [
          part(rough(sph(0.24, 12, 8).scale(0.85, 0.95, 1.25).translate(0, 0.02, 0.18), 0.2, 6), '#3a3f4e', HI),
          part(sph(0.17, 10, 7).scale(0.85, 0.85, 1.4).translate(0, -0.01, -0.2), '#2e3240', HI),
          ...[0, 1, 2, 3, 4, 5].map((i) =>
            part(
              cone(0.04, 0.17, 4)
                .rotateX(-0.5)
                .translate(0, 0.25 - Math.abs(i - 1) * 0.02, 0.32 - i * 0.14),
              BONE,
              B,
            ),
          ),
          ...[0, 1, 2].map((i) =>
            part(
              tor(0.215, 0.016, 12)
                .scale(0.85, 0.95, 1)
                .translate(0, 0.01, 0.02 + i * 0.11),
              BONE,
              B,
            ),
          ),
        ],
      ],
      [
        'head',
        'body',
        0,
        0.16,
        0.44,
        [
          part(box(0.21, 0.19, 0.24), '#d0c6aa', B),
          part(box(0.12, 0.09, 0.24).translate(0, -0.03, 0.2), '#d0c6aa', B),
          ...pair((s) => [
            part(
              cone(0.045, 0.18, 4)
                .rotateX(-0.4)
                .translate(s * 0.08, 0.16, -0.06),
              '#2e3240',
              HI,
            ),
            part(sph(0.032, 6, 5).translate(s * 0.075, 0.035, 0.12), '#6fc0ff', GL(2.8)),
            part(
              cone(0.016, 0.08, 4)
                .rotateX(Math.PI)
                .translate(s * 0.045, -0.1, 0.28),
              '#f0ead8',
              B,
            ),
          ]),
        ],
      ],
      ['jaw', 'head', 0, -0.08, 0.04, [part(box(0.11, 0.04, 0.26).translate(0, 0, 0.13), '#c0b698', B)]],
      ['tail', 'body', 0, 0.08, -0.42, [part(cone(0.045, 0.46, 5).rotateX(-1.9).translate(0, 0.06, -0.2), BONE, B)]],
      ...(['FL', 'FR', 'BL', 'BR'] as const).map((k): Bone => [
        'l' + k,
        'body',
        k[1] === 'L' ? 0.14 : -0.14,
        -0.04,
        k[0] === 'F' ? 0.3 : -0.28,
        [
          part(cyl(0.055, 0.035, 0.3, 6).translate(0, -0.14, 0), '#2e3240', HI),
          part(cyl(0.03, 0.025, 0.24, 5).translate(0, -0.38, 0.02), BONE, B),
          part(box(0.08, 0.05, 0.13).translate(0, -0.5, 0.05), '#d0c6aa', B),
        ],
      ]),
    ],
    pose: (b, m) => {
      const p = m.walk * 6.283,
        k = m.mv * 0.95;
      b.lFL.rotation.x = S(p) * k;
      b.lFR.rotation.x = S(p + 0.6) * k;
      b.lBL.rotation.x = -S(p + 0.3) * k;
      b.lBR.rotation.x = -S(p + 0.9) * k;
      b.body.position.y += S(p * 1) * 0.06 * m.mv - m.wind * 0.2 + m.air * 0.12;
      b.body.rotation.x = S(p) * 0.13 * m.mv + m.wind * 0.22 - m.air * 0.35;
      b.head.rotation.x = m.wind * 0.3 - m.hit * 0.4 + S(m.t * 3 + m.seed) * 0.05;
      b.jaw.rotation.x = 0.15 + m.wind * 0.6 + m.hit * 0.3;
      b.tail.rotation.x = S(m.t * 6) * 0.2 - m.wind * 0.5;
      if (m.air > 0.2) {
        b.lFL.rotation.x = b.lFR.rotation.x = -1.1;
        b.lBL.rotation.x = b.lBR.rotation.x = 1.0;
      }
    },
  },
  // ---------------------------------------------------------------- Glødegruva
  imp: {
    glow: [3.0, 1.0, 0.2],
    bones: () => [
      [
        'body',
        null,
        0,
        0.42,
        0,
        [
          part(rough(sph(0.21, 11, 8).scale(1, 1.1, 0.9).translate(0, 0.12, 0), 0.15, 6), '#8a2a1e', HI),
          part(sph(0.15, 9, 7).translate(0, 0.08, 0.08), '#ff8a3a', GL(1.0)),
        ],
      ],
      [
        'head',
        'body',
        0,
        0.36,
        0.04,
        [
          part(sph(0.19, 12, 9).scale(1.1, 0.95, 1).translate(0, 0.08, 0), '#a0342a', HI),
          ...pair((s) => [
            part(
              cone(0.05, 0.24, 6)
                .rotateZ(-s * 0.55)
                .translate(s * 0.15, 0.26, -0.02),
              '#2a1a1e',
              HI,
            ),
            part(
              cone(0.045, 0.2, 4)
                .rotateZ(-s * 1.6)
                .translate(s * 0.25, 0.09, 0),
              '#a0342a',
              HI,
            ),
            part(sph(0.045, 7, 5).translate(s * 0.075, 0.1, 0.16), '#ffe04a', GL(2.2)),
          ]),
          part(box(0.17, 0.05, 0.03).translate(0, 0.0, 0.18), '#ffb04a', GL(1.4)),
        ],
      ],
      [
        'armL',
        'body',
        0.2,
        0.22,
        0,
        [
          part(cyl(0.04, 0.035, 0.32, 6).translate(0, -0.14, 0), '#8a2a1e', HI),
          part(sph(0.06, 7, 5).translate(0, -0.31, 0), '#2a1a1e', HI),
        ],
      ],
      [
        'armR',
        'body',
        -0.2,
        0.22,
        0,
        [
          part(cyl(0.04, 0.035, 0.32, 6).translate(0, -0.14, 0), '#8a2a1e', HI),
          part(sph(0.09, 8, 6).translate(0, -0.35, 0), '#ffa03a', GL(2.4)),
        ],
      ],
      [
        'legL',
        'body',
        0.1,
        -0.06,
        0,
        [
          part(cyl(0.055, 0.04, 0.32, 6).translate(0, -0.15, 0), '#7a241a', HI),
          part(box(0.1, 0.06, 0.17).translate(0, -0.33, 0.04), '#2a1a1e', HI),
        ],
      ],
      [
        'legR',
        'body',
        -0.1,
        -0.06,
        0,
        [
          part(cyl(0.055, 0.04, 0.32, 6).translate(0, -0.15, 0), '#7a241a', HI),
          part(box(0.1, 0.06, 0.17).translate(0, -0.33, 0.04), '#2a1a1e', HI),
        ],
      ],
      [
        'tail',
        'body',
        0,
        0.02,
        -0.18,
        [
          part(cone(0.035, 0.42, 5).rotateX(-2.0).translate(0, 0.06, -0.17), '#8a2a1e', HI),
          part(cone(0.07, 0.13, 4).rotateX(-1.6).translate(0, 0.17, -0.4), '#ff8a3a', GL(1.6)),
        ],
      ],
    ],
    pose: (b, m) => {
      gait(b, m, 1.0, 0.1);
      b.body.rotation.x = 0.2 * m.mv - m.wind * 0.35 + m.hit * 0.45;
      b.head.rotation.z = S(m.t * 4 + m.seed) * 0.1;
      b.armR.rotation.x = -0.3 - m.wind * 2.6 + m.hit * 0.9;
      b.armR.rotation.z = -0.3;
      b.armL.rotation.x = -0.4 + S(m.walk * 6.28) * 0.5 * m.mv - m.wind * 0.9;
      b.armL.rotation.z = 0.4;
      b.tail.rotation.y = S(m.t * 5 + m.seed) * 0.5;
    },
  },
  golem: {
    glow: [2.6, 0.65, 0.1],
    bones: () => {
      const R = (r: number, s: number) => rough(new THREE.IcosahedronGeometry(r, 1), 0.35, 3 / r, s),
        fl: PartOpts = { ...MG, flat: true };
      return [
        ['body', null, 0, 0.86, 0, [part(R(0.46, 1).scale(1.15, 0.9, 0.9).translate(0, 0.0, 0), '#3a302e', fl)]],
        [
          'torso',
          'body',
          0,
          0.32,
          0,
          [
            part(R(0.72, 2).scale(1.2, 0.85, 0.85).translate(0, 0.34, 0), '#463a36', fl),
            part(R(0.4, 7).scale(1.3, 0.9, 0.55).translate(0, 0.36, 0.42), '#56463e', { ...HI, flat: true }),
            part(sph(0.13, 8, 6).translate(0, 0.42, 0.66), '#ffb04a', GL(2.2)),
          ],
        ],
        [
          'head',
          'torso',
          0,
          0.82,
          0.24,
          [
            part(R(0.26, 3).scale(1.1, 0.85, 1), '#463a36', fl),
            ...pair((s) =>
              part(
                box(0.09, 0.045, 0.06)
                  .rotateZ(s * 0.25)
                  .translate(s * 0.1, 0.02, 0.24),
                '#ffd04a',
                GL(2.6),
              ),
            ),
          ],
        ],
        ...(['L', 'R'] as const).flatMap((k): Bone[] => {
          const s = k === 'L' ? 1 : -1;
          return [
            [
              'arm' + k,
              'torso',
              s * 0.82,
              0.5,
              0,
              [
                part(R(0.34, 4 + s).translate(s * 0.08, 0.02, 0), '#4e403a', fl),
                part(
                  R(0.22, 5)
                    .scale(0.9, 1.5, 0.9)
                    .translate(s * 0.1, -0.36, 0),
                  '#3a302e',
                  fl,
                ),
              ],
            ],
            [
              'fore' + k,
              'arm' + k,
              s * 0.12,
              -0.62,
              0,
              [
                part(
                  R(0.32, 6 + s)
                    .scale(0.95, 1.35, 0.95)
                    .translate(0, -0.28, 0.05),
                  '#4e403a',
                  fl,
                ),
              ],
            ],
            [
              'leg' + k,
              'body',
              s * 0.32,
              -0.16,
              0,
              [
                part(
                  R(0.27, 8 + s)
                    .scale(0.95, 1.3, 1)
                    .translate(0, -0.26, 0),
                  '#3a302e',
                  fl,
                ),
                part(box(0.42, 0.2, 0.52).translate(0, -0.6, 0.05), '#2e2624', { ...HI, flat: true }),
              ],
            ],
          ];
        }),
      ];
    },
    pose: (b, m) => {
      gait(b, m, 0.55, 0.08);
      b.body.rotation.z = S(m.walk * 6.28) * 0.07 * m.mv;
      b.torso.rotation.x = 0.12 - m.wind * 0.5 + m.hit * 0.75;
      b.torso.rotation.y = S(m.walk * 6.28) * 0.14 * m.mv;
      for (const [k, s] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        b['arm' + k].rotation.x = -0.15 - s * S(m.walk * 6.28) * 0.35 * m.mv - m.wind * 2.5 - m.hit * 0.7;
        b['arm' + k].rotation.z = s * (0.12 - m.wind * 0.35);
        b['fore' + k].rotation.x = -0.25 - m.wind * 0.3;
      }
      b.head.rotation.x = -0.1 - m.wind * 0.2;
    },
  },
  bat: {
    glow: [2.6, 0.9, 0.2],
    bones: () => [
      [
        'body',
        null,
        0,
        0,
        0,
        [
          part(rough(sph(0.2, 10, 8).scale(1, 0.95, 1.2), 0.25, 8), '#4a3a3e', HI),
          part(sph(0.1, 8, 6).translate(0, -0.1, 0.05), '#ff7a2a', GL(1.4)),
          ...pair((s) => [
            part(
              cone(0.065, 0.24, 4)
                .rotateZ(-s * 0.35)
                .translate(s * 0.1, 0.23, 0.05),
              '#4a3a3e',
              HI,
            ),
            part(sph(0.036, 6, 5).translate(s * 0.075, 0.05, 0.21), '#ffd04a', GL(2.4)),
            part(
              cone(0.014, 0.07, 4)
                .rotateX(Math.PI)
                .translate(s * 0.03, -0.09, 0.21),
              '#f0ead8',
            ),
          ]),
        ],
      ],
      ...(['L', 'R'] as const).flatMap((k): Bone[] => {
        const s = k === 'L' ? 1 : -1,
          w = (a: [number, number][]) => {
            const sh = new THREE.Shape(a.map(([x, y]) => new THREE.Vector2(x * s, y)));
            return new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }).rotateX(1.571);
          };
        return [
          [
            'w' + k,
            'body',
            s * 0.14,
            0.05,
            0,
            [
              part(
                w([
                  [0, 0.14],
                  [0.42, 0.24],
                  [0.42, -0.2],
                  [0.24, -0.12],
                  [0, -0.16],
                ]),
                '#6a3a34',
                HI,
              ),
              part(
                cyl(0.02, 0.016, 0.44, 5)
                  .rotateZ(1.571)
                  .translate(s * 0.21, 0, 0.19),
                '#2a1e22',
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
              part(
                w([
                  [0, 0.24],
                  [0.42, 0.02],
                  [0.3, -0.1],
                  [0.22, -0.06],
                  [0.12, -0.24],
                  [0, -0.2],
                ]),
                '#8a4434',
                HI,
              ),
            ],
          ],
        ];
      }),
    ],
    pose: (b, m) => {
      const f = m.t * (m.wind > 0.05 ? 10 : 15) + m.seed;
      b.body.position.y = 1.35 + S(m.t * 3 + m.seed) * 0.16 + m.wind * 0.5 - m.hit * 0.75;
      b.body.rotation.x = 0.2 * m.mv - m.wind * 0.6 + m.hit * 0.8;
      const a = m.air > 0.2 ? -0.5 : S(f) * 0.75;
      for (const [k, s] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        b['w' + k].rotation.z = s * a;
        b['t' + k].rotation.z = s * (m.air > 0.2 ? -0.4 : S(f - 0.8) * 0.8);
      }
    },
  },
  // ---------------------------------------------------------------- Avgrunnen
  stalker: {
    glow: [1.5, 0.25, 2.6],
    bones: () => {
      const V = '#1a1428';
      const blade = (s: number) =>
        part(
          cone(0.055, 0.78, 4)
            .scale(0.45, 1, 1)
            .rotateX(Math.PI - 0.25)
            .translate(s * 0.02, -0.66, 0.1),
          '#d8a8ff',
          { ...GL(0.7), metal: 0.5 },
        );
      return [
        ['body', null, 0, 0.96, 0, [part(cyl(0.12, 0.09, 0.3, 8).translate(0, 0.02, 0), V, VO)]],
        [
          'torso',
          'body',
          0,
          0.14,
          0,
          [
            part(rough(cyl(0.24, 0.12, 0.52, 10).scale(1, 1, 0.7).translate(0, 0.24, 0), 0.15, 5), V, VO),
            ...[0, 1, 2, 3].map((i) =>
              part(
                cone(0.035, 0.3 - i * 0.04, 4)
                  .rotateX(-0.9)
                  .translate(0, 0.4 - i * 0.12, -0.16),
                '#6a3aa8',
                GL(0.5),
              ),
            ),
            part(oct(0.05).translate(0, 0.32, 0.17), '#ff4ab0', GL(2.4)),
          ],
        ],
        [
          'head',
          'torso',
          0,
          0.56,
          0.04,
          [
            part(sph(0.13, 10, 8).scale(0.8, 1.35, 1).translate(0, 0.1, 0), V, VO),
            ...pair((s) => [
              part(
                box(0.05, 0.016, 0.03)
                  .rotateZ(s * 0.35)
                  .translate(s * 0.05, 0.12, 0.12),
                '#ff5ac8',
                GL(3),
              ),
              part(
                box(0.035, 0.012, 0.03)
                  .rotateZ(s * 0.35)
                  .translate(s * 0.055, 0.17, 0.11),
                '#ff5ac8',
                GL(3),
              ),
              part(
                cone(0.03, 0.34, 4)
                  .rotateX(-0.8)
                  .translate(s * 0.07, 0.3, -0.1),
                '#3a2a58',
                VO,
              ),
            ]),
          ],
        ],
        ...(['L', 'R'] as const).flatMap((k): Bone[] => {
          const s = k === 'L' ? 1 : -1;
          return [
            ['arm' + k, 'torso', s * 0.27, 0.44, 0, [part(cyl(0.045, 0.035, 0.44, 6).translate(0, -0.2, 0), V, VO)]],
            ['fore' + k, 'arm' + k, 0, -0.42, 0, [part(cyl(0.035, 0.03, 0.36, 6).translate(0, -0.16, 0), V, VO), blade(s)]],
            ['leg' + k, 'body', s * 0.09, -0.08, 0, [part(cyl(0.06, 0.04, 0.48, 6).translate(0, -0.22, 0), V, VO)]],
            ['shin' + k, 'leg' + k, 0, -0.44, 0, [part(cone(0.05, 0.5, 5).rotateX(Math.PI).translate(0, -0.2, 0), V, VO)]],
          ];
        }),
      ];
    },
    pose: (b, m) => {
      gait(b, m, 0.9, 0.06);
      b.torso.rotation.x = 0.35 + S(m.t * 1.7 + m.seed) * 0.05 - m.wind * 0.35 + m.hit * 0.5;
      b.head.rotation.x = -0.3;
      b.head.rotation.z = Math.abs(S(m.t * 0.7 + m.seed)) > 0.96 ? 0.6 : 0;
      for (const [k, s] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        b['arm' + k].rotation.x = -0.4 - m.wind * 1.9 + m.hit * 0.2;
        b['arm' + k].rotation.z = s * (0.35 + m.wind * 0.9 - m.hit * 1.1);
        b['fore' + k].rotation.x = -0.9 + m.wind * 0.4 + m.hit * 0.5;
      }
    },
  },
  watcher: {
    glow: [2.6, 0.25, 1.0],
    bones: () => [
      [
        'body',
        null,
        0,
        1.45,
        0,
        [
          part(sph(0.36, 18, 12), '#e0c8d4', { gloss: 1 } as PartOpts),
          ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
            part(new THREE.TorusGeometry(0.363, 0.008, 4, 10, 0.9).rotateY(i * 0.9).rotateX(i * 0.7), '#c04a6a'),
          ),
          part(tor(0.33, 0.07, 16).rotateX(1.571).rotateX(0.9).translate(0, 0.02, -0.09), '#3a1e3a', HI),
          ...[0, 1, 2, 3, 4, 5].map((i) =>
            part(
              cone(0.05, 0.3, 5)
                .translate(0, 0.42, 0)
                .rotateZ(-0.6 + (i % 3) * 0.6)
                .rotateX(-0.5 - (i > 2 ? 0.5 : 0)),
              '#3a1e3a',
              HI,
            ),
          ),
        ],
      ],
      [
        'iris',
        'body',
        0,
        0,
        0,
        [
          part(sph(0.2, 14, 6, 0, 0.95).rotateX(1.571).translate(0, 0, 0.2), '#ff3a7a', GL(1.4)),
          part(sph(0.09, 10, 5, 0, 1.1).rotateX(1.571).translate(0, 0, 0.315), '#0a0008'),
        ],
      ],
      ['lid', 'body', 0, 0, 0, [part(sph(0.385, 16, 6, 0, 1.0), '#4a2a4a', HI)]],
      ['lid2', 'body', 0, 0, 0, [part(sph(0.385, 16, 6, 2.2, 1.0), '#4a2a4a', HI)]],
      ...[0, 1, 2, 3].map((i): Bone => [
        'n' + i,
        'body',
        S(i * 1.571 + 0.78) * 0.16,
        -0.28,
        C(i * 1.571 + 0.78) * 0.16,
        [part(cone(0.05, 0.7, 5).rotateX(Math.PI).translate(0, -0.32, 0), '#4a2a4a', HI)],
      ]),
    ],
    pose: (b, m) => {
      b.body.position.y += S(m.t * 2 + m.seed) * 0.12;
      b.iris.rotation.x = S(m.t * 1.7 + m.seed) * 0.1 * (1 - m.wind);
      b.iris.rotation.y = S(m.t * 2.3) * 0.14 * (1 - m.wind);
      b.iris.scale.setScalar(1 + m.wind * 0.15 + S(m.t * 40) * 0.04 * m.wind);
      const bl = S(m.t * 0.9 + m.seed) > 0.985 ? 0.9 : 0;
      b.lid.rotation.x = -0.2 + m.wind * 0.35 + bl - m.hit * 0.5;
      b.lid2.rotation.x = 0.2 - m.wind * 0.3 - bl + m.hit * 0.4;
      for (let i = 0; i < 4; i++) {
        b['n' + i].rotation.x = S(m.t * 3 + i * 1.6 + m.seed) * 0.35 - m.mv * 0.5;
        b['n' + i].rotation.z = C(m.t * 2.6 + i * 1.6) * 0.3;
      }
    },
  },
  maw: {
    glow: [2.4, 0.2, 0.9],
    bones: () => [
      [
        'body',
        null,
        0,
        0,
        0,
        [
          part(rough(cyl(0.42, 0.6, 1.0, 14).translate(0, 0.4, 0), 0.25, 4), '#3a2438', HI),
          ...[0, 1, 2].map((i) =>
            part(
              rough(
                tor(0.5 - i * 0.03, 0.08, 14)
                  .rotateX(1.571)
                  .translate(0, 0.2 + i * 0.28, 0),
                0.2,
                5,
                i,
              ),
              '#4e3048',
              HI,
            ),
          ),
          part(sph(0.34, 12, 6, 0, 1.5).rotateX(Math.PI).translate(0, 0.98, 0), '#ff2a6a', GL(1.0)),
        ],
      ],
      ...[0, 1, 2, 3, 4].map((i): Bone => [
        'p' + i,
        'body',
        S(i * 1.257) * 0.4,
        0.9,
        C(i * 1.257) * 0.4,
        [
          part(
            cone(0.27, 0.8, 5)
              .scale(1, 1, 0.4)
              .translate(0, 0.36, 0)
              .rotateY(i * 1.257),
            '#5a3450',
            HI,
          ),
          ...[0, 1, 2].map((k) =>
            part(
              cone(0.035, 0.18, 4)
                .rotateX(-1.4)
                .translate(0, 0.2 + k * 0.18, -0.13)
                .rotateY(i * 1.257),
              '#f0e4d0',
              B,
            ),
          ),
        ],
      ]),
    ],
    pose: (b, m) => {
      const o = m.an === 'up' ? Math.min(1, m.at * 6) : 1;
      b.body.position.y = -1.5 + 1.5 * o + S(m.t * 3) * 0.03;
      b.body.rotation.z = S(m.t * 1.8 + m.seed) * 0.12;
      b.body.rotation.x = C(m.t * 1.5) * 0.1;
      const open = 0.35 + S(m.t * 4) * 0.12 + m.wind * 0.55 - m.hit * 0.9;
      for (let i = 0; i < 5; i++) {
        b['p' + i].rotation.set(C(i * 1.257) * open, 0, -S(i * 1.257) * open);
      }
    },
  },
};

// ------------------------------------------------------------------ bosses
const ribs = (n: number, r: number, y: number, dy: number, t: number) =>
  Array.from({ length: n }, (_, i) =>
    part(
      tor(r - Math.abs(i - 1.5) * r * 0.08, t, 16)
        .rotateX(1.45)
        .scale(1, 1, 0.72)
        .translate(0, y + i * dy, 0),
      BONE,
      B,
    ),
  );
export const BOSSES: Record<string, Model> = {
  mother: {
    glow: [1.6, 0.5, 2.4],
    bones: () => [
      [
        'body',
        null,
        0,
        0,
        0,
        [
          part(
            rough(
              new THREE.LatheGeometry(
                [
                  [1.45, 0],
                  [1.1, 0.35],
                  [0.78, 1.1],
                  [0.72, 1.9],
                  [0.9, 2.85],
                ].map(([x, y]) => new THREE.Vector2(x, y)),
                20,
              ),
              0.22,
              1.8,
            ),
            '#9a8a86',
            HI,
          ),
          ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
            part(
              rough(
                cone(0.26, 1.9, 6)
                  .rotateZ(-1.78)
                  .translate(1.55, 0.1, 0)
                  .rotateY(i * 0.785),
                0.2,
                3,
                i,
              ),
              '#5a4a44',
              { pat: PAT.BARK },
            ),
          ),
          ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) =>
            part(
              sph(0.12 + (i % 3) * 0.05, 8, 6)
                .translate(0.82, 0.5 + (i % 4) * 0.42, 0)
                .rotateY(i * 0.7 + 0.3),
              '#e08aff',
              GL(1.2),
            ),
          ),
        ],
      ],
      [
        'face',
        'body',
        0,
        1.6,
        0.82,
        [
          part(sph(0.44, 14, 9).scale(1, 1.15, 0.55), '#c8b8b0', HI),
          ...pair((s) => [
            part(
              sph(0.13, 9, 7)
                .scale(1, 0.7, 0.6)
                .translate(s * 0.18, 0.1, 0.2),
              '#12061a',
            ),
            part(sph(0.05, 7, 5).translate(s * 0.18, 0.1, 0.27), '#ff9aff', GL(3)),
          ]),
        ],
      ],
      [
        'jaw',
        'face',
        0,
        -0.22,
        0.1,
        [
          part(sph(0.26, 10, 6, 1.4, 1.0).scale(1, 0.9, 0.7), '#a89890', HI),
          part(box(0.3, 0.05, 0.1).translate(0, 0.02, 0.1), '#ff4ad0', GL(1.1)),
        ],
      ],
      [
        'cap',
        'body',
        0,
        2.75,
        -0.15,
        [
          part(rough(sph(1.6, 34, 12, 0, 1.62).scale(1, 0.7, 1), 0.1, 1.4), '#7a2a8a', { pat: PAT.FUNGUS, emis: 1.0 }),
          part(cyl(1.57, 0.7, 0.42, 34).translate(0, -0.14, 0), '#d890e8', GL(0.35)),
          ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) =>
            part(
              cone(0.07, 0.7 + (i % 3) * 0.3, 5)
                .rotateX(Math.PI)
                .translate(1.05 + (i % 2) * 0.25, -0.5, 0)
                .rotateY(i * 0.524),
              '#e8b0ff',
              GL(0.6),
            ),
          ),
        ],
      ],
      ...(['L', 'R'] as const).flatMap((k): Bone[] => {
        const s = k === 'L' ? 1 : -1;
        return [
          [
            'arm' + k,
            'body',
            s * 0.85,
            1.75,
            0.2,
            [part(rough(cyl(0.16, 0.12, 1.2, 8).translate(0, -0.55, 0), 0.25, 4, s), '#6a5a52', { pat: PAT.BARK })],
          ],
          [
            'fore' + k,
            'arm' + k,
            0,
            -1.1,
            0,
            [
              part(rough(cyl(0.12, 0.09, 0.9, 7).translate(0, -0.4, 0), 0.25, 4, s + 3), '#6a5a52', { pat: PAT.BARK }),
              ...[0, 1, 2, 3].map((i) =>
                part(
                  cone(0.06, 0.55, 5)
                    .rotateX(Math.PI - 0.3)
                    .translate((i - 1.5) * 0.13, -1.0, 0.08),
                  '#4a3a34',
                  { pat: PAT.BARK },
                ),
              ),
            ],
          ],
        ];
      }),
    ],
    pose: (b, m) => {
      const q = S(m.t * 1.2);
      b.body.rotation.z = q * 0.03;
      b.cap.rotation.z = S(m.t * 0.9) * 0.05;
      b.cap.scale.set(1 + q * 0.02 + m.wind * 0.08, 1 - q * 0.03 - m.wind * 0.16 + m.hit * 0.22, 1 + q * 0.02 + m.wind * 0.08);
      b.jaw.rotation.x = 0.12 + m.wind * 0.6 + m.hit * 0.3;
      b.face.rotation.y = S(m.t * 0.6) * 0.12;
      const st = m.an === 'stun' ? 1 : 0;
      for (const [k, s] of [
        ['L', 1],
        ['R', -1],
      ] as const) {
        b['arm' + k].rotation.x = -0.7 + q * 0.12 - m.wind * 1.8 + m.hit * 1.0 + st * 0.5;
        b['arm' + k].rotation.z = s * (0.5 + m.wind * 0.3);
        b['fore' + k].rotation.x = -0.7 + m.wind * 0.3;
      }
      if (st) {
        b.face.rotation.x = 0.5;
        b.cap.rotation.x = 0.16 + S(m.t * 7) * 0.02;
        b.body.rotation.x = 0.1;
      }
    },
  },
  bell: {
    glow: [0.5, 1.1, 2.8],
    cloth: '#2c3248',
    bones: () => [
      [
        'body',
        null,
        0,
        1.75,
        0,
        [
          part(cyl(0.42, 0.95, 1.8, 18, true).translate(0, -0.85, 0), '#2a3046', CL),
          part(cyl(0.96, 0.98, 0.12, 18, true).translate(0, -1.7, 0), '#6a5a3a', CL),
          ...[0, 1, 2, 3, 4, 5, 6].map((i) =>
            part(
              cone(0.18, 0.5, 4)
                .rotateX(Math.PI)
                .translate(0.86, -1.72, 0)
                .rotateY(i * 0.9),
              '#1e2334',
              CL,
            ),
          ),
          part(sph(0.34, 12, 6).scale(1.1, 0.6, 0.8), BONE, B),
        ],
      ],
      [
        'torso',
        'body',
        0,
        0.1,
        0,
        [
          part(cyl(0.09, 0.11, 1.1, 8).translate(0, 0.5, -0.1), BONE, B),
          ...ribs(5, 0.46, 0.35, 0.18, 0.05),
          part(cyl(0.07, 0.07, 1.25, 8).rotateZ(1.571).translate(0, 1.2, 0), BONE, B),
          part(sph(0.2, 12, 8).translate(0, 0.75, 0), '#6fb0ff', GL(2.0)),
          part(sph(0.85, 18, 8, 0, 1.5).scale(1, 0.5, 0.85).translate(0, 1.08, -0.08), '#2c3248', CL),
          ...pair((s) => part(tor(0.17, 0.04, 10).translate(s * 0.34, 0.72, 0.42), '#4a5268', M)),
        ],
      ],
      [
        'head',
        'torso',
        0,
        1.42,
        0.16,
        [
          part(sph(0.34, 16, 11).scale(0.92, 1.05, 1.08).translate(0, 0.2, 0), BONE, B),
          part(box(0.36, 0.14, 0.3).translate(0, -0.1, 0.14), BONE, B),
          ...pair((s) => [
            part(sph(0.11, 9, 7).translate(s * 0.13, 0.2, 0.31), '#05060a'),
            part(sph(0.045, 7, 5).translate(s * 0.13, 0.2, 0.4), '#7fc8ff', GL(3.2)),
          ]),
          part(cone(0.05, 0.1, 4).rotateX(-0.3).translate(0, 0.06, 0.36), '#05060a'),
          part(sph(0.44, 16, 8, 0, 1.75).scale(1, 1.12, 1.1).translate(0, 0.2, -0.08), '#2c3248', CL),
        ],
      ],
      [
        'armR',
        'torso',
        -0.66,
        1.16,
        0,
        [
          part(cyl(0.075, 0.06, 0.85, 7).translate(0, -0.4, 0), BONE, B),
          part(cyl(0.16, 0.3, 0.75, 10, true).translate(0, -0.35, 0), '#2c3248', CL),
        ],
      ],
      [
        'foreR',
        'armR',
        0,
        -0.82,
        0,
        [
          part(cyl(0.06, 0.05, 0.75, 7).translate(0, -0.35, 0), BONE, B),
          part(cyl(0.05, 0.05, 1.7, 8).rotateX(1.571).translate(0, -0.74, 0.35), '#5b4030', { pat: PAT.PLANK }),
          part(cyl(0.24, 0.24, 0.62, 12).rotateZ(1.571).translate(0, -0.74, 1.2), '#5a6278', M),
          part(tor(0.245, 0.03, 14).rotateY(1.571).translate(0.24, -0.74, 1.2), '#c89a3a', M),
          part(tor(0.245, 0.03, 14).rotateY(1.571).translate(-0.24, -0.74, 1.2), '#c89a3a', M),
        ],
      ],
      [
        'armL',
        'torso',
        0.66,
        1.16,
        0,
        [
          part(cyl(0.075, 0.06, 0.85, 7).translate(0, -0.4, 0), BONE, B),
          part(cyl(0.16, 0.3, 0.75, 10, true).translate(0, -0.35, 0), '#2c3248', CL),
        ],
      ],
      [
        'foreL',
        'armL',
        0,
        -0.82,
        0,
        [part(cyl(0.06, 0.05, 0.75, 7).translate(0, -0.35, 0), BONE, B), part(tor(0.12, 0.04, 10).translate(0, -0.8, 0), '#4a5268', M)],
      ],
      [
        'bell',
        'foreL',
        0,
        -0.9,
        0,
        [
          part(
            new THREE.LatheGeometry(
              [
                [0.02, 0],
                [0.16, -0.02],
                [0.24, -0.16],
                [0.28, -0.5],
                [0.44, -0.78],
                [0.42, -0.8],
              ].map(([x, y]) => new THREE.Vector2(x, y)),
              18,
            ),
            '#c89a3a',
            M,
          ),
          part(sph(0.1, 8, 6).translate(0, -0.8, 0), '#4a5268', M),
          part(tor(0.33, 0.02, 16).rotateX(1.571).translate(0, -0.6, 0), '#7fc8ff', GL(1.4)),
        ],
      ],
    ],
    pose: (b, m) => {
      const q = S(m.t * 1.4),
        toll = m.an === 'toll' ? Math.min(1, m.at * 1.4) : 0,
        st = m.an === 'stun' ? 1 : 0;
      b.body.position.y += q * 0.08 - st * 0.55;
      b.body.rotation.x = m.mv * 0.16;
      b.torso.rotation.x = 0.22 + q * 0.03 - m.wind * 0.4 + m.hit * 0.6 + st * 0.55;
      b.torso.rotation.y = -m.wind * 0.5 + m.hit * 0.6;
      b.head.rotation.x = -0.12 + st * 0.5;
      b.head.rotation.z = S(m.t * 0.8) * 0.08;
      b.armR.rotation.x = -0.6 - m.wind * 2.0 - m.hit * 0.5;
      b.armR.rotation.z = -0.35;
      b.foreR.rotation.x = -0.5 + m.wind * 0.4;
      b.armL.rotation.x = -0.7 - toll * 2.0 + q * 0.06;
      b.armL.rotation.z = 0.35 - toll * 0.2;
      b.foreL.rotation.x = -0.4 - toll * 0.2;
      b.bell.rotation.x = 1.1 + toll * 1.5 + S(m.t * (toll ? 9 : 2)) * (0.12 + toll * 0.5);
    },
  },
  smith: {
    glow: [2.6, 0.6, 0.08],
    bones: () => {
      const R = (r: number, s: number) => rough(new THREE.IcosahedronGeometry(r, 2), 0.3, 2.4 / r, s),
        pl: PartOpts = { pat: PAT.STEEL, metal: 0.8 },
        fl: PartOpts = MG;
      return [
        [
          'body',
          null,
          0,
          1.35,
          0,
          [
            part(R(0.62, 1).scale(1.2, 0.85, 0.95), '#3a302e', fl),
            part(cyl(0.74, 0.82, 0.3, 16).scale(1, 1, 0.85).translate(0, 0.05, 0), '#5a5a64', pl),
            part(box(0.72, 0.85, 0.09).rotateX(-0.14).translate(0, -0.46, 0.62), '#4a3428', HI),
            part(tor(0.16, 0.05, 10).translate(0, 0.05, 0.74), '#c8882a', M),
          ],
        ],
        [
          'torso',
          'body',
          0,
          0.36,
          0,
          [
            part(R(0.98, 2).scale(1.18, 0.88, 0.86).translate(0, 0.5, 0), '#46382f', fl),
            part(sph(0.95, 18, 9, 0.35, 1.5).scale(1.16, 0.95, 0.9).translate(0, 0.45, 0.06), '#6a6a74', pl),
            part(cyl(0.2, 0.2, 0.3, 10).rotateX(1.571).translate(0, 0.52, 0.86), '#ffb04a', GL(2.4)),
            part(tor(0.24, 0.06, 14).translate(0, 0.52, 0.94), '#c8882a', M),
            ...pair((s) =>
              part(
                cyl(0.12, 0.17, 0.9, 9)
                  .rotateX(-0.3)
                  .translate(s * 0.42, 1.25, -0.52),
                '#4a4a54',
                pl,
              ),
            ),
            ...pair((s) =>
              part(
                cyl(0.1, 0.1, 0.05, 9)
                  .rotateX(-0.3)
                  .translate(s * 0.42, 1.68, -0.65),
                '#ff8a2a',
                GL(2.6),
              ),
            ),
          ],
        ],
        [
          'head',
          'torso',
          0,
          1.22,
          0.32,
          [
            part(sph(0.34, 14, 10).scale(1, 1.05, 1), '#5a5a64', pl),
            part(box(0.42, 0.075, 0.12).translate(0, 0.06, 0.3), '#ffc04a', GL(3)),
            part(
              cone(0.26, 0.62, 8)
                .rotateX(Math.PI - 0.35)
                .translate(0, -0.42, 0.2),
              '#ff7a1a',
              GL(1.3),
            ),
            ...pair((s) =>
              part(
                cone(0.09, 0.5, 6)
                  .rotateZ(-s * 0.9)
                  .translate(s * 0.44, 0.26, 0),
                '#3a3a42',
                M,
              ),
            ),
          ],
        ],
        ...(['L', 'R'] as const).flatMap((k): Bone[] => {
          const s = k === 'L' ? 1 : -1;
          return [
            [
              'arm' + k,
              'torso',
              s * 1.16,
              0.72,
              0,
              [
                part(sph(0.5, 14, 8, 0, 1.75).rotateZ(-s * 0.3), '#6a6a74', pl),
                part(
                  cone(0.1, 0.4, 5)
                    .rotateZ(-s * 0.4)
                    .translate(s * 0.14, 0.58, 0),
                  '#c8882a',
                  M,
                ),
                part(
                  R(0.3, 5 + s)
                    .scale(0.9, 1.5, 0.9)
                    .translate(s * 0.05, -0.45, 0),
                  '#46382f',
                  fl,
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
                part(
                  R(0.34, 7 + s)
                    .scale(0.95, 1.4, 0.95)
                    .translate(0, -0.32, 0),
                  '#46382f',
                  fl,
                ),
                part(cyl(0.36, 0.3, 0.5, 12).translate(0, -0.3, 0), '#5a5a64', pl),
                part(R(0.27, 9).translate(0, -0.82, 0), '#3a302e', fl),
                ...(k === 'R'
                  ? [
                      part(cyl(0.075, 0.075, 2.3, 8).rotateX(1.571).translate(0, -0.86, 0.6), '#4a3428', { pat: PAT.PLANK }),
                      part(box(0.72, 0.72, 1.05).translate(0, -0.86, 1.75), '#5a5a64', pl),
                      part(box(0.76, 0.2, 0.3).translate(0, -0.86, 1.75), '#ff8a2a', GL(2.2)),
                      part(box(0.8, 0.8, 0.12).translate(0, -0.86, 2.24), '#8a8a94', M),
                    ]
                  : []),
              ],
            ],
            [
              'leg' + k,
              'body',
              s * 0.44,
              -0.3,
              0,
              [
                part(
                  R(0.36, 11 + s)
                    .scale(0.95, 1.35, 1)
                    .translate(0, -0.34, 0),
                  '#3a302e',
                  fl,
                ),
                part(cyl(0.34, 0.4, 0.5, 12).translate(0, -0.62, 0), '#5a5a64', pl),
                part(box(0.6, 0.28, 0.84).translate(0, -0.9, 0.1), '#4a4a54', pl),
              ],
            ],
          ];
        }),
      ];
    },
    pose: (b, m) => {
      gait(b, m, 0.55, 0.1);
      const q = S(m.t * 1.6),
        ch = m.an === 'charge' ? 1 : 0,
        st = m.an === 'stun' ? 1 : 0;
      b.body.position.y -= st * 0.35 + m.wind * 0.1;
      b.torso.rotation.x = 0.1 + q * 0.03 - m.wind * 0.45 + m.hit * 0.7 + ch * 0.55 + st * 0.6;
      b.torso.rotation.y = S(m.walk * 6.28) * 0.12 * m.mv - m.wind * 0.35 + m.hit * 0.3;
      b.head.rotation.x = -0.1 - ch * 0.4 + st * 0.4;
      b.armR.rotation.x = -0.35 - m.wind * 2.5 - m.hit * 0.6 + S(m.walk * 6.28) * 0.2 * m.mv;
      b.armR.rotation.z = -0.22;
      b.foreR.rotation.x = -0.45 + m.wind * 0.3;
      b.armL.rotation.x = -0.2 - S(m.walk * 6.28) * 0.35 * m.mv - m.wind * 1.2 - ch * 1.1;
      b.armL.rotation.z = 0.22;
      b.foreL.rotation.x = -0.5 - ch * 0.8;
    },
  },
  eye: {
    glow: [2.4, 0.2, 1.2],
    bones: () => [
      [
        'body',
        null,
        0,
        2.7,
        0,
        [
          part(sph(1.35, 34, 22), '#e4ccd8'),
          ...Array.from({ length: 16 }, (_, i) =>
            part(new THREE.TorusGeometry(1.36, 0.018, 4, 14, 0.7 + (i % 3) * 0.3).rotateY(i * 0.77).rotateX(i * 0.5 + 0.4), '#b83a62'),
          ),
          part(rough(sph(1.44, 26, 12, 1.0, 2.2).rotateX(1.571), 0.12, 2), '#2a1a38', VO),
          ...Array.from({ length: 14 }, (_, i) =>
            part(
              cone(0.14 - (i % 3) * 0.02, 0.9 + (i % 4) * 0.25, 6)
                .translate(0, 1.7, 0)
                .rotateZ(((i % 7) - 3) * 0.42)
                .rotateX(-0.75 - Math.floor(i / 7) * 0.75),
              '#3a2450',
              VO,
            ),
          ),
        ],
      ],
      [
        'iris',
        'body',
        0,
        0,
        0,
        [
          part(sph(1.38, 28, 5, 0, 0.52).rotateX(1.571), '#ff2a6a', GL(0.9)),
          part(sph(1.4, 24, 4, 0.34, 0.09).rotateX(1.571), '#ffb04a', GL(2.0)),
          part(sph(1.41, 20, 4, 0, 0.27).scale(0.62, 1, 1).rotateX(1.571), '#060008'),
          part(sph(0.1, 8, 6).translate(-0.28, 0.3, 1.34), '#ffffff', GL(1.4)),
        ],
      ],
      [
        'lid',
        'body',
        0,
        0,
        0,
        [
          part(rough(sph(1.5, 30, 10, 0, 1.12), 0.08, 2), '#4a2a58', HI),
          ...Array.from({ length: 9 }, (_, i) =>
            part(
              cone(0.06, 0.4, 5)
                .rotateX(1.2)
                .translate(0, 0.62, 1.42)
                .rotateY((i - 4) * 0.2),
              '#8a4aa8',
              GL(0.3),
            ),
          ),
        ],
      ],
      ['lid2', 'body', 0, 0, 0, [part(rough(sph(1.5, 30, 10, 2.02, 1.12), 0.08, 2), '#4a2a58', HI)]],
      ...Array.from({ length: 6 }, (_, i): Bone[] => {
        const a = (i / 6) * 6.283 + 0.3,
          t = (n: number): G[] => [
            part(rough(cyl(0.22 - n * 0.055, 0.28 - n * 0.055, 0.9, 8).translate(0, -0.42, 0), 0.15, 4, i + n), '#3a2450', VO),
            part(sph(0.07, 7, 5).translate(0, -0.42, 0.24 - n * 0.05), '#ff5ab0', GL(1.6)),
          ];
        return [
          ['a' + i, 'body', S(a) * 0.95, -0.85, C(a) * 0.95, t(0)],
          ['b' + i, 'a' + i, 0, -0.85, 0, t(1)],
          ['c' + i, 'b' + i, 0, -0.85, 0, [part(cone(0.13, 1.0, 7).rotateX(Math.PI).translate(0, -0.45, 0), '#3a2450', VO)]],
        ];
      }).flat(),
    ],
    pose: (b, m) => {
      const st = m.an === 'stun' ? 1 : 0,
        shut = m.an === 'shut' ? 1 : 0,
        q = S(m.t * 1.1);
      b.body.position.y += q * 0.18 - st * 1.1;
      b.body.rotation.z = S(m.t * 0.7) * 0.06 + st * 0.25;
      b.body.rotation.x = 0.12 + st * 0.3;
      b.iris.rotation.x = 0.28 + S(m.t * 1.3) * 0.05;
      b.iris.rotation.y = S(m.t * 0.9) * 0.08 + (st ? S(m.t * 9) * 0.2 : 0);
      const o = Math.min(1, m.wind * 0.5 + st);
      b.lid.rotation.x = -0.35 + shut * 0.75 - o * 0.35 + m.hit * 0.3;
      b.lid2.rotation.x = 0.35 - shut * 0.55 + o * 0.25;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.283 + 0.3,
          w = S(m.t * 1.7 + i * 1.05),
          sp = 0.45 + w * 0.12 + m.wind * 0.6 - st * 0.3;
        for (const [k, f] of [
          ['a', 1],
          ['b', -0.7],
          ['c', -0.9],
        ] as const)
          b[k + i].rotation.set(-C(a) * sp * f + S(m.t * 2.1 + i) * 0.08, 0, S(a) * sp * f);
      }
    },
  },
};
