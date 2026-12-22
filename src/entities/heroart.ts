import * as THREE from 'three';
import type { Cls } from './gear';
import { cast, GRAIN } from './heroform';
import { clay } from './monsters/sculpt';

/**
 * The big shapes and the paint that make a hero readable from the camera in play, where the whole body is
 * about 150 pixels tall. Shapes are sculpted in white and painted by the pieces in gear.ts and gear-light.ts.
 */
type G = THREE.BufferGeometry;
/** These shapes are large and soft, so a phone gets by with fewer triangles still. */
const FINE = GRAIN > 1 ? GRAIN * 1.25 : 1.1;
const W = '#ffffff',
  LOW = '#8a8a96',
  IN = '#171320';

// ------------------------------------------------------------------ hoods
/**
 * A hood of heavy cloth: a rim that stands out around a dark opening, a crown that falls to a point behind, and
 * folds that lie over the shoulders. `deep` pulls the rim forward, `peak` is the length of the point.
 */
export const formHood = (deep: number, peak: number, mantle = true) =>
  cast(
    `hood${deep}${peak}${mantle}`,
    () => {
      const f = 0.06 + deep * 0.045,
        c = clay(0.0135 * FINE)
          .ball([0, 0.168, -0.028], [0.168, 0.176, 0.178], W, { k: 0.03 })
          .limb(
            [
              [0, 0.27, -0.1, 0.105],
              [0, 0.25, -0.19 - peak * 0.3, 0.062],
              [0, 0.17 - peak * 0.25, -0.225 - peak * 0.62, 0.018],
            ],
            W,
            { k: 0.05 },
          )
          // the rim, highest above the brow
          .limb(
            [
              [0, 0.298, f + 0.03, 0.03],
              [0.092, 0.262, f + 0.012, 0.03],
              [0.142, 0.168, f - 0.006, 0.03],
              [0.132, 0.062, f - 0.004, 0.03],
              [0.076, -0.03, f + 0.012, 0.031],
            ],
            W,
            { k: 0.03 },
          )
          .limb(
            [
              [0, 0.298, f + 0.03, 0.03],
              [-0.092, 0.262, f + 0.012, 0.03],
              [-0.142, 0.168, f - 0.006, 0.03],
              [-0.132, 0.062, f - 0.004, 0.03],
              [-0.076, -0.03, f + 0.012, 0.031],
            ],
            W,
            { k: 0.03 },
          );
      if (mantle) {
        c.ball([0, -0.035, -0.012], [0.21, 0.066, 0.165], W, { k: 0.05 }).ball([0, -0.02, 0.06], [0.14, 0.05, 0.12], W, { k: 0.04 });
        // creases that fan out over the shoulders
        for (let i = 0; i < 7; i++) {
          const a = (i - 3) * 0.72 + 0.12;
          c.dig([Math.sin(a) * 0.2, -0.035, Math.cos(a) * 0.165 - 0.012], [0.014, 0.07, 0.05], LOW, { k: 0.026, rot: [0, a, 0] });
        }
      }
      c.both((s, q) =>
        q
          .dig([s * 0.165, 0.14, -0.06], [0.03, 0.15, 0.012], LOW, {
            k: 0.03,
            rot: [0.35, 0, 0],
          })
          .dig([s * 0.1, 0.27, -0.13], [0.012, 0.012, 0.13], LOW, {
            k: 0.03,
          }),
      );
      return c.dig([0, 0.112, 0.115], [0.119, 0.152, 0.15], IN, { k: 0.02 });
    },
    0.8,
  );

// ------------------------------------------------------------------ helmets
/**
 * open  - a riveted skullcap with a brow, cheek plates and a free face
 * close - a closed helmet: a skull with a comb and a pointed visor over a dark slit
 * beast - the same visor drawn out to a snarling muzzle
 */
