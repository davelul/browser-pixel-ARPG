import * as THREE from 'three';
import { part, PAT, roughen, type PartOpts } from '../engine/util';
import { feather } from './gear-arms';
import type { Look } from './gear';
import { B, body, BONE, C, dark, fur, GC, gem, H, LE, lit, M, mix, oct, P, ringY, SKIN, type G } from './gearkit';
import { box, cone, cyl, folds, formFore, formHand, formShoe, formUpper, lathe, paint, sheet, sph, tor } from './heroform';

/**
 * Light armor for the rogue and the archer, one shape per family like the rest of the gear. The rogue is
 * dark, close-fitting and lopsided; the archer is loose, layered and made of things from the forest.
 */
export type Light = 'rogue' | 'archer';
const F: PartOpts = { pat: PAT.FEATHER },
  SC: PartOpts = { pat: PAT.SCALE },
  BR: PartOpts = { pat: PAT.BARK };
const STRAW = '#d8bc68';
/** Tanned hide in the colour of the family or the set. */
const hide = (L: Look) => mix(L.metal, '#5a3a1c', 0.5);
/** A ring of things that hang or stand, such as feathers, leaves and straw. */
const row = (n: number, make: (i: number) => G, r: number, y: number, tilt: number, squash = 0.84, from = 0, to = 6.283) =>
  Array.from({ length: n }, (_, i) =>
    make(i)
      .rotateX(tilt)
      .translate(0, 0, r)
      .rotateY(from + ((to - from) * (i + 0.5)) / n)
      .scale(1, 1, squash)
      .translate(0, y, 0),
  );
const straw = (len: number) => (i: number) =>
  part(cone(0.011, len * (0.8 + (i % 3) * 0.2), 4).translate(0, len / 2, 0), i % 2 ? STRAW : '#b8964a', C);
const leaf = (len: number, w: number, a: string, b: string) => (i: number) =>
  part(
    cone(w, len, 6)
      .scale(1, 1, 0.2)
      .translate(0, len / 2, 0),
    i % 2 ? a : b,
    C,
  );
const plume = (len: number, w: number, a: string, b: string) => (i: number) => feather(len * (i % 2 ? 1 : 0.86), w, i % 2 ? a : b, F);
/** Tail feathers of a bird on fire. Every third one glows. */
const flame = (L: Look, len: number, w: number) => (i: number) =>
  i % 3 === 1
    ? lit(
        cone(w * 0.8, len, 6)
          .scale(1, 1, 0.22)
          .translate(0, len / 2, 0),
        L,
        1.1,
      )
    : feather(len * (i % 2 ? 1 : 0.85), w, i % 2 ? mix(L.metal, L.ember ?? L.glow, 0.45) : L.cloth, { pat: PAT.FEATHER, emis: 0.18 });
const crescent = (r: number, d: number, col: string, o: PartOpts) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0.6, 5.68, false);
  s.absarc(r * 0.42, 0, r * 0.78, 5.3, 0.98, true);
  return part(sheet(s, d, 0.006).translate(0, 0, -d / 2), col, o);
};

