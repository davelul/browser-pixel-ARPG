import type { Cls } from './gear';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { part, type PartOpts } from '../engine/util';
import { clay, type Sculpt } from './monsters/sculpt';

type G = THREE.BufferGeometry;
const W = '#ffffff';
/** Phones draw the hero a few centimetres tall, so fewer sides are enough there. */
const PHONE = matchMedia('(pointer: coarse)').matches;
export const GRAIN = PHONE ? 1.4 : 1;
const sides = (n: number, least = 6) => (PHONE ? Math.max(least, Math.round(n * 0.62)) : n);

// ------------------------------------------------------------------ simple shapes, but none with a raw edge
export const cyl = (a: number, b: number, h: number, n = 10) => {
  const N = sides(n < 8 ? 10 : 18, 8),
    c = Math.min(h * 0.16, Math.max(a, b) * 0.16, 0.012);
  // A cap that slopes in, so that rims and hems catch a line of light
  if (h < 0.015 || Math.min(a, b) < 0.015) return new THREE.CylinderGeometry(a, b, h, N, 1);
  return new THREE.LatheGeometry(
    [
      [0.0001, -h / 2],
      [b - c, -h / 2],
      [b, -h / 2 + c],
      [a, h / 2 - c],
      [a - c, h / 2],
      [0.0001, h / 2],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    N,
  );
};
export const sph = (r: number, w = 12, h = 8, t0 = 0, t1 = Math.PI) =>
  new THREE.SphereGeometry(
    r,
    sides(r > 0.07 ? Math.max(w, 22) : Math.max(w, 10), 8),
    sides(r > 0.07 ? Math.max(h, 12) : Math.max(h, 7), 5),
    0,
    Math.PI * 2,
    t0,
    t1,
  );
export const box = (x: number, y: number, z: number): G => {
  const m = Math.min(x, y, z);
  if (m < (PHONE ? 0.03 : 0.008) || Math.max(x, y, z) < 0.03) return new THREE.BoxGeometry(x, y, z);
  return new RoundedBoxGeometry(x, y, z, 1, m * 0.3);
};
export const cone = (r: number, h: number, n = 6) => {
  // Horns, feathers and spikes swell a little below the point instead of running straight
  const q: THREE.Vector2[] = [new THREE.Vector2(0.0001, -h / 2)];
  for (const [t, w] of [
    [0, 0.94],
    [0.05, 1],
    [0.35, 0.78],
    [0.7, 0.4],
    [0.92, 0.12],
    [1, 0.0001],
  ])
    q.push(new THREE.Vector2(r * w, -h / 2 + h * t));
  return new THREE.LatheGeometry(q, sides(Math.max(n, 8)));
};
export const tor = (r: number, t: number, n = 14) => new THREE.TorusGeometry(r, t, sides(8, 5), sides(Math.max(n, 26)));
/** Turned shape with a soft outline. `gap` leaves an opening at the front, in radians. */
export const lathe = (p: [number, number][], n = 14, gap = 0) => {
  let q = p.map(([x, y]) => new THREE.Vector2(x, y));
  // Drawn from the top down, a turned shape would face inwards and catch the light from the wrong side
  if (q[0].y > q[q.length - 1].y) q.reverse();
  if (q.length > 3) q = new THREE.SplineCurve(q).getPoints(q.length * (PHONE ? 2 : 3));
  for (const v of q) v.x = Math.max(0.0001, v.x);
  return new THREE.LatheGeometry(q, sides(Math.max(n, 30)), gap / 2, Math.PI * 2 - gap);
};
/** Lets cloth fall in folds that grow deeper towards the hem. */
export const folds = (g: G, n: number, deep: number, len: number) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      t = Math.min(1, Math.max(0, -y / len)),
      a = Math.atan2(x, z),
      k = 1 + deep * t * (Math.sin(a * n) * 0.65 + Math.sin(a * n * 2 + 1.3) * 0.2 + Math.sin(a * (n - 4) + 2) * 0.35);
    p.setXYZ(i, x * k, y, z * k);
  }
  g.computeVertexNormals();
  return g;
};
/** Outline cut from sheet metal, with a ground edge. */
export const sheet = (s: THREE.Shape, d: number, bevel = 0.008) =>
  new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: d * 0.35,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 1,
    curveSegments: sides(18),
  });