export const formHelm = (kind: 'open' | 'close' | 'beast') =>
  cast(
    'helm' + kind,
    () => {
      const c = clay(0.0125 * FINE)
        .ball([0, 0.178, -0.02], [0.156, 0.18, 0.176], W, { k: 0.03 })
        .limb(
          [
            [0, 0.34, 0.07, 0.014],
            [0, 0.372, -0.02, 0.017],
            [0, 0.33, -0.13, 0.015],
            [0, 0.2, -0.198, 0.012],
          ],
          W,
          { k: 0.018 },
        )
        // tail that keeps the neck covered
        .ball([0, 0.045, -0.1], [0.152, 0.06, 0.11], W, { k: 0.04 })
        .ball([0, 0.012, -0.135], [0.16, 0.022, 0.1], W, { k: 0.02 });
      if (kind === 'open')
        return c
          .limb(
            [
              [-0.158, 0.19, 0.0, 0.016],
              [-0.11, 0.222, 0.122, 0.018],
              [0, 0.232, 0.166, 0.02],
              [0.11, 0.222, 0.122, 0.018],
              [0.158, 0.19, 0.0, 0.016],
            ],
            W,
            { k: 0.012 },
          )
          .dig([0, 0.085, 0.13], [0.118, 0.135, 0.15], IN, { k: 0.018 })
          .both((s, q) =>
            q.limb(
              [
                [s * 0.142, 0.17, 0.05, 0.018],
                [s * 0.138, 0.08, 0.062, 0.022],
                [s * 0.102, -0.002, 0.082, 0.013],
              ],
              W,
              { k: 0.02 },
            ),
          );
      const n = kind === 'beast' ? 0.075 : 0.025;
      return (
        c
          // jaw and visor, drawn out to an edge down the middle
          .ball([0, 0.075, 0.03], [0.138, 0.1, 0.128], W, { k: 0.03 })
          .limb(
            [
              [-0.128, 0.13, 0.055, 0.03],
              [0, 0.108, 0.176 + n, 0.024],
              [0.128, 0.13, 0.055, 0.03],
            ],
            W,
            { k: 0.05 },
          )
          .limb(
            [
              [-0.1, 0.055, 0.08, 0.034],
              [0, 0.035, 0.158 + n * 0.8, 0.026],
              [0.1, 0.055, 0.08, 0.034],
            ],
            W,
            { k: 0.05 },
          )
          .limb(
            [
              [-0.145, 0.213, 0.04, 0.018],
              [-0.085, 0.222, 0.13, 0.02],
              [0, 0.21, 0.172, 0.022],
              [0.085, 0.222, 0.13, 0.02],
              [0.145, 0.213, 0.04, 0.018],
            ],
            W,
            { k: 0.012 },
          )
          .both((s, q) =>
            q
              .dig([s * 0.06, 0.17, 0.16], [0.078, 0.0225, 0.075], '#020204', {
                k: 0.01,
                rot: [0, s * 0.5, s * 0.16],
              })
              .each(3, (i, z) =>
                z.dig([s * (0.04 + i * 0.024), 0.062 - i * 0.004, 0.165 + n * 0.6 - i * 0.016], [0.0062, 0.026, 0.03], '#0c0d12', {
                  k: 0.006,
                }),
              ),
          )
          // neck guard
          .ball([0, -0.035, 0.005], [0.14, 0.032, 0.135], W, { k: 0.02 })
      );
    },
    0.75,
  );

// ------------------------------------------------------------------ shoulders
/**
 * Lies over the shoulder and points out from the body, which is +x for s = 1.
 * plate - three lames under a cop with a ridge and a guard towards the neck
 * hide  - the same in thick leather, softer and without the guard
 * cloth - the cap of a sleeve
 */
export const formPauldron = (kind: 'plate' | 'hide' | 'cloth', s: number) =>
  cast(
    `pauldron${kind}${s}`,
    () => {
      const c = clay(0.0125 * FINE);
      if (kind === 'cloth')
        return c
          .ball([s * 0.012, 0.0, 0], [0.108, 0.098, 0.108], W, { k: 0.03 })
          .each(4, (i, q) =>
            q.dig([s * 0.05, -0.03, (i - 1.5) * 0.058], [0.1, 0.07, 0.008], LOW, { k: 0.02, rot: [(i - 1.5) * -0.3, 0, s * 0.5] }),
          )
          .dig([s * -0.02, -0.12, 0], [0.13, 0.07, 0.13], IN, { k: 0.015 });
      const plate = kind === 'plate';
      for (let i = 2; i >= 0; i--) {
        // every lame is a wider bowl than the one above, so its lip stands out below it
        const y = -0.012 - i * 0.052,
          x = s * (0.012 + i * 0.026),
          r = 0.133 + i * 0.006;
        c.ball([x, y, 0], [r, 0.056, r], i % 2 ? '#a2a2ac' : W, { k: 0.006 });
        if (plate) c.limb(ring(x, y - 0.026, r - 0.008, 0.0085, s), W, { k: 0.005 });
        c.dig([x, y - 0.043, 0], [r + 0.03, 0.0055, r + 0.03], '#50505c', { k: 0.006 });
      }
      c.ball([s * -0.008, 0.032, 0], [0.112, 0.086, 0.116], W, { k: plate ? 0.012 : 0.03 }).limb(
        [
          [s * -0.08, 0.092, 0, 0.012],
          [s * 0.02, 0.116, 0, 0.016],
          [s * 0.115, 0.04, 0, 0.012],
        ],
        W,
        { k: 0.02 },
      );
      if (plate)
        c.limb(
          [
            [s * -0.075, 0.095, -0.07, 0.011],
            [s * -0.09, 0.15, 0.0, 0.013],
            [s * -0.075, 0.095, 0.07, 0.011],
          ],
          W,
          { k: 0.022 },
        );
      return c.dig([s * -0.01, -0.17, 0], [0.12, 0.12, 0.108], IN, { k: 0.012 });
    },
    0.75,
  );