// ------------------------------------------------------------------ head
/** A hood that is open in front, with a soft peak behind. */
function hood(g: G[], col: string, o: PartOpts, deep = 0, peak = 0.12) {
  g.push(
    part(
      sph(0.19 + deep * 0.012, 20, 12, 0, 2.0)
        .scale(0.98, 1.12, 1.06)
        .rotateX(-0.42 + deep * 0.16)
        .translate(0, 0.145, -0.03 + deep * 0.014),
      col,
      o,
    ),
    part(
      cone(0.085, 0.13 + peak, 8)
        .rotateX(-1.15)
        .translate(0, 0.27, -0.17 - peak * 0.4),
      col,
      o,
    ),
    part(roughen(tor(0.132, 0.042, 18).rotateX(1.571), 0.18, 8, 3).translate(0, -0.03, -0.012), dark(col, 0.78), o),
    // a rolled edge around the face
    part(
      new THREE.TorusGeometry(0.147, 0.016, 7, 26, 3.7)
        .rotateZ(-0.28)
        .scale(1, 1.14, 1)
        .rotateX(-0.2)
        .translate(0, 0.15, 0.075 + deep * 0.03),
      dark(col, 0.7),
      o,
    ),
  );
}
function mask(g: G[], col: string, o: PartOpts) {
  g.push(
    part(
      lathe(
        [
          [0.098, -0.035],
          [0.124, 0.02],
          [0.132, 0.07],
          [0.128, 0.108],
        ],
        20,
      )
        .scale(0.94, 1, 1.12)
        .translate(0, 0, 0.0),
      col,
      o,
    ),
  );
}
const gaze = (g: G[], col: string, e = 1.9) => {
  for (const s of [-1, 1])
    g.push(
      part(
        sph(0.0165, 8, 6)
          .scale(1.35, 0.62, 0.7)
          .rotateZ(s * 0.25)
          .translate(s * 0.049, 0.131, 0.1385),
        col,
        { emis: e },
      ),
    );
};
export function lightHead(L: Look, cls: Light, under: (h: 'full' | 'cap' | 'none') => G[]): G[] {
  const g: G[] = [],
    v = L.v,
    c = L.cloth,
    eye = L.rar ? L.glow : (L.ember ?? '#ffffff');
  if (v < 0) return under('full');
  if (cls === 'rogue') {
    if (v === 0) {
      // a sock with two holes, pulled down to the chin
      g.push(
        ...under('none'),
        part(sph(0.158, 20, 13, 0, 2.35).scale(0.93, 1.2, 1.03).translate(0, 0.13, 0), '#8a8078', C),
        part(cyl(0.045, 0.06, 0.12, 9).rotateX(-0.6).translate(0, 0.33, -0.05), '#8a8078', C),
        part(sph(0.05, 9, 7).translate(0, 0.385, -0.085), '#c86a5a', C),
        part(ringY(0.145, 0.02, 0.005), '#c86a5a', C),
        part(ringY(0.152, 0.012, 0.05), '#e8e0d4', C),
      );
      for (const s of [-1, 1])
        g.push(
          part(
            sph(0.031, 12, 8)
              .scale(1.1, 1, 0.5)
              .translate(s * 0.05, 0.13, 0.143),
            '#dc9f78',
          ),
          part(sph(0.019, 10, 7).translate(s * 0.05, 0.13, 0.152), '#e4ded4'),
          part(sph(0.01, 8, 6).translate(s * 0.05, 0.13, 0.168), '#2a2018'),
        );
      if (L.rar) g.push(gem(oct(0.022).translate(0, 0.24, 0.15), L));
      return g;
    }
    g.push(...under(v === 1 ? 'cap' : 'none'));
    if (v === 1) {
      hood(g, L.metal, H, 0, 0.02);
      g.push(part(box(0.022, 0.02, 0.26).translate(0, 0.352, -0.03).rotateX(-0.06), dark(L.metal), H));
    } else if (v === 2) {
      hood(g, c, C, 0.6, 0.1);
      mask(g, dark(c, 0.7), C);
    } else if (v === 3) {
      // the guild wears a face that belongs to nobody
      hood(g, c, C, 0.8, 0.14);
      g.push(
        part(sph(0.138, 20, 13, 0.35, 2.0).scale(0.93, 1.16, 1.08).translate(0, 0.12, 0.012), '#d8d0c4', { metal: 0.25 }),
        part(cone(0.016, 0.06, 5).rotateX(1.9).translate(0, 0.1, 0.165), '#c8c0b4', { metal: 0.25 }),
        part(new THREE.TorusGeometry(0.036, 0.004, 5, 14, 2.2).rotateZ(3.61).translate(0, 0.085, 0.158), '#3a1e30'),
      );
      for (const s of [-1, 1])
        g.push(
          part(
            sph(0.026, 10, 7)
              .scale(1.3, 0.6, 0.5)
              .rotateZ(s * 0.3)
              .translate(s * 0.05, 0.133, 0.145),
            '#0c0810',
          ),
          part(box(0.005, 0.05, 0.008).translate(s * 0.052, 0.085, 0.15), L.trim, M),
        );
      gaze(g, eye, 1.7);
      g.push(
        part(
          new THREE.TorusGeometry(0.15, 0.008, 6, 26, 3.7).rotateZ(-0.28).scale(1, 1.14, 1).rotateX(-0.2).translate(0, 0.15, 0.108),
          L.trim,
          M,
        ),
      );
    } else if (v === 4) {
      hood(g, L.cloth, F, 0.9, 0.08);
      g.push(
        part(cone(0.062, 0.24, 8).scale(1, 1, 0.8).rotateX(1.95).translate(0, 0.055, 0.205), '#2a303c', { metal: 0.6 }),
        part(box(0.2, 0.05, 0.05).translate(0, 0.128, 0.115), '#0a0c14'),
        ...row(9, plume(0.17, 0.035, L.cloth, L.metal), 0.12, 0.27, -0.9, 1.05, 1.9, 4.4),
        ...row(7, plume(0.15, 0.03, L.metal, L.cloth), 0.09, 0.34, -0.75, 1.05, 2.1, 4.2),
      );
      gaze(g, eye);
    } else if (v === 5) {
      hood(g, L.cloth, SC, 0.9, 0.05);
      mask(g, L.cloth, SC);
      // the flared neck of an adder
      for (const s of [-1, 1])
        g.push(
          part(
            sph(0.12, 14, 10)
              .scale(0.62, 1.15, 0.22)
              .rotateZ(s * 0.35)
              .translate(s * 0.165, 0.13, -0.075),
            L.metal,
            SC,
          ),
          lit(
            sph(0.034, 9, 7)
              .scale(1, 1.4, 0.4)
              .translate(s * 0.185, 0.15, -0.048),
            L,
            0.9,
          ),
          part(
            cone(0.013, 0.075, 6)
              .rotateX(Math.PI)
              .translate(s * 0.045, 0.245, 0.178),
            '#f0e8cc',
            B,
          ),
        );
      g.push(part(box(0.034, 0.12, 0.02).rotateX(-0.6).translate(0, 0.33, 0.09), L.trim, SC));
      gaze(g, eye);
    } else {
      hood(g, c, C, 1, 0.2);
      mask(g, '#0c0a1c', C);
      g.push(
        crescent(0.12, 0.018, L.metal, M).rotateZ(1.571).translate(0, 0.37, 0.09),
        lit(crescent(0.1, 0.026, '#fff', {}).rotateZ(1.571).scale(1, 1, 1).translate(0, 0.372, 0.09), L, 0.9),
        part(
          new THREE.TorusGeometry(0.152, 0.009, 6, 26, 3.7).rotateZ(-0.28).scale(1, 1.14, 1).rotateX(-0.2).translate(0, 0.15, 0.114),
          L.metal,
          M,
        ),
      );
      for (let i = 0; i < 6; i++)
        g.push(
          lit(
            oct(0.011 + (i % 2) * 0.005, 1.4)
              .translate(0, 0.16 + (i % 3) * 0.06, 0.185)
              .rotateY(1.2 + i * 0.75),
            L,
            1.7,
          ),
        );
      gaze(g, eye, 2.2);
    }
    if (v < 4) g.push(gem(oct(0.024).translate(0, 0.33, 0.125), L));
    return g;
  }
  // archer
  if (v === 0) {
    g.push(
      ...under('cap'),
      part(
        roughen(cyl(0.31, 0.33, 0.028, 26), 0.09, 13, 4)
          .rotateX(-0.09)
          .translate(0, 0.232, 0),
        STRAW,
        C,
      ),
      part(
        lathe(
          [
            [0.17, 0],
            [0.165, 0.09],
            [0.13, 0.15],
            [0.03, 0.165],
          ],
          18,
        )
          .rotateX(-0.09)
          .translate(0, 0.235, -0.004),
        '#c8a850',
        C,
      ),
      part(cyl(0.172, 0.174, 0.035, 18).rotateX(-0.09).translate(0, 0.262, 0), '#94453e', C),
      ...row(12, straw(0.09), 0.29, 0.22, 1.5, 1),
    );
  } else if (v === 1) {
    // a peaked cap with one feather, as in all the best stories
    g.push(
      ...under('cap'),
      part(sph(0.172, 20, 9, 0, 1.6).scale(0.96, 0.85, 1.12).rotateX(-0.12).translate(0, 0.215, -0.01), c, C),
      part(cone(0.15, 0.3, 12).scale(1, 1, 0.32).rotateX(1.571).translate(0, 0.222, 0.15), dark(c, 0.85), C),
      part(cyl(0.174, 0.178, 0.045, 20).scale(0.96, 1, 1.12).rotateX(-0.12).translate(0, 0.218, -0.008), dark(c, 0.7), C),
      feather(0.3, 0.028, '#c8483a').rotateX(-0.75).rotateZ(-0.2).translate(0.155, 0.25, -0.02),
    );
  } else if (v === 2) {
    g.push(...under('cap'));
    hood(g, c, C, 0.4, 0.18);
    g.push(...row(11, leaf(0.12, 0.035, '#3f7a3a', '#6a8a34'), 0.12, -0.0, 2.2, 1, 0.5, 5.8));
  } else if (v === 3) {
    g.push(
      ...under('cap'),
      part(
        roughen(cyl(0.3, 0.29, 0.024, 28).scale(1, 1, 1.08), 0.05, 5, 2)
          .rotateZ(0.12)
          .translate(0, 0.226, 0),
        c,
        H,
      ),
      part(sph(0.17, 20, 9, 0, 1.6).scale(0.97, 1.0, 1.04).rotateX(-0.06).translate(0, 0.225, -0.005), dark(c, 0.9), H),
      part(cyl(0.174, 0.177, 0.034, 20).scale(0.97, 1, 1.04).translate(0, 0.25, -0.004), L.trim, M),
      feather(0.4, 0.036, '#f0e6d4').rotateX(-1.05).translate(0.16, 0.27, 0.03),
      feather(0.33, 0.032, '#a06a3c').rotateX(-0.8).translate(0.17, 0.27, 0.0),
      feather(0.26, 0.028, '#5a3420').rotateX(-0.55).translate(0.178, 0.27, -0.03),
    );
  } else if (v === 4) {
    g.push(...under('cap'));
    hood(g, hide(L), H, 0.3, 0.06);
    const an = '#e4d8b8';
    for (const s of [-1, 1]) {
      const p: [number, number, number, number][] = [
        [0.09, 0.31, 0.02, 0.35],
        [0.155, 0.42, -0.005, 0.6],
        [0.21, 0.54, -0.02, 0.15],
        [0.225, 0.65, 0.0, -0.1],
      ];
      p.forEach(([x, y, z, a], i) =>
        g.push(
          part(
            cyl(0.02 - i * 0.004, 0.025 - i * 0.004, 0.15, 8)
              .rotateZ(-s * a)
              .translate(s * x, y, z),
            an,
            B,
          ),
        ),
      );
      for (const [x, y, a, l] of [
        [0.13, 0.4, -0.4, 0.13],
        [0.2, 0.5, 1.2, 0.14],
        [0.225, 0.6, 0.9, 0.12],
        [0.19, 0.5, -0.4, 0.13],
      ])
        g.push(
          part(
            cone(0.014, l, 7)
              .translate(0, l / 2, 0)
              .rotateZ(-s * a)
              .rotateX(0.4)
              .translate(s * x, y, 0),
            an,
            B,
          ),
        );
      g.push(
        part(
          cone(0.04, 0.13, 7)
            .scale(1, 1, 0.45)
            .rotateZ(-s * 1.3)
            .translate(s * 0.2, 0.22, -0.02),
          hide(L),
          H,
        ),
      );
    }
    g.push(fur(0.14, 0.05, -0.03, '#c8b490', 4));
  } else if (v === 5) {
    g.push(
      ...under('cap'),
      part(cyl(0.166, 0.158, 0.06, 20).scale(0.96, 1, 1.05).translate(0, 0.205, 0), L.metal, M),
      part(cone(0.05, 0.13, 6).scale(1, 1, 0.5).rotateX(0.35).translate(0, 0.24, 0.17), L.trim, M),
      ...row(13, flame(L, 0.3, 0.042), 0.13, 0.22, -0.42, 1.05, 1.5, 4.8),
      ...row(7, flame(L, 0.4, 0.04), 0.06, 0.26, -0.55, 1.05, 2.0, 4.3),
    );
  } else {
    g.push(
      ...under('full'),
      part(ringY(0.163, 0.013, 0.215).scale(0.96, 1, 1.05), L.metal, M),
      ...Array.from({ length: 9 }, (_, i) => {
        const a = (i - 4) * 0.33,
          l = 0.3 - Math.abs(i - 4) * 0.035;
        return lit(
          cone(0.017, l, 6)
            .scale(1, 1, 0.5)
            .translate(0, 0.17 + l / 2, 0)
            .rotateZ(-a)
            .translate(0, 0.13, -0.085),
          L,
          i % 2 ? 1.5 : 0.8,
        );
      }),
      lit(new THREE.TorusGeometry(0.29, 0.007, 6, 34, 2.7).rotateZ(0.22).translate(0, 0.13, -0.09), L, 1.4),
    );
  }
  g.push(
    gem(
      oct(0.028).translate(
        0,
        v === 1 ? 0.24 : v === 0 || v === 3 ? 0.27 : v === 2 || v === 4 ? 0.315 : 0.22,
        v >= 5 ? 0.185 : v === 2 || v === 4 ? 0.13 : 0.19,
      ),
      L,
    ),
  );
  return g;
}