/** Double-edged blade from half widths up its length: ground edges, flat faces and a groove down the middle. */
export function blade(pts: [number, number][], col: string, o: PartOpts, d = 0.022, y0 = 0.1) {
  const P: number[] = [],
    E: number[] = [],
    ring = ([w, y]: [number, number]) => {
      const k = Math.min(1, w / 0.05),
        t = d * (0.45 + 0.3 * k);
      return [
        [w, y, 0, 1],
        [w * 0.62, y, t, 0],
        [w * 0.2, y, t, 0],
        [0, y, t * (1 - 0.45 * k), -0.6],
        [-w * 0.2, y, t, 0],
        [-w * 0.62, y, t, 0],
        [-w, y, 0, 1],
      ];
    },
    tri = (...v: number[][]) => {
      for (const q of v) {
        P.push(q[0], q[1] + y0, q[2]);
        E.push(q[3]);
      }
    };
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = ring(pts[i]),
      b = ring(pts[i + 1]);
    for (let j = 0; j < 6; j++) {
      tri(a[j], b[j], b[j + 1], a[j], b[j + 1], a[j + 1]);
      const m = (v: number[]) => [v[0], v[1], -v[2], v[3]];
      tri(m(a[j]), m(b[j + 1]), m(b[j]), m(a[j]), m(a[j + 1]), m(b[j + 1]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < P.length; i += 3)
    if (n.getZ(i / 3) * P[i + 2] < 0) for (let j = 0; j < 1; j++) n.setXYZ(i / 3, -n.getX(i / 3), -n.getY(i / 3), -n.getZ(i / 3));
  const q = part(g, col, o),
    c = q.attributes.aCol;
  // Bright along the edge, darker in the groove
  for (let i = 0; i < E.length; i++) {
    const k = E[i] > 0 ? 1.55 : 1 + E[i] * 0.6;
    c.setXYZ(i, Math.min(1.4, c.getX(i) * k), Math.min(1.4, c.getY(i) * k), Math.min(1.4, c.getZ(i) * k));
  }
  return q;
}

// ------------------------------------------------------------------ sculpted bodies
const made = new Map<string, G>();
/** Sculpted once in white, then painted in whatever colour is asked for. */
export const cast = (id: string, make: () => Sculpt, ao = 0.7) => {
  let g = made.get(id);
  if (!g) made.set(id, (g = make().bake({ ao })));
  return g;
};
export const paint = (g: G, col: string, o: PartOpts = {}, keep = false) => {
  const q = g.clone(),
    c = new THREE.Color(col),
    a = q.attributes.aCol,
    m = q.attributes.aMat;
  for (let i = 0; i < a.count; i++) {
    a.setXYZ(i, a.getX(i) * c.r, a.getY(i) * c.g, a.getZ(i) * c.b);
    if (!keep) m.setXYZW(i, o.metal ?? 0, o.emis ?? 0, o.pat ?? 0, o.wind ?? 0);
  }
  return q;
};
const RED = '#ffe6dc',
  DIM = '#c89a90';

export const formTorso = (cls: Cls) =>
  cast('torso' + cls, () => {
    const c = clay(0.0125 * GRAIN),
      k = 0.05;
    if (cls === 'mage')
      return c
        .limb(
          [
            [0, 0.0, 0, 0.108],
            [0, 0.14, 0.005, 0.105],
          ],
          W,
          { k },
        )
        .ball([0, 0.1, 0.035], [0.12, 0.1, 0.085], W, { k })
        .ball([0, 0.29, -0.005], [0.155, 0.16, 0.1], W, { k: 0.07 })
        .both((s, q) =>
          q
            .ball([s * 0.065, 0.335, 0.062], [0.066, 0.05, 0.034], W, {
              k: 0.035,
            })
            .limb(
              [
                [s * 0.05, 0.475, -0.012, 0.034],
                [s * 0.17, 0.415, -0.005, 0.046],
              ],
              W,
              { k: 0.05 },
            )
            .limb(
              [
                [s * 0.025, 0.415, 0.082, 0.009],
                [s * 0.15, 0.435, 0.05, 0.008],
              ],
              W,
              { k: 0.018 },
            )
            .dye([s * 0.075, 0.318, 0.1], [0.014, 0.014, 0.02], '#c07868', {
              k: 0.012,
            })
            .each(3, (i, z) =>
              z.dig([s * 0.085, 0.262 - i * 0.032, 0.112], [0.055, 0.006, 0.02], DIM, { k: 0.018, rot: [0, 0, -s * 0.25] }),
            ),
        )
        .limb(
          [
            [0, 0.44, -0.01, 0.055],
            [0, 0.55, 0.005, 0.052],
          ],
          W,
          { k: 0.045 },
        )
        .dig([0, 0.075, 0.127], [0.01, 0.013, 0.02], '#8a5048', { k: 0.012 });
    if (cls === 'archer')
      return c
        .limb(
          [
            [0, 0.0, 0, 0.128],
            [0, 0.15, 0, 0.108],
          ],
          W,
          { k },
        )
        .ball([0, 0.3, -0.012], [0.176, 0.165, 0.118], W, { k: 0.08 })
        .both((s, q) =>
          q
            .ball([s * 0.074, 0.315, 0.082], [0.074, 0.066, 0.064], W, {
              k: 0.035,
            })
            .ball([s * 0.14, 0.29, -0.04], [0.05, 0.12, 0.066], W, { k: 0.05 })
            .limb(
              [
                [s * 0.05, 0.495, -0.02, 0.042],
                [s * 0.2, 0.42, -0.01, 0.06],
              ],
              W,
              { k: 0.05 },
            )
            .limb(
              [
                [s * 0.028, 0.44, 0.088, 0.009],
                [s * 0.17, 0.455, 0.055, 0.008],
              ],
              W,
              { k: 0.02 },
            )
            .each(2, (i, z) => z.ball([s * 0.034, 0.18 - i * 0.055, 0.098], [0.03, 0.026, 0.016], W, { k: 0.018 })),
        )
        .limb(
          [
            [0, 0.46, -0.012, 0.058],
            [0, 0.56, 0.005, 0.053],
          ],
          W,
          { k: 0.05 },
        )
        .dig([0, 0.25, -0.138], [0.01, 0.2, 0.03], DIM, { k: 0.04 })
        .dig([0, 0.068, 0.122], [0.009, 0.013, 0.02], '#8a5048', { k: 0.012 });
    return (
      c
        .limb(
          [
            [0, 0.0, 0, 0.118],
            [0, 0.13, 0, 0.122],
          ],
          W,
          { k },
        )
        .ball([0, 0.29, -0.012], [0.196, 0.17, 0.125], W, { k: 0.08 })
        .both((s, q) =>
          q
            .ball([s * 0.088, 0.35, 0.082], [0.094, 0.066, 0.046], W, {
              k: 0.028,
            })
            .ball([s * 0.165, 0.27, -0.045], [0.06, 0.13, 0.07], W, { k: 0.05 })
            .limb(
              [
                [s * 0.055, 0.505, -0.02, 0.05],
                [s * 0.2, 0.42, -0.01, 0.07],
              ],
              W,
              { k: 0.05 },
            )
            .limb(
              [
                [s * 0.028, 0.435, 0.1, 0.011],
                [s * 0.17, 0.455, 0.06, 0.01],
              ],
              W,
              { k: 0.02 },
            )
            .each(3, (i, z) => z.ball([s * 0.036, 0.225 - i * 0.058, 0.112 - i * 0.003], [0.034, 0.026, 0.02], W, { k: 0.012 }))
            .each(3, (i, z) => z.ball([s * 0.125, 0.235 - i * 0.045, 0.075], [0.028, 0.016, 0.03], W, { k: 0.02, rot: [0, 0, s * 0.5] }))
            .dye([s * 0.105, 0.322, 0.132], [0.016, 0.016, 0.02], '#a8604e', {
              k: 0.012,
            }),
        )
        .limb(
          [
            [0, 0.46, -0.012, 0.072],
            [0, 0.56, 0.005, 0.066],
          ],
          W,
          { k: 0.05 },
        )
        .dig([0, 0.35, 0.145], [0.008, 0.09, 0.03], DIM, { k: 0.03 })
        .dig([0, 0.25, -0.148], [0.012, 0.2, 0.03], DIM, { k: 0.04 })
        .dig([0, 0.068, 0.126], [0.01, 0.013, 0.02], '#8a5048', { k: 0.012 })
        // an old scar, for character
        .dye([-0.11, 0.385, 0.125], [0.007, 0.062, 0.04], '#ffe0d4', {
          k: 0.008,
          rot: [0, 0, 0.8],
        })
    );
  });

/** Limbs hang down along -Y. +Z is where the joint bends out: the elbow on an arm, the knee on a leg. */
export const formUpper = (cls: Cls) =>
  cast('ua' + cls, () => {
    const t = cls === 'mage' ? 0.76 : 1;
    return clay(0.0115 * GRAIN)
      .ball([0, -0.01, 0], [0.086 * t, 0.088 * t, 0.084 * t], W, { k: 0.03 })
      .limb(
        [
          [0, -0.03, 0, 0.062 * t],
          [0, -0.27, 0, 0.046 * t],
        ],
        W,
        { k: 0.03 },
      )
      .ball([0, -0.135, -0.022 * t], [0.05 * t, 0.082, 0.046 * t], W, {
        k: 0.026,
      })
      .ball([0, -0.115, 0.022 * t], [0.052 * t, 0.09, 0.046 * t], W, {
        k: 0.03,
      })
      .ball([0, -0.28, 0.006], 0.047 * t, W, { k: 0.02 });
  });
export const formFore = (cls: Cls) =>
  cast('fa' + cls, () => {
    const t = cls === 'mage' ? 0.76 : 1;
    return clay(0.0115 * GRAIN)
      .ball([0, 0, 0.004], 0.049 * t, W, { k: 0.02 })
      .limb(
        [
          [0, 0, 0, 0.046 * t],
          [0, -0.09, 0, 0.056 * t],
          [0, -0.26, 0, 0.034 * t],
        ],
        W,
        { k: 0.03 },
      )
      .both((s, q) =>
        q.ball([s * 0.022 * t, -0.075, 0], [0.04 * t, 0.075, 0.046 * t], W, {
          k: 0.02,
        }),
      )
      .ball([0, -0.262, 0], [0.036 * t, 0.026, 0.032 * t], W, { k: 0.02 });
  });
export const formThigh = (cls: Cls) =>
  cast('th' + cls, () => {
    const t = cls === 'mage' ? 0.78 : 1;
    return clay(0.013 * GRAIN)
      .limb(
        [
          [0, 0.02, 0, 0.096 * t],
          [0, -0.18, 0.004, 0.084 * t],
          [0, -0.4, 0, 0.058 * t],
        ],
        W,
        { k: 0.03 },
      )
      .both((s, q) =>
        q
          .ball([s * 0.036 * t, -0.2, 0.034 * t], [0.05 * t, 0.15, 0.052 * t], W, { k: 0.02 })
          .ball([s * 0.034 * t, -0.3, 0.03 * t], [0.034 * t, 0.055, 0.036 * t], W, { k: 0.02 }),
      )
      .ball([0, -0.19, -0.036 * t], [0.066 * t, 0.15, 0.052 * t], W, {
        k: 0.03,
      })
      .ball([0, -0.415, 0.022 * t], [0.046 * t, 0.05, 0.042 * t], W, {
        k: 0.018,
      });
  });
export const formShin = (cls: Cls) =>
  cast('sh' + cls, () => {
    const t = cls === 'mage' ? 0.78 : 1;
    return clay(0.0125 * GRAIN)
      .limb(
        [
          [0, 0.0, 0, 0.056 * t],
          [0, -0.13, 0, 0.056 * t],
          [0, -0.36, 0, 0.037 * t],
          [0, -0.41, 0, 0.042 * t],
        ],
        W,
        { k: 0.03 },
      )
      .both((s, q) => q.ball([s * 0.026 * t, -0.125, -0.03 * t], [0.042 * t, 0.092, 0.042 * t], W, { k: 0.016 }))
      .limb(
        [
          [0, -0.03, 0.044 * t, 0.014],
          [0, -0.3, 0.026 * t, 0.012],
        ],
        W,
        { k: 0.03 },
      );
  });
export const formFoot = (cls: Cls) =>
  cast('ft' + cls, () => {
    const t = cls === 'mage' ? 0.88 : 1;
    return clay(0.0105 * GRAIN)
      .ball([0, 0.075, -0.015], [0.047 * t, 0.056, 0.05], W, { k: 0.03 })
      .ball([0, 0.028, -0.035], [0.041 * t, 0.032, 0.042], W, { k: 0.03 })
      .limb(
        [
          [0, 0.066, 0.01, 0.042 * t],
          [0, 0.034, 0.11, 0.033 * t],
        ],
        W,
        { k: 0.04 },
      )
      .ball([0, 0.027, 0.105], [0.054 * t, 0.027, 0.048], W, { k: 0.03 })
      .each(5, (i, q) =>
        q.ball([(i - 1.7) * 0.0215 * t, 0.021, 0.165 - Math.abs(i - 1) * 0.009], [i ? 0.0115 : 0.0165, 0.0145, 0.023], W, { k: 0.007 }),
      );
  });
/** A fist around a grip that runs along Y. */
export const formHand = () =>
  cast(
    'hand',
    () => {
      const c = clay(0.0085 * GRAIN)
        .slab([0, 0, -0.038], [0.036, 0.05, 0.02], 0.018, W, { k: 0.02 })
        .ball([-0.012, 0.045, -0.034], [0.034, 0.03, 0.028], W, { k: 0.02 });
      for (let i = 0; i < 4; i++) {
        const y = 0.036 - i * 0.0245,
          r = 0.0135 - (i === 3 ? 0.002 : 0),
          p: [number, number, number, number][] = [];
        for (let j = 0; j <= 4; j++) {
          const a = -2.5 - j * 0.98;
          p.push([Math.sin(a) * -0.042, y - j * 0.001, Math.cos(a) * 0.042, r]);
        }
        c.limb(p, W, { k: 0.006 });
      }
      return c.limb(
        [
          [-0.03, 0.026, -0.03, 0.019],
          [-0.046, 0.042, 0.008, 0.0155],
          [-0.018, 0.046, 0.044, 0.0135],
        ],
        W,
        { k: 0.012 },
      );
    },
    0.85,
  );
/** Boot below the ankle: instep, rounded toe cap, welt and heel. */
export const formShoe = () =>
  cast('shoe', () =>
    clay(0.0125 * GRAIN)
      .ball([0, 0.085, -0.012], [0.063, 0.062, 0.064], W, { k: 0.03 })
      .ball([0, 0.045, -0.04], [0.058, 0.044, 0.056], W, { k: 0.03 })
      .limb(
        [
          [0, 0.082, 0.02, 0.055],
          [0, 0.048, 0.13, 0.047],
        ],
        W,
        { k: 0.04 },
      )
      .ball([0, 0.045, 0.165], [0.064, 0.044, 0.072], W, { k: 0.028 })
      .dig([0, 0.09, 0.108], [0.09, 0.006, 0.012], DIM, { k: 0.016 })
      .dig([0, 0.105, 0.066], [0.09, 0.006, 0.012], DIM, { k: 0.016 }),
  );

/** The face. Painted as it is sculpted, so it is used as it comes. */
export const formHead = (cls: Cls, skin: string, hair: string) =>
  cast(
    'head' + cls,
    () => {
      const dk = '#' + new THREE.Color(skin).multiplyScalar(0.66).getHexString(),
        warm = '#' + new THREE.Color(skin).multiply(new THREE.Color(RED)).getHexString(),
        old = cls === 'mage',
        fine = cls === 'archer',
        lean = cls === 'rogue';
      const c = clay(0.0108 * GRAIN)
        .ball([0, 0.15, -0.008], [0.127, 0.138, 0.138], skin, { k: 0.03 })
        .ball(
          [0, 0.062, 0.036],
          old ? [0.088, 0.085, 0.092] : fine ? [0.088, 0.082, 0.09] : lean ? [0.091, 0.088, 0.093] : [0.1, 0.085, 0.096],
          skin,
          { k: 0.05 },
        )
        .ball(
          [0, 0.012, 0.09],
          old ? [0.034, 0.028, 0.03] : fine ? [0.034, 0.028, 0.03] : lean ? [0.038, 0.034, 0.034] : [0.05, 0.032, 0.032],
          skin,
          { k: 0.03 },
        )
        .limb(
          [
            [0, -0.06, -0.012, fine ? 0.049 : 0.06],
            [0, 0.05, -0.012, fine ? 0.05 : 0.06],
          ],
          skin,
          { k: 0.03 },
        )
        .both((s, q) =>
          q
            .dig([s * 0.052, 0.128, 0.142], [0.034, 0.024, 0.03], dk, {
              k: 0.026,
            })
            .limb(
              [
                [s * 0.014, 0.158, 0.137, 0.013],
                [s * 0.084, 0.162, 0.112, 0.012],
              ],
              skin,
              { k: 0.024 },
            )
            .ball([s * 0.066, 0.092, 0.106], [0.034, 0.026, 0.028], warm, {
              k: 0.024,
            })
            .ball([s * 0.128, 0.115, -0.006], [0.016, 0.036, 0.026], warm, {
              k: 0.012,
              rot: [0, s * 0.4, 0],
            }),
        )
        .limb(
          [
            [0, 0.146, 0.138, 0.012],
            [0, fine ? 0.102 : 0.098, old ? 0.176 : fine ? 0.157 : lean ? 0.169 : 0.164, old ? 0.0195 : fine ? 0.0125 : 0.0155],
          ],
          skin,
          { k: 0.014 },
        )
        .both((s, q) => q.ball([s * 0.015, 0.093, 0.15], 0.0125, warm, { k: 0.01 }))
        .dig([0, 0.05, 0.137], [0.036, 0.0045, 0.018], '#6a2a28', { k: 0.012 })
        .ball([0, 0.04, 0.127], [fine ? 0.024 : 0.026, fine ? 0.0115 : 0.009, 0.013], fine ? '#b8483e' : '#b86a5c', { k: 0.012 });
      if (lean)
        // someone was nearly quick enough
        c.dye([-0.062, 0.125, 0.13], [0.006, 0.062, 0.04], '#f0c0a4', {
          k: 0.006,
          rot: [0, 0, 0.28],
        });
      if (!old && !fine)
        // three days without a razor
        c.dye([0, 0.018, 0.075], [0.105, 0.045, 0.085], '#' + new THREE.Color(skin).lerp(new THREE.Color(hair), 0.42).getHexString(), {
          k: 0.045,
        });
      return c;
    },
    0.6,
  );
export const formBeard = () =>
  cast('beard', () => {
    const c = clay(0.0115 * GRAIN).ball([0, 0.018, 0.088], [0.088, 0.055, 0.058], W, { k: 0.02 });
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) / 4,
        z = 0.115 - a * a * 0.05;
      c.limb(
        [
          [a * 0.078, 0.03 - Math.abs(a) * -0.03, z, 0.021],
          [a * 0.064, -0.085, z + 0.026, 0.021],
          [a * 0.03 + Math.sin(i * 2.1) * 0.01, -0.2 + a * a * 0.09, z + 0.03 - Math.abs(a) * 0.01, 0.006],
        ],
        i % 2 ? '#dcdcdc' : W,
        { k: 0.012 },
      );
    }
    return c.both((s, q) =>
      q.limb(
        [
          [s * 0.008, 0.069, 0.166, 0.014],
          [s * 0.05, 0.058, 0.158, 0.014],
          [s * 0.088, 0.018, 0.14, 0.006],
        ],
        W,
        { k: 0.008 },
      ),
    );
  });
