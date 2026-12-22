import * as THREE from 'three';
import { merge, part, PAT, roughen, type PartOpts } from '../engine/util';
import {
  blade,
  box,
  cone,
  cyl,
  folds,
  formBeard,
  formCuirass,
  formFoot,
  formFore,
  formHair,
  formHand,
  formHead,
  formShin,
  formShoe,
  formThigh,
  formTorso,
  formUpper,
  lathe,
  paint,
  sheet,
  sph,
  tor,
} from './heroform';

import { kindOf } from './stance';

export type Cls = 'knight' | 'mage' | 'rogue' | 'archer';
export const CLASSES: readonly Cls[] = ['knight', 'mage', 'rogue', 'archer'];
export type WeaponKind = 'sword' | 'axe' | 'hammer' | 'staff' | 'scythe' | 'dagger' | 'claw' | 'bow' | 'crossbow';
/** What each hero can hold. The first is what an empty weapon slot looks and fights like. Daggers and claws come in pairs. */
export const KINDS: Record<Cls, readonly WeaponKind[]> = {
  knight: ['sword', 'axe', 'hammer'],
  mage: ['staff', 'scythe'],
  rogue: ['dagger', 'claw'],
  archer: ['bow', 'crossbow'],
};
/** Colours baked into a piece of gear. `v` is the family and picks the silhouette, -1 means nothing worn. */
export interface Look {
  v: number;
  metal: string;
  trim: string;
  cloth: string;
  /** Rarity light: gems and blade edges. */
  glow: string;
  /** Light that belongs to the family, such as embers in dragon scale. */
  ember?: string;
  uniq?: string;
  rar: number;
  up?: number;
  k?: WeaponKind;
}
type G = THREE.BufferGeometry;
const ringY = (r: number, t: number, y: number, n = 16) => tor(r, t, n).rotateX(1.571).translate(0, y, 0);
const oct = (r: number, sy = 1.2) => new THREE.OctahedronGeometry(r, 0).scale(0.8, sy, 0.8);
const M: PartOpts = { metal: 1 },
  C: PartOpts = { pat: PAT.CLOTH },
  H: PartOpts = { pat: PAT.HIDE },
  P: PartOpts = { pat: PAT.PLANK },
  B: PartOpts = { pat: PAT.BONE },
  GC: PartOpts = { pat: PAT.CLOTH, metal: 0.4 };
const dark = (c: string, k = 0.6) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const LE = '#5a3823',
  BONE = '#d8ccae',
  FUR = '#b4a894';
export const SKIN: Record<Cls, string> = { knight: '#dc9f78', mage: '#ecc4a6', rogue: '#c98d66', archer: '#e6b48e' };
const flesh = new WeakSet<G>();
/** A piece of bare body. */
const body = (g: G, col: string) => {
  const q = g.attributes.aCol ? paint(g, col) : part(g, col);
  flesh.add(q);
  return q;
};
/** Glowing gem that every rarity above common gets. */
const gem = (g: G, L: Look, e = 1.5) => part(g, L.rar ? L.glow : dark(L.trim), L.rar ? { emis: e } : M);
/** Glow from the family itself: rune thread, embers, starlight. */
const lit = (g: G, L: Look, e = 1.3) => part(g, L.ember ?? L.glow, { emis: e });
const spikes = (n: number, r: number, h: number, w: number, y: number, col: string, o = M, tilt = 0.25) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 6.283;
    return part(cone(w, h, 4).rotateZ(-tilt).translate(r, y, 0).rotateY(a), col, o);
  });
const fur = (r: number, t: number, y: number, col = FUR, seed = 2) =>
  part(roughen(tor(r, t, 16).rotateX(1.571), 0.5, 11, seed).translate(0, y, 0), col, H);

// ------------------------------------------------------------------ weapons
function sword(L: Look): G {
  const S: PartOpts = { metal: 0.85 },
    g: G[] = [],
    grip = L.v === 4 ? '#8a7a68' : L.v === 6 ? '#f4ecdc' : LE,
    hilt = (w: number, up = 0) => {
      g.push(
        part(box(w, 0.055, 0.07).translate(0, 0.08, 0), L.trim, M),
        part(cyl(0.026, 0.026, 0.24, 6).translate(0, -0.05, 0), grip, H),
        gem(sph(0.05, 8, 6).translate(0, -0.18, 0), L),
      );
      for (const s of [-1, 1])
        g.push(
          part(
            cone(0.04, 0.13, 5)
              .rotateZ(up * s)
              .translate((s * w) / 2, 0.08 + up * 0.05, 0),
            L.trim,
            M,
          ),
        );
    };
  const core = (len: number, w = 0.03) => g.push(part(box(w, len, 0.034).translate(0, 0.12 + len / 2, 0), L.glow, { pat: PAT.BLADE }));
  if (L.uniq === 'fire') {
    hilt(0.36, -0.6);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      pts.push([(0.085 + Math.sin(t * 22) * 0.022) * (1 - t * t * 0.95), t * 1.2]);
    }
    g.push(
      blade(pts, '#4a1a12', S),
      blade(
        pts.map(([w, y]) => [w * 0.55, y * 0.94]),
        '#ff7a1a',
        { emis: 1.6 },
        0.034,
      ),
    );
  } else if (L.uniq === 'storm') {
    hilt(0.34, 0.7);
    g.push(
      blade(
        [
          [0.05, 0],
          [0.07, 0.3],
          [0.12, 0.34],
          [0.05, 0.4],
          [0.07, 0.66],
          [0.13, 0.7],
          [0.05, 0.78],
          [0.05, 1.0],
          [0, 1.2],
        ],
        '#aab6e8',
        S,
      ),
    );
    core(0.95, 0.026);
    for (const y of [0.45, 0.8]) g.push(part(tor(0.1, 0.012, 10).rotateX(1.57).translate(0, y, 0), '#8a9cff', { emis: 2 }));
  } else if (L.uniq === 'moon') {
    hilt(0.28);
    const s = new THREE.Shape();
    s.moveTo(-0.06, 0);
    s.quadraticCurveTo(-0.34, 0.62, 0.16, 1.24);
    s.quadraticCurveTo(-0.08, 0.62, 0.07, 0);
    g.push(
      part(sheet(s, 0.024).translate(0, 0.1, -0.012), '#dff2ff', S),
      part(new THREE.TorusGeometry(0.62, 0.014, 4, 14, 1.3).rotateZ(2.45).translate(0.5, 0.7, 0), '#6ff0ff', { emis: 2 }),
    );
  } else if (L.uniq === 'volcano') {
    hilt(0.44);
    g.push(
      part(roughen(box(0.3, 0.95, 0.14), 0.16, 5, 3).translate(0, 0.68, 0), '#3a2622', { pat: PAT.MAGMA }),
      part(cone(0.16, 0.3, 4).scale(1, 1, 0.45).translate(0, 1.28, 0), '#3a2622', { pat: PAT.MAGMA }),
    );
  } else if (L.uniq === 'eye') {
    hilt(0.36, 0.9);
    g.push(
      blade(
        [
          [0.1, 0],
          [0.06, 0.12],
          [0.1, 0.4],
          [0.05, 0.75],
          [0, 1.2],
        ],
        '#2a1e40',
        { pat: PAT.VOID },
        0.04,
      ),
      part(sph(0.075, 10, 8).translate(0, 0.2, 0.02), '#f0e0f0'),
      part(sph(0.045, 8, 6).translate(0, 0.2, 0.075), '#ff2a6a', { emis: 2 }),
    );
    core(0.7, 0.018);
  } else if (L.v < 0) {
    // nothing equipped: a stick with two leaves on it
    g.push(
      part(roughen(cyl(0.022, 0.036, 1.05, 6), 0.35, 7, 3).translate(0, 0.38, 0), '#6b4a2c', { pat: PAT.BARK }),
      part(cyl(0.012, 0.018, 0.26, 5).rotateZ(-0.7).translate(0.09, 0.62, 0), '#6b4a2c', P),
      part(sph(0.06, 6, 4).scale(1, 0.35, 0.6).rotateZ(0.6).translate(0.2, 0.74, 0), '#6fae3a', C),
      part(sph(0.05, 6, 4).scale(1, 0.35, 0.6).rotateZ(-0.4).translate(-0.05, 0.9, 0), '#86c04a', C),
    );
  } else if (L.v === 0) {
    g.push(
      part(box(0.05, 0.2, 0.05).translate(0, -0.02, 0), '#7a5636', P),
      blade(
        [
          [0.045, 0],
          [0.075, 0.12],
          [0.07, 0.3],
          [0.05, 0.36],
          [0.07, 0.42],
          [0.06, 0.68],
          [0.01, 0.76],
        ],
        '#94755c',
        { metal: 0.45, pat: PAT.HIDE },
      ),
    );
    if (L.rar) core(0.4, 0.02);
  } else if (L.v === 1) {
    hilt(0.24);
    g.push(
      blade(
        [
          [0.06, 0],
          [0.07, 0.4],
          [0.06, 0.66],
          [0, 0.86],
        ],
        '#a4adb8',
        S,
      ),
    );
    if (L.rar) core(0.5);
  } else if (L.v === 2) {
    hilt(0.34);
    g.push(
      blade(
        [
          [0.062, 0],
          [0.05, 0.96],
          [0, 1.12],
        ],
        '#aab4c0',
        S,
      ),
    );
    if (L.rar) core(0.8);
  } else if (L.v === 3) {
    hilt(0.44, 0.45);
    g.push(
      blade(
        [
          [0.05, 0],
          [0.095, 0.1],
          [0.07, 0.22],
          [0.066, 0.98],
          [0, 1.2],
        ],
        L.metal,
        S,
        0.03,
      ),
      part(box(0.1, 0.1, 0.05).rotateZ(0.785).translate(0, 0.1, 0), L.trim, M),
    );
    core(0.86, 0.032);
  } else if (L.v === 4) {
    hilt(0.3, 0.9);
    for (const s of [-1, 1])
      g.push(
        part(
          cone(0.045, 0.26, 5)
            .rotateZ(-s * 0.9)
            .translate(s * 0.17, 0.16, 0),
          BONE,
          B,
        ),
      );
    const q: [number, number][] = [];
    for (let i = 0; i <= 12; i++) q.push([(i % 2 ? 0.105 : 0.07) * (1 - (i / 12) ** 3), (i / 12) * 1.18]);
    g.push(blade(q, '#8a98aa', S, 0.034), part(roughen(cyl(0.05, 0.05, 0.1, 8), 0.4, 12, 1).translate(0, 0.02, 0), FUR, H));
    core(0.84, 0.026);
  } else if (L.v === 5) {
    hilt(0.42, -0.7);
    g.push(
      blade(
        [
          [0.11, 0],
          [0.08, 0.22],
          [0.13, 0.36],
          [0.085, 0.5],
          [0.13, 0.66],
          [0.08, 0.82],
          [0.1, 0.96],
          [0, 1.26],
        ],
        '#3a2024',
        S,
        0.04,
      ),
      blade(
        [
          [0.045, 0.02],
          [0.03, 0.5],
          [0.04, 0.8],
          [0, 1.1],
        ],
        L.ember ?? '#ff6a1a',
        { emis: 1.5 },
        0.052,
      ),
      part(cone(0.05, 0.2, 5).rotateZ(3.14).translate(0, -0.26, 0), BONE, B),
    );
    core(0.5, 0.014);
  } else {
    hilt(0.46, 0.6);
    for (const s of [-1, 1])
      g.push(
        part(
          new THREE.ExtrudeGeometry(
            new THREE.Shape([
              new THREE.Vector2(s * 0.025, 0),
              new THREE.Vector2(s * 0.12, 0.12),
              new THREE.Vector2(s * 0.085, 0.9),
              new THREE.Vector2(s * 0.02, 1.26),
            ]),
            { depth: 0.034, bevelEnabled: false },
          ).translate(0, 0.1, -0.017),
          L.metal,
          S,
        ),
      );
    g.push(lit(box(0.034, 1.0, 0.022).translate(0, 0.66, 0), L, 2), lit(tor(0.17, 0.014, 18).translate(0, 0.14, 0), L, 1.8));
    for (let i = 0; i < 8; i++)
      g.push(
        part(
          cone(0.018, 0.1, 4)
            .translate(0, 0.22, 0)
            .rotateZ(i * 0.785)
            .translate(0, 0.14, 0),
          L.trim,
          M,
        ),
      );
    core(0.6, 0.016);
  }
  return merge(g);
}
/** Outline in the XY plane, for axe heads and scythe blades. */
const plate = (p: [number, number][], d: number, col: string, o: PartOpts) =>
  part(sheet(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), d, 0.012).translate(0, 0, -d / 2), col, o);