// ------------------------------------------------------------------ body
/** Arrows on the back, slanting over the right shoulder. */
function quiver(L: Look): G[] {
  const v = Math.max(0, L.v),
    skin = ['#a08a5a', '#6a4426', '#5a4a30', '#7a3a24', hide(L), '#3a1816', '#123a44'][v],
    g: G[] = [
      part(cyl(0.066, 0.054, 0.44, 12), skin, v === 0 ? C : v === 2 ? BR : H),
      part(cyl(0.071, 0.071, 0.04, 12).translate(0, 0.2, 0), v < 2 ? dark(skin, 0.7) : L.trim, v < 2 ? H : M),
      part(cyl(0.062, 0.05, 0.05, 12).translate(0, -0.2, 0), v < 2 ? dark(skin, 0.7) : L.trim, v < 2 ? H : M),
    ],
    fl = v === 5 ? '#ff7a2a' : v === 6 ? '#5affc8' : v === 0 ? '#c8a850' : v === 3 ? '#f0e6d4' : '#d85a44';
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      x = Math.sin(a) * 0.034,
      z = Math.cos(a) * 0.034,
      y = 0.28 + (i % 3) * 0.025;
    g.push(part(cyl(0.006, 0.006, 0.2, 5).translate(x, y - 0.04, z), '#b08a58', P));
    for (const r of [0, 1.571])
      g.push(
        part(
          box(0.034, 0.075, 0.005)
            .rotateY(r + a)
            .translate(x, y + 0.03, z),
          i % 3 ? fl : '#f0ead8',
          v >= 5 ? { emis: 0.7 } : F,
        ),
      );
  }
  return g.map((q) => q.rotateZ(-0.48).rotateX(-0.1).translate(0.05, 0.3, -0.245));
}
export function lightChest(L: Look, cls: Light): { torso: G[]; hips: G[]; ua: G[]; fa: G[] } {
  const g: G[] = [],
    h: G[] = [],
    ua: G[] = [],
    fa: G[] = [],
    v = L.v,
    c = L.cloth,
    d = dark(c, 0.65),
    m = L.metal,
    skin = SKIN[cls];
  g.push(body(cyl(0.066, 0.075, 0.08, 9).translate(0, 0.53, 0), dark(skin, 0.88)));
  const shell = (col: string, o: PartOpts, k = 1) =>
      g.push(
        part(
          lathe(
            [
              [0.158 * k, 0],
              [0.166 * k, 0.09],
              [0.222 * k, 0.24],
              [0.244 * k, 0.35],
              [0.205 * k, 0.455],
              [0.095, 0.525],
            ],
            26,
          ).scale(1, 1, 0.78),
          col,
          o,
        ),
      ),
    sleeve = (col: string, o: PartOpts, long: boolean, puff = 0) => {
      ua.push(
        part(cyl(0.082 + puff, 0.066 + puff * 0.7, 0.3, 11).translate(0, -0.14, 0), col, o),
        part(sph(0.092 + puff * 0.6, 12, 9), col, o),
      );
      if (long) fa.push(part(cyl(0.063 + puff * 0.6, 0.056, 0.22, 11).translate(0, -0.11, 0), col, o));
      else fa.push(body(formFore(cls), skin));
    },
    bareArms = (col: string, o: PartOpts) => {
      ua.push(body(formUpper(cls), skin), part(sph(0.099, 14, 9, 0, 1.6), col, o), part(ringY(0.098, 0.011, 0.0), dark(col, 0.7), o));
    },
    /** Tails of the coat. `gap` opens it in front. */
    skirt = (len: number, w: number, gap: number, col: string, o: PartOpts, hem?: string, ho: PartOpts = GC) => {
      h.push(
        part(
          folds(
            lathe(
              [
                [0.168, 0.09],
                [0.182, 0.0],
                [0.19 + w * 0.5, -len * 0.5],
                [0.19 + w, -len],
              ],
              48,
              gap,
            ),
            7,
            0.07,
            len,
          ).scale(1, 1, 0.86),
          col,
          o,
        ),
      );
      if (hem)
        h.push(
          part(
            folds(
              lathe(
                [
                  [0.192 + w * 0.92, -len + 0.03],
                  [0.197 + w, -len],
                ],
                48,
                gap,
              ),
              7,
              0.07,
              len,
            ).scale(1, 1, 0.86),
            hem,
            ho,
          ),
        );
    },
    belt = (col = LE, buckle = L.trim) =>
      h.push(
        part(cyl(0.186, 0.19, 0.055, 18).scale(1, 1, 0.86).translate(0, 0.05, 0), col, H),
        part(box(0.07, 0.07, 0.03).translate(0, 0.05, 0.166), buckle, M),
      ),
    /** A strap from one shoulder to the other hip. */
    strap = (s: number, col: string, o = H, w = 0.045) => {
      for (const q of [1, -1])
        g.push(
          part(
            box(w, 0.5, 0.022)
              .rotateZ(s * 0.62)
              .rotateX(q * 0.04)
              .translate(s * -0.01, 0.265, q * 0.187),
            col,
            o,
          ),
        );
    },
    pouch = (a: number, col = LE, s = 1) =>
      h.push(
        part(
          box(0.085 * s, 0.095 * s, 0.05)
            .translate(0, -0.005, 0.185)
            .rotateY(a)
            .scale(1, 1, 0.9),
          col,
          H,
        ),
        part(
          box(0.089 * s, 0.035 * s, 0.056)
            .translate(0, 0.03, 0.186)
            .rotateY(a)
            .scale(1, 1, 0.9),
          dark(col, 0.75),
          H,
        ),
      ),
    lace = (col: string, n = 4) => {
      for (let i = 0; i < n; i++)
        for (const s of [-1, 1])
          g.push(
            part(
              box(0.085, 0.01, 0.012)
                .rotateZ(s * 0.5)
                .translate(0, 0.15 + i * 0.07, 0.172 + Math.sin(i * 0.8) * 0.022),
              col,
              H,
            ),
          );
    },
    collar = (col: string, o: PartOpts, high = 0.09, r = 0.125) =>
      g.push(
        part(
          lathe(
            [
              [r * 0.98, 0.46],
              [r * 1.02, 0.5],
              [r * 1.22, 0.5 + high],
            ],
            24,
            1.3,
          ).rotateY(0),
          col,
          o,
        ),
      );
  if (cls === 'rogue') {
    const knives = (n: number) => {
      for (let i = 0; i < n; i++) {
        const t = i / Math.max(1, n - 1) - 0.5;
        g.push(
          part(
            cyl(0.01, 0.01, 0.055, 6)
              .rotateZ(-0.95)
              .translate(0.012 - t * 0.2, 0.3 + t * 0.27, 0.212),
            '#2a2430',
            H,
          ),
          part(
            box(0.055, 0.02, 0.018)
              .rotateZ(0.62)
              .translate(-0.022 - t * 0.2, 0.275 + t * 0.27, 0.208),
            L.trim,
            M,
          ),
        );
      }
    };
    if (v === 0) {
      // somebody's vest
      shell('#b8aa98', C, 0.94);
      bareArms('#b8aa98', C);
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            tor([0.172, 0.206, 0.232, 0.222][i], 0.009, 26)
              .rotateX(1.571)
              .scale(1, 1, 0.79)
              .translate(0, 0.1 + i * 0.1, 0),
            i % 2 ? '#94604e' : c,
            C,
          ),
        );
      g.push(
        part(box(0.1, 0.1, 0.016).rotateZ(0.25).translate(-0.08, 0.2, 0.166), '#6a7a5a', C),
        part(ringY(0.11, 0.018, 0.505), '#94604e', C),
      );
      h.push(part(cyl(0.18, 0.186, 0.07, 18).scale(1, 1, 0.84).translate(0, 0.05, 0), '#94604e', C));
      if (L.rar) g.push(gem(oct(0.03).translate(0, 0.42, 0.165), L));
    } else if (v === 1) {
      shell(m, H);
      sleeve(c, C, false);
      lace(L.trim);
      strap(1, dark(m, 0.6));
      belt();
      pouch(0.9);
      pouch(-1.0, dark(m, 1.2), 0.85);
      skirt(0.14, 0.03, 0.7, m, H);
      g.push(part(ringY(0.112, 0.026, 0.5), c, C), gem(sph(0.026, 9, 7).translate(0.05, 0.36, 0.195), L));
    } else if (v === 2) {
      shell(c, C);
      sleeve(c, C, true);
      strap(1, '#20222c');
      strap(-1, '#20222c');
      belt('#20222c');
      pouch(0.95, '#2c2a34');
      skirt(0.26, 0.05, 0.9, c, C, d, C);
      collar(d, C, 0.05);
      knives(3);
      g.push(gem(sph(0.03, 9, 7).scale(1, 1, 0.6).translate(0, 0.27, 0.21), L));
    } else if (v === 3) {
      // a fine coat for coming in through the window
      shell(c, C);
      sleeve(c, C, true, 0.006);
      collar(c, C, 0.11);
      g.push(
        part(
          lathe(
            [
              [0.15, 0.588],
              [0.156, 0.602],
            ],
            24,
            1.3,
          ),
          L.trim,
          GC,
        ),
      );
      for (const s of [-1, 1]) {
        g.push(
          part(
            box(0.02, 0.4, 0.016)
              .rotateZ(-s * 0.16)
              .rotateX(0.05)
              .translate(s * 0.075, 0.27, 0.186),
            L.trim,
            GC,
          ),
        );
        for (let i = 0; i < 4; i++)
          g.push(part(sph(0.012, 8, 6).translate(s * (0.043 + i * 0.013), 0.13 + i * 0.09, 0.182 + Math.sin(i) * 0.014), L.trim, M));
      }
      g.push(part(box(0.1, 0.4, 0.014).rotateX(0.05).translate(0, 0.27, 0.176), '#141018', H));
      belt('#1a1420');
      skirt(0.44, 0.09, 1.0, c, C, L.trim);
      strap(1, '#1a1420');
      knives(4);
      pouch(1.0, '#2c1e30');
      g.push(gem(oct(0.036).translate(0, 0.43, 0.19), L));
    } else if (v === 4) {
      shell(L.cloth, F);
      sleeve(L.cloth, C, true);
      strap(1, L.metal);
      belt('#141824');
      knives(3);
      g.push(
        ...row(17, plume(0.15, 0.036, L.cloth, L.metal), 0.125, 0.475, 1.95, 0.85),
        ...row(13, plume(0.14, 0.032, L.metal, L.cloth), 0.1, 0.5, 1.75, 0.9),
      );
      h.push(
        ...row(16, plume(0.36, 0.055, L.cloth, L.metal), 0.17, 0.05, 2.9, 0.86, 0.6, 5.7),
        ...row(11, plume(0.24, 0.05, L.metal, L.cloth), 0.185, 0.04, 2.85, 0.86, 0.75, 5.5),
      );
      g.push(gem(oct(0.04).translate(0, 0.42, 0.205), L));
    } else if (v === 5) {
      shell(L.metal, SC);
      sleeve(L.cloth, SC, true);
      g.push(
        part(
          lathe(
            [
              [0.13, 0.02],
              [0.16, 0.2],
              [0.17, 0.33],
              [0.12, 0.45],
            ],
            20,
            5.0,
          )
            .scale(1.02, 1, 0.86)
            .rotateY(0)
            .translate(0, 0, 0.032),
          L.trim,
          SC,
        ),
      );
      for (let i = 0; i < 5; i++)
        g.push(
          part(
            box(0.15 - Math.abs(i - 2) * 0.012, 0.008, 0.02).translate(0, 0.09 + i * 0.075, 0.176 + Math.sin(i * 0.8) * 0.02),
            dark(L.trim, 0.6),
            SC,
          ),
        );
      for (const s of [-1, 1])
        g.push(
          lit(
            box(0.012, 0.32, 0.012)
              .rotateZ(-s * 0.12)
              .translate(s * 0.115, 0.26, 0.172),
            L,
            1.2,
          ),
        );
      belt('#14261a');
      // a snake for a belt
      h.push(
        part(
          roughen(tor(0.19, 0.026, 28).rotateX(1.7), 0.1, 9, 2)
            .scale(1, 1, 0.88)
            .translate(0, 0.03, 0),
          L.metal,
          SC,
        ),
        part(sph(0.042, 10, 8).scale(0.9, 0.7, 1.4).translate(0.06, 0.015, 0.185), L.metal, SC),
        lit(sph(0.009, 6, 5).translate(0.08, 0.035, 0.225), L, 1.8),
      );
      skirt(0.34, 0.06, 1.1, L.cloth, SC, L.trim, SC);
      strap(1, '#14261a');
      knives(3);
      g.push(gem(oct(0.036).translate(0, 0.46, 0.18), L));
    } else {
      shell(c, C);
      sleeve(c, C, true);
      collar('#0c0a1c', C, 0.13);
      g.push(
        crescent(0.115, 0.022, m, M).rotateZ(-0.5).translate(-0.005, 0.32, 0.206),
        gem(oct(0.034).translate(0.035, 0.335, 0.215), { ...L, rar: Math.max(1, L.rar) }),
        part(
          lathe(
            [
              [0.166, 0.03],
              [0.188, 0.14],
              [0.205, 0.18],
            ],
            26,
            0.6,
          ).scale(1, 1, 0.8),
          m,
          M,
        ),
      );
      for (const s of [-1, 1])
        g.push(
          part(
            sph(0.1, 14, 9, 0, 1.3)
              .scale(1, 0.5, 0.5)
              .rotateX(1.3)
              .rotateZ(s * 0.3)
              .translate(s * 0.115, 0.38, 0.1),
            m,
            M,
          ),
        );
      for (let i = 0; i < 14; i++)
        g.push(
          lit(
            oct(0.008 + (i % 3) * 0.003, 1.2)
              .translate(0, 0.08 + ((i * 7) % 11) * 0.034, 0.2)
              .rotateY(1.0 + i * 0.32)
              .scale(1, 1, 0.82),
            L,
            1.5,
          ),
        );
      belt('#0c0a1c', m);
      skirt(0.52, 0.12, 1.1, c, C, L.ember ?? '#b8a0ff', { emis: 0.7 });
      strap(1, '#2a2050');
      knives(3);
    }
    return { torso: g, hips: h, ua, fa };
  }
  // archer
  if (v === 0) {
    shell(c, C, 1.06);
    sleeve(c, C, true, 0.014);
    g.push(
      ...row(13, straw(0.13), 0.1, 0.5, 0.9, 0.95),
      part(box(0.11, 0.11, 0.016).rotateZ(0.3).translate(0.09, 0.22, 0.192), '#7a8a5a', C),
      part(box(0.09, 0.08, 0.016).rotateZ(-0.2).translate(-0.1, 0.34, 0.198), '#94453e', C),
    );
    fa.push(...row(8, straw(0.08), 0.05, -0.21, 2.6, 1));
    h.push(
      ...row(18, straw(0.17), 0.175, 0.03, 2.75, 0.86),
      part(tor(0.182, 0.014, 26).rotateX(1.571).scale(1, 1, 0.86).translate(0, 0.055, 0), '#c8b48c', C),
    );
    if (L.rar) g.push(gem(oct(0.032).translate(0, 0.42, 0.19), L));
  } else if (v === 1) {
    shell(m, H);
    sleeve('#c8b894', C, false, 0.012);
    lace('#d8c89c');
    belt();
    skirt(0.24, 0.05, 0.5, c, C);
    pouch(0.95);
    g.push(part(ringY(0.115, 0.026, 0.5), '#c8b894', C), gem(sph(0.026, 9, 7).translate(-0.06, 0.4, 0.18), L));
  } else if (v === 2) {
    shell(c, C);
    sleeve(dark(c, 1.25), C, true, 0.006);
    // a plate of bark, held on with vines
    g.push(
      part(
        roughen(
          lathe(
            [
              [0.168, 0.06],
              [0.226, 0.22],
              [0.246, 0.34],
              [0.2, 0.44],
            ],
            22,
            3.9,
          ),
          0.1,
          14,
          3,
        ).scale(1.03, 1, 0.83),
        '#6a5238',
        BR,
      ),
    );
    for (let i = 0; i < 3; i++)
      g.push(
        part(
          tor([0.186, 0.232, 0.24][i], 0.01, 26)
            .rotateX(1.571 + (i % 2 ? 0.12 : -0.12))
            .scale(1.03, 1, 0.83)
            .translate(0, 0.12 + i * 0.11, 0),
          '#4a8a3a',
          C,
        ),
      );
    belt('#4a3a26');
    skirt(0.28, 0.06, 0.4, c, C);
    h.push(...row(17, leaf(0.2, 0.05, '#3f7a3a', '#6a8a34'), 0.21, -0.14, 2.85, 0.86));
    pouch(1.0, '#5a4a30');
    g.push(gem(oct(0.038).translate(0, 0.33, 0.215), L));
  } else if (v === 3) {
    shell(c, H);
    sleeve('#e8dcc4', C, true, 0.012);
    // quilted, with a fur collar
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1])
        g.push(
          part(
            box(0.36, 0.007, 0.01)
              .rotateZ(s * 0.55)
              .translate(0, 0.14 + i * 0.085, 0.172 + Math.sin(i * 0.8) * 0.018),
            dark(c, 0.6),
            H,
          ),
        );
    g.push(fur(0.135, 0.05, 0.5, '#e4d4b8', 3), gem(oct(0.04).translate(0, 0.42, 0.21), L));
    belt('#3a2418');
    skirt(0.36, 0.09, 0.7, c, H, L.trim);
    pouch(0.95, '#5a3420');
    ua.push(part(ringY(0.08, 0.012, -0.2), L.trim, M));
  } else if (v === 4) {
    shell(hide(L), H);
    sleeve(hide(L), H, true, 0.004);
    g.push(fur(0.165, 0.08, 0.49, '#d4c4a4', 5));
    for (let i = 0; i < 6; i++)
      g.push(
        part(
          cyl(0.012, 0.012, 0.075, 7)
            .rotateZ(1.571)
            .translate((i % 2 ? 1 : -1) * 0.045, 0.12 + (i >> 1) * 0.085, 0.185 + (i >> 1) * 0.012),
          BONE,
          B,
        ),
      );
    // fringes along the sleeves and the hem
    for (let i = 0; i < 6; i++)
      fa.push(
        part(
          box(0.008, 0.075, 0.012)
            .rotateX(0.5)
            .translate(0, -0.05 - i * 0.03, -0.075),
          '#a88458',
          H,
        ),
      );
    belt('#4a3420', BONE);
    skirt(0.32, 0.07, 0.6, hide(L), H);
    h.push(
      ...row(24, (i) => part(box(0.02, 0.13, 0.008).translate(0, 0.065, 0), i % 2 ? '#a88458' : '#6a4c30', H), 0.24, -0.26, 2.95, 0.86),
    );
    g.push(gem(oct(0.042).translate(0, 0.4, 0.225), L));
  } else if (v === 5) {
    shell(L.cloth, F);
    sleeve(dark(L.cloth, 0.7), C, true, 0.004);
    g.push(
      ...row(15, flame(L, 0.17, 0.042), 0.13, 0.475, 2.0, 0.85),
      part(
        lathe(
          [
            [0.17, 0.02],
            [0.2, 0.13],
            [0.2, 0.17],
          ],
          24,
          0.7,
        ).scale(1.02, 1, 0.8),
        L.metal,
        M,
      ),
    );
    for (const s of [-1, 1])
      g.push(
        lit(
          cone(0.022, 0.24, 6)
            .scale(1, 1, 0.4)
            .rotateZ(-s * 0.55)
            .translate(s * 0.075, 0.3, 0.205),
          L,
          1.2,
        ),
      );
    belt('#2a100e');
    h.push(
      ...row(17, flame(L, 0.4, 0.06), 0.18, 0.05, 2.85, 0.86, 0.5, 5.8),
      ...row(12, flame(L, 0.26, 0.052), 0.19, 0.04, 2.8, 0.86, 0.6, 5.7),
    );
    g.push(gem(oct(0.044).translate(0, 0.4, 0.215), L));
  } else {
    shell(c, C);
    sleeve(mix(c, '#5affc0', 0.18), C, true, 0.016);
    collar(L.metal, M, 0.08);
    g.push(
      part(
        lathe(
          [
            [0.168, 0.03],
            [0.19, 0.12],
            [0.232, 0.235],
            [0.224, 0.28],
          ],
          26,
          0.5,
        ).scale(1.01, 1, 0.8),
        L.metal,
        M,
      ),
    );
    for (let i = 0; i < 3; i++)
      for (const s of [-1, 1])
        g.push(
          lit(
            box(0.012, 0.2 - i * 0.03, 0.012)
              .rotateZ(s * (0.5 + i * 0.12))
              .translate(s * (0.055 + i * 0.048), 0.375 - i * 0.012, 0.198 - i * 0.02),
            L,
            1.2,
          ),
        );
    belt('#0e2a34', L.metal);
    skirt(0.5, 0.14, 0.8, c, C, L.ember ?? '#5affc8', { emis: 0.7 });
    // bands of light in the cloth
    for (let i = 0; i < 2; i++)
      h.push(
        lit(
          folds(
            lathe(
              [
                [0.226 + i * 0.045, -0.19 - i * 0.13],
                [0.234 + i * 0.045, -0.215 - i * 0.13],
              ],
              48,
              0.9,
            ),
            7,
            0.07,
            0.5,
          ).scale(1, 1, 0.86),
          L,
          0.55,
        ),
      );
    g.push(gem(oct(0.046).translate(0, 0.42, 0.215), L));
  }
  strap(-1, v === 0 ? '#c8b48c' : v >= 5 ? '#1c1412' : dark(LE, 0.85));
  g.push(...quiver(L));
  return { torso: g, hips: h, ua, fa };
}
/** Legendary chests keep the cut of the class, with their own heart in the middle. */
export function lightHeart(L: Look): G[] {
  return [
    part(sph(0.07, 14, 10).scale(1, 1, 0.55).translate(0, 0.31, 0.19), L.glow, { emis: 1.6 }),
    part(tor(0.078, 0.014, 22).translate(0, 0.31, 0.206), L.trim, M),
    ...[-1, 1].flatMap((s) =>
      [0, 1, 2].map((i) =>
        feather(0.2 - i * 0.035, 0.032, i % 2 ? L.trim : L.metal, { metal: 0.6 })
          .rotateZ(-s * (0.9 + i * 0.42))
          .translate(s * 0.07, 0.31, 0.2 - i * 0.004),
      ),
    ),
  ];
}