const ring = (x: number, y: number, r: number, t: number, s: number) =>
  Array.from({ length: 9 }, (_, i): [number, number, number, number] => {
    const a = -1.95 + (i / 8) * 3.9;
    return [x + s * Math.cos(a) * r, y, Math.sin(a) * r, t];
  });

// ------------------------------------------------------------------ clothes
/** Coat, jerkin or robe above the belt: it hangs from the chest and is drawn in at the waist, with creases where it pulls. */
export const formJerkin = (cls: Cls) =>
  cast(
    'jerkin' + cls,
    () => {
      const t = cls === 'mage' ? 0.9 : 1,
        c = clay(0.0138 * FINE)
          .limb(
            [
              [0, 0.0, 0, 0.142],
              [0, 0.12, 0, 0.138],
            ],
            W,
            { k: 0.05 },
          )
          .ball([0, 0.005, 0], [0.172, 0.05, 0.142], W, { k: 0.03 })
          .ball([0, 0.3, -0.012], [0.228 * t, 0.195, 0.158], W, { k: 0.07 })
          .both((s, q) => {
            q.ball([s * 0.088 * t, cls === 'archer' ? 0.32 : 0.345, 0.092], [0.098, cls === 'archer' ? 0.078 : 0.074, 0.07], W, {
              k: 0.045,
            })
              .limb(
                [
                  [s * 0.06, 0.5, -0.012, 0.05],
                  [s * 0.2 * t, 0.43, -0.01, 0.066],
                ],
                W,
                { k: 0.05 },
              )
              .ball([s * 0.105 * t, 0.33, -0.1], [0.1, 0.13, 0.065], W, {
                k: 0.05,
              });
            // pulled towards the belt from the chest
            for (let i = 0; i < 3; i++)
              q.dig([s * (0.07 + i * 0.045), 0.14 + i * 0.035, 0.155 - i * 0.03], [0.007, 0.085, 0.022], LOW, {
                k: 0.02,
                rot: [0, s * i * 0.45, s * (0.35 + i * 0.12)],
              });
            q.dig([s * 0.1, 0.2, -0.165], [0.008, 0.13, 0.024], LOW, {
              k: 0.022,
              rot: [0, 0, s * 0.2],
            });
          })
          .dig([0, 0.2, -0.176], [0.01, 0.2, 0.026], LOW, { k: 0.03 })
          .ball([0, 0.512, 0], [0.094, 0.024, 0.086], W, { k: 0.02 });
      return c;
    },
    0.75,
  );
/** Sleeve for the upper arm and for the forearm, creased at the elbow. */
export const formSleeve = (fore: boolean) =>
  cast('sleeve' + fore, () => {
    const c = clay(0.0125 * FINE);
    if (fore)
      return c
        .limb(
          [
            [0, 0.0, -0.004, 0.064],
            [0, -0.1, 0, 0.066],
            [0, -0.24, 0, 0.052],
          ],
          W,
          { k: 0.03 },
        )
        .each(3, (i, q) =>
          q.dig([0, -0.035 - i * 0.05, 0.03], [0.085, 0.005, 0.052], LOW, {
            k: 0.018,
            rot: [i % 2 ? 0.35 : -0.3, 0, i % 2 ? 0.3 : -0.25],
          }),
        );
    return c
      .ball([0, -0.005, 0], [0.093, 0.09, 0.092], W, { k: 0.03 })
      .limb(
        [
          [0, -0.03, 0, 0.081],
          [0, -0.18, 0, 0.07],
          [0, -0.285, 0, 0.066],
        ],
        W,
        { k: 0.03 },
      )
      .each(4, (i, q) =>
        q.dig([0, -0.09 - i * 0.052, 0.02], [0.094, 0.005, 0.068], LOW, {
          k: 0.02,
          rot: [i % 2 ? 0.4 : -0.35, 0, i % 2 ? -0.3 : 0.35],
        }),
      );
  });