function shaft(g: G[], L: Look, len: number, r = 0.026) {
  const c = L.v >= 5 ? dark(L.metal, 0.55) : L.v === 4 ? '#3c4654' : '#6b4a2c';
  g.push(
    part(cyl(r, r * 1.15, len, 7).translate(0, len / 2 - 0.2, 0), c, L.v >= 4 ? M : P),
    part(cyl(r * 1.5, r * 1.5, 0.22, 7).translate(0, -0.02, 0), L.v === 4 ? '#8a7a68' : LE, H),
    gem(sph(r * 1.7, 8, 6).translate(0, -0.21, 0), L),
  );
}
function axe(L: Look): G {
  const g: G[] = [],
    v = Math.max(0, L.v),
    m = v === 0 ? '#8a6a58' : v === 5 ? '#4a2226' : v < 3 ? '#a4aeba' : L.metal,
    o: PartOpts = { metal: v ? 0.85 : 0.4, ...(v ? {} : { pat: PAT.HIDE }) },
    y = 0.86,
    head = (s: number, w: number, up: number, down: number) => {
      const e: [number, number][] = [
        [s * 0.02, y + 0.07],
        [s * w * 0.6, y + up * 0.55],
        [s * w, y + up],
        [s * w * 1.16, y],
        [s * w, y - down],
        [s * w * 0.55, y - down * 0.45],
        [s * 0.02, y - 0.07],
      ];
      g.push(plate(s > 0 ? e : [...e].reverse(), 0.04, m, o));
      const k: [number, number][] = [
        [s * w * 0.93, y + up * 0.9],
        [s * w * 1.02, y + up * 0.96],
        [s * w * 1.19, y],
        [s * w * 1.02, y - down * 0.96],
        [s * w * 0.93, y - down * 0.9],
        [s * w * 1.06, y],
      ];
      if (L.rar || v >= 5)
        g.push(
          plate(s > 0 ? k : [...k].reverse(), 0.048, L.rar ? L.glow : (L.ember ?? L.glow), { emis: v >= 5 ? 1.7 : 0.5 + L.rar * 0.35 }),
        );
    };
  shaft(g, L, 1.24);
  if (v === 0) head(1, 0.2, 0.09, 0.12);
  else if (v === 1) head(1, 0.24, 0.13, 0.14);
  else if (v === 2) head(1, 0.27, 0.14, 0.27);
  else {
    head(1, v >= 5 ? 0.34 : 0.3, v === 4 ? 0.28 : 0.24, v === 5 ? 0.34 : 0.24);
    if (v === 4)
      for (let i = 0; i < 3; i++)
        g.push(
          part(
            cone(0.04, 0.24, 5)
              .rotateZ(1.3 + i * 0.35)
              .translate(-0.13, y + 0.08 - i * 0.08, 0),
            BONE,
            B,
          ),
        );
    else head(-1, v >= 5 ? 0.3 : 0.26, 0.2, 0.2);
    g.push(part(cone(0.035, 0.22, 5).translate(0, 1.14, 0), v === 4 ? BONE : L.trim, v === 4 ? B : M));
  }
  g.push(part(cyl(0.045, 0.045, 0.2, 8).translate(0, y, 0), L.trim, M));
  if (v >= 3) g.push(gem(sph(0.05, 8, 6).scale(1, 1, 1.2).translate(0, y, 0), L, 1.8));
  if (v === 4) g.push(part(roughen(cyl(0.05, 0.06, 0.12, 8), 0.5, 12, 1).translate(0, 0.66, 0), FUR, H));
  if (v === 6) g.push(lit(tor(0.13, 0.014, 16).translate(0, y, 0.03), L, 1.8));
  return merge(g);
}
function hammer(L: Look): G {
  const g: G[] = [],
    v = Math.max(0, L.v),
    y = 0.92;
  shaft(g, L, 1.2, 0.03);
  if (v === 0) {
    g.push(part(roughen(cyl(0.12, 0.06, 0.5, 9), 0.25, 6, 2).translate(0, y - 0.02, 0), '#6b4a2c', { pat: PAT.BARK }));
    for (const [a, h] of [
      [0, 0],
      [2.2, 0.1],
      [4.1, -0.06],
    ])
      g.push(
        part(
          cyl(0.004, 0.014, 0.16, 5)
            .rotateZ(-1.57)
            .translate(0.17, y + 0.08 + h, 0)
            .rotateY(a),
          '#a8aeb4',
          M,
        ),
      );
  } else if (v === 1)
    g.push(
      part(roughen(box(0.42, 0.22, 0.2), 0.3, 6, 4).translate(0, y, 0), '#8a8e8a', { pat: PAT.HIDE, flat: true }),
      part(box(0.09, 0.26, 0.24).translate(0, y, 0), LE, H),
    );
  else if (v === 2) {
    g.push(part(sph(0.14, 12, 9).translate(0, y, 0), '#8b949f', M));
    for (let i = 0; i < 6; i++)
      g.push(
        part(
          cone(0.035, 0.15, 5)
            .translate(0, 0.19, 0)
            .rotateZ(1.57)
            .rotateY(i * 1.047)
            .translate(0, y, 0),
          L.trim,
          M,
        ),
      );
    g.push(part(cone(0.04, 0.16, 5).translate(0, y + 0.2, 0), L.trim, M), part(ringY(0.05, 0.018, y - 0.15), L.trim, M));
  } else if (v === 3)
    g.push(
      part(box(0.44, 0.2, 0.2).translate(0.02, y, 0), L.metal, M),
      ...[-0.18, 0.22].map((x) => part(box(0.07, 0.26, 0.26).translate(x, y, 0), L.trim, M)),
      part(cone(0.05, 0.2, 4).translate(0, y + 0.2, 0), L.trim, M),
      ...[-1, 1].map((s) => gem(box(0.1, 0.08, 0.02).translate(0.02, y, s * 0.105), L, 1.6)),
    );
  else if (v === 4)
    g.push(
      part(roughen(box(0.5, 0.3, 0.26), 0.22, 5, 7).translate(0, y, 0), '#5f6a76', { pat: PAT.HIDE, flat: true }),
      part(box(0.12, 0.36, 0.3).translate(0, y, 0), L.metal, M),
      ...[-1, 1].flatMap((s) =>
        [-0.17, 0.17].map((x) =>
          gem(
            box(0.03, 0.17, 0.02)
              .rotateZ(x * 2)
              .translate(x, y, s * 0.135),
            { ...L, rar: Math.max(1, L.rar), glow: L.rar ? L.glow : (L.ember ?? L.glow) },
            1.5,
          ),
        ),
      ),
      part(roughen(cyl(0.06, 0.07, 0.13, 8), 0.5, 12, 1).translate(0, y - 0.25, 0), FUR, H),
    );
  else if (v === 5) {
    g.push(
      part(roughen(new THREE.IcosahedronGeometry(0.22, 1), 0.3, 5, 3).scale(1.25, 0.9, 0.9).translate(0, y, 0), '#4a2226', {
        pat: PAT.MAGMA,
        flat: true,
      }),
    );
    for (let i = 0; i < 4; i++)
      g.push(
        part(
          cone(0.045, 0.32, 5)
            .rotateZ(-0.5)
            .translate(0.22, y + 0.1, 0)
            .rotateY(i * 1.571 + 0.78),
          BONE,
          B,
        ),
      );
    g.push(lit(sph(0.13, 10, 8).translate(0, y, 0.14), L, 1.8));
  } else {
    g.push(
      part(cyl(0.2, 0.2, 0.46, 8).rotateZ(1.571).translate(0, y, 0), L.metal, M),
      part(cone(0.05, 0.24, 6).translate(0, y + 0.3, 0), L.trim, M),
    );
    for (const s of [-1, 1])
      g.push(
        part(
          cyl(0.235, 0.235, 0.06, 8)
            .rotateZ(1.571)
            .translate(s * 0.22, y, 0),
          L.trim,
          M,
        ),
        lit(
          cyl(0.13, 0.13, 0.02, 12)
            .rotateZ(1.571)
            .translate(s * 0.26, y, 0),
          L,
          2,
        ),
      );
    g.push(lit(ringY(0.13, 0.016, y - 0.3), L, 1.8));
  }
  if (L.rar > 1 && v < 3) g.push(gem(ringY(0.05, 0.02, y - 0.24), L, 1.6));
  return merge(g);
}
function staff(L: Look): G {
  const g: G[] = [],
    top = 0.62,
    W = L.v >= 3 ? (L.v === 5 ? '#3a2226' : L.metal) : '#6b4a2c',
    wo: PartOpts = L.v >= 3 ? M : P,
    pole = (c = W, o = wo) => {
      g.push(
        part(cyl(0.026, 0.032, 1.6, 7).translate(0, -0.18, 0), c, o),
        part(cyl(0.044, 0.03, 0.12, 7).translate(0, -0.98, 0), L.trim, M),
        part(cyl(0.04, 0.04, 0.2, 7), LE, H),
      );
      for (const y of [0.16, -0.16]) g.push(part(tor(0.04, 0.012, 8).rotateX(1.57).translate(0, y, 0), L.trim, M));
    };
  const orb = (r: number, y = top + 0.12, col = L.glow, e = 1.9) =>
    g.push(part(new THREE.OctahedronGeometry(r, 0).scale(0.8, 1.25, 0.8).translate(0, y, 0), col, { emis: e, flat: true }));
  if (L.uniq === 'fire') {
    pole('#3a1a14', H);
    orb(0.12, top + 0.16, '#ff8a2a', 2.2);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      g.push(
        part(
          cone(0.045, 0.42, 4)
            .rotateZ(-0.3)
            .translate(0.13, top + 0.12, 0)
            .rotateY(a),
          '#5a1c12',
          M,
        ),
        part(
          cone(0.03, 0.16, 4)
            .rotateZ(-0.5)
            .translate(0.19, top + 0.34, 0)
            .rotateY(a),
          '#ff6a1a',
          { emis: 2 },
        ),
      );
    }
  } else if (L.uniq === 'winter') {
    pole('#bfe0f0', M);
    for (let i = 0; i < 7; i++)
      g.push(
        part(
          cone(0.04 + (i % 2) * 0.02, 0.36 + (i % 3) * 0.1, 5)
            .translate(0, 0.16, 0)
            .rotateZ(-0.35 - (i % 2) * 0.35)
            .rotateY(i * 0.9)
            .translate(0, top, 0),
          '#a8ecff',
          { emis: 0.7, flat: true },
        ),
      );
    orb(0.1, top + 0.24, '#e8fbff');
  } else if (L.uniq === 'tongue') {
    pole('#3a3f5a', M);
    for (const s of [-1, 1])
      g.push(
        part(new THREE.TorusGeometry(0.2, 0.028, 5, 10, 2.4).rotateZ(s > 0 ? -1.2 : 1.94).translate(0, top + 0.18, 0), '#8a94c8', M),
        part(cone(0.03, 0.16, 5).translate(s * 0.12, top + 0.42, 0), '#aab4ff', { emis: 1.8 }),
      );
    orb(0.1, top + 0.18, '#8a9cff', 2.4);
  } else if (L.uniq === 'volcano') {
    pole('#3a2622', { pat: PAT.MAGMA });
    g.push(
      part(roughen(new THREE.IcosahedronGeometry(0.19, 1), 0.3, 5, 2).translate(0, top + 0.14, 0), '#3a2622', {
        pat: PAT.MAGMA,
        flat: true,
      }),
    );
  } else if (L.uniq === 'eye') {
    pole('#2a1e40', { pat: PAT.VOID });
    g.push(
      part(sph(0.15, 12, 9).translate(0, top + 0.17, 0), '#f0e0f0'),
      part(sph(0.085, 9, 7).translate(0, top + 0.18, 0.09), '#ff2a6a', { emis: 2 }),
      part(sph(0.035, 6, 5).translate(0, top + 0.18, 0.17), '#0a0008'),
    );
    for (let i = 0; i < 5; i++)
      g.push(
        part(
          cone(0.03, 0.34, 4)
            .rotateZ(-0.7)
            .translate(0.17, top + 0.1, 0)
            .rotateY(i * 1.257),
          '#2a1e40',
          { pat: PAT.VOID },
        ),
      );
  } else if (L.v < 0) {
    // nothing equipped: a crooked branch that would rather be a tree
    g.push(
      part(roughen(cyl(0.026, 0.036, 1.5, 6), 0.5, 5, 3).translate(0, -0.18, 0), '#6b4a2c', { pat: PAT.BARK }),
      part(cyl(0.012, 0.022, 0.3, 5).rotateZ(-0.6).translate(0.08, 0.68, 0), '#6b4a2c', P),
      part(cyl(0.01, 0.02, 0.24, 5).rotateZ(0.5).translate(-0.06, 0.64, 0), '#6b4a2c', P),
      part(sph(0.07, 6, 4).scale(1, 0.35, 0.6).rotateZ(0.6).translate(0.2, 0.84, 0), '#6fae3a', C),
      part(sph(0.05, 6, 4).scale(1, 0.35, 0.6).rotateZ(-0.6).translate(-0.14, 0.78, 0), '#86c04a', C),
    );
  } else if (L.v === 0) {
    // a broom, bristles up
    g.push(
      part(cyl(0.024, 0.026, 1.6, 7).translate(0, -0.18, 0), '#9a7448', P),
      part(roughen(cyl(0.15, 0.05, 0.36, 9), 0.4, 16, 2).translate(0, top + 0.18, 0), '#c8a04c', { pat: PAT.HIDE }),
      part(ringY(0.066, 0.02, top + 0.05), '#8a3a2a', H),
      part(ringY(0.09, 0.016, top + 0.13), '#8a3a2a', H),
    );
    if (L.rar) orb(0.05, top + 0.4);
  } else if (L.v === 1) {
    pole();
    g.push(
      part(
        tor(0.12, 0.03, 12)
          .scale(1, 1.15, 1)
          .translate(0, top + 0.14, 0),
        '#6b4a2c',
        P,
      ),
    );
    orb(0.06, top + 0.14, L.rar ? L.glow : '#ffcf7a', 1.2);
  } else if (L.v === 2) {
    pole();
    orb(0.13, top + 0.16, L.rar ? L.glow : '#8fe0a0', 1.1 + L.rar * 0.25);
    for (let i = 0; i < 4; i++)
      g.push(
        part(
          cone(0.03, 0.26, 4)
            .rotateZ(-0.22)
            .translate(0.09, top + 0.08, 0)
            .rotateY(i * 1.571),
          L.trim,
          M,
        ),
      );
  } else if (L.v === 3) {
    pole();
    g.push(
      part(tor(0.19, 0.022, 18).translate(0, top + 0.19, 0), L.trim, M),
      part(
        tor(0.19, 0.014, 18)
          .rotateY(1.571)
          .translate(0, top + 0.19, 0),
        L.metal,
        M,
      ),
    );
    orb(0.09, top + 0.19, L.rar ? L.glow : '#8aa8ff');
    for (let i = 0; i < 4; i++) g.push(lit(box(0.07, 0.025, 0.07).translate(0, -0.6 + i * 0.13, 0), L, 1.3));
  } else if (L.v === 4) {
    pole();
    for (let i = 0; i < 6; i++)
      g.push(
        part(
          cone(0.045, 0.3 + (i % 3) * 0.12, 5)
            .translate(0, 0.12, 0)
            .rotateZ(-0.3 - (i % 2) * 0.4)
            .rotateY(i * 1.047)
            .translate(0, top, 0),
          '#bfeaff',
          { emis: 0.55, flat: true },
        ),
      );
    g.push(fur(0.05, 0.035, top - 0.05, '#e8eef4'));
    orb(0.08, top + 0.3);
  } else if (L.v === 5) {
    pole();
    for (let i = 0; i < 4; i++)
      g.push(
        part(
          new THREE.TorusGeometry(0.2, 0.026, 5, 8, 2.1)
            .rotateZ(-0.7)
            .translate(-0.02, top + 0.16, 0)
            .rotateY(i * 1.571),
          '#3a2226',
          M,
        ),
        lit(
          cone(0.022, 0.12, 4)
            .translate(0.13, top + 0.4, 0)
            .rotateY(i * 1.571),
          L,
          1.6,
        ),
      );
    g.push(lit(roughen(sph(0.12, 10, 8), 0.4, 8, 2).translate(0, top + 0.17, 0), L, 1.9));
    orb(0.05, top + 0.38);
  } else {
    pole();
    g.push(
      part(new THREE.TorusGeometry(0.23, 0.035, 5, 16, 4.4).rotateZ(-0.6).translate(0, top + 0.24, 0), L.trim, M),
      lit(
        tor(0.32, 0.01, 22)
          .rotateX(1.2)
          .translate(0, top + 0.24, 0),
        L,
        1.8,
      ),
    );
    orb(0.12, top + 0.24, L.rar ? L.glow : '#e8d8ff', 2.2);
    for (let i = 0; i < 5; i++)
      g.push(
        lit(
          oct(0.035, 1.5)
            .translate(0.32, 0, 0)
            .rotateY(i * 1.257)
            .rotateX(0.35)
            .translate(0, top + 0.24, 0),
          L,
          2,
        ),
      );
  }
  return merge(g);
}
function scythe(L: Look): G {
  const g: G[] = [],
    v = Math.max(0, L.v),
    m = ['#8a6a58', '#a4aeba', BONE, L.metal, '#cfeeff', '#4a2226', '#e8dcff'][v],
    o: PartOpts = v === 0 ? { pat: PAT.HIDE, metal: 0.4 } : v === 2 ? B : { metal: 0.85, emis: v === 4 ? 0.25 : 0 },
    y = 0.66,
    k = 0.8 + v * 0.05;
  const c = v >= 3 ? (v === 5 ? '#3a2226' : dark(L.metal, 0.6)) : '#6b4a2c';
  g.push(
    part(cyl(0.026, 0.032, 1.66, 7).translate(0, -0.15, 0), c, v >= 3 ? M : P),
    part(cyl(0.04, 0.04, 0.2, 7), LE, H),
    part(cyl(0.05, 0.05, 0.14, 7).translate(0, y, 0), L.trim, M),
    part(cyl(0.016, 0.016, 0.14, 5).rotateZ(1.2).translate(-0.06, -0.3, 0), c, P),
  );
  const arc = (a: number, r0: number, r1: number): [number, number][] => {
    const out: [number, number][] = [],
      back: [number, number][] = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9,
        x = t * 0.62 * k,
        q = y + 0.1 + Math.sin(t * 2.2 + 0.25) * 0.16 * k - t * t * 0.28 * k,
        w = (r0 * (1 - t) + 0.004) * a;
      out.push([x, q + w * r1]);
      back.unshift([x, q - w]);
    }
    return [...out, ...back].reverse();
  };
  g.push(plate(arc(1, 0.1, 0.35), 0.03, m, o));
  if (L.rar || v >= 4) {
    const e = arc(1, 0.1, -0.7);
    g.push(plate(e, 0.038, L.rar ? L.glow : (L.ember ?? L.glow), { emis: 0.7 + L.rar * 0.3 }));
  }
  if (v >= 3)
    g.push(
      gem(oct(0.06, 1.3).translate(0, y + 0.16, 0), L, 1.9),
      part(
        cone(0.04, 0.2, 5)
          .rotateZ(1.9)
          .translate(-0.12, y + 0.02, 0),
        L.trim,
        M,
      ),
    );
  if (v === 4) g.push(fur(0.05, 0.035, y - 0.1, '#e8eef4'));
  if (v === 6) g.push(lit(tor(0.16, 0.012, 18).translate(0, y + 0.1, 0), L, 1.8));
  return merge(g);
}
/** Plain stand-ins until these weapons have models of their own. */
const dagger = (L: Look): G => sword(L).clone().scale(0.7, 0.42, 0.7);
const bow = (L: Look): G =>
  merge([
    part(new THREE.TorusGeometry(0.75, 0.02, 6, 20, 1.95).rotateZ(-0.975).translate(-0.75, 0, 0).rotateY(-1.571), L.trim, P),
    part(cyl(0.03, 0.03, 0.2, 8), LE, H),
  ]);