// ------------------------------------------------------------------ shoulders
export function lightShoulder(L: Look, cls: Light): { l: G[]; r: G[] } {
  const v = L.v,
    l: G[] = [],
    r: G[] = [],
    c = L.cloth,
    m = L.metal,
    cap = (to: G[], col: string, o: PartOpts, s = 1) => to.push(part(sph(0.122 * s, 16, 9, 0, 1.65).scale(1.05, 0.86, 1.1), col, o));
  if (cls === 'rogue') {
    if (v === 0) {
      // a towel, from the town bath
      l.push(
        part(roughen(sph(0.13, 14, 8, 0, 1.6), 0.1, 7, 2).scale(1.1, 0.7, 1.15), '#e4ddd0', C),
        part(box(0.13, 0.26, 0.022).rotateX(0.05).translate(0.0, -0.13, 0.135), '#e4ddd0', C),
        part(box(0.132, 0.03, 0.026).rotateX(0.05).translate(0.0, -0.2, 0.139), '#4a6ab0', C),
        part(box(0.13, 0.2, 0.022).rotateX(-0.05).translate(0.0, -0.1, -0.135), '#e4ddd0', C),
      );
      if (L.rar) l.push(gem(oct(0.024).translate(0, 0.02, 0.15), L));
    } else if (v === 1) {
      for (let i = 0; i < 3; i++)
        l.push(
          part(
            sph(0.135 - i * 0.008, 16, 7, 0, 1.25)
              .scale(1.05, 0.8, 1.1)
              .translate(0.012 * i, -0.035 * i, 0),
            i % 2 ? dark(m, 0.8) : m,
            H,
          ),
        );
      l.push(part(ringY(0.125, 0.009, -0.05), L.trim, H), gem(sph(0.02, 8, 6).translate(0.02, 0.07, 0.085), L));
      cap(r, m, H, 0.9);
    } else if (v === 2) {
      // a short cloak over one side
      l.push(
        part(
          folds(
            lathe(
              [
                [0.07, 0.1],
                [0.14, 0.05],
                [0.17, -0.1],
                [0.195, -0.27],
              ],
              36,
            ),
            7,
            0.09,
            0.3,
          ).scale(1, 1, 1.05),
          c,
          C,
        ),
        gem(oct(0.026).translate(-0.05, 0.06, 0.12), L),
      );
      cap(r, dark(c, 0.8), C);
    } else if (v === 3) {
      cap(l, m, M, 1.1);
      l.push(
        part(ringY(0.138, 0.012, -0.008), L.trim, M),
        part(sph(0.13, 16, 7, 0, 1.3).scale(1.1, 0.8, 1.12).translate(0.03, -0.07, 0), dark(m, 0.85), M),
        part(ringY(0.138, 0.01, -0.07).translate(0.03, 0, 0), L.trim, M),
        part(cone(0.03, 0.12, 6).rotateZ(-0.7).translate(0.12, 0.09, 0), L.trim, M),
        gem(oct(0.03).translate(0.03, 0.09, 0.09), L),
      );
      cap(r, c, C);
      r.push(part(ringY(0.12, 0.009, 0), L.trim, GC));
    } else if (v === 4) {
      for (const [q, n] of [
        [l, 1],
        [r, 0.72],
      ] as const) {
        cap(q, L.cloth, F);
        for (let i = 0; i < 8; i++)
          q.push(
            feather((0.3 - i * 0.012) * n, 0.044, i % 2 ? L.cloth : L.metal)
              .rotateX((i - 3.5) * 0.3)
              .rotateZ(-1.2 - (i % 2) * 0.35)
              .translate(0.03, 0.05, (i - 3.5) * 0.012),
          );
        q.push(gem(sph(0.022, 8, 6).translate(0.03, 0.1, 0.07), L));
      }
    } else if (v === 5) {
      for (const q of [l, r]) {
        for (let i = 0; i < 3; i++)
          q.push(
            part(
              sph(0.138 - i * 0.004, 18, 8, 0, 1.25)
                .scale(1.06, 0.82, 1.12)
                .translate(0.018 * i, -0.045 * i, 0),
              i % 2 ? L.cloth : L.metal,
              SC,
            ),
          );
        q.push(lit(sph(0.017, 8, 6).translate(0.05, 0.08, 0.08), L, 1.5));
      }
      for (let i = 0; i < 3; i++)
        l.push(
          part(
            cone(0.022, 0.15 - i * 0.02, 7)
              .rotateZ(-0.5 - i * 0.35)
              .translate(0.05 + i * 0.045, 0.13 - i * 0.035, 0),
            '#ece4c4',
            B,
          ),
        );
    } else {
      for (const [q, s] of [
        [l, 1.15],
        [r, 0.8],
      ] as const) {
        cap(q, '#1a1436', M);
        q.push(
          crescent(0.17 * s, 0.022, m, M)
            .rotateZ(2.2)
            .translate(0.05, 0.12, 0),
          lit(
            crescent(0.145 * s, 0.03, '#fff', {})
              .rotateZ(2.2)
              .translate(0.045, 0.122, 0),
            L,
            0.7,
          ),
          part(ringY(0.126, 0.011, -0.005), m, M),
          gem(oct(0.026).translate(0.02, 0.08, 0.1), L),
        );
      }
    }
    return { l, r };
  }
  if (v === 0)
    for (const q of [l, r]) {
      q.push(
        ...row(14, straw(0.16), 0.05, 0.05, 1.7, 1),
        part(tor(0.1, 0.013, 20).rotateX(1.571).translate(0, 0.02, 0), '#94453e', C),
        part(sph(0.085, 10, 7), STRAW, C),
      );
      if (L.rar) q.push(gem(sph(0.02, 7, 5).translate(0, 0.08, 0.06), L));
    }
  else if (v === 1) {
    cap(l, m, H, 1.05);
    l.push(
      part(ringY(0.13, 0.01, -0.01), L.trim, H),
      part(sph(0.12, 14, 7, 0, 1.2).scale(1.05, 0.7, 1.1).translate(0.02, -0.06, 0), dark(m, 0.8), H),
      gem(sph(0.02, 8, 6).translate(0.02, 0.07, 0.09), L),
    );
  } else if (v === 2)
    for (const q of [l, r]) {
      q.push(
        part(roughen(sph(0.142, 16, 9, 0, 1.55), 0.2, 11, 4).scale(1.05, 0.85, 1.12), '#6a5238', BR),
        ...row(8, leaf(0.13, 0.036, '#3f7a3a', '#6a8a34'), 0.12, -0.01, 2.3, 1),
        gem(sph(0.022, 8, 6).translate(0.03, 0.1, 0.07), L),
      );
      if (q === l)
        q.push(
          part(cyl(0.05, 0.035, 0.022, 12).translate(0.04, 0.13, -0.03), '#d8a06a', C),
          part(cyl(0.012, 0.016, 0.05, 7).translate(0.04, 0.11, -0.03), '#f0e4cc', C),
        );
    }
  else if (v === 3) {
    // a perch of thick leather, and the one who sits on it
    cap(l, '#7a4a2a', H, 1.12);
    l.push(part(ringY(0.138, 0.012, -0.01), L.trim, M), gem(oct(0.026).translate(0.0, 0.05, 0.135), L));
    const k = '#a06a3c',
      f = (q: G) => q.translate(0.03, 0.12, -0.01);
    l.push(
      f(part(sph(0.052, 12, 9).scale(0.9, 1.4, 0.95).rotateX(-0.25).translate(0, 0.075, 0), '#efe2cc', F)),
      f(part(sph(0.036, 12, 9).translate(0, 0.165, 0.014), k, F)),
      f(part(cone(0.012, 0.035, 6).rotateX(1.9).translate(0, 0.158, 0.056), '#ffb83a')),
      f(feather(0.13, 0.034, k).rotateX(2.7).rotateZ(0.12).translate(0.046, 0.135, -0.01)),
      f(feather(0.13, 0.034, k).rotateX(2.7).rotateZ(-0.12).translate(-0.046, 0.135, -0.01)),
      f(feather(0.12, 0.03, dark(k, 0.7)).rotateX(2.5).translate(0, 0.05, -0.04)),
      ...[-1, 1].flatMap((s) => [
        f(part(sph(0.007, 6, 5).translate(s * 0.021, 0.174, 0.042), '#1a120c')),
        f(part(cyl(0.007, 0.007, 0.03, 5).translate(s * 0.02, 0.005, 0.01), '#ffb83a')),
      ]),
    );
    cap(r, '#7a4a2a', H, 0.95);
  } else if (v === 4)
    for (const q of [l, r]) {
      cap(q, hide(L), H, 1.05);
      q.push(fur(0.125, 0.045, -0.005, '#d4c4a4', 6), gem(sph(0.022, 8, 6).translate(0.02, 0.1, 0.07), L));
      for (let i = 0; i < 3; i++)
        q.push(
          part(
            cone(0.02, 0.2 - i * 0.04, 7)
              .translate(0, 0.1, 0)
              .rotateZ(-0.25 - i * 0.45)
              .rotateX((i - 1) * 0.35)
              .translate(0.03 + i * 0.02, 0.06, 0),
            '#e4d8b8',
            B,
          ),
        );
    }
  else if (v === 5)
    for (const q of [l, r]) {
      cap(q, L.metal, M, 1.02);
      for (let i = 0; i < 9; i++)
        q.push(
          flame(
            L,
            0.32 - Math.abs(i - 4) * 0.02,
            0.046,
          )(i)
            .rotateX((i - 4) * 0.27)
            .rotateZ(-1.0 - (i % 2) * 0.35)
            .translate(0.03, 0.05, (i - 4) * 0.012),
        );
      q.push(gem(oct(0.028).translate(0.03, 0.1, 0.075), L));
    }
  else
    for (const q of [l, r]) {
      cap(q, L.metal, M, 1.05);
      q.push(part(ringY(0.13, 0.01, -0.008), L.trim, M), gem(oct(0.028).translate(0.03, 0.1, 0.075), L));
      // a veil of light down the arm
      for (let i = 0; i < 5; i++)
        q.push(
          lit(
            cone(0.024, 0.3 - Math.abs(i - 2) * 0.04, 6)
              .scale(1, 1, 0.25)
              .rotateX(Math.PI)
              .rotateZ(0.32)
              .translate(0.13, -0.12, 0)
              .rotateY((i - 2) * 0.42),
            L,
            i % 2 ? 1.1 : 0.55,
          ),
        );
    }
  return { l, r };
}