/** Trouser leg above and below the knee, loose enough to fold into the boot. */
export const formTrouser = (shin: boolean) =>
  cast('trouser' + shin, () => {
    const c = clay(0.0135 * FINE);
    if (shin)
      return c
        .limb(
          [
            [0, 0.0, 0.004, 0.081],
            [0, -0.12, -0.006, 0.082],
            [0, -0.38, 0, 0.06],
          ],
          W,
          { k: 0.03 },
        )
        .each(3, (i, q) =>
          q.dig([0, -0.09 - i * 0.065, 0.02], [0.1, 0.005, 0.071], LOW, {
            k: 0.024,
            rot: [i % 2 ? 0.35 : -0.3, 0, i % 2 ? 0.25 : -0.3],
          }),
        );
    return c
      .limb(
        [
          [0, 0.02, 0, 0.108],
          [0, -0.17, 0.004, 0.101],
          [0, -0.41, 0.004, 0.08],
        ],
        W,
        { k: 0.03 },
      )
      .ball([0, -0.41, 0.02], [0.08, 0.06, 0.076], W, { k: 0.03 })
      .each(2, (i, q) =>
        q.dig([0, -0.04 - i * 0.055, 0.05], [0.12, 0.0055, 0.08], LOW, {
          k: 0.026,
          rot: [0.2, 0, i ? 0.4 : 0.25],
        }),
      )
      .each(2, (i, q) =>
        q.dig([0, -0.31 - i * 0.055, 0.04], [0.1, 0.005, 0.069], LOW, {
          k: 0.024,
          rot: [i ? -0.25 : 0.2, 0, i ? 0.22 : -0.28],
        }),
      );
  });

// ------------------------------------------------------------------ paint
/** Where one piece goes under another, it lies in shade: [from, to] in height, and how dark it gets at `to`. */
const UNDER: Record<string, [number, number, number][]> = {
  torso: [
    [0.44, 0.53, 0.7],
    [0.12, 0.0, 0.72],
  ],
  hips: [[-0.1, -0.7, 0.74]],
  head: [[0.06, -0.08, 0.72]],
  ua: [
    [-0.1, 0.02, 0.62],
    [-0.2, -0.3, 0.86],
  ],
  fa: [[-0.05, 0.03, 0.8]],
  th: [
    [-0.13, 0.03, 0.55],
    [-0.2, -0.42, 0.88],
  ],
  sh: [[-0.05, -0.42, 0.76]],
  ft: [[0.12, 0.0, 0.62]],
};
/** Eyes should go to the head and the hands first, so the light falls off towards the feet. */
const VALUE: Record<string, number> = {
  head: 1.1,
  h: 1.06,
  p: 1.06,
  torso: 1,
  ua: 0.98,
  fa: 1,
  hips: 0.95,
  th: 0.88,
  sh: 0.86,
  ft: 0.8,
};
const COOL = new THREE.Color(0.8, 0.84, 1.12),
  WARM = new THREE.Color(1.07, 1.0, 0.9);
/**
 * Paints light and shade into a finished part, the way a figure is painted: tops warm and pale, undersides cool and
 * deep, and dark where it goes under its neighbour. It is done once per outfit and costs nothing in play.
 */
export function shadeIn(part: string, g: G) {
  const key = part in UNDER || part in VALUE ? part : part.replace(/[LR]$/, ''),
    under = UNDER[key] ?? [],
    val = VALUE[key];
  if (val === undefined) return g;
  const { position: p, normal: n, aCol: c, aMat: m } = g.attributes,
    t = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    if (m.getY(i) > 0.25) continue;
    const y = p.getY(i),
      metal = m.getX(i),
      up = Math.min(1, Math.max(0, n.getY(i) * 0.5 + 0.5)),
      // plate answers to the light by itself, so it needs less
      deep = metal > 0.5 ? 0.72 : 0.76;
    let k = val * (deep + (1.26 - deep) * up);
    for (const [a, b, low] of under) k *= 1 - (1 - low) * Math.min(1, Math.max(0, (y - a) / (b - a)));
    // Pale steel, linen and skin wash out in the sun, so the light end of the scale is pressed together
    const lum = c.getX(i) * 0.3 + c.getY(i) * 0.55 + c.getZ(i) * 0.15,
      top = metal > 0.5 ? 0.2 : 0.3;
    if (lum > top) k *= (top + (lum - top) * (metal > 0.5 ? 0.42 : 0.62)) / lum;
    t.copy(COOL).lerp(WARM, up).multiplyScalar(k);
    c.setXYZ(i, c.getX(i) * t.r, c.getY(i) * t.g, c.getZ(i) * t.b);
  }
  return g;
}
/** The inside of a skirt or a coat: the same cloth a little further in, and in shade. */
export function lining(g: G) {
  const q = g.clone().scale(0.965, 1, 0.965),
    { aCol: c, aMat: m } = q.attributes;
  for (let i = 0; i < c.count; i++) {
    c.setXYZ(i, c.getX(i) * 0.3, c.getY(i) * 0.3, c.getZ(i) * 0.36);
    m.setY(i, 0);
  }
  return q;
}
/** Colour of the house, for plain pieces that would otherwise be one shade of brown from top to toe. */
export const HOUSE: Record<Cls, string> = {
  knight: '#a8262e',
  mage: '#3c5cb4',
  rogue: '#8e2440',
  archer: '#4f8a34',
};