const crossbow = (L: Look): G =>
  merge([part(box(0.06, 0.8, 0.07).translate(0, 0.25, 0), LE, P), part(box(0.7, 0.05, 0.03).translate(0, 0.56, 0), L.trim, M)]);
const MAKE: Record<WeaponKind, (L: Look) => G> = { sword, axe, hammer, staff, scythe, dagger, claw: dagger, bow, crossbow };
const weapon = (L: Look, cls: Cls): G => MAKE[(L.uniq || L.v < 0 ? undefined : L.k) ?? KINDS[cls][0]](L);

// ------------------------------------------------------------------ the body under the clothes
/** Hair and eyes. */
const FACE: Record<Cls, [hair: string, eyes: string]> = {
  knight: ['#6a3a1e', '#4a2c18'],
  mage: ['#e4e0d8', '#3a6ac0'],
  rogue: ['#2a2430', '#5a7a4a'],
  archer: ['#a84a1e', '#3a7a5a'],
};
export function head(cls: Cls, hair: 'full' | 'cap' | 'none' = 'full'): G[] {
  const skin = SKIN[cls],
    old = cls === 'mage',
    [HA, EY] = FACE[cls],
    fine = cls === 'archer',
    g: G[] = [formHead(cls, skin, HA).clone()];
  for (const s of [-1, 1])
    g.push(
      part(sph(0.0205, 12, 8).translate(s * 0.05, 0.13, 0.1175), '#cfc6ba'),
      part(
        sph(0.0125, 10, 6)
          .scale(1, 1.1, 0.6)
          .translate(s * 0.049, 0.129, 0.1345),
        EY,
      ),
      part(sph(0.0036, 6, 4).translate(s * 0.045, 0.1345, 0.1425), '#ffffff', { emis: 0.8 }),
      part(
        box(fine ? 0.05 : 0.056, old ? 0.021 : fine ? 0.01 : 0.016, 0.022)
          .rotateZ(-s * (old ? 0.26 : fine ? -0.12 : 0.12))
          .rotateY(s * 0.42)
          .translate(s * 0.055, 0.172, 0.135),
        old ? '#f0ece4' : dark(HA, 0.75),
        H,
      ),
    );
  if (old) g.push(paint(formBeard(), '#e8e4dc', H));
  if (hair !== 'none') g.push(paint(formHair(cls, hair === 'cap'), HA, H));
  return g;
}
/** A knight who has carried things, and a mage who has read about it. */
export function skinTorso(cls: Cls): G[] {
  const g = body(formTorso(cls), SKIN[cls]);
  if (cls === 'archer') {
    // a linen top that follows the body, so nothing can poke through it
    const { position: p, normal: n, aCol: c, aMat: m } = g.attributes,
      k = new THREE.Color('#7a9468');
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < 0.19 || y > 0.415) continue;
      p.setXYZ(i, p.getX(i) + n.getX(i) * 0.006, y, p.getZ(i) + n.getZ(i) * 0.006);
      c.setXYZ(i, k.r, k.g, k.b);
      m.setXYZW(i, 0, 0, PAT.CLOTH, 0);
    }
  }
  return [g];
}
/** White shorts with red hearts for the knight, striped ones for the mage. */
function shorts(
  cls: Cls,
  c = cls === 'rogue' ? '#4a4658' : cls === 'archer' ? '#5a7a4c' : '#f0ece4',
  dot = cls === 'rogue' ? '#a83248' : cls === 'archer' ? '#3c5434' : '#d8283c',
) {
  const h: G[] = [
      part(
        lathe(
          [
            [0.158, 0.09],
            [0.175, 0.03],
            [0.18, -0.06],
            [0.165, -0.13],
            [0.0, -0.15],
          ],
          14,
        ).scale(1, 1, 0.8),
        c,
        C,
      ),
      part(cyl(0.163, 0.166, 0.035, 14).scale(1, 1, 0.8).translate(0, 0.082, 0), cls === 'mage' ? '#4a6ab0' : dot, C),
    ],
    t: G[] = [part(cyl(0.108, 0.115, 0.2, 10).translate(0, -0.07, 0), c, C), part(sph(0.107, 14, 8).translate(0, 0.02, 0), c, C)];
  if (cls === 'rogue' || cls === 'archer') return { hips: h, thigh: t };
  if (cls === 'mage')
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      h.push(part(box(0.024, 0.17, 0.014).translate(0, -0.03, 0.176).rotateY(a).scale(1, 1, 0.82), '#6a8ad0', C));
      if (i % 2) t.push(part(box(0.024, 0.19, 0.012).translate(0, -0.07, 0.108).rotateY(a), '#6a8ad0', C));
    }
  else {
    const heart = (y: number, r: number, a: number, s = 1) =>
      [
        part(box(0.034, 0.034, 0.014).rotateZ(0.785).translate(0, y, r).rotateY(a), dot),
        ...[-1, 1].map((q) =>
          part(
            box(0.024, 0.024, 0.014)
              .translate(q * 0.013, y + 0.015, r)
              .rotateY(a),
            dot,
          ),
        ),
      ].map((q) => q.scale(1, 1, s));
    for (let i = 0; i < 6; i++) h.push(...heart(i % 2 ? 0.01 : -0.055, 0.178, i * 1.047 + 0.3, 0.84));
    for (let i = 0; i < 3; i++) t.push(...heart(-0.09, 0.112, i * 2.1 + 0.4));
  }
  return { hips: h, thigh: t };
}