export const formHair = (cls: Cls, cap: boolean) =>
  cast('hair' + cls + cap, () => {
    const c = clay(0.0125 * GRAIN).ball([0, 0.17, -0.032], [0.139, 0.132, 0.137], W, { k: 0.02 });
    if (cls === 'mage') {
      // long at the neck, and up in a bun when there is no hat over it
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i - 4) * 0.36,
          x = Math.sin(a),
          z = Math.cos(a);
        c.limb(
          [
            [x * 0.128, 0.16, z * 0.128 - 0.01, 0.027],
            [x * 0.138, 0.03, z * 0.132 - 0.014, 0.025],
            [x * 0.13 + Math.sin(i * 1.7) * 0.012, -0.075 - (i % 2) * 0.03, z * 0.15 - 0.02, 0.007],
          ],
          i % 2 ? '#d8d8d8' : W,
          { k: 0.012 },
        );
      }
      if (!cap)
        c.ball([0, 0.325, -0.05], [0.056, 0.05, 0.056], W, { k: 0.012 }).ball([0, 0.289, -0.045], [0.046, 0.014, 0.046], '#6a8ad0', {
          k: 0.006,
        });
    } else if (cls === 'archer') {
      // parted at the side, and a braid down the back
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i - 4) * 0.4,
          x = Math.sin(a),
          z = Math.cos(a);
        c.limb(
          [
            [x * 0.1, 0.27, z * 0.09 - 0.02, 0.03],
            [x * 0.136, 0.16, z * 0.134 - 0.012, 0.024],
            [x * 0.1, 0.055, -0.1 + z * 0.03, 0.022],
          ],
          i % 2 ? '#d0d0d0' : W,
          { k: 0.012 },
        );
      }
      for (let i = 0; i < 7; i++)
        c.ball(
          [(i % 2 ? 1 : -1) * 0.013, 0.045 - i * 0.042, -0.142 - Math.sin(i * 0.5) * 0.014],
          [0.034 - i * 0.002, 0.03, 0.03 - i * 0.0015],
          i % 2 ? '#d0d0d0' : W,
          {
            k: 0.006,
            rot: [0, 0, i % 2 ? 0.5 : -0.5],
          },
        );
      c.ball([0, -0.255, -0.143], [0.021, 0.013, 0.021], '#5a8a4a', {
        k: 0.003,
      }).limb(
        [
          [0, -0.26, -0.143, 0.018],
          [0.004, -0.315, -0.138, 0.005],
        ],
        W,
        { k: 0.004 },
      );
      if (!cap)
        for (let i = 0; i < 5; i++)
          c.limb(
            [
              [0.05 - i * 0.012, 0.292 - i * 0.004, 0.02 + i * 0.012, 0.024],
              [-0.03 - i * 0.02, 0.272 - i * 0.014, 0.1 - i * 0.012, 0.02],
              [-0.116 - i * 0.004, 0.18 - i * 0.026, 0.07 - i * 0.014, 0.008],
            ],
            i % 2 ? '#d0d0d0' : W,
            { k: 0.012 },
          );
    } else if (cls === 'rogue' && !cap)
      // cut with a knife, by feel
      for (let i = 0; i < 19; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 19),
          x = Math.sin(a) * r,
          z = Math.cos(a) * r,
          y = 0.3 - r * r * 0.1;
        c.limb(
          [
            [x * 0.1, y - 0.02, z * 0.1 - 0.03, 0.03],
            [x * 0.135 + 0.012, y + 0.018, z * 0.135 - 0.028, 0.022],
            [x * 0.168 + 0.02, y + 0.012 - r * 0.045, z * 0.162 - 0.012, 0.005],
          ],
          i % 2 ? '#b8b8b8' : W,
          { k: 0.01 },
        );
      }
    else if (!cap)
      // swept back from the forehead in thick locks
      for (let i = 0; i < 13; i++) {
        const x = ((i * 5) % 13) / 6 - 1,
          b = i % 3;
        c.limb(
          [
            [x * 0.1, 0.24 + b * 0.012, 0.085 - Math.abs(x) * 0.05 - b * 0.055, 0.025],
            [x * 0.122, 0.305 - Math.abs(x) * 0.035 + (i % 2) * 0.012, 0.03 - b * 0.055, 0.03],
            [x * 0.15 + Math.sin(i * 2.3) * 0.02, 0.3 - Math.abs(x) * 0.08, -0.07 - b * 0.045, 0.008],
          ],
          i % 2 ? '#c8c8c8' : W,
          { k: 0.014 },
        );
      }
    else
      c.both((s, q) =>
        q.limb(
          [
            [s * 0.128, 0.14, 0.02, 0.02],
            [s * 0.132, 0.06, 0.018, 0.008],
          ],
          W,
          { k: 0.02 },
        ),
      );
    return c.dig([0, 0.105, 0.125], [0.125, 0.105, 0.088], W, { k: 0.02 });
  });
