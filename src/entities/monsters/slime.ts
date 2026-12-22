import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { merge, part, PAT, vnoise } from '../../engine/util';
import type { Soup } from '../slice';
import { B, C, cyl, fade, GL, IR, M, plate, range, RT, S, sph, TAU, tor, tube, oct, SK, CL, type G } from './base';
import { skull } from './grave';
import { shroom } from './moor';

/** How each slime departs from a plain drop. The face sits at the same place on all of them. */
const FORM: Record<string, (x: number, y: number, z: number) => [number, number, number]> = {
  green: (x, y, z) => [x * 1.02, y, z * 1.02],
  // a berry-shaped drop with a curled tip
  pink: (x, y, z) => {
    const t = Math.max(0, y - 0.62) / 0.4,
      k = 1 - t * 0.42;
    return [x * k + t * t * 0.12, y + t * t * 0.22, z * k - t * 0.04];
  },
  // tall, with a wavering top like a ghost light
  blue: (x, y, z) => {
    const t = Math.max(0, y - 0.45) / 0.55;
    return [x * (1 - t * 0.14) + S(y * 7) * 0.02, y * (1 + t * 0.16), z * (1 - t * 0.14)];
  },
  gold: (x, y, z) => [x * 1.05, y * 0.92, z * 1.05],
  core: (x, y, z) => {
    const n = 1 + (vnoise(x * 6 + 3, z * 6 + y * 5) - 0.5) * 0.12;
    return [x * n, y, z * n];
  },
  // broad, sagging, with a double chin
  king: (x, y, z) => {
    const w = 1.04 + 0.1 * Math.exp(-(((y - 0.17) / 0.13) ** 2)) - 0.05 * Math.exp(-(((y - 0.37) / 0.05) ** 2));
    return [x * w, y * 0.98, z * w];
  },
};
interface Gel {
  geo: THREE.BufferGeometry;
  soup: Soup;
  top: THREE.BufferGeometry | null;
}
const cache: Record<string, Gel> = {};
export function gel(kind: string): Gel {
  return (cache[kind] ??= make(kind));
}
function make(kind: string): Gel {
  let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(0.62, kind === 'king' ? 14 : 9);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const p = g.attributes.position,
    f = FORM[kind] ?? FORM.green;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const w = 1 + Math.max(0, -y) * 0.22 - Math.max(0, y) * 0.12,
      a = Math.atan2(z, x);
    x *= w;
    z *= w;
    y = (y < 0 ? y * 0.6 : y * 1.02) + 0.37;
    // Gel sags into lobes where it meets the ground
    const foot = Math.max(0, 1 - y / 0.26),
      lobe = 1 + foot * foot * (0.12 + 0.15 * S(a * 5 + S(a * 2) * 1.4) * S(a * 3 + 1));
    [x, y, z] = f(x * lobe, y, z * lobe);
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  const geo = g.toNonIndexed(),
    d = DECOR[kind]?.();
  return {
    geo,
    soup: {
      p: Array.from(geo.attributes.position.array),
      n: Array.from(geo.attributes.normal.array),
      c: new Array(geo.attributes.position.count).fill(0),
    },
    top: d ? merge(d) : null,
  };
}
const leaf = (l: number, w: number, col: string): G =>
  part(
    plate(
      [
        [0, 0],
        [w * 0.8, l * 0.3],
        [w, l * 0.55],
        [0, l],
        [-w, l * 0.55],
        [-w * 0.8, l * 0.3],
      ],
      0.012,
    ),
    col,
    { pat: PAT.HIDE },
  );