// ------------------------------------------------------------------ head
function eyes(g: G[], col: string, y = 0.145, z = 0.185, w = 0.05) {
  g.push(part(box(0.2, 0.036, 0.08).translate(0, y, z - 0.04), '#06080c'));
  for (const s of [-1, 1]) g.push(part(box(0.055, 0.024, 0.03).translate(s * w, y, z), col, { emis: 1.7 }));
}
function helm(L: Look, solo = false, cls: Cls = 'knight'): G[] {
  const g: G[] = [],
    under = (h: 'full' | 'cap' | 'none') => (solo ? [] : head(cls, h)),
    base = (c = L.metal, o = M) => {
      g.push(
        part(sph(0.175, 16, 10).scale(0.95, 1.12, 1.04).translate(0, 0.15, 0), c, o),
        part(cyl(0.165, 0.135, 0.17, 14).translate(0, 0.05, 0.005), dark(c, 0.7), o),
      );
    },
    band = () => g.push(part(tor(0.176, 0.016, 18).rotateX(1.571).translate(0, 0.19, 0), L.trim, M)),
    nose = () => g.push(part(box(0.034, 0.2, 0.05).translate(0, 0.08, 0.17), L.trim, M));
  const eye = L.rar ? L.glow : (L.ember ?? '#7fe6ff');
  if (L.uniq === 'crown') {
    base('#c8ced8');
    eyes(g, '#a8ff5a');
    nose();
    g.push(
      part(cyl(0.2, 0.18, 0.1, 14).translate(0, 0.25, 0), '#ffc83c', M),
      part(sph(0.15, 12, 8).scale(1, 0.9, 1).translate(0, 0.32, 0), '#6fe02c', { emis: 0.5 }),
      ...spikes(6, 0.19, 0.16, 0.04, 0.35, '#ffc83c', M, 0.1),
    );
  } else if (L.uniq === 'berserk') {
    base('#7a2a2a');
    eyes(g, '#ff3a2a');
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            cone(0.055 - i * 0.011, 0.14, 6)
              .rotateZ(-s * (0.9 - i * 0.32))
              .translate(s * (0.2 + i * 0.045), 0.22 + i * 0.09, 0),
            i < 3 ? '#e0d4b8' : '#ff5a3a',
            i < 3 ? { pat: PAT.BONE } : { emis: 1 },
          ),
        );
    g.push(part(box(0.16, 0.1, 0.06).translate(0, 0.02, 0.17), '#e0d4b8', { pat: PAT.BONE }));
  } else if (L.uniq === 'spore') {
    base('#8a7a9a');
    eyes(g, '#7fffe0');
    g.push(
      part(sph(0.31, 18, 7, 0, 1.6).scale(1, 0.72, 1).translate(0, 0.24, 0), '#a03a8a', { pat: PAT.FUNGUS, emis: 0.9 }),
      part(cyl(0.3, 0.16, 0.05, 18).translate(0, 0.22, 0), '#e58bff', { emis: 0.6 }),
    );
  } else if (L.v < 0) g.push(...under('full'));
  else if (L.v === 0) {
    // a cooking pot, handle and all
    g.push(
      ...under('none'),
      part(cyl(0.165, 0.185, 0.19, 14).rotateX(-0.12).translate(0, 0.27, -0.01), '#5c6068', { metal: 0.6, pat: PAT.HIDE }),
      part(ringY(0.187, 0.016, 0.18).rotateX(-0.1), '#74787f', M),
      part(cyl(0.02, 0.024, 0.26, 6).rotateZ(1.35).translate(0.29, 0.28, 0), '#7a5636', P),
      part(sph(0.03, 6, 5).translate(-0.19, 0.27, 0), '#74787f', M),
    );
    if (L.rar) g.push(gem(oct(0.035).translate(0, 0.27, 0.19), L));
  } else if (L.v === 1) {
    g.push(
      ...under('cap'),
      part(sph(0.178, 14, 9, 0, 1.7).scale(0.98, 1.1, 1.05).rotateX(-0.2).translate(0, 0.15, -0.012), L.metal, H),
      part(ringY(0.177, 0.018, 0.0).rotateX(-0.12).translate(0, 0.19, 0), dark(L.metal), H),
      part(box(0.03, 0.025, 0.36).translate(0, 0.345, -0.03).rotateX(-0.05), dark(L.metal), H),
    );
    for (const s of [-1, 1])
      g.push(
        part(
          box(0.03, 0.17, 0.11)
            .rotateZ(-s * 0.1)
            .translate(s * 0.148, 0.1, -0.01),
          L.metal,
          H,
        ),
        part(sph(0.018, 6, 4).translate(s * 0.165, 0.18, 0.04), L.trim, M),
      );
    if (L.rar) g.push(gem(oct(0.035).translate(0, 0.22, 0.18), L));
  } else if (L.v === 2) {
    g.push(
      ...under('none'),
      part(sph(0.178, 16, 9, 0, 1.6).scale(0.98, 1.2, 1.05).translate(0, 0.17, 0), L.metal, M),
      part(ringY(0.18, 0.02, 0.175), L.trim, M),
      part(box(0.036, 0.15, 0.03).translate(0, 0.12, 0.185), L.trim, M),
      part(cone(0.03, 0.08, 6).translate(0, 0.4, 0), L.trim, M),
      part(
        lathe(
          [
            [0.165, 0.17],
            [0.17, 0.05],
            [0.2, -0.05],
          ],
          14,
          2.2,
        ),
        '#767e88',
        { metal: 0.7, pat: PAT.HIDE },
      ),
      gem(oct(0.03).translate(0, 0.22, 0.195), L),
    );
  } else if (L.v === 3) {
    base();
    eyes(g, eye);
    nose();
    band();
    g.push(part(box(0.03, 0.08, 0.3).translate(0, 0.33, -0.02), L.trim, M), gem(oct(0.035).translate(0, 0.23, 0.18), L));
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        g.push(part(box(0.012, 0.03, 0.02).translate(s * (0.05 + i * 0.025), 0.05, 0.155 - i * 0.012), '#0a0c10'));
  } else if (L.v === 4) {
    // a wolf's head pulled over a dark helmet
    base();
    eyes(g, eye, 0.12);
    const F = '#8d8f98';
    g.push(
      part(
        roughen(sph(0.21, 14, 9, 0, 1.75), 0.25, 9, 3)
          .scale(1, 1.05, 1.1)
          .translate(0, 0.18, -0.03),
        F,
        H,
      ),
      part(box(0.15, 0.08, 0.2).rotateX(0.16).translate(0, 0.265, 0.2), mix(F, '#ffffff', 0.15), H),
      part(sph(0.032, 6, 5).translate(0, 0.28, 0.305), '#14141a'),
      fur(0.19, 0.06, 0.02, F),
    );
    for (const s of [-1, 1])
      g.push(
        part(
          cone(0.055, 0.17, 4)
            .rotateZ(-s * 0.2)
            .translate(s * 0.12, 0.44, -0.04),
          F,
          H,
        ),
        part(
          cone(0.016, 0.07, 4)
            .rotateX(Math.PI)
            .translate(s * 0.055, 0.2, 0.27),
          '#f4ecd8',
          B,
        ),
        gem(sph(0.02, 6, 4).translate(s * 0.075, 0.33, 0.14), { ...L, rar: Math.max(1, L.rar), glow: eye }, 1.6),
      );
  } else if (L.v === 5) {
    base();
    eyes(g, eye);
    g.push(
      part(cone(0.1, 0.24, 5).rotateX(1.35).translate(0, 0.07, 0.2), L.metal, M),
      ...[0, 1, 2, 3].map((i) =>
        part(
          cone(0.03, 0.14 - i * 0.015, 4)
            .rotateX(-0.3 - i * 0.35)
            .translate(0, 0.36 - i * 0.05, 0.02 - i * 0.075),
          L.trim,
          B,
        ),
      ),
      lit(box(0.03, 0.02, 0.05).translate(0, 0.02, 0.24), L, 1.5),
      gem(oct(0.035).translate(0, 0.25, 0.18), L),
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            cone(0.052 - i * 0.011, 0.15, 6)
              .rotateX(-0.5)
              .rotateZ(-s * (0.95 - i * 0.28))
              .translate(s * (0.18 + i * 0.05), 0.24 + i * 0.075, -0.04 - i * 0.05),
            i < 3 ? L.trim : (L.ember ?? '#ff6a1a'),
            i < 3 ? B : { emis: 1 },
          ),
        );
  } else {
    base();
    eyes(g, eye);
    nose();
    band();
    g.push(part(sph(0.1, 10, 6, 0, 1.57).translate(0, 0.33, 0), L.trim, M), gem(oct(0.045, 1.4).translate(0, 0.25, 0.185), L, 2));
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.42;
      g.push(
        part(
          cone(0.026, 0.3 - Math.abs(i - 3) * 0.035, 4)
            .translate(0, 0.3, 0)
            .rotateZ(-a)
            .translate(0, 0.17, -0.06),
          L.trim,
          M,
        ),
      );
    }
    g.push(lit(new THREE.TorusGeometry(0.27, 0.015, 5, 24, 3.6).rotateZ(-0.23).translate(0, 0.19, -0.09), L, 1.8));
  }
  return g;
}
function hat(L: Look, solo = false): G[] {
  const g: G[] = [],
    face = (h: 'full' | 'cap' | 'none' = 'cap') => {
      if (!solo) g.push(...head('mage', h));
    };
  const pointy = (h: number, w: number, bend = 0.18, c = L.cloth) => {
    const q = lathe(
        [
          [0.19, 0],
          [0.185, 0.05],
          [0.13, h * 0.4],
          [0.07, h * 0.75],
          [0.0, h],
        ],
        14,
      ),
      p = q.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / h;
      p.setZ(i, p.getZ(i) - t * t * bend * 1.6);
      p.setY(i, p.getY(i) - t * t * bend * 0.5);
      p.setX(i, p.getX(i) + Math.sin(t * 5) * 0.03 * t);
    }
    q.computeVertexNormals();
    g.push(
      part(q.translate(0, 0.2, -0.01), c, C),
      part(
        cyl(w, w * 1.04, 0.035, 20)
          .rotateX(-0.08)
          .translate(0, 0.205, 0),
        c,
        C,
      ),
      part(cyl(0.197, 0.2, 0.06, 14).translate(0, 0.245, 0), L.trim, { ...C, metal: 0.4 }),
      gem(new THREE.OctahedronGeometry(0.045).translate(0, 0.25, 0.2), L),
    );
  };
  if (L.uniq === 'crown') {
    face();
    g.push(
      part(cyl(0.2, 0.175, 0.1, 14).translate(0, 0.24, 0), '#ffc83c', M),
      part(sph(0.15, 12, 8).translate(0, 0.32, 0), '#6fe02c', { emis: 0.5 }),
      ...spikes(6, 0.19, 0.17, 0.04, 0.35, '#ffc83c', M, 0.1),
    );
  } else if (L.uniq === 'spore') {
    face();
    g.push(
      part(sph(0.4, 20, 8, 0, 1.6).scale(1, 0.85, 1).translate(0, 0.2, 0), '#a03a8a', { pat: PAT.FUNGUS, emis: 0.9 }),
      part(cyl(0.39, 0.16, 0.06, 20).translate(0, 0.18, 0), '#e58bff', { emis: 0.6 }),
    );
  } else if (L.uniq === 'berserk') {
    face();
    pointy(0.44, 0.27, 0.3, '#7a1a2a');
    for (const s of [-1, 1])
      g.push(
        part(
          cone(0.05, 0.3, 6)
            .rotateZ(-s * 0.8)
            .translate(s * 0.27, 0.34, 0),
          '#e0d4b8',
          { pat: PAT.BONE },
        ),
      );
  } else if (L.v < 0) face('full');
  else if (L.v === 0) {
    face();
    const c = L.cloth;
    g.push(
      part(
        lathe(
          [
            [0.172, 0],
            [0.165, 0.09],
            [0.1, 0.2],
            [0.05, 0.28],
          ],
          12,
        )
          .rotateX(-0.2)
          .translate(0, 0.19, 0),
        c,
        C,
      ),
      part(cyl(0.05, 0.024, 0.24, 8).rotateX(-2.1).translate(0, 0.42, -0.17), c, C),
      part(cyl(0.024, 0.016, 0.16, 7).rotateX(-2.9).translate(0, 0.38, -0.28), c, C),
      part(roughen(sph(0.055, 8, 6), 0.4, 12, 2).translate(0, 0.28, -0.3), L.rar ? L.glow : '#f4f0e8', L.rar ? { emis: 0.7 } : H),
      part(ringY(0.172, 0.03, 0).rotateX(-0.2).translate(0, 0.2, 0), '#f0ece4', C),
    );
    for (const y of [0.29, 0.36])
      g.push(
        part(
          ringY(y < 0.3 ? 0.145 : 0.1, 0.014, 0)
            .rotateX(-0.25)
            .translate(0, y, -0.03),
          '#f0ece4',
          C,
        ),
      );
  } else if (L.v === 1) {
    face('none');
    g.push(
      part(sph(0.205, 14, 9, 0, 2.1).scale(1, 1.12, 1.08).rotateX(-0.45).translate(0, 0.14, -0.035), L.cloth, C),
      part(cone(0.09, 0.2, 8).rotateX(-1.0).translate(0, 0.27, -0.19), L.cloth, C),
      fur(0.13, 0.04, -0.03, dark(L.cloth, 0.7), 5),
    );
    if (L.rar) g.push(gem(oct(0.035).translate(0, 0.33, 0.12), L));
  } else if (L.v === 2) {
    face();
    pointy(0.36, 0.38, 0.32);
    g.push(part(cone(0.02, 0.26, 4).scale(1, 1, 0.4).rotateZ(-0.7).rotateX(-0.4).translate(0.2, 0.36, -0.06), '#e8e0d0', C));
  } else if (L.v === 3) {
    face();
    pointy(0.54, 0.31);
    for (let i = 0; i < 5; i++)
      g.push(
        lit(
          box(0.026, 0.045, 0.012)
            .rotateZ(0.4)
            .translate(0, 0.25 + (i % 2) * 0.09, 0.2 - (i % 2) * 0.035)
            .rotateY(i * 1.257 + 0.6),
          L,
          1.4,
        ),
      );
  } else if (L.v === 4) {
    face('none');
    g.push(
      part(sph(0.2, 14, 9, 0, 1.9).scale(1, 1.1, 1.06).rotateX(-0.5).translate(0, 0.14, -0.035), L.cloth, C),
      part(
        roughen(new THREE.TorusGeometry(0.165, 0.045, 6, 16), 0.5, 12, 3)
          .rotateX(-0.25)
          .translate(0, 0.15, 0.05),
        '#f0f4f8',
        H,
      ),
    );
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.36;
      g.push(
        part(
          cone(0.03, 0.26 - Math.abs(i - 3) * 0.04, 5)
            .translate(0, 0.31, 0)
            .rotateZ(-a)
            .translate(0, 0.14, 0.02),
          '#bfeaff',
          { emis: 0.55, flat: true },
        ),
      );
    }
    g.push(gem(oct(0.045, 1.4).translate(0, 0.31, 0.12), L, 2));
  } else if (L.v === 5) {
    face('none');
    g.push(
      part(sph(0.205, 14, 9, 0, 2.1).scale(1, 1.14, 1.08).rotateX(-0.45).translate(0, 0.15, -0.035), L.cloth, C),
      part(ringY(0.16, 0.022, 0.24), L.metal, M),
      gem(oct(0.045, 1.5).translate(0, 0.28, 0.17), L, 2),
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            cone(0.045 - i * 0.009, 0.14, 6)
              .rotateZ(-s * (0.75 - i * 0.32))
              .translate(s * (0.17 + i * 0.035), 0.3 + i * 0.09, -0.02),
            i < 2 ? '#3a2226' : (L.ember ?? '#ff7a2a'),
            i < 2 ? M : { emis: 0.7 + i * 0.3 },
          ),
        );
  } else {
    face();
    pointy(0.64, 0.33, 0.1);
    g.push(lit(new THREE.TorusGeometry(0.3, 0.014, 5, 24).rotateX(1.25).translate(0, 0.46, -0.06), L, 1.6));
    for (let i = 0; i < 6; i++)
      g.push(
        lit(
          oct(i % 2 ? 0.02 : 0.032, 1.4)
            .translate(0.3, 0, 0)
            .rotateY(i * 1.047)
            .rotateX(-0.32)
            .translate(0, 0.46, -0.06),
          { ...L, ember: L.trim },
          2,
        ),
      );
    for (let i = 0; i < 6; i++)
      g.push(
        lit(
          box(0.016, 0.016, 0.012)
            .translate(0, 0.28 + (i % 3) * 0.08, 0.185 - (i % 3) * 0.035)
            .rotateY(i * 1.05 + 0.4),
          { ...L, ember: '#f4f0ff' },
          1.6,
        ),
      );
  }
  return g;
}