// ------------------------------------------------------------------ hands, legs and feet
export function lightGloves(L: Look, cls: Light): { fa: G[]; hand: G[] } {
  const v = L.v,
    f: G[] = [body(formFore(cls), SKIN[cls])],
    h: G[] = [],
    rogue = cls === 'rogue',
    col = (
      rogue
        ? ['#8a8078', L.metal, '#22242e', '#1e1626', L.cloth, L.cloth, '#120e26']
        : ['#c8a850', L.metal, '#5a4a30', '#6a3a20', hide(L), dark(L.cloth, 0.7), '#16444e']
    )[v],
    o = (rogue ? [C, H, H, H, F, SC, C] : [C, H, H, H, H, C, C])[v],
    /** Wrist guard. */
    guard = (c: string, q: PartOpts, w = 0.074) => f.push(part(cyl(w, 0.062, 0.18, 14).translate(0, -0.155, 0), c, q));
  h.push(paint(formHand().clone().scale(1.06, 1.06, 1.06), col, o));
  if (rogue) {
    if (v === 0) f.push(part(ringY(0.056, 0.018, -0.2), '#c86a5a', C), part(cyl(0.058, 0.056, 0.07, 12).translate(0, -0.215, 0), col, C));
    else {
      guard(col, o, v >= 3 ? 0.08 : 0.072);
      for (let i = 0; i < 3; i++)
        f.push(part(ringY(0.074 - i * 0.003, 0.007, -0.1 - i * 0.045), v < 3 ? dark(col, 0.6) : L.trim, v < 3 ? H : M));
    }
    if (v === 2 || v === 3)
      f.push(
        part(box(0.016, 0.15, 0.012).translate(0, -0.15, 0.078), '#c4ccd8', M),
        part(box(0.03, 0.03, 0.02).translate(0, -0.08, 0.078), L.trim, M),
      );
    if (v === 4) f.push(...row(8, plume(0.13, 0.026, L.cloth, L.metal), 0.066, -0.08, 0.35, 1));
    if (v >= 4 && v < 6)
      for (let i = 0; i < 3; i++)
        h.push(
          part(
            cone(0.01, 0.075, 6)
              .rotateX(1.35)
              .translate((i - 1) * 0.034, 0.02, 0.075),
            v === 5 ? (L.ember ?? '#a8ff4a') : '#c8d4ea',
            v === 5 ? { emis: 1 } : M,
          ),
        );
    if (v === 6)
      f.push(
        crescent(0.075, 0.014, L.metal, M).rotateZ(1.571).translate(0, -0.12, 0.085),
        lit(oct(0.016).translate(0, -0.13, 0.09), L, 1.8),
      );
  } else {
    if (v === 0) {
      f.push(part(cyl(0.07, 0.06, 0.1, 12).translate(0, -0.2, 0), col, C), ...row(9, straw(0.07), 0.055, -0.15, 0.4, 1));
    } else {
      // the bracer that keeps the string off the arm
      guard(v === 2 ? '#6a5238' : v >= 5 ? L.metal : col, v === 2 ? BR : v >= 5 ? M : H, 0.077);
      for (let i = 0; i < 3; i++)
        f.push(
          part(ringY(0.078 - i * 0.004, 0.0065, -0.09 - i * 0.05), v === 2 ? '#4a8a3a' : v < 3 ? dark(col, 0.6) : L.trim, v < 3 ? H : M),
        );
      h.push(part(box(0.075, 0.03, 0.02).translate(0, 0.0, 0.056), dark(col, 0.7), H));
    }
    if (v === 3) f.push(part(box(0.05, 0.12, 0.014).translate(0, -0.15, 0.078), L.trim, GC));
    if (v === 4) f.push(part(roughen(tor(0.074, 0.03, 16).rotateX(1.571), 0.3, 12, 4).translate(0, -0.06, 0), '#d4c4a4', H));
    if (v === 5) f.push(...row(7, flame(L, 0.14, 0.028), 0.068, -0.08, 0.4, 1));
    if (v === 6) for (const a of [-0.7, 0, 0.7]) f.push(lit(box(0.01, 0.13, 0.01).translate(0, -0.15, 0.078).rotateY(a), L, 1.4));
  }
  if (v >= 1) h.push(gem(sph(0.016, 8, 6).translate(0, 0.035, 0.05), L));
  return { fa: f, hand: h };
}
/** What goes on top of the plain trousers. */
export function lightLegs(L: Look, cls: Light): { col: string; o: PartOpts; hips: G[]; thigh: G[]; shin: G[] } {
  const v = L.v,
    h: G[] = [],
    t: G[] = [],
    s: G[] = [],
    c = L.cloth,
    m = L.metal,
    rogue = cls === 'rogue',
    col = (
      rogue
        ? ['#7a7468', dark(m, 0.9), dark(c, 0.85), '#1c1826', L.cloth, L.cloth, dark(c, 1.2)]
        : ['#8a7a50', dark(c, 0.8), '#4a4228', '#5a4634', '#7a5c3c', '#3a1614', dark(c, 1.1)]
    )[v],
    o = (rogue ? [C, H, C, C, C, SC, C] : [C, C, C, H, H, C, C])[v],
    knee = (k: string, q: PartOpts) => s.push(part(sph(0.078, 12, 8, 0, 1.9).rotateX(1.2).translate(0, 0.01, 0.028), k, q));
  if (rogue) {
    // a sheath on the thigh
    if (v >= 1)
      t.push(
        part(ringY(0.108, 0.011, -0.08), LE, H),
        part(ringY(0.1, 0.011, -0.2), LE, H),
        part(box(0.02, 0.17, 0.045).translate(0.112, -0.15, 0.01), v < 3 ? LE : '#14101c', H),
        part(cyl(0.012, 0.012, 0.07, 7).translate(0.114, -0.035, 0.01), v < 3 ? '#8a7050' : L.trim, v < 3 ? P : M),
      );
    if (v === 0) t.push(part(box(0.09, 0.09, 0.016).rotateZ(0.3).translate(0, -0.26, 0.09), '#94604e', C));
    if (v === 2 || v === 3)
      for (let i = 0; i < 4; i++)
        s.push(part(ringY(0.079 - i * 0.004, 0.009, -0.06 - i * 0.055).rotateZ(i % 2 ? 0.1 : -0.1), v === 3 ? L.trim : '#4a4e60', C));
    if (v === 4) t.push(...row(7, plume(0.19, 0.036, L.cloth, L.metal), 0.1, -0.02, 2.95, 1, -1.4, 1.4));
    if (v === 5) knee(L.metal, SC);
    if (v === 6) {
      knee(m, M);
      for (let i = 0; i < 5; i++)
        t.push(
          lit(
            oct(0.009, 1.3)
              .translate(0, -0.1 - i * 0.055, 0.102 - i * 0.004)
              .rotateY(i * 2.2),
            L,
            1.6,
          ),
        );
    }
  } else {
    if (v === 0) {
      t.push(part(box(0.1, 0.1, 0.016).rotateZ(0.2).translate(0.02, -0.25, 0.092), '#94453e', C));
      s.push(...row(9, straw(0.09), 0.066, -0.32, 2.7, 1));
    }
    if (v === 1 || v === 3) t.push(part(box(0.016, 0.36, 0.13).translate(0.092, -0.2, 0), v === 3 ? L.trim : m, H));
    if (v === 2) {
      knee('#6a5238', BR);
      t.push(...row(7, leaf(0.15, 0.04, '#3f7a3a', '#6a8a34'), 0.1, -0.05, 2.9, 1));
    }
    if (v === 4)
      for (let i = 0; i < 7; i++)
        for (const [q, y, r] of [
          [t, -0.08, 0.1],
          [s, -0.03, 0.078],
        ] as const)
          q.push(
            part(
              box(0.04, 0.05, 0.008)
                .rotateZ(0.4)
                .translate(r, y - i * 0.045, 0),
              '#a88458',
              H,
            ),
          );
    if (v === 5) {
      knee(m, M);
      t.push(...row(6, flame(L, 0.2, 0.04), 0.1, -0.03, 2.9, 1, -1.3, 1.3));
    }
    if (v === 6) {
      knee(m, M);
      for (const a of [-0.9, 0.9]) t.push(lit(box(0.01, 0.3, 0.01).translate(0, -0.2, 0.102).rotateY(a), L, 1));
    }
  }
  if (L.rar) h.push(gem(sph(0.02, 8, 6).translate(0.13, 0.05, 0.12), L));
  return { col, o, hips: h, thigh: t, shin: s };
}
export function lightBoots(L: Look, cls: Light): { shin: G[]; foot: G[] } {
  const v = L.v,
    s: G[] = [],
    f: G[] = [],
    rogue = cls === 'rogue',
    c = (
      rogue
        ? ['#7a6a80', '#4a3222', '#22242e', '#2a1c30', L.cloth, L.cloth, '#171232']
        : ['#6a5a34', '#5a3a22', '#4a4a2a', '#6a3a20', '#6a4c30', dark(L.cloth, 0.7), '#16404a']
    )[v],
    o = (rogue ? [C, H, H, H, F, SC, H] : [H, H, H, H, H, H, H])[v],
    shaft = (r: number, len: number, col = c, q = o) => s.push(part(cyl(r, 0.066, len, 14).translate(0, -0.4 + len / 2, 0), col, q)),
    cuff = (y: number, r: number, col: string, q: PartOpts, h = 0.05) => s.push(part(cyl(r + 0.012, r, h, 14).translate(0, y, 0), col, q));
  f.push(
    paint(formShoe(), c, o),
    part(cyl(0.064, 0.066, 0.02, 14).scale(1, 1, 1.25).translate(0, 0.011, 0.155), v ? '#15181f' : '#5a4c60'),
    part(cyl(0.054, 0.056, 0.024, 14).translate(0, 0.012, -0.045), v ? '#15181f' : '#5a4c60'),
  );
  if (rogue) {
    if (v === 0) f.push(part(sph(0.034, 9, 7).translate(0, 0.105, 0.17), '#e8d8dc', C), part(ringY(0.06, 0.017, 0.125), '#e8d8dc', H));
    else shaft(v === 1 ? 0.074 : 0.086, v === 1 ? 0.14 : v === 2 ? 0.24 : 0.31);
    if (v === 2) for (let i = 0; i < 4; i++) s.push(part(ringY(0.075 + i * 0.003, 0.008, -0.36 + i * 0.05), '#4a4e60', C));
    if (v === 3) {
      cuff(-0.08, 0.09, c, H, 0.08);
      s.push(part(ringY(0.103, 0.007, -0.04), L.trim, M), part(box(0.035, 0.035, 0.014).translate(0, -0.27, 0.082), L.trim, M));
    }
    if (v === 4) {
      s.push(...row(9, plume(0.16, 0.032, L.cloth, L.metal), 0.083, -0.09, 2.7, 1));
      for (let i = 0; i < 3; i++)
        f.push(
          part(
            cone(0.013, 0.08, 6)
              .rotateX(1.75)
              .translate((i - 1) * 0.036, 0.025, 0.26),
            '#c8d4ea',
            M,
          ),
        );
    }
    if (v === 5)
      s.push(
        part(roughen(tor(0.088, 0.02, 20).rotateX(1.8), 0.1, 9, 1).translate(0, -0.15, 0), L.metal, SC),
        lit(sph(0.01, 6, 5).translate(0.03, -0.15, 0.115), L, 1.8),
      );
    if (v === 6)
      s.push(
        part(cyl(0.094, 0.09, 0.03, 14).translate(0, -0.09, 0), L.metal, M),
        crescent(0.07, 0.014, L.metal, M).rotateZ(1.571).translate(0, -0.16, 0.092),
        lit(oct(0.016, 1.4).translate(0, -0.17, 0.096), L, 1.8),
      );
  } else {
    shaft(v === 0 ? 0.09 : 0.084, v === 1 ? 0.24 : 0.3, v === 5 ? L.metal : c, v === 5 ? M : o);
    if (v === 0)
      f.push(
        part(sph(0.07, 12, 7).scale(1, 0.35, 1.4).translate(0, 0.03, 0.12), '#4a3a24', H),
        part(roughen(ringY(0.09, 0.016, 0.03), 0.4, 9, 2), '#4a3a24', H),
      );
    if (v === 1) cuff(-0.17, 0.084, dark(c, 1.4), H);
    if (v === 2)
      s.push(
        part(roughen(tor(0.086, 0.028, 18).rotateX(1.571), 0.45, 13, 3).translate(0, -0.1, 0), '#5a8a34', H),
        ...row(6, leaf(0.09, 0.03, '#3f7a3a', '#6a8a34'), 0.09, -0.1, 0.5, 1),
      );
    if (v === 3) {
      cuff(-0.09, 0.088, '#e4d4b8', H, 0.06);
      for (let i = 0; i < 3; i++) s.push(part(box(0.05, 0.012, 0.012).translate(0, -0.18 - i * 0.055, 0.08), L.trim, M));
    }
    if (v === 4) {
      s.push(part(roughen(tor(0.086, 0.036, 18).rotateX(1.571), 0.35, 12, 3).translate(0, -0.1, 0), '#d4c4a4', H));
      for (const q of [-1, 1])
        f.push(
          part(
            sph(0.036, 10, 8)
              .scale(0.85, 0.8, 1.5)
              .translate(q * 0.03, 0.03, 0.21),
            '#2c221a',
            B,
          ),
        );
    }
    if (v === 5) s.push(...row(7, flame(L, 0.19, 0.035), 0.082, -0.16, 0.35, 1, 1.4, 4.9));
    if (v === 6) {
      cuff(-0.09, 0.088, L.metal, M, 0.03);
      s.push(lit(ringY(0.09, 0.007, -0.16), L, 1.3), lit(ringY(0.082, 0.007, -0.24), L, 1.3));
    }
  }
  if (L.rar && v < 4) f.push(gem(sph(0.015, 7, 5).translate(0, 0.13, 0.06), L));
  return { shin: s, foot: f };
}