const coin = (x: number, y: number, z: number, rx: number, rz: number, r = 0.075): G[] => [
  part(cyl(r, r, 0.022, 14).rotateX(rx).rotateZ(rz).translate(x, y, z), '#ffd24a', M),
  part(
    tor(r * 0.72, 0.008, 12)
      .rotateX(1.571)
      .translate(0, 0.012, 0)
      .rotateX(rx)
      .rotateZ(rz)
      .translate(x, y, z),
    '#a8701a',
    M,
  ),
];
const crown = (): G[] => [
  part(cyl(0.3, 0.255, 0.15, 24, true), '#ffc83c', M),
  part(cyl(0.285, 0.24, 0.15, 24, true), '#b87a1a', M),
  part(tor(0.262, 0.026, 26).rotateX(1.571).translate(0, -0.075, 0), '#ffdc7a', M),
  part(tor(0.3, 0.018, 26).rotateX(1.571).translate(0, 0.07, 0), '#ffdc7a', M),
  part(sph(0.25, 16, 7, 0, 1.6).scale(1, 0.75, 1).translate(0, 0.0, 0), '#a81a3a', CL),
  ...range(8, (i) => {
    const a = (i / 8) * TAU,
      big = i % 2 === 0;
    return [
      part(
        plate(
          [
            [-0.085, 0],
            [0.085, 0],
            [0.03, big ? 0.13 : 0.07],
            [0, big ? 0.24 : 0.14],
            [-0.03, big ? 0.13 : 0.07],
          ],
          0.02,
        )
          .rotateX(0.16)
          .translate(0, 0.065, 0.295)
          .rotateY(a),
        '#ffc83c',
        M,
      ),
      part(sph(big ? 0.034 : 0.024, 8, 6).translate(S(a) * 0.335, big ? 0.32 : 0.215, C(a) * 0.335), big ? '#fff0c0' : '#ffdc7a', M),
      part(
        oct(big ? 0.044 : 0.03)
          .scale(1, 1.2, 0.6)
          .translate(0, 0, 0.295)
          .rotateY(a),
        big ? '#ff3058' : '#45d8ff',
        GL(1.1),
      ),
    ];
  }),
];
/** Things that have stuck to the gel, or grown on it. */
const DECOR: Record<string, () => G[]> = {
  green: () => [
    part(
      tube(
        [
          [0, 0.94, -0.02, 0.022],
          [0.01, 1.05, -0.02, 0.017],
          [0.03, 1.12, -0.01, 0.014],
        ],
        6,
      ),
      '#5a8a2a',
      RT,
    ),
    leaf(0.26, 0.075, '#8ad838').rotateX(1.1).rotateY(0.9).translate(0.03, 1.11, 0),
    leaf(0.22, 0.065, '#6cc02c').rotateX(1.2).rotateY(-1.7).translate(0.03, 1.11, 0),
    leaf(0.13, 0.04, '#b8f060').rotateX(0.3).rotateY(2.6).translate(0.03, 1.11, 0),
    ...shroom(-0.27, 0.8, -0.16, 0.13, '#e8603a', -0.6, 0.3),
    ...shroom(-0.36, 0.69, -0.02, 0.085, '#f0884a', -0.9, 0.3),
    part(
      tube(
        [
          [0.3, 0.7, -0.22, 0.026],
          [0.45, 0.82, -0.3, 0.018],
          [0.5, 0.95, -0.28, 0.01],
        ],
        6,
      ),
      '#6a4a30',
      RT,
    ),
    part(
      tube(
        [
          [0.42, 0.79, -0.28, 0.014],
          [0.53, 0.8, -0.24, 0.006],
        ],
        5,
      ),
      '#6a4a30',
      RT,
    ),
  ],
  pink: () => [
    ...range(4, (i) =>
      leaf(0.2, 0.06, i % 2 ? '#5aa83a' : '#78c848')
        .rotateX(1.25)
        .rotateY(i * 1.6 + 0.4)
        .translate(0.1, 1.17, -0.05),
    ),
    ...range(3, (i) => {
      const a = i * 2.1 + 0.5,
        x = 0.1 + S(a) * 0.09,
        z = -0.05 + C(a) * 0.09,
        y = 1.2 + i * 0.02;
      return [
        part(sph(0.07, 9, 7).translate(x, y, z), '#e0184a', SK),
        ...range(9, (k) =>
          part(
            sph(0.024, 6, 5).translate(
              x + S(k * 2.4) * 0.052 * S(0.6 + k * 0.22),
              y + C(0.6 + k * 0.22) * 0.056,
              z + C(k * 2.4) * 0.052 * S(0.6 + k * 0.22),
            ),
            k % 2 ? '#ff4a74' : '#d01848',
            SK,
          ),
        ),
      ];
    }),
  ],
  blue: () =>
    range(6, (i) => {
      const a = [0.2, 1.7, 2.6, 3.5, 4.5, 3.0][i],
        r = i === 5 ? 0.12 : 0.34,
        h = [0.24, 0.3, 0.38, 0.34, 0.28, 0.46][i],
        y = i === 5 ? 1.02 : 0.74;
      return part(
        cyl(0.004, 0.06, h, 6)
          .translate(0, h / 2 - 0.05, 0)
          .rotateX(i === 5 ? 0.2 : 0.75)
          .rotateY(a)
          .translate(S(a) * r, y, C(a) * r - 0.04),
        i % 2 ? '#c8f4ff' : '#8adcff',
        { emis: 0.55, flat: true },
      );
    }),
  gold: () => [
    ...coin(0.26, 0.79, 0.12, 0.5, -0.7, 0.095),
    ...coin(-0.24, 0.8, 0.02, -0.4, 0.6, 0.095),
    ...coin(0.05, 0.93, -0.1, -0.3, 0.1, 0.1),
    ...coin(-0.05, 0.97, -0.03, 0.4, 0.3, 0.09),
    ...coin(-0.52, 0.56, -0.08, 0.1, 1.1, 0.09),
    ...coin(0.55, 0.52, -0.02, 0.1, -1.2, 0.09),
    part(oct(0.1).scale(1, 1.3, 1).rotateZ(0.2).translate(0.07, 1.02, 0.04), '#3affb0', GL(0.7)),
    part(oct(0.065).translate(-0.34, 0.76, 0.2), '#ff4a80', GL(0.7)),
  ],
  core: () =>
    range(7, (i) => {
      const a = (i / 7) * TAU;
      return fade(
        part(
          tube(
            [
              [S(a) * 0.2, 0.84, C(a) * 0.2, 0.06],
              [S(a) * 0.3, 1.0, C(a) * 0.3, 0.035],
              [S(a) * 0.26, 1.14, C(a) * 0.26, 0.003],
            ],
            6,
          ),
          '#ff9a2a',
          SK,
        ),
        'y',
        0.86,
        1.14,
        '#fff0a0',
        1.8,
      );
    }),
  king: () => [
    ...crown().map((g) => g.rotateZ(0.12).rotateX(-0.12).translate(0.02, 1.06, -0.03)),
    // what is left of the last ones who came for him
    part(
      plate(
        [
          [-0.032, 0],
          [0.032, 0],
          [0.026, 0.52],
          [0, 0.6],
          [-0.026, 0.52],
        ],
        0.012,
      )
        .rotateZ(0.75)
        .rotateY(0.4)
        .translate(-0.34, 0.66, -0.26),
      '#c8d0e0',
      IR,
    ),
    ...[
      part(cyl(0.02, 0.02, 0.17, 7).translate(0, 0.72, 0), '#5a3426', RT),
      part(
        tube(
          [
            [-0.11, 0.6, 0, 0.016],
            [0, 0.615, 0, 0.024],
            [0.11, 0.6, 0, 0.016],
          ],
          6,
        ),
        '#d0a040',
        M,
      ),
      part(sph(0.032, 7, 6).translate(0, 0.82, 0), '#d0a040', M),
    ].map((g) => g.rotateZ(0.75).rotateY(0.4).translate(-0.34, 0.66, -0.26)),
    ...skull(0.75, '#b8ff5a', 2).map((g) => g.rotateX(-0.5).rotateY(0.9).translate(0.4, 0.62, 0.06)),
    part(
      tube(
        [
          [0.44, 0.42, -0.24, 0.03],
          [0.58, 0.52, -0.28, 0.02],
          [0.68, 0.62, -0.3, 0.032],
        ],
        6,
      ),
      '#e0d4b4',
      B,
    ),
    ...coin(-0.5, 0.45, 0.12, 0.2, 1.2, 0.06),
    ...coin(0.1, 0.9, -0.32, -0.9, 0.2, 0.06),
    ...shroom(-0.5, 0.52, -0.2, 0.12, '#e8603a', -0.9, 0.3),
    ...shroom(0.3, 0.76, -0.34, 0.1, '#f0884a', 0.6, 0.3),
  ],
};