// ------------------------------------------------------------------ body
interface Piece {
  torso: G[];
  hips: G[];
  ua: G[];
  fa: G[];
}
function chest(L: Look, cls: Cls): Piece {
  const g: G[] = [],
    h: G[] = [],
    ua: G[] = [],
    fa: G[] = [],
    v = L.v,
    c = L.cloth,
    d = dark(c, 0.65),
    m = L.metal,
    skin = SKIN[cls];
  if (v < 0)
    return {
      torso: skinTorso(cls),
      hips: [],
      ua: [body(formUpper(cls), skin)],
      fa: [],
    };
  const neck = body(cyl(0.066, 0.075, 0.08, 9).translate(0, 0.53, 0), dark(skin, 0.88));
  g.push(neck);
  if (cls === 'mage') {
    const sleeve = (w: number, col: string, trim: string, o: PartOpts = GC) => {
      ua.push(part(cyl(0.072, 0.066, 0.3, 9).translate(0, -0.14, 0), col, C), part(sph(0.085, 9, 6), col, C));
      fa.push(
        part(cyl(0.064, w, 0.24, 10).translate(0, -0.12, 0), col, C),
        part(cyl(w + 0.004, w + 0.006, 0.035, 10).translate(0, -0.24, 0), trim, o),
      );
    };
    const pat = v === 6 ? ({ pat: PAT.CLOTH, emis: 0.12 } as PartOpts) : C;
    g.push(
      part(
        lathe(
          [
            [0.15, 0],
            [0.165, 0.12],
            [0.2, 0.26],
            [0.215, 0.36],
            [0.17, 0.46],
            [0.08, 0.52],
          ],
          14,
        ).scale(1, 1, 0.8),
        c,
        pat,
      ),
    );
    const skirt = (len: number, w: number, gap: number, col = c, hem = L.trim, ho: PartOpts = GC) =>
      h.push(
        part(
          folds(
            lathe(
              [
                [0.17, 0.08],
                [0.18, 0],
                [0.18 + w * 0.36, -len * 0.3],
                [0.18 + w * 0.75, -len * 0.64],
                [0.18 + w, -len],
              ],
              64,
              gap,
            ),
            9,
            0.1,
            len,
          ),
          col,
          pat,
        ),
        part(
          folds(
            lathe(
              [
                [0.18 + w, -len + 0.06],
                [0.195 + w, -len],
                [0.17 + w, -len - 0.01],
              ],
              64,
              gap,
            ),
            9,
            0.1,
            len,
          ),
          hem,
          ho,
        ),
      );
    const belt = (col = LE, buckle = L.trim) =>
      h.push(
        part(cyl(0.186, 0.19, 0.07, 14).scale(1, 1, 0.92).translate(0, 0.03, 0), col, H),
        part(box(0.08, 0.085, 0.04).translate(0, 0.03, 0.175), buckle, M),
      );
    const stole = (col: string, o: PartOpts = GC) => {
      for (const s of [-1, 1])
        g.push(
          part(
            box(0.065, 0.42, 0.03)
              .rotateX(0.05)
              .rotateZ(s * 0.1)
              .translate(s * 0.085, 0.25, 0.155),
            col,
            o,
          ),
        );
    };
    if (v === 0) {
      // nightshirt, to the knees
      sleeve(0.082, c, '#f0ece4', C);
      skirt(0.36, 0.1, 0, c, '#f0ece4', C);
      for (let i = 0; i < 10; i++)
        h.push(
          part(
            box(0.022, 0.38, 0.012)
              .rotateX(-0.3)
              .translate(0, -0.14, 0.225)
              .rotateY(i * 0.628),
            '#f0ece4',
            C,
          ),
        );
      for (let i = 0; i < 3; i++)
        g.push(part(sph(0.018, 6, 4).translate(0, 0.18 + i * 0.1, 0.17), L.rar ? L.glow : '#f4f0e8', L.rar ? { emis: 1 } : {}));
      g.push(part(ringY(0.105, 0.028, 0.5), '#f0ece4', C));
    } else if (v === 1) {
      sleeve(0.085, c, dark(c, 0.7), C);
      skirt(0.42, 0.13, 0.9, c, dark(c, 0.7), C);
      belt();
      g.push(
        part(ringY(0.115, 0.03, 0.49), dark(c, 0.7), C),
        part(box(0.12, 0.13, 0.02).rotateZ(0.2).translate(-0.09, 0.2, 0.155), dark(c, 1.25), C),
      );
      h.push(part(cyl(0.05, 0.06, 0.12, 7).translate(0.21, -0.04, 0.05), LE, H));
      if (L.rar) g.push(gem(oct(0.035).translate(0, 0.42, 0.165), L));
    } else if (v === 2) {
      sleeve(0.095, c, '#c8b890', C);
      skirt(0.66, 0.2, 0.75);
      belt();
      stole(d, C);
      g.push(part(ringY(0.13, 0.045, 0.48), d, C), gem(oct(0.04).translate(0, 0.42, 0.18), L));
      h.push(
        part(cyl(0.05, 0.06, 0.14, 7).translate(0.21, -0.05, 0.05), LE, H),
        part(box(0.1, 0.13, 0.05).translate(-0.2, -0.05, 0.08), '#8a2f3a', H),
        part(cyl(0.02, 0.02, 0.1, 6).translate(0.14, -0.05, 0.16), '#8fe0a0', { emis: 0.5 }),
      );
    } else if (v === 3) {
      sleeve(0.125, c, L.trim);
      skirt(0.76, 0.24, 0.55);
      belt('#2a2438');
      stole(L.trim);
      g.push(part(ringY(0.12, 0.035, 0.49), d, C), gem(oct(0.055).translate(0, 0.41, 0.185), L));
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
          g.push(
            lit(
              box(0.026, 0.034, 0.012)
                .rotateZ(i)
                .translate(s * (0.1 - i * 0.012), 0.12 + i * 0.085, 0.178),
              L,
              1.3,
            ),
          );
      for (let i = 0; i < 9; i++)
        h.push(
          lit(
            box(0.03, 0.045, 0.014)
              .rotateZ(i * 0.8)
              .translate(0, -0.6, 0.387)
              .rotateY(0.55 + i * 0.65),
            L,
            1.1,
          ),
        );
    } else if (v === 4) {
      sleeve(0.12, c, '#f0f4f8', H);
      skirt(0.76, 0.23, 0.5, c, '#f0f4f8', H);
      belt('#5a7a94', '#dff2ff');
      g.push(
        fur(0.155, 0.075, 0.47, '#f0f4f8'),
        gem(oct(0.05, 1.5).translate(0, 0.36, 0.2), L),
        part(box(0.05, 0.4, 0.03).translate(0, 0.2, 0.155), '#e8f4ff', C),
      );
      h.push(fur(0.395, 0.045, -0.73, '#f0f4f8', 7));
      for (let i = 0; i < 6; i++)
        h.push(
          part(
            cone(0.022, 0.14, 4)
              .rotateX(Math.PI)
              .translate(0, -0.06, 0.2)
              .rotateY(i * 1.05 + 0.5),
            '#bfeaff',
            { emis: 0.5, flat: true },
          ),
        );
    } else if (v === 5) {
      sleeve(0.13, c, L.ember ?? '#ff7a2a', { emis: 0.8 });
      skirt(0.62, 0.22, 0.8, c, '#2a1418', C);
      belt('#2a1a1c', L.trim);
      stole('#2a1418', C);
      for (let i = 0; i < 13; i++) {
        const a = 0.55 + i * 0.43;
        h.push(
          part(
            cone(0.07, 0.24, 4)
              .scale(1, 1, 0.25)
              .rotateX(Math.PI - 0.28)
              .translate(0, -0.68, 0.405)
              .rotateY(a),
            c,
            C,
          ),
          lit(
            cone(0.028, 0.08, 4)
              .scale(1, 1, 0.4)
              .rotateX(Math.PI - 0.28)
              .translate(0, -0.79, 0.43)
              .rotateY(a),
            L,
            1.1,
          ),
        );
      }
      g.push(part(ringY(0.13, 0.03, 0.49), '#3a2226', M), gem(oct(0.055).translate(0, 0.4, 0.19), L));
      for (let i = 0; i < 3; i++)
        g.push(
          lit(
            box(0.1 - i * 0.02, 0.014, 0.014)
              .rotateZ(i % 2 ? 0.3 : -0.3)
              .translate(0, 0.14 + i * 0.075, 0.165),
            L,
            1.3,
          ),
        );
    } else {
      sleeve(0.15, c, L.trim);
      skirt(0.78, 0.28, 0.5);
      belt('#0e0a20', L.trim);
      stole(mix(c, '#8a6aff', 0.35), { pat: PAT.CLOTH, emis: 0.2 });
      g.push(
        part(
          lathe(
            [
              [0.1, 0.48],
              [0.2, 0.62],
              [0.215, 0.64],
            ],
            14,
            2.6,
          ),
          L.trim,
          GC,
        ),
        gem(oct(0.06, 1.4).translate(0, 0.4, 0.19), L, 2),
      );
      const R = (i: number, k: number) => Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1;
      for (let i = 0; i < 34; i++) {
        const y = -0.08 - R(i, 1) * 0.6,
          q = R(i, 3) > 0.7 ? 0.03 : 0.016;
        h.push(
          part(
            box(q, q, 0.012)
              .rotateZ(0.785)
              .translate(0, y, 0.187 + ((-y * 0.28) / 0.78) * 1.04)
              .rotateY(0.4 + R(i, 2) * 5.5),
            i % 3 ? '#f4f0ff' : L.trim,
            { emis: 1.4 },
          ),
        );
      }
    }
  } else {
    // skirt of overlapping hoops below a breastplate
    if (v >= 3)
      for (let i = 0; i < 3; i++)
        h.push(
          part(
            lathe(
              [
                [0.186 + i * 0.013, 0.075 - i * 0.052],
                [0.2 + i * 0.013, 0.045 - i * 0.052],
                [0.21 + i * 0.013, 0.008 - i * 0.052],
                [0.2 + i * 0.013, 0.002 - i * 0.052],
              ],
              30,
              i === 2 ? 0.7 : 0,
            ).scale(1, 1, 0.84),
            i % 2 ? dark(m, 0.82) : m,
            M,
          ),
        );
    const o: PartOpts = v === 0 ? C : v === 1 ? H : v === 2 ? { metal: 0.6, pat: PAT.HIDE } : M,
      main = v === 0 ? c : m,
      dk = dark(main, 0.7),
      k = v <= 1 ? 0.93 : v === 6 ? 1.05 : 1;
    if (o === M) g.push(paint(formCuirass().clone().scale(k, 1, k), main, o));
    else
      g.push(
        part(
          lathe(
            [
              [0.17 * k, 0],
              [0.2 * k, 0.1],
              [0.255 * k, 0.24],
              [0.27 * k, 0.36],
              [0.22 * k, 0.47],
              [0.1, 0.53],
            ],
            16,
          ).scale(1, 1, 0.8),
          main,
          o,
        ),
      );
    // arms: bare for the poorest, sleeves above that
    if (v <= 1)
      ua.push(
        body(formUpper(cls), skin),
        part(sph(0.1, 14, 9, 0, 1.75), v ? m : c, v ? H : C),
        part(ringY(0.097, 0.012, -0.018), dark(v ? m : c, 0.7), v ? H : C),
      );
    else
      ua.push(
        part(cyl(0.078, 0.066, 0.3, 9).translate(0, -0.14, 0), v === 2 ? '#767e88' : v === 6 ? c : '#2a313d', v === 2 ? o : C),
        part(sph(0.09, 9, 6), main, o),
      );
    if (v >= 2) fa.push(part(cyl(0.062, 0.056, 0.24, 8).translate(0, -0.12, 0), v === 6 ? c : '#2a313d', C));
    if (v === 0) {
      g.push(
        part(box(0.12, 0.12, 0.02).rotateZ(0.2).translate(0.08, 0.16, 0.165), '#7a5a8a', C),
        part(box(0.1, 0.09, 0.02).rotateZ(-0.3).translate(-0.1, 0.32, 0.195), '#5a7a5a', C),
        part(ringY(0.115, 0.022, 0.51), dark(c, 0.75), C),
      );
      h.push(
        part(
          lathe(
            [
              [0.165, 0.08],
              [0.19, 0],
              [0.215, -0.1],
            ],
            14,
          ).scale(1, 1, 0.84),
          c,
          C,
        ),
        part(cyl(0.178, 0.182, 0.035, 12).scale(1, 1, 0.84).translate(0, 0.06, 0), '#c8a868', H),
        part(cyl(0.012, 0.016, 0.16, 5).rotateZ(0.2).translate(0.07, -0.02, 0.175), '#c8a868', H),
      );
      if (L.rar) g.push(gem(oct(0.035).translate(0, 0.42, 0.19), L));
    } else if (v === 1) {
      for (const s of [-1, 1])
        g.push(
          part(
            box(0.045, 0.52, 0.4)
              .rotateZ(s * 0.5)
              .translate(0, 0.27, 0),
            dark(m, 0.6),
            H,
          ),
        );
      g.push(part(ringY(0.115, 0.03, 0.5), dark(m, 0.7), H), gem(sph(0.042, 8, 6).scale(1, 1, 0.5).translate(0, 0.27, 0.205), L));
      h.push(
        part(
          lathe(
            [
              [0.168, 0.08],
              [0.195, 0],
              [0.23, -0.14],
            ],
            14,
            0.5,
          ).scale(1.02, 1, 0.84),
          m,
          H,
        ),
      );
      for (let i = 0; i < 4; i++) g.push(part(sph(0.014, 5, 4).translate(i % 2 ? 0.12 : -0.12, 0.14 + (i >> 1) * 0.25, 0.185), L.trim, M));
    } else if (v === 2) {
      for (let i = 0; i < 5; i++)
        g.push(
          part(
            tor(0.192 + [0, 0.032, 0.054, 0.062, 0.04][i], 0.011, 18)
              .rotateX(1.571)
              .scale(1, 1, 0.8)
              .translate(0, 0.06 + i * 0.085, 0),
            '#aeb6c0',
            M,
          ),
        );
      g.push(
        part(box(0.22, 0.42, 0.03).rotateX(0.07).translate(0, 0.25, 0.185), c, C),
        part(box(0.22, 0.4, 0.03).translate(0, 0.25, -0.2), d, C),
        part(ringY(0.115, 0.03, 0.51), LE, H),
        gem(oct(0.045).translate(0, 0.34, 0.215), L),
      );
      h.push(
        part(
          lathe(
            [
              [0.17, 0.08],
              [0.205, 0],
              [0.25, -0.2],
            ],
            16,
          ).scale(1.04, 1, 0.86),
          main,
          o,
        ),
        part(box(0.2, 0.36, 0.025).rotateX(-0.12).translate(0, -0.16, 0.225), c, C),
        part(box(0.2, 0.32, 0.025).rotateX(0.14).translate(0, -0.14, -0.225), d, C),
      );
    } else if (v === 3) {
      g.push(
        part(box(0.045, 0.34, 0.03).rotateX(0.06).translate(0, 0.24, 0.205), L.trim, M),
        gem(oct(0.06).scale(1.2, 1, 0.8).translate(0, 0.36, 0.235), L),
        part(ringY(0.13, 0.036, 0.51), L.trim, M),
        part(tor(0.2, 0.012, 18).rotateX(1.571).scale(1, 1, 0.8).translate(0, 0.1, 0), dk, M),
        ...[-1, 1].map((s) =>
          part(
            box(0.11, 0.02, 0.02)
              .rotateZ(s * 0.35)
              .translate(s * 0.1, 0.24, 0.2),
            dk,
            M,
          ),
        ),
      );
    } else if (v === 4) {
      g.push(
        part(
          roughen(tor(0.2, 0.085, 16).rotateX(1.571), 0.4, 9, 2)
            .scale(1, 0.8, 0.85)
            .translate(0, 0.47, 0),
          '#8d8f98',
          H,
        ),
        part(box(0.3, 0.07, 0.42).rotateZ(0.7).translate(0, 0.24, 0), LE, H),
        gem(sph(0.055, 8, 6).scale(1, 1, 0.5).translate(0, 0.27, 0.225), L),
        ...[-1, 0, 1].map((s) =>
          part(
            cone(0.02, 0.1, 5)
              .rotateX(Math.PI)
              .translate(s * 0.07, 0.36 - Math.abs(s) * -0.03, 0.225),
            BONE,
            B,
          ),
        ),
      );
    } else if (v === 5) {
      for (let r = 0; r < 4; r++)
        for (let i = -2; i <= 2; i++) {
          const a = (i + (r % 2) * 0.5) * 0.42;
          if (Math.abs(a) < 1)
            g.push(
              part(
                cone(0.055, 0.1, 4)
                  .scale(1, 1, 0.4)
                  .rotateX(Math.PI + 0.1)
                  .translate(0, 0.1 + r * 0.095, 0.212 + r * 0.016 - (r === 3 ? 0.02 : 0))
                  .rotateY(a)
                  .scale(1.05, 1, 0.86),
                r % 2 ? dark(m, 0.8) : m,
                M,
              ),
            );
        }
      g.push(part(ringY(0.13, 0.036, 0.51), L.trim, B), lit(oct(0.055, 1.5).translate(0, 0.35, 0.235), L, 1.7));
      for (const s of [-1, 1])
        g.push(
          lit(
            box(0.02, 0.24, 0.02)
              .rotateZ(s * 0.4)
              .translate(s * 0.16, 0.22, 0.17),
            L,
            1.2,
          ),
        );
      for (let i = 0; i < 3; i++)
        g.push(
          part(
            cone(0.035, 0.16, 4)
              .rotateX(-1.1)
              .translate(0, 0.14 + i * 0.14, -0.25),
            L.trim,
            B,
          ),
        );
      if (L.rar) g.push(gem(oct(0.03).translate(0, 0.45, 0.205), L));
    } else {
      g.push(
        lit(cyl(0.075, 0.075, 0.02, 14).rotateX(1.571).translate(0, 0.34, 0.235), L, 1.8),
        ...Array.from({ length: 10 }, (_, i) =>
          part(
            cone(0.018, 0.08, 4)
              .translate(0, 0.12, 0)
              .rotateZ(i * 0.628)
              .translate(0, 0.34, 0.225),
            L.trim,
            M,
          ),
        ),
        part(ringY(0.14, 0.04, 0.51), L.trim, M),
        lit(ringY(0.205, 0.012, 0.08).scale(1, 1, 0.82), L, 1.4),
        // halo standing behind the shoulders
        lit(tor(0.4, 0.014, 30).translate(0, 0.55, -0.27), L, 1.5),
      );
      for (let i = 0; i < 12; i++)
        if (i !== 6 && i !== 5 && i !== 7)
          g.push(
            part(
              cone(0.022, i % 2 ? 0.12 : 0.2, 4)
                .translate(0, i % 2 ? 0.47 : 0.51, 0)
                .rotateZ(i * 0.5236)
                .translate(0, 0.55, -0.27),
              L.trim,
              M,
            ),
          );
      if (L.rar) g.push(gem(oct(0.035).translate(0, 0.45, 0.215), L));
    }
  }
  if (L.uniq === 'drake') {
    // a heart of lightning behind slate scales
    const z = cls === 'mage' ? 0.19 : 0.235;
    g.push(
      part(sph(0.062, 16, 10).scale(1, 1.15, 0.6).translate(0, 0.33, z), '#4ad4ff', { emis: 2 }),
      part(tor(0.076, 0.014).scale(1, 1.15, 1).translate(0, 0.33, z), '#c0703a', M),
    );
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            cone(0.03, 0.17, 8)
              .scale(1, 1, 0.45)
              .rotateZ(s * (-1.9 - i * 0.24))
              .translate(s * (0.13 + i * 0.012), 0.43 - i * 0.085, z - 0.035),
            i % 2 ? '#c0703a' : '#46525e',
            M,
          ),
          lit(
            box(0.012, 0.07, 0.012)
              .rotateZ(s * (0.5 + i * 0.2))
              .translate(s * 0.1, 0.4 - i * 0.075, z - 0.012),
            { ...L, ember: '#4ad4ff' },
            1.3,
          ),
        );
  }
  if (L.uniq === 'phoenix')
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++)
        g.push(
          part(
            cone(0.05, 0.46 - i * 0.07, 4)
              .scale(1, 1, 0.4)
              .rotateZ(-s * (0.7 + i * 0.28))
              .translate(s * (0.26 + i * 0.03), 0.6 - i * 0.12, -0.18),
            i % 2 ? '#ffb03a' : '#ff5a1a',
            { emis: 1.3 },
          ),
        );
  return { torso: g, hips: h, ua, fa };
}
/** Left and right may differ: the poorest shoulder guard is a single pot lid. */
function shoulder(L: Look, cls: Cls): { l: G[]; r: G[] } {
  const v = L.v,
    p: G[] = [],
    m = L.metal;
  if (v < 0) return { l: [], r: [] };
  if (L.uniq === 'thorn') {
    p.push(part(roughen(sph(0.17, 12, 7, 0, 1.8), 0.2, 8, 2), '#5a4630', H));
    for (let i = 0; i < 16; i++)
      p.push(
        part(
          cone(0.018, 0.26, 4)
            .translate(0, 0.25, 0)
            .rotateZ(0.25 + (i % 3) * 0.42)
            .rotateY(i * 2.4),
          i % 4 ? '#e8dcb0' : '#a8ff5a',
          i % 4 ? B : { emis: 1.3 },
        ),
      );
    return { l: p, r: p };
  }
  if (L.uniq === 'rime') {
    // blocks of old ice, frozen onto the shoulder
    p.push(part(sph(0.15, 14, 8, 0, 1.75), '#4a6a86', M), fur(0.15, 0.045, -0.02, '#eef6fb', 4));
    for (let i = 0; i < 7; i++)
      p.push(
        part(
          new THREE.CylinderGeometry(0.018, 0.058 - i * 0.003, 0.24 - (i % 3) * 0.045, 6)
            .translate(0, 0.19, 0)
            .rotateZ(((i % 3) - 1) * 0.42)
            .rotateX((i - 3) * 0.24)
            .rotateY(i * 0.35),
          i % 2 ? '#8fd4f4' : '#5fa8dc',
          { emis: 0.3, flat: true, pat: PAT.CRYSTAL },
        ),
      );
    return { l: p, r: p };
  }
  if (cls === 'mage') {
    if (v === 0) {
      const s = [
        part(
          roughen(tor(0.15, 0.06, 14).rotateX(1.571), 0.25, 9, 1)
            .scale(1.05, 0.9, 0.85)
            .translate(-0.235, 0.08, 0),
          L.cloth,
          C,
        ),
        part(box(0.09, 0.34, 0.035).rotateZ(-0.12).translate(-0.13, -0.12, 0.17), L.cloth, C),
        ...[0, 1, 2].map((i) =>
          part(
            box(0.092, 0.03, 0.04)
              .rotateZ(-0.12)
              .translate(-0.135 - i * 0.008, -0.05 - i * 0.09, 0.171),
            '#f0ece4',
            C,
          ),
        ),
      ];
      if (L.rar) s.push(gem(oct(0.03).translate(-0.12, 0.05, 0.19), L));
      return { l: s, r: [] };
    }
    if (v === 1) p.push(part(sph(0.15, 11, 6, 0, 1.7).scale(1.05, 0.85, 1.15), L.cloth, C), part(ringY(0.155, 0.014, -0.02), L.trim, C));
    else if (v === 2)
      return {
        l: [
          part(sph(0.13, 10, 6, 0, 1.8), LE, H),
          part(box(0.05, 0.5, 0.03).rotateZ(-0.62).translate(-0.17, -0.16, 0.165), LE, H),
          part(ringY(0.13, 0.016, -0.02), L.trim, M),
          gem(sph(0.03, 6, 5).translate(-0.05, -0.04, 0.19), L),
        ],
        r: [part(sph(0.12, 10, 6, 0, 1.8), L.cloth, C)],
      };
    else if (v === 3)
      p.push(
        part(sph(0.145, 12, 6, 0, 1.7).scale(1.08, 0.85, 1.08), m, M),
        part(ringY(0.155, 0.018, -0.015), L.trim, M),
        gem(oct(0.05, 1.4).translate(0, 0.14, 0), L),
        lit(box(0.03, 0.05, 0.02).translate(0, 0.04, 0.15), L, 1.4),
      );
    else if (v === 4) {
      p.push(part(roughen(sph(0.15, 11, 7, 0, 1.9), 0.35, 11, 3), '#f0f4f8', H));
      for (let i = 0; i < 4; i++)
        p.push(
          part(
            cone(0.04, 0.3 - i * 0.045, 5)
              .translate(0, 0.18, 0)
              .rotateZ((i - 1.5) * 0.4)
              .rotateX((i % 2) * 0.4 - 0.2),
            '#bfeaff',
            { emis: 0.55, flat: true },
          ),
        );
      p.push(gem(oct(0.035).translate(0, 0.05, 0.16), L));
    } else if (v === 5) {
      p.push(
        part(sph(0.15, 12, 6, 0, 1.75), '#3a2226', M),
        lit(ringY(0.15, 0.016, -0.02), L, 1.2),
        gem(oct(0.04).translate(0, 0.05, 0.15), L),
      );
      for (let i = 0; i < 3; i++)
        p.push(
          part(
            cone(0.05 - i * 0.012, 0.16, 5).translate(0, 0.17 + i * 0.09, -i * 0.03),
            i < 2 ? '#3a2226' : (L.ember ?? '#ff7a2a'),
            i < 2 ? M : { emis: 1.4 },
          ),
        );
    } else {
      p.push(
        part(sph(0.13, 12, 6, 0, 1.7).scale(1.1, 0.8, 1.1), L.cloth, { pat: PAT.CLOTH, emis: 0.12 }),
        part(ringY(0.145, 0.014, -0.01), L.trim, M),
      );
      for (let i = 0; i < 3; i++) p.push(lit(oct(0.05 - i * 0.01, 1.7).translate((i - 1) * 0.12, 0.24 + (i === 1 ? 0.1 : 0), 0), L, 1.9));
      p.push(lit(tor(0.17, 0.009, 18).rotateX(1.3).translate(0, 0.24, 0), { ...L, ember: L.trim }, 1.5));
    }
    return { l: p, r: p };
  }
  if (v === 0) {
    const s = [
      part(sph(0.2, 14, 5, 0, 1.0).scale(1, 0.7, 1).rotateZ(-0.5).translate(0.01, -0.03, 0), '#6a7078', { metal: 0.7, pat: PAT.HIDE }),
      part(sph(0.032, 7, 5).translate(0.065, 0.145, 0), '#7a5636', P),
      part(box(0.045, 0.62, 0.03).rotateZ(-0.72).translate(-0.2, -0.17, 0.17), '#c8a868', H),
    ];
    if (L.rar) s.push(gem(oct(0.03).translate(-0.06, 0.03, 0.18), L));
    return { l: s, r: [] };
  }
  const o = v === 1 ? H : M;
  if (v === 1)
    for (let i = 0; i < 3; i++)
      p.push(part(sph(0.155 - i * 0.012, 11, 5, 0.3, 1.2).translate(0, -i * 0.06, 0), i % 2 ? dark(m, 0.75) : m, H));
  else if (v === 2)
    p.push(
      part(sph(0.15, 12, 6, 0, 1.7), m, M),
      part(ringY(0.155, 0.016, -0.02), L.trim, M),
      part(sph(0.03, 6, 5).translate(0, 0.15, 0), L.trim, M),
    );
  else {
    const s = v === 3 ? 1.02 : v === 6 ? 1.12 : 1.15;
    p.push(
      part(sph(0.165, 12, 6, 0, 1.75).scale(1.08 * s, 0.95 * s, 1.08 * s), m, o),
      part(ringY(0.178 * s, 0.018, -0.02), v === 5 ? dark(m, 0.6) : L.trim, M),
      part(sph(0.14 * s, 10, 5, 0.9, 1.1).translate(0, -0.08, 0), dark(m, 0.7), M),
    );
  }
  if (v >= 2) {
    const s = v === 2 ? 0.92 : v === 3 ? 1.02 : 1.13;
    for (let i = 0; i < 2; i++)
      p.push(
        part(
          sph(0.163 * s, 22, 8, 1.15, 0.5)
            .scale(1 - i * 0.07, 1, 1 - i * 0.07)
            .translate(0, -0.05 - i * 0.052, 0),
          i ? dark(m, 0.72) : dark(m, 0.88),
          M,
        ),
        part(
          tor((0.156 - i * 0.012) * s, 0.0055, 24)
            .rotateX(1.571)
            .translate(0, -0.062 - i * 0.053, 0),
          v === 5 ? dark(m, 0.5) : L.trim,
          M,
        ),
      );
    for (let i = 0; i < 9; i++)
      p.push(
        part(
          sph(0.0085, 8, 5)
            .translate(0, 0.012, 0.172 * s)
            .rotateY(i * 0.698),
          v === 5 ? BONE : L.trim,
          M,
        ),
      );
  }
  if (v === 3) p.push(part(box(0.03, 0.1, 0.2).translate(0.03, 0.16, 0), L.trim, M));
  if (v === 4) {
    p.push(part(roughen(sph(0.19, 12, 7, 0, 1.5), 0.45, 10, 4).translate(0, 0.0, 0), '#8d8f98', H));
    for (let i = 0; i < 3; i++)
      p.push(
        part(
          cone(0.026, 0.17, 5)
            .translate(0, 0.24, 0)
            .rotateX((i - 1) * 0.55),
          BONE,
          B,
        ),
      );
  }
  if (v === 5)
    for (let i = 0; i < 3; i++)
      p.push(
        part(
          cone(0.055 - i * 0.01, 0.3 - i * 0.05, 5)
            .translate(0, 0.27, 0)
            .rotateX((i - 1) * 0.6),
          i === 1 ? L.trim : dark(L.trim, 0.8),
          B,
        ),
      );
  if (v === 5) p.push(lit(ringY(0.2, 0.01, 0.03), L, 1.3));
  if (v >= 2) p.push(gem(oct(0.042).translate(0, 0.04, v >= 4 ? 0.21 : 0.17), L));
  if (v !== 6) return { l: p, r: p };
  // golden wings that sweep up and out
  const wing = (s: number) =>
    [0, 1, 2, 3].map((i) =>
      part(
        cone(0.045, 0.4 - i * 0.06, 4)
          .scale(1, 1, 0.35)
          .translate(0, 0.26, 0)
          .rotateZ(-s * (0.15 + i * 0.36))
          .translate(0, 0.02, -0.05),
        i % 2 ? L.trim : L.metal,
        M,
      ),
    );
  return { l: [...p, ...wing(1)], r: [...p, ...wing(-1)] };
}
function gloves(L: Look, cls: Cls): { fa: G[]; hand: G[] } {
  const v = L.v,
    m = L.metal,
    skin = SKIN[cls],
    f: G[] = [],
    h: G[] = [];
  const palm = (c: string, o: PartOpts = {}, s = 1) =>
    h.push(
      paint(
        formHand()
          .clone()
          .scale(s * 1.06, s * 1.06, s * 1.06),
        c,
        o,
      ),
    );
  const arm = () => f.push(body(formFore(cls), skin));
  if (v < 0) {
    arm();
    palm(skin, {}, 0.92);
    return { fa: f, hand: h };
  }
  if (cls === 'mage') {
    arm();
    const c = [L.cloth, LE, '#6a4a30', L.cloth, '#dfeef8', '#3a2226', L.cloth][v];
    palm(v === 1 ? skin : c, v === 0 || v === 4 ? H : C, v === 0 ? 1.15 : 1);
    if (v === 1) h.push(part(box(0.106, 0.05, 0.116).translate(0, 0.03, 0), c, C));
    f.push(part(cyl(v >= 3 ? 0.075 : 0.062, 0.054, 0.09, 9).translate(0, -0.21, 0), c, v === 4 ? H : C));
    if (v === 0) h.push(part(ringY(0.062, 0.02, 0.05), '#f0ece4', H));
    if (v === 3 || v === 6)
      for (const s of [-1, 1])
        h.push(
          lit(
            box(0.016, 0.06, 0.012)
              .translate(s * 0.052, 0, 0.0)
              .rotateY(0.2),
            L,
            1.6,
          ),
        );
    if (v === 5)
      for (let i = 0; i < 3; i++)
        h.push(
          lit(
            cone(0.014, 0.09, 4)
              .rotateX(1.5)
              .translate((i - 1) * 0.035, 0, 0.09),
            L,
            1.4,
          ),
        );
    if (v === 6) h.push(lit(tor(0.09, 0.008, 14).rotateX(1.2), L, 1.7));
  } else if (v <= 1) {
    arm();
    palm(v ? dark(m, 0.8) : '#c8b48c', v ? H : C);
    if (v) f.push(part(cyl(0.07, 0.066, 0.17, 9).translate(0, -0.18, 0), m, H), part(ringY(0.072, 0.012, -0.12), L.trim, H));
    else for (let i = 0; i < 3; i++) f.push(part(ringY(0.055, 0.014, -0.14 - i * 0.045).rotateZ(0.12), '#c8b48c', C));
  } else {
    if (v === 2) arm();
    const flare = v >= 3 ? 0.098 : 0.08;
    palm(v === 2 ? '#4a3626' : dark(m, 0.8), v === 2 ? H : M);
    f.push(
      part(cyl(flare, 0.07, 0.22, 9).translate(0, -0.15, 0), m, M),
      part(ringY(flare, 0.014, -0.045), L.trim, M),
      ...(v >= 3 ? [part(sph(0.078, 8, 6), dark(m, 0.7), M)] : []),
    );
    if (v === 4) f.push(part(roughen(cyl(0.105, 0.1, 0.09, 9), 0.4, 12, 2).translate(0, -0.05, 0), '#8d8f98', H));
    if (v === 4 || v === 5)
      for (let i = 0; i < 3; i++)
        h.push(
          part(
            cone(0.02, v === 5 ? 0.19 : 0.14, 4)
              .rotateX(1.4)
              .translate((i - 1) * 0.04, 0.03, 0.12),
            v === 5 ? (L.ember ?? '#ff6a1a') : BONE,
            v === 5 ? { emis: 0.9 } : B,
          ),
        );
    if (v === 5)
      for (let i = 0; i < 3; i++)
        f.push(
          part(
            cone(0.025, 0.12, 4)
              .rotateX(-0.9)
              .translate(0, -0.06 - i * 0.07, -0.1),
            L.trim,
            B,
          ),
        );
    if (v === 6) f.push(lit(ringY(0.12, 0.01, -0.13), L, 1.7));
  }
  if (L.rar > 0) f.push(gem(oct(0.033).translate(0, -0.13, v >= 2 ? 0.095 : 0.07), L));
  if (L.uniq === 'grip') {
    f.push(part(cyl(0.085, 0.095, 0.22, 7).translate(0, -0.15, 0), BONE, B));
    for (let i = 0; i < 4; i++)
      h.push(
        part(
          cone(0.02, 0.17, 4)
            .rotateX(1.5)
            .translate((i - 1.5) * 0.035, 0, 0.12),
          '#7fb2ff',
          { emis: 1.6 },
        ),
      );
  }
  if (L.uniq === 'hang')
    f.push(part(ringY(0.1, 0.02, -0.2, 10), '#b01a2a', { emis: 0.8 }), part(ringY(0.09, 0.02, -0.1, 10), '#2a2a30', M));
  return { fa: f, hand: h };
}
/** Trousers and what hangs from the belt. `robe` leaves the belt to the robe above. */
function legs(L: Look, cls: Cls, robe: boolean): { hips: G[]; thigh: G[]; shin: G[] } {
  const v = L.v,
    m = L.metal,
    c = L.cloth,
    skin = SKIN[cls],
    k = cls === 'mage' ? 0.82 : 1,
    h: G[] = [],
    t: G[] = [],
    s: G[] = [],
    bare = () => {
      t.push(body(formThigh(cls), skin));
      s.push(body(formShin(cls), skin));
    };
  if (v < 0 || L.uniq === 'briefs') {
    const q = v < 0 ? shorts(cls) : shorts('knight', c, '#ffd84a');
    bare();
    h.push(...q.hips);
    t.push(...q.thigh);
    if (v >= 0)
      h.push(
        part(cyl(0.172, 0.172, 0.05, 14).scale(1, 1, 0.8).translate(0, 0.085, 0), '#ffd84a', M),
        part(oct(0.05).translate(0, 0.08, 0.15), '#ff4a7a', { emis: 1.6 }),
        ...spikes(7, 0.165, 0.09, 0.022, 0.13, '#ffd84a', M, 0.1),
      );
    return { hips: h, thigh: t, shin: s };
  }
  const col =
      cls === 'mage'
        ? [c, dark(c, 1.1), '#5a4a3a', dark(c, 0.7), '#6a86a4', '#2a1c20', dark(c, 1.1)][v]
        : [c, m, '#4a3a2c', '#2f3644', '#2c333e', '#2a1a1e', c][v],
    o = cls === 'knight' && v === 1 ? H : C,
    w = v === 0 ? 1.12 : 1;
  h.push(
    part(
      lathe(
        [
          [0.16, 0.09],
          [0.182, 0.02],
          [0.186, -0.06],
          [0.165, -0.13],
          [0, -0.15],
        ],
        14,
      ).scale(1, 1, 0.82),
      col,
      o,
    ),
  );
  t.push(part(cyl(0.108 * w, 0.084 * w, 0.44, 9).translate(0, -0.2, 0), col, o));
  s.push(part(cyl(0.082 * w, v === 0 ? 0.075 : 0.064, v === 0 ? 0.34 : 0.4, 9).translate(0, v === 0 ? -0.17 : -0.2, 0), col, o));
  if (v === 0) s.push(body(cyl(0.05 * k, 0.05 * k, 0.12, 8).translate(0, -0.35, 0), skin));
  if (!robe && !(cls === 'mage' && v === 0))
    h.push(
      part(cyl(0.183, 0.187, 0.06, 13).scale(1, 1, 0.84).translate(0, 0.055, 0), LE, H),
      part(box(0.075, 0.075, 0.04).translate(0, 0.055, 0.155), L.trim, M),
    );
  if (cls === 'mage') {
    if (v === 0)
      for (let i = 0; i < 8; i++)
        for (const [q, r, y, l] of [
          [t, 0.112, -0.2, 0.42],
          [s, 0.088, -0.17, 0.33],
        ] as [G[], number, number, number][])
          if (i % 2)
            q.push(
              part(
                box(0.02, l, 0.012)
                  .translate(0, y, r - 0.006)
                  .rotateY(i * 0.785),
                '#f0ece4',
                C,
              ),
            );
    if (v === 3) s.push(lit(box(0.03, 0.05, 0.014).translate(0, -0.12, 0.078), L, 1.3), part(ringY(0.082, 0.012, -0.05), L.trim, GC));
    if (v === 5) s.push(lit(box(0.016, 0.24, 0.014).rotateZ(0.2).translate(0, -0.18, 0.074), L, 1.2));
    if (v === 6)
      for (let i = 0; i < 6; i++)
        s.push(
          part(
            box(0.016, 0.016, 0.012)
              .translate(0, -0.05 - i * 0.05, 0.08)
              .rotateY(i * 2.4),
            '#f4f0ff',
            { emis: 1.4 },
          ),
        );
  } else {
    if (v === 0) t.push(part(box(0.11, 0.11, 0.02).rotateZ(0.2).translate(0.01, -0.3, 0.092), '#7a4a4a', C));
    if (v === 1) t.push(part(box(0.02, 0.4, 0.17).translate(0.09, -0.2, 0), dark(m, 0.7), H));
    if (v === 2)
      h.push(
        part(
          lathe(
            [
              [0.18, 0.05],
              [0.215, -0.06],
              [0.25, -0.2],
            ],
            16,
          ).scale(1.02, 1, 0.86),
          '#7f8792',
          { metal: 0.6, pat: PAT.HIDE },
        ),
      );
    if (v >= 3) {
      const p = v === 4 ? '#8d8f98' : m;
      t.push(part(cyl(0.12, 0.1, 0.27, 9).translate(0, -0.2, 0.012), v === 4 ? m : p, M), part(ringY(0.104, 0.012, -0.33), L.trim, M));
      if (v === 3)
        h.push(
          part(
            lathe(
              [
                [0.185, 0.04],
                [0.23, -0.07],
                [0.27, -0.2],
              ],
              14,
              1.0,
            ).scale(1.05, 1, 0.85),
            dark(m, 0.8),
            M,
          ),
          part(
            lathe(
              [
                [0.275, -0.19],
                [0.285, -0.225],
                [0.27, -0.23],
              ],
              14,
              1.0,
            ).scale(1.05, 1, 0.85),
            L.trim,
            M,
          ),
          part(box(0.18, 0.36, 0.025).rotateX(-0.12).translate(0, -0.15, 0.215), c, C),
        );
      if (v === 4) {
        h.push(
          part(
            roughen(
              lathe(
                [
                  [0.19, 0.05],
                  [0.25, -0.08],
                  [0.3, -0.26],
                ],
                16,
                0.7,
              ),
              0.3,
              11,
              5,
            ).scale(1.03, 1, 0.88),
            p,
            H,
          ),
          part(box(0.17, 0.34, 0.03).rotateX(-0.12).translate(0, -0.14, 0.2), dark(LE, 0.8), H),
        );
        for (const q of [-1, 1])
          h.push(
            part(
              cone(0.022, 0.11, 5)
                .rotateX(Math.PI)
                .translate(q * 0.05, -0.02, 0.19),
              BONE,
              B,
            ),
          );
      }
      if (v === 5) {
        for (let i = 0; i < 9; i++)
          h.push(
            part(
              cone(0.09, 0.27, 4)
                .scale(1, 1, 0.3)
                .rotateX(Math.PI - 0.3)
                .translate(0, -0.09, 0.235)
                .rotateY(0.5 + i * 0.66)
                .scale(1, 1, 0.9),
              i % 2 ? m : dark(m, 0.75),
              M,
            ),
          );
        t.push(
          lit(box(0.016, 0.18, 0.014).translate(0, -0.2, 0.122), L, 1.3),
          part(cone(0.03, 0.13, 4).rotateX(1.1).translate(0, -0.38, 0.11), L.trim, B),
        );
      }
      if (v === 6) {
        h.push(
          part(box(0.19, 0.44, 0.025).rotateX(-0.12).translate(0, -0.19, 0.22), c, C),
          part(box(0.19, 0.44, 0.025).rotateX(0.14).translate(0, -0.18, -0.225), c, C),
          lit(cyl(0.045, 0.045, 0.02, 10).rotateX(1.45).translate(0, -0.12, 0.235), L, 1.6),
          part(box(0.19, 0.03, 0.03).rotateX(-0.12).translate(0, -0.4, 0.248), L.trim, M),
        );
        for (const q of [-1, 1])
          for (let i = 0; i < 2; i++)
            h.push(
              part(
                cone(0.09, 0.26, 4)
                  .scale(1, 1, 0.3)
                  .rotateX(Math.PI - 0.25)
                  .translate(0, -0.09, 0.225)
                  .rotateY(q * (1.1 + i * 0.75)),
                i ? L.trim : m,
                M,
              ),
            );
      }
    }
  }
  if (L.uniq === 'troll')
    h.push(
      part(
        roughen(
          lathe(
            [
              [0.19, 0.05],
              [0.25, -0.06],
              [0.29, -0.2],
            ],
            16,
          ),
          0.5,
          12,
          8,
        ).scale(1, 1, 0.9),
        '#4f7a34',
        { pat: PAT.HIDE },
      ),
      ...[0, 1, 2, 3].map((i) =>
        part(
          sph(0.03, 6, 4)
            .scale(1, 0.5, 1)
            .translate(0, -0.07, 0.262)
            .rotateY(i * 1.5 + 0.5),
          '#7dff8a',
          { emis: 1.2 },
        ),
      ),
    );
  if (L.rar) h.push(gem(oct(0.032).translate(0.1, 0.055, 0.14), L));
  return { hips: h, thigh: t, shin: s };
}
function boots(L: Look, cls: Cls): { shin: G[]; foot: G[] } {
  const v = L.v,
    m = L.metal,
    s: G[] = [],
    f: G[] = [],
    skin = SKIN[cls];
  if (v < 0) {
    f.push(body(formFoot(cls), skin));
    return { shin: s, foot: f };
  }
  const shaft = (r: number, len: number, c: string, o: PartOpts) =>
      s.push(part(cyl(r, 0.07, len, 9).translate(0, -0.4 + len / 2, 0), c, o)),
    shoe = (c: string, o: PartOpts, toe = c) =>
      f.push(
        paint(formShoe(), c, o),
        ...(toe === c ? [] : [part(sph(0.07, 16, 9, 0, 1.6).scale(0.98, 0.78, 1.12).translate(0, 0.036, 0.168), toe, o)]),
        part(cyl(0.066, 0.068, 0.022, 14).scale(1, 1, 1.25).translate(0, 0.012, 0.155), '#15181f'),
        part(cyl(0.056, 0.058, 0.034, 14).translate(0, 0.016, -0.045), '#15181f'),
      );
  if (cls === 'mage') {
    const c = [L.cloth, LE, '#6a4a30', L.cloth, '#e8f0f6', '#2a1a1c', L.cloth][v];
    if (v === 0) {
      // rabbit slippers
      f.push(
        part(
          roughen(sph(0.095, 10, 7), 0.2, 11, 1)
            .scale(0.85, 0.75, 1.6)
            .translate(0, 0.06, 0.06),
          '#f0dfe4',
          H,
        ),
        part(sph(0.02, 6, 4).translate(0, 0.085, 0.215), '#ff8aa8'),
      );
      for (const q of [-1, 1])
        f.push(
          part(
            sph(0.03, 7, 5)
              .scale(0.8, 2.6, 0.5)
              .rotateX(-0.5)
              .rotateZ(-q * 0.2)
              .translate(q * 0.035, 0.18, 0.08),
            '#f0dfe4',
            H,
          ),
          part(box(0.016, 0.016, 0.014).translate(q * 0.034, 0.105, 0.195), '#1a1418'),
        );
      if (L.rar) f.push(gem(oct(0.022).translate(0, 0.14, 0.13), L));
      return { shin: s, foot: f };
    }
    if (v === 1)
      f.push(
        body(box(0.095, 0.05, 0.22).translate(0, 0.045, 0.05), skin),
        part(box(0.12, 0.028, 0.27).translate(0, 0.014, 0.05), LE, H),
        ...[0.02, 0.1].map((z) => part(box(0.115, 0.05, 0.03).translate(0, 0.055, z), '#8a5a34', H)),
      );
    else {
      shaft(v === 4 ? 0.09 : 0.08, v === 3 || v === 6 ? 0.16 : 0.26, c, v === 4 ? H : C);
      shoe(c, v === 4 ? H : C);
      if (v === 3 || v === 6)
        f.push(
          part(cone(0.045, 0.16, 6).rotateX(0.7).translate(0, 0.1, 0.28), c, C),
          gem(sph(0.024, 6, 5).translate(0, 0.17, 0.33), { ...L, rar: Math.max(1, L.rar), glow: L.rar ? L.glow : L.trim }),
        );
      if (v === 4) s.push(fur(0.08, 0.04, -0.15, '#ffffff'));
      if (v === 5) f.push(lit(box(0.145, 0.026, 0.3).translate(0, 0.01, 0.05), L, 1.5));
      s.push(part(ringY(0.084, 0.012, v === 3 || v === 6 ? -0.25 : -0.15), L.trim, GC));
    }
  } else if (v === 0)
    f.push(
      part(
        roughen(sph(0.1, 10, 7), 0.12, 6, 1)
          .scale(0.75, 0.75, 1.55)
          .translate(0, 0.06, 0.05),
        '#b8854a',
        P,
      ),
      part(cone(0.035, 0.1, 6).rotateX(0.8).translate(0, 0.1, 0.21), '#b8854a', P),
      body(sph(0.05, 8, 6).translate(0, 0.1, -0.03), skin),
    );
  else {
    const c = v === 4 ? '#5a4634' : m,
      o = v === 1 || v === 4 ? H : M;
    shaft(v >= 3 ? 0.09 : 0.084, v === 2 ? 0.24 : 0.34, v === 2 ? LE : c, v === 2 ? H : o);
    shoe(v === 2 ? LE : dark(c, 0.75), v === 2 ? H : o, v === 2 ? m : c);
    if (v === 1) s.push(part(ringY(0.088, 0.02, -0.08), dark(m, 0.7), H), part(box(0.02, 0.2, 0.02).translate(0, -0.25, 0.08), L.trim, H));
    if (v === 2) s.push(part(box(0.085, 0.24, 0.03).translate(0, -0.26, 0.072), m, M));
    if (v === 3 || v === 5 || v === 6)
      s.push(
        part(sph(0.095, 9, 6).scale(1, 1.05, 1.1).translate(0, 0, 0.015), L.trim, v === 5 ? B : M),
        part(box(0.03, 0.26, 0.04).translate(0, -0.2, 0.078), L.trim, v === 5 ? B : M),
      );
    if (v === 4)
      s.push(
        fur(0.088, 0.045, -0.08, '#8d8f98'),
        ...[0, 1].map((i) => part(ringY(0.08, 0.012, -0.2 - i * 0.09).rotateZ(i ? 0.15 : -0.15), BONE, H)),
      );
    if (v === 5)
      for (let i = 0; i < 3; i++)
        f.push(
          part(
            cone(0.024, 0.13, 4)
              .rotateX(1.5)
              .translate((i - 1) * 0.042, 0.035, 0.29),
            L.trim,
            B,
          ),
        );
    if (v === 5) f.push(lit(box(0.146, 0.022, 0.2).translate(0, 0.075, 0.05), L, 1.2));
    if (v === 6 && !L.uniq)
      for (const q of [-1, 1])
        for (let i = 0; i < 3; i++)
          s.push(
            part(
              cone(0.03, 0.2 - i * 0.04, 4)
                .scale(0.4, 1, 1)
                .rotateX(-0.7 - i * 0.35)
                .translate(q * 0.095, -0.2 - i * 0.05, -0.07),
              i % 2 ? m : L.trim,
              M,
            ),
          );
  }
  if (L.rar) f.push(gem(oct(0.026).translate(0, 0.115, 0.13), L));
  if (L.uniq === 'ember')
    f.push(
      part(box(0.145, 0.03, 0.3).translate(0, 0, 0.05), '#ff6a1a', { emis: 2.2 }),
      part(box(0.05, 0.06, 0.24).translate(0, 0.1, 0.06), '#ff9a3a', { emis: 1.4 }),
    );
  if (L.uniq === 'wind')
    for (const q of [-1, 1])
      for (let i = 0; i < 3; i++)
        f.push(
          part(
            cone(0.03, 0.22 - i * 0.05, 4)
              .scale(1, 1, 0.4)
              .rotateX(-1.1 - i * 0.2)
              .translate(q * 0.09, 0.12 + i * 0.05, -0.1),
            '#c8f4ff',
            { emis: 0.8 },
          ),
        );
  return { shin: s, foot: f };
}
/** What holds the cape. The cloth itself is simulated in heromodel.ts. */
function clasp(L: Look): G[] {
  const v = L.v,
    g: G[] = [];
  if (v < 0) return g;
  if (L.uniq === 'raven') {
    for (let i = 0; i < 9; i++)
      g.push(
        part(
          cone(0.05, 0.24, 4)
            .scale(1, 1, 0.35)
            .rotateX(-0.5)
            .translate(0, 0.56, -0.17)
            .rotateY((i - 4) * 0.34),
          i % 2 ? '#1c2030' : '#2a3048',
          C,
        ),
      );
    g.push(part(oct(0.035).translate(0, 0.48, 0.175), L.glow, { emis: 1.6 }));
    return g;
  }
  if (v === 0)
    g.push(part(ringY(0.13, 0.035, 0.5), L.cloth, C), part(box(0.1, 0.07, 0.04).translate(0, 0.48, 0.15), dark(L.cloth, 0.8), C));
  else if (v === 2) g.push(fur(0.15, 0.065, 0.5, dark(L.cloth, 0.85)));
  else if (v === 4) g.push(fur(0.185, 0.085, 0.51, '#e4e0da'));
  else if (v === 6)
    g.push(
      part(
        lathe(
          [
            [0.11, 0.48],
            [0.2, 0.62],
            [0.22, 0.65],
          ],
          14,
          2.4,
        ),
        L.trim,
        GC,
      ),
    );
  else g.push(part(ringY(0.13, 0.03, 0.51), L.cloth, C));
  if (v >= 1) for (const s of [-1, 1]) g.push(gem(sph(0.034, 7, 5).translate(s * 0.115, 0.46, 0.15), L));
  return g;
}