/** Breastplate and backplate, beaten to follow the body: a keel down the front, a waist, and lames across the belly. */
export const formCuirass = () =>
  cast(
    'cuirass',
    () =>
      clay(0.0145 * GRAIN)
        .limb(
          [
            [0, 0.0, 0, 0.148],
            [0, 0.14, 0, 0.158],
          ],
          W,
          { k: 0.05 },
        )
        .ball([0, 0.0, 0], [0.185, 0.05, 0.155], W, { k: 0.03 })
        .ball([0, 0.3, -0.008], [0.256, 0.2, 0.19], W, { k: 0.06 })
        .both((s, q) =>
          q
            .ball([s * 0.105, 0.345, 0.105], [0.118, 0.092, 0.085], W, {
              k: 0.05,
            })
            .limb(
              [
                [s * 0.07, 0.505, -0.01, 0.045],
                [s * 0.2, 0.44, -0.01, 0.06],
              ],
              W,
              { k: 0.05 },
            )
            .ball([s * 0.11, 0.34, -0.125], [0.105, 0.13, 0.065], W, {
              k: 0.05,
            })
            // fluting that spreads from the waist
            .each(3, (i, z) =>
              z.dig([s * (0.05 + i * 0.045), 0.3, 0.215 - i * 0.022], [0.005, 0.12, 0.028], '#8c8c8c', {
                k: 0.012,
                rot: [0, s * i * 0.25, -s * (0.1 + i * 0.13)],
              }),
            ),
        )
        .limb(
          [
            [0, 0.12, 0.15, 0.014],
            [0, 0.3, 0.206, 0.016],
            [0, 0.46, 0.15, 0.012],
          ],
          W,
          { k: 0.03 },
        )
        .each(3, (i, q) =>
          q.dig([0, 0.05 + i * 0.052, 0.0], [0.3, 0.0045, 0.3], '#7a7a7a', {
            k: 0.012,
          }),
        )
        .ball([0, 0.515, 0], [0.108, 0.022, 0.1], W, { k: 0.02 }),
    0.6,
  );