export type GearSlot = 'sword' | 'helm' | 'shoulder' | 'chest' | 'gloves' | 'legs' | 'boots' | 'cape' | 'amulet' | 'ring';
export type Gear = Record<GearSlot, Look>;
export const HERO_PARTS = [
  'hips',
  'torso',
  'head',
  'pL',
  'pR',
  'uaL',
  'uaR',
  'faL',
  'faR',
  'hL',
  'hR',
  'thL',
  'thR',
  'shL',
  'shR',
  'ftL',
  'ftR',
  'sword',
  'pl0',
  'pl1',
  'pl2',
  'pl3',
  'pl4',
  'pl5',
  'off',
  'arrow',
] as const;
const none = part(new THREE.BoxGeometry(0.001, 0.001, 0.001), '#000000');
/** Bare skin belongs to the wearer, not to the piece on the ground. */
const cloth = (g: G[]) => join(g.filter((q) => !flesh.has(q)));
const join = (g: G[]) => (g.length ? merge(g) : none);
export const hasPlume = (L: Look, cls: Cls) => cls === 'knight' && !L.uniq && L.v === 3;

export function buildGear(cls: Cls, g: Gear): Record<(typeof HERO_PARTS)[number], G> {
  const c = chest(g.chest, cls),
    gl = gloves(g.gloves, cls),
    b = boots(g.boots, cls),
    l = legs(g.legs, cls, g.chest.v >= 0),
    sh = shoulder(g.shoulder, cls),
    pl = hasPlume(g.helm, cls),
    torso = [...c.torso, ...clasp(g.cape)],
    hand = [...gl.hand];
  if (g.amulet.v >= 0) {
    const z = g.chest.v < 0 ? (cls === 'mage' ? 0.145 : 0.172) : cls === 'mage' ? 0.2 : 0.245;
    torso.push(
      part(
        new THREE.TorusGeometry(0.1, 0.009, 4, 12, 3.14)
          .rotateZ(Math.PI)
          .scale(1, 1.1, 1)
          .translate(0, 0.44, z - 0.03),
        g.amulet.trim,
        M,
      ),
      gem(oct(0.034, 1.4).translate(0, 0.31, z), { ...g.amulet, rar: Math.max(1, g.amulet.rar) }, 0.8 + g.amulet.rar * 0.3),
    );
  }
  if (g.ring.v >= 0) hand.push(gem(ringY(0.062, 0.012, -0.03, 8), { ...g.ring, rar: Math.max(1, g.ring.rar) }, 0.6 + g.ring.rar * 0.35));
  const ua = join(c.ua),
    fa = join([...gl.fa, ...c.fa]),
    th = join(l.thigh),
    shin = join([...l.shin, ...b.shin]),
    ft = join(b.foot);
  const out = {
    hips: join([...l.hips, ...c.hips]),
    torso: join(torso),
    head: join(cls === 'mage' ? hat(g.helm) : helm(g.helm, false, cls)),
    pL: join(sh.l),
    pR: join(sh.r),
    uaL: ua,
    uaR: ua,
    faL: fa,
    faR: fa,
    hL: join(gl.hand),
    hR: join(hand),
    thL: th,
    thR: th,
    shL: shin,
    shR: shin,
    ftL: ft,
    ftR: ft,
    sword: weapon(g.sword, cls),
  } as Record<(typeof HERO_PARTS)[number], G>;
  const kind = kindOf(cls, g.sword);
  out.off =
    kind === 'dagger' || kind === 'claw'
      ? out.sword.clone()
      : kind === 'bow'
        ? merge(
            [-1, 1].map((q) =>
              part(
                cyl(0.004, 0.004, 1.176, 4)
                  .rotateX(q * 1.0159)
                  .translate(0, q * 0.31, -0.5),
                '#e8e0d0',
              ),
            ),
          )
        : none;
  out.arrow =
    kind === 'bow' || kind === 'crossbow'
      ? merge([
          part(cyl(0.007, 0.007, kind === 'bow' ? 0.72 : 0.42, 5).translate(0, kind === 'bow' ? 0.36 : 0.21, 0), LE, P),
          part(cone(0.02, 0.06).translate(0, kind === 'bow' ? 0.73 : 0.43, 0), '#c8d0d8', M),
        ])
      : none;
  for (let i = 0; i < 6; i++)
    out[`pl${i as 0}`] = pl ? part(sph(0.075 - i * 0.007, 7, 5).scale(0.6, 1, 1), i % 2 ? g.helm.cloth : dark(g.helm.cloth, 0.75)) : none;
  return out;
}
/** One piece on its own, for loot on the ground, shop displays and icons. */
export function pieceGeo(slot: string, L: Look, cls: Cls): G {
  const at = (g: G, x: number, y: number, z: number, s = 1) => g.clone().scale(s, s, s).translate(x, y, z);
  if (slot === 'sword') return weapon(L, cls).translate(0, cls === 'mage' ? 0.1 : -0.5, 0);
  if (slot === 'helm') return at(join(cls === 'mage' ? hat(L, true) : helm(L, true)), 0, -0.24, 0, 1.25);
  if (slot === 'chest') {
    const c = chest(L, cls);
    return merge([
      at(cloth(c.torso), 0, -0.25, 0),
      ...(c.hips.length ? [at(cloth(c.hips), 0, -0.31, 0)] : []),
      ...(c.ua.length ? [at(cloth(c.ua), 0.26, 0.14, 0), at(cloth(c.ua), -0.26, 0.14, 0)] : []),
    ]);
  }
  if (slot === 'shoulder') {
    const q = shoulder(L, cls);
    return q.r.length ? merge([at(join(q.l), 0.22, 0, 0, 1.1), at(join(q.r), -0.22, 0, 0.04, 1.1)]) : at(join(q.l), 0, 0, 0, 1.3);
  }
  if (slot === 'gloves') {
    const q = gloves(L, cls),
      a = merge([at(cloth(q.fa), 0, 0.16, 0), at(cloth(q.hand), 0, -0.16, 0)]);
    return merge([at(a, 0.15, 0, 0, 1.2), at(a, -0.15, 0, 0.05, 1.2)]);
  }
  if (slot === 'legs') {
    const q = legs(L, cls, false),
      a = merge([cloth(q.thigh), at(cloth(q.shin), 0, -0.4, 0)]);
    return merge([at(cloth(q.hips), 0, 0.35, 0), at(a, 0.105, 0.28, 0), at(a, -0.105, 0.28, 0)]);
  }
  if (slot === 'boots') {
    const q = boots(L, cls),
      a = q.shin.length ? merge([at(cloth(q.shin), 0, 0.26, 0), at(cloth(q.foot), 0, -0.2, 0)]) : cloth(q.foot);
    return merge([at(a, 0.14, 0, 0, 1.1), at(a, -0.14, 0, 0.06, 1.1)]);
  }
  if (slot === 'cape') {
    const s = capeStyle(L),
      n = 7,
      g: G[] = [at(join(clasp(L)), 0, 0, 0)];
    for (let i = 0; i < n; i++) {
      const a = ((i - (n - 1) / 2) / n) * 2.4,
        l = 0.72 * s.len * (s.rag && i % 2 ? 0.84 : 1);
      g.push(
        part(
          box(0.12, l, 0.02)
            .translate(0, 0.5 - l / 2, 0)
            .rotateX(-0.22)
            .translate(0, 0, -0.17)
            .rotateY(a),
          i % 2 ? L.cloth : dark(L.cloth, 0.8),
          C,
        ),
        part(
          box(0.12, 0.05, 0.026)
            .translate(0, 0.5 - l, 0)
            .rotateX(-0.22)
            .translate(0, 0, -0.17)
            .rotateY(a),
          s.hem,
          s.glow ? { emis: s.glow } : C,
        ),
      );
    }
    return at(merge(g).rotateY(2.4), 0, -0.2, 0);
  }
  if (slot === 'ring')
    return merge([
      part(
        tor(0.15, 0.034, 20).translate(0, -0.05, 0),
        ['#a88a5c', BONE, '#c0703a', '#c8d0dc', '#cfeeff', '#5a2a24', '#f2cf6a'][Math.max(0, L.v)],
        L.v === 1 ? B : M,
      ),
      gem(oct(0.075, 1.1).translate(0, 0.14, 0), { ...L, rar: L.rar || (L.v > 1 ? 1 : 0) }, 1.2),
      ...(L.uniq ? spikes(8, 0.16, 0.08, 0.022, 0, L.glow, { emis: 1.5 }).map((q) => q.rotateX(1.571).translate(0, -0.05, 0)) : []),
    ]);
  return merge([
    part(tor(0.17, 0.016, 18), L.v < 2 ? '#8a6a44' : L.trim, M),
    gem(oct(0.1).scale(1, 1, 0.75).translate(0, -0.2, 0), { ...L, rar: L.rar || (L.v > 1 ? 1 : 0) }),
    part(tor(0.09, 0.018, 12).translate(0, -0.2, 0), L.v === 1 ? '#8a6a44' : L.metal, L.v === 1 ? P : M),
    ...(L.v === 4 && !L.uniq
      ? [-1, 1].map((s) =>
          part(
            cone(0.025, 0.14, 5)
              .rotateX(Math.PI)
              .translate(s * 0.11, -0.15, 0),
            BONE,
            B,
          ),
        )
      : []),
    ...(L.uniq || L.v === 6
      ? spikes(L.uniq ? 5 : 8, 0.12, 0.09, 0.025, 0, L.uniq ? L.glow : L.trim, L.uniq ? { emis: 1.5 } : M).map((q) =>
          q.rotateX(1.571).translate(0, -0.2, 0),
        )
      : []),
  ]);
}
/** How the simulated cape is cut and coloured. */
export function capeStyle(L: Look) {
  const v = L.uniq === 'raven' || L.uniq === 'kraken' ? 7 : Math.max(0, L.v);
  return {
    len: [0.56, 0.82, 0.95, 1, 1.02, 1.04, 1.12, 1.08][v],
    hem: [dark(L.cloth, 0.7), dark(L.cloth, 0.7), dark(L.cloth, 1.4), L.trim, '#e4e0da', '#ff6a1a', '#ffb0c8', '#5a6a9a'][v],
    glow: [0, 0, 0, 0, 0, 1.2, 0.5, 0.3][v],
    rag: v === 0 || v === 5 || v === 7,
    /** Colour of the middle band, if there is one. */
    band: ['#7a5a8a', '', '', L.trim, '', '#5a1a14', '#fff0d8', ''][v],
  };
}
